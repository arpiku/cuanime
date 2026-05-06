# cuanime

3D visualization of the GEMM (General Matrix Multiply) operation, animating how CUDA algorithms compute matrix multiplication.

Matrices A (m×k), B (k×n), and C (m×n) are rendered as three orthogonal faces of a cuboid in 3D space. Neon beams represent data flow from A and B through a convergence volume to C.

![Dark background with neon-lit matrix faces](https://img.shields.io/badge/style-neon%20dark-0a0a0f)

## Algorithms

| Mode | Description |
|------|-------------|
| **Naive GEMM** | Single element per step — one cell from each matrix, one small convergence cube |
| **Multi-thread** | Configurable 1–20 threads processing consecutive elements in a row; elongated convergence rod along the x-axis |
| **WMMA / Tensor Core** | Tile-based with configurable shapes (e.g. 16×16×16, 16×8×16, 32×8×16); asymmetric convergence cuboid |

## Controls

| Control | Action |
|---------|--------|
| Play / Pause | Start or pause animation (also **Space**) |
| Step | Advance one step (also **→**) |
| Reset | Restart animation (also **R**) |
| Algorithm | Switch between Naive, Multi-thread, WMMA |
| Speed | 0.5×–10× playback speed |
| Size | Matrix dimension (8–128) |
| Threads | Thread count for Multi-thread mode (1–20) |
| Shape | WGMMA tile shape (7 presets) |
| Record | Export animation as WebM video |

## 3D Layout

- **C face** (m×n, xy plane) — faces the camera
- **A face** (m×k, yz plane) — left wall
- **B face** (k×n, xz plane) — floor
- Beams travel perpendicular to their originating face through a convergence volume
- OrbitControls for rotate, zoom, pan

## Tech Stack

- [Three.js](https://threejs.org/) + TypeScript + [Vite](https://vitejs.dev/)
- InstancedMesh with ShaderMaterial for matrix cells
- UnrealBloomPass for neon glow
- MediaRecorder for WebM export

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in a browser.

## Build

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
├── main.ts                    # Entry point, render loop, UI, visualization logic
├── scene/
│   ├── MatrixFace.ts          # InstancedMesh grid per face
│   ├── GridLines.ts           # LineSegments grid overlay
│   ├── GemmCuboid.ts          # 3-face assembly with face gap + labels
│   └── FaceBorder.ts          # Colored perimeter border lines
├── animation/
│   ├── types.ts               # AnimationStep, Algorithm, WmmaShape, presets
│   ├── AnimationController.ts # Play/pause/step/speed state machine
│   ├── NaiveGemmAnimator.ts   # Naive GEMM lazy state machine
│   ├── MultiThreadGemmAnimator.ts # Row-parallel multi-thread state machine
│   └── WmmaGemmAnimator.ts    # WMMA tile-based state machine
├── effects/
│   ├── Beam.ts                # Neon beam line
│   ├── BeamManager.ts         # Beam object pool
│   └── ComputationCube.ts     # Translucent convergence volume
└── utils/
    ├── colors.ts              # Palette constants, lerpColor, hexToArray
    ├── labels.ts              # 3D text sprites
    └── recording.ts           # MediaRecorder WebM wrapper
```

## License

MIT