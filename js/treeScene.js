import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 248, 225, 0.85)');
  grad.addColorStop(0.55, 'rgba(255, 220, 140, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export class ChristmasTreeScene {
  constructor(container, onSparkleClick) {
    this.container = container;
    this.onSparkleClick = onSparkleClick;
    this.clock = new THREE.Clock();
    this.glowTex = createGlowTexture();

    this.isRevealed = false;
    this.revealProgress = 0;
    this.bursts = [];

    this.initRenderer();
    this.initScene();
    this.initControls();
    this.createStarfield();
    this.createSnowflakes();
    this.createTreeParticles();
    this.createSpiralRibbon();
    this.createTopperStar();
    this.createGroundRing();
    this.bindEvents();
    this.animate();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.container.appendChild(this.renderer.domElement);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x050a14, 0.022);

    this.camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(0, 4.2, 16.5);

    this.treeGroup = new THREE.Group();
    this.treeGroup.position.y = -0.6;
    this.scene.add(this.treeGroup);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.target.set(0, 2.2, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;
  }

  createStarfield() {
    const count = 1200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#ffe8a6'),
      new THREE.Color('#a8d0ff')
    ];

    for (let i = 0; i < count; i++) {
      const r = 24 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 8;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[Math.floor(Math.random() * palette.length)];
      const brightness = 0.5 + Math.random() * 0.5;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.starfield = new THREE.Points(geo, mat);
    this.scene.add(this.starfield);
  }

  createSnowflakes() {
    const count = 480;
    const positions = new Float32Array(count * 3);
    this.snowSpeeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = Math.random() * 22 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 32;
      this.snowSpeeds[i] = 0.4 + Math.random() * 0.9;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.glowTex,
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.snow = new THREE.Points(geo, mat);
    this.scene.add(this.snow);
  }

  createTreeParticles() {
    const count = 4200;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const startPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const emeraldPalette = [
      new THREE.Color('#1d8a5a'),
      new THREE.Color('#2fb679'),
      new THREE.Color('#146340'),
      new THREE.Color('#44d18e')
    ];
    const goldColor = new THREE.Color('#f5d076');
    const warmWhite = new THREE.Color('#fff2cc');
    const rubyColor = new THREE.Color('#e84a5f');

    const treeHeight = 8.4;
    const maxRadius = 3.35;

    for (let i = 0; i < count; i++) {
      // Normalized height 0 (bottom) to 1 (top)
      const t = Math.pow(Math.random(), 0.85);
      const y = t * treeHeight - 1.4;

      // Tiered bough silhouette
      const tierWave = 1 + 0.16 * Math.sin(t * Math.PI * 10);
      const coneRadius = (1 - t) * maxRadius * tierWave;
      const radialBias = Math.pow(Math.random(), 0.45);
      const r = coneRadius * radialBias;
      const angle = Math.random() * Math.PI * 2;

      const tx = Math.cos(angle) * r;
      const ty = y;
      const tz = Math.sin(angle) * r;

      targetPositions[i * 3] = tx;
      targetPositions[i * 3 + 1] = ty;
      targetPositions[i * 3 + 2] = tz;

      // Scattered nebula start state
      const sr = 6 + Math.random() * 10;
      const sa = Math.random() * Math.PI * 2;
      const sy = (Math.random() - 0.35) * 12;
      startPositions[i * 3] = Math.cos(sa) * sr;
      startPositions[i * 3 + 1] = sy;
      startPositions[i * 3 + 2] = Math.sin(sa) * sr;

      positions[i * 3] = startPositions[i * 3];
      positions[i * 3 + 1] = startPositions[i * 3 + 1];
      positions[i * 3 + 2] = startPositions[i * 3 + 2];

      // Color distribution: mostly emerald, outer tips with gold & ornaments
      let c;
      const roll = Math.random();
      if (radialBias > 0.82 && roll < 0.28) {
        c = Math.random() < 0.72 ? goldColor : warmWhite;
      } else if (radialBias > 0.85 && roll < 0.36) {
        c = rubyColor;
      } else {
        c = emeraldPalette[Math.floor(Math.random() * emeraldPalette.length)];
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.19,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.treePoints = new THREE.Points(geo, mat);
    this.treeStartPositions = startPositions;
    this.treeTargetPositions = targetPositions;
    this.treeGroup.add(this.treePoints);
  }

  createSpiralRibbon() {
    const count = 650;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const startPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const gold1 = new THREE.Color('#ffe89e');
    const gold2 = new THREE.Color('#f5b942');

    const turns = 4.5;
    const treeHeight = 8.2;
    const maxRadius = 3.55;

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const angle = t * Math.PI * 2 * turns;
      const r = (1 - t * 0.94) * maxRadius;
      const jitter = (Math.random() - 0.5) * 0.14;

      const tx = Math.cos(angle) * (r + jitter);
      const ty = t * treeHeight - 1.35 + (Math.random() - 0.5) * 0.12;
      const tz = Math.sin(angle) * (r + jitter);

      targetPositions[i * 3] = tx;
      targetPositions[i * 3 + 1] = ty;
      targetPositions[i * 3 + 2] = tz;

      const sr = 8 + Math.random() * 8;
      const sa = angle;
      startPositions[i * 3] = Math.cos(sa) * sr;
      startPositions[i * 3 + 1] = (Math.random() - 0.3) * 10;
      startPositions[i * 3 + 2] = Math.sin(sa) * sr;

      positions[i * 3] = startPositions[i * 3];
      positions[i * 3 + 1] = startPositions[i * 3 + 1];
      positions[i * 3 + 2] = startPositions[i * 3 + 2];

      const c = i % 2 === 0 ? gold1 : gold2;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.25,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.ribbonPoints = new THREE.Points(geo, mat);
    this.ribbonStartPositions = startPositions;
    this.ribbonTargetPositions = targetPositions;
    this.treeGroup.add(this.ribbonPoints);
  }

  createTopperStar() {
    const count = 180;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const starColor = new THREE.Color('#fff4c2');
    const goldColor = new THREE.Color('#f5c851');

    for (let i = 0; i < count; i++) {
      // 5-pointed star parametric distribution
      const angle = (i / count) * Math.PI * 2;
      const spike = i % 2 === 0 ? 0.65 : 0.26;
      const r = spike * (0.55 + Math.random() * 0.45);
      positions[i * 3] = Math.cos(angle * 5) * 0.08 + Math.cos(angle) * r;
      positions[i * 3 + 1] = Math.sin(angle) * r;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.22;

      const c = i % 3 === 0 ? starColor : goldColor;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.32,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.topperStar = new THREE.Points(geo, mat);
    this.topperStar.position.set(0, 7.25, 0);
    this.treeGroup.add(this.topperStar);

    // Core glow sprite
    const spriteMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: 0xffeaa3,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    this.topperSprite = new THREE.Sprite(spriteMat);
    this.topperSprite.scale.set(2.2, 2.2, 1);
    this.topperSprite.position.set(0, 7.25, 0);
    this.treeGroup.add(this.topperSprite);
  }

  createGroundRing() {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const gold = new THREE.Color('#f5d076');
    const emerald = new THREE.Color('#2ea86f');

    for (let i = 0; i < count; i++) {
      const r = 1.6 + Math.random() * 3.8;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = -1.55 + (Math.random() - 0.5) * 0.15;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const c = Math.random() < 0.7 ? gold : emerald;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.18,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.groundRing = new THREE.Points(geo, mat);
    this.treeGroup.add(this.groundRing);
  }

  spawnSparkleBurst(clientX, clientY) {
    const ndc = new THREE.Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, this.camera);

    const origin = raycaster.ray.origin.clone().add(
      raycaster.ray.direction.clone().multiplyScalar(11)
    );

    const count = 90;
    const positions = new Float32Array(count * 3);
    const velocities = [];
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#ffe89e'),
      new THREE.Color('#f5b942'),
      new THREE.Color('#5be09d'),
      new THREE.Color('#ffffff')
    ];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const speed = 1.8 + Math.random() * 3.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      velocities.push(
        new THREE.Vector3(
          speed * Math.sin(phi) * Math.cos(theta),
          speed * Math.cos(phi),
          speed * Math.sin(phi) * Math.sin(theta)
        )
      );

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.26,
      map: this.glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.bursts.push({ points, velocities, life: 1.0 });

    if (this.onSparkleClick) {
      this.onSparkleClick();
    }
  }

  revealTree() {
    this.isRevealed = true;
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    let pointerDownPos = { x: 0, y: 0 };
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      if (!this.isRevealed) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) < 6) {
        this.spawnSparkleBurst(e.clientX, e.clientY);
      }
    });
  }

  updateMorph(points, startArr, targetArr, progress, time) {
    const posAttr = points.geometry.attributes.position;
    const arr = posAttr.array;
    // Smooth ease-out cubic
    const ease = 1 - Math.pow(1 - progress, 3);

    for (let i = 0; i < arr.length; i += 3) {
      const sx = startArr[i];
      const sy = startArr[i + 1];
      const sz = startArr[i + 2];

      const tx = targetArr[i];
      const ty = targetArr[i + 1];
      const tz = targetArr[i + 2];

      const shimmer = progress > 0.95 ? Math.sin(time * 2.2 + i * 0.05) * 0.015 : 0;

      arr[i] = sx + (tx - sx) * ease + shimmer;
      arr[i + 1] = sy + (ty - sy) * ease;
      arr[i + 2] = sz + (tz - sz) * ease + shimmer;
    }
    posAttr.needsUpdate = true;
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (this.isRevealed && this.revealProgress < 1) {
      this.revealProgress = Math.min(1, this.revealProgress + delta * 0.55);
      this.updateMorph(
        this.treePoints,
        this.treeStartPositions,
        this.treeTargetPositions,
        this.revealProgress,
        elapsed
      );
      this.updateMorph(
        this.ribbonPoints,
        this.ribbonStartPositions,
        this.ribbonTargetPositions,
        this.revealProgress,
        elapsed
      );

      const starAlpha = Math.max(0, (this.revealProgress - 0.55) / 0.45);
      this.topperStar.material.opacity = starAlpha;
      this.topperSprite.material.opacity = starAlpha * 0.85;
      this.groundRing.material.opacity = starAlpha * 0.65;
    } else if (this.isRevealed) {
      // Gentle breathing shimmer
      this.topperStar.rotation.y = elapsed * 0.8;
      const pulse = 2.0 + Math.sin(elapsed * 2.8) * 0.28;
      this.topperSprite.scale.set(pulse, pulse, 1);
      this.groundRing.rotation.y = -elapsed * 0.15;
    } else {
      // Pre-open slow nebula drift
      this.treeGroup.rotation.y = elapsed * 0.08;
    }

    // Snowfall
    const snowAttr = this.snow.geometry.attributes.position;
    const snowArr = snowAttr.array;
    for (let i = 0; i < snowArr.length; i += 3) {
      const idx = i / 3;
      snowArr[i + 1] -= this.snowSpeeds[idx] * delta;
      snowArr[i] += Math.sin(elapsed * 0.6 + idx) * 0.006;
      if (snowArr[i + 1] < -4) {
        snowArr[i + 1] = 18;
      }
    }
    snowAttr.needsUpdate = true;

    // Starfield subtle drift
    this.starfield.rotation.y = elapsed * 0.012;

    // Active firework bursts
    for (let b = this.bursts.length - 1; b >= 0; b--) {
      const burst = this.bursts[b];
      burst.life -= delta * 0.85;
      if (burst.life <= 0) {
        this.scene.remove(burst.points);
        burst.points.geometry.dispose();
        burst.points.material.dispose();
        this.bursts.splice(b, 1);
        continue;
      }

      const attr = burst.points.geometry.attributes.position;
      const arr = attr.array;
      for (let i = 0; i < burst.velocities.length; i++) {
        const v = burst.velocities[i];
        v.y -= 1.6 * delta; // gentle gravity
        v.multiplyScalar(0.97);
        arr[i * 3] += v.x * delta;
        arr[i * 3 + 1] += v.y * delta;
        arr[i * 3 + 2] += v.z * delta;
      }
      attr.needsUpdate = true;
      burst.points.material.opacity = burst.life;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
