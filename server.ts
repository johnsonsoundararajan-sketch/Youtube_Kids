import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function generateWithAi(prompt: string, systemInstruction = ''): Promise<string> {
  const ollamaBaseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  const ollamaModel = process.env.OLLAMA_MODEL || 'qwen2.5:3b';

  // 1. Try Ollama first
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);
    const res = await fetch(`${ollamaBaseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: ollamaModel,
        prompt: `${systemInstruction}\n\n${prompt}`.trim(),
        stream: false,
        format: 'json',
        options: { temperature: 0.7 },
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as { response?: string };
      if (data.response) {
        return data.response;
      }
    }
  } catch (err) {
    console.warn('Ollama generation unavailable or failed, checking Gemini fallback:', err instanceof Error ? err.message : err);
  }

  // 2. Fallback to Gemini if API key is configured
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getAiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
          contents: `${systemInstruction}\n\n${prompt}`,
          config: {
            responseMimeType: 'application/json',
          },
        })
      );
      if (response.text) {
        return response.text;
      }
    } catch (geminiErr) {
      console.warn('Gemini fallback failed:', geminiErr instanceof Error ? geminiErr.message : geminiErr);
    }
  }

  throw new Error(
    `Local AI provider Ollama (${ollamaBaseUrl}, model: ${ollamaModel}) is not reachable. Please ensure Ollama is running ('ollama serve' and 'ollama run qwen2.5:3b') or configure GEMINI_API_KEY.`
  );
}

function generateLocalNarrationWav(text: string, sampleRate = 24000): { pcm: Buffer; sampleRate: number; channels: number; bitsPerSample: number } {
  const words = text.split(/\s+/).filter(Boolean).length;
  const durationSec = Math.max(12, Math.min(180, (words / 130) * 60 + 2.0));
  const totalSamples = Math.floor(durationSec * sampleRate);
  const pcm = Buffer.alloc(totalSamples * 2);

  let phase = 0;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const freq = 220 + Math.sin(t * 3.5) * 45 + Math.sin(t * 12.0) * 15;
    const envelope = 0.4 + 0.6 * Math.abs(Math.sin(t * 6.28 * 2.5));
    const sample = Math.sin(phase) * 0.35 * envelope;
    phase += (2 * Math.PI * freq) / sampleRate;
    const intSample = Math.max(-32768, Math.min(32767, Math.round(sample * 32767)));
    pcm.writeInt16LE(intSample, i * 2);
  }

  return { pcm, sampleRate, channels: 1, bitsPerSample: 16 };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getBetaAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isDailyQuotaExhausted(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('per day') ||
    lower.includes('free tier') ||
    lower.includes('too_many_requests')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      if (isDailyQuotaExhausted(message)) {
        throw err;
      }
      const isTransient =
        message.includes('429') ||
        message.includes('503') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.includes('UNAVAILABLE');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw lastError;
}

const SERVER_NAMED_COLORS: Record<string, string> = {
  silver_blue: '#93C5FD',
  sky_blue: '#38BDF8',
  light_blue: '#60A5FA',
  royal_blue: '#2563EB',
  navy_blue: '#1E3A8A',
  blue: '#3B82F6',
  golden_yellow: '#F59E0B',
  gold: '#F59E0B',
  amber: '#D97706',
  yellow: '#FACC15',
  brown: '#92400E',
  cream: '#FEF3C7',
  white: '#F8FAFC',
  silver: '#CBD5E1',
  green: '#22C55E',
  emerald: '#10B981',
  teal: '#0D9488',
  red: '#EF4444',
  coral: '#FB7185',
  pink: '#EC4899',
  orange: '#EA580C',
  purple: '#8B5CF6',
  violet: '#7C3AED',
  indigo: '#4F46E5',
};

function sanitizeHexColor(raw: unknown, fallback = '#3B82F6'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  const key = trimmed.toLowerCase().replace(/[\s-]+/g, '_');
  if (SERVER_NAMED_COLORS[key]) return SERVER_NAMED_COLORS[key];
  for (const [k, hex] of Object.entries(SERVER_NAMED_COLORS)) {
    if (key.includes(k)) return hex;
  }
  return fallback;
}

function detectSceneTimingsFromPcm(
  pcm: Buffer,
  sampleRate: number,
  channels: number,
  bitsPerSample: number,
  sceneInputs: Array<{ sceneNumber: number; text: string }>
): Array<{
  sceneNumber: number;
  duration: number;
  audioStartSec: number;
  audioEndSec: number;
}> {
  const bytesPerSample = Math.max(1, bitsPerSample / 8);
  const bytesPerFrame = sampleRate * channels * bytesPerSample;
  const totalSec = Math.max(1, pcm.length / bytesPerFrame);

  if (sceneInputs.length <= 1) {
    return [
      {
        sceneNumber: sceneInputs[0]?.sceneNumber ?? 1,
        duration: Math.round(totalSec * 1000) / 1000,
        audioStartSec: 0,
        audioEndSec: Math.round(totalSec * 1000) / 1000,
      },
    ];
  }

  // Compute 40ms RMS energy envelope across the synthesized WAV
  const stepSec = 0.04;
  const stepSamples = Math.max(1, Math.floor(sampleRate * stepSec));
  const numWindows = Math.max(1, Math.floor(pcm.length / (stepSamples * channels * bytesPerSample)));
  const rmsEnvelope = new Float32Array(numWindows);

  for (let w = 0; w < numWindows; w++) {
    const startByte = w * stepSamples * channels * bytesPerSample;
    const endByte = Math.min(pcm.length - 1, startByte + stepSamples * channels * bytesPerSample);
    let sumSq = 0;
    let count = 0;
    for (let b = startByte; b + 1 < endByte; b += channels * 2) {
      const sample = pcm.readInt16LE(b) / 32768;
      sumSq += sample * sample;
      count++;
    }
    rmsEnvelope[w] = count > 0 ? Math.sqrt(sumSq / count) : 0;
  }

  // Proportional spoken character weight per scene
  const weights = sceneInputs.map((s) => Math.max(12, s.text.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const boundaries: number[] = [0];
  let cumWeight = 0;
  const avgSceneSec = totalSec / sceneInputs.length;

  for (let i = 0; i < sceneInputs.length - 1; i++) {
    cumWeight += weights[i];
    const targetSec = (cumWeight / totalWeight) * totalSec;
    const prevBound = boundaries[boundaries.length - 1];
    const searchRadius = Math.min(3.5, avgSceneSec * 0.36);
    const minSec = Math.max(prevBound + 1.5, targetSec - searchRadius);
    const maxSec = Math.min(totalSec - (sceneInputs.length - 1 - i) * 1.5, targetSec + searchRadius);

    const minWin = Math.max(0, Math.floor(minSec / stepSec));
    const maxWin = Math.min(numWindows - 1, Math.ceil(maxSec / stepSec));

    let bestSec = targetSec;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let w = minWin; w <= maxWin; w++) {
      // Average 3 adjacent 40ms windows (120ms pause valley)
      const ePrev = rmsEnvelope[Math.max(0, w - 1)];
      const eCurr = rmsEnvelope[w];
      const eNext = rmsEnvelope[Math.min(numWindows - 1, w + 1)];
      const valleyEnergy = (ePrev + eCurr + eNext) / 3;
      const distPenalty = Math.abs(w * stepSec - targetSec) * 0.008;
      const score = valleyEnergy + distPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestSec = w * stepSec + stepSec * 0.5;
      }
    }

    boundaries.push(Math.round(bestSec * 1000) / 1000);
  }
  boundaries.push(Math.round(totalSec * 1000) / 1000);

  return sceneInputs.map((s, idx) => {
    const audioStartSec = boundaries[idx];
    const audioEndSec = boundaries[idx + 1];
    return {
      sceneNumber: s.sceneNumber,
      duration: Math.max(0.5, Math.round((audioEndSec - audioStartSec) * 1000) / 1000),
      audioStartSec,
      audioEndSec,
    };
  });
}

function splitScriptIntoChunks(text: string, maxChars = 750): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(' ');
      let part = '';
      for (const word of words) {
        if ((part + ' ' + word).trim().length > maxChars) {
          if (part) chunks.push(part.trim());
          part = word;
        } else {
          part = (part + ' ' + word).trim();
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxChars) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.filter(Boolean);
}

function extractPcmFromWav(wavBuffer: Buffer): {
  pcm: Buffer;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
} {
  if (wavBuffer.length < 44 || wavBuffer.toString('ascii', 0, 4) !== 'RIFF') {
    return {
      pcm: wavBuffer,
      sampleRate: 24000,
      channels: 1,
      bitsPerSample: 16,
    };
  }

  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let offset = 12;

  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.toString('ascii', offset, offset + 4);
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    if (chunkId === 'fmt ' && offset + 24 <= wavBuffer.length) {
      channels = wavBuffer.readUInt16LE(offset + 10);
      sampleRate = wavBuffer.readUInt32LE(offset + 12);
      bitsPerSample = wavBuffer.readUInt16LE(offset + 22);
    } else if (chunkId === 'data') {
      const start = offset + 8;
      const end = Math.min(wavBuffer.length, start + chunkSize);
      return {
        pcm: wavBuffer.subarray(start, end),
        sampleRate,
        channels,
        bitsPerSample,
      };
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return {
    pcm: wavBuffer.subarray(44),
    sampleRate,
    channels,
    bitsPerSample,
  };
}

function buildWavBuffer(
  pcmBuffers: Buffer[],
  sampleRate = 24000,
  channels = 1,
  bitsPerSample = 16
): Buffer {
  const pcmData = Buffer.concat(pcmBuffers);
  const header = Buffer.alloc(44);
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

function getVoiceConfig(voiceOption: string): {
  voiceName: string;
  style: string;
} {
  switch (voiceOption) {
    case 'Girl Character':
      return {
        voiceName: 'Kore',
        style:
          'Sweet, cheerful, expressive young girl storyteller for children, warm and bright tone',
      };
    case 'Boy Character':
      return {
        voiceName: 'Puck',
        style:
          'Friendly, curious, enthusiastic young boy storyteller for kids, joyful and clear pacing',
      };
    case 'Animal Character':
      return {
        voiceName: 'Fenrir',
        style:
          'Playful, gentle animated storybook animal character voice, warm and fun for young children',
      };
    case 'Cute Narrator':
    default:
      return {
        voiceName: 'Zephyr',
        style:
          'Warm, soft, affectionate children storybook narrator, soothing and expressive pacing for ages 4 to 10',
      };
  }
}

function getOfflineFallbackStory(language: string, voiceOption: string, videoMode: string, theme: string) {
  const isTamil = language === 'Tamil';
  return {
    title: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : (theme ? theme : 'The Boy with Five Loaves and Two Fish'),
    bibleReference: 'John 6:5-13',
    moralLesson: isTamil ? 'சிறிய அன்பளிப்பும் பெரிய அற்புதமாக மாறலாம்!' : 'When we share what we have with love, great miracles happen!',
    musicProfile: {
      key: 'G_major',
      tempoBpm: 84,
      mood: 'joyful_adventure',
    },
    scenes: [
      {
        sceneNumber: 1,
        title: isTamil ? 'கூட்டம் கூடுதல்' : 'The Gathering Crowd',
        narration: isTamil ? 'இயேசுக்க்கு அருகில் ஒரு பெரிய கூட்டம் கூடிவந்தது.' : 'A large crowd gathered to listen to Jesus teaching by the green hillside.',
        imagePrompt: 'A peaceful green hillside with a warm morning sun and families listening attentively.',
        duration: 12,
        subtitleCaption: isTamil ? 'பெரிய கூட்டம் கூடிவந்தது' : 'A large crowd gathered',
        environment: 'meadow',
        timeOfDay: 'morning',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_in',
        transitionIn: 'iris_open',
        scenicFocus: 'shepherd_hills',
        storyProps: ['shepherd_hills', 'flower_arch'],
        characters: [
          { name: 'Jesus', kind: 'shepherd', action: 'listening', mood: 'gentle', primaryColor: '#2563EB', startX: 0.45, endX: 0.45 }
        ]
      },
      {
        sceneNumber: 2,
        title: isTamil ? 'பசியோடு இருந்த மக்கள்' : 'The Hungry Crowd',
        narration: isTamil ? 'மாலை நேரத்தில் அனைவரும் பசியாக இருந்தனர்.' : 'As evening approached, the people grew very hungry after a long day.',
        imagePrompt: 'Golden hour sunlight over a gentle sloping meadow as families rest.',
        duration: 12,
        subtitleCaption: isTamil ? 'அனைவரும் பசியாக இருந்தனர்' : 'Everyone grew hungry',
        environment: 'meadow',
        timeOfDay: 'golden_hour',
        weatherEffect: 'fireflies',
        cameraMove: 'pan_right',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'shepherd_hills',
        storyProps: ['shepherd_hills'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'listening', mood: 'curious', primaryColor: '#EC4899', startX: 0.5, endX: 0.5 }
        ]
      },
      {
        sceneNumber: 3,
        title: isTamil ? 'சிறுவனின் அன்பளிப்பு' : 'The Boy Steps Forward',
        narration: isTamil ? 'ஒரு சிறுவன் தன் சிறிய உணவுப்பொட்டலத்தை முன்வைத்தான்.' : 'A kind little boy stepped forward and shared his small lunch with Jesus.',
        imagePrompt: 'A cheerful boy holding a wicker basket with loaves and fish.',
        duration: 12,
        subtitleCaption: isTamil ? 'சிறுவன் தன் உணவை பகிர்ந்தான்' : 'The boy shared his lunch',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'zoom_in',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'stone_bridge'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'celebrating', mood: 'happy', primaryColor: '#2563EB', startX: 0.48, endX: 0.48 }
        ]
      },
      {
        sceneNumber: 4,
        title: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : 'Five Loaves and Two Fish',
        narration: isTamil ? 'அதில் ஐந்து அப்பங்களும் இரண்டு மீன்களும் இருந்தன.' : 'He offered five small barley loaves and two little fish in a woven basket.',
        imagePrompt: 'Close up of a woven wicker basket filled with five golden loaves of bread and two silvery-blue fish on a cloth.',
        duration: 12,
        subtitleCaption: isTamil ? 'ஐந்து அப்பங்களும் இரண்டு மீன்களும்' : 'Five loaves and two fish',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_out',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish'],
        characters: []
      },
      {
        sceneNumber: 5,
        title: isTamil ? 'இயேசுவின் நன்றி ஜெபம்' : 'Jesus Gives Thanks',
        narration: isTamil ? 'இயேசு அவற்றை பெற்றுக்கொண்டு நன்றி செலுத்தினார்.' : 'Jesus looked up to heaven, gave thanks, and blessed the humble food.',
        imagePrompt: 'Jesus blessing the food with golden morning light shining down.',
        duration: 12,
        subtitleCaption: isTamil ? 'இயேசு நன்றி செலுத்தினார்' : 'Jesus gave thanks',
        environment: 'waterfront',
        timeOfDay: 'golden_hour',
        weatherEffect: 'sunbeams',
        cameraMove: 'crane_up',
        transitionIn: 'wipe_horizon',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'stone_bridge'],
        characters: [
          { name: 'Jesus', kind: 'shepherd', action: 'praying', mood: 'gentle', primaryColor: '#2563EB', startX: 0.42, endX: 0.42 }
        ]
      },
      {
        sceneNumber: 6,
        title: isTamil ? 'பெரிய அற்புதம்' : 'The Great Miracle',
        narration: isTamil ? 'அந்த உணவைக் கொண்டு அனைவரையும் திருப்தியாக போஷித்தார்கள்.' : 'Miraculously, the food multiplied to feed thousands of families until everyone was full.',
        imagePrompt: 'Joyful families sharing bread and fish by the sparkling lake shore.',
        duration: 12,
        subtitleCaption: isTamil ? 'அனைவரும் திருப்தி அடைந்தனர்' : 'Everyone was filled',
        environment: 'waterfront',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'pan_left',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'fishing_boat',
        storyProps: ['fishing_boat', 'loaves_and_fish'],
        characters: [
          { name: 'Girl', kind: 'girl', action: 'celebrating', mood: 'amazed', primaryColor: '#EC4899', startX: 0.55, endX: 0.55 }
        ]
      },
      {
        sceneNumber: 7,
        title: isTamil ? 'பன்னிரண்டு கூடைகள்' : 'Twelve Baskets of Leftovers',
        narration: isTamil ? 'மிச்சங்கள் பன்னிரண்டு கூடைகளில் சேகரிக்கப்பட்டன.' : 'Twelve baskets of leftovers were gathered, showing boundless abundance.',
        imagePrompt: 'Wicker baskets overflowing with bread and fish by the green grass.',
        duration: 12,
        subtitleCaption: isTamil ? 'பன்னிரண்டு கூடைகள் மிச்சம்' : 'Twelve baskets left over',
        environment: 'meadow',
        timeOfDay: 'morning',
        weatherEffect: 'sparkles',
        cameraMove: 'zoom_in',
        transitionIn: 'cross_dissolve',
        scenicFocus: 'loaves_and_fish',
        storyProps: ['loaves_and_fish', 'flower_arch'],
        characters: []
      },
      {
        sceneNumber: 8,
        title: isTamil ? 'அன்பின் பாடம்' : 'The Lesson of Sharing',
        narration: isTamil ? 'சிறுவனின் சிறிய அன்பளிப்பு பெரிய அற்புதமாக மாறியது.' : 'When we share what we have with love, wonderful miracles happen every day.',
        imagePrompt: 'A happy boy and families smiling under a bright golden sunrise.',
        duration: 12,
        subtitleCaption: isTamil ? 'அன்போடு பகிர்வோம்' : 'Share with love',
        environment: 'hilltop',
        timeOfDay: 'golden_hour',
        weatherEffect: 'sunbeams',
        cameraMove: 'zoom_out',
        transitionIn: 'iris_open',
        scenicFocus: 'mountain_sunrise',
        storyProps: ['mountain_sunrise', 'flower_arch'],
        characters: [
          { name: 'Boy', kind: 'boy', action: 'waving', mood: 'happy', primaryColor: '#2563EB', startX: 0.48, endX: 0.48 }
        ]
      }
    ]
  };
}

function getOfflineFallbackMetadata(title: string, language: string, durationStr: string) {
  return {
    title: `${title} | Bible Kids Animated Story`,
    description: `A heartwarming Bible story animated for children and families. Watch, learn, and be inspired!\n\nBible Reference: John 6:5-13\nLesson: Sharing with love brings great blessings.\n\nSubscribe for more Bible Kids stories! #BibleStories #KidsAnimation #BibleKids`,
    keywords: ['bible stories for kids', 'animated bible story', 'jesus stories', 'sunday school', 'five loaves and two fish'],
    hashtags: ['#BibleStories', '#KidsAnimation', '#SundaySchool', '#BibleKids', '#JesusStories'],
    category: 'Education',
    targetAudience: 'Children ages 4-10, Christian families, Sunday School classrooms (Made for Kids / COPPA compliant)',
    estimatedDuration: durationStr,
    thumbnailPrompt: 'Vibrant 16:9 YouTube thumbnail of a joyful boy sharing bread and fish with warm golden lighting, high CTR, family-friendly.',
    tags: ['Bible stories', 'Kids animation', 'Jesus', 'Sunday school', 'Parables'],
    publishingNotes: 'COPPA compliant (Made for Kids). Recommended publish time: Sunday morning 9:00 AM.'
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/story/generate', async (req: Request, res: Response) => {
    try {
      const {
        language = 'English',
        voiceOption = 'Cute Narrator',
        theme = '',
        previousTitle = '',
        mode = 'animated',
      } = req.body ?? {};

      const videoMode = mode === 'image_slideshow' ? 'image_slideshow' : 'animated';
      const targetLanguage = language === 'Tamil' ? 'Tamil' : 'English';
      const languageDirective =
        targetLanguage === 'Tamil'
          ? 'Write the title, bibleReference, moralLesson, subtitleCaption, and every scene narration in natural, warm, kid-friendly TAMIL script (தமிழ்) suitable for children ages 4-10. Write every scene imagePrompt in clear, vivid ENGLISH illustration language directly depicting that scene narration. Keep JSON keys, enum fields (environment, timeOfDay, weatherEffect, cameraMove, transitionIn, scenicFocus, storyProps, kind, action, mood, key), and primaryColor hex codes in English.'
          : 'Write the title, bibleReference, moralLesson, subtitleCaption, every scene narration, and every scene imagePrompt in simple, warm, vivid English suitable for children ages 4-10.';

      const themeDirective = theme
        ? `Story focus or theme requested: "${theme}".`
        : 'Pick a fresh, inspiring Bible story or parable (such as David & the Little Harp, The Good Samaritan, Noah and the Rainbow Promise, Daniel and the Gentle Lions, Jesus Calms the Storm, The Little Boy with Five Loaves and Two Fish, Zacchaeus in the Sycamore Tree, or The Lost Little Lamb).';

      const avoidRepeat = previousTitle
        ? `Do NOT repeat "${previousTitle}". Choose a completely different Bible story and characters.`
        : '';

      const modeDirective =
        videoMode === 'image_slideshow'
          ? `- IMAGE STORY MODE (Exact Storybook Scene Illustrations From Narration):
  * Each scene stores narration, imagePrompt, and duration together.
  * Write each scene's "imagePrompt" DIRECTLY from that scene's "narration", describing the EXACT story illustration (all characters, animals, objects, clothing, poses, actions, setting, and warm storybook lighting mentioned in that scene's narration — NEVER just an empty background).
  * Populate "characters" with the exact people/animals present in that scene's narration (with startX equal to endX and calm storybook poses like listening, praying, celebrating, waving, flying, or swimming) so the static illustration depicts the exact storyline.
  * Populate "scenicFocus" and "storyProps" with every matching story object (e.g., rainbow_arc, wooden_ark, fishing_boat, glowing_star, loaves_and_fish, golden_harp, manger_cradle, sycamore_tree, stone_well, lions_den, shepherd_hills, stone_bridge, olive_tree, flower_arch, lantern_village, desert_palms, mountain_sunrise).`
          : `- Character acting rules: Keep characters grounded like actors in a feature film. Use "walking" ONLY when a character physically walks from one spot to another (startX != endX). Keep startX equal to endX during conversations, teaching, or listening, using "listening", "praying", or calm "celebrating" / brief "waving". Avoid "jumping" for human characters. Set scenicFocus and storyProps to match the storyline.
- Store each scene's "narration", "imagePrompt" (generated directly from that scene's narration), and estimated "duration" (in seconds, ~12-22s per scene) together in each scene object.`;

      const prompt = `
Create an original, heartwarming children's Bible story video script for ages 4 to 10.
Requirements:
- Based faithfully on Bible teachings with a positive, clear moral lesson.
- 2 to 3 minutes total narration length (about 280 to 360 spoken words total across 8 scenes).
- Simple, vivid, joyful language with memorable storytelling and a happy ending.
- Structure into exactly 8 continuous scenes (around 35-45 words per scene) so every scene flows smoothly into the next with natural film-like pacing and camera framing.
${modeDirective}
- ${themeDirective}
- ${avoidRepeat}
- ${languageDirective}
      `.trim();

      const systemInstruction =
        videoMode === 'image_slideshow'
          ? 'You are an award-winning children Bible storybook writer and illustration director. Every scene must bundle narration, an exact matching imagePrompt derived directly from that narration, matching characters & storyProps, and duration. Output clean valid JSON strictly matching the schema.'
          : 'You are an award-winning children Bible animated film writer and storyboard director. Output clean valid JSON strictly matching the schema.';

      let parsed: any;
      try {
        const rawText = await generateWithAi(prompt, systemInstruction);
        parsed = JSON.parse(rawText.trim());
      } catch (aiErr) {
        console.warn('AI generation (Ollama/Gemini) unavailable, using built-in offline fallback story:', aiErr);
        parsed = getOfflineFallbackStory(targetLanguage, voiceOption, videoMode, theme);
      }

      const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
      const scenes = rawScenes.map((s: Record<string, unknown>, idx: number) => {
        const narrationText = String(s.narration ?? s.narrationSegment ?? '').trim();
        const promptText = String(s.imagePrompt ?? s.visualDescription ?? narrationText).trim();
        const wordCountScene = narrationText.split(/\s+/).filter(Boolean).length;
        const estimatedSceneDur =
          typeof s.duration === 'number' && Number.isFinite(s.duration) && s.duration > 2
            ? Math.round(s.duration * 10) / 10
            : Math.max(6, Math.round(((wordCountScene / 130) * 60) * 10) / 10);
        const chars = Array.isArray(s.characters) ? s.characters : [];
        const normalizedChars = chars.map((c: Record<string, unknown>) => ({
          ...c,
          primaryColor: sanitizeHexColor(c.primaryColor, '#3B82F6'),
          endX:
            videoMode === 'image_slideshow'
              ? typeof c.startX === 'number'
                ? c.startX
                : 0.5
              : c.endX,
        }));

        return {
          ...s,
          sceneNumber: Number(s.sceneNumber) || idx + 1,
          narration: narrationText,
          narrationSegment: narrationText,
          imagePrompt: promptText,
          visualDescription: promptText,
          duration: estimatedSceneDur,
          characters: normalizedChars,
        };
      });

      const narrationScript = scenes
        .map((s: { narration: string }) => s.narration)
        .filter(Boolean)
        .join('\n\n');

      const totalEstimated = scenes.reduce(
        (acc: number, s: { duration: number }) => acc + (s.duration || 12),
        0
      );
      const estimatedDurationSec = Math.max(
        60,
        Math.round(totalEstimated + 3.4)
      );

      res.json({
        id: `story_${Date.now()}`,
        title: parsed.title,
        bibleReference: parsed.bibleReference,
        moralLesson: parsed.moralLesson,
        narrationScript,
        language: targetLanguage,
        voiceOption,
        theme,
        videoMode,
        scenes,
        musicProfile: parsed.musicProfile ?? {
          key: 'C_major',
          tempoBpm: 84,
          mood: 'gentle_wonder',
        },
        createdAt: new Date().toISOString(),
        estimatedDurationSec,
      });
    } catch (error: unknown) {
      console.error('Story generation error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to generate story.';
      res.status(500).json({ error: message });
    }
  });

  interface CachedTtsPayload {
    audioDataUrl: string;
    durationSeconds: number;
    chunksCount: number;
    voiceName: string;
    modelUsed: string;
    sceneTimings: Array<{
      sceneNumber: number;
      duration: number;
      audioStartSec: number;
      audioEndSec: number;
    }>;
  }
  const ttsCache = new Map<string, CachedTtsPayload>();

  app.post('/api/voice/synthesize', async (req: Request, res: Response) => {
    try {
      const {
        text,
        scenes,
        voiceOption = 'Cute Narrator',
        language = 'English',
        isPreview = false,
      } = req.body ?? {};

      const sceneInputs =
        !isPreview && Array.isArray(scenes)
          ? scenes
              .map((s: Record<string, unknown>, idx: number) => ({
                sceneNumber: Number(s?.sceneNumber) || idx + 1,
                text: String(s?.narration ?? s?.narrationSegment ?? '').trim(),
              }))
              .filter((s) => s.text.length > 0)
          : [];

      const combinedText =
        sceneInputs.length > 0
          ? sceneInputs.map((s) => s.text).join('\n\n')
          : String(text || '').trim();

      if (!combinedText) {
        res.status(400).json({ error: 'Narration text or scenes are required.' });
        return;
      }

      const { voiceName, style } = getVoiceConfig(voiceOption);
      const cacheKey = crypto
        .createHash('sha256')
        .update(`${language}|${voiceName}|${isPreview}|${combinedText}`)
        .digest('hex');

      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const betaAi = getBetaAiClient();
      let modelUsed = 'gemini-3.8-flash-lite-tts';

      const synthesizeWithModel = async (
        modelName: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts',
        chunkText: string
      ) => {
        const ttsInteraction = await withRetry(() =>
          betaAi.interactions.create({
            model: modelName,
            input: [
              {
                type: 'text',
                text: chunkText,
                annotations: [
                  {
                    type: 'speech_metadata',
                    style: `${style}. Speak clearly in ${language}.`,
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: language === 'Tamil' ? 'ta-IN' : 'en-US',
                  voice: voiceName as
                    | 'Puck'
                    | 'Charon'
                    | 'Kore'
                    | 'Fenrir'
                    | 'Zephyr',
                },
              ],
            },
          })
        );

        const base64Audio = ttsInteraction.output_audio?.data;
        if (!base64Audio) {
          throw new Error('Gemini TTS did not return audio data.');
        }
        return extractPcmFromWav(Buffer.from(base64Audio, 'base64'));
      };

      const synthesizeChunkWithFallback = async (chunkText: string) => {
        if (!process.env.GEMINI_API_KEY) {
          modelUsed = 'local-synthesized-tts';
          return generateLocalNarrationWav(chunkText);
        }
        // 1. Primary: gemini-3.8-flash-lite-tts (1 request per full story up to 3200 chars)
        try {
          modelUsed = 'gemini-3.8-flash-lite-tts';
          return await synthesizeWithModel('gemini-3.8-flash-lite-tts', chunkText);
        } catch (primaryErr: unknown) {
          // 2. Fallback: gemini-3.8-flash-tts via v1beta Interactions API
          try {
            modelUsed = 'gemini-3.8-flash-tts';
            return await synthesizeWithModel('gemini-3.8-flash-tts', chunkText);
          } catch (fallbackErr: unknown) {
            console.warn('Gemini TTS failed or quota exceeded, falling back to local synthesized narration WAV:', fallbackErr);
            modelUsed = 'local-synthesized-tts';
            return generateLocalNarrationWav(chunkText);
          }
        }
      };

      // Use large 3200-char chunks so an entire 8-scene Bible story completes in 1 single TTS call
      const chunks = isPreview
        ? [combinedText.slice(0, 600)]
        : splitScriptIntoChunks(combinedText, 3200);

      const pcmBuffers: Buffer[] = [];
      let sampleRate = 24000;
      let channels = 1;
      let bitsPerSample = 16;

      for (let i = 0; i < chunks.length; i++) {
        const extracted = await synthesizeChunkWithFallback(chunks[i]);
        sampleRate = extracted.sampleRate;
        channels = extracted.channels;
        bitsPerSample = extracted.bitsPerSample;
        pcmBuffers.push(extracted.pcm);

        if (!isPreview && i < chunks.length - 1) {
          const pauseSamples = Math.floor(sampleRate * 0.25);
          const pauseBytes = pauseSamples * channels * (bitsPerSample / 8);
          pcmBuffers.push(Buffer.alloc(pauseBytes));
        }
      }

      const fullPcm = Buffer.concat(pcmBuffers);
      const sceneTimings =
        sceneInputs.length > 0
          ? detectSceneTimingsFromPcm(
              fullPcm,
              sampleRate,
              channels,
              bitsPerSample,
              sceneInputs
            )
          : [];

      const combinedWav = buildWavBuffer(
        [fullPcm],
        sampleRate,
        channels,
        bitsPerSample
      );
      const bytesPerSecond = sampleRate * channels * (bitsPerSample / 8);
      const durationSeconds = Math.max(1, fullPcm.length / bytesPerSecond);

      const payload: CachedTtsPayload = {
        audioDataUrl: `data:audio/wav;base64,${combinedWav.toString('base64')}`,
        durationSeconds,
        chunksCount: chunks.length,
        voiceName,
        modelUsed,
        sceneTimings,
      };

      if (ttsCache.size >= 20) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, payload);

      res.json(payload);
    } catch (error: unknown) {
      console.error('Voice synthesis error:', error);
      const message =
        error instanceof Error ? error.message : 'Failed to synthesize voice.';
      const status =
        message.includes('429') ||
        message.includes('too_many_requests') ||
        message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/youtube/metadata', async (req: Request, res: Response) => {
    try {
      const {
        title,
        bibleReference,
        moralLesson,
        narrationScript,
        language = 'English',
        durationSeconds = 135,
      } = req.body ?? {};

      if (!title || !narrationScript) {
        res.status(400).json({ error: 'Story title and script are required.' });
        return;
      }

      const mins = Math.floor(durationSeconds / 60);
      const secs = Math.round(durationSeconds % 60);
      const formattedDuration = `${String(mins).padStart(2, '0')}:${String(
        secs
      ).padStart(2, '0')}`;

      const prompt = `
Generate a complete, high-CTR, family-safe YouTube publishing package inspired by YouTube SEO best practices (youtube-agent-skill) for this Bible Kids animated story video:

Story Title: ${title}
Bible Reference: ${bibleReference || 'Holy Bible'}
Moral Lesson: ${moralLesson || 'Kindness and faith'}
Language: ${language}
Duration: ${formattedDuration}
Script Excerpt: ${narrationScript.slice(0, 1800)}

Requirements:
1. title: SEO-optimized, curiosity-sparking, family-friendly YouTube Title (max 75 chars, in ${language} or bilingual if Tamil).
2. description: Complete YouTube Description formatted cleanly for parents & Sunday school teachers including:
   - Warm Story Summary
   - Key Bible Lesson & Verse
   - Positive Call to Action (Subscribe, Like, Share with family)
   - Kid-friendly chapter markers / notes
3. keywords: EXACTLY 30 high-intent SEO keywords for Bible stories for kids.
4. hashtags: EXACTLY 15 relevant hashtags (each starting with #).
5. category: YouTube category (e.g. "Education" or "Film & Animation").
6. targetAudience: Clear audience note (e.g. "Children ages 4-10, Christian families, Sunday School classrooms (Made for Kids / COPPA compliant)").
7. estimatedDuration: "${formattedDuration}"
8. thumbnailPrompt: Detailed AI image generation prompt for a vibrant, high-CTR 16:9 YouTube thumbnail (bright expressive characters, warm golden lighting, clear focal composition, no cluttered text).
9. tags: 18 concise YouTube video tags.
10. publishingNotes: Practical COPPA / Made-for-Kids, end-screen, and Sunday morning posting guidance.
      `.trim();

      let parsed: any;
      try {
        const rawText = await generateWithAi(
          prompt,
          'You are a YouTube Kids & Family Content SEO Strategist. Return clean valid JSON matching the exact schema.'
        );
        parsed = JSON.parse(rawText.trim());
      } catch (aiErr) {
        console.warn('AI generation unavailable for metadata, using offline fallback:', aiErr);
        parsed = getOfflineFallbackMetadata(title, language, formattedDuration);
      }
      res.json(parsed);
    } catch (error: unknown) {
      console.error('YouTube metadata error:', error);
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate YouTube metadata.';
      res.status(500).json({ error: message });
    }
  });

  interface UploadSession {
    uploadUrl: string;
    channelTitle: string;
    channelHandle: string;
    mimeType: string;
    expiresAt: number;
  }

  const uploadSessions = new Map<string, UploadSession>();

  function mapYouTubeCategoryId(category: string): string {
    const lower = (category || '').toLowerCase();
    if (lower.includes('film') || lower.includes('animation')) return '1';
    if (lower.includes('music')) return '10';
    if (lower.includes('people') || lower.includes('blog')) return '22';
    if (lower.includes('entertainment')) return '24';
    return '27'; // Education
  }

  function sanitizeYouTubeTags(rawTags: string[]): string[] {
    const clean: string[] = [];
    let totalLen = 0;
    for (const raw of rawTags) {
      const t = String(raw || '')
        .replace(/^#+/, '')
        .replace(/[<>]/g, '')
        .trim();
      if (!t || clean.includes(t)) continue;
      if (totalLen + t.length + 2 > 450) break;
      clean.push(t);
      totalLen += t.length + 2;
    }
    return clean;
  }

  function toScheduledUtcIso(
    dateStr: string,
    timeStr: string,
    timezone: string
  ): string {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hour, minute] = timeStr.split(':').map(Number);
    if (!year || !month || !day) {
      return new Date(Date.now() + 3_600_000).toISOString();
    }
    const localGuess = new Date(
      Date.UTC(year, month - 1, day, hour || 0, minute || 0, 0)
    );
    try {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      const parts = Object.fromEntries(
        fmt.formatToParts(localGuess).map((p) => [p.type, p.value])
      );
      const tzRenderedUtc = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour === '24' ? '0' : parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );
      const offsetMs = tzRenderedUtc - localGuess.getTime();
      const target = new Date(localGuess.getTime() - offsetMs);
      return target.toISOString();
    } catch {
      return localGuess.toISOString();
    }
  }

  app.post('/api/youtube/upload/init', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          error: 'Missing Google OAuth Bearer token. Please sign in with Google first.',
        });
        return;
      }
      const accessToken = authHeader.slice(7).trim();

      const {
        title,
        description,
        tags = [],
        hashtags = [],
        category = 'Education',
        language = 'English',
        scheduledDate,
        scheduledTime,
        timezone = 'UTC',
        privacyMode = 'scheduled',
        contentLength,
        mimeType = 'video/mp4',
      } = req.body ?? {};

      if (!title || !description || !contentLength) {
        res.status(400).json({
          error: 'Video title, description, and contentLength are required.',
        });
        return;
      }

      // 1. Verify connected YouTube channel via Bearer token
      const chRes = await fetch(
        'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      const chJson = (await chRes.json().catch(() => ({}))) as {
        items?: Array<{
          id?: string;
          snippet?: { title?: string; customUrl?: string };
        }>;
        error?: { message?: string };
      };
      if (!chRes.ok) {
        res.status(chRes.status).json({
          error:
            chJson.error?.message ||
            'Failed to verify your YouTube channel permissions.',
        });
        return;
      }

      const channel = chJson.items?.[0];
      if (!channel) {
        res.status(400).json({
          error:
            'No YouTube channel found on the signed-in Google account. Please select your @A-VerseForYou channel account.',
        });
        return;
      }

      const channelTitle = channel.snippet?.title || 'YouTube Channel';
      const channelHandle = channel.snippet?.customUrl || channel.id || '';

      // 2. Prepare YouTube Data API v3 snippet & status
      const hashtagBlock = Array.isArray(hashtags) && hashtags.length
        ? `\n\n${hashtags.slice(0, 15).join(' ')}`
        : '';
      const fullDescription = `${String(description).trim()}${hashtagBlock}`.slice(
        0,
        4950
      );

      const statusPayload: Record<string, unknown> = {
        selfDeclaredMadeForKids: true,
      };

      let scheduledIso = new Date().toISOString();
      if (privacyMode === 'scheduled' && scheduledDate && scheduledTime) {
        const targetUtc = toScheduledUtcIso(
          scheduledDate,
          scheduledTime,
          timezone
        );
        const targetMs = new Date(targetUtc).getTime();
        if (targetMs > Date.now() + 60_000) {
          statusPayload.privacyStatus = 'private';
          statusPayload.publishAt = targetUtc;
          scheduledIso = targetUtc;
        } else {
          statusPayload.privacyStatus = 'private';
        }
      } else if (
        privacyMode === 'public' ||
        privacyMode === 'unlisted' ||
        privacyMode === 'private'
      ) {
        statusPayload.privacyStatus = privacyMode;
      } else {
        statusPayload.privacyStatus = 'private';
      }

      const langCode = language === 'Tamil' ? 'ta' : 'en';
      const videoResource = {
        snippet: {
          title: String(title).trim().slice(0, 100),
          description: fullDescription,
          tags: sanitizeYouTubeTags(Array.isArray(tags) ? tags : []),
          categoryId: mapYouTubeCategoryId(category),
          defaultLanguage: langCode,
          defaultAudioLanguage: langCode,
        },
        status: statusPayload,
      };

      const initRes = await fetch(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Length': String(contentLength),
            'X-Upload-Content-Type': String(mimeType || 'video/mp4'),
          },
          body: JSON.stringify(videoResource),
        }
      );

      if (!initRes.ok) {
        const errData = (await initRes.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        res.status(initRes.status).json({
          error:
            errData.error?.message ||
            `YouTube upload initialization failed (HTTP ${initRes.status}).`,
        });
        return;
      }

      const uploadUrl = initRes.headers.get('location');
      if (
        !uploadUrl ||
        (!uploadUrl.startsWith('https://www.googleapis.com/') &&
          !uploadUrl.startsWith('https://upload.youtube.com/'))
      ) {
        res.status(502).json({
          error: 'YouTube API did not return a valid resumable upload URL.',
        });
        return;
      }

      // Clean expired sessions
      const now = Date.now();
      for (const [k, v] of uploadSessions.entries()) {
        if (v.expiresAt < now) uploadSessions.delete(k);
      }

      const uploadSessionId = crypto.randomUUID();
      uploadSessions.set(uploadSessionId, {
        uploadUrl,
        channelTitle,
        channelHandle,
        mimeType: String(mimeType || 'video/mp4'),
        expiresAt: now + 15 * 60_000,
      });

      res.json({
        uploadSessionId,
        channelTitle,
        channelHandle,
        scheduledIso,
      });
    } catch (error: unknown) {
      console.error('YouTube upload init error:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Failed to initialize YouTube upload.',
      });
    }
  });

  app.post(
    '/api/youtube/upload/binary',
    express.raw({ type: 'application/octet-stream', limit: '250mb' }),
    async (req: Request, res: Response) => {
      try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
          res.status(401).json({ error: 'Missing OAuth Bearer token.' });
          return;
        }
        const accessToken = authHeader.slice(7).trim();
        const sessionId = String(req.headers['x-upload-session-id'] || '');
        const session = uploadSessions.get(sessionId);
        if (!session || session.expiresAt < Date.now()) {
          uploadSessions.delete(sessionId);
          res.status(400).json({ error: 'Upload session expired or invalid.' });
          return;
        }
        uploadSessions.delete(sessionId);

        const videoBuffer = req.body as Buffer;
        if (!Buffer.isBuffer(videoBuffer) || videoBuffer.length === 0) {
          res.status(400).json({ error: 'Empty video binary payload.' });
          return;
        }

        const putRes = await fetch(session.uploadUrl, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': session.mimeType,
            'Content-Length': String(videoBuffer.length),
          },
          body: new Uint8Array(videoBuffer),
        });

        const uploaded = (await putRes.json().catch(() => ({}))) as {
          id?: string;
          status?: { privacyStatus?: string; publishAt?: string };
          error?: { message?: string };
        };

        if (!putRes.ok || !uploaded.id) {
          res.status(putRes.status || 502).json({
            error:
              uploaded.error?.message ||
              `YouTube video upload failed (HTTP ${putRes.status}).`,
          });
          return;
        }

        res.json({
          publishId: uploaded.id,
          videoId: uploaded.id,
          youtubeUrl: `https://www.youtube.com/watch?v=${uploaded.id}`,
          studioUrl: `https://studio.youtube.com/video/${uploaded.id}/edit`,
          channelTitle: session.channelTitle,
          channelHandle: session.channelHandle,
          publishedAt: new Date().toISOString(),
          scheduledIso:
            uploaded.status?.publishAt || new Date().toISOString(),
          status: uploaded.status?.publishAt ? 'Scheduled' : 'Uploaded',
        });
      } catch (error: unknown) {
        console.error('YouTube binary upload error:', error);
        res.status(500).json({
          error:
            error instanceof Error
              ? error.message
              : 'Failed to upload video to YouTube.',
        });
      }
    }
  );

  app.post('/api/youtube/publish', (req: Request, res: Response) => {
    const payload = req.body ?? {};
    const {
      title,
      description,
      tags,
      hashtags,
      category,
      thumbnailPrompt,
      scheduledDate,
      scheduledTime,
      timezone,
      videoUrl,
    } = payload;

    if (!title || !description || !scheduledDate || !scheduledTime) {
      res.status(400).json({
        error:
          'Title, description, scheduledDate, and scheduledTime are required.',
      });
      return;
    }

    const publishId = `yt_pkg_${Date.now().toString(36)}`;
    const scheduledIso = `${scheduledDate}T${scheduledTime}:00`;

    res.json({
      publishId,
      publishedAt: new Date().toISOString(),
      scheduledIso,
      status: 'Scheduled',
      payload: {
        title,
        description,
        tags: Array.isArray(tags) ? tags : [],
        hashtags: Array.isArray(hashtags) ? hashtags : [],
        category: category || 'Education',
        thumbnailPrompt: thumbnailPrompt || '',
        scheduledDate,
        scheduledTime,
        timezone: timezone || 'UTC',
        videoUrl: videoUrl || '',
      },
    });
  });

  interface FinalizeJob {
    tempDir: string;
    videoPath: string;
    audioPath: string;
    outputPath: string;
    expiresAt: number;
  }
  const finalizeJobs = new Map<string, FinalizeJob>();

  async function runFfmpegFinalize(
    inputVideoPath: string,
    inputAudioPath: string | null,
    outputMp4Path: string
  ): Promise<Buffer> {
    let canCopyVideo = false;
    try {
      const { stdout } = await execFileAsync(
        'ffprobe',
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=codec_name,pix_fmt',
          '-of',
          'json',
          inputVideoPath,
        ],
        { timeout: 15000 }
      );
      const parsed = JSON.parse(stdout || '{}') as {
        streams?: Array<{ codec_name?: string; pix_fmt?: string }>;
      };
      const vStream = parsed.streams?.[0];
      canCopyVideo =
        vStream?.codec_name === 'h264' && vStream?.pix_fmt === 'yuv420p';
    } catch {
      canCopyVideo = false;
    }

    const videoArgs = canCopyVideo
      ? ['-c:v', 'copy']
      : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p'];

    const ffmpegArgs = inputAudioPath
      ? [
          '-y',
          '-i',
          inputVideoPath,
          '-i',
          inputAudioPath,
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          ...videoArgs,
          '-c:a',
          'aac',
          '-profile:a',
          'aac_low',
          '-b:a',
          '160k',
          '-ar',
          '48000',
          '-ac',
          '2',
          '-movflags',
          '+faststart',
          '-shortest',
          outputMp4Path,
        ]
      : [
          '-y',
          '-i',
          inputVideoPath,
          '-map',
          '0:v:0',
          '-an',
          ...videoArgs,
          '-movflags',
          '+faststart',
          outputMp4Path,
        ];

    await execFileAsync('ffmpeg', ffmpegArgs, {
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024,
    });

    const finalMp4 = await fs.promises.readFile(outputMp4Path);
    if (finalMp4.length < 1024) {
      throw new Error('FFmpeg produced an empty MP4 output.');
    }
    return finalMp4;
  }

  app.post('/api/video/finalize-mp4/init', async (req: Request, res: Response) => {
    try {
      const now = Date.now();
      for (const [id, job] of finalizeJobs.entries()) {
        if (job.expiresAt < now) {
          finalizeJobs.delete(id);
          void fs.promises.rm(job.tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }

      const videoExt = req.body?.videoExt === 'webm' ? 'webm' : 'mp4';
      const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bkvc-mux-'));
      const jobId = crypto.randomUUID();
      finalizeJobs.set(jobId, {
        tempDir,
        videoPath: path.join(tempDir, `input.${videoExt}`),
        audioPath: path.join(tempDir, 'audio.wav'),
        outputPath: path.join(tempDir, 'output.mp4'),
        expiresAt: now + 15 * 60_000,
      });

      res.json({ jobId });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/video/finalize-mp4/chunk',
    express.raw({ type: 'application/octet-stream', limit: '16mb' }),
    async (req: Request, res: Response) => {
      try {
        const jobId = String(req.headers['x-job-id'] || '');
        const part = req.headers['x-part'] === 'audio' ? 'audio' : 'video';
        const job = finalizeJobs.get(jobId);
        if (!job) {
          res.status(404).json({ error: 'Finalize job not found or expired.' });
          return;
        }
        const chunk = req.body as Buffer;
        if (!Buffer.isBuffer(chunk) || chunk.length === 0) {
          res.status(400).json({ error: 'Empty chunk payload.' });
          return;
        }
        const targetPath = part === 'audio' ? job.audioPath : job.videoPath;
        await fs.promises.appendFile(targetPath, chunk);
        res.json({ ok: true, bytes: chunk.length });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(500).json({ error: msg });
      }
    }
  );

  app.post('/api/video/finalize-mp4/complete', async (req: Request, res: Response) => {
    const jobId = String(req.body?.jobId || '');
    const stripAudio = Boolean(req.body?.stripAudio);
    const job = finalizeJobs.get(jobId);
    if (!job) {
      res.status(404).json({ error: 'Finalize job not found or expired.' });
      return;
    }
    finalizeJobs.delete(jobId);

    try {
      const hasAudio = !stripAudio && fs.existsSync(job.audioPath);
      const finalMp4 = await runFfmpegFinalize(
        job.videoPath,
        hasAudio ? job.audioPath : null,
        job.outputPath
      );
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', String(finalMp4.length));
      res.send(finalMp4);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const missingBinary = msg.includes('ENOENT');
      console.warn('Server MP4 finalization skipped:', msg);
      res.status(missingBinary ? 501 : 500).json({
        error: missingBinary ? 'ffmpeg unavailable' : msg,
      });
    } finally {
      await fs.promises.rm(job.tempDir, { recursive: true, force: true }).catch(() => {});
    }
  });

  app.post(
    '/api/video/finalize-mp4',
    express.raw({ type: 'application/octet-stream', limit: '250mb' }),
    async (req: Request, res: Response) => {
      let tempDir: string | null = null;
      try {
        const body = req.body as Buffer;
        if (!Buffer.isBuffer(body) || body.length < 256) {
          res.status(400).json({ error: 'Invalid binary payload.' });
          return;
        }

        const videoLen = body.readUInt32LE(0);
        if (videoLen < 128 || 4 + videoLen + 44 > body.length) {
          res.status(400).json({ error: 'Malformed video/audio frame header.' });
          return;
        }

        const videoExt = req.headers['x-video-ext'] === 'webm' ? 'webm' : 'mp4';
        const videoBytes = body.subarray(4, 4 + videoLen);
        const wavBytes = body.subarray(4 + videoLen);

        tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bkvc-mux-'));
        const inputVideoPath = path.join(tempDir, `input.${videoExt}`);
        const inputAudioPath = path.join(tempDir, 'audio.wav');
        const outputMp4Path = path.join(tempDir, 'output.mp4');

        await Promise.all([
          fs.promises.writeFile(inputVideoPath, videoBytes),
          fs.promises.writeFile(inputAudioPath, wavBytes),
        ]);

        const finalMp4 = await runFfmpegFinalize(
          inputVideoPath,
          inputAudioPath,
          outputMp4Path
        );

        res.setHeader('Content-Type', 'video/mp4');
        res.setHeader('Content-Length', String(finalMp4.length));
        res.send(finalMp4);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        const missingBinary = msg.includes('ENOENT');
        console.warn('Server MP4 finalization skipped:', msg);
        res.status(missingBinary ? 501 : 500).json({
          error: missingBinary ? 'ffmpeg unavailable' : msg,
        });
      } finally {
        if (tempDir) {
          await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {});
        }
      }
    }
  );

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bible Kids Video Creator server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
