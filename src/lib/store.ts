import fs from 'fs/promises';
import path from 'path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  ActivityItem,
  AnalyticsSummary,
  Inquiry,
  PortfolioBackup,
  PortfolioTab,
  Project,
  ResumeConfig,
  SiteSettings,
} from '@/types/portfolio';
import {
  createEmpty7DayTraffic,
  createSeedAnalytics,
  SEED_PROJECTS,
  SEED_RESUME,
  SEED_SETTINGS,
} from '@/lib/seed';
import { normalizeViewTheme } from '@/lib/themes';
import { normalizeExperienceStudio } from '@/lib/experiences';

function withNormalizedThemes(s: SiteSettings): SiteSettings {
  return {
    ...SEED_SETTINGS,
    ...s,
    showDomainLabel: s.showDomainLabel ?? true,
    showYoutubeLink: s.showYoutubeLink ?? true,
    showInstagramLink: s.showInstagramLink ?? true,
    uiuxHeroMedia: Array.isArray(s.uiuxHeroMedia) ? s.uiuxHeroMedia : [],
    customPresets: Array.isArray(s.customPresets) ? s.customPresets : [],
    experienceStudio: normalizeExperienceStudio(s.experienceStudio),
    uiux: {
      ...SEED_SETTINGS.uiux,
      ...s.uiux,
    },
    video: {
      ...SEED_SETTINGS.video,
      ...s.video,
    },
    themes: {
      uiux: normalizeViewTheme(s.themes?.uiux, 'uiux'),
      video: normalizeViewTheme(s.themes?.video, 'video'),
    },
  };
}

function normalizeProject(raw: Partial<Project> & Record<string, unknown>): Project {
  const desktopScreenshots = Array.isArray(raw.desktopScreenshots)
    ? raw.desktopScreenshots
    : Array.isArray(raw.desktop_screenshots)
    ? (raw.desktop_screenshots as Project['desktopScreenshots'])
    : [];
  const mobileScreenshots = Array.isArray(raw.mobileScreenshots)
    ? raw.mobileScreenshots
    : Array.isArray(raw.mobile_screenshots)
    ? (raw.mobile_screenshots as Project['mobileScreenshots'])
    : [];

  return {
    id: String(raw.id || ''),
    category: raw.category === 'video' ? 'video' : 'uiux',
    title: String(raw.title || ''),
    description: String(raw.description || ''),
    toolTag: String(raw.toolTag ?? raw.tool_tag ?? ''),
    clientYear: String(raw.clientYear ?? raw.client_year ?? ''),
    mediaUrl: String(raw.mediaUrl ?? raw.media_url ?? ''),
    mediaType: (raw.mediaType ?? raw.media_type ?? 'none') as Project['mediaType'],
    thumbnailUrl: String(raw.thumbnailUrl ?? raw.thumbnail_url ?? ''),
    externalUrl: String(raw.externalUrl ?? raw.external_url ?? ''),
    problem: String(raw.problem ?? ''),
    process: String(raw.process ?? ''),
    outcome: String(raw.outcome ?? ''),
    metrics: String(raw.metrics ?? ''),
    figmaUrl: String(raw.figmaUrl ?? raw.figma_url ?? ''),
    desktopPreviewEnabled:
      raw.desktopPreviewEnabled !== undefined
        ? Boolean(raw.desktopPreviewEnabled)
        : raw.desktop_preview_enabled !== undefined
        ? Boolean(raw.desktop_preview_enabled)
        : true,
    mobilePreviewEnabled:
      raw.mobilePreviewEnabled !== undefined
        ? Boolean(raw.mobilePreviewEnabled)
        : raw.mobile_preview_enabled !== undefined
        ? Boolean(raw.mobile_preview_enabled)
        : true,
    defaultPreviewDevice:
      (raw.defaultPreviewDevice ?? raw.default_preview_device) === 'mobile'
        ? 'mobile'
        : 'web',
    desktopScreenshots,
    mobileScreenshots,
    aspectRatio:
      (raw.aspectRatio ?? raw.aspect_ratio) === '9:16' ? '9:16' : '16:9',
    duration: String(raw.duration ?? ''),
    role: String(raw.role ?? ''),
    colorGradeNote: String(raw.colorGradeNote ?? raw.color_grade_note ?? ''),
    comparisonEnabled: Boolean(raw.comparisonEnabled ?? raw.comparison_enabled ?? false),
    comparisonTitle: String(raw.comparisonTitle ?? raw.comparison_title ?? ''),
    comparisonDescription: String(
      raw.comparisonDescription ?? raw.comparison_description ?? ''
    ),
    comparisonTool: String(raw.comparisonTool ?? raw.comparison_tool ?? ''),
    beforeImageUrl: String(raw.beforeImageUrl ?? raw.before_image_url ?? ''),
    afterImageUrl: String(raw.afterImageUrl ?? raw.after_image_url ?? ''),
    beforeLabel: String(raw.beforeLabel ?? raw.before_label ?? 'RAW') || 'RAW',
    afterLabel: String(raw.afterLabel ?? raw.after_label ?? 'GRADED') || 'GRADED',
    comparisonMeta: String(raw.comparisonMeta ?? raw.comparison_meta ?? ''),
    featured: Boolean(raw.featured),
    visible: raw.visible === undefined ? true : Boolean(raw.visible),
    sortOrder: Number(raw.sortOrder ?? raw.sort_order ?? 0),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
  };
}

interface LocalStoreData {
  settings: SiteSettings;
  projects: Project[];
  resume: ResumeConfig;
  analytics: AnalyticsSummary;
  inquiries: Inquiry[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'portfolio.json');
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

let warnedMissingSupabase = false;

function isSupabaseConfigured(): boolean {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
  if (!configured && !warnedMissingSupabase) {
    warnedMissingSupabase = true;
    console.warn(
      '[store] Supabase env vars missing (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY). Falling back to local/memory store.'
    );
  }
  return configured;
}

function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getStorageBucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'portfolio-media';
}

let memoryStore: LocalStoreData | null = null;

function getInitialStoreData(): LocalStoreData {
  return {
    settings: SEED_SETTINGS,
    projects: SEED_PROJECTS,
    resume: SEED_RESUME,
    analytics: createSeedAnalytics(),
    inquiries: [],
  };
}

async function ensureLocalData(): Promise<LocalStoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    return {
      settings: parsed.settings || SEED_SETTINGS,
      projects: Array.isArray(parsed.projects) ? parsed.projects : SEED_PROJECTS,
      resume: parsed.resume || SEED_RESUME,
      analytics: parsed.analytics || createSeedAnalytics(),
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
    };
  } catch {
    if (!memoryStore) {
      memoryStore = getInitialStoreData();
    }
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify(memoryStore, null, 2), 'utf8');
    } catch {
      // Read-only filesystem (e.g. Vercel serverless without Supabase env vars): use memoryStore safely
    }
    return memoryStore;
  }
}

async function saveLocalData(data: LocalStoreData): Promise<void> {
  memoryStore = data;
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Read-only filesystem fallback: keep in memoryStore
  }
}

// ============================================================================
// Public Portfolio Bundle
// ============================================================================

export async function getPortfolioState(): Promise<{
  settings: SiteSettings;
  projects: Project[];
  resume: ResumeConfig;
}> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    const sorted = [...data.projects]
      .map((p) => normalizeProject(p as unknown as Partial<Project> & Record<string, unknown>))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    return { settings: withNormalizedThemes(data.settings), projects: sorted, resume: data.resume };
  }

  const sb = getSupabaseAdmin();

  const [settingsRes, projectsRes, resumeRes] = await Promise.all([
    sb.from('site_settings').select('data').eq('id', 'default').maybeSingle(),
    sb.from('projects').select('*').order('sort_order', { ascending: true }),
    sb.from('resume_config').select('*').eq('id', 'default').maybeSingle(),
  ]);

  let settings = (settingsRes.data?.data as SiteSettings | undefined) || null;
  if (!settings) {
    settings = SEED_SETTINGS;
    await sb.from('site_settings').upsert({ id: 'default', data: settings });
  }

  let projects: Project[] = [];
  if (projectsRes.data && projectsRes.data.length > 0) {
    projects = projectsRes.data.map((row) =>
      normalizeProject(row as Record<string, unknown>)
    );
  } else {
    projects = SEED_PROJECTS;
    await sb.from('projects').upsert(
      projects.map((p) => ({
        id: p.id,
        category: p.category,
        title: p.title,
        description: p.description,
        tool_tag: p.toolTag,
        client_year: p.clientYear,
        media_url: p.mediaUrl,
        media_type: p.mediaType,
        external_url: p.externalUrl || '',
        featured: p.featured,
        visible: p.visible,
        sort_order: p.sortOrder,
        created_at: p.createdAt,
      }))
    );
  }

  const resume: ResumeConfig = resumeRes.data
    ? {
        fileName: resumeRes.data.file_name,
        fileUrl: resumeRes.data.file_url,
        fileType: resumeRes.data.file_type,
        updatedAt: resumeRes.data.updated_at,
      }
    : SEED_RESUME;

  if (!resumeRes.data) {
    await sb.from('resume_config').upsert({
      id: 'default',
      file_name: resume.fileName,
      file_url: resume.fileUrl,
      file_type: resume.fileType,
      updated_at: resume.updatedAt,
    });
  }

  return { settings: withNormalizedThemes(settings), projects, resume };
}

// ============================================================================
// Settings
// ============================================================================

export async function updateSiteSettings(settings: SiteSettings): Promise<SiteSettings> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.settings = settings;
    await saveLocalData(data);
    return settings;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb
    .from('site_settings')
    .upsert({ id: 'default', data: settings, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
  return settings;
}

// ============================================================================
// Projects CRUD & Reorder
// ============================================================================

export async function upsertProject(project: Project): Promise<Project> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    const idx = data.projects.findIndex((p) => p.id === project.id);
    if (idx >= 0) {
      data.projects[idx] = project;
    } else {
      data.projects.push(project);
    }
    await saveLocalData(data);
    return project;
  }

  const sb = getSupabaseAdmin();
  const baseRow = {
    id: project.id,
    category: project.category,
    title: project.title,
    description: project.description,
    tool_tag: project.toolTag,
    client_year: project.clientYear,
    media_url: project.mediaUrl,
    media_type: project.mediaType,
    external_url: project.externalUrl || '',
    problem: project.problem || '',
    process: project.process || '',
    outcome: project.outcome || '',
    metrics: project.metrics || '',
    figma_url: project.figmaUrl || '',
    aspect_ratio: project.aspectRatio || '16:9',
    duration: project.duration || '',
    role: project.role || '',
    color_grade_note: project.colorGradeNote || '',
    featured: project.featured,
    visible: project.visible,
    sort_order: project.sortOrder,
    created_at: project.createdAt,
  };
  const extendedRow = {
    ...baseRow,
    thumbnail_url: project.thumbnailUrl || '',
    comparison_enabled: Boolean(project.comparisonEnabled),
    comparison_title: project.comparisonTitle || '',
    comparison_description: project.comparisonDescription || '',
    comparison_tool: project.comparisonTool || '',
    before_image_url: project.beforeImageUrl || '',
    after_image_url: project.afterImageUrl || '',
    before_label: project.beforeLabel || 'RAW',
    after_label: project.afterLabel || 'GRADED',
    comparison_meta: project.comparisonMeta || '',
    desktop_preview_enabled: project.desktopPreviewEnabled ?? true,
    mobile_preview_enabled: project.mobilePreviewEnabled ?? true,
    default_preview_device: project.defaultPreviewDevice || 'web',
    desktop_screenshots: project.desktopScreenshots || [],
    mobile_screenshots: project.mobileScreenshots || [],
  };

  const { error } = await sb.from('projects').upsert(extendedRow);
  if (error) {
    // Graceful backward-compatibility fallback if extended columns haven't been migrated in Supabase yet
    if (error.code === '42703' || error.code === 'PGRST204' || error.message.includes('column')) {
      console.warn('[store] Extended project columns missing in Supabase; falling back to core columns:', error.message);
      const { error: fallbackErr } = await sb.from('projects').upsert(baseRow);
      if (fallbackErr) throw new Error(fallbackErr.message);
      return project;
    }
    throw new Error(error.message);
  }
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.projects = data.projects.filter((p) => p.id !== id);
    await saveLocalData(data);
    return;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function reorderProjects(orderedIds: string[]): Promise<void> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    const orderMap = new Map(orderedIds.map((id, i) => [id, i]));
    data.projects = data.projects.map((p) =>
      orderMap.has(p.id) ? { ...p, sortOrder: orderMap.get(p.id)! } : p
    );
    await saveLocalData(data);
    return;
  }

  const sb = getSupabaseAdmin();
  await Promise.all(
    orderedIds.map((id, index) =>
      sb.from('projects').update({ sort_order: index }).eq('id', id)
    )
  );
}

// ============================================================================
// Resume
// ============================================================================

export async function updateResumeConfig(resume: ResumeConfig): Promise<ResumeConfig> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.resume = resume;
    await saveLocalData(data);
    return resume;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb.from('resume_config').upsert({
    id: 'default',
    file_name: resume.fileName,
    file_url: resume.fileUrl,
    file_type: resume.fileType,
    updated_at: resume.updatedAt,
  });
  if (error) throw new Error(error.message);
  return resume;
}

// ============================================================================
// Media Upload (Supabase Storage or Local ./public/uploads/)
// ============================================================================

export async function uploadMediaFile(
  file: File,
  folder: string
): Promise<{ url: string; fileName: string }> {
  const safeExt = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, '') || '';
  const baseName = path
    .basename(file.name, path.extname(file.name))
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .slice(0, 48);
  const uniqueName = `${Date.now()}-${baseName || 'asset'}${safeExt}`;
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!isSupabaseConfigured()) {
    const targetDir = path.join(UPLOAD_DIR, folder);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, uniqueName), buffer);
    return {
      url: `/uploads/${folder}/${uniqueName}`,
      fileName: file.name,
    };
  }

  const sb = getSupabaseAdmin();
  const bucket = getStorageBucket();
  const objectPath = `${folder}/${uniqueName}`;

  const { error } = await sb.storage.from(bucket).upload(objectPath, buffer, {
    contentType: file.type || 'application/octet-stream',
    upsert: true,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = sb.storage.from(bucket).getPublicUrl(objectPath);
  return {
    url: data.publicUrl,
    fileName: file.name,
  };
}

// ============================================================================
// Analytics & Inquiries
// ============================================================================

export async function recordAnalyticsEvent(
  type: ActivityItem['type'],
  detail: string,
  tab?: PortfolioTab
): Promise<void> {
  const nowIso = new Date().toISOString();
  const todayIso = nowIso.slice(0, 10);

  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    const a = data.analytics;

    // Ensure 7-day rolling window
    const rolling = createEmpty7DayTraffic();
    const existingMap = new Map(a.dailyTraffic.map((d) => [d.date, d]));
    a.dailyTraffic = rolling.map((d) => existingMap.get(d.date) || d);
    const todayEntry = a.dailyTraffic[a.dailyTraffic.length - 1];

    if (type === 'visit') {
      a.totalVisits += 1;
      if (todayEntry) todayEntry.visits += 1;
    } else if (type === 'tab_switch') {
      if (tab === 'uiux') {
        a.uiuxSwitches += 1;
        if (todayEntry) todayEntry.uiuxSwitches += 1;
      } else if (tab === 'video') {
        a.videoSwitches += 1;
        if (todayEntry) todayEntry.videoSwitches += 1;
      }
    } else if (type === 'video_play') {
      a.videoPlays += 1;
    } else if (type === 'resume_download') {
      a.resumeDownloads += 1;
    } else if (type === 'inquiry') {
      a.contactInquiries += 1;
    }

    a.recentActivity = [
      {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type,
        detail,
        createdAt: nowIso,
      },
      ...a.recentActivity,
    ].slice(0, 40);

    await saveLocalData(data);
    return;
  }

  const sb = getSupabaseAdmin();
  const { error } = await sb.from('analytics_events').insert({
    event_type: type,
    tab: tab || null,
    detail,
    event_date: todayIso,
    created_at: nowIso,
  });
  if (error) {
    console.error('[store] analytics_events insert failed:', error);
    throw new Error(`Analytics insert failed: ${error.message}`);
  }
}

export async function getAnalyticsSummary(): Promise<{
  analytics: AnalyticsSummary;
  inquiries: Inquiry[];
}> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    const rolling = createEmpty7DayTraffic();
    const existingMap = new Map(data.analytics.dailyTraffic.map((d) => [d.date, d]));
    return {
      analytics: {
        ...data.analytics,
        dailyTraffic: rolling.map((d) => existingMap.get(d.date) || d),
      },
      inquiries: data.inquiries,
    };
  }

  const sb = getSupabaseAdmin();
  const [eventsRes, inquiriesRes] = await Promise.all([
    sb.from('analytics_events').select('*').order('created_at', { ascending: false }).limit(2000),
    sb.from('inquiries').select('*').order('created_at', { ascending: false }).limit(50),
  ]);

  const events = eventsRes.data || [];
  const rolling = createEmpty7DayTraffic();
  const dayMap = new Map(rolling.map((d) => [d.date, d]));

  let totalVisits = 0;
  let uiuxSwitches = 0;
  let videoSwitches = 0;
  let videoPlays = 0;
  let resumeDownloads = 0;
  let contactInquiries = 0;

  for (const ev of events) {
    const dateKey = ev.event_date ? String(ev.event_date).slice(0, 10) : '';
    const day = dayMap.get(dateKey);
    if (ev.event_type === 'visit') {
      totalVisits += 1;
      if (day) day.visits += 1;
    } else if (ev.event_type === 'tab_switch') {
      if (ev.tab === 'uiux') {
        uiuxSwitches += 1;
        if (day) day.uiuxSwitches += 1;
      } else if (ev.tab === 'video') {
        videoSwitches += 1;
        if (day) day.videoSwitches += 1;
      }
    } else if (ev.event_type === 'video_play') {
      videoPlays += 1;
    } else if (ev.event_type === 'resume_download') {
      resumeDownloads += 1;
    } else if (ev.event_type === 'inquiry') {
      contactInquiries += 1;
    }
  }

  const recentActivity: ActivityItem[] = events.slice(0, 40).map((ev) => ({
    id: String(ev.id),
    type: ev.event_type,
    detail: ev.detail || ev.event_type,
    createdAt: ev.created_at,
  }));

  const inquiries: Inquiry[] = (inquiriesRes.data || []).map((row) => ({
    id: String(row.id),
    name: row.name,
    email: row.email,
    discipline: row.discipline,
    message: row.message,
    createdAt: row.created_at,
  }));

  return {
    analytics: {
      totalVisits,
      uiuxSwitches,
      videoSwitches,
      videoPlays,
      resumeDownloads,
      contactInquiries,
      dailyTraffic: rolling,
      recentActivity,
    },
    inquiries,
  };
}

export async function resetAnalytics(): Promise<void> {
  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.analytics = createSeedAnalytics();
    await saveLocalData(data);
    return;
  }

  const sb = getSupabaseAdmin();
  await sb.from('analytics_events').delete().neq('id', '00000000-0000-0000-0000-000000000000');
}

export async function createInquiry(
  inquiry: Omit<Inquiry, 'id' | 'createdAt'>
): Promise<Inquiry> {
  const newInquiry: Inquiry = {
    ...inquiry,
    id: `inq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };

  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.inquiries = [newInquiry, ...data.inquiries].slice(0, 100);
    await saveLocalData(data);
  } else {
    const sb = getSupabaseAdmin();
    await sb.from('inquiries').insert({
      id: newInquiry.id,
      name: newInquiry.name,
      email: newInquiry.email,
      discipline: newInquiry.discipline,
      message: newInquiry.message,
      created_at: newInquiry.createdAt,
    });
  }

  await recordAnalyticsEvent(
    'inquiry',
    `New ${inquiry.discipline === 'uiux' ? 'UI/UX' : 'Video'} inquiry from ${inquiry.name}`,
    inquiry.discipline
  );

  return newInquiry;
}

// ============================================================================
// Backup Export / Import
// ============================================================================

export async function exportBackup(): Promise<PortfolioBackup> {
  const { settings, projects, resume } = await getPortfolioState();
  return {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    projects,
    resume,
  };
}

export async function importBackup(backup: PortfolioBackup): Promise<void> {
  if (!backup.settings || !Array.isArray(backup.projects) || !backup.resume) {
    throw new Error('Invalid backup file format.');
  }

  if (!isSupabaseConfigured()) {
    const data = await ensureLocalData();
    data.settings = backup.settings;
    data.projects = backup.projects;
    data.resume = backup.resume;
    await saveLocalData(data);
    return;
  }

  const sb = getSupabaseAdmin();
  await updateSiteSettings(backup.settings);
  await updateResumeConfig(backup.resume);
  await sb.from('projects').delete().neq('id', '');
  if (backup.projects.length > 0) {
    for (let idx = 0; idx < backup.projects.length; idx++) {
      const p = backup.projects[idx];
      await upsertProject({
        ...p,
        sortOrder: p.sortOrder ?? idx,
        createdAt: p.createdAt || new Date().toISOString(),
      });
    }
  }
}
