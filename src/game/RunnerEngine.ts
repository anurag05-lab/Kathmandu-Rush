import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CHARACTERS, POWERUP_UPGRADES, ZONES } from '../data/catalog';
import { soundEngine } from '../audio/soundEngine';
import {
  ActivePowerups,
  CharacterId,
  CollectibleType,
  GamePhase,
  HoverboardId,
  HudSnapshot,
  ObstacleType,
  PowerupLevels,
  ZoneId,
} from '../types/game';
import {
  ArticulatedRoadDog,
  ArticulatedRunner,
  buildCollectibleMesh,
  buildHorizonBackdrop,
  buildHoverboardMesh,
  buildObstacleMesh,
  buildRoadDogChaser,
  buildRoadsideScenery,
  buildRunnerModel,
} from './models';
import { createProceduralTextures, ProceduralTextureSet } from './textures';

const LANE_WIDTH = 2.4;
const ROAD_SEGMENTS = 10;
const SEGMENT_LENGTH = 16;
const GRAVITY = -34;
const JUMP_VELOCITY = 13.4;

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface ActiveObstacle {
  type: ObstacleType;
  lane: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  minY: number;
  speedMult: number;
  honked: boolean;
  smashed: boolean;
  mesh: THREE.Group;
}

interface ActiveCollectible {
  type: CollectibleType;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
}

interface Particle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
}

export class RunnerEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextureSet;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl = false;

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private roadMat!: THREE.MeshStandardMaterial;
  private roadSegments: THREE.Mesh[] = [];
  private sceneryChunks: { z: number; group: THREE.Group; swayNodes: THREE.Object3D[] }[] = [];
  private horizonGroup: THREE.Group | null = null;
  private groundPlane!: THREE.Mesh;

  private runner!: ArticulatedRunner;
  private hoverboardMesh: THREE.Group | null = null;
  private roadDog!: ArticulatedRoadDog;

  private obstacles: ActiveObstacle[] = [];
  private collectibles: ActiveCollectible[] = [];

  private particleMesh!: THREE.InstancedMesh;
  private particles: Particle[] = [];

  private phase: GamePhase = 'title';
  private characterId: CharacterId = 'student';
  private hoverboardId: HoverboardId = 'changa';
  private zoneId: ZoneId = 'thamel';
  private powerupLevels: PowerupLevels;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private targetLane = 0;
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private slideTimer = 0;
  private slideDuration = 0.72;
  private squashY = 1;
  private crashAnimTimer = 0;
  private pendingCrashSnapshot: HudSnapshot | null = null;

  private baseSpeed = 16.5;
  private currentSpeed = 16.5;
  private distance = 0;
  private score = 0;
  private runRupees = 0;
  private runChanga = 0;
  private momoStacks = 1;

  private powerups: ActivePowerups = {
    chiyaBoost: 0,
    magnet: 0,
    momoMultiplier: 0,
    hoverboardShield: 0,
    hoverboardCooldown: 0,
  };

  private invulnTimer = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private chaserProximity = 0.45;
  private dogBarkTimer = 0;
  private nextBarkCooldown = 2.5;
  private spawnZCursor = -38;
  private hudEmitAcc = 0;

  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerActive = false;
  private lastTapTime = 0;

  constructor(
    container: HTMLElement,
    initialConfig: {
      characterId: CharacterId;
      hoverboardId: HoverboardId;
      zoneId: ZoneId;
      powerupLevels: PowerupLevels;
    },
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.characterId = initialConfig.characterId;
    this.hoverboardId = initialConfig.hoverboardId;
    this.zoneId = initialConfig.zoneId;
    this.powerupLevels = { ...initialConfig.powerupLevels };

    this.initRenderer();
    this.initScene();
    this.bindEvents();
    this.applyZoneTheme(this.zoneId);
    this.rebuildRunner();
    this.rebuildScenery();
    this.resetRunState();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private initRenderer(): void {
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );

    this.container.appendChild(this.renderer.domElement);
  }

  private initScene(): void {
    this.scene = new THREE.Scene();

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 240);
    this.camera.position.set(0, 4.2, 7.2);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmremGenerator.dispose();

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    this.hemiLight = new THREE.HemisphereLight(0x87b8e8, 0x7a482b, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff0cc, 2.5);
    this.keyLight.position.set(14, 24, 12);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 70;
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.75);
    this.rimLight.position.set(-10, 8, -18);
    this.scene.add(this.rimLight);

    const apronGeo = new THREE.PlaneGeometry(320, 320);
    apronGeo.rotateX(-Math.PI / 2);
    const apronMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.95 });
    this.groundPlane = new THREE.Mesh(apronGeo, apronMat);
    this.groundPlane.position.set(0, -0.04, -60);
    this.groundPlane.receiveShadow = true;
    this.scene.add(this.groundPlane);

    this.roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.roadTexture,
      roughness: 0.86,
      metalness: 0.04,
    });
    const segGeo = new THREE.PlaneGeometry(9.6, SEGMENT_LENGTH);
    segGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < ROAD_SEGMENTS; i++) {
      const seg = new THREE.Mesh(segGeo, this.roadMat);
      seg.position.set(0, 0, 16 - i * SEGMENT_LENGTH);
      seg.receiveShadow = true;
      this.scene.add(seg);
      this.roadSegments.push(seg);
    }

    // Energetic Nepali Street Dog (Road Dog) chaser
    this.roadDog = buildRoadDogChaser(this.textures);
    this.scene.add(this.roadDog.root);

    const pGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, 80);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);

    for (let i = 0; i < 80; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(0, -50, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.5,
        scale: 1,
        color: new THREE.Color(0xfef08a),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, this.particles[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
  }

  private applyZoneTheme(zoneId: ZoneId): void {
    const z = ZONES.find((item) => item.id === zoneId) ?? ZONES[0];
    this.scene.background = new THREE.Color(z.skyHex);
    this.scene.fog = new THREE.FogExp2(z.fogHex, z.fogDensity);
    this.keyLight.color.setHex(z.sunHex);
    this.keyLight.intensity = z.sunIntensity;
    this.hemiLight.color.setHex(z.hemiSkyHex);
    this.hemiLight.groundColor.setHex(z.hemiGroundHex);

    const apronMat = this.groundPlane.material as THREE.MeshStandardMaterial;
    apronMat.color.setHex(z.hemiGroundHex);

    if (this.horizonGroup) {
      this.scene.remove(this.horizonGroup);
    }
    this.horizonGroup = buildHorizonBackdrop(zoneId);
    this.scene.add(this.horizonGroup);
  }

  private rebuildRunner(): void {
    if (this.runner) {
      this.scene.remove(this.runner.root);
    }
    const spec = CHARACTERS.find((c) => c.id === this.characterId) ?? CHARACTERS[0];
    this.runner = buildRunnerModel(spec, this.textures);
    this.scene.add(this.runner.root);

    this.rebuildHoverboardMesh();
  }

  private rebuildHoverboardMesh(): void {
    if (!this.runner) return;
    if (this.hoverboardMesh) {
      this.runner.hoverboardMount.remove(this.hoverboardMesh);
    }
    this.hoverboardMesh = buildHoverboardMesh(this.hoverboardId, this.textures);
    this.hoverboardMesh.visible = this.powerups.hoverboardShield > 0 || this.phase === 'title';
    this.runner.hoverboardMount.add(this.hoverboardMesh);
  }

  private rebuildScenery(): void {
    for (const chunk of this.sceneryChunks) {
      this.scene.remove(chunk.group);
    }
    this.sceneryChunks = [];

    for (let i = 0; i < 16; i++) {
      const z = 14 - i * 8.5;
      const chunkGroup = new THREE.Group();
      const left = buildRoadsideScenery(this.zoneId, -1, this.textures);
      left.position.set(-7.6, 0, 0);
      const right = buildRoadsideScenery(this.zoneId, 1, this.textures);
      right.position.set(7.6, 0, 0);
      chunkGroup.add(left, right);

      const swayNodes: THREE.Object3D[] = [
        ...((left.userData.swayNodes as THREE.Object3D[]) ?? []),
        ...((right.userData.swayNodes as THREE.Object3D[]) ?? []),
      ];

      if (this.zoneId === 'tihar' && i % 3 === 0) {
        const rangoli = new THREE.Mesh(
          new THREE.PlaneGeometry(1.6, 1.6),
          new THREE.MeshBasicMaterial({
            map: this.textures.rangoliTexture,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          })
        );
        rangoli.rotation.x = -Math.PI / 2;
        rangoli.position.set(((i % 3) - 1) * LANE_WIDTH, 0.025, 0);
        chunkGroup.add(rangoli);
      }

      chunkGroup.position.z = z;
      this.scene.add(chunkGroup);
      this.sceneryChunks.push({ z, group: chunkGroup, swayNodes });
    }
  }

  public setCharacter(id: CharacterId): void {
    if (this.characterId === id) return;
    this.characterId = id;
    this.rebuildRunner();
  }

  public setHoverboard(id: HoverboardId): void {
    if (this.hoverboardId === id) return;
    this.hoverboardId = id;
    this.rebuildHoverboardMesh();
  }

  public setZone(id: ZoneId): void {
    if (this.zoneId === id) return;
    this.zoneId = id;
    this.applyZoneTheme(id);
    this.rebuildScenery();
  }

  public setPowerupLevels(levels: PowerupLevels): void {
    this.powerupLevels = { ...levels };
  }

  private getPowerupDuration(id: 'chiya' | 'magnet' | 'momo' | 'hoverboard'): number {
    const spec = POWERUP_UPGRADES.find((p) => p.id === id)!;
    const lvl = Math.max(1, this.powerupLevels[id] || 1);
    return spec.baseDuration + (lvl - 1) * spec.bonusPerLevel;
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public startRun(): void {
    this.resetRunState();
    this.phase = 'playing';
    if (this.hoverboardMesh) this.hoverboardMesh.visible = false;
    soundEngine.startMusic();
    soundEngine.playDogBark(2);
    this.dogBarkTimer = 0.45;
    this.emitHud();
  }

  public pauseRun(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      soundEngine.stopMusic();
    }
  }

  public resumeRun(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.clock.getDelta();
      soundEngine.startMusic();
    }
  }

  public returnToTitle(): void {
    this.resetRunState();
    this.phase = 'title';
    soundEngine.stopMusic();
    if (this.hoverboardMesh) this.hoverboardMesh.visible = true;
    this.emitHud();
  }

  public activateHoverboard(): void {
    if (this.phase !== 'playing' || this.crashAnimTimer > 0) return;
    if (this.powerups.hoverboardShield > 0 || this.powerups.hoverboardCooldown > 0) return;
    this.powerups.hoverboardShield = this.getPowerupDuration('hoverboard');
    this.powerups.hoverboardCooldown = 20;
    if (this.hoverboardMesh) this.hoverboardMesh.visible = true;
    this.spawnBurst(this.playerX, this.playerY + 0.4, 0, 0x38bdf8, 16);
    soundEngine.playSpecialPickup();
    this.emitHud();
  }

  private resetRunState(): void {
    for (const obs of this.obstacles) this.scene.remove(obs.mesh);
    this.obstacles = [];
    for (const col of this.collectibles) this.scene.remove(col.mesh);
    this.collectibles = [];

    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.squashY = 1;
    this.crashAnimTimer = 0;
    this.pendingCrashSnapshot = null;

    this.baseSpeed = 16.5;
    this.currentSpeed = 16.5;
    this.distance = 0;
    this.score = 0;
    this.runRupees = 0;
    this.runChanga = 0;
    this.momoStacks = 1;

    this.powerups = {
      chiyaBoost: 0,
      magnet: 0,
      momoMultiplier: 0,
      hoverboardShield: 0,
      hoverboardCooldown: 0,
    };

    this.invulnTimer = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.chaserProximity = 0.45;
    this.dogBarkTimer = 0;
    this.nextBarkCooldown = 5.5;
    this.spawnZCursor = -34;

    if (this.runner) {
      this.runner.root.position.set(0, 0, 0);
      this.runner.bodyPivot.position.set(0, 0, 0);
      this.runner.bodyPivot.rotation.set(0, 0, 0);
      this.runner.bodyPivot.scale.set(1, 1, 1);
      this.runner.bodyPivot.visible = true;
    }

    for (let i = 0; i < 4; i++) {
      this.spawnNextPattern();
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
  }

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = (): void => {
    this.pointerActive = false;
    if (this.phase === 'playing' && this.crashAnimTimer <= 0) {
      this.pauseRun();
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing' || this.crashAnimTimer > 0) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
        this.shiftLane(-1);
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.shiftLane(1);
        break;
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        this.triggerJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.triggerSlide();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyE':
        this.activateHoverboard();
        break;
    }
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.crashAnimTimer > 0) return;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerActive = true;

    const now = performance.now();
    if (now - this.lastTapTime < 260) {
      this.activateHoverboard();
      this.lastTapTime = 0;
    } else {
      this.lastTapTime = now;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive || this.phase !== 'playing' || this.crashAnimTimer > 0) return;
    const dx = e.clientX - this.pointerStartX;
    const dy = e.clientY - this.pointerStartY;
    const threshold = 28;
    if (Math.abs(dx) > threshold || Math.abs(dy) > threshold) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.shiftLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.triggerJump();
      } else {
        this.triggerSlide();
      }
      this.pointerActive = false;
    }
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
  };

  private shiftLane(dir: -1 | 1): void {
    const next = Math.max(-1, Math.min(1, this.targetLane + dir));
    if (next !== this.targetLane) {
      this.targetLane = next;
      soundEngine.playLaneSwitch();
    }
  }

  private triggerJump(): void {
    this.jumpBufferTimer = 0.14;
  }

  private triggerSlide(): void {
    if (!this.isGrounded) {
      this.velY = Math.min(this.velY, -24);
    }
    this.slideTimer = this.slideDuration;
    this.squashY = 0.72;
    soundEngine.playSlide();
  }

  private spawnNextPattern(): void {
    const cursor = this.spawnZCursor;
    const difficulty = Math.min(1, this.distance / 1400);

    const lanes = [-1, 0, 1];
    const blockedCount = Math.random() < 0.35 + difficulty * 0.32 ? 2 : 1;

    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const obsLanes = lanes.slice(0, blockedCount);
    const openLane = lanes[blockedCount] ?? lanes[2];

    const pool: ObstacleType[] = [
      'tempo_moving',
      'tempo_parked',
      'scooter',
      'pushcart',
      'roadwork',
      'prayer_wire',
    ];

    for (const lane of obsLanes) {
      const type = pool[Math.floor(Math.random() * pool.length)];
      const mesh = buildObstacleMesh(type, this.textures);
      mesh.position.set(lane * LANE_WIDTH, 0, cursor);
      this.scene.add(mesh);

      const dims = this.getObstacleDims(type);
      this.obstacles.push({
        type,
        lane,
        z: cursor,
        width: dims.w,
        height: dims.h,
        depth: dims.d,
        minY: dims.minY,
        speedMult: type === 'tempo_moving' ? 1.48 : 1.0,
        honked: false,
        smashed: false,
        mesh,
      });

      if (type === 'roadwork' || type === 'scooter') {
        for (let k = -1; k <= 1; k++) {
          this.spawnCollectible(
            'rupee',
            lane,
            lane * LANE_WIDTH,
            1.7 - Math.abs(k) * 0.35,
            cursor + k * 1.4
          );
        }
      } else if (type === 'prayer_wire') {
        this.spawnCollectible('rupee', lane, lane * LANE_WIDTH, 0.35, cursor);
      }
    }

    const coinCount = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < coinCount; i++) {
      this.spawnCollectible('rupee', openLane, openLane * LANE_WIDTH, 0.25, cursor - i * 2.3);
    }

    const roll = Math.random();
    const specialZ = cursor - 5.5;
    if (roll < 0.14) {
      this.spawnCollectible('momo', openLane, openLane * LANE_WIDTH, 0.35, specialZ);
    } else if (roll < 0.24) {
      this.spawnCollectible('changa_token', openLane, openLane * LANE_WIDTH, 0.5, specialZ);
    } else if (roll < 0.31) {
      this.spawnCollectible('chiya_boost', openLane, openLane * LANE_WIDTH, 0.4, specialZ);
    } else if (roll < 0.38) {
      this.spawnCollectible('prayer_magnet', openLane, openLane * LANE_WIDTH, 0.4, specialZ);
    }

    const gap = THREE.MathUtils.lerp(24, 17, difficulty);
    this.spawnZCursor -= gap;
  }

  private getObstacleDims(type: ObstacleType): { w: number; h: number; d: number; minY: number } {
    switch (type) {
      case 'tempo_moving':
      case 'tempo_parked':
        return { w: 1.55, h: 1.8, d: 3.4, minY: 0 };
      case 'scooter':
        return { w: 0.9, h: 1.15, d: 1.45, minY: 0 };
      case 'pushcart':
        return { w: 1.5, h: 1.35, d: 2.0, minY: 0 };
      case 'roadwork':
        return { w: 1.75, h: 0.95, d: 1.5, minY: 0 };
      case 'prayer_wire':
        return { w: 2.0, h: 2.6, d: 0.55, minY: 1.15 };
    }
  }

  private spawnCollectible(
    type: CollectibleType,
    lane: number,
    x: number,
    y: number,
    z: number
  ): void {
    const mesh = buildCollectibleMesh(type, this.textures);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.collectibles.push({
      type,
      lane,
      x,
      y,
      z,
      collected: false,
      mesh,
    });
  }

  private spawnBurst(x: number, y: number, z: number, hexColor: number, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(x, y, z);
        p.vel.set(
          (Math.random() - 0.5) * 6.5,
          2.2 + Math.random() * 5.2,
          (Math.random() - 0.5) * 6.5
        );
        p.maxLife = 0.35 + Math.random() * 0.28;
        p.life = p.maxLife;
        p.scale = 0.7 + Math.random() * 0.9;
        p.color.setHex(hexColor);
        spawned++;
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    this.elapsed += dt;

    if (this.phase === 'title') {
      this.updateTitleScene(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else if (this.crashAnimTimer > 0) {
        this.updateCrashSequence(dt);
      } else {
        this.updateGameplay(dt);
      }
    }

    this.updateParticles(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateTitleScene(dt: number): void {
    const angle = Math.sin(this.elapsed * 0.45) * 0.48;
    const camX = Math.sin(angle) * 4.1;
    const camZ = Math.cos(angle) * 4.3;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 4, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, 2.3, 4, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 4, dt);
    this.camera.lookAt(0, 1.12, -0.35);

    this.runner.root.position.y = Math.sin(this.elapsed * 3.1) * 0.08 + 0.14;
    this.runner.bodyPivot.rotation.set(0, Math.sin(this.elapsed * 0.9) * 0.16, 0);
    this.runner.torso.rotation.y = Math.sin(this.elapsed * 1.6) * 0.08;
    this.runner.head.rotation.y = Math.sin(this.elapsed * 1.1) * 0.14;
    this.runner.leftArm.rotation.x = -0.35 + Math.sin(this.elapsed * 2.5) * 0.15;
    this.runner.rightArm.rotation.x = 0.25 - Math.sin(this.elapsed * 2.5) * 0.15;
    this.runner.leftLeg.rotation.x = 0.15;
    this.runner.rightLeg.rotation.x = -0.15;

    // Energetic Road Dog pacing & wagging behind
    this.roadDog.root.position.set(0.95, 0, 2.75);
    this.roadDog.root.rotation.y = -0.25;
    this.animateRoadDog(dt, 4.5, Math.sin(this.elapsed * 0.8) > 0.88);
    this.animateEnvironment(dt);
  }

  private updateCrashSequence(dt: number): void {
    this.crashAnimTimer = Math.max(0, this.crashAnimTimer - dt);
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.2);

    // Runner tumbles backward with flailing arms
    const progress = 1 - this.crashAnimTimer / 0.45;
    this.runner.bodyPivot.rotation.x = THREE.MathUtils.lerp(0, 1.25, progress);
    this.runner.bodyPivot.position.y = Math.sin(progress * Math.PI) * 0.55;
    this.runner.leftArm.rotation.x = -1.6;
    this.runner.rightArm.rotation.x = -1.4;

    // Road Dog bounds right up beside runner barking excitedly
    this.roadDog.root.position.x = THREE.MathUtils.damp(this.roadDog.root.position.x, this.playerX + 0.55, 12, dt);
    this.roadDog.root.position.z = THREE.MathUtils.damp(this.roadDog.root.position.z, 1.1, 12, dt);
    this.roadDog.root.rotation.y = 0.35;
    this.animateRoadDog(dt, 14, true);

    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;
    this.camera.position.x = this.playerX * 0.55 + sx;
    this.camera.position.y = 3.4 + sy;
    _vecA.set(this.playerX * 0.4, 0.9, -2);
    this.camera.lookAt(_vecA);

    if (this.crashAnimTimer === 0 && this.pendingCrashSnapshot) {
      this.phase = 'gameover';
      const snap = this.pendingCrashSnapshot;
      this.pendingCrashSnapshot = null;
      this.callbacks.onGameOver(snap);
    }
  }

  private updateGameplay(dt: number): void {
    this.baseSpeed = Math.min(34, 16.5 + this.distance * 0.014);
    const boostMult = this.powerups.chiyaBoost > 0 ? 1.52 : 1.0;
    this.currentSpeed = this.baseSpeed * boostMult;

    if (this.powerups.chiyaBoost > 0) {
      this.powerups.chiyaBoost = Math.max(0, this.powerups.chiyaBoost - dt);
      if (Math.random() < 0.45) {
        this.spawnBurst(this.playerX, this.playerY + 0.35, 0.3, 0xf59e0b, 1);
      }
    }
    if (this.powerups.magnet > 0) {
      this.powerups.magnet = Math.max(0, this.powerups.magnet - dt);
    }
    if (this.powerups.momoMultiplier > 0) {
      this.powerups.momoMultiplier = Math.max(0, this.powerups.momoMultiplier - dt);
      if (this.powerups.momoMultiplier === 0) this.momoStacks = 1;
    }
    if (this.powerups.hoverboardShield > 0) {
      this.powerups.hoverboardShield = Math.max(0, this.powerups.hoverboardShield - dt);
      if (this.powerups.hoverboardShield === 0 && this.hoverboardMesh) {
        this.hoverboardMesh.visible = false;
      }
    }
    if (this.powerups.hoverboardCooldown > 0) {
      this.powerups.hoverboardCooldown = Math.max(0, this.powerups.hoverboardCooldown - dt);
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    const dz = this.currentSpeed * dt;
    this.distance += dz;
    const mult = this.getMultiplier();
    this.score += dz * 2.5 * mult;

    // Scroll road & roadside scenery
    for (const seg of this.roadSegments) {
      seg.position.z += dz;
      if (seg.position.z > 24) {
        seg.position.z -= ROAD_SEGMENTS * SEGMENT_LENGTH;
      }
    }
    for (const chunk of this.sceneryChunks) {
      chunk.z += dz;
      if (chunk.z > 22) {
        chunk.z -= 16 * 8.5;
      }
      chunk.group.position.z = chunk.z;
    }
    this.animateEnvironment(dt);

    // Player lane & jump physics
    const targetX = this.targetLane * LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, 15, dt);
    const vx = (this.playerX - prevX) / Math.max(dt, 0.001);

    if (this.isGrounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.velY = JUMP_VELOCITY;
      this.isGrounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.slideTimer = 0;
      this.squashY = 1.28;
      soundEngine.playJump();
      this.spawnBurst(this.playerX, 0.1, 0, 0xd6d3d1, 6);
    }

    if (!this.isGrounded) {
      this.velY += GRAVITY * dt;
      this.playerY += this.velY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.velY = 0;
        this.isGrounded = true;
        this.squashY = 0.76;
        this.spawnBurst(this.playerX, 0.08, 0, 0xd6d3d1, 6);
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    // Expressive Runner Animation: stride bounce, lane lean/yaw, jump tuck, and 360° roll/slide!
    const isSliding = this.slideTimer > 0 && this.isGrounded;
    const stride = this.elapsed * (this.currentSpeed * 0.74);
    const runBob =
      this.isGrounded && !isSliding && this.powerups.hoverboardShield <= 0
        ? Math.abs(Math.sin(stride)) * 0.1
        : 0;

    this.runner.root.position.set(this.playerX, 0, 0);
    const hoverOffset = this.powerups.hoverboardShield > 0 ? 0.22 + Math.sin(this.elapsed * 8) * 0.05 : 0;
    this.runner.bodyPivot.position.y = this.playerY + hoverOffset + runBob;

    const scaleY = isSliding ? 0.62 : this.squashY;
    const scaleXZ = isSliding ? 1.12 : 1 / Math.sqrt(Math.max(0.6, this.squashY));
    this.runner.bodyPivot.scale.set(scaleXZ, scaleY, scaleXZ);

    // Snappy lane-switch bank + subtle directional turn
    this.runner.bodyPivot.rotation.z = THREE.MathUtils.clamp(-vx * 0.036, -0.4, 0.4);
    this.runner.bodyPivot.rotation.y = THREE.MathUtils.clamp(-vx * 0.028, -0.35, 0.35);

    // Somersault roll during first half of slide, then low tucked dash
    if (isSliding) {
      const elapsedSlide = this.slideDuration - this.slideTimer;
      if (elapsedSlide < 0.34) {
        const rollT = elapsedSlide / 0.34;
        this.runner.bodyPivot.rotation.x = -rollT * Math.PI * 2;
      } else {
        this.runner.bodyPivot.rotation.x = -0.48;
      }
      if (Math.random() < 0.4) {
        this.spawnBurst(this.playerX, 0.1, 0.2, 0xd6d3d1, 1);
      }
    } else {
      this.runner.bodyPivot.rotation.x = this.powerups.chiyaBoost > 0 ? 0.24 : 0.1;
    }

    const shadowMat = this.runner.contactShadow.material as THREE.MeshBasicMaterial;
    shadowMat.opacity = Math.max(0.14, 0.55 - this.playerY * 0.14);
    this.runner.contactShadow.scale.setScalar(Math.max(0.5, 1 - this.playerY * 0.15));

    this.runner.bodyPivot.visible = this.invulnTimer <= 0 || Math.floor(this.elapsed * 22) % 2 === 0;

    if (this.powerups.hoverboardShield > 0) {
      this.runner.torso.rotation.y = 0.35;
      this.runner.head.rotation.y = -0.35;
      this.runner.leftLeg.rotation.x = -0.25;
      this.runner.rightLeg.rotation.x = 0.25;
      this.runner.leftArm.rotation.x = -0.3;
      this.runner.rightArm.rotation.x = 0.3;
      this.runner.leftArm.rotation.z = 0.45;
      this.runner.rightArm.rotation.z = -0.45;
    } else if (!this.isGrounded) {
      this.runner.torso.rotation.y = 0;
      this.runner.head.rotation.y = 0;
      this.runner.leftLeg.rotation.x = 0.72;
      this.runner.rightLeg.rotation.x = -0.52;
      this.runner.leftArm.rotation.x = -1.05;
      this.runner.rightArm.rotation.x = -0.82;
      this.runner.leftArm.rotation.z = 0.25;
      this.runner.rightArm.rotation.z = -0.25;
    } else {
      const swing = Math.sin(stride);
      this.runner.torso.rotation.y = swing * 0.14;
      this.runner.head.rotation.y = -swing * 0.08;
      this.runner.leftLeg.rotation.x = swing * 0.92;
      this.runner.rightLeg.rotation.x = -swing * 0.92;
      this.runner.leftArm.rotation.x = -swing * 0.85;
      this.runner.rightArm.rotation.x = swing * 0.85;
      this.runner.leftArm.rotation.z = 0.08;
      this.runner.rightArm.rotation.z = -0.08;
    }

    // Lively Nepali Street Dog chase behind player!
    this.chaserProximity = Math.max(0.22, this.chaserProximity - dt * 0.032);
    this.nextBarkCooldown -= dt;
    if (this.nextBarkCooldown <= 0) {
      this.nextBarkCooldown = 5.5 + Math.random() * 4.0;
      this.dogBarkTimer = 0.42;
      soundEngine.playDogBark(2);
    }
    if (this.dogBarkTimer > 0) {
      this.dogBarkTimer = Math.max(0, this.dogBarkTimer - dt);
    }

    const dogZ = 2.05 + (1 - this.chaserProximity) * 2.3;
    const dogTargetX = this.playerX * 0.88 + Math.sin(this.elapsed * 2.4) * 0.28;
    const prevDogX = this.roadDog.root.position.x;
    this.roadDog.root.position.x = THREE.MathUtils.damp(prevDogX, dogTargetX, 8, dt);
    this.roadDog.root.position.z = dogZ;
    this.roadDog.root.rotation.y = THREE.MathUtils.clamp((prevDogX - this.roadDog.root.position.x) * 2.5, -0.35, 0.35);
    this.animateRoadDog(dt, this.currentSpeed * 0.88, this.dogBarkTimer > 0);

    // Spawn ahead
    this.spawnZCursor += dz;
    while (this.spawnZCursor > -118) {
      this.spawnNextPattern();
    }

    // Update Obstacles & Collisions
    const playerHalfW = 0.36;
    const playerBottom = this.playerY;
    const playerTop = this.playerY + (isSliding ? 0.85 : 1.72);

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += dz * obs.speedMult;
      obs.mesh.position.z = obs.z;

      // Animate Tempo spinning wheels & swaying prayer flags
      if (obs.type === 'tempo_moving') {
        const wheels = obs.mesh.userData.wheels as THREE.Mesh[] | undefined;
        if (wheels) {
          for (const w of wheels) w.rotation.x += dt * 16;
        }
        if (!obs.honked && obs.z > -46 && obs.z < -20) {
          obs.honked = true;
          soundEngine.playTempoHorn();
        }
      } else if (obs.type === 'prayer_wire') {
        const flags = obs.mesh.userData.flags as THREE.Mesh[] | undefined;
        if (flags) {
          flags.forEach((f, idx) => {
            f.rotation.x = 0.25 + Math.sin(this.elapsed * 9 + idx * 0.9) * 0.22;
            f.rotation.z = Math.cos(this.elapsed * 6 + idx) * 0.08;
          });
        }
      }

      if (!obs.smashed && Math.abs(obs.z) < obs.depth * 0.5 + 0.32) {
        const obsX = obs.lane * LANE_WIDTH;
        const overlapX = Math.abs(this.playerX - obsX) < obs.width * 0.5 + playerHalfW;
        const overlapY = playerTop > obs.minY && playerBottom < obs.height;

        if (overlapX && overlapY) {
          if (this.powerups.chiyaBoost > 0) {
            obs.smashed = true;
            this.scene.remove(obs.mesh);
            this.spawnBurst(obsX, 1.0, obs.z, 0xf59e0b, 18);
            this.shakeIntensity = 0.35;
            this.hitstopTimer = 0.035;
            this.score += 50 * mult;
            soundEngine.playShieldShatter();
          } else if (this.invulnTimer <= 0) {
            if (this.powerups.hoverboardShield > 0) {
              this.powerups.hoverboardShield = 0;
              if (this.hoverboardMesh) this.hoverboardMesh.visible = false;
              this.invulnTimer = 1.6;
              this.hitstopTimer = 0.065;
              this.shakeIntensity = 0.55;
              obs.smashed = true;
              this.scene.remove(obs.mesh);
              this.spawnBurst(this.playerX, this.playerY + 0.8, 0, 0x38bdf8, 24);
              soundEngine.playShieldShatter();
            } else {
              this.handleCrash(obs.type);
              return;
            }
          }
        }
      }

      if (obs.z > 20) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // Collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const col = this.collectibles[i];
      col.z += dz;

      if (this.powerups.magnet > 0 && col.type === 'rupee' && col.z > -22 && col.z < 4) {
        col.x = THREE.MathUtils.damp(col.x, this.playerX, 11, dt);
        col.y = THREE.MathUtils.damp(col.y, this.playerY + 0.7, 11, dt);
        col.z = THREE.MathUtils.damp(col.z, 0, 11, dt);
      }

      col.mesh.position.set(col.x, col.y + Math.sin(this.elapsed * 4 + col.z) * 0.1, col.z);
      col.mesh.rotation.y += dt * 3.2;

      const distSq =
        (col.x - this.playerX) * (col.x - this.playerX) +
        (col.y + 0.5 - (this.playerY + 0.75)) * (col.y + 0.5 - (this.playerY + 0.75)) +
        col.z * col.z;

      if (!col.collected && distSq < 1.35) {
        col.collected = true;
        this.collectItem(col);
        this.scene.remove(col.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (col.z > 14) {
        this.scene.remove(col.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Camera tracking, FOV boost, and shake
    const targetFov =
      this.powerups.chiyaBoost > 0 ? 70 : 58 + Math.min(8, (this.baseSpeed - 16.5) * 0.45);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.4);
    const sx = (Math.random() - 0.5) * this.shakeIntensity;
    const sy = (Math.random() - 0.5) * this.shakeIntensity;

    const desiredCamX = this.playerX * 0.55;
    const desiredCamY = 3.9 + this.playerY * 0.48;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredCamX, 10, dt) + sx;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredCamY, 10, dt) + sy;
    this.camera.position.z = 6.9;

    _vecA.set(this.playerX * 0.38, 1.45 + this.playerY * 0.35, -14);
    this.camera.lookAt(_vecA);

    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.065) {
      this.hudEmitAcc = 0;
      this.emitHud();
    }
  }

  private animateEnvironment(dt: number): void {
    void dt;
    for (let c = 0; c < this.sceneryChunks.length; c++) {
      const nodes = this.sceneryChunks[c].swayNodes;
      for (let n = 0; n < nodes.length; n++) {
        const node = nodes[n];
        node.rotation.z = Math.sin(this.elapsed * 2.6 + c * 0.7 + n) * 0.08;
      }
    }
  }

  private animateRoadDog(dt: number, gallopSpeed: number, isBarking: boolean): void {
    void dt;
    const d = this.roadDog;
    const g = this.elapsed * gallopSpeed;
    // Bounding gallop cycle: front pair vs hind pair phase-offset
    const frontPhase = Math.sin(g);
    const backPhase = Math.sin(g + Math.PI * 0.85);
    d.legs[0].rotation.x = frontPhase * 0.85;
    d.legs[1].rotation.x = Math.sin(g + 0.35) * 0.85;
    d.legs[2].rotation.x = backPhase * 0.85;
    d.legs[3].rotation.x = Math.sin(g + Math.PI * 0.85 + 0.35) * 0.85;

    // Bouncy vertical stride + spine pitch
    const bounce = Math.abs(Math.sin(g)) * 0.14;
    d.bodyGroup.position.y = 0.56 + bounce;
    d.bodyGroup.rotation.x = Math.cos(g) * 0.14;

    // Energetic tail wag & floppy ear bounce
    d.tail.rotation.z = Math.sin(this.elapsed * 18) * 0.55;
    d.earL.rotation.z = Math.sin(g) * 0.22;
    d.earR.rotation.z = -Math.sin(g) * 0.22;

    // Barking jaw snap & shockwave ring
    if (isBarking) {
      const snap = Math.abs(Math.sin(this.elapsed * 28));
      d.jaw.rotation.x = 0.45 * snap;
      d.head.rotation.x = -0.18 * snap;
      const ringMat = d.barkRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = 0.75 * snap;
      d.barkRing.scale.setScalar(0.8 + snap * 1.1);
    } else {
      d.jaw.rotation.x = 0.08;
      d.head.rotation.x = Math.sin(g) * 0.08;
      (d.barkRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }
  }

  private collectItem(col: ActiveCollectible): void {
    const mult = this.getMultiplier();
    switch (col.type) {
      case 'rupee':
        this.runRupees += 1;
        this.score += 10 * mult;
        this.spawnBurst(col.x, col.y + 0.5, col.z, 0xfacc15, 7);
        soundEngine.playCoin();
        break;
      case 'momo':
        this.momoStacks = Math.min(6, this.momoStacks + 1);
        this.powerups.momoMultiplier = this.getPowerupDuration('momo');
        this.score += 60 * mult;
        this.spawnBurst(col.x, col.y + 0.5, col.z, 0xfef3c7, 14);
        soundEngine.playSpecialPickup();
        break;
      case 'changa_token':
        this.runChanga += 1;
        this.score += 80 * mult;
        this.spawnBurst(col.x, col.y + 0.6, col.z, 0xef4444, 14);
        soundEngine.playSpecialPickup();
        break;
      case 'chiya_boost':
        this.powerups.chiyaBoost = this.getPowerupDuration('chiya');
        this.spawnBurst(col.x, col.y + 0.6, col.z, 0xf59e0b, 18);
        soundEngine.playSpecialPickup();
        break;
      case 'prayer_magnet':
        this.powerups.magnet = this.getPowerupDuration('magnet');
        this.spawnBurst(col.x, col.y + 0.6, col.z, 0xfbbf24, 16);
        soundEngine.playSpecialPickup();
        break;
    }
    this.emitHud();
  }

  private handleCrash(obstacleType: ObstacleType): void {
    this.hitstopTimer = 0.065;
    this.shakeIntensity = 0.85;
    this.chaserProximity = 1;
    this.crashAnimTimer = 0.45;

    soundEngine.stopMusic();
    soundEngine.playCrash();
    soundEngine.playDogBark(3);
    this.spawnBurst(this.playerX, this.playerY + 0.9, 0, 0xef4444, 26);

    const reasons: Record<ObstacleType, string> = {
      tempo_moving: 'Clipped an oncoming Safa Tempo!',
      tempo_parked: 'Slammed into a parked Tempo!',
      scooter: 'Tripped over a parked scooter!',
      pushcart: 'Crashed into a vegetable Thela Gada!',
      roadwork: 'Fell into an open Kathmandu roadwork pit!',
      prayer_wire: 'Snagged on overhead prayer flags & wires!',
    };

    this.pendingCrashSnapshot = this.buildSnapshot(reasons[obstacleType]);
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
      } else {
        p.vel.y -= 14 * dt;
        _vecB.copy(p.vel).multiplyScalar(dt);
        p.pos.add(_vecB);
        _dummy.position.copy(p.pos);
        _dummy.scale.setScalar((p.life / p.maxLife) * p.scale);
      }
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private getMultiplier(): number {
    return this.powerups.momoMultiplier > 0 ? this.momoStacks : 1;
  }

  private buildSnapshot(crashReason?: string): HudSnapshot {
    return {
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      rupees: this.runRupees,
      changa: this.runChanga,
      multiplier: this.getMultiplier(),
      zoneId: this.zoneId,
      speedKmh: Math.round(this.currentSpeed * 2.4),
      chaserProximity: this.chaserProximity,
      powerups: { ...this.powerups },
      crashReason,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.buildSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    soundEngine.stopMusic();

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onWindowBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.textures.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
