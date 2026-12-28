'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface DigitalAtelierSceneProps {
  themeConfig: ExperienceThemeConfig;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion: boolean;
  displayName: string;
  headline: string;
  bio: string;
  projects: Project[];
  onSelectProject: (project: Project) => void;
  accent?: string;
  stageFooter?: React.ReactNode;
}

function createUiPlateTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b0c10';
    ctx.fillRect(0, 0, 512, 340);

    // Subtle Swiss architectural grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 32; x < 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 340);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.strokeRect(18, 18, 476, 304);

    ctx.fillStyle = '#a78bfa';
    ctx.font = '600 14px monospace';
    ctx.fillText(`0${index + 1} // ${project.toolTag.toUpperCase()}`, 36, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px sans-serif';
    ctx.fillText(project.title.slice(0, 24), 36, 130);

    ctx.fillStyle = '#a1a1aa';
    ctx.font = '400 16px sans-serif';
    ctx.fillText(project.description.slice(0, 52) + '...', 36, 180);

    // Minimalist wireframe UI blocks
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(36, 224, 180, 64);
    ctx.fillRect(232, 224, 240, 64);

    ctx.fillStyle = '#e4e4e7';
    ctx.font = '600 14px monospace';
    ctx.fillText(project.metrics || project.clientYear, 52, 262);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function DigitalAtelierScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  bio,
  projects,
  onSelectProject,
  accent = '#a78bfa',
  stageFooter,
}: DigitalAtelierSceneProps) {
  const [assembledMode, setAssembledMode] = useState<'sculptural' | 'reorganized'>('sculptural');

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0.1, isMobile ? 6.4 : 5.2);

      const ambient = new THREE.AmbientLight(0xffffff, 0.35);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xfff5e9, 2.4);
      keyLight.position.set(4, 5, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xa78bfa, 1.4);
      rimLight.position.set(-5, 2, -2);
      scene.add(rimLight);

      const group = new THREE.Group();
      group.position.set(isMobile ? 0 : 0.95, 0.05, 0);
      scene.add(group);

      // Architectural Titanium Frame Rail
      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xb4b8c2,
        metalness: 0.9,
        roughness: 0.22,
      });
      const railGeo = new THREE.BoxGeometry(0.035, 2.8, 0.035);
      const railL = new THREE.Mesh(railGeo, metalMat);
      railL.position.set(-1.55, 0, -0.25);
      const railR = new THREE.Mesh(railGeo, metalMat);
      railR.position.set(1.55, 0, -0.25);
      group.add(railL, railR);

      // Sculptural Frosted Glass Interface Plates mapped to real UI/UX projects
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        metalness: 0.05,
        roughness: 0.12,
        transmission: 0.88,
        ior: 1.45,
        thickness: 0.35,
        clearcoat: 1.0,
      });

      const plates: {
        mesh: THREE.Mesh;
        project: Project;
        sculptPos: THREE.Vector3;
        gridPos: THREE.Vector3;
        dragOffset: THREE.Vector3;
        velocity: THREE.Vector3;
      }[] = [];

      const displayProjects = projects.slice(0, 3);
      const plateGeo = new THREE.BoxGeometry(1.75, 1.15, 0.05);

      displayProjects.forEach((proj, i) => {
        const tex = createUiPlateTexture(proj, i);
        const faceMat = new THREE.MeshPhysicalMaterial({
          map: tex,
          roughness: 0.18,
          metalness: 0.1,
          clearcoat: 0.9,
        });
        const mesh = new THREE.Mesh(plateGeo, [
          glassMat,
          glassMat,
          glassMat,
          glassMat,
          faceMat,
          glassMat,
        ]);

        const sculptPos = new THREE.Vector3(
          (i - 1) * 0.45,
          (1 - i) * 0.48,
          (2 - i) * 0.32 - 0.1
        );
        const gridPos = new THREE.Vector3((i - 1) * 1.15, i === 1 ? 0.68 : -0.58, 0.35);

        mesh.position.copy(sculptPos);
        group.add(mesh);

        plates.push({
          mesh,
          project: proj,
          sculptPos,
          gridPos,
          dragOffset: new THREE.Vector3(),
          velocity: new THREE.Vector3(),
        });
      });

      let pointerNX = 0;
      let pointerNY = 0;
      let draggedPlate: (typeof plates)[number] | null = null;
      const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const dragHit = new THREE.Vector3();
      const prevDragHit = new THREE.Vector3();
      const raycaster = new THREE.Raycaster();
      let reorganized = false;
      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;

      return {
        onResize: (w) => {
          const narrow = w < 768;
          group.position.x = narrow ? 0 : 0.95;
          camera.position.z = narrow ? 6.6 : 5.2;
        },
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
          if (draggedPlate) {
            raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
            if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
              const delta = dragHit.clone().sub(prevDragHit);
              draggedPlate.dragOffset.add(delta);
              draggedPlate.velocity.copy(delta).multiplyScalar(14);
              prevDragHit.copy(dragHit);
            }
          }
        },
        onPointerDown: (nx, ny) => {
          raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
          const hits = raycaster.intersectObjects(plates.map((p) => p.mesh));
          if (hits.length > 0) {
            draggedPlate = plates.find((p) => p.mesh === hits[0].object) || null;
            if (draggedPlate) {
              dragPlane.setFromNormalAndCoplanarPoint(
                new THREE.Vector3(0, 0, 1),
                hits[0].point
              );
              prevDragHit.copy(hits[0].point);
              soundEngine.playInteraction('glass');
            }
          }
        },
        onPointerUp: () => {
          draggedPlate = null;
        },
        onClick: (nx, ny) => {
          if (reorganized) {
            raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
            const hits = raycaster.intersectObjects(plates.map((p) => p.mesh));
            if (hits.length > 0) {
              const found = plates.find((p) => p.mesh === hits[0].object);
              if (found) {
                soundEngine.playInteraction('glass');
                onSelectProject(found.project);
                return;
              }
            }
          }
          reorganized = !reorganized;
          setAssembledMode(reorganized ? 'reorganized' : 'sculptural');
          soundEngine.playInteraction('transition');
        },
        onFrame: (dt, elapsed) => {
          // Subtle magnetic orientation toward pointer
          const targetRY = pointerNX * 0.22 * interactionStrength;
          const targetRX = -pointerNY * 0.14 * interactionStrength;
          group.rotation.y += (targetRY - group.rotation.y) * Math.min(1, dt * 4);
          group.rotation.x += (targetRX - group.rotation.x) * Math.min(1, dt * 4);

          const rate = Math.min(1, dt * 5.2);
          plates.forEach((p, idx) => {
            if (draggedPlate !== p) {
              p.dragOffset.addScaledVector(p.velocity, dt);
              p.velocity.multiplyScalar(Math.pow(0.08, dt));
              // Gentle spring return
              p.dragOffset.multiplyScalar(Math.pow(0.18, dt));
            }
            const baseTarget = reorganized ? p.gridPos : p.sculptPos;
            const hoverFloat = isReduced ? 0 : Math.sin(elapsed * 0.9 + idx * 1.4) * 0.03;
            const goal = new THREE.Vector3(
              baseTarget.x + p.dragOffset.x,
              baseTarget.y + p.dragOffset.y + hoverFloat,
              baseTarget.z + p.dragOffset.z
            );
            p.mesh.position.lerp(goal, rate);
          });
        },
      };
    },
    [projects, themeConfig.interactionIntensity]
  );

  return (
    <div className="webgl-stage-dark console-hairline relative flex w-full flex-col overflow-hidden border bg-[#06070a] md:min-h-[clamp(520px,70svh,780px)] md:justify-between">
      <div className="relative h-[36svh] min-h-[220px] max-h-[300px] w-full shrink-0 md:pointer-events-auto md:absolute md:inset-0 md:h-full md:max-h-none">
        <SceneHost
          setup={setup}
          renderQuality={themeConfig.renderQuality}
          performanceMode={performanceMode}
          mobileQualityMode={mobileQualityMode}
          reducedMotion={reducedMotion}
          fallback={
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-400">
              Digital Atelier architectural fallback active.
            </div>
          }
          dataCursor={assembledMode === 'reorganized' ? 'OPEN' : 'DRAG / CLICK'}
          className="h-full w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#06070a] to-transparent md:hidden"
        />
      </div>

      {/* Directional architectural scrim for crisp contrast on tablet/desktop/TV */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden md:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,7,10,0.92) 0%, rgba(6,7,10,0.74) 42%, rgba(6,7,10,0.12) 76%, transparent 100%)',
        }}
      />

      <div className="pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-6 p-4 sm:p-8 lg:p-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-300">
            {displayName} · DIGITAL ATELIER
          </span>
          <span
            className="rounded-full border border-white/15 bg-black/70 px-3 py-1 font-mono text-[10px] text-zinc-300"
            style={{ borderColor: `${accent}44` }}
          >
            {assembledMode === 'reorganized'
              ? 'INTERFACE GRID · CLICK PLATE'
              : 'DRAG PLATES · CLICK TO GRID'}
          </span>
        </div>

        <div className="my-auto max-w-xl space-y-4">
          <h1 className="console-display font-bold text-white">{headline}</h1>
          <p className="max-w-[54ch] text-xs leading-relaxed text-zinc-300/90 sm:text-sm lg:text-base">
            {bio}
          </p>

          {projects.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap gap-2 pt-1">
              {projects.slice(0, 3).map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p)}
                  data-cursor="VIEW"
                  className="console-focus-ring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 font-mono text-[10px] text-white backdrop-blur-md transition hover:border-white/45"
                >
                  <span style={{ color: accent }}>0{idx + 1}</span>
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
