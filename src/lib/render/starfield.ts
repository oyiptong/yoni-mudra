import { SolidParticleSystem } from '@babylonjs/core/Particles/solidParticleSystem';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';
import type { RenderComponent } from './types';
import type { VisualizationParams } from '../../state/params';

export function createStarfield(scene: Scene): RenderComponent {
  const sps = new SolidParticleSystem('starfieldSPS', scene, {
    isPickable: false,
    updatable: true // keep particle data so we can set positions/colors
  });

  const star = MeshBuilder.CreateSphere(
    'starParticle',
    { diameter: 0.06, segments: 1 },
    scene
  );
  star.isVisible = false;

  const starCount = 800;
  sps.addShape(star, starCount);
  star.dispose();

  sps.buildMesh();
  sps.mesh.alwaysSelectAsActiveMesh = true;
  sps.mesh.billboardMode = 0;

  const mat = new StandardMaterial('starfieldMat', scene);
  mat.disableLighting = true;
  mat.emissiveColor = new Color3(0.9, 0.95, 1.0);
  mat.alpha = 0.9;
  sps.mesh.material = mat;

  sps.mesh.position = Vector3.Zero();

  for (let p = 0; p < sps.nbParticles; p++) {
    const particle = sps.particles[p];
    if (!particle) continue;
    const dir = new Vector3(
      Math.random() * 2 - 1,
      Math.random() * 2 - 1,
      Math.random() * 2 - 1
    ).normalize();
    const distance = 40 + Math.random() * 55;
    particle.position = dir.scale(distance);
    const tint = 0.8 + Math.random() * 0.2;
    particle.color = new Color4(0.7 * tint, 0.8 * tint, tint, 1.0);
  }

  sps.setParticles();

  let rotationSpeed = 0.0006;

  return {
    update(params: VisualizationParams) {
      rotationSpeed = 0.0003 + params.autoRotateSpeed * 0.0008;
      mat.alpha = 0.65 + params.glowLevel * 0.4;
    },
    tick(deltaMs: number) {
      const dt = deltaMs;
      sps.mesh.rotation.y += rotationSpeed * dt;
      sps.mesh.rotation.x += rotationSpeed * 0.3 * dt;
    },
    dispose() {
      sps.mesh.dispose(false, true);
    }
  };
}
