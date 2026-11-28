import { useState, type DragEvent } from 'react';
import {
  Check,
  Copy,
  Film,
  Images,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { GeneratedStory } from '../types/story';
import type { UI_COPY } from '../lib/i18n';

export interface UploadedSceneImageItem {
  blob: Blob;
  url: string;
  name: string;
}

interface SceneImageUploadStudioProps {
  story: GeneratedStory;
  uploadedImages: Record<number, UploadedSceneImageItem>;
  isBusy: boolean;
  copy: (typeof UI_COPY)['en'];
  onUploadSceneImage: (sceneNumber: number, file: File) => void;
  onUploadMultipleImages: (files: FileList) => void;
  onRemoveSceneImage: (sceneNumber: number) => void;
  onCreateVideo: () => void;
}

export function SceneImageUploadStudio({
  story,
  uploadedImages,
  isBusy,
  copy,
  onUploadSceneImage,
  onUploadMultipleImages,
  onRemoveSceneImage,
  onCreateVideo,
}: SceneImageUploadStudioProps) {
  const [copiedScene, setCopiedScene] = useState<number | null>(null);
  const [dragOverScene, setDragOverScene] = useState<number | null>(null);

  const totalScenes = story.scenes.length;
  const uploadedCount = story.scenes.filter(
    (s) => Boolean(uploadedImages[s.sceneNumber]?.url)
  ).length;
  const allUploaded = totalScenes > 0 && uploadedCount === totalScenes;

  const handleCopyPrompt = async (sceneNumber: number, promptText: string) => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopiedScene(sceneNumber);
      setTimeout(() => {
        setCopiedScene((prev) => (prev === sceneNumber ? null : prev));
      }, 2000);
    } catch {
      // Fallback copy if clipboard permission blocked
      const ta = document.createElement('textarea');
      ta.value = promptText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedScene(sceneNumber);
      setTimeout(() => {
        setCopiedScene((prev) => (prev === sceneNumber ? null : prev));
      }, 2000);
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>, sceneNumber: number) => {
    e.preventDefault();
    setDragOverScene(null);
    if (isBusy) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUploadSceneImage(sceneNumber, file);
    }
  };

  return (
    <section
      id="image-upload-studio"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 md:p-6"
    >
      {/* Header & Batch Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums text-violet-700 dark:text-violet-400 font-semibold">
              {uploadedCount} / {totalScenes} scenes uploaded
            </span>
            <span aria-hidden="true">·</span>
            <span>{story.title}</span>
          </div>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {copy.uploadStudioTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {copy.uploadStudioSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label
            className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap ${
              isBusy
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            <Images className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
            <span>{copy.uploadMultipleBtn}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={isBusy}
              className="sr-only"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadMultipleImages(e.target.files);
                  e.target.value = '';
                }
              }}
            />
          </label>

          <button
            type="button"
            disabled={!allUploaded || isBusy}
            onClick={onCreateVideo}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-700 hover:bg-violet-800 disabled:bg-violet-700/45 disabled:cursor-not-allowed px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap"
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Film className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isBusy ? copy.creatingVideoFromImagesBtn : copy.createVideoFromImagesBtn}
            </span>
          </button>
        </div>
      </div>

      {!allUploaded && (
        <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-400">
          {copy.missingImagesHint} ({totalScenes - uploadedCount} remaining)
        </p>
      )}

      {/* Scene Prompt + Upload Rows */}
      <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
        {story.scenes.map((scene) => {
          const uploaded = uploadedImages[scene.sceneNumber];
          const promptText =
            scene.imagePrompt || scene.visualDescription || scene.narration || scene.narrationSegment;
          const narrationText = scene.narration || scene.narrationSegment;
          const isCopied = copiedScene === scene.sceneNumber;
          const isDragOver = dragOverScene === scene.sceneNumber;
          const inputId = `scene-upload-${scene.sceneNumber}`;

          return (
            <div
              key={scene.sceneNumber}
              className="py-5 first:pt-2 last:pb-0 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start"
            >
              {/* Left Column: Prompt + Narration */}
              <div className="lg:col-span-7 min-w-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold tabular-nums text-violet-700 dark:text-violet-400">
                      Scene {String(scene.sceneNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <h3 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {scene.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                    <span>{scene.duration ? `${scene.duration.toFixed(1)}s` : '—'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{scene.cameraMove.replace('_', ' ')}</span>
                  </div>
                </div>

                {/* Image Prompt Block */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {copy.imagePromptLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyPrompt(scene.sceneNumber, promptText)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-700 dark:text-emerald-400">{copy.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{copy.copyPromptBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed select-all">
                    {promptText}
                  </p>
                </div>

                {/* Spoken Narration Reference */}
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {copy.narrationLabel}:{' '}
                  </span>
                  {narrationText}
                </p>
              </div>

              {/* Right Column: Manual Image Upload Slot (Zero default backdrop image) */}
              <div className="lg:col-span-5">
                {uploaded?.url ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-950">
                    <div className="aspect-video w-full overflow-hidden bg-slate-950">
                      <img
                        src={uploaded.url}
                        alt={`Uploaded visual for Scene ${scene.sceneNumber}: ${scene.title}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2">
                      <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                        {uploaded.name}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label
                          htmlFor={inputId}
                          className={`inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap ${
                            isBusy
                              ? 'opacity-50 cursor-not-allowed'
                              : 'cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>{copy.replaceSceneBtn}</span>
                        </label>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onRemoveSceneImage(scene.sceneNumber)}
                          aria-label={`${copy.removeSceneBtn} Scene ${scene.sceneNumber}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 disabled:opacity-50 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>{copy.removeSceneBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor={inputId}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!isBusy) setDragOverScene(scene.sceneNumber);
                    }}
                    onDragLeave={() => setDragOverScene(null)}
                    onDrop={(e) => handleDrop(e, scene.sceneNumber)}
                    className={`flex aspect-video w-full flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors ${
                      isBusy
                        ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                        : isDragOver
                        ? 'cursor-pointer border-violet-600 bg-violet-50/70 dark:bg-violet-950/30'
                        : 'cursor-pointer border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-violet-500 hover:bg-slate-100/70 dark:hover:bg-slate-900'
                    }`}
                  >
                    <Upload className="h-6 w-6 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                    <span className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {copy.uploadSceneBtn} ({String(scene.sceneNumber).padStart(2, '0')})
                    </span>
                    <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {copy.dropzoneHint}
                    </span>
                  </label>
                )}

                <input
                  id={inputId}
                  type="file"
                  accept="image/*"
                  disabled={isBusy}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadSceneImage(scene.sceneNumber, file);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
