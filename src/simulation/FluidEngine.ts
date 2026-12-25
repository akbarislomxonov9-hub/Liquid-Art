import { FluidConfig, SimulationQuality, VisualMode } from '../types/liquid';
import {
  ADVECTION_FRAGMENT_SHADER,
  BASE_VERTEX_SHADER,
  CLEAR_FRAGMENT_SHADER,
  COPY_FRAGMENT_SHADER,
  CURL_FRAGMENT_SHADER,
  DISPLAY_FRAGMENT_SHADER,
  DIVERGENCE_FRAGMENT_SHADER,
  GRADIENT_SUBTRACT_FRAGMENT_SHADER,
  GRAVITY_FRAGMENT_SHADER,
  HOLD_PRESSURE_FRAGMENT_SHADER,
  PORTAL_FORCE_FRAGMENT_SHADER,
  PRESSURE_FRAGMENT_SHADER,
  SPLAT_FRAGMENT_SHADER,
  TEAR_STAMP_FRAGMENT_SHADER,
  VORTICITY_FRAGMENT_SHADER,
  WARP_UPDATE_FRAGMENT_SHADER,
} from './shaders';
import { getSymmetryTransforms } from './symmetry';

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

interface GLProgram {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  bind: () => void;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

const MODE_INDEX: Record<VisualMode, number> = {
  rainbow: 0,
  neon: 1,
  chrome: 2,
  ink: 3,
  holographic: 4,
  galaxy: 5,
  fire: 6,
  minimal: 7,
};

export function hexToRgbNormalized(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.55, g: 0.36, b: 0.96 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  const seg = Math.floor(h * 6) % 6;
  if (seg === 0) [r, g, b] = [c, x, 0];
  else if (seg === 1) [r, g, b] = [x, c, 0];
  else if (seg === 2) [r, g, b] = [0, c, x];
  else if (seg === 3) [r, g, b] = [0, x, c];
  else if (seg === 4) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: r + m, g: g + m, b: b + m };
}

export function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FluidEngine {
  public readonly canvas: HTMLCanvasElement;
  public readonly isSoftwareGl: boolean;
  private gl: WebGL2RenderingContext | WebGLRenderingContext;
  private isWebGL2 = false;
  private halfFloatTexType = 0;
  private supportLinearFiltering = false;
  private internalRGBA = 0;
  private internalRG = 0;
  private internalR = 0;
  private formatRGBA = 0;
  private formatRG = 0;
  private formatR = 0;

  private config: FluidConfig;
  private quality: SimulationQuality = 'auto';
  private paused = false;
  private destroyed = false;
  private rafId: number | null = null;
  private softwareTimeoutId: number | null = null;
  private lastTime = 0;
  private elapsedTime = 0;
  private rainbowHue = 0.72;
  private paletteIndex = 0;
  private autoSplatsTimer = 0;
  private frameCounter = 0;

  private quadBuffer: WebGLBuffer | null = null;
  private programs!: {
    clear: GLProgram;
    splat: GLProgram;
    gravity: GLProgram;
    holdPressure: GLProgram;
    advection: GLProgram;
    divergence: GLProgram;
    curl: GLProgram;
    vorticity: GLProgram;
    pressure: GLProgram;
    gradientSubtract: GLProgram;
    copy: GLProgram;
    warpUpdate: GLProgram;
    tearStamp: GLProgram;
    portalForce: GLProgram;
    display: GLProgram;
  };

  private dye!: DoubleFBO;
  private velocity!: DoubleFBO;
  private warp!: DoubleFBO;
  private tearMask!: DoubleFBO;
  private divergence!: FBO;
  private curl!: FBO;
  private pressure!: DoubleFBO;

  // Uploaded photo liquify state
  private uploadedImageTex: WebGLTexture | null = null;
  private uploadedImageSource: HTMLImageElement | null = null;
  private uploadedImageAspect = 1;
  private hasUploadedImage = false;
  private lastImageMode: 'elastic' | 'smear' | 'cut' = 'elastic';

  // Black hole gravity portal & supernova shockwave WOW state
  private portalActive = false;
  private portalX = 0.5;
  private portalY = 0.5;
  private portalStrength = 1.0;
  private shockActive = false;
  private shockX = 0.5;
  private shockY = 0.5;
  private shockProgress = 0;

  // Undo / redo snapshots stored as lightweight image bitmaps / dataURLs drawn via textured splat restore
  private undoStack: string[] = [];
  private redoStack: string[] = [];
  private readonly maxUndo = 12;

  private onContextLost?: () => void;
  private onContextRestored?: () => void;
  private onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  // Reusable pointer trail state
  private activeSplatQueue: Array<{
    x: number;
    y: number;
    dx: number;
    dy: number;
    color: RGB;
    radiusScale?: number;
  }> = [];

  // Press-and-hold squeeze pointers & fast elastic rebound recovery pulses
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

  constructor(
    canvas: HTMLCanvasElement,
    config: FluidConfig,
    options?: {
      quality?: SimulationQuality;
      onContextLost?: () => void;
      onContextRestored?: () => void;
      onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
      ambientSwirl?: boolean;
    }
  ) {
    this.canvas = canvas;
    this.config = { ...config };
    this.quality = options?.quality ?? 'auto';
    this.onContextLost = options?.onContextLost;
    this.onContextRestored = options?.onContextRestored;
    this.onHistoryChange = options?.onHistoryChange;
    this.isSoftwareGl = detectSoftwareWebGL();

    const gl = this.initGLContext();
    if (!gl) {
      throw new Error('WebGL unavailable');
    }
    this.gl = gl;

    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
      this.onContextLost?.();
    };
    this.boundContextRestored = () => {
      this.setupResources();
      this.seedInitialArt();
      this.startLoop();
      this.onContextRestored?.();
    };
    canvas.addEventListener('webglcontextlost', this.boundContextLost, false);
    canvas.addEventListener('webglcontextrestored', this.boundContextRestored, false);

    this.setupResources();
    if (options?.ambientSwirl !== false) {
      this.seedInitialArt();
    }
    this.lastTime = performance.now();
    this.startLoop();
  }

  private initGLContext(): WebGL2RenderingContext | WebGLRenderingContext | null {
    const params: WebGLContextAttributes = {
      alpha: false,
      depth: false,
      stencil: false,
      antialias: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    };
    let gl = this.canvas.getContext('webgl2', params) as WebGL2RenderingContext | null;
    this.isWebGL2 = Boolean(gl);
    if (!gl) {
      gl = (this.canvas.getContext('webgl', params) ||
        this.canvas.getContext('experimental-webgl', params)) as WebGL2RenderingContext | null;
    }
    if (!gl) return null;

    if (this.isWebGL2) {
      const gl2 = gl as WebGL2RenderingContext;
      gl2.getExtension('EXT_color_buffer_float');
      gl2.getExtension('EXT_color_buffer_half_float');
      const linearExt = gl2.getExtension('OES_texture_float_linear');
      this.supportLinearFiltering = Boolean(linearExt);
      this.halfFloatTexType = gl2.HALF_FLOAT;

      // Test RGBA16F renderability; fallback to RGBA8 if unavailable
      if (this.canRenderToFormat(gl2, gl2.RGBA16F, gl2.RGBA, gl2.HALF_FLOAT)) {
        this.internalRGBA = gl2.RGBA16F;
        this.internalRG = this.canRenderToFormat(gl2, gl2.RG16F, gl2.RG, gl2.HALF_FLOAT)
          ? gl2.RG16F
          : gl2.RGBA16F;
        this.internalR = this.canRenderToFormat(gl2, gl2.R16F, gl2.RED, gl2.HALF_FLOAT)
          ? gl2.R16F
          : gl2.RGBA16F;
        this.formatRGBA = gl2.RGBA;
        this.formatRG = this.internalRG === gl2.RG16F ? gl2.RG : gl2.RGBA;
        this.formatR = this.internalR === gl2.R16F ? gl2.RED : gl2.RGBA;
      } else {
        throw new Error('Float framebuffer not supported');
      }
    } else {
      const gl1 = gl as WebGLRenderingContext;
      const halfFloat = gl1.getExtension('OES_texture_half_float');
      const halfFloatLinear = gl1.getExtension('OES_texture_half_float_linear');
      if (halfFloat && this.canRenderToFormat(gl1, gl1.RGBA, gl1.RGBA, halfFloat.HALF_FLOAT_OES)) {
        this.halfFloatTexType = halfFloat.HALF_FLOAT_OES;
        this.supportLinearFiltering = Boolean(halfFloatLinear);
      } else {
        throw new Error('Half-float framebuffer not supported');
      }
      this.internalRGBA = gl1.RGBA;
      this.internalRG = gl1.RGBA;
      this.internalR = gl1.RGBA;
      this.formatRGBA = gl1.RGBA;
      this.formatRG = gl1.RGBA;
      this.formatR = gl1.RGBA;
    }

    return gl;
  }

  private canRenderToFormat(
    gl: WebGL2RenderingContext | WebGLRenderingContext,
    internalFormat: number,
    format: number,
    type: number
  ): boolean {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);
    return status === gl.FRAMEBUFFER_COMPLETE;
  }

  private compileShader(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Failed to create shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`Shader compile error: ${log}`);
    }
    return shader;
  }

  private createProgram(vs: WebGLShader, fragSource: string): GLProgram {
    const gl = this.gl;
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fragSource);
    const program = gl.createProgram();
    if (!program) throw new Error('Failed to create program');
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.bindAttribLocation(program, 0, 'aPosition');
    gl.linkProgram(program);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(`Program link error: ${log}`);
    }
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) {
        uniforms[info.name] = gl.getUniformLocation(program, info.name);
      }
    }
    return {
      program,
      uniforms,
      bind: () => gl.useProgram(program),
    };
  }

  private setupResources() {
    const gl = this.gl;
    const vs = this.compileShader(gl.VERTEX_SHADER, BASE_VERTEX_SHADER);
    this.programs = {
      clear: this.createProgram(vs, CLEAR_FRAGMENT_SHADER),
      splat: this.createProgram(vs, SPLAT_FRAGMENT_SHADER),
      gravity: this.createProgram(vs, GRAVITY_FRAGMENT_SHADER),
      holdPressure: this.createProgram(vs, HOLD_PRESSURE_FRAGMENT_SHADER),
      advection: this.createProgram(vs, ADVECTION_FRAGMENT_SHADER),
      divergence: this.createProgram(vs, DIVERGENCE_FRAGMENT_SHADER),
      curl: this.createProgram(vs, CURL_FRAGMENT_SHADER),
      vorticity: this.createProgram(vs, VORTICITY_FRAGMENT_SHADER),
      pressure: this.createProgram(vs, PRESSURE_FRAGMENT_SHADER),
      gradientSubtract: this.createProgram(vs, GRADIENT_SUBTRACT_FRAGMENT_SHADER),
      copy: this.createProgram(vs, COPY_FRAGMENT_SHADER),
      warpUpdate: this.createProgram(vs, WARP_UPDATE_FRAGMENT_SHADER),
      tearStamp: this.createProgram(vs, TEAR_STAMP_FRAGMENT_SHADER),
      portalForce: this.createProgram(vs, PORTAL_FORCE_FRAGMENT_SHADER),
      display: this.createProgram(vs, DISPLAY_FRAGMENT_SHADER),
    };
    gl.deleteShader(vs);

    // Fullscreen triangle-strip quad
    this.quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    this.resizeCanvas();
    this.initFramebuffers();
  }

  private getSimResolutions(): { simRes: number; dyeRes: number; pressureIters: number } {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    if (this.isSoftwareGl) {
      return { simRes: 64, dyeRes: 256, pressureIters: 6 };
    }
    if (this.quality === 'low' || (this.quality === 'auto' && isMobile)) {
      return { simRes: 96, dyeRes: 384, pressureIters: 10 };
    }
    if (this.quality === 'medium') {
      return { simRes: 128, dyeRes: 512, pressureIters: 14 };
    }
    return { simRes: 144, dyeRes: 768, pressureIters: 18 };
  }

  private getResolution(base: number): { width: number; height: number } {
    const w = Math.max(1, this.canvas.width);
    const h = Math.max(1, this.canvas.height);
    let aspect = w / h;
    if (aspect < 1) aspect = 1 / aspect;
    const min = Math.round(base);
    const max = Math.round(base * aspect);
    return w > h ? { width: max, height: min } : { width: min, height: max };
  }

  private createFBO(
    width: number,
    height: number,
    internalFormat: number,
    format: number,
    type: number,
    filter: number
  ): FBO {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, width, height, 0, format, type, null);

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    return {
      texture,
      fbo,
      width,
      height,
      texelSizeX: 1 / width,
      texelSizeY: 1 / height,
      attach(id: number) {
        gl.activeTexture(gl.TEXTURE0 + id);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        return id;
      },
    };
  }

  private createDoubleFBO(
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    filter: number
  ): DoubleFBO {
    let fbo1 = this.createFBO(w, h, internalFormat, format, type, filter);
    let fbo2 = this.createFBO(w, h, internalFormat, format, type, filter);
    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1;
      },
      set read(v: FBO) {
        fbo1 = v;
      },
      get write() {
        return fbo2;
      },
      set write(v: FBO) {
        fbo2 = v;
      },
      swap() {
        const temp = fbo1;
        fbo1 = fbo2;
        fbo2 = temp;
      },
    };
  }

  private deleteFBO(target?: FBO) {
    if (!target) return;
    this.gl.deleteFramebuffer(target.fbo);
    this.gl.deleteTexture(target.texture);
  }

  private initFramebuffers() {
    if (this.dye) {
      this.deleteFBO(this.dye.read);
      this.deleteFBO(this.dye.write);
    }
    if (this.velocity) {
      this.deleteFBO(this.velocity.read);
      this.deleteFBO(this.velocity.write);
    }
    if (this.warp) {
      this.deleteFBO(this.warp.read);
      this.deleteFBO(this.warp.write);
    }
    if (this.tearMask) {
      this.deleteFBO(this.tearMask.read);
      this.deleteFBO(this.tearMask.write);
    }
    if (this.divergence) this.deleteFBO(this.divergence);
    if (this.curl) this.deleteFBO(this.curl);
    if (this.pressure) {
      this.deleteFBO(this.pressure.read);
      this.deleteFBO(this.pressure.write);
    }

    const { simRes, dyeRes } = this.getSimResolutions();
    const simSize = this.getResolution(simRes);
    const dyeSize = this.getResolution(dyeRes);
    const filter = this.supportLinearFiltering ? this.gl.LINEAR : this.gl.NEAREST;

    this.dye = this.createDoubleFBO(
      dyeSize.width,
      dyeSize.height,
      this.internalRGBA,
      this.formatRGBA,
      this.halfFloatTexType,
      filter
    );
    this.velocity = this.createDoubleFBO(
      simSize.width,
      simSize.height,
      this.internalRG,
      this.formatRG,
      this.halfFloatTexType,
      filter
    );
    this.warp = this.createDoubleFBO(
      simSize.width,
      simSize.height,
      this.internalRG,
      this.formatRG,
      this.halfFloatTexType,
      filter
    );
    this.tearMask = this.createDoubleFBO(
      dyeSize.width,
      dyeSize.height,
      this.internalRGBA,
      this.formatRGBA,
      this.halfFloatTexType,
      filter
    );
    this.divergence = this.createFBO(
      simSize.width,
      simSize.height,
      this.internalR,
      this.formatR,
      this.halfFloatTexType,
      this.gl.NEAREST
    );
    this.curl = this.createFBO(
      simSize.width,
      simSize.height,
      this.internalR,
      this.formatR,
      this.halfFloatTexType,
      this.gl.NEAREST
    );
    this.pressure = this.createDoubleFBO(
      simSize.width,
      simSize.height,
      this.internalR,
      this.formatR,
      this.halfFloatTexType,
      this.gl.NEAREST
    );
  }

  public resizeCanvas(): boolean {
    const parent = this.canvas.parentElement;
    const width = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const height = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    const targetW = Math.floor(width * dpr);
    const targetH = Math.floor(height * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      return true;
    }
    return false;
  }

  private blit(target: FBO | null) {
    const gl = this.gl;
    if (!target) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    } else {
      gl.viewport(0, 0, target.width, target.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public updateConfig(next: FluidConfig) {
    const prevMode = this.config.imageMode;
    const prevFit = this.config.imageFit;
    this.config = { ...next };
    // Seamlessly switch between Elastic Warp and Dye Smear when image is loaded
    if (this.hasUploadedImage && this.uploadedImageSource) {
      if (prevMode !== next.imageMode) {
        this.lastImageMode = next.imageMode;
        if (next.imageMode === 'smear') {
          this.injectImageIntoDye(this.uploadedImageSource);
        } else if (next.imageMode === 'cut') {
          this.resetWarp();
          this.triggerBurst(0.5, 0.5, 1.3);
        } else {
          this.resetWarp();
        }
      } else if (next.imageMode === 'smear' && prevFit !== next.imageFit) {
        this.injectImageIntoDye(this.uploadedImageSource);
      }
    }
  }

  public setUploadedImage(img: HTMLImageElement) {
    const gl = this.gl;
    this.uploadedImageSource = img;
    this.uploadedImageAspect = Math.max(1, img.naturalWidth || img.width) / Math.max(1, img.naturalHeight || img.height);
    this.hasUploadedImage = true;
    this.lastImageMode = this.config.imageMode;

    if (this.uploadedImageTex) {
      gl.deleteTexture(this.uploadedImageTex);
      this.uploadedImageTex = null;
    }

    // Clamp huge photos to 2048px max dimension for smooth mobile & desktop GPU texture memory
    const maxDim = 2048;
    const natW = Math.max(1, img.naturalWidth || img.width);
    const natH = Math.max(1, img.naturalHeight || img.height);
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const drawCanvas = document.createElement('canvas');
    drawCanvas.width = Math.max(1, Math.round(natW * scale));
    drawCanvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = drawCanvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, drawCanvas.width, drawCanvas.height);

    const tex = gl.createTexture();
    if (tex) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawCanvas);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      this.uploadedImageTex = tex;
    }

    this.resetWarp();
    this.healTears();
    if (this.config.imageMode === 'smear') {
      this.injectImageIntoDye(img);
    } else if (this.config.imageMode === 'cut') {
      // Seed lush glowing fluid underneath so tearing reveals living art immediately
      this.triggerBurst(0.5, 0.5, 1.4);
    } else {
      // Clear painted dye so the uploaded photo appears crystal clear immediately
      this.clearDyeOnly();
    }
    this.renderDisplay();
  }

  public reapplyImage() {
    if (!this.hasUploadedImage || !this.uploadedImageSource) return;
    this.resetWarp();
    this.healTears();
    if (this.config.imageMode === 'smear') {
      this.injectImageIntoDye(this.uploadedImageSource);
    } else if (this.config.imageMode === 'cut') {
      this.triggerBurst(0.5, 0.5, 1.3);
    } else {
      this.clearDyeOnly();
    }
    this.renderDisplay();
  }

  public resetWarp() {
    const gl = this.gl;
    this.programs.clear.bind();
    gl.uniform1f(this.programs.clear.uniforms.value, 0.0);
    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.warp.read.attach(0));
    this.blit(this.warp.write);
    this.warp.swap();

    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.velocity.read.attach(0));
    this.blit(this.velocity.write);
    this.velocity.swap();
  }

  public healTears() {
    if (!this.tearMask) return;
    const gl = this.gl;
    this.programs.clear.bind();
    gl.uniform1f(this.programs.clear.uniforms.value, 0.0);
    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.tearMask.read.attach(0));
    this.blit(this.tearMask.write);
    this.tearMask.swap();
    // Clear both buffers cleanly so ping-pong never brings back old tears
    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.tearMask.read.attach(0));
    this.blit(this.tearMask.write);
    this.tearMask.swap();
    this.renderDisplay();
  }

  public tearSegment(x0: number, y0: number, x1: number, y1: number, width = 0.042) {
    if (!this.hasUploadedImage || !this.tearMask) return;
    const gl = this.gl;
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const starts = getSymmetryTransforms(x0, y0, 0, 0, this.config.symmetry, aspect);
    const ends = getSymmetryTransforms(x1, y1, 0, 0, this.config.symmetry, aspect);
    const dx = x1 - x0;
    const dy = y1 - y0;

    gl.disable(gl.BLEND);
    this.programs.tearStamp.bind();
    gl.uniform1f(this.programs.tearStamp.uniforms.uWidth, Math.max(0.015, Math.min(0.14, width)));
    gl.uniform1f(this.programs.tearStamp.uniforms.uAspectRatio, aspect);
    gl.uniform1f(this.programs.tearStamp.uniforms.uSeed, (this.elapsedTime * 1.7) % 100.0);

    for (let i = 0; i < starts.length; i++) {
      const s = starts[i];
      const e = ends[i] ?? s;
      gl.uniform1i(this.programs.tearStamp.uniforms.uTearMask, this.tearMask.read.attach(0));
      gl.uniform2f(this.programs.tearStamp.uniforms.uStart, s.x, s.y);
      gl.uniform2f(this.programs.tearStamp.uniforms.uEnd, e.x, e.y);
      this.blit(this.tearMask.write);
      this.tearMask.swap();
    }

    // Erupt glowing live liquid energy straight out of the freshly ripped seam!
    const perpX = -dy;
    const perpY = dx;
    const len = Math.hypot(perpX, perpY) || 1;
    const nx = (perpX / len) * 2200;
    const ny = (perpY / len) * 2200;
    const color = this.getNextColor();
    this.splatNormalized(x1, y1, nx, ny, color, 1.35);
    this.splatNormalized(x1, y1, -nx, -ny, this.getNextColor(), 1.35);
  }

  public setPortal(active: boolean, x = 0.5, y = 0.5, strength = 1.0) {
    this.portalActive = active;
    this.portalX = Math.max(0.05, Math.min(0.95, x));
    this.portalY = Math.max(0.05, Math.min(0.95, y));
    this.portalStrength = Math.max(0.4, Math.min(1.6, strength));
    if (active) {
      this.triggerRipple(this.portalX, this.portalY);
    }
  }

  public movePortal(x: number, y: number) {
    this.portalX = Math.max(0.05, Math.min(0.95, x));
    this.portalY = Math.max(0.05, Math.min(0.95, y));
  }

  public isPortalActive(): boolean {
    return this.portalActive;
  }

  public triggerSupernova(x = this.portalX, y = this.portalY) {
    this.shockActive = true;
    this.shockX = x;
    this.shockY = y;
    this.shockProgress = 0.001;
    this.portalActive = false;

    const waves = 18;
    const blast = 2600 * this.config.splashIntensity;
    for (let i = 0; i < waves; i++) {
      const a = (i / waves) * Math.PI * 2;
      this.splatNormalized(
        Math.max(0.01, Math.min(0.99, x + Math.cos(a) * 0.03)),
        Math.max(0.01, Math.min(0.99, y + Math.sin(a) * 0.03)),
        Math.cos(a) * blast,
        Math.sin(a) * blast,
        hslToRgb((i / waves + this.elapsedTime * 0.2) % 1, 0.95, 0.6),
        1.75
      );
    }
  }

  public hasActiveImage(): boolean {
    return this.hasUploadedImage && this.config.imageMode === 'elastic';
  }

  private clearDyeOnly() {
    const gl = this.gl;
    this.programs.clear.bind();
    gl.uniform1f(this.programs.clear.uniforms.value, 0.0);
    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.dye.read.attach(0));
    this.blit(this.dye.write);
    this.dye.swap();
  }

  private injectImageIntoDye(img: HTMLImageElement) {
    const gl = this.gl;
    const w = this.dye.width;
    const h = this.dye.height;
    const fitCanvas = document.createElement('canvas');
    fitCanvas.width = w;
    fitCanvas.height = h;
    const ctx = fitCanvas.getContext('2d')!;
    ctx.fillStyle = this.config.backgroundColor || '#08090D';
    ctx.fillRect(0, 0, w, h);

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    const imgAspect = imgW / Math.max(1, imgH);
    const canvasAspect = w / Math.max(1, h);

    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (this.config.imageFit === 'cover') {
      if (canvasAspect > imgAspect) {
        dh = w / imgAspect;
        dy = (h - dh) / 2;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) / 2;
      }
    } else {
      if (canvasAspect > imgAspect) {
        dw = h * imgAspect;
        dx = (w - dw) / 2;
      } else {
        dh = w / imgAspect;
        dy = (h - dh) / 2;
      }
    }
    ctx.drawImage(img, dx, dy, dw, dh);

    const tex = gl.createTexture();
    if (!tex) return;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fitCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);

    this.programs.copy.bind();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(this.programs.copy.uniforms.uTexture, 0);
    this.blit(this.dye.write);
    this.dye.swap();

    gl.deleteTexture(tex);
    this.resetWarp();
  }

  public clearUploadedImage() {
    this.hasUploadedImage = false;
    this.uploadedImageSource = null;
    if (this.uploadedImageTex) {
      this.gl.deleteTexture(this.uploadedImageTex);
      this.uploadedImageTex = null;
    }
    this.resetWarp();
    this.renderDisplay();
  }

  public setQuality(quality: SimulationQuality) {
    if (this.quality === quality) return;
    this.quality = quality;
    this.initFramebuffers();
    this.seedInitialArt();
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getNextColor(): RGB {
    if (this.config.rainbowCycle || this.config.mode === 'rainbow' || this.config.mode === 'holographic') {
      this.rainbowHue = (this.rainbowHue + 0.024) % 1;
      return hslToRgb(this.rainbowHue, 0.92, 0.58);
    }
    if (this.config.randomColors) {
      return hslToRgb(Math.random(), 0.88, 0.58);
    }
    if (this.config.palette.length > 0) {
      const hex = this.config.palette[this.paletteIndex % this.config.palette.length];
      this.paletteIndex = (this.paletteIndex + 1) % this.config.palette.length;
      return hexToRgbNormalized(hex);
    }
    return hexToRgbNormalized(this.config.primaryColor);
  }

  public splatNormalized(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color?: RGB,
    radiusScale = 1
  ) {
    const c = color ?? this.getNextColor();
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const points = getSymmetryTransforms(x, y, dx, dy, this.config.symmetry, aspect);
    for (const pt of points) {
      this.activeSplatQueue.push({
        x: Math.max(0.01, Math.min(0.99, pt.x)),
        y: Math.max(0.01, Math.min(0.99, pt.y)),
        dx: pt.dx,
        dy: pt.dy,
        color: c,
        radiusScale,
      });
    }
  }

  public injectAudioPulse(bass: number, mid: number, treble: number, beat: boolean) {
    if (this.paused) return;
    if (beat) {
      const rx = 0.28 + Math.random() * 0.44;
      const ry = 0.28 + Math.random() * 0.44;
      const strength = 0.95 + bass * 1.15;
      this.triggerBurst(rx, ry, strength);
    } else if (mid > 0.22) {
      const t = this.elapsedTime * (1.2 + treble * 1.6);
      const px = 0.5 + Math.cos(t * 1.3) * (0.18 + mid * 0.2);
      const py = 0.5 + Math.sin(t * 0.9) * (0.18 + mid * 0.2);
      const force = 620 + bass * 1450;
      this.splatNormalized(
        px,
        py,
        Math.cos(t * 2.4) * force,
        Math.sin(t * 2.1) * force,
        this.getNextColor(),
        0.78 + bass * 0.65
      );
    }
  }

  public setHoldPoint(id: number, x: number, y: number) {
    this.holdPointers.set(id, {
      x: Math.max(0.01, Math.min(0.99, x)),
      y: Math.max(0.01, Math.min(0.99, y)),
      duration: 0,
      emitTimer: 0,
      angle: Math.random() * Math.PI * 2,
    });
  }

  public updateHoldPoint(id: number, x: number, y: number) {
    const existing = this.holdPointers.get(id);
    if (!existing) return;
    existing.x = Math.max(0.01, Math.min(0.99, x));
    existing.y = Math.max(0.01, Math.min(0.99, y));
  }

  public releaseHoldPoint(id: number) {
    const existing = this.holdPointers.get(id);
    if (!existing) return;
    this.holdPointers.delete(id);

    // Trigger immediate fast elastic inward recovery pulse so colors snap back & refill every symmetric spot
    const heldStrength = 1.0 + Math.min(1.4, existing.duration * 2.4);
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const symRebounds = getSymmetryTransforms(
      existing.x,
      existing.y,
      0,
      0,
      this.config.symmetry,
      aspect
    );
    for (const sr of symRebounds) {
      this.reboundPulses.push({
        x: sr.x,
        y: sr.y,
        life: 0,
        maxLife: 0.36,
        strength: heldStrength,
      });
    }

    // Inject fast inward converging color filaments so recovery looks lush and immediate
    const spokes = this.config.symmetry === 'none' ? 8 : 4;
    const inwardForce = 1150 * this.config.splashIntensity * heldStrength;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const dist = 0.055;
      this.splatNormalized(
        existing.x + Math.cos(a) * dist,
        existing.y + Math.sin(a) * dist,
        -Math.cos(a) * inwardForce,
        -Math.sin(a) * inwardForce,
        this.getNextColor(),
        0.95
      );
    }
  }

  public triggerBurst(x = 0.5, y = 0.5, intensity = 1.0) {
    const spokes = this.config.symmetry === 'kaleido-6' || this.config.symmetry === 'kaleido-8' ? 4 : 10;
    const baseForce = 1280 * this.config.splashIntensity * intensity;
    for (let i = 0; i < spokes; i++) {
      const angle = (i / spokes) * Math.PI * 2 + (Math.random() - 0.5) * 0.28;
      const fx = Math.cos(angle) * baseForce * (0.78 + Math.random() * 0.45);
      const fy = Math.sin(angle) * baseForce * (0.78 + Math.random() * 0.45);
      this.splatNormalized(
        x + Math.cos(angle) * 0.014,
        y + Math.sin(angle) * 0.014,
        fx,
        fy,
        this.getNextColor(),
        1.15
      );
    }
  }

  public triggerMegaSplash(x = 0.5, y = 0.5) {
    const waves = 14;
    const baseForce = 1650 * this.config.splashIntensity;
    for (let i = 0; i < waves; i++) {
      const angle = (i / waves) * Math.PI * 2;
      this.splatNormalized(
        x + Math.cos(angle) * 0.025,
        y + Math.sin(angle) * 0.025,
        Math.cos(angle) * baseForce,
        Math.sin(angle) * baseForce,
        this.getNextColor(),
        1.65
      );
    }
  }

  public triggerRipple(x: number, y: number) {
    const count = 10;
    const force = 620 * this.config.splashIntensity;
    const color = this.getNextColor();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      this.splatNormalized(
        x + Math.cos(angle) * 0.032,
        y + Math.sin(angle) * 0.032,
        Math.cos(angle) * force,
        Math.sin(angle) * force,
        color,
        0.72
      );
    }
  }

  public seedInitialArt() {
    const colors =
      this.config.palette.length > 0
        ? this.config.palette.map(hexToRgbNormalized)
        : [hexToRgbNormalized('#8B5CF6'), hexToRgbNormalized('#06B6D4'), hexToRgbNormalized('#EC4899')];

    const seeds = [
      { x: 0.28, y: 0.54, dx: 760, dy: 240, c: colors[0] },
      { x: 0.72, y: 0.46, dx: -760, dy: -210, c: colors[1 % colors.length] },
      { x: 0.5, y: 0.26, dx: 180, dy: 680, c: colors[2 % colors.length] },
      { x: 0.52, y: 0.74, dx: -220, dy: -620, c: colors[3 % colors.length] },
    ];
    for (const s of seeds) {
      this.executeSplat(s.x, s.y, s.dx, s.dy, s.c, 1.5);
    }
    this.stepSimulation(0.016);
    this.renderDisplay();
  }

  public randomizeScene() {
    this.saveSnapshot();
    const count = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      const x = 0.16 + Math.random() * 0.68;
      const y = 0.16 + Math.random() * 0.68;
      const angle = Math.random() * Math.PI * 2;
      const mag = (500 + Math.random() * 900) * this.config.splashIntensity;
      this.splatNormalized(
        x,
        y,
        Math.cos(angle) * mag,
        Math.sin(angle) * mag,
        hslToRgb(Math.random(), 0.9, 0.58),
        1.1 + Math.random() * 0.8
      );
    }
  }

  public clear() {
    this.saveSnapshot();
    this.holdPointers.clear();
    this.reboundPulses = [];
    const gl = this.gl;
    this.programs.clear.bind();
    gl.uniform1f(this.programs.clear.uniforms.value, 0.0);

    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.dye.read.attach(0));
    this.blit(this.dye.write);
    this.dye.swap();

    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.velocity.read.attach(0));
    this.blit(this.velocity.write);
    this.velocity.swap();

    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.pressure.read.attach(0));
    this.blit(this.pressure.write);
    this.pressure.swap();

    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.warp.read.attach(0));
    this.blit(this.warp.write);
    this.warp.swap();

    this.renderDisplay();
  }

  public saveSnapshot() {
    try {
      const snap = this.captureDyeSnapshot();
      if (!snap) return;
      this.undoStack.push(snap);
      if (this.undoStack.length > this.maxUndo) {
        this.undoStack.shift();
      }
      this.redoStack = [];
      this.onHistoryChange?.(this.undoStack.length > 0, false);
    } catch {
      // Ignore snapshot failures on restricted devices
    }
  }

  public undo(): boolean {
    if (this.undoStack.length === 0) return false;
    const current = this.captureDyeSnapshot();
    if (current) this.redoStack.push(current);
    const prev = this.undoStack.pop()!;
    this.restoreDyeSnapshot(prev);
    this.onHistoryChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
    return true;
  }

  public redo(): boolean {
    if (this.redoStack.length === 0) return false;
    const current = this.captureDyeSnapshot();
    if (current) this.undoStack.push(current);
    const next = this.redoStack.pop()!;
    this.restoreDyeSnapshot(next);
    this.onHistoryChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
    return true;
  }

  private captureDyeSnapshot(): string | null {
    const gl = this.gl;
    // Render dye texture directly to canvas offscreen copy via copy shader
    const w = Math.min(256, this.dye.width);
    const h = Math.min(256, this.dye.height);
    const temp = document.createElement('canvas');
    temp.width = w;
    temp.height = h;
    const ctx = temp.getContext('2d');
    if (!ctx) return null;

    // Render raw dye onto the default framebuffer briefly, grab pixels, restore display
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.programs.copy.bind();
    gl.uniform1i(this.programs.copy.uniforms.uTexture, this.dye.read.attach(0));
    this.blit(null);
    ctx.drawImage(this.canvas, 0, 0, w, h);
    this.renderDisplay();
    return temp.toDataURL('image/png');
  }

  private restoreDyeSnapshot(dataUrl: string) {
    const img = new Image();
    img.onload = () => {
      if (this.destroyed) return;
      const gl = this.gl;
      const tex = gl.createTexture();
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);

      this.programs.copy.bind();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(this.programs.copy.uniforms.uTexture, 0);
      this.blit(this.dye.write);
      this.dye.swap();

      // Clear residual velocity so restored artwork settles smoothly
      this.programs.clear.bind();
      gl.uniform1f(this.programs.clear.uniforms.value, 0.0);
      gl.uniform1i(this.programs.clear.uniforms.uTexture, this.velocity.read.attach(0));
      this.blit(this.velocity.write);
      this.velocity.swap();

      gl.deleteTexture(tex);
      this.renderDisplay();
    };
    img.src = dataUrl;
  }

  private executeSplat(
    x: number,
    y: number,
    dx: number,
    dy: number,
    color: RGB,
    radiusScale = 1
  ) {
    const gl = this.gl;
    const baseRadius = 0.0005 + this.config.brushSize * 0.0052;
    const radius = baseRadius * radiusScale;
    const aspectRatio = this.canvas.width / Math.max(1, this.canvas.height);

    // Velocity splat
    this.programs.splat.bind();
    gl.uniform1i(this.programs.splat.uniforms.uTarget, this.velocity.read.attach(0));
    gl.uniform1f(this.programs.splat.uniforms.aspectRatio, aspectRatio);
    gl.uniform2f(this.programs.splat.uniforms.point, x, y);
    gl.uniform3f(
      this.programs.splat.uniforms.color,
      dx * this.config.flowIntensity,
      dy * this.config.flowIntensity,
      0.0
    );
    gl.uniform1f(this.programs.splat.uniforms.radius, radius);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // Dye splat
    const strength = 0.45 + this.config.brushStrength * 0.95;
    gl.uniform1i(this.programs.splat.uniforms.uTarget, this.dye.read.attach(0));
    gl.uniform3f(
      this.programs.splat.uniforms.color,
      color.r * strength,
      color.g * strength,
      color.b * strength
    );
    gl.uniform1f(this.programs.splat.uniforms.radius, radius * 1.15);
    this.blit(this.dye.write);
    this.dye.swap();
  }

  private stepSimulation(dt: number) {
    const gl = this.gl;
    const scaledDt = Math.min(dt, 0.033) * this.config.flowSpeed;
    const { pressureIters } = this.getSimResolutions();

    // Flush queued pointer splats
    while (this.activeSplatQueue.length > 0) {
      const s = this.activeSplatQueue.shift()!;
      this.executeSplat(s.x, s.y, s.dx, s.dy, s.color, s.radiusScale);
    }

    // Optional ambient random auto-play flow
    if (this.config.randomAutoPlay) {
      this.autoSplatsTimer += dt;
      if (this.autoSplatsTimer > 0.28) {
        this.autoSplatsTimer = 0;
        const t = this.elapsedTime * 0.85;
        const px = 0.5 + Math.cos(t * 1.13) * 0.28;
        const py = 0.5 + Math.sin(t * 0.77) * 0.26;
        const vx = Math.cos(t * 2.1) * 580;
        const vy = Math.sin(t * 1.7) * 580;
        this.executeSplat(px, py, vx, vy, this.getNextColor(), 1.15);
      }
    }

    // Active press-and-hold radial squeeze & rapid color ejection
    const aspectRatio = this.canvas.width / Math.max(1, this.canvas.height);
    const holdRadius = 0.014 + this.config.brushSize * 0.032;

    if (this.holdPointers.size > 0) {
      this.holdPointers.forEach((p) => {
        p.duration += dt;
        p.emitTimer += dt;
        p.angle += dt * 7.5;

        const squeezeRamp = 1.0 + Math.min(2.0, p.duration * 4.2);
        const radialOutForce = 2850 * this.config.splashIntensity * squeezeRamp;
        const swirlForce = 520 * (0.5 + this.config.swirl / 40);

        const symPoints = getSymmetryTransforms(
          p.x,
          p.y,
          0,
          0,
          this.config.symmetry,
          aspectRatio
        );
        this.programs.holdPressure.bind();
        gl.uniform1f(this.programs.holdPressure.uniforms.uAspectRatio, aspectRatio);
        gl.uniform1f(this.programs.holdPressure.uniforms.uRadius, holdRadius);
        gl.uniform1f(this.programs.holdPressure.uniforms.uForce, radialOutForce);
        gl.uniform1f(this.programs.holdPressure.uniforms.uSwirl, swirlForce);
        gl.uniform1f(this.programs.holdPressure.uniforms.uDt, scaledDt);
        for (const sp of symPoints) {
          gl.uniform1i(this.programs.holdPressure.uniforms.uVelocity, this.velocity.read.attach(0));
          gl.uniform2f(this.programs.holdPressure.uniforms.uPoint, sp.x, sp.y);
          this.blit(this.velocity.write);
          this.velocity.swap();
        }

        // Rapid continuous jetting of compressed colors outward from the cursor spot
        const emitInterval = 0.034;
        if (p.emitTimer >= emitInterval) {
          p.emitTimer = 0;
          const jets =
            this.config.symmetry === 'kaleido-6' || this.config.symmetry === 'kaleido-8' ? 2 : 4;
          const jetForce = 1550 * this.config.splashIntensity * squeezeRamp;
          for (let j = 0; j < jets; j++) {
            const a = p.angle + (j / jets) * Math.PI * 2;
            const rOff = 0.011;
            this.splatNormalized(
              Math.max(0.01, Math.min(0.99, p.x + Math.cos(a) * rOff)),
              Math.max(0.01, Math.min(0.99, p.y + Math.sin(a) * rOff)),
              Math.cos(a) * jetForce,
              Math.sin(a) * jetForce,
              this.getNextColor(),
              0.88 + Math.min(0.45, p.duration * 0.4)
            );
          }
        }
      });
    }

    // Fast elastic inward rebound / recovery pulses after releasing press
    for (let i = this.reboundPulses.length - 1; i >= 0; i--) {
      const pulse = this.reboundPulses[i];
      pulse.life += dt;
      if (pulse.life >= pulse.maxLife) {
        this.reboundPulses.splice(i, 1);
        continue;
      }
      const t = pulse.life / pulse.maxLife;
      // Sharp fast inward snap that smoothly settles to zero
      const envelope = Math.pow(1 - t, 1.8) * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5 + (1 - t) * 0.4);
      const inwardForce = -2650 * this.config.splashIntensity * pulse.strength * envelope;

      this.programs.holdPressure.bind();
      gl.uniform1i(this.programs.holdPressure.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform2f(this.programs.holdPressure.uniforms.uPoint, pulse.x, pulse.y);
      gl.uniform1f(this.programs.holdPressure.uniforms.uAspectRatio, aspectRatio);
      gl.uniform1f(this.programs.holdPressure.uniforms.uRadius, holdRadius * 2.2);
      gl.uniform1f(this.programs.holdPressure.uniforms.uForce, inwardForce);
      gl.uniform1f(this.programs.holdPressure.uniforms.uSwirl, 240 * (1 - t));
      gl.uniform1f(this.programs.holdPressure.uniforms.uDt, scaledDt);
      this.blit(this.velocity.write);
      this.velocity.swap();
    }

    // Active Black Hole Gravity Portal pulling & spiraling fluid/photo around singularity
    if (this.portalActive) {
      this.programs.portalForce.bind();
      gl.uniform1i(this.programs.portalForce.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform2f(this.programs.portalForce.uniforms.uPoint, this.portalX, this.portalY);
      gl.uniform1f(this.programs.portalForce.uniforms.uAspectRatio, aspectRatio);
      gl.uniform1f(this.programs.portalForce.uniforms.uRadius, 0.24 * this.portalStrength);
      gl.uniform1f(this.programs.portalForce.uniforms.uPull, 2100 * this.portalStrength);
      gl.uniform1f(this.programs.portalForce.uniforms.uSpin, 3400 * this.portalStrength);
      gl.uniform1f(this.programs.portalForce.uniforms.uDt, scaledDt);
      this.blit(this.velocity.write);
      this.velocity.swap();

      // Feed subtle glowing accretion plasma around the event horizon
      const a = this.elapsedTime * 5.2;
      const rOff = 0.095;
      this.executeSplat(
        Math.max(0.01, Math.min(0.99, this.portalX + (Math.cos(a) * rOff) / Math.max(0.5, aspectRatio))),
        Math.max(0.01, Math.min(0.99, this.portalY + Math.sin(a) * rOff)),
        -Math.sin(a) * 1450,
        Math.cos(a) * 1450,
        this.getNextColor(),
        0.92
      );
    }

    // Advance supernova shockwave ring
    if (this.shockActive) {
      this.shockProgress += dt * 1.15;
      if (this.shockProgress >= 1.0) {
        this.shockActive = false;
        this.shockProgress = 0;
      }
    }

    gl.disable(gl.BLEND);

    // 1. Gravity / buoyancy pass
    if (Math.abs(this.config.gravity) > 0.005) {
      this.programs.gravity.bind();
      gl.uniform1i(this.programs.gravity.uniforms.uVelocity, this.velocity.read.attach(0));
      gl.uniform1i(this.programs.gravity.uniforms.uDye, this.dye.read.attach(1));
      gl.uniform1f(this.programs.gravity.uniforms.gravity, this.config.gravity);
      gl.uniform1f(this.programs.gravity.uniforms.dt, scaledDt);
      this.blit(this.velocity.write);
      this.velocity.swap();
    }

    // 2. Curl
    this.programs.curl.bind();
    gl.uniform2f(
      this.programs.curl.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.curl.uniforms.uVelocity, this.velocity.read.attach(0));
    this.blit(this.curl);

    // 3. Vorticity confinement (Swirl)
    this.programs.vorticity.bind();
    gl.uniform2f(
      this.programs.vorticity.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.vorticity.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.programs.vorticity.uniforms.uCurl, this.curl.attach(1));
    gl.uniform1f(this.programs.vorticity.uniforms.curl, this.config.swirl);
    gl.uniform1f(this.programs.vorticity.uniforms.dt, scaledDt);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 4. Divergence
    this.programs.divergence.bind();
    gl.uniform2f(
      this.programs.divergence.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.divergence.uniforms.uVelocity, this.velocity.read.attach(0));
    this.blit(this.divergence);

    // 5. Pressure warm-start clear
    this.programs.clear.bind();
    gl.uniform1i(this.programs.clear.uniforms.uTexture, this.pressure.read.attach(0));
    gl.uniform1f(this.programs.clear.uniforms.value, 0.8);
    this.blit(this.pressure.write);
    this.pressure.swap();

    // 6. Jacobi pressure iterations
    this.programs.pressure.bind();
    gl.uniform2f(
      this.programs.pressure.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.pressure.uniforms.uDivergence, this.divergence.attach(0));
    for (let i = 0; i < pressureIters; i++) {
      gl.uniform1i(this.programs.pressure.uniforms.uPressure, this.pressure.read.attach(1));
      this.blit(this.pressure.write);
      this.pressure.swap();
    }

    // 7. Gradient subtract
    this.programs.gradientSubtract.bind();
    gl.uniform2f(
      this.programs.gradientSubtract.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.gradientSubtract.uniforms.uPressure, this.pressure.read.attach(0));
    gl.uniform1i(this.programs.gradientSubtract.uniforms.uVelocity, this.velocity.read.attach(1));
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 8. Advect velocity (viscosity controls velocity dissipation)
    const velDissipation = 0.08 + this.config.viscosity * 1.9;
    this.programs.advection.bind();
    gl.uniform2f(
      this.programs.advection.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.advection.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.programs.advection.uniforms.uSource, this.velocity.read.attach(0));
    gl.uniform1f(this.programs.advection.uniforms.dt, scaledDt);
    gl.uniform1f(this.programs.advection.uniforms.dissipation, velDissipation);
    gl.uniform1f(this.programs.advection.uniforms.diffusion, this.config.viscosity * 0.25);
    this.blit(this.velocity.write);
    this.velocity.swap();

    // 9. Advect dye (density controls persistence, diffusion controls feathering)
    const dyeDissipation = Math.max(0.02, (1.0 - this.config.density) * 1.65);
    this.programs.advection.bind();
    gl.uniform2f(
      this.programs.advection.uniforms.texelSize,
      this.velocity.texelSizeX,
      this.velocity.texelSizeY
    );
    gl.uniform1i(this.programs.advection.uniforms.uVelocity, this.velocity.read.attach(0));
    gl.uniform1i(this.programs.advection.uniforms.uSource, this.dye.read.attach(1));
    gl.uniform1f(this.programs.advection.uniforms.dt, scaledDt);
    gl.uniform1f(this.programs.advection.uniforms.dissipation, dyeDissipation);
    gl.uniform1f(this.programs.advection.uniforms.diffusion, this.config.diffusion);
    this.blit(this.dye.write);
    this.dye.swap();

    // 10. Update crisp liquid UV warp field when an uploaded image is in Elastic Warp mode
    if (this.hasUploadedImage && this.config.imageMode === 'elastic') {
      this.programs.warpUpdate.bind();
      gl.uniform2f(
        this.programs.warpUpdate.uniforms.texelSize,
        this.velocity.texelSizeX,
        this.velocity.texelSizeY
      );
      gl.uniform1i(this.programs.warpUpdate.uniforms.uWarp, this.warp.read.attach(0));
      gl.uniform1i(this.programs.warpUpdate.uniforms.uVelocity, this.velocity.read.attach(1));
      gl.uniform1f(this.programs.warpUpdate.uniforms.dt, scaledDt);
      gl.uniform1f(this.programs.warpUpdate.uniforms.strength, this.config.liquifyStrength);
      gl.uniform1f(this.programs.warpUpdate.uniforms.recovery, this.config.imageRecovery);
      this.blit(this.warp.write);
      this.warp.swap();
    }
  }

  public renderDisplay() {
    const gl = this.gl;
    const bg = hexToRgbNormalized(this.config.backgroundColor);

    this.programs.display.bind();
    gl.uniform2f(
      this.programs.display.uniforms.texelSize,
      1 / Math.max(1, this.canvas.width),
      1 / Math.max(1, this.canvas.height)
    );
    gl.uniform1i(this.programs.display.uniforms.uTexture, this.dye.read.attach(0));
    gl.uniform1i(this.programs.display.uniforms.uVelocity, this.velocity.read.attach(1));

    const elasticActive =
      this.hasUploadedImage && this.uploadedImageTex !== null && this.config.imageMode === 'elastic';
    gl.uniform1i(this.programs.display.uniforms.uHasImage, elasticActive ? 1 : 0);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, elasticActive ? this.uploadedImageTex : this.dye.read.texture);
    gl.uniform1i(this.programs.display.uniforms.uImage, 2);
    gl.uniform1i(this.programs.display.uniforms.uWarp, this.warp.read.attach(3));
    gl.uniform1i(this.programs.display.uniforms.uTearMask, this.tearMask.read.attach(4));
    gl.uniform1i(this.programs.display.uniforms.uImageFit, this.config.imageFit === 'contain' ? 1 : 0);
    gl.uniform1f(
      this.programs.display.uniforms.uCanvasAspect,
      this.canvas.width / Math.max(1, this.canvas.height)
    );
    gl.uniform1f(this.programs.display.uniforms.uImageAspect, this.uploadedImageAspect);
    gl.uniform1f(this.programs.display.uniforms.uImageDyeMix, this.config.imageDyeMix);
    gl.uniform1f(this.programs.display.uniforms.uImageChroma, this.config.imageChroma);

    gl.uniform1i(this.programs.display.uniforms.uPortalActive, this.portalActive ? 1 : 0);
    gl.uniform2f(this.programs.display.uniforms.uPortalPos, this.portalX, this.portalY);
    gl.uniform1f(this.programs.display.uniforms.uPortalStrength, this.portalStrength);
    gl.uniform1i(this.programs.display.uniforms.uShockActive, this.shockActive ? 1 : 0);
    gl.uniform2f(this.programs.display.uniforms.uShockPos, this.shockX, this.shockY);
    gl.uniform1f(this.programs.display.uniforms.uShockProgress, this.shockProgress);

    gl.uniform1i(this.programs.display.uniforms.uMode, MODE_INDEX[this.config.mode] ?? 0);
    gl.uniform3f(this.programs.display.uniforms.uBgColor, bg.r, bg.g, bg.b);
    gl.uniform1f(this.programs.display.uniforms.uGlow, this.config.glowIntensity);
    gl.uniform1f(this.programs.display.uniforms.uBlur, this.config.blur);
    gl.uniform1f(this.programs.display.uniforms.uContrast, this.config.contrast);
    gl.uniform1f(this.programs.display.uniforms.uBrightness, this.config.brightness);
    gl.uniform1f(this.programs.display.uniforms.uTime, this.elapsedTime);
    this.blit(null);
  }

  private scheduleNext(tickFn: () => void) {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.softwareTimeoutId = window.setTimeout(() => {
        if (!this.destroyed) {
          this.rafId = requestAnimationFrame(tickFn);
        }
      }, 65);
    } else {
      this.rafId = requestAnimationFrame(tickFn);
    }
  }

  private startLoop() {
    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.resizeCanvas()) {
        this.initFramebuffers();
        if (this.hasUploadedImage) {
          this.reapplyImage();
        } else {
          this.seedInitialArt();
        }
      }

      if (!this.paused) {
        this.elapsedTime += dt;
        this.stepSimulation(dt);
      }
      this.renderDisplay();
      this.frameCounter++;
      this.scheduleNext(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.softwareTimeoutId !== null) {
      clearTimeout(this.softwareTimeoutId);
      this.softwareTimeoutId = null;
    }
  }

  public getExportCanvas(format: 'png' | 'jpeg' = 'png'): HTMLCanvasElement {
    this.renderDisplay();
    const out = document.createElement('canvas');
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    const ctx = out.getContext('2d')!;
    if (format === 'jpeg') {
      ctx.fillStyle = this.config.backgroundColor || '#08090D';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(this.canvas, 0, 0);
    return out;
  }

  public exportDataUrl(format: 'png' | 'jpeg' = 'png', quality = 0.92): string {
    return this.getExportCanvas(format).toDataURL(`image/${format}`, quality);
  }

  public exportThumbnail(maxSize = 640): string {
    this.renderDisplay();
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const w = aspect >= 1 ? maxSize : Math.round(maxSize * aspect);
    const h = aspect >= 1 ? Math.round(maxSize / aspect) : maxSize;
    const temp = document.createElement('canvas');
    temp.width = Math.max(1, w);
    temp.height = Math.max(1, h);
    const ctx = temp.getContext('2d')!;
    ctx.fillStyle = this.config.backgroundColor || '#08090D';
    ctx.fillRect(0, 0, temp.width, temp.height);
    ctx.drawImage(this.canvas, 0, 0, temp.width, temp.height);
    return temp.toDataURL('image/jpeg', 0.86);
  }

  public destroy() {
    this.destroyed = true;
    this.stopLoop();
    this.canvas.removeEventListener('webglcontextlost', this.boundContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.boundContextRestored);
    try {
      const gl = this.gl;
      this.deleteFBO(this.dye?.read);
      this.deleteFBO(this.dye?.write);
      this.deleteFBO(this.velocity?.read);
      this.deleteFBO(this.velocity?.write);
      this.deleteFBO(this.warp?.read);
      this.deleteFBO(this.warp?.write);
      this.deleteFBO(this.tearMask?.read);
      this.deleteFBO(this.tearMask?.write);
      this.deleteFBO(this.divergence);
      this.deleteFBO(this.curl);
      this.deleteFBO(this.pressure?.read);
      this.deleteFBO(this.pressure?.write);
      if (this.uploadedImageTex) gl.deleteTexture(this.uploadedImageTex);
      if (this.quadBuffer) gl.deleteBuffer(this.quadBuffer);
      if (this.programs) {
        Object.values(this.programs).forEach((p) => gl.deleteProgram(p.program));
      }
    } catch {
      // Safe cleanup on lost context
    }
  }
}
