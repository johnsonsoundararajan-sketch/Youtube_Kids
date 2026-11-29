import { useEffect, useRef } from 'react';
import type { GeneratedStory } from '../types/story';
import {
  preloadEnvironmentBackdrops,
  renderStoryFrame,
  resolveActiveSceneAtTime,
  HEIGHT,
  WIDTH,
} from '../lib/animationRenderer';
import { createPhaserStoryRenderer } from '../lib/phaserStoryRenderer';

interface PhaserPreviewProps {
  story: GeneratedStory;
  playing: boolean;
}

export function PhaserPreview({ story, playing }: PhaserPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let activeRenderer: Awaited<ReturnType<typeof createPhaserStoryRenderer>> | null = null;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    void preloadEnvironmentBackdrops(story.scenes);
    void createPhaserStoryRenderer(story)
      .then((renderer) => {
        if (cancelled) {
          renderer.destroy();
          return;
        }
        activeRenderer = renderer;
        const start = performance.now();
        let lastTime = 0;
        const draw = (now: number) => {
          if (cancelled) return;
          if (playing) lastTime = (now - start) / 1000;
          const duration = Math.max(1, story.estimatedDurationSec);
          const timeSec = lastTime % duration;
          const frameIndex = Math.floor(timeSec * 24);
          const amp = 0.25 + Math.abs(Math.sin(timeSec * 4.2)) * 0.45;
          const active = resolveActiveSceneAtTime(story, timeSec, duration);
          renderStoryFrame(ctx, story, timeSec, duration, amp);
          renderer.renderFrame(ctx, {
            scene: active.scene,
            sceneIndex: active.sceneIdx,
            sceneLocalTime: active.sceneLocalTime,
            sceneProgress: active.sceneProgress,
            globalTime: frameIndex / 24,
            speechAmp: amp,
          });
          rafId = requestAnimationFrame(draw);
        };
        rafId = requestAnimationFrame(draw);
      })
      .catch((error: unknown) => {
        console.error('Phaser preview failed; using the Canvas character renderer.', error);
        const start = performance.now();
        const drawFallback = (now: number) => {
          if (cancelled) return;
          const duration = Math.max(1, story.estimatedDurationSec);
          const timeSec = ((now - start) / 1000) % duration;
          const amp = 0.25 + Math.abs(Math.sin(timeSec * 4.2)) * 0.45;
          renderStoryFrame(ctx, story, timeSec, duration, amp);
          rafId = requestAnimationFrame(drawFallback);
        };
        rafId = requestAnimationFrame(drawFallback);
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      activeRenderer?.destroy();
    };
  }, [story, playing]);

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className="h-full w-full object-cover"
    />
  );
}
