'use client';

import { motion } from 'framer-motion';
import { Film, Layers } from 'lucide-react';
import type { PortfolioTab } from '@/types/portfolio';

interface ModeSwitchProps {
  mode: PortfolioTab;
  onChange: (m: PortfolioTab) => void;
}

export function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  return (
    <div
      role="tablist"
      aria-label="Portfolio discipline mode"
      className="theme-well relative grid grid-cols-2 items-center rounded-full p-1"
      data-cursor="SWITCH"
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 38 }}
        className="theme-pill-active absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full"
        style={{ left: mode === 'uiux' ? 4 : '50%' }}
      />
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'uiux'}
        onClick={() => onChange('uiux')}
        className={`console-focus-ring relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors sm:px-4 sm:text-xs ${
          mode === 'uiux' ? 'font-semibold text-black' : 'text-zinc-400 hover:text-white'
        }`}
      >
        <Layers className="h-3.5 w-3.5 shrink-0" />
        <span className="sm:hidden">UI/UX</span>
        <span className="hidden sm:inline">UI/UX Designing</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'video'}
        onClick={() => onChange('video')}
        className={`console-focus-ring relative z-10 inline-flex min-h-[34px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors sm:px-4 sm:text-xs ${
          mode === 'video' ? 'font-semibold text-black' : 'text-zinc-400 hover:text-white'
        }`}
      >
        <Film className="h-3.5 w-3.5 shrink-0" />
        <span className="sm:hidden">Video</span>
        <span className="hidden sm:inline">Video Editing</span>
      </button>
    </div>
  );
}
