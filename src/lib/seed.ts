import {
  AnalyticsSummary,
  PortfolioBackup,
  Project,
  ResumeConfig,
  SiteSettings,
} from '@/types/portfolio';
import { getPresetDefault } from '@/lib/themes';
import { DEFAULT_EXPERIENCE_STUDIO } from '@/lib/experiences';

export const SEED_SETTINGS: SiteSettings = {
  displayName: 'Samayran',
  domainLabel: 'samayran.in',
  showDomainLabel: true,
  defaultTab: 'uiux',
  seoTitle: 'Samayran — UI/UX Designer & Video Editor | samayran.in',
  seoDescription:
    'Dual-persona Master Portfolio of Samayran: Swiss-grid UI/UX Design Systems & Mobile Apps alongside Cinematic Wedding Films, Reels & Color Grading.',
  aboutBio:
    'Multidisciplinary digital creator bridging product design systems and cinematic post-production. I build tactile dark-mode interfaces by day and grade high-retention visual stories by night.',
  youtubeHandle: 'Samayran',
  youtubeUrl: 'https://www.youtube.com/@Samayran',
  showYoutubeLink: true,
  instagramHandle: 'samsing',
  instagramUrl: 'https://www.instagram.com/samsing',
  showInstagramLink: true,
  email: 'hello@samayran.in',
  uiuxHeroMedia: [],
  themes: {
    uiux: getPresetDefault('master-editorial'),
    video: {
      ...getPresetDefault('master-editorial'),
      accent: '#a8d8ff',
      filmStrip: true,
    },
  },
  experienceStudio: DEFAULT_EXPERIENCE_STUDIO,
  customPresets: [],
  uiux: {
    headline: 'Designing pure OLED interfaces & tactile digital products.',
    bio: 'UI/UX Designer crafting high-contrast dark interfaces, mobile app ecosystems, and scalable design systems with precision in Figma, Photoshop, and Canva.',
    availabilityBadge: 'Available for Product & UI/UX Roles',
    featuredLabel: 'Featured Case Study',
    impactMetrics: [
      { label: 'Products Shipped', value: '14+' },
      { label: 'Avg. Task Speedup', value: '+38%' },
      { label: 'Design Systems', value: '6' },
      { label: 'Client Retention', value: '96%' },
    ],
    capabilities: [
      {
        title: 'Dark OLED Interfaces',
        detail: 'True-black #000000 visual hierarchies engineered for contrast, clarity, and zero eye strain.',
      },
      {
        title: 'Mobile App Layouts',
        detail: 'Thumb-friendly navigation, fluid gesture flows, and native-feeling iOS & Flutter experiences.',
      },
      {
        title: 'Design Systems',
        detail: 'Tokenized component libraries, responsive grids, and documented handoff specs in Figma.',
      },
      {
        title: 'Visual Craft & Branding',
        detail: 'High-impact product visuals, launch assets, and crisp typography across Photoshop & Canva.',
      },
    ],
    tools: ['Figma', 'Adobe Photoshop', 'Canva', 'Flutter UI', 'Design Systems', 'Prototyping'],
  },
  video: {
    headline: 'Crafting cinematic wedding films, reels & high-retention edits.',
    bio: 'Video Editor & Colorist shaping emotional wedding highlights, punchy YouTube stories, and stylized reels in DaVinci Resolve, Premiere Pro, and After Effects.',
    availabilityBadge: 'Booking 2026 Wedding & Film Projects',
    featuredLabel: 'Showreel Spotlight',
    showreelUrl: '',
    capabilities: [
      {
        title: 'Wedding Highlights',
        detail: 'Story-driven wedding films with intentional pacing, atmospheric sound design, and warm filmic color.',
      },
      {
        title: 'YouTube & Long-Form',
        detail: 'Retention-focused narrative structure, clean B-roll layering, and dynamic motion callouts.',
      },
      {
        title: 'Reels & Short-Form',
        detail: 'Rhythm-synced cuts, kinetic typography, and scroll-stopping hooks tailored for Instagram & Shorts.',
      },
      {
        title: 'Color Grading & VFX',
        detail: 'Node-based film emulation in DaVinci Resolve and bespoke motion graphics in After Effects.',
      },
    ],
    tools: ['DaVinci Resolve', 'Adobe Premiere Pro', 'After Effects', 'Color Grading', 'Sound Design'],
  },
};

export const SEED_PROJECTS: Project[] = [
  {
    id: 'uiux-avero',
    category: 'uiux',
    title: 'Avero',
    description:
      'Gamified OLED focus timer app featuring tactile streak mechanics, ambient soundscapes, and distraction-free deep work sessions.',
    toolTag: 'Flutter · Figma',
    clientYear: 'Product Design · 2026',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    problem: 'Students & creators abandon focus apps due to cluttered UI and harsh bright screens.',
    process: 'User interviews -> OLED low-glare wireframes -> tactile ring micro-interactions in Figma.',
    outcome: '4.9/5 beta satisfaction with 68% daily streak retention over 30 days.',
    metrics: '+68% D30 Streak',
    figmaUrl: '',
    featured: true,
    visible: true,
    sortOrder: 0,
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    id: 'uiux-helix',
    category: 'uiux',
    title: 'HELIX Dashboard',
    description:
      'AI workspace & PC controller UI with real-time system telemetry, modular command nodes, and keyboard-first navigation.',
    toolTag: 'Figma · Design System',
    clientYear: 'Desktop App · 2026',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    problem: 'Power users needed to monitor GPU/LLM pipelines without switching across 5 separate windows.',
    process: 'Information architecture audit -> Swiss 12-col grid -> tokenized dark component kit.',
    outcome: 'Reduced command execution time by 42% across desktop workflows.',
    metrics: '-42% Task Time',
    figmaUrl: '',
    featured: false,
    visible: true,
    sortOrder: 1,
    createdAt: '2026-01-10T10:00:00.000Z',
  },
  {
    id: 'uiux-neuralgate',
    category: 'uiux',
    title: 'Neuralgate Companion App',
    description:
      'Wearable BCI companion interface translating live neural telemetry into calm, glanceable OLED mobile cards and calibration flows.',
    toolTag: 'Figma · Mobile UI',
    clientYear: 'Wearable Tech · 2025',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    problem: 'Raw EEG sensor data overwhelmed first-time wearable users during onboarding.',
    process: 'Contextual inquiry -> progressive calibration wizard -> calm glanceable signal cards.',
    outcome: 'Onboarding completion jumped from 54% to 91% in usability testing.',
    metrics: '91% Onboarding',
    figmaUrl: '',
    featured: false,
    visible: true,
    sortOrder: 2,
    createdAt: '2025-11-20T10:00:00.000Z',
  },
  {
    id: 'video-wedding-rewa',
    category: 'video',
    title: 'Wedding Highlight 1 — Rewa',
    description:
      'Cinematic wedding highlight film capturing intimate rituals, candid laughter, and golden-hour portraits with custom film LUT grading.',
    toolTag: 'DaVinci Resolve',
    clientYear: 'Wedding Film · 2026',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    aspectRatio: '16:9',
    duration: '04:18',
    role: 'Lead Editor & Colorist',
    colorGradeNote: 'Color Graded in DaVinci Resolve (Kodak 2383 Print LUT)',
    featured: true,
    visible: true,
    sortOrder: 0,
    createdAt: '2026-02-01T10:00:00.000Z',
  },
  {
    id: 'video-yt-clipper',
    category: 'video',
    title: 'YouTube Video Clipper',
    description:
      'High-retention vertical & short-form clipping pipeline with snappy J/L cuts, animated captions, and rhythm-locked audio transitions.',
    toolTag: 'Premiere Pro · After Effects',
    clientYear: 'Creator Series · 2026',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    aspectRatio: '9:16',
    duration: '00:58',
    role: 'Short-Form Editor & Motion',
    colorGradeNote: 'Edited in Premiere Pro + Kinetic Type in After Effects',
    featured: false,
    visible: true,
    sortOrder: 1,
    createdAt: '2026-01-22T10:00:00.000Z',
  },
  {
    id: 'video-filmcraft-ai',
    category: 'video',
    title: 'FilmCraft AI Automation',
    description:
      'Commercial showcase reel blending AI-assisted motion graphics, kinetic UI overlays, and crisp theatrical sound design.',
    toolTag: 'DaVinci Resolve · After Effects',
    clientYear: 'FilmCraft · 2025',
    mediaUrl: '',
    mediaType: 'none',
    externalUrl: '',
    aspectRatio: '16:9',
    duration: '01:45',
    role: 'Director of Post & VFX',
    colorGradeNote: 'Color Graded in DaVinci Resolve + Motion in After Effects',
    featured: false,
    visible: true,
    sortOrder: 2,
    createdAt: '2025-12-05T10:00:00.000Z',
  },
];

export const SEED_RESUME: ResumeConfig = {
  fileName: 'Samayran_Resume.pdf',
  fileUrl: '',
  fileType: 'none',
  updatedAt: '2026-02-01T10:00:00.000Z',
};

export function createEmpty7DayTraffic(): AnalyticsSummary['dailyTraffic'] {
  const days: AnalyticsSummary['dailyTraffic'] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({
      date: iso,
      label,
      visits: 0,
      uiuxSwitches: 0,
      videoSwitches: 0,
    });
  }
  return days;
}

export function createSeedAnalytics(): AnalyticsSummary {
  return {
    totalVisits: 0,
    uiuxSwitches: 0,
    videoSwitches: 0,
    videoPlays: 0,
    resumeDownloads: 0,
    contactInquiries: 0,
    dailyTraffic: createEmpty7DayTraffic(),
    recentActivity: [],
  };
}

export function createSeedBackup(): PortfolioBackup {
  return {
    version: '2.0.0',
    exportedAt: new Date().toISOString(),
    settings: SEED_SETTINGS,
    projects: SEED_PROJECTS,
    resume: SEED_RESUME,
  };
}
