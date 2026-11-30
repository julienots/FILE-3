"""Petit studio de synthèse hors ligne pour Totem Clash : instruments, batterie, réverbération, mixage.

Tout est calculé avec numpy (aucun échantillon externe) : la musique est 100 % originale.
"""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
rng = np.random.default_rng(7)

NOTES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    """'C4' -> 60, 'F#5' -> 78, 'Bb3' -> 58."""
    n = NOTES[name[0]]
    i = 1
    while i < len(name) and name[i] in '#b':
        n += 1 if name[i] == '#' else -1
        i += 1
    return n + 12 * (int(name[i:]) + 1)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def env_adsr(n, a=0.005, d=0.1, s=0.7, r=0.1, hold=None):
    """Enveloppe ADSR de n échantillons ; hold = durée tenue avant relâche (s)."""
    out = np.zeros(n)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    H = int((hold if hold is not None else n / SR - r) * SR)
    H = max(A + D, min(H, n))
    if A:
        out[:A] = np.linspace(0, 1, A)
    out[A:A + D] = np.linspace(1, s, max(0, min(D, n - A)))[: max(0, min(D, n - A))]
    out[A + D:H] = s
    rel = n - H
    if rel > 0:
        out[H:] = s * np.linspace(1, 0, rel) ** 2
    return out


def fade_edges(x, ms=4):
    k = min(len(x) // 2, int(ms / 1000 * SR))
    if k > 0:
        x[:k] *= np.linspace(0, 1, k)
        x[-k:] *= np.linspace(1, 0, k)
    return x


# ---------------------------------------------------------------- instruments
def bars_partials(f, dur, partials, amps, decays, attack=0.002):
    t = t_axis(dur)
    x = np.zeros_like(t)
    for p, a, d in zip(partials, amps, decays):
        if f * p < SR / 2.2:
            x += a * np.sin(2 * np.pi * f * p * t + rng.uniform(0, 6.28)) * np.exp(-d * t)
    k = int(attack * SR)
    x[:k] *= np.linspace(0, 1, k)
    return fade_edges(x)


def music_box(f, dur, vel=1.0):
    return vel * bars_partials(f, max(dur, 1.6), [1, 2.76, 5.4, 8.93, 3.0], [1, 0.45, 0.22, 0.1, 0.15], [2.2, 3.5, 6, 9, 5])


def celesta(f, dur, vel=1.0):
    return vel * bars_partials(f, max(dur, 1.2), [1, 2, 3.98, 6.9], [1, 0.35, 0.16, 0.06], [3.0, 5, 8, 12])


def glock(f, dur, vel=1.0):
    return vel * bars_partials(f, max(dur, 1.4), [1, 2.73, 5.2, 8.1], [1, 0.5, 0.2, 0.08], [1.8, 3, 6, 9])


def marimba(f, dur, vel=1.0):
    x = bars_partials(f, max(dur, 0.9), [1, 3.93, 9.2, 0.5], [1, 0.32, 0.08, 0.05], [5.5, 13, 22, 9])
    n = int(0.012 * SR)
    x[:n] += 0.15 * rng.standard_normal(n) * np.linspace(1, 0, n)
    return vel * x


def pluck(f, dur, vel=1.0, bright=1.0, decay=3.0):
    """Corde pincée : harmoniques qui s'éteignent d'autant plus vite qu'elles sont aiguës."""
    t = t_axis(max(dur, 0.6))
    x = np.zeros_like(t)
    for k in range(1, 16):
        if f * k > SR / 2.3:
            break
        x += (1 / k ** (1.6 - 0.5 * bright)) * np.sin(2 * np.pi * f * k * t + rng.uniform(0, 6.28)) * np.exp(-decay * (1 + 0.55 * k) * t)
    k = int(0.003 * SR)
    x[:k] *= np.linspace(0, 1, k)
    return vel * fade_edges(x)


def saw_stack(f, t, nharm=24, detune=(0.0,), bright=None):
    x = np.zeros_like(t)
    for dt in detune:
        ff = f * 2 ** (dt / 1200)
        for k in range(1, nharm + 1):
            if ff * k > SR / 2.3:
                break
            w = 1 / k
            if bright is not None:
                w *= np.exp(-k / bright) if np.isscalar(bright) else np.exp(-k / bright)
            x += w * np.sin(2 * np.pi * ff * k * t)
    return x / len(detune)


def pad(f, dur, vel=1.0):
    t = t_axis(dur + 0.6)
    x = saw_stack(f, t, nharm=10, detune=(-9, 0, 8), bright=3.5)
    x *= 1 + 0.08 * np.sin(2 * np.pi * 4.5 * t)
    return vel * 0.35 * x * env_adsr(len(t), a=0.35, d=0.3, s=0.85, r=0.6, hold=dur)


def brass(f, dur, vel=1.0):
    t = t_axis(dur + 0.15)
    e = env_adsr(len(t), a=0.02, d=0.15, s=0.75, r=0.12, hold=dur)
    bright = 2 + 9 * e
    x = np.zeros_like(t)
    for k in range(1, 18):
        if f * k > SR / 2.3:
            break
        x += (1 / k) * np.exp(-k / bright) * np.sin(2 * np.pi * f * k * t * (1 + 0.002 * np.sin(2 * np.pi * 5.5 * t)))
    return vel * 0.6 * x * e


def toy_lead(f, dur, vel=1.0):
    """Petite flûte-jouet : harmoniques impaires, léger vibrato qui arrive après l'attaque."""
    t = t_axis(dur + 0.08)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 5.8 * t) * np.clip(t / 0.25, 0, 1)
    x = np.zeros_like(t)
    for k, a in [(1, 1), (3, 0.28), (5, 0.1), (7, 0.04)]:
        x += a * np.sin(2 * np.pi * f * k * np.cumsum(vib) / SR)
    return vel * 0.5 * x * env_adsr(len(t), a=0.015, d=0.08, s=0.8, r=0.07, hold=dur)


def bass(f, dur, vel=1.0):
    t = t_axis(dur + 0.05)
    e = env_adsr(len(t), a=0.004, d=0.12, s=0.65, r=0.05, hold=dur)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3 * f * t)
    x += 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-30 * t)  # petit « clac » d'attaque
    return vel * 0.75 * np.tanh(1.4 * x) * e


# ---------------------------------------------------------------- batterie
def _filt(x, kind, f, order=2):
    if kind == 'band':
        sos = butter(order, [f[0] / (SR / 2), f[1] / (SR / 2)], btype='band', output='sos')
    else:
        sos = butter(order, f / (SR / 2), btype=kind, output='sos')
    return sosfilt(sos, x)


def kick(vel=1.0):
    t = t_axis(0.45)
    f = 45 + 110 * np.exp(-t * 28)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    x[: int(0.004 * SR)] += 0.6 * rng.standard_normal(int(0.004 * SR))
    return vel * np.tanh(1.6 * x)


def snare(vel=1.0):
    t = t_axis(0.3)
    n = _filt(rng.standard_normal(len(t)), 'band', (1200, 7500)) * np.exp(-t * 18)
    tone = 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25)
    return vel * 0.8 * (n * 1.6 + tone)


def clap(vel=1.0):
    t = t_axis(0.25)
    env = np.zeros_like(t)
    for d in (0, 0.011, 0.022):
        i = int(d * SR)
        env[i:] += np.exp(-(t[: len(t) - i]) * 60)
    env += 0.4 * np.exp(-t * 12)
    return vel * 0.9 * _filt(rng.standard_normal(len(t)), 'band', (900, 2600)) * env


def hat(vel=1.0, open_=False):
    t = t_axis(0.35 if open_ else 0.07)
    x = _filt(rng.standard_normal(len(t)), 'high', 7500) * np.exp(-t * (9 if open_ else 55))
    return vel * 0.5 * x


def shaker(vel=1.0):
    t = t_axis(0.12)
    e = np.sin(np.pi * np.clip(t / 0.09, 0, 1)) ** 2
    return vel * 0.28 * _filt(rng.standard_normal(len(t)), 'band', (5000, 11000)) * e


def tom(f, vel=1.0):
    t = t_axis(0.35)
    ff = f * (1 + 0.5 * np.exp(-t * 20))
    return vel * 0.8 * np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 9)


def crash(vel=1.0):
    t = t_axis(1.8)
    return vel * 0.35 * _filt(rng.standard_normal(len(t)), 'high', 4000) * np.exp(-t * 2.2)


def riser(dur, vel=1.0):
    t = t_axis(dur)
    n = rng.standard_normal(len(t))
    out = np.zeros_like(t)
    seg = int(0.05 * SR)
    for i in range(0, len(t), seg):
        f = 500 + 7000 * (i / len(t)) ** 2
        out[i:i + seg] = _filt(n[i:i + seg], 'band', (f, min(f * 1.6, SR / 2.2)))
    return vel * 0.25 * out * (t / dur) ** 2


# ---------------------------------------------------------------- piste et mixage
class Track:
    """Une piste stéréo : on y pose des sons à des instants donnés, avec panoramique et départ réverb."""

    def __init__(self, seconds, tail=3.0):
        n = int((seconds + tail) * SR)
        self.dry = np.zeros((n, 2))
        self.wet = np.zeros((n, 2))
        self.side = np.zeros(n)  # enveloppe de la grosse caisse pour le « pompage »
        self.length = int(seconds * SR)

    def add(self, x, at, gain=1.0, pan=0.0, rev=0.2, bus='dry'):
        i = int(at * SR)
        if i >= len(self.dry):
            return
        x = x[: len(self.dry) - i] * gain  # (copie)
        k = min(len(x), int(0.001 * SR))
        x[:k] *= np.linspace(0, 1, k)  # montée de 1 ms : aucun clic numérique
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        tgt = self.dry if bus == 'dry' else self.pump
        tgt[i:i + len(x), 0] += x * l * 1.41
        tgt[i:i + len(x), 1] += x * r * 1.41
        if rev:
            self.wet[i:i + len(x), 0] += x * l * rev
            self.wet[i:i + len(x), 1] += x * r * rev

    def mark_kick(self, at):
        i = int(at * SR)
        n = int(0.3 * SR)
        d = np.exp(-np.arange(n) / SR * 12)
        seg = self.side[i:i + n]
        self.side[i:i + len(seg)] = np.maximum(seg, d[: len(seg)])

    def enable_pump(self):
        self.pump = np.zeros_like(self.dry)


def reverb_ir(seconds=1.8, damp=6000):
    t = t_axis(seconds)
    ir = np.zeros((len(t), 2))
    for c in range(2):
        n = rng.standard_normal(len(t)) * np.exp(-t * 6.9 / seconds)
        ir[:, c] = _filt(n, 'low', damp)
    ir[: int(0.012 * SR)] = 0  # pré-délai
    return ir / np.sqrt((ir ** 2).sum(axis=0))


def mixdown(tr, loop=True, rev_seconds=1.8, pump_depth=0.45, target_peak=0.72):
    wet = np.stack([fftconvolve(tr.wet[:, c], reverb_ir(rev_seconds)[:, c])[: len(tr.wet)] for c in range(2)], axis=1)
    out = tr.dry + 0.9 * wet
    if hasattr(tr, 'pump'):
        duck = 1 - pump_depth * tr.side
        out += tr.pump * duck[:, None]
    if loop:
        # la queue (réverb, notes tenues) revient au début : raccord de boucle parfait
        body = out[: tr.length].copy()
        tail = out[tr.length:]
        k = min(len(tail), len(body))
        body[:k] += tail[:k]
        out = body
    else:
        nz = np.where(np.abs(out).max(axis=1) > 1e-4)[0]
        out = out[: (nz[-1] + int(0.05 * SR)) if len(nz) else len(out)]
    # compression douce + limiteur
    out = np.tanh(out * 1.15) / np.tanh(1.15)
    peak = np.abs(out).max() or 1
    return out * (target_peak / peak)


def write_wav(path, x):
    import wave
    y = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())
