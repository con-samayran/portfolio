'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  // Maps 0..1 scroll progress to 00:00:00:00 -> 00:02:24:00 (24fps)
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
  const [gradeSplit, setGradeSplit] = useState(55);
  const [timecode, setTimecode] = useState('00:00:00:00');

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
      </section>

      {/* 01 / 24FPS KINETIC PRODUCTION TICKER */}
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

      {/* 02 / MASTER SEQUENCE DECK (Bin Grid + Controllable Sequence Strip) */}
      <section id="work" className="space-y-8">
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
            {/* Aspect Ratio Filter */}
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

            {/* Bin Grid vs Sequence Strip Toggle */}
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
                {/* Clean Top Credit Header (No Overlapping Badges) */}
                <div className="mb-3 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  <span style={{ color: activeTheme.accent }}>
                    REEL 0{idx + 1} · {project.aspectRatio || '16:9'}
                  </span>
                  <span className="theme-well rounded px-2 py-0.5 text-zinc-200">
                    {project.duration || '02:14'}
                  </span>
                </div>

                {/* Aspect-Accurate Media Frame */}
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

      {/* 03 / DAVINCI RESOLVE SPLIT-MONITOR COLOR SUITE & POST PIPELINE */}
      <section id="capabilities" className="space-y-10">
        <Reveal>
          <div className="console-hairline border p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.22em]"
                  style={{ color: activeTheme.accent }}
                >
                  03 / DaVinci Resolve Color Suite
                </p>
                <h2 className="console-section-title mt-1 font-semibold">
                  Before / After Color Grade Monitor
                </h2>
              </div>
              <span className="theme-well inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
                Wipe ({gradeSplit}%)
              </span>
            </div>

            <div className="console-dark-surface relative h-64 w-full overflow-hidden rounded-xl border border-white/15 bg-[#08080b] sm:h-80 lg:h-96">
              {/* GRADED SIDE (Right / Base) */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 68% 35%, #f59e0b55, transparent 48%), linear-gradient(155deg, #0d1322 0%, #3b1f14 48%, #9a4a1a 78%, #1c1008 100%)',
                }}
              >
                <svg
                  viewBox="0 0 800 360"
                  preserveAspectRatio="none"
                  className="h-full w-full opacity-75"
                >
                  <circle cx="560" cy="115" r="46" fill="#fbbf24" opacity="0.72" />
                  <path
                    d="M0 280 Q 160 210 340 250 T 640 220 L 800 245 L 800 360 L 0 360 Z"
                    fill="#160c07"
                  />
                  <path
                    d="M0 315 Q 240 265 480 300 T 800 285 L 800 360 L 0 360 Z"
                    fill="#090707"
                  />
                </svg>
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <span className="rounded bg-black/80 px-2.5 py-1 font-mono text-[10px] uppercase text-amber-300">
                    KODAK 2383 GRADED
                  </span>
                </div>
              </div>

              {/* RAW LOG SIDE (Left / Clipped) */}
              <div
                className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white"
                style={{ width: `${gradeSplit}%` }}
              >
                <div
                  className="relative h-full w-full"
                  style={{
                    width: '100vw',
                    maxWidth: 'none',
                    background:
                      'radial-gradient(circle at 68% 35%, #9ca3af33, transparent 48%), linear-gradient(155deg, #3f3f46 0%, #52525b 52%, #3f3f46 100%)',
                  }}
                >
                  <svg
                    viewBox="0 0 800 360"
                    preserveAspectRatio="none"
                    className="h-full w-full opacity-55"
                  >
                    <circle cx="560" cy="115" r="46" fill="#d4d4d8" opacity="0.45" />
                    <path
                      d="M0 280 Q 160 210 340 250 T 640 220 L 800 245 L 800 360 L 0 360 Z"
                      fill="#3f3f46"
                    />
                    <path
                      d="M0 315 Q 240 265 480 300 T 800 285 L 800 360 L 0 360 Z"
                      fill="#27272a"
                    />
                  </svg>
                </div>
                <span className="absolute bottom-3 left-3 whitespace-nowrap rounded bg-black/80 px-2.5 py-1 font-mono text-[10px] uppercase text-zinc-200">
                  RAW S-LOG3 / FLAT
                </span>
              </div>

              {/* Live RGB / Luma Scope Readout */}
              <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 backdrop-blur-md">
                <svg viewBox="0 0 84 24" className="h-4 w-16">
                  <path
                    d={`M2 20 Q 22 ${20 - gradeSplit * 0.14}, 42 ${16 - gradeSplit * 0.08} T 82 ${18 - gradeSplit * 0.12}`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                  />
                  <path
                    d={`M2 21 Q 24 ${19 - gradeSplit * 0.08}, 48 ${17 - gradeSplit * 0.06} T 82 15`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.4"
                    opacity="0.7"
                  />
                </svg>
                <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-300">
                  LUT SCOPE
                </span>
              </div>

              {/* Drag Handle Indicator */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-black/85 px-2 py-1 font-mono text-[10px] text-white shadow-lg"
                style={{ left: `${gradeSplit}%` }}
              >
                ↔
              </div>

              <input
                type="range"
                min={5}
                max={95}
                value={gradeSplit}
                onChange={(e) => setGradeSplit(Number(e.target.value))}
                aria-label="Color grade comparison slider"
                className="console-focus-ring absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>
          </div>
        </Reveal>

        {/* Restored Video Post-Production Capabilities & Tools */}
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
