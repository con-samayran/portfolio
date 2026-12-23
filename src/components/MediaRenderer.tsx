'use client';

import React from 'react';
import { Film, Layers, Play, Sparkles } from 'lucide-react';
import { Project } from '@/types/portfolio';
import { getEmbedUrl } from '@/lib/media';

interface MediaRendererProps {
  project: Project;
  onVideoPlay?: (project: Project) => void;
  compact?: boolean;
}

export function MediaRenderer({ project, onVideoPlay, compact = false }: MediaRendererProps) {
  const aspectClass = compact ? 'aspect-[16/10]' : 'aspect-video';

  if (project.mediaUrl && project.mediaType === 'video') {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-black border border-white/[0.08]`}>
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
        className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-black border border-white/[0.08]`}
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
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-xl bg-zinc-950 border border-white/[0.08]`}>
        <img
          src={project.mediaUrl}
          alt={project.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Bespoke OLED fallback visual before custom media is uploaded
  if (project.category === 'video') {
    return (
      <div
        className={`relative flex w-full ${aspectClass} flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#050507] p-5`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_25%,rgba(255,255,255,0.08),transparent_55%)]" />
        <div className="relative flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Film className="h-3.5 w-3.5 text-zinc-400" />
            {project.toolTag}
          </span>
          <span className="font-mono text-zinc-600">00:02:14:08</span>
        </div>

        <div className="relative my-auto flex flex-col items-center justify-center gap-2.5 py-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white shadow-[0_0_30px_rgba(255,255,255,0.06)] transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5 fill-white" />
          </div>
          <span className="text-xs font-medium text-zinc-400">
            {project.clientYear}
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          {[32, 54, 40, 76, 60, 44, 82, 52, 36, 68, 48, 30].map((h, i) => (
            <div
              key={i}
              className="h-1 flex-1 rounded-full bg-white/10 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-white/35"
                style={{ width: `${h}%` }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full ${aspectClass} flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#050507] p-5`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.07),transparent_55%)]" />
      <div className="relative flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        <span className="flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5 text-zinc-400" />
          {project.toolTag}
        </span>
        <Sparkles className="h-3.5 w-3.5 text-zinc-600" />
      </div>

      <div className="relative my-auto grid grid-cols-3 gap-2.5 py-2">
        <div className="col-span-2 rounded-lg border border-white/[0.07] bg-white/[0.03] p-3">
          <div className="h-2 w-14 rounded-full bg-white/25" />
          <div className="mt-2 h-1.5 w-24 rounded-full bg-white/10" />
          <div className="mt-4 flex gap-1.5">
            <div className="h-5 w-12 rounded-md bg-white/15" />
            <div className="h-5 w-10 rounded-md border border-white/10" />
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <div className="h-6 w-6 rounded-full border border-white/20 bg-white/10" />
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-full bg-white/15" />
            <div className="h-1.5 w-2/3 rounded-full bg-white/10" />
          </div>
        </div>
      </div>

      <div className="relative flex items-center justify-between text-[11px] text-zinc-500">
        <span>OLED Interface System</span>
        <span>{project.clientYear}</span>
      </div>
    </div>
  );
}
