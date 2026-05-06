export interface AnimationStep {
  highlightA: [number, number][];
  highlightB: [number, number][];
  highlightC: [number, number][];
  activeK: number | null;
  tileK: number | null;
  completedC: [number, number][];
  description: string;
}

export type Algorithm = "naive" | "multithread" | "wmma";

export interface WmmaShape {
  m: number;
  n: number;
  k: number;
}

export const WMMA_SHAPES: { label: string; shape: WmmaShape }[] = [
  { label: "16×16×16", shape: { m: 16, n: 16, k: 16 } },
  { label: "16×8×16", shape: { m: 16, n: 8, k: 16 } },
  { label: "8×32×16", shape: { m: 8, n: 32, k: 16 } },
  { label: "32×8×16", shape: { m: 32, n: 8, k: 16 } },
  { label: "16×16×8", shape: { m: 16, n: 16, k: 8 } },
  { label: "16×8×8", shape: { m: 16, n: 8, k: 8 } },
  { label: "8×32×8", shape: { m: 8, n: 32, k: 8 } },
];

export interface PlaybackState {
  playing: boolean;
  speed: number;
  algorithm: Algorithm;
  matrixSize: number;
  currentStep: number;
  totalSteps: number;
}