import { Type } from '@google/genai';
import fs from 'fs';
import path from 'path';
import type { DataMode, VisualAnalysisResult } from '../../shared/types/findora';
import { GEMINI_MODEL } from '../config/env';
import { getGeminiClient, withGeminiRetry } from '../config/gemini';

function parseDataUriOrLocalAsset(imageUrl: string): { mimeType: string; data: string } | null {
  if (!imageUrl) return null;

  // Base64 data URL (from uploaded file preview)
  const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(imageUrl);
  if (dataUrlMatch) {
    return {
      mimeType: dataUrlMatch[1] === 'image/jpg' ? 'image/jpeg' : dataUrlMatch[1],
      data: dataUrlMatch[2],
    };
  }

  // Local generated asset path under /src/assets/images/...
  if (imageUrl.startsWith('/src/assets/images/')) {
    const safeName = path.basename(imageUrl);
    const localPath = path.resolve(process.cwd(), 'src', 'assets', 'images', safeName);
    if (fs.existsSync(localPath)) {
      const buf = fs.readFileSync(localPath);
      const ext = path.extname(safeName).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return {
        mimeType,
        data: buf.toString('base64'),
      };
    }
  }

  return null;
}

export function buildDemoBaselineVisionProfile(params: {
  itemName: string;
  category: string;
  description: string;
  visibleCharacteristics: string[];
}): VisualAnalysisResult {
  const words = `${params.itemName} ${params.description}`.toLowerCase();
  const knownColors = ['black', 'charcoal', 'cognac', 'brown', 'tan', 'silver', 'navy', 'green', 'forest', 'ivory', 'cream', 'gold', 'brass', 'tortoiseshell'];
  const knownMaterials = ['leather', 'metal', 'steel', 'brass', 'aluminum', 'plastic', 'felt', 'canvas', 'glass', 'pebble', 'cotton'];

  const colors = knownColors.filter((c) => words.includes(c));
  const materials = knownMaterials.filter((m) => words.includes(m));

  return {
    itemType: params.itemName,
    primaryColors: colors.length > 0 ? colors.slice(0, 3) : ['Neutral tone'],
    materials: materials.length > 0 ? materials.slice(0, 3) : [params.category],
    visibleBrandMarkings: null,
    visualCharacteristics:
      params.visibleCharacteristics.length > 0
        ? params.visibleCharacteristics.slice(0, 6)
        : [`Categorized under ${params.category}`],
    conditionNotes: 'Demo baseline visual summary derived from submitted text attributes (not live Gemini vision).',
    analyzedBy: 'demo-baseline',
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * AGENT A — VISION AGENT
 * Analyzes uploaded images with Gemini multimodal capabilities and returns structured JSON.
 * Never invents details that cannot be seen.
 */
export async function analyzeItemImage(params: {
  imageUrl: string;
  itemName: string;
  category: string;
  description: string;
  visibleCharacteristics: string[];
  mode: DataMode;
}): Promise<VisualAnalysisResult> {
  const ai = getGeminiClient();
  const imageData = parseDataUriOrLocalAsset(params.imageUrl);

  if (params.mode !== 'live') {
    return buildDemoBaselineVisionProfile(params);
  }

  if (!ai) {
    throw new Error('GEMINI_NOT_CONFIGURED: Live visual analysis requires GEMINI_API_KEY on the server.');
  }
  if (!imageData) {
    throw new Error('IMAGE_REQUIRED: Please upload a valid JPEG, PNG, or WebP photograph for Live Vision Agent analysis.');
  }

  const prompt = [
    'You are FINDORA Vision Agent (Agent A). Analyze ONLY what is clearly visible in this photograph.',
    'Do NOT invent serial numbers, hidden contents, or brand markings that are not visibly legible.',
    `Context from user report — Item Name: "${params.itemName}", Category: "${params.category}".`,
    'Return structured JSON describing itemType, primaryColors, materials, visibleBrandMarkings (null if none clearly visible), visualCharacteristics (short factual phrases), and conditionNotes.',
  ].join('\n');

  const response = await withGeminiRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: imageData.mimeType,
              data: imageData.data,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            itemType: { type: Type.STRING, description: 'Visible object type.' },
            primaryColors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Main visible colors.',
            },
            materials: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Visible materials or textures.',
            },
            visibleBrandMarkings: {
              type: Type.STRING,
              nullable: true,
              description: 'Only clearly legible brand text/logo, otherwise null.',
            },
            visualCharacteristics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Key observable physical traits.',
            },
            conditionNotes: {
              type: Type.STRING,
              description: 'Observable wear, scuffs, or overall condition.',
            },
          },
          required: [
            'itemType',
            'primaryColors',
            'materials',
            'visualCharacteristics',
            'conditionNotes',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as {
    itemType?: string;
    primaryColors?: string[];
    materials?: string[];
    visibleBrandMarkings?: string | null;
    visualCharacteristics?: string[];
    conditionNotes?: string;
  };

  return {
    itemType: parsed.itemType || params.itemName,
    primaryColors: Array.isArray(parsed.primaryColors) ? parsed.primaryColors.slice(0, 5) : [],
    materials: Array.isArray(parsed.materials) ? parsed.materials.slice(0, 5) : [],
    visibleBrandMarkings: parsed.visibleBrandMarkings || null,
    visualCharacteristics: Array.isArray(parsed.visualCharacteristics)
      ? parsed.visualCharacteristics.slice(0, 8)
      : [],
    conditionNotes: parsed.conditionNotes || 'Visual inspection completed.',
    analyzedBy: 'gemini-live',
    analyzedAt: new Date().toISOString(),
  };
}
