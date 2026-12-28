'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Film,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

type TrackId = 'V2' | 'V1' | 'FX' | 'A1' | 'A2';

interface TimelineClip {
  id: string;
  track: TrackId;
  label: string;
  kind: 'cinema' | 'broll' | 'grade' | 'title' | 'dialogue' | 'score';
  start: number; // seconds
  duration: number; // seconds
  color: string;
  effects: string[];
}

const TOTAL_SECONDS = 24;

const INITIAL_TRACKS: {
  id: TrackId;
  name: string;
  kind: 'video' | 'fx' | 'audio';
  visible: boolean;
}[] = [
  { id: 'FX', name: 'FX · LUT / Title', kind: 'fx', visible: true },
  { id: 'V2', name: 'V2 · B-Roll', kind: 'video', visible: true },
  { id: 'V1', name: 'V1 · Main Cut', kind: 'video', visible: true },
  { id: 'A1', name: 'A1 · Dialogue', kind: 'audio', visible: true },
  { id: 'A2', name: 'A2 · Score/SFX', kind: 'audio', visible: true },
];

const INITIAL_CLIPS: TimelineClip[] = [
  {
    id: 'c-v1-1',
    track: 'V1',
    label: '01_WIDE_ARRIVAL.MOV',
    kind: 'cinema',
    start: 0,
    duration: 6.5,
    color: '#d97706',
    effects: ['LUT'],
  },
  {
    id: 'c-v1-2',
    track: 'V1',
    label: '02_CEREMONY_CUT.MOV',
    kind: 'cinema',
    start: 6.5,
    duration: 8.0,
    color: '#b45309',
    effects: ['Grain'],
  },
  {
    id: 'c-v1-3',
    track: 'V1',
    label: '03_RECEPTION_24FPS.MOV',
    kind: 'cinema',
    start: 14.5,
    duration: 7.5,
    color: '#ca8a04',
    effects: ['Halation'],
  },
  {
    id: 'c-v2-1',
    track: 'V2',
    label: 'BROLL_GOLDEN_FLARE.MOV',
    kind: 'broll',
    start: 4.0,
    duration: 5.5,
    color: '#0284c7',
    effects: ['Speed Ramp'],
  },
  {
    id: 'c-v2-2',
    track: 'V2',
    label: 'DETAIL_PORTRAIT_85MM.MOV',
    kind: 'broll',
    start: 12.5,
    duration: 6.0,
    color: '#0ea5e9',
    effects: ['LUT'],
  },
  {
    id: 'c-fx-1',
    track: 'FX',
    label: 'KODAK_2383_ADJ_LAYER',
    kind: 'grade',
    start: 1.5,
    duration: 12.0,
    color: '#9333ea',
    effects: ['LUT', 'Grain'],
  },
  {
    id: 'c-a1-1',
    track: 'A1',
    label: 'VOWS_LAV_CLEAN.WAV',
    kind: 'dialogue',
    start: 2.0,
    duration: 14.0,
    color: '#059669',
    effects: [],
  },
  {
    id: 'c-a2-1',
    track: 'A2',
    label: 'ANALOG_STRINGS_MASTER.WAV',
    kind: 'score',
    start: 0,
    duration: 22.0,
    color: '#10b981',
    effects: [],
  },
];

const FX_OPTIONS = ['LUT', 'Grain', 'Speed Ramp', 'Halation'] as const;

function format24fps(sec: number): string {
  const clamped = Math.max(0, Math.min(TOTAL_SECONDS, sec));
  const totalFrames = Math.floor(clamped * 24);
  const ff = totalFrames % 24;
  const s = Math.floor(clamped) % 60;
  const m = Math.floor(clamped / 60) % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `00:${pad(m)}:${pad(s)}:${pad(ff)}`;
}

export function InteractiveVideoTimeline({ accent }: { accent: string }) {
  const [tracks, setTracks] = useState(INITIAL_TRACKS);
  const [clips, setClips] = useState<TimelineClip[]>(INITIAL_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>('c-v1-1');
  const [playhead, setPlayhead] = useState<number>(3.2);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoom, setZoom] = useState<number>(1.0); // 0.65 .. 2.0

  const rulerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    clipId: string;
    mode: 'move' | 'resize-left' | 'resize-right';
    startX: number;
    origStart: number;
    origDuration: number;
  } | null>(null);
  const scrubbingRef = useRef(false);

  const pxPerSec = 36 * zoom;
  const trackWidthPx = Math.round(TOTAL_SECONDS * pxPerSec);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) || null,
    [clips, selectedClipId]
  );

  // Playback loop (lightweight RAF playhead animation, no heavy video decoding)
  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      setPlayhead((prev) => {
        const next = prev + dt;
        return next >= TOTAL_SECONDS ? 0 : next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  // Global pointer listeners for smooth clip drag / resize & ruler scrub
  useEffect(() => {
    function onPointerMove(e: PointerEvent) {
      if (scrubbingRef.current && rulerRef.current) {
        const rect = rulerRef.current.getBoundingClientRect();
        const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
        setPlayhead(Number(((relX / Math.max(rect.width, 1)) * TOTAL_SECONDS).toFixed(2)));
        return;
      }

      const drag = dragStateRef.current;
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      const dtSec = dx / pxPerSec;

      setClips((prev) =>
        prev.map((c) => {
          if (c.id !== drag.clipId) return c;
          if (drag.mode === 'move') {
            const nextStart = Math.max(
              0,
              Math.min(TOTAL_SECONDS - c.duration, Number((drag.origStart + dtSec).toFixed(2)))
            );
            return { ...c, start: nextStart };
          }
          if (drag.mode === 'resize-right') {
            const maxDur = TOTAL_SECONDS - drag.origStart;
            const nextDur = Math.max(1.0, Math.min(maxDur, Number((drag.origDuration + dtSec).toFixed(2))));
            return { ...c, duration: nextDur };
          }
          // resize-left
          const maxShift = drag.origDuration - 1.0;
          const clampedShift = Math.max(-drag.origStart, Math.min(maxShift, dtSec));
          return {
            ...c,
            start: Number((drag.origStart + clampedShift).toFixed(2)),
            duration: Number((drag.origDuration - clampedShift).toFixed(2)),
          };
        })
      );
    }

    function onPointerUp() {
      dragStateRef.current = null;
      scrubbingRef.current = false;
    }

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [pxPerSec]);

  function toggleTrackVisibility(id: TrackId) {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t))
    );
  }

  function splitSelectedClip() {
    if (!selectedClip) return;
    // Split at playhead if playhead is inside clip; otherwise split cleanly at midpoint
    const inside =
      playhead > selectedClip.start + 0.5 &&
      playhead < selectedClip.start + selectedClip.duration - 0.5;
    const splitPoint = inside
      ? playhead
      : Number((selectedClip.start + selectedClip.duration / 2).toFixed(2));

    const durA = Number((splitPoint - selectedClip.start).toFixed(2));
    const durB = Number((selectedClip.duration - durA).toFixed(2));
    if (durA < 0.8 || durB < 0.8) return;

    const partA: TimelineClip = {
      ...selectedClip,
      duration: durA,
    };
    const partB: TimelineClip = {
      ...selectedClip,
      id: `${selectedClip.id}-cut-${Date.now().toString(36)}`,
      label: `${selectedClip.label.replace(/\.[^.]+$/, '')}_B`,
      start: splitPoint,
      duration: durB,
    };

    setClips((prev) => {
      const idx = prev.findIndex((c) => c.id === selectedClip.id);
      if (idx < 0) return prev;
      const copy = [...prev];
      copy.splice(idx, 1, partA, partB);
      return copy;
    });
    setSelectedClipId(partB.id);
  }

  function removeSelectedClip() {
    if (!selectedClip) return;
    setClips((prev) => {
      const next = prev.filter((c) => c.id !== selectedClip.id);
      setSelectedClipId(next[0]?.id || '');
      return next;
    });
  }

  function nudgeSelectedClip(deltaSec: number) {
    if (!selectedClip) return;
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== selectedClip.id) return c;
        const nextStart = Math.max(0, Math.min(TOTAL_SECONDS - c.duration, c.start + deltaSec));
        return { ...c, start: Number(nextStart.toFixed(2)) };
      })
    );
  }

  function toggleClipEffect(fx: string) {
    if (!selectedClip) return;
    setClips((prev) =>
      prev.map((c) => {
        if (c.id !== selectedClip.id) return c;
        const has = c.effects.includes(fx);
        return {
          ...c,
          effects: has ? c.effects.filter((e) => e !== fx) : [...c.effects, fx],
        };
      })
    );
  }

  function resetTimeline() {
    setIsPlaying(false);
    setTracks(INITIAL_TRACKS);
    setClips(INITIAL_CLIPS);
    setSelectedClipId('c-v1-1');
    setPlayhead(3.2);
    setZoom(1.0);
  }

  // Active clip under playhead on visible video/FX tracks for miniature Program Monitor
  const activeMonitorClips = useMemo(() => {
    const visibleTrackIds = new Set(tracks.filter((t) => t.visible).map((t) => t.id));
    return clips.filter(
      (c) =>
        visibleTrackIds.has(c.track) &&
        (c.track === 'V1' || c.track === 'V2' || c.track === 'FX') &&
        playhead >= c.start &&
        playhead <= c.start + c.duration
    );
  }, [clips, tracks, playhead]);

  const activeTopVisual =
    activeMonitorClips.find((c) => c.track === 'V2') ||
    activeMonitorClips.find((c) => c.track === 'V1') ||
    null;
  const activeFxEffects = Array.from(
    new Set(activeMonitorClips.flatMap((c) => c.effects))
  );

  return (
    <div className="console-dark-surface console-hairline overflow-hidden rounded-2xl border bg-[#07080c]">
      {/* TOP NLE TOOLBAR + MINIATURE PROGRAM MONITOR */}
      <div className="grid border-b border-white/10 lg:grid-cols-12">
        {/* Program Monitor Preview */}
        <div className="border-b border-white/10 bg-black/70 p-4 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5" style={{ color: accent }} />
              PROGRAM MONITOR
            </span>
            <span className="text-white">{format24fps(playhead)}</span>
          </div>

          <div
            className="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-xl border border-white/15 p-3.5 transition-all duration-300"
            style={{
              background: activeTopVisual
                ? `radial-gradient(circle at 70% 30%, ${activeTopVisual.color}48, transparent 60%), linear-gradient(145deg, #0b0d14 0%, #15120d 100%)`
                : '#050507',
              filter: activeFxEffects.includes('LUT')
                ? 'contrast(1.1) saturate(1.18)'
                : 'contrast(0.96) saturate(0.85)',
            }}
          >
            {activeFxEffects.includes('Halation') && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  background: `radial-gradient(circle at 72% 28%, ${accent}55, transparent 55%)`,
                }}
              />
            )}
            <div className="relative flex items-center justify-between gap-2 font-mono text-[9px] text-zinc-300">
              <span>{activeTopVisual ? activeTopVisual.track : 'BLACK'}</span>
              <div className="flex flex-wrap gap-1">
                {activeFxEffects.map((fx) => (
                  <span
                    key={fx}
                    className="rounded bg-black/75 px-1.5 py-0.5 text-[8px] font-semibold uppercase"
                    style={{ color: accent }}
                  >
                    {fx}
                  </span>
                ))}
              </div>
            </div>

            <div className="relative my-auto text-center">
              <p className="font-mono text-xs font-semibold tracking-wider text-white sm:text-sm">
                {activeTopVisual ? activeTopVisual.label : 'TRACKS HIDDEN / GAP'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-zinc-400">
                {selectedClip
                  ? `Selected: ${selectedClip.label} (${selectedClip.duration.toFixed(1)}s)`
                  : 'Select any clip below to trim, split, or apply FX'}
              </p>
            </div>

            <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full transition-all"
                style={{
                  width: `${(playhead / TOTAL_SECONDS) * 100}%`,
                  backgroundColor: accent,
                }}
              />
            </div>
          </div>
        </div>

        {/* Editing & Transport Controls */}
        <div className="flex flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p
                className="font-mono text-[10px] uppercase tracking-[0.22em]"
                style={{ color: accent }}
              >
                INTERACTIVE EDIT BAY
              </p>
              <h3 className="mt-0.5 text-base font-semibold text-white sm:text-lg">
                Timeline Sequence Sandbox
              </h3>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                style={{ backgroundColor: accent }}
                className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-black hover:opacity-90"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={resetTimeline}
                title="Reset timeline"
                className="console-focus-ring inline-flex min-h-[38px] items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] text-zinc-300 hover:border-white/35 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Clip Actions Toolbar */}
          <div className="flex flex-wrap items-center gap-2 border-y border-white/10 py-3">
            <button
              type="button"
              disabled={!selectedClip}
              onClick={splitSelectedClip}
              className="console-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-white hover:bg-white/15 disabled:opacity-35"
            >
              <Scissors className="h-3.5 w-3.5" style={{ color: accent }} />
              <span>Split Clip</span>
            </button>

            <button
              type="button"
              disabled={!selectedClip}
              onClick={() => nudgeSelectedClip(-0.5)}
              title="Move clip earlier (-0.5s)"
              className="console-focus-ring inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/15 disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selectedClip}
              onClick={() => nudgeSelectedClip(0.5)}
              title="Move clip later (+0.5s)"
              className="console-focus-ring inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-200 hover:bg-white/15 disabled:opacity-35"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              disabled={!selectedClip}
              onClick={removeSelectedClip}
              className="console-focus-ring inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-1 text-[11px] font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-35"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove</span>
            </button>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.2).toFixed(2))))}
                aria-label="Zoom out timeline"
                className="console-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:text-white"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[42px] text-center font-mono text-[10px] text-zinc-300">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.2).toFixed(2))))}
                aria-label="Zoom in timeline"
                className="console-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-zinc-300 hover:text-white"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Visual Effect Indicators for Selected Clip */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              <Sparkles className="h-3 w-3" style={{ color: accent }} />
              Clip FX:
            </span>
            {FX_OPTIONS.map((fx) => {
              const active = selectedClip?.effects.includes(fx) ?? false;
              return (
                <button
                  key={fx}
                  type="button"
                  disabled={!selectedClip}
                  onClick={() => toggleClipEffect(fx)}
                  className={`console-focus-ring min-h-[32px] rounded-full border px-2.5 py-1 font-mono text-[10px] transition disabled:opacity-35 ${
                    active
                      ? 'border-transparent font-semibold text-black'
                      : 'border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/35'
                  }`}
                  style={active ? { backgroundColor: accent } : undefined}
                >
                  {active ? `✓ ${fx}` : `+ ${fx}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MULTI-TRACK TIMELINE WORKSPACE */}
      <div className="flex overflow-hidden">
        {/* Sticky Track Labels Column */}
        <div className="w-[116px] shrink-0 border-r border-white/10 bg-[#090a0f] sm:w-[148px]">
          <div className="flex h-8 items-center border-b border-white/10 px-3 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
            TRACKS
          </div>
          {tracks.map((track) => (
            <div
              key={track.id}
              className="flex h-12 items-center justify-between gap-1.5 border-b border-white/[0.07] px-2.5 sm:px-3"
            >
              <div className="min-w-0">
                <span className="block font-mono text-[10px] font-bold text-white">
                  {track.id}
                </span>
                <span className="block truncate text-[9px] text-zinc-400">
                  {track.name.replace(`${track.id} · `, '')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleTrackVisibility(track.id)}
                aria-label={`Toggle ${track.name}`}
                aria-pressed={track.visible}
                className="console-focus-ring inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-white/10 text-zinc-300 hover:border-white/35 hover:text-white"
              >
                {track.kind === 'audio' ? (
                  track.visible ? (
                    <Volume2 className="h-3.5 w-3.5" style={{ color: accent }} />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
                  )
                ) : track.visible ? (
                  <Eye className="h-3.5 w-3.5" style={{ color: accent }} />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-zinc-500" />
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Scrollable Ruler + Clip Lanes */}
        <div className="flex-1 overflow-x-auto bg-[#050608]">
          <div className="relative select-none" style={{ width: `${trackWidthPx}px` }}>
            {/* Time Ruler (Click or drag to scrub playhead) */}
            <div
              ref={rulerRef}
              onPointerDown={(e) => {
                scrubbingRef.current = true;
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                setPlayhead(Number(((relX / Math.max(rect.width, 1)) * TOTAL_SECONDS).toFixed(2)));
              }}
              className="relative h-8 cursor-ew-resize border-b border-white/15 bg-black/60"
            >
              {Array.from({ length: TOTAL_SECONDS + 1 }).map((_, sec) => (
                <div
                  key={sec}
                  className="absolute bottom-0 flex flex-col items-start"
                  style={{ left: `${sec * pxPerSec}px` }}
                >
                  {sec % 2 === 0 && (
                    <span className="ml-1 font-mono text-[9px] text-zinc-400">
                      00:{String(sec).padStart(2, '0')}
                    </span>
                  )}
                  <span
                    className={`w-px bg-white/25 ${sec % 2 === 0 ? 'h-2.5' : 'h-1.5 opacity-50'}`}
                  />
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            {tracks.map((track) => {
              const laneClips = clips.filter((c) => c.track === track.id);
              return (
                <div
                  key={track.id}
                  className={`relative h-12 border-b border-white/[0.07] transition-opacity ${
                    track.visible ? 'opacity-100' : 'opacity-30'
                  }`}
                >
                  {laneClips.map((clip) => {
                    const isSelected = clip.id === selectedClipId;
                    const leftPx = clip.start * pxPerSec;
                    const widthPx = Math.max(28, clip.duration * pxPerSec);

                    return (
                      <div
                        key={clip.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedClipId(clip.id);
                          dragStateRef.current = {
                            clipId: clip.id,
                            mode: 'move',
                            startX: e.clientX,
                            origStart: clip.start,
                            origDuration: clip.duration,
                          };
                        }}
                        style={{
                          left: `${leftPx}px`,
                          width: `${widthPx}px`,
                          backgroundColor: `${clip.color}30`,
                          borderColor: isSelected ? accent : `${clip.color}aa`,
                        }}
                        className={`group absolute bottom-1.5 top-1.5 flex select-none touch-none cursor-grab items-center justify-between overflow-hidden rounded-md border px-2 active:cursor-grabbing ${
                          isSelected ? 'ring-1 ring-white/80' : ''
                        }`}
                      >
                        {/* Left Trim Handle */}
                        <button
                          type="button"
                          aria-label={`Trim start of ${clip.label}`}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedClipId(clip.id);
                            dragStateRef.current = {
                              clipId: clip.id,
                              mode: 'resize-left',
                              startX: e.clientX,
                              origStart: clip.start,
                              origDuration: clip.duration,
                            };
                          }}
                          className="absolute inset-y-0 left-0 z-10 w-2.5 select-none touch-none cursor-ew-resize bg-white/15 opacity-60 transition group-hover:opacity-100"
                        />

                        <div className="min-w-0 flex-1 pr-1">
                          <span className="block truncate font-mono text-[9.5px] font-semibold text-white">
                            {clip.label}
                          </span>
                          {clip.effects.length > 0 && (
                            <span className="block truncate font-mono text-[8px] text-zinc-300">
                              {clip.effects.join(' · ')}
                            </span>
                          )}
                        </div>

                        {/* Waveform hint on audio clips */}
                        {track.kind === 'audio' && (
                          <div className="flex h-4 items-end gap-0.5 opacity-60">
                            {[40, 80, 55, 95, 65, 85, 50].map((h, i) => (
                              <span
                                key={i}
                                className="w-0.5 rounded-full bg-emerald-300"
                                style={{ height: `${h}%` }}
                              />
                            ))}
                          </div>
                        )}

                        {/* Right Trim Handle */}
                        <button
                          type="button"
                          aria-label={`Trim end of ${clip.label}`}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedClipId(clip.id);
                            dragStateRef.current = {
                              clipId: clip.id,
                              mode: 'resize-right',
                              startX: e.clientX,
                              origStart: clip.start,
                              origDuration: clip.duration,
                            };
                          }}
                          className="absolute inset-y-0 right-0 z-10 w-2.5 select-none touch-none cursor-ew-resize bg-white/15 opacity-60 transition group-hover:opacity-100"
                        />
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {/* Playhead Needle */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 top-0 z-20 w-[2px]"
              style={{
                left: `${playhead * pxPerSec}px`,
                backgroundColor: accent,
                boxShadow: `0 0 10px ${accent}`,
              }}
            >
              <span
                className="block h-3 w-3 -translate-x-[5px] rotate-45 rounded-xs"
                style={{ backgroundColor: accent }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Hint */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/50 px-4 py-2 font-mono text-[10px] text-zinc-400">
        <span>Drag clips · Trim clip edges · Click ruler to scrub playhead · Split or add FX</span>
        <span>24FPS · NLE VISUAL SANDBOX</span>
      </div>
    </div>
  );
}
