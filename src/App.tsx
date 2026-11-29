import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Moon, Sun, Languages, LogOut, ShieldCheck } from 'lucide-react';
import { HeaderBar } from './components/HeaderBar';
import { VideoStage } from './components/VideoStage';
import {
  SceneImageUploadStudio,
  type UploadedSceneImageItem,
} from './components/SceneImageUploadStudio';
import { ApprovalModal } from './components/ApprovalModal';
import { ScriptAndHistory } from './components/ScriptAndHistory';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import {
  fetchConnectedYouTubeChannel,
  googleSignIn,
  initAuth,
  logout,
  TARGET_CHANNEL_HANDLE,
  TARGET_CHANNEL_URL,
} from './lib/youtubeAuth';
import { UI_COPY } from './lib/i18n';
import {
  cacheProjectMedia,
  deleteCachedProjectMedia,
  loadCachedProjectMedia,
  loadProjectHistory,
  loadStoryGenerationHistory,
  loadSettings,
  saveProjectHistory,
  saveStoryGenerationHistory,
  saveSettings,
} from './lib/storage';
import {
  computeAmplitudeTimeline,
  createSilentNarrationTrack,
  decodeAudioDataUrl,
  generateBalancedSoundtrack,
} from './lib/musicEngine';
import { renderAnimatedVideo } from './lib/animationRenderer';
import { renderUploadedImagesSlideshowVideo } from './lib/imageStoryRenderer';
import {
  createFallbackAnimationPlan,
  normalizeAnimationPlans,
} from './lib/scenePlanning';
import type {
  GeneratedStory,
  PublishResult,
  SceneAudioTiming,
  StoryGenerationHistoryEntry,
  StoryLanguage,
  StoryProjectRecord,
  StoryVideoMode,
  UILocale,
  VideoStatus,
  VoiceOption,
  YouTubeChannelInfo,
  YouTubeMetadata,
} from './types/story';

const VOICE_OPTIONS: VoiceOption[] = [
  'Cute Narrator',
  'Girl Character',
  'Boy Character',
  'Animal Character',
];

function ensureUniqueSceneImagePrompts(
  scenes: GeneratedStory['scenes']
): GeneratedStory['scenes'] {
  const prompts = scenes.map(
    (scene) => scene.imagePrompt || scene.visualDescription || scene.narration
  );
  const promptKeys = prompts.map((prompt) =>
    prompt
      .normalize('NFKC')
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '')
  );
  if (new Set(promptKeys).size === promptKeys.length) return scenes;

  return scenes.map((scene, index) => {
    const narration = scene.narration || scene.narrationSegment;
    const prompt = `${prompts[index]} Scene ${scene.sceneNumber}: ${scene.title}. Illustrate this exact moment from the story: ${narration}`;
    return {
      ...scene,
      imagePrompt: prompt,
      visualDescription: prompt,
    };
  });
}

export default function App() {
  const initialSettings = loadSettings();
  const [darkMode, setDarkMode] = useState<boolean>(initialSettings.darkMode);
  const [uiLocale, setUiLocale] = useState<UILocale>(initialSettings.uiLocale);
  const [storyLanguage, setStoryLanguage] = useState<StoryLanguage>('English');
  const [voiceOption, setVoiceOption] = useState<VoiceOption>('Cute Narrator');
  const [themeTopic, setThemeTopic] = useState<string>('');
  const [activeSection, setActiveSection] = useState<
    'studio' | 'script' | 'history'
  >('studio');

  const [story, setStory] = useState<GeneratedStory | null>(null);
  const [activeGenerationMode, setActiveGenerationMode] =
    useState<StoryVideoMode | null>(null);
  const [status, setStatus] = useState<VideoStatus>('Idle');
  const [stageLabel, setStageLabel] = useState<string>('');
  const [progress, setProgress] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMimeType, setVideoMimeType] = useState<string>('video/mp4');
  const [narrationUrl, setNarrationUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [mixedAudioBuffer, setMixedAudioBuffer] = useState<AudioBuffer | null>(null);

  const [history, setHistory] = useState<StoryProjectRecord[]>(() =>
    loadProjectHistory()
  );
  const [storyGenerationHistory, setStoryGenerationHistory] = useState<
    StoryGenerationHistoryEntry[]
  >(() => loadStoryGenerationHistory());
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [isApprovalOpen, setIsApprovalOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // YouTube OAuth state (token kept strictly in memory)
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [connectedChannel, setConnectedChannel] =
    useState<YouTubeChannelInfo | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [uploadedSceneImages, setUploadedSceneImages] = useState<
    Record<number, UploadedSceneImageItem>
  >({});

  const narrationDataUrlRef = useRef<string | null>(null);
  const sceneTimingsRef = useRef<SceneAudioTiming[] | null>(null);
  const uploadedImagesRef = useRef<Record<number, UploadedSceneImageItem>>({});
  const preparedAudioRef = useRef<{
    storyId: string;
    language: StoryLanguage;
    voiceOption: VoiceOption;
    syncedStory: GeneratedStory;
    narrationBlob: Blob;
    musicOnlyBlob: Blob;
    mixedBuffer: AudioBuffer;
    speechTimeline: Float32Array;
    totalDurationSec: number;
  } | null>(null);
  const urlsRef = useRef<{
    video: string | null;
    narration: string | null;
    music: string | null;
  }>({ video: null, narration: null, music: null });

  const copy = UI_COPY[uiLocale];

  useEffect(() => {
    const unsubscribe = initAuth(
      async (_user, token) => {
        setAccessToken(token);
        try {
          const ch = await fetchConnectedYouTubeChannel(token);
          setConnectedChannel(ch);
        } catch {
          // Handled on explicit upload or sign-in
        }
      },
      () => {
        setAccessToken(null);
        setConnectedChannel(null);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveSettings({ darkMode, uiLocale });
  }, [darkMode, uiLocale]);

  useEffect(() => {
    return () => {
      if (urlsRef.current.video) URL.revokeObjectURL(urlsRef.current.video);
      if (urlsRef.current.narration) URL.revokeObjectURL(urlsRef.current.narration);
      if (urlsRef.current.music) URL.revokeObjectURL(urlsRef.current.music);
      Object.values(uploadedImagesRef.current).forEach((item) => {
        URL.revokeObjectURL(item.url);
      });
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  }, []);

  const replaceAllUploadedImages = useCallback(
    (next: Record<number, UploadedSceneImageItem>) => {
      const keptUrls = new Set(Object.values(next).map((item) => item.url));
      Object.values(uploadedImagesRef.current).forEach((item) => {
        if (!keptUrls.has(item.url)) {
          URL.revokeObjectURL(item.url);
        }
      });
      uploadedImagesRef.current = next;
      setUploadedSceneImages(next);
    },
    []
  );

  const setMediaObjectUrls = useCallback(
    (blobs: {
      videoBlob?: Blob;
      narrationBlob?: Blob;
      musicBlob?: Blob;
      mimeType?: string;
    }) => {
      if (urlsRef.current.video) URL.revokeObjectURL(urlsRef.current.video);
      if (urlsRef.current.narration) URL.revokeObjectURL(urlsRef.current.narration);
      if (urlsRef.current.music) URL.revokeObjectURL(urlsRef.current.music);

      const nextVideo = blobs.videoBlob
        ? URL.createObjectURL(blobs.videoBlob)
        : null;
      const nextNarration = blobs.narrationBlob
        ? URL.createObjectURL(blobs.narrationBlob)
        : null;
      const nextMusic = blobs.musicBlob
        ? URL.createObjectURL(blobs.musicBlob)
        : null;

      urlsRef.current = {
        video: nextVideo,
        narration: nextNarration,
        music: nextMusic,
      };
      setVideoUrl(nextVideo);
      setNarrationUrl(nextNarration);
      setMusicUrl(nextMusic);
      if (blobs.mimeType) setVideoMimeType(blobs.mimeType);
    },
    []
  );

  const clearVideoUrlOnly = useCallback(() => {
    if (urlsRef.current.video) {
      URL.revokeObjectURL(urlsRef.current.video);
      urlsRef.current = { ...urlsRef.current, video: null };
    }
    setVideoUrl(null);
  }, []);

  const persistUploadedImagesToCache = useCallback(
    async (
      projectId: string,
      images: Record<number, UploadedSceneImageItem>,
      overrideMedia?: {
        videoBlob?: Blob;
        narrationBlob?: Blob;
        musicBlob?: Blob;
      }
    ) => {
      const existing = await loadCachedProjectMedia(projectId);
      const uploadedSceneImages: Record<number, Blob> = {};
      const uploadedSceneImageNames: Record<number, string> = {};
      for (const [k, item] of Object.entries(images)) {
        const sceneNum = Number(k);
        uploadedSceneImages[sceneNum] = item.blob;
        uploadedSceneImageNames[sceneNum] = item.name;
      }
      await cacheProjectMedia(projectId, {
        videoBlob: overrideMedia?.videoBlob ?? existing?.videoBlob,
        narrationBlob: overrideMedia?.narrationBlob ?? existing?.narrationBlob,
        musicBlob: overrideMedia?.musicBlob ?? existing?.musicBlob,
        uploadedSceneImages,
        uploadedSceneImageNames,
      });
    },
    []
  );

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read cached audio blob.'));
      reader.readAsDataURL(blob);
    });

  const prepareStoryAudioAndSync = useCallback(
    async (
      targetStory: GeneratedStory,
      existingNarrationDataUrl?: string | null,
      musicOnlyFallback = false
    ) => {
      setErrorMessage(null);
      setStatus('Generating');

      let narrationBuffer: AudioBuffer;
      let narrationBlob: Blob;
      let measuredTimings: SceneAudioTiming[] | null = existingNarrationDataUrl
        ? sceneTimingsRef.current
        : null;

      if (musicOnlyFallback) {
        setStageLabel('Preparing music-only soundtrack for story scenes...');
        setProgress(35);
        let cursor = 0;
        measuredTimings = targetStory.scenes.map((scene) => {
          const dur = Math.max(4, scene.duration || 12);
          const start = cursor;
          const end = cursor + dur;
          cursor = end;
          return {
            sceneNumber: scene.sceneNumber,
            duration: dur,
            audioStartSec: Math.round(start * 1000) / 1000,
            audioEndSec: Math.round(end * 1000) / 1000,
          };
        });
        const silent = createSilentNarrationTrack(Math.max(18, cursor));
        narrationBuffer = silent.buffer;
        narrationBlob = silent.blob;
      } else {
        setStageLabel(
          `Recording ${targetStory.voiceOption} narration in ${targetStory.language}...`
        );
        setProgress(30);

        let narDataUrl = existingNarrationDataUrl || null;

        if (!narDataUrl) {
          const ttsRes = await fetch('/api/voice/synthesize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: targetStory.narrationScript,
              scenes: targetStory.scenes,
              voiceOption: targetStory.voiceOption,
              language: targetStory.language,
              isPreview: false,
            }),
          });
          const ttsJson = await ttsRes.json();
          if (!ttsRes.ok) {
            throw new Error(ttsJson.error || 'Voice synthesis failed.');
          }
          narDataUrl = ttsJson.audioDataUrl as string;
          if (Array.isArray(ttsJson.sceneTimings) && ttsJson.sceneTimings.length > 0) {
            measuredTimings = ttsJson.sceneTimings as SceneAudioTiming[];
          }
        }
        narrationDataUrlRef.current = narDataUrl;
        sceneTimingsRef.current = measuredTimings;

        setStatus('Processing');
        setStageLabel('Composing soft magical music & syncing scene timings...');
        setProgress(62);

        const decoded = await decodeAudioDataUrl(narDataUrl);
        narrationBuffer = decoded.buffer;
        narrationBlob = decoded.blob;
      }

      setStatus('Processing');
      setStageLabel('Composing soft magical music & syncing scene timings...');
      setProgress(68);

      const { mixedBuffer, musicOnlyBlob, totalDurationSec, introOffsetSec } =
        await generateBalancedSoundtrack(narrationBuffer, targetStory.musicProfile);

      // Lock every scene's exact duration, startTimeSec, and endTimeSec to the measured audio
      const syncedScenes = targetStory.scenes.map((scene, idx) => {
        const timing =
          measuredTimings?.find((t) => t.sceneNumber === scene.sceneNumber) ??
          measuredTimings?.[idx];
        const narrationText = scene.narration || scene.narrationSegment;
        const promptText = scene.imagePrompt || scene.visualDescription || narrationText;

        if (timing) {
          const isFirst = idx === 0;
          const isLast = idx === targetStory.scenes.length - 1;
          const start = isFirst ? 0 : introOffsetSec + timing.audioStartSec;
          const end = isLast
            ? totalDurationSec
            : introOffsetSec + timing.audioEndSec;
          const dur = Math.max(0.5, Math.round((end - start) * 100) / 100);
          return {
            ...scene,
            narration: narrationText,
            narrationSegment: narrationText,
            imagePrompt: promptText,
            visualDescription: promptText,
            duration: dur,
            startTimeSec: Math.round(start * 1000) / 1000,
            endTimeSec: Math.round(end * 1000) / 1000,
          };
        }

        return {
          ...scene,
          narration: narrationText,
          narrationSegment: narrationText,
          imagePrompt: promptText,
          visualDescription: promptText,
        };
      });

      const syncedStory: GeneratedStory = {
        ...targetStory,
        scenes: syncedScenes,
        estimatedDurationSec: Math.round(totalDurationSec),
      };

      const speechTimeline = computeAmplitudeTimeline(
        narrationBuffer,
        24,
        introOffsetSec,
        totalDurationSec
      );

      const prepared = {
        storyId: syncedStory.id,
        language: syncedStory.language,
        voiceOption: syncedStory.voiceOption,
        syncedStory,
        narrationBlob,
        musicOnlyBlob,
        mixedBuffer,
        speechTimeline,
        totalDurationSec,
      };
      preparedAudioRef.current = prepared;
      setMixedAudioBuffer(prepared.mixedBuffer);
      setStory(syncedStory);
      setDurationSeconds(totalDurationSec);

      return prepared;
    },
    []
  );

  const compileAudioAndVideoFromStory = useCallback(
    async (
      targetStory: GeneratedStory,
      existingNarrationDataUrl?: string | null,
      musicOnlyFallback = false
    ) => {
      const isImageStory = targetStory.videoMode === 'image_slideshow';
      const prepared = await prepareStoryAudioAndSync(
        targetStory,
        existingNarrationDataUrl,
        musicOnlyFallback
      );

      // In Image Story Mode, STOP after script + audio generation so the user can copy
      // each scene's Image Prompt and manually upload scene images before creating video.
      if (isImageStory) {
        setMediaObjectUrls({
          narrationBlob: prepared.narrationBlob,
          musicBlob: prepared.musicOnlyBlob,
        });
        await persistUploadedImagesToCache(
          prepared.syncedStory.id,
          uploadedImagesRef.current,
          {
            narrationBlob: prepared.narrationBlob,
            musicBlob: prepared.musicOnlyBlob,
          }
        );

        const record: StoryProjectRecord = {
          id: prepared.syncedStory.id,
          story: prepared.syncedStory,
          durationSeconds: prepared.totalDurationSec,
          status: 'AwaitingImages',
        };
        setHistory((prev) => {
          const filtered = prev.filter((p) => p.id !== record.id);
          const next = [record, ...filtered];
          saveProjectHistory(next);
          return next;
        });
        setActiveProjectId(prepared.syncedStory.id);
        setStatus('AwaitingImages');
        setProgress(100);
        setStageLabel('Script & audio ready. Copy prompts and upload scene images below.');
        showToast('Script & audio generated. Upload your scene images below to create the video.');
        setTimeout(() => {
          const el = document.getElementById('image-upload-studio');
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
        return;
      }

      setStageLabel('Rendering animated characters, camera moves & MP4 video...');
      setProgress(70);

      const { blob: videoBlob, mimeType } = await renderAnimatedVideo(
        prepared.syncedStory,
        prepared.mixedBuffer,
        prepared.speechTimeline,
        prepared.totalDurationSec,
        (renderPct) => {
          setProgress(70 + Math.round(renderPct * 0.3));
        }
      );

      setMediaObjectUrls({
        videoBlob,
        narrationBlob: prepared.narrationBlob,
        musicBlob: prepared.musicOnlyBlob,
        mimeType,
      });

      await cacheProjectMedia(prepared.syncedStory.id, {
        videoBlob,
        narrationBlob: prepared.narrationBlob,
        musicBlob: prepared.musicOnlyBlob,
      });

      const record: StoryProjectRecord = {
        id: prepared.syncedStory.id,
        story: prepared.syncedStory,
        durationSeconds: prepared.totalDurationSec,
        status: 'Completed',
        videoMimeType: mimeType,
      };

      setHistory((prev) => {
        const filtered = prev.filter((p) => p.id !== record.id);
        const next = [record, ...filtered];
        saveProjectHistory(next);
        return next;
      });
      setActiveProjectId(prepared.syncedStory.id);
      setStatus('Completed');
      setProgress(100);
      setStageLabel('Completed');
    },
    [
      prepareStoryAudioAndSync,
      persistUploadedImagesToCache,
      setMediaObjectUrls,
      showToast,
    ]
  );

  const handleCreateImageStoryVideo = useCallback(async () => {
    if (!story || story.videoMode !== 'image_slideshow') return;

    const currentUploads = uploadedImagesRef.current;
    const missingScene = story.scenes.find((s) => !currentUploads[s.sceneNumber]?.url);
    if (missingScene) {
      showToast(
        `Please upload an image for Scene ${missingScene.sceneNumber} (${missingScene.title}) first.`
      );
      return;
    }

    setErrorMessage(null);
    setActiveGenerationMode('image_slideshow');
    setStatus('Processing');
    setStageLabel('Preparing uploaded scene images & synced soundtrack...');
    setProgress(15);

    try {
      const cachedPrepared = preparedAudioRef.current;
      const matchesCurrent =
        cachedPrepared !== null &&
        cachedPrepared.storyId === story.id &&
        cachedPrepared.language === storyLanguage &&
        cachedPrepared.voiceOption === voiceOption;

      let prepared = matchesCurrent ? cachedPrepared : null;
      if (!prepared) {
        let reusedDataUrl: string | null =
          story.language === storyLanguage && story.voiceOption === voiceOption
            ? narrationDataUrlRef.current
            : null;

        if (
          !reusedDataUrl &&
          story.language === storyLanguage &&
          story.voiceOption === voiceOption
        ) {
          const cached = await loadCachedProjectMedia(story.id);
          if (cached?.narrationBlob) {
            reusedDataUrl = await blobToDataUrl(cached.narrationBlob);
            narrationDataUrlRef.current = reusedDataUrl;
          }
        }

        const updatedStory: GeneratedStory = {
          ...story,
          language: storyLanguage,
          voiceOption,
          videoMode: 'image_slideshow',
        };
        prepared = await prepareStoryAudioAndSync(updatedStory, reusedDataUrl, false);
      }

      const uploadedUrlMap: Record<number, string> = {};
      for (const scene of prepared.syncedStory.scenes) {
        uploadedUrlMap[scene.sceneNumber] = currentUploads[scene.sceneNumber].url;
      }

      setStageLabel('Creating slideshow MP4 video from your uploaded images...');
      setProgress(25);

      const { blob: videoBlob, mimeType } = await renderUploadedImagesSlideshowVideo(
        prepared.syncedStory,
        uploadedUrlMap,
        prepared.mixedBuffer,
        prepared.speechTimeline,
        prepared.totalDurationSec,
        (renderPct) => {
          setProgress(25 + Math.round(renderPct * 0.75));
        }
      );

      setMediaObjectUrls({
        videoBlob,
        narrationBlob: prepared.narrationBlob,
        musicBlob: prepared.musicOnlyBlob,
        mimeType,
      });

      await persistUploadedImagesToCache(prepared.syncedStory.id, currentUploads, {
        videoBlob,
        narrationBlob: prepared.narrationBlob,
        musicBlob: prepared.musicOnlyBlob,
      });

      const record: StoryProjectRecord = {
        id: prepared.syncedStory.id,
        story: prepared.syncedStory,
        durationSeconds: prepared.totalDurationSec,
        status: 'Completed',
        videoMimeType: mimeType,
      };
      setHistory((prev) => {
        const filtered = prev.filter((p) => p.id !== record.id);
        const next = [record, ...filtered];
        saveProjectHistory(next);
        return next;
      });
      setActiveProjectId(prepared.syncedStory.id);
      setStatus('Completed');
      setProgress(100);
      setStageLabel('Completed');
      showToast('Slideshow video created from your uploaded images.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Image slideshow render failed:', err);
      setStatus('Failed');
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to create video from uploaded images.'
      );
    } finally {
      setActiveGenerationMode(null);
    }
  }, [
    story,
    storyLanguage,
    voiceOption,
    prepareStoryAudioAndSync,
    persistUploadedImagesToCache,
    setMediaObjectUrls,
    showToast,
  ]);

  const handleUploadSceneImage = useCallback(
    (sceneNumber: number, file: File) => {
      if (!story) return;
      const nextUrl = URL.createObjectURL(file);
      const nextMap: Record<number, UploadedSceneImageItem> = {
        ...uploadedImagesRef.current,
        [sceneNumber]: {
          blob: file,
          url: nextUrl,
          name: file.name,
        },
      };
      replaceAllUploadedImages(nextMap);
      void persistUploadedImagesToCache(story.id, nextMap);

      if (status === 'Completed' || status === 'Failed') {
        clearVideoUrlOnly();
        setErrorMessage(null);
        setStatus('AwaitingImages');
      }
    },
    [story, status, replaceAllUploadedImages, persistUploadedImagesToCache, clearVideoUrlOnly]
  );

  const handleUploadMultipleImages = useCallback(
    (fileList: FileList) => {
      if (!story) return;
      const imageFiles = Array.from(fileList)
        .filter((f) => f.type.startsWith('image/'))
        .sort((a, b) =>
          a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
        );
      if (imageFiles.length === 0) return;

      const nextMap: Record<number, UploadedSceneImageItem> = {
        ...uploadedImagesRef.current,
      };
      const emptyScenes = story.scenes
        .filter((s) => !nextMap[s.sceneNumber]?.url)
        .map((s) => s.sceneNumber);
      const targetSceneNums =
        emptyScenes.length > 0
          ? emptyScenes.concat(
              story.scenes
                .filter((s) => Boolean(nextMap[s.sceneNumber]?.url))
                .map((s) => s.sceneNumber)
            )
          : story.scenes.map((s) => s.sceneNumber);

      let assigned = 0;
      for (let i = 0; i < imageFiles.length && i < targetSceneNums.length; i++) {
        const sceneNum = targetSceneNums[i];
        const file = imageFiles[i];
        nextMap[sceneNum] = {
          blob: file,
          url: URL.createObjectURL(file),
          name: file.name,
        };
        assigned++;
      }

      replaceAllUploadedImages(nextMap);
      void persistUploadedImagesToCache(story.id, nextMap);

      if (status === 'Completed' || status === 'Failed') {
        clearVideoUrlOnly();
        setErrorMessage(null);
        setStatus('AwaitingImages');
      }
      showToast(`Uploaded ${assigned} scene image${assigned === 1 ? '' : 's'}.`);
    },
    [
      story,
      status,
      replaceAllUploadedImages,
      persistUploadedImagesToCache,
      clearVideoUrlOnly,
      showToast,
    ]
  );

  const handleRemoveSceneImage = useCallback(
    (sceneNumber: number) => {
      if (!story) return;
      const nextMap: Record<number, UploadedSceneImageItem> = {
        ...uploadedImagesRef.current,
      };
      delete nextMap[sceneNumber];
      replaceAllUploadedImages(nextMap);
      void persistUploadedImagesToCache(story.id, nextMap);

      if (status === 'Completed' || status === 'Failed') {
        clearVideoUrlOnly();
        setErrorMessage(null);
        setStatus('AwaitingImages');
      }
    },
    [story, status, replaceAllUploadedImages, persistUploadedImagesToCache, clearVideoUrlOnly]
  );

  const handleGenerateStory = useCallback(
    async (mode: StoryVideoMode = 'animated') => {
      setErrorMessage(null);
      setActiveGenerationMode(mode);
      setStatus('Generating');
      setStageLabel(
        mode === 'image_slideshow'
          ? `Writing ${storyLanguage} story scenes with matched narration & image prompts...`
          : `Writing an original ${storyLanguage} Bible kids story...`
      );
      setProgress(10);
      clearVideoUrlOnly();
      narrationDataUrlRef.current = null;
      sceneTimingsRef.current = null;
      preparedAudioRef.current = null;
      setMixedAudioBuffer(null);
      replaceAllUploadedImages({});

      try {
        const storyRes = await fetch('/api/story/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            language: storyLanguage,
            voiceOption,
            theme: themeTopic.trim(),
            storyHistory: storyGenerationHistory,
            mode,
          }),
        });
        const storyJson = await storyRes.json();
        if (!storyRes.ok) {
          throw new Error(storyJson.error || 'Story generation failed.');
        }

        const rawStory = storyJson as GeneratedStory;
        const storyTitleKey = rawStory.title
          .normalize('NFKC')
          .toLocaleLowerCase()
          .replace(/[^\p{L}\p{N}]/gu, '');
        if (
          storyGenerationHistory.some(
            (entry) =>
              (rawStory.variationKey &&
                entry.variationKey === rawStory.variationKey) ||
              entry.title
                .normalize('NFKC')
                .toLocaleLowerCase()
                .replace(/[^\p{L}\p{N}]/gu, '') === storyTitleKey
          )
        ) {
          throw new Error(
            `The generated story "${rawStory.title}" is already in your local story history. Please generate again for a new story.`
          );
        }
        const resolvedMode = rawStory.videoMode || mode;
        let generatedStory: GeneratedStory = {
          ...rawStory,
          storyCategory: rawStory.storyCategory || 'Bible story',
          videoMode: resolvedMode,
          scenes: ensureUniqueSceneImagePrompts(rawStory.scenes).map((scene) => {
            const narrationText = scene.narration || scene.narrationSegment || '';
            const promptText = scene.imagePrompt || scene.visualDescription || narrationText;
            return {
              ...scene,
              narration: narrationText,
              narrationSegment: narrationText,
              imagePrompt: promptText,
              visualDescription: promptText,
              characters:
                resolvedMode === 'image_slideshow'
                  ? (scene.characters || []).map((c) => ({ ...c, endX: c.startX }))
                  : scene.characters || [],
            };
          }),
        };
        if (resolvedMode === 'animated') {
          generatedStory = {
            ...generatedStory,
            animationPlans: generatedStory.scenes.map((scene, index) =>
              createFallbackAnimationPlan(scene, index)
            ),
          };
          setStageLabel('Planning scene-specific character and camera animation locally...');
          try {
            const planResponse = await fetch('/api/animation/plan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scenes: generatedStory.scenes }),
              signal: AbortSignal.timeout(130000),
            });
            const planJson = (await planResponse.json()) as { plans?: unknown; warning?: string };
            const plans = normalizeAnimationPlans(planJson.plans, generatedStory.scenes);
            if (planResponse.ok && plans) {
              generatedStory = { ...generatedStory, animationPlans: plans };
              if (planJson.warning) {
                console.warn('Using fallback scene animation plans:', planJson.warning);
              }
            } else {
              console.warn('Animation plan response was invalid; the renderer will use scene actions.');
            }
          } catch (planError) {
            console.warn(
              'Animation planning unavailable; the renderer will use scene actions.',
              planError instanceof Error ? planError.message : planError
            );
          }
        }
        const nextStoryGenerationHistory = [
          ...storyGenerationHistory,
          {
            title: generatedStory.title,
            storyCategory: generatedStory.storyCategory || 'Bible story',
            variationKey: generatedStory.variationKey,
            bibleReference: generatedStory.bibleReference,
            moralLesson: generatedStory.moralLesson,
            plotSummary:
              generatedStory.narrationScript.slice(0, 240) ||
              generatedStory.scenes
                .map((scene) => scene.narration)
                .join(' ')
                .slice(0, 240),
          },
        ].slice(-1000);
        saveStoryGenerationHistory(nextStoryGenerationHistory);
        setStoryGenerationHistory(nextStoryGenerationHistory);
        setStory(generatedStory);
        setActiveProjectId(generatedStory.id);
        await compileAudioAndVideoFromStory(generatedStory, null);
      } catch (err) {
        console.error('Pipeline failed:', err);
        setStatus('Failed');
        setErrorMessage(
          err instanceof Error ? err.message : 'An unexpected error occurred.'
        );
      } finally {
        setActiveGenerationMode(null);
      }
    },
    [
      storyLanguage,
      voiceOption,
      themeTopic,
      storyGenerationHistory,
      clearVideoUrlOnly,
      replaceAllUploadedImages,
      compileAudioAndVideoFromStory,
    ]
  );

  const handleRegenerateSceneAnimation = useCallback(
    async (sceneNumber: number) => {
      if (!story || story.videoMode === 'image_slideshow') return;
      const sceneIndex = story.scenes.findIndex(
        (scene) => scene.sceneNumber === sceneNumber
      );
      if (sceneIndex < 0) return;

      setErrorMessage(null);
      setStatus('Processing');
      setProgress(5);
      setStageLabel(`Regenerating Scene ${sceneNumber} animation only...`);
      setActiveGenerationMode('animated');
      clearVideoUrlOnly();

      try {
        const response = await fetch('/api/animation/plan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenes: [story.scenes[sceneIndex]] }),
          signal: AbortSignal.timeout(130000),
        });
        const result = (await response.json()) as {
          plans?: unknown;
          warning?: string;
        };
        const regenerated = normalizeAnimationPlans(result.plans, [story.scenes[sceneIndex]]);

        const plans =
          story.animationPlans?.length === story.scenes.length
            ? [...story.animationPlans]
            : story.scenes.map((scene, index) =>
                createFallbackAnimationPlan(scene, index)
              );
        plans[sceneIndex] =
          response.ok && regenerated
            ? regenerated[0]
            : createFallbackAnimationPlan(story.scenes[sceneIndex], sceneIndex);
        const updatedStory: GeneratedStory = {
          ...story,
          animationPlans: plans,
        };
        setStory(updatedStory);
        if (!response.ok || !regenerated || result.warning) {
          console.warn(
            'Using fallback scene animation plan:',
            result.warning || 'Animation planner returned invalid data.'
          );
        }
        await compileAudioAndVideoFromStory(
          updatedStory,
          narrationDataUrlRef.current
        );
        showToast(`Scene ${sceneNumber} animation regenerated and video rebuilt.`);
      } catch (error) {
        console.error('Scene animation regeneration failed:', error);
        setStatus('Failed');
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Could not regenerate this scene animation.'
        );
      } finally {
        setActiveGenerationMode(null);
      }
    },
    [story, clearVideoUrlOnly, compileAudioAndVideoFromStory, showToast]
  );

  const handleRegenerateVideo = useCallback(async () => {
    if (!story) return;
    const mode = story.videoMode || 'animated';

    if (mode === 'image_slideshow') {
      const allUploaded = story.scenes.every(
        (s) => Boolean(uploadedImagesRef.current[s.sceneNumber]?.url)
      );
      if (allUploaded) {
        await handleCreateImageStoryVideo();
        return;
      }
      setActiveGenerationMode(mode);
      try {
        const updatedStory: GeneratedStory = {
          ...story,
          voiceOption,
          language: storyLanguage,
          videoMode: mode,
        };
        const reuseExistingAudio =
          voiceOption === story.voiceOption && storyLanguage === story.language;
        await compileAudioAndVideoFromStory(
          updatedStory,
          reuseExistingAudio ? narrationDataUrlRef.current : null
        );
      } catch (err) {
        setStatus('Failed');
        setErrorMessage(
          err instanceof Error ? err.message : 'Failed to regenerate audio.'
        );
      } finally {
        setActiveGenerationMode(null);
      }
      return;
    }

    setActiveGenerationMode(mode);
    try {
      const updatedStory: GeneratedStory = {
        ...story,
        voiceOption,
        language: storyLanguage,
        videoMode: mode,
      };
      setStory(updatedStory);
      const reuseExistingAudio =
        voiceOption === story.voiceOption && storyLanguage === story.language;
      await compileAudioAndVideoFromStory(
        updatedStory,
        reuseExistingAudio ? narrationDataUrlRef.current : null
      );
    } catch (err) {
      setStatus('Failed');
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to regenerate video.'
      );
    } finally {
      setActiveGenerationMode(null);
    }
  }, [
    story,
    voiceOption,
    storyLanguage,
    handleCreateImageStoryVideo,
    compileAudioAndVideoFromStory,
  ]);

  const handleContinueMusicOnly = useCallback(async () => {
    if (!story) return;
    const mode = story.videoMode || 'animated';
    setActiveGenerationMode(mode);
    try {
      await compileAudioAndVideoFromStory(story, null, true);
    } catch (err) {
      setStatus('Failed');
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to render music-only video.'
      );
    } finally {
      setActiveGenerationMode(null);
    }
  }, [story, compileAudioAndVideoFromStory]);

  const handleDownloadScript = () => {
    if (!story) return;
    const content = [
      story.title,
      `Bible Reference: ${story.bibleReference}`,
      `Moral Lesson: ${story.moralLesson}`,
      `Language: ${story.language}`,
      '',
      '--- NARRATION SCRIPT ---',
      '',
      ...story.scenes.map(
        (s) =>
          `Scene ${s.sceneNumber}: ${s.title} (${s.environment}, ${s.cameraMove})\n${s.narration || s.narrationSegment}\n${
            s.imagePrompt ? `Image Prompt: ${s.imagePrompt}\n` : ''
          }`
      ),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${story.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'story'}-script.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadProject = async (record: StoryProjectRecord) => {
    setStory({
      ...record.story,
      scenes: ensureUniqueSceneImagePrompts(record.story.scenes),
    });
    setActiveProjectId(record.id);
    setStoryLanguage(record.story.language);
    setVoiceOption(record.story.voiceOption);
    setDurationSeconds(record.durationSeconds);
    setErrorMessage(null);
    narrationDataUrlRef.current = null;
    preparedAudioRef.current = null;

    const cached = await loadCachedProjectMedia(record.id);
    const restoredUploads: Record<number, UploadedSceneImageItem> = {};
    if (cached?.uploadedSceneImages) {
      for (const [key, blob] of Object.entries(cached.uploadedSceneImages)) {
        const sceneNum = Number(key);
        restoredUploads[sceneNum] = {
          blob,
          url: URL.createObjectURL(blob),
          name: cached.uploadedSceneImageNames?.[sceneNum] || `scene-${sceneNum}.png`,
        };
      }
    }
    replaceAllUploadedImages(restoredUploads);

    if (cached?.videoBlob) {
      setMediaObjectUrls({
        videoBlob: cached.videoBlob,
        narrationBlob: cached.narrationBlob,
        musicBlob: cached.musicBlob,
        mimeType: record.videoMimeType || 'video/mp4',
      });
      setStatus('Completed');
      setProgress(100);
    } else if (record.story.videoMode === 'image_slideshow') {
      setMediaObjectUrls({
        narrationBlob: cached?.narrationBlob,
        musicBlob: cached?.musicBlob,
      });
      setStatus('AwaitingImages');
      setProgress(100);
      showToast('Image story loaded. Upload any remaining scene images and click Create Video.');
    } else {
      setMediaObjectUrls({
        narrationBlob: cached?.narrationBlob,
        musicBlob: cached?.musicBlob,
      });
      setStatus('Idle');
      showToast('Story loaded. Click Regenerate Video to re-render the MP4 file.');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteProject = async (projectId: string) => {
    await deleteCachedProjectMedia(projectId);
    setHistory((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      saveProjectHistory(next);
      return next;
    });
    if (activeProjectId === projectId) {
      setActiveProjectId(null);
    }
  };

  const handleMetadataReady = (meta: YouTubeMetadata) => {
    if (!story) return;
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === story.id ? { ...item, youtubeMetadata: meta } : item
      );
      saveProjectHistory(next);
      return next;
    });
  };

  const handlePublished = (result: PublishResult) => {
    if (!story) return;
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === story.id ? { ...item, publishResult: result } : item
      );
      saveProjectHistory(next);
      return next;
    });
    showToast(
      result.videoId
        ? `Uploaded to ${result.channelHandle || TARGET_CHANNEL_HANDLE} (Video ID: ${result.videoId}).`
        : `YouTube upload package scheduled for ${result.payload.scheduledDate} at ${result.payload.scheduledTime}.`
    );
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setAccessToken(res.accessToken);
        const ch = await fetchConnectedYouTubeChannel(res.accessToken);
        setConnectedChannel(ch);
        if (ch) {
          showToast(`Connected YouTube channel: ${ch.title} (${ch.customUrl})`);
        }
      }
    } catch (err) {
      const errorCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? err.code
          : null;
      if (errorCode === 'auth/unauthorized-domain') {
        const hostname = window.location.hostname;
        const localHostHint =
          hostname === '127.0.0.1'
            ? ` Try opening http://localhost:${window.location.port || '3000'} instead.`
            : '';
        setAuthError(
          `Firebase Authentication is not authorized for "${hostname}".${localHostHint} If needed, add "${hostname}" in Firebase Console > Authentication > Settings > Authorized domains.`
        );
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google sign-in failed.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setAccessToken(null);
    setConnectedChannel(null);
  };

  const handleNavigate = (section: 'studio' | 'script' | 'history') => {
    setActiveSection(section);
    const el = document.getElementById(section);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeRecord = history.find((h) => h.id === story?.id);
  const isBusy = status === 'Generating' || status === 'Processing';
  const uploadedSceneUrls = useMemo(() => {
    const map: Record<number, string> = {};
    for (const [k, item] of Object.entries(uploadedSceneImages)) {
      map[Number(k)] = item.url;
    }
    return map;
  }, [uploadedSceneImages]);
  const allImageScenesUploaded =
    story?.videoMode === 'image_slideshow'
      ? story.scenes.every((s) => Boolean(uploadedSceneImages[s.sceneNumber]?.url))
      : true;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* HEADER SECTION */}
      <HeaderBar
        title={copy.appTitle}
        navStudio={copy.navStudio}
        navScript={copy.navScript}
        navHistory={copy.navHistory}
        generateLabel={copy.generateBtn}
        generatingLabel={copy.generatingBtn}
        generateImageStoryLabel={copy.generateImageStoryBtn}
        generatingImageStoryLabel={copy.generatingImageStoryBtn}
        isBusy={isBusy}
        activeGenerationMode={activeGenerationMode}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onGenerate={() => handleGenerateStory('animated')}
        onGenerateImageStory={() => handleGenerateStory('image_slideshow')}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-6 py-6 space-y-6">
        {/* Workspace Controls Bar */}
        <section
          aria-label="Story and studio configuration"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 md:p-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Language Selector */}
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {copy.storyLanguage}
                </div>
                <div className="mt-1.5 inline-flex w-full rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                  {(['English', 'Tamil'] as StoryLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setStoryLanguage(lang)}
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        storyLanguage === lang
                          ? 'bg-white dark:bg-slate-950 text-violet-700 dark:text-violet-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {lang === 'Tamil' ? 'Tamil (தமிழ்)' : 'English'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Voice Option */}
              <div>
                <label
                  htmlFor="voice-option-select"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  {copy.voiceStyle}
                </label>
                <select
                  id="voice-option-select"
                  disabled={isBusy}
                  value={voiceOption}
                  onChange={(e) => setVoiceOption(e.target.value as VoiceOption)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-medium text-slate-900 dark:text-white focus:border-violet-600 focus:outline-none"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              {/* Story Topic */}
              <div className="sm:col-span-2">
                <label
                  htmlFor="story-topic-input"
                  className="block text-xs font-medium text-slate-500 dark:text-slate-400"
                >
                  {copy.themeLabel}
                </label>
                <input
                  id="story-topic-input"
                  type="text"
                  disabled={isBusy}
                  value={themeTopic}
                  onChange={(e) => setThemeTopic(e.target.value)}
                  placeholder={copy.themePlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-600 focus:outline-none"
                />
              </div>
            </div>

            {/* UI Locale & Dark Mode */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setUiLocale((prev) => (prev === 'en' ? 'ta' : 'en'))
                }
                aria-label="Toggle UI language"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Languages className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                <span>{uiLocale === 'en' ? 'EN / தமிழ்' : 'தமிழ் / EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {darkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* YouTube Channel Connection Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>YouTube Upload Target:</span>
              <a
                href={TARGET_CHANNEL_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-violet-700 dark:text-violet-400 hover:underline"
              >
                {TARGET_CHANNEL_HANDLE}
              </a>
              {connectedChannel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
                    {connectedChannel.matchesTargetChannel && (
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    )}
                    Connected: {connectedChannel.title} ({connectedChannel.customUrl})
                  </span>
                </>
              )}
              {authError && (
                <span className="text-rose-600 dark:text-rose-400">
                  · {authError}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {accessToken ? (
                <>
                  <GoogleSignInButton
                    onClick={handleGoogleSignIn}
                    loading={isSigningIn}
                    label="Switch Channel"
                  />
                  <button
                    type="button"
                    onClick={handleGoogleLogout}
                    aria-label="Sign out of Google"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </>
              ) : (
                <GoogleSignInButton
                  onClick={handleGoogleSignIn}
                  loading={isSigningIn}
                  label="Sign in with Google"
                />
              )}
            </div>
          </div>
        </section>

        {/* CENTER SECTION: Video Player & Metadata */}
        <VideoStage
          story={story}
          videoUrl={videoUrl}
          videoMimeType={videoMimeType}
          narrationUrl={narrationUrl}
          musicUrl={musicUrl}
          mixedAudioBuffer={mixedAudioBuffer}
          status={status}
          stageLabel={stageLabel}
          progress={progress}
          durationSeconds={durationSeconds}
          errorMessage={errorMessage}
          uploadedSceneUrls={uploadedSceneUrls}
          canRenderVideo={allImageScenesUploaded}
          copy={copy}
          onRegenerateStory={() => handleGenerateStory(story?.videoMode || 'animated')}
          onRegenerateVideo={handleRegenerateVideo}
          onContinueMusicOnly={handleContinueMusicOnly}
          onDownloadScript={handleDownloadScript}
        />

        {/* IMAGE STORY MANUAL UPLOAD STUDIO */}
        {story && story.videoMode === 'image_slideshow' && (
          <SceneImageUploadStudio
            story={story}
            uploadedImages={uploadedSceneImages}
            isBusy={isBusy}
            copy={copy}
            onUploadSceneImage={handleUploadSceneImage}
            onUploadMultipleImages={handleUploadMultipleImages}
            onRemoveSceneImage={handleRemoveSceneImage}
            onCreateVideo={handleCreateImageStoryVideo}
          />
        )}

        {/* BOTTOM SECTION: Large Green APPROVE Button */}
        <section className="flex flex-col items-center justify-center py-2">
          <button
            type="button"
            disabled={!story || status !== 'Completed'}
            onClick={() => setIsApprovalOpen(true)}
            className="w-full sm:w-auto min-w-[280px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/40 disabled:cursor-not-allowed px-10 py-4 text-base font-bold tracking-wide text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            {copy.approveBtn}
          </button>
        </section>

        {/* Script Breakdown & Story History */}
        <ScriptAndHistory
          story={story}
          history={history}
          activeProjectId={activeProjectId}
          isBusy={isBusy}
          uploadedSceneUrls={uploadedSceneUrls}
          copy={copy}
          onLoadProject={handleLoadProject}
          onDeleteProject={handleDeleteProject}
          onRegenerateSceneAnimation={handleRegenerateSceneAnimation}
        />
      </main>

      {/* APPROVAL POPUP MODAL */}
      {story && (
        <ApprovalModal
          isOpen={isApprovalOpen}
          story={story}
          durationSeconds={durationSeconds}
          videoUrl={videoUrl}
          initialMetadata={activeRecord?.youtubeMetadata}
          accessToken={accessToken}
          connectedChannel={connectedChannel}
          isSigningIn={isSigningIn}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          copy={copy}
          onClose={() => setIsApprovalOpen(false)}
          onMetadataReady={handleMetadataReady}
          onPublished={handlePublished}
        />
      )}
    </div>
  );
}
