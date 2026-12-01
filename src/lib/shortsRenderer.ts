import type { GeneratedStory, StoryScene, StoryLanguage, VoiceOption } from '../types/story';
import { generateBalancedSoundtrack, computeAmplitudeTimeline, encodeAudioBufferToWav } from './musicEngine';
import { preloadEnvironmentBackdrops, getBackdropImage, getPainterlyGrainPattern, drawPaintedFallbackBackdrop, drawAtmosphericParticles, drawTitleAndMoralOverlays, lerp, easeInOut } from './animationRenderer';

export const SHORTS_WIDTH = 1080;
export const SHORTS_HEIGHT = 1920;
const FPS = 24;

export const SHORTS_BIBLE_STORIES = [
  {
    id: 'jesus-storm-shorts',
    title: 'Jesus Calms the Storm',
    bibleReference: 'Mark 4:39',
    moralLesson: 'Jesus showed that faith is stronger than fear.',
    theme: 'Faith over Fear',
    scenes: [
      {
        sceneNumber: 1,
        duration: 8,
        audioText: 'Boy: "Jesus and His disciples were crossing a large lake." \n Girl: "The water was calm, and everyone felt safe."',
        videoPrompt: 'Cinematic animated Bible scene. Jesus wearing simple beige robes standing inside a wooden fishing boat. Several disciples rowing. Calm blue lake water. Warm morning sunlight. Birds flying. Camera: Slow forward push-in. Style: Pixar-quality animated movie, Jesus Movie style, vertical 9:16, no text.'
      },
      {
        sceneNumber: 2,
        duration: 8,
        audioText: 'Boy: "But suddenly dark clouds covered the sky." \n Girl: "A powerful storm began to shake the boat."',
        videoPrompt: 'Dramatic animated Bible scene. Dark storm clouds quickly forming above the lake. Strong winds, large waves hitting the wooden boat. Disciples struggling. Camera: Slow pan from dark clouds down toward the boat. Style: Animated Bible movie, Pixar quality, realistic water simulation, vertical 9:16, no text.'
      },
      {
        sceneNumber: 3,
        duration: 12,
        audioText: 'Boy: "The disciples became frightened." \n Girl: "They ran to Jesus and asked for help."',
        videoPrompt: 'Emotional animated Bible scene. Inside the rocking boat. Disciples looking worried while pointing at the storm. Jesus sitting calmly. Camera: Handheld style cinematic movement, medium close-up. Style: The Jesus Movie animation, Pixar quality, family friendly, vertical 9:16.'
      },
      {
        sceneNumber: 4,
        duration: 10,
        audioText: 'Boy: "Jesus stood up and looked at the storm." \n Girl: "He said, Peace, be still."',
        videoPrompt: 'Powerful animated Bible scene. Jesus standing in the center of the boat. One hand raised toward stormy sky. Golden divine light shining around Jesus. Camera: Low-angle hero shot, slow zoom toward Jesus. Style: Cinematic animated Bible movie, Pixar quality, vertical 9:16, no text.'
      },
      {
        sceneNumber: 5,
        duration: 10,
        audioText: 'Boy: "Immediately, the wind stopped." \n Girl: "Jesus showed that faith is stronger than fear."',
        videoPrompt: 'Peaceful animated Bible scene. Storm clouds disappearing. Golden sunset over a calm lake. Disciples smiling around Jesus. Camera: Slow cinematic aerial pull-back. Style: Animated Bible movie, Pixar quality, inspiring ending, vertical 9:16, no text.'
      }
    ],
  },
  {
    id: 'david-goliath-shorts',
    title: 'David and the Giant Challenge',
    bibleReference: '1 Samuel 17',
    moralLesson: 'With courage and faith in God, even the biggest problems can be overcome!',
    theme: 'Courage and Faith',
    scenes: [
      {
        sceneNumber: 1,
        duration: 8,
        audioText: 'Boy: "Young David took care of sheep on the green hills." \n Girl: "He trusted God in everything he did."',
        videoPrompt: 'Vertical 9:16 portrait concept art of young shepherd boy David tending white sheep on rolling green Bethlehem hills under warm morning sunbeams. Style: Pixar quality animated movie, vertical 9:16, no text.'
      },
      {
        sceneNumber: 2,
        duration: 10,
        audioText: 'Boy: "Then a giant named Goliath came and challenged everyone." \n Girl: "Everyone was scared, but David stayed brave."',
        videoPrompt: 'Vertical 9:16 portrait concept art of tall armored giant Goliath in the valley, looking powerful and loud, with fearful camp behind. Style: Pixar quality animated movie, vertical 9:16, no text.'
      },
      {
        sceneNumber: 3,
        duration: 10,
        audioText: 'Boy: "David went down to the brook and picked smooth stones." \n Girl: "He used his sling with steady faith and trust!"',
        videoPrompt: 'Vertical 9:16 portrait concept art of David by a clear flowing brook selecting smooth stones and preparing his shepherd sling. Style: Pixar quality animated movie, vertical 9:16, no text.'
      },
      {
        sceneNumber: 4,
        duration: 10,
        audioText: 'Boy: "With God help, David won the day!" \n Girl: "Remember kids, never give up when you face big giants!"',
        videoPrompt: 'Vertical 9:16 portrait concept art of joyful celebration on the hilltop with golden light and sparkling air. Style: Pixar quality animated movie, vertical 9:16, no text.'
      },
    ],
  },
];

export async function createShortsStoryRecord(language: StoryLanguage = 'English'): Promise<GeneratedStory> {
  let parsed: any = null;
  try {
    const res = await fetch('/api/shorts/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    });
    if (res.ok) {
      parsed = await res.json();
    }
  } catch {
    // Fallback to offline template
  }

  if (!parsed || !Array.isArray(parsed.scenes)) {
    const template = SHORTS_BIBLE_STORIES[Math.floor(Math.random() * SHORTS_BIBLE_STORIES.length)];
    parsed = template;
  }

  const scenes: StoryScene[] = (parsed.scenes || []).map((s: any, idx: number) => {
    const audioText = s.audioText || s.narration || '';
    const videoPrompt = s.videoPrompt || s.imagePrompt || '';
    return {
      sceneNumber: s.sceneNumber || idx + 1,
      title: `Scene ${s.sceneNumber || idx + 1}`,
      narration: audioText,
      narrationSegment: audioText,
      imagePrompt: videoPrompt,
      visualDescription: videoPrompt,
      subtitleCaption: audioText.replace(/^(Boy|Girl):/g, '').trim(),
      duration: s.duration || 10,
      environment: idx % 2 === 0 ? 'hilltop' : 'waterfront',
      timeOfDay: 'golden_hour',
      weatherEffect: 'sunbeams',
      cameraMove: 'zoom_in',
      transitionIn: 'cross_dissolve',
      characters: [],
    };
  });

  const totalDuration = scenes.reduce((sum, s) => sum + (s.duration || 10), 0);

  return {
    id: `shorts-${Date.now()}`,
    title: parsed.title || 'Bible YouTube Short',
    storyTitle: parsed.title || 'Bible YouTube Short',
    storyCategory: 'YouTube Shorts Bible Story (9:16 Portrait)',
    bibleReference: parsed.bibleReference || 'Scripture',
    moralLesson: parsed.moralLesson || 'Trust in God always.',
    narrationScript: scenes.map((s) => s.narration).join(' '),
    language,
    voiceOption: 'Cute Narrator',
    videoMode: 'image_slideshow',
    createdAt: new Date().toISOString(),
    estimatedDurationSec: totalDuration,
    musicProfile: {
      key: 'G_major',
      tempoBpm: 90,
      mood: 'joyful_adventure',
    },
    scenes,
  };
}

export function renderShortsScenePlate(scene: StoryScene): HTMLCanvasElement {
  const plate = document.createElement('canvas');
  plate.width = SHORTS_WIDTH;
  plate.height = SHORTS_HEIGHT;
  const ctx = plate.getContext('2d');
  if (!ctx) return plate;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const lighting = {
    skyTop: '#1E3A8A',
    skyBottom: '#93C5FD',
    gradeColor: 'rgba(254, 240, 138, 0.15)',
    gradeBlend: 'soft-light' as GlobalCompositeOperation,
    rimLight: 'rgba(255, 255, 240, 0.4)',
    shadowTint: 'rgba(15, 23, 42, 0.2)',
    sunCore: '#FFFBEB',
    sunGlow: 'rgba(253, 224, 71, 0.35)',
    characterTint: 'rgba(255, 255, 255, 0.05)',
  };

  const backdropImg = getBackdropImage(scene.environment);
  if (backdropImg) {
    const imgRatio = backdropImg.naturalWidth / backdropImg.naturalHeight;
    const targetRatio = SHORTS_WIDTH / SHORTS_HEIGHT;
    let drawW = SHORTS_WIDTH * 1.2;
    let drawH = SHORTS_HEIGHT * 1.2;
    if (imgRatio > targetRatio) {
      drawW = drawH * imgRatio;
    } else {
      drawH = drawW / imgRatio;
    }
    const dx = (SHORTS_WIDTH - drawW) / 2;
    const dy = (SHORTS_HEIGHT - drawH) / 2;
    ctx.drawImage(backdropImg, dx, dy, drawW, drawH);
  } else {
    ctx.save();
    ctx.scale(SHORTS_WIDTH / 1280, SHORTS_HEIGHT / 720);
    drawPaintedFallbackBackdrop(ctx, scene, lighting, scene.sceneNumber * 2);
    ctx.restore();
  }

  // Dark vignette gradient for vertical phone readability
  const vig = ctx.createRadialGradient(
    SHORTS_WIDTH / 2,
    SHORTS_HEIGHT / 2,
    SHORTS_WIDTH * 0.3,
    SHORTS_WIDTH / 2,
    SHORTS_HEIGHT / 2,
    SHORTS_WIDTH * 0.8
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(15, 23, 42, 0.6)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SHORTS_WIDTH, SHORTS_HEIGHT);

  ctx.save();
  ctx.scale(SHORTS_WIDTH / 1280, SHORTS_HEIGHT / 720);
  drawAtmosphericParticles(ctx, scene, lighting, scene.sceneNumber * 1.5);
  ctx.restore();

  return plate;
}

export function renderShortsFrame(
  ctx: CanvasRenderingContext2D,
  story: GeneratedStory,
  plates: HTMLCanvasElement[],
  timeSec: number,
  totalDurationSec: number
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, SHORTS_WIDTH, SHORTS_HEIGHT);

  let elapsed = 0;
  let activeIdx = 0;
  let activePlate = plates[0];
  let sceneProgress = 0;

  for (let i = 0; i < story.scenes.length; i++) {
    const s = story.scenes[i];
    const dur = s.duration || 10;
    if (timeSec < elapsed + dur || i === story.scenes.length - 1) {
      activeIdx = i;
      activePlate = plates[Math.min(plates.length - 1, i)];
      sceneProgress = Math.max(0, Math.min(1, (timeSec - elapsed) / dur));
      break;
    }
    elapsed += dur;
  }

  if (activePlate) {
    const eased = easeInOut(sceneProgress);
    const scale = lerp(1.0, 1.08, eased);
    ctx.save();
    ctx.translate(SHORTS_WIDTH / 2, SHORTS_HEIGHT / 2);
    ctx.scale(scale, scale);
    ctx.translate(-SHORTS_WIDTH / 2, -SHORTS_HEIGHT / 2);
    ctx.drawImage(activePlate, 0, 0, SHORTS_WIDTH, SHORTS_HEIGHT);
    ctx.restore();
  }

  // Shorts Header & Title Overlay (First 3s)
  if (timeSec < 3.0) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(SHORTS_WIDTH * 0.08, SHORTS_HEIGHT * 0.12, SHORTS_WIDTH * 0.84, 180, 24);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.font = '700 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚡ BIBLE SHORTS (9:16)', SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.12 + 65);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.fillText(story.title, SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.12 + 125, SHORTS_WIDTH * 0.76);
    ctx.restore();
  }

  // Subtitle Caption Overlay at bottom (Vertical Shorts safe zone)
  const activeScene = story.scenes[activeIdx];
  if (activeScene && activeScene.subtitleCaption) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(SHORTS_WIDTH * 0.08, SHORTS_HEIGHT * 0.76, SHORTS_WIDTH * 0.84, 180, 20);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(activeScene.subtitleCaption, SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.76 + 90, SHORTS_WIDTH * 0.74);
    ctx.restore();
  }

  // Ending Moral Lesson (Last 3s)
  if (timeSec > totalDurationSec - 3.0) {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(SHORTS_WIDTH * 0.08, SHORTS_HEIGHT * 0.3, SHORTS_WIDTH * 0.84, 360, 24);
    ctx.fill();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✨ POSITIVE LESSON ✨', SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.3 + 70);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px system-ui, sans-serif';
    ctx.fillText(story.moralLesson, SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.3 + 180, SHORTS_WIDTH * 0.74);
    ctx.fillStyle = '#FDE68A';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText(story.bibleReference, SHORTS_WIDTH / 2, SHORTS_HEIGHT * 0.3 + 280);
    ctx.restore();
  }
}

export async function renderShortsVideo(
  story: GeneratedStory,
  mixedAudio: AudioBuffer,
  speechTimeline: Float32Array,
  totalDurationSec: number,
  onProgress: (pct: number) => void
): Promise<{ blob: Blob; mimeType: string }> {
  await preloadEnvironmentBackdrops(story.scenes);
  const plates = story.scenes.map((s) => renderShortsScenePlate(s));

  const canvas = document.createElement('canvas');
  canvas.width = SHORTS_WIDTH;
  canvas.height = SHORTS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const totalFrames = Math.ceil(totalDurationSec * FPS);
  const chunks: BlobPart[] = [];

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') await audioCtx.resume();
  const dest = audioCtx.createMediaStreamDestination();
  const src = audioCtx.createBufferSource();
  src.buffer = mixedAudio;
  src.connect(dest);

  const canvasStream = canvas.captureStream(FPS);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: mime,
    videoBitsPerSecond: 4_500_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setInterval> | null = null;
    const startWall = performance.now();

    const cleanup = async () => {
      if (timer) clearInterval(timer);
      await audioCtx.close().catch(() => {});
    };

    recorder.onstop = async () => {
      await cleanup();
      onProgress(100);
      const webmBlob = new Blob(chunks, { type: 'video/webm' });
      resolve({ blob: webmBlob, mimeType: 'video/webm' });
    };

    recorder.onerror = async (err) => {
      await cleanup();
      reject(err);
    };

    recorder.start(500);
    src.start(0);

    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      if (elapsed >= totalDurationSec) {
        if (recorder.state === 'recording') recorder.stop();
        return;
      }
      renderShortsFrame(ctx, story, plates, elapsed, totalDurationSec);
      onProgress(Math.min(98, Math.round((elapsed / totalDurationSec) * 100)));
    };

    timer = setInterval(step, Math.round(1000 / FPS));
  });
}
