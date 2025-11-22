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

fn hash(p : vec2<f32>) -> f32 {
  let h = sin(dot(p, vec2<f32>(23.17, 45.32))) * 12543.37;
  return fract(h);
}

@fragment
fn main(input : FragmentInput) -> @location(0) vec4<f32> {
  let uv = input.vUV * 2.0 - vec2<f32>(1.0);
  let aspect = UniformBuffer.param6;
  let scaled = vec2<f32>(uv.x * aspect, uv.y);
  let r = length(scaled);

  let noise = hash(floor(scaled * UniformBuffer.param2 + UniformBuffer.time * 0.1));
  let swirl = sin((scaled.x * 2.7 - scaled.y * 1.3) * 2.0 + UniformBuffer.time * 0.2);
  let cloud = smoothstep(1.2, 0.15, r + noise * 0.35);

  let depth = mix(0.08, UniformBuffer.param1, cloud);
  let tintA = vec3<f32>(0.02, 0.08, 0.25);
  let tintB = vec3<f32>(0.05, 0.2, 0.55);
  let hue = mix(tintA, tintB, clamp(cloud + swirl * 0.25, 0.0, 1.0));

  let glow = smoothstep(0.65, 0.05, r) * 0.5;
  let color = hue * depth + glow * vec3<f32>(0.05, 0.1, 0.3);
  let alpha = clamp(0.95 - r * 0.4, 0.2, 1.0);

  return vec4<f32>(color, alpha);
}
