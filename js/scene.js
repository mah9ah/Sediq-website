/* ═══════════════════════════════════════════════════════
   THREE.JS — Robot Coding at Desk  (performance edition)
   Sediqullah Ghani Portfolio
   ═══════════════════════════════════════════════════════ */

import * as THREE from 'three';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass }      from 'three/addons/postprocessing/OutputPass.js';

/* ── Convenience: add a box mesh to a group ────────────── */
function box(w, h, d, mat, parent, px=0, py=0, pz=0, rx=0, ry=0, rz=0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(px, py, pz);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function cyl(rt, rb, h, seg, mat, parent, px=0, py=0, pz=0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(px, py, pz);
  parent.add(m);
  return m;
}

/* ── Materials ──────────────────────────────────────────── */
const M = {
  /* Dark steel body */
  body:   () => new THREE.MeshPhongMaterial({ color: 0x0b1625, emissive: 0x000408, shininess: 80 }),
  panel:  () => new THREE.MeshPhongMaterial({ color: 0x0f2035, emissive: 0x010a14, shininess: 120 }),
  joint:  () => new THREE.MeshPhongMaterial({ color: 0x081018, emissive: 0x000306, shininess: 60  }),
  /* Glow accents — only used on a handful of tiny meshes */
  glow:  (c, o=0.95) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o }),
  glowAdd: (c, o=0.12) => new THREE.MeshBasicMaterial({
    color: c, transparent: true, opacity: o,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide
  }),
};

class HeroScene {
  constructor() {
    this.canvas = document.getElementById('three-canvas');
    if (!this.canvas) return;

    this.mouse       = new THREE.Vector2();
    this.targetMouse = new THREE.Vector2();
    this.clock       = new THREE.Clock();
    this.isMobile    = window.innerWidth < 768;
    this.scrollY     = 0;
    this.lineProgress = 0;

    this.setupRenderer();
    this.setupScene();
    this.setupCamera();
    this.setupLights();
    this.buildDesk();
    this.buildRobot();
    this.buildMonitor();
    this.buildParticles();
    this.setupPostProcessing();
    this.addListeners();
    this.animate();
  }

  /* ─── Renderer ────────────────────────────────────────── */
  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, alpha: true,
      antialias: !this.isMobile,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = false;   /* off for perf */
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
  }

  setupScene()  { this.scene = new THREE.Scene(); }

  /* Camera: sits left-centre, looks toward the right where robot is */
  setupCamera() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 200);
    /* On desktop: camera slightly left, looks right at robot */
    this.camera.position.set(-1, 1.0, 10);
    this.camera.lookAt(2.5, 0.3, 0);
  }

  /* ─── Lights ──────────────────────────────────────────── */
  setupLights() {
    this.scene.add(new THREE.AmbientLight(0x0a1020, 5));

    /* Key light — top left, blue-cyan */
    this.keyLight = new THREE.PointLight(0x00c8ff, 6, 22);
    this.keyLight.position.set(-1, 4, 5);
    this.scene.add(this.keyLight);

    /* Fill — purple right */
    this.fillLight = new THREE.PointLight(0x9933ff, 4, 18);
    this.fillLight.position.set(6, 1, 3);
    this.scene.add(this.fillLight);

    /* Screen glow */
    this.screenLight = new THREE.PointLight(0x00ffaa, 3, 7);
    this.screenLight.position.set(2.8, 1.0, 1.5);
    this.scene.add(this.screenLight);
  }

  /* ─── DESK ────────────────────────────────────────────── */
  buildDesk() {
    const g = new THREE.Group();
    const bMat  = M.body();
    const pMat  = M.panel();
    const glowC = M.glow(0x00d4ff, 0.7);

    /* Surface */
    box(4.0, 0.07, 1.5, pMat, g,  2.2, -0.44,  -0.05);

    /* Glowing front edge strip */
    box(4.0, 0.008, 0.008, glowC, g,  2.2, -0.40,  0.72);

    /* Legs */
    [[0.4,-0.68],[4.0,-0.68],[0.4,-0.88],[4.0,-0.88]].forEach(([x,z]) =>
      box(0.07, 1.55, 0.07, bMat, g, x, -1.18, z)
    );

    /* Keyboard — single flat slab + glow rim */
    box(1.15, 0.025, 0.42, pMat,  g,  2.2, -0.39, 0.24);
    box(1.15, 0.003, 0.42, glowC, g,  2.2, -0.375, 0.24);

    /* Mouse */
    box(0.17, 0.035, 0.25, pMat,  g, 3.15, -0.39, 0.2);
    box(0.17, 0.003, 0.025, glowC, g, 3.15, -0.375, 0.07);

    /* Monitor stand */
    box(0.1, 0.5, 0.1,  bMat, g, 2.2, -0.16, -0.62);
    box(0.45, 0.04, 0.28, bMat, g, 2.2, -0.40, -0.68);

    /* Mug */
    const mugG = new THREE.Group();
    mugG.position.set(3.6, -0.35, -0.1);
    cyl(0.09, 0.08, 0.22, 12, M.panel(), mugG);
    /* mug top rim glow */
    const mugRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.006, 6, 24),
      M.glow(0x00d4ff, 0.5)
    );
    mugRim.rotation.x = Math.PI / 2;
    mugRim.position.y = 0.112;
    mugG.add(mugRim);
    g.add(mugG);

    this.scene.add(g);
  }

  /* ─── ROBOT ───────────────────────────────────────────── */
  buildRobot() {
    this.robot = new THREE.Group();

    const B  = M.body();
    const P  = M.panel();
    const J  = M.joint();
    const CY = M.glow(0x00d4ff, 0.9);   /* cyan accent */
    const PU = M.glow(0xbf5fff, 0.85);  /* purple accent */
    const PK = M.glow(0xff3377, 0.9);   /* pink core */

    /* ── TORSO ── */
    const torso = new THREE.Group();
    box(1.0, 1.2, 0.64, B, torso);
    /* side trims */
    box(0.055, 1.0, 0.58, P, torso, -0.55, 0, 0);
    box(0.055, 1.0, 0.58, P, torso,  0.55, 0, 0);
    /* chest panel */
    box(0.68, 0.52, 0.035, P, torso, 0, 0.06, 0.33);
    /* 3 horizontal glow lines on chest */
    [0.14, 0.02, -0.1].forEach(y =>
      box(0.52, 0.008, 0.008, M.glow(0x00d4ff, 0.65), torso, 0, y, 0.35)
    );
    /* reactor core */
    this.reactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), PK);
    this.reactor.position.set(0, -0.14, 0.35);
    torso.add(this.reactor);
    /* reactor halo */
    const reactorHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      M.glowAdd(0xff3377, 0.14)
    );
    this.reactor.add(reactorHalo);

    this.robot.add(torso);

    /* ── NECK ── */
    const neck = new THREE.Group();
    neck.position.set(0, 0.70, 0);
    cyl(0.12, 0.16, 0.26, 10, J, neck);
    /* neck glow ring */
    const nRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.014, 8, 32), CY);
    nRing.rotation.x = Math.PI / 2;
    nRing.position.y = 0;
    neck.add(nRing);
    this.robot.add(neck);

    /* ── HEAD ── */
    this.head = new THREE.Group();
    this.head.position.set(0, 1.12, 0);

    /* main head box */
    box(0.80, 0.70, 0.64, B, this.head);
    /* top plate */
    box(0.76, 0.055, 0.58, P, this.head, 0, 0.378, 0);
    /* ear plates */
    box(0.07, 0.44, 0.50, P, this.head, -0.44, 0, 0);
    box(0.07, 0.44, 0.50, P, this.head,  0.44, 0, 0);

    /* visor slit */
    this.visor = box(0.70, 0.14, 0.03, M.glow(0x00d4ff, 0.92), this.head, 0, 0.05, 0.335);
    /* visor halo */
    const visorHalo = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.20, 0.08),
      M.glowAdd(0x00d4ff, 0.1)
    );
    this.visor.add(visorHalo);
    /* two eye segments */
    this.eyeL = box(0.22, 0.08, 0.008, M.glow(0xffffff, 0.95), this.head, -0.18, 0.05, 0.352);
    this.eyeR = box(0.22, 0.08, 0.008, M.glow(0xffffff, 0.95), this.head,  0.18, 0.05, 0.352);

    /* mouth grill lines */
    [-0.17,-0.125,-0.08,-0.035].forEach(y =>
      box(0.46, 0.018, 0.018, M.glow(0x00d4ff, 0.2), this.head, 0, y, 0.33)
    );

    /* antenna */
    const ant = new THREE.Group();
    ant.position.set(0.14, 0.41, 0);
    cyl(0.01, 0.01, 0.28, 6, J, ant, 0, 0.14, 0);
    this.antTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), PU);
    this.antTip.position.set(0, 0.34, 0);
    ant.add(this.antTip);
    this.head.add(ant);

    this.robot.add(this.head);

    /* ── SHOULDER JOINTS ── */
    const shL = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 12), J);
    shL.position.set(-0.635, 0.42, 0);
    const shR = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 12), J);
    shR.position.set( 0.635, 0.42, 0);
    this.robot.add(shL, shR);

    /* ── ARMS — pre-posed for typing ── */
    this.armL = this.buildArm('L', -0.80, 0.42);
    this.armR = this.buildArm('R',  0.80, 0.42);

    /* ── WAIST ── */
    box(1.05, 0.13, 0.62, J, this.robot, 0, -0.70, 0);
    box(0.78, 0.006, 0.006, M.glow(0x00d4ff, 0.3), this.robot, 0, -0.66, 0.32);

    /* ── CHAIR (simplified) ── */
    const chair = new THREE.Group();
    box(1.25, 0.09, 1.15, B, chair, 0, -1.00, 0.28);   /* seat */
    box(1.15, 0.95, 0.09, B, chair, 0, -0.47, -0.24);  /* back */
    box(1.0,  0.006, 0.006, M.glow(0xbf5fff, 0.45), chair, 0, -0.04, -0.29); /* back glow */
    [[0.5,0.38],[0.5,-0.3],[-0.5,0.38],[-0.5,-0.3]].forEach(([x,z]) =>
      cyl(0.038, 0.038, 0.58, 7, J, chair, x, -1.37, z)
    );
    this.robot.add(chair);

    /* Position: RIGHT side of screen, facing monitor */
    this.robot.position.set(2.1, 0.0, 0.5);
    this.robot.rotation.y = -0.3;
    this.scene.add(this.robot);
  }

  buildArm(side, x, y) {
    const isL = side === 'L';
    const B = M.body(), J = M.joint();

    /* Upper arm group anchored at shoulder */
    const upper = new THREE.Group();
    upper.position.set(x, y, 0);
    upper.rotation.z = isL ?  0.42 : -0.42;
    upper.rotation.x = 0.52;

    box(0.19, 0.62, 0.19, B, upper, 0, -0.31, 0);

    /* elbow */
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.62, 0);
    const eSph = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), J);
    elbow.add(eSph);

    /* forearm */
    this[`forearm${side}`] = new THREE.Group();
    this[`forearm${side}`].rotation.x = 0.38;
    box(0.165, 0.56, 0.165, B, this[`forearm${side}`], 0, -0.28, 0);

    /* hand */
    const hand = new THREE.Group();
    hand.position.set(0, -0.56, 0);
    box(0.22, 0.07, 0.18, B, hand);
    /* 4 finger nubs */
    [-0.075,-0.025,0.025,0.075].forEach(fx =>
      box(0.036, 0.055, 0.055, J, hand, fx, -0.06, 0.08)
    );
    this[`forearm${side}`].add(hand);
    elbow.add(this[`forearm${side}`]);
    upper.add(elbow);
    this.robot.add(upper);
    return upper;
  }

  /* ─── MONITOR ─────────────────────────────────────────── */
  buildMonitor() {
    this.monGroup = new THREE.Group();

    const B = M.body(), P = M.panel();

    /* Bezel */
    box(1.85, 1.25, 0.075, B, this.monGroup, 0, 0, 0);
    /* Screen back */
    box(1.72, 1.12, 0.02,  P, this.monGroup, 0, 0, 0.04);
    /* Screen surface */
    const screenBG = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 1.06),
      new THREE.MeshBasicMaterial({ color: 0x000d12 })
    );
    screenBG.position.set(0, 0, 0.052);
    this.monGroup.add(screenBG);

    /* Status bar */
    box(1.66, 0.038, 0.001, new THREE.MeshBasicMaterial({ color: 0x001c14 }), this.monGroup, 0, 0.528, 0.053);
    /* Traffic dots */
    [[0xff5f57,-0.72],[0xfebc2e,-0.685],[0x28c940,-0.65]].forEach(([c,ex]) => {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.011, 8), M.glow(c, 0.9));
      dot.position.set(ex, 0.528, 0.054);
      this.monGroup.add(dot);
    });

    /* ── Code lines ── */
    this.codeLines = [];
    const palette  = [0x00ff88, 0x00d4ff, 0xbf5fff, 0xff8c00, 0x00ffcc];
    const widths   = [0.55,0.38,0.62,0.44,0.30,0.58,0.42,0.35,0.60,0.28,0.50,0.45,0.22];
    const indents  = [0,0.04,0.08,0.08,0.12,0.04,0,0.04,0.08,0.12,0.04,0,0];

    widths.forEach((w, i) => {
      const color   = palette[i % palette.length];
      const indent  = indents[i] - 0.78;
      const yPos    = 0.46 - i * 0.073;

      /* dim track */
      const track = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 0.016),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.07 })
      );
      track.position.set(indent + w/2, yPos, 0.054);
      this.monGroup.add(track);

      /* bright fill — grows via scale.x */
      const fill = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 0.016),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })
      );
      fill.position.set(indent + w/2, yPos, 0.055);
      fill.scale.x = 0;
      fill.userData = { maxW: w, indent, yPos };
      this.monGroup.add(fill);
      this.codeLines.push(fill);
    });

    /* cursor */
    this.cursor3d = new THREE.Mesh(
      new THREE.PlaneGeometry(0.011, 0.048),
      new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 1, blending: THREE.AdditiveBlending })
    );
    this.cursor3d.position.set(-0.78, 0.46, 0.056);
    this.monGroup.add(this.cursor3d);

    /* Thin border glow */
    const borderGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.87, 1.27, 0.005),
      M.glowAdd(0x00ffcc, 0.06)
    );
    borderGlow.position.z = -0.04;
    this.monGroup.add(borderGlow);

    /* Position above desk behind robot */
    this.monGroup.position.set(2.2, 0.52, -0.65);
    this.scene.add(this.monGroup);
  }

  /* ─── PARTICLES (minimal — just ambience) ─────────────── */
  buildParticles() {
    const count = this.isMobile ? 150 : 350;
    const pos   = new Float32Array(count * 3);
    const col   = new Float32Array(count * 3);
    const colors = [new THREE.Color(0x00d4ff), new THREE.Color(0xbf5fff), new THREE.Color(0x00ff88)];

    for (let i = 0; i < count; i++) {
      pos[i*3]   = -2 + Math.random() * 10;
      pos[i*3+1] = -3 + Math.random() * 6;
      pos[i*3+2] = -4 + Math.random() * 4;
      const c    = colors[i % colors.length];
      col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color',    new THREE.BufferAttribute(col, 3));
    this.particles = new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.04, vertexColors: true, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
    }));
    this.scene.add(this.particles);
  }

  /* ─── POST PROCESSING ─────────────────────────────────── */
  setupPostProcessing() {
    /* Bloom only on desktop with good GPU */
    const highEnd = !this.isMobile && window.devicePixelRatio >= 1;
    if (!highEnd) { this.composer = null; return; }

    const w = window.innerWidth, h = window.innerHeight;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    /* Mild bloom — enough to make glows pop without killing perf */
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.9, 0.5, 0.3));
    this.composer.addPass(new OutputPass());
  }

  /* ─── LISTENERS ───────────────────────────────────────── */
  addListeners() {
    const upd = (x, y) => {
      this.targetMouse.x = (x / window.innerWidth)  *  2 - 1;
      this.targetMouse.y = (y / window.innerHeight) * -2 + 1;
    };
    window.addEventListener('mousemove', e => upd(e.clientX, e.clientY));
    window.addEventListener('touchmove', e => { const t=e.touches[0]; upd(t.clientX,t.clientY); }, { passive: true });
    window.addEventListener('scroll', () => { this.scrollY = window.scrollY; }, { passive: true });
    window.addEventListener('resize', () => {
      this.isMobile = window.innerWidth < 768;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.composer) this.composer.setSize(window.innerWidth, window.innerHeight);
    });
    document.addEventListener('themeChanged', e => {
      this.keyLight.color.set(e.detail.isDark ? 0x00c8ff : 0x0055cc);
    });
  }

  /* ─── CODE LINE ANIMATION ─────────────────────────────── */
  tickCodeLines(dt) {
    this.lineProgress += dt * 0.28;  /* ~0.28 lines/sec */
    const total = this.codeLines.length;
    const idx   = Math.floor(this.lineProgress) % total;
    const frac  = this.lineProgress % 1;

    this.codeLines.forEach((line, i) => {
      if (i === idx) {
        line.scale.x = frac;
      } else {
        const target = (i < idx || this.lineProgress >= total) ? 1 : 0;
        line.scale.x += (target - line.scale.x) * 0.1;
      }
    });

    /* cursor follows tip of current line */
    if (this.cursor3d) {
      const d = this.codeLines[idx].userData;
      this.cursor3d.position.x = d.indent + d.maxW * frac - 0.002;
      this.cursor3d.position.y = d.yPos;
    }

    /* reset when done */
    if (this.lineProgress >= total + 0.6) {
      this.lineProgress = 0;
      this.codeLines.forEach(l => l.scale.x = 0);
    }
  }

  /* ─── MAIN LOOP ───────────────────────────────────────── */
  animate() {
    requestAnimationFrame(() => this.animate());
    const t  = this.clock.getElapsedTime();
    const dt = Math.min(this.clock.getDelta(), 0.05);  /* cap dt */

    /* Smooth mouse */
    this.mouse.x += (this.targetMouse.x - this.mouse.x) * 0.06;
    this.mouse.y += (this.targetMouse.y - this.mouse.y) * 0.06;

    /* ── Robot bob + mouse reaction ── */
    this.robot.position.y    = Math.sin(t * 0.5) * 0.04;
    this.robot.rotation.y    = -0.3 + this.mouse.x * 0.06;

    /* ── Head tracks mouse (limited) ── */
    if (this.head) {
      this.head.rotation.y = -0.32 + this.mouse.x * 0.15 + Math.sin(t * 0.4) * 0.07;
      this.head.rotation.x =  0.04 + this.mouse.y * -0.1;
    }

    /* ── Typing arm animation ── */
    const typeCycle = t * 5.5;
    if (this.forearmL) this.forearmL.rotation.x = 0.38 + 0.045 * Math.sin(typeCycle);
    if (this.forearmR) this.forearmR.rotation.x = 0.38 + 0.045 * Math.cos(typeCycle + 1.1);

    /* ── Glow pulses ── */
    if (this.visor)   this.visor.material.opacity   = 0.78 + 0.18 * Math.abs(Math.sin(t * 1.4));
    if (this.eyeL)    this.eyeL.material.opacity    = 0.82 + 0.18 * Math.sin(t * 2.8);
    if (this.eyeR)    this.eyeR.material.opacity    = 0.82 + 0.18 * Math.cos(t * 2.8);
    if (this.antTip) {
      const ap = 0.8 + 0.2 * Math.abs(Math.sin(t * 2.2));
      this.antTip.material.opacity = ap;
      this.antTip.scale.setScalar(0.85 + 0.3 * Math.abs(Math.sin(t * 2.2)));
    }
    if (this.reactor) {
      this.reactor.rotation.x += 0.03;
      this.reactor.rotation.y += 0.04;
      const rs = 1 + 0.35 * Math.abs(Math.sin(t * 3.2));
      this.reactor.scale.setScalar(rs);
    }

    /* cursor blink */
    if (this.cursor3d) this.cursor3d.material.opacity = Math.sin(t * 6) > 0 ? 1 : 0;

    /* ── Code line typing ── */
    this.tickCodeLines(dt || 0.016);

    /* ── Screen / key light pulse ── */
    if (this.screenLight) this.screenLight.intensity = 2.5 + 1 * Math.sin(t * 1.8);
    if (this.keyLight)    this.keyLight.intensity    = 5   + 2 * Math.sin(t * 0.6);

    /* ── Particles drift up ── */
    if (this.particles) {
      const arr = this.particles.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] += 0.0015;
        if (arr[i] > 3) arr[i] = -3;
      }
      this.particles.geometry.attributes.position.needsUpdate = true;
    }

    /* ── Camera follows mouse gently ── */
    const sr = Math.min(this.scrollY / 600, 1);
    this.camera.position.x += (-1 + this.mouse.x * 0.2 - this.camera.position.x) * 0.025;
    this.camera.position.y += (1.0 + this.mouse.y * 0.15 - this.camera.position.y) * 0.025;
    this.camera.position.z  = 10 - sr * 2.5;
    this.camera.lookAt(2.5, 0.3 - sr * 0.4, 0);

    /* ── Render ── */
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }
}

const heroScene = new HeroScene();
window.__heroScene = heroScene;
