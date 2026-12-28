'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface ParticleCinemaSceneProps {
  themeConfig: ExperienceThemeConfig;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion: boolean;
  displayName: string;
  headline: string;
  bio: string;
  onExploreClick: () => void;
  accent?: string;
  stageFooter?: React.ReactNode;
}

/**
 * Generates an anatomically proportioned sculptural human bust point cloud
 * (cranial vault, brow, nose bridge, jaw, neck, and shoulders) + subtle volumetric dust.
 */
function generateSculpturePoints(count: number) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  const warmWhite = new THREE.Color('#f4efe6');
  const champagne = new THREE.Color('#dec8a2');
  const silver = new THREE.Color('#8e96a3');

  const bustCount = Math.floor(count * 0.88);

  for (let i = 0; i < count; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let lum = 0.7;

    if (i < bustCount) {
      const r = Math.random();
      if (r < 0.48) {
        // Cranial & Facial Sculpture
        const u = Math.random() * Math.PI * 2;
        const v = Math.acos(2 * Math.random() - 1);
        const rx = 0.68;
        const ry = 0.88;
        const rz = 0.76;

        x = rx * Math.sin(v) * Math.cos(u);
        y = ry * Math.cos(v) + 0.72;
        z = rz * Math.sin(v) * Math.sin(u);

        // Sculpt jawline taper below y = 0.65
        if (y < 0.65) {
          const t = Math.max(0, (0.65 - y) / 0.8);
          x *= 1 - t * 0.34;
          if (z > 0) z *= 1 - t * 0.12;
        }
        // Subtle brow & nose bridge relief on front (+z)
        if (z > 0.35 && Math.abs(x) < 0.16 && y > 0.42 && y < 0.88) {
          z += 0.12 * (1 - Math.abs(x) / 0.16);
          lum = 1.0;
        }
        // Eye socket recess
        if (z > 0.3 && Math.abs(Math.abs(x) - 0.24) < 0.13 && y > 0.7 && y < 0.88) {
          z -= 0.08;
          lum = 0.45;
        }
        // Slight asymmetric 3/4 turn for cinematic portrait composition
        const angle = 0.26;
        const nx = x * Math.cos(angle) - z * Math.sin(angle);
        const nz = x * Math.sin(angle) + z * Math.cos(angle);
        x = nx;
        z = nz;

        lum = Math.max(lum, 0.45 + 0.55 * Math.max(0, z / 0.8));
      } else if (r < 0.66) {
        // Neck column
        const theta = Math.random() * Math.PI * 2;
        const h = Math.random(); // 0..1
        const rad = 0.33 + 0.05 * Math.cos(h * Math.PI);
        x = rad * Math.cos(theta);
        z = rad * Math.sin(theta) * 0.92;
        y = -0.32 + h * 0.52;
        lum = 0.42 + 0.35 * Math.max(0, z / rad);
      } else {
        // Draped architectural shoulders / bust base
        const t = (Math.random() - 0.5) * 2; // -1..1 across shoulders
        const depth = (Math.random() - 0.5) * 2;
        const yDrop = Math.pow(Math.abs(t), 1.65) * 0.48;
        const heightOffset = Math.random() * 0.65;

        x = t * 1.68;
        y = -0.32 - yDrop - heightOffset * 0.75;
        z = depth * (0.48 * (1 - Math.abs(t) * 0.35));

        const angle = 0.26;
        const nx = x * Math.cos(angle) - z * Math.sin(angle);
        const nz = x * Math.sin(angle) + z * Math.cos(angle);
        x = nx;
        z = nz;

        lum = 0.35 + 0.5 * Math.max(0, z / 0.5) * (1 - heightOffset * 0.5);
      }
      // Micro organic surface jitter
      x += (Math.random() - 0.5) * 0.028;
      y += (Math.random() - 0.5) * 0.028;
      z += (Math.random() - 0.5) * 0.028;
    } else {
      // Atmospheric volumetric cinema dust motes
      x = (Math.random() - 0.5) * 6.5;
      y = (Math.random() - 0.5) * 4.2;
      z = (Math.random() - 0.5) * 3.8 - 0.5;
      lum = 0.25 + Math.random() * 0.45;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const c = lum > 0.78 ? warmWhite : lum > 0.52 ? champagne : silver;
    colors[i * 3] = c.r * lum;
    colors[i * 3 + 1] = c.g * lum;
    colors[i * 3 + 2] = c.b * lum;

    sizes[i] = i < bustCount ? 1.8 + Math.random() * 2.2 : 1.1 + Math.random() * 1.6;
  }

  return { positions, colors, sizes, bustCount };
}

export function ParticleCinemaScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  bio,
  onExploreClick,
  accent = '#a8d8ff',
  stageFooter,
}: ParticleCinemaSceneProps) {
  const [phaseLabel, setPhaseLabel] = useState<'SCULPTED' | 'DISINTEGRATING' | 'RECONSTRUCTING'>('SCULPTED');

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, qualityScale, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0.15, isMobile ? 5.6 : 4.6);

      const baseCount = Math.round(12500 * qualityScale);
      const count = Math.max(2400, Math.min(15000, baseCount));
      const { positions, colors, sizes, bustCount } = generateSculpturePoints(count);

      const homePositions = new Float32Array(positions);
      const velocities = new Float32Array(count * 3);

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

      const uniforms = {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uPulse: { value: 0 },
        uSizeScale: { value: isMobile ? 0.62 : 1.0 },
        uAlphaScale: { value: isMobile ? 0.56 : 0.86 },
      };

      const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute vec3 aColor;
          attribute float aSize;
          varying vec3 vColor;
          varying float vDepth;
          uniform float uPixelRatio;
          uniform float uSizeScale;
          void main() {
            vColor = aColor;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vDepth = clamp((-mvPosition.z - 2.0) / 5.0, 0.0, 1.0);
            gl_PointSize = aSize * uSizeScale * uPixelRatio * (15.0 / max(-mvPosition.z, 1.0));
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          varying float vDepth;
          uniform float uPulse;
          uniform float uAlphaScale;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float alpha = exp(-d * d * 14.0) * (uAlphaScale - vDepth * 0.38);
            vec3 col = vColor * (1.0 + uPulse * 0.55);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });

      const points = new THREE.Points(geometry, material);
      points.position.set(isMobile ? 0 : 0.95, 0.05, 0);
      scene.add(points);

      let pointerNX = 0;
      let pointerNY = 0;
      let pointerActive = false;
      const pointer3D = new THREE.Vector3(99, 99, 0);
      const raycaster = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

      let state: 'assembled' | 'disintegrating' | 'reconstructing' = 'assembled';
      let stateTimer = 0;

      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;
      const animStrength = (themeConfig.animationIntensity ?? 80) / 100;

      const triggerDisintegration = () => {
        if (state !== 'assembled' || isReduced) return;
        state = 'disintegrating';
        stateTimer = 0;
        setPhaseLabel('DISINTEGRATING');
        soundEngine.playInteraction('scatter');

        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const x = positions[idx];
          const y = positions[idx + 1];
          const z = positions[idx + 2];
          const len = Math.max(0.2, Math.hypot(x, y, z));
          const speed = (1.6 + Math.random() * 2.8) * (0.6 + interactionStrength * 0.6);

          // Art-directed radial + upward spiral impulse
          velocities[idx] = (x / len) * speed + (Math.random() - 0.5) * 1.1;
          velocities[idx + 1] = (y / len) * speed + Math.random() * 0.7;
          velocities[idx + 2] = (z / len) * speed + (Math.random() - 0.5) * 1.6;
        }
      };

      return {
        onResize: (w) => {
          const narrow = w < 768;
          points.position.x = narrow ? 0 : 0.95;
          camera.position.z = narrow ? 6.1 : 4.6;
          uniforms.uSizeScale.value = narrow ? 0.62 : 1.0;
          uniforms.uAlphaScale.value = narrow ? 0.56 : 0.86;
        },
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
          pointerActive = true;
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          raycaster.ray.intersectPlane(plane, pointer3D);
          // Convert to points local space
          pointer3D.sub(points.position);
        },
        onClick: () => {
          triggerDisintegration();
        },
        onFrame: (dt, elapsed) => {
          const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;

          // Subtle depth-weighted parallax
          const targetRotY = pointerActive ? pointerNX * 0.18 * interactionStrength : 0;
          const targetRotX = pointerActive ? -pointerNY * 0.1 * interactionStrength : 0;
          points.rotation.y += (targetRotY - points.rotation.y) * Math.min(1, dt * 3.5);
          points.rotation.x += (targetRotX - points.rotation.x) * Math.min(1, dt * 3.5);

          if (state === 'disintegrating') {
            stateTimer += dt;
            uniforms.uPulse.value = Math.max(0, 1 - stateTimer * 1.2);
            const drag = Math.pow(0.22, dt);

            for (let i = 0; i < count; i++) {
              const idx = i * 3;
              positions[idx] += velocities[idx] * dt;
              positions[idx + 1] += velocities[idx + 1] * dt;
              positions[idx + 2] += velocities[idx + 2] * dt;
              velocities[idx] *= drag;
              velocities[idx + 1] *= drag;
              velocities[idx + 2] *= drag;
            }

            if (stateTimer >= 1.35) {
              state = 'reconstructing';
              stateTimer = 0;
              setPhaseLabel('RECONSTRUCTING');
              soundEngine.playInteraction('transition');
            }
          } else if (state === 'reconstructing') {
            stateTimer += dt;
            uniforms.uPulse.value = Math.sin(Math.min(1, stateTimer / 1.4) * Math.PI) * 0.85;
            const spring = Math.min(1, dt * 4.2);

            let maxResidual = 0;
            for (let i = 0; i < count; i++) {
              const idx = i * 3;
              const dx = homePositions[idx] - positions[idx];
              const dy = homePositions[idx + 1] - positions[idx + 1];
              const dz = homePositions[idx + 2] - positions[idx + 2];
              positions[idx] += dx * spring;
              positions[idx + 1] += dy * spring;
              positions[idx + 2] += dz * spring;
              if (i < bustCount) {
                maxResidual = Math.max(maxResidual, Math.abs(dx) + Math.abs(dy) + Math.abs(dz));
              }
            }

            if (stateTimer > 1.7 || maxResidual < 0.025) {
              state = 'assembled';
              uniforms.uPulse.value = 0;
              setPhaseLabel('SCULPTED');
            }
          } else {
            // Assembled state: organic breathing + cursor proximity field
            uniforms.uPulse.value *= Math.pow(0.1, dt);
            const radius = 0.85;
            const pushStrength = 1.6 * interactionStrength;
            const breathAmp = isReduced ? 0 : 0.014 * animStrength;

            for (let i = 0; i < count; i++) {
              const idx = i * 3;
              const hx = homePositions[idx];
              const hy = homePositions[idx + 1];
              const hz = homePositions[idx + 2];

              // Gentle organic drift
              const drift =
                i < bustCount
                  ? Math.sin(elapsed * 0.9 + hy * 2.1 + hx) * breathAmp
                  : Math.sin(elapsed * 0.4 + i) * 0.08 * animStrength;

              let tx = hx + drift;
              let ty = hy + (i < bustCount ? 0 : Math.cos(elapsed * 0.35 + i) * 0.06 * animStrength);
              let tz = hz;

              if (pointerActive && !isReduced && i < bustCount) {
                const dx = positions[idx] - pointer3D.x;
                const dy = positions[idx + 1] - pointer3D.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < radius * radius) {
                  const dist = Math.max(0.05, Math.sqrt(distSq));
                  const falloff = 1 - dist / radius;
                  const force = falloff * falloff * pushStrength;
                  // Radial + tangential swirl displacement
                  tx += (dx / dist) * force * 0.45 - (dy / dist) * force * 0.25;
                  ty += (dy / dist) * force * 0.45 + (dx / dist) * force * 0.25;
                  tz += force * 0.35;
                }
              }

              const lerpRate = Math.min(1, dt * 6.5);
              positions[idx] += (tx - positions[idx]) * lerpRate;
              positions[idx + 1] += (ty - positions[idx + 1]) * lerpRate;
              positions[idx + 2] += (tz - positions[idx + 2]) * lerpRate;
            }
          }

          posAttr.needsUpdate = true;
        },
        dispose: () => {
          geometry.dispose();
          material.dispose();
        },
      };
    },
    [themeConfig.interactionIntensity, themeConfig.animationIntensity]
  );

  const fallback = (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-zinc-950 via-black to-black p-8 text-center">
      <div className="max-w-md space-y-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-amber-200/70">
          {displayName} · PARTICLE CINEMA
        </p>
        <p className="text-sm text-zinc-400">
          Interactive 3D particle sculpture fallback mode active.
        </p>
      </div>
    </div>
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#040406] md:min-h-[clamp(540px,72svh,800px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={fallback}
          dataCursor={phaseLabel === 'SCULPTED' ? 'SCATTER' : 'WAIT'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#040406] to-transparent md:hidden"
        />
      </div>

      {/* Directional darkroom scrim on >=768px so particle silhouette never collides with typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(4,4,6,0.93) 0%, rgba(4,4,6,0.74) 44%, rgba(4,4,6,0.12) 76%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-amber-200/85">
            {displayName} · FILM EDITOR &amp; COLORIST
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] tracking-widest text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            {phaseLabel}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1
            className="console-display font-bold uppercase text-white"
            style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
          >
            {headline}
          </h1>
          <p className="max-w-[54ch] text-xs leading-relaxed text-zinc-300/90 sm:text-sm lg:text-base">
            {bio}
          </p>

          <div className="pointer-events-auto flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreClick}
              data-cursor="PLAY"
              style={{ backgroundColor: accent }}
              className="tactile-btn console-focus-ring min-h-[42px] rounded-full px-5 py-2.5 text-xs font-semibold text-black hover:opacity-90"
            >
              Explore Selected Cuts
            </button>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Touch or move to disturb · Click sculpture to scatter
            </span>
          </div>
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
