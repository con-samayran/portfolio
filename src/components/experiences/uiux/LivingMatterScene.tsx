'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface LivingMatterSceneProps {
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

export function LivingMatterScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  featuredProject,
  onSelectProject,
  accent = '#a78bfa',
  stageFooter,
}: LivingMatterSceneProps) {
  const [splitActive, setSplitActive] = useState(false);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0, isMobile ? 5.8 : 4.8);

      const key = new THREE.SpotLight(0xf6f0e6, 55, 22, Math.PI / 3, 0.5);
      key.position.set(3.5, 4.5, 5);
      scene.add(key);

      const rim = new THREE.DirectionalLight(0xa78bfa, 2.0);
      rim.position.set(-4, -2, 3);
      scene.add(rim);

      const detail = isMobile ? 16 : 34;
      const mainGeo = new THREE.IcosahedronGeometry(1.15, detail);
      const basePos = new Float32Array(mainGeo.attributes.position.array);

      const fluidMat = new THREE.MeshPhysicalMaterial({
        color: 0xc9ced8,
        metalness: 0.78,
        roughness: 0.14,
        iridescence: 0.85,
        iridescenceIOR: 1.32,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });

      const coreMesh = new THREE.Mesh(mainGeo, fluidMat);
      coreMesh.position.set(isMobile ? 0 : 0.9, 0.05, 0);
      scene.add(coreMesh);

      // 5 Satellite Orbiting Forms for Mitosis Split
      const satGeo = new THREE.IcosahedronGeometry(0.32, 12);
      const satellites: { mesh: THREE.Mesh; angleOffset: number }[] = [];
      for (let i = 0; i < 5; i++) {
        const sat = new THREE.Mesh(satGeo, fluidMat);
        sat.position.copy(coreMesh.position);
        sat.scale.setScalar(0.01);
        scene.add(sat);
        satellites.push({ mesh: sat, angleOffset: (i / 5) * Math.PI * 2 });
      }

      let pointerNX = 0;
      let pointerNY = 0;
      let dragging = false;
      let stretchVec = new THREE.Vector2(0, 0);
      let isSplit = false;
      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
          if (dragging) {
            stretchVec.set(nx * 0.45, ny * 0.45);
          }
        },
        onPointerDown: () => {
          dragging = true;
        },
        onPointerUp: () => {
          dragging = false;
        },
        onClick: () => {
          isSplit = !isSplit;
          setSplitActive(isSplit);
          soundEngine.playInteraction('scatter');
        },
        onFrame: (dt, elapsed) => {
          if (!dragging) {
            stretchVec.multiplyScalar(Math.pow(0.08, dt));
          }

          if (!isReduced) {
            const posAttr = mainGeo.attributes.position as THREE.BufferAttribute;
            const arr = posAttr.array as Float32Array;
            const amp = 0.14 * interactionStrength;
            for (let i = 0; i < arr.length; i += 3) {
              const bx = basePos[i];
              const by = basePos[i + 1];
              const bz = basePos[i + 2];
              const ripple =
                Math.sin(bx * 2.8 + elapsed * 1.6 + pointerNX * 2) *
                Math.cos(by * 2.5 - elapsed * 1.3 + pointerNY * 2) *
                amp;
              const s = 1 + ripple;
              arr[i] = bx * s + stretchVec.x * (bx * 0.35);
              arr[i + 1] = by * s + stretchVec.y * (by * 0.35);
              arr[i + 2] = bz * s;
            }
            posAttr.needsUpdate = true;
            mainGeo.computeVertexNormals();
          }

          const coreTargetScale = isSplit ? 0.56 : 1.0;
          coreMesh.scale.lerp(
            new THREE.Vector3(coreTargetScale, coreTargetScale, coreTargetScale),
            Math.min(1, dt * 4.5)
          );
          coreMesh.rotation.y += dt * 0.25;

          satellites.forEach((sat, idx) => {
            const orbitAngle = sat.angleOffset + elapsed * 0.55;
            const goalPos = isSplit
              ? new THREE.Vector3(
                  coreMesh.position.x + Math.cos(orbitAngle) * 1.65,
                  coreMesh.position.y + Math.sin(orbitAngle) * 1.25,
                  Math.sin(orbitAngle * 2 + idx) * 0.45
                )
              : coreMesh.position;
            const goalScale = isSplit ? 1 : 0.01;
            sat.mesh.position.lerp(goalPos, Math.min(1, dt * 4.2));
            sat.mesh.scale.lerp(
              new THREE.Vector3(goalScale, goalScale, goalScale),
              Math.min(1, dt * 4.2)
            );
          });
        },
      };
    },
    [themeConfig.interactionIntensity]
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#060609] md:min-h-[clamp(520px,70svh,780px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Living Matter shader fallback active.
            </div>
          }
          dataCursor={splitActive ? 'COALESCE' : 'STRETCH / SPLIT'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#060609] to-transparent md:hidden"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,6,9,0.92) 0%, rgba(6,6,9,0.7) 42%, rgba(6,6,9,0.12) 74%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
            {displayName} · LIVING MATTER
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            {splitActive ? 'ORBITAL MITOSIS · CLICK TO COALESCE' : 'DRAG TO STRETCH · CLICK TO SPLIT'}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1 className="console-display font-bold text-white">{headline}</h1>
          {splitActive && featuredProject && (
            <button
              type="button"
              onClick={() => onSelectProject(featuredProject)}
              data-cursor="VIEW"
              className="pointer-events-auto console-focus-ring min-h-[42px] rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200"
            >
              Inspect Case Study: {featuredProject.title}
            </button>
          )}
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
