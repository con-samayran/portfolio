'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface AfterimageSceneProps {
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

export function AfterimageScene({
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
}: AfterimageSceneProps) {
  const [morphed, setMorphed] = useState(false);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0, isMobile ? 5.6 : 4.7);

      const keyLight = new THREE.SpotLight(0xf3eee6, 60, 20, Math.PI / 3, 0.5);
      keyLight.position.set(3.5, 4, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa8c5e2, 2.2);
      rimLight.position.set(-4, -2, 3);
      scene.add(rimLight);

      // THE LIVING LENS: Central Optical Liquid Chrome Sculpture
      const lensGeo = new THREE.IcosahedronGeometry(1.18, isMobile ? 24 : 42);
      const basePos = new Float32Array(lensGeo.attributes.position.array);

      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0xd4d8de,
        metalness: 0.94,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        iridescence: 0.55,
        iridescenceIOR: 1.35,
      });

      const lensMesh = new THREE.Mesh(lensGeo, lensMat);
      lensMesh.position.set(isMobile ? 0 : 0.9, 0.05, 0);
      scene.add(lensMesh);

      // 14 Optical Glass/Chrome Shards forming geometric frame on click
      const shardGeo = new THREE.BoxGeometry(0.32, 0.62, 0.04);
      const shardMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.15,
        roughness: 0.06,
        transmission: 0.85,
        ior: 1.48,
        thickness: 0.4,
      });

      const shards: {
        mesh: THREE.Mesh;
        ringPos: THREE.Vector3;
        framePos: THREE.Vector3;
        ringRot: number;
      }[] = [];

      const shardCount = 14;
      for (let i = 0; i < shardCount; i++) {
        const angle = (i / shardCount) * Math.PI * 2;
        const m = new THREE.Mesh(shardGeo, shardMat);
        const rx = Math.cos(angle) * 2.05 + (isMobile ? 0 : 0.9);
        const ry = Math.sin(angle) * 1.65;
        const rz = Math.sin(angle * 2) * 0.35;

        // Architectural 16:9 frame coordinates on click
        const fx =
          (i < 7 ? -1.45 + i * 0.48 : -1.45 + (i - 7) * 0.48) + (isMobile ? 0 : 0.9);
        const fy = i < 7 ? 0.92 : -0.92;

        m.position.set(rx, ry, rz);
        m.rotation.z = angle + Math.PI / 2;
        scene.add(m);

        shards.push({
          mesh: m,
          ringPos: new THREE.Vector3(rx, ry, rz),
          framePos: new THREE.Vector3(fx, fy, 0.65),
          ringRot: angle + Math.PI / 2,
        });
      }

      let pointerNX = 0;
      let pointerNY = 0;
      let isMorphed = false;
      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
        },
        onClick: () => {
          isMorphed = !isMorphed;
          setMorphed(isMorphed);
          soundEngine.playInteraction('glass');
        },
        onFrame: (dt, elapsed) => {
          const posAttr = lensGeo.attributes.position as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;

          if (!isReduced) {
            const warpAmp = (isMorphed ? 0.04 : 0.12) * interactionStrength;
            for (let i = 0; i < arr.length; i += 3) {
              const bx = basePos[i];
              const by = basePos[i + 1];
              const bz = basePos[i + 2];
              const wave =
                Math.sin(bx * 2.6 + elapsed * 1.5 + pointerNX * 2.2) *
                Math.cos(by * 2.4 - elapsed * 1.2 + pointerNY * 2.2) *
                warpAmp;
              const scale = 1 + wave;
              arr[i] = bx * scale;
              arr[i + 1] = by * scale;
              arr[i + 2] = bz * scale;
            }
            posAttr.needsUpdate = true;
            lensGeo.computeVertexNormals();
          }

          lensMesh.rotation.y += (pointerNX * 0.45 - lensMesh.rotation.y) * Math.min(1, dt * 3);
          lensMesh.rotation.x += (-pointerNY * 0.35 - lensMesh.rotation.x) * Math.min(1, dt * 3);
          const targetLensScale = isMorphed ? 0.65 : 1;
          lensMesh.scale.lerp(
            new THREE.Vector3(targetLensScale, targetLensScale, targetLensScale),
            Math.min(1, dt * 4)
          );

          shards.forEach((s, idx) => {
            const target = isMorphed ? s.framePos : s.ringPos;
            s.mesh.position.lerp(target, Math.min(1, dt * 4.5));
            const targetRot = isMorphed ? 0 : s.ringRot + (isReduced ? 0 : elapsed * 0.12);
            s.mesh.rotation.z += (targetRot - s.mesh.rotation.z) * Math.min(1, dt * 4.5);
            if (!isMorphed && !isReduced) {
              s.mesh.position.y += Math.sin(elapsed * 1.1 + idx) * 0.002;
            }
          });
        },
      };
    },
    [themeConfig.interactionIntensity]
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#040407] md:min-h-[clamp(540px,72svh,800px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Afterimage optical lens fallback active.
            </div>
          }
          dataCursor={morphed ? 'RESET' : 'MORPH'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#040407] to-transparent md:hidden"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(4,4,7,0.92) 0%, rgba(4,4,7,0.72) 42%, rgba(4,4,7,0.12) 76%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
            {displayName} · AFTERIMAGE
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            {morphed ? 'ARCHITECTURAL FRAME' : 'LIVING LENS · CLICK TO MORPH'}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1
            className="console-display font-bold uppercase text-white"
            style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
          >
            {headline}
          </h1>
          {morphed && featuredProject && (
            <button
              type="button"
              onClick={() => onSelectProject(featuredProject)}
              data-cursor="PLAY"
              style={{ backgroundColor: accent }}
              className="pointer-events-auto console-focus-ring min-h-[42px] rounded-full px-5 py-2.5 text-xs font-semibold text-black hover:opacity-90"
            >
              ▶ Preview Featured: {featuredProject.title}
            </button>
          )}
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
