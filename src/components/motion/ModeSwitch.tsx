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
      className="theme-well relative grid grid-cols-2 items-center rounded-full p-1"
      data-cursor="SWITCH"
    >
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 36 }}
        className="theme-pill-active absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full"
        style={{ left: mode === 'uiux' ? 4 : '50%' }}
      />
      <button
        type="button"
        onClick={() => onChange('uiux')}
        className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:px-4 ${
          mode === 'uiux' ? 'text-black font-semibold' : 'text-zinc-400 hover:text-white'
        }`}
      >
        <Layers className="h-3.5 w-3.5" />
        <span>UI/UX Designing</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('video')}
        className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:px-4 ${
          mode === 'video' ? 'text-black font-semibold' : 'text-zinc-400 hover:text-white'
        }`}
      >
        <Film className="h-3.5 w-3.5" />
        <span>Video Editing</span>
      </button>
    </div>
  );
}
