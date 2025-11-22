import type { VisualizationParams } from '../../state/params';

export type RenderComponent = {
  update: (params: VisualizationParams) => void;
  tick?: (deltaMs: number, params: VisualizationParams) => void;
  dispose: () => void;
};
