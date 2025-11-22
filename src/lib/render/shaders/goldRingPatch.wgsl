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
  let h = sin(dot(p, vec2<f32>(12.9898, 78.233))) * 43758.5453;
  return fract(h);
}

fn noise(p : vec2<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let a = hash(i);
  let b = hash(i + vec2<f32>(1.0, 0.0));
  let c = hash(i + vec2<f32>(0.0, 1.0));
  let d = hash(i + vec2<f32>(1.0, 1.0));
  let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

@fragment
fn main(input : FragmentInput) -> @location(0) vec4<f32> {
  let uv = input.vUV * 2.0 - vec2<f32>(1.0);
  let aspect = UniformBuffer.param6;
  let p = vec2<f32>(uv.x * aspect, uv.y);
  let r = length(p);

  let radius = UniformBuffer.param1;
  let width = UniformBuffer.param2;
  let intensity = UniformBuffer.param4;
  let patchiness = UniformBuffer.param3;

  let band = smoothstep(radius + width, radius, r) * smoothstep(radius - width, radius, r);

  let flow = UniformBuffer.time * 0.6;
  let grain = noise(p * (4.0 + patchiness * 8.0) + flow);
  let gaps = smoothstep(0.0, 1.0, grain * (0.3 + patchiness * 0.8));

  let soft = smoothstep(1.2, 0.4, r);
  let glow = (band * gaps + soft * 0.2) * intensity;

  let inner = vec3<f32>(0.95, 0.72, 0.25);
  let outer = vec3<f32>(0.9, 0.55, 0.1);
  let color = mix(inner, outer, noise(p * 2.5 + flow)) * glow;
  let alpha = clamp(glow, 0.0, 1.0);

  return vec4<f32>(color, alpha);
}
