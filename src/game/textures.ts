import * as THREE from 'three';

export interface ProceduralTextureSet {
  roadTexture: THREE.CanvasTexture;
  brickTexture: THREE.CanvasTexture;
  dhakaTexture: THREE.CanvasTexture;
  hazardTexture: THREE.CanvasTexture;
  rupeeTexture: THREE.CanvasTexture;
  changaTexture: THREE.CanvasTexture;
  contactShadowTexture: THREE.CanvasTexture;
  rangoliTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Kathmandu 3-lane Asphalt Road with cobble shoulders, yellow edge lines, and dashed lane dividers
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#38363a';
  rctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain & worn tire tracks
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 28);
    rctx.fillStyle = `rgb(${v},${v - 1},${v + 2})`;
    rctx.fillRect(x, y, 2, 2);
  }

  // Sidewalk curb shoulders (left & right 48px)
  rctx.fillStyle = '#7c6f64';
  rctx.fillRect(0, 0, 44, 512);
  rctx.fillRect(512 - 44, 0, 44, 512);

  // Brick/stone curb pattern
  rctx.strokeStyle = '#574c43';
  rctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    rctx.beginPath();
    rctx.moveTo(0, y);
    rctx.lineTo(44, y);
    rctx.moveTo(512 - 44, y);
    rctx.lineTo(512, y);
    rctx.stroke();
  }

  // Warm marigold/yellow road edge stripes
  rctx.fillStyle = '#eab308';
  rctx.fillRect(48, 0, 8, 512);
  rctx.fillRect(512 - 56, 0, 8, 512);

  // 3-lane dividers (at 1/3 and 2/3 of playable road width)
  const lane1X = 186;
  const lane2X = 326;
  rctx.fillStyle = '#f4f1ea';
  for (let y = 16; y < 512; y += 64) {
    rctx.fillRect(lane1X - 4, y, 8, 36);
    rctx.fillRect(lane2X - 4, y, 8, 36);
  }

  const roadTexture = finalizeColorTexture(roadCanvas, maxAnisotropy, 1, 2);
  roadTexture.wrapS = THREE.RepeatWrapping;
  roadTexture.wrapT = THREE.RepeatWrapping;

  // 2. Newari Terracotta Brick + Carved Timber Facade
  const brickCanvas = document.createElement('canvas');
  brickCanvas.width = 256;
  brickCanvas.height = 256;
  const bctx = brickCanvas.getContext('2d')!;
  bctx.fillStyle = '#8b3e2f';
  bctx.fillRect(0, 0, 256, 256);

  const brickH = 16;
  const brickW = 32;
  for (let row = 0; row < 16; row++) {
    const offset = (row % 2) * (brickW / 2);
    for (let col = -1; col < 9; col++) {
      const tone = Math.floor((Math.random() - 0.5) * 26);
      const r = Math.min(255, Math.max(0, 142 + tone));
      const g = Math.min(255, Math.max(0, 62 + Math.floor(tone * 0.5)));
      const b = Math.min(255, Math.max(0, 46 + Math.floor(tone * 0.4)));
      bctx.fillStyle = `rgb(${r},${g},${b})`;
      bctx.fillRect(col * brickW + offset + 1, row * brickH + 1, brickW - 2, brickH - 2);
    }
  }
  const brickTexture = finalizeColorTexture(brickCanvas, maxAnisotropy, 2, 2);

  // 3. Palpali Dhaka Geometric Weave Texture
  const dhakaCanvas = document.createElement('canvas');
  dhakaCanvas.width = 128;
  dhakaCanvas.height = 128;
  const dctx = dhakaCanvas.getContext('2d')!;
  dctx.fillStyle = '#991b1b';
  dctx.fillRect(0, 0, 128, 128);
  const colors = ['#f59e0b', '#fef3c7', '#111827', '#dc2626', '#0d9488'];
  for (let y = 0; y < 128; y += 16) {
    for (let x = 0; x < 128; x += 16) {
      dctx.fillStyle = colors[((x + y) / 16) % colors.length];
      dctx.beginPath();
      dctx.moveTo(x + 8, y);
      dctx.lineTo(x + 16, y + 8);
      dctx.lineTo(x + 8, y + 16);
      dctx.lineTo(x, y + 8);
      dctx.closePath();
      dctx.fill();
    }
  }
  const dhakaTexture = finalizeColorTexture(dhakaCanvas, maxAnisotropy, 2, 1);

  // 4. Roadwork Hazard Diagonal Stripes
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 128;
  hazCanvas.height = 128;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.fillStyle = '#facc15';
  hctx.fillRect(0, 0, 128, 128);
  hctx.fillStyle = '#18181b';
  for (let i = -128; i < 256; i += 32) {
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i + 16, 0);
    hctx.lineTo(i + 16 - 128, 128);
    hctx.lineTo(i - 128, 128);
    hctx.closePath();
    hctx.fill();
  }
  const hazardTexture = finalizeColorTexture(hazCanvas, maxAnisotropy, 2, 1);

  // 5. Nepali Rupee Coin Face
  const rupeeCanvas = document.createElement('canvas');
  rupeeCanvas.width = 128;
  rupeeCanvas.height = 128;
  const rpctx = rupeeCanvas.getContext('2d')!;
  const grad = rpctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.7, '#eab308');
  grad.addColorStop(1, '#b45309');
  rpctx.fillStyle = grad;
  rpctx.fillRect(0, 0, 128, 128);
  rpctx.strokeStyle = '#78350f';
  rpctx.lineWidth = 6;
  rpctx.beginPath();
  rpctx.arc(64, 64, 52, 0, Math.PI * 2);
  rpctx.stroke();
  rpctx.fillStyle = '#78350f';
  rpctx.font = 'bold 54px serif';
  rpctx.textAlign = 'center';
  rpctx.textBaseline = 'middle';
  rpctx.fillText('रु', 64, 68);
  const rupeeTexture = finalizeColorTexture(rupeeCanvas, maxAnisotropy);

  // 6. Changa (Kite) Pattern Texture
  const changaCanvas = document.createElement('canvas');
  changaCanvas.width = 128;
  changaCanvas.height = 128;
  const cctx = changaCanvas.getContext('2d')!;
  cctx.fillStyle = '#ef4444';
  cctx.fillRect(0, 0, 64, 64);
  cctx.fillStyle = '#f59e0b';
  cctx.fillRect(64, 0, 64, 64);
  cctx.fillStyle = '#0ea5e9';
  cctx.fillRect(0, 64, 64, 64);
  cctx.fillStyle = '#10b981';
  cctx.fillRect(64, 64, 64, 64);
  cctx.strokeStyle = '#fef3c7';
  cctx.lineWidth = 4;
  cctx.beginPath();
  cctx.moveTo(64, 0);
  cctx.lineTo(64, 128);
  cctx.moveTo(0, 64);
  cctx.lineTo(128, 64);
  cctx.stroke();
  const changaTexture = finalizeColorTexture(changaCanvas, maxAnisotropy);

  // 7. Soft Radial Contact Shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sgrad.addColorStop(0, 'rgba(10, 6, 8, 0.72)');
  sgrad.addColorStop(0.55, 'rgba(10, 6, 8, 0.35)');
  sgrad.addColorStop(1, 'rgba(10, 6, 8, 0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowTexture = new THREE.CanvasTexture(shadowCanvas);
  contactShadowTexture.colorSpace = THREE.SRGBColorSpace;
  contactShadowTexture.needsUpdate = true;

  // 8. Tihar Rangoli Mandala Street Decal
  const rangoliCanvas = document.createElement('canvas');
  rangoliCanvas.width = 128;
  rangoliCanvas.height = 128;
  const rgctx = rangoliCanvas.getContext('2d')!;
  rgctx.clearRect(0, 0, 128, 128);
  const ringColors = ['#db2777', '#f59e0b', '#10b981', '#fef08a'];
  ringColors.forEach((col, idx) => {
    rgctx.fillStyle = col;
    rgctx.beginPath();
    rgctx.arc(64, 64, 58 - idx * 12, 0, Math.PI * 2);
    rgctx.fill();
  });
  const rangoliTexture = finalizeColorTexture(rangoliCanvas, maxAnisotropy);

  return {
    roadTexture,
    brickTexture,
    dhakaTexture,
    hazardTexture,
    rupeeTexture,
    changaTexture,
    contactShadowTexture,
    rangoliTexture,
    dispose: () => {
      roadTexture.dispose();
      brickTexture.dispose();
      dhakaTexture.dispose();
      hazardTexture.dispose();
      rupeeTexture.dispose();
      changaTexture.dispose();
      contactShadowTexture.dispose();
      rangoliTexture.dispose();
    },
  };
}
