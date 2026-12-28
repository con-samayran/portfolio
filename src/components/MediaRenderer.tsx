'use client';

import React from 'react';
import { Film, Layers, Play, Sparkles } from 'lucide-react';
import { Project } from '@/types/portfolio';
import { getEmbedUrl } from '@/lib/media';

interface MediaRendererProps {
  project: Project;
  onVideoPlay?: (project: Project) => void;
  compact?: boolean;
  accent?: string;
}

function getUiSpecimenKind(project: Project): 'focus' | 'telemetry' | 'neural' | 'system' {
  const titleKey = `${project.id} ${project.title}`.toLowerCase();
  if (titleKey.includes('neural') || titleKey.includes('eeg') || titleKey.includes('wearable')) return 'neural';
  if (titleKey.includes('avero') || titleKey.includes('focus') || titleKey.includes('timer')) return 'focus';
  if (titleKey.includes('helix') || titleKey.includes('dashboard') || titleKey.includes('pc controller')) return 'telemetry';

  const descKey = project.description.toLowerCase();
  if (descKey.includes('neural') || descKey.includes('eeg') || descKey.includes('wearable')) return 'neural';
  if (descKey.includes('focus') || descKey.includes('timer')) return 'focus';
  if (descKey.includes('telemetry') || descKey.includes('dashboard')) return 'telemetry';
  return 'system';
}

function UiSpecimenFallback({
  project,
  aspectClass,
  accent,
}: {
  project: Project;
  aspectClass: string;
  accent: string;
}) {
  const kind = getUiSpecimenKind(project);

  return (
    <div
      className={`console-dark-surface relative flex w-full ${aspectClass} flex-col justify-between overflow-hidden rounded-xl border border-white/[0.1] bg-[#06070a] p-4 sm:p-5`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background: `radial-gradient(circle at 78% 22%, ${accent}22, transparent 58%)`,
        }}
      />

      <div className="relative flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-zinc-400">
        <span className="flex items-center gap-1.5 font-mono truncate">
          <Layers className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
          {project.toolTag}
        </span>
        <span className="shrink-0 font-mono text-[10px] text-zinc-500">
          {project.metrics || 'SPECIMEN'}
        </span>
      </div>

      {kind === 'focus' && (
        <div className="relative my-auto grid grid-cols-12 items-center gap-3 py-2">
          <div className="col-span-5 flex items-center justify-center">
            <div
              className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-black/70 sm:h-28 sm:w-28"
              style={{ boxShadow: `0 0 36px ${accent}24` }}
            >
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={accent}
                  strokeWidth="4"
                  strokeDasharray="264"
                  strokeDashoffset="62"
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-center">
                <span className="block font-mono text-sm font-bold text-white sm:text-base">25:00</span>
                <span className="block font-mono text-[8px] uppercase tracking-widest text-zinc-400">DEEP WORK</span>
              </div>
            </div>
          </div>
          <div className="col-span-7 space-y-2">
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="flex items-center justify-between font-mono text-[9px] text-zinc-400">
                <span>STREAK</span>
                <span style={{ color: accent }}>14 DAYS</span>
              </div>
              <div className="mt-1.5 flex gap-1">
                {[1, 1, 1, 1, 1, 0.4, 0.2].map((v, idx) => (
                  <span
                    key={idx}
                    className="h-1.5 flex-1 rounded-full"
                    style={{ backgroundColor: accent, opacity: v }}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <span className="flex-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-center font-mono text-[9px] text-zinc-300">
                RAIN · 40%
              </span>
              <span className="flex-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1.5 text-center font-mono text-[9px] text-zinc-300">
                OLED 0.0
              </span>
            </div>
          </div>
        </div>
      )}

      {kind === 'telemetry' && (
        <div className="relative my-auto grid grid-cols-3 gap-2 py-2">
          <div className="col-span-2 rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between font-mono text-[9px] text-zinc-400">
              <span>LLM PIPELINE · NODE 04</span>
              <span style={{ color: accent }}>98.4%</span>
            </div>
            <div className="mt-2.5 flex h-12 items-end gap-1.5">
              {[38, 64, 52, 88, 72, 95, 68, 82, 58, 90].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm"
                  style={{
                    height: `${h}%`,
                    backgroundColor: i > 6 ? accent : 'rgba(255,255,255,0.2)',
                  }}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <span className="font-mono text-[9px] text-zinc-500">CMD + K</span>
            <div className="space-y-1.5">
              <div className="h-2 w-full rounded bg-white/15" />
              <div className="h-2 w-3/4 rounded bg-white/10" />
            </div>
            <span className="font-mono text-[9px] text-zinc-300">12-COL</span>
          </div>
        </div>
      )}

      {kind === 'neural' && (
        <div className="relative my-auto space-y-2.5 py-2">
          <div className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[9px] text-zinc-400">
              <span>ALPHA / FOCUS CALIBRATION</span>
              <span style={{ color: accent }}>LOCKED · 91%</span>
            </div>
            <svg viewBox="0 0 280 48" className="h-11 w-full">
              <path
                d="M0 24 Q 18 6, 36 24 T 72 24 T 108 18 T 144 28 T 180 14 T 216 26 T 252 20 T 280 24"
                fill="none"
                stroke={accent}
                strokeWidth="2"
              />
              <path
                d="M0 26 Q 22 36, 44 24 T 88 20 T 132 30 T 176 22 T 220 26 T 280 22"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.2"
              />
            </svg>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['CH-1 SYNC', 'CH-2 CALM', '91% PASS'].map((item) => (
              <div
                key={item}
                className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1.5 text-center font-mono text-[9px] text-zinc-300"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      )}

      {kind === 'system' && (
        <div className="relative my-auto grid grid-cols-3 gap-2.5 py-2">
          <div className="col-span-2 rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="h-2 w-16 rounded-full" style={{ backgroundColor: accent }} />
            <div className="mt-2 h-1.5 w-28 rounded-full bg-white/15" />
            <div className="mt-4 flex gap-1.5">
              <div className="h-5 w-12 rounded-md bg-white/15" />
              <div className="h-5 w-10 rounded-md border border-white/10" />
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <Sparkles className="h-4 w-4" style={{ color: accent }} />
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-white/15" />
              <div className="h-1.5 w-2/3 rounded-full bg-white/10" />
            </div>
          </div>
        </div>
      )}

      <div className="relative flex items-center justify-between text-[10px] font-mono text-zinc-400">
        <span className="truncate">{project.title}</span>
        <span className="shrink-0">{project.clientYear}</span>
      </div>
    </div>
  );
}

export function MediaRenderer({
  project,
  onVideoPlay,
  compact = false,
  accent = '#a78bfa',
}: MediaRendererProps) {
  const aspectClass =
    project.category === 'video' && project.aspectRatio === '9:16'
      ? 'aspect-[9/14]'
      : compact
      ? 'aspect-[16/10]'
      : 'aspect-video';

  if (project.mediaUrl && project.mediaType === 'video') {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-white/[0.1] bg-black`}>
        <video
          src={project.mediaUrl}
          controls
          playsInline
          preload="metadata"
          onPlay={() => onVideoPlay?.(project)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (project.mediaUrl && project.mediaType === 'embed') {
    const embedUrl = getEmbedUrl(project.mediaUrl) || project.mediaUrl;
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-white/[0.1] bg-black`}
        onClick={() => onVideoPlay?.(project)}
      >
        <iframe
          src={embedUrl}
          title={project.title}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  if (project.mediaUrl && project.mediaType === 'image') {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl border border-white/[0.1] bg-zinc-950`}>
        <img
          src={project.mediaUrl}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (project.category === 'video') {
    return (
      <div
        className={`console-dark-surface relative flex w-full ${aspectClass} flex-col justify-between overflow-hidden rounded-xl border border-white/[0.1] bg-[#050508] p-4 sm:p-5`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background: `radial-gradient(circle at 72% 28%, ${accent}24, transparent 58%)`,
          }}
        />
        <div className="relative flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.18em] text-zinc-400">
          <span className="flex items-center gap-1.5 font-mono truncate">
            <Film className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
            {project.aspectRatio || '16:9'} MASTER
          </span>
          <span className="shrink-0 font-mono text-zinc-400">
            {project.duration || '02:14'}
          </span>
        </div>

        <div className="relative my-auto flex flex-col items-center justify-center gap-2.5 py-2">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white transition-transform duration-300 group-hover:scale-110"
            style={{ boxShadow: `0 0 28px ${accent}26` }}
          >
            <Play className="ml-0.5 h-5 w-5 fill-white" />
          </div>
          <span className="text-center font-mono text-[11px] text-zinc-300">
            {project.role || project.clientYear}
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          {[32, 54, 40, 76, 60, 44, 82, 52, 36, 68, 48, 30].map((h, i) => (
            <div
              key={i}
              className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full rounded-full"
                style={{ width: `${h}%`, backgroundColor: i % 3 === 0 ? accent : 'rgba(255,255,255,0.38)' }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return <UiSpecimenFallback project={project} aspectClass={aspectClass} accent={accent} />;
}
