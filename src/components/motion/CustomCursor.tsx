'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { SurfaceStyleId } from '@/types/portfolio';

interface CustomCursorProps {
  enabled?: boolean;
  morphism?: SurfaceStyleId;
}

export function CustomCursor({
  enabled = true,
  morphism = 'minimalism',
}: CustomCursorProps) {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [label, setLabel] = useState('');
  const [active, setActive] = useState(false);
  const [isTouch, setIsTouch] = useState(true);

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setIsTouch(coarse);
    if (coarse || !enabled) return;

    const move = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
      setLabel(target?.getAttribute('data-cursor') || '');
      setActive(Boolean(target));
    };

    window.addEventListener('mousemove', move, { passive: true });
    return () => window.removeEventListener('mousemove', move);
  }, [enabled]);

  if (!enabled || isTouch) return null;

  return (
    <motion.div
      aria-hidden="true"
      data-cursor-morphism={morphism}
      className={`custom-cursor ${active ? 'custom-cursor-active' : ''}`}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 900, damping: 45, mass: 0.15 }}
    >
      {label}
    </motion.div>
  );
}
