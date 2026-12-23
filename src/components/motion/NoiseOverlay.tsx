'use client';

interface NoiseOverlayProps {
  grainEnabled: boolean;
  scanlinesEnabled: boolean;
}

export function NoiseOverlay({
  grainEnabled,
  scanlinesEnabled,
}: NoiseOverlayProps) {
  return (
    <>
      {grainEnabled && <div className="fx-grain" aria-hidden="true" />}
      {scanlinesEnabled && <div className="fx-scanlines" aria-hidden="true" />}
    </>
  );
}
