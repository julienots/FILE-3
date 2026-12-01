// L'IA réfléchit dans un fil séparé pour que l'écran reste fluide.
import { choisirCoup } from './ia.js';
import { etatValide } from './regles.js';

self.onmessage = (e) => {
  const { id, etat, niveau } = e.data;
  const s = etatValide(etat);
  let coup = null;
  try { if (s) coup = choisirCoup(s, niveau); } catch (err) { coup = null; }
  self.postMessage({ id, coup });
};
