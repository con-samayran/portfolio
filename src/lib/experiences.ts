import {
  ExperienceId,
  ExperienceStudioConfig,
  ExperienceThemeConfig,
  UiuxExperienceId,
  VideoExperienceId,
} from '@/types/portfolio';

export interface ExperienceMeta {
  id: ExperienceId;
  tab: 'video' | 'uiux';
  code: string;
  name: string;
  subtitle: string;
  description: string;
  interactions: string[];
  loadingLabel: string;
}

export const VIDEO_EXPERIENCES: ExperienceMeta[] = [
  {
    id: 'particle-cinema',
    tab: 'video',
    code: 'THEME 01',
    name: 'Particle Cinema',
    subtitle: 'Sculptural Dust & Disintegration',
    description:
      'A refined human silhouette sculpted from thousands of volumetric champagne-silver particles responding to presence, parallax, and spatial disintegration.',
    interactions: ['Cursor Proximity Field', 'Depth Parallax', 'Click Disintegration & Reconstruction'],
    loadingLabel: 'Condensing luminous dust into form',
  },
  {
    id: 'cinematic-archive',
    tab: 'video',
    code: 'THEME 02',
    name: 'The Cinematic Archive',
    subtitle: 'Physical 3D Film Reel & Unfolding Strips',
    description:
      'Contemporary minimal cinema vault featuring an inertia-driven 3D anodized film reel that releases unfolding display strips of your real video projects.',
    interactions: ['Pointer Orientation', 'Inertia Drag Spin', 'Click Film-Strip Release'],
    loadingLabel: 'Threading 35mm archive transport',
  },
  {
    id: 'afterimage',
    tab: 'video',
    code: 'THEME 03',
    name: 'Afterimage',
    subtitle: 'The Living Lens & Chromatic Refraction',
    description:
      'Experimental optical dimension built around liquid chrome, dark reflective glass, subtle chromatic dispersion, and geometric shard reassembly.',
    interactions: ['Optical Surface Warp', 'Click Shard Transformation', 'Project Lens Morph'],
    loadingLabel: 'Calibrating anamorphic optical glass',
  },
  {
    id: 'anamorphic-noir',
    tab: 'video',
    code: 'THEME 04',
    name: 'Anamorphic Noir',
    subtitle: '2.39:1 Cylindrical Glass & Flare',
    description:
      'Sequential anamorphic cinema glass elements inside a matte-black barrel with pointer focus racking and interactive horizontal light streaks.',
    interactions: ['Focus Rack Parallax', 'Click Flare & Barrel Expand', 'Featured Cinema Play'],
    loadingLabel: 'Aligning cylindrical cinema optics',
  },
];

export const UIUX_EXPERIENCES: ExperienceMeta[] = [
  {
    id: 'digital-atelier',
    tab: 'uiux',
    code: 'THEME 01',
    name: 'Digital Atelier',
    subtitle: 'Architectural Glass & Physical UI Artefacts',
    description:
      'Experimental product design studio where frosted glass interface plates and brushed titanium rails exist as tactile, draggable digital objects.',
    interactions: ['Magnetic Proximity', 'Inertia Drag & Settle', 'Click Fragment & Reorganize'],
    loadingLabel: 'Aligning architectural glass planes',
  },
  {
    id: 'spatial-museum',
    tab: 'uiux',
    code: 'THEME 02',
    name: 'Spatial Design Museum',
    subtitle: 'Monumental Exhibition & Camera Zones',
    description:
      'Serene architectural gallery of lit plinths and monoliths where each spatial zone frames a UI/UX case study with smooth camera transitions.',
    interactions: ['Zone Hover Illumination', 'Smooth Camera Dolly', 'Integrated Case Display'],
    loadingLabel: 'Illuminating spatial exhibition hall',
  },
  {
    id: 'living-matter',
    tab: 'uiux',
    code: 'THEME 03',
    name: 'Living Matter',
    subtitle: 'Custom Shader Organic Sculpture',
    description:
      'Fluid metallic and iridescent resin simulation driven by custom GLSL simplex shaders that stretches on drag and splits into orbiting forms on click.',
    interactions: ['Proximity Ripple', 'Drag Surface Stretch', 'Click Mitosis & Coalesce'],
    loadingLabel: 'Synthesizing fluid metallic surface',
  },
  {
    id: 'kinetic-monolith',
    tab: 'uiux',
    code: 'THEME 04',
    name: 'Kinetic Monolith',
    subtitle: '144-Pillar InstancedMesh Field',
    description:
      'Architectural field of 144 obsidian and brushed-titanium monoliths rendered in a single GPU draw call, rippling via raycasted harmonic waves and elevating featured case studies.',
    interactions: ['Raycast Harmonic Field', 'Click Resonance Wave', 'Elevated Case Monoliths'],
    loadingLabel: 'Calibrating instanced obsidian monolith array',
  },
];

export const DEFAULT_EXPERIENCE_THEME: ExperienceThemeConfig = {
  enabled: true,
  soundEnabled: true,
  interactionIntensity: 80,
  renderQuality: 'auto',
  animationIntensity: 80,
  reducedMotionBehavior: 'respect',
};

export const DEFAULT_EXPERIENCE_STUDIO: ExperienceStudioConfig = {
  activeVideoExperience: 'particle-cinema',
  activeUiuxExperience: 'digital-atelier',
  soundMasterEnabled: false, // Always OFF by default per brief
  loadingSequenceEnabled: true,
  performanceMode: 'balanced',
  mobileQualityMode: 'adaptive',
  cursorEffectsEnabled: true,
  reducedMotionOverride: 'system',
  experiences: {
    'particle-cinema': { ...DEFAULT_EXPERIENCE_THEME },
    'cinematic-archive': { ...DEFAULT_EXPERIENCE_THEME },
    afterimage: { ...DEFAULT_EXPERIENCE_THEME },
    'anamorphic-noir': { ...DEFAULT_EXPERIENCE_THEME },
    'digital-atelier': { ...DEFAULT_EXPERIENCE_THEME },
    'spatial-museum': { ...DEFAULT_EXPERIENCE_THEME },
    'living-matter': { ...DEFAULT_EXPERIENCE_THEME },
    'kinetic-monolith': { ...DEFAULT_EXPERIENCE_THEME },
  },
};

export function normalizeExperienceStudio(
  partial?: Partial<ExperienceStudioConfig>
): ExperienceStudioConfig {
  const base = DEFAULT_EXPERIENCE_STUDIO;
  const expMap = { ...base.experiences };
  const keys = Object.keys(base.experiences) as ExperienceId[];
  for (const k of keys) {
    expMap[k] = {
      ...DEFAULT_EXPERIENCE_THEME,
      ...(partial?.experiences?.[k] || {}),
    };
  }

  // Ensure active experience is enabled; fallback gracefully if disabled
  let activeVideo: VideoExperienceId =
    partial?.activeVideoExperience && expMap[partial.activeVideoExperience]
      ? partial.activeVideoExperience
      : base.activeVideoExperience;
  if (!expMap[activeVideo]?.enabled) {
    const firstEnabled = VIDEO_EXPERIENCES.find((v) => expMap[v.id]?.enabled)?.id as
      | VideoExperienceId
      | undefined;
    if (firstEnabled) activeVideo = firstEnabled;
  }

  let activeUiux: UiuxExperienceId =
    partial?.activeUiuxExperience && expMap[partial.activeUiuxExperience]
      ? partial.activeUiuxExperience
      : base.activeUiuxExperience;
  if (!expMap[activeUiux]?.enabled) {
    const firstEnabled = UIUX_EXPERIENCES.find((u) => expMap[u.id]?.enabled)?.id as
      | UiuxExperienceId
      | undefined;
    if (firstEnabled) activeUiux = firstEnabled;
  }

  return {
    ...base,
    ...partial,
    activeVideoExperience: activeVideo,
    activeUiuxExperience: activeUiux,
    experiences: expMap,
  };
}
