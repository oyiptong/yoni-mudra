export const quadVertexWGSL = /* wgsl */ `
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

// Babylon places ShaderMaterial's main UBO at binding(1) under the name UniformBuffer.
@group(0) @binding(1) var<uniform> UniformBuffer : Uniforms;

struct VertexInput {
  @location(0) position : vec3<f32>;
  @location(1) normal : vec3<f32>;
  @location(2) uv : vec2<f32>;
};

struct FragmentInput {
  @builtin(position) position : vec4<f32>;
  @location(0) vUV : vec2<f32>;
  @location(1) vNormal : vec3<f32>;
};

@vertex
fn main(input : VertexInput) -> FragmentInput {
  var output : FragmentInput;
  output.vUV = input.uv;
  output.vNormal = input.normal;
  output.position = UniformBuffer.worldViewProjection * vec4<f32>(input.position, 1.0);
  return output;
}
`;

export const shaderUniforms = [
  'worldViewProjection',
  'time',
  'param1',
  'param2',
  'param3',
  'param4',
  'param5',
  'param6',
  'param7'
];
