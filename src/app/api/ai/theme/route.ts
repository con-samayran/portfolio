import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { normalizeViewTheme } from '@/lib/themes';
import { PortfolioTab, ViewThemeConfig } from '@/types/portfolio';

const DEFAULT_MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
];

async function discoverFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { 'x-goog-api-key': apiKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      models?: { name?: string; supportedGenerationMethods?: string[] }[];
    };
    const usable = (data.models || []).filter(
      (m) =>
        m.name &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent') &&
        m.name.includes('gemini') &&
        !m.name.includes('gemini-1.') &&
        !m.name.includes('gemini-2.0')
    );
    const preferred =
      usable.find((m) => m.name!.includes('flash') && !m.name!.includes('image')) ||
      usable[0];
    return preferred?.name ? preferred.name.replace(/^models\//, '') : null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Server GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in .env.local or Vercel Environment Variables.',
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json()) as {
      prompt?: string;
      tabKey?: PortfolioTab;
      title?: string;
    };

    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json(
        { error: 'Please enter a theme description prompt.' },
        { status: 400 }
      );
    }

    const tabKey: PortfolioTab = body.tabKey === 'video' ? 'video' : 'uiux';
    const viewTitle = body.title?.trim() || (tabKey === 'video' ? 'Video Editing' : 'UI/UX Designing');

    const systemInstruction = `Return ONLY valid JSON matching this TypeScript shape (no markdown, no code fences):
{
  "preset": "master-editorial" | "oled-minimal" | "obsidian-gold" | "midnight-cobalt" | "forest-slate" | "swiss-light" | "alabaster-atelier" | "warm-linen" | "clay-light" | "neu-light" | "sage-gallery" | "kodak" | "anamorphic-noir" | "cinema-crimson" | "tungsten-amber" | "silver-halide" | "retro-crt" | "glassmorphism" | "liquid-glass" | "aurora-borealis" | "neumorphism" | "neo-brutalism" | "cyberpunk" | "y2k-chrome" | "synthwave" | "swiss-editorial" | "terminal-matrix",
  "polarity": "dark" | "light",
  "surfaceStyle": "glassmorphism" | "neumorphism" | "claymorphism" | "skeuomorphism" | "flat" | "material" | "neo-brutalism" | "minimalism" | "aurora" | "liquid" | "holographic" | "bento",
  "bentoLayout": boolean,
  "accent": "#hex",
  "bgColor": "#hex",
  "surfaceColor": "#hex",
  "textColor": "#hex",
  "blur": number (0-40),
  "shadowDepth": number (0-100),
  "borderWidth": number (0-4),
  "borderOpacity": number (0-100),
  "bgTransparency": number (0-100),
  "radiusPx": number (0-32),
  "grain": number (0-35),
  "glow": boolean,
  "grainEnabled": boolean,
  "scanlines": boolean,
  "gridBg": boolean,
  "filmStrip": boolean,
  "cursorGlow": boolean,
  "customCursor": boolean,
  "glassBlur": boolean,
  "motion": "off" | "calm" | "dynamic",
  "font": "syne-jakarta" | "space-inter" | "modern-sans" | "editorial-serif" | "brutalist-display" | "tech-mono",
  "shadows": boolean
}`;

    const envModel = process.env.GEMINI_MODEL?.trim();
    const candidates = envModel
      ? [envModel, ...DEFAULT_MODEL_CANDIDATES.filter((m) => m !== envModel)]
      : [...DEFAULT_MODEL_CANDIDATES];

    let lastStatus = 500;
    let lastError = 'Gemini API request failed.';
    let usedModel = candidates[0];
    let rawText = '';

    const tryModel = async (modelId: string) => {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelId
        )}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemInstruction}\n\nDesign a cohesive, high-contrast theme for "${viewTitle}" matching: "${prompt}"`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.7,
            },
          }),
        }
      );
      return res;
    };

    let succeeded = false;
    for (const modelId of candidates) {
      const res = await tryModel(modelId);
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[];
        };
        rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        usedModel = modelId;
        succeeded = true;
        break;
      }
      lastStatus = res.status;
      lastError = await res.text();
      if (res.status !== 404) {
        break;
      }
    }

    // If all static model IDs returned 404, query available models dynamically
    if (!succeeded && lastStatus === 404) {
      const discovered = await discoverFlashModel(apiKey);
      if (discovered && !candidates.includes(discovered)) {
        const res = await tryModel(discovered);
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          usedModel = discovered;
          succeeded = true;
        } else {
          lastStatus = res.status;
          lastError = await res.text();
        }
      }
    }

    if (!succeeded) {
      return NextResponse.json(
        { error: `Gemini API error (${lastStatus}): ${lastError.slice(0, 220)}` },
        { status: lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502 }
      );
    }

    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned) as Partial<ViewThemeConfig>;
    const normalized = normalizeViewTheme(parsed, tabKey);

    return NextResponse.json({
      theme: normalized,
      model: usedModel,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to generate AI theme.',
      },
      { status: 500 }
    );
  }
}
