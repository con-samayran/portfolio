'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface AnamorphicNoirSceneProps {
  themeConfig: ExperienceThemeConfig;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion: boolean;
  displayName: string;
  headline: string;
  featuredProject: Project | null;
  onSelectProject: (project: Project) => void;
  accent?: string;
  stageFooter?: React.ReactNode;
}

export function AnamorphicNoirScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  featuredProject,
  onSelectProject,
  accent = '#a8d8ff',
  stageFooter,
}: AnamorphicNoirSceneProps) {
  const [apertureSnap, setApertureSnap] = useState(false);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0.05, isMobile ? 6.2 : 5.0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.18);
      scene.add(ambient);

      const spot = new THREE.SpotLight(0xfff1d6, 65, 24, Math.PI / 3.5, 0.6);
      spot.position.set(4, 4, 5);
      scene.add(spot);

      const accentColor = new THREE.Color(accent || '#f59e0b');
      const rim = new THREE.DirectionalLight(accentColor, 2.2);
      rim.position.set(-5, -2, -3);
      scene.add(rim);

      const rig = new THREE.Group();
      rig.position.set(isMobile ? 0 : 0.85, 0, 0);
      scene.add(rig);

      // Matte Anodized Lens Housing Rings
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0x16181f,
        metalness: 0.85,
        roughness: 0.28,
      });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        metalness: 0.05,
        roughness: 0.06,
        transmission: 0.9,
        ior: 1.52,
        thickness: 0.45,
        clearcoat: 1.0,
      });

      const elements: { ring: THREE.Mesh; glass: THREE.Mesh; baseZ: number }[] = [];
      [-0.7, 0, 0.7].forEach((z, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.25 - idx * 0.12, 0.06, 20, 64),
          metalMat
        );
        ring.position.z = z;
        const glass = new THREE.Mesh(
          new THREE.CylinderGeometry(1.18 - idx * 0.12, 1.18 - idx * 0.12, 0.08, 48),
          glassMat
        );
        glass.rotation.x = Math.PI / 2;
        glass.position.z = z;
        rig.add(ring, glass);
        elements.push({ ring, glass, baseZ: z });
      });

      // Horizontal Anamorphic Flare Streak Shader Plane
      const streakGeo = new THREE.PlaneGeometry(7.2, 0.42);
      const streakUniforms = {
        uIntensity: { value: 0.38 },
        uColor: { value: new THREE.Color(accent || '#f59e0b') },
      };
      const streakMat = new THREE.ShaderMaterial({
        uniforms: streakUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uIntensity;
          uniform vec3 uColor;
          void main() {
            float hx = exp(-abs(vUv.x - 0.5) * 4.5);
            float vy = exp(-abs(vUv.y - 0.5) * 14.0);
            float alpha = hx * vy * uIntensity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      });
      const streak = new THREE.Mesh(streakGeo, streakMat);
      streak.position.z = 0.85;
      rig.add(streak);

      let pointerNX = 0;
      let pointerNY = 0;
      let snapped = false;
      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
        },
        onClick: () => {
          snapped = !snapped;
          setApertureSnap(snapped);
          soundEngine.playInteraction('film');
        },
        onFrame: (dt, elapsed) => {
          const targetRY = pointerNX * 0.35 * interactionStrength;
          const targetRX = -pointerNY * 0.2 * interactionStrength;
          rig.rotation.y += (targetRY - rig.rotation.y) * Math.min(1, dt * 4);
          rig.rotation.x += (targetRX - rig.rotation.x) * Math.min(1, dt * 4);

          streakUniforms.uIntensity.value +=
            ((snapped ? 0.92 : 0.36) - streakUniforms.uIntensity.value) * Math.min(1, dt * 5);

          elements.forEach((el, i) => {
            const zTarget = snapped ? el.baseZ * 1.65 : el.baseZ;
            el.ring.position.z += (zTarget - el.ring.position.z) * Math.min(1, dt * 5);
            el.glass.position.z = el.ring.position.z;
            if (!isReduced) {
              el.ring.rotation.z = elapsed * (0.08 * (i + 1));
            }
          });
        },
        dispose: () => {
          streakGeo.dispose();
          streakMat.dispose();
          metalMat.dispose();
          glassMat.dispose();
        },
      };
    },
    [themeConfig.interactionIntensity, accent]
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#040508] md:min-h-[clamp(540px,72svh,800px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Anamorphic Noir optical lens fallback active.
            </div>
          }
          dataCursor={apertureSnap ? 'CLOSE' : 'FLARE'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#040508] to-transparent md:hidden"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(4,5,8,0.92) 0%, rgba(4,5,8,0.72) 42%, rgba(4,5,8,0.12) 76%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-sky-200/85">
            {displayName} · ANAMORPHIC NOIR
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            {apertureSnap ? '2.39:1 FLARE ENGAGED' : 'RACK FOCUS · CLICK TO FLARE'}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1
            className="console-display font-bold uppercase text-white"
            style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
          >
            {headline}
          </h1>
          {featuredProject && (
            <button
              type="button"
              onClick={() => onSelectProject(featuredProject)}
              data-cursor="PLAY"
              style={{ backgroundColor: accent }}
              className="pointer-events-auto console-focus-ring min-h-[42px] rounded-full px-5 py-2.5 text-xs font-semibold text-black hover:opacity-90"
            >
              ▶ Play Featured: {featuredProject.title}
            </button>
          )}
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
