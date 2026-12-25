import { FluidConfig } from '../types/liquid';
import { getSymmetryTransforms } from './symmetry';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
}

export class CanvasFallbackEngine {
  public readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: FluidConfig;
  private particles: Particle[] = [];
  private paused = false;
  private destroyed = false;
  private rafId: number | null = null;
  private hue = 270;
  private paletteIdx = 0;
  private autoTimer = 0;
  private holdPointers: Map<
    number,
    { x: number; y: number; duration: number; emitTimer: number; angle: number }
  > = new Map();
  private reboundPulses: Array<{
    x: number;
    y: number;
    life: number;
    maxLife: number;
    strength: number;
  }> = [];
  private uploadedImage: HTMLImageElement | null = null;
  private warpPoints: Array<{ x: number; y: number; strength: number; life: number; maxLife: number }> = [];
  private tearSegments: Array<{ x0: number; y0: number; x1: number; y1: number; w: number }> = [];
  private portalActive = false;
  private portalX = 0.5;
  private portalY = 0.5;
  private shockProgress = 0;
  private shockActive = false;

  constructor(canvas: HTMLCanvasElement, config: FluidConfig) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D Canvas unavailable');
    this.ctx = ctx;
    this.config = { ...config };
    this.resizeCanvas();
    this.clear();
    this.seedInitialArt();
    this.startLoop();
  }

  private nextColor(): string {
    if (this.config.rainbowCycle || this.config.mode === 'rainbow' || this.config.mode === 'holographic') {
      this.hue = (this.hue + 8) % 360;
      return `hsl(${this.hue}, 92%, 60%)`;
    }
    if (this.config.randomColors) {
      return `hsl(${Math.floor(Math.random() * 360)}, 88%, 58%)`;
    }
    if (this.config.palette.length > 0) {
      const c = this.config.palette[this.paletteIdx % this.config.palette.length];
      this.paletteIdx++;
      return c;
    }
    return this.config.primaryColor;
  }

  public resizeCanvas() {
    const parent = this.canvas.parentElement;
    const w = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const h = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.clear();
    }
  }

  public updateConfig(next: FluidConfig) {
    this.config = { ...next };
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setUploadedImage(img: HTMLImageElement) {
    this.uploadedImage = img;
    this.warpPoints = [];
    this.tearSegments = [];
  }

  public reapplyImage() {
    this.warpPoints = [];
    this.tearSegments = [];
    this.particles = [];
  }

  public healTears() {
    this.tearSegments = [];
  }

  public tearSegment(x0: number, y0: number, x1: number, y1: number, width = 0.042) {
    this.tearSegments.push({ x0, y0, x1, y1, w: width });
    if (this.tearSegments.length > 260) {
      this.tearSegments.splice(0, this.tearSegments.length - 260);
    }
    this.splatNormalized(x1, y1, (x1 - x0) * 1400, (y1 - y0) * 1400, undefined, 1.3);
  }

  public setPortal(active: boolean, x = 0.5, y = 0.5) {
    this.portalActive = active;
    this.portalX = x;
    this.portalY = y;
  }

  public movePortal(x: number, y: number) {
    this.portalX = x;
    this.portalY = y;
  }

  public triggerSupernova(x = this.portalX, y = this.portalY) {
    this.portalActive = false;
    this.shockActive = true;
    this.shockProgress = 0.01;
    this.triggerBurst(x, y, 2.1);
  }

  public clearUploadedImage() {
    this.uploadedImage = null;
    this.warpPoints = [];
    this.tearSegments = [];
    this.clear();
  }

  public clear() {
    this.particles = [];
    this.warpPoints = [];
    this.ctx.fillStyle = this.config.backgroundColor || '#08090D';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  public splatNormalized(x: number, y: number, dx: number, dy: number, _c?: unknown, radiusScale = 1) {
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const points = getSymmetryTransforms(x, y, dx, dy, this.config.symmetry, aspect);
    const perPoint = points.length > 2 ? 2 : 4;
    for (const pt of points) {
      for (let i = 0; i < perPoint; i++) {
        const spread = 0.012;
        this.particles.push({
          x: (pt.x + (Math.random() - 0.5) * spread) * this.canvas.width,
          y: (1 - pt.y + (Math.random() - 0.5) * spread) * this.canvas.height,
          vx: pt.dx * 0.008 * this.config.flowIntensity + (Math.random() - 0.5) * 1.4,
          vy: -pt.dy * 0.008 * this.config.flowIntensity + (Math.random() - 0.5) * 1.4,
          r: (18 + this.config.brushSize * 46) * radiusScale * (0.7 + Math.random() * 0.6),
          color: this.nextColor(),
          life: 0,
          maxLife: 45 + this.config.density * 75,
        });
      }
    }
    if (this.particles.length > 460) {
      this.particles.splice(0, this.particles.length - 460);
    }
  }

  public injectAudioPulse(bass: number, mid: number, _treble: number, beat: boolean) {
    if (this.paused) return;
    if (beat) {
      this.triggerBurst(0.28 + Math.random() * 0.44, 0.28 + Math.random() * 0.44, 0.9 + bass);
    } else if (mid > 0.25) {
      this.splatNormalized(
        0.5 + (Math.random() - 0.5) * 0.4,
        0.5 + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 700,
        (Math.random() - 0.5) * 700,
        undefined,
        0.85
      );
    }
  }

  public triggerBurst(x = 0.5, y = 0.5, intensity = 1) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      this.splatNormalized(x, y, Math.cos(a) * 650 * intensity, Math.sin(a) * 650 * intensity, undefined, 1.2);
    }
  }

  public triggerMegaSplash(x = 0.5, y = 0.5) {
    this.triggerBurst(x, y, 1.7);
  }

  public setHoldPoint(id: number, x: number, y: number) {
    this.holdPointers.set(id, {
      x: x * this.canvas.width,
      y: (1 - y) * this.canvas.height,
      duration: 0,
      emitTimer: 0,
      angle: Math.random() * Math.PI * 2,
    });
  }

  public updateHoldPoint(id: number, x: number, y: number) {
    const p = this.holdPointers.get(id);
    if (!p) return;
    p.x = x * this.canvas.width;
    p.y = (1 - y) * this.canvas.height;
  }

  public releaseHoldPoint(id: number) {
    const p = this.holdPointers.get(id);
    if (!p) return;
    this.holdPointers.delete(id);
    this.reboundPulses.push({
      x: p.x,
      y: p.y,
      life: 0,
      maxLife: 0.34,
      strength: 1.0 + Math.min(1.4, p.duration * 2.2),
    });
  }

  public triggerRipple(x: number, y: number) {
    this.triggerBurst(x, y, 0.9);
  }

  public seedInitialArt() {
    this.triggerBurst(0.35, 0.55, 0.95);
    this.triggerBurst(0.65, 0.45, 0.95);
  }

  public randomizeScene() {
    this.triggerBurst(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6, 1.25);
    this.triggerBurst(0.2 + Math.random() * 0.6, 0.2 + Math.random() * 0.6, 1.15);
  }

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      this.resizeCanvas();
      if (!this.paused) {
        this.autoTimer += 0.016;
        if (this.config.randomAutoPlay && this.autoTimer > 0.2) {
          this.autoTimer = 0;
          this.splatNormalized(
            0.2 + Math.random() * 0.6,
            0.2 + Math.random() * 0.6,
            (Math.random() - 0.5) * 600,
            (Math.random() - 0.5) * 600
          );
        }

        if (this.uploadedImage && this.config.imageMode !== 'cut') {
          this.ctx.fillStyle = this.config.backgroundColor || '#08090D';
          this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
          const iw = this.uploadedImage.naturalWidth || this.uploadedImage.width;
          const ih = this.uploadedImage.naturalHeight || this.uploadedImage.height;
          const imgAspect = iw / Math.max(1, ih);
          const cAspect = this.canvas.width / Math.max(1, this.canvas.height);
          let dw = this.canvas.width;
          let dh = this.canvas.height;
          let dx = 0;
          let dy = 0;
          if (this.config.imageFit === 'cover') {
            if (cAspect > imgAspect) {
              dh = dw / imgAspect;
              dy = (this.canvas.height - dh) / 2;
            } else {
              dw = dh * imgAspect;
              dx = (this.canvas.width - dw) / 2;
            }
          } else if (cAspect > imgAspect) {
            dw = dh * imgAspect;
            dx = (this.canvas.width - dw) / 2;
          } else {
            dh = dw / imgAspect;
            dy = (this.canvas.height - dh) / 2;
          }

          // Simple real-time ripple slice rendering on 2D fallback
          const strips = 32;
          const sh = ih / strips;
          const sdh = dh / strips;
          for (let s = 0; s < strips; s++) {
            const sy = dy + s * sdh;
            let offsetX = 0;
            this.holdPointers.forEach((hp) => {
              const dist = Math.abs(sy - hp.y);
              if (dist < 180) {
                offsetX += Math.sin(((sy - hp.y) / 180) * Math.PI) * 28 * this.config.liquifyStrength;
              }
            });
            for (const rp of this.reboundPulses) {
              const dist = Math.abs(sy - rp.y);
              const fade = 1 - rp.life / rp.maxLife;
              if (dist < 220) {
                offsetX -= Math.sin(((sy - rp.y) / 220) * Math.PI) * 18 * fade * this.config.liquifyStrength;
              }
            }
            this.ctx.drawImage(this.uploadedImage, 0, s * sh, iw, sh, dx + offsetX, sy, dw, sdh + 1);
          }

          // Render jagged dark/glowing rips over fallback 2D photo
          if (this.tearSegments.length > 0) {
            this.ctx.save();
            this.ctx.lineCap = 'round';
            for (const seg of this.tearSegments) {
              const px0 = seg.x0 * this.canvas.width;
              const py0 = (1 - seg.y0) * this.canvas.height;
              const px1 = seg.x1 * this.canvas.width;
              const py1 = (1 - seg.y1) * this.canvas.height;
              const rw = seg.w * Math.min(this.canvas.width, this.canvas.height);
              this.ctx.strokeStyle = 'rgba(255,255,255,0.75)';
              this.ctx.lineWidth = rw + 5;
              this.ctx.beginPath();
              this.ctx.moveTo(px0, py0);
              this.ctx.lineTo(px1, py1);
              this.ctx.stroke();

              this.ctx.strokeStyle = this.config.backgroundColor || '#08090D';
              this.ctx.lineWidth = rw;
              this.ctx.beginPath();
              this.ctx.moveTo(px0, py0);
              this.ctx.lineTo(px1, py1);
              this.ctx.stroke();
            }
            this.ctx.restore();
          }
        } else {
          const fadeAlpha = Math.max(0.015, (1 - this.config.density) * 0.14);
          this.ctx.fillStyle = this.config.backgroundColor || '#08090D';
          this.ctx.globalAlpha = fadeAlpha;
          this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
          this.ctx.globalAlpha = 1;
        }

        // Active hold squeeze & fast radial emission
        this.holdPointers.forEach((hp) => {
          hp.duration += 0.016;
          hp.emitTimer += 0.016;
          hp.angle += 0.14;
          const ramp = 1 + Math.min(1.8, hp.duration * 3.5);
          if (hp.emitTimer >= 0.04) {
            hp.emitTimer = 0;
            for (let j = 0; j < 4; j++) {
              const a = hp.angle + (j / 4) * Math.PI * 2;
              this.particles.push({
                x: hp.x + Math.cos(a) * 10,
                y: hp.y + Math.sin(a) * 10,
                vx: Math.cos(a) * 11.5 * ramp * this.config.splashIntensity,
                vy: Math.sin(a) * 11.5 * ramp * this.config.splashIntensity,
                r: (18 + this.config.brushSize * 38) * 0.95,
                color: this.nextColor(),
                life: 0,
                maxLife: 38 + this.config.density * 60,
              });
            }
            if (this.particles.length > 460) {
              this.particles.splice(0, this.particles.length - 460);
            }
          }
        });

        // Decay rebound pulses
        for (let ri = this.reboundPulses.length - 1; ri >= 0; ri--) {
          this.reboundPulses[ri].life += 0.016;
          if (this.reboundPulses[ri].life >= this.reboundPulses[ri].maxLife) {
            this.reboundPulses.splice(ri, 1);
          }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            this.particles.splice(i, 1);
            continue;
          }

          // Outward radial push from held pointers
          this.holdPointers.forEach((hp) => {
            const dx = p.x - hp.x;
            const dy = p.y - hp.y;
            const dist = Math.hypot(dx, dy) + 1;
            if (dist < 220) {
              const push = ((220 - dist) / 220) * 1.45 * this.config.splashIntensity;
              p.vx += (dx / dist) * push;
              p.vy += (dy / dist) * push;
            }
          });

          // Fast elastic inward recovery on release
          for (const rp of this.reboundPulses) {
            const dx = rp.x - p.x;
            const dy = rp.y - p.y;
            const dist = Math.hypot(dx, dy) + 1;
            if (dist < 280) {
              const fade = 1 - rp.life / rp.maxLife;
              const pull = ((280 - dist) / 280) * 1.9 * fade * rp.strength;
              p.vx += (dx / dist) * pull;
              p.vy += (dy / dist) * pull;
            }
          }

          const swirlFactor = this.config.swirl * 0.0025;
          p.vx += Math.sin(p.y * 0.01) * swirlFactor;
          p.vy += Math.cos(p.x * 0.01) * swirlFactor + this.config.gravity * 0.18;
          p.vx *= 0.985 - this.config.viscosity * 0.03;
          p.vy *= 0.985 - this.config.viscosity * 0.03;
          p.x += p.vx * this.config.flowSpeed;
          p.y += p.vy * this.config.flowSpeed;

          const alpha = (1 - p.life / p.maxLife) * Math.min(1, 0.35 + this.config.brushStrength * 0.35);
          const grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'transparent');
          this.ctx.globalAlpha = alpha * 0.65;
          this.ctx.globalCompositeOperation = this.config.mode === 'ink' ? 'source-over' : 'lighter';
          this.ctx.fillStyle = grad;
          this.ctx.beginPath();
          this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          this.ctx.fill();
        }
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.globalAlpha = 1;

        if (this.portalActive) {
          const px = this.portalX * this.canvas.width;
          const py = (1 - this.portalY) * this.canvas.height;
          const g = this.ctx.createRadialGradient(px, py, 12, px, py, 110);
          g.addColorStop(0, '#020206');
          g.addColorStop(0.45, '#020206');
          g.addColorStop(0.6, 'rgba(139,92,246,0.9)');
          g.addColorStop(0.75, 'rgba(6,182,212,0.55)');
          g.addColorStop(1, 'transparent');
          this.ctx.fillStyle = g;
          this.ctx.beginPath();
          this.ctx.arc(px, py, 110, 0, Math.PI * 2);
          this.ctx.fill();
        }
        if (this.shockActive) {
          this.shockProgress += 0.035;
          if (this.shockProgress >= 1) this.shockActive = false;
          else {
            const r = this.shockProgress * Math.max(this.canvas.width, this.canvas.height);
            this.ctx.strokeStyle = `rgba(103,232,249,${(1 - this.shockProgress) * 0.85})`;
            this.ctx.lineWidth = 8 * (1 - this.shockProgress);
            this.ctx.beginPath();
            this.ctx.arc(this.portalX * this.canvas.width, (1 - this.portalY) * this.canvas.height, r, 0, Math.PI * 2);
            this.ctx.stroke();
          }
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public exportDataUrl(format: 'png' | 'jpeg' = 'png', quality = 0.92): string {
    return this.canvas.toDataURL(`image/${format}`, quality);
  }

  public exportThumbnail(maxSize = 640): string {
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const w = aspect >= 1 ? maxSize : Math.round(maxSize * aspect);
    const h = aspect >= 1 ? Math.round(maxSize / aspect) : maxSize;
    const temp = document.createElement('canvas');
    temp.width = Math.max(1, w);
    temp.height = Math.max(1, h);
    const ctx = temp.getContext('2d')!;
    ctx.drawImage(this.canvas, 0, 0, temp.width, temp.height);
    return temp.toDataURL('image/jpeg', 0.86);
  }

  public destroy() {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
  }
}
