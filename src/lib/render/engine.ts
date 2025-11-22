import { Engine } from '@babylonjs/core/Engines/engine';
import { WebGPUEngine } from '@babylonjs/core/Engines/webgpuEngine';

export async function createEngine(canvas: HTMLCanvasElement): Promise<Engine> {
  try {
    const webgpu = new WebGPUEngine(canvas, {
      adaptToDeviceRatio: true,
      antialiasing: true
    });
    await webgpu.initAsync();
    return webgpu;
  } catch (err) {
    console.warn('WebGPU init failed, falling back to WebGL2', err);
    return new Engine(canvas, true, {
      adaptToDeviceRatio: true,
      antialias: true
    });
  }
}
