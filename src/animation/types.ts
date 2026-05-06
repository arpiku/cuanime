export interface AnimationStep {
  highlightA: [number, number][];
  highlightB: [number, number][];
  highlightC: [number, number][];
  activeK: number | null;
  tileK: number | null;
  completedC: [number, number][];
  description: string;
}

export type Algorithm = "naive" | "wmma";

export interface PlaybackState {
  playing: boolean;
  speed: number;
  algorithm: Algorithm;
  matrixSize: number;
  currentStep: number;
  totalSteps: number;
}