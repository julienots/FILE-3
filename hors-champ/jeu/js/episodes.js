// Distribution, bandes de tournage et scénario des 5 épisodes.
// Chaque épisode est une fonction asynchrone qui « attend » le joueur (objectifs, dialogues, zones).
import * as THREE from 'three';

const V = (x, z) => new THREE.Vector3(x, 0, z);
const PI = Math.PI;

const REPLIQUE_RIBOT = 'Bonjour Noé ! Belle journée, comme d\'habitude !';

function cercle(cx, cz, r, n, depart = 0, sens = 1) {
  const l = [];
  for (let i = 0; i < n; i++) { const a = depart + sens * i / n * PI * 2; l.push(V(cx + Math.cos(a) * r, cz + Math.sin(a) * r)); }
  return l;
}

// ---------- Distribution ----------
export function distribution(monde) {
  const d = [
    { id: 'ribot', n: 0, nom: 'Mme Ribot', pos: V(-8.6, 34), yaw: PI / 2, geste: 'arrose', tenue: ['#c96a4a', '#2f4a3e', '#d9d0bd'], peau: '#f0c9a5', repliques: [REPLIQUE_RIBOT] },
    { id: 'facteur', n: 1, nom: 'M. Ferrand, le facteur', pos: V(4.8, 44), chemin: [V(4.8, 4), V(4.8, 44)], vitesse: 1.3, tenue: ['#3c5fb0', '#2B2233', '#2a1b14'], repliques: ['Pas de courrier pour toi aujourd\'hui, Noé ! Comme d\'habitude !'] },
    { id: 'joggeur', n: 2, nom: 'Le joggeur', pos: V(-4.9, 42), chemin: [V(-4.9, 0), V(-4.9, 42)], vitesse: 2.8, repliques: ['Belle… journée… Noé…'] },
    { id: 'dalbret', n: 3, nom: 'M. Dalbret', pos: V(8.6, 26), yaw: -PI / 2, geste: 'salue', repliques: ['Salut voisin ! Tu as bien dormi ? Tu dors toujours bien. On le sait.'] },
    { id: 'voisine', n: 4, nom: 'Mme Lenoir', pos: V(-8.6, 12), yaw: PI / 2, geste: 'salue', repliques: ['Oh, Noé ! Tu as l\'air… normal. C\'est très bien. Reste normal.'] },
    { id: 'serveur', n: 5, nom: 'Bastien, le serveur', pos: V(-18.6, -13), yaw: PI / 2, tenue: ['#F6F1E7', '#2B2233', '#1d1418'], repliques: ['Comme d\'habitude, Noé ?'] },
    { id: 'cliente1', n: 6, nom: 'Une cliente', pos: V(-14.3, -10), yaw: -PI / 2, assis: true, repliques: ['Chut. Il nous regarde.'] },
    { id: 'cliente2', n: 7, nom: 'Un client', pos: V(-12.3, -18), yaw: -PI / 2, assis: true, repliques: ['Ce café est délicieux. (La tasse est vide.)'] },
    { id: 'prom1', n: 8, nom: 'Une promeneuse', pos: V(5, -18), chemin: cercle(0, -18, 5, 10, 0, 1), vitesse: 1.1, repliques: ['Quelle belle place ! Comme d\'habitude !'] },
    { id: 'prom2', n: 9, nom: 'Un promeneur', pos: V(-5, -18), chemin: cercle(0, -18, 5.6, 10, PI, -1), vitesse: 1.0, repliques: ['On se connaît ? Non. Si. Bien sûr. Bonjour Noé.'] },
    { id: 'banc', n: 10, nom: 'Un homme sur le banc', pos: V(-6, -10.6), yaw: 0, assis: true, repliques: ['Je suis assis ici depuis la saison 3.'] },
    { id: 'boulangere', n: 11, nom: 'Lulu, la boulangère', pos: V(14.4, -15), yaw: -PI / 2, geste: 'salue', tenue: ['#F6F1E7', '#c96a4a', '#c9a877'], repliques: ['Une baguette, Noé ? Elle est fraîche. Elle est toujours fraîche. Elle est en mousse.'] },
    { id: 'maitresse', n: 12, nom: 'Mlle Achard, la maîtresse', pos: V(-5.6, -49.5), yaw: -PI / 2, tenue: ['#7FB8A4', '#2B2233', '#2a1b14'], repliques: ['Assieds-toi, Noé. Tout le monde t\'attendait.'] },
    { id: 'chef', n: 22, nom: 'Le chef de plateau', pos: V(30, -101), yaw: PI, tenue: ['#18131c', '#18131c', '#111111'], visage: 'casque', repliques: ['Retourne sur le plateau, Noé. On reprend dans cinq.'] },
  ];
  monde.points.places.forEach((p, i) => d.push({ id: 'eleve' + i, n: 13 + i, nom: 'Un voisin', pos: p.clone(), yaw: PI / 2, assis: true, repliques: ['Oui, Noé reste.'] }));
  for (let i = 0; i < 8; i++) d.push({ id: 'gym' + i, n: 30 + i, nom: 'Figurant ' + (9 + i), pos: V(-6 + (i % 4) * 4, -59 + Math.floor(i / 4) * 4), yaw: 0, repliques: ['Pas par là, Noé.'] });
  for (let i = 0; i < 6; i++) d.push({ id: 'mur' + i, n: 40 + i, nom: 'Figurant hors rôle', pos: V(-20 + i * 7, -126.8), yaw: PI, repliques: ['…bonjour Noé… belle journée… bonjour Noé…'] });
  for (let i = 0; i < 5; i++) d.push({ id: 'garde' + i, n: 50 + i, nom: 'Figurant', pos: V(-2.4 + i * 1.2, -106.6), yaw: 0, repliques: ['La Régie est fermée, Noé. Comme d\'habitude.'] });
  return d;
}

// ---------- Les 30 bandes ----------
// cond : null (toujours visible), 'regard' (seulement en regardant la caméra), 'coupe' (caméra coupée)
export const BANDES = [
  ['b01', [3, 0.65, 53.6], null, 'Naissance en direct', 'Jour 1, 21 h 04. Le bébé est né à l\'antenne devant 41 millions de spectateurs. Le réalisateur a pleuré, puis il a dit : « On garde la prise. »'],
  ['b02', [-3.6, 0.95, 55], 'regard', 'Le réveil', 'Note de production : « Le réveil de Noé sonne à 07:42 depuis 29 ans. Ne jamais changer l\'heure : le public a ses habitudes. »'],
  ['b03', [5.4, 0.3, 45], null, 'Courrier des fans', '« Cher Noé, je te regarde manger tes céréales tous les matins. Tu es ma seule famille. Ne change jamais. » — Une spectatrice'],
  ['b04', [-13.6, 0.3, 36.5], null, 'Contrat n°3', 'Contrat de figurante — Mme Ribot. Rôle : voisine. Réplique unique : « Bonjour Noé ! Belle journée, comme d\'habitude ! » Interdit de dire autre chose. Interdit de cligner trop longtemps.'],
  ['b05', [-13.6, 0.3, 9.5], 'coupe', 'La plante', 'Journal d\'un figurant : « Ça fait onze ans que j\'arrose la même plante en plastique. Hier, Noé m\'a regardé dans les yeux. J\'ai failli lui répondre pour de vrai. »'],
  ['b06', [20, 0.3, 66], null, 'Dimensions', 'Plan de tournage : « Clairval mesure 80 mètres sur 145. Au-delà, il y a le ciel. Le ciel est un mur, peint en bleu n°7. »'],
  ['b07', [13.6, 0.3, 23.5], 'regard', 'Consigne joggeur', 'Mémo : « Si le sujet s\'approche des façades, envoyez le joggeur. Le joggeur sait quoi faire. »'],
  ['b08', [-25, 0.3, 32], null, 'Les arbres', 'Courrier de la régie : « Les arbres du fond sont en contreplaqué. Merci de ne pas les arroser. »'],
  ['b09', [0, 0.85, -15.2], null, 'Audience', 'Rapport d\'audience : « Épisode 10 950, Noé boit un café : 38 % de part d\'audience. Le café reste notre meilleur rendez-vous. »'],
  ['b10', [9, 0.3, -14.4], null, 'Sponsors', 'Affiche décollée : « 30 ans de Noé ! Merci à nos sponsors : Céréales Soleil, Café Plaisir… et vous, chers voisins. »'],
  ['b11', [18.2, 0.3, -12], 'coupe', 'Le pain', 'Note : « Le pain de la boulangerie est en mousse depuis la saison 4. Personne n\'a jamais rien acheté. »'],
  ['b12', [6, 0.6, -26.6], 'regard', 'Consigne n°1', 'Consigne aux figurants : « Quand Noé regarde la caméra, figez-vous. S\'il insiste, souriez plus fort. »'],
  ['b13', [-20.4, 1.3, -10.6], null, 'Comme d\'habitude', 'Carnet du serveur : « Il commande toujours "comme d\'habitude". Je ne sais pas ce qu\'est l\'habitude. Il n\'y a rien dans la tasse. Il n\'y a jamais rien eu. »'],
  ['b14', [-12.4, 0.95, -26], 'coupe', 'Inventaire', 'Inventaire de la réserve : 5 têtes de rechange (Mme Ribot), 12 sourires, 1 lettre d\'amour (scénarisée), 0 café.'],
  ['b15', [-22.2, 0.3, -24], null, 'Fiche technique', 'L\'Œil : drone caméra. Suit le sujet à 3,4 m. Ne cligne pas. Ne dort pas. Ne doit jamais être vu de face.'],
  ['b16', [-11.5, 0.8, -51.6], null, 'Rédaction', 'Cahier d\'élève : « Sujet : Qui est Noé ? Noé est notre ami. Noé est notre travail. Noé ne doit jamais partir. »'],
  ['b17', [-12.8, 0.3, -44.2], 'regard', 'Le vote', 'Procès-verbal : « Faut-il dire la vérité à Noé ? Oui : 0. Non : 214. Abstention : 1 (licenciée). »'],
  ['b18', [12.4, 2.1, -48], null, 'Démission', 'Lettre jamais envoyée : « Je ne peux plus jouer la maîtresse d\'un homme de 29 ans qui croit encore aux réunions de quartier. » — A.'],
  ['b19', [-8, 1.3, -61.4], null, 'Salle de pause', 'Note du chef de plateau : « Le gymnase sert de salle de pause. Les figurants y attendent entre deux scènes. Debout. Sans parler. Toute la nuit. »'],
  ['b20', [11, 0.3, -61], 'coupe', 'Feuille de service', 'Figurant 9 : 9 412 prises. Figurant 12 : 9 410 prises. Noé : 1 prise. Noé ne refait jamais rien. Il vit.'],
  ['b21', [0, 0.3, -69], null, 'Gravé', 'Message gravé dans le contreplaqué : « La sortie est peinte, mais la peinture s\'écaille. Cherche le bleu qui n\'est pas du ciel. »'],
  ['b22', [-24, 0.3, -88.4], null, 'Étiquette', 'Pull rouge, modèle Noé. Taille adulte (x 41), taille enfant (x 60), taille bébé (x 12).'],
  ['b23', [-39.3, 0.95, -96], null, '« À demain »', 'Lettre de la mère de Noé (actrice, saisons 1 à 6) : « Je n\'avais pas le droit de lui dire au revoir. Alors je lui ai dit "à demain". Ce n\'était pas dans le texte. »'],
  ['b24', [-30, 0.3, -102.5], 'regard', 'Le miroir', '« Si tu lis ceci dans le miroir, regarde au-dessus de ton épaule. Il a toujours été là. »'],
  ['b25', [21, 2.55, -97.5], null, 'Version 31', 'Script de l\'épisode final (version 31) : « Noé reste. Noé reste toujours. Fin de la saison. Début de la saison. »'],
  ['b26', [36, 0.3, -120], 'coupe', 'Sécurité', 'Note de la sécurité : « Les figurants hors rôle ne doivent pas approcher le sujet dans le noir. Ils ne savent plus faire semblant. »'],
  ['b27', [-14, 0.3, -112], null, 'Dernière mesure', 'Audience, dernière mesure : 0 spectateur. Depuis combien de temps ? Personne n\'ose vérifier. On continue de tourner.'],
  ['b28', [6.5, 1.05, -122.3], null, 'Le choix', 'Bloc-notes du réalisateur : « S\'il me trouve un jour, je lui laisserai le choix. C\'est la seule chose qu\'on ne lui a jamais écrite. »'],
  ['b29', [-8.5, 0.3, -124.5], 'regard', 'Plan d\'urgence', '« En cas de fin de diffusion : éteindre le ciel, ouvrir les portes, ne pas suivre le sujet. »'],
  ['b30', [8.5, 0.3, -113], 'coupe', 'Dernière bande', 'On y voit la Régie, filmée de dos. Un drone rouge flotte derrière le réalisateur. Il n\'a jamais su qu\'il était filmé, lui aussi.'],
].map(([id, p, cond, titre, texte]) => ({ id, pos: new THREE.Vector3(p[0], p[1], p[2]), cond, titre, texte }));

const VILLE = ['ribot', 'facteur', 'joggeur', 'dalbret', 'voisine', 'serveur', 'cliente1', 'cliente2', 'prom1', 'prom2', 'banc', 'boulangere'];

// Zones « hors script » : derrière les façades et dans la réserve (l'Audimat baisse, la régie n'aime pas ça).
export function horsScript(p) {
  if (p.z > 3 && p.z < 46 && Math.abs(p.x) > 11.8) return true;
  if (p.x > 16.3 && p.z > -23 && p.z < -11) return true;
  if (p.x < -21 && p.z > -28 && p.z < -6) return true;
  if (p.x > -21 && p.x < -11 && p.z < -21.1 && p.z > -27) return true; // réserve du café
  return false;
}

// ---------- Épisodes ----------
export const EPISODES = [
  { nom: 'Le Quartier', heure: '07:42', joue: ep1 },
  { nom: 'La Place', heure: '07:42', joue: ep2 },
  { nom: 'L\'École', heure: '18:00', joue: ep3 },
  { nom: 'Les Coulisses', heure: '--:--', joue: ep4 },
  { nom: 'La Régie', heure: '--:--', joue: ep5 },
];

async function ep1(c) {
  c.cast(VILLE);
  c.ciel('jour');
  c.placer(c.p.depart, PI);
  c.portes({ reserve: false, bureau: false, gymnase: false, secours: false, cyclo: false, regie: false });
  c.coupureAutorisee(false);
  await c.titre(1, 'Le Quartier', '07:42');
  c.musique('sitcom');
  c.son('radio');
  await c.dialogue([['Radio', 'Bonjour Clairval ! Il est 7 h 42, il fait beau, comme tous les jours !'], ['Radio', 'Et un grand bonjour à Noé, bien sûr. Tout le monde t\'aime, Noé !']]);
  c.astuce('Glisse à gauche pour marcher, à droite pour tourner la vue.');
  c.objectif('Sortir de la maison');
  await c.zone(c.p.porteMaison, 2);
  c.checkpoint(V(0, 45), PI);
  c.objectif('Prendre le courrier');
  await c.interagir(c.p.boiteLettres, 'Ouvrir');
  c.son('rires', { v: 0.5 });
  await c.dialogue([['Lettre', '« Cher Noé, nous t\'aimons tous. Ne change jamais. — Tes amis »'], ['Noé', 'Pas de timbre. Pas d\'adresse. Comme hier.']]);
  c.objectif('Saluer Mme Ribot');
  await c.parler('ribot');
  await c.dialogue([['Mme Ribot', REPLIQUE_RIBOT], ['Noé', 'Bonjour madame Ribot. Encore vos fleurs ?'], ['Mme Ribot', REPLIQUE_RIBOT], ['Noé', '… Vous venez de le dire. Exactement pareil.']]);
  c.son('rires', { v: 0.6 });
  c.audimat(10);
  c.objectif('Aller au café de la Place');
  await c.zone(V(0, 7), 5);
  c.perche();
  await c.attendre(2.2);
  await c.dialogue([['Noé', 'C\'était quoi, ça ? Un… micro ? Dans le ciel ?']]);
  await c.zone(V(-10.2, -17), 2.6);
  c.checkpoint(V(-12, -17), -PI / 2);
  c.objectif('Commander « comme d\'habitude »');
  await c.parler('serveur');
  await c.dialogue([['Bastien', 'Comme d\'habitude, Noé ?'], ['Noé', 'Comme d\'habitude.'], ['Bastien', 'COMME D\'HABITUDE !']]);
  c.son('rires');
  c.audimat(10);
  await c.attendre(1);
  c.tv(true);
  c.son('stinger');
  await c.dialogue([['Télé', '« … et on retrouve Noé, en direct du Café de la Place ! »']]);
  c.objectif('Regarder la télé');
  await c.interagir(c.p.tvCafe, 'Regarder', { r: 3 });
  await c.cine(V(-17, 1.8, -17.5), V(-17, 2.4, -20.6), 2.8);
  await c.dialogue([['Noé', 'C\'est… moi. Filmé de dos. En ce moment.'], ['Noé', 'Alors ce qui est derrière moi, c\'est…']]);
  c.finCine();
  c.astuce('Maintiens le bouton ŒIL (ou R) pour te retourner vers la caméra.');
  c.objectif('Se retourner vers la caméra');
  await c.regard(1.6);
  await c.incident();
  await c.dialogue([['Régie', 'Noé… On ne regarde pas l\'objectif.'], ['Régie', 'On reprend. Depuis le début.']]);
  await c.finEpisode(0);
}

async function ep2(c) {
  c.cast(VILLE);
  c.ciel('jour');
  c.placer(c.p.depart, PI);
  c.portes({ reserve: false, bureau: false, gymnase: false, secours: false, cyclo: false, regie: false });
  c.coupureAutorisee(false);
  await c.titre(2, 'La Place', '07:42');
  c.musique('sitcom');
  c.malaise(0.15);
  c.son('radio');
  await c.dialogue([['Radio', 'Bonjour Clairval… Il est 7 h 42… il fait beau… comme tous les jours.'], ['Noé', 'Hier, il y avait quelque chose derrière moi. Ça me suit encore. J\'entends son moteur.'], ['Noé', 'Une caméra, ça a forcément un câble.']]);
  c.astuce('Regarder la caméra fait baisser l\'AUDIMAT, mais révèle ce qu\'on te cache (marques au sol, bandes).');
  c.checkpoint(V(0, 45), PI);
  let n = 0;
  c.objectif('Débrancher les boîtiers de l\'Œil (0/3)', 'Ils sont cachés derrière le décor.');
  const boites = ['ŒIL-01', 'ŒIL-02', 'ŒIL-03'];
  await Promise.all(boites.map(async (b) => {
    await c.interagir(c.obj[b].pos, 'Débrancher', { r: 1.6, maintenir: 1.0 });
    n++;
    c.debrancher(b);
    c.objectif(`Débrancher les boîtiers de l'Œil (${n}/3)`, 'Ils sont cachés derrière le décor.');
  }));
  c.bloqueur('serveur', V(-13, -20.2));
  c.porteSiCoupe('reserve');
  c.zoneInterdite((p) => p.x > -21 && p.x < -11 && p.z < -21.1 && p.z > -27);
  await c.coupure(true);
  await c.dialogue([['Noé', 'Plus de musique. Plus de soleil.'], ['Noé', 'Et plus personne ne sourit.']]);
  c.astuce('Caméra coupée : ils n\'avancent que quand tu ne les regardes pas.');
  c.coupureAutorisee(true, boites);
  c.objectif('Entrer dans la réserve du café avant le retour de l\'Œil', 'La porte PRIVÉ ne s\'ouvre que caméra coupée.');
  await c.interagir(c.p.reserve, 'Fouiller', { r: 1.8, cond: () => c.horsAntenne });
  c.donnerPince();
  await c.dialogue([['Noé', 'Des têtes. Des têtes de Mme Ribot, sur une étagère.'], ['Noé', 'Et une pince coupante. Avec ça, je peux couper l\'Œil à n\'importe quel boîtier.']]);
  c.objectif('Sortir de la réserve avant le retour de l\'Œil');
  await c.quand(() => !c.horsAntenne);
  await c.quand(() => !c.dansInterdit());
  await c.dialogue([['Régie', 'Noé. On ne coupe pas l\'Œil.'], ['Régie', 'Jamais.']]);
  c.bloqueur('serveur', null);
  await c.finEpisode(1);
}

async function ep3(c) {
  c.cast([...VILLE.filter((i) => !['prom1', 'prom2', 'banc', 'joggeur'].includes(i)), 'maitresse', ...Array.from({ length: 9 }, (_, i) => 'eleve' + i), ...Array.from({ length: 8 }, (_, i) => 'gym' + i)]);
  c.ciel('soir');
  c.placer(V(0, -6), PI);
  c.portes({ reserve: false, bureau: false, gymnase: false, secours: false, cyclo: false, regie: false });
  c.coupureAutorisee(true, ['ŒIL-01', 'ŒIL-02', 'ŒIL-03', 'ŒIL-04']);
  await c.titre(3, 'L\'École', '18:00');
  c.musique('sitcom');
  c.malaise(0.35);
  c.checkpoint(V(0, -6), PI);
  await c.dialogue([['Haut-parleur', 'Réunion de quartier à 18 heures ! Tout le monde à l\'école ! Noé aussi ! Surtout Noé !']]);
  c.objectif('Aller à la réunion, dans la classe de l\'école');
  await c.zone(V(-5.2, -46), 1.8);
  c.checkpoint(V(-2, -46), -PI / 2);
  c.applaudir(true);
  c.son('applaudissements');
  await c.attendre(2.2);
  c.applaudir(false);
  await c.dialogue([['Mlle Achard', 'Bienvenue, Noé ! Ce soir, on vote.'], ['Mlle Achard', 'Qui veut que Noé reste à Clairval… pour toujours ?']]);
  c.mainsLevees(true);
  c.son('rires-faux');
  await c.attendre(1.5);
  await c.dialogue([['Mlle Achard', 'Unanimité ! Comme d\'habitude !'], ['Noé', 'Et si moi, je veux partir ?']]);
  c.mainsLevees(false);
  c.musique(null);
  c.son('fige');
  await c.attendre(1.2);
  await c.dialogue([['Mlle Achard', '…'], ['Mlle Achard', 'Personne ne part de Clairval, Noé.']]);
  c.musique('sitcom'); c.malaise(0.5);
  c.objectif('Fouiller le bureau de la maîtresse', 'Il est fermé à l\'antenne. Un boîtier (ŒIL-04) est dehors, contre le mur est.');
  c.porteSiCoupe('reserve');
  c.porteSiCoupe('bureau');
  await c.interagir(c.p.bureau, 'Lire', { r: 1.8 });
  c.son('stinger');
  await c.dialogue([['Plan', 'PLAN DU PLATEAU — Sortie de secours : par le gymnase, puis la PORTE PEINTE dans le ciel, côté nord.'], ['Noé', 'Une porte… dans le ciel.']]);
  c.porteSiCoupe('bureau', false);
  c.portes({ bureau: true, gymnase: true });
  c.checkpoint(V(0, -47), PI);
  c.zoneInterdite((p) => p.z < -50.2 && p.z > -64 && Math.abs(p.x) < 14);
  c.objectif('Traverser le gymnase jusqu\'à la sortie de secours', 'Les figurants y attendent. Dans le noir, ne les quitte pas des yeux.');
  c.porteSiCoupe('secours');
  await c.zone(c.p.derriereEcole, 2.5);
  c.porteSiCoupe('secours', false);
  c.portes({ secours: true });
  c.zoneInterdite(null);
  c.checkpoint(c.p.derriereEcole, PI);
  c.objectif('Trouver la porte peinte dans le ciel');
  await c.interagir(c.p.portePeinte, 'Pousser le ciel', { r: 2.2 });
  c.portes({ cyclo: true });
  c.son('porte');
  await c.cine(V(8, 2.2, -70), V(8, 1.5, -80), 1.5);
  await c.dialogue([['Noé', 'Le ciel… s\'ouvre.'], ['Noé', 'Derrière, il n\'y a que des planches. Et du noir.']]);
  c.finCine();
  await c.finEpisode(2);
}

async function ep4(c) {
  c.cast(['chef', ...Array.from({ length: 6 }, (_, i) => 'mur' + i), ...Array.from({ length: 5 }, (_, i) => 'garde' + i)]);
  c.ciel('coulisses');
  c.placer(c.p.coulisses, PI);
  c.portes({ reserve: false, bureau: true, gymnase: true, secours: true, cyclo: true, regie: false });
  c.coupureAutorisee(true, ['ŒIL-01', 'ŒIL-02', 'ŒIL-03', 'ŒIL-04', 'ŒIL-05', 'ŒIL-06']);
  c.interlude(true);
  c.porteSiCoupe('reserve');
  await c.titre(4, 'Les Coulisses', 'INTERLUDE');
  c.musique('coulisses');
  c.checkpoint(c.p.coulisses, PI);
  await c.dialogue([['Régie', 'Mesdames et messieurs, nous revenons dans un instant.'], ['Noé', 'Il me suit toujours. Même ici.']]);
  c.objectif('Trouver la loge de Noé');
  await c.zone(c.p.loge, 3.5);
  c.miroir(true);
  c.objectif('Se regarder dans le miroir');
  await c.interagir(new THREE.Vector3(-38.6, 0, -98), 'Se regarder', { r: 2 });
  await c.cine(V(-37.4, 1.75, -97.4), V(-39.85, 1.65, -98), 3);
  c.son('stinger');
  await c.dialogue([['Noé', 'Dans le miroir. Au-dessus de mon épaule.'], ['Noé', 'Il a toujours été là. Toute ma vie. À trois mètres.']]);
  c.finCine();
  c.mannequinsTournent();
  c.objectif('Prendre le badge de la Régie', 'Le chef de plateau le garde. Coupe l\'Œil (ŒIL-05, près de la loge).');
  c.bloqueur('chef', V(30, -99));
  await c.interagir(new THREE.Vector3(31.2, 1.2, -102.4), 'Prendre le badge', { r: 1.9, cond: () => c.horsAntenne });
  c.son('bande');
  await c.dialogue([['Noé', 'Le badge. « RÉGIE — ACCÈS TOTAL ».']]);
  c.bloqueur('chef', null);
  for (let i = 0; i < 5; i++) c.bloqueur('garde' + i, V(-2.4 + i * 1.2, -108.6));
  c.porteSiCoupe('regie');
  c.objectif('Entrer dans la Régie', 'Des figurants gardent la porte. Coupe l\'Œil (ŒIL-06).');
  await c.zone(V(0, -112), 1.8);
  c.porteSiCoupe('regie', false);
  c.portes({ regie: true });
  c.interlude(false);
  await c.finEpisode(3);
}

async function ep5(c) {
  c.cast([]);
  c.ciel('coulisses');
  c.placer(V(0, -112), PI);
  c.portes({ reserve: false, bureau: true, gymnase: true, secours: true, cyclo: true, regie: true });
  c.coupureAutorisee(true, ['ŒIL-01', 'ŒIL-02', 'ŒIL-03', 'ŒIL-04', 'ŒIL-05', 'ŒIL-06']);
  c.porteSiCoupe('reserve');
  c.interlude(true);
  await c.titre(5, 'La Régie', 'EN DIRECT');
  c.musique('regie');
  c.direct(true);
  c.checkpoint(V(0, -112), PI);
  await c.dialogue([
    ['Régie', 'Bonjour, Noé. Personne n\'était jamais venu jusqu\'ici.'],
    ['Régie', 'Regarde les écrans. C\'est toi. C\'est ce que le monde voit depuis vingt-neuf ans.'],
    ['Noé', 'Où êtes-vous ? Montrez-vous.'],
    ['Régie', 'Tu as le choix, Noé. C\'est la seule chose qu\'on ne t\'a jamais écrite.'],
  ]);
  c.objectif('Choisir', 'Le fauteuil, le levier… ou l\'Œil de réserve.');
  const choix = await Promise.race([
    c.interagir(c.p.fauteuil, 'S\'asseoir', { r: 1.6 }).then(() => 'rester'),
    c.interagir(c.p.levier, 'Fin de diffusion', { r: 1.6, maintenir: 1.2 }).then(() => 'fin'),
    c.interagir(c.p.oeilReserve, 'Retourner l\'Œil', { r: 1.8, cond: () => c.toutesBandes(), refus: () => `Il manque des bandes (${c.nbBandes()}/30).` }).then(() => 'horschamp'),
  ]);
  await c.fin(choix);
}
