'use client';

import React, { useState } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Layers,
  LayoutGrid,
  Moon,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  CustomThemePreset,
  FontPairing,
  MotionSpeed,
  PortfolioTab,
  SurfaceStyleId,
  ThemeCategory,
  ThemePolarity,
  ViewThemeConfig,
} from '@/types/portfolio';
import {
  ACCENT_SWATCHES,
  applyMorphismDefaults,
  getPresetDefault,
  MORPHISM_STYLES,
  normalizeViewTheme,
  THEME_CATEGORIES,
  THEME_PRESETS,
} from '@/lib/themes';

interface ThemePanelEditorProps {
  tabKey: PortfolioTab;
  title: string;
  theme: ViewThemeConfig | undefined;
  customPresets: CustomThemePreset[];
  onChange: (nextTheme: ViewThemeConfig) => void;
  onPreviewOnly?: (nextTheme: ViewThemeConfig) => void;
  onSaveCustomPreset: (name: string, config: ViewThemeConfig) => void;
  onDeleteCustomPreset: (id: string) => void;
}

const TOGGLE_ITEMS: { key: keyof ViewThemeConfig; label: string }[] = [
  { key: 'customCursor', label: 'Custom Context Cursor' },
  { key: 'glow', label: 'Ambient Glow Orbs' },
  { key: 'grainEnabled', label: 'Noise / Film Grain' },
  { key: 'scanlines', label: 'CRT Scanlines' },
  { key: 'gridBg', label: 'Background Grid Pattern' },
  { key: 'filmStrip', label: 'Film-Strip Card Borders' },
  { key: 'cursorGlow', label: 'Mouse Spotlight Glow' },
  { key: 'glassBlur', label: 'Glass Backdrop Blur' },
];

function getMiniPreviewStyle(id: SurfaceStyleId, accent: string): React.CSSProperties {
  switch (id) {
    case 'glassmorphism':
      return {
        background: 'rgba(255,255,255,0.12)',
        border: '1px solid rgba(255,255,255,0.35)',
        backdropFilter: 'blur(8px)',
        borderRadius: 10,
      };
    case 'neumorphism':
      return {
        background: '#16161b',
        boxShadow: '-3px -3px 6px rgba(255,255,255,0.06), 4px 4px 8px rgba(0,0,0,0.9)',
        borderRadius: 10,
      };
    case 'claymorphism':
      return {
        background: 'linear-gradient(145deg,#25283d,#181a29)',
        boxShadow: 'inset 3px 3px 6px rgba(255,255,255,0.15), inset -3px -4px 7px rgba(0,0,0,0.55), 0 6px 12px rgba(0,0,0,0.6)',
        borderRadius: 14,
      };
    case 'skeuomorphism':
      return {
        background: 'linear-gradient(180deg,#2c303a 0%,#16181e 100%)',
        border: '1px solid rgba(255,255,255,0.28)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 4px 8px rgba(0,0,0,0.8)',
        borderRadius: 8,
      };
    case 'flat':
      return {
        background: '#22222b',
        borderRadius: 4,
      };
    case 'material':
      return {
        background: '#1e2028',
        boxShadow: '0 2px 4px rgba(0,0,0,0.5), 0 6px 12px rgba(0,0,0,0.65)',
        borderRadius: 8,
      };
    case 'neo-brutalism':
      return {
        background: '#161616',
        border: `2px solid ${accent}`,
        boxShadow: `3px 3px 0px ${accent}`,
        borderRadius: 0,
      };
    case 'minimalism':
      return {
        background: '#050507',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: 6,
      };
    case 'aurora':
      return {
        background: 'linear-gradient(135deg, rgba(52,211,153,0.28), rgba(56,189,248,0.25), rgba(167,139,250,0.28))',
        border: '1px solid rgba(255,255,255,0.24)',
        borderRadius: 10,
      };
    case 'liquid':
      return {
        background: 'linear-gradient(135deg, rgba(56,189,248,0.22), rgba(168,85,247,0.22))',
        border: '1px solid rgba(255,255,255,0.32)',
        borderRadius: '14px 8px 14px 8px',
      };
    case 'holographic':
      return {
        background: 'linear-gradient(135deg, rgba(167,139,250,0.3), rgba(56,189,248,0.22), rgba(244,114,182,0.3))',
        border: '1px solid rgba(255,255,255,0.4)',
        borderRadius: 10,
      };
    case 'bento':
      return {
        background: '#121216',
        border: '1px solid rgba(255,255,255,0.16)',
        borderRadius: 10,
      };
  }
}

export function ThemePanelEditor({
  tabKey,
  title,
  theme,
  customPresets,
  onChange,
  onPreviewOnly,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}: ThemePanelEditorProps) {
  const [presetsOpen, setPresetsOpen] = useState(true);
  const [polarityFilter, setPolarityFilter] = useState<'all' | ThemePolarity>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ThemeCategory>('all');
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');

  // Server-side Gemini AI Theme Generator state (credentials stay server-side)
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiStatus, setAiStatus] = useState('');
  const [aiGenerated, setAiGenerated] = useState<{
    theme: ViewThemeConfig;
    model: string;
  } | null>(null);

  const current = normalizeViewTheme(theme, tabKey);
  const tabCustomPresets = customPresets.filter((p) => p.tab === tabKey);
  const filteredPresets = THEME_PRESETS.filter((p) => {
    if (polarityFilter !== 'all' && p.polarity !== polarityFilter) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    return true;
  });

  async function handleGenerateAiTheme() {
    if (!aiPrompt.trim()) {
      setAiError('Enter a theme description prompt first.');
      return;
    }
    setAiError('');
    setAiStatus('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/theme', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiPrompt.trim(),
          tabKey,
          title,
        }),
      });

      const data = (await res.json()) as {
        theme?: ViewThemeConfig;
        model?: string;
        error?: string;
      };

      if (!res.ok || !data.theme) {
        throw new Error(data.error || `Gemini API request failed (${res.status}).`);
      }

      const normalized = normalizeViewTheme(data.theme, tabKey);
      setAiGenerated({ theme: normalized, model: data.model || 'gemini' });
      if (onPreviewOnly) {
        onPreviewOnly(normalized);
        setAiStatus(`Generated with ${data.model || 'Gemini'} and previewed live. Click Apply & Save to persist.`);
      } else {
        setAiStatus(`Generated with ${data.model || 'Gemini'}. Preview or Apply & Save below.`);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI theme.');
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-black/50 p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-white">
            {title} — Morphism &amp; Theme Engine
          </p>
          <p className="text-[11px] text-zinc-400">
            Style:{' '}
            <span className="font-mono text-white">{current.surfaceStyle}</span>
            {current.bentoLayout ? ' + Bento Grid' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(getPresetDefault(current.preset))}
          title="Reset This View to Preset Default"
          className="tactile-btn inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-white/25 hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* 12 MORPHISM STYLE PICKER WITH LIVE MINI PREVIEW CARDS */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-300">
            <Layers className="h-3.5 w-3.5" />
            UI Style / Morphism Picker (12 Styles)
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MORPHISM_STYLES.map((m) => {
            const active = current.surfaceStyle === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChange(applyMorphismDefaults(current, m.id))}
                className={`tactile-btn flex flex-col gap-2 rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-white bg-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.4)]'
                    : 'border-white/10 bg-black/60 hover:border-white/25'
                }`}
              >
                {/* Live Mini Preview Box */}
                <div
                  className="flex h-10 w-full items-center justify-between px-2.5"
                  style={getMiniPreviewStyle(m.id, current.accent)}
                >
                  <span className="h-2 w-8 rounded-full bg-white/45" />
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: current.accent }}
                  />
                </div>
                <div>
                  <span className="block text-[11px] font-semibold leading-tight text-white">
                    {m.name}
                  </span>
                  <span className="mt-0.5 block text-[10px] leading-tight text-zinc-500">
                    {m.tagline}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Combine with Bento Grid Toggle */}
        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-200">
          <span className="inline-flex items-center gap-2 font-medium">
            <LayoutGrid className="h-3.5 w-3.5 text-zinc-400" />
            Combine with Bento Grid Layout
          </span>
          <input
            type="checkbox"
            checked={Boolean(current.bentoLayout)}
            onChange={(e) =>
              onChange({ ...current, bentoLayout: e.target.checked })
            }
            className="h-4 w-4 accent-white"
          />
        </label>
      </div>

      {/* Organized Light/Dark & Categorized Theme Presets (27 Curated Themes) */}
      <div className="border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setPresetsOpen(!presetsOpen)}
          className="flex w-full items-center justify-between text-xs font-medium text-zinc-200 hover:text-white"
        >
          <span>
            Theme Library ({THEME_PRESETS.length} Curated · Dark &amp; Light)
          </span>
          {presetsOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </button>

        {presetsOpen && (
          <div className="mt-3 space-y-3">
            {/* Polarity Filter: All / Dark / Light */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${THEME_PRESETS.length})` },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'light', label: 'Light', icon: Sun },
                ] as const
              ).map((pol) => {
                const active = polarityFilter === pol.id;
                const Icon = 'icon' in pol ? pol.icon : null;
                return (
                  <button
                    key={pol.id}
                    type="button"
                    onClick={() => setPolarityFilter(pol.id)}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-white/10 bg-black/50 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {Icon && <Icon className="h-3 w-3" />}
                    {pol.label}
                  </button>
                );
              })}
            </div>

            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`rounded-lg border px-2 py-1 text-[10px] ${
                  categoryFilter === 'all'
                    ? 'border-white/40 bg-white/10 text-white'
                    : 'border-white/10 text-zinc-500 hover:text-zinc-300'
                }`}
              >
                All Categories
              </button>
              {THEME_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`rounded-lg border px-2 py-1 text-[10px] ${
                    categoryFilter === cat.id
                      ? 'border-white/40 bg-white/10 text-white'
                      : 'border-white/10 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Filtered Swatch Grid */}
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
              {filteredPresets.map((preset) => {
                const active = current.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChange(getPresetDefault(preset.id))}
                    className={`tactile-btn flex flex-col items-start rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-white bg-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.4)]'
                        : 'border-white/10 bg-black/60 hover:border-white/25'
                    }`}
                  >
                    <div className="mb-1.5 flex w-full items-center justify-between gap-1">
                      <div className="flex items-center gap-1">
                        {preset.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="h-2.5 w-2.5 rounded-full border border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[8px] uppercase ${
                          preset.polarity === 'light'
                            ? 'bg-zinc-200 text-black'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {preset.polarity}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold leading-tight text-white">
                      {preset.name}
                    </span>
                    <span className="mt-0.5 text-[10px] leading-tight text-zinc-500">
                      {preset.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Custom Saved Presets */}
      <div className="space-y-2 border-t border-white/10 pt-3">
        <div className="flex gap-2">
          <input
            value={presetNameInput}
            onChange={(e) => setPresetNameInput(e.target.value)}
            placeholder="Save customized combo as preset..."
            className="flex-1 rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-white/30"
          />
          <button
            type="button"
            onClick={() => {
              if (!presetNameInput.trim()) return;
              onSaveCustomPreset(presetNameInput.trim(), current);
              setPresetNameInput('');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/20"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Save as Preset
          </button>
        </div>

        {tabCustomPresets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tabCustomPresets.map((cp) => (
              <div
                key={cp.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => onChange(cp.config)}
                  className="font-medium text-white hover:underline"
                >
                  {cp.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomPreset(cp.id)}
                  className="text-zinc-500 hover:text-red-400"
                  aria-label={`Delete ${cp.name}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collapsible Real-Time Fine-Tuning Sliders & Toggles */}
      <div className="border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setFineTuneOpen(!fineTuneOpen)}
          className="flex w-full items-center justify-between text-xs font-medium text-zinc-300 hover:text-white"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5" />
            Fine-Tuning Sliders &amp; Deep Controls
          </span>
          {fineTuneOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </button>

        {fineTuneOpen && (
          <div className="mt-4 space-y-4">
            {/* Real-Time Morphism Override Sliders */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Blur Intensity</span>
                  <span className="font-mono text-white">{current.blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={current.blur}
                  onChange={(e) => onChange({ ...current, blur: Number(e.target.value) })}
                  className="w-full accent-white"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Shadow Depth / Spread</span>
                  <span className="font-mono text-white">{current.shadowDepth}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={current.shadowDepth}
                  onChange={(e) =>
                    onChange({ ...current, shadowDepth: Number(e.target.value) })
                  }
                  className="w-full accent-white"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Border Width</span>
                  <span className="font-mono text-white">{current.borderWidth}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={current.borderWidth}
                  onChange={(e) =>
                    onChange({ ...current, borderWidth: Number(e.target.value) })
                  }
                  className="w-full accent-white"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Border Opacity</span>
                  <span className="font-mono text-white">{current.borderOpacity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={current.borderOpacity}
                  onChange={(e) =>
                    onChange({ ...current, borderOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-white"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Corner Radius</span>
                  <span className="font-mono text-white">{current.radiusPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  value={current.radiusPx}
                  onChange={(e) =>
                    onChange({ ...current, radiusPx: Number(e.target.value) })
                  }
                  className="w-full accent-white"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Background Transparency</span>
                  <span className="font-mono text-white">{current.bgTransparency}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={current.bgTransparency}
                  onChange={(e) =>
                    onChange({ ...current, bgTransparency: Number(e.target.value) })
                  }
                  className="w-full accent-white"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="mb-1 flex justify-between text-[11px] text-zinc-400">
                  <span>Noise Grain Opacity</span>
                  <span className="font-mono text-white">{current.grain}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  value={current.grain}
                  onChange={(e) => onChange({ ...current, grain: Number(e.target.value) })}
                  className="w-full accent-white"
                />
              </div>
            </div>

            {/* Custom Color Pickers */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(
                [
                  { key: 'accent', label: 'Accent' },
                  { key: 'bgColor', label: 'Background' },
                  { key: 'surfaceColor', label: 'Surface' },
                  { key: 'textColor', label: 'Text' },
                ] as const
              ).map((c) => {
                const val = String(current[c.key] || '#ffffff');
                const hexVal = val.startsWith('#') ? val.slice(0, 7) : '#101013';
                return (
                  <label
                    key={c.key}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[11px] text-zinc-300"
                  >
                    <span>{c.label}</span>
                    <input
                      type="color"
                      value={hexVal}
                      onChange={(e) => onChange({ ...current, [c.key]: e.target.value })}
                      className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                );
              })}
            </div>

            {/* Quick Accent Swatches */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-zinc-400">Quick Accent:</span>
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChange({ ...current, accent: hex })}
                  className={`h-5 w-5 rounded-full border ${
                    current.accent.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 border-white ring-2 ring-white/40'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            {/* Boolean Toggles */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {TOGGLE_ITEMS.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[11px] text-zinc-300"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(current[item.key])}
                    onChange={(e) =>
                      onChange({ ...current, [item.key]: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-white"
                  />
                </label>
              ))}
            </div>

            {/* Motion Speed & Font Pairing */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[11px] text-zinc-400">
                  Animation Speed
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['off', 'calm', 'dynamic'] as MotionSpeed[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChange({ ...current, motion: m })}
                      className={`rounded-lg border py-1.5 text-[11px] capitalize ${
                        current.motion === m
                          ? 'border-white bg-white font-semibold text-black'
                          : 'border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] text-zinc-400">Font Pairing</label>
                <select
                  value={current.font}
                  onChange={(e) =>
                    onChange({ ...current, font: e.target.value as FontPairing })
                  }
                  className="w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-[11px] text-white outline-none"
                >
                  <option value="space-inter">Space Grotesk + Inter</option>
                  <option value="syne-jakarta">Syne + Plus Jakarta</option>
                  <option value="modern-sans">Modern Sans</option>
                  <option value="editorial-serif">Editorial Serif</option>
                  <option value="brutalist-display">Brutalist Display</option>
                  <option value="tech-mono">Tech Mono</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Server-Side Gemini AI Theme Generator */}
      <div className="border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={() => setAiOpen(!aiOpen)}
          className="flex min-h-[38px] w-full items-center justify-between text-xs font-medium text-zinc-300 hover:text-white"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Generate Theme with AI (Server-Side Gemini)
          </span>
          {aiOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-500" />
          )}
        </button>

        {aiOpen && (
          <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-black/60 p-3">
            <p className="text-[10px] leading-relaxed text-zinc-400">
              Uses your server-side <code className="text-zinc-200">GEMINI_API_KEY</code> environment variable. Credentials are never exposed to the browser.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleGenerateAiTheme();
                  }
                }}
                placeholder='Describe vibe (e.g. "obsidian cinema amber" or "swiss alabaster")'
                className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-white/10 bg-black px-3 py-1.5 text-xs text-white outline-none focus:border-white/30"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleGenerateAiTheme}
                className="min-h-[40px] shrink-0 rounded-lg bg-white px-4 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
              >
                {aiLoading ? 'Generating...' : 'Generate'}
              </button>
            </div>

            {aiError && (
              <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-2.5 py-2 text-[11px] text-red-300">
                {aiError}
              </p>
            )}

            {aiStatus && (
              <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2 text-[11px] text-emerald-300">
                {aiStatus}
              </p>
            )}

            {aiGenerated && (
              <div className="space-y-2.5 rounded-lg border border-white/15 bg-white/[0.03] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {[
                      aiGenerated.theme.bgColor,
                      aiGenerated.theme.surfaceColor,
                      aiGenerated.theme.accent,
                      aiGenerated.theme.textColor,
                    ].map((hex, idx) => (
                      <span
                        key={idx}
                        title={hex}
                        className="h-4 w-4 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <span className="font-mono text-[10px] text-zinc-300">
                      {aiGenerated.theme.surfaceStyle} · {aiGenerated.theme.polarity}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] text-zinc-500">
                    {aiGenerated.model}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {onPreviewOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewOnly(aiGenerated.theme);
                        setAiStatus('Preview applied live on page (not saved yet).');
                      }}
                      className="min-h-[36px] rounded-lg border border-white/20 bg-white/[0.06] px-3 py-1 text-[11px] font-medium text-white hover:bg-white/15"
                    >
                      Preview Live
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onChange(aiGenerated.theme);
                      setAiStatus('Generated theme applied & saved to database!');
                    }}
                    className="min-h-[36px] rounded-lg bg-white px-3 py-1 text-[11px] font-semibold text-black hover:bg-zinc-200"
                  >
                    Apply &amp; Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const label = aiPrompt.trim().slice(0, 28) || 'AI Theme';
                      onSaveCustomPreset(label, aiGenerated.theme);
                      setAiStatus(`Saved "${label}" to custom presets!`);
                    }}
                    className="min-h-[36px] rounded-lg border border-white/15 px-3 py-1 text-[11px] text-zinc-300 hover:text-white"
                  >
                    Save as Preset
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
