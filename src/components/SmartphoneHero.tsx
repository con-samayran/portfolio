'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Layers, Pause, Play, Smartphone } from 'lucide-react';
import { Project, SmartphoneMediaItem } from '@/types/portfolio';

interface SmartphoneHeroProps {
  media?: SmartphoneMediaItem[];
  accent: string;
  displayName?: string;
  projects?: Project[];
  reducedMotion?: boolean;
  compact?: boolean;
}

export function SmartphoneHero({
  media = [],
  accent,
  displayName = 'Samayran',
  projects = [],
  reducedMotion = false,
  compact = false,
}: SmartphoneHeroProps) {
  const activeItems = useMemo(() => {
    const enabled = media.filter((m) => m.enabled && m.url);
    return [...enabled].sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }, [media]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const touchStartX = useRef<number | null>(null);

  const safeIndex = activeItems.length > 0 ? index % activeItems.length : 0;
  const current = activeItems[safeIndex] || null;

  // Auto-advance image slides when multiple items exist (pauses on video or user interaction)
  useEffect(() => {
    if (activeItems.length <= 1 || paused || reducedMotion) return;
    if (current?.type === 'video') return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % activeItems.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [activeItems.length, paused, reducedMotion, current?.type]);

  function handlePrev() {
    if (activeItems.length <= 1) return;
    setIndex((i) => (i - 1 + activeItems.length) % activeItems.length);
  }

  function handleNext() {
    if (activeItems.length <= 1) return;
    setIndex((i) => (i + 1) % activeItems.length);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
    setTilt({
      rx: -ny * 7,
      ry: nx * 9,
    });
  }

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    if (Math.abs(diff) >= 36) {
      if (diff < 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  }

  const sizeClass = compact
    ? 'w-[210px] sm:w-[230px]'
    : 'w-[236px] sm:w-[268px] lg:w-[292px] xl:w-[310px]';

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        setTilt({ rx: 0, ry: 0 });
        setPaused(false);
      }}
      onPointerEnter={() => setPaused(true)}
      className="relative flex flex-col items-center justify-center select-none"
      style={{ perspective: '1200px' }}
    >
      {/* Subtle Controlled Theme Rim Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-25 blur-3xl"
        style={{ background: `radial-gradient(circle, ${accent}55, transparent 68%)` }}
      />

      {/* Modern Titanium Smartphone Frame */}
      <motion.div
        animate={
          reducedMotion
            ? undefined
            : {
                rotateX: tilt.rx,
                rotateY: tilt.ry,
              }
        }
        transition={{ type: 'spring', stiffness: 180, damping: 20, mass: 0.5 }}
        className={`relative ${sizeClass} aspect-[9/19.2] rounded-[40px] p-[9px] shadow-[0_28px_70px_rgba(0,0,0,0.72)]`}
        style={{
          background:
            'linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(45,48,56,0.95) 28%, rgba(16,17,22,0.98) 70%, rgba(255,255,255,0.16) 100%)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Hardware Side Buttons */}
        <span
          aria-hidden="true"
          className="absolute -left-[2.5px] top-[20%] h-8 w-[2.5px] rounded-l bg-zinc-400/50"
        />
        <span
          aria-hidden="true"
          className="absolute -left-[2.5px] top-[31%] h-12 w-[2.5px] rounded-l bg-zinc-400/50"
        />
        <span
          aria-hidden="true"
          className="absolute -right-[2.5px] top-[26%] h-14 w-[2.5px] rounded-r bg-zinc-400/50"
        />

        {/* Inner Obsidian Bezel */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex h-full w-full flex-col overflow-hidden rounded-[32px] border border-white/10 bg-[#050608]"
        >
          {/* Dynamic Island / Ear Speaker Pill */}
          <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 flex h-[18px] w-[72px] -translate-x-1/2 items-center justify-between rounded-full border border-white/10 bg-black px-2.5 shadow-inner">
            <span className="h-1.5 w-6 rounded-full bg-zinc-800" />
            <span className="h-2 w-2 rounded-full bg-zinc-900 ring-1 ring-white/15" />
          </div>

          {/* Subtle Diagonal Glass Reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 opacity-20"
            style={{
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.06) 28%, transparent 48%)',
            }}
          />

          {/* SCREEN CONTENT */}
          <div className="relative h-full w-full flex-1 overflow-hidden bg-[#06070b]">
            {current ? (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex h-full w-full items-center justify-center bg-black"
                >
                  {current.type === 'video' ? (
                    <video
                      key={current.url}
                      src={current.url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={current.url}
                      alt={current.title || `${displayName} UI/UX mobile showcase`}
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  )}

                  {/* Subtle bottom caption bar */}
                  {current.title && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pb-5 pt-8">
                      <span
                        className="block font-mono text-[9px] uppercase tracking-widest"
                        style={{ color: accent }}
                      >
                        {current.type === 'video' ? 'LOOPING PROTOTYPE' : 'MOBILE UI SPEC'}
                      </span>
                      <p className="mt-0.5 truncate text-xs font-semibold text-white">
                        {current.title}
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            ) : (
              /* Clean Theme-Matched Fallback UI Screen (when no hero phone media uploaded yet) */
              <div className="flex h-full w-full flex-col justify-between p-4 pt-10 text-left">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono text-[9px] uppercase tracking-[0.2em]"
                      style={{ color: accent }}
                    >
                      {displayName} · OS
                    </span>
                    <Smartphone className="h-3.5 w-3.5 text-zinc-400" />
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                    <p className="text-[11px] font-semibold text-white">
                      {projects[0]?.title || 'OLED Product System'}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-zinc-400">
                      {projects[0]?.description ||
                        'Interactive mobile UI showcase ready for uploaded screens & looping prototypes.'}
                    </p>
                    <div className="mt-3 flex items-center gap-1.5">
                      <span
                        className="h-1.5 flex-1 rounded-full"
                        style={{ backgroundColor: accent }}
                      />
                      <span className="h-1.5 w-8 rounded-full bg-white/15" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(projects.slice(1, 3).length > 0
                      ? projects.slice(1, 3)
                      : [
                          { id: 'f1', title: 'Design System', toolTag: 'Figma' },
                          { id: 'f2', title: 'Mobile Flow', toolTag: 'Prototype' },
                        ]
                    ).map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-white/[0.025] p-2.5"
                      >
                        <Layers className="h-3 w-3 text-zinc-400" />
                        <p className="mt-2 truncate text-[10px] font-medium text-white">
                          {item.title}
                        </p>
                        <p className="truncate font-mono text-[8px] text-zinc-500">
                          {item.toolTag}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pb-2">
                  <div className="rounded-xl border border-dashed border-white/15 bg-black/50 px-3 py-2 text-center">
                    <p className="font-mono text-[9px] text-zinc-400">
                      Upload phone images or looping video in Admin Studio
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Home Indicator Bar */}
            <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-30 h-1 w-20 -translate-x-1/2 rounded-full bg-white/45" />
          </div>
        </div>
      </motion.div>

      {/* Carousel Controls when multiple media items are uploaded */}
      {activeItems.length > 1 && (
        <div className="mt-3.5 flex items-center gap-2 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 backdrop-blur-md">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous phone screen"
            className="console-focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-1.5 px-1">
            {activeItems.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`View screen ${i + 1}`}
                className="h-2 rounded-full transition-all"
                style={{
                  width: i === safeIndex ? 16 : 6,
                  backgroundColor: i === safeIndex ? accent : 'rgba(255,255,255,0.28)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next phone screen"
            className="console-focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume slideshow' : 'Pause slideshow'}
            className="console-focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
        </div>
      )}
    </div>
  );
}
