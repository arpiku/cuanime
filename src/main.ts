import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { GemmCuboid } from "./scene/GemmCuboid";
import { BeamManager } from "./effects/BeamManager";
import { ComputationCube } from "./effects/ComputationCube";
import { AnimationController } from "./animation/AnimationController";
import { AnimationStep, Algorithm, WmmaShape, WMMA_SHAPES } from "./animation/types";
import { PALETTE, lerpColor } from "./utils/colors";
import { startRecording, stopRecording } from "./utils/recording";

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let cuboid: GemmCuboid;
let beamManager: BeamManager;
let computationCube: ComputationCube;
let controller: AnimationController;
let composer: EffectComposer;
let clock: THREE.Clock;

let currentSize = 32;
let lastStepIndex = -1;
let currentAlgorithm: Algorithm = "naive";
let currentThreadCount = 4;
let currentWmmaShape: WmmaShape = { ...WMMA_SHAPES[0].shape };

function init(): void {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.background);

  camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    2000
  );
  const dist = currentSize * 1.2;
  camera.position.set(dist * 0.45, dist * 0.4, -dist * 0.8);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.body.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.8;
  controls.panSpeed = 0.8;
  controls.target.set(0, 0, 0);

  const ambientLight = new THREE.AmbientLight(0x404040, 2);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(10, 20, 15);
  scene.add(dirLight);

  cuboid = new GemmCuboid(currentSize, currentSize, currentSize);
  scene.add(cuboid.group);

  beamManager = new BeamManager(48);
  cuboid.group.add(beamManager.getObject());

  computationCube = new ComputationCube();
  cuboid.group.add(computationCube.group);

  controller = new AnimationController((step, stepIndex, totalSteps) => {
    applyStep(step, stepIndex, totalSteps);
  });

  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.6,
    0.3,
    0.85
  );
  composer.addPass(bloomPass);

  clock = new THREE.Clock();

  window.addEventListener("resize", onWindowResize);
  setupUI();

  animate();
}

function applyStep(step: AnimationStep, stepIndex: number, totalSteps: number): void {
  if (stepIndex === lastStepIndex) return;
  lastStepIndex = stepIndex;

  cuboid.resetAll();

  for (const [r, c] of step.completedC) {
    cuboid.faceC.setCellColor(r, c, lerpColor(PALETTE.highlightC, PALETTE.accumulateEnd, 0.6), 0.3);
  }

  if (step.highlightA.length > 0) {
    cuboid.faceA.setCellsColor(step.highlightA, PALETTE.highlightA, 1.0);
  }
  if (step.highlightB.length > 0) {
    cuboid.faceB.setCellsColor(step.highlightB, PALETTE.highlightB, 1.0);
  }
  if (step.highlightC.length > 0) {
    const emissive = step.activeK !== null ? 0.5 : 1.0;
    cuboid.faceC.setCellsColor(step.highlightC, PALETTE.highlightC, emissive);
  }

  updateVisualization(step);

  const stepInfo = document.getElementById("step-info");
  if (stepInfo) {
    stepInfo.textContent = `${step.description}  [${stepIndex + 1}/${totalSteps}]`;
  }
}

function updateVisualization(step: AnimationStep): void {
  beamManager.hideAll();

  if (currentAlgorithm === "naive" && step.activeK !== null) {
    updateNaiveVisualization(step);
  } else if (currentAlgorithm === "multithread" && step.activeK !== null) {
    updateMultiThreadVisualization(step);
  } else if (currentAlgorithm === "wmma" && step.tileK !== null) {
    updateWmmaVisualization(step);
  } else {
    computationCube.hide();
  }
}

function updateNaiveVisualization(step: AnimationStep): void {
  if (step.highlightA.length === 0 || step.highlightB.length === 0) {
    computationCube.hide();
    return;
  }

  const [i, k] = step.highlightA[0];
  const [, j] = step.highlightB[0];
  const [ci, cj] = step.highlightC[0];
  if (ci === undefined || cj === undefined) {
    computationCube.hide();
    return;
  }

  const posA = cuboid.getCellWorldPosition(cuboid.faceA, i, k);
  const posB = cuboid.getCellWorldPosition(cuboid.faceB, k, j);
  const posC = cuboid.getCellWorldPosition(cuboid.faceC, ci, cj);

  const convergence = new THREE.Vector3(posC.x, posC.y, posA.z);

  const cellSize = 1;
  const cubeSize = new THREE.Vector3(cellSize, cellSize, cellSize);
  computationCube.show(convergence, cubeSize);

  const beamA = beamManager.getBeam(0);
  beamA.setPath([posA.clone(), convergence.clone()]);
  beamA.line.visible = true;

  const beamB = beamManager.getBeam(1);
  beamB.setPath([posB.clone(), convergence.clone()]);
  beamB.line.visible = true;

  const beamC = beamManager.getBeam(2);
  beamC.setPath([convergence.clone(), posC.clone()]);
  beamC.line.visible = true;
}

function updateMultiThreadVisualization(step: AnimationStep): void {
  if (step.highlightA.length === 0 || step.highlightB.length === 0 || step.highlightC.length === 0) {
    computationCube.hide();
    return;
  }

  const [i, k] = step.highlightA[0];

  const bCols = step.highlightB.map(c => c[1]);
  const cCols = step.highlightC.map(c => c[1]);

  const posA = cuboid.getCellWorldPosition(cuboid.faceA, i, k);

  const posB_first = cuboid.getCellWorldPosition(cuboid.faceB, k, bCols[0]);
  const posB_last = cuboid.getCellWorldPosition(cuboid.faceB, k, bCols[bCols.length - 1]);
  const posC_first = cuboid.getCellWorldPosition(cuboid.faceC, i, cCols[0]);
  const posC_last = cuboid.getCellWorldPosition(cuboid.faceC, i, cCols[cCols.length - 1]);

  const cs = cuboid.faceC.cellSize;
  const numThreads = cCols.length;

  const xMin = Math.min(posC_first.x, posC_last.x);
  const xMax = Math.max(posC_first.x, posC_last.x);
  const yCenter = posA.y;
  const zCenter = posA.z;

  const rodSize = new THREE.Vector3(
    xMax - xMin + cs,
    cs,
    cs
  );
  const rodCenter = new THREE.Vector3(
    (xMin + xMax) / 2,
    yCenter,
    zCenter
  );

  computationCube.show(rodCenter, rodSize);

  const xMinFace = rodCenter.x - rodSize.x / 2;
  const yMinFace = rodCenter.y - rodSize.y / 2;
  const zMaxFace = rodCenter.z + rodSize.z / 2;

  const beamA = beamManager.getBeam(0);
  const aConvPoint = new THREE.Vector3(xMinFace, posA.y, posA.z);
  beamA.setPath([posA.clone(), aConvPoint]);
  beamA.line.visible = true;

  let beamIdx = 1;
  for (let t = 0; t < numThreads; t++) {
    const posB_t = cuboid.getCellWorldPosition(cuboid.faceB, k, bCols[t]);
    const bConvPoint = new THREE.Vector3(posB_t.x, yMinFace, posB_t.z);
    const beamB = beamManager.getBeam(beamIdx++);
    beamB.setPath([posB_t.clone(), bConvPoint]);
    beamB.line.visible = true;
  }

  for (let t = 0; t < numThreads; t++) {
    const posC_t = cuboid.getCellWorldPosition(cuboid.faceC, i, cCols[t]);
    const cConvPoint = new THREE.Vector3(posC_t.x, posC_t.y, zMaxFace);
    const beamC = beamManager.getBeam(beamIdx++);
    beamC.setPath([cConvPoint, posC_t.clone()]);
    beamC.line.visible = true;
  }
}

function updateWmmaVisualization(animStep: AnimationStep): void {
  if (animStep.highlightA.length === 0 || animStep.highlightB.length === 0) {
    computationCube.hide();
    return;
  }

  const aRows = animStep.highlightA.map(c => c[0]);
  const aCols = animStep.highlightA.map(c => c[1]);
  const bRows = animStep.highlightB.map(c => c[0]);
  const bCols = animStep.highlightB.map(c => c[1]);
  const cRows = animStep.highlightC.map(c => c[0]);
  const cCols = animStep.highlightC.map(c => c[1]);

  const aRowMin = Math.min(...aRows);
  const aRowMax = Math.max(...aRows);
  const aColMin = Math.min(...aCols);
  const aColMax = Math.max(...aCols);
  const bRowMin = Math.min(...bRows);
  const bRowMax = Math.max(...bRows);
  const bColMin = Math.min(...bCols);
  const bColMax = Math.max(...bCols);
  const cRowMin = Math.min(...cRows);
  const cRowMax = Math.max(...cRows);
  const cColMin = Math.min(...cCols);
  const cColMax = Math.max(...cCols);

  const cCorners = [
    cuboid.getCellWorldPosition(cuboid.faceC, cRowMin, cColMin),
    cuboid.getCellWorldPosition(cuboid.faceC, cRowMin, cColMax),
    cuboid.getCellWorldPosition(cuboid.faceC, cRowMax, cColMin),
    cuboid.getCellWorldPosition(cuboid.faceC, cRowMax, cColMax),
  ];

  const aCorners = [
    cuboid.getCellWorldPosition(cuboid.faceA, aRowMin, aColMin),
    cuboid.getCellWorldPosition(cuboid.faceA, aRowMin, aColMax),
    cuboid.getCellWorldPosition(cuboid.faceA, aRowMax, aColMin),
    cuboid.getCellWorldPosition(cuboid.faceA, aRowMax, aColMax),
  ];

  const bCorners = [
    cuboid.getCellWorldPosition(cuboid.faceB, bRowMin, bColMin),
    cuboid.getCellWorldPosition(cuboid.faceB, bRowMin, bColMax),
    cuboid.getCellWorldPosition(cuboid.faceB, bRowMax, bColMin),
    cuboid.getCellWorldPosition(cuboid.faceB, bRowMax, bColMax),
  ];

  const xMin = Math.min(cCorners[0].x, cCorners[2].x);
  const xMax = Math.max(cCorners[1].x, cCorners[3].x);
  const yMin = Math.min(cCorners[2].y, cCorners[3].y);
  const yMax = Math.max(cCorners[0].y, cCorners[1].y);
  const zMin = Math.min(aCorners[1].z, aCorners[3].z);
  const zMax = Math.max(aCorners[0].z, aCorners[2].z);

  const cs = cuboid.faceC.cellSize;
  const convergenceCenter = new THREE.Vector3(
    (xMin + xMax) / 2,
    (yMin + yMax) / 2,
    (zMin + zMax) / 2
  );
  const cuboidSize = new THREE.Vector3(
    xMax - xMin + cs,
    yMax - yMin + cs,
    zMax - zMin + cs
  );

  computationCube.show(convergenceCenter, cuboidSize);

  const aConv = [
    new THREE.Vector3(xMin, aCorners[0].y, aCorners[0].z),
    new THREE.Vector3(xMin, aCorners[1].y, aCorners[1].z),
    new THREE.Vector3(xMin, aCorners[2].y, aCorners[2].z),
    new THREE.Vector3(xMin, aCorners[3].y, aCorners[3].z),
  ];

  const bConv = [
    new THREE.Vector3(bCorners[0].x, yMin, bCorners[0].z),
    new THREE.Vector3(bCorners[1].x, yMin, bCorners[1].z),
    new THREE.Vector3(bCorners[2].x, yMin, bCorners[2].z),
    new THREE.Vector3(bCorners[3].x, yMin, bCorners[3].z),
  ];

  const cConv = [
    new THREE.Vector3(cCorners[0].x, cCorners[0].y, zMax),
    new THREE.Vector3(cCorners[1].x, cCorners[1].y, zMax),
    new THREE.Vector3(cCorners[2].x, cCorners[2].y, zMax),
    new THREE.Vector3(cCorners[3].x, cCorners[3].y, zMax),
  ];

  let beamIdx = 0;
  for (let i = 0; i < 4; i++) {
    const beamA = beamManager.getBeam(beamIdx++);
    beamA.setPath([aCorners[i].clone(), aConv[i].clone()]);
    beamA.line.visible = true;

    const beamB = beamManager.getBeam(beamIdx++);
    beamB.setPath([bCorners[i].clone(), bConv[i].clone()]);
    beamB.line.visible = true;

    const beamC = beamManager.getBeam(beamIdx++);
    beamC.setPath([cConv[i].clone(), cCorners[i].clone()]);
    beamC.line.visible = true;
  }
}

function setupUI(): void {
  const btnPlay = document.getElementById("btn-play") as HTMLButtonElement;
  const btnStep = document.getElementById("btn-step") as HTMLButtonElement;
  const btnReset = document.getElementById("btn-reset") as HTMLButtonElement;
  const algoSelect = document.getElementById("algo-select") as HTMLSelectElement;
  const speedSlider = document.getElementById("speed-slider") as HTMLInputElement;
  const speedVal = document.getElementById("speed-val") as HTMLSpanElement;
  const sizeSlider = document.getElementById("size-slider") as HTMLInputElement;
  const sizeVal = document.getElementById("size-val") as HTMLSpanElement;
  const btnRecord = document.getElementById("btn-record") as HTMLButtonElement;
  const recIndicator = document.getElementById("recording-indicator") as HTMLDivElement;

  const threadRow = document.getElementById("thread-row") as HTMLDivElement;
  const threadSlider = document.getElementById("thread-slider") as HTMLInputElement;
  const threadVal = document.getElementById("thread-val") as HTMLSpanElement;

  const wmmaRow = document.getElementById("wmma-row") as HTMLDivElement;
  const wmmaShapeSelect = document.getElementById("wmma-shape") as HTMLSelectElement;

  function updateConditionalUI(): void {
    if (threadRow) threadRow.style.display = currentAlgorithm === "multithread" ? "flex" : "none";
    if (wmmaRow) wmmaRow.style.display = currentAlgorithm === "wmma" ? "flex" : "none";
  }

  updateConditionalUI();

  btnPlay.addEventListener("click", () => {
    if (controller.isFinished()) {
      controller.reset();
    }
    controller.togglePlay();
    btnPlay.textContent = controller.playing ? "⏸ Pause" : "▶ Play";
  });

  btnStep.addEventListener("click", () => {
    controller.pause();
    controller.stepForward();
    btnPlay.textContent = "▶ Play";
  });

  btnReset.addEventListener("click", () => {
    controller.reset();
    cuboid.resetAll();
    beamManager.hideAll();
    computationCube.hide();
    lastStepIndex = -1;
    const stepInfo = document.getElementById("step-info");
    if (stepInfo) stepInfo.textContent = "";
    btnPlay.textContent = "▶ Play";
  });

  algoSelect.addEventListener("change", () => {
    currentAlgorithm = algoSelect.value as Algorithm;
    controller.setAlgorithm(currentAlgorithm);
    lastStepIndex = -1;
    updateConditionalUI();
  });

  speedSlider.addEventListener("input", () => {
    const val = parseFloat(speedSlider.value);
    controller.setSpeed(val);
    speedVal.textContent = `${val}x`;
  });

  sizeSlider.addEventListener("input", () => {
    const val = parseInt(sizeSlider.value);
    sizeVal.textContent = `${val}`;
  });

  sizeSlider.addEventListener("change", () => {
    const val = parseInt(sizeSlider.value);
    currentSize = val;
    controller.setMatrixSize(val);
    cuboid.resize(val, val, val);
    lastStepIndex = -1;

    const dist = val * 1.2;
    camera.position.set(dist * 0.45, dist * 0.4, -dist * 0.8);
    controls.target.set(0, 0, 0);
    controls.update();
  });

  threadSlider.addEventListener("input", () => {
    const val = parseInt(threadSlider.value);
    threadVal.textContent = `${val}`;
  });

  threadSlider.addEventListener("change", () => {
    const val = parseInt(threadSlider.value);
    currentThreadCount = val;
    controller.setThreadCount(val);
    lastStepIndex = -1;
  });

  wmmaShapeSelect.addEventListener("change", () => {
    const selected = wmmaShapeSelect.value;
    const parts = selected.split(",").map(Number);
    currentWmmaShape = { m: parts[0], n: parts[1], k: parts[2] };
    controller.setWmmaShape(currentWmmaShape);
    lastStepIndex = -1;
  });

  let recording = false;
  btnRecord.addEventListener("click", () => {
    if (!recording) {
      startRecording(renderer.domElement);
      recording = true;
      btnRecord.textContent = "⏹ Stop";
      recIndicator.style.display = "block";
    } else {
      stopRecording();
      recording = false;
      btnRecord.textContent = "⏺ Record";
      recIndicator.style.display = "none";
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      if (controller.isFinished()) {
        controller.reset();
      }
      controller.togglePlay();
      btnPlay.textContent = controller.playing ? "⏸ Pause" : "▶ Play";
    } else if (e.code === "ArrowRight") {
      e.preventDefault();
      controller.pause();
      controller.stepForward();
      btnPlay.textContent = "▶ Play";
    } else if (e.code === "KeyR") {
      controller.reset();
      cuboid.resetAll();
      beamManager.hideAll();
      computationCube.hide();
      lastStepIndex = -1;
      btnPlay.textContent = "▶ Play";
    }
  });
}

function onWindowResize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
}

function animate(): void {
  requestAnimationFrame(animate);

  const dt = clock.getDelta();
  controls.update();
  controller.update(dt);

  for (const beam of beamManager.beams) {
    if (beam.line.visible) {
      beam.updateProgress(0.5 + 0.5 * Math.sin(performance.now() * 0.008));
    }
  }

  if (computationCube.isVisible()) {
    computationCube.update();
  }

  composer.render();
}

init();