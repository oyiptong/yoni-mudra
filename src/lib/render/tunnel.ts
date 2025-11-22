import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { ShaderLanguage } from '@babylonjs/core/Materials/shaderLanguage';
import { Constants } from '@babylonjs/core/Engines/constants';
import type { Scene } from '@babylonjs/core/scene';
import { quadVertexWGSL, shaderUniforms } from './wgslShared';
import type { RenderComponent } from './types';
import type { VisualizationParams } from '../../state/params';

const tunnelWGSL = /* wgsl */ `
struct Uniforms {
  worldViewProjection : mat4x4<f32>;
  time : f32;
  param1 : f32;
  param2 : f32;
  param3 : f32;
  param4 : f32;
  param5 : f32;
  param6 : f32;
  param7 : f32;
};

@group(0) @binding(1) var<uniform> UniformBuffer : Uniforms;

struct FragmentInput {
  @builtin(position) position : vec4<f32>;
  @location(0) vUV : vec2<f32>;
  @location(1) vNormal : vec3<f32>;
};

@fragment
fn main(input : FragmentInput) -> @location(0) vec4<f32> {
  let uv = input.vUV * 2.0 - vec2<f32>(1.0);
  let aspect = UniformBuffer.param6;
  let p = vec2<f32>(uv.x * aspect, uv.y);
  let r = length(p);

  let drift = UniformBuffer.time * UniformBuffer.param2;
  let wave = fract(r * UniformBuffer.param1 - drift);
  let band = smoothstep(0.02, 0.0, abs(wave - 0.5));
  let taper = smoothstep(1.1, 0.2, r);
  let glow = pow(max(0.0, 1.0 - r * 1.5), 2.5);

  let strength = (band * (1.0 - taper) + glow * 0.4) * UniformBuffer.param3;
  let base = vec3<f32>(0.18, 0.48, 0.9) * (band + 0.2);
  let gold = vec3<f32>(0.8, 0.6, 0.2) * glow * 0.6;
  let color = base + gold;

  return vec4<f32>(color, clamp(strength, 0.0, 1.0));
}
`;

export function createTunnel(scene: Scene): RenderComponent {
  const material = new ShaderMaterial(
    'tunnelMat',
    scene,
    {
      vertexSource: quadVertexWGSL,
      fragmentSource: tunnelWGSL
    },
    {
      attributes: ['position', 'normal', 'uv'],
      uniforms: shaderUniforms,
      uniformBuffers: ['Scene', 'UniformBuffer'],
      shaderLanguage: ShaderLanguage.WGSL
    }
  );
  material.disableLighting = true;
  material.backFaceCulling = false;
  material.alphaMode = Constants.ALPHA_ADD;

  const plane = MeshBuilder.CreatePlane(
    'tunnelPlane',
    { size: 10, sideOrientation: Mesh.DOUBLESIDE },
    scene
  );
  plane.billboardMode = Mesh.BILLBOARDMODE_ALL;
  plane.material = material;
  plane.position = Vector3.Zero();

  let time = 0;

  return {
    update(params: VisualizationParams) {
      material.setFloat('param1', params.tunnelFrequency);
      material.setFloat('param2', params.tunnelSpeed);
      material.setFloat('param3', params.tunnelStrength);
      material.setFloat(
        'param6',
        scene.getEngine().getRenderWidth() / scene.getEngine().getRenderHeight()
      );
    },
    tick(deltaMs: number) {
      time += deltaMs * 0.001;
      material.setFloat('time', time);
    },
    dispose() {
      plane.dispose(false, true);
    }
  };
}
