'use client';

import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Film, MousePointer2, PenTool, Play } from 'lucide-react';
import type { PortfolioTab } from '@/types/portfolio';

interface Visual2DProps {
  mode: PortfolioTab;
  accent?: string;
}

export function Visual2D({ mode, accent = '#a78bfa' }: Visual2DProps) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 20 });
  const sy = useSpring(my, { stiffness: 80, damping: 20 });
  const rx = useTransform(sy, [-1, 1], [4, -4]);
  const ry = useTransform(sx, [-1, 1], [-5, 5]);

  return (
    <div
      className="visual-2d-wrap relative h-[320px] w-full sm:h-[380px]"
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <motion.div
        className="impact-frame surface-card relative h-full w-full overflow-hidden"
        style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      >
        <div className="speed-lines" />

        {/* Stylized 2D Creator Avatar */}
        <div className="avatar-head">
          <span className="eye e1" />
          <span className="eye e2" />
          <span className="hair" />
          <span className="face-mark" style={{ color: accent }}>
            +
          </span>
        </div>

        {/* Floating Discipline Badges */}
        <motion.div
          className="float-card card-a theme-well"
          animate={{ y: [0, -8, 0], rotate: [-2, 1, -2] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {mode === 'video' ? <Film size={15} /> : <PenTool size={15} />}
          <span>{mode === 'video' ? 'CUT / MOVE' : 'FRAME / THINK'}</span>
        </motion.div>

        <motion.div
          className="float-card card-b theme-well"
          animate={{ y: [0, 7, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          {mode === 'video' ? <Play size={14} /> : <MousePointer2 size={14} />}
          <span>{mode === 'video' ? '00:24:18' : 'AUTO LAYOUT'}</span>
        </motion.div>

        <div className="j-mark" style={{ color: accent }}>
          サ
          <br />
          M
        </div>
      </motion.div>
    </div>
  );
}
