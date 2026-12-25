import {
  ArrowDownToLine,
  Cookie,
  Copy,
  Download,
  Film,
  Fish,
  Hand,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Orbit,
  Pause,
  Play,
  Redo2,
  RefreshCw,
  Save,
  Scissors,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Video,
  Volume2,
  VolumeX,
  Waypoints,
  Zap,
} from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AquariumLayer, AquariumLayerHandle } from '../components/AquariumLayer';
import { ControlPanel, ControlTabId } from '../components/ControlPanel';
import { FluidCanvas, FluidCanvasHandle } from '../components/FluidCanvas';
import { HangingTearLayer, HangingTearLayerHandle } from '../components/HangingTearLayer';
import { DEFAULT_FLUID_CONFIG, MODE_CONFIGS } from '../config/presets';
import { Translations } from '../i18n/translations';
import { DEFAULT_AQUARIUM_CONFIG } from '../simulation/AquariumEngine';
import { DEFAULT_CUT_HANG_CONFIG } from '../simulation/HangingTearEngine';
import { SYMMETRY_MODE_LIST } from '../simulation/symmetry';
import {
  AppSettings,
  AquariumConfig,
  CutHangConfig,
  FluidConfig,
  FluidPreset,
  VisualMode,
} from '../types/liquid';
import { audioEngine } from '../utils/audioEngine';
import { encodeAnimatedGif } from '../utils/gifEncoder';
import { MicReactiveEngine } from '../utils/micReactive';
import { buildShareUrl } from '../utils/recipeShare';

interface PlaygroundPageProps {
  config: FluidConfig;
  settings: AppSettings;
  presets: FluidPreset[];
  t: Translations;
  onConfigChange: (next: FluidConfig) => void;
  onToggleSound: () => void;
  onSavePreset: (name: string, cfg: FluidConfig) => void;
  onDeletePreset: (id: string) => void;
  onSaveArtwork: (dataUrl: string, title: string, mode: VisualMode, palette: string[], cfg: FluidConfig) => void;
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function PlaygroundPage({
  config,
  settings,
  presets,
  t,
  onConfigChange,
  onToggleSound,
  onSavePreset,
  onDeletePreset,
  onSaveArtwork,
}: PlaygroundPageProps) {
  const canvasRef = useRef<FluidCanvasHandle | null>(null);
  const hangingRef = useRef<HangingTearLayerHandle | null>(null);
  const aquariumRef = useRef<AquariumLayerHandle | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const dragDepthRef = useRef(0);
  const micRef = useRef<MicReactiveEngine | null>(null);
  const micRafRef = useRef<number | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  const [panelOpen, setPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );
  const [panelTab, setPanelTab] = useState<ControlTabId>('mode');
  const [paused, setPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [gifProgress, setGifProgress] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [hasImage, setHasImage] = useState(false);
  const [uploadedImgEl, setUploadedImgEl] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [tearMode, setTearMode] = useState(false);
  const [portalActive, setPortalActive] = useState(false);
  const [cutConfig, setCutConfig] = useState<CutHangConfig>({ ...DEFAULT_CUT_HANG_CONFIG });
  const [aquariumConfig, setAquariumConfig] = useState<AquariumConfig>({
    ...DEFAULT_AQUARIUM_CONFIG,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current);
        imageUrlRef.current = null;
      }
      if (micRafRef.current !== null) cancelAnimationFrame(micRafRef.current);
      micRef.current?.stop();
      if (recordTimerRef.current !== null) window.clearInterval(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore stop errors during unmount
        }
      }
    };
  }, []);

  const stopMicReactive = useCallback(() => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    micRef.current?.stop();
    micRef.current = null;
    setMicActive(false);
  }, []);

  const toggleMicReactive = useCallback(async () => {
    if (micActive) {
      stopMicReactive();
      return;
    }
    try {
      const engine = new MicReactiveEngine();
      await engine.start();
      micRef.current = engine;
      setMicActive(true);
      showToast(t.playground.actions.micOnToast);

      let frameThrottle = 0;
      const poll = () => {
        if (!micRef.current?.isActive()) return;
        const sample = micRef.current.sample();
        if (sample) {
          frameThrottle += 1;
          if (sample.beat || frameThrottle % 3 === 0) {
            canvasRef.current?.injectAudioPulse(
              sample.bass,
              sample.mid,
              sample.treble,
              sample.beat
            );
          }
        }
        micRafRef.current = requestAnimationFrame(poll);
      };
      micRafRef.current = requestAnimationFrame(poll);
    } catch {
      stopMicReactive();
      showToast(t.playground.actions.micErrorToast);
    }
  }, [micActive, showToast, stopMicReactive, t]);

  const stopVideoRecording = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    setIsRecording(false);
  }, []);

  const startVideoRecording = useCallback(() => {
    setExportOpen(false);
    if (isRecording) {
      stopVideoRecording();
      return;
    }
    const canvas = canvasRef.current?.getCanvas();
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      showToast(t.playground.actions.videoUnsupportedToast);
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mimeTypes = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
        'video/mp4',
      ];
      const supportedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime, videoBitsPerSecond: 4_000_000 })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'video/webm';
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunksRef.current, { type: mime });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          triggerDownload(url, `liquid-art-${config.mode}-${Date.now()}.${ext}`);
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          showToast(t.playground.actions.videoDoneToast);
        }
        recordedChunksRef.current = [];
        recorderRef.current = null;
        setRecordSeconds(0);
      };

      recorderRef.current = recorder;
      recorder.start(200);
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      showToast(t.playground.actions.videoUnsupportedToast);
    }
  }, [config.mode, isRecording, showToast, stopVideoRecording, t]);

  const handleCycleSymmetry = useCallback(() => {
    audioEngine.playUiTick();
    const idx = SYMMETRY_MODE_LIST.indexOf(config.symmetry);
    const next = SYMMETRY_MODE_LIST[(idx + 1) % SYMMETRY_MODE_LIST.length];
    onConfigChange({ ...config, symmetry: next });
    showToast(`${t.playground.brush.symmetry}: ${t.playground.brush.symmetryModes[next]}`);
  }, [config, onConfigChange, showToast, t]);

  const handleShareLink = useCallback(async () => {
    setExportOpen(false);
    const url = buildShareUrl(config);
    try {
      window.history.replaceState(null, '', url.slice(window.location.origin.length));
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(t.playground.actions.shareCopiedToast);
      } else {
        showToast(t.playground.actions.copyFailToast);
      }
    } catch {
      showToast(t.playground.actions.copyFailToast);
    }
  }, [config, showToast, t]);

  const loadImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        showToast(t.playground.image.invalidFileToast);
        return;
      }
      const nextUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        if (imageUrlRef.current) {
          URL.revokeObjectURL(imageUrlRef.current);
        }
        imageUrlRef.current = nextUrl;
        const nextConfig: FluidConfig = { ...config, imageMode: 'elastic' };
        onConfigChange(nextConfig);
        setUploadedImgEl(img);
        setCutConfig((curr) => ({ ...curr, tool: 'slash' }));
        setTearMode(false);
        window.setTimeout(() => {
          canvasRef.current?.setUploadedImage(img);
        }, 20);
        setHasImage(true);
        setImageName(file.name);
        setImagePreviewUrl(nextUrl);
        setPanelTab('image');
        setPanelOpen(true);
        showToast(t.playground.image.uploadedToast);
      };
      img.onerror = () => {
        URL.revokeObjectURL(nextUrl);
        showToast(t.playground.image.invalidFileToast);
      };
      img.src = nextUrl;
    },
    [config, onConfigChange, showToast, t]
  );

  const handleUploadImageClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        loadImageFile(file);
      }
      // Reset input so re-selecting the same filename still triggers onChange
      e.target.value = '';
    },
    [loadImageFile]
  );

  const handleResetImage = useCallback(() => {
    canvasRef.current?.reapplyImage();
    hangingRef.current?.resetPhoto();
  }, []);

  const handleHealTears = useCallback(() => {
    canvasRef.current?.healTears();
    hangingRef.current?.resetPhoto();
    showToast(t.playground.image.healedToast);
  }, [showToast, t]);

  const handleToggleAquarium = useCallback(() => {
    audioEngine.playUiTick();
    setAquariumConfig((prev) => {
      const next = !prev.enabled;
      if (next) {
        setPanelTab('aquarium');
        setPanelOpen(true);
        showToast(t.playground.aquarium.enabledToast);
      }
      return { ...prev, enabled: next };
    });
  }, [showToast, t]);

  const handlePatchAquarium = useCallback((patch: Partial<AquariumConfig>) => {
    setAquariumConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePatchCut = useCallback((patch: Partial<CutHangConfig>) => {
    setCutConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleTogglePortal = useCallback(() => {
    audioEngine.playUiTick();
    setPortalActive((prev) => {
      const next = !prev;
      canvasRef.current?.setPortal(next, 0.5, 0.5, 1.0);
      if (next) showToast(t.playground.actions.portalOnToast);
      return next;
    });
  }, [showToast, t]);

  const handleSupernova = useCallback(() => {
    canvasRef.current?.triggerSupernova();
    setPortalActive(false);
    showToast(t.playground.actions.supernovaToast);
  }, [showToast, t]);

  const handleRemoveImage = useCallback(() => {
    canvasRef.current?.clearUploadedImage();
    if (imageUrlRef.current) {
      URL.revokeObjectURL(imageUrlRef.current);
      imageUrlRef.current = null;
    }
    setUploadedImgEl(null);
    setHasImage(false);
    setTearMode(false);
    setImageName(null);
    setImagePreviewUrl(null);
    showToast(t.playground.image.removedToast);
  }, [showToast, t]);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDraggingFile(true);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      if (!e.dataTransfer.types.includes('Files')) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        loadImageFile(file);
      }
    },
    [loadImageFile]
  );

  const patchConfig = useCallback(
    (patch: Partial<FluidConfig>) => {
      onConfigChange({ ...config, ...patch });
    },
    [config, onConfigChange]
  );

  const selectMode = useCallback(
    (mode: VisualMode) => {
      audioEngine.playUiTick();
      const next: FluidConfig = { ...config, ...MODE_CONFIGS[mode].overrides };
      onConfigChange(next);
      window.setTimeout(() => canvasRef.current?.burst(0.5, 0.5), 40);
    },
    [config, onConfigChange]
  );

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await (rootRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable in restricted iframes
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'c' && !e.ctrlKey && !e.metaKey) {
        canvasRef.current?.clear();
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        canvasRef.current?.randomize();
      } else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey) {
        setPanelOpen((v) => !v);
      } else if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey) {
        handleTogglePortal();
      } else if (e.key.toLowerCase() === 'x' && !e.ctrlKey && !e.metaKey) {
        handleSupernova();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        canvasRef.current?.undo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        canvasRef.current?.redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSupernova, handleTogglePortal, toggleFullscreen]);

  const captureCompositedCanvas = useCallback((): HTMLCanvasElement | null => {
    const base = canvasRef.current?.captureFrameCanvas();
    if (!base) return null;
    const hangingCanvas = hasImage && config.imageMode === 'cut' ? hangingRef.current?.getCanvas() : null;
    const aquaCanvas = aquariumConfig.enabled ? aquariumRef.current?.getCanvas() : null;
    if (!hangingCanvas && !aquaCanvas) return base;

    const out = document.createElement('canvas');
    out.width = base.width;
    out.height = base.height;
    const ctx = out.getContext('2d');
    if (!ctx) return base;
    ctx.drawImage(base, 0, 0, out.width, out.height);
    if (hangingCanvas) ctx.drawImage(hangingCanvas, 0, 0, out.width, out.height);
    if (aquaCanvas) ctx.drawImage(aquaCanvas, 0, 0, out.width, out.height);
    return out;
  }, [aquariumConfig.enabled, config.imageMode, hasImage]);

  const handleDownloadPng = () => {
    const comp = captureCompositedCanvas();
    const url = comp ? comp.toDataURL('image/png') : canvasRef.current?.exportDataUrl('png');
    if (url) triggerDownload(url, `liquid-art-${config.mode}-${Date.now()}.png`);
    setExportOpen(false);
  };

  const handleDownloadJpg = () => {
    const comp = captureCompositedCanvas();
    const url = comp
      ? comp.toDataURL('image/jpeg', 0.92)
      : canvasRef.current?.exportDataUrl('jpeg', 0.92);
    if (url) triggerDownload(url, `liquid-art-${config.mode}-${Date.now()}.jpg`);
    setExportOpen(false);
  };

  const handleExportGif = async () => {
    if (gifProgress !== null) return;
    setExportOpen(false);
    setGifProgress(0.05);
    try {
      // Inject gentle live burst if idle so GIF captures flowing movement
      canvasRef.current?.randomize();
      const blob = await encodeAnimatedGif(
        () => captureCompositedCanvas() || document.createElement('canvas'),
        {
          width: 340,
          frames: 16,
          delayMs: 95,
          onProgress: (ratio) => setGifProgress(ratio),
        }
      );
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `liquid-art-${config.mode}-${Date.now()}.gif`);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast(t.playground.actions.gifDoneToast);
    } catch {
      showToast(t.playground.actions.copyFailToast);
    } finally {
      setGifProgress(null);
    }
  };

  const handleCopyImage = async () => {
    setExportOpen(false);
    try {
      const srcCanvas = captureCompositedCanvas();
      if (!srcCanvas || typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        showToast(t.playground.actions.copyFailToast);
        return;
      }
      const blob = await new Promise<Blob | null>((resolve) => srcCanvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('No blob');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast(t.playground.actions.copiedToast);
    } catch {
      showToast(t.playground.actions.copyFailToast);
    }
  };

  const handleSaveToGallery = () => {
    setExportOpen(false);
    const comp = captureCompositedCanvas();
    let thumb = '';
    if (comp) {
      const maxSize = 640;
      const scale = Math.min(1, maxSize / Math.max(comp.width, comp.height));
      const small = document.createElement('canvas');
      small.width = Math.max(1, Math.round(comp.width * scale));
      small.height = Math.max(1, Math.round(comp.height * scale));
      const sctx = small.getContext('2d');
      if (sctx) {
        sctx.drawImage(comp, 0, 0, small.width, small.height);
        thumb = small.toDataURL('image/jpeg', 0.86);
      }
    } else {
      thumb = canvasRef.current?.exportThumbnail(640) || '';
    }
    if (!thumb) return;
    const title = `${t.modes[config.mode].name} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    onSaveArtwork(thumb, title, config.mode, config.palette, config);
    showToast(t.playground.actions.savedToast);
  };

  return (
    <div
      ref={rootRef}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative h-screen w-full overflow-hidden bg-[#08090D]"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Real-time Fullscreen WebGL Fluid Simulation */}
      <FluidCanvas
        ref={canvasRef}
        config={config}
        quality={settings.quality}
        paused={paused}
        interactive
        ambientSwirl
        hasImage={hasImage}
        tearMode={tearMode}
        portalActive={portalActive}
        onHistoryChange={(u, r) => {
          setCanUndo(u);
          setCanRedo(r);
        }}
        onEngineModeChange={setIsFallback}
        onTearModeAutoActivate={() => {
          setTearMode(true);
          showToast(t.playground.image.tearActivatedToast);
        }}
        onSupernovaTriggered={() => {
          setPortalActive(false);
          showToast(t.playground.actions.supernovaToast);
        }}
      />

      {/* Realistic Verlet Cut, Tear, Detach & Hanging Photo Layer */}
      <HangingTearLayer
        ref={hangingRef}
        active={hasImage && config.imageMode === 'cut'}
        image={uploadedImgEl}
        config={cutConfig}
        fitMode={config.imageFit}
        paused={paused}
        onRipple={(nx, ny, dx, dy, sc) => canvasRef.current?.splatRipple(nx, ny, dx, dy, sc)}
      />

      {/* Living Aquarium & Pond Ecosystem (fish flee from cursor + insects + plants) */}
      <AquariumLayer
        ref={aquariumRef}
        config={aquariumConfig}
        paused={paused}
        onRipple={(nx, ny, dx, dy, sc) => canvasRef.current?.splatRipple(nx, ny, dx, dy, sc)}
      />

      {/* Subtle Gesture Hint (Top-Left beneath header) */}
      <div className="pointer-events-none fixed top-20 left-4 z-20 flex flex-col gap-1">
        <span className="text-xs text-white/55 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          {t.playground.gestureHint}
        </span>
        {isFallback && (
          <span className="text-[11px] text-amber-300/90">
            {t.playground.actions.fallbackNotice}
          </span>
        )}
      </div>

      {/* Drag-and-drop overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#08090D]/80 p-6">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#06B6D4] bg-[#0B0D14]/94 px-10 py-8 text-center shadow-2xl">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B5CF6]/40 to-[#06B6D4]/40 text-white">
              <ImagePlus size={24} />
            </span>
            <span className="font-display text-base font-semibold text-white">
              {t.playground.image.dropHint}
            </span>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {(toast || gifProgress !== null) && (
        <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 z-40 rounded-full border border-white/15 bg-[#0C0E16]/94 px-4 py-2 text-xs font-medium text-white shadow-xl whitespace-nowrap">
          {gifProgress !== null
            ? `${t.playground.actions.encodingGif} ${Math.round(gifProgress * 100)}%`
            : toast}
        </div>
      )}

      {/* Floating Bottom Action Toolbar */}
      <div className="fixed bottom-4 left-4 right-4 sm:right-auto z-20 flex flex-wrap items-center gap-1.5 rounded-2xl border border-white/12 bg-[#0B0D14]/90 p-1.5 text-white shadow-2xl">
        <button
          type="button"
          onClick={() => canvasRef.current?.undo()}
          disabled={!canUndo}
          title={t.playground.actions.undo}
          aria-label={t.playground.actions.undo}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          onClick={() => canvasRef.current?.redo()}
          disabled={!canRedo}
          title={t.playground.actions.redo}
          aria-label={t.playground.actions.redo}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
        >
          <Redo2 size={16} />
        </button>

        <span className="h-5 w-px bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          title={paused ? t.playground.actions.resume : t.playground.actions.pause}
          aria-label={paused ? t.playground.actions.resume : t.playground.actions.pause}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-white/85 hover:bg-white/10 cursor-pointer transition-colors"
        >
          {paused ? <Play size={15} /> : <Pause size={15} />}
          <span className="hidden md:inline">
            {paused ? t.playground.actions.resume : t.playground.actions.pause}
          </span>
        </button>

        <button
          type="button"
          onClick={() => canvasRef.current?.burst(0.5, 0.5)}
          title={t.playground.actions.burst}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-white/85 hover:bg-white/10 cursor-pointer transition-colors"
        >
          <Sparkles size={15} />
          <span className="hidden md:inline">{t.playground.actions.burst}</span>
        </button>

        <button
          type="button"
          onClick={() => canvasRef.current?.randomize()}
          title={t.playground.actions.randomize}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-white/85 hover:bg-white/10 cursor-pointer transition-colors"
        >
          <Shuffle size={15} />
          <span className="hidden md:inline">{t.playground.actions.randomize}</span>
        </button>

        <button
          type="button"
          onClick={handleCycleSymmetry}
          title={`${t.playground.brush.symmetry}: ${t.playground.brush.symmetryModes[config.symmetry]}`}
          aria-label={t.playground.brush.symmetry}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
            config.symmetry !== 'none'
              ? 'bg-[#8B5CF6]/25 text-[#C4B5FD] border border-[#8B5CF6]/45 hover:bg-[#8B5CF6]/35'
              : 'text-white/85 hover:bg-white/10 border border-transparent'
          }`}
        >
          <Waypoints size={15} />
          <span className="hidden md:inline">
            {config.symmetry === 'none'
              ? t.playground.actions.symmetryLabel
              : t.playground.brush.symmetryModes[config.symmetry]}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleMicReactive}
          title={t.playground.actions.micReactive}
          aria-label={t.playground.actions.micReactive}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
            micActive
              ? 'bg-[#EC4899]/25 text-[#F9A8D4] border border-[#EC4899]/45 hover:bg-[#EC4899]/35'
              : 'text-white/85 hover:bg-white/10 border border-transparent'
          }`}
        >
          {micActive ? <Mic size={15} /> : <MicOff size={15} />}
          <span className="hidden md:inline">{t.playground.actions.micReactive}</span>
        </button>

        <button
          type="button"
          onClick={handleTogglePortal}
          title={`${t.playground.actions.portal} (G)`}
          aria-label={t.playground.actions.portal}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
            portalActive
              ? 'bg-gradient-to-r from-[#8B5CF6]/40 to-[#F97316]/35 text-white border border-amber-300/45'
              : 'text-white/85 hover:bg-white/10 border border-transparent'
          }`}
        >
          <Orbit size={15} />
          <span className="hidden md:inline">{t.playground.actions.portal}</span>
        </button>

        {portalActive && (
          <button
            type="button"
            onClick={handleSupernova}
            title={`${t.playground.actions.supernova} (X)`}
            aria-label={t.playground.actions.supernova}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F97316] to-[#EC4899] px-2.5 text-xs font-semibold text-white cursor-pointer hover:opacity-92 transition-opacity"
          >
            <Zap size={14} />
            <span className="hidden md:inline">{t.playground.actions.supernova}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleUploadImageClick}
          title={t.playground.image.upload}
          aria-label={t.playground.image.upload}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
            hasImage
              ? 'bg-[#06B6D4]/20 text-[#67E8F9] border border-[#06B6D4]/35 hover:bg-[#06B6D4]/30'
              : 'text-white/85 hover:bg-white/10 border border-transparent'
          }`}
        >
          <ImagePlus size={15} />
          <span className="hidden md:inline">{t.playground.actions.uploadImage}</span>
        </button>

        {hasImage && (
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiTick();
              const enteringCut = config.imageMode !== 'cut';
              patchConfig({ imageMode: enteringCut ? 'cut' : 'elastic' });
              setTearMode(false);
              if (enteringCut) {
                setCutConfig((curr) => ({ ...curr, tool: 'slash' }));
                showToast(t.playground.image.cutUploadedToast);
              }
            }}
            title={t.playground.image.cut}
            aria-label={t.playground.image.cut}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
              config.imageMode === 'cut'
                ? 'bg-gradient-to-r from-[#EC4899]/40 to-[#8B5CF6]/35 text-white border border-pink-400/55'
                : 'text-white/85 hover:bg-white/10 border border-transparent'
            }`}
          >
            <Scissors size={14} />
            <span className="hidden md:inline">{t.playground.image.cut}</span>
          </button>
        )}

        {hasImage && config.imageMode === 'cut' && (
          <>
            <button
              type="button"
              onClick={() =>
                handlePatchCut({ tool: cutConfig.tool === 'slash' ? 'grab' : 'slash' })
              }
              title={
                cutConfig.tool === 'slash'
                  ? t.playground.image.cutToolSlash
                  : t.playground.image.cutToolGrab
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                cutConfig.tool === 'slash'
                  ? 'bg-[#EC4899]/30 text-white border border-pink-400/50'
                  : 'bg-[#06B6D4]/25 text-white border border-cyan-400/45'
              }`}
            >
              {cutConfig.tool === 'slash' ? <Scissors size={14} /> : <Hand size={14} />}
              <span className="hidden md:inline">
                {cutConfig.tool === 'slash'
                  ? t.playground.image.cutToolSlash
                  : t.playground.image.cutToolGrab}
              </span>
            </button>
            <button
              type="button"
              onClick={() => hangingRef.current?.shredRibbons()}
              title={t.playground.image.shredRibbons}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-pink-200 hover:bg-pink-500/20 border border-pink-400/30 cursor-pointer transition-colors"
            >
              <Sparkles size={14} />
              <span className="hidden md:inline">{t.playground.image.shredRibbons}</span>
            </button>
            <button
              type="button"
              onClick={() => hangingRef.current?.dropCutLoose()}
              title={t.playground.image.dropLoose}
              className="inline-flex h-9 items-center justify-center rounded-xl px-2 text-xs font-medium text-amber-200 hover:bg-amber-400/20 border border-amber-300/25 cursor-pointer transition-colors"
            >
              <ArrowDownToLine size={14} />
            </button>
            <button
              type="button"
              onClick={() => hangingRef.current?.resetPhoto()}
              title={t.playground.image.rehang}
              className="inline-flex h-9 items-center justify-center rounded-xl px-2 text-xs font-medium text-cyan-200 hover:bg-cyan-400/20 border border-cyan-300/25 cursor-pointer transition-colors"
            >
              <RefreshCw size={14} />
            </button>
          </>
        )}

        {hasImage && config.imageMode === 'elastic' && (
          <button
            type="button"
            onClick={() => setTearMode((v) => !v)}
            title={t.playground.image.tearMode}
            aria-label={t.playground.image.tearMode}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
              tearMode
                ? 'bg-[#EC4899]/30 text-white border border-pink-400/50'
                : 'text-white/85 hover:bg-white/10 border border-transparent'
            }`}
          >
            <Scissors size={14} />
            <span className="hidden md:inline">{t.playground.image.tearMode}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleToggleAquarium}
          title={t.playground.actions.aquarium}
          aria-label={t.playground.actions.aquarium}
          className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium cursor-pointer transition-colors ${
            aquariumConfig.enabled
              ? 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/45 hover:bg-emerald-500/35'
              : 'text-white/85 hover:bg-white/10 border border-transparent'
          }`}
        >
          <Fish size={15} />
          <span className="hidden md:inline">{t.playground.actions.aquarium}</span>
        </button>

        {aquariumConfig.enabled && (
          <button
            type="button"
            onClick={() => aquariumRef.current?.dropFood()}
            title={t.playground.aquarium.dropFood}
            aria-label={t.playground.aquarium.dropFood}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300/30 bg-amber-400/15 px-2.5 text-xs font-medium text-amber-100 hover:bg-amber-400/25 cursor-pointer transition-colors"
          >
            <Cookie size={14} />
            <span className="hidden lg:inline">{t.playground.aquarium.dropFood}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => canvasRef.current?.clear()}
          title={t.playground.actions.clear}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-rose-300 cursor-pointer transition-colors"
        >
          <Trash2 size={15} />
        </button>

        <span className="h-5 w-px bg-white/10 mx-0.5" aria-hidden="true" />

        {/* Export Menu */}
        <div className="relative">
          {isRecording ? (
            <button
              type="button"
              onClick={stopVideoRecording}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white cursor-pointer hover:bg-rose-500 transition-colors whitespace-nowrap"
            >
              <Square size={12} className="fill-current" />
              <span className="font-mono tabular-nums">
                {t.playground.actions.recordingLabel} {Math.floor(recordSeconds / 60)}:
                {String(recordSeconds % 60).padStart(2, '0')}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-3 text-xs font-semibold text-white cursor-pointer hover:opacity-92 transition-opacity whitespace-nowrap"
            >
              <Download size={14} />
              <span>{t.playground.actions.export}</span>
            </button>
          )}

          {exportOpen && !isRecording && (
            <div className="absolute bottom-12 left-0 w-56 rounded-xl border border-white/15 bg-[#0C0E16]/96 p-1.5 shadow-2xl">
              <button
                type="button"
                onClick={handleSaveToGallery}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <Save size={14} className="text-[#06B6D4]" />
                {t.playground.actions.saveToGallery}
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <ImageIcon size={14} className="text-[#8B5CF6]" />
                {t.playground.actions.downloadPng}
              </button>
              <button
                type="button"
                onClick={handleDownloadJpg}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <ImageIcon size={14} className="text-[#EC4899]" />
                {t.playground.actions.downloadJpg}
              </button>
              <button
                type="button"
                onClick={startVideoRecording}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <Video size={14} className="text-rose-400" />
                {t.playground.actions.recordVideo}
              </button>
              <button
                type="button"
                onClick={handleExportGif}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <Film size={14} className="text-[#F97316]" />
                {t.playground.actions.exportGif}
              </button>
              <button
                type="button"
                onClick={handleCopyImage}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left"
              >
                <Copy size={14} className="text-white/70" />
                {t.playground.actions.copyImage}
              </button>
              <button
                type="button"
                onClick={handleShareLink}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-white hover:bg-white/10 cursor-pointer text-left border-t border-white/10 mt-1 pt-2"
              >
                <Link2 size={14} className="text-[#38BDF8]" />
                {t.playground.actions.shareLink}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          title={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
          aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          {settings.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? t.playground.actions.exitFullscreen : t.playground.actions.fullscreen}
          aria-label={isFullscreen ? t.playground.actions.exitFullscreen : t.playground.actions.fullscreen}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>

        {!panelOpen && (
          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/16 cursor-pointer transition-colors"
          >
            <SlidersHorizontal size={14} />
            <span>{t.playground.showControls}</span>
          </button>
        )}
      </div>

      {/* Subtle shortcut line on large desktop */}
      <div className="pointer-events-none fixed bottom-4 right-5 z-10 hidden xl:block text-[11px] text-white/40 font-mono">
        {t.playground.shortcuts}
      </div>

      {/* Collapsible Floating Control Panel */}
      <ControlPanel
        config={config}
        presets={presets}
        t={t}
        open={panelOpen}
        activeTab={panelTab}
        onTabChange={setPanelTab}
        hasImage={hasImage}
        imageName={imageName}
        imagePreviewUrl={imagePreviewUrl}
        tearMode={tearMode}
        onToggleTearMode={() => setTearMode((v) => !v)}
        onHealTears={handleHealTears}
        onUploadImageClick={handleUploadImageClick}
        onResetImage={handleResetImage}
        onRemoveImage={handleRemoveImage}
        cutConfig={cutConfig}
        onCutConfigChange={handlePatchCut}
        onShredRibbons={() => hangingRef.current?.shredRibbons()}
        onDropCutLoose={() => hangingRef.current?.dropCutLoose()}
        aquariumConfig={aquariumConfig}
        onAquariumChange={handlePatchAquarium}
        onDropFood={() => aquariumRef.current?.dropFood()}
        onScatterAquarium={() => aquariumRef.current?.scatterAll()}
        onClose={() => setPanelOpen(false)}
        onChange={patchConfig}
        onSelectMode={selectMode}
        onResetConfig={() => {
          onConfigChange({ ...DEFAULT_FLUID_CONFIG });
          if (hasImage) {
            window.setTimeout(() => canvasRef.current?.reapplyImage(), 20);
          } else {
            canvasRef.current?.randomize();
          }
        }}
        onSavePreset={(name) => {
          onSavePreset(name, config);
          showToast(t.playground.presets.saved);
        }}
        onLoadPreset={(preset) => {
          onConfigChange({ ...preset.config });
          canvasRef.current?.burst(0.5, 0.5);
        }}
        onDeletePreset={onDeletePreset}
      />
    </div>
  );
}
