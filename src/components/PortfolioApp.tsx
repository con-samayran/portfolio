'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  Instagram,
  Mail,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Youtube,
} from 'lucide-react';
import {
  ExperienceId,
  PortfolioTab,
  Project,
  ResumeConfig,
  SiteSettings,
  UiuxExperienceId,
  VideoExperienceId,
} from '@/types/portfolio';
import { MediaRenderer } from '@/components/MediaRenderer';
import { AdminModal } from '@/components/AdminModal';
import { CustomCursor } from '@/components/motion/CustomCursor';
import { NoiseOverlay } from '@/components/motion/NoiseOverlay';
import { Reveal } from '@/components/motion/Reveal';
import { ModeSwitch } from '@/components/motion/ModeSwitch';
import { ExperienceLoader } from '@/components/experiences/ExperienceLoader';
import { UiuxEditorialWorld } from '@/components/worlds/UiuxEditorialWorld';
import { VideoCinematicWorld } from '@/components/worlds/VideoCinematicWorld';
import { normalizeViewTheme } from '@/lib/themes';
import { DEFAULT_EXPERIENCE_STUDIO } from '@/lib/experiences';
import { soundEngine } from '@/lib/audio/soundEngine';
import { getEmbedUrl } from '@/lib/media';

gsap.registerPlugin(ScrollTrigger);

interface PortfolioAppProps {
  initialSettings: SiteSettings;
  initialProjects: Project[];
  initialResume: ResumeConfig;
  initialAuthenticated: boolean;
}

export function PortfolioApp({
  initialSettings,
  initialProjects,
  initialResume,
  initialAuthenticated,
}: PortfolioAppProps) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [resume, setResume] = useState<ResumeConfig>(initialResume);
  const [activeTab, setActiveTab] = useState<PortfolioTab>(initialSettings.defaultTab || 'uiux');

  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [adminOpen, setAdminOpen] = useState(false);

  const [lightboxProject, setLightboxProject] = useState<Project | null>(null);
  const [figmaEmbedUrl, setFigmaEmbedUrl] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: -999, y: -999 });

  // Sound control (always OFF by default until user clicks toggle)
  const [soundOn, setSoundOn] = useState(false);

  // Non-destructive Experience Preview from Admin Studio
  const [previewExp, setPreviewExp] = useState<{
    tab: PortfolioTab;
    id: ExperienceId;
  } | null>(null);

  // Contact form
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryDiscipline, setInquiryDiscipline] = useState<PortfolioTab>(
    initialSettings.defaultTab || 'uiux'
  );
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySending, setInquirySending] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visitLoggedRef = useRef(false);

  const applySettings = useCallback((next: SiteSettings) => {
    setSettings(next);
  }, []);

  // Global Lenis Smooth Scroll synced with GSAP ScrollTrigger
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/portfolio?all=1');
      if (res.ok) {
        const data = (await res.json()) as {
          settings: SiteSettings;
          projects: Project[];
          resume: ResumeConfig;
        };
        setSettings(data.settings);
        setProjects(data.projects);
        setResume(data.resume);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    if (visitLoggedRef.current) return;
    visitLoggedRef.current = true;
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'visit',
        detail: 'Portfolio visit',
        tab: activeTab,
      }),
    }).catch(() => {});
  }, [initialSettings.domainLabel]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminOpen(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleSecretDotClick() {
    tapCountRef.current += 1;
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setAdminOpen(true);
      return;
    }
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 3000);
  }

  // Mobile-friendly secret trigger: 5 rapid taps OR 1.2s long-press on the top-left "S" logo
  function handleLogoSecretTap() {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) clearTimeout(logoTapTimerRef.current);
    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      setAdminOpen(true);
      return;
    }
    logoTapTimerRef.current = setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 3000);
  }

  function handleLogoPressStart() {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      setAdminOpen(true);
    }, 1200);
  }

  function handleLogoPressEnd() {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function switchTab(tab: PortfolioTab) {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setInquiryDiscipline(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'tab_switch',
        tab,
        detail: `Switched to ${tab === 'uiux' ? 'UI/UX Designing' : 'Video Editing'}`,
      }),
    }).catch(() => {});
  }

  function handleVideoPlay(project: Project) {
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'video_play',
        tab: project.category,
        detail: `Played "${project.title}"`,
      }),
    }).catch(() => {});
  }

  function handleResumeDownload() {
    fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'resume_download',
        detail: 'Downloaded resume',
      }),
    }).catch(() => {});
  }

  async function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    setInquiryError('');
    setInquirySent(false);
    setInquirySending(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: inquiryName,
          email: inquiryEmail,
          discipline: inquiryDiscipline,
          message: inquiryMessage,
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setInquiryError(data.error || 'Could not send message.');
        return;
      }
      setInquiryName('');
      setInquiryEmail('');
      setInquiryMessage('');
      setInquirySent(true);
    } catch {
      setInquiryError('Network error. Please try again.');
    } finally {
      setInquirySending(false);
    }
  }

  const tabContent = settings[activeTab];
  const activeTheme = normalizeViewTheme(settings.themes?.[activeTab], activeTab);
  const isBento = activeTheme.bentoLayout || activeTheme.surfaceStyle === 'bento';
  const studio = settings.experienceStudio || DEFAULT_EXPERIENCE_STUDIO;

  const activeExperienceId: ExperienceId =
    previewExp && previewExp.tab === activeTab
      ? previewExp.id
      : activeTab === 'uiux'
      ? studio.activeUiuxExperience
      : studio.activeVideoExperience;

  const activeExpCfg = studio.experiences[activeExperienceId];
  const isReducedMotion =
    studio.reducedMotionOverride === 'force-reduced' ||
    activeExpCfg.reducedMotionBehavior === 'off';

  // Sync SoundEngine mode & video playback ducking
  useEffect(() => {
    soundEngine.setEnabled(
      soundOn && activeExpCfg.soundEnabled,
      activeTab
    );
  }, [soundOn, activeExpCfg.soundEnabled, activeTab]);

  useEffect(() => {
    soundEngine.setDuckForVideo(Boolean(lightboxProject));
  }, [lightboxProject]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.setEnabled(next && activeExpCfg.soundEnabled, activeTab);
  }

  const visibleProjects = [...projects]
    .filter((p) => p.category === activeTab && p.visible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const themeVars = {
    '--theme-accent': activeTheme.accent,
    '--theme-bg': activeTheme.bgColor || '#090909',
    '--theme-surface': activeTheme.surfaceColor || '#101013',
    '--theme-text': activeTheme.textColor || '#f3f1ec',
    '--theme-blur': `${activeTheme.glassBlur ? activeTheme.blur : 0}px`,
    '--theme-grain': String(activeTheme.grainEnabled ? activeTheme.grain / 100 : 0),
    '--theme-radius': `${activeTheme.radiusPx ?? 14}px`,
    '--m-shadow-strength': String((activeTheme.shadowDepth ?? 60) / 100),
    '--m-border-w': `${activeTheme.borderWidth ?? 1}px`,
    '--m-border-alpha': String((activeTheme.borderOpacity ?? 14) / 100),
    '--m-bg-alpha': String((activeTheme.bgTransparency ?? 85) / 100),
  } as React.CSSProperties;

  return (
    <div
      data-active-view={activeTab}
      data-theme={activeTheme.preset}
      data-polarity={activeTheme.polarity || 'dark'}
      data-morphism={activeTheme.surfaceStyle}
      data-bento={String(isBento)}
      data-font={activeTheme.font}
      data-motion={activeTheme.motion}
      style={themeVars}
      onMouseMove={(e) => {
        if (activeTheme.cursorGlow) {
          setCursorPos({ x: e.clientX, y: e.clientY });
        }
      }}
      className={`theme-root relative min-h-screen overflow-x-hidden ${
        activeTheme.customCursor && !adminOpen ? 'has-custom-cursor' : ''
      }`}
    >
      <CustomCursor
        enabled={
          studio.cursorEffectsEnabled &&
          activeTheme.customCursor &&
          !adminOpen &&
          !lightboxProject
        }
        morphism={activeTheme.surfaceStyle}
      />
      <ExperienceLoader
        experienceId={activeExperienceId}
        enabled={studio.loadingSequenceEnabled}
        reducedMotion={isReducedMotion}
        accent={activeTheme.accent}
      />
      <NoiseOverlay
        grainEnabled={activeTheme.grainEnabled}
        scanlinesEnabled={activeTheme.scanlines}
      />
      <motion.div
        className="fixed bottom-0 left-0 right-0 z-50 h-[2px] origin-left"
        style={{ scaleX, backgroundColor: activeTheme.accent }}
      />

      {activeTheme.gridBg && <div className="fx-grid-bg" aria-hidden="true" />}

      {(activeTheme.glow || activeTheme.surfaceStyle === 'aurora') && (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <div
            className={`absolute -left-28 -top-24 h-[460px] w-[460px] rounded-full opacity-45 ${
              activeTheme.surfaceStyle === 'aurora' ? 'aurora-blob' : ''
            }`}
            style={{
              background:
                activeTheme.surfaceStyle === 'aurora'
                  ? '#34d399'
                  : activeTheme.preset === 'glassmorphism' || activeTheme.preset === 'liquid-glass'
                  ? '#06b6d4'
                  : activeTheme.accent,
              filter: 'blur(115px)',
            }}
          />
          <div
            className={`absolute right-[-10%] top-[16%] h-[480px] w-[480px] rounded-full opacity-40 ${
              activeTheme.surfaceStyle === 'aurora' ? 'aurora-blob' : ''
            }`}
            style={{
              background:
                activeTheme.surfaceStyle === 'aurora'
                  ? '#38bdf8'
                  : activeTheme.preset === 'glassmorphism' || activeTheme.preset === 'liquid-glass'
                  ? '#7c3aed'
                  : activeTheme.preset === 'cyberpunk'
                  ? '#f72585'
                  : activeTheme.accent,
              filter: 'blur(115px)',
            }}
          />
          <div
            className={`absolute bottom-[-12%] left-[26%] h-[420px] w-[420px] rounded-full opacity-35 ${
              activeTheme.surfaceStyle === 'aurora' ? 'aurora-blob' : ''
            }`}
            style={{
              background:
                activeTheme.surfaceStyle === 'aurora'
                  ? '#a78bfa'
                  : activeTheme.preset === 'glassmorphism'
                  ? '#db2777'
                  : activeTheme.preset === 'synthwave'
                  ? '#22d3ee'
                  : activeTheme.accent,
              filter: 'blur(115px)',
            }}
          />
        </div>
      )}

      {activeTheme.cursorGlow && (
        <div
          className="pointer-events-none fixed inset-0 z-20 transition-opacity duration-300"
          aria-hidden="true"
          style={{
            background: `radial-gradient(520px circle at ${cursorPos.x}px ${cursorPos.y}px, ${activeTheme.accent}18, transparent 55%)`,
          }}
        />
      )}

      {/* COMMON HEADER */}
      <header className="theme-nav sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleLogoSecretTap}
              onTouchStart={handleLogoPressStart}
              onTouchEnd={handleLogoPressEnd}
              onMouseDown={handleLogoPressStart}
              onMouseUp={handleLogoPressEnd}
              onMouseLeave={handleLogoPressEnd}
              aria-label="Samayran brand mark"
              data-cursor="HOME"
              className="theme-well flex h-9 w-9 select-none items-center justify-center overflow-hidden rounded-lg p-0"
            >
              <img
                src="/avatar.jpg"
                alt={settings.displayName}
                className="h-full w-full object-cover"
              />
            </button>
            <a href="#" className="text-sm font-semibold tracking-tight">
              {settings.displayName}
            </a>
          </div>

          <ModeSwitch mode={activeTab} onChange={switchTab} />

          <div className="flex items-center gap-4 text-xs font-medium text-zinc-400">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
              data-cursor={soundOn ? 'MUTE' : 'SOUND'}
              className="theme-btn-secondary tactile-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-white"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-zinc-400" />
              )}
              <span className="hidden sm:inline">{soundOn ? 'Sound On' : 'Muted'}</span>
            </button>

            <div className="hidden items-center gap-5 md:flex">
              <a href="#work" className="transition hover:text-white" data-cursor="WORK">
                Work
              </a>
              <a href="#about" className="transition hover:text-white" data-cursor="ABOUT">
                About
              </a>
              <a
                href="#contact"
                data-cursor="HIRE"
                className="theme-btn-secondary tactile-btn rounded-full px-4 py-1.5 text-white hover:opacity-90"
              >
                Contact
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* NON-DESTRUCTIVE EXPERIENCE PREVIEW BANNER */}
      {previewExp && (
        <div className="relative z-40 mx-auto mt-3 flex max-w-6xl items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs text-amber-200">
          <span className="font-mono text-[11px]">
            PREVIEWING EXPERIENCE: <strong>{previewExp.id}</strong> (Saved site settings untouched)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewExp(null)}
              className="rounded-lg border border-white/20 bg-black/50 px-2.5 py-1 text-[11px] text-white"
            >
              Exit Preview
            </button>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
        {activeTab === 'uiux' ? (
          <UiuxEditorialWorld
            displayName={settings.displayName}
            tabContent={tabContent}
            projects={visibleProjects}
            resume={resume}
            activeTheme={activeTheme}
            experienceStudio={studio}
            activeExperienceOverride={
              previewExp?.tab === 'uiux'
                ? (previewExp.id as UiuxExperienceId)
                : undefined
            }
            isBento={isBento}
            onResumeDownload={handleResumeDownload}
            onOpenFigma={setFigmaEmbedUrl}
          />
        ) : (
          <VideoCinematicWorld
            displayName={settings.displayName}
            tabContent={tabContent}
            projects={visibleProjects}
            activeTheme={activeTheme}
            experienceStudio={studio}
            activeExperienceOverride={
              previewExp?.tab === 'video'
                ? (previewExp.id as VideoExperienceId)
                : undefined
            }
            onSelectLightbox={setLightboxProject}
            onVideoPlay={handleVideoPlay}
          />
        )}

        {/* SHARED ABOUT & CONTACT SECTIONS */}
        <section id="about" className="mt-28 border-t border-white/[0.08] pt-20">
          <Reveal>
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <p
                  className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
                  style={{ color: activeTheme.accent }}
                >
                  03 / About {settings.displayName}
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Two disciplines. One creative engine.
                </h2>
              </div>
              <div className="lg:col-span-7">
                <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
                  {settings.aboutBio}
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        <section id="contact" className="mt-24">
          <Reveal>
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-5">
                <p
                  className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
                  style={{ color: activeTheme.accent }}
                >
                  04 / Get in Touch
                </p>
                <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Let&apos;s build or edit something memorable.
                </h2>

                <div className="space-y-3 pt-2">
                  <a
                    href={settings.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN"
                    className="surface-card flex items-center justify-between px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <Youtube className="h-4 w-4 text-zinc-300" />
                      <div>
                        <p className="text-xs font-medium">YouTube</p>
                        <p className="text-[11px] text-zinc-400">{settings.youtubeHandle}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-500" />
                  </a>

                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="OPEN"
                    className="surface-card flex items-center justify-between px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <Instagram className="h-4 w-4 text-zinc-300" />
                      <div>
                        <p className="text-xs font-medium">Instagram</p>
                        <p className="text-[11px] text-zinc-400">@{settings.instagramHandle}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-500" />
                  </a>

                  <a
                    href={`mailto:${settings.email}`}
                    data-cursor="MAIL"
                    className="surface-card flex items-center justify-between px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-zinc-300" />
                      <div>
                        <p className="text-xs font-medium">Direct Email</p>
                        <p className="text-[11px] text-zinc-400">{settings.email}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-zinc-500" />
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleInquirySubmit}
                  className="surface-card space-y-4 p-6 sm:p-8"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={inquiryName}
                        onChange={(e) => setInquiryName(e.target.value)}
                        placeholder="Agam Mishra"
                        className="theme-well w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:ring-1 focus:ring-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={inquiryEmail}
                        onChange={(e) => setInquiryEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="theme-well w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:ring-1 focus:ring-white/30"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      Project Discipline
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setInquiryDiscipline('uiux')}
                        className={`tactile-btn rounded-xl px-3 py-2 text-xs font-medium ${
                          inquiryDiscipline === 'uiux'
                            ? 'theme-pill-active font-semibold'
                            : 'theme-well text-zinc-400 hover:text-white'
                        }`}
                      >
                        UI/UX Designing
                      </button>
                      <button
                        type="button"
                        onClick={() => setInquiryDiscipline('video')}
                        className={`tactile-btn rounded-xl px-3 py-2 text-xs font-medium ${
                          inquiryDiscipline === 'video'
                            ? 'theme-pill-active font-semibold'
                            : 'theme-well text-zinc-400 hover:text-white'
                        }`}
                      >
                        Video Editing
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                      Project Details
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder="Tell me about your timeline, scope, or vision..."
                      className="theme-well w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none focus:ring-1 focus:ring-white/30"
                    />
                  </div>

                  {inquiryError && <p className="text-xs text-red-400">{inquiryError}</p>}

                  {inquirySent && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                      <Check className="h-4 w-4" />
                      Message received! Samayran will reply shortly.
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={inquirySending}
                    style={{ backgroundColor: activeTheme.accent }}
                    className="tactile-btn inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-50 sm:text-sm"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {inquirySending ? 'Sending...' : 'Send Inquiry'}
                  </button>
                </form>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      {/* COMMON FOOTER WITH SECRET 5-TAP DOT TRIGGER */}
      <footer className="relative z-10 border-t border-white/[0.08] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-1.5">
            <span>
              © {new Date().getFullYear()} {settings.displayName} · {settings.domainLabel}
            </span>
            <button
              type="button"
              onClick={handleSecretDotClick}
              aria-label="Status indicator"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full focus:outline-none"
            >
              <span className="h-2 w-2 rounded-full bg-zinc-700 transition-colors hover:bg-zinc-500" />
            </button>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={settings.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-zinc-300"
            >
              YouTube
            </a>
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-zinc-300"
            >
              Instagram
            </a>
          </div>
        </div>
      </footer>

      {/* VIDEO LIGHTBOX MODAL */}
      {lightboxProject && (
        <div
          onClick={() => setLightboxProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="oled-card w-full max-w-4xl overflow-hidden rounded-2xl p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">{lightboxProject.title}</h3>
                <p className="font-mono text-[11px] text-zinc-400">
                  {lightboxProject.colorGradeNote || lightboxProject.toolTag}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxProject(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <MediaRenderer project={lightboxProject} />
            {lightboxProject.externalUrl && (
              <div className="mt-4 flex justify-end">
                <a
                  href={lightboxProject.externalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black"
                >
                  Open Source Link <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FIGMA PROTOTYPE EMBED MODAL */}
      {figmaEmbedUrl && (
        <div
          onClick={() => setFigmaEmbedUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="oled-card flex h-[82vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-white">
                <Sparkles className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
                Interactive Figma Prototype
              </span>
              <button
                type="button"
                onClick={() => setFigmaEmbedUrl(null)}
                className="rounded-lg p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              src={getEmbedUrl(figmaEmbedUrl) || figmaEmbedUrl}
              title="Figma Prototype"
              className="h-full w-full border-0"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {/* HIDDEN PRIVATE ADMIN MODAL */}
      <AdminModal
        isOpen={adminOpen}
        authenticated={authenticated}
        onClose={() => setAdminOpen(false)}
        onAuthChange={setAuthenticated}
        settings={settings}
        projects={projects}
        resume={resume}
        onSettingsApplied={applySettings}
        onPreviewExperience={(tab, id) => {
          setActiveTab(tab);
          setPreviewExp({ tab, id });
        }}
        onRefreshData={refreshData}
      />
    </div>
  );
}
