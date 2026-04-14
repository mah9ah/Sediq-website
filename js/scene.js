/* ═══════════════════════════════════════════════════════
   THREE.JS 3D HERO SCENE — Sediqullah Ghani Portfolio
   ═══════════════════════════════════════════════════════ */

import * as THREE from 'three';

class HeroScene {
  constructor() {
    this.canvas = document.getElementById('three-canvas');
    if (!this.canvas) return;

    this.mouse       = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.clock       = new THREE.Clock();
    this.isMobile    = window.innerWidth < 768;

    this.setupRenderer();
    this.setupScene();
    this.setupCamera();
    this.setupLights();
    this.buildAvatar();
    this.buildParticles();
    this.buildFloatingShapes();
    this.buildConnectionLines();
    this.addListeners();
    this.animate();
  }

  /* ─── Renderer ──────────────────────────────────────── */
  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas:    this.canvas,
      alpha:     true,
      antialias: !this.isMobile
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.isMobile ? 1.5 : 2));
    this.renderer.setClearColor(0x000000, 0);
  }

  /* ─── Scene ─────────────────────────────────────────── */
  setupScene() {
    this.scene = new THREE.Scene();
  }

  /* ─── Camera ────────────────────────────────────────── */
  setupCamera() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
    this.camera.position.set(0, 0, 7);
  }

  /* ─── Lights ────────────────────────────────────────── */
  setupLights() {
    const ambient = new THREE.AmbientLight(0x111133, 2);
    this.scene.add(ambient);

    this.light1 = new THREE.PointLight(0x00d4ff, 4, 20);
    this.light1.position.set(4, 3, 4);
    this.scene.add(this.light1);

    this.light2 = new THREE.PointLight(0xbf5fff, 3, 20);
    this.light2.position.set(-4, -3, 4);
    this.scene.add(this.light2);

    this.light3 = new THREE.PointLight(0xff2d78, 2, 15);
    this.light3.position.set(0, 5, -2);
    this.scene.add(this.light3);
  }

  /* ─── Avatar ────────────────────────────────────────── */
  buildAvatar() {
    this.avatarGroup = new THREE.Group();

    /* --- Outer wireframe icosahedron --- */
    const outerGeo = new THREE.IcosahedronGeometry(1.6, 1);
    const outerMat = new THREE.MeshBasicMaterial({
      color:       0x00d4ff,
      wireframe:   true,
      transparent: true,
      opacity:     0.35
    });
    this.outerMesh = new THREE.Mesh(outerGeo, outerMat);
    this.avatarGroup.add(this.outerMesh);

    /* --- Solid inner icosahedron with phong shading --- */
    const midGeo = new THREE.IcosahedronGeometry(1.0, 1);
    const midMat = new THREE.MeshPhongMaterial({
      color:       0x7b2fff,
      emissive:    0x220066,
      shininess:   120,
      transparent: true,
      opacity:     0.85,
      flatShading: true
    });
    this.midMesh = new THREE.Mesh(midGeo, midMat);
    this.avatarGroup.add(this.midMesh);

    /* --- Glowing core sphere --- */
    const coreGeo = new THREE.SphereGeometry(0.42, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color:       0xff2d78,
      transparent: true,
      opacity:     0.9
    });
    this.coreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.avatarGroup.add(this.coreMesh);

    /* --- Outer glow sphere (additive blending) --- */
    const glowGeo = new THREE.SphereGeometry(0.7, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({
      color:       0xff2d78,
      transparent: true,
      opacity:     0.12,
      blending:    THREE.AdditiveBlending,
      side:        THREE.BackSide
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    this.avatarGroup.add(glowMesh);

    /* --- Orbital torus rings --- */
    this.rings = [];
    const ringDefs = [
      { r: 2.2, tube: 0.015, color: 0x00d4ff, rx: Math.PI / 2, rz: 0,               speed: 0.005 },
      { r: 2.5, tube: 0.012, color: 0xbf5fff, rx: Math.PI / 4, rz: Math.PI / 3,     speed: -0.007 },
      { r: 2.8, tube: 0.01,  color: 0xff2d78, rx: Math.PI / 6, rz: Math.PI * 0.666, speed: 0.004 }
    ];

    ringDefs.forEach(def => {
      const geo = new THREE.TorusGeometry(def.r, def.tube, 16, 160);
      const mat = new THREE.MeshBasicMaterial({
        color:       def.color,
        transparent: true,
        opacity:     0.65
      });
      const torus = new THREE.Mesh(geo, mat);
      torus.rotation.x = def.rx;
      torus.rotation.z = def.rz;
      torus.userData.speed = def.speed;
      this.rings.push(torus);
      this.avatarGroup.add(torus);
    });

    /* --- Position avatar to right side on desktop --- */
    this.avatarGroup.position.x = this.isMobile ? 0 : 2.8;
    this.avatarGroup.position.y = 0;
    this.scene.add(this.avatarGroup);
  }

  /* ─── Particles ─────────────────────────────────────── */
  buildParticles() {
    const count = this.isMobile ? 800 : 2200;
    const pos   = new Float32Array(count * 3);
    const col   = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const palette = [
      new THREE.Color(0x00d4ff),
      new THREE.Color(0xbf5fff),
      new THREE.Color(0xff2d78),
      new THREE.Color(0xffffff)
    ];

    for (let i = 0; i < count; i++) {
      /* Spherical distribution */
      const r     = 4 + Math.random() * 8;
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);

      pos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;

      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i * 3]     = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;

      sizes[i] = Math.random() * 2.5 + 0.5;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size:         0.06,
      vertexColors: true,
      transparent:  true,
      opacity:      0.75,
      sizeAttenuation: true,
      blending:     THREE.AdditiveBlending,
      depthWrite:   false
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  /* ─── Floating Geometric Shapes ─────────────────────── */
  buildFloatingShapes() {
    const geoTypes = [
      new THREE.TetrahedronGeometry(0.18),
      new THREE.OctahedronGeometry(0.15),
      new THREE.BoxGeometry(0.22, 0.22, 0.22),
      new THREE.IcosahedronGeometry(0.14, 0)
    ];

    const colors = [0x00d4ff, 0xbf5fff, 0xff2d78, 0x00ff88];
    this.floaters = [];

    const count = this.isMobile ? 8 : 18;
    for (let i = 0; i < count; i++) {
      const geo = geoTypes[i % geoTypes.length];
      const mat = new THREE.MeshBasicMaterial({
        color:       colors[i % colors.length],
        wireframe:   true,
        transparent: true,
        opacity:     Math.random() * 0.5 + 0.3
      });

      const mesh = new THREE.Mesh(geo, mat);
      const range = this.isMobile ? 8 : 12;
      mesh.position.set(
        (Math.random() - 0.5) * range,
        (Math.random() - 0.5) * 7,
        -2 + (Math.random() - 0.5) * 4
      );
      mesh.userData = {
        rx:     (Math.random() - 0.5) * 0.015,
        ry:     (Math.random() - 0.5) * 0.015,
        floatA: Math.random() * 0.6 + 0.2,
        floatS: Math.random() * 0.5 + 0.3,
        floatO: Math.random() * Math.PI * 2,
        baseY:  mesh.position.y
      };

      this.floaters.push(mesh);
      this.scene.add(mesh);
    }
  }

  /* ─── Connection Lines (dynamic) ────────────────────── */
  buildConnectionLines() {
    const mat = new THREE.LineBasicMaterial({
      color:       0x00d4ff,
      transparent: true,
      opacity:     0.12,
      blending:    THREE.AdditiveBlending,
      depthWrite:  false
    });

    this.lineGroup = new THREE.Group();
    this.linesMesh = [];

    /* 6 lines connecting avatar to nearby floaters */
    for (let i = 0; i < 6; i++) {
      const geo  = new THREE.BufferGeometry();
      const verts = new Float32Array(6); // 2 points × 3 coords
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      const line = new THREE.Line(geo, mat.clone());
      this.linesMesh.push(line);
      this.lineGroup.add(line);
    }

    this.scene.add(this.lineGroup);
  }

  /* ─── Event Listeners ───────────────────────────────── */
  addListeners() {
    window.addEventListener('mousemove', e => {
      this.targetMouse.x = (e.clientX / window.innerWidth)  *  2 - 1;
      this.targetMouse.y = (e.clientY / window.innerHeight) * -2 + 1;
    });

    window.addEventListener('resize', () => {
      this.isMobile = window.innerWidth < 768;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      /* Reposition avatar */
      if (this.avatarGroup) {
        this.avatarGroup.position.x = this.isMobile ? 0 : 2.8;
      }
    });

    /* Touch parallax */
    window.addEventListener('touchmove', e => {
      const t = e.touches[0];
      this.targetMouse.x = (t.clientX / window.innerWidth)  *  2 - 1;
      this.targetMouse.y = (t.clientY / window.innerHeight) * -2 + 1;
    }, { passive: true });

    /* Theme change → recolor */
    document.addEventListener('themeChanged', e => {
      this.applyTheme(e.detail.isDark);
    });
  }

  /* ─── Theme Colors ──────────────────────────────────── */
  applyTheme(isDark) {
    const cyan   = isDark ? 0x00d4ff : 0x0066cc;
    const purple = isDark ? 0xbf5fff : 0x7722cc;

    if (this.outerMesh) this.outerMesh.material.color.set(cyan);
    if (this.light1)    this.light1.color.set(cyan);
    if (this.light2)    this.light2.color.set(purple);

    this.rings.forEach((r, i) => {
      if (i === 0) r.material.color.set(cyan);
      if (i === 1) r.material.color.set(purple);
    });
  }

  /* ─── Update Connection Lines ───────────────────────── */
  updateLines(t) {
    const ap = this.avatarGroup.position;
    let fi = 0;

    this.linesMesh.forEach((line, li) => {
      if (fi >= this.floaters.length) return;
      const fp = this.floaters[fi].position;
      fi = (fi + 1) % this.floaters.length;

      const pos = line.geometry.attributes.position;
      pos.setXYZ(0, ap.x, ap.y, ap.z + 3);
      pos.setXYZ(1, fp.x, fp.y, fp.z);
      pos.needsUpdate = true;

      /* Pulse opacity */
      line.material.opacity = 0.06 + 0.1 * Math.abs(Math.sin(t * 0.4 + li));
    });
  }

  /* ─── Main Animation Loop ───────────────────────────── */
  animate() {
    requestAnimationFrame(() => this.animate());

    const t = this.clock.getElapsedTime();

    /* Smooth mouse tracking */
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.04;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.04;

    /* ── Avatar group ── */
    const baseX = this.isMobile ? 0 : 2.8;
    this.avatarGroup.position.x = baseX + this.mouse.x * 0.3;
    this.avatarGroup.position.y = Math.sin(t * 0.4) * 0.35 + this.mouse.y * 0.2;
    this.avatarGroup.rotation.y = t * 0.18 + this.mouse.x * 0.4;
    this.avatarGroup.rotation.x = this.mouse.y * 0.25;

    /* Outer wireframe */
    if (this.outerMesh) {
      this.outerMesh.rotation.x += 0.003;
      this.outerMesh.rotation.z += 0.002;
      this.outerMesh.material.opacity = 0.28 + 0.12 * Math.sin(t * 0.7);
    }

    /* Mid solid — counter rotate */
    if (this.midMesh) {
      this.midMesh.rotation.x -= 0.004;
      this.midMesh.rotation.y -= 0.006;
    }

    /* Core pulsate */
    if (this.coreMesh) {
      const pulse = 0.38 + 0.08 * Math.sin(t * 2.5);
      this.coreMesh.scale.setScalar(pulse / 0.42);
    }

    /* Rings orbit */
    this.rings.forEach(ring => {
      ring.rotation.y += ring.userData.speed;
      ring.rotation.x += ring.userData.speed * 0.3;
    });

    /* Lights pulse */
    if (this.light1) {
      this.light1.intensity = 3.5 + 1.5 * Math.sin(t * 1.2);
      this.light1.position.x = 4 * Math.cos(t * 0.3);
      this.light1.position.z = 4 * Math.sin(t * 0.3);
    }
    if (this.light2) {
      this.light2.intensity = 2.5 + 1.0 * Math.cos(t * 0.9);
    }

    /* ── Particles ── */
    if (this.particles) {
      this.particles.rotation.y = t * 0.015;
      this.particles.rotation.x = t * 0.007 + this.mouse.y * 0.1;
    }

    /* ── Floating shapes ── */
    this.floaters.forEach(f => {
      f.rotation.x += f.userData.rx;
      f.rotation.y += f.userData.ry;
      f.position.y  = f.userData.baseY + Math.sin(t * f.userData.floatS + f.userData.floatO) * f.userData.floatA;
    });

    /* ── Connection lines ── */
    this.updateLines(t);

    /* ── Camera subtle drift ── */
    this.camera.position.x += (this.mouse.x * 0.5 - this.camera.position.x) * 0.02;
    this.camera.position.y += (this.mouse.y * 0.3 - this.camera.position.y) * 0.02;

    this.renderer.render(this.scene, this.camera);
  }
}

/* ── Init ──────────────────────────────────────────────── */
const heroScene = new HeroScene();
window.__heroScene = heroScene;
