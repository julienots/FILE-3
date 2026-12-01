// Parties automatiques : vérifie que les règles tiennent et mesure l'IA.
import { nouvellePartie, coupsLegaux, jouer, verifierBlocage, compter } from '../www/js/regles.js';
import { choisirCoup } from '../www/js/ia.js';
const [nA, nB, parties] = [process.argv[2]||'moyen', process.argv[3]||'facile', +(process.argv[4]||10)];
const res = {}; let coupsTot=0, tmax=0;
for (let g=0; g<parties; g++){
  let s = nouvellePartie();
  while(!s.gagnant){
    const t=performance.now();
    const c = choisirCoup(s, s.trait===1? (g%2?nB:nA) : (g%2?nA:nB));
    tmax=Math.max(tmax, performance.now()-t);
    if(!c) throw new Error('aucun coup');
    if(!coupsLegaux(s).some(x=>JSON.stringify(x)===JSON.stringify(c))) throw new Error('coup illégal');
    s = verifierBlocage(jouer(s,c).s); coupsTot++;
  }
  const w = s.gagnant===2?'nul': ((s.gagnant===1) === (g%2===0) ? nA+'(A)' : nB+'(B)');
  const key = w+' '+s.raison; res[key]=(res[key]||0)+1;
}
console.log(res, 'coups moyens', (coupsTot/parties).toFixed(1), 'temps max ms', tmax.toFixed(0));
