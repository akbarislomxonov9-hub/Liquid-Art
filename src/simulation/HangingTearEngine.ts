import { CutHangConfig, CutPinStyle } from '../types/liquid';

export const DEFAULT_CUT_HANG_CONFIG: CutHangConfig = {
  tool: 'slash',
  pinStyle: 'top',
  gravity: 1.05,
  wind: 0.78,
  stiffness: 0.92,
  showFibers: true,
};

export type CutRippleCallback = (
  normX: number,
  normY: number,
  dx: number,
  dy: number,
  radiusScale?: number
) => void;

export type CutSoundCallback = (intensity: number) => void;

interface Vertex {
  x: number;
  y: number;
  ox: number;
  oy: number;
  rx: number;
  ry: number;
  u: number;
  v: number;
  pinned: boolean;
  mass: number;
  invMass: number;
}

interface Constraint {
  a: number;
  b: number;
  restLen: number;
  isDiag: boolean;
}

interface Quad {
  tl: number;
  tr: number;
  br: number;
  bl: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  restArea: number;
  tornT: boolean;
  tornR: boolean;
  tornB: boolean;
  tornL: boolean;
  seed: number;
}

interface FiberStrand {
  a: number;
  b: number;
  life: number;
  maxDist: number;
  sagSeed: number;
}

interface PaperShred {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  w: number;
  h: number;
  life: number;
  maxLife: number;
  swayPhase: number;
  color: string;
  isTriangle: boolean;
}

interface CutFlash {
  x: number;
  y: number;
  life: number;
  radius: number;
}

interface CutEmber {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  phase: number;
}

interface SlashTrailPoint {
  x: number;
  y: number;
  life: number;
}

function signedDistanceToLine(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  return (dx * (py - ay) - dy * (px - ax)) / len;
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  const ccw = (p1x: number, p1y: number, p2x: number, p2y: number, p3x: number, p3y: number) =>
    (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (
    ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy) &&
    ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy)
  );
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number
) {
  const denom = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  if (Math.abs(denom) < 1e-5) return;

  // Slightly expand the clip triangle outward from centroid to eliminate hairline seams
  const cx = (x0 + x1 + x2) / 3;
  const cy = (y0 + y1 + y2) / 3;
  const pad = 0.85;
  const d0 = Math.hypot(x0 - cx, y0 - cy) || 1;
  const d1 = Math.hypot(x1 - cx, y1 - cy) || 1;
  const d2 = Math.hypot(x2 - cx, y2 - cy) || 1;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + ((x0 - cx) / d0) * pad, y0 + ((y0 - cy) / d0) * pad);
  ctx.lineTo(x1 + ((x1 - cx) / d1) * pad, y1 + ((y1 - cy) / d1) * pad);
  ctx.lineTo(x2 + ((x2 - cx) / d2) * pad, y2 + ((y2 - cy) / d2) * pad);
  ctx.closePath();
  ctx.clip();

  const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / denom;
  const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / denom;
  const c = ((u1 - u0) * (x2 - x0) - (u2 - u0) * (x1 - x0)) / denom;
  const d = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / denom;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export class HangingTearEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: CutHangConfig;
  private fitMode: 'cover' | 'contain';
  private onRipple?: CutRippleCallback;
  private onRipSound?: CutSoundCallback;

  private sourceImg: HTMLImageElement | null = null;
  private bakedImg: HTMLCanvasElement | null = null;
  private bakedData: Uint8ClampedArray | null = null;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private cellSize = 36;
  private maxVertices = 6500;

  private vertices: Vertex[] = [];
  private quads: Quad[] = [];
  private constraints: Constraint[] = [];
  private fibers: FiberStrand[] = [];
  private shreds: PaperShred[] = [];
  private flashes: CutFlash[] = [];
  private embers: CutEmber[] = [];
  private dust: DustMote[] = [];
  private slashTrail: SlashTrailPoint[] = [];

  private cols = 34;
  private rows = 20;
  private imgRectX = 0;
  private imgRectY = 0;
  private imgRectW = 0;
  private imgRectH = 0;

  private rafId: number | null = null;
  private lastTime = 0;
  private time = 0;
  private paused = false;
  private isDirtyEdges = false;
  private ripSoundCooldown = 0;
  private hasAnyTear = false;
  private stressCheckTimer = 0;
  private recoilShake = 0;
  private maxGrabTension = 0;

  // Grab state
  private grabIndices: Array<{ idx: number; weight: number }> = [];
  private grabTargetX = 0;
  private grabTargetY = 0;
  private pointerX = -9999;
  private pointerY = -9999;
  private pointerVx = 0;
  private pointerVy = 0;
  private pointerDown = false;
  private lastRipRippleTime = 0;
  private lastSwayRippleTime = 0;

  constructor(
    canvas: HTMLCanvasElement,
    config: CutHangConfig,
    fitMode: 'cover' | 'contain',
    onRipple?: CutRippleCallback,
    onRipSound?: CutSoundCallback
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) throw new Error('Could not initialize 2D context for HangingTearEngine');
    this.ctx = ctx;
    this.config = { ...config };
    this.fitMode = fitMode;
    this.onRipple = onRipple;
    this.onRipSound = onRipSound;

    this.resize();
    this.start();
  }

  public updateConfig(next: CutHangConfig, fitMode: 'cover' | 'contain') {
    const pinChanged = next.pinStyle !== this.config.pinStyle;
    const fitChanged = fitMode !== this.fitMode;
    this.config = { ...next };
    this.fitMode = fitMode;

    if (fitChanged && this.sourceImg) {
      this.rebuildFromImage(this.sourceImg);
    } else if (pinChanged && this.vertices.length > 0) {
      this.applyPinStyle(this.config.pinStyle);
    }
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setImage(img: HTMLImageElement) {
    this.sourceImg = img;
    this.rebuildFromImage(img);
  }

  public clearImage() {
    this.sourceImg = null;
    this.bakedImg = null;
    this.bakedData = null;
    this.vertices = [];
    this.quads = [];
    this.constraints = [];
    this.fibers = [];
    this.shreds = [];
    this.flashes = [];
    this.embers = [];
    this.dust = [];
    this.slashTrail = [];
    this.grabIndices = [];
    this.hasAnyTear = false;
    this.recoilShake = 0;
    this.maxGrabTension = 0;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  public resetPhoto() {
    if (this.sourceImg) {
      this.rebuildFromImage(this.sourceImg);
    }
  }

  public resize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, w);
    this.height = Math.max(1, h);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.sourceImg) {
      this.rebuildFromImage(this.sourceImg);
    }
  }

  private bakeFittedImage(img: HTMLImageElement): HTMLCanvasElement {
    const cw = Math.max(1, Math.round(this.width));
    const ch = Math.max(1, Math.round(this.height));
    const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const viewAspect = cw / Math.max(1, ch);

    let drawW = cw;
    let drawH = ch;

    if (this.fitMode === 'cover') {
      const padX = Math.round(cw * 0.04);
      const padTop = Math.round(ch * 0.06);
      const padBottom = Math.round(ch * 0.07);
      const maxW = Math.max(120, cw - padX * 2);
      const maxH = Math.max(120, ch - padTop - padBottom);
      const innerAspect = maxW / maxH;
      if (imgAspect > innerAspect) {
        drawH = maxH;
        drawW = maxH * imgAspect;
      } else {
        drawW = maxW;
        drawH = maxW / imgAspect;
      }
      if (drawW > maxW) {
        drawW = maxW;
        drawH = maxW / imgAspect;
      }
      if (drawH > maxH) {
        drawH = maxH;
        drawW = maxH * imgAspect;
      }
      this.imgRectX = Math.round((cw - drawW) / 2);
      this.imgRectY = Math.round(padTop + (maxH - drawH) * 0.3);
    } else {
      const padX = Math.round(cw * 0.08);
      const padTop = Math.round(ch * 0.09);
      const padBottom = Math.round(ch * 0.11);
      const maxW = Math.max(120, cw - padX * 2);
      const maxH = Math.max(120, ch - padTop - padBottom);
      if (imgAspect > viewAspect || maxW / imgAspect <= maxH) {
        drawW = Math.min(maxW, maxH * imgAspect);
        drawH = drawW / imgAspect;
      } else {
        drawH = maxH;
        drawW = maxH * imgAspect;
      }
      this.imgRectX = Math.round((cw - drawW) / 2);
      this.imgRectY = Math.round(padTop + (maxH - drawH) * 0.28);
    }

    const baked = document.createElement('canvas');
    baked.width = Math.max(64, Math.round(drawW));
    baked.height = Math.max(64, Math.round(drawH));
    const bctx = baked.getContext('2d', { willReadFrequently: true });
    if (bctx) {
      bctx.drawImage(img, 0, 0, baked.width, baked.height);
      try {
        this.bakedData = bctx.getImageData(0, 0, baked.width, baked.height).data;
      } catch {
        this.bakedData = null;
      }
    }

    this.imgRectW = baked.width;
    this.imgRectH = baked.height;
    return baked;
  }

  private samplePhotoPixelColor(v: Vertex): string {
    if (this.bakedData && this.bakedImg && Math.random() < 0.65) {
      const px = Math.max(0, Math.min(this.bakedImg.width - 1, Math.round(v.u)));
      const py = Math.max(0, Math.min(this.bakedImg.height - 1, Math.round(v.v)));
      const idx = (py * this.bakedImg.width + px) * 4;
      const r = this.bakedData[idx];
      const g = this.bakedData[idx + 1];
      const b = this.bakedData[idx + 2];
      return `rgb(${r},${g},${b})`;
    }
    return (v.rx + v.ry) % 2 > 0.5 ? '#FAF6EE' : '#EAE3D6';
  }

  private rebuildFromImage(img: HTMLImageElement) {
    this.bakedImg = this.bakeFittedImage(img);
    const targetCols = this.width < 640 ? 22 : 34;
    const cellW = this.imgRectW / targetCols;
    this.cols = targetCols;
    this.rows = Math.max(12, Math.min(26, Math.round(this.imgRectH / Math.max(16, cellW))));
    this.cellSize = Math.min(this.imgRectW / this.cols, this.imgRectH / this.rows);

    this.vertices = [];
    this.quads = [];
    this.constraints = [];
    this.fibers = [];
    this.shreds = [];
    this.flashes = [];
    this.embers = [];
    this.dust = [];
    this.slashTrail = [];
    this.grabIndices = [];
    this.hasAnyTear = false;
    this.recoilShake = 0;
    this.maxGrabTension = 0;

    const vCols = this.cols + 1;
    const vRows = this.rows + 1;
    const dx = this.imgRectW / this.cols;
    const dy = this.imgRectH / this.rows;

    for (let r = 0; r < vRows; r++) {
      for (let c = 0; c < vCols; c++) {
        const x = this.imgRectX + c * dx;
        const y = this.imgRectY + r * dy;
        const u = (c / this.cols) * this.bakedImg.width;
        const v = (r / this.rows) * this.bakedImg.height;
        const pinned = this.shouldPin(c, r, vCols, vRows, this.config.pinStyle);
        this.vertices.push({
          x,
          y,
          ox: x,
          oy: y,
          rx: x,
          ry: y,
          u,
          v,
          pinned,
          mass: 0.92 + ((r * 7 + c * 3) % 5) * 0.04,
          invMass: pinned ? 0 : 1,
        });
      }
    }

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const tl = r * vCols + c;
        const tr = tl + 1;
        const bl = (r + 1) * vCols + c;
        const br = bl + 1;
        this.quads.push({
          tl,
          tr,
          br,
          bl,
          u0: (c / this.cols) * this.bakedImg.width,
          v0: (r / this.rows) * this.bakedImg.height,
          u1: ((c + 1) / this.cols) * this.bakedImg.width,
          v1: ((r + 1) / this.rows) * this.bakedImg.height,
          restArea: dx * dy,
          tornT: false,
          tornR: false,
          tornB: false,
          tornL: false,
          seed: (r * 73 + c * 31) % 97,
        });
      }
    }

    this.rebuildConstraints();
    this.isDirtyEdges = true;
  }

  private shouldPin(c: number, r: number, vCols: number, vRows: number, style: CutPinStyle): boolean {
    if (style === 'top') return r === 0;
    if (style === 'corners') return r === 0 && (c <= 2 || c >= vCols - 3);
    return r === 0 || (r < vRows - 1 && (c === 0 || c === vCols - 1));
  }

  private applyPinStyle(style: CutPinStyle) {
    const dx = this.imgRectW / Math.max(1, this.cols);
    const dy = this.imgRectH / Math.max(1, this.rows);
    for (const v of this.vertices) {
      const c = Math.round((v.rx - this.imgRectX) / dx);
      const r = Math.round((v.ry - this.imgRectY) / dy);
      const pin = this.shouldPin(c, r, this.cols + 1, this.rows + 1, style);
      v.pinned = pin;
      v.invMass = pin ? 0 : 1;
    }
  }

  private rebuildConstraints() {
    const seen = new Set<string>();
    const addLink = (a: number, b: number, isDiag: boolean) => {
      const lo = a < b ? a : b;
      const hi = a < b ? b : a;
      const key = `${lo}_${hi}`;
      if (seen.has(key)) return;
      seen.add(key);
      const va = this.vertices[lo];
      const vb = this.vertices[hi];
      const restLen = Math.hypot(vb.rx - va.rx, vb.ry - va.ry);
      this.constraints.push({ a: lo, b: hi, restLen: Math.max(1, restLen), isDiag });
    };

    this.constraints = [];
    for (const q of this.quads) {
      addLink(q.tl, q.tr, false);
      addLink(q.tr, q.br, false);
      addLink(q.br, q.bl, false);
      addLink(q.bl, q.tl, false);
      addLink(q.tl, q.br, true);
      addLink(q.tr, q.bl, true);
    }
  }

  private refreshTornEdges() {
    const edgeCount = new Map<string, number>();
    const keyOf = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);

    for (const q of this.quads) {
      const pairs: Array<[number, number]> = [
        [q.tl, q.tr],
        [q.tr, q.br],
        [q.br, q.bl],
        [q.bl, q.tl],
      ];
      for (const [a, b] of pairs) {
        const k = keyOf(a, b);
        edgeCount.set(k, (edgeCount.get(k) || 0) + 1);
      }
    }

    const dx = this.imgRectW / Math.max(1, this.cols);
    const dy = this.imgRectH / Math.max(1, this.rows);
    for (const q of this.quads) {
      const isOuterT = this.vertices[q.tl].ry <= this.imgRectY + dy * 0.15;
      const isOuterB = this.vertices[q.bl].ry >= this.imgRectY + this.imgRectH - dy * 0.15;
      const isOuterL = this.vertices[q.tl].rx <= this.imgRectX + dx * 0.15;
      const isOuterR = this.vertices[q.tr].rx >= this.imgRectX + this.imgRectW - dx * 0.15;

      q.tornT = !isOuterT && (edgeCount.get(keyOf(q.tl, q.tr)) || 0) === 1;
      q.tornR = !isOuterR && (edgeCount.get(keyOf(q.tr, q.br)) || 0) === 1;
      q.tornB = !isOuterB && (edgeCount.get(keyOf(q.br, q.bl)) || 0) === 1;
      q.tornL = !isOuterL && (edgeCount.get(keyOf(q.bl, q.tl)) || 0) === 1;
    }
    this.isDirtyEdges = false;
  }

  private spawnShredBurst(v: Vertex, dirX: number, dirY: number, count: number) {
    if (this.shreds.length >= 340) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 28 + Math.random() * 145;
      const maxLife = 1.0 + Math.random() * 1.4;
      this.shreds.push({
        x: v.x + (Math.random() - 0.5) * 6,
        y: v.y + (Math.random() - 0.5) * 6,
        vx: Math.cos(ang) * spd + dirX * 52,
        vy: Math.sin(ang) * spd - 35 + dirY * 38,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        w: 2.2 + Math.random() * 6.5,
        h: 1.4 + Math.random() * 4.2,
        life: maxLife,
        maxLife,
        swayPhase: Math.random() * Math.PI * 2,
        color: this.samplePhotoPixelColor(v),
        isTriangle: Math.random() < 0.55,
      });
    }
  }

  public cutSegment(ax: number, ay: number, bx: number, by: number, playAudio = true): number {
    if (this.quads.length === 0 || this.vertices.length >= this.maxVertices) return 0;

    const segLen = Math.hypot(bx - ax, by - ay);
    if (segLen < 1.8) return 0;

    const nx = -(by - ay) / segLen;
    const ny = (bx - ax) / segLen;
    const dirX = (bx - ax) / segLen;
    const dirY = (by - ay) / segLen;

    const minX = Math.min(ax, bx) - this.cellSize * 1.15;
    const maxX = Math.max(ax, bx) + this.cellSize * 1.15;
    const minY = Math.min(ay, by) - this.cellSize * 1.15;
    const maxY = Math.max(ay, by) + this.cellSize * 1.15;

    const candidateVerts = new Set<number>();
    const vertToQuads = new Map<number, Quad[]>();

    for (const q of this.quads) {
      const vt = this.vertices[q.tl];
      const vr = this.vertices[q.tr];
      const vb = this.vertices[q.br];
      const vl = this.vertices[q.bl];
      if (
        Math.max(vt.x, vr.x, vb.x, vl.x) < minX ||
        Math.min(vt.x, vr.x, vb.x, vl.x) > maxX ||
        Math.max(vt.y, vr.y, vb.y, vl.y) < minY ||
        Math.min(vt.y, vr.y, vb.y, vl.y) > maxY
      ) {
        continue;
      }

      const corners = [q.tl, q.tr, q.br, q.bl];
      for (const idx of corners) {
        let list = vertToQuads.get(idx);
        if (!list) {
          list = [];
          vertToQuads.set(idx, list);
        }
        list.push(q);
      }

      const edges: Array<[number, number]> = [
        [q.tl, q.tr],
        [q.tr, q.br],
        [q.br, q.bl],
        [q.bl, q.tl],
      ];
      for (const [e0, e1] of edges) {
        const p0 = this.vertices[e0];
        const p1 = this.vertices[e1];
        if (
          segmentsIntersect(ax, ay, bx, by, p0.x, p0.y, p1.x, p1.y) ||
          pointToSegmentDist(p0.x, p0.y, ax, ay, bx, by) < this.cellSize * 0.45
        ) {
          candidateVerts.add(e0);
          candidateVerts.add(e1);
        }
      }
    }

    if (candidateVerts.size === 0) return 0;

    let splits = 0;
    const minDistAlongCut = -this.cellSize * 0.7;
    const maxDistAlongCut = segLen + this.cellSize * 0.7;
    const speedFactor = Math.min(2.2, 0.9 + segLen * 0.015);

    for (const vIdx of candidateVerts) {
      if (this.vertices.length >= this.maxVertices) break;
      const quads = vertToQuads.get(vIdx);
      if (!quads || quads.length < 2) continue;

      const v = this.vertices[vIdx];
      const proj = (v.x - ax) * dirX + (v.y - ay) * dirY;
      if (proj < minDistAlongCut || proj > maxDistAlongCut) continue;

      const posQuads: Quad[] = [];
      const negQuads: Quad[] = [];

      for (const q of quads) {
        const cx =
          (this.vertices[q.tl].x +
            this.vertices[q.tr].x +
            this.vertices[q.br].x +
            this.vertices[q.bl].x) *
          0.25;
        const cy =
          (this.vertices[q.tl].y +
            this.vertices[q.tr].y +
            this.vertices[q.br].y +
            this.vertices[q.bl].y) *
          0.25;
        const sd = signedDistanceToLine(cx, cy, ax, ay, bx, by);
        if (sd >= 0) posQuads.push(q);
        else negQuads.push(q);
      }

      if (posQuads.length === 0 || negQuads.length === 0) continue;

      const posAvgY =
        posQuads.reduce((s, q) => s + this.vertices[q.tl].ry + this.vertices[q.bl].ry, 0) /
        (posQuads.length * 2);
      const negAvgY =
        negQuads.reduce((s, q) => s + this.vertices[q.tl].ry + this.vertices[q.bl].ry, 0) /
        (negQuads.length * 2);

      const cloneIdx = this.vertices.length;
      const keepPinPos = v.pinned && posAvgY <= negAvgY;
      const keepPinNeg = v.pinned && negAvgY < posAvgY;

      const clone: Vertex = {
        x: v.x,
        y: v.y,
        ox: v.ox,
        oy: v.oy,
        rx: v.rx,
        ry: v.ry,
        u: v.u,
        v: v.v,
        pinned: keepPinNeg,
        mass: v.mass,
        invMass: keepPinNeg ? 0 : 1,
      };
      v.pinned = keepPinPos;
      v.invMass = keepPinPos ? 0 : 1;

      // Crisp physical separation + curl impulse so ripped halves immediately peel open
      const kick = 3.4 * speedFactor;
      const velKick = 1.65 * speedFactor;
      if (!v.pinned) {
        v.x += nx * kick;
        v.y += ny * kick + 1.1;
        v.ox -= nx * velKick + dirX * 0.4;
        v.oy -= ny * velKick + 0.65;
      }
      if (!clone.pinned) {
        clone.x -= nx * kick;
        clone.y -= ny * kick + 1.1;
        clone.ox += nx * velKick - dirX * 0.4;
        clone.oy += ny * velKick + 0.65;
      }

      this.vertices.push(clone);

      for (const q of negQuads) {
        if (q.tl === vIdx) q.tl = cloneIdx;
        if (q.tr === vIdx) q.tr = cloneIdx;
        if (q.br === vIdx) q.br = cloneIdx;
        if (q.bl === vIdx) q.bl = cloneIdx;
      }

      // Stretched cream paper fiber wisps bridging the opening seam
      if (this.config.showFibers && this.fibers.length < 380) {
        this.fibers.push({
          a: vIdx,
          b: cloneIdx,
          life: 1.0,
          maxDist: this.cellSize * 3.8,
          sagSeed: Math.random() * 6.28,
        });
      }

      this.spawnShredBurst(v, dirX, dirY, 5);
      if (this.flashes.length < 36) {
        this.flashes.push({ x: v.x, y: v.y, life: 1.0, radius: 18 + Math.random() * 14 });
      }
      if (this.embers.length < 180) {
        this.embers.push({
          x0: v.x,
          y0: v.y,
          x1: clone.x,
          y1: clone.y,
          life: 1.0,
        });
      }
      if (this.dust.length < 140) {
        for (let d = 0; d < 2; d++) {
          const ml = 1.4 + Math.random() * 1.4;
          this.dust.push({
            x: v.x + (Math.random() - 0.5) * 10,
            y: v.y + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 32,
            vy: -14 - Math.random() * 28,
            r: 0.9 + Math.random() * 1.8,
            life: ml,
            maxLife: ml,
            phase: Math.random() * 6.28,
          });
        }
      }

      splits += 1;
    }

    if (splits > 0) {
      this.hasAnyTear = true;
      this.recoilShake = Math.min(7.5, this.recoilShake + 1.8 + splits * 0.45);
      this.rebuildConstraints();
      this.isDirtyEdges = true;

      if (playAudio && this.ripSoundCooldown <= 0) {
        this.ripSoundCooldown = 0.075;
        this.onRipSound?.(Math.min(1.8, 0.85 + splits * 0.14));
      }

      const now = performance.now();
      if (this.onRipple && now - this.lastRipRippleTime > 24) {
        this.lastRipRippleTime = now;
        const mx = ((ax + bx) * 0.5) / this.width;
        const my = 1 - ((ay + by) * 0.5) / this.height;
        this.onRipple(mx, my, (bx - ax) * 130, -(by - ay) * 130, 1.25);
      }
    }

    return splits;
  }

  // Stress-driven progressive zipper tear propagation when pulling hard!
  private propagateStressTears() {
    if (!this.pointerDown || this.config.tool !== 'grab' || this.grabIndices.length === 0) return;
    let snapped = 0;
    for (let i = 0; i < this.constraints.length && snapped < 2; i++) {
      const c = this.constraints[i];
      if (c.isDiag) continue;
      const a = this.vertices[c.a];
      const b = this.vertices[c.b];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist > c.restLen * 1.85) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const nx = -dy / dist;
        const ny = dx / dist;
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        this.cutSegment(mx - nx * 22, my - ny * 22, mx + nx * 22, my + ny * 22, true);
        snapped += 1;
      }
    }
  }

  // Dramatic 6-ribbon artistic shredding so the photo splits open into lush waving hanging strips!
  public shredRibbons() {
    if (!this.bakedImg || this.quads.length === 0) return;

    const x0 = this.imgRectX;
    const y0 = this.imgRectY;
    const w = this.imgRectW;
    const h = this.imgRectH;

    const strokes: Array<Array<[number, number]>> = [
      // Strip 1: far-left waving ribbon
      [
        [x0 + w * 0.14, y0 + h * 0.08],
        [x0 + w * 0.17, y0 + h * 0.34],
        [x0 + w * 0.12, y0 + h * 0.68],
        [x0 + w * 0.16, y0 + h * 1.03],
      ],
      // Strip 2: curved left-mid slice
      [
        [x0 + w * 0.31, y0 + h * 0.14],
        [x0 + w * 0.27, y0 + h * 0.45],
        [x0 + w * 0.34, y0 + h * 0.76],
        [x0 + w * 0.29, y0 + h * 1.03],
      ],
      // Strip 3: dramatic jagged central gash
      [
        [x0 + w * 0.49, y0 + h * 0.02],
        [x0 + w * 0.54, y0 + h * 0.27],
        [x0 + w * 0.45, y0 + h * 0.57],
        [x0 + w * 0.52, y0 + h * 0.82],
        [x0 + w * 0.47, y0 + h * 1.03],
      ],
      // Strip 4: right-mid flowing pennant
      [
        [x0 + w * 0.67, y0 + h * 0.1],
        [x0 + w * 0.63, y0 + h * 0.44],
        [x0 + w * 0.71, y0 + h * 0.78],
        [x0 + w * 0.66, y0 + h * 1.03],
      ],
      // Strip 5: far-right slender ribbon
      [
        [x0 + w * 0.85, y0 + h * 0.06],
        [x0 + w * 0.82, y0 + h * 0.38],
        [x0 + w * 0.87, y0 + h * 0.74],
        [x0 + w * 0.83, y0 + h * 1.03],
      ],
      // Cross tear left creating hanging diamond flap
      [
        [x0 + w * 0.15, y0 + h * 0.24],
        [x0 + w * 0.3, y0 + h * 0.19],
        [x0 + w * 0.49, y0 + h * 0.3],
      ],
      // High cross tear right releasing dramatic swinging curtain
      [
        [x0 + w * 0.53, y0 + h * 0.2],
        [x0 + w * 0.66, y0 + h * 0.12],
        [x0 + w * 0.84, y0 + h * 0.22],
      ],
    ];

    for (const stroke of strokes) {
      for (let i = 1; i < stroke.length; i++) {
        this.cutSegment(
          stroke[i - 1][0],
          stroke[i - 1][1],
          stroke[i][0],
          stroke[i][1],
          false
        );
      }
    }

    // Lush outward wave breeze so every cut ribbon curls & swings apart immediately!
    const midX = x0 + w * 0.5;
    for (const v of this.vertices) {
      if (v.pinned) continue;
      const fracY = Math.max(0, (v.ry - y0) / Math.max(1, h));
      const sidePush = (v.rx - midX) / Math.max(1, w);
      const wave = Math.sin(v.rx * 0.045) * 4.5;
      v.ox -= sidePush * 9.5 * fracY + wave * fracY;
      v.oy -= (2.8 + Math.random() * 2.5) * fracY;
    }

    this.onRipSound?.(1.6);
    this.onRipple?.(0.5, 0.5, 0, -3400, 2.0);
  }

  public dropCutLoose() {
    if (this.vertices.length === 0) return;
    if (!this.hasAnyTear) {
      this.shredRibbons();
    }
    for (const v of this.vertices) {
      if (v.pinned && Math.random() < 0.91) {
        v.pinned = false;
        v.invMass = 1;
        v.ox -= (Math.random() - 0.5) * 7.5;
        v.oy -= 2.2;
      }
    }
    this.onRipSound?.(1.7);
  }

  public onPointerDown(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    this.pointerX = x;
    this.pointerY = y;
    this.pointerDown = true;

    if (this.config.tool === 'slash') {
      this.slashTrail.push({ x, y, life: 1.0 });
      return;
    }

    this.grabIndices = [];
    this.grabTargetX = x;
    this.grabTargetY = y;
    const radius = Math.max(66, this.cellSize * 2.4);
    for (let i = 0; i < this.vertices.length; i++) {
      const v = this.vertices[i];
      if (v.pinned) continue;
      const d = Math.hypot(v.x - x, v.y - y);
      if (d < radius) {
        this.grabIndices.push({ idx: i, weight: 1 - d / radius });
      }
    }
  }

  public onPointerMove(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    if (this.pointerX > -5000) {
      this.pointerVx = x - this.pointerX;
      this.pointerVy = y - this.pointerY;

      if (this.pointerDown) {
        if (this.config.tool === 'slash') {
          this.slashTrail.push({ x, y, life: 1.0 });
          if (this.slashTrail.length > 26) this.slashTrail.shift();
          this.cutSegment(this.pointerX, this.pointerY, x, y, true);
        } else {
          this.grabTargetX = x;
          this.grabTargetY = y;
          const pullSpeed = Math.hypot(this.pointerVx, this.pointerVy);
          if (pullSpeed > 24 && this.grabIndices.length > 0) {
            this.cutSegment(
              this.pointerX - this.pointerVx * 0.65,
              this.pointerY - this.pointerVy * 0.65,
              x,
              y,
              true
            );
          }
        }
      } else {
        // Silky wind-wake disturbance as cursor glides past hanging ribbons
        const spd = Math.hypot(this.pointerVx, this.pointerVy);
        if (spd > 1.8 && this.hasAnyTear) {
          const radius = Math.max(96, this.cellSize * 2.8);
          for (const v of this.vertices) {
            if (v.pinned) continue;
            const d = Math.hypot(v.x - x, v.y - y);
            if (d < radius) {
              const falloff = (1 - d / radius) * 0.28;
              v.ox -= this.pointerVx * falloff;
              v.oy -= this.pointerVy * falloff;
            }
          }
        }
      }
    }

    this.pointerX = x;
    this.pointerY = y;
  }

  public onPointerUp() {
    this.pointerDown = false;
    this.grabIndices = [];
    this.pointerVx = 0;
    this.pointerVy = 0;
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public hasImage(): boolean {
    return this.bakedImg !== null && this.quads.length > 0;
  }

  private start() {
    this.lastTime = performance.now();
    const loop = (now: number) => {
      const rawDt = Math.min(0.032, Math.max(0.004, (now - this.lastTime) / 1000));
      this.lastTime = now;
      if (!this.paused && this.bakedImg) {
        this.step(rawDt);
        this.render();
      } else if (this.bakedImg) {
        this.render();
      } else {
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private step(dt: number) {
    this.time += dt;
    if (this.ripSoundCooldown > 0) this.ripSoundCooldown -= dt;

    const dt2 = dt * dt;
    const gravityPx = 990 * this.config.gravity;
    const windStrength = this.config.wind * 235;
    const damping = 0.986;

    // 1) Verlet integration with hanging gravity & swirling multi-frequency breeze
    for (let i = 0; i < this.vertices.length; i++) {
      const v = this.vertices[i];
      if (v.pinned) continue;

      const vx = (v.x - v.ox) * damping;
      const vy = (v.y - v.oy) * damping;
      v.ox = v.x;
      v.oy = v.y;

      let ax = 0;
      let ay = gravityPx;

      if (this.hasAnyTear && windStrength > 1) {
        const gust =
          Math.sin(this.time * 1.35 + v.ry * 0.011 + v.rx * 0.008) * 0.55 +
          Math.sin(this.time * 2.9 + v.rx * 0.026) * 0.3 +
          Math.cos(this.time * 0.72 + v.ry * 0.006) * 0.15;
        ax += gust * windStrength;
        ay += Math.cos(this.time * 2.0 + v.rx * 0.015) * windStrength * 0.16;
      }

      v.x += vx + ax * dt2;
      v.y += vy + ay * dt2;
    }

    // 2) Active grab spring pulling selected torn flap smoothly & computing live tension
    this.maxGrabTension = 0;
    if (this.pointerDown && this.config.tool === 'grab' && this.grabIndices.length > 0) {
      for (const item of this.grabIndices) {
        const v = this.vertices[item.idx];
        if (!v || v.pinned) continue;
        const pull = 0.38 * item.weight;
        const dist = Math.hypot(this.grabTargetX - v.x, this.grabTargetY - v.y);
        if (dist > this.maxGrabTension) this.maxGrabTension = dist;
        v.x += (this.grabTargetX - v.x) * pull;
        v.y += (this.grabTargetY - v.y) * pull;
      }
      this.stressCheckTimer += dt;
      if (this.stressCheckTimer > 0.045) {
        this.stressCheckTimer = 0;
        this.propagateStressTears();
      }
    }

    // 3) Constraint relaxation (crisp glossy cardstock stiffness)
    const iterations = this.hasAnyTear ? 8 : 4;
    const stiff = Math.max(0.4, Math.min(1.0, this.config.stiffness));
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < this.constraints.length; i++) {
        const c = this.constraints[i];
        const a = this.vertices[c.a];
        const b = this.vertices[c.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1e-4) continue;
        const wSum = a.invMass + b.invMass;
        if (wSum === 0) continue;
        const k = c.isDiag ? stiff * 0.8 : stiff;
        const diff = ((dist - c.restLen) / dist) * k;
        if (!a.pinned) {
          const share = a.invMass / wSum;
          a.x += dx * diff * share;
          a.y += dy * diff * share;
        }
        if (!b.pinned) {
          const share = b.invMass / wSum;
          b.x -= dx * diff * share;
          b.y -= dy * diff * share;
        }
      }
    }

    // 4) Update delicate snapping paper fibers
    for (let i = this.fibers.length - 1; i >= 0; i--) {
      const f = this.fibers[i];
      const a = this.vertices[f.a];
      const b = this.vertices[f.b];
      if (!a || !b) {
        this.fibers.splice(i, 1);
        continue;
      }
      const d = Math.hypot(b.x - a.x, b.y - a.y);
      f.life -= dt * (d > f.maxDist ? 3.2 : 0.38);
      if (d > f.maxDist * 1.35 || f.life <= 0) {
        this.fibers.splice(i, 1);
      }
    }

    // 5) Update tumbling paper shreds & fluttery confetti with air drag
    for (let i = this.shreds.length - 1; i >= 0; i--) {
      const p = this.shreds[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.shreds.splice(i, 1);
        continue;
      }
      p.vy += 260 * dt;
      p.vx += Math.sin(this.time * 5.2 + p.swayPhase) * 95 * dt;
      p.vx *= 0.97;
      p.vy = Math.min(p.vy, 240);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }

    // 6) Fade flashes, embers, dust motes, recoil tremor & slash trail
    this.recoilShake *= Math.pow(0.015, dt);
    if (this.recoilShake < 0.05) this.recoilShake = 0;

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt * 5.2;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }
    for (let i = this.embers.length - 1; i >= 0; i--) {
      this.embers[i].life -= dt * 1.45;
      if (this.embers[i].life <= 0) this.embers.splice(i, 1);
    }
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const m = this.dust[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.dust.splice(i, 1);
        continue;
      }
      m.x += (m.vx + Math.sin(this.time * 3.2 + m.phase) * 14) * dt;
      m.y += m.vy * dt;
    }
    for (let i = this.slashTrail.length - 1; i >= 0; i--) {
      this.slashTrail[i].life -= dt * 3.8;
      if (this.slashTrail[i].life <= 0) this.slashTrail.splice(i, 1);
    }

    // Subtle trailing fluid ripple when torn hanging strips sway swiftly
    if (this.hasAnyTear && this.onRipple) {
      const now = performance.now();
      if (now - this.lastSwayRippleTime > 180) {
        let bestSpd = 0;
        let bestV: Vertex | null = null;
        for (let i = 0; i < this.vertices.length; i += 6) {
          const v = this.vertices[i];
          if (v.pinned) continue;
          const spd = Math.hypot(v.x - v.ox, v.y - v.oy);
          if (spd > bestSpd) {
            bestSpd = spd;
            bestV = v;
          }
        }
        if (bestV && bestSpd > 6.5) {
          this.lastSwayRippleTime = now;
          this.onRipple(
            Math.max(0.01, Math.min(0.99, bestV.x / this.width)),
            Math.max(0.01, Math.min(0.99, 1 - bestV.y / this.height)),
            (bestV.x - bestV.ox) * 32,
            -(bestV.y - bestV.oy) * 32,
            0.85
          );
        }
      }
    }

    if (this.isDirtyEdges) {
      this.refreshTornEdges();
    }
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!this.bakedImg || this.quads.length === 0) return;

    // Subtle tactile micro-shake tremor right as a big tear or rip-off snaps!
    ctx.save();
    if (this.recoilShake > 0.1) {
      ctx.translate(
        (Math.random() - 0.5) * this.recoilShake * 1.4,
        (Math.random() - 0.5) * this.recoilShake * 1.4
      );
    }

    // 1) Two-layer realistic drop shadow onto the glowing WebGL fluid behind hanging strips
    ctx.save();
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass === 0 ? 'rgba(0, 0, 0, 0.22)' : 'rgba(0, 0, 0, 0.34)';
      const baseSx = pass === 0 ? 12 : 4;
      const baseSy = pass === 0 ? 18 : 6;
      const sagMul = pass === 0 ? 0.34 : 0.14;

      for (let i = 0; i < this.quads.length; i++) {
        const q = this.quads[i];
        const tl = this.vertices[q.tl];
        const tr = this.vertices[q.tr];
        const br = this.vertices[q.br];
        const bl = this.vertices[q.bl];
        if (Math.min(tl.y, tr.y, br.y, bl.y) > this.height + 140) continue;

        const avgSag =
          (Math.hypot(tl.x - tl.rx, tl.y - tl.ry) +
            Math.hypot(tr.x - tr.rx, tr.y - tr.ry) +
            Math.hypot(br.x - br.rx, br.y - br.ry) +
            Math.hypot(bl.x - bl.rx, bl.y - bl.ry)) *
          0.25;
        const sx = baseSx + Math.min(34, avgSag * sagMul);
        const sy = baseSy + Math.min(44, avgSag * sagMul * 1.18);

        ctx.beginPath();
        ctx.moveTo(tl.x + sx, tl.y + sy);
        ctx.lineTo(tr.x + sx, tr.y + sy);
        ctx.lineTo(br.x + sx, br.y + sy);
        ctx.lineTo(bl.x + sx, bl.y + sy);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // 2) Draw glossy UV-mapped triangles with curl shading & warm matte archival paper backing when flipped!
    for (let i = 0; i < this.quads.length; i++) {
      const q = this.quads[i];
      const tl = this.vertices[q.tl];
      const tr = this.vertices[q.tr];
      const br = this.vertices[q.br];
      const bl = this.vertices[q.bl];
      if (Math.min(tl.y, tr.y, br.y, bl.y) > this.height + 160) continue;

      const triArea =
        (tr.x - tl.x) * (br.y - tl.y) -
        (br.x - tl.x) * (tr.y - tl.y) +
        ((br.x - tl.x) * (bl.y - tl.y) - (bl.x - tl.x) * (br.y - tl.y));
      const areaRatio = triArea / Math.max(1, q.restArea * 2);

      if (areaRatio < -0.02) {
        // Warm cream matte archival photo paper underside with subtle print grain!
        ctx.save();
        ctx.fillStyle = '#EAE3D6';
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.fill();

        // Faint diagonal paper texture lines on flipped side
        ctx.strokeStyle = 'rgba(120, 110, 95, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(br.x, br.y);
        ctx.stroke();

        ctx.fillStyle = `rgba(12, 10, 8, ${Math.min(0.45, Math.abs(areaRatio) * 0.28)})`;
        ctx.fill();
        ctx.restore();
      } else {
        drawTexturedTriangle(
          ctx,
          this.bakedImg,
          tl.x,
          tl.y,
          tr.x,
          tr.y,
          br.x,
          br.y,
          q.u0,
          q.v0,
          q.u1,
          q.v0,
          q.u1,
          q.v1
        );
        drawTexturedTriangle(
          ctx,
          this.bakedImg,
          tl.x,
          tl.y,
          br.x,
          br.y,
          bl.x,
          bl.y,
          q.u0,
          q.v0,
          q.u1,
          q.v1,
          q.u0,
          q.v1
        );

        // Realistic glossy curl specular crest & fold crease shading
        const curlDelta = areaRatio - 1.0;
        if (Math.abs(curlDelta) > 0.06) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tl.x, tl.y);
          ctx.lineTo(tr.x, tr.y);
          ctx.lineTo(br.x, br.y);
          ctx.lineTo(bl.x, bl.y);
          ctx.closePath();
          if (curlDelta < 0) {
            ctx.fillStyle = `rgba(6, 8, 16, ${Math.min(0.48, -curlDelta * 0.52)})`;
          } else {
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.28, curlDelta * 0.3)})`;
          }
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 3) Multi-tooth ragged cream paper-core edges + bevel thickness shadows + sagging fibers
    if (this.hasAnyTear) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const drawTornEdge = (p0: Vertex, p1: Vertex, seed: number) => {
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy);
        if (len < 2 || (p0.y > this.height + 120 && p1.y > this.height + 120)) return;
        const nx = -dy / len;
        const ny = dx / len;

        // Cardstock edge bevel shadow
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.56)';
        ctx.lineWidth = 4.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + 1.8);
        ctx.lineTo(p1.x, p1.y + 1.8);
        ctx.stroke();

        // Jagged ivory cotton paper fiber border
        ctx.strokeStyle = 'rgba(249, 245, 236, 0.96)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        const steps = 4;
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          const jag = Math.sin(seed * 2.1 + s * 4.7) * 2.8 + Math.cos(seed + s * 9.1) * 1.1;
          ctx.lineTo(p0.x + dx * t + nx * jag, p0.y + dy * t + ny * jag);
        }
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      };

      for (let i = 0; i < this.quads.length; i++) {
        const q = this.quads[i];
        if (!q.tornT && !q.tornR && !q.tornB && !q.tornL) continue;
        if (q.tornT) drawTornEdge(this.vertices[q.tl], this.vertices[q.tr], q.seed + 1);
        if (q.tornR) drawTornEdge(this.vertices[q.tr], this.vertices[q.br], q.seed + 2);
        if (q.tornB) drawTornEdge(this.vertices[q.br], this.vertices[q.bl], q.seed + 3);
        if (q.tornL) drawTornEdge(this.vertices[q.bl], this.vertices[q.tl], q.seed + 4);
      }

      if (this.config.showFibers && this.fibers.length > 0) {
        ctx.lineWidth = 1.1;
        for (const f of this.fibers) {
          const a = this.vertices[f.a];
          const b = this.vertices[f.b];
          if (!a || !b) continue;
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          const mx = (a.x + b.x) * 0.5 + Math.sin(this.time * 4 + f.sagSeed) * 2.5;
          const my = (a.y + b.y) * 0.5 + Math.min(26, d * 0.18);
          ctx.strokeStyle = `rgba(248, 243, 232, ${Math.max(0, Math.min(0.8, f.life * 0.78))})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo(mx, my, b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4) Brushed metal studio hanging rail & binder clips / brass thumbtacks
    if (this.config.pinStyle === 'top' || this.config.pinStyle === 'corners') {
      ctx.save();
      const leftPin = this.imgRectX;
      const rightPin = this.imgRectX + this.imgRectW;
      const pinY = this.imgRectY;

      if (this.config.pinStyle === 'top') {
        const railGrad = ctx.createLinearGradient(0, pinY - 3, 0, pinY + 3);
        railGrad.addColorStop(0, '#52525B');
        railGrad.addColorStop(0.5, '#E4E4E7');
        railGrad.addColorStop(1, '#27272A');
        ctx.strokeStyle = railGrad;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(leftPin - 12, pinY);
        ctx.lineTo(rightPin + 12, pinY);
        ctx.stroke();

        // Metallic binder clips holding the photo print
        const clipCount = Math.max(3, Math.round(this.imgRectW / 240));
        for (let i = 0; i < clipCount; i++) {
          const frac = clipCount === 1 ? 0.5 : i / (clipCount - 1);
          const cx = leftPin + 18 + frac * (this.imgRectW - 36);
          ctx.fillStyle = '#18181B';
          ctx.fillRect(cx - 7, pinY - 4, 14, 12);
          ctx.strokeStyle = '#D4D4D8';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(cx, pinY - 6, 4.5, Math.PI, 0);
          ctx.stroke();
        }
      } else {
        for (const px of [leftPin + 16, rightPin - 16]) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.arc(px + 2, pinY + 5, 6.5, 0, Math.PI * 2);
          ctx.fill();
          const tackGrad = ctx.createRadialGradient(px - 2, pinY, 1, px, pinY + 2, 6);
          tackGrad.addColorStop(0, '#FEF3C7');
          tackGrad.addColorStop(0.6, '#D97706');
          tackGrad.addColorStop(1, '#78350F');
          ctx.fillStyle = tackGrad;
          ctx.beginPath();
          ctx.arc(px, pinY + 2, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 5) Tumbling photo-colored & ivory paper shreds drifting in air currents
    if (this.shreds.length > 0) {
      ctx.save();
      for (const p of this.shreds) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.35 + Math.abs(Math.cos(p.rot * 1.4)) * 0.65);
        ctx.globalAlpha = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.35));
        ctx.fillStyle = p.color;
        if (p.isTriangle) {
          ctx.beginPath();
          ctx.moveTo(0, -p.h);
          ctx.lineTo(p.w, p.h * 0.8);
          ctx.lineTo(-p.w * 0.8, p.h * 0.5);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // 6) Fresh-cut glowing cooling embers + pre-tear stress tension veins!
    if (this.embers.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const e of this.embers) {
        const a = Math.max(0, Math.min(1, e.life));
        ctx.strokeStyle = `rgba(251, 146, 60, ${a * 0.55})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(e.x0, e.y0);
        ctx.lineTo(e.x1, e.y1);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.85})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(e.x0, e.y0);
        ctx.lineTo(e.x1, e.y1);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Glowing tension crack veins when pulling hard before the paper snaps!
    if (this.pointerDown && this.config.tool === 'grab') {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.constraints.length; i++) {
        const c = this.constraints[i];
        if (c.isDiag) continue;
        const a = this.vertices[c.a];
        const b = this.vertices[c.b];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const ratio = d / c.restLen;
        if (ratio > 1.32) {
          const heat = Math.min(1, (ratio - 1.32) / 0.55);
          ctx.strokeStyle =
            heat > 0.6
              ? `rgba(236, 72, 153, ${0.45 + heat * 0.5})`
              : `rgba(251, 191, 36, ${0.35 + heat * 0.5})`;
          ctx.lineWidth = 1.2 + heat * 2.4;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Sunlit dust motes floating lazily out of freshly ripped seams
    if (this.dust.length > 0) {
      ctx.save();
      ctx.fillStyle = '#FEF3C7';
      for (const m of this.dust) {
        ctx.globalAlpha = Math.max(0, Math.min(0.65, (m.life / m.maxLife) * 0.65));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Hot razor sparks
    if (this.flashes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const fl of this.flashes) {
        const g = ctx.createRadialGradient(fl.x, fl.y, 0.5, fl.x, fl.y, fl.radius);
        g.addColorStop(0, `rgba(255,255,255,${fl.life * 0.95})`);
        g.addColorStop(0.35, `rgba(236,72,153,${fl.life * 0.55})`);
        g.addColorStop(0.65, `rgba(34,211,238,${fl.life * 0.42})`);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3-layer chromatic energy blade trail
    if (this.slashTrail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < this.slashTrail.length; i++) {
        const p0 = this.slashTrail[i - 1];
        const p1 = this.slashTrail[i];
        const a = Math.max(0, Math.min(1, p1.life));
        ctx.strokeStyle = `rgba(34, 211, 238, ${a * 0.48})`;
        ctx.lineWidth = 6 + a * 7.5;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(236, 72, 153, ${a * 0.65})`;
        ctx.lineWidth = 2.8 + a * 3.8;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${a * 0.98})`;
        ctx.lineWidth = 1.2 + a * 2.2;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Interactive razor/grab cursor reticles & live pull force lines
    if (this.pointerX > -5000) {
      ctx.save();
      if (this.config.tool === 'slash') {
        const r = this.pointerDown ? 13 : 17;
        ctx.strokeStyle = this.pointerDown
          ? 'rgba(236, 72, 153, 0.95)'
          : 'rgba(103, 232, 249, 0.72)';
        ctx.lineWidth = this.pointerDown ? 2 : 1.4;
        ctx.beginPath();
        ctx.arc(this.pointerX, this.pointerY, r, 0, Math.PI * 2);
        ctx.stroke();

        if (this.pointerDown) {
          ctx.translate(this.pointerX, this.pointerY);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(3, 0);
          ctx.lineTo(0, 11);
          ctx.lineTo(-3, 0);
          ctx.closePath();
          ctx.fill();
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(0, -11);
          ctx.lineTo(3, 0);
          ctx.lineTo(0, 11);
          ctx.lineTo(-3, 0);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Grab / Pull mode force ring & elastic tension strands
        const tensionRatio = Math.min(1, this.maxGrabTension / 140);
        const col =
          tensionRatio > 0.65
            ? 'rgba(236, 72, 153, 0.92)'
            : tensionRatio > 0.35
            ? 'rgba(251, 191, 36, 0.88)'
            : 'rgba(34, 211, 238, 0.78)';
        ctx.strokeStyle = col;
        ctx.lineWidth = this.pointerDown ? 2.2 : 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(
          this.pointerX,
          this.pointerY,
          this.pointerDown ? 24 + tensionRatio * 12 : 34,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.setLineDash([]);

        if (this.pointerDown && this.grabIndices.length > 0) {
          ctx.lineWidth = 1.2 + tensionRatio * 1.4;
          for (let i = 0; i < this.grabIndices.length; i += 2) {
            const v = this.vertices[this.grabIndices[i].idx];
            if (!v) continue;
            ctx.strokeStyle = col;
            ctx.globalAlpha = 0.28 + tensionRatio * 0.52;
            ctx.beginPath();
            ctx.moveTo(this.pointerX, this.pointerY);
            ctx.lineTo(v.x, v.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    ctx.restore(); // end recoilShake transform
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clearImage();
  }
}
