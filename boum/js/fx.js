// Effets : particules cartoon (un seul Points, réutilisé), ondes de choc, chiffres flottants (DOM).
import * as THREE from '../vendor/three.module.js';

const N = 900;

export function createFx(scene, floatLayer) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N);
  const vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), size0 = new Float32Array(N), grav = new Float32Array(N), drag = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { scale: { value: 400 } },
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
      uniform float scale;
      void main(){ vC=color; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d); if(r>0.5||vA<=0.0) discard;
        vec3 c = r>0.38 ? vC*0.45 : (d.x<-0.08&&d.y<-0.08&&r<0.3 ? mix(vC,vec3(1.0),0.45) : vC);
        gl_FragColor=vec4(c,vA); }`,
    transparent: true, depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let cursor = 0;
  const tmp = new THREE.Color();

  function emit(x, y, z, o) {
    const n = o.count || 10;
    for (let k = 0; k < n; k++) {
      const i = cursor; cursor = (cursor + 1) % N;
      const a = Math.random() * Math.PI * 2;
      const up = o.up ?? 0.6;
      const sp = (o.speed || 3) * (0.5 + Math.random() * 0.7);
      const h = Math.random() * up;
      vel[i * 3] = Math.cos(a) * sp * (1 - h * 0.5) + (o.dx || 0) * (o.dirSpeed || 0);
      vel[i * 3 + 1] = (o.vy ?? 2) * (0.4 + Math.random()) ;
      vel[i * 3 + 2] = Math.sin(a) * sp * (1 - h * 0.5) + (o.dz || 0) * (o.dirSpeed || 0);
      pos[i * 3] = x + (Math.random() - 0.5) * (o.spread || 0.2);
      pos[i * 3 + 1] = y + (Math.random() - 0.5) * (o.spread || 0.2) * 0.5;
      pos[i * 3 + 2] = z + (Math.random() - 0.5) * (o.spread || 0.2);
      const c = Array.isArray(o.color) ? o.color[k % o.color.length] : o.color;
      tmp.set(c); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      max[i] = life[i] = (o.life || 0.6) * (0.7 + Math.random() * 0.6);
      size0[i] = (o.size || 0.3) * (0.7 + Math.random() * 0.6);
      grav[i] = o.gravity ?? 6; drag[i] = o.drag ?? 2;
      alpha[i] = 1;
    }
  }

  // Ondes de choc (anneaux au sol)
  const rings = [];
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
    rings.push({ m, t: 0, T: 1, r: 1 });
  }
  let ringI = 0;
  function ring(x, z, r, color, T = 0.35) {
    const R = rings[ringI]; ringI = (ringI + 1) % rings.length;
    R.m.position.set(x, 0.05, z); R.m.material.color.set(color); R.m.visible = true; R.t = 0; R.T = T; R.r = r;
  }

  // Chiffres flottants
  const floats = [];
  for (let i = 0; i < 28; i++) {
    const el = document.createElement('div'); el.className = 'floater'; el.hidden = true; floatLayer.appendChild(el);
    floats.push({ el, t: 1, T: 1, x: 0, y: 0, z: 0 });
  }
  let floatI = 0;
  function text(x, y, z, str, cls = '') {
    const f = floats[floatI]; floatI = (floatI + 1) % floats.length;
    f.el.textContent = str; f.el.className = 'floater ' + cls; f.el.hidden = false;
    f.x = x + (Math.random() - 0.5) * 0.4; f.y = y; f.z = z; f.t = 0; f.T = 0.9;
  }

  const v = new THREE.Vector3();
  function update(dt, camera, W, H) {
    for (let i = 0; i < N; i++) {
      if (life[i] <= 0) { if (alpha[i] !== 0) { alpha[i] = 0; size[i] = 0; } continue; }
      life[i] -= dt;
      const k = Math.max(0, life[i] / max[i]);
      vel[i * 3 + 1] -= grav[i] * dt;
      const dr = Math.exp(-drag[i] * dt);
      vel[i * 3] *= dr; vel[i * 3 + 2] *= dr;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (pos[i * 3 + 1] < 0.05) { pos[i * 3 + 1] = 0.05; vel[i * 3 + 1] *= -0.3; }
      size[i] = size0[i] * (k < 0.5 ? k * 2 : 1);
      alpha[i] = k < 0.25 ? k * 4 : 1;
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = geo.attributes.size.needsUpdate = geo.attributes.alpha.needsUpdate = true;
    mat.uniforms.scale.value = H * 0.9;

    for (const R of rings) {
      if (!R.m.visible) continue;
      R.t += dt; const k = R.t / R.T;
      if (k >= 1) { R.m.visible = false; continue; }
      const e = 1 - (1 - k) ** 3;
      R.m.scale.setScalar(0.2 + R.r * e); R.m.material.opacity = 1 - k;
    }
    for (const f of floats) {
      if (f.el.hidden) continue;
      f.t += dt;
      if (f.t >= f.T) { f.el.hidden = true; continue; }
      const k = f.t / f.T;
      v.set(f.x, f.y + k * 1.1, f.z).project(camera);
      const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.7 : 1.3 - Math.min(0.3, (k - 0.15) * 1.2);
      f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * W}px,${(-v.y * 0.5 + 0.5) * H}px) translate(-50%,-50%) scale(${sc.toFixed(2)})`;
      f.el.style.opacity = k > 0.7 ? ((1 - k) / 0.3).toFixed(2) : '1';
    }
  }

  function clear() {
    life.fill(0);
    for (const R of rings) R.m.visible = false;
    for (const f of floats) f.el.hidden = true;
  }

  return { emit, ring, text, update, clear };
}
