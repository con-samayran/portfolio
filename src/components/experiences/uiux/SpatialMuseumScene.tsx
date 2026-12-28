'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface SpatialMuseumSceneProps {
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

export function SpatialMuseumScene({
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
}: SpatialMuseumSceneProps) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile } = ctx;
      const defaultCamPos = new THREE.Vector3(0, 1.35, isMobile ? 7.8 : 6.4);
      const defaultLookAt = new THREE.Vector3(0, 0.5, 0);
      camera.position.copy(defaultCamPos);

      scene.fog = new THREE.FogExp2(0x060608, 0.085);

      const ambient = new THREE.AmbientLight(0xffffff, 0.25);
      scene.add(ambient);

      const overhead = new THREE.DirectionalLight(0xf6f0e6, 2.0);
      overhead.position.set(2, 8, 4);
      scene.add(overhead);

      // Architectural Floor Plane
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 36),
        new THREE.MeshStandardMaterial({
          color: 0x090a0d,
          metalness: 0.45,
          roughness: 0.38,
        })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -0.8;
      scene.add(floor);

      // Architectural Monoliths / Plinth Zones for each project
      const zoneProjects = projects.slice(0, 3);
      const monolithMat = new THREE.MeshStandardMaterial({
        color: 0x181a20,
        metalness: 0.35,
        roughness: 0.55,
      });

      const zones: {
        mesh: THREE.Mesh;
        strip: THREE.Mesh;
        project: Project;
        camTarget: THREE.Vector3;
        lookTarget: THREE.Vector3;
      }[] = [];

      zoneProjects.forEach((proj, idx) => {
        const x = (idx - 1) * (isMobile ? 2.1 : 2.65);
        const z = idx === 1 ? -0.4 : 0.35;

        const plinth = new THREE.Mesh(
          new THREE.BoxGeometry(1.45, 2.3, 0.45),
          monolithMat.clone()
        );
        plinth.position.set(x, 0.35, z);
        scene.add(plinth);

        const stripMat = new THREE.MeshBasicMaterial({ color: 0x52525b });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(1.47, 0.04, 0.47), stripMat);
        strip.position.set(x, 1.52, z);
        scene.add(strip);

        zones.push({
          mesh: plinth,
          strip,
          project: proj,
          camTarget: new THREE.Vector3(x, 0.9, z + 2.8),
          lookTarget: new THREE.Vector3(x, 0.55, z),
        });
      });

      const raycaster = new THREE.Raycaster();
      let hoveredIdx = -1;
      let activeZoneIdx: number | null = null;
      const currentLookAt = defaultLookAt.clone();
      let pointerNX = 0;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          const hits = raycaster.intersectObjects(zones.map((z) => z.mesh));
          const nextHover = hits.length > 0 ? zones.findIndex((z) => z.mesh === hits[0].object) : -1;
          hoveredIdx = nextHover;
          zones.forEach((z, i) => {
            const mat = z.strip.material as THREE.MeshBasicMaterial;
            mat.color.setHex(i === hoveredIdx || i === activeZoneIdx ? 0xa78bfa : 0x52525b);
          });
        },
        onClick: (nx, ny) => {
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          const hits = raycaster.intersectObjects(zones.map((z) => z.mesh));
          if (hits.length > 0) {
            const idx = zones.findIndex((z) => z.mesh === hits[0].object);
            if (idx >= 0) {
              if (activeZoneIdx === idx) {
                onSelectProject(zones[idx].project);
              } else {
                activeZoneIdx = idx;
                setFocusedIndex(idx);
                soundEngine.playInteraction('transition');
              }
              return;
            }
          }
          activeZoneIdx = null;
          setFocusedIndex(null);
        },
        onFrame: (dt) => {
          const goalPos =
            activeZoneIdx !== null
              ? zones[activeZoneIdx].camTarget
              : new THREE.Vector3(
                  defaultCamPos.x + pointerNX * 0.45,
                  defaultCamPos.y,
                  defaultCamPos.z
                );
          const goalLook =
            activeZoneIdx !== null ? zones[activeZoneIdx].lookTarget : defaultLookAt;

          camera.position.lerp(goalPos, Math.min(1, dt * 3.8));
          currentLookAt.lerp(goalLook, Math.min(1, dt * 3.8));
          camera.lookAt(currentLookAt);
        },
      };
    },
    [projects]
  );

  const focusedProject = focusedIndex !== null ? projects[focusedIndex] : null;

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#060608] md:min-h-[clamp(520px,70svh,780px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Spatial Design Museum gallery fallback active.
            </div>
          }
          dataCursor={focusedProject ? 'OPEN CASE' : 'ENTER ZONE'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#060608] to-transparent md:hidden"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,6,8,0.9) 0%, rgba(6,6,8,0.65) 42%, rgba(6,6,8,0.12) 74%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
            {displayName} · SPATIAL DESIGN MUSEUM
          </span>
          {focusedProject && (
            <button
              type="button"
              onClick={() => setFocusedIndex(null)}
              className="pointer-events-auto console-focus-ring min-h-[36px] rounded-full border border-white/15 bg-black/75 px-3.5 py-1 font-mono text-[10px] text-white"
            >
              ← Return to Hall
            </button>
          )}
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1 className="console-display font-bold text-white">
            {focusedProject ? focusedProject.title : headline}
          </h1>
          <p className="max-w-[54ch] text-xs leading-relaxed text-zinc-300/90 sm:text-sm lg:text-base">
            {focusedProject
              ? focusedProject.description
              : 'Click an architectural monolith to enter its exhibition room.'}
          </p>
          <div className="pointer-events-auto flex flex-wrap gap-2">
            {projects.slice(0, 3).map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProject(p)}
                data-cursor="VIEW"
                className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 font-mono text-[10px] text-white hover:border-white/40"
              >
                <span style={{ color: accent }}>0{idx + 1}</span>
                <span>{p.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {stageFooter && <div className="relative z-20">{stageFooter}</div>}
    </div>
  );
}
