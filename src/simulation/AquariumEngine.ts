import { AquariumConfig } from '../types/liquid';

export const DEFAULT_AQUARIUM_CONFIG: AquariumConfig = {
  enabled: false,
  fishCount: 18,
  insectCount: 16,
  fleeSensitivity: 1.25,
  feedMode: false,
  showPlants: true,
  showCaustics: true,
  waterTint: 'emerald',
};

interface Vec2 {
  x: number;
  y: number;
}

type FishSpecies = 'koi' | 'goldfish' | 'tetra' | 'betta' | 'turtle' | 'jellyfish';

interface FishSpot {
  segIdx: number;
  offsetSide: number;
  rx: number;
  ry: number;
  color: string;
}

interface Fish {
  id: number;
  species: FishSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  size: number;
  baseSpeed: number;
  maxSpeed: number;
  tailPhase: number;
  fleeTimer: number;
  baseColor: string;
  finColor: string;
  accentColor: string;
  spots: FishSpot[];
  segments: Vec2[];
  depth: number; // 0.55..1.0 for realistic shadow parallax
}

type InsectSpecies = 'dragonfly' | 'butterfly' | 'strider' | 'firefly' | 'bee' | 'frog';

interface Insect {
  id: number;
  species: InsectSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  size: number;
  wingPhase: number;
  hoverTimer: number;
  hoverTarget: Vec2;
  fleeTimer: number;
  primaryColor: string;
  secondaryColor: string;
  glowPhase: number;
  ringTimer: number;
  restPadIdx: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobble: number;
  life: number;
  maxLife: number;
}

interface SurfaceRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface FoodPellet {
  x: number;
  y: number;
  r: number;
  life: number;
}

interface PlantBlade {
  baseX: number;
  height: number;
  width: number;
  phase: number;
  hue: number;
  lean: number;
  depth: number;
}

interface LilyPad {
  x: number;
  y: number;
  rx: number;
  angle: number;
  driftPhase: number;
  hasFlower: boolean;
  flowerColor: string;
}

interface Plankton {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

const KOI_PALETTES = [
  {
    base: '#F8FAFC',
    fin: 'rgba(248, 250, 252, 0.72)',
    accent: '#F97316',
    spotColors: ['#EA580C', '#F97316', '#1E293B'],
  },
  {
    base: '#FFFBEB',
    fin: 'rgba(254, 243, 199, 0.74)',
    accent: '#DC2626',
    spotColors: ['#DC2626', '#EF4444', '#B91C1C'],
  },
  {
    base: '#FBBF24',
    fin: 'rgba(253, 224, 71, 0.68)',
    accent: '#F59E0B',
    spotColors: ['#FEF08A', '#D97706'],
  },
  {
    base: '#F1F5F9',
    fin: 'rgba(226, 232, 240, 0.74)',
    accent: '#0F172A',
    spotColors: ['#0F172A', '#EA580C'],
  },
  {
    base: '#FED7AA',
    fin: 'rgba(255, 237, 213, 0.7)',
    accent: '#C2410C',
    spotColors: ['#EA580C', '#9A3412', '#F8FAFC'],
  },
];

const GOLDFISH_PALETTES = [
  { base: '#FB923C', fin: 'rgba(254, 215, 170, 0.72)', accent: '#EA580C' },
  { base: '#FACC15', fin: 'rgba(254, 240, 138, 0.74)', accent: '#F97316' },
  { base: '#F87171', fin: 'rgba(254, 202, 202, 0.7)', accent: '#FBBF24' },
];

const BETTA_PALETTES = [
  { base: '#7C3AED', fin: 'rgba(236, 72, 153, 0.62)', accent: '#38BDF8' },
  { base: '#0284C7', fin: 'rgba(56, 189, 248, 0.64)', accent: '#C084FC' },
  { base: '#E11D48', fin: 'rgba(251, 113, 133, 0.62)', accent: '#FDE047' },
  { base: '#0D9488', fin: 'rgba(45, 212, 191, 0.62)', accent: '#F472B6' },
];

const JELLY_PALETTES = [
  { base: 'rgba(216, 180, 254, 0.62)', fin: 'rgba(244, 114, 182, 0.45)', accent: '#C084FC' },
  { base: 'rgba(103, 232, 249, 0.58)', fin: 'rgba(56, 189, 248, 0.42)', accent: '#22D3EE' },
  { base: 'rgba(253, 186, 116, 0.56)', fin: 'rgba(251, 146, 60, 0.42)', accent: '#FB7185' },
];

const BUTTERFLY_PALETTES = [
  { p: '#F97316', s: '#1E1B18' }, // Monarch
  { p: '#0EA5E9', s: '#082F49' }, // Morpho blue
  { p: '#C084FC', s: '#3B0764' }, // Violet
  { p: '#FACC15', s: '#422006' }, // Swallowtail gold
  { p: '#34D399', s: '#064E3B' }, // Emerald swallowtail
];

const DRAGONFLY_PALETTES = [
  { p: '#14B8A6', s: '#67E8F9' },
  { p: '#3B82F6', s: '#A5F3FC' },
  { p: '#22C55E', s: '#BEF264' },
  { p: '#F59E0B', s: '#FDE68A' },
];

const SPINE_WIDTHS = [0.56, 0.9, 1.0, 0.97, 0.89, 0.78, 0.66, 0.52, 0.4, 0.28, 0.19, 0.12];

export type RippleCallback = (
  normX: number,
  normY: number,
  dx: number,
  dy: number,
  radiusScale?: number
) => void;

export class AquariumEngine {
  public readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: AquariumConfig;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private rafId: number | null = null;
  private destroyed = false;
  private paused = false;
  private time = 0;
  private lastTime = 0;
  private nextId = 1;

  private fish: Fish[] = [];
  private insects: Insect[] = [];
  private bubbles: Bubble[] = [];
  private rings: SurfaceRing[] = [];
  private food: FoodPellet[] = [];
  private plants: PlantBlade[] = [];
  private pads: LilyPad[] = [];
  private plankton: Plankton[] = [];

  private pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, down: false };
  private onRipple?: RippleCallback;
  private lastRippleTime = 0;

  constructor(canvas: HTMLCanvasElement, config: AquariumConfig, onRipple?: RippleCallback) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.config = { ...config };
    this.onRipple = onRipple;
    this.resize();
    this.initHabitat();
    this.syncPopulation();
    this.lastTime = performance.now();
    this.startLoop();
  }

  public resize() {
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== this.width || h !== this.height || dpr !== this.dpr) {
      this.width = w;
      this.height = h;
      this.dpr = dpr;
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.initHabitat();
    }
  }

  public updateConfig(next: AquariumConfig) {
    this.config = { ...next };
    this.syncPopulation();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setPointer(clientX: number, clientY: number, isDown: boolean, active = true) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = clientX - rect.left;
    const ny = clientY - rect.top;
    this.pointer.vx = nx - (this.pointer.active ? this.pointer.x : nx);
    this.pointer.vy = ny - (this.pointer.active ? this.pointer.y : ny);
    this.pointer.x = nx;
    this.pointer.y = ny;
    this.pointer.down = isDown;
    this.pointer.active = active;
  }

  public clearPointer() {
    this.pointer.active = false;
    this.pointer.down = false;
  }

  public dropFood(clientX?: number, clientY?: number) {
    const rect = this.canvas.getBoundingClientRect();
    const cx = clientX !== undefined ? clientX - rect.left : this.width * (0.25 + Math.random() * 0.5);
    const cy = clientY !== undefined ? clientY - rect.top : this.height * (0.25 + Math.random() * 0.5);
    const count = 8;
    for (let i = 0; i < count; i++) {
      const px = Math.max(24, Math.min(this.width - 24, cx + (Math.random() - 0.5) * 78));
      const py = Math.max(24, Math.min(this.height - 24, cy + (Math.random() - 0.5) * 78));
      this.food.push({ x: px, y: py, r: 3.2 + Math.random() * 2.2, life: 18 });
      this.spawnRing(px, py, 38 + Math.random() * 22, 'rgba(253, 224, 71, 0.58)');
    }
    if (this.food.length > 60) this.food.splice(0, this.food.length - 60);
    this.emitWaterRipple(cx, cy, 0, -450, 0.95);
  }

  public scatterAll() {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    for (const f of this.fish) {
      const a = Math.atan2(f.y - cy, f.x - cx) + (Math.random() - 0.5) * 0.6;
      f.vx = Math.cos(a) * f.maxSpeed * 1.5;
      f.vy = Math.sin(a) * f.maxSpeed * 1.5;
      f.fleeTimer = 1.8;
      this.spawnBubbles(f.x, f.y, 4);
      this.spawnRing(f.x, f.y, 52, 'rgba(186, 230, 253, 0.48)');
    }
    for (const ins of this.insects) {
      const a = Math.atan2(ins.y - cy, ins.x - cx) + (Math.random() - 0.5) * 0.8;
      ins.vx = Math.cos(a) * 320;
      ins.vy = Math.sin(a) * 320;
      ins.fleeTimer = 1.5;
      ins.restPadIdx = -1;
      if (ins.species === 'frog') {
        this.spawnRing(ins.x, ins.y, 68, 'rgba(186, 230, 253, 0.62)');
        this.spawnBubbles(ins.x, ins.y, 6);
      }
    }
    this.emitWaterRipple(cx, cy, 700, 0, 1.5);
  }

  private initHabitat() {
    // Rich multi-depth swaying kelp forest along both margins
    this.plants = [];
    const groups = [0.04, 0.11, 0.19, 0.81, 0.89, 0.96];
    for (const gx of groups) {
      const count = 4;
      for (let i = 0; i < count; i++) {
        this.plants.push({
          baseX: this.width * gx + (Math.random() - 0.5) * 95,
          height: 80 + Math.random() * 145,
          width: 7 + Math.random() * 9,
          phase: Math.random() * Math.PI * 2,
          hue: 142 + Math.random() * 38,
          lean: (Math.random() - 0.5) * 0.48,
          depth: 0.55 + Math.random() * 0.45,
        });
      }
    }

    // Drifting lotus water lily pads
    this.pads = [];
    const padSpots = [
      { x: 0.12, y: 0.24, r: 30, f: true, c: '#F9A8D4' },
      { x: 0.18, y: 0.72, r: 26, f: false, c: '#FBCFE8' },
      { x: 0.84, y: 0.26, r: 32, f: true, c: '#FDE68A' },
      { x: 0.88, y: 0.74, r: 28, f: true, c: '#FBCFE8' },
      { x: 0.52, y: 0.16, r: 22, f: false, c: '#FFFFFF' },
    ];
    for (const p of padSpots) {
      this.pads.push({
        x: this.width * p.x,
        y: this.height * p.y,
        rx: p.r + Math.random() * 10,
        angle: Math.random() * Math.PI * 2,
        driftPhase: Math.random() * Math.PI * 2,
        hasFlower: p.f,
        flowerColor: p.c,
      });
    }

    // Ambient underwater suspended micro-plankton specks
    this.plankton = [];
    for (let i = 0; i < 42; i++) {
      this.plankton.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 0.8 + Math.random() * 1.9,
        speed: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.34,
      });
    }
  }

  private spawnFish(): Fish {
    const roll = Math.random();
    const species: FishSpecies =
      roll < 0.32
        ? 'koi'
        : roll < 0.5
        ? 'goldfish'
        : roll < 0.7
        ? 'tetra'
        : roll < 0.82
        ? 'betta'
        : roll < 0.91
        ? 'turtle'
        : 'jellyfish';

    const x = 60 + Math.random() * Math.max(80, this.width - 120);
    const y = 60 + Math.random() * Math.max(80, this.height - 120);
    const angle = Math.random() * Math.PI * 2;
    const size =
      species === 'koi'
        ? 11 + Math.random() * 6.5
        : species === 'goldfish'
        ? 9.5 + Math.random() * 3.5
        : species === 'turtle'
        ? 17 + Math.random() * 6.5
        : species === 'jellyfish'
        ? 14 + Math.random() * 6
        : species === 'betta'
        ? 8.5 + Math.random() * 3.5
        : 5.2 + Math.random() * 2.2;

    const segLen = size * 0.56;
    const segments: Vec2[] = [];
    for (let i = 0; i < SPINE_WIDTHS.length; i++) {
      segments.push({
        x: x - Math.cos(angle) * i * segLen,
        y: y - Math.sin(angle) * i * segLen,
      });
    }

    let baseColor = '#F8FAFC';
    let finColor = 'rgba(248, 250, 252, 0.72)';
    let accentColor = '#F97316';
    const spots: FishSpot[] = [];

    if (species === 'koi') {
      const pal = KOI_PALETTES[Math.floor(Math.random() * KOI_PALETTES.length)];
      baseColor = pal.base;
      finColor = pal.fin;
      accentColor = pal.accent;
      const spotCount = 3 + Math.floor(Math.random() * 4);
      for (let s = 0; s < spotCount; s++) {
        spots.push({
          segIdx: 1 + Math.floor(Math.random() * 8),
          offsetSide: (Math.random() - 0.5) * 0.9,
          rx: size * (0.45 + Math.random() * 0.45),
          ry: size * (0.34 + Math.random() * 0.34),
          color: pal.spotColors[Math.floor(Math.random() * pal.spotColors.length)],
        });
      }
    } else if (species === 'goldfish') {
      const pal = GOLDFISH_PALETTES[Math.floor(Math.random() * GOLDFISH_PALETTES.length)];
      baseColor = pal.base;
      finColor = pal.fin;
      accentColor = pal.accent;
    } else if (species === 'betta') {
      const pal = BETTA_PALETTES[Math.floor(Math.random() * BETTA_PALETTES.length)];
      baseColor = pal.base;
      finColor = pal.fin;
      accentColor = pal.accent;
    } else if (species === 'jellyfish') {
      const pal = JELLY_PALETTES[Math.floor(Math.random() * JELLY_PALETTES.length)];
      baseColor = pal.base;
      finColor = pal.fin;
      accentColor = pal.accent;
    } else if (species === 'turtle') {
      baseColor = '#15803D';
      finColor = '#166534';
      accentColor = '#84CC16';
    } else {
      baseColor = '#0EA5E9';
      finColor = 'rgba(186, 230, 253, 0.65)';
      accentColor = '#F43F5E';
    }

    const baseSpeed =
      species === 'tetra'
        ? 98
        : species === 'jellyfish'
        ? 30
        : species === 'turtle'
        ? 44
        : species === 'betta'
        ? 60
        : species === 'goldfish'
        ? 66
        : 76;

    return {
      id: this.nextId++,
      species,
      x,
      y,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      angle,
      size,
      baseSpeed: baseSpeed * (0.85 + Math.random() * 0.3),
      maxSpeed: species === 'jellyfish' ? 120 : species === 'turtle' ? 170 : baseSpeed * 4.1,
      tailPhase: Math.random() * Math.PI * 2,
      fleeTimer: 0,
      baseColor,
      finColor,
      accentColor,
      spots,
      segments,
      depth: 0.62 + Math.random() * 0.38,
    };
  }

  private spawnInsect(): Insect {
    const roll = Math.random();
    const species: InsectSpecies =
      roll < 0.24
        ? 'dragonfly'
        : roll < 0.48
        ? 'butterfly'
        : roll < 0.64
        ? 'strider'
        : roll < 0.78
        ? 'firefly'
        : roll < 0.9
        ? 'bee'
        : 'frog';

    const x = 40 + Math.random() * Math.max(80, this.width - 80);
    const y = 40 + Math.random() * Math.max(80, this.height - 80);
    const angle = Math.random() * Math.PI * 2;
    let p = '#14B8A6';
    let s = '#67E8F9';
    if (species === 'dragonfly') {
      const pal = DRAGONFLY_PALETTES[Math.floor(Math.random() * DRAGONFLY_PALETTES.length)];
      p = pal.p;
      s = pal.s;
    } else if (species === 'butterfly') {
      const pal = BUTTERFLY_PALETTES[Math.floor(Math.random() * BUTTERFLY_PALETTES.length)];
      p = pal.p;
      s = pal.s;
    } else if (species === 'firefly') {
      p = Math.random() < 0.7 ? '#FDE047' : '#86EFAC';
      s = '#FEF9C3';
    } else if (species === 'bee') {
      p = '#FACC15';
      s = '#1C1917';
    } else if (species === 'frog') {
      p = '#22C55E';
      s = '#14532D';
    } else {
      p = '#1E293B';
      s = '#CBD5E1';
    }

    const restPadIdx =
      species === 'frog' && this.pads.length > 0
        ? Math.floor(Math.random() * this.pads.length)
        : -1;

    return {
      id: this.nextId++,
      species,
      x: restPadIdx >= 0 ? this.pads[restPadIdx].x : x,
      y: restPadIdx >= 0 ? this.pads[restPadIdx].y : y,
      vx: Math.cos(angle) * 45,
      vy: Math.sin(angle) * 45,
      angle,
      size:
        species === 'dragonfly'
          ? 14.5
          : species === 'butterfly'
          ? 14
          : species === 'frog'
          ? 11.5
          : species === 'bee'
          ? 8.5
          : species === 'strider'
          ? 9.5
          : 5.5,
      wingPhase: Math.random() * Math.PI * 2,
      hoverTimer: 0.6 + Math.random() * 2,
      hoverTarget: { x, y },
      fleeTimer: 0,
      primaryColor: p,
      secondaryColor: s,
      glowPhase: Math.random() * Math.PI * 2,
      ringTimer: 0,
      restPadIdx,
    };
  }

  private syncPopulation() {
    while (this.fish.length < this.config.fishCount) {
      this.fish.push(this.spawnFish());
    }
    if (this.fish.length > this.config.fishCount) {
      this.fish.length = this.config.fishCount;
    }
    while (this.insects.length < this.config.insectCount) {
      this.insects.push(this.spawnInsect());
    }
    if (this.insects.length > this.config.insectCount) {
      this.insects.length = this.config.insectCount;
    }
  }

  private spawnBubbles(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.bubbles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 20,
        r: 1.4 + Math.random() * 4.2,
        vy: -24 - Math.random() * 40,
        wobble: Math.random() * Math.PI * 2,
        life: 0,
        maxLife: 1.3 + Math.random() * 1.5,
      });
    }
    if (this.bubbles.length > 140) this.bubbles.splice(0, this.bubbles.length - 140);
  }

  private spawnRing(x: number, y: number, maxR: number, color = 'rgba(186, 230, 253, 0.42)') {
    this.rings.push({ x, y, r: 4, maxR, alpha: 0.78, color });
    if (this.rings.length > 72) this.rings.splice(0, this.rings.length - 72);
  }

  private emitWaterRipple(x: number, y: number, vx: number, vy: number, scale = 0.85) {
    if (!this.onRipple) return;
    const now = performance.now();
    if (now - this.lastRippleTime < 42) return;
    this.lastRippleTime = now;
    const nx = Math.max(0.01, Math.min(0.99, x / Math.max(1, this.width)));
    const ny = Math.max(0.01, Math.min(0.99, 1 - y / Math.max(1, this.height)));
    this.onRipple(nx, ny, vx * 4.5, -vy * 4.5, scale);
  }

  private updateFish(dt: number) {
    const fleeDist = (this.pointer.down ? 235 : 165) * this.config.fleeSensitivity;

    for (const f of this.fish) {
      let ax = 0;
      let ay = 0;

      // 1. Coordinated boids schooling (stronger for neon tetras!)
      if (f.species !== 'jellyfish') {
        let cohX = 0, cohY = 0, aliX = 0, aliY = 0, sepX = 0, sepY = 0;
        let neighbors = 0;
        const schoolRange = f.species === 'tetra' ? 180 : 125;
        for (const other of this.fish) {
          if (other.id === f.id || other.species === 'jellyfish') continue;
          const dx = other.x - f.x;
          const dy = other.y - f.y;
          const d = Math.hypot(dx, dy);
          if (d < schoolRange && d > 0.1) {
            const sameBonus = other.species === f.species ? 1.45 : 0.65;
            cohX += other.x * sameBonus;
            cohY += other.y * sameBonus;
            aliX += other.vx * sameBonus;
            aliY += other.vy * sameBonus;
            neighbors += sameBonus;
            const minSep = (f.size + other.size) * 2.15;
            if (d < minSep) {
              sepX -= (dx / d) * ((minSep - d) / minSep) * 260;
              sepY -= (dy / d) * ((minSep - d) / minSep) * 260;
            }
          }
        }
        if (neighbors > 0) {
          const w = f.species === 'tetra' ? 1.15 : 0.62;
          ax += ((cohX / neighbors - f.x) * 0.45 + (aliX / neighbors - f.vx) * 0.55) * w;
          ay += ((cohY / neighbors - f.y) * 0.45 + (aliY / neighbors - f.vy) * 0.55) * w;
        }
        ax += sepX;
        ay += sepY;
      }

      // 2. Organic swimming drift (pulsing jet propulsion for jellyfish!)
      if (f.species === 'jellyfish') {
        const pulse = Math.max(0, Math.sin(f.tailPhase));
        ax += Math.cos(f.angle) * pulse * 72 + Math.sin(this.time * 0.5 + f.id) * 16;
        ay += Math.sin(f.angle) * pulse * 72 + Math.cos(this.time * 0.45 + f.id) * 16;
      } else {
        const wanderA = Math.sin(this.time * 0.78 + f.id * 2.13) * 0.95;
        ax += Math.cos(f.angle + wanderA) * 28;
        ay += Math.sin(f.angle + wanderA) * 28;
      }

      // 3. Soft boundary steering
      const margin = 80;
      if (f.x < margin) ax += (margin - f.x) * 4.2;
      if (f.x > this.width - margin) ax -= (f.x - (this.width - margin)) * 4.2;
      if (f.y < margin) ay += (margin - f.y) * 4.2;
      if (f.y > this.height - margin) ay -= (f.y - (this.height - margin)) * 4.2;

      // 4. Seek nearest food pellet when not fleeing
      if (f.species !== 'jellyfish' && f.fleeTimer <= 0 && this.food.length > 0) {
        let bestIdx = -1;
        let bestD = 300;
        for (let i = 0; i < this.food.length; i++) {
          const d = Math.hypot(this.food[i].x - f.x, this.food[i].y - f.y);
          if (d < bestD) {
            bestD = d;
            bestIdx = i;
          }
        }
        if (bestIdx >= 0) {
          const pel = this.food[bestIdx];
          const dx = pel.x - f.x;
          const dy = pel.y - f.y;
          const len = Math.hypot(dx, dy) || 1;
          ax += (dx / len) * 320;
          ay += (dy / len) * 320;
          if (bestD < f.size + 11) {
            this.food.splice(bestIdx, 1);
            this.spawnBubbles(pel.x, pel.y, 4);
            this.spawnRing(pel.x, pel.y, 34, 'rgba(253, 224, 71, 0.58)');
            this.emitWaterRipple(pel.x, pel.y, f.vx * 0.7, f.vy * 0.7, 0.65);
          }
        }
      }

      // 5. Realistic C-start flee reflex on cursor/touch!
      if (this.pointer.active) {
        const dx = f.x - this.pointer.x;
        const dy = f.y - this.pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < fleeDist && d > 0.1) {
          const panic = (1 - d / fleeDist) * (this.pointer.down ? 2.0 : 1.25);
          const push = f.species === 'jellyfish' ? 420 : f.species === 'turtle' ? 880 : 1650;
          ax += (dx / d) * push * panic;
          ay += (dy / d) * push * panic;
          if (f.fleeTimer < 0.25) {
            this.spawnBubbles(f.x, f.y, this.pointer.down ? 5 : 3);
            this.spawnRing(f.x, f.y, 46 + panic * 28);
            this.emitWaterRipple(f.x, f.y, dx * 3.4, dy * 3.4, 0.9 + panic * 0.4);
          }
          f.fleeTimer = Math.max(f.fleeTimer, 0.85 + panic * 0.6);
        }
      }

      f.fleeTimer = Math.max(0, f.fleeTimer - dt);
      f.vx += ax * dt;
      f.vy += ay * dt;

      if (f.species === 'jellyfish') {
        f.vx *= Math.pow(0.28, dt);
        f.vy *= Math.pow(0.28, dt);
      }

      const speed = Math.hypot(f.vx, f.vy) || 1;
      const targetMax = f.fleeTimer > 0 ? f.maxSpeed : f.baseSpeed * 1.5;
      const minSpd =
        f.species === 'jellyfish'
          ? 8
          : f.fleeTimer > 0
          ? f.baseSpeed * 1.9
          : f.baseSpeed * 0.56;
      if (speed > targetMax) {
        f.vx = (f.vx / speed) * targetMax;
        f.vy = (f.vy / speed) * targetMax;
      } else if (speed < minSpd) {
        f.vx = (f.vx / speed) * minSpd;
        f.vy = (f.vy / speed) * minSpd;
      }

      f.x += f.vx * dt;
      f.y += f.vy * dt;

      f.x = Math.max(14, Math.min(this.width - 14, f.x));
      f.y = Math.max(14, Math.min(this.height - 14, f.y));

      const targetAngle = Math.atan2(f.vy, f.vx);
      let dAngle = targetAngle - f.angle;
      while (dAngle > Math.PI) dAngle -= Math.PI * 2;
      while (dAngle < -Math.PI) dAngle += Math.PI * 2;
      const turnRate =
        f.species === 'jellyfish' ? 1.8 : f.species === 'turtle' ? 3.5 : f.fleeTimer > 0 ? 14 : 7;
      f.angle += dAngle * Math.min(1, dt * turnRate);

      const curSpeed = Math.hypot(f.vx, f.vy);
      f.tailPhase +=
        dt *
        (f.species === 'jellyfish'
          ? 2.8 + (f.fleeTimer > 0 ? 2.5 : 0)
          : f.species === 'turtle'
          ? 2.4 + curSpeed * 0.045
          : 4.8 + curSpeed * 0.09);

      // Articulated spine follow kinematics + sinusoidal swimming undulation
      const segLen = f.size * 0.56;
      f.segments[0].x = f.x;
      f.segments[0].y = f.y;
      for (let i = 1; i < f.segments.length; i++) {
        const prev = f.segments[i - 1];
        const curr = f.segments[i];
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const ang = Math.atan2(dy, dx);
        const swayAmp =
          f.species === 'turtle'
            ? 0.04
            : (i / f.segments.length) * (f.fleeTimer > 0 ? 0.36 : 0.17);
        const sway = Math.sin(f.tailPhase - i * 0.62) * swayAmp;
        curr.x = prev.x + Math.cos(ang + sway * 0.38) * segLen;
        curr.y = prev.y + Math.sin(ang + sway * 0.38) * segLen;
      }

      if (f.species !== 'jellyfish' && Math.random() < dt * (f.fleeTimer > 0 ? 6.5 : 0.55)) {
        this.spawnBubbles(f.x, f.y, 1);
      }
    }
  }

  private updateInsects(dt: number) {
    const fleeDist = 155 * this.config.fleeSensitivity;

    for (const ins of this.insects) {
      ins.glowPhase += dt * 3.4;
      ins.hoverTimer -= dt;
      ins.fleeTimer = Math.max(0, ins.fleeTimer - dt);

      const wingSpeed =
        ins.species === 'dragonfly'
          ? ins.fleeTimer > 0
            ? 92
            : 62
          : ins.species === 'bee'
          ? 110
          : ins.species === 'butterfly'
          ? ins.fleeTimer > 0
            ? 28
            : 12.5
          : 18;
      ins.wingPhase += dt * wingSpeed;

      // Frogs calmly sit on drifting water lily pads until startled!
      if (ins.species === 'frog' && ins.restPadIdx >= 0 && ins.fleeTimer <= 0) {
        const pad = this.pads[ins.restPadIdx];
        if (pad) {
          ins.x += (pad.x - ins.x) * Math.min(1, dt * 6);
          ins.y += (pad.y - ins.y) * Math.min(1, dt * 6);
          ins.vx = 0;
          ins.vy = 0;
          if (this.pointer.active && Math.hypot(ins.x - this.pointer.x, ins.y - this.pointer.y) < fleeDist) {
            ins.fleeTimer = 1.6;
            ins.restPadIdx = -1;
            const a = Math.atan2(ins.y - this.pointer.y, ins.x - this.pointer.x);
            ins.vx = Math.cos(a) * 290;
            ins.vy = Math.sin(a) * 290;
            ins.angle = a;
            this.spawnRing(ins.x, ins.y, 64, 'rgba(186, 230, 253, 0.72)');
            this.spawnBubbles(ins.x, ins.y, 6);
            this.emitWaterRipple(ins.x, ins.y, ins.vx * 2, ins.vy * 2, 1.25);
          }
          continue;
        }
      }

      if (ins.hoverTimer <= 0) {
        ins.hoverTimer =
          ins.species === 'dragonfly'
            ? 1.0 + Math.random() * 2.2
            : ins.species === 'frog'
            ? 1.8 + Math.random() * 2.5
            : 2.0 + Math.random() * 3.0;
        if (ins.species === 'frog' && this.pads.length > 0 && Math.random() < 0.65) {
          const padIdx = Math.floor(Math.random() * this.pads.length);
          ins.hoverTarget = { x: this.pads[padIdx].x, y: this.pads[padIdx].y };
          if (Math.hypot(ins.x - this.pads[padIdx].x, ins.y - this.pads[padIdx].y) < 38) {
            ins.restPadIdx = padIdx;
          }
        } else {
          ins.hoverTarget = {
            x: 40 + Math.random() * Math.max(80, this.width - 80),
            y: 40 + Math.random() * Math.max(80, this.height - 80),
          };
        }
      }

      let ax = 0;
      let ay = 0;
      const dxT = ins.hoverTarget.x - ins.x;
      const dyT = ins.hoverTarget.y - ins.y;
      const dT = Math.hypot(dxT, dyT) || 1;
      const cruise =
        ins.species === 'dragonfly'
          ? 160
          : ins.species === 'bee'
          ? 110
          : ins.species === 'strider'
          ? 100
          : ins.species === 'frog'
          ? 125
          : 62;
      if (dT > 16) {
        ax += (dxT / dT) * (ins.species === 'dragonfly' ? 230 : 96);
        ay += (dyT / dT) * (ins.species === 'dragonfly' ? 230 : 96);
      }

      const jitter =
        ins.species === 'butterfly'
          ? 1.9
          : ins.species === 'bee'
          ? 2.2
          : ins.species === 'firefly'
          ? 1.3
          : 0.7;
      ax += Math.sin(this.time * 3.1 + ins.id * 3.7) * 68 * jitter;
      ay += Math.cos(this.time * 2.5 + ins.id * 1.9) * 68 * jitter;

      if (this.pointer.active) {
        const dx = ins.x - this.pointer.x;
        const dy = ins.y - this.pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < fleeDist && d > 0.1) {
          const panic = 1 - d / fleeDist;
          ax += (dx / d) * 1400 * panic;
          ay += (dy / d) * 1400 * panic;
          ins.fleeTimer = 1.05;
          if (ins.species === 'strider' || ins.species === 'frog') {
            this.spawnRing(ins.x, ins.y, 32, 'rgba(226, 232, 240, 0.55)');
            this.emitWaterRipple(ins.x, ins.y, dx * 2.2, dy * 2.2, 0.55);
          }
        }
      }

      ins.vx += ax * dt;
      ins.vy += ay * dt;
      ins.vx *= Math.pow(0.28, dt);
      ins.vy *= Math.pow(0.28, dt);

      const spd = Math.hypot(ins.vx, ins.vy) || 1;
      const maxSpd = ins.fleeTimer > 0 ? 340 : cruise;
      if (spd > maxSpd) {
        ins.vx = (ins.vx / spd) * maxSpd;
        ins.vy = (ins.vy / spd) * maxSpd;
      }

      ins.x += ins.vx * dt;
      ins.y += ins.vy * dt;

      if (ins.x < 18) {
        ins.x = 18;
        ins.vx = Math.abs(ins.vx);
      } else if (ins.x > this.width - 18) {
        ins.x = this.width - 18;
        ins.vx = -Math.abs(ins.vx);
      }
      if (ins.y < 18) {
        ins.y = 18;
        ins.vy = Math.abs(ins.vy);
      } else if (ins.y > this.height - 18) {
        ins.y = this.height - 18;
        ins.vy = -Math.abs(ins.vy);
      }

      if (spd > 6) {
        const targetAngle = Math.atan2(ins.vy, ins.vx);
        let da = targetAngle - ins.angle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        ins.angle += da * Math.min(1, dt * 11);
      }

      if (ins.species === 'strider' || (ins.species === 'frog' && ins.fleeTimer > 0)) {
        ins.ringTimer += dt;
        if (ins.ringTimer > (ins.fleeTimer > 0 ? 0.13 : 0.42)) {
          ins.ringTimer = 0;
          this.spawnRing(ins.x, ins.y, 20 + Math.random() * 14, 'rgba(203, 213, 225, 0.38)');
        }
      }
    }
  }

  private drawWaterTint() {
    const ctx = this.ctx;
    const tint = this.config.waterTint;
    if (tint === 'clear') return;

    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.4,
      this.width * 0.08,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.74
    );
    if (tint === 'emerald') {
      grad.addColorStop(0, 'rgba(6, 78, 92, 0.16)');
      grad.addColorStop(1, 'rgba(2, 24, 34, 0.4)');
    } else if (tint === 'deep') {
      grad.addColorStop(0, 'rgba(12, 48, 96, 0.22)');
      grad.addColorStop(1, 'rgba(3, 10, 28, 0.54)');
    } else {
      grad.addColorStop(0, 'rgba(124, 58, 237, 0.15)');
      grad.addColorStop(1, 'rgba(19, 10, 34, 0.44)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawCaustics() {
    if (!this.config.showCaustics) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) {
      const cx = this.width * (0.1 + i * 0.165) + Math.sin(this.time * 0.34 + i * 1.7) * 72;
      const grad = ctx.createLinearGradient(cx - 40, 0, cx + 80, this.height * 0.85);
      grad.addColorStop(0, 'rgba(165, 243, 252, 0.11)');
      grad.addColorStop(0.55, 'rgba(103, 232, 249, 0.04)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - 56, 0);
      ctx.lineTo(cx + 62, 0);
      ctx.lineTo(cx + 165, this.height * 0.9);
      ctx.lineTo(cx - 12, this.height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPlankton(dt: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
    for (const p of this.plankton) {
      p.y -= p.speed * dt;
      p.x += Math.sin(this.time * 1.2 + p.phase) * 10 * dt;
      if (p.y < -10) {
        p.y = this.height + 10;
        p.x = Math.random() * this.width;
      }
      ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(this.time * 2 + p.phase));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPlants() {
    if (!this.config.showPlants) return;
    const ctx = this.ctx;
    ctx.save();
    for (const blade of this.plants) {
      const sway = Math.sin(this.time * 1.0 + blade.phase) * (20 + blade.depth * 14);
      const tipX = blade.baseX + blade.lean * 62 + sway;
      const tipY = this.height - blade.height;
      const cpX = blade.baseX + sway * 0.48;
      const cpY = this.height - blade.height * 0.5;

      const grad = ctx.createLinearGradient(blade.baseX, this.height, tipX, tipY);
      grad.addColorStop(0, `hsla(${blade.hue}, 62%, 15%, ${0.45 + blade.depth * 0.25})`);
      grad.addColorStop(1, `hsla(${blade.hue + 14}, 72%, 38%, ${0.22 + blade.depth * 0.2})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(blade.baseX - blade.width * 0.5, this.height + 8);
      ctx.quadraticCurveTo(cpX - blade.width * 0.4, cpY, tipX, tipY);
      ctx.quadraticCurveTo(cpX + blade.width * 0.4, cpY, blade.baseX + blade.width * 0.5, this.height + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawLilyPads() {
    if (!this.config.showPlants) return;
    const ctx = this.ctx;
    for (let i = 0; i < this.pads.length; i++) {
      const p = this.pads[i];
      const bobX = Math.sin(this.time * 0.55 + p.driftPhase) * 6;
      const bobY = Math.cos(this.time * 0.48 + p.driftPhase) * 5;
      const px = p.x + bobX;
      const py = p.y + bobY;

      // Soft underwater shadow under pad
      ctx.save();
      ctx.translate(px + 9, py + 12);
      ctx.fillStyle = 'rgba(0, 8, 18, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Notched glossy emerald lily pad
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.angle + Math.sin(this.time * 0.3 + p.driftPhase) * 0.08);
      const grad = ctx.createRadialGradient(-p.rx * 0.25, -p.rx * 0.25, 2, 0, 0, p.rx);
      grad.addColorStop(0, 'rgba(74, 222, 128, 0.72)');
      grad.addColorStop(0.75, 'rgba(21, 128, 61, 0.8)');
      grad.addColorStop(1, 'rgba(20, 83, 45, 0.88)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, p.rx, 0.22, Math.PI * 2 - 0.22);
      ctx.closePath();
      ctx.fill();

      // Radial leaf veins
      ctx.strokeStyle = 'rgba(187, 247, 208, 0.26)';
      ctx.lineWidth = 1;
      for (let v = 0; v < 7; v++) {
        const va = 0.55 + (v / 6) * (Math.PI * 2 - 1.1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * p.rx * 0.86, Math.sin(va) * p.rx * 0.86);
        ctx.stroke();
      }

      // Blooming lotus blossom
      if (p.hasFlower) {
        for (let pt = 0; pt < 8; pt++) {
          ctx.save();
          ctx.rotate((pt / 8) * Math.PI * 2);
          ctx.fillStyle = p.flowerColor;
          ctx.beginPath();
          ctx.ellipse(p.rx * 0.22, 0, p.rx * 0.24, p.rx * 0.1, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(0, 0, p.rx * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawTurtle(f: Fish) {
    const ctx = this.ctx;
    const stroke = Math.sin(f.tailPhase);
    // Drop shadow
    ctx.save();
    ctx.translate(f.x + 12 * f.depth, f.y + 18 * f.depth);
    ctx.rotate(f.angle);
    ctx.fillStyle = 'rgba(0, 8, 18, 0.32)';
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size * 1.1, f.size * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);

    // Rowing front flippers
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(f.size * 0.42, s * f.size * 0.62);
      ctx.rotate(s * (0.45 + stroke * 0.52));
      ctx.fillStyle = '#166534';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(f.size * 0.45, s * f.size * 0.85, -f.size * 0.18, s * f.size * 1.48);
      ctx.quadraticCurveTo(-f.size * 0.45, s * f.size * 0.72, -f.size * 0.28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Rear rudder flippers
      ctx.save();
      ctx.translate(-f.size * 0.72, s * f.size * 0.45);
      ctx.rotate(s * (0.85 - stroke * 0.22));
      ctx.fillStyle = '#14532D';
      ctx.beginPath();
      ctx.ellipse(-f.size * 0.18, s * f.size * 0.36, f.size * 0.26, f.size * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Head peeking forward
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(f.size * 1.15, 0, f.size * 0.4, f.size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(f.size * 1.3, -f.size * 0.14, 1.5, 0, Math.PI * 2);
    ctx.arc(f.size * 1.3, f.size * 0.14, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Domed hexagonal-patterned shell
    const shellGrad = ctx.createRadialGradient(0, -f.size * 0.2, 2, 0, 0, f.size * 1.1);
    shellGrad.addColorStop(0, '#4D7C0F');
    shellGrad.addColorStop(0.65, '#14532D');
    shellGrad.addColorStop(1, '#052E16');
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size * 1.05, f.size * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.38)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, f.size * 0.56, f.size * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * f.size * 0.54, Math.sin(a) * f.size * 0.38);
      ctx.lineTo(Math.cos(a) * f.size * 0.96, Math.sin(a) * f.size * 0.78);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawJellyfish(f: Fish) {
    const ctx = this.ctx;
    const pulse = Math.sin(f.tailPhase);
    const bellR = f.size * (0.95 + pulse * 0.14);
    const bellH = f.size * (0.85 - pulse * 0.16);

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle + Math.PI * 0.5);

    // 6 sinuous trailing bioluminescent tentacles
    ctx.lineCap = 'round';
    for (let t = 0; t < 6; t++) {
      const offX = ((t / 5) - 0.5) * bellR * 1.45;
      ctx.strokeStyle = f.finColor;
      ctx.lineWidth = t === 2 || t === 3 ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(offX, bellH * 0.12);
      const len = f.size * (2.6 + (t % 2) * 0.85);
      const w1 = Math.sin(this.time * 3.4 + t + f.id) * f.size * 0.55;
      const w2 = Math.cos(this.time * 2.8 + t * 1.3 + f.id) * f.size * 0.72;
      ctx.bezierCurveTo(offX + w1, len * 0.36, offX - w2, len * 0.72, offX + w1 * 0.6, len);
      ctx.stroke();
    }

    // Translucent pulsing bell umbrella
    const g = ctx.createRadialGradient(0, -bellH * 0.35, 1, 0, 0, bellR * 1.2);
    g.addColorStop(0, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.45, f.baseColor);
    g.addColorStop(1, f.finColor);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-bellR, bellH * 0.18);
    ctx.bezierCurveTo(-bellR, -bellH * 1.25, bellR, -bellH * 1.25, bellR, bellH * 0.18);
    ctx.quadraticCurveTo(0, bellH * 0.42, -bellR, bellH * 0.18);
    ctx.closePath();
    ctx.fill();

    // Glowing inner core ring
    ctx.fillStyle = f.accentColor;
    ctx.globalAlpha = 0.5 + 0.25 * Math.sin(this.time * 4 + f.id);
    ctx.beginPath();
    ctx.ellipse(0, -bellH * 0.12, bellR * 0.38, bellH * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawFishEntity(f: Fish) {
    if (f.species === 'turtle') {
      this.drawTurtle(f);
      return;
    }
    if (f.species === 'jellyfish') {
      this.drawJellyfish(f);
      return;
    }

    const ctx = this.ctx;
    const segs = f.segments;
    const n = segs.length;

    const leftPts: Vec2[] = [];
    const rightPts: Vec2[] = [];
    for (let i = 0; i < n; i++) {
      const curr = segs[i];
      const next = segs[Math.min(n - 1, i + 1)];
      const prev = segs[Math.max(0, i - 1)];
      const ang = Math.atan2(prev.y - next.y, prev.x - next.x);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const plump = f.species === 'goldfish' ? 1.28 : 1.0;
      const r = f.size * SPINE_WIDTHS[i] * plump;
      leftPts.push({ x: curr.x + nx * r, y: curr.y + ny * r });
      rightPts.push({ x: curr.x - nx * r, y: curr.y - ny * r });
    }

    const headAng = f.angle;
    const tailTip = segs[n - 1];
    const tailPrev = segs[n - 2];
    const tailAng = Math.atan2(tailTip.y - tailPrev.y, tailTip.x - tailPrev.x);
    const tailSwing = Math.sin(f.tailPhase - 2.3) * (f.species === 'betta' || f.species === 'goldfish' ? 0.56 : 0.36);

    // 1. Underwater shadow parallax
    ctx.save();
    ctx.translate(10 * f.depth, 17 * f.depth);
    ctx.fillStyle = 'rgba(0, 6, 16, 0.28)';
    ctx.beginPath();
    ctx.moveTo(segs[0].x + Math.cos(headAng) * f.size * 0.55, segs[0].y + Math.sin(headAng) * f.size * 0.55);
    for (let i = 0; i < n; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Flowing pectoral fins
    const shoulder = segs[2];
    const finSpread = f.size * (f.species === 'betta' ? 2.7 : f.species === 'goldfish' ? 2.15 : f.species === 'koi' ? 1.95 : 1.15);
    const finFlutter = Math.sin(f.tailPhase * 0.72) * 0.2;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(shoulder.x, shoulder.y);
      ctx.rotate(headAng + side * (Math.PI * 0.54 + finFlutter));
      ctx.fillStyle = f.finColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(finSpread * 0.65, -side * f.size * 0.8, finSpread, side * f.size * 0.35);
      ctx.quadraticCurveTo(finSpread * 0.45, side * f.size * 0.68, 0, f.size * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Flowing translucent tail fin with delicate rays
    const tailLen = f.size * (f.species === 'betta' ? 3.5 : f.species === 'goldfish' ? 2.85 : f.species === 'koi' ? 2.1 : 1.55);
    const tailW = f.size * (f.species === 'betta' ? 1.75 : f.species === 'goldfish' ? 1.5 : 0.98);
    ctx.save();
    ctx.translate(tailTip.x, tailTip.y);
    ctx.rotate(tailAng + tailSwing);
    const tailGrad = ctx.createLinearGradient(0, 0, tailLen, 0);
    tailGrad.addColorStop(0, f.species === 'tetra' ? f.accentColor : f.finColor);
    tailGrad.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = tailGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(tailLen * 0.55, -tailW * 1.18, tailLen, -tailW * 0.88);
    ctx.quadraticCurveTo(tailLen * 0.65, 0, tailLen, tailW * 0.88);
    ctx.quadraticCurveTo(tailLen * 0.55, tailW * 1.18, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Subtle delicate tail fin rays
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.7;
    for (let ray = -2; ray <= 2; ray++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tailLen * 0.9, ray * tailW * 0.34);
      ctx.stroke();
    }
    ctx.restore();

    // 4. Curved articulated body
    ctx.save();
    ctx.beginPath();
    const noseX = segs[0].x + Math.cos(headAng) * f.size * 0.6;
    const noseY = segs[0].y + Math.sin(headAng) * f.size * 0.6;
    ctx.moveTo(noseX, noseY);
    for (let i = 0; i < n; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(segs[0].x, segs[0].y, tailTip.x, tailTip.y);
    bodyGrad.addColorStop(0, f.baseColor);
    bodyGrad.addColorStop(0.75, f.species === 'tetra' ? '#0284C7' : f.baseColor);
    bodyGrad.addColorStop(1, f.accentColor);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.clip();
    if (f.species === 'koi') {
      for (const spot of f.spots) {
        const sp = segs[Math.min(n - 1, spot.segIdx)];
        ctx.fillStyle = spot.color;
        ctx.beginPath();
        ctx.ellipse(
          sp.x + Math.sin(headAng) * spot.offsetSide * f.size * 0.5,
          sp.y - Math.cos(headAng) * spot.offsetSide * f.size * 0.5,
          spot.rx,
          spot.ry,
          headAng,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    } else if (f.species === 'tetra') {
      ctx.strokeStyle = '#67E8F9';
      ctx.lineWidth = f.size * 0.56;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(segs[0].x, segs[0].y);
      ctx.lineTo(segs[7].x, segs[7].y);
      ctx.stroke();
    }

    // Specular wet dorsal ridge & subtle dorsal fin sway
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = Math.max(1, f.size * 0.24);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(segs[1].x, segs[1].y);
    for (let i = 2; i < n - 3; i++) ctx.lineTo(segs[i].x, segs[i].y);
    ctx.stroke();
    ctx.restore();

    // 5. Realistic glossy eyes with subtle white specular glint
    const eyeSeg = segs[1];
    const ex = -Math.sin(headAng) * f.size * 0.62;
    const ey = Math.cos(headAng) * f.size * 0.62;
    const eyeR = Math.max(1.2, f.size * 0.16);
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(eyeSeg.x + ex * s, eyeSeg.y + ey * s, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(eyeSeg.x + ex * s + 0.5, eyeSeg.y + ey * s - 0.5, eyeR * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Koi flowing whiskers (barbels)
    if (f.species === 'koi') {
      ctx.strokeStyle = 'rgba(255,255,255,0.56)';
      ctx.lineWidth = 0.85;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(noseX, noseY);
        ctx.quadraticCurveTo(
          noseX + Math.cos(headAng + s * 0.55) * f.size * 0.38,
          noseY + Math.sin(headAng + s * 0.55) * f.size * 0.38,
          noseX + Math.cos(headAng + s * 0.82) * f.size * 0.62,
          noseY + Math.sin(headAng + s * 0.82) * f.size * 0.62
        );
        ctx.stroke();
      }
    }
  }

  private drawInsectEntity(ins: Insect) {
    const ctx = this.ctx;

    // Distant shadow on water below flying insects
    if (ins.species !== 'strider' && ins.species !== 'frog') {
      ctx.save();
      ctx.translate(ins.x + 12, ins.y + 18);
      ctx.rotate(ins.angle);
      ctx.fillStyle = 'rgba(0, 6, 16, 0.2)';
      ctx.beginPath();
      ctx.ellipse(0, 0, ins.size * 0.68, ins.size * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ins.x, ins.y);
    ctx.rotate(ins.angle);

    if (ins.species === 'dragonfly') {
      const flap = Math.sin(ins.wingPhase) * 0.26;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.5)';
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.6)';
      ctx.lineWidth = 0.8;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.rotate(s * (1.35 + flap));
        ctx.beginPath();
        ctx.ellipse(ins.size * 0.8, 0, ins.size * 0.92, ins.size * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(-3, 0);
        ctx.rotate(s * (1.65 - flap));
        ctx.beginPath();
        ctx.ellipse(ins.size * 0.72, 0, ins.size * 0.82, ins.size * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = ins.primaryColor;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-ins.size * 1.4, 0);
      ctx.stroke();
      ctx.fillStyle = ins.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(2, 0, 4.4, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(6.8, -1.7, 1.5, 0, Math.PI * 2);
      ctx.arc(6.8, 1.7, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ins.species === 'butterfly') {
      const flapScale = 0.2 + Math.abs(Math.cos(ins.wingPhase)) * 0.8;
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.scale(1, s * flapScale);
        ctx.fillStyle = ins.primaryColor;
        ctx.strokeStyle = ins.secondaryColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.bezierCurveTo(6, 10, -2, 17, -7.5, 11);
        ctx.bezierCurveTo(-8.5, 5, -4, 1, 1, 0);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.bezierCurveTo(-5, 9.5, -13, 12, -11.5, 3);
        ctx.quadraticCurveTo(-8, 0, -2, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.beginPath();
        ctx.arc(-1, 8.5, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(5.5, 0);
      ctx.lineTo(-7.5, 0);
      ctx.stroke();
    } else if (ins.species === 'bee') {
      const flap = Math.sin(ins.wingPhase) * 0.4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.rotate(s * (1.2 + flap));
        ctx.beginPath();
        ctx.ellipse(3.5, 0, 6.2, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(-3.8, -3.5, 1.8, 7);
      ctx.fillRect(-0.2, -3.7, 1.8, 7.4);
      ctx.beginPath();
      ctx.arc(4.8, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (ins.species === 'frog') {
      const kick = ins.restPadIdx >= 0 ? 0 : Math.abs(Math.sin(ins.wingPhase * 0.65));
      // Hind swimming legs
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-4, s * 4);
        ctx.lineTo(-10 - kick * 8, s * (9 - kick * 3));
        ctx.lineTo(-15 - kick * 10, s * (5 + kick * 2));
        ctx.stroke();
      }
      // Front legs
      ctx.lineWidth = 2.1;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(4, s * 4);
        ctx.lineTo(9, s * 8);
        ctx.stroke();
      }
      // Emerald body
      const fg = ctx.createRadialGradient(2, -1, 1, 0, 0, 10);
      fg.addColorStop(0, '#4ADE80');
      fg.addColorStop(1, '#15803D');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8.8, 6.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bulging eyes
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(5.8, -3.8, 2.3, 0, Math.PI * 2);
      ctx.arc(5.8, 3.8, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(6.3, -3.8, 1.2, 0, Math.PI * 2);
      ctx.arc(6.3, 3.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (ins.species === 'strider') {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.82)';
      ctx.lineWidth = 1.15;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(3, 0);
        ctx.lineTo(10, s * 8.5);
        ctx.moveTo(0, 0);
        ctx.lineTo(-1, s * 13.5);
        ctx.moveTo(-4, 0);
        ctx.lineTo(-12.5, s * 11.5);
        ctx.stroke();
      }
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(5.5, 0);
      ctx.lineTo(-6.5, 0);
      ctx.stroke();
    } else {
      // Bioluminescent pulsing firefly
      const pulse = 0.45 + 0.55 * Math.sin(ins.glowPhase);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 16 + pulse * 12);
      g.addColorStop(0, ins.secondaryColor);
      g.addColorStop(0.35, ins.primaryColor);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.48 + pulse * 0.52;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private render(dt: number) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    this.drawWaterTint();
    this.drawCaustics();
    this.drawPlankton(dt);
    this.drawPlants();

    // Expanding surface tension rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.r += dt * 52;
      r.alpha = Math.max(0, 1 - r.r / r.maxR) * 0.68;
      if (r.r >= r.maxR) {
        this.rings.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = r.alpha;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Floating food pellets
    for (let i = this.food.length - 1; i >= 0; i--) {
      const pel = this.food[i];
      pel.life -= dt;
      if (pel.life <= 0) {
        this.food.splice(i, 1);
        continue;
      }
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(pel.x, pel.y, pel.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(pel.x - 1, pel.y - 1, pel.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Articulated fish, sea turtles, and bioluminescent jellyfish
    for (const f of this.fish) {
      this.drawFishEntity(f);
    }

    // Rising sparkling oxygen bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bubbles.splice(i, 1);
        continue;
      }
      b.y += b.vy * dt;
      b.x += Math.sin(this.time * 4 + b.wobble) * 14 * dt;
      const alpha = (1 - b.life / b.maxLife) * 0.72;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.beginPath();
      ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating water lily pads with blooming lotus flowers
    this.drawLilyPads();

    // Pond surface & flying insects + frogs
    for (const ins of this.insects) {
      this.drawInsectEntity(ins);
    }
  }

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.resize();

      if (!this.paused) {
        this.time += dt;
        this.updateFish(dt);
        this.updateInsects(dt);
      }
      this.render(this.paused ? 0 : dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }
}
