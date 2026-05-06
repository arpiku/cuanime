import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { GemmCuboid } from "./scene/GemmCuboid";
import { BeamManager } from "./effects/BeamManager";
import { AnimationController } from "./animation/AnimationController";
import { AnimationStep } from "./animation/types";
import { PALETTE, lerpColor } from "./utils/colors";
import { startRecording, stopRecording } from "./utils/recording";

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let cuboid: GemmCuboid;
let beamManager: BeamManager;
let controller: AnimationController;
let composer: EffectComposer;
let clock: THREE.Clock;

let currentSize = 32;
let lastStepIndex = -1;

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
  camera.position.set(dist * 0.6, dist * 0.5, dist * 0.9);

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

  beamManager = new BeamManager(8);
  cuboid.group.add(beamManager.getObject());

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

  updateBeams(step);

  const stepInfo = document.getElementById("step-info");
  if (stepInfo) {
    stepInfo.textContent = `${step.description}  [${stepIndex + 1}/${totalSteps}]`;
  }
}

function updateBeams(step: AnimationStep): void {
  beamManager.hideAll();

  if (step.highlightA.length === 0 || step.highlightB.length === 0 || step.activeK === null) {
    return;
  }

  const aCell = step.highlightA[0];
  const bCell = step.highlightB[0];
  const cCell = step.highlightC[0];
  if (!aCell || !bCell || !cCell) return;

  const posA = cuboid.getCellWorldPosition(cuboid.faceA, aCell[0], aCell[1]);
  const posB = cuboid.getCellWorldPosition(cuboid.faceB, bCell[0], bCell[1]);
  const posC = cuboid.getCellWorldPosition(cuboid.faceC, cCell[0], cCell[1]);

  const beamAB = beamManager.getBeam(0);
  beamAB.setPath([posA.clone(), posC.clone()]);
  beamAB.line.visible = true;

  const beamBB = beamManager.getBeam(1);
  beamBB.setPath([posB.clone(), posC.clone()]);
  beamBB.line.visible = true;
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
    lastStepIndex = -1;
    const stepInfo = document.getElementById("step-info");
    if (stepInfo) stepInfo.textContent = "";
    btnPlay.textContent = "▶ Play";
  });

  algoSelect.addEventListener("change", () => {
    controller.setAlgorithm(algoSelect.value as "naive" | "wmma");
    lastStepIndex = -1;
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
    camera.position.set(dist * 0.6, dist * 0.5, dist * 0.9);
    controls.target.set(0, 0, 0);
    controls.update();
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

  composer.render();
}

init();