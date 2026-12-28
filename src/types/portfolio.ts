export type PortfolioTab = 'uiux' | 'video';

export type VideoExperienceId =
  | 'particle-cinema'
  | 'cinematic-archive'
  | 'afterimage'
  | 'anamorphic-noir';
export type UiuxExperienceId =
  | 'digital-atelier'
  | 'spatial-museum'
  | 'living-matter'
  | 'kinetic-monolith';
export type ExperienceId = VideoExperienceId | UiuxExperienceId;

export interface ExperienceThemeConfig {
  enabled: boolean;
  soundEnabled: boolean;
  interactionIntensity: number;
  renderQuality: 'auto' | 'low' | 'medium' | 'high';
  animationIntensity: number;
  reducedMotionBehavior: 'respect' | 'minimal' | 'off';
}

export interface ExperienceStudioConfig {
  activeVideoExperience: VideoExperienceId;
  activeUiuxExperience: UiuxExperienceId;
  soundMasterEnabled: boolean;
  loadingSequenceEnabled: boolean;
  performanceMode: 'balanced' | 'high-quality' | 'battery-saver';
  mobileQualityMode: 'adaptive' | 'lite' | 'static-fallback';
  cursorEffectsEnabled: boolean;
  reducedMotionOverride: 'system' | 'force-reduced';
  experiences: Record<ExperienceId, ExperienceThemeConfig>;
}

export type ThemePolarity = 'dark' | 'light';
export type ThemeCategory =
  | 'dark-studio'
  | 'light-paper'
  | 'cinema-film'
  | 'experimental-future';

export type ThemePresetId =
  | 'master-editorial'
  | 'oled-minimal'
  | 'obsidian-gold'
  | 'midnight-cobalt'
  | 'forest-slate'
  | 'swiss-light'
  | 'alabaster-atelier'
  | 'warm-linen'
  | 'clay-light'
  | 'neu-light'
  | 'sage-gallery'
  | 'kodak'
  | 'anamorphic-noir'
  | 'cinema-crimson'
  | 'tungsten-amber'
  | 'silver-halide'
  | 'retro-crt'
  | 'glassmorphism'
  | 'liquid-glass'
  | 'aurora-borealis'
  | 'neumorphism'
  | 'neo-brutalism'
  | 'cyberpunk'
  | 'y2k-chrome'
  | 'synthwave'
  | 'swiss-editorial'
  | 'terminal-matrix';

export type SurfaceStyleId =
  | 'glassmorphism'
  | 'neumorphism'
  | 'claymorphism'
  | 'skeuomorphism'
  | 'flat'
  | 'material'
  | 'neo-brutalism'
  | 'minimalism'
  | 'aurora'
  | 'liquid'
  | 'holographic'
  | 'bento';

export type FontPairing =
  | 'syne-jakarta'
  | 'space-inter'
  | 'modern-sans'
  | 'editorial-serif'
  | 'brutalist-display'
  | 'tech-mono';

export type MotionSpeed = 'off' | 'calm' | 'dynamic';
export type CornerRadius = '0px' | '14px' | '28px';

export interface ViewThemeConfig {
  preset: ThemePresetId;
  polarity?: ThemePolarity;
  surfaceStyle: SurfaceStyleId;
  bentoLayout: boolean;
  accent: string;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  blur: number;
  shadowDepth: number;
  borderWidth: number;
  borderOpacity: number;
  bgTransparency: number;
  radiusPx: number;
  grain: number;
  glow: boolean;
  grainEnabled: boolean;
  scanlines: boolean;
  gridBg: boolean;
  filmStrip: boolean;
  cursorGlow: boolean;
  customCursor: boolean;
  glassBlur: boolean;
  motion: MotionSpeed;
  radius: CornerRadius;
  font: FontPairing;
  shadows: boolean;
}

export interface CustomThemePreset {
  id: string;
  name: string;
  tab: PortfolioTab;
  config: ViewThemeConfig;
}

export interface SmartphoneMediaItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  title?: string;
  enabled: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface ProjectDeviceMedia {
  id: string;
  url: string;
  caption?: string;
  enabled: boolean;
  isDefault?: boolean;
  sortOrder: number;
}

export type MediaType = 'image' | 'video' | 'embed' | 'none';

export interface Project {
  id: string;
  category: PortfolioTab;
  title: string;
  description: string;
  toolTag: string;
  clientYear: string;
  mediaUrl: string;
  mediaType: MediaType;
  thumbnailUrl?: string;
  externalUrl?: string;
  // UI/UX Case Study & Web/Mobile Preview fields
  problem?: string;
  process?: string;
  outcome?: string;
  metrics?: string;
  figmaUrl?: string;
  desktopPreviewEnabled?: boolean;
  mobilePreviewEnabled?: boolean;
  defaultPreviewDevice?: 'web' | 'mobile';
  desktopScreenshots?: ProjectDeviceMedia[];
  mobileScreenshots?: ProjectDeviceMedia[];
  // Video Editing & Before/After Color Grading fields
  aspectRatio?: '16:9' | '9:16';
  duration?: string;
  role?: string;
  colorGradeNote?: string;
  comparisonEnabled?: boolean;
  comparisonTitle?: string;
  comparisonDescription?: string;
  comparisonTool?: string;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  beforeLabel?: string;
  afterLabel?: string;
  comparisonMeta?: string;
  featured: boolean;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ImpactMetric {
  label: string;
  value: string;
}

export interface TabContent {
  headline: string;
  bio: string;
  availabilityBadge: string;
  featuredLabel: string;
  showreelUrl?: string;
  impactMetrics?: ImpactMetric[];
  capabilities: {
    title: string;
    detail: string;
  }[];
  tools: string[];
}

export interface SiteSettings {
  displayName: string;
  domainLabel: string;
  showDomainLabel?: boolean;
  defaultTab: PortfolioTab;
  seoTitle: string;
  seoDescription: string;
  aboutBio: string;
  youtubeHandle: string;
  youtubeUrl: string;
  showYoutubeLink?: boolean;
  instagramHandle: string;
  instagramUrl: string;
  showInstagramLink?: boolean;
  email: string;
  uiuxHeroMedia?: SmartphoneMediaItem[];
  themes: {
    uiux: ViewThemeConfig;
    video: ViewThemeConfig;
  };
  experienceStudio?: ExperienceStudioConfig;
  customPresets: CustomThemePreset[];
  uiux: TabContent;
  video: TabContent;
}

export interface ResumeConfig {
  fileName: string;
  fileUrl: string;
  fileType: 'pdf' | 'doc' | 'docx' | 'link' | 'none';
  updatedAt: string;
}

export interface AnalyticsDay {
  date: string;
  label: string;
  visits: number;
  uiuxSwitches: number;
  videoSwitches: number;
}

export interface ActivityItem {
  id: string;
  type: 'visit' | 'tab_switch' | 'video_play' | 'resume_download' | 'inquiry';
  detail: string;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  discipline: PortfolioTab;
  message: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalVisits: number;
  uiuxSwitches: number;
  videoSwitches: number;
  videoPlays: number;
  resumeDownloads: number;
  contactInquiries: number;
  dailyTraffic: AnalyticsDay[];
  recentActivity: ActivityItem[];
}

export interface PortfolioBackup {
  version: string;
  exportedAt: string;
  settings: SiteSettings;
  projects: Project[];
  resume: ResumeConfig;
}
