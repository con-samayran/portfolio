'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  Figma,
  FileText,
  Monitor,
  ScanLine,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ExperienceStudioConfig,
  Project,
  ProjectDeviceMedia,
  ResumeConfig,
  SmartphoneMediaItem,
  TabContent,
  UiuxExperienceId,
  ViewThemeConfig,
} from '@/types/portfolio';
import { MediaRenderer } from '@/components/MediaRenderer';
import { SmartphoneHero } from '@/components/SmartphoneHero';
import { MagneticButton } from '@/components/motion/MagneticButton';
import { DEFAULT_EXPERIENCE_STUDIO } from '@/lib/experiences';

const DigitalAtelierScene = dynamic(
  () =>
    import('@/components/experiences/uiux/DigitalAtelierScene').then(
      (m) => m.DigitalAtelierScene
    ),
  { ssr: false }
);
const SpatialMuseumScene = dynamic(
  () =>
    import('@/components/experiences/uiux/SpatialMuseumScene').then(
      (m) => m.SpatialMuseumScene
    ),
  { ssr: false }
);
const LivingMatterScene = dynamic(
  () =>
    import('@/components/experiences/uiux/LivingMatterScene').then(
      (m) => m.LivingMatterScene
    ),
  { ssr: false }
);
const KineticMonolithScene = dynamic(
  () =>
    import('@/components/experiences/uiux/KineticMonolithScene').then(
      (m) => m.KineticMonolithScene
    ),
  { ssr: false }
);

interface UiuxEditorialWorldProps {
  displayName: string;
  tabContent: TabContent;
  projects: Project[];
  resume: ResumeConfig;
  activeTheme: ViewThemeConfig;
  heroSmartphoneMedia?: SmartphoneMediaItem[];
  experienceStudio?: ExperienceStudioConfig;
  activeExperienceOverride?: UiuxExperienceId;
  isBento: boolean;
  onResumeDownload: () => void;
  onOpenFigma: (url: string) => void;
}

const PROCESS_STEPS = [
  {
    title: 'Discover & Research',
    focus: 'Contextual interviews, heuristic teardowns, and friction mapping before touching pixels.',
  },
  {
    title: 'Architecture & Flows',
    focus: 'Information hierarchy, edge-case states, and zero-dead-end navigation blueprints.',
  },
  {
    title: 'Wireframes',
    focus: 'Low-glare structural wireframes validating thumb zones and cognitive load early.',
  },
  {
    title: 'Design System',
    focus: 'Tokenized color, spacing, elevation, and responsive component primitives in Figma.',
  },
  {
    title: 'Hi-Fi Prototype',
    focus: 'Interactive spring-physics prototypes tested across real mobile and desktop viewports.',
  },
  {
    title: 'Ship & Measure',
    focus: 'Engineer-ready specs, QA polish, and post-launch retention and task-speed telemetry.',
  },
];

function getGridColumnsClass(count: number, isBento: boolean): string {
  if (count <= 1) return 'grid grid-cols-1 gap-5';
  if (count === 2) return 'grid grid-cols-1 gap-5 md:grid-cols-2';
  if (count === 3 && !isBento) return 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3';
  if (isBento) return 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3';
  return 'grid grid-cols-1 gap-5 md:grid-cols-2';
}

function getCardSpanClass(
  idx: number,
  total: number,
  featured: boolean,
  isBento: boolean
): string {
  if (total === 3) {
    if (idx === 0) return 'md:col-span-2 xl:col-span-1';
    return '';
  }
  if (isBento && featured && total >= 4) {
    return 'md:col-span-2';
  }
  return '';
}

function SpotlightBentoCard({
  children,
  accent,
  className = '',
}: {
  children: React.ReactNode;
  accent: string;
  className?: string;
}) {
  const [spot, setSpot] = useState({ x: -200, y: -200, active: false });

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setSpot({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        });
      }}
      onMouseLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
      className={`surface-card relative overflow-hidden p-5 sm:p-6 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, ${accent}20, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function sortDeviceShots(list: ProjectDeviceMedia[] | undefined): ProjectDeviceMedia[] {
  const enabled = (list || []).filter((s) => s.enabled && s.url);
  return [...enabled].sort((a, b) => {
    if (Boolean(a.isDefault) !== Boolean(b.isDefault)) return a.isDefault ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });
}

function ProjectDevicePreviewModal({
  project,
  accent,
}: {
  project: Project;
  accent: string;
}) {
  const webShots = useMemo(
    () =>
      project.desktopPreviewEnabled === false
        ? []
        : sortDeviceShots(project.desktopScreenshots),
    [project.desktopPreviewEnabled, project.desktopScreenshots]
  );
  const mobileShots = useMemo(
    () =>
      project.mobilePreviewEnabled === false
        ? []
        : sortDeviceShots(project.mobileScreenshots),
    [project.mobilePreviewEnabled, project.mobileScreenshots]
  );

  const hasWeb = webShots.length > 0;
  const hasMobile = mobileShots.length > 0;

  const initialDevice: 'web' | 'mobile' =
    project.defaultPreviewDevice === 'mobile' && hasMobile
      ? 'mobile'
      : hasWeb
      ? 'web'
      : hasMobile
      ? 'mobile'
      : 'web';

  const [device, setDevice] = useState<'web' | 'mobile'>(initialDevice);
  const [slideIdx, setSlideIdx] = useState(0);

  if (!hasWeb && !hasMobile) {
    return <MediaRenderer project={project} accent={accent} />;
  }

  const activeList = device === 'mobile' && hasMobile ? mobileShots : webShots;
  const safeIdx = activeList.length > 0 ? slideIdx % activeList.length : 0;
  const currentShot = activeList[safeIdx];

  return (
    <div className="space-y-4">
      {/* Device Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-white/15 bg-black/70 p-1">
          {hasWeb && (
            <button
              type="button"
              onClick={() => {
                setDevice('web');
                setSlideIdx(0);
              }}
              className={`console-focus-ring inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] transition ${
                device === 'web'
                  ? 'font-semibold text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
              style={device === 'web' ? { backgroundColor: accent } : undefined}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Web ({webShots.length})</span>
            </button>
          )}
          {hasMobile && (
            <button
              type="button"
              onClick={() => {
                setDevice('mobile');
                setSlideIdx(0);
              }}
              className={`console-focus-ring inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] transition ${
                device === 'mobile'
                  ? 'font-semibold text-black'
                  : 'text-zinc-300 hover:text-white'
              }`}
              style={device === 'mobile' ? { backgroundColor: accent } : undefined}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile ({mobileShots.length})</span>
            </button>
          )}
        </div>

        {activeList.length > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i - 1 + activeList.length) % activeList.length)}
              aria-label="Previous screenshot"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 hover:border-white/40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono text-[11px] text-zinc-400">
              {safeIdx + 1} / {activeList.length}
            </span>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => (i + 1) % activeList.length)}
              aria-label="Next screenshot"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-200 hover:border-white/40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Preview Surface */}
      <AnimatePresence mode="wait" initial={false}>
        {device === 'web' && currentShot ? (
          <motion.div
            key={`web-${currentShot.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24 }}
            className="overflow-hidden rounded-xl border border-white/15 bg-[#07080b]"
          >
            {/* Sleek Browser Chrome */}
            <div className="flex items-center justify-between border-b border-white/10 bg-black/70 px-3.5 py-2">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              </div>
              <span className="truncate font-mono text-[10px] text-zinc-400">
                {currentShot.caption || `${project.title} — Desktop View`}
              </span>
              <span className="font-mono text-[9px] uppercase text-zinc-500">WEB</span>
            </div>
            <div className="relative aspect-video w-full bg-black">
              <img
                src={currentShot.url}
                alt={currentShot.caption || `${project.title} desktop view`}
                className="h-full w-full object-contain"
              />
            </div>
          </motion.div>
        ) : currentShot ? (
          <motion.div
            key={`mobile-${currentShot.id}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24 }}
            className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#050608] py-6 px-4"
          >
            <div
              className="relative w-[220px] sm:w-[250px] aspect-[9/19.2] rounded-[36px] p-[8px] shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
              style={{
                background:
                  'linear-gradient(145deg, rgba(255,255,255,0.2) 0%, rgba(36,38,46,0.95) 30%, rgba(14,15,20,0.98) 100%)',
              }}
            >
              <div className="relative h-full w-full overflow-hidden rounded-[29px] border border-white/10 bg-black">
                <div className="pointer-events-none absolute left-1/2 top-2 z-20 h-4 w-16 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
                <img
                  src={currentShot.url}
                  alt={currentShot.caption || `${project.title} mobile view`}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            {currentShot.caption && (
              <p className="mt-3 font-mono text-[11px] text-zinc-400">{currentShot.caption}</p>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function UiuxEditorialWorld({
  displayName,
  tabContent,
  projects,
  resume,
  activeTheme,
  heroSmartphoneMedia = [],
  experienceStudio = DEFAULT_EXPERIENCE_STUDIO,
  activeExperienceOverride,
  isBento,
  onResumeDownload,
  onOpenFigma,
}: UiuxEditorialWorldProps) {
  const [activeCaseStudy, setActiveCaseStudy] = useState<Project | null>(null);
  const [globalXray, setGlobalXray] = useState(false);
  const [cardXrayIds, setCardXrayIds] = useState<Record<string, boolean>>({});
  const [selectedStep, setSelectedStep] = useState(0);

  const expId = activeExperienceOverride || experienceStudio.activeUiuxExperience;
  const expCfg = experienceStudio.experiences[expId];
  const reducedMotion =
    experienceStudio.reducedMotionOverride === 'force-reduced' ||
    expCfg.reducedMotionBehavior === 'off';
  const featuredProject = projects.find((p) => p.featured) || projects[0] || null;

  function isCardXray(id: string): boolean {
    return cardXrayIds[id] !== undefined ? cardXrayIds[id] : globalXray;
  }

  function toggleCardXray(id: string) {
    setCardXrayIds((prev) => ({
      ...prev,
      [id]: !isCardXray(id),
    }));
  }

  function handleGlobalXrayToggle() {
    const allActive = projects.length > 0 && projects.every((p) => isCardXray(p.id));
    setGlobalXray(!allActive);
    setCardXrayIds({});
  }

  const stageDock = (
    <div className="border-t border-white/15 bg-black/80 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-10">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-200">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: activeTheme.accent,
                boxShadow: `0 0 10px ${activeTheme.accent}`,
              }}
            />
            {tabContent.availabilityBadge}
          </span>
          <span className="hidden font-mono text-[10px] uppercase tracking-widest text-zinc-400 sm:inline">
            SPEC · 12-COL FLUID
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleGlobalXrayToggle}
            aria-pressed={globalXray}
            data-cursor="X-RAY"
            className={`console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-wider transition ${
              globalXray
                ? 'border-transparent font-semibold text-black'
                : 'border-white/20 bg-white/[0.04] text-zinc-200 hover:border-white/40'
            }`}
            style={globalXray ? { backgroundColor: activeTheme.accent } : undefined}
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>{globalXray ? 'X-Ray Spec: ON' : 'Inspect Blueprints'}</span>
          </button>

          <MagneticButton
            href="#work"
            dataCursor="VIEW"
            style={{ backgroundColor: activeTheme.accent }}
            className="tactile-btn console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-black hover:opacity-90"
          >
            Case Studies
            <ArrowUpRight className="h-3.5 w-3.5" />
          </MagneticButton>

          {resume.fileUrl ? (
            <MagneticButton
              href={resume.fileUrl}
              download={resume.fileType !== 'link' ? resume.fileName : undefined}
              target="_blank"
              rel="noreferrer"
              onClick={onResumeDownload}
              dataCursor="CV"
              className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white hover:border-white/40"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Resume</span>
            </MagneticButton>
          ) : (
            <MagneticButton
              href="#contact"
              dataCursor="HIRE"
              className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.05] px-4 py-1.5 text-xs font-medium text-white hover:border-white/40"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Request CV</span>
            </MagneticButton>
          )}
        </div>
      </div>
    </div>
  );

  const capColsClass =
    tabContent.capabilities.length === 3
      ? 'grid-cols-1 md:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className="space-y-16 sm:space-y-24">
      {/* 00 / UI/UX HERO STAGE (Interactive Smartphone Mockup Default + Preserved Preview Override) */}
      <section aria-label="UI/UX Interactive Showcase Stage">
        {activeExperienceOverride ? (
          <>
            {expId === 'digital-atelier' && (
              <DigitalAtelierScene
                themeConfig={expCfg}
                performanceMode={experienceStudio.performanceMode}
                mobileQualityMode={experienceStudio.mobileQualityMode}
                reducedMotion={reducedMotion}
                displayName={displayName}
                headline={tabContent.headline}
                bio={tabContent.bio}
                projects={projects}
                onSelectProject={setActiveCaseStudy}
                accent={activeTheme.accent}
                stageFooter={stageDock}
              />
            )}
            {expId === 'spatial-museum' && (
              <SpatialMuseumScene
                themeConfig={expCfg}
                performanceMode={experienceStudio.performanceMode}
                mobileQualityMode={experienceStudio.mobileQualityMode}
                reducedMotion={reducedMotion}
                displayName={displayName}
                headline={tabContent.headline}
                projects={projects}
                onSelectProject={setActiveCaseStudy}
                accent={activeTheme.accent}
                stageFooter={stageDock}
              />
            )}
            {expId === 'living-matter' && (
              <LivingMatterScene
                themeConfig={expCfg}
                performanceMode={experienceStudio.performanceMode}
                mobileQualityMode={experienceStudio.mobileQualityMode}
                reducedMotion={reducedMotion}
                displayName={displayName}
                headline={tabContent.headline}
                featuredProject={featuredProject}
                onSelectProject={setActiveCaseStudy}
                accent={activeTheme.accent}
                stageFooter={stageDock}
              />
            )}
            {expId === 'kinetic-monolith' && (
              <KineticMonolithScene
                themeConfig={expCfg}
                performanceMode={experienceStudio.performanceMode}
                mobileQualityMode={experienceStudio.mobileQualityMode}
                reducedMotion={reducedMotion}
                displayName={displayName}
                headline={tabContent.headline}
                projects={projects}
                onSelectProject={setActiveCaseStudy}
                accent={activeTheme.accent}
                stageFooter={stageDock}
              />
            )}
          </>
        ) : (
          <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#06070a]">
            {/* Subtle Architectural Grid & Controlled Theme Accent Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25 xray-blueprint-grid"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-55"
              style={{
                background: `radial-gradient(circle at 78% 35%, ${activeTheme.accent}24, transparent 52%)`,
              }}
            />

            <div className="relative z-10 grid items-center gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-12">
              <div className="space-y-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
                    {displayName} · UI/UX PRODUCT DESIGN
                  </span>
                </div>

                <h1 className="console-display font-bold text-white">
                  {tabContent.headline}
                </h1>
                <p className="max-w-[56ch] text-xs leading-relaxed text-zinc-300/90 sm:text-sm lg:text-base">
                  {tabContent.bio}
                </p>

                {projects.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {projects.slice(0, 3).map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setActiveCaseStudy(p)}
                        data-cursor="VIEW"
                        className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 font-mono text-[10px] text-white backdrop-blur-md transition hover:border-white/45"
                      >
                        <span style={{ color: activeTheme.accent }}>0{idx + 1}</span>
                        <span>{p.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <SmartphoneHero
                  media={heroSmartphoneMedia}
                  accent={activeTheme.accent}
                  displayName={displayName}
                  projects={projects}
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            {stageDock}
          </div>
        )}
      </section>

      {/* 01 / IMPACT TELEMETRY LEDGER */}
      {tabContent.impactMetrics && tabContent.impactMetrics.length > 0 && (
        <section aria-label="Impact metrics">
          <div className="console-hairline grid grid-cols-2 divide-x divide-y border sm:grid-cols-4 sm:divide-y-0">
            {tabContent.impactMetrics.map((m, idx) => (
              <div key={m.label} className="console-hairline p-4 sm:p-6 lg:p-7">
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  METRIC 0{idx + 1}
                </span>
                <p
                  className="mt-2 font-mono text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl"
                  style={{ color: activeTheme.accent }}
                >
                  {m.value}
                </p>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 02 / SELECTED CASE STUDIES (Specimen & X-Ray Blueprint Toggle + Web/Mobile Preview Badge) */}
      <section id="work" className="scroll-mt-20 sm:scroll-mt-24 space-y-8">
        <div className="console-hairline flex flex-wrap items-end justify-between gap-4 border-b pb-5">
          <div>
            <p
              className="font-mono text-[11px] font-medium uppercase tracking-[0.22em]"
              style={{ color: activeTheme.accent }}
            >
              02 / Selected Case Studies
            </p>
            <h2 className="console-section-title mt-1.5 font-semibold">
              Product Systems &amp; Interfaces ({projects.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleGlobalXrayToggle}
              aria-pressed={globalXray}
              data-cursor="X-RAY"
              className={`theme-well console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition ${
                globalXray ? 'theme-pill-active font-semibold' : 'text-zinc-300'
              }`}
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>{globalXray ? 'Viewing X-Ray Specs' : 'Toggle All X-Ray Specs'}</span>
            </button>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="console-hairline border p-8 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
              No UI/UX case studies are currently visible.
            </p>
          </div>
        ) : (
          <div className={getGridColumnsClass(projects.length, isBento)}>
            {projects.map((project, idx) => {
              const xrayActive = isCardXray(project.id);
              const spanClass = getCardSpanClass(
                idx,
                projects.length,
                project.featured,
                isBento
              );

              const hasWebShots =
                project.desktopPreviewEnabled !== false &&
                sortDeviceShots(project.desktopScreenshots).length > 0;
              const hasMobileShots =
                project.mobilePreviewEnabled !== false &&
                sortDeviceShots(project.mobileScreenshots).length > 0;
              const cardPosterUrl =
                project.thumbnailUrl ||
                (project.defaultPreviewDevice === 'mobile' && hasMobileShots
                  ? sortDeviceShots(project.mobileScreenshots)[0]?.url
                  : hasWebShots
                  ? sortDeviceShots(project.desktopScreenshots)[0]?.url
                  : '');

              return (
                <motion.article
                  key={project.id}
                  layoutId={`case-card-${project.id}`}
                  initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.4,
                    delay: reducedMotion ? 0 : idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => setActiveCaseStudy(project)}
                  data-cursor="VIEW"
                  className={`surface-card group flex h-full cursor-pointer flex-col justify-between p-5 sm:p-6 ${spanClass}`}
                >
                  <div>
                    <div className="mb-3.5 flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                        SPECIMEN 0{idx + 1} · {project.clientYear}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCardXray(project.id);
                        }}
                        aria-pressed={xrayActive}
                        data-cursor="X-RAY"
                        className={`console-focus-ring inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-wider transition ${
                          xrayActive
                            ? 'border-transparent font-semibold text-black'
                            : 'theme-well text-zinc-300 hover:border-white/35'
                        }`}
                        style={xrayActive ? { backgroundColor: activeTheme.accent } : undefined}
                      >
                        {xrayActive ? (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>Visual</span>
                          </>
                        ) : (
                          <>
                            <ScanLine className="h-3 w-3" />
                            <span>X-Ray Spec</span>
                          </>
                        )}
                      </button>
                    </div>

                    {xrayActive ? (
                      <div className="console-dark-surface xray-blueprint-grid console-hairline flex min-h-[235px] w-full flex-col justify-between rounded-xl border bg-black/75 p-3.5 text-left sm:aspect-video">
                        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                          <span
                            className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-wider"
                            style={{ color: activeTheme.accent }}
                          >
                            SPEC // {project.toolTag}
                          </span>
                          {project.metrics && (
                            <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] text-white">
                              {project.metrics}
                            </span>
                          )}
                        </div>
                        <div className="my-auto grid gap-1.5 py-1.5 text-[10.5px] leading-snug">
                          <div>
                            <span className="font-mono text-[8.5px] uppercase tracking-wider text-zinc-500">
                              01 PROBLEM
                            </span>
                            <p className="text-zinc-200 line-clamp-2">
                              {project.problem ||
                                'Reducing user friction across dense multi-screen workflows.'}
                            </p>
                          </div>
                          <div>
                            <span className="font-mono text-[8.5px] uppercase tracking-wider text-zinc-500">
                              02 PROCESS
                            </span>
                            <p className="text-zinc-300 line-clamp-2">
                              {project.process ||
                                'Wireframes, tokenized UI system, and interactive Figma testing.'}
                            </p>
                          </div>
                          <div>
                            <span className="font-mono text-[8.5px] uppercase tracking-wider text-zinc-500">
                              03 OUTCOME
                            </span>
                            <p className="font-medium text-white line-clamp-2">
                              {project.outcome ||
                                'Delivered high-contrast production system with measurable gains.'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-white/10 pt-1.5 font-mono text-[9px] uppercase text-zinc-400">
                          <span>CLICK CARD FOR FULL DOSSIER</span>
                          {project.figmaUrl && (
                            <span style={{ color: activeTheme.accent }}>FIGMA READY ↗</span>
                          )}
                        </div>
                      </div>
                    ) : cardPosterUrl && project.mediaType === 'none' ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.1] bg-zinc-950">
                        <img
                          src={cardPosterUrl}
                          alt={project.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    ) : (
                      <MediaRenderer project={project} accent={activeTheme.accent} />
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="theme-well rounded-md px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-300">
                          {project.toolTag}
                        </span>
                        {(hasWebShots || hasMobileShots) && (
                          <span className="theme-well inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[9px] uppercase text-zinc-300">
                            {hasWebShots && <Monitor className="h-2.5 w-2.5" />}
                            {hasMobileShots && <Smartphone className="h-2.5 w-2.5" />}
                            <span>
                              {hasWebShots && hasMobileShots
                                ? 'Web + Mobile'
                                : hasWebShots
                                ? 'Web'
                                : 'Mobile'}
                            </span>
                          </span>
                        )}
                      </div>
                      {project.metrics && (
                        <span
                          className="rounded-md px-2.5 py-0.5 font-mono text-[10px] font-semibold text-black"
                          style={{ backgroundColor: activeTheme.accent }}
                        >
                          {project.metrics}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-3.5 text-xl font-semibold tracking-tight sm:text-2xl">
                      {project.title}
                    </h3>
                    <p className="mt-1.5 max-w-[60ch] text-xs leading-relaxed text-zinc-400 sm:text-sm">
                      {project.description}
                    </p>
                  </div>

                  <div className="console-hairline mt-5 flex items-center justify-between border-t pt-4 text-xs">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                      {project.featured ? 'Featured System' : 'Case Study'}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-medium"
                      style={{ color: activeTheme.accent }}
                    >
                      Open Dossier <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* 03 / SYSTEMATIC CRAFT, INTERACTIVE PROCESS RULER & TOOL MATRIX */}
      <section id="capabilities" className="scroll-mt-20 sm:scroll-mt-24 space-y-10">
        <div className="console-hairline flex flex-wrap items-end justify-between gap-4 border-b pb-5">
          <div>
            <p
              className="font-mono text-[11px] font-medium uppercase tracking-[0.22em]"
              style={{ color: activeTheme.accent }}
            >
              03 / Craft Architecture &amp; Stack
            </p>
            <h2 className="console-section-title mt-1.5 font-semibold">
              Design Process &amp; Capabilities
            </h2>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            SELECT A STAGE TO INSPECT FOCUS
          </span>
        </div>

        {/* Interactive 6-Step Process Ruler */}
        <div className="console-hairline overflow-hidden border">
          <div className="console-hairline grid grid-cols-2 divide-x divide-y sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
            {PROCESS_STEPS.map((step, i) => {
              const active = selectedStep === i;
              return (
                <button
                  key={step.title}
                  type="button"
                  onClick={() => setSelectedStep(i)}
                  aria-pressed={active}
                  style={{
                    borderTop: active
                      ? `2px solid ${activeTheme.accent}`
                      : '2px solid transparent',
                  }}
                  className={`console-hairline console-focus-ring flex min-h-[76px] flex-col justify-between p-4 text-left transition ${
                    active ? 'theme-well' : 'hover:opacity-90'
                  }`}
                >
                  <span
                    className="font-mono text-[10px] font-semibold"
                    style={{ color: active ? activeTheme.accent : undefined }}
                  >
                    0{i + 1}
                  </span>
                  <span
                    className={`mt-2 text-xs leading-snug ${
                      active ? 'font-bold' : 'font-medium opacity-80'
                    }`}
                  >
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="console-hairline theme-well flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-6">
            <span
              className="font-mono text-[10px] uppercase tracking-widest"
              style={{ color: activeTheme.accent }}
            >
              STAGE 0{selectedStep + 1} · {PROCESS_STEPS[selectedStep].title}
            </span>
            <p className="text-xs text-zinc-300 sm:text-sm">
              {PROCESS_STEPS[selectedStep].focus}
            </p>
          </div>
        </div>

        {/* Balanced Capability Matrix */}
        <div className={`grid gap-4 ${capColsClass}`}>
          {tabContent.capabilities.map((cap, idx) => (
            <SpotlightBentoCard key={cap.title} accent={activeTheme.accent}>
              <span
                className="font-mono text-[10px] uppercase tracking-widest"
                style={{ color: activeTheme.accent }}
              >
                CAP 0{idx + 1}
              </span>
              <h3 className="mt-2 text-base font-semibold">{cap.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                {cap.detail}
              </p>
            </SpotlightBentoCard>
          ))}
        </div>

        {/* Tools Matrix */}
        <div className="console-hairline flex flex-wrap items-center gap-2 border-t pt-6">
          <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Tools &amp; Systems:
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

      {/* EXPANDABLE CASE STUDY MODAL WITH WEB / MOBILE DEVICE SWITCHER */}
      <AnimatePresence>
        {activeCaseStudy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveCaseStudy(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-xl sm:p-6"
          >
            <motion.div
              layoutId={`case-card-${activeCaseStudy.id}`}
              onClick={(e) => e.stopPropagation()}
              className="oled-card max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl p-5 sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="theme-well rounded-md px-2.5 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
                      {activeCaseStudy.toolTag}
                    </span>
                    {activeCaseStudy.metrics && (
                      <span
                        className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold text-black"
                        style={{ backgroundColor: activeTheme.accent }}
                      >
                        {activeCaseStudy.metrics}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-2xl font-bold tracking-tight text-white">
                    {activeCaseStudy.title}
                  </h3>
                  <p className="mt-1 font-mono text-xs text-zinc-400">
                    {activeCaseStudy.clientYear}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveCaseStudy(null)}
                  aria-label="Close case study"
                  className="console-focus-ring inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5">
                <ProjectDevicePreviewModal
                  key={activeCaseStudy.id}
                  project={activeCaseStudy}
                  accent={activeTheme.accent}
                />
              </div>

              <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                {activeCaseStudy.description}
              </p>

              <div className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    01 · Problem
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {activeCaseStudy.problem ||
                      'Fragmented user journeys and high cognitive friction in existing flows.'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    02 · Research &amp; Wireframes
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {activeCaseStudy.process ||
                      'User interviews, low-fidelity wireframes, and tokenized OLED component design.'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    03 · Final UI &amp; Impact
                  </span>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {activeCaseStudy.outcome ||
                      'Delivered high-contrast production system with measurable retention gains.'}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
                {activeCaseStudy.figmaUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = activeCaseStudy.figmaUrl!;
                      setActiveCaseStudy(null);
                      onOpenFigma(url);
                    }}
                    style={{ backgroundColor: activeTheme.accent }}
                    className="console-focus-ring inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-black"
                  >
                    <Figma className="h-3.5 w-3.5" />
                    Interactive Figma Prototype
                  </button>
                )}
                {activeCaseStudy.externalUrl && (
                  <a
                    href={activeCaseStudy.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="console-focus-ring inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Open Case Link <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
