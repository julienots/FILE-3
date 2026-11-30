"""Compose et rend les musiques de Totem Clash dans totem/audio/ (OGG Vorbis).

  python3 rendre.py            # toutes les pistes
  python3 rendre.py tapis      # une seule
"""
import json, os, subprocess, sys, tempfile
import synth as S
from synth import midi, hz

ICI = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(ICI, '..', 'audio')

CH = {  # accord : (fondamentale en demi-tons depuis Do, intervalles)
    'C': (0, [0, 4, 7]), 'Dm': (2, [0, 3, 7]), 'Em': (4, [0, 3, 7]), 'E': (4, [0, 4, 7]), 'F': (5, [0, 4, 7]),
    'G': (7, [0, 4, 7]), 'Am': (9, [0, 3, 7]), 'Bb': (10, [0, 4, 7]), 'C7': (0, [0, 4, 7, 10]), 'G7': (7, [0, 4, 7, 10]),
}


def notes(chord, octave, tr=0):
    root, iv = CH[chord]
    base = 12 * (octave + 1) + root + tr
    return [base + i for i in iv]


def seq(spec, tr=0):
    """'E5:.5 G5:1 r:.5' -> [(midi|None, temps), ...]"""
    out = []
    for tok in spec.split():
        n, d = tok.split(':')
        out.append((None if n == 'r' else midi(n) + tr, float(d)))
    return out


def play_seq(trk, spec, start_beat, beat, inst, gain, pan, rev, tr=0, legato=0.92, bus='dry', octave_up=False):
    b = start_beat
    for m, d in seq(spec, tr):
        if m is not None:
            f = hz(m + (12 if octave_up else 0))
            trk.add(inst(f, d * beat * legato), b * beat, gain, pan, rev, bus)
        b += d
    return b


# ------------------------------------------------------------------ Bataille sur le tapis
MEL_A = ('E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1 '
         'A5:.5 C6:.5 E6:1 D6:.5 C6:.5 A5:1 '
         'F5:.5 A5:.5 C6:.75 A5:.25 G5:.5 F5:.5 E5:1 '
         'D5:.5 E5:.5 G5:1 r:.5 G5:.25 A5:.25 B5:1 '
         'E5:.5 G5:.5 C6:1 B5:.5 A5:.5 G5:1 '
         'A5:.5 C6:.5 E6:1 G6:.5 E6:.5 C6:1 '
         'F6:.75 E6:.25 D6:.5 C6:.5 A5:1 C6:1 '
         'B5:.5 C6:.5 D6:1 G5:1 r:1')
MEL_B = ('A5:1.5 G5:.5 F5:1 C5:1 '
         'D5:.5 E5:.5 F5:.5 G5:.5 B5:2 '
         'G5:1.5 E5:.5 B5:1 G5:1 '
         'A5:3 r:1 '
         'C6:1 A5:.5 C6:.5 F6:1 E6:1 '
         'D6:.5 C6:.5 B5:.5 A5:.5 G5:1 D6:1 '
         'E6:1 B5:.5 G5:.5 E6:1 G6:1 '
         'A6:1 G6:.5 E6:.5 D6:1 B5:1')
MEL_C = ('D6:2 F6:2 B5:2 D6:2 E6:2 G6:2 C6:4 '
         'A5:2 D6:2 G5:2 B5:2 G#5:2 B5:2 E6:4')
PROG = {'A': ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'], 'B': ['F', 'G', 'Em', 'Am', 'F', 'G', 'Em', 'G'],
        'C': ['Dm', 'G', 'C', 'Am', 'Dm', 'G', 'E', 'E']}


def drums_groove(trk, bar0, nbars, beat, busy=False, fill_last=True, four=False):
    for b in range(nbars):
        t0 = (bar0 + b) * 4
        kicks = [0, 1, 2, 3] if four else ([0, 2, 2.75] if b % 2 else [0, 1.75, 2])
        for k in kicks:
            trk.add(S.kick(1.0), (t0 + k) * beat, 0.95, 0, 0.02)
            trk.mark_kick((t0 + k) * beat)
        for s in (1, 3):
            trk.add(S.snare(0.8), (t0 + s) * beat, 0.55, 0.05, 0.18)
            trk.add(S.clap(0.8), (t0 + s) * beat, 0.4, -0.05, 0.25)
        step = 0.25 if busy else 0.5
        h = 0
        while h < 4:
            accent = 0.75 if (h % 1) == 0.5 else 0.45
            if h == 3.5:
                trk.add(S.hat(0.8, open_=True), (t0 + h) * beat, 0.5, 0.35, 0.1)
            else:
                trk.add(S.hat(accent), (t0 + h) * beat, 0.55, 0.35, 0.05)
            h += step
        if fill_last and b == nbars - 1:
            for i, f in enumerate([220, 196, 165, 140]):
                trk.add(S.tom(f), (t0 + 3 + i * 0.25) * beat, 0.6, -0.4 + i * 0.25, 0.2)


def tapis(bpm=132, tr=0, sections=('A', 'B', 'C', 'A2'), intense=False):
    beat = 60 / bpm
    nb = 8 * len(sections)
    trk = S.Track(nb * 4 * beat)
    trk.enable_pump()
    bar = 0
    for sec in sections:
        key = 'A' if sec == 'A2' else sec
        prog = PROG[key]
        t0 = bar * 4
        # ---- batterie
        if sec == 'C' and not intense:
            for b in range(8):
                tb = (bar + b) * 4
                for i in range(16):
                    trk.add(S.shaker(0.8 if i % 2 else 0.5), (tb + i * 0.25) * beat, 0.6, 0.4, 0.1)
                if b >= 4:
                    trk.add(S.kick(0.9), tb * beat, 0.9, 0, 0.02); trk.mark_kick(tb * beat)
                    trk.add(S.kick(0.9), (tb + 2) * beat, 0.9, 0, 0.02); trk.mark_kick((tb + 2) * beat)
                if b == 6:
                    for i in range(8):
                        trk.add(S.snare(0.6), (tb + i * 0.5) * beat, 0.35 + i * 0.03, 0, 0.2)
                if b == 7:
                    for i in range(16):
                        trk.add(S.snare(0.6), (tb + i * 0.25) * beat, 0.3 + i * 0.025, 0, 0.2)
            trk.add(S.riser(8 * beat), (bar + 6) * 4 * beat, 0.8, 0, 0.3)
        else:
            drums_groove(trk, bar, 8, beat, busy=(sec in ('B', 'A2') or intense), four=intense)
            trk.add(S.crash(1.0), t0 * beat, 0.7, -0.3, 0.3)
        # ---- basse, nappe, accords
        for b, c in enumerate(prog):
            tb = (bar + b) * 4
            root = notes(c, 2, tr)[0]
            if sec == 'C' and not intense:
                pat = [(0, 1.8), (2, 1.8)] if b < 4 else [(i * 0.5, 0.4) for i in range(8)]
                for p, d in pat:
                    trk.add(S.bass(hz(root), d * beat), (tb + p) * beat, 0.55, 0, 0.02, 'pump')
            elif key == 'B':
                for p in (0, 1.5, 2, 2.75, 3.5):
                    trk.add(S.bass(hz(root + (12 if p == 2.75 else 0)), 0.4 * beat), (tb + p) * beat, 0.55, 0, 0.02, 'pump')
            else:
                for i in range(8):
                    trk.add(S.bass(hz(root + (12 if i % 2 else 0)), 0.42 * beat), (tb + i * 0.5) * beat, 0.5, 0, 0.02, 'pump')
            for n, pn in zip(notes(c, 4, tr), (-0.4, 0, 0.4)):
                trk.add(S.pad(hz(n), 4 * beat), tb * beat, 0.16 if key == 'A' else 0.22, pn, 0.45, 'pump')
            if key == 'A':
                for p in (0.5, 1.5, 2.5, 3.5):
                    for n in notes(c, 4, tr):
                        trk.add(S.marimba(hz(n + 12 if n < midi('E4') + tr else n), 0.3), (tb + p) * beat, 0.16, 0.25, 0.2)
            elif key == 'B':
                arp = notes(c, 4, tr) + [notes(c, 5, tr)[0]]
                for i in range(8):
                    trk.add(S.marimba(hz(arp[i % 4]), 0.3), (tb + i * 0.5) * beat, 0.22, 0.3 - 0.08 * (i % 4), 0.25)
            else:
                arp = notes(c, 5, tr) + [notes(c, 6, tr)[0]]
                for i in range(16):
                    trk.add(S.music_box(hz(arp[(i * 3) % 4]), 0.25 * beat), (tb + i * 0.25) * beat, 0.12, 0.45 if i % 2 else -0.45, 0.5)
            if sec == 'A2' or intense:
                for n in notes(c, 4, tr):
                    trk.add(S.brass(hz(n), 0.35 * beat), tb * beat, 0.22, -0.2, 0.25)
                    trk.add(S.brass(hz(n), 0.3 * beat), (tb + 2.5) * beat, 0.16, -0.2, 0.25)
                arp = notes(c, 6, tr)
                for i in range(16):
                    trk.add(S.glock(hz(arp[i % 3]), 0.2), (tb + i * 0.25) * beat, 0.07, 0.5, 0.35)
        # ---- mélodie
        if key == 'A':
            play_seq(trk, MEL_A, t0, beat, S.toy_lead, 0.42, 0.0, 0.25, tr)
            play_seq(trk, MEL_A, t0, beat, S.marimba, 0.3, 0.1, 0.2, tr)
            if sec == 'A2' or intense:
                play_seq(trk, MEL_A, t0, beat, S.glock, 0.16, -0.15, 0.35, tr, octave_up=True)
        elif key == 'B':
            play_seq(trk, MEL_B, t0, beat, S.brass, 0.4, -0.1, 0.3, tr, legato=0.98)
            play_seq(trk, MEL_B, t0, beat, S.celesta, 0.18, 0.2, 0.35, tr, octave_up=True)
        else:
            play_seq(trk, MEL_C, t0, beat, S.glock, 0.36, 0.0, 0.5, tr)
            play_seq(trk, MEL_C, t0, beat, S.pad, 0.2, 0.0, 0.5, tr - 12)
        bar += 8
    return S.mixdown(trk, loop=True, rev_seconds=1.6, pump_depth=0.5), nb


# ------------------------------------------------------------------ La Veilleuse (menu)
MEL_V1 = ('A5:1 C6:1 F6:1.5 E6:.5 D6:1 A5:1 F5:2 D6:1 C6:.5 Bb5:.5 A5:1 F5:1 G5:1 A5:.5 Bb5:.5 C6:2 '
          'A5:1 C6:1 F6:1 A6:1 G6:1 E6:1 C6:1 E6:1 F6:1.5 D6:.5 Bb5:1 D6:1 C6:2 E5:1 G5:1')
MEL_V2 = ('A5:1 C6:1 F6:1.5 E6:.5 D6:1 A5:1 F5:2 D6:1 C6:.5 Bb5:.5 A5:1 F5:1 G5:1 A5:.5 Bb5:.5 C6:2 '
          'A5:1 C6:1 F6:1 A6:1 G6:1 E6:1 C6:1 E6:1 D6:1 C6:1 Bb5:1 G5:1 C6:1 E6:1 G6:1 Bb6:1')
PROG_V = ['F', 'Dm', 'Bb', 'C', 'F', 'Am', 'Bb', 'C'] * 2


def veilleuse(bpm=88):
    beat = 60 / bpm
    nb = 16
    trk = S.Track(nb * 4 * beat, tail=4)
    trk.enable_pump()
    for b, c in enumerate(PROG_V):
        cc = 'C7' if b == 15 else c
        tb = b * 4
        root = notes(cc, 2)[0]
        trk.add(S.pluck(hz(root), 1.5 * beat, bright=0.6, decay=2.2), tb * beat, 0.65, -0.1, 0.25)
        trk.add(S.pluck(hz(root + 7), 1.5 * beat, bright=0.6, decay=2.2), (tb + 2) * beat, 0.5, -0.1, 0.25)
        for n, pn in zip(notes(cc, 4), (-0.5, 0, 0.5)):
            trk.add(S.pad(hz(n), 4 * beat), tb * beat, 0.13, pn, 0.6, 'pump')
        arp = notes(cc, 5)
        for i in range(8):
            trk.add(S.celesta(hz(arp[[0, 1, 2, 1][i % 4]] + (12 if i in (3, 7) else 0)), 0.4 * beat), (tb + i * 0.5) * beat, 0.13, 0.45 if i % 2 else -0.45, 0.45)
        for p in (0.5, 1.5, 2.5, 3.5):
            trk.add(S.pluck(hz(notes(cc, 4)[1]), 0.3 * beat, bright=1.2, decay=6), (tb + p) * beat, 0.12, 0.3, 0.3)
        if b >= 4:
            for i in range(8):
                trk.add(S.shaker(0.9 if i % 2 else 0.5), (tb + i * 0.5) * beat, 0.5, 0.35, 0.15)
        if b >= 8:
            for k in (0, 2.5):
                trk.add(S.kick(0.7), (tb + k) * beat, 0.55, 0, 0.05); trk.mark_kick((tb + k) * beat)
            trk.add(S.snare(0.4), (tb + 3) * beat, 0.25, 0, 0.35)
    play_seq(trk, MEL_V1, 0, beat, S.music_box, 0.5, 0.05, 0.5, legato=1.0)
    play_seq(trk, MEL_V2, 32, beat, S.music_box, 0.5, 0.05, 0.5, legato=1.0)
    play_seq(trk, MEL_V2, 32, beat, S.toy_lead, 0.16, -0.1, 0.4, legato=0.95)
    return S.mixdown(trk, loop=True, rev_seconds=2.4, pump_depth=0.25), nb


# ------------------------------------------------------------------ jingles
def victoire():
    bpm = 120; beat = 60 / bpm
    trk = S.Track(6, tail=3)
    for i, n in enumerate(['G4', 'C5', 'E5']):
        trk.add(S.brass(hz(midi(n)), beat / 3 * 0.9), i * beat / 3, 0.5, 0, 0.3)
        trk.add(S.glock(hz(midi(n) + 12), 0.3), i * beat / 3, 0.25, 0.3, 0.4)
    trk.add(S.brass(hz(midi('G5')), beat * 0.9), beat, 0.5, 0, 0.3)
    trk.add(S.glock(hz(midi('G6')), 0.6), beat, 0.25, 0.3, 0.4)
    for n in ['C5', 'E5', 'G5', 'C6']:
        trk.add(S.brass(hz(midi(n)), beat * 3), beat * 2, 0.38, -0.2 + 0.13 * ['C5', 'E5', 'G5', 'C6'].index(n), 0.4)
    for i, n in enumerate(['C6', 'E6', 'G6', 'C7', 'G6', 'E6', 'G6', 'C7']):
        trk.add(S.glock(hz(midi(n)), 0.4), beat * 2 + i * beat / 4, 0.2, 0.4, 0.5)
    for i in range(12):
        trk.add(S.tom(98, 0.6 + i * 0.03), beat * 0.5 + i * beat / 8, 0.5, 0, 0.2)
    trk.add(S.kick(1), beat * 2, 0.9, 0, 0.1)
    trk.add(S.crash(1), beat * 2, 0.8, 0, 0.4)
    trk.add(S.bass(hz(midi('C2')), beat * 3), beat * 2, 0.7, 0, 0.1)
    return S.mixdown(trk, loop=False, rev_seconds=2.2), None


def defaite():
    bpm = 90; beat = 60 / bpm
    trk = S.Track(6, tail=3)
    for i, (n, d) in enumerate([('G4', 1), ('F#4', 1), ('F4', 1), ('E4', 2.5)]):
        at = sum([1, 1, 1][:i]) * beat
        trk.add(S.brass(hz(midi(n)), d * beat * 0.95), at, 0.45, 0, 0.35)
        trk.add(S.toy_lead(hz(midi(n) + 12), d * beat * 0.9), at, 0.14, 0.2, 0.4)
    for n, pn in zip(notes('Am', 3), (-0.4, 0, 0.4)):
        trk.add(S.pad(hz(n), 3 * beat), 3 * beat, 0.25, pn, 0.5)
    trk.add(S.pluck(hz(midi('A1')), 2 * beat, bright=0.4, decay=1.5), 3 * beat, 0.8, 0, 0.2)
    trk.add(S.music_box(hz(midi('A5')), 1.0), 5.2 * beat, 0.25, 0.3, 0.6)
    return S.mixdown(trk, loop=False, rev_seconds=2.4), None


PISTES = {
    'veilleuse': (lambda: veilleuse(88), 88, True),
    'tapis': (lambda: tapis(132), 132, True),
    'aube': (lambda: tapis(146, tr=2, sections=('A', 'A2'), intense=True), 146, True),
    'victoire': (victoire, 120, False),
    'defaite': (defaite, 90, False),
}


def main(names):
    os.makedirs(AUDIO, exist_ok=True)
    meta_path = os.path.join(AUDIO, 'pistes.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for name in names:
        fn, bpm, loop = PISTES[name]
        audio, bars = fn()
        with tempfile.TemporaryDirectory() as d:
            wav = os.path.join(d, name + '.wav')
            S.write_wav(wav, audio)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libvorbis', '-q:a', '5', os.path.join(AUDIO, name + '.ogg')], check=True)
        meta[name] = {'bpm': bpm, 'mesures': bars, 'boucle': loop, 'secondes': round(len(audio) / S.SR, 3)}
        print(f'{name}: {len(audio) / S.SR:.2f} s')
    json.dump(meta, open(meta_path, 'w'), indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main(sys.argv[1:] or list(PISTES))
