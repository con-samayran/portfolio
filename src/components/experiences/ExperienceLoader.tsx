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
    const sysReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!enabled || reducedMotion || sysReduced) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 520);
    return () => clearTimeout(timer);
  }, [experienceId, enabled, reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          onClick={() => setVisible(false)}
          aria-hidden="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 backdrop-blur-md"
        >
          <div className="relative flex flex-col items-center gap-4 px-6 text-center">
            <div className="flex items-center gap-3">
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="h-px w-14 origin-right"
                style={{ backgroundColor: accent }}
              />
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <motion.span
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="h-px w-14 origin-left"
                style={{ backgroundColor: accent }}
              />
            </div>

            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-zinc-300">
              {meta.tab === 'video' ? '24FPS CUT BAY' : 'DESIGN SPEC'} · {meta.name}
            </p>
            <p className="text-xs text-zinc-500">{meta.loadingLabel}</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
