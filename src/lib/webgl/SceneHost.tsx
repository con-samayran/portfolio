'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface SceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  container: HTMLDivElement;
  isMobile: boolean;
  reducedMotion: boolean;
  qualityScale: number;
}

export type SceneSetupFn = (ctx: SceneContext) => {
  onFrame?: (dt: number, elapsed: number) => void;
  onResize?: (width: number, height: number) => void;
  onPointerMove?: (nx: number, ny: number, clientX: number, clientY: number) => void;
  onPointerDown?: (nx: number, ny: number) => void;
  onPointerUp?: () => void;
  onClick?: (nx: number, ny: number) => void;
  dispose?: () => void;
};

interface SceneHostProps {
  setup: SceneSetupFn;
  deps?: React.DependencyList;
  renderQuality?: 'auto' | 'low' | 'medium' | 'high';
  performanceMode?: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode?: 'adaptive' | 'lite' | 'static-fallback';
  reducedMotion?: boolean;
  fallback: React.ReactNode;
  className?: string;
  dataCursor?: string;
  children?: React.ReactNode;
}

/**
 * Creates a procedural studio environment texture using PMREMGenerator
 * so glass, chrome, and brushed metals have realistic reflections without external HDR files.
 */
function buildStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x050507);

  const boxMatTop = new THREE.MeshBasicMaterial({ color: 0xfff5e8 });
  const boxTop = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), boxMatTop);
  boxTop.position.set(0, 9, 0);
  boxTop.rotation.x = Math.PI / 2;
  envScene.add(boxTop);

  const boxMatSide = new THREE.MeshBasicMaterial({ color: 0x9ab8d9 });
  const boxLeft = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), boxMatSide);
  boxLeft.position.set(-10, 2, 0);
  boxLeft.rotation.y = Math.PI / 2;
  envScene.add(boxLeft);

  const boxMatRim = new THREE.MeshBasicMaterial({ color: 0xe6d6b8 });
  const boxRight = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), boxMatRim);
  boxRight.position.set(10, 3, -3);
  boxRight.rotation.y = -Math.PI / 2;
  envScene.add(boxRight);

  const renderTarget = pmrem.fromScene(envScene, 0.04);
  boxTop.geometry.dispose();
  boxMatTop.dispose();
  boxLeft.geometry.dispose();
  boxMatSide.dispose();
  boxRight.geometry.dispose();
  boxMatRim.dispose();
  pmrem.dispose();

  return renderTarget.texture;
}

function disposeObjectResources(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        disposeMaterialTextures(m);
        m.dispose();
      });
    } else if (mat) {
      disposeMaterialTextures(mat);
      mat.dispose();
    }
  });
}

function disposeMaterialTextures(mat: THREE.Material) {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of Object.keys(rec)) {
    const val = rec[key];
    if (val && typeof val === 'object' && 'isTexture' in val) {
      (val as THREE.Texture).dispose();
    }
  }
}

export function SceneHost({
  setup,
  deps = [],
  renderQuality = 'auto',
  performanceMode = 'balanced',
  mobileQualityMode = 'adaptive',
  reducedMotion = false,
  fallback,
  className = '',
  dataCursor,
  children,
}: SceneHostProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.matchMedia('(max-width: 767px)').matches ||
      window.matchMedia('(pointer: coarse)').matches;
    if (isMobile && mobileQualityMode === 'static-fallback') {
      setWebglFailed(true);
      return;
    }

    const sysReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isReduced = reducedMotion || sysReduced;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: performanceMode !== 'battery-saver',
        alpha: true,
        powerPreference: performanceMode === 'battery-saver' ? 'low-power' : 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);

    const maxDpr =
      renderQuality === 'low' || performanceMode === 'battery-saver' || (isMobile && mobileQualityMode === 'lite')
        ? 1
        : renderQuality === 'high' || performanceMode === 'high-quality'
        ? 2
        : 1.5;

    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envTexture = buildStudioEnvironment(renderer);
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 6);

    const qualityScale =
      renderQuality === 'low' || performanceMode === 'battery-saver'
        ? 0.45
        : isMobile
        ? mobileQualityMode === 'lite'
          ? 0.35
          : 0.55
        : renderQuality === 'high' || performanceMode === 'high-quality'
        ? 1.15
        : 1;

    const callbacks = setup({
      scene,
      camera,
      renderer,
      container,
      isMobile,
      reducedMotion: isReduced,
      qualityScale,
    });

    let rafId = 0;
    let isVisible = true;
    let lastTime = performance.now();
    let elapsed = 0;
    let pointerDownTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    const getNormalized = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      return { nx, ny };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const { nx, ny } = getNormalized(e.clientX, e.clientY);
      callbacks.onPointerMove?.(nx, ny, e.clientX, e.clientY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownTime = performance.now();
      pointerDownPos = { x: e.clientX, y: e.clientY };
      const { nx, ny } = getNormalized(e.clientX, e.clientY);
      callbacks.onPointerDown?.(nx, ny);
    };

    const handlePointerUp = (e: PointerEvent) => {
      callbacks.onPointerUp?.();
      const dt = performance.now() - pointerDownTime;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dt < 320 && dist < 10) {
        const { nx, ny } = getNormalized(e.clientX, e.clientY);
        callbacks.onClick?.(nx, ny);
      }
    };

    const handleResize = () => {
      const w = Math.max(container.clientWidth || container.parentElement?.clientWidth || 1, 1);
      const h = Math.max(container.clientHeight || container.parentElement?.clientHeight || 1, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      callbacks.onResize?.(w, h);
    };

    const ro = new ResizeObserver(() => {
      handleResize();
    });
    ro.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        lastTime = performance.now();
      }
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible || document.visibilityState === 'hidden') {
        lastTime = now;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      callbacks.onFrame?.(dt, elapsed);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);

      callbacks.dispose?.();
      disposeObjectResources(scene);
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderQuality, performanceMode, mobileQualityMode, reducedMotion, ...deps]);

  if (webglFailed) {
    return <div className={`relative ${className}`}>{fallback}</div>;
  }

  return (
    <div
      ref={containerRef}
      data-cursor={dataCursor}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      className={`select-none touch-pan-y ${className}`}
    >
      {children}
    </div>
  );
}
