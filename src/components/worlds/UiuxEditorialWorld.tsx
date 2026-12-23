'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Download,
  ExternalLink,
  Figma,
  FileText,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ExperienceStudioConfig,
  Project,
  ResumeConfig,
  TabContent,
  UiuxExperienceId,
  ViewThemeConfig,
} from '@/types/portfolio';
import { MediaRenderer } from '@/components/MediaRenderer';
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
  experienceStudio?: ExperienceStudioConfig;
  activeExperienceOverride?: UiuxExperienceId;
  isBento: boolean;
  onResumeDownload: () => void;
  onOpenFigma: (url: string) => void;
}

const PROCESS_STEPS = [
  'Discover & Research',
  'Architecture & Flows',
  'Wireframes',
  'Design System',
  'Hi-Fi Prototype',
  'Ship & Measure',
];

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
      className={`surface-card relative overflow-hidden p-6 ${className}`}
    >
      {/* Subtle spotlight border/surface glow following cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, ${accent}22, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

export function UiuxEditorialWorld({
  displayName,
  tabContent,
  projects,
  resume,
  activeTheme,
  experienceStudio = DEFAULT_EXPERIENCE_STUDIO,
  activeExperienceOverride,
  isBento,
  onResumeDownload,
  onOpenFigma,
}: UiuxEditorialWorldProps) {
  const [activeCaseStudy, setActiveCaseStudy] = useState<Project | null>(null);
  const expId = activeExperienceOverride || experienceStudio.activeUiuxExperience;
  const expCfg = experienceStudio.experiences[expId];
  const reducedMotion =
    experienceStudio.reducedMotionOverride === 'force-reduced' ||
    expCfg.reducedMotionBehavior === 'off';
  const featuredProject = projects.find((p) => p.featured) || projects[0] || null;

  return (
    <div className="space-y-28">
      {/* IMMERSIVE 3D UI/UX EXPERIENCE STAGE (Lazy-loaded per active theme only) */}
      <section className="space-y-5">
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
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="theme-well inline-flex items-center gap-2.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: activeTheme.accent,
                boxShadow: `0 0 10px ${activeTheme.accent}`,
              }}
            />
            {tabContent.availabilityBadge}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <MagneticButton
              href="#work"
              dataCursor="VIEW"
              style={{ backgroundColor: activeTheme.accent }}
              className="tactile-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-black hover:opacity-90"
            >
              View Case Studies
              <ArrowUpRight className="h-4 w-4" />
            </MagneticButton>

            {resume.fileUrl ? (
              <MagneticButton
                href={resume.fileUrl}
                download={resume.fileType !== 'link' ? resume.fileName : undefined}
                target="_blank"
                rel="noreferrer"
                onClick={onResumeDownload}
                dataCursor="CV"
                className="theme-btn-secondary tactile-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-white hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                Download Resume
              </MagneticButton>
            ) : (
              <MagneticButton
                href="#contact"
                dataCursor="HIRE"
                className="theme-btn-secondary tactile-btn inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium text-white hover:opacity-90"
              >
                <FileText className="h-3.5 w-3.5" />
                Request Resume
              </MagneticButton>
            )}
          </div>
        </div>
      </section>

      {/* STICKY RESUME DOWNLOAD BAR */}
      <div className="fixed bottom-5 left-5 z-40 hidden sm:block">
        {resume.fileUrl ? (
          <MagneticButton
            href={resume.fileUrl}
            download={resume.fileType !== 'link' ? resume.fileName : undefined}
            target="_blank"
            rel="noreferrer"
            onClick={onResumeDownload}
            dataCursor="CV"
            className="theme-well tactile-btn inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-xl hover:border-white/30"
          >
            <Download className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
            <span>Resume PDF</span>
          </MagneticButton>
        ) : (
          <MagneticButton
            href="#contact"
            dataCursor="HIRE"
            className="theme-well tactile-btn inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-xl hover:border-white/30"
          >
            <FileText className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
            <span>Hire / Request CV</span>
          </MagneticButton>
        )}
      </div>

      {/* IMPACT METRICS BAR */}
      {tabContent.impactMetrics && tabContent.impactMetrics.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-2 gap-4 sm:grid-cols-4"
        >
          {tabContent.impactMetrics.map((m) => (
            <div key={m.label} className="surface-card p-5">
              <p
                className="text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: activeTheme.accent }}
              >
                {m.value}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                {m.label}
              </p>
            </div>
          ))}
        </motion.div>
      )}

      {/* CASE STUDIES (Staggered Entrance + layoutId Expandable Drawer/Modal) */}
      <section id="work">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p
              className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
              style={{ color: activeTheme.accent }}
            >
              01 / Selected Case Studies
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-4xl">
              Product Thinking &amp; Systems ({projects.length})
            </h2>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            CLICK ANY CARD TO EXPAND CASE STUDY
          </span>
        </div>

        <div className={isBento ? 'bento-grid' : 'grid gap-6 md:grid-cols-2'}>
          {projects.map((project, idx) => (
            <motion.article
              key={project.id}
              layoutId={`case-card-${project.id}`}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: idx * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              onClick={() => setActiveCaseStudy(project)}
              data-cursor="VIEW"
              className={`surface-card group flex h-full cursor-pointer flex-col justify-between p-5 sm:p-6 ${
                isBento && project.featured ? 'bento-span-featured' : ''
              }`}
            >
              <div>
                <MediaRenderer project={project} />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="theme-well rounded-md px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-zinc-300">
                    {project.toolTag}
                  </span>
                  <div className="flex items-center gap-2">
                    {project.metrics && (
                      <span
                        className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold text-black"
                        style={{ backgroundColor: activeTheme.accent }}
                      >
                        {project.metrics}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-zinc-500">
                      {project.clientYear}
                    </span>
                  </div>
                </div>

                <h3 className="mt-3.5 text-xl font-semibold tracking-tight">
                  {project.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                  {project.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  {project.featured ? 'Featured Case Study' : 'Case Study'}
                </span>
                <span
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-medium"
                  style={{ color: activeTheme.accent }}
                >
                  Open Breakdown <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* BENTO SKILLS/TOOLS WITH SPOTLIGHT BORDER GLOW + 6-STEP PROCESS */}
      <section id="capabilities" className="space-y-12">
        <div>
          <p
            className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
            style={{ color: activeTheme.accent }}
          >
            02 / Capabilities &amp; Bento Stack
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">
            Systematic Craft &amp; Tooling
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PROCESS_STEPS.map((step, i) => (
            <div key={step} className="surface-card p-4">
              <span
                className="block font-mono text-[10px] font-semibold"
                style={{ color: activeTheme.accent }}
              >
                0{i + 1}
              </span>
              <p className="mt-3 text-xs font-semibold">{step}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tabContent.capabilities.map((cap, i) => (
            <SpotlightBentoCard
              key={cap.title}
              accent={activeTheme.accent}
              className={i === 0 ? 'lg:col-span-2' : ''}
            >
              <h3 className="text-base font-semibold">{cap.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
                {cap.detail}
              </p>
            </SpotlightBentoCard>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            Tools Matrix:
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

      {/* EXPANDABLE CASE STUDY MODAL (layoutId Shared Element Transition) */}
      <AnimatePresence>
        {activeCaseStudy && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveCaseStudy(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl"
          >
            <motion.div
              layoutId={`case-card-${activeCaseStudy.id}`}
              onClick={(e) => e.stopPropagation()}
              className="oled-card max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 sm:p-8"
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
                  className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5">
                <MediaRenderer project={activeCaseStudy} />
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
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-black"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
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
