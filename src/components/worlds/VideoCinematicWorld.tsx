'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Play, SlidersHorizontal } from 'lucide-react';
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

gsap.registerPlugin(ScrollTrigger);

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
  const [gradeSplit, setGradeSplit] = useState(55);
  const [timecode, setTimecode] = useState('00:00:00:00');

  const expId = activeExperienceOverride || experienceStudio.activeVideoExperience;
  const expCfg = experienceStudio.experiences[expId];
  const reducedMotion =
    experienceStudio.reducedMotionOverride === 'force-reduced' ||
    expCfg.reducedMotionBehavior === 'off';
  const featuredProject = projects.find((p) => p.featured) || projects[0] || null;

  const filmstripSectionRef = useRef<HTMLDivElement>(null);
  const filmstripTrackRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  // 2.39:1 Letterbox bars smoothly open as user scrolls past the opening sequence
  const topBarY = useTransform(scrollYProgress, [0, 0.16], ['0%', '-100%']);
  const bottomBarY = useTransform(scrollYProgress, [0, 0.16], ['0%', '100%']);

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

  // GSAP ScrollTrigger Horizontal Filmstrip Showcase (desktop only, respects reduced motion)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isMobile || reduced) return;

    const section = filmstripSectionRef.current;
    const track = filmstripTrackRef.current;
    if (!section || !track) return;

    const ctx = gsap.context(() => {
      const distance = Math.max(0, track.scrollWidth - window.innerWidth + 140);
      if (distance <= 40) return;

      gsap.to(track, {
        x: -distance,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top 14%',
          end: () => `+=${distance}`,
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, [filteredProjects.length, videoFilter]);

  return (
    <div className="space-y-24">
      {/* 2.39:1 LETTERBOX CINEMATIC BARS (Smoothly open on scroll) */}
      <motion.div
        aria-hidden="true"
        style={{ y: topBarY }}
        className="pointer-events-none fixed inset-x-0 top-0 z-30 hidden h-10 bg-black/95 md:block"
      />
      <motion.div
        aria-hidden="true"
        style={{ y: bottomBarY }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden h-10 bg-black/95 md:block"
      />

      {/* FLOATING TIMECODE SCRUBBER (00:00:00:00) */}
      <div className="theme-well fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] tracking-widest text-white shadow-xl backdrop-blur-xl">
        <span
          className="h-2 w-2 animate-pulse rounded-full"
          style={{ backgroundColor: activeTheme.accent }}
        />
        <span>REC · {timecode}</span>
      </div>

      {/* OPENING SEQUENCE: LAZY-LOADED 3D CINEMATIC UNIVERSE */}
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
            document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
          }}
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
        />
      )}

      {/* KINETIC MARQUEE */}
      <div className="theme-well overflow-hidden rounded-full py-2.5">
        <div className="animate-kinetic-marquee font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
          <span className="mx-6">24FPS · KODAK 400D GRADE</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          <span className="mx-6">DAVINCI RESOLVE STUDIO</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          <span className="mx-6">WEDDING HIGHLIGHTS &amp; REELS</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          <span className="mx-6">AFTER EFFECTS MOTION</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          <span className="mx-6">24FPS · KODAK 400D GRADE</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
          <span className="mx-6">DAVINCI RESOLVE STUDIO</span>
          <span className="mx-6" style={{ color: activeTheme.accent }}>●</span>
        </div>
      </div>

      {/* HORIZONTAL SCROLLING FILMSTRIP / TIMELINE SHOWCASE (GSAP ScrollTrigger) */}
      <section id="work" ref={filmstripSectionRef} className="overflow-hidden">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
              style={{ color: activeTheme.accent }}
            >
              01 / 35mm Horizontal Reel
            </p>
            <h2
              className="mt-1.5 text-2xl font-bold uppercase tracking-tight sm:text-4xl"
              style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
            >
              Selected Cuts ({filteredProjects.length})
            </h2>
          </div>

          <div className="theme-well inline-flex rounded-full p-1 font-mono text-[11px]">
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
                className={`rounded-full px-3 py-1 transition ${
                  videoFilter === f.id
                    ? 'theme-pill-active font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div
          ref={filmstripTrackRef}
          className="grid gap-6 md:flex md:w-max md:flex-nowrap md:gap-7"
        >
          {filteredProjects.map((project, idx) => (
            <article
              key={project.id}
              data-cursor="PLAY"
              onClick={() => {
                onSelectLightbox(project);
                onVideoPlay(project);
              }}
              className={`surface-card group flex cursor-pointer flex-col justify-between p-5 transition-transform duration-300 hover:scale-[1.02] md:w-[440px] md:shrink-0 ${
                activeTheme.filmStrip ? 'fx-film-strip' : ''
              }`}
            >
              <div>
                <div className="relative overflow-hidden rounded-xl">
                  {project.mediaUrl && project.mediaType === 'video' ? (
                    <div
                      className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-black ${
                        project.aspectRatio === '9:16' ? 'aspect-[9/14]' : 'aspect-video'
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
                    <MediaRenderer project={project} onVideoPlay={onVideoPlay} />
                  )}

                  {/* Subtle vignette lift on hover */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-15" />

                  <div className="pointer-events-none absolute left-3 top-3 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                    REEL 0{idx + 1}
                  </div>
                  <div className="pointer-events-none absolute right-3 top-3 rounded bg-black/75 px-2 py-0.5 font-mono text-[10px] text-white">
                    {project.duration || '02:14'}
                  </div>
                </div>

                <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">
                  {project.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {project.description}
                </p>
              </div>

              {/* Tiny Film-Credit Monospace Metadata */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <span>{project.toolTag}</span>
                <span>{project.role || project.clientYear}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* BEFORE / AFTER COLOR GRADE DRAG SLIDER */}
      <section id="capabilities" className="space-y-12">
        <Reveal>
          <div className="surface-card p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p
                  className="font-mono text-[11px] uppercase tracking-[0.2em]"
                  style={{ color: activeTheme.accent }}
                >
                  02 / DaVinci Resolve Color Suite
                </p>
                <h2 className="mt-1 text-xl font-semibold sm:text-2xl">
                  Before / After Color Grade Comparison
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Drag ({gradeSplit}%)
              </span>
            </div>

            <div className="relative h-60 w-full overflow-hidden rounded-xl border border-white/10 sm:h-80">
              <div
                className="absolute inset-0 flex items-end justify-end p-4"
                style={{
                  background:
                    'linear-gradient(135deg, #1a120b 0%, #78350f 45%, #0f172a 100%)',
                }}
              >
                <span className="rounded bg-black/75 px-2.5 py-1 font-mono text-[10px] uppercase text-amber-300">
                  KODAK 2383 GRADED
                </span>
              </div>

              <div
                className="absolute inset-y-0 left-0 flex items-end justify-start overflow-hidden border-r-2 border-white p-4"
                style={{
                  width: `${gradeSplit}%`,
                  background:
                    'linear-gradient(135deg, #3f3f46 0%, #52525b 50%, #27272a 100%)',
                }}
              >
                <span className="whitespace-nowrap rounded bg-black/75 px-2.5 py-1 font-mono text-[10px] uppercase text-zinc-300">
                  RAW S-LOG3 / FLAT
                </span>
              </div>

              <input
                type="range"
                min={5}
                max={95}
                value={gradeSplit}
                onChange={(e) => setGradeSplit(Number(e.target.value))}
                aria-label="Color grade comparison slider"
                className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>
          </div>
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2">
          {tabContent.capabilities.map((cap) => (
            <Reveal key={cap.title}>
              <div className="surface-card h-full p-6">
                <h3 className="text-base font-semibold">{cap.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  {cap.detail}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
