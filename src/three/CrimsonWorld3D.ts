import * as THREE from 'three';
import gsap from 'gsap';

export type WorldSceneMode = 'lock' | 'envelope' | 'home' | 'math' | 'letters' | 'puzzle' | 'summit';

export class CrimsonWorld3D {
  private readonly container: HTMLElement;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;

  // Smooth damped camera target
  private readonly lookTarget = new THREE.Vector3(0, 0.4, -1.5);
  private readonly desiredLook = new THREE.Vector3(0, 0.4, -1.5);

  // 3D Terrain & Topographic Mountain
  private readonly mountainGroup = new THREE.Group();
  private readonly contourLines: THREE.LineSegments;
  private readonly summitBeacon: THREE.Mesh;
  private readonly summitHalo: THREE.Mesh;

  // 3D Silky Closed Velvet Envelope with Embossed Gold Wax Seal
  private readonly envelopeGroup = new THREE.Group();
  private readonly flapPivot = new THREE.Group();
  private readonly waxSealGroup = new THREE.Group();
  private readonly innerCard: THREE.Mesh;
  private envelopeOpen = false;

  // Golden Particles + Math Glyphs
  private readonly particles: THREE.Points;
  private readonly glyphGroup = new THREE.Group();
  private readonly burstParticles: THREE.Points;
  private burstVelocities: Float32Array;
  private burstLife = 0;

  private mode: WorldSceneMode = 'lock';
  private pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  private clock = new THREE.Clock();
  private rafId = 0;
  private onEnvelopeClicked?: () => void;
  private readonly raycaster = new THREE.Raycaster();
  private readonly mouseNDC = new THREE.Vector2();

  constructor(container: HTMLElement, onEnvelopeClicked?: () => void) {
    this.container = container;
    this.onEnvelopeClicked = onEnvelopeClicked;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x28050d, 0.038);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
    this.camera.position.set(0, 3.8, 13.5);
    this.camera.lookAt(this.lookTarget);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    // Cap pixel ratio at 1.5 for silky locked 60fps on laptops & phones
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    // Warm Velvet Crimson & Champagne Gold Studio Lights
    const hemi = new THREE.HemisphereLight(0xfff0d4, 0x3b0712, 1.5);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4de, 2.2);
    keyLight.position.set(5, 9, 9);
    this.scene.add(keyLight);

    const goldRim = new THREE.PointLight(0xe5c374, 4.2, 26);
    goldRim.position.set(-5.5, 4.5, 6.5);
    this.scene.add(goldRim);

    const crimsonFill = new THREE.PointLight(0xa91837, 3.6, 24);
    crimsonFill.position.set(5.5, -1.2, 6.5);
    this.scene.add(crimsonFill);

    // 1. Build 3D Topographic Alpine Mountain
    const { terrainMesh, contourLines, trailCurveTube, summitBeacon, summitHalo } = this.buildTopographicMountain();
    this.contourLines = contourLines;
    this.summitBeacon = summitBeacon;
    this.summitHalo = summitHalo;
    this.mountainGroup.add(terrainMesh, contourLines, trailCurveTube, summitBeacon, summitHalo);
    this.mountainGroup.position.set(0, -3.4, -3.4);
    this.scene.add(this.mountainGroup);

    // 2. Build Flush, Silky-Smooth 3D Velvet Envelope
    this.innerCard = this.buildVelvetEnvelope();
    this.envelopeGroup.position.set(0, -8, 4.8);
    this.envelopeGroup.visible = false;
    this.scene.add(this.envelopeGroup);

    // 3. Build Shimmering Gold Dust & Floating Math Symbols
    this.particles = this.buildAmbientParticles();
    this.scene.add(this.particles);
    this.buildFloatingMathGlyphs();
    this.scene.add(this.glyphGroup);

    // 4. Celebration Burst Particles
    const { points, velocities } = this.buildBurstSystem();
    this.burstParticles = points;
    this.burstVelocities = velocities;
    this.scene.add(this.burstParticles);

    this.bindEvents();
    this.animate();
  }

  private getHeightAt(x: number, z: number): number {
    const d1 = (x - 1.2) * (x - 1.2) * 0.08 + (z + 0.8) * (z + 0.8) * 0.085;
    const peak1 = 4.8 * Math.exp(-d1);
    const d2 = (x + 5.2) * (x + 5.2) * 0.07 + (z - 1.2) * (z - 1.2) * 0.09;
    const peak2 = 3.0 * Math.exp(-d2);
    const d3 = (x - 6.4) * (x - 6.4) * 0.09 + (z + 2.5) * (z + 2.5) * 0.08;
    const peak3 = 2.5 * Math.exp(-d3);
    const ridge = Math.sin(x * 0.52) * Math.cos(z * 0.45) * 0.42;
    return peak1 + peak2 + peak3 + ridge;
  }

  private buildTopographicMountain() {
    const width = 26;
    const depth = 20;
    const segX = 48;
    const segZ = 38;
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, this.getHeightAt(x, z));
    }
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x470b18,
      roughness: 0.82,
      metalness: 0.14,
      transparent: true,
      opacity: 0.92,
    });
    const terrainMesh = new THREE.Mesh(geo, terrainMat);

    const wireGeo = new THREE.WireframeGeometry(geo);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0xdfbe76,
      transparent: true,
      opacity: 0.16,
    });
    const contourLines = new THREE.LineSegments(wireGeo, wireMat);
    contourLines.position.y = 0.03;

    const trailPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = -7.8 + t * 9.0 + Math.sin(t * Math.PI * 2.1) * 1.05;
      const z = 5.4 - t * 6.2 + Math.cos(t * Math.PI * 1.5) * 0.65;
      const y = this.getHeightAt(x, z) + 0.16;
      trailPts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(trailPts);
    const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.044, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: 0xf6d88b,
      transparent: true,
      opacity: 0.9,
    });
    const trailCurveTube = new THREE.Mesh(tubeGeo, tubeMat);

    const peakPos = trailPts[trailPts.length - 1];
    const beaconGeo = new THREE.OctahedronGeometry(0.22, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xfce7a2,
      emissive: 0xd4a445,
      emissiveIntensity: 1.35,
      metalness: 0.8,
      roughness: 0.2,
    });
    const summitBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    summitBeacon.position.copy(peakPos).add(new THREE.Vector3(0, 0.34, 0));

    const haloGeo = new THREE.RingGeometry(0.3, 0.38, 32);
    haloGeo.rotateX(-Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf6d88b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });
    const summitHalo = new THREE.Mesh(haloGeo, haloMat);
    summitHalo.position.copy(peakPos).add(new THREE.Vector3(0, 0.08, 0));

    return { terrainMesh, contourLines, trailCurveTube, summitBeacon, summitHalo };
  }

  private createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
    const x = -w / 2;
    const y = -h / 2;
    const s = new THREE.Shape();
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  private buildVelvetEnvelope(): THREE.Mesh {
    const W = 3.6;
    const H = 2.34;

    const velvetMain = new THREE.MeshStandardMaterial({
      color: 0x730e23,
      roughness: 0.68,
      metalness: 0.08,
    });
    const velvetShade = new THREE.MeshStandardMaterial({
      color: 0x5c0a1b,
      roughness: 0.74,
      metalness: 0.06,
    });
    const velvetBack = new THREE.MeshStandardMaterial({
      color: 0x4b0816,
      roughness: 0.78,
      metalness: 0.05,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xe9c979,
      metalness: 0.82,
      roughness: 0.24,
      emissive: 0x543809,
      emissiveIntensity: 0.32,
    });

    // 1. Rounded Back Body (flush, zero sharp boxy corners)
    const backGeo = new THREE.ExtrudeGeometry(this.createRoundedRectShape(W, H, 0.14), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    const backMesh = new THREE.Mesh(backGeo, velvetBack);
    backMesh.position.z = -0.04;
    this.envelopeGroup.add(backMesh);

    // 2. Hidden Cream Wedding Invitation Card (tucked cleanly inside; rises out ONLY when opened)
    const cardCanvas = document.createElement('canvas');
    cardCanvas.width = 640;
    cardCanvas.height = 400;
    const ctx = cardCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#fbf4e9';
      ctx.fillRect(0, 0, 640, 400);
      ctx.strokeStyle = '#c9a24d';
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, 600, 360);
      ctx.strokeStyle = 'rgba(201,162,77,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 32, 576, 336);
      ctx.fillStyle = '#5c1122';
      ctx.font = 'italic 68px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Dya & Nanda', 320, 175);
      ctx.fillStyle = '#8d6a2b';
      ctx.font = '600 22px sans-serif';
      ctx.fillText('HAPPY WEDDING, BU YULI', 320, 238);
      ctx.fillStyle = '#7c2939';
      ctx.font = '18px monospace';
      ctx.fillText('17 · 12 · 2026  |  11 TJKT 1', 320, 286);
    }
    const cardTex = new THREE.CanvasTexture(cardCanvas);
    cardTex.colorSpace = THREE.SRGBColorSpace;
    const innerCard = new THREE.Mesh(
      new THREE.BoxGeometry(3.05, 1.9, 0.025),
      new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.55 }),
    );
    innerCard.position.set(0, -0.06, 0.03);
    innerCard.visible = false; // Completely sealed inside until opened!
    this.envelopeGroup.add(innerCard);

    // 3. Flush Left & Right Side Flaps (closes the envelope pocket seamlessly!)
    const leftShape = new THREE.Shape();
    leftShape.moveTo(-W / 2, H / 2 - 0.06);
    leftShape.lineTo(0.06, -0.04);
    leftShape.lineTo(-W / 2, -H / 2 + 0.06);
    leftShape.closePath();
    const sideExtrude = { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 3 };
    const leftFlap = new THREE.Mesh(new THREE.ExtrudeGeometry(leftShape, sideExtrude), velvetShade);
    leftFlap.position.z = 0.055;
    this.envelopeGroup.add(leftFlap);

    const rightShape = new THREE.Shape();
    rightShape.moveTo(W / 2, H / 2 - 0.06);
    rightShape.lineTo(-0.06, -0.04);
    rightShape.lineTo(W / 2, -H / 2 + 0.06);
    rightShape.closePath();
    const rightFlap = new THREE.Mesh(new THREE.ExtrudeGeometry(rightShape, sideExtrude), velvetShade);
    rightFlap.position.z = 0.058;
    this.envelopeGroup.add(rightFlap);

    // 4. Bottom Front Fold (smooth curved peak matching luxury stationery)
    const botShape = new THREE.Shape();
    botShape.moveTo(-W / 2, -H / 2);
    botShape.lineTo(W / 2, -H / 2);
    botShape.lineTo(W / 2, -H / 2 + 0.14);
    botShape.quadraticCurveTo(0.24, 0.18, 0, 0.22);
    botShape.quadraticCurveTo(-0.24, 0.18, -W / 2, -H / 2 + 0.14);
    botShape.closePath();
    const botMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(botShape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelThickness: 0.014,
        bevelSize: 0.014,
        bevelSegments: 4,
      }),
      velvetMain,
    );
    botMesh.position.z = 0.088;
    this.envelopeGroup.add(botMesh);

    // 5. Top Curved Velvet Flap (completely covers top seam cleanly)
    const topShape = new THREE.Shape();
    topShape.moveTo(-W / 2 + 0.02, 0);
    topShape.lineTo(W / 2 - 0.02, 0);
    topShape.quadraticCurveTo(0.32, -1.25, 0, -1.36);
    topShape.quadraticCurveTo(-0.32, -1.25, -W / 2 + 0.02, 0);
    topShape.closePath();
    const flapMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(topShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 4,
      }),
      velvetMain,
    );
    flapMesh.position.set(0, 0, -0.01);

    // Subtle gold piping line along the flap edge
    const flapCurvePts = topShape.getPoints(36).map((p) => new THREE.Vector3(p.x, p.y, 0.042));
    const goldPiping = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(flapCurvePts),
      new THREE.LineBasicMaterial({ color: 0xe5c374, transparent: true, opacity: 0.65 }),
    );
    this.flapPivot.position.set(0, H / 2 - 0.02, 0.13);
    this.flapPivot.add(flapMesh, goldPiping);
    this.envelopeGroup.add(this.flapPivot);

    // 6. Sculpted Smooth Gold Wax Seal (Organic Medallion with Heart Crest)
    const waxBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.085, 48), goldMat);
    waxBase.rotation.x = Math.PI / 2;
    const waxRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.036, 18, 48), goldMat);
    waxRing.position.z = 0.04;

    // Smooth embossed heart inside wax seal
    const hShape = new THREE.Shape();
    hShape.moveTo(0, -0.11);
    hShape.bezierCurveTo(0.16, 0.02, 0.16, 0.16, 0, 0.07);
    hShape.bezierCurveTo(-0.16, 0.16, -0.16, 0.02, 0, -0.11);
    const waxHeart = new THREE.Mesh(
      new THREE.ExtrudeGeometry(hShape, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 3,
      }),
      goldMat,
    );
    waxHeart.position.set(0, -0.01, 0.035);

    this.waxSealGroup.add(waxBase, waxRing, waxHeart);
    this.waxSealGroup.position.set(0, -0.16, 0.175);
    this.waxSealGroup.name = 'WaxSealTarget';
    this.envelopeGroup.add(this.waxSealGroup);

    return innerCard;
  }

  private buildAmbientParticles(): THREE.Points {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 1] = Math.random() * 13 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf4d58d,
      size: 0.08,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
  }

  private buildFloatingMathGlyphs(): void {
    const symbols = ['π', '∞', '∑', '∫', 'θ', 'Δ', '√', '♥'];
    symbols.forEach((sym, i) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = 'rgba(244, 213, 141, 0.72)';
        ctx.font = 'italic 76px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sym, 64, 68);
      }
      const tex = new THREE.CanvasTexture(c);
      const spriteMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      const angle = (i / symbols.length) * Math.PI * 2;
      const radius = 5.6 + (i % 3) * 1.8;
      sprite.position.set(
        Math.cos(angle) * radius,
        (i % 2 === 0 ? 1.8 : -0.4) + Math.sin(i) * 1.2,
        -2.8 + Math.sin(angle) * 3.2,
      );
      sprite.scale.set(0.9, 0.9, 1);
      sprite.userData = { baseY: sprite.position.y, speed: 0.45 + (i % 4) * 0.14, phase: i * 1.1 };
      this.glyphGroup.add(sprite);
    });
  }

  private buildBurstSystem() {
    const count = 120;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe49e,
      size: 0.13,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    return { points, velocities };
  }

  public triggerCelebrationBurst(origin = new THREE.Vector3(0, 0.4, 4.4)): void {
    const posAttr = this.burstParticles.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length / 3; i++) {
      arr[i * 3] = origin.x;
      arr[i * 3 + 1] = origin.y;
      arr[i * 3 + 2] = origin.z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 0.055 + Math.random() * 0.12;
      this.burstVelocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      this.burstVelocities[i * 3 + 1] = Math.cos(phi) * speed + 0.035;
      this.burstVelocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    posAttr.needsUpdate = true;
    this.burstLife = 1.0;
    (this.burstParticles.material as THREE.PointsMaterial).opacity = 0.95;
  }

  public setMode(nextMode: WorldSceneMode): void {
    this.mode = nextMode;

    const presets: Record<WorldSceneMode, { pos: [number, number, number]; look: [number, number, number] }> = {
      lock: { pos: [0, 3.6, 13.8], look: [0, 0.4, -1.5] },
      envelope: { pos: [0, 0.2, 10.2], look: [0, 0.05, 4.8] },
      home: { pos: [0.3, 2.7, 11.4], look: [0, 0.4, -2.2] },
      math: { pos: [-4.0, 4.1, 10.6], look: [0.8, 0.6, -2.8] },
      letters: { pos: [3.0, 3.2, 11.2], look: [0, 0.4, -2.4] },
      puzzle: { pos: [-2.4, 2.9, 10.4], look: [0.4, 0.4, -2.4] },
      summit: { pos: [1.6, 5.0, 7.8], look: [0.8, 1.2, -3.4] },
    };

    const target = presets[nextMode];
    gsap.killTweensOf(this.camera.position);
    gsap.to(this.camera.position, {
      x: target.pos[0],
      y: target.pos[1],
      z: target.pos[2],
      duration: 1.45,
      ease: 'expo.out',
    });
    this.desiredLook.set(target.look[0], target.look[1], target.look[2]);

    if (nextMode === 'envelope') {
      this.envelopeGroup.visible = true;
      this.envelopeOpen = false;
      this.flapPivot.rotation.x = 0;
      this.innerCard.visible = false;
      this.innerCard.position.set(0, -0.06, 0.03);
      this.waxSealGroup.scale.set(1, 1, 1);
      this.waxSealGroup.visible = true;
      gsap.killTweensOf(this.envelopeGroup.position);
      gsap.killTweensOf(this.envelopeGroup.rotation);
      gsap.fromTo(
        this.envelopeGroup.position,
        { y: -3.2, z: 4.8 },
        { y: 0.05, z: 4.8, duration: 1.15, ease: 'expo.out' },
      );
      gsap.fromTo(
        this.envelopeGroup.rotation,
        { y: -0.28, x: 0.14 },
        { y: 0, x: 0.04, duration: 1.2, ease: 'expo.out' },
      );
    } else if (this.envelopeGroup.visible) {
      gsap.to(this.envelopeGroup.position, {
        y: -7.5,
        duration: 0.9,
        ease: 'power3.inOut',
        onComplete: () => {
          if (this.mode !== 'envelope') {
            this.envelopeGroup.visible = false;
          }
        },
      });
    }
  }

  public openEnvelope3D(onComplete?: () => void): void {
    if (this.envelopeOpen) return;
    this.envelopeOpen = true;
    this.innerCard.visible = true;
    this.triggerCelebrationBurst(new THREE.Vector3(0, -0.1, 5.1));

    const tl = gsap.timeline({
      onComplete: () => onComplete?.(),
    });
    tl.to(this.waxSealGroup.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.18, ease: 'power2.out' })
      .to(this.waxSealGroup.scale, { x: 0, y: 0, z: 0, duration: 0.28, ease: 'power3.in' })
      .to(this.flapPivot.rotation, { x: -Math.PI * 0.94, duration: 0.82, ease: 'power3.inOut' }, '-=0.14')
      .to(this.innerCard.position, { y: 1.48, z: 0.28, duration: 0.85, ease: 'expo.out' }, '-=0.45')
      .to(this.envelopeGroup.rotation, { y: 0.14, x: -0.05, duration: 0.65, ease: 'power2.out' }, '-=0.6');
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    window.addEventListener('pointermove', (e) => {
      this.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    this.renderer.domElement.addEventListener('click', (e) => {
      if (this.mode !== 'envelope' || this.envelopeOpen) return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hits = this.raycaster.intersectObject(this.envelopeGroup, true);
      if (hits.length > 0) {
        this.onEnvelopeClicked?.();
      }
    });
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;
    const damp = 1 - Math.exp(-5.5 * dt);

    this.pointer.x += (this.pointer.tx - this.pointer.x) * damp;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * damp;

    // Smoothly damp lookAt target so camera transitions NEVER snap or jerk!
    this.lookTarget.lerp(this.desiredLook, 1 - Math.exp(-4.2 * dt));

    // Gentle living alpine terrain sway + parallax
    this.mountainGroup.rotation.y = Math.sin(t * 0.12) * 0.08 + this.pointer.x * 0.1;
    this.mountainGroup.rotation.x = this.pointer.y * 0.035;
    (this.contourLines.material as THREE.LineBasicMaterial).opacity = 0.14 + Math.sin(t * 0.85) * 0.045;

    // Summit Beacon smooth spin
    this.summitBeacon.rotation.y = t * 1.25;
    const haloScale = 1 + Math.sin(t * 2.4) * 0.18;
    this.summitHalo.scale.set(haloScale, haloScale, 1);

    // Floating 3D Velvet Envelope silky idle levitation
    if (this.envelopeGroup.visible && !this.envelopeOpen) {
      this.envelopeGroup.position.y += (0.05 + Math.sin(t * 1.5) * 0.08 - this.envelopeGroup.position.y) * damp;
      this.envelopeGroup.rotation.y += (this.pointer.x * 0.2 + Math.sin(t * 0.8) * 0.045 - this.envelopeGroup.rotation.y) * damp;
      this.envelopeGroup.rotation.x += (0.04 - this.pointer.y * 0.11 - this.envelopeGroup.rotation.x) * damp;
    }

    this.particles.rotation.y = t * 0.025;
    this.particles.position.y = Math.sin(t * 0.35) * 0.22;

    this.glyphGroup.children.forEach((child) => {
      const { baseY, speed, phase } = child.userData as { baseY: number; speed: number; phase: number };
      child.position.y = baseY + Math.sin(t * speed + phase) * 0.3;
    });

    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt * 0.9);
      const posAttr = this.burstParticles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const stepScale = dt * 60;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3] += this.burstVelocities[i * 3] * stepScale;
        arr[i * 3 + 1] += this.burstVelocities[i * 3 + 1] * stepScale;
        arr[i * 3 + 2] += this.burstVelocities[i * 3 + 2] * stepScale;
        this.burstVelocities[i * 3 + 1] -= 0.0022 * stepScale;
      }
      posAttr.needsUpdate = true;
      (this.burstParticles.material as THREE.PointsMaterial).opacity = this.burstLife;
    }

    this.camera.lookAt(this.lookTarget);
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
