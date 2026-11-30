"""Tests des musiques rendues : durée exacte, pas de saturation, boucles sans coupure."""
import json, os, subprocess, unittest
import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__))
AUDIO = os.path.join(ICI, '..', 'audio')
SR = 44100

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2)

class Musiques(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with open(os.path.join(AUDIO, 'pistes.json')) as f:
            cls.pistes = json.load(f)

    def test_toutes_les_pistes_existent(self):
        for nom in ['veilleuse', 'tapis', 'aube', 'victoire', 'defaite']:
            self.assertIn(nom, self.pistes)
            self.assertTrue(os.path.exists(os.path.join(AUDIO, nom + '.ogg')), nom)

    def test_duree_exacte_des_boucles(self):
        for nom, p in self.pistes.items():
            if not p['boucle']:
                continue
            attendu = p['mesures'] * 4 * 60 / p['bpm']
            a = decode(os.path.join(AUDIO, nom + '.ogg'))
            self.assertAlmostEqual(len(a) / SR, attendu, delta=0.03, msg=nom)

    def test_pas_de_saturation_et_pas_de_silence(self):
        for nom in self.pistes:
            a = decode(os.path.join(AUDIO, nom + '.ogg'))
            self.assertLess(np.abs(a).max(), 1.0, nom)
            self.assertGreater(np.sqrt((a ** 2).mean()), 0.04, nom + ' trop faible')

    def test_boucles_sans_coupure(self):
        for nom, p in self.pistes.items():
            if not p['boucle']:
                continue
            a = decode(os.path.join(AUDIO, nom + '.ogg'))
            n = SR // 2
            debut, fin = np.sqrt((a[:n] ** 2).mean()), np.sqrt((a[-n:] ** 2).mean())
            self.assertGreater(min(debut, fin) / max(debut, fin), 0.25, nom + ' : niveau très différent au raccord')
            saut = np.abs(a[0] - a[-1]).max()
            self.assertLess(saut, 0.25, nom + ' : clic au raccord')

if __name__ == '__main__':
    unittest.main()
