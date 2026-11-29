import type PhaserType from 'phaser';
import type { GeneratedStory, StoryScene } from '../types/story';
import { calculateCameraFrame, HEIGHT, WIDTH } from './animationRenderer';

export interface PhaserFrameState {
  scene: StoryScene;
  sceneIndex: number;
  sceneLocalTime: number;
  sceneProgress: number;
  globalTime: number;
  speechAmp: number;
}

export interface PhaserStoryRenderer {
  renderFrame(
    target: CanvasRenderingContext2D,
    frame: PhaserFrameState
  ): void;
  destroy(): void;
}

export async function createPhaserStoryRenderer(
  story: GeneratedStory
): Promise<PhaserStoryRenderer> {
  const { default: Phaser } = await import('phaser');
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${WIDTH}px`;
  host.style.height = `${HEIGHT}px`;
  host.style.visibility = 'hidden';
  document.body.appendChild(host);

  let game: PhaserType.Game | null = null;
  let activeFrame: PhaserFrameState | null = null;
  let activeScene = -1;
  let disposed = false;
  let resolveReady: ((scene: StoryLayer) => void) | null = null;
  const ready = new Promise<StoryLayer>((resolve) => {
    resolveReady = resolve;
  });

  class StoryLayer extends Phaser.Scene {
    private clouds: PhaserType.GameObjects.Ellipse[] = [];
    private driftingLeaves: PhaserType.GameObjects.Ellipse[] = [];
    private atmosphere: PhaserType.GameObjects.Graphics | null = null;

    create() {
      this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
      this.cameras.main.setAlpha(1);
      this.game.loop.stop();
      resolveReady?.(this);
    }

    setScene(scene: StoryScene, sceneIndex: number) {
      this.children.removeAll(true);
      this.clouds = [];
      this.driftingLeaves = [];
      this.atmosphere = this.add.graphics();
      activeScene = sceneIndex;

      const indoors =
        scene.environment === 'house_interior' ||
        scene.environment === 'palace' ||
        scene.environment === 'temple' ||
        scene.environment === 'cave';
      if (!indoors) {
        for (let i = 0; i < (scene.environment === 'storm' ? 5 : 3); i++) {
          const cloud = this.add.ellipse(
            (i * 383 + 110) % WIDTH,
            78 + (i % 2) * 46,
            105 + (i % 3) * 18,
            24,
            scene.environment === 'storm' ? 0x64748b : 0xffffff,
            scene.environment === 'storm' ? 0.22 : 0.12
          );
          this.clouds.push(cloud);
        }
      }

      if (scene.environment === 'garden' || scene.environment === 'forest') {
        for (let i = 0; i < 10; i++) {
          const leaf = this.add.ellipse(
            (i * 137 + 40) % WIDTH,
            (i * 71 + 125) % 530,
            8 + (i % 3) * 2,
            4 + (i % 2) * 2,
            i % 2 ? 0xf6c76a : 0xe59a9d,
            0.66
          );
          this.driftingLeaves.push(leaf);
        }
      }
    }

    update() {
      if (!activeFrame || activeScene !== activeFrame.sceneIndex) return;

      const { scene, sceneIndex, sceneLocalTime, sceneProgress, globalTime } = activeFrame;
      const plan = story.animationPlans?.[sceneIndex];
      const camera = calculateCameraFrame(scene, plan, sceneLocalTime, sceneProgress);
      this.cameras.main.setZoom(camera.scale);
      this.cameras.main.setScroll(
        WIDTH / 2 - (WIDTH / 2 + camera.x) / camera.scale,
        HEIGHT / 2 - (HEIGHT / 2 + camera.y) / camera.scale
      );

      const windSpeed =
        plan?.environment.wind === 'strong'
          ? 42
          : plan?.environment.wind === 'none'
            ? 0
            : 14;
      this.clouds.forEach((cloud, index) => {
        cloud.x =
          ((index * 383 + 110 + sceneLocalTime * (2 + index) + globalTime * windSpeed * 0.12) %
            (WIDTH + 150)) -
          75;
      });
      this.driftingLeaves.forEach((leaf, index) => {
        leaf.x = (index * 137 + 40 + globalTime * (5 + index % 4)) % WIDTH;
        leaf.y = (index * 71 + 125 + Math.sin(globalTime * 1.4 + index) * 20) % 530;
        leaf.rotation = Math.sin(globalTime * 1.2 + index) * 0.5;
      });

      this.atmosphere?.clear();
      if (
        scene.environment === 'river' ||
        scene.environment === 'sea' ||
        scene.environment === 'waterfront' ||
        scene.environment === 'storm'
      ) {
        const waterY = scene.environment === 'river' ? 490 : 448;
        this.atmosphere?.lineStyle(2, 0xd9f4f4, scene.environment === 'storm' ? 0.25 : 0.38);
        for (let i = 0; i < 12; i++) {
          const x = (i * 147 + globalTime * (scene.environment === 'storm' ? 27 : 10)) % WIDTH;
          const y = waterY + 18 + (i % 6) * 24;
          this.atmosphere?.beginPath();
          this.atmosphere?.moveTo(x, y);
          this.atmosphere?.lineTo(x + 36, y - 2);
          this.atmosphere?.strokePath();
        }
      }
      if (scene.environment === 'storm') {
        this.atmosphere?.lineStyle(2, 0xe2eff5, 0.32);
        for (let i = 0; i < 24; i++) {
          const x = (i * 61 + globalTime * 34) % WIDTH;
          const y = (i * 79 + globalTime * 82) % HEIGHT;
          this.atmosphere?.lineBetween(x, y, x - 7, y + 19);
        }
      }
      if (scene.environment === 'night_sky' || scene.environment === 'starry_night') {
        for (let i = 0; i < 24; i++) {
          const alpha = 0.28 + Math.abs(Math.sin(globalTime * 1.7 + i)) * 0.55;
          this.atmosphere?.fillStyle(0xfff0b5, alpha);
          this.atmosphere?.fillCircle((i * 193) % WIDTH, (i * 59) % 270, i % 4 === 0 ? 2 : 1);
        }
      }
    }
  }

  try {
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: host,
      width: WIDTH,
      height: HEIGHT,
      transparent: true,
      audio: { noAudio: true },
      banner: false,
      fps: { target: 24, forceSetTimeOut: true },
      render: { antialias: true, roundPixels: false },
      scene: StoryLayer,
    });

    const layer = await Promise.race([
      ready,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Phaser scene initialization timed out.')), 10000)
      ),
    ]);
    return {
      renderFrame(target, frame) {
        if (disposed || !game) throw new Error('Phaser story renderer is unavailable.');
        activeFrame = frame;
        if (frame.sceneIndex !== activeScene) {
          layer.setScene(frame.scene, frame.sceneIndex);
        }
        game.step(frame.globalTime * 1000, 1000 / 24);
        target.drawImage(game.canvas, 0, 0, WIDTH, HEIGHT);
      },
      destroy() {
        disposed = true;
        game?.destroy(true);
        game = null;
        host.remove();
      },
    };
  } catch (error) {
    disposed = true;
    game?.destroy(true);
    host.remove();
    throw error;
  }
}
