// Interface : écrans, dialogues (texte qui s'écrit), notifications, menus, réglages, bandes.
import { BANDES, EPISODES } from './episodes.js';
import { NB_BANDES } from './config.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor(jeu) {
    this.jeu = jeu;
    this.el = new Proxy({}, { get: (c, k) => c[k] || (c[k] = $(k)) });
    this.dlg = null;
    this.minuteurs = {};
    // Petit son et rebond sur chaque bouton de l'interface.
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (b && !b.disabled && b.id !== 'btn-oeil' && b.id !== 'btn-action') this.jeu.son.jouer('clic');
    });
    $('dialogue').addEventListener('pointerdown', (e) => { e.preventDefault(); this.avancerDialogue(); });
  }

  montrer(id, oui = true) { $(id).classList.toggle('cache', !oui); }
  visible(id) { return !$(id).classList.contains('cache'); }

  // ---------- Dialogues ----------
  dialogue(lignes) {
    return new Promise((ok) => {
      this.dlg = { lignes, i: -1, ok, ecrit: true, timer: null };
      this.montrer('dialogue');
      this.avancerDialogue();
    });
  }

  avancerDialogue() {
    const d = this.dlg;
    if (!d) return;
    if (!d.ecrit) { // termine la ligne d'un coup
      clearInterval(d.timer); d.ecrit = true;
      $('dlg-texte').textContent = d.lignes[d.i][1];
      return;
    }
    d.i++;
    if (d.i >= d.lignes.length) {
      this.dlg = null; this.montrer('dialogue', false); d.ok();
      return;
    }
    const [qui, texte] = d.lignes[d.i];
    const q = $('dlg-qui');
    q.textContent = qui;
    q.className = qui === 'Noé' ? 'noe' : (qui === 'Régie' ? 'regie' : '');
    const t = $('dlg-texte');
    t.textContent = '';
    d.ecrit = false;
    let n = 0;
    const f = qui === 'Noé' ? 240 : qui === 'Régie' ? 120 : 300 + (qui.length * 37) % 200;
    d.timer = setInterval(() => {
      n += 2;
      t.textContent = texte.slice(0, n);
      if (n % 4 === 0 && texte[n] !== ' ') this.jeu.son.jouer('voix', { f });
      if (n >= texte.length) { clearInterval(d.timer); d.ecrit = true; }
    }, 28);
  }

  // ---------- Notifications ----------
  temporaire(id, texte, ms) {
    const e = $(id);
    e.textContent = texte;
    e.classList.remove('cache');
    e.style.animation = 'none'; void e.offsetWidth; e.style.animation = '';
    clearTimeout(this.minuteurs[id]);
    this.minuteurs[id] = setTimeout(() => e.classList.add('cache'), ms);
  }
  toast(t, ms = 2600) { this.temporaire('toast', t, ms); }
  astuce(t, ms = 6500) { this.temporaire('astuce', t, ms); }
  alerte(t, ms = 1400) { this.temporaire('alerte', t, ms); }

  objectif(titre, sous = '') {
    const s = $('script');
    $('script-titre').textContent = titre ? 'Script : ' + titre : '';
    $('script-sous').textContent = sous;
    s.classList.toggle('vide', !titre);
    s.classList.remove('nouveau'); void s.offsetWidth; s.classList.add('nouveau');
  }

  audimat(v, fige) {
    const r = Math.round(v);
    $('audimat-val').textContent = fige ? '—' : r;
    $('audimat-barre').style.width = (fige ? 100 : v) + '%';
    $('audimat').classList.toggle('bas', !fige && v < 20);
    $('audimat').classList.toggle('fige', !!fige);
  }

  bandes(n) { $('bandes-val').textContent = `${n}/${NB_BANDES}`; $('titre-bandes').textContent = `${n}/${NB_BANDES}`; }

  // ---------- Cartes ----------
  async carte(num, nom, heure) {
    $('carte-ep').textContent = 'ÉPISODE ' + num;
    $('carte-nom').textContent = nom;
    $('carte-heure').textContent = heure;
    this.montrer('carte');
    this.jeu.son.jouer('clap');
    await attendre(2600);
    this.montrer('carte', false);
  }

  voile(on, blanc = false) {
    const v = $('voile');
    v.classList.toggle('blanc', blanc);
    v.classList.remove('cache');
    v.style.opacity = on ? '1' : '0';
    if (!on) setTimeout(() => { if (v.style.opacity === '0') v.classList.add('cache'); }, 600);
  }

  // ---------- Listes ----------
  listeBandes(trouvees) {
    const l = $('liste-bandes');
    l.innerHTML = '';
    $('bandes-titre-val').textContent = `${trouvees.length}/${NB_BANDES}`;
    BANDES.forEach((b, i) => {
      const ok = trouvees.includes(b.id);
      const e = document.createElement('button');
      e.className = 'carte-bande';
      e.disabled = !ok;
      e.innerHTML = `<small>BANDE ${String(i + 1).padStart(2, '0')}</small>${ok ? echapper(b.titre) : '? ? ?'}`;
      if (ok) e.addEventListener('click', () => this.lireBande(b));
      l.appendChild(e);
    });
  }

  lireBande(b) {
    $('lecture-titre').textContent = `BANDE ${b.id.slice(1)} — ${b.titre}`;
    $('lecture-texte').textContent = b.texte;
    this.montrer('lecture');
  }

  listeEpisodes(debloque, choisir) {
    const l = $('liste-episodes');
    l.innerHTML = '';
    EPISODES.forEach((ep, i) => {
      const e = document.createElement('button');
      e.className = 'btn' + (i <= debloque ? '' : ' sec');
      e.disabled = i > debloque;
      e.innerHTML = `<span>${i + 1}. ${i <= debloque ? echapper(ep.nom) : '— verrouillé —'}</span><span>${ep.heure}</span>`;
      e.addEventListener('click', () => choisir(i));
      l.appendChild(e);
    });
  }

  // ---------- Réglages ----------
  lierReglages(o, appliquer) {
    const lier = (id, cle, type) => {
      const e = $(id);
      if (type === 'case') e.checked = cle === 'texte' ? o.texte > 1 : !!o[cle];
      else e.value = o[cle];
      e.addEventListener(type === 'case' || e.tagName === 'SELECT' ? 'change' : 'input', () => {
        if (type === 'case') o[cle] = cle === 'texte' ? (e.checked ? 1.2 : 1) : e.checked;
        else if (e.tagName === 'SELECT') o[cle] = e.value;
        else o[cle] = Number(e.value);
        appliquer();
      });
    };
    lier('r-musique', 'volMusique'); lier('r-effets', 'volEffets'); lier('r-sensi', 'sensi');
    lier('r-muet', 'muet', 'case'); lier('r-inverser', 'inverserY', 'case'); lier('r-secousses', 'secousses', 'case');
    lier('r-vibration', 'vibration', 'case'); lier('r-texte', 'texte', 'case'); lier('r-qualite', 'qualite');
  }
}

export function attendre(ms) { return new Promise((r) => setTimeout(r, ms)); }
function echapper(t) { return t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
