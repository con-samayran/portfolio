'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useScroll } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  LayoutGrid,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ExperienceStudioConfig,
  Project,
  TabContent,
  VideoExperienceId,
  ViewThemeConfig,
} from '@/types/portfolio';
import { MediaRenderer } from '@/components/MediaRenderer';
import { InteractiveVideoTimeline } from '@/components/InteractiveVideoTimeline';
import { Reveal } from '@/components/motion/Reveal';
import { DEFAULT_EXPERIENCE_STUDIO } from '@/lib/experiences';

const ParticleCinemaScene = dynamic(
  () =>
    import('@/components/experiences/video/ParticleCinemaScene').then(
      (m) => m.ParticleCinemaScene
    ),
  { ssr: false }
);
const CinematicArchiveScene = dynamic(
  () =>
    import('@/components/experiences/video/CinematicArchiveScene').then(
      (m) => m.CinematicArchiveScene
    ),
  { ssr: false }
);
const AfterimageScene = dynamic(
  () =>
    import('@/components/experiences/video/AfterimageScene').then(
      (m) => m.AfterimageScene
    ),
  { ssr: false }
);
const AnamorphicNoirScene = dynamic(
  () =>
    import('@/components/experiences/video/AnamorphicNoirScene').then(
      (m) => m.AnamorphicNoirScene
    ),
  { ssr: false }
);

interface VideoCinematicWorldProps {
  displayName: string;
  tabContent: TabContent;
  projects: Project[];
  activeTheme: ViewThemeConfig;
  experienceStudio?: ExperienceStudioConfig;
  activeExperienceOverride?: VideoExperienceId;
  onSelectLightbox: (project: Project) => void;
  onVideoPlay: (project: Project) => void;
}

function formatTimecode(progress: number): string {
  const totalFrames = Math.floor(progress * 24 * 144);
  const ff = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `00:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

export function VideoCinematicWorld({
  displayName,
  tabContent,
  projects,
  activeTheme,
  experienceStudio = DEFAULT_EXPERIENCE_STUDIO,
  activeExperienceOverride,
  onSelectLightbox,
  onVideoPlay,
}: VideoCinematicWorldProps) {
  const [videoFilter, setVideoFilter] = useState<'all' | '16:9' | '9:16'>('all');
  const [viewMode, setViewMode] = useState<'bin' | 'strip'>('bin');
  const [gradeSplit, setGradeSplit] = useState(50);
  const [timecode, setTimecode] = useState('00:00:00:00');
  const [selectedComparisonId, setSelectedComparisonId] = useState<string>('');

  const expId = activeExperienceOverride || experienceStudio.activeVideoExperience;
  const expCfg = experienceStudio.experiences[expId];
  const reducedMotion =
    experienceStudio.reducedMotionOverride === 'force-reduced' ||
    expCfg.reducedMotionBehavior === 'off';
  const featuredProject = projects.find((p) => p.featured) || projects[0] || null;

  const stripScrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();

  const filteredProjects =
    videoFilter !== 'all'
      ? projects.filter((p) => (p.aspectRatio || '16:9') === videoFilter)
      : projects;

  const comparisonProjects = useMemo(
    () =>
      projects.filter(
        (p) => p.comparisonEnabled && (p.beforeImageUrl || p.afterImageUrl)
      ),
    [projects]
  );

  const activeComparison =
    comparisonProjects.find((p) => p.id === selectedComparisonId) ||
    comparisonProjects.find((p) => p.featured) ||
    comparisonProjects[0] ||
    null;

  // Live 24fps timecode scrubber synced with scroll progress
  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => {
      setTimecode(formatTimecode(v));
    });
    return () => unsub();
  }, [scrollYProgress]);

  // Desktop quick cut keys 1-4 (never hijacks inputs/textareas)
  useEffect(() => {
    const cutList = projects.slice(0, 4);
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= cutList.length) {
        const chosen = cutList[num - 1];
        if (chosen) {
          onSelectLightbox(chosen);
          onVideoPlay(chosen);
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [projects, onSelectLightbox, onVideoPlay]);

  function scrollStrip(dir: -1 | 1) {
    const el = stripScrollRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.min(460, el.clientWidth * 0.8),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }

  const stageCutBar = (
    <div className="border-t border-white/15 bg-black/85 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] tracking-widest text-white">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: activeTheme.accent,
                boxShadow: `0 0 10px ${activeTheme.accent}`,
              }}
            />
            <span>REC · {timecode}</span>
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-widest text-zinc-400 sm:inline">
            24FPS · {tabContent.availabilityBadge}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projects.slice(0, 3).map((proj, idx) => (
            <button
              key={proj.id}
              type="button"
              onClick={() => {
                onSelectLightbox(proj);
                onVideoPlay(proj);
              }}
              data-cursor="PLAY"
              className="console-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 font-mono text-[10px] text-zinc-200 transition hover:border-white/40 hover:text-white"
            >
              <span style={{ color: activeTheme.accent }}>TK.0{idx + 1}</span>
              <span className="max-w-[160px] truncate sm:max-w-none">{proj.title}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const binColsClass =
    filteredProjects.length <= 1
      ? 'grid-cols-1'
      : filteredProjects.length === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

  const capColsClass =
    tabContent.capabilities.length === 3
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* 00 / 24FPS DARKROOM MONITOR STAGE */}
      <section aria-label="Video Editing 3D Cinema Stage">
        {expId === 'anamorphic-noir' && (
          <AnamorphicNoirScene
            themeConfig={expCfg}
            performanceMode={experienceStudio.performanceMode}
            mobileQualityMode={experienceStudio.mobileQualityMode}
            reducedMotion={reducedMotion}
            displayName={displayName}
            headline={tabContent.headline}
            featuredProject={featuredProject}
            onSelectProject={(proj) => {
              onSelectLightbox(proj);
              onVideoPlay(proj);
            }}
            accent={activeTheme.accent}
            stageFooter={stageCutBar}
          />
        )}
        {expId === 'cinematic-archive' && (
          <CinematicArchiveScene
            themeConfig={expCfg}
            performanceMode={experienceStudio.performanceMode}
            mobileQualityMode={experienceStudio.mobileQualityMode}
            reducedMotion={reducedMotion}
            displayName={displayName}
            headline={tabContent.headline}
            projects={projects}
            onSelectProject={(proj) => {
              onSelectLightbox(proj);
              onVideoPlay(proj);
            }}
            accent={activeTheme.accent}
            stageFooter={stageCutBar}
          />
        )}
        {expId === 'afterimage' && (
          <AfterimageScene
            themeConfig={expCfg}
            performanceMode={experienceStudio.performanceMode}
            mobileQualityMode={experienceStudio.mobileQualityMode}
            reducedMotion={reducedMotion}
            displayName={displayName}
            headline={tabContent.headline}
            featuredProject={featuredProject}
            onSelectProject={(proj) => {
              onSelectLightbox(proj);
              onVideoPlay(proj);
            }}
            accent={activeTheme.accent}
            stageFooter={stageCutBar}
          />
        )}
        {expId === 'particle-cinema' && (
          <ParticleCinemaScene
            themeConfig={expCfg}
            performanceMode={experienceStudio.performanceMode}
            mobileQualityMode={experienceStudio.mobileQualityMode}
            reducedMotion={reducedMotion}
            displayName={displayName}
            headline={tabContent.headline}
            bio={tabContent.bio}
            onExploreClick={() => {
              document.getElementById('work')?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
              });
            }}
            accent={activeTheme.accent}
            stageFooter={stageCutBar}
          />
        )}
      </section>

      {/* 01 / 24FPS KINETIC PRODUCTION TICKER & INTERACTIVE EDITING TIMELINE */}
      <section aria-label="Interactive Video Editing Timeline" className="space-y-8">
        <div className="console-hairline overflow-hidden border-y py-2.5">
          <div className="animate-kinetic-marquee font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
            <span className="mx-6">24FPS · KODAK 400D GRADE</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">DAVINCI RESOLVE STUDIO</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">WEDDING HIGHLIGHTS &amp; REELS</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">AFTER EFFECTS MOTION</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">PRESS KEYS 1–{Math.min(4, projects.length || 1)} TO CUT</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">24FPS · KODAK 400D GRADE</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
            <span className="mx-6">DAVINCI RESOLVE STUDIO</span>
            <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          </div>
        </div>

        <InteractiveVideoTimeline accent={activeTheme.accent} />
      </section>

      {/* 02 / MASTER SEQUENCE DECK (Bin Grid + Controllable Sequence Strip) */}
      <section id="work" className="scroll-mt-20 sm:scroll-mt-24 space-y-8">
        <div className="console-hairline flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p
              className="font-mono text-[11px] font-medium uppercase tracking-[0.22em]"
              style={{ color: activeTheme.accent }}
            >
              02 / Master Sequence Deck
            </p>
            <h2
              className="console-section-title mt-1.5 font-bold uppercase"
              style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
            >
              Selected Cuts ({filteredProjects.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="theme-well inline-flex rounded-full p-1 font-mono text-[10px] sm:text-[11px]">
              {(
                [
                  { id: 'all', label: 'ALL' },
                  { id: '16:9', label: '16:9 FILMS' },
                  { id: '9:16', label: '9:16 REELS' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVideoFilter(f.id)}
                  className={`console-focus-ring min-h-[32px] whitespace-nowrap rounded-full px-3 py-1 transition ${
                    videoFilter === f.id
                      ? 'theme-pill-active font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="theme-well inline-flex rounded-full p-1 font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setViewMode('bin')}
                className={`console-focus-ring inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 py-1 transition ${
                  viewMode === 'bin'
                    ? 'theme-pill-active font-semibold text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3 w-3" />
                <span>Bin</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('strip')}
                className={`console-focus-ring inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 py-1 transition ${
                  viewMode === 'strip'
                    ? 'theme-pill-active font-semibold text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <Film className="h-3 w-3" />
                <span>Strip</span>
              </button>
            </div>
          </div>
        </div>

        {viewMode === 'strip' && filteredProjects.length > 1 && (
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              HORIZONTAL TIMELINE TRACK · SCROLL OR USE TRANSPORT
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollStrip(-1)}
                aria-label="Scroll timeline left"
                className="theme-btn-secondary console-focus-ring inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollStrip(1)}
                aria-label="Scroll timeline right"
                className="theme-btn-secondary console-focus-ring inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {filteredProjects.length === 0 ? (
          <div className="console-hairline flex flex-col items-center justify-center gap-3 border p-8 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
              {videoFilter === 'all'
                ? 'No video cuts are currently visible.'
                : `No ${videoFilter} cuts match the current filter.`}
            </p>
            {videoFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setVideoFilter('all')}
                style={{ backgroundColor: activeTheme.accent }}
                className="tactile-btn console-focus-ring min-h-[38px] rounded-full px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-black hover:opacity-90"
              >
                Show All Cuts
              </button>
            )}
          </div>
        ) : (
          <div
            ref={stripScrollRef}
            className={
              viewMode === 'strip'
                ? 'flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory'
                : `grid gap-5 ${binColsClass}`
            }
          >
            {filteredProjects.map((project, idx) => (
              <article
                key={project.id}
                data-cursor="PLAY"
                onClick={() => {
                  onSelectLightbox(project);
                  onVideoPlay(project);
                }}
                className={`surface-card group flex cursor-pointer flex-col justify-between p-4 sm:p-5 transition-transform duration-300 hover:-translate-y-1 ${
                  activeTheme.filmStrip ? 'fx-film-strip' : ''
                } ${
                  viewMode === 'strip'
                    ? 'w-[86vw] max-w-[440px] shrink-0 snap-start sm:w-[400px] lg:w-[440px]'
                    : 'h-full'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span style={{ color: activeTheme.accent }}>
                      REEL 0{idx + 1} · {project.aspectRatio || '16:9'}
                    </span>
                    <span className="theme-well rounded px-2 py-0.5 text-zinc-200">
                      {project.duration || '02:14'}
                    </span>
                  </div>

                  <div className="relative overflow-hidden rounded-xl">
                    {project.mediaUrl && project.mediaType === 'video' ? (
                      <div
                        className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-black ${
                          project.aspectRatio === '9:16'
                            ? 'mx-auto max-w-[270px] aspect-[9/14]'
                            : 'aspect-video'
                        }`}
                      >
                        <video
                          src={project.mediaUrl}
                          poster={project.thumbnailUrl || undefined}
                          muted
                          loop
                          playsInline
                          preload="metadata"
                          onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                          onMouseLeave={(e) => {
                            e.currentTarget.pause();
                            e.currentTarget.currentTime = 0;
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : project.thumbnailUrl && project.mediaType === 'none' ? (
                      <div
                        className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-black ${
                          project.aspectRatio === '9:16'
                            ? 'mx-auto max-w-[270px] aspect-[9/14]'
                            : 'aspect-video'
                        }`}
                      >
                        <img
                          src={project.thumbnailUrl}
                          alt={project.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div
                        className={
                          project.aspectRatio === '9:16' ? 'mx-auto max-w-[270px]' : ''
                        }
                      >
                        <MediaRenderer
                          project={project}
                          onVideoPlay={onVideoPlay}
                          accent={activeTheme.accent}
                        />
                      </div>
                    )}
                  </div>

                  <h3 className="mt-4 text-lg font-semibold tracking-tight sm:text-xl">
                    {project.title}
                  </h3>
                  <p className="mt-1.5 max-w-[56ch] text-xs leading-relaxed text-zinc-400 sm:text-sm">
                    {project.description}
                  </p>
                </div>

                <div className="console-hairline mt-4 space-y-2 border-t pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                    <span>{project.toolTag}</span>
                    <span>{project.role || project.clientYear}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="truncate font-mono text-[10px] text-zinc-500">
                      {project.colorGradeNote || 'Master Graded Cut'}
                    </span>
                    <span
                      className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold uppercase"
                      style={{ color: activeTheme.accent }}
                    >
                      <Play className="h-3 w-3" /> Watch
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 03 / IMAGE-BASED BEFORE / AFTER COLOR GRADING MONITOR & POST PIPELINE */}
      <section id="capabilities" className="scroll-mt-20 sm:scroll-mt-24 space-y-10">
        <Reveal>
          <div className="console-hairline border p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.22em]"
                  style={{ color: activeTheme.accent }}
                >
                  03 / {activeComparison?.comparisonTool || 'DaVinci Resolve Color Suite'}
                </p>
                <h2 className="console-section-title mt-1 font-semibold">
                  {activeComparison?.comparisonTitle || 'Before / After Color Grade Monitor'}
                </h2>
                {activeComparison?.comparisonDescription && (
                  <p className="mt-1.5 max-w-[60ch] text-xs leading-relaxed text-zinc-400 sm:text-sm">
                    {activeComparison.comparisonDescription}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {comparisonProjects.length > 1 && (
                  <div className="theme-well inline-flex flex-wrap rounded-full p-1 font-mono text-[10px]">
                    {comparisonProjects.map((cp) => {
                      const active = activeComparison?.id === cp.id;
                      return (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => setSelectedComparisonId(cp.id)}
                          className={`rounded-full px-3 py-1 transition ${
                            active
                              ? 'theme-pill-active font-semibold text-black'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {cp.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeComparison?.beforeImageUrl && activeComparison?.afterImageUrl && (
                  <span className="theme-well inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs">
                    <SlidersHorizontal
                      className="h-3.5 w-3.5"
                      style={{ color: activeTheme.accent }}
                    />
                    Wipe ({gradeSplit}%)
                  </span>
                )}
              </div>
            </div>

            {activeComparison &&
            activeComparison.beforeImageUrl &&
            activeComparison.afterImageUrl ? (
              <div className="space-y-3">
                <div className="console-dark-surface relative flex min-h-[260px] w-full items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black">
                  {/* Base layer: Graded Image (Right side) */}
                  <img
                    src={activeComparison.afterImageUrl}
                    alt={`${activeComparison.title} — ${activeComparison.afterLabel || 'GRADED'}`}
                    className="block max-h-[540px] w-full object-contain select-none"
                    draggable={false}
                  />

                  {/* Top clipped layer: Raw / Before Image (Left side, pixel-aligned) */}
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    style={{ clipPath: `inset(0 ${100 - gradeSplit}% 0 0)` }}
                  >
                    <img
                      src={activeComparison.beforeImageUrl}
                      alt={`${activeComparison.title} — ${activeComparison.beforeLabel || 'RAW'}`}
                      className="block max-h-[540px] w-full object-contain select-none"
                      draggable={false}
                    />
                  </div>

                  {/* Vertical Divider Line & Handle */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-white shadow-[0_0_12px_rgba(0,0,0,0.8)]"
                    style={{ left: `${gradeSplit}%` }}
                  >
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-black/90 px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-lg">
                      ↔
                    </div>
                  </div>

                  <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded bg-black/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-200">
                    {activeComparison.beforeLabel || 'RAW'}
                  </span>
                  <span
                    className="pointer-events-none absolute bottom-3 right-3 z-20 rounded bg-black/85 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: activeTheme.accent }}
                  >
                    {activeComparison.afterLabel || 'GRADED'}
                  </span>

                  <input
                    type="range"
                    min={2}
                    max={98}
                    value={gradeSplit}
                    onChange={(e) => setGradeSplit(Number(e.target.value))}
                    aria-label="Color grade comparison slider"
                    className="console-focus-ring absolute inset-0 z-30 h-full w-full cursor-ew-resize opacity-0"
                  />
                </div>

                {activeComparison.comparisonMeta && (
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    {activeComparison.comparisonMeta}
                  </p>
                )}
              </div>
            ) : activeComparison &&
              (activeComparison.beforeImageUrl || activeComparison.afterImageUrl) ? (
              /* Graceful Single-Image Fallback */
              <div className="console-dark-surface relative overflow-hidden rounded-xl border border-white/15 bg-black">
                <img
                  src={activeComparison.afterImageUrl || activeComparison.beforeImageUrl}
                  alt={activeComparison.title}
                  className="mx-auto block max-h-[520px] w-full object-contain"
                />
                <span className="absolute bottom-3 left-3 rounded bg-black/85 px-2.5 py-1 font-mono text-[10px] uppercase text-white">
                  {activeComparison.afterImageUrl
                    ? activeComparison.afterLabel || 'GRADED'
                    : activeComparison.beforeLabel || 'RAW'}
                </span>
              </div>
            ) : (
              /* Honest Empty State when no Before/After images uploaded yet */
              <div className="console-hairline flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center">
                <SlidersHorizontal className="h-5 w-5 text-zinc-400" />
                <p className="font-mono text-xs uppercase tracking-wider text-zinc-300">
                  Color Grading Comparison Monitor Ready
                </p>
                <p className="max-w-[54ch] text-xs text-zinc-400">
                  Upload Before (RAW) and After (GRADED) stills on any Video project inside Admin Studio → Portfolio Manager to inspect live side-by-side color grades here.
                </p>
              </div>
            )}
          </div>
        </Reveal>

        {/* Video Post-Production Capabilities & Tools */}
        <div className={`grid gap-4 ${capColsClass}`}>
          {tabContent.capabilities.map((cap, idx) => (
            <Reveal key={cap.title}>
              <div className="surface-card h-full p-5 sm:p-6">
                <span
                  className="font-mono text-[10px] uppercase tracking-widest"
                  style={{ color: activeTheme.accent }}
                >
                  BAY 0{idx + 1}
                </span>
                <h3 className="mt-2 text-base font-semibold">{cap.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  {cap.detail}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <div className="console-hairline flex flex-wrap items-center gap-2 border-t pt-6">
          <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Edit &amp; Grade Pipeline:
          </span>
          {tabContent.tools.map((tool) => (
            <span
              key={tool}
              className="theme-well rounded-full px-3.5 py-1.5 font-mono text-[11px] text-zinc-300"
            >
              {tool}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
