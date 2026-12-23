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
}: AnamorphicNoirSceneProps) {
  const [apertureSnap, setApertureSnap] = useState(false);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0.05, isMobile ? 6.2 : 5.0);

      const ambient = new THREE.AmbientLight(0xffffff, 0.18);
      scene.add(ambient);

      const spot = new THREE.SpotLight(0xdbeafe, 65, 24, Math.PI / 3.5, 0.6);
      spot.position.set(4, 4, 5);
      scene.add(spot);

      const rim = new THREE.DirectionalLight(0xa8d8ff, 2.2);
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
      const streakUniforms = { uIntensity: { value: 0.35 } };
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
          void main() {
            float hx = exp(-abs(vUv.x - 0.5) * 4.5);
            float vy = exp(-abs(vUv.y - 0.5) * 14.0);
            float alpha = hx * vy * uIntensity;
            gl_FragColor = vec4(0.66, 0.85, 1.0, alpha);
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
    [themeConfig.interactionIntensity]
  );

  return (
    <div className="webgl-stage-dark relative h-[78vh] min-h-[580px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#040508]">
      <SceneHost
        setup={setup}
        renderQuality={themeConfig.renderQuality}
        performanceMode={performanceMode}
        mobileQualityMode={mobileQualityMode}
        reducedMotion={reducedMotion}
        fallback={
          <div className="flex h-full items-center justify-center p-10 text-sm text-zinc-400">
            Anamorphic Noir optical lens fallback active.
          </div>
        }
        dataCursor={apertureSnap ? 'CLOSE' : 'FLARE'}
        className="absolute inset-0 h-full w-full"
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-sky-200/80">
            {displayName} · ANAMORPHIC NOIR
          </span>
          <span className="rounded-full border border-white/10 bg-black/60 px-3 py-1 font-mono text-[10px] text-zinc-400">
            {apertureSnap ? '2.39:1 FLARE ENGAGED' : 'RACK FOCUS · CLICK TO FLARE'}
          </span>
        </div>

        <div className="max-w-lg space-y-4">
          <h1
            className="text-4xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl"
            style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
          >
            {headline}
          </h1>
          {featuredProject && (
            <button
              type="button"
              onClick={() => onSelectProject(featuredProject)}
              data-cursor="PLAY"
              className="pointer-events-auto rounded-full bg-sky-200 px-5 py-2.5 text-xs font-semibold text-black hover:bg-sky-100"
            >
              ▶ Play Featured: {featuredProject.title}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
