'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  Download,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderKanban,
  Layers,
  Link2,
  Lock,
  LogOut,
  Monitor,
  Plus,
  RefreshCw,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AnalyticsSummary,
  ExperienceId,
  Inquiry,
  MediaType,
  PortfolioBackup,
  PortfolioTab,
  Project,
  ProjectDeviceMedia,
  ResumeConfig,
  SiteSettings,
  SmartphoneMediaItem,
} from '@/types/portfolio';
import { detectMediaTypeFromUrl } from '@/lib/media';
import { ThemePanelEditor } from '@/components/ThemePanelEditor';
import { ExperienceStudioPanel } from '@/components/ExperienceStudioPanel';
import { SmartphoneHero } from '@/components/SmartphoneHero';
import { DEFAULT_EXPERIENCE_STUDIO } from '@/lib/experiences';

interface AdminModalProps {
  isOpen: boolean;
  authenticated: boolean;
  onClose: () => void;
  onAuthChange: (authed: boolean) => void;
  settings: SiteSettings;
  projects: Project[];
  resume: ResumeConfig;
  onSettingsApplied?: (settings: SiteSettings) => void;
  onPreviewExperience?: (tab: PortfolioTab, id: ExperienceId) => void;
  onRefreshData: () => Promise<void>;
}

type AdminTab = 'analytics' | 'experience' | 'portfolio' | 'resume' | 'settings';

export function AdminModal({
  isOpen,
  authenticated,
  onClose,
  onAuthChange,
  settings,
  projects,
  resume,
  onSettingsApplied,
  onPreviewExperience,
  onRefreshData,
}: AdminModalProps) {
  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [portfolioSubTab, setPortfolioSubTab] = useState<PortfolioTab>('uiux');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [busy, setBusy] = useState(false);

  // Analytics state
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);

  // Project editor state
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [mediaInputMode, setMediaInputMode] = useState<'upload' | 'url'>('upload');
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Resume state
  const [resumeLink, setResumeLink] = useState(resume.fileType === 'link' ? resume.fileUrl : '');
  const [dragOverResume, setDragOverResume] = useState(false);

  // Settings draft
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setResumeLink(resume.fileType === 'link' ? resume.fileUrl : '');
  }, [resume]);

  useEffect(() => {
    if (isOpen && authenticated) {
      loadAnalytics();
      onRefreshData();
    }
  }, [isOpen, authenticated]);

  if (!isOpen) return null;

  function flashStatus(msg: string) {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }

  async function loadAnalytics() {
    try {
      const res = await fetch('/api/analytics', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          analytics: AnalyticsSummary;
          inquiries: Inquiry[];
        };
        setAnalytics(data.analytics);
        setInquiries(data.inquiries);
      }
    } catch {
      // Ignore transient errors
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setLoginError(data.error || 'Authentication failed.');
        return;
      }
      setPassword('');
      onAuthChange(true);
      await onRefreshData();
      await loadAnalytics();
    } catch {
      setLoginError('Network error while signing in.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    onAuthChange(false);
    onClose();
  }

  // ============================================================================
  // Portfolio Manager Actions
  // ============================================================================

  const filteredProjects = [...projects]
    .filter((p) => p.category === portfolioSubTab)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  function openNewProject() {
    const maxOrder = filteredProjects.reduce((m, p) => Math.max(m, p.sortOrder), -1);
    setEditingProject({
      id: `${portfolioSubTab}-${Date.now()}`,
      category: portfolioSubTab,
      title: '',
      description: '',
      toolTag: portfolioSubTab === 'uiux' ? 'Figma' : 'DaVinci Resolve',
      clientYear: '2026',
      mediaUrl: '',
      mediaType: 'none',
      thumbnailUrl: '',
      externalUrl: '',
      desktopPreviewEnabled: true,
      mobilePreviewEnabled: true,
      defaultPreviewDevice: 'web',
      desktopScreenshots: [],
      mobileScreenshots: [],
      comparisonEnabled: false,
      comparisonTitle: '',
      comparisonDescription: '',
      comparisonTool: 'DaVinci Resolve',
      beforeImageUrl: '',
      afterImageUrl: '',
      beforeLabel: 'RAW',
      afterLabel: 'GRADED',
      comparisonMeta: '',
      featured: false,
      visible: true,
      sortOrder: maxOrder + 1,
      createdAt: new Date().toISOString(),
    });
    setMediaInputMode('upload');
  }

  async function uploadSingleFile(file: File, folder: string): Promise<{ url: string; fileName: string } | null> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = (await res.json()) as { error?: string };
      flashStatus(err.error || 'Upload failed.');
      return null;
    }
    return (await res.json()) as { url: string; fileName: string };
  }

  async function handleProjectMediaUpload(file: File) {
    if (!editingProject) return;
    setUploadingMedia(true);
    try {
      const uploaded = await uploadSingleFile(file, editingProject.category);
      if (!uploaded) return;
      const isVideo =
        file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|swf)$/i.test(file.name);
      setEditingProject({
        ...editingProject,
        mediaUrl: uploaded.url,
        mediaType: isVideo ? 'video' : 'image',
      });
      flashStatus('Media uploaded! Click Save Project to publish.');
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleThumbnailUpload(file: File) {
    if (!editingProject) return;
    setUploadingMedia(true);
    try {
      const uploaded = await uploadSingleFile(file, `${editingProject.category}-thumbs`);
      if (!uploaded) return;
      setEditingProject({ ...editingProject, thumbnailUrl: uploaded.url });
      flashStatus('Thumbnail uploaded!');
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleComparisonImageUpload(file: File, field: 'beforeImageUrl' | 'afterImageUrl') {
    if (!editingProject) return;
    setUploadingMedia(true);
    try {
      const uploaded = await uploadSingleFile(file, 'color-grade');
      if (!uploaded) return;
      setEditingProject({
        ...editingProject,
        comparisonEnabled: true,
        [field]: uploaded.url,
      });
      flashStatus(field === 'beforeImageUrl' ? 'Before (RAW) image uploaded!' : 'After (GRADED) image uploaded!');
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleDeviceScreenshotsUpload(files: FileList, device: 'desktop' | 'mobile') {
    if (!editingProject || files.length === 0) return;
    setUploadingMedia(true);
    try {
      const key = device === 'desktop' ? 'desktopScreenshots' : 'mobileScreenshots';
      const existing = [...(editingProject[key] || [])];
      const added: ProjectDeviceMedia[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadSingleFile(file, `uiux-${device}`);
        if (uploaded) {
          added.push({
            id: `${device}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            url: uploaded.url,
            caption: file.name.replace(/\.[^.]+$/, ''),
            enabled: true,
            isDefault: existing.length === 0 && added.length === 0,
            sortOrder: existing.length + added.length,
          });
        }
      }
      if (added.length > 0) {
        setEditingProject({
          ...editingProject,
          [key]: [...existing, ...added],
        });
        flashStatus(`Uploaded ${added.length} ${device} screenshot(s).`);
      }
    } finally {
      setUploadingMedia(false);
    }
  }

  function updateDeviceScreenshot(
    device: 'desktop' | 'mobile',
    id: string,
    patch: Partial<ProjectDeviceMedia>
  ) {
    if (!editingProject) return;
    const key = device === 'desktop' ? 'desktopScreenshots' : 'mobileScreenshots';
    const list = (editingProject[key] || []).map((item) => {
      if (patch.isDefault) {
        return item.id === id ? { ...item, ...patch, isDefault: true } : { ...item, isDefault: false };
      }
      return item.id === id ? { ...item, ...patch } : item;
    });
    setEditingProject({ ...editingProject, [key]: list });
  }

  function moveDeviceScreenshot(device: 'desktop' | 'mobile', index: number, dir: -1 | 1) {
    if (!editingProject) return;
    const key = device === 'desktop' ? 'desktopScreenshots' : 'mobileScreenshots';
    const list = [...(editingProject[key] || [])];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    setEditingProject({
      ...editingProject,
      [key]: list.map((s, idx) => ({ ...s, sortOrder: idx })),
    });
  }

  function removeDeviceScreenshot(device: 'desktop' | 'mobile', id: string) {
    if (!editingProject) return;
    const key = device === 'desktop' ? 'desktopScreenshots' : 'mobileScreenshots';
    const list = (editingProject[key] || [])
      .filter((s) => s.id !== id)
      .map((s, idx) => ({ ...s, sortOrder: idx }));
    setEditingProject({ ...editingProject, [key]: list });
  }

  async function handleHeroPhoneMediaUpload(files: FileList, kind: 'image' | 'video') {
    if (files.length === 0) return;
    setUploadingMedia(true);
    try {
      const existing = [...(draftSettings.uiuxHeroMedia || [])];
      const added: SmartphoneMediaItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const uploaded = await uploadSingleFile(file, 'hero-phone');
        if (uploaded) {
          const detectedVideo =
            kind === 'video' ||
            file.type.startsWith('video/') ||
            /\.(mp4|webm|mov|m4v)$/i.test(file.name);
          added.push({
            id: `phone-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            type: detectedVideo ? 'video' : 'image',
            url: uploaded.url,
            title: file.name.replace(/\.[^.]+$/, ''),
            enabled: true,
            featured: existing.length === 0 && added.length === 0,
            sortOrder: existing.length + added.length,
          });
        }
      }
      if (added.length > 0) {
        const updated: SiteSettings = {
          ...draftSettings,
          uiuxHeroMedia: [...existing, ...added],
        };
        setDraftSettings(updated);
        onSettingsApplied?.(updated);
        flashStatus(`Added ${added.length} phone screen item(s). Click Save Site Settings to publish.`);
      }
    } finally {
      setUploadingMedia(false);
    }
  }

  function updateHeroPhoneMedia(id: string, patch: Partial<SmartphoneMediaItem>) {
    const list = (draftSettings.uiuxHeroMedia || []).map((item) => {
      if (patch.featured) {
        return item.id === id ? { ...item, ...patch, featured: true } : { ...item, featured: false };
      }
      return item.id === id ? { ...item, ...patch } : item;
    });
    const updated = { ...draftSettings, uiuxHeroMedia: list };
    setDraftSettings(updated);
    onSettingsApplied?.(updated);
  }

  function moveHeroPhoneMedia(index: number, dir: -1 | 1) {
    const list = [...(draftSettings.uiuxHeroMedia || [])];
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    const updated = {
      ...draftSettings,
      uiuxHeroMedia: list.map((m, idx) => ({ ...m, sortOrder: idx })),
    };
    setDraftSettings(updated);
    onSettingsApplied?.(updated);
  }

  function removeHeroPhoneMedia(id: string) {
    const list = (draftSettings.uiuxHeroMedia || [])
      .filter((m) => m.id !== id)
      .map((m, idx) => ({ ...m, sortOrder: idx }));
    const updated = { ...draftSettings, uiuxHeroMedia: list };
    setDraftSettings(updated);
    onSettingsApplied?.(updated);
  }

  async function saveProject(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProject) return;
    setBusy(true);
    try {
      const mediaType: MediaType = editingProject.mediaUrl
        ? editingProject.mediaType === 'none'
          ? detectMediaTypeFromUrl(editingProject.mediaUrl)
          : editingProject.mediaType
        : 'none';

      const payload: Project = { ...editingProject, mediaType };

      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setEditingProject(null);
        await onRefreshData();
        flashStatus('Project saved live.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleProjectFlag(project: Project, field: 'featured' | 'visible') {
    setBusy(true);
    try {
      await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...project, [field]: !project[field] }),
      });
      await onRefreshData();
      flashStatus('Updated project.');
    } finally {
      setBusy(false);
    }
  }

  async function removeProject(id: string) {
    setBusy(true);
    try {
      await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await onRefreshData();
      flashStatus('Project deleted.');
    } finally {
      setBusy(false);
    }
  }

  async function moveProject(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= filteredProjects.length) return;
    const reordered = [...filteredProjects];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    setBusy(true);
    try {
      await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: reordered.map((p) => p.id) }),
      });
      await onRefreshData();
      flashStatus('Order updated.');
    } finally {
      setBusy(false);
    }
  }

  // ============================================================================
  // Resume Actions
  // ============================================================================

  async function handleResumeFileUpload(file: File) {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'doc', 'docx'].includes(ext)) {
      flashStatus('Please upload a .pdf, .doc, or .docx file.');
      return;
    }

    setBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'resume');

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (!uploadRes.ok) {
        flashStatus('Resume upload failed.');
        return;
      }
      const { url, fileName } = (await uploadRes.json()) as {
        url: string;
        fileName: string;
      };

      await fetch('/api/resume', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          fileUrl: url,
          fileType: ext as 'pdf' | 'doc' | 'docx',
        }),
      });
      await onRefreshData();
      flashStatus('Resume updated live!');
    } finally {
      setBusy(false);
    }
  }

  async function saveResumeLink(e: React.FormEvent) {
    e.preventDefault();
    if (!resumeLink.trim()) return;
    setBusy(true);
    try {
      await fetch('/api/resume', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `${draftSettings.displayName}_Resume`,
          fileUrl: resumeLink.trim(),
          fileType: 'link',
        }),
      });
      await onRefreshData();
      flashStatus('Resume link saved live!');
    } finally {
      setBusy(false);
    }
  }

  // ============================================================================
  // Settings & Backup Actions
  // ============================================================================

  async function saveSettings(e?: React.FormEvent, overrideSettings?: SiteSettings) {
    e?.preventDefault();
    const payload = overrideSettings || draftSettings;
    onSettingsApplied?.(payload);
    setBusy(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const saved = (await res.json()) as SiteSettings;
        onSettingsApplied?.(saved);
        flashStatus('Site settings saved live.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleExportBackup() {
    const res = await fetch('/api/portfolio?export=1');
    if (!res.ok) return;
    const backup = (await res.json()) as PortfolioBackup;
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `samayran-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus('Backup JSON downloaded.');
  }

  async function handleImportBackup(file: File) {
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioBackup;
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      if (res.ok) {
        await onRefreshData();
        flashStatus('Backup restored!');
      } else {
        flashStatus('Invalid backup JSON.');
      }
    } catch {
      flashStatus('Failed to parse backup file.');
    } finally {
      setBusy(false);
    }
  }

  async function handleResetAnalytics() {
    setBusy(true);
    try {
      await fetch('/api/analytics', { method: 'DELETE' });
      await loadAnalytics();
      flashStatus('Analytics counters reset.');
    } finally {
      setBusy(false);
    }
  }

  // ============================================================================
  // Render Login Gate
  // ============================================================================

  if (!authenticated) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl animate-fade-in">
        <div className="oled-card relative w-full max-w-md rounded-2xl p-6 sm:p-8 shadow-2xl">
          <button
            onClick={onClose}
            aria-label="Close login modal"
            className="tactile-btn absolute right-4 top-4 rounded-lg p-2 text-zinc-500 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05]">
              <Lock className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-white">
                Private Admin Access
              </h2>
              <p className="text-xs text-zinc-400">
                {settings.domainLabel} · Zero-Code Studio Manager
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Username
              </label>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-white/35"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-white/10 bg-black/70 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition focus:border-white/35"
              />
            </div>

            {loginError && (
              <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
            >
              {loggingIn ? 'Verifying...' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // Render Authenticated Admin Dashboard
  // ============================================================================

  const maxTraffic = Math.max(
    1,
    ...(analytics?.dailyTraffic.map((d) => d.visits + d.uiuxSwitches + d.videoSwitches) || [1])
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-1.5 sm:p-4 lg:p-6 backdrop-blur-xl animate-fade-in">
      <div className="oled-card flex h-[94dvh] max-h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/[0.08] px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.06]">
              <Lock className="h-3.5 w-3.5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-sm font-semibold text-white">
                  {settings.displayName} Admin Studio
                </h2>
                <span className="shrink-0 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                  Live
                </span>
              </div>
              <p className="truncate text-[11px] text-zinc-500">{settings.domainLabel}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {statusMsg && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs text-zinc-200">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                {statusMsg}
              </span>
            )}
            <button
              onClick={handleLogout}
              className="tactile-btn inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Lock</span>
            </button>
            <button
              onClick={onClose}
              aria-label="Close dashboard"
              className="tactile-btn inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/10 p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.03] px-3 py-1.5 text-[11px] text-zinc-200 md:hidden">
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate">{statusMsg}</span>
          </div>
        )}

        {/* Navigation Tabs (Touch-friendly horizontal scroll on narrow mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.08] px-3 py-2 sm:px-6">
          {(
            [
              { id: 'experience', label: 'Experience Studio', icon: Sparkles },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'portfolio', label: 'Portfolio Manager', icon: FolderKanban },
              { id: 'resume', label: 'Resume Upload', icon: FileText },
              { id: 'settings', label: 'Site & Default Tab', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`tactile-btn inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium ${
                  active
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6">
          {/* EXPERIENCE STUDIO */}
          {activeTab === 'experience' && (
            <ExperienceStudioPanel
              studio={draftSettings.experienceStudio || DEFAULT_EXPERIENCE_STUDIO}
              busy={busy}
              onChange={(nextStudio) => {
                setDraftSettings({ ...draftSettings, experienceStudio: nextStudio });
              }}
              onSave={(nextStudio) => {
                const updated: SiteSettings = {
                  ...draftSettings,
                  experienceStudio: nextStudio,
                };
                setDraftSettings(updated);
                saveSettings(undefined, updated);
              }}
              onPreview={(tab, id) => {
                onPreviewExperience?.(tab, id);
                onClose();
              }}
            />
          )}

          {/* TAB 1: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">Live Site Metrics</h3>
                  <p className="text-xs text-zinc-400">
                    Real-time visitor telemetry stored in your backend database.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={loadAnalytics}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                  <button
                    onClick={handleResetAnalytics}
                    disabled={busy}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset Metrics
                  </button>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Total Visits', value: analytics?.totalVisits ?? 0 },
                  { label: 'UI/UX Switches', value: analytics?.uiuxSwitches ?? 0 },
                  { label: 'Video Switches', value: analytics?.videoSwitches ?? 0 },
                  { label: 'Video Plays', value: analytics?.videoPlays ?? 0 },
                  { label: 'Resume Downloads', value: analytics?.resumeDownloads ?? 0 },
                  { label: 'Inquiries', value: analytics?.contactInquiries ?? 0 },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4"
                  >
                    <p className="text-[11px] text-zinc-400">{stat.label}</p>
                    <p className="mt-1.5 text-2xl font-semibold tracking-tight text-white">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* 7-Day Traffic Chart */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h4 className="text-sm font-medium text-white">7-Day Traffic & Tab Activity</h4>
                  <span className="text-[11px] text-zinc-500">Visits + Tab Switches</span>
                </div>
                <div className="flex h-40 items-end gap-2 sm:gap-4">
                  {(analytics?.dailyTraffic || []).map((day) => {
                    const total = day.visits + day.uiuxSwitches + day.videoSwitches;
                    const pct = Math.max(6, Math.round((total / maxTraffic) * 100));
                    return (
                      <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
                        <span className="text-[10px] font-mono text-zinc-400">{total}</span>
                        <div className="flex h-28 w-full items-end rounded-lg bg-white/[0.03] p-1">
                          <div
                            className="w-full rounded-md bg-white/80 transition-all duration-500"
                            style={{ height: `${total === 0 ? 4 : pct}%` }}
                            title={`${day.date}: ${day.visits} visits, ${day.uiuxSwitches} UI/UX, ${day.videoSwitches} Video`}
                          />
                        </div>
                        <span className="text-[11px] text-zinc-500">{day.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Inquiries & Activity Feed */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
                  <h4 className="mb-3 text-sm font-medium text-white">Contact Inquiries</h4>
                  {inquiries.length === 0 ? (
                    <p className="text-xs text-zinc-500">No inquiries submitted yet.</p>
                  ) : (
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {inquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="rounded-lg border border-white/[0.06] bg-black/50 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{inq.name}</span>
                            <span className="rounded-md border border-white/10 px-1.5 py-0.5 text-[10px] uppercase text-zinc-400">
                              {inq.discipline === 'uiux' ? 'UI/UX' : 'Video'}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-400">{inq.email}</p>
                          <p className="mt-1.5 text-xs text-zinc-300">{inq.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
                  <h4 className="mb-3 text-sm font-medium text-white">Recent Activity Feed</h4>
                  {!analytics?.recentActivity.length ? (
                    <p className="text-xs text-zinc-500">No recorded activity yet.</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {analytics.recentActivity.map((evt) => (
                        <div
                          key={evt.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.05] bg-black/40 px-3 py-2 text-xs"
                        >
                          <span className="truncate text-zinc-300">{evt.detail}</span>
                          <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                            {new Date(evt.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PORTFOLIO MANAGER */}
          {activeTab === 'portfolio' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-white/10 bg-black p-1">
                  <button
                    onClick={() => setPortfolioSubTab('uiux')}
                    className={`tactile-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                      portfolioSubTab === 'uiux'
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    UI/UX Projects
                  </button>
                  <button
                    onClick={() => setPortfolioSubTab('video')}
                    className={`tactile-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                      portfolioSubTab === 'video'
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    Video Projects
                  </button>
                </div>

                <button
                  onClick={openNewProject}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-black hover:bg-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add {portfolioSubTab === 'uiux' ? 'UI/UX' : 'Video'} Project
                </button>
              </div>

              {/* Project List */}
              <div className="space-y-3">
                {filteredProjects.map((project, idx) => (
                  <div
                    key={project.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-white">{project.title}</h4>
                        <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-zinc-300">
                          {project.toolTag}
                        </span>
                        {project.featured && (
                          <span className="rounded-md border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                            Featured
                          </span>
                        )}
                        {!project.visible && (
                          <span className="rounded-md border border-zinc-600/40 bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-1 text-xs text-zinc-400">{project.description}</p>
                      <p className="text-[11px] text-zinc-500">
                        {project.clientYear} · Media:{' '}
                        <span className="text-zinc-300">
                          {project.mediaUrl ? project.mediaType.toUpperCase() : 'Default OLED Card'}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => moveProject(idx, -1)}
                        disabled={idx === 0 || busy}
                        title="Move Up"
                        className="tactile-btn rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => moveProject(idx, 1)}
                        disabled={idx === filteredProjects.length - 1 || busy}
                        title="Move Down"
                        className="tactile-btn rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => toggleProjectFlag(project, 'featured')}
                        title="Toggle Featured"
                        className={`tactile-btn rounded-lg border p-2 ${
                          project.featured
                            ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                            : 'border-white/10 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => toggleProjectFlag(project, 'visible')}
                        title={project.visible ? 'Hide from Public' : 'Show on Public'}
                        className="tactile-btn rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
                      >
                        {project.visible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        onClick={() => {
                          setEditingProject(project);
                          setMediaInputMode(
                            project.mediaUrl && project.mediaType === 'embed' ? 'url' : 'upload'
                          );
                        }}
                        className="tactile-btn rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
                      >
                        Replace Media / Edit
                      </button>
                      <button
                        onClick={() => removeProject(project.id)}
                        title="Delete Project"
                        className="tactile-btn rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Inline Project Editor Modal */}
              {editingProject && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-md">
                  <form
                    onSubmit={saveProject}
                    className="oled-card max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-2xl p-4 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-semibold text-white">
                        {projects.some((p) => p.id === editingProject.id)
                          ? 'Edit Project & Media'
                          : 'New Project'}
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditingProject(null)}
                        aria-label="Close project editor"
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs text-zinc-400">Title</label>
                        <input
                          required
                          value={editingProject.title}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, title: e.target.value })
                          }
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Category</label>
                        <select
                          value={editingProject.category}
                          onChange={(e) =>
                            setEditingProject({
                              ...editingProject,
                              category: e.target.value as PortfolioTab,
                            })
                          }
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none"
                        >
                          <option value="uiux">UI/UX Design</option>
                          <option value="video">Video Editing</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Tool Tag</label>
                        <input
                          required
                          value={editingProject.toolTag}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, toolTag: e.target.value })
                          }
                          placeholder="e.g. DaVinci Resolve"
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Client / Year</label>
                        <input
                          value={editingProject.clientYear}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, clientYear: e.target.value })
                          }
                          placeholder="e.g. Client Film · 2026"
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-zinc-400">Display Order</label>
                        <input
                          type="number"
                          value={editingProject.sortOrder}
                          onChange={(e) =>
                            setEditingProject({
                              ...editingProject,
                              sortOrder: Number(e.target.value) || 0,
                            })
                          }
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">
                        External Project / Case Study URL (Optional)
                      </label>
                      <input
                        value={editingProject.externalUrl || ''}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, externalUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">Description</label>
                      <textarea
                        rows={2}
                        required
                        value={editingProject.description}
                        onChange={(e) =>
                          setEditingProject({ ...editingProject, description: e.target.value })
                        }
                        className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                      />
                    </div>

                    {/* Persona-Specific Metadata */}
                    {editingProject.category === 'uiux' ? (
                      <div className="space-y-4">
                        <div className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3.5">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                            UI/UX Case Study Fields
                          </p>
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <input
                              value={editingProject.metrics || ''}
                              onChange={(e) =>
                                setEditingProject({ ...editingProject, metrics: e.target.value })
                              }
                              placeholder="Impact Metric (e.g. +68% D30 Streak)"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              value={editingProject.figmaUrl || ''}
                              onChange={(e) =>
                                setEditingProject({ ...editingProject, figmaUrl: e.target.value })
                              }
                              placeholder="Figma Prototype URL (optional)"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                          </div>
                          <input
                            value={editingProject.problem || ''}
                            onChange={(e) =>
                              setEditingProject({ ...editingProject, problem: e.target.value })
                            }
                            placeholder="Problem statement..."
                            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          <input
                            value={editingProject.process || ''}
                            onChange={(e) =>
                              setEditingProject({ ...editingProject, process: e.target.value })
                            }
                            placeholder="Design process..."
                            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          <input
                            value={editingProject.outcome || ''}
                            onChange={(e) =>
                              setEditingProject({ ...editingProject, outcome: e.target.value })
                            }
                            placeholder="Outcome & impact..."
                            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                        </div>

                        {/* WEB/DESKTOP & MOBILE DEVICE SCREENSHOT MANAGER */}
                        <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-white">
                              Web &amp; Mobile Device Previews
                            </p>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-300">
                              <label className="inline-flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={editingProject.desktopPreviewEnabled ?? true}
                                  onChange={(e) =>
                                    setEditingProject({
                                      ...editingProject,
                                      desktopPreviewEnabled: e.target.checked,
                                    })
                                  }
                                  className="h-3.5 w-3.5 accent-white"
                                />
                                Web Enabled
                              </label>
                              <label className="inline-flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={editingProject.mobilePreviewEnabled ?? true}
                                  onChange={(e) =>
                                    setEditingProject({
                                      ...editingProject,
                                      mobilePreviewEnabled: e.target.checked,
                                    })
                                  }
                                  className="h-3.5 w-3.5 accent-white"
                                />
                                Mobile Enabled
                              </label>
                              <select
                                value={editingProject.defaultPreviewDevice || 'web'}
                                onChange={(e) =>
                                  setEditingProject({
                                    ...editingProject,
                                    defaultPreviewDevice: e.target.value as 'web' | 'mobile',
                                  })
                                }
                                className="rounded-lg border border-white/15 bg-black px-2 py-1 text-[11px] text-white"
                              >
                                <option value="web">Default: Web</option>
                                <option value="mobile">Default: Mobile</option>
                              </select>
                            </div>
                          </div>

                          {(
                            [
                              {
                                key: 'desktop',
                                label: 'Web / Desktop Screenshots',
                                icon: Monitor,
                                list: editingProject.desktopScreenshots || [],
                              },
                              {
                                key: 'mobile',
                                label: 'Mobile Screenshots',
                                icon: Smartphone,
                                list: editingProject.mobileScreenshots || [],
                              },
                            ] as const
                          ).map((dev) => {
                            const DevIcon = dev.icon;
                            return (
                              <div
                                key={dev.key}
                                className="space-y-2.5 rounded-lg border border-white/10 bg-black/50 p-3"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                                    <DevIcon className="h-3.5 w-3.5 text-zinc-400" />
                                    {dev.label} ({dev.list.length})
                                  </span>
                                  <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white/15">
                                    <Upload className="h-3 w-3" />
                                    Upload {dev.key === 'desktop' ? 'Web' : 'Mobile'}
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/*"
                                      className="hidden"
                                      onChange={(e) => {
                                        if (e.target.files) {
                                          handleDeviceScreenshotsUpload(e.target.files, dev.key);
                                        }
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                </div>

                                {dev.list.length === 0 ? (
                                  <p className="text-[11px] text-zinc-500">
                                    No {dev.key} screenshots uploaded yet.
                                  </p>
                                ) : (
                                  <div className="space-y-2">
                                    {dev.list.map((shot, sIdx) => (
                                      <div
                                        key={shot.id}
                                        className={`flex flex-wrap items-center gap-2 rounded-lg border p-2 ${
                                          shot.enabled
                                            ? 'border-white/10 bg-white/[0.02]'
                                            : 'border-white/5 opacity-55'
                                        }`}
                                      >
                                        <img
                                          src={shot.url}
                                          alt={shot.caption || dev.label}
                                          className="h-10 w-14 shrink-0 rounded border border-white/10 object-cover"
                                        />
                                        <input
                                          value={shot.caption || ''}
                                          onChange={(e) =>
                                            updateDeviceScreenshot(dev.key, shot.id, {
                                              caption: e.target.value,
                                            })
                                          }
                                          placeholder="Caption (optional)"
                                          className="min-h-[34px] min-w-[120px] flex-1 rounded border border-white/10 bg-black px-2 py-1 text-[11px] text-white outline-none"
                                        />
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => moveDeviceScreenshot(dev.key, sIdx, -1)}
                                            disabled={sIdx === 0}
                                            title="Move up"
                                            className="rounded border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-30"
                                          >
                                            <ArrowUp className="h-3 w-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => moveDeviceScreenshot(dev.key, sIdx, 1)}
                                            disabled={sIdx === dev.list.length - 1}
                                            title="Move down"
                                            className="rounded border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-30"
                                          >
                                            <ArrowDown className="h-3 w-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateDeviceScreenshot(dev.key, shot.id, {
                                                isDefault: true,
                                              })
                                            }
                                            title="Set as default screenshot"
                                            className={`rounded border p-1.5 ${
                                              shot.isDefault
                                                ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                                                : 'border-white/10 text-zinc-400 hover:text-white'
                                            }`}
                                          >
                                            <Star className="h-3 w-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateDeviceScreenshot(dev.key, shot.id, {
                                                enabled: !shot.enabled,
                                              })
                                            }
                                            title={shot.enabled ? 'Disable' : 'Enable'}
                                            className="rounded border border-white/10 p-1.5 text-zinc-400 hover:text-white"
                                          >
                                            {shot.enabled ? (
                                              <Eye className="h-3 w-3" />
                                            ) : (
                                              <EyeOff className="h-3 w-3" />
                                            )}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => removeDeviceScreenshot(dev.key, shot.id)}
                                            title="Remove screenshot"
                                            className="rounded border border-red-500/20 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-3.5">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                            Video Production Metadata
                          </p>
                          <div className="grid gap-2.5 sm:grid-cols-3">
                            <select
                              value={editingProject.aspectRatio || '16:9'}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  aspectRatio: e.target.value as '16:9' | '9:16',
                                })
                              }
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            >
                              <option value="16:9">16:9 Highlight</option>
                              <option value="9:16">9:16 Vertical Reel</option>
                            </select>
                            <input
                              value={editingProject.duration || ''}
                              onChange={(e) =>
                                setEditingProject({ ...editingProject, duration: e.target.value })
                              }
                              placeholder="Duration (e.g. 04:18)"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              value={editingProject.role || ''}
                              onChange={(e) =>
                                setEditingProject({ ...editingProject, role: e.target.value })
                              }
                              placeholder="Role (e.g. Lead Colorist)"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                          </div>
                          <input
                            value={editingProject.colorGradeNote || ''}
                            onChange={(e) =>
                              setEditingProject({
                                ...editingProject,
                                colorGradeNote: e.target.value,
                              })
                            }
                            placeholder="Color Grade / Edit Note (e.g. Graded in DaVinci Resolve)"
                            className="min-h-[40px] w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                        </div>

                        {/* BEFORE / AFTER COLOR GRADING COMPARISON */}
                        <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-white">
                              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300" />
                              Before / After Color Grading Monitor
                            </span>
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                              <input
                                type="checkbox"
                                checked={Boolean(editingProject.comparisonEnabled)}
                                onChange={(e) =>
                                  setEditingProject({
                                    ...editingProject,
                                    comparisonEnabled: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 accent-white"
                              />
                              Enable Comparison
                            </label>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <input
                              value={editingProject.comparisonTitle || ''}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  comparisonTitle: e.target.value,
                                })
                              }
                              placeholder="Comparison Section Title"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              value={editingProject.comparisonTool || ''}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  comparisonTool: e.target.value,
                                })
                              }
                              placeholder="Tool Used (e.g. DaVinci Resolve Studio)"
                              className="min-h-[40px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                          </div>

                          <textarea
                            rows={2}
                            value={editingProject.comparisonDescription || ''}
                            onChange={(e) =>
                              setEditingProject({
                                ...editingProject,
                                comparisonDescription: e.target.value,
                              })
                            }
                            placeholder="Comparison description (camera profile, LUT pipeline, skin tone balance)..."
                            className="w-full rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />

                          <div className="grid gap-2.5 sm:grid-cols-3">
                            <input
                              value={editingProject.beforeLabel || 'RAW'}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  beforeLabel: e.target.value,
                                })
                              }
                              placeholder="Before Label (RAW)"
                              className="min-h-[38px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              value={editingProject.afterLabel || 'GRADED'}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  afterLabel: e.target.value,
                                })
                              }
                              placeholder="After Label (GRADED)"
                              className="min-h-[38px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <input
                              value={editingProject.comparisonMeta || ''}
                              onChange={(e) =>
                                setEditingProject({
                                  ...editingProject,
                                  comparisonMeta: e.target.value,
                                })
                              }
                              placeholder="Metadata (e.g. Sony S-Log3 · 24fps)"
                              className="min-h-[38px] rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            {(
                              [
                                {
                                  field: 'beforeImageUrl' as const,
                                  title: 'Before / Raw Image',
                                  url: editingProject.beforeImageUrl || '',
                                },
                                {
                                  field: 'afterImageUrl' as const,
                                  title: 'After / Color Graded Image',
                                  url: editingProject.afterImageUrl || '',
                                },
                              ] as const
                            ).map((side) => (
                              <div
                                key={side.field}
                                className="space-y-2 rounded-lg border border-white/10 bg-black/50 p-3"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-medium text-white">
                                    {side.title}
                                  </span>
                                  {side.url && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditingProject({
                                          ...editingProject,
                                          [side.field]: '',
                                        })
                                      }
                                      className="text-[10px] text-red-400 hover:text-red-300"
                                    >
                                      Remove
                                    </button>
                                  )}
                                </div>
                                {side.url && (
                                  <img
                                    src={side.url}
                                    alt={side.title}
                                    className="h-24 w-full rounded-lg border border-white/10 object-cover"
                                  />
                                )}
                                <label className="flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/20 bg-white/[0.03] px-3 py-1.5 text-[11px] text-zinc-200 hover:border-white/40">
                                  <Upload className="h-3.5 w-3.5" />
                                  <span>{uploadingMedia ? 'Uploading...' : `Upload ${side.title}`}</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleComparisonImageUpload(f, side.field);
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Thumbnail & Featured Media / Video Section */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-white">
                          Featured Media / Video URL ({editingProject.mediaType.toUpperCase()})
                        </span>
                        <div className="inline-flex rounded-lg border border-white/10 bg-black p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setMediaInputMode('upload')}
                            className={`rounded-md px-2.5 py-1 ${
                              mediaInputMode === 'upload'
                                ? 'bg-white text-black font-medium'
                                : 'text-zinc-400'
                            }`}
                          >
                            Upload File
                          </button>
                          <button
                            type="button"
                            onClick={() => setMediaInputMode('url')}
                            className={`rounded-md px-2.5 py-1 ${
                              mediaInputMode === 'url'
                                ? 'bg-white text-black font-medium'
                                : 'text-zinc-400'
                            }`}
                          >
                            Paste URL
                          </button>
                        </div>
                      </div>

                      {mediaInputMode === 'upload' ? (
                        <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-black/50 p-5 text-center hover:border-white/30">
                          <Upload className="mb-2 h-5 w-5 text-zinc-400" />
                          <span className="text-xs font-medium text-zinc-200">
                            {uploadingMedia
                              ? 'Uploading asset...'
                              : editingProject.category === 'video'
                              ? 'Click to upload MP4 / MOV / WebM video or image'
                              : 'Click to upload primary UI screenshot / video'}
                          </span>
                          <input
                            type="file"
                            accept={
                              editingProject.category === 'video'
                                ? 'video/*,.swf,image/*'
                                : 'image/*,video/*,.swf'
                            }
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleProjectMediaUpload(file);
                            }}
                          />
                        </label>
                      ) : (
                        <input
                          value={editingProject.mediaUrl}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingProject({
                              ...editingProject,
                              mediaUrl: val,
                              mediaType: detectMediaTypeFromUrl(val),
                            });
                          }}
                          placeholder="Paste YouTube, Vimeo, Figma, MP4, or Image URL..."
                          className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                        />
                      )}

                      {editingProject.mediaUrl && (
                        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/60 px-3 py-2 text-xs">
                          <span className="truncate text-zinc-300">{editingProject.mediaUrl}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProject({
                                ...editingProject,
                                mediaUrl: '',
                                mediaType: 'none',
                              })
                            }
                            className="ml-2 shrink-0 text-red-400 hover:text-red-300"
                          >
                            Clear
                          </button>
                        </div>
                      )}

                      {/* Separate Card Thumbnail URL / Upload */}
                      <div className="border-t border-white/10 pt-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[11px] font-medium text-zinc-300">
                            Custom Card Thumbnail (Optional poster image)
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-black px-2.5 py-1 text-[10px] text-zinc-200 hover:border-white/35">
                            <Upload className="h-3 w-3" />
                            Upload Thumbnail
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleThumbnailUpload(f);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <input
                            value={editingProject.thumbnailUrl || ''}
                            onChange={(e) =>
                              setEditingProject({
                                ...editingProject,
                                thumbnailUrl: e.target.value,
                              })
                            }
                            placeholder="https://... or /uploads/..."
                            className="min-h-[38px] min-w-0 flex-1 rounded-lg border border-white/10 bg-black px-2.5 py-1.5 text-xs text-white outline-none"
                          />
                          {editingProject.thumbnailUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setEditingProject({ ...editingProject, thumbnailUrl: '' })
                              }
                              className="rounded-lg border border-white/10 px-2.5 text-[11px] text-red-400"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 text-xs text-zinc-300">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProject.featured}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, featured: e.target.checked })
                          }
                          className="rounded border-white/20 bg-black"
                        />
                        Featured Project
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProject.visible}
                          onChange={(e) =>
                            setEditingProject({ ...editingProject, visible: e.target.checked })
                          }
                          className="rounded border-white/20 bg-black"
                        />
                        Visible on Public Site
                      </label>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingProject(null)}
                        className="tactile-btn rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busy || uploadingMedia}
                        className="tactile-btn rounded-xl bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
                      >
                        {busy ? 'Saving...' : 'Save Project'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: RESUME UPLOAD */}
          {activeTab === 'resume' && (
            <div className="mx-auto max-w-2xl space-y-6">
              <div>
                <h3 className="text-base font-semibold text-white">Resume Manager</h3>
                <p className="text-xs text-zinc-400">
                  Upload a `.pdf`, `.doc`, or `.docx` file or paste a Google Drive link to update the
                  public Preview & Download buttons instantly.
                </p>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverResume(true);
                }}
                onDragLeave={() => setDragOverResume(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverResume(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleResumeFileUpload(file);
                }}
                className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center transition ${
                  dragOverResume
                    ? 'border-white bg-white/[0.06]'
                    : 'border-white/15 bg-white/[0.02]'
                }`}
              >
                <Upload className="mb-3 h-7 w-7 text-zinc-400" />
                <p className="text-sm font-medium text-white">
                  Drag & drop your Resume here
                </p>
                <p className="mt-1 text-xs text-zinc-500">Supports .pdf, .doc, .docx</p>
                <label className="tactile-btn mt-4 cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200">
                  Browse File
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleResumeFileUpload(file);
                    }}
                  />
                </label>
              </div>

              <form
                onSubmit={saveResumeLink}
                className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-3"
              >
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                  <Link2 className="h-3.5 w-3.5" />
                  Or paste a Google Drive / Direct Resume URL
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={resumeLink}
                    onChange={(e) => setResumeLink(e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className="min-h-[42px] flex-1 rounded-xl border border-white/10 bg-black px-3.5 py-2 text-sm text-white outline-none focus:border-white/30"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="tactile-btn min-h-[42px] shrink-0 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/20"
                  >
                    Save Link
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-white">Current Active Resume</p>
                  <p className="text-xs text-zinc-400">
                    {resume.fileUrl ? `${resume.fileName} (${resume.fileType.toUpperCase()})` : 'No resume uploaded yet'}
                  </p>
                </div>
                {resume.fileUrl && (
                  <a
                    href={resume.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Test Link
                  </a>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: SITE & DEFAULT TAB SETTINGS */}
          {activeTab === 'settings' && (
            <form onSubmit={saveSettings} className="space-y-6">
              {/* Default Landing Tab Selector */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Default Landing Tab</h3>
                    <p className="text-xs text-zinc-400">
                      Choose which portfolio visitors see first when opening {draftSettings.domainLabel}.
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-white/15 bg-black p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings({ ...draftSettings, defaultTab: 'uiux' })
                      }
                      className={`tactile-btn rounded-lg px-4 py-1.5 text-xs font-medium ${
                        draftSettings.defaultTab === 'uiux'
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      UI/UX Designing
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings({ ...draftSettings, defaultTab: 'video' })
                      }
                      className={`tactile-btn rounded-lg px-4 py-1.5 text-xs font-medium ${
                        draftSettings.defaultTab === 'video'
                          ? 'bg-white text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      Video Editing
                    </button>
                  </div>
                </div>
              </div>

              {/* Identity, Visibility Toggles & Global SEO / About */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Display Name</label>
                  <input
                    value={draftSettings.displayName}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, displayName: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Domain Label</label>
                  <input
                    value={draftSettings.domainLabel}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, domainLabel: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Contact Email</label>
                  <input
                    value={draftSettings.email}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, email: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">YouTube URL</label>
                  <input
                    value={draftSettings.youtubeUrl}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, youtubeUrl: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Instagram URL</label>
                  <input
                    value={draftSettings.instagramUrl}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, instagramUrl: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">SEO Page Title</label>
                  <input
                    value={draftSettings.seoTitle || ''}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, seoTitle: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                  />
                </div>
              </div>

              {/* Independent Visibility Controls (Phase 2.1) */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Public Visibility Controls
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Toggle whether the domain label, YouTube link, or Instagram link appear publicly. Configured URLs remain preserved when hidden.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      {
                        key: 'showDomainLabel' as const,
                        label: 'Domain Label',
                        hint: draftSettings.domainLabel || 'samayran.in',
                      },
                      {
                        key: 'showYoutubeLink' as const,
                        label: 'YouTube Link',
                        hint: draftSettings.youtubeHandle || 'YouTube',
                      },
                      {
                        key: 'showInstagramLink' as const,
                        label: 'Instagram Link',
                        hint: `@${draftSettings.instagramHandle || 'instagram'}`,
                      },
                    ] as const
                  ).map((item) => {
                    const enabled = draftSettings[item.key] !== false;
                    return (
                      <label
                        key={item.key}
                        className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <span className="block text-xs font-medium text-white">
                            {item.label}
                          </span>
                          <span className="block truncate text-[10px] text-zinc-500">
                            {item.hint}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(e) =>
                            setDraftSettings({
                              ...draftSettings,
                              [item.key]: e.target.checked,
                            })
                          }
                          className="h-4 w-4 shrink-0 accent-white"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* UI/UX Hero Interactive Smartphone Media Manager (Phase 5) */}
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-violet-300" />
                      <h3 className="text-sm font-semibold text-white">
                        UI/UX Hero Smartphone Media Manager
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Upload carousel images and looping muted videos shown inside the interactive hero smartphone mockup.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200">
                      <Upload className="h-3.5 w-3.5" />
                      Upload Images
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files) handleHeroPhoneMediaUpload(e.target.files, 'image');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/15">
                      <Film className="h-3.5 w-3.5" />
                      Upload Video
                      <input
                        type="file"
                        accept="video/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files) handleHeroPhoneMediaUpload(e.target.files, 'video');
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
                  <div className="space-y-2.5 lg:col-span-7">
                    {(draftSettings.uiuxHeroMedia || []).length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/15 bg-black/40 p-6 text-center text-xs text-zinc-400">
                        No hero smartphone media uploaded yet. Upload screenshots or a looping UI reel above, then click Save Site Settings.
                      </div>
                    ) : (
                      (draftSettings.uiuxHeroMedia || []).map((item, idx, arr) => (
                        <div
                          key={item.id}
                          className={`flex flex-wrap items-center gap-2.5 rounded-xl border p-2.5 ${
                            item.enabled
                              ? 'border-white/10 bg-black/50'
                              : 'border-white/5 bg-black/30 opacity-55'
                          }`}
                        >
                          {item.type === 'video' ? (
                            <video
                              src={item.url}
                              muted
                              playsInline
                              className="h-12 w-10 shrink-0 rounded border border-white/10 bg-black object-cover"
                            />
                          ) : (
                            <img
                              src={item.url}
                              alt={item.title || 'Phone screen'}
                              className="h-12 w-10 shrink-0 rounded border border-white/10 object-cover"
                            />
                          )}
                          <div className="min-w-[140px] flex-1 space-y-1">
                            <input
                              value={item.title || ''}
                              onChange={(e) =>
                                updateHeroPhoneMedia(item.id, { title: e.target.value })
                              }
                              placeholder="Caption (optional)"
                              className="min-h-[34px] w-full rounded-lg border border-white/10 bg-black px-2.5 py-1 text-xs text-white outline-none"
                            />
                            <span className="block font-mono text-[9px] uppercase text-zinc-500">
                              {item.type} {item.featured ? '· FEATURED' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveHeroPhoneMedia(idx, -1)}
                              disabled={idx === 0}
                              title="Move up"
                              className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveHeroPhoneMedia(idx, 1)}
                              disabled={idx === arr.length - 1}
                              title="Move down"
                              className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateHeroPhoneMedia(item.id, { featured: true })}
                              title="Set featured (starts first)"
                              className={`rounded-lg border p-2 ${
                                item.featured
                                  ? 'border-amber-400/40 bg-amber-400/15 text-amber-300'
                                  : 'border-white/10 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateHeroPhoneMedia(item.id, { enabled: !item.enabled })
                              }
                              title={item.enabled ? 'Disable' : 'Enable'}
                              className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:text-white"
                            >
                              {item.enabled ? (
                                <Eye className="h-3.5 w-3.5" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeHeroPhoneMedia(item.id)}
                              title="Remove"
                              className="rounded-lg border border-red-500/20 bg-red-500/10 p-2 text-red-300 hover:bg-red-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Live Phone Screen Preview Inside Admin */}
                  <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-black/50 p-4 lg:col-span-5">
                    <span className="mb-3 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                      Live Phone Screen Preview
                    </span>
                    <SmartphoneHero
                      media={draftSettings.uiuxHeroMedia || []}
                      accent={draftSettings.themes?.uiux?.accent || '#a78bfa'}
                      displayName={draftSettings.displayName}
                      projects={projects.filter((p) => p.category === 'uiux')}
                      compact
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">About Bio</label>
                  <textarea
                    rows={2}
                    value={draftSettings.aboutBio || ''}
                    onChange={(e) =>
                      setDraftSettings({ ...draftSettings, aboutBio: e.target.value })
                    }
                    className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">
                    Video Showreel MP4 URL (Optional Full-Bleed Hero)
                  </label>
                  <input
                    value={draftSettings.video.showreelUrl || ''}
                    onChange={(e) =>
                      setDraftSettings({
                        ...draftSettings,
                        video: { ...draftSettings.video, showreelUrl: e.target.value },
                      })
                    }
                    placeholder="https://... or /uploads/..."
                    className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                  />
                </div>
              </div>

              {/* Separate Hero Copy & Independent 12-Preset Theme Controls for UI/UX and Video */}
              <div className="grid gap-5 lg:grid-cols-2">
                {(
                  [
                    { key: 'uiux', title: 'UI/UX Designing View & Preset' },
                    { key: 'video', title: 'Video Editing View & Preset' },
                  ] as const
                ).map((section) => (
                  <div
                    key={section.key}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4"
                  >
                    <h4 className="text-sm font-semibold text-white">{section.title}</h4>
                    <ThemePanelEditor
                      tabKey={section.key}
                      title={section.key === 'uiux' ? 'UI/UX Designing' : 'Video Editing'}
                      theme={draftSettings.themes?.[section.key]}
                      customPresets={draftSettings.customPresets || []}
                      onPreviewOnly={(nextTheme) => {
                        const previewed: SiteSettings = {
                          ...draftSettings,
                          themes: {
                            ...draftSettings.themes,
                            [section.key]: nextTheme,
                          },
                        };
                        setDraftSettings(previewed);
                        onSettingsApplied?.(previewed);
                      }}
                      onChange={(nextTheme) => {
                        const updated: SiteSettings = {
                          ...draftSettings,
                          themes: {
                            ...draftSettings.themes,
                            [section.key]: nextTheme,
                          },
                        };
                        setDraftSettings(updated);
                        onSettingsApplied?.(updated);
                        saveSettings(undefined, updated);
                      }}
                      onSaveCustomPreset={(name, config) => {
                        const nextPreset = {
                          id: `cp-${Date.now()}`,
                          name,
                          tab: section.key,
                          config,
                        };
                        const updated: SiteSettings = {
                          ...draftSettings,
                          customPresets: [...(draftSettings.customPresets || []), nextPreset],
                        };
                        setDraftSettings(updated);
                        saveSettings(undefined, updated);
                      }}
                      onDeleteCustomPreset={(id) => {
                        const updated: SiteSettings = {
                          ...draftSettings,
                          customPresets: (draftSettings.customPresets || []).filter(
                            (p) => p.id !== id
                          ),
                        };
                        setDraftSettings(updated);
                        saveSettings(undefined, updated);
                      }}
                    />
                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">
                        Availability Badge
                      </label>
                      <input
                        value={draftSettings[section.key].availabilityBadge}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            [section.key]: {
                              ...draftSettings[section.key],
                              availabilityBadge: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">Hero Headline</label>
                      <input
                        value={draftSettings[section.key].headline}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            [section.key]: {
                              ...draftSettings[section.key],
                              headline: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-white/30"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-zinc-400">Bio</label>
                      <textarea
                        rows={3}
                        value={draftSettings[section.key].bio}
                        onChange={(e) =>
                          setDraftSettings({
                            ...draftSettings,
                            [section.key]: {
                              ...draftSettings[section.key],
                              bio: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Save + Backup */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-zinc-200 hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON Backup
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="tactile-btn inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-zinc-200 hover:bg-white/10"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import JSON Backup
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportBackup(file);
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="tactile-btn rounded-xl bg-white px-6 py-2.5 text-xs font-semibold text-black hover:bg-zinc-200 disabled:opacity-50"
                >
                  {busy ? 'Saving...' : 'Save Site Settings'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
