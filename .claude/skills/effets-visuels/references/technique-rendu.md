# Technique de rendu des effets

## 1. Système de particules instancié (three.js)
```js
// Un seul draw call pour N particules ; pool fixe, aucune allocation en jeu.
import * as THREE from 'three';
export class Particules {
  constructor(scene, max = 1000, texture) {
    this.max = max; this.vivantes = 0;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.vie = new Float32Array(max); this.duree = new Float32Array(max); this.taille0 = new Float32Array(max);
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: texture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.count = 0; this.mesh.frustumCulled = false; scene.add(this.mesh);
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p = new THREE.Vector3();
  }
  emettre(x, y, z, n, vitesse, duree, taille) {
    for (let k = 0; k < n && this.vivantes < this.max; k++) {
      const i = this.vivantes++, a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI;
      const v = vitesse * (0.7 + Math.random() * 0.6);                 // variation ±30 %
      this.pos.set([x, y, z], i * 3);
      this.vel.set([Math.cos(a) * Math.sin(b) * v, Math.abs(Math.cos(b)) * v, Math.sin(a) * Math.sin(b) * v], i * 3);
      this.vie[i] = 0; this.duree[i] = duree * (0.8 + Math.random() * 0.4); this.taille0[i] = taille;
    }
  }
  maj(dt, camera, gravite = -9.8, frein = 3) {
    const f = Math.exp(-frein * dt);                                   // freinage indépendant du framerate
    for (let i = 0; i < this.vivantes; i++) {
      this.vie[i] += dt;
      if (this.vie[i] >= this.duree[i]) { this.supprimer(i); i--; continue; }
      const j = i * 3;
      this.vel[j] *= f; this.vel[j + 1] = this.vel[j + 1] * f + gravite * dt; this.vel[j + 2] *= f;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      const t = this.vie[i] / this.duree[i], ech = this.taille0[i] * (1 - t * t);   // reste grand puis rétrécit vite
      this.m.compose(this.p.fromArray(this.pos, j), camera.quaternion, this.s.set(ech, ech, ech)); // face caméra
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.count = this.vivantes; this.mesh.instanceMatrix.needsUpdate = true;
  }
  supprimer(i) {                                                       // échange avec la dernière : O(1)
    const d = --this.vivantes;
    this.pos.copyWithin(i * 3, d * 3, d * 3 + 3); this.vel.copyWithin(i * 3, d * 3, d * 3 + 3);
    this.vie[i] = this.vie[d]; this.duree[i] = this.duree[d]; this.taille0[i] = this.taille0[d];
  }
}
```
Pour la couleur/alpha par particule : attribut `InstancedBufferAttribute` + `onBeforeCompile`, ou `ShaderMaterial` dédié. Au‑delà de ~5000 particules : simulation GPU (shader, `GPUComputationRenderer`).

## 2. Shaders utiles
- **Fresnel** (contour lumineux, bouclier) : `pow(1.0 - dot(N, V), 3.0) * couleur`.
- **Dissolution** : `if (bruit(uv) < seuil) discard; bord = smoothstep(seuil, seuil+0.05, bruit) → émissif`.
- **Défilement d'UV** (eau, énergie, lave) : `uv + temps * vitesse`, deux couches à vitesses différentes.
- **Distorsion** (chaleur, onde de choc) : décaler l'UV de l'image rendue par une texture de normale/bruit dans un post‑effet.
- **Vent sur végétation** : déplacer les sommets par `sin(temps + position.x) * hauteur²` dans le vertex shader.
- Toujours `precision mediump float` sur mobile si suffisant ; éviter les boucles et `discard` massifs.

## 3. Post‑traitement
Une seule chaîne : rendu → bloom (seuil haut, résolution ½ ou ¼) → étalonnage (courbe, saturation) → vignette → grain léger → (aberration chromatique seulement en événement). Sur mobile bas de gamme : désactiver le bloom, garder vignette/étalonnage dans un seul shader final. Tone mapping ACES/AgX + `outputColorSpace = SRGBColorSpace`.

## 4. Secousse d'écran (trauma)
```js
// trauma ∈ [0,1] ajouté par les événements, décroît ; secousse = trauma² (doux pour petits chocs).
trauma = Math.min(1, trauma + choc);              // à l'événement (0.2 petit, 0.6 gros)
trauma = Math.max(0, trauma - 1.5 * dt);          // chaque frame
const s = trauma * trauma * reglageSecousse;      // reglageSecousse = 0 si l'option est coupée
camera.rotation.z += 0.05 * s * bruit(t * 25, 0); // bruit lissé (Perlin/simplex), pas Math.random()
camera.position.x += 0.15 * s * bruit(t * 25, 1);
```

## 5. Hit‑stop
Sur impact fort : figer (ou ×0,05) le temps de jeu pendant 30‑80 ms, l'UI et la caméra continuent ; ne pas cumuler plusieurs hit‑stops consécutifs (garder le max).

## 6. Performance
Pool de tout ; textures d'effets dans un atlas (flipbook) ; `depthWrite:false` sur transparents ; trier seulement si nécessaire ; LOD des effets (moins de particules loin ou en qualité basse) ; couper les effets hors écran ; lumière ponctuelle simulée par sprite additif plutôt que vraie lumière ; mesurer `renderer.info.render.calls` et le temps GPU avant/après.
