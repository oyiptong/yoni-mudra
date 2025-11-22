import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { ShaderLanguage } from '@babylonjs/core/Materials/shaderLanguage';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import { quadVertexWGSL, shaderUniforms } from './wgslShared';
import starburstWGSL from './shaders/starburst.wgsl?raw';
import blueFieldWGSL from './shaders/blueField.wgsl?raw';
import ringWGSL from './shaders/goldRingPatch.wgsl?raw';
import type { RenderComponent } from './types';
import type { VisualizationParams } from '../../state/params';

function createWGSLMaterial(
  name: string,
  scene: Scene,
  fragmentSource: string,
  options?: { alpha?: boolean }
): ShaderMaterial {
  const mat = new ShaderMaterial(
    name,
    scene,
    {
      vertexSource: quadVertexWGSL,
      fragmentSource
    },
    {
      attributes: ['position', 'normal', 'uv'],
      uniforms: shaderUniforms,
      uniformBuffers: ['Scene', 'UniformBuffer'],
      shaderLanguage: ShaderLanguage.WGSL
    }
  );
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  mat.alphaMode = options?.alpha ? Constants.ALPHA_ADD : Constants.ALPHA_PREMULTIPLIED;
  return mat;
}

export function createBlueField(scene: Scene): RenderComponent {
  const material = createWGSLMaterial('blueFieldMat', scene, blueFieldWGSL);
  const sphere = MeshBuilder.CreateSphere(
    'blueField',
    {
      diameter: 120,
      segments: 32,
      sideOrientation: Mesh.BACKSIDE
    },
    scene
  );
  sphere.material = material;
  sphere.isPickable = false;
  sphere.alwaysSelectAsActiveMesh = true;

  let time = 0;

  return {
    update(params: VisualizationParams) {
      material.setFloat('param1', params.blueDepth);
      material.setFloat('param2', params.blueNoiseScale);
      material.setFloat('param6', scene.getEngine().getRenderWidth() / scene.getEngine().getRenderHeight());
    },
    tick(deltaMs: number) {
      time += deltaMs * 0.001;
      material.setFloat('time', time);
    },
    dispose() {
      sphere.dispose(false, true);
    }
  };
}

export function createStarCore(scene: Scene): RenderComponent {
  const material = createWGSLMaterial('starCoreMat', scene, starburstWGSL, { alpha: true });
  material.emissiveColor = new Color3(1, 1, 1);

  const plane = MeshBuilder.CreatePlane(
    'starPlane',
    { size: 6, sideOrientation: Mesh.DOUBLESIDE },
    scene
  );
  plane.billboardMode = Mesh.BILLBOARDMODE_ALL;
  plane.material = material;
  plane.isPickable = false;

  let time = 0;
  let paramsCache: VisualizationParams | null = null;

  return {
    update(params: VisualizationParams) {
      paramsCache = params;
      material.setFloat('param1', params.starSize);
      material.setFloat('param2', params.starRays);
      material.setFloat('param3', params.starPulse);
      material.setFloat('param4', params.streakStrength);
      material.setFloat('param5', params.starIntensity);
      material.setFloat('param6', scene.getEngine().getRenderWidth() / scene.getEngine().getRenderHeight());
      material.setFloat('param7', params.hueShift);
    },
    tick(deltaMs: number) {
      time += deltaMs * 0.001;
      material.setFloat('time', time);
      plane.rotation.y += 0.0004 * deltaMs;
      plane.scaling = Vector3.One().scale(paramsCache ? 1 + paramsCache.starSize * 0.35 : 1);
    },
    dispose() {
      plane.dispose(false, true);
    }
  };
}

export function createGoldenRing(scene: Scene): RenderComponent {
  const material = createWGSLMaterial('ringMat', scene, ringWGSL, { alpha: true });
  material.emissiveColor = new Color3(1.0, 0.8, 0.4);

  const plane = MeshBuilder.CreatePlane(
    'ringPlane',
    { size: 8, sideOrientation: Mesh.DOUBLESIDE },
    scene
  );
  plane.billboardMode = Mesh.BILLBOARDMODE_ALL;
  plane.material = material;
  plane.isPickable = false;
  plane.position = Vector3.Zero();

  let time = 0;

  return {
    update(params: VisualizationParams) {
      material.setFloat('param1', params.ringRadius);
      material.setFloat('param2', params.ringWidth);
      material.setFloat('param3', params.ringPatchiness);
      material.setFloat('param4', params.ringIntensity);
      material.setFloat('param6', scene.getEngine().getRenderWidth() / scene.getEngine().getRenderHeight());
    },
    tick(deltaMs: number) {
      time += deltaMs * 0.001;
      material.setFloat('time', time);
      plane.scaling = new Vector3(1, 1, 1);
      plane.rotation.z += 0.00025 * deltaMs;
    },
    dispose() {
      plane.dispose(false, true);
    }
  };
}
