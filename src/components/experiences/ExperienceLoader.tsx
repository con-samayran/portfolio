'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExperienceId } from '@/types/portfolio';
import { UIUX_EXPERIENCES, VIDEO_EXPERIENCES } from '@/lib/experiences';

interface ExperienceLoaderProps {
  experienceId: ExperienceId;
  enabled: boolean;
  reducedMotion: boolean;
  accent: string;
}

const ALL_EXPERIENCES = [...VIDEO_EXPERIENCES, ...UIUX_EXPERIENCES];

export function ExperienceLoader({
  experienceId,
  enabled,
  reducedMotion,
  accent,
}: ExperienceLoaderProps) {
  const [visible, setVisible] = useState(false);
  const meta = ALL_EXPERIENCES.find((e) => e.id === experienceId) || ALL_EXPERIENCES[0];

  useEffect(() => {
    if (!enabled || reducedMotion) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 720);
    return () => clearTimeout(timer);
  }, [experienceId, enabled, reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 backdrop-blur-md"
        >
          {/* Theme-specific signature loading motif */}
          <div className="relative flex flex-col items-center gap-4 px-6 text-center">
            {experienceId === 'particle-cinema' && (
              <motion.div
                initial={{ scaleX: 0.1, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="h-px w-48"
                style={{ backgroundColor: accent }}
              />
            )}

            {experienceId === 'cinematic-archive' && (
              <motion.div
                initial={{ scaleY: 0.1, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="h-10 w-20 border-y border-white/40"
              />
            )}

            {experienceId === 'afterimage' && (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.55 }}
                className="h-14 w-14 rounded-full border border-white/30"
                style={{ boxShadow: `0 0 32px ${accent}35` }}
              />
            )}

            {experienceId === 'anamorphic-noir' && (
              <motion.div
                initial={{ scaleX: 0.1, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="h-0.5 w-56 bg-sky-200/80 shadow-[0_0_18px_#a8d8ff]"
              />
            )}

            {experienceId === 'digital-atelier' && (
              <motion.div
                initial={{ rotate: -6, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="h-12 w-20 border border-white/25 bg-white/[0.04]"
              />
            )}

            {experienceId === 'spatial-museum' && (
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="flex gap-2"
              >
                <span className="h-10 w-3 border border-white/25" />
                <span className="h-10 w-3 border border-white/45" />
                <span className="h-10 w-3 border border-white/25" />
              </motion.div>
            )}

            {experienceId === 'living-matter' && (
              <motion.div
                initial={{ borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%', opacity: 0 }}
                animate={{ borderRadius: '50%', opacity: 1 }}
                transition={{ duration: 0.55 }}
                className="h-12 w-12 border border-white/35 bg-white/[0.06]"
              />
            )}

            {experienceId === 'kinetic-monolith' && (
              <motion.div
                initial={{ opacity: 0, scaleY: 0.2 }}
                animate={{ opacity: 1, scaleY: 1 }}
                transition={{ duration: 0.5 }}
                className="flex items-end gap-1.5"
              >
                <span className="h-6 w-2 bg-white/30" />
                <span className="h-10 w-2 bg-white/70" />
                <span className="h-14 w-2 bg-white" />
                <span className="h-9 w-2 bg-white/60" />
                <span className="h-5 w-2 bg-white/30" />
              </motion.div>
            )}

            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-400">
              {meta.code} · {meta.name}
            </p>
            <p className="text-xs text-zinc-500">{meta.loadingLabel}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
