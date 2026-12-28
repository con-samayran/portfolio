'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  FileText,
  Instagram,
  Mail,
  Menu,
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
  const [inquiryWebsite, setInquiryWebsite] = useState('');
  const [inquirySending, setInquirySending] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });

  const headerRef = useRef<HTMLElement | null>(null);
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
      } else if (e.key === 'Escape') {
        if (figmaEmbedUrl) setFigmaEmbedUrl(null);
        else if (lightboxProject) setLightboxProject(null);
        else if (adminOpen) setAdminOpen(false);
        else if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [figmaEmbedUrl, lightboxProject, adminOpen, mobileMenuOpen]);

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

  function scrollToSection(sectionId: string) {
    const cleanId = sectionId.replace(/^#/, '');
    const wasDrawerOpen = mobileMenuOpen;
    if (wasDrawerOpen) {
      setMobileMenuOpen(false);
    }

    const performScroll = () => {
      const target = document.getElementById(cleanId);
      if (!target) return;
      const measuredHeader = headerRef.current?.getBoundingClientRect().height ?? 68;
      const stickyClearance = Math.min(measuredHeader, 88) + 12;
      const targetTop = target.getBoundingClientRect().top + window.scrollY - stickyClearance;
      if (window.location.hash !== `#${cleanId}`) {
        window.history.replaceState(null, '', `#${cleanId}`);
      }
      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: isReducedMotion ? 'auto' : 'smooth',
      });
    };

    if (wasDrawerOpen) {
      window.setTimeout(performScroll, isReducedMotion ? 16 : 240);
    } else {
      window.requestAnimationFrame(performScroll);
    }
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
          website: inquiryWebsite,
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
      setInquiryWebsite('');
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
      className={`theme-root relative min-h-screen overflow-x-clip ${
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

      {/* COMMON COMMAND HEADER */}
      <header ref={headerRef} className="theme-nav console-hairline sticky top-0 z-40 border-b">
        <div className="console-shell flex items-center justify-between gap-2 py-2.5 sm:gap-3 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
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
              className="theme-well console-focus-ring flex h-9 w-9 shrink-0 select-none items-center justify-center overflow-hidden rounded-lg p-0"
            >
              <img
                src="/avatar.jpg"
                alt={settings.displayName}
                className="h-full w-full object-cover"
              />
            </button>
            <a
              href="#"
              className="console-focus-ring truncate text-xs font-semibold tracking-tight sm:text-sm"
            >
              {settings.displayName}
            </a>
          </div>

          <div className="shrink-0">
            <ModeSwitch
              mode={activeTab}
              onChange={(m) => {
                setMobileMenuOpen(false);
                switchTab(m);
              }}
            />
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-zinc-400 sm:gap-3">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
              data-cursor={soundOn ? 'MUTE' : 'SOUND'}
              className="theme-btn-secondary tactile-btn console-focus-ring inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] text-white sm:px-3"
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-zinc-400" />
              )}
              <span className="hidden lg:inline">{soundOn ? 'Sound On' : 'Muted'}</span>
            </button>

            {resume.fileUrl && (
              <a
                href={resume.fileUrl}
                download={resume.fileType !== 'link' ? resume.fileName : undefined}
                target="_blank"
                rel="noreferrer"
                onClick={handleResumeDownload}
                data-cursor="CV"
                className="theme-btn-secondary tactile-btn console-focus-ring hidden min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] text-white lg:inline-flex"
              >
                <Download className="h-3 w-3" style={{ color: activeTheme.accent }} />
                <span>Resume</span>
              </a>
            )}

            <nav aria-label="Primary sections" className="hidden items-center gap-5 md:flex">
              <a
                href="#work"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('work');
                }}
                className="console-focus-ring transition hover:text-white"
                data-cursor="WORK"
              >
                Work
              </a>
              <a
                href="#capabilities"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('capabilities');
                }}
                className="console-focus-ring transition hover:text-white"
                data-cursor="CRAFT"
              >
                Craft
              </a>
              <a
                href="#about"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('about');
                }}
                className="console-focus-ring transition hover:text-white"
                data-cursor="ABOUT"
              >
                About
              </a>
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('contact');
                }}
                data-cursor="HIRE"
                className="theme-btn-secondary tactile-btn console-focus-ring inline-flex min-h-[36px] items-center rounded-full px-4 py-1.5 text-white hover:opacity-90"
              >
                Contact
              </a>
            </nav>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="theme-btn-secondary tactile-btn console-focus-ring inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full p-2 text-white md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* MOBILE SECTION DRAWER */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              initial={isReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={isReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              aria-label="Mobile sections"
              className="console-hairline overflow-hidden border-t md:hidden"
            >
              <div className="console-shell grid grid-cols-2 gap-2 py-3 text-xs font-medium">
                <a
                  href="#work"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('work');
                  }}
                  className="theme-well console-focus-ring flex min-h-[44px] touch-manipulation items-center justify-between rounded-xl px-3.5 py-2"
                >
                  <span>01 / Work</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href="#capabilities"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('capabilities');
                  }}
                  className="theme-well console-focus-ring flex min-h-[44px] touch-manipulation items-center justify-between rounded-xl px-3.5 py-2"
                >
                  <span>02 / Craft</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href="#about"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('about');
                  }}
                  className="theme-well console-focus-ring flex min-h-[44px] touch-manipulation items-center justify-between rounded-xl px-3.5 py-2"
                >
                  <span>03 / About</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('contact');
                  }}
                  className="theme-well console-focus-ring flex min-h-[44px] touch-manipulation items-center justify-between rounded-xl px-3.5 py-2"
                >
                  <span>04 / Contact</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
                </a>
                {resume.fileUrl && (
                  <a
                    href={resume.fileUrl}
                    download={resume.fileType !== 'link' ? resume.fileName : undefined}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      handleResumeDownload();
                      setMobileMenuOpen(false);
                    }}
                    className="theme-well console-focus-ring col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3.5 py-2 font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
                    <span>Download Resume ({resume.fileName})</span>
                  </a>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* NON-DESTRUCTIVE EXPERIENCE PREVIEW BANNER */}
      {previewExp && (
        <div className="console-shell relative z-40 mt-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs text-amber-200">
            <span className="font-mono text-[11px]">
              PREVIEWING EXPERIENCE: <strong>{previewExp.id}</strong> (Saved site settings untouched)
            </span>
            <button
              type="button"
              onClick={() => setPreviewExp(null)}
              className="console-focus-ring min-h-[36px] rounded-lg border border-white/20 bg-black/50 px-3 py-1 text-[11px] text-white"
            >
              Exit Preview
            </button>
          </div>
        </div>
      )}

      <main className="console-shell relative z-10 pb-20 pt-3 sm:pt-5 lg:pb-28">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={isReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{
              duration: isReducedMotion ? 0.15 : 0.32,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {activeTab === 'uiux' ? (
              <UiuxEditorialWorld
                displayName={settings.displayName}
                tabContent={tabContent}
                projects={visibleProjects}
                resume={resume}
                activeTheme={activeTheme}
                experienceStudio={studio}
                heroSmartphoneMedia={settings.uiuxHeroMedia || []}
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
          </motion.div>
        </AnimatePresence>

        {/* 04 / DUAL-DISCIPLINE MONOGRAPH */}
        <section id="about" className="console-hairline mt-20 scroll-mt-20 border-t pt-14 sm:mt-24 sm:scroll-mt-24 sm:pt-16">
          <Reveal>
            <div className="console-hairline grid border lg:grid-cols-12">
              <div className="console-hairline flex flex-col justify-between border-b p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
                <div>
                  <p
                    className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
                    style={{ color: activeTheme.accent }}
                  >
                    04 / Dual-Discipline Monograph
                  </p>
                  <h2 className="console-section-title mt-3 font-semibold">
                    Two crafts. One creative engine.
                  </h2>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <span className="theme-well rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
                    {activeTab === 'uiux' ? 'Active: Product & UI/UX' : 'Active: Film & Color'}
                  </span>
                  {resume.fileUrl && (
                    <a
                      href={resume.fileUrl}
                      download={resume.fileType !== 'link' ? resume.fileName : undefined}
                      target="_blank"
                      rel="noreferrer"
                      onClick={handleResumeDownload}
                      data-cursor="CV"
                      className="theme-btn-secondary tactile-btn console-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[10px] uppercase tracking-wider text-white"
                    >
                      <FileText className="h-3 w-3" style={{ color: activeTheme.accent }} />
                      Resume / CV
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-center p-6 sm:p-8 lg:col-span-7 lg:p-10">
                <p className="max-w-[65ch] text-sm leading-relaxed text-zinc-300 sm:text-base lg:text-lg lg:leading-relaxed">
                  {settings.aboutBio}
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* 05 / DIRECT INQUIRY CONSOLE */}
        <section id="contact" className="mt-16 scroll-mt-20 sm:mt-20 sm:scroll-mt-24">
          <Reveal>
            <div className="console-hairline grid border lg:grid-cols-12">
              <div className="console-hairline flex flex-col justify-between space-y-6 border-b p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r lg:p-10">
                <div>
                  <p
                    className="font-mono text-[11px] font-medium uppercase tracking-[0.2em]"
                    style={{ color: activeTheme.accent }}
                  >
                    05 / Direct Inquiry Console
                  </p>
                  <h2 className="console-section-title mt-3 font-semibold">
                    Let&apos;s design or cut something unforgettable.
                  </h2>
                  <p className="mt-3 max-w-[46ch] text-xs leading-relaxed text-zinc-400 sm:text-sm">
                    Select a discipline, share your timeline or brief, or reach out directly across channels.
                  </p>
                </div>

                <div className="console-hairline divide-y border">
                  {settings.showYoutubeLink !== false && settings.youtubeUrl && (
                    <a
                      href={settings.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="OPEN"
                      className="console-focus-ring flex min-h-[56px] items-center justify-between px-4 py-3.5 transition hover:bg-white/[0.03]"
                    >
                      <div className="flex items-center gap-3">
                        <Youtube className="h-4 w-4 shrink-0 text-zinc-300" />
                        <div>
                          <p className="text-xs font-medium">YouTube</p>
                          <p className="text-[11px] text-zinc-400">{settings.youtubeHandle}</p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500" />
                    </a>
                  )}

                  {settings.showInstagramLink !== false && settings.instagramUrl && (
                    <a
                      href={settings.instagramUrl}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="OPEN"
                      className="console-focus-ring flex min-h-[56px] items-center justify-between px-4 py-3.5 transition hover:bg-white/[0.03]"
                    >
                      <div className="flex items-center gap-3">
                        <Instagram className="h-4 w-4 shrink-0 text-zinc-300" />
                        <div>
                          <p className="text-xs font-medium">Instagram</p>
                          <p className="text-[11px] text-zinc-400">@{settings.instagramHandle}</p>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500" />
                    </a>
                  )}

                  <a
                    href={`mailto:${settings.email}`}
                    data-cursor="MAIL"
                    className="console-focus-ring flex min-h-[56px] items-center justify-between px-4 py-3.5 transition hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 shrink-0 text-zinc-300" />
                      <div>
                        <p className="text-xs font-medium">Direct Email</p>
                        <p className="text-[11px] text-zinc-400">{settings.email}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-500" />
                  </a>
                </div>
              </div>

              <div className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="inquiry-website">Website</label>
                    <input
                      id="inquiry-website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={inquiryWebsite}
                      onChange={(e) => setInquiryWebsite(e.target.value)}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                        Your Name
                      </label>
                      <input
                        type="text"
                        required
                        value={inquiryName}
                        onChange={(e) => setInquiryName(e.target.value)}
                        placeholder="Your full name"
                        className="theme-well console-focus-ring min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={inquiryEmail}
                        onChange={(e) => setInquiryEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="theme-well console-focus-ring min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                      Project Discipline
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setInquiryDiscipline('uiux')}
                        className={`tactile-btn console-focus-ring min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium ${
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
                        className={`tactile-btn console-focus-ring min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium ${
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
                    <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                      Project Details
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      placeholder="Tell me about your timeline, scope, or vision..."
                      className="theme-well console-focus-ring w-full rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none"
                    />
                  </div>

                  {inquiryError && <p className="text-xs text-red-400">{inquiryError}</p>}

                  {inquirySent && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300">
                      <Check className="h-4 w-4 shrink-0" />
                      Inquiry delivered to Samayran via email. Thank you for reaching out!
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={inquirySending}
                    style={{ backgroundColor: activeTheme.accent }}
                    className="tactile-btn console-focus-ring inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold text-black hover:opacity-90 disabled:opacity-50 sm:text-sm"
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
      <footer className="console-hairline relative z-10 border-t py-8">
        <div className="console-shell flex flex-col items-center justify-between gap-4 text-xs text-zinc-500 sm:flex-row">
          <div className="flex items-center gap-1.5">
            <span>
              © {new Date().getFullYear()} {settings.displayName}
              {settings.showDomainLabel !== false && settings.domainLabel
                ? ` · ${settings.domainLabel}`
                : ''}
            </span>
            <button
              type="button"
              onClick={handleSecretDotClick}
              aria-label="Status indicator"
              className="console-focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full"
            >
              <span className="h-2 w-2 rounded-full bg-zinc-700 transition-colors hover:bg-zinc-500" />
            </button>
          </div>
          {((settings.showYoutubeLink !== false && Boolean(settings.youtubeUrl)) ||
            (settings.showInstagramLink !== false && Boolean(settings.instagramUrl))) && (
            <div className="flex items-center gap-5">
              {settings.showYoutubeLink !== false && settings.youtubeUrl && (
                <a
                  href={settings.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="console-focus-ring transition hover:text-zinc-300"
                >
                  YouTube
                </a>
              )}
              {settings.showInstagramLink !== false && settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="console-focus-ring transition hover:text-zinc-300"
                >
                  Instagram
                </a>
              )}
            </div>
          )}
        </div>
      </footer>

      {/* VIDEO LIGHTBOX MODAL */}
      {lightboxProject && (
        <div
          onClick={() => setLightboxProject(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-xl sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="oled-card max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-2xl p-4 sm:p-6"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">{lightboxProject.title}</h3>
                <p className="font-mono text-[11px] text-zinc-400">
                  {lightboxProject.colorGradeNote || lightboxProject.toolTag}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxProject(null)}
                aria-label="Close video lightbox"
                className="console-focus-ring inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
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
                  className="console-focus-ring inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 backdrop-blur-xl sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="oled-card flex h-[84dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 sm:px-5">
              <span className="inline-flex items-center gap-2 font-mono text-xs text-white">
                <Sparkles className="h-3.5 w-3.5" style={{ color: activeTheme.accent }} />
                Interactive Figma Prototype
              </span>
              <button
                type="button"
                onClick={() => setFigmaEmbedUrl(null)}
                aria-label="Close Figma prototype"
                className="console-focus-ring inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white"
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
