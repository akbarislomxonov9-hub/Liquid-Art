import {
  ArrowDownToLine,
  Bookmark,
  Brush,
  Cookie,
  Droplets,
  Fish,
  Hand,
  ImagePlus,
  Palette,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  Waves,
  X,
} from 'lucide-react';
import React, { useState } from 'react';
import { COLOR_PALETTES, MODE_CONFIGS, VISUAL_MODE_LIST } from '../config/presets';
import { Translations } from '../i18n/translations';
import { SYMMETRY_MODE_LIST } from '../simulation/symmetry';
import {
  AquariumConfig,
  CutHangConfig,
  CutPinStyle,
  FluidConfig,
  FluidPreset,
  VisualMode,
} from '../types/liquid';

export type ControlTabId =
  | 'mode'
  | 'color'
  | 'brush'
  | 'fluid'
  | 'visual'
  | 'image'
  | 'aquarium'
  | 'presets';

interface ControlPanelProps {
  config: FluidConfig;
  presets: FluidPreset[];
  t: Translations;
  open: boolean;
  activeTab?: ControlTabId;
  onTabChange?: (tab: ControlTabId) => void;
  hasImage?: boolean;
  imageName?: string | null;
  imagePreviewUrl?: string | null;
  tearMode?: boolean;
  onToggleTearMode?: () => void;
  onHealTears?: () => void;
  onUploadImageClick?: () => void;
  onResetImage?: () => void;
  onRemoveImage?: () => void;
  cutConfig?: CutHangConfig;
  onCutConfigChange?: (patch: Partial<CutHangConfig>) => void;
  onShredRibbons?: () => void;
  onDropCutLoose?: () => void;
  aquariumConfig?: AquariumConfig;
  onAquariumChange?: (patch: Partial<AquariumConfig>) => void;
  onDropFood?: () => void;
  onScatterAquarium?: () => void;
  onClose: () => void;
  onChange: (patch: Partial<FluidConfig>) => void;
  onSelectMode: (mode: VisualMode) => void;
  onResetConfig: () => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: FluidPreset) => void;
  onDeletePreset: (id: string) => void;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}

function SliderRow({ label, value, min, max, step, onChange, format }: SliderRowProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/75">{label}</span>
        <span className="font-mono tabular-nums text-white">
          {format ? format(value) : value.toFixed(2)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="liquid-slider"
      />
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

function ToggleRow({ label, checked, onChange }: ToggleRowProps) {
  return (
    <label className="flex items-center justify-between py-1 text-xs cursor-pointer select-none">
      <span className="text-white/75">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
          checked
            ? 'bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4]'
            : 'bg-white/15 border border-white/15'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-150 ${
            checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </button>
    </label>
  );
}

export function ControlPanel({
  config,
  presets,
  t,
  open,
  activeTab,
  onTabChange,
  hasImage = false,
  imageName = null,
  imagePreviewUrl = null,
  tearMode = false,
  onToggleTearMode,
  onHealTears,
  onUploadImageClick,
  onResetImage,
  onRemoveImage,
  cutConfig,
  onCutConfigChange,
  onShredRibbons,
  onDropCutLoose,
  aquariumConfig,
  onAquariumChange,
  onDropFood,
  onScatterAquarium,
  onClose,
  onChange,
  onSelectMode,
  onResetConfig,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}: ControlPanelProps) {
  const [internalTab, setInternalTab] = useState<ControlTabId>('mode');
  const [hexDraft, setHexDraft] = useState(config.primaryColor);
  const [presetName, setPresetName] = useState('');

  const tab = activeTab ?? internalTab;
  const setTab = (next: ControlTabId) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  if (!open) return null;

  const tabs: Array<{ id: ControlTabId; icon: React.ReactNode; label: string }> = [
    { id: 'mode', icon: <Sparkles size={14} />, label: t.playground.tabs.mode },
    { id: 'color', icon: <Palette size={14} />, label: t.playground.tabs.color },
    { id: 'brush', icon: <Brush size={14} />, label: t.playground.tabs.brush },
    { id: 'fluid', icon: <Droplets size={14} />, label: t.playground.tabs.fluid },
    { id: 'visual', icon: <Sliders size={14} />, label: t.playground.tabs.visual },
    { id: 'image', icon: <ImagePlus size={14} />, label: t.playground.tabs.image },
    { id: 'aquarium', icon: <Fish size={14} />, label: t.playground.tabs.aquarium },
    { id: 'presets', icon: <Bookmark size={14} />, label: t.playground.tabs.presets },
  ];

  const applyHex = (val: string) => {
    setHexDraft(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      onChange({
        primaryColor: val,
        palette: [val, config.secondaryColor, ...config.palette.slice(2)],
        rainbowCycle: false,
      });
    }
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
  };

  const builtInPresets = presets.filter((p) => p.isBuiltIn);
  const customPresets = presets.filter((p) => !p.isBuiltIn);

  return (
    <aside
      aria-label={t.playground.controls}
      className="fixed z-30 bottom-0 inset-x-0 max-h-[56vh] rounded-t-2xl border-t border-white/12 bg-[#0B0D14]/94 text-white shadow-2xl sm:bottom-auto sm:left-auto sm:top-20 sm:right-4 sm:w-[320px] sm:max-h-[calc(100vh-148px)] sm:rounded-2xl sm:border flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="font-display text-sm font-semibold tracking-wide text-white">
          {t.playground.controls}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onResetConfig}
            title={t.playground.actions.reset}
            aria-label={t.playground.actions.reset}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.playground.hideControls}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Category tabs — spacious 4x2 grid so EN / UZ / RU labels stay legible */}
      <div className="grid grid-cols-4 gap-1 border-b border-white/10 bg-white/[0.02] p-1.5">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 px-1 text-[10px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'bg-gradient-to-br from-[#8B5CF6]/35 to-[#06B6D4]/25 text-white border border-white/15'
                  : 'text-white/55 hover:bg-white/6 hover:text-white/90 border border-transparent'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full">{item.label}</span>
              {item.id === 'image' && hasImage && (
                <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-[#06B6D4]" aria-hidden="true" />
              )}
              {item.id === 'aquarium' && aquariumConfig?.enabled && (
                <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="liquid-scroll flex-1 overflow-y-auto p-4 space-y-4">
        {tab === 'mode' && (
          <div className="grid grid-cols-2 gap-2">
            {VISUAL_MODE_LIST.map((mode) => {
              const meta = MODE_CONFIGS[mode];
              const active = config.mode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onSelectMode(mode)}
                  className={`group flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#8B5CF6] bg-white/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className="mb-2 h-6 w-full rounded-md"
                    style={{ background: meta.gradient }}
                  />
                  <span className="text-xs font-semibold text-white">
                    {t.modes[mode].name}
                  </span>
                  <span className="mt-0.5 text-[10px] leading-snug text-white/55 line-clamp-2">
                    {t.modes[mode].desc}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'color' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5 text-xs">
                <span className="block text-white/70">{t.playground.color.primary}</span>
                <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-white/5 px-2 py-1.5">
                  <input
                    type="color"
                    value={config.primaryColor}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHexDraft(val);
                      onChange({
                        primaryColor: val,
                        palette: [val, config.secondaryColor, ...config.palette.slice(2)],
                        rainbowCycle: false,
                      });
                    }}
                    className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-[11px] uppercase text-white/85">
                    {config.primaryColor}
                  </span>
                </div>
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="block text-white/70">{t.playground.color.secondary}</span>
                <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-white/5 px-2 py-1.5">
                  <input
                    type="color"
                    value={config.secondaryColor}
                    onChange={(e) => {
                      const val = e.target.value;
                      onChange({
                        secondaryColor: val,
                        palette: [config.primaryColor, val, ...config.palette.slice(2)],
                        rainbowCycle: false,
                      });
                    }}
                    className="h-6 w-7 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-[11px] uppercase text-white/85">
                    {config.secondaryColor}
                  </span>
                </div>
              </label>
            </div>

            <label className="block space-y-1.5 text-xs">
              <span className="text-white/70">{t.playground.color.customHex}</span>
              <input
                type="text"
                value={hexDraft}
                maxLength={7}
                onChange={(e) => applyHex(e.target.value)}
                placeholder="#8B5CF6"
                className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 font-mono text-xs text-white placeholder:text-white/35 focus:border-[#8B5CF6] focus:outline-none"
              />
            </label>

            <div className="space-y-2">
              <span className="block text-xs text-white/70">{t.playground.color.palettes}</span>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() =>
                      onChange({
                        palette: pal.colors,
                        primaryColor: pal.colors[0],
                        secondaryColor: pal.colors[1],
                        backgroundColor: pal.background,
                        rainbowCycle: false,
                      })
                    }
                    className="flex flex-col gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-2 hover:border-white/25 cursor-pointer transition-colors"
                  >
                    <div className="flex h-3.5 w-full overflow-hidden rounded">
                      {pal.colors.map((c) => (
                        <span key={c} className="flex-1" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <span className="text-[11px] text-white/75 text-left">{pal.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <ToggleRow
                label={t.playground.color.rainbowCycle}
                checked={config.rainbowCycle}
                onChange={(v) => onChange({ rainbowCycle: v })}
              />
              <ToggleRow
                label={t.playground.color.randomColors}
                checked={config.randomColors}
                onChange={(v) => onChange({ randomColors: v, rainbowCycle: v ? false : config.rainbowCycle })}
              />
              <ToggleRow
                label={t.playground.color.autoFlow}
                checked={config.randomAutoPlay}
                onChange={(v) => onChange({ randomAutoPlay: v })}
              />
            </div>
          </div>
        )}

        {tab === 'brush' && (
          <div className="space-y-4">
            <SliderRow
              label={t.playground.brush.size}
              value={config.brushSize}
              min={0.1}
              max={1.5}
              step={0.02}
              onChange={(v) => onChange({ brushSize: v })}
            />
            <SliderRow
              label={t.playground.brush.strength}
              value={config.brushStrength}
              min={0.2}
              max={2.0}
              step={0.05}
              onChange={(v) => onChange({ brushStrength: v })}
            />
            <SliderRow
              label={t.playground.brush.flowIntensity}
              value={config.flowIntensity}
              min={0.2}
              max={2.5}
              step={0.05}
              onChange={(v) => onChange({ flowIntensity: v })}
            />
            <SliderRow
              label={t.playground.brush.splashIntensity}
              value={config.splashIntensity}
              min={0.3}
              max={2.5}
              step={0.05}
              onChange={(v) => onChange({ splashIntensity: v })}
            />

            <div className="space-y-2 border-t border-white/10 pt-3">
              <span className="block text-xs text-white/75">{t.playground.brush.symmetry}</span>
              <div className="grid grid-cols-3 gap-1.5">
                {SYMMETRY_MODE_LIST.map((sym) => {
                  const active = config.symmetry === sym;
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => onChange({ symmetry: sym })}
                      className={`rounded-lg border px-1.5 py-2 text-[11px] font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[#8B5CF6] bg-gradient-to-r from-[#8B5CF6]/30 to-[#06B6D4]/25 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {t.playground.brush.symmetryModes[sym]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'fluid' && (
          <div className="space-y-4">
            <SliderRow
              label={t.playground.fluid.flowSpeed}
              value={config.flowSpeed}
              min={0.2}
              max={2.0}
              step={0.05}
              onChange={(v) => onChange({ flowSpeed: v })}
              format={(v) => `${v.toFixed(2)}x`}
            />
            <SliderRow
              label={t.playground.fluid.viscosity}
              value={config.viscosity}
              min={0.0}
              max={1.0}
              step={0.02}
              onChange={(v) => onChange({ viscosity: v })}
            />
            <SliderRow
              label={t.playground.fluid.density}
              value={config.density}
              min={0.15}
              max={0.99}
              step={0.01}
              onChange={(v) => onChange({ density: v })}
            />
            <SliderRow
              label={t.playground.fluid.diffusion}
              value={config.diffusion}
              min={0.0}
              max={1.0}
              step={0.02}
              onChange={(v) => onChange({ diffusion: v })}
            />
            <SliderRow
              label={t.playground.fluid.swirl}
              value={config.swirl}
              min={0}
              max={60}
              step={1}
              onChange={(v) => onChange({ swirl: v })}
              format={(v) => `${Math.round(v)}`}
            />
            <SliderRow
              label={t.playground.fluid.gravity}
              value={config.gravity}
              min={-1.0}
              max={1.0}
              step={0.05}
              onChange={(v) => onChange({ gravity: v })}
              format={(v) => (v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2))}
            />
          </div>
        )}

        {tab === 'visual' && (
          <div className="space-y-4">
            <SliderRow
              label={t.playground.visual.glow}
              value={config.glowIntensity}
              min={0.0}
              max={1.5}
              step={0.02}
              onChange={(v) => onChange({ glowIntensity: v })}
            />
            <SliderRow
              label={t.playground.visual.blur}
              value={config.blur}
              min={0.0}
              max={1.0}
              step={0.02}
              onChange={(v) => onChange({ blur: v })}
            />
            <SliderRow
              label={t.playground.visual.contrast}
              value={config.contrast}
              min={0.6}
              max={1.8}
              step={0.02}
              onChange={(v) => onChange({ contrast: v })}
            />
            <SliderRow
              label={t.playground.visual.brightness}
              value={config.brightness}
              min={0.5}
              max={1.8}
              step={0.02}
              onChange={(v) => onChange({ brightness: v })}
            />
            <label className="flex items-center justify-between pt-2 border-t border-white/10 text-xs cursor-pointer">
              <span className="text-white/75">{t.playground.visual.background}</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.backgroundColor}
                  onChange={(e) => onChange({ backgroundColor: e.target.value })}
                  className="h-6 w-8 rounded border border-white/20 bg-transparent cursor-pointer"
                />
                <span className="font-mono text-[11px] uppercase text-white/80">
                  {config.backgroundColor}
                </span>
              </div>
            </label>
          </div>
        )}

        {tab === 'image' && (
          <div className="space-y-4">
            {/* Active photo card */}
            {hasImage && imagePreviewUrl ? (
              <div className="space-y-2.5 rounded-xl border border-white/12 bg-white/[0.04] p-2.5">
                <div className="relative h-28 w-full overflow-hidden rounded-lg bg-black/50">
                  <img
                    src={imagePreviewUrl}
                    alt={imageName ?? t.playground.tabs.image}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-white/85 font-medium">
                    {imageName || t.playground.tabs.image}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onUploadImageClick}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-white/14 cursor-pointer transition-colors"
                  >
                    <Upload size={12} />
                    <span className="truncate">{t.playground.image.replace}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetImage}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/8 px-2 py-1.5 text-[11px] font-medium text-white hover:bg-white/14 cursor-pointer transition-colors"
                  >
                    <RefreshCw size={12} />
                    <span className="truncate">{t.playground.actions.reset}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveImage}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-400/25 bg-rose-500/12 px-2 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/22 cursor-pointer transition-colors"
                  >
                    <Trash2 size={12} />
                    <span className="truncate">{t.playground.image.remove}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={onUploadImageClick}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/[0.03] px-4 py-6 text-center hover:border-[#06B6D4] hover:bg-white/[0.06] cursor-pointer transition-colors"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6]/30 to-[#06B6D4]/30 text-white">
                  <ImagePlus size={18} />
                </span>
                <span className="text-xs font-semibold text-white">
                  {t.playground.image.upload}
                </span>
                <span className="text-[11px] leading-relaxed text-white/55">
                  {t.playground.image.emptyHint}
                </span>
              </button>
            )}

            {/* Photo Tear / Rip Mode (also activates automatically after holding 2s or pulling hard) */}
            {hasImage && config.imageMode === 'elastic' && (
              <div className="space-y-2 rounded-xl border border-white/12 bg-white/[0.03] p-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleTearMode}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      tearMode
                        ? 'border-pink-400 bg-gradient-to-r from-[#EC4899]/35 to-[#8B5CF6]/30 text-white'
                        : 'border-white/12 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Scissors size={13} />
                    <span className="truncate">{t.playground.image.tearMode}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onHealTears}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-2 py-2 text-xs font-medium text-white/80 hover:border-[#06B6D4] hover:text-white cursor-pointer transition-colors"
                  >
                    <Wand2 size={13} />
                    <span className="truncate">{t.playground.image.healTears}</span>
                  </button>
                </div>
                <p className="text-[11px] leading-snug text-white/55">
                  {t.playground.image.tearHint}
                </p>
              </div>
            )}

            {/* Cut & Hang Physics Controls */}
            {hasImage && config.imageMode === 'cut' && cutConfig && onCutConfigChange && (
              <div className="space-y-3 rounded-xl border border-[#EC4899]/30 bg-gradient-to-b from-[#EC4899]/10 to-white/[0.03] p-3">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCutConfigChange({ tool: 'slash' })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      cutConfig.tool === 'slash'
                        ? 'border-pink-400 bg-gradient-to-r from-[#EC4899]/40 to-[#8B5CF6]/35 text-white'
                        : 'border-white/12 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Scissors size={13} />
                    <span className="truncate">{t.playground.image.cutToolSlash}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCutConfigChange({ tool: 'grab' })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      cutConfig.tool === 'grab'
                        ? 'border-[#06B6D4] bg-[#06B6D4]/28 text-white'
                        : 'border-white/12 bg-white/[0.04] text-white/75 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Hand size={13} />
                    <span className="truncate">{t.playground.image.cutToolGrab}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={onShredRibbons}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/8 px-1.5 py-2 text-[10.5px] font-medium text-white hover:border-[#EC4899]/60 hover:bg-[#EC4899]/18 cursor-pointer transition-colors"
                  >
                    <Sparkles size={13} className="text-pink-300" />
                    <span className="truncate max-w-full">{t.playground.image.shredRibbons}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDropCutLoose}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/8 px-1.5 py-2 text-[10.5px] font-medium text-white hover:border-amber-300/60 hover:bg-amber-400/18 cursor-pointer transition-colors"
                  >
                    <ArrowDownToLine size={13} className="text-amber-300" />
                    <span className="truncate max-w-full">{t.playground.image.dropLoose}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetImage}
                    className="inline-flex flex-col items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/8 px-1.5 py-2 text-[10.5px] font-medium text-white hover:border-[#06B6D4]/60 hover:bg-[#06B6D4]/18 cursor-pointer transition-colors"
                  >
                    <RefreshCw size={13} className="text-cyan-300" />
                    <span className="truncate max-w-full">{t.playground.image.rehang}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-[11px] text-white/75">{t.playground.image.pinStyle}</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'top', label: t.playground.image.pinTop },
                        { id: 'corners', label: t.playground.image.pinCorners },
                        { id: 'frame', label: t.playground.image.pinFrame },
                      ] as Array<{ id: CutPinStyle; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onCutConfigChange({ pinStyle: opt.id })}
                        className={`rounded-lg border px-1.5 py-1.5 text-[10.5px] font-medium cursor-pointer transition-colors ${
                          cutConfig.pinStyle === opt.id
                            ? 'border-[#8B5CF6] bg-[#8B5CF6]/28 text-white'
                            : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <SliderRow
                    label={t.playground.image.cutGravity}
                    value={cutConfig.gravity}
                    min={0.2}
                    max={2.4}
                    step={0.05}
                    onChange={(v) => onCutConfigChange({ gravity: v })}
                    format={(v) => `${v.toFixed(2)}g`}
                  />
                  <SliderRow
                    label={t.playground.image.cutWind}
                    value={cutConfig.wind}
                    min={0.0}
                    max={2.0}
                    step={0.05}
                    onChange={(v) => onCutConfigChange({ wind: v })}
                  />
                  <ToggleRow
                    label={t.playground.image.showFibers}
                    checked={cutConfig.showFibers}
                    onChange={(v) => onCutConfigChange({ showFibers: v })}
                  />
                </div>

                <p className="text-[11px] leading-snug text-white/55">
                  {t.playground.image.cutHint}
                </p>
              </div>
            )}

            {/* Liquify / Cut mode toggle */}
            <div className="space-y-2 border-t border-white/10 pt-3">
              <span className="block text-xs text-white/75">{t.playground.image.mode}</span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ imageMode: 'cut' })}
                  className={`rounded-lg border px-1.5 py-2 text-[11px] font-medium cursor-pointer transition-colors ${
                    config.imageMode === 'cut'
                      ? 'border-[#EC4899] bg-gradient-to-r from-[#EC4899]/35 to-[#8B5CF6]/25 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.playground.image.cut}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ imageMode: 'elastic' })}
                  className={`rounded-lg border px-1.5 py-2 text-[11px] font-medium cursor-pointer transition-colors ${
                    config.imageMode === 'elastic'
                      ? 'border-[#8B5CF6] bg-gradient-to-r from-[#8B5CF6]/30 to-[#06B6D4]/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.playground.image.elastic}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ imageMode: 'smear' })}
                  className={`rounded-lg border px-1.5 py-2 text-[11px] font-medium cursor-pointer transition-colors ${
                    config.imageMode === 'smear'
                      ? 'border-[#8B5CF6] bg-gradient-to-r from-[#8B5CF6]/30 to-[#06B6D4]/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.playground.image.smear}
                </button>
              </div>
              <p className="text-[11px] leading-snug text-white/55">
                {config.imageMode === 'cut'
                  ? t.playground.image.cutDesc
                  : config.imageMode === 'elastic'
                    ? t.playground.image.elasticDesc
                    : t.playground.image.smearDesc}
              </p>
            </div>

            {/* Fit mode toggle */}
            <div className="space-y-2">
              <span className="block text-xs text-white/75">{t.playground.image.fit}</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChange({ imageFit: 'cover' })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    config.imageFit === 'cover'
                      ? 'border-[#06B6D4] bg-[#06B6D4]/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.playground.image.cover}
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ imageFit: 'contain' })}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    config.imageFit === 'contain'
                      ? 'border-[#06B6D4] bg-[#06B6D4]/20 text-white'
                      : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {t.playground.image.contain}
                </button>
              </div>
            </div>

            {/* Elastic warp / liquify sliders */}
            <div className="space-y-3.5 border-t border-white/10 pt-3">
              <SliderRow
                label={t.playground.image.strength}
                value={config.liquifyStrength}
                min={0.2}
                max={2.5}
                step={0.05}
                onChange={(v) => onChange({ liquifyStrength: v })}
                format={(v) => `${v.toFixed(2)}x`}
              />
              {config.imageMode === 'elastic' && (
                <>
                  <SliderRow
                    label={t.playground.image.recovery}
                    value={config.imageRecovery}
                    min={0.0}
                    max={1.0}
                    step={0.02}
                    onChange={(v) => onChange({ imageRecovery: v })}
                  />
                  <SliderRow
                    label={t.playground.image.dyeMix}
                    value={config.imageDyeMix}
                    min={0.0}
                    max={1.0}
                    step={0.02}
                    onChange={(v) => onChange({ imageDyeMix: v })}
                  />
                  <SliderRow
                    label={t.playground.image.chroma}
                    value={config.imageChroma}
                    min={0.0}
                    max={1.0}
                    step={0.02}
                    onChange={(v) => onChange({ imageChroma: v })}
                  />
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'aquarium' && aquariumConfig && onAquariumChange && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/25 bg-gradient-to-br from-emerald-500/12 to-cyan-500/10 p-3 space-y-2.5">
              <ToggleRow
                label={t.playground.aquarium.toggle}
                checked={aquariumConfig.enabled}
                onChange={(v) => onAquariumChange({ enabled: v })}
              />
              <p className="text-[11px] leading-snug text-white/60">
                {t.playground.aquarium.hint}
              </p>
              {aquariumConfig.enabled && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={onDropFood}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-400/15 px-2 py-2 text-xs font-medium text-amber-100 hover:bg-amber-400/25 cursor-pointer transition-colors"
                  >
                    <Cookie size={13} />
                    <span className="truncate">{t.playground.aquarium.dropFood}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onScatterAquarium}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-300/35 bg-cyan-400/15 px-2 py-2 text-xs font-medium text-cyan-100 hover:bg-cyan-400/25 cursor-pointer transition-colors"
                  >
                    <Waves size={13} />
                    <span className="truncate">{t.playground.aquarium.scatter}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3.5">
              <SliderRow
                label={t.playground.aquarium.fishCount}
                value={aquariumConfig.fishCount}
                min={0}
                max={48}
                step={1}
                onChange={(v) => onAquariumChange({ fishCount: Math.round(v) })}
                format={(v) => `${Math.round(v)}`}
              />
              <SliderRow
                label={t.playground.aquarium.insectCount}
                value={aquariumConfig.insectCount}
                min={0}
                max={40}
                step={1}
                onChange={(v) => onAquariumChange({ insectCount: Math.round(v) })}
                format={(v) => `${Math.round(v)}`}
              />
              <SliderRow
                label={t.playground.aquarium.fleeSensitivity}
                value={aquariumConfig.fleeSensitivity}
                min={0.5}
                max={2.0}
                step={0.05}
                onChange={(v) => onAquariumChange({ fleeSensitivity: v })}
                format={(v) => `${v.toFixed(2)}x`}
              />
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <ToggleRow
                label={t.playground.aquarium.feedMode}
                checked={aquariumConfig.feedMode}
                onChange={(v) => onAquariumChange({ feedMode: v })}
              />
              <ToggleRow
                label={t.playground.aquarium.plants}
                checked={aquariumConfig.showPlants}
                onChange={(v) => onAquariumChange({ showPlants: v })}
              />
              <ToggleRow
                label={t.playground.aquarium.caustics}
                checked={aquariumConfig.showCaustics}
                onChange={(v) => onAquariumChange({ showCaustics: v })}
              />
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <span className="block text-xs text-white/75">{t.playground.aquarium.waterTint}</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['clear', 'emerald', 'deep', 'sunset'] as const).map((tint) => {
                  const active = aquariumConfig.waterTint === tint;
                  return (
                    <button
                      key={tint}
                      type="button"
                      onClick={() => onAquariumChange({ waterTint: tint })}
                      className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-emerald-400 bg-emerald-500/25 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {t.playground.aquarium.tints[tint]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'presets' && (
          <div className="space-y-4">
            <form onSubmit={handleSavePreset} className="flex gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder={t.playground.presets.namePlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-[#8B5CF6] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] px-3 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                {t.playground.presets.savePreset}
              </button>
            </form>

            {customPresets.length > 0 && (
              <div className="space-y-2">
                <span className="block text-[11px] font-medium text-white/55">
                  {t.playground.presets.custom}
                </span>
                {customPresets.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => onLoadPreset(p)}
                      className="flex-1 text-left text-xs font-medium text-white hover:text-[#06B6D4] cursor-pointer truncate"
                    >
                      {p.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(p.id)}
                      aria-label={t.playground.presets.delete}
                      className="text-white/45 hover:text-rose-400 cursor-pointer p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-[11px] font-medium text-white/55">
                {t.playground.presets.builtIn}
              </span>
              <div className="grid grid-cols-1 gap-1.5">
                {builtInPresets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onLoadPreset(p)}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-left hover:border-white/25 hover:bg-white/[0.07] cursor-pointer transition-colors"
                  >
                    <span className="text-xs font-medium text-white">{p.name}</span>
                    <span className="flex items-center gap-1">
                      {p.config.palette.slice(0, 3).map((c, idx) => (
                        <span
                          key={`${p.id}-${idx}`}
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
