'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface KineticMonolithSceneProps {
  themeConfig: ExperienceThemeConfig;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion: boolean;
  displayName: string;
  headline: string;
  projects: Project[];
  onSelectProject: (project: Project) => void;
  accent?: string;
  stageFooter?: React.ReactNode;
}

export function KineticMonolithScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  projects,
  onSelectProject,
  accent = '#a78bfa',
  stageFooter,
}: KineticMonolithSceneProps) {
  const [pulseCount, setPulseCount] = useState(0);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced, qualityScale } = ctx;
      camera.position.set(0, 3.8, isMobile ? 7.8 : 6.4);
      camera.lookAt(0, 0.2, 0);

      scene.fog = new THREE.FogExp2(0x050508, 0.08);

      // Architectural 3-point lighting
      const ambient = new THREE.AmbientLight(0xffffff, 0.2);
      scene.add(ambient);

      const keyLight = new THREE.SpotLight(0xf6ead7, 75, 28, Math.PI / 3.2, 0.55);
      keyLight.position.set(5, 8, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa78bfa, 2.1);
      rimLight.position.set(-6, 3, -5);
      scene.add(rimLight);

      // Custom GLSL Subtle Architectural Floor Grid
      const floorGeo = new THREE.PlaneGeometry(24, 24);
      const floorMat = new THREE.ShaderMaterial({
        transparent: true,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          void main() {
            vec2 grid = abs(fract(vUv * 24.0 - 0.5) - 0.5) / fwidth(vUv * 24.0);
            float line = min(grid.x, grid.y);
            float alpha = (1.0 - min(line, 1.0)) * 0.14;
            float radial = 1.0 - smoothstep(0.15, 0.5, length(vUv - 0.5));
            gl_FragColor = vec4(0.85, 0.87, 0.92, alpha * radial);
          }
        `,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.5;
      scene.add(floor);

      // 144-Pillar GPU InstancedMesh Architectural Field (12x12 desktop, 8x8 mobile)
      const gridSize = isMobile || qualityScale < 0.6 ? 8 : 12;
      const total = gridSize * gridSize;
      const spacing = 0.48;
      const offset = ((gridSize - 1) * spacing) / 2;

      const pillarGeo = new THREE.BoxGeometry(0.32, 1.0, 0.32);
      const pillarMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.72,
        roughness: 0.24,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      });

      const instanced = new THREE.InstancedMesh(pillarGeo, pillarMat, total);
      instanced.position.set(isMobile ? 0 : 0.85, 0, 0);
      scene.add(instanced);

      const coords: { x: number; z: number; currentH: number }[] = [];
      const baseColor = new THREE.Color(0x161820);
      const peakColor = new THREE.Color(0xdcd3c0);
      const tempColor = new THREE.Color();
      const dummy = new THREE.Object3D();

      let idx = 0;
      for (let gx = 0; gx < gridSize; gx++) {
        for (let gz = 0; gz < gridSize; gz++) {
          const x = gx * spacing - offset;
          const z = gz * spacing - offset;
          coords.push({ x, z, currentH: 0.45 });

          dummy.position.set(x, -0.25, z);
          dummy.scale.set(1, 0.45, 1);
          dummy.updateMatrix();
          instanced.setMatrixAt(idx, dummy.matrix);
          instanced.setColorAt(idx, baseColor);
          idx++;
        }
      }
      instanced.instanceMatrix.needsUpdate = true;
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;

      // Raycasting onto horizontal interaction plane
      const raycaster = new THREE.Raycaster();
      const hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const pointerWorld = new THREE.Vector3(99, 0, 99);
      let pointerActive = false;
      let pointerNX = 0;
      let pointerNY = 0;

      // Resonance Wave Pulse State
      let waveOrigin = new THREE.Vector3(0, 0, 0);
      let waveAge = 99;

      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;
      const animStrength = (themeConfig.animationIntensity ?? 80) / 100;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
          pointerActive = true;
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          if (raycaster.ray.intersectPlane(hitPlane, pointerWorld)) {
            pointerWorld.sub(instanced.position);
          }
        },
        onClick: (nx, ny) => {
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          const hit = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(hitPlane, hit)) {
            waveOrigin.copy(hit).sub(instanced.position);
          } else {
            waveOrigin.set(0, 0, 0);
          }
          waveAge = 0;
          setPulseCount((c) => c + 1);
          soundEngine.playInteraction('glass');
        },
        onFrame: (dt, elapsed) => {
          if (waveAge < 4.5) {
            waveAge += dt;
          }

          // Subtle architectural camera drift
          const camTargetX = pointerActive ? pointerNX * 0.65 * interactionStrength : 0;
          const camTargetY = 3.7 + (pointerActive ? pointerNY * 0.35 * interactionStrength : 0);
          camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 3);
          camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 3);
          camera.lookAt(isMobile ? 0 : 0.45, 0.15, 0);

          const lerpRate = Math.min(1, dt * 7);

          for (let i = 0; i < total; i++) {
            const c = coords[i];
            let targetH =
              0.38 +
              (isReduced
                ? 0
                : Math.sin(c.x * 1.3 + elapsed * 1.2) *
                  Math.cos(c.z * 1.3 + elapsed * 0.9) *
                  0.16 *
                  animStrength);

            // Pointer magnetic elevation
            if (pointerActive && !isReduced) {
              const dist = Math.hypot(c.x - pointerWorld.x, c.z - pointerWorld.z);
              if (dist < 1.8) {
                const influence = Math.pow(1 - dist / 1.8, 2);
                targetH += influence * 1.55 * interactionStrength;
              }
            }

            // Concentric harmonic resonance wave on click
            if (waveAge < 4.2 && !isReduced) {
              const distFromWave = Math.hypot(c.x - waveOrigin.x, c.z - waveOrigin.z);
              const waveFront = waveAge * 3.4;
              const ringDist = Math.abs(distFromWave - waveFront);
              if (ringDist < 0.85) {
                const amp = (1 - ringDist / 0.85) * Math.max(0, 1 - waveAge / 3.8);
                targetH += amp * 1.65;
              }
            }

            c.currentH += (targetH - c.currentH) * lerpRate;

            dummy.position.set(c.x, c.currentH * 0.5 - 0.5, c.z);
            dummy.scale.set(1, Math.max(0.15, c.currentH), 1);
            dummy.updateMatrix();
            instanced.setMatrixAt(i, dummy.matrix);

            const colorMix = Math.min(1, Math.max(0, (c.currentH - 0.4) / 1.4));
            tempColor.copy(baseColor).lerp(peakColor, colorMix);
            instanced.setColorAt(i, tempColor);
          }

          instanced.instanceMatrix.needsUpdate = true;
          if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
        },
        dispose: () => {
          floorGeo.dispose();
          floorMat.dispose();
          pillarGeo.dispose();
          pillarMat.dispose();
        },
      };
    },
    [themeConfig.interactionIntensity, themeConfig.animationIntensity]
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#050508] md:min-h-[clamp(520px,70svh,780px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Kinetic Monolith architectural array fallback active.
            </div>
          }
          dataCursor="RESONATE"
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#050508] to-transparent md:hidden"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(5,5,8,0.92) 0%, rgba(5,5,8,0.7) 42%, rgba(5,5,8,0.12) 74%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
            {displayName} · KINETIC MONOLITH
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            144 INSTANCED PILLARS · PULSES: {pulseCount}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1 className="console-display font-bold text-white">{headline}</h1>
          <p className="max-w-[54ch] text-xs leading-relaxed text-zinc-300/90 sm:text-sm lg:text-base">
            Move across the obsidian monolith field to sculpt harmonic elevation, or click to trigger a resonance wave.
          </p>

          {projects.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap gap-2 pt-1">
              {projects.slice(0, 3).map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p)}
                  data-cursor="VIEW"
                  className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 font-mono text-[10px] text-white backdrop-blur-md hover:border-amber-200/60"
                >
                  <span style={{ color: accent }}>0{i + 1}</span>
                  <span>{p.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
