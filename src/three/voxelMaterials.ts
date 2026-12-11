import * as THREE from 'three';

function createTileTexture(
  drawFn: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export interface ClinicMaterialLibrary {
  floorReception: THREE.MeshStandardMaterial;
  floorPhysio: THREE.MeshStandardMaterial;
  floorContinuity: THREE.MeshStandardMaterial;
  floorServers: THREE.MeshStandardMaterial;
  floorSupport: THREE.MeshStandardMaterial;
  floorDirector: THREE.MeshStandardMaterial;
  wallPlaster: THREE.MeshStandardMaterial;
  wallTrim: THREE.MeshStandardMaterial;
  wallServer: THREE.MeshStandardMaterial;
  woodOak: THREE.MeshStandardMaterial;
  woodWalnut: THREE.MeshStandardMaterial;
  metalDark: THREE.MeshStandardMaterial;
  metalLight: THREE.MeshStandardMaterial;
  cushionTeal: THREE.MeshStandardMaterial;
  cushionNavy: THREE.MeshStandardMaterial;
  screenGlow: THREE.MeshStandardMaterial;
  postItYellow: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createClinicMaterialLibrary(
  maxAnisotropy: number,
): ClinicMaterialLibrary {
  const textures: THREE.Texture[] = [];

  // 1. Reception: warm oak voxel planks
  const texReception = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#e5cfa9';
      ctx.fillRect(0, 0, s, s);
      const planks = 4;
      const ph = s / planks;
      const tones = ['#e9d5b2', '#dfc69c', '#e4cda7', '#d8bd91'];
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = tones[i % tones.length];
        ctx.fillRect(0, i * ph, s, ph - 2);
        ctx.fillStyle = '#bda074';
        ctx.fillRect(0, (i + 1) * ph - 2, s, 2);
        const seam = ((i * 97) % (s - 40)) + 20;
        ctx.fillRect(seam, i * ph, 2, ph);
      }
    },
    6,
    5,
    maxAnisotropy,
  );
  textures.push(texReception);

  // 2. Physio room: clean clinical mint-white ceramic tiles
  const texPhysio = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#d9eeea';
      ctx.fillRect(0, 0, s, s);
      const step = s / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#e3f3f0' : '#cde7e1';
          ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
        }
      }
      ctx.strokeStyle = '#9ec7be';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    },
    6,
    5,
    maxAnisotropy,
  );
  textures.push(texPhysio);

  // 3. Server room: anti-static raised grid floor
  const texServers = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, s, s);
      const step = s / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#273549' : '#212e40';
          ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
          ctx.fillStyle = '#334863';
          ctx.fillRect(c * step + 14, r * step + 14, 6, 6);
          ctx.fillRect(c * step + step - 20, r * step + step - 20, 6, 6);
        }
      }
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, s, s);
    },
    6,
    5,
    maxAnisotropy,
  );
  textures.push(texServers);

  // 4. Director's office: warm walnut parquet squares
  const texDirector = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#b98d62';
      ctx.fillRect(0, 0, s, s);
      const half = s / 2;
      const shades = ['#c69c72', '#b3865c', '#bc9066', '#a87c53'];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = shades[r * 2 + c];
          ctx.fillRect(c * half + 2, r * half + 2, half - 4, half - 4);
        }
      }
      ctx.strokeStyle = '#8d643e';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    },
    5,
    4,
    maxAnisotropy,
  );
  textures.push(texDirector);

  // 5. IT Support Lab: cool emerald-slate technical workshop tiles
  const texSupport = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#293847';
      ctx.fillRect(0, 0, s, s);
      const step = s / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#324455' : '#2b3b4b';
          ctx.fillRect(c * step + 3, r * step + 3, step - 6, step - 6);
        }
      }
      ctx.strokeStyle = '#1d2a38';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(s / 2 - 4, s / 2 - 4, 8, 8);
    },
    6,
    5,
    maxAnisotropy,
  );
  textures.push(texSupport);

  // 6. Operations & Continuity room: warm industrial stone-concrete tiles
  const texContinuity = createTileTexture(
    (ctx, s) => {
      ctx.fillStyle = '#cbbba8';
      ctx.fillRect(0, 0, s, s);
      const step = s / 2;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#d5c6b5' : '#c3b29e';
          ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
        }
      }
      ctx.strokeStyle = '#9e8c78';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    },
    6,
    5,
    maxAnisotropy,
  );
  textures.push(texContinuity);

  // Radial soft contact shadow texture
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.45)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.22)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  textures.push(shadowTex);

  const materials: THREE.Material[] = [];
  const track = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const lib: ClinicMaterialLibrary = {
    floorReception: track(
      new THREE.MeshStandardMaterial({
        map: texReception,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.04,
      }),
    ),
    floorPhysio: track(
      new THREE.MeshStandardMaterial({
        map: texPhysio,
        color: 0xffffff,
        roughness: 0.55,
        metalness: 0.06,
      }),
    ),
    floorContinuity: track(
      new THREE.MeshStandardMaterial({
        map: texContinuity,
        color: 0xffffff,
        roughness: 0.82,
        metalness: 0.05,
      }),
    ),
    floorServers: track(
      new THREE.MeshStandardMaterial({
        map: texServers,
        color: 0xffffff,
        roughness: 0.48,
        metalness: 0.22,
      }),
    ),
    floorSupport: track(
      new THREE.MeshStandardMaterial({
        map: texSupport,
        color: 0xffffff,
        roughness: 0.52,
        metalness: 0.16,
      }),
    ),
    floorDirector: track(
      new THREE.MeshStandardMaterial({
        map: texDirector,
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.05,
      }),
    ),
    wallPlaster: track(
      new THREE.MeshStandardMaterial({
        color: 0xf4efe6,
        roughness: 0.88,
        metalness: 0.02,
      }),
    ),
    wallTrim: track(
      new THREE.MeshStandardMaterial({
        color: 0xd6cfc2,
        roughness: 0.72,
        metalness: 0.05,
      }),
    ),
    wallServer: track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.68,
        metalness: 0.18,
      }),
    ),
    woodOak: track(
      new THREE.MeshStandardMaterial({
        color: 0xd9a973,
        roughness: 0.68,
        metalness: 0.04,
      }),
    ),
    woodWalnut: track(
      new THREE.MeshStandardMaterial({
        color: 0x6b442a,
        roughness: 0.52,
        metalness: 0.08,
      }),
    ),
    metalDark: track(
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.35,
        metalness: 0.72,
      }),
    ),
    metalLight: track(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.28,
        metalness: 0.78,
      }),
    ),
    cushionTeal: track(
      new THREE.MeshStandardMaterial({
        color: 0x14b8a6,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    cushionNavy: track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.82,
        metalness: 0.04,
      }),
    ),
    screenGlow: track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.1,
      }),
    ),
    postItYellow: track(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.28,
        roughness: 0.8,
        metalness: 0,
      }),
    ),
    contactShadow: track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };

  return lib;
}
