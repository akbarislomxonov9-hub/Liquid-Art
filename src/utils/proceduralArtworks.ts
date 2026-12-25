import { ArtworkItem, ArtworkStyle } from '../types/liquid';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

// Deterministic seeded pseudo-random generator
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function renderFlowArtwork(
  seed: number,
  style: ArtworkStyle,
  bg: string,
  palette: string[],
  width: number,
  height: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const rand = mulberry32(seed);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (style === '3d') {
    // Sculptural 3D-inspired metallic sphere & orbital ribbons study
    const cx = width * 0.5;
    const cy = height * 0.5;
    const baseR = Math.min(width, height) * 0.28;

    const halo = ctx.createRadialGradient(cx, cy, baseR * 0.3, cx, cy, baseR * 2.2);
    halo.addColorStop(0, hexToRgba(palette[0], 0.55));
    halo.addColorStop(0.5, hexToRgba(palette[1] || palette[0], 0.16));
    halo.addColorStop(1, 'transparent');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    // Back orbit ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * 0.6 - 0.3);
    ctx.strokeStyle = hexToRgba(palette[1] || '#06B6D4', 0.55);
    ctx.lineWidth = Math.max(2, width * 0.012);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 1.48, baseR * 0.42, 0.2, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Sculpted sphere
    const sphereGrad = ctx.createRadialGradient(
      cx - baseR * 0.35,
      cy - baseR * 0.38,
      baseR * 0.06,
      cx,
      cy,
      baseR
    );
    sphereGrad.addColorStop(0, '#FFFFFF');
    sphereGrad.addColorStop(0.22, palette[0]);
    sphereGrad.addColorStop(0.62, palette[1] || '#1E293B');
    sphereGrad.addColorStop(1, '#090B12');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.fill();

    // Rim specular crescent
    ctx.strokeStyle = hexToRgba(palette[2] || '#EC4899', 0.72);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR * 0.96, 0.4, 2.2);
    ctx.stroke();

    // Front orbit ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rand() * 0.6 - 0.3);
    ctx.strokeStyle = hexToRgba(palette[2] || '#FFFFFF', 0.8);
    ctx.lineWidth = Math.max(2, width * 0.01);
    ctx.beginPath();
    ctx.ellipse(0, 0, baseR * 1.48, baseR * 0.42, 0.2, 0, Math.PI);
    ctx.stroke();
    ctx.restore();

    return canvas.toDataURL('image/jpeg', 0.86);
  }

  // Soft base blooms
  const bloomCount = style === 'ink' ? 5 : 6;
  ctx.globalCompositeOperation = style === 'ink' ? 'source-over' : 'screen';
  for (let i = 0; i < bloomCount; i++) {
    const px = width * (0.12 + rand() * 0.76);
    const py = height * (0.12 + rand() * 0.76);
    const r = Math.max(width, height) * (0.28 + rand() * 0.38);
    const col = palette[i % palette.length];
    const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
    grad.addColorStop(0, hexToRgba(col, style === 'ink' ? 0.52 : 0.62));
    grad.addColorStop(0.55, hexToRgba(col, style === 'ink' ? 0.2 : 0.22));
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flowing curl-field silk ribbons
  const ribbonCount = style === 'minimal' ? 42 : style === 'chrome' ? 58 : 72;
  ctx.globalCompositeOperation = style === 'ink' ? 'multiply' : 'lighter';
  const freq = 0.0045 + rand() * 0.0055;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i < ribbonCount; i++) {
    let x = rand() * width;
    let y = rand() * height;
    const col = palette[i % palette.length];
    const steps = 42 + Math.floor(rand() * 35);
    const lineW = (style === 'minimal' ? 1.5 : 3) + rand() * (style === 'chrome' ? 18 : 26);

    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      const angle =
        Math.sin(x * freq + phase) * 2.1 +
        Math.cos(y * freq * 1.18 - phase) * 2.1 +
        Math.sin((x + y) * freq * 0.6) * 1.4;
      x += Math.cos(angle) * 7.5;
      y += Math.sin(angle) * 7.5;
      ctx.lineTo(x, y);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lineW;
    ctx.strokeStyle = hexToRgba(col, style === 'ink' ? 0.14 : style === 'minimal' ? 0.18 : 0.16);
    ctx.stroke();

    // Fine bright core filament
    ctx.lineWidth = Math.max(0.8, lineW * 0.16);
    ctx.strokeStyle = hexToRgba(
      style === 'ink' ? '#0F172A' : '#FFFFFF',
      style === 'neon' || style === 'chrome' ? 0.34 : 0.15
    );
    ctx.stroke();
  }

  // Galaxy starfield particles
  if (style === 'galaxy') {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 110; i++) {
      const sx = rand() * width;
      const sy = rand() * height;
      const sr = 0.6 + rand() * 1.9;
      ctx.fillStyle = `rgba(235, 242, 255, ${0.35 + rand() * 0.6})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  return canvas.toDataURL('image/jpeg', 0.86);
}

interface StudioSeedSpec {
  id: string;
  title: string;
  style: ArtworkStyle;
  description: string;
  bg: string;
  palette: string[];
  likes: number;
  aspectRatio: 'tall' | 'wide' | 'square';
  seed: number;
  createdAt: number;
}

const STUDIO_SPECS: StudioSeedSpec[] = [
  {
    id: 'study-prismatic-current',
    title: 'Prismatic Current',
    style: 'rainbow',
    description: 'High-vorticity spectrum study exploring layered RGB advection.',
    bg: '#08090D',
    palette: ['#8B5CF6', '#06B6D4', '#EC4899', '#F97316'],
    likes: 142,
    aspectRatio: 'tall',
    seed: 101,
    createdAt: 1735000000000,
  },
  {
    id: 'study-neon-filament',
    title: 'Electric Filament',
    style: 'neon',
    description: 'Emissive cyan and magenta pressure trails over deep obsidian.',
    bg: '#05050A',
    palette: ['#00F5FF', '#FF00A8', '#7C3AED', '#3B82F6'],
    likes: 198,
    aspectRatio: 'wide',
    seed: 204,
    createdAt: 1734910000000,
  },
  {
    id: 'study-mercury-fold',
    title: 'Mercury Fold',
    style: 'chrome',
    description: 'Specular liquid silver contours shaped by high viscosity damping.',
    bg: '#0A0D12',
    palette: ['#F8FAFC', '#94A3B8', '#CBD5E1', '#475569'],
    likes: 164,
    aspectRatio: 'square',
    seed: 309,
    createdAt: 1734820000000,
  },
  {
    id: 'study-sumi-drift',
    title: 'Sumi Drift',
    style: 'ink',
    description: 'Dark calligraphy ink diffusing slowly across warm paper ground.',
    bg: '#F2EFE9',
    palette: ['#0F172A', '#1E3A5F', '#334155', '#475569'],
    likes: 121,
    aspectRatio: 'tall',
    seed: 412,
    createdAt: 1734730000000,
  },
  {
    id: 'study-thin-film',
    title: 'Thin-Film Veil',
    style: 'holographic',
    description: 'Iridescent interference wave study reacting to shear velocity.',
    bg: '#090812',
    palette: ['#67E8F9', '#E879F9', '#FDE047', '#818CF8'],
    likes: 215,
    aspectRatio: 'square',
    seed: 518,
    createdAt: 1734640000000,
  },
  {
    id: 'study-nebula-veil',
    title: 'Nebula Veil',
    style: 'galaxy',
    description: 'Deep-space cosmic swirl with glowing velocity-lit star dust.',
    bg: '#03030A',
    palette: ['#6366F1', '#A855F7', '#06B6D4', '#EC4899'],
    likes: 187,
    aspectRatio: 'wide',
    seed: 625,
    createdAt: 1734550000000,
  },
  {
    id: 'study-solar-plume',
    title: 'Solar Plume',
    style: 'fire',
    description: 'Buoyant thermal turbulence mapped through a blackbody ember ramp.',
    bg: '#070404',
    palette: ['#DC2626', '#F97316', '#FACC15', '#FB923C'],
    likes: 156,
    aspectRatio: 'tall',
    seed: 731,
    createdAt: 1734460000000,
  },
  {
    id: 'study-orbital-core',
    title: 'Orbital Core 01',
    style: '3d',
    description: 'Real-time sculptural metallic sphere suspended in studio light.',
    bg: '#090A10',
    palette: ['#8B5CF6', '#06B6D4', '#EC4899'],
    likes: 174,
    aspectRatio: 'square',
    seed: 840,
    createdAt: 1734370000000,
  },
  {
    id: 'study-quiet-form',
    title: 'Quiet Form',
    style: 'minimal',
    description: 'Monochrome graphite fluid ribbon studying calm laminar flow.',
    bg: '#0A0A0D',
    palette: ['#E4E4E7', '#A1A1AA', '#71717A', '#D4D4D8'],
    likes: 109,
    aspectRatio: 'wide',
    seed: 944,
    createdAt: 1734280000000,
  },
  {
    id: 'study-torus-bloom',
    title: 'Iridescent Axis',
    style: '3d',
    description: 'Minimalist chrome orb with tilted glass halo study.',
    bg: '#0B0B12',
    palette: ['#06B6D4', '#3B82F6', '#F472B6'],
    likes: 148,
    aspectRatio: 'tall',
    seed: 1052,
    createdAt: 1734190000000,
  },
];

let cachedStudies: ArtworkItem[] | null = null;

export function getStudioArtworks(): ArtworkItem[] {
  if (cachedStudies) return cachedStudies;
  cachedStudies = STUDIO_SPECS.map((spec) => {
    const dims =
      spec.aspectRatio === 'tall'
        ? { w: 480, h: 620 }
        : spec.aspectRatio === 'wide'
          ? { w: 640, h: 420 }
          : { w: 520, h: 520 };
    return {
      id: spec.id,
      title: spec.title,
      style: spec.style,
      description: spec.description,
      imageDataUrl: renderFlowArtwork(spec.seed, spec.style, spec.bg, spec.palette, dims.w, dims.h),
      createdAt: spec.createdAt,
      likes: spec.likes,
      isUserCreated: false,
      aspectRatio: spec.aspectRatio,
      palette: spec.palette,
    };
  });
  return cachedStudies;
}
