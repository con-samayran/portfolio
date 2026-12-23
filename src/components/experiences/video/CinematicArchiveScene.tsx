'use client';

import React, { useCallback, useState } from 'react';
import * as THREE from 'three';
import { SceneContext, SceneHost, SceneSetupFn } from '@/lib/webgl/SceneHost';
import { ExperienceThemeConfig, Project } from '@/types/portfolio';
import { soundEngine } from '@/lib/audio/soundEngine';

interface CinematicArchiveSceneProps {
  themeConfig: ExperienceThemeConfig;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion: boolean;
  displayName: string;
  headline: string;
  projects: Project[];
  onSelectProject: (project: Project) => void;
}

function createProjectStripTexture(project: Project, index: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 300;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09090c';
    ctx.fillRect(0, 0, 512, 300);

    // Subtle film sprocket border
    ctx.fillStyle = '#18181f';
    for (let x = 14; x < 500; x += 28) {
      ctx.fillRect(x, 10, 14, 10);
      ctx.fillRect(x, 280, 14, 10);
    }

    const grad = ctx.createLinearGradient(0, 30, 512, 270);
    grad.addColorStop(0, '#19181d');
    grad.addColorStop(1, '#0b0b0e');
    ctx.fillStyle = grad;
    ctx.fillRect(16, 30, 480, 240);

    ctx.strokeStyle = 'rgba(222, 200, 162, 0.35)';
    ctx.strokeRect(16, 30, 480, 240);

    ctx.fillStyle = '#dec8a2';
    ctx.font = '600 16px monospace';
    ctx.fillText(`REEL 0${index + 1} · ${project.duration || '02:14'}`, 36, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px sans-serif';
    ctx.fillText(project.title.slice(0, 28), 36, 148);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '500 16px monospace';
    ctx.fillText(`${project.toolTag} · ${project.clientYear}`, 36, 224);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function CinematicArchiveScene({
  themeConfig,
  performanceMode,
  mobileQualityMode,
  reducedMotion,
  displayName,
  headline,
  projects,
  onSelectProject,
}: CinematicArchiveSceneProps) {
  const [stripsReleased, setStripsReleased] = useState(false);

  const setup = useCallback<SceneSetupFn>(
    (ctx: SceneContext) => {
      const { scene, camera, isMobile, reducedMotion: isReduced } = ctx;
      camera.position.set(0, 0.2, isMobile ? 6.2 : 5.2);

      // Studio lighting: warm key, cool rim
      const ambient = new THREE.AmbientLight(0xffffff, 0.22);
      scene.add(ambient);

      const keyLight = new THREE.SpotLight(0xf6e3c2, 55, 22, Math.PI / 4, 0.55);
      keyLight.position.set(4, 5, 5);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x8aa8cc, 1.8);
      rimLight.position.set(-5, 2, -3);
      scene.add(rimLight);

      // Anodized Aluminum & Matte Carbon Film Reel
      const reelGroup = new THREE.Group();
      reelGroup.position.set(isMobile ? 0 : 0.9, 0.1, 0);
      scene.add(reelGroup);

      const brushedMetal = new THREE.MeshStandardMaterial({
        color: 0xb9bec7,
        metalness: 0.88,
        roughness: 0.28,
      });
      const darkAnodized = new THREE.MeshStandardMaterial({
        color: 0x121318,
        metalness: 0.65,
        roughness: 0.42,
      });
      const tapeMat = new THREE.MeshStandardMaterial({
        color: 0x070709,
        metalness: 0.2,
        roughness: 0.55,
      });

      const flangeGeo = new THREE.TorusGeometry(1.35, 0.055, 16, 64);
      const frontFlange = new THREE.Mesh(flangeGeo, brushedMetal);
      frontFlange.position.z = 0.22;
      const backFlange = new THREE.Mesh(flangeGeo, brushedMetal);
      backFlange.position.z = -0.22;
      reelGroup.add(frontFlange, backFlange);

      const tapeCore = new THREE.Mesh(
        new THREE.CylinderGeometry(1.12, 1.12, 0.4, 48),
        tapeMat
      );
      tapeCore.rotation.x = Math.PI / 2;
      reelGroup.add(tapeCore);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.52, 32),
        darkAnodized
      );
      hub.rotation.x = Math.PI / 2;
      reelGroup.add(hub);

      // 6 Radial Spokes
      const spokeGeo = new THREE.BoxGeometry(0.08, 2.6, 0.04);
      for (let i = 0; i < 3; i++) {
        const spokeF = new THREE.Mesh(spokeGeo, darkAnodized);
        spokeF.position.z = 0.21;
        spokeF.rotation.z = (i * Math.PI) / 3;
        const spokeB = spokeF.clone();
        spokeB.position.z = -0.21;
        reelGroup.add(spokeF, spokeB);
      }

      // Unfolding 3D Film Strips mapped to real projects
      const stripProjects = projects.slice(0, 4);
      const stripMeshes: {
        mesh: THREE.Mesh;
        project: Project;
        targetPos: THREE.Vector3;
        targetRotY: number;
      }[] = [];

      const stripGeo = new THREE.PlaneGeometry(1.55, 0.92, 16, 8);
      // Subtle cinema curve along strip X
      const posAttr = stripGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const px = posAttr.getX(i);
        posAttr.setZ(i, -Math.pow(px, 2) * 0.09);
      }
      stripGeo.computeVertexNormals();

      stripProjects.forEach((proj, idx) => {
        const tex = createProjectStripTexture(proj, idx);
        const mat = new THREE.MeshPhysicalMaterial({
          map: tex,
          roughness: 0.24,
          metalness: 0.12,
          clearcoat: 0.85,
          transparent: true,
          opacity: 0,
        });
        const mesh = new THREE.Mesh(stripGeo, mat);
        mesh.position.copy(reelGroup.position);
        mesh.scale.setScalar(0.2);
        scene.add(mesh);

        const col = idx % 2 === 0 ? -1.45 : 1.45;
        const row = idx < 2 ? 0.68 : -0.58;
        stripMeshes.push({
          mesh,
          project: proj,
          targetPos: new THREE.Vector3(isMobile ? col * 0.65 : col - 0.15, row, 1.15 - idx * 0.15),
          targetRotY: col < 0 ? 0.18 : -0.18,
        });
      });

      let dragging = false;
      let lastX = 0;
      let angularVel = 0.22;
      let pointerNX = 0;
      let pointerNY = 0;
      let released = false;
      const raycaster = new THREE.Raycaster();

      const interactionStrength = (themeConfig.interactionIntensity ?? 80) / 100;

      return {
        onPointerMove: (nx, ny) => {
          pointerNX = nx;
          pointerNY = ny;
          if (dragging) {
            const dx = nx - lastX;
            angularVel += dx * 18 * interactionStrength;
            lastX = nx;
            soundEngine.playInteraction('film');
          }
        },
        onPointerDown: (nx) => {
          dragging = true;
          lastX = nx;
        },
        onPointerUp: () => {
          dragging = false;
        },
        onClick: (nx, ny) => {
          if (released) {
            raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
            const hits = raycaster.intersectObjects(stripMeshes.map((s) => s.mesh));
            if (hits.length > 0) {
              const found = stripMeshes.find((s) => s.mesh === hits[0].object);
              if (found) {
                soundEngine.playInteraction('glass');
                onSelectProject(found.project);
                return;
              }
            }
          }
          released = !released;
          setStripsReleased(released);
          angularVel += released ? 3.5 : -2.2;
          soundEngine.playInteraction('film');
        },
        onFrame: (dt) => {
          if (!isReduced) {
            reelGroup.rotation.z -= angularVel * dt;
            angularVel *= Math.pow(0.45, dt);
            if (Math.abs(angularVel) < 0.18) {
              angularVel += (0.18 - angularVel) * dt * 1.5;
            }
          }

          const targetTiltY = pointerNX * 0.28 * interactionStrength;
          const targetTiltX = -pointerNY * 0.18 * interactionStrength;
          reelGroup.rotation.y += (targetTiltY - reelGroup.rotation.y) * Math.min(1, dt * 4);
          reelGroup.rotation.x += (targetTiltX - reelGroup.rotation.x) * Math.min(1, dt * 4);

          const rate = Math.min(1, dt * 4.5);
          stripMeshes.forEach((s) => {
            const mat = s.mesh.material as THREE.MeshPhysicalMaterial;
            if (released) {
              s.mesh.position.lerp(s.targetPos, rate);
              s.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), rate);
              s.mesh.rotation.y += (s.targetRotY - s.mesh.rotation.y) * rate;
              mat.opacity += (0.98 - mat.opacity) * rate;
            } else {
              s.mesh.position.lerp(reelGroup.position, rate);
              s.mesh.scale.lerp(new THREE.Vector3(0.15, 0.15, 0.15), rate);
              mat.opacity += (0 - mat.opacity) * rate;
            }
          });
        },
      };
    },
    [projects, themeConfig.interactionIntensity]
  );

  return (
    <div className="webgl-stage-dark relative h-[78vh] min-h-[580px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#050507]">
      <SceneHost
        setup={setup}
        renderQuality={themeConfig.renderQuality}
        performanceMode={performanceMode}
        mobileQualityMode={mobileQualityMode}
        reducedMotion={reducedMotion}
        fallback={
          <div className="flex h-full items-center justify-center p-10 text-sm text-zinc-400">
            Cinematic Archive fallback active.
          </div>
        }
        dataCursor={stripsReleased ? 'OPEN' : 'DRAG / CLICK'}
        className="absolute inset-0 h-full w-full"
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-amber-200/80">
            {displayName} · THE CINEMATIC ARCHIVE
          </span>
          <span className="rounded-full border border-white/10 bg-black/60 px-3 py-1 font-mono text-[10px] text-zinc-400">
            {stripsReleased ? 'STRIPS UNFOLDED' : 'DRAG REEL · CLICK TO RELEASE'}
          </span>
        </div>

        <div className="max-w-lg space-y-4">
          <h1
            className="text-4xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl"
            style={{ fontFamily: 'var(--font-oswald), var(--font-syne), sans-serif' }}
          >
            {headline}
          </h1>
          {stripsReleased && projects.length > 0 && (
            <div className="pointer-events-auto flex flex-wrap gap-2 pt-2">
              {projects.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p)}
                  data-cursor="PLAY"
                  className="rounded-full border border-white/15 bg-black/75 px-3.5 py-1.5 font-mono text-[10px] text-white backdrop-blur-md hover:border-amber-200/60"
                >
                  ▶ {p.title}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
