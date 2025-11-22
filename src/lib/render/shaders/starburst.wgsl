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
  let h = sin(dot(p, vec2<f32>(41.0, 289.0))) * 42558.5453;
  return fract(h);
}

@fragment
fn main(input : FragmentInput) -> @location(0) vec4<f32> {
  let uv = input.vUV * 2.0 - vec2<f32>(1.0);
  let aspect = UniformBuffer.param6;
  let p = vec2<f32>(uv.x * aspect, uv.y);
  let r = length(p);

  let rays = sin(atan2(p.y, p.x) * (6.0 + UniformBuffer.param2 * 6.0) + UniformBuffer.time * UniformBuffer.param3);
  let twinkle = hash(p * 40.0 + uniforms.time * 0.5) * 0.5 + 0.5;

  let core = exp(-r * (6.0 + UniformBuffer.param1 * 8.0));
  let halo = pow(max(0.0, 1.0 - r * 2.0), 2.5);
  let streaks = pow(abs(rays), 3.5) * (1.0 - r) * UniformBuffer.param4;

  let base = (core + halo + streaks) * (UniformBuffer.param5 + twinkle * 0.4);
  let color = mix(vec3<f32>(0.95, 0.85, 0.55), vec3<f32>(0.35, 0.65, 0.95), UniformBuffer.param7);
  let alpha = clamp(base, 0.0, 1.0);

  return vec4<f32>(color * base, alpha);
}
