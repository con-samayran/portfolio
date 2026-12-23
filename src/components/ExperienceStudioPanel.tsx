'use client';

import React, { useState } from 'react';
import {
  Check,
  Eye,
  Film,
  Layers,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ExperienceId,
  ExperienceStudioConfig,
  ExperienceThemeConfig,
  PortfolioTab,
  UiuxExperienceId,
  VideoExperienceId,
} from '@/types/portfolio';
import {
  DEFAULT_EXPERIENCE_STUDIO,
  ExperienceMeta,
  UIUX_EXPERIENCES,
  VIDEO_EXPERIENCES,
} from '@/lib/experiences';

interface ExperienceStudioPanelProps {
  studio: ExperienceStudioConfig;
  busy: boolean;
  onChange: (next: ExperienceStudioConfig) => void;
  onSave: (next: ExperienceStudioConfig) => void;
  onPreview: (tab: PortfolioTab, id: ExperienceId) => void;
}

export function ExperienceStudioPanel({
  studio = DEFAULT_EXPERIENCE_STUDIO,
  busy,
  onChange,
  onSave,
  onPreview,
}: ExperienceStudioPanelProps) {
  const [expandedCard, setExpandedCard] = useState<ExperienceId | null>('particle-cinema');

  function updateExp(id: ExperienceId, patch: Partial<ExperienceThemeConfig>) {
    const next: ExperienceStudioConfig = {
      ...studio,
      experiences: {
        ...studio.experiences,
        [id]: {
          ...studio.experiences[id],
          ...patch,
        },
      },
    };
    onChange(next);
  }

  function renderGroup(
    groupTitle: string,
    tab: PortfolioTab,
    items: ExperienceMeta[],
    activeId: ExperienceId
  ) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {tab === 'video' ? (
            <Film className="h-4 w-4 text-amber-300" />
          ) : (
            <Layers className="h-4 w-4 text-violet-300" />
          )}
          <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-white">
            {groupTitle}
          </h4>
        </div>

        <div className={`grid gap-3 ${items.length === 4 ? 'lg:grid-cols-2' : 'lg:grid-cols-3'}`}>
          {items.map((item) => {
            const cfg = studio.experiences[item.id];
            const isActive = activeId === item.id;
            const isExpanded = expandedCard === item.id;

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isActive
                    ? 'border-white/50 bg-white/[0.06]'
                    : 'border-white/10 bg-white/[0.02]'
                } ${!cfg.enabled ? 'opacity-60' : ''}`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      {item.code}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[10px] text-zinc-400">
                      <input
                        type="checkbox"
                        checked={cfg.enabled}
                        onChange={(e) => updateExp(item.id, { enabled: e.target.checked })}
                        className="h-3 w-3 accent-white"
                      />
                      Enabled
                    </label>
                  </div>

                  <div>
                    <h5 className="text-sm font-semibold text-white">{item.name}</h5>
                    <p className="text-[11px] text-zinc-400">{item.subtitle}</p>
                  </div>

                  <p className="text-[11px] leading-relaxed text-zinc-400">
                    {item.description}
                  </p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.interactions.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-white/10 bg-black/50 px-2 py-0.5 font-mono text-[9px] text-zinc-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions: Select Active, Preview, Settings */}
                <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!cfg.enabled || busy}
                      onClick={() => {
                        const next: ExperienceStudioConfig =
                          tab === 'video'
                            ? { ...studio, activeVideoExperience: item.id as VideoExperienceId }
                            : { ...studio, activeUiuxExperience: item.id as UiuxExperienceId };
                        onChange(next);
                        onSave(next);
                      }}
                      className={`tactile-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-white text-black'
                          : 'border border-white/15 bg-white/[0.05] text-white hover:bg-white/15'
                      } disabled:opacity-40`}
                    >
                      {isActive && <Check className="h-3 w-3" />}
                      {isActive ? 'Active' : 'Activate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onPreview(tab, item.id)}
                      title="Preview without overwriting active settings"
                      className="tactile-btn inline-flex items-center gap-1 rounded-lg border border-white/15 bg-black/60 px-2.5 py-1.5 text-[11px] text-zinc-200 hover:border-white/35"
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedCard(isExpanded ? null : item.id)}
                      title="Tune experience parameters"
                      className="tactile-btn rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="space-y-2.5 rounded-lg border border-white/10 bg-black/60 p-3 text-[11px]">
                      <label className="flex cursor-pointer items-center justify-between text-zinc-300">
                        <span>Theme Sound Feedback</span>
                        <input
                          type="checkbox"
                          checked={cfg.soundEnabled}
                          onChange={(e) =>
                            updateExp(item.id, { soundEnabled: e.target.checked })
                          }
                          className="h-3.5 w-3.5 accent-white"
                        />
                      </label>

                      <div>
                        <div className="mb-1 flex justify-between text-zinc-400">
                          <span>Interaction Intensity</span>
                          <span className="font-mono text-white">{cfg.interactionIntensity}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={cfg.interactionIntensity}
                          onChange={(e) =>
                            updateExp(item.id, {
                              interactionIntensity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-white"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex justify-between text-zinc-400">
                          <span>Animation Intensity</span>
                          <span className="font-mono text-white">{cfg.animationIntensity}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={cfg.animationIntensity}
                          onChange={(e) =>
                            updateExp(item.id, {
                              animationIntensity: Number(e.target.value),
                            })
                          }
                          className="w-full accent-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[10px] text-zinc-400">
                            Render Quality
                          </label>
                          <select
                            value={cfg.renderQuality}
                            onChange={(e) =>
                              updateExp(item.id, {
                                renderQuality: e.target.value as ExperienceThemeConfig['renderQuality'],
                              })
                            }
                            className="w-full rounded border border-white/10 bg-black px-2 py-1 text-[10px] text-white"
                          >
                            <option value="auto">Auto</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[10px] text-zinc-400">
                            Reduced Motion
                          </label>
                          <select
                            value={cfg.reducedMotionBehavior}
                            onChange={(e) =>
                              updateExp(item.id, {
                                reducedMotionBehavior: e.target.value as ExperienceThemeConfig['reducedMotionBehavior'],
                              })
                            }
                            className="w-full rounded border border-white/10 bg-black px-2 py-1 text-[10px] text-white"
                          >
                            <option value="respect">Respect System</option>
                            <option value="minimal">Minimal</option>
                            <option value="off">Off</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-300" />
            <h3 className="text-base font-semibold text-white">EXPERIENCE STUDIO</h3>
          </div>
          <p className="text-xs text-zinc-400">
            Select, preview, and tune independent 3D WebGL &amp; shader worlds for Video Editing and UI/UX.
          </p>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => onSave(studio)}
          className="tactile-btn rounded-xl bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
        >
          {busy ? 'Saving...' : 'Save Experience Settings'}
        </button>
      </div>

      {/* GLOBAL CONTROLS */}
      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Global Engine &amp; Accessibility Controls
        </p>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-zinc-200">
            <span className="inline-flex items-center gap-2">
              {studio.soundMasterEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
              )}
              Sound Master Default
            </span>
            <input
              type="checkbox"
              checked={studio.soundMasterEnabled}
              onChange={(e) =>
                onChange({ ...studio, soundMasterEnabled: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-white"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-zinc-200">
            <span>Loading Sequence</span>
            <input
              type="checkbox"
              checked={studio.loadingSequenceEnabled}
              onChange={(e) =>
                onChange({ ...studio, loadingSequenceEnabled: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-white"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-black/50 px-3 py-2.5 text-xs text-zinc-200">
            <span>Custom Cursor Effects</span>
            <input
              type="checkbox"
              checked={studio.cursorEffectsEnabled}
              onChange={(e) =>
                onChange({ ...studio, cursorEffectsEnabled: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-white"
            />
          </label>

          <div className="rounded-lg border border-white/10 bg-black/50 px-3 py-2">
            <label className="mb-1 block text-[10px] text-zinc-400">Performance Mode</label>
            <select
              value={studio.performanceMode}
              onChange={(e) =>
                onChange({
                  ...studio,
                  performanceMode: e.target.value as ExperienceStudioConfig['performanceMode'],
                })
              }
              className="w-full bg-transparent text-xs text-white outline-none"
            >
              <option value="balanced" className="bg-black">Balanced (Recommended)</option>
              <option value="high-quality" className="bg-black">High Quality (2x DPR)</option>
              <option value="battery-saver" className="bg-black">Battery Saver (1x DPR)</option>
            </select>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/50 px-3 py-2">
            <label className="mb-1 block text-[10px] text-zinc-400">Mobile Quality Mode</label>
            <select
              value={studio.mobileQualityMode}
              onChange={(e) =>
                onChange({
                  ...studio,
                  mobileQualityMode: e.target.value as ExperienceStudioConfig['mobileQualityMode'],
                })
              }
              className="w-full bg-transparent text-xs text-white outline-none"
            >
              <option value="adaptive" className="bg-black">Adaptive 3D</option>
              <option value="lite" className="bg-black">Lite Particles</option>
              <option value="static-fallback" className="bg-black">Static Accessible Fallback</option>
            </select>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/50 px-3 py-2">
            <label className="mb-1 block text-[10px] text-zinc-400">Reduced Motion</label>
            <select
              value={studio.reducedMotionOverride}
              onChange={(e) =>
                onChange({
                  ...studio,
                  reducedMotionOverride: e.target.value as ExperienceStudioConfig['reducedMotionOverride'],
                })
              }
              className="w-full bg-transparent text-xs text-white outline-none"
            >
              <option value="system" className="bg-black">Follow System Preference</option>
              <option value="force-reduced" className="bg-black">Force Reduced Motion</option>
            </select>
          </div>
        </div>
      </div>

      {/* VIDEO EDITING EXPERIENCES */}
      {renderGroup(
        'VIDEO EDITING — 3D CINEMATIC EXPERIENCES',
        'video',
        VIDEO_EXPERIENCES,
        studio.activeVideoExperience
      )}

      {/* UI/UX EXPERIENCES */}
      {renderGroup(
        'UI/UX — INTERACTIVE DIGITAL ATELIER',
        'uiux',
        UIUX_EXPERIENCES,
        studio.activeUiuxExperience
      )}
    </div>
  );
}
