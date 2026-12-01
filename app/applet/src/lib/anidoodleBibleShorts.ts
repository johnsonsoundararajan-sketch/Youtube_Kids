import type { GeneratedStory } from '@/src/types/story';
import { renderAnimatedVideo } from '@/src/lib/animationRenderer';
import { generateBalancedSoundtrack, computeAmplitudeTimeline } from '@/src/lib/musicEngine';

export const DAVID_AND_GOLIATH_STORY: GeneratedStory = {
  id: 'david-and-goliath-shorts-poc',
  title: 'David and Goliath: The Courageous Shepherd',
  bibleReference: '1 Samuel 17',
  moralLesson: 'Courage helps us stand up for what is right even when facing overwhelming challenges.',
  narrationScript:
    'Young David faithfully tended his father sheep on the quiet hills of Bethlehem, trusting in God for strength. ' +
    'Suddenly, the giant champion Goliath challenged the armies of Israel with a booming voice that filled the valley. ' +
    'With steady faith, David stepped forward, picked up smooth stones from the brook, and loaded his shepherd sling. ' +
    'With a courageous throw, David secured victory for his people, proving that faith overcomes any giant obstacle.',
  language: 'English',
  voiceOption: 'Cute Narrator',
  videoMode: 'animated',
  musicProfile: {
    key: 'G_major',
    tempoBpm: 84,
    mood: 'joyful_adventure',
  },
  createdAt: new Date().toISOString(),
  estimatedDurationSec: 45,
  scenes: [
    {
      sceneNumber: 1,
      title: 'David Tending Sheep',
      narration: 'Young David faithfully tended his father sheep on the quiet hills of Bethlehem, trusting in God for strength.',
      narrationSegment: 'Young David faithfully tended his father sheep on the quiet hills of Bethlehem, trusting in God for strength.',
      imagePrompt: 'Young shepherd David walking peacefully across green Bethlehem hillsides tending his sheep under morning sun.',
      duration: 11,
      startTimeSec: 0,
      endTimeSec: 11,
      subtitleCaption: 'David tending sheep on the quiet hills of Bethlehem.',
      environment: 'hilltop',
      timeOfDay: 'morning',
      weatherEffect: 'sunbeams',
      cameraMove: 'pan_right',
      transitionIn: 'iris_open',
      scenicFocus: 'shepherd_hills',
      characters: [
        {
          name: 'David',
          kind: 'shepherd',
          action: 'walking',
          mood: 'gentle',
          primaryColor: '#2563EB',
          startX: 0.2,
          endX: 0.6,
        },
        {
          name: 'Lamb',
          kind: 'lamb',
          action: 'listening',
          mood: 'gentle',
          primaryColor: '#FEF3C7',
          startX: 0.7,
          endX: 0.75,
        },
      ],
    },
    {
      sceneNumber: 2,
      title: 'Goliath Challenges Israel',
      narration: 'Suddenly, the giant champion Goliath challenged the armies of Israel with a booming voice that filled the valley.',
      narrationSegment: 'Suddenly, the giant champion Goliath challenged the armies of Israel with a booming voice that filled the valley.',
      imagePrompt: 'Tall armored giant Goliath standing in the valley challenging the fearful Israelite camp.',
      duration: 12,
      startTimeSec: 11,
      endTimeSec: 23,
      subtitleCaption: 'Goliath challenges the armies of Israel.',
      environment: 'desert_oasis',
      timeOfDay: 'noon',
      weatherEffect: 'sparkles',
      cameraMove: 'zoom_in',
      transitionIn: 'wipe_horizon',
      scenicFocus: 'mountain_sunrise',
      characters: [
        {
          name: 'Goliath',
          kind: 'shepherd',
          action: 'celebrating',
          mood: 'brave',
          primaryColor: '#991B1B',
          startX: 0.65,
          endX: 0.65,
        },
        {
          name: 'Israelite',
          kind: 'boy',
          action: 'listening',
          mood: 'amazed',
          primaryColor: '#1E3A8A',
          startX: 0.25,
          endX: 0.3,
        },
      ],
    },
    {
      sceneNumber: 3,
      title: 'David Prepares the Sling',
      narration: 'With steady faith, David stepped forward, picked up smooth stones from the brook, and loaded his shepherd sling.',
      narrationSegment: 'With steady faith, David stepped forward, picked up smooth stones from the brook, and loaded his shepherd sling.',
      imagePrompt: 'David bending down by the brook to select smooth stones and loading his sling with courageous focus.',
      duration: 12,
      startTimeSec: 23,
      endTimeSec: 35,
      subtitleCaption: 'David prepares his sling by the brook.',
      environment: 'waterfront',
      timeOfDay: 'golden_hour',
      weatherEffect: 'ripples',
      cameraMove: 'dolly_follow',
      transitionIn: 'cross_dissolve',
      scenicFocus: 'stone_bridge',
      characters: [
        {
          name: 'David',
          kind: 'shepherd',
          action: 'praying',
          mood: 'brave',
          primaryColor: '#2563EB',
          startX: 0.3,
          endX: 0.5,
        },
      ],
    },
    {
      sceneNumber: 4,
      title: 'Victory',
      narration: 'With a courageous throw, David secured victory for his people, proving that faith overcomes any giant obstacle.',
      narrationSegment: 'With a courageous throw, David secured victory for his people, proving that faith overcomes any giant obstacle.',
      imagePrompt: 'Victorious celebration scene on the hilltop as peace is restored.',
      duration: 10,
      startTimeSec: 35,
      endTimeSec: 45,
      subtitleCaption: 'Victory through faith and courage.',
      environment: 'hilltop',
      timeOfDay: 'golden_hour',
      weatherEffect: 'sunbeams',
      cameraMove: 'zoom_out',
      transitionIn: 'sunburst',
      scenicFocus: 'mountain_sunrise',
      characters: [
        {
          name: 'David',
          kind: 'shepherd',
          action: 'celebrating',
          mood: 'joyful',
          primaryColor: '#2563EB',
          startX: 0.5,
          endX: 0.5,
        },
      ],
    },
  ],
};

export async function runDavidAndGoliathShortsPoC(
  onProgress: (pct: number, message: string) => void
): Promise<{ blob: Blob; mimeType: string; durationSec: number }> {
  onProgress(10, 'Synthesizing David and Goliath narration...');

  let narrationBuffer: AudioBuffer;
  try {
    const ttsRes = await fetch('/api/voice/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: DAVID_AND_GOLIATH_STORY.narrationScript,
        voice: DAVID_AND_GOLIATH_STORY.voiceOption,
        language: DAVID_AND_GOLIATH_STORY.language,
      }),
    });
    if (!ttsRes.ok) throw new Error('TTS synthesis failed.');
    const ttsJson = await ttsRes.json();
    const audioDataUrl = ttsJson.audioDataUrl as string;

    const res = await fetch(audioDataUrl);
    const blob = await res.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    narrationBuffer = await ctx.decodeAudioData(arrayBuffer);
    await ctx.close();
  } catch (err) {
    console.warn('TTS fetch failed, generating fallback audio buffer:', err);
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    narrationBuffer = ctx.createBuffer(1, ctx.sampleRate * 42, ctx.sampleRate);
    await ctx.close();
  }

  onProgress(35, 'Composing balanced soundtrack and music...');
  const soundtrack = await generateBalancedSoundtrack(narrationBuffer, DAVID_AND_GOLIATH_STORY.musicProfile);
  const speechTimeline = computeAmplitudeTimeline(
    narrationBuffer,
    24,
    soundtrack.introOffsetSec,
    soundtrack.totalDurationSec
  );

  onProgress(55, 'Rendering animated Bible Short (David & Goliath)...');
  const result = await renderAnimatedVideo(
    DAVID_AND_GOLIATH_STORY,
    soundtrack.mixedBuffer,
    speechTimeline,
    soundtrack.totalDurationSec,
    (pct: number) => {
      onProgress(55 + Math.round(pct * 0.42), `Rendering video: ${pct}%`);
    }
  );

  onProgress(100, 'David and Goliath Short PoC render completed successfully!');
  return {
    blob: result.blob,
    mimeType: result.mimeType,
    durationSec: soundtrack.totalDurationSec,
  };
}
