export interface RiveCharacterPreviewOptions {
  canvas: HTMLCanvasElement;
  assetUrl: string;
  stateMachine?: string;
  autoplay?: boolean;
}

export async function createRiveCharacterPreview({
  canvas,
  assetUrl,
  stateMachine,
  autoplay = true,
}: RiveCharacterPreviewOptions): Promise<Rive> {
  const { Rive } = await import('@rive-app/canvas');
  return new Rive({
    src: assetUrl,
    canvas,
    autoplay,
    stateMachines: stateMachine ? [stateMachine] : undefined,
  });
}
import type { Rive } from '@rive-app/canvas';

