// Génère le gouffre (déterministe) et l'écrit dans js/niveau-data.js. Usage : node outils/generer-niveau.mjs
import { writeFileSync } from 'node:fs';
import { generer } from '../js/generateur.js';
const t0 = Date.now();
const n = generer({ graine: 7, journal: (m) => console.log(m) });
const json = JSON.stringify(n, (k, v) => (k === '_q' ? undefined : v));
writeFileSync(new URL('../js/niveau-data.js', import.meta.url),
  `// Fichier généré par outils/generer-niveau.mjs : ne pas modifier à la main.\nexport const NIVEAU = ${json};\n`);
console.log(`${n.solides.length} solides, ${n.zones.length} zones, ${n.dangers.length} dangers, ${n.lanternes.length} lanternes — ${((Date.now() - t0) / 1000).toFixed(1)} s`);
