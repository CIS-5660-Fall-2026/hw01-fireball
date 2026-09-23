import {vec3} from 'gl-matrix';
import Stats from 'stats-js';
import * as DAT from 'dat.gui';
import Icosphere from './geometry/Icosphere';
import Square from './geometry/Square';
import OpenGLRenderer from './rendering/gl/OpenGLRenderer';
import Camera from './Camera';
import {setGL} from './globals';
import ShaderProgram, {Shader} from './rendering/gl/ShaderProgram';

import baseVertSource from './shaders/base-vert.glsl?raw';
import baseFragSource from './shaders/base-frag.glsl?raw';
import shellFragSource from './shaders/shell-frag.glsl?raw';
import effectFragSource from './shaders/effect-frag.glsl?raw';
import bgVertSource from './shaders/background-vert.glsl?raw';
import bgFragSource from './shaders/background-frag.glsl?raw';

const defaultTesselations = 5;
const defaultOctaves = 5;
const defaultShellRadius = 1.05;
const defaultEffectRadius = 1.25;
const defaultBright: [number, number, number] = [255, 241, 84];
const defaultMid: [number, number, number] = [255, 115, 46];
const defaultDark: [number, number, number] = [255, 52, 64];
const altBright: [number, number, number] = [85, 255, 173];
const altMid: [number, number, number] = [46, 175, 255];
const altDark: [number, number, number] = [77, 53, 255];

// Define an object with application parameters and button callbacks
// This will be referred to by dat.GUI's functions that add GUI elements.
const controls = {
  tesselations: defaultTesselations,
  octaves: defaultOctaves,
  bright: [255, 241, 84],
  mid: [255, 115, 46],
  dark: [255, 52, 64],
  shellRadius: defaultShellRadius,
  effectRadius: defaultEffectRadius,
  'default settings': resetControls,
  'alternate colors': altColors,
  'Load Scene': loadScene, // A function pointer, essentially
};

let icosphere: Icosphere;
let shellSphere: Icosphere;
let effectSphere: Icosphere;
let bgSphere: Icosphere;
let prevTesselations: number = controls.tesselations;
let prevShellRadius: number = controls.shellRadius;
let prevEffectRadius: number = controls.effectRadius;

let gui: DAT.GUI;

function loadScene() {
  icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, controls.tesselations);
  icosphere.create();
  shellSphere = new Icosphere(vec3.fromValues(0, 0, 0), controls.shellRadius, controls.tesselations);
  shellSphere.create();
  effectSphere = new Icosphere(vec3.fromValues(0, 0, 0), controls.effectRadius, controls.tesselations);
  effectSphere.create();

  bgSphere = new Icosphere(vec3.fromValues(0, 0, 0), 100, 5);
  bgSphere.create();
}

function resetControls() {
  controls.tesselations = defaultTesselations;
  controls.octaves = defaultOctaves;
  controls.shellRadius = defaultShellRadius;
  controls.effectRadius = defaultEffectRadius;

  controls.bright = defaultBright;
  controls.mid = defaultMid;
  controls.dark = defaultDark;

  for (const controller of gui.__controllers) {
    controller.updateDisplay();
  }
}

function altColors() {
  resetControls();

  controls.bright = altBright;
  controls.mid = altMid;
  controls.dark = altDark;

  for (const controller of gui.__controllers) {
    controller.updateDisplay();
  }
}

function main() {
  // Initial display for framerate
  const stats = Stats();
  stats.setMode(0);
  stats.domElement.style.position = 'absolute';
  stats.domElement.style.left = '0px';
  stats.domElement.style.top = '0px';
  document.body.appendChild(stats.domElement);

  // Add controls to the gui
  gui = new DAT.GUI();
  gui.add(controls, 'tesselations', 0, 8).step(1);
  gui.add(controls, 'octaves', 1, 10).step(1);
  gui.addColor(controls, 'bright');
  gui.addColor(controls, 'mid');
  gui.addColor(controls, 'dark');
  gui.add(controls, 'shellRadius', 1.0, 2.0).step(0.01);
  gui.add(controls, 'effectRadius', 1.0, 2.0).step(0.01);
  gui.add(controls, 'default settings');
  gui.add(controls, 'alternate colors');
  //gui.add(controls, 'Load Scene');

  for (const controller of gui.__controllers) {
    controller.updateDisplay();
  }

  // get canvas and webgl context
  const canvas = <HTMLCanvasElement> document.getElementById('canvas');
  const gl = <WebGL2RenderingContext> canvas.getContext('webgl2');
  if (!gl) {
    alert('WebGL 2 not supported!');
  }
  // `setGL` is a function imported above which sets the value of `gl` in the `globals.ts` module.
  // Later, we can import `gl` from `globals.ts` to access it
  setGL(gl);

  // Initial call to load scene
  loadScene();

  const camera = new Camera(vec3.fromValues(0, 0, 5), vec3.fromValues(0, 0, 0));

  const renderer = new OpenGLRenderer(canvas);
  renderer.setClearColor(0.2, 0.2, 0.2, 1);
  gl.enable(gl.DEPTH_TEST);

  const base = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, baseVertSource),
    new Shader(gl.FRAGMENT_SHADER, baseFragSource),
  ]);
  const shell = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, baseVertSource),
    new Shader(gl.FRAGMENT_SHADER, shellFragSource),
  ]);
  const effect = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, baseVertSource),
    new Shader(gl.FRAGMENT_SHADER, effectFragSource),
  ]);
  const bg = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, bgVertSource),
    new Shader(gl.FRAGMENT_SHADER, bgFragSource),
  ]);

  let lastTime = 0.0;
  let time = 0.0;

  // This function will be called every frame
  function tick(currentTime: number = 0) {
    currentTime *= 0.001;
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;
    time += deltaTime;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    camera.update();
    stats.begin();
    gl.viewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.clear();

    let currentBright = vec3.fromValues(controls.bright[0] / 255.0, controls.bright[1] / 255.0, controls.bright[2] / 255.0);
    let currentMid = vec3.fromValues(controls.mid[0] / 255.0, controls.mid[1] / 255.0, controls.mid[2] / 255.0);
    let currentDark = vec3.fromValues(controls.dark[0] / 255.0, controls.dark[1] / 255.0, controls.dark[2] / 255.0);
    
    bg.setColors(currentBright, currentMid, currentDark);
    base.setOctaves(controls.octaves);
    base.setVertOctaves(6);
    base.setColors(currentBright, currentMid, currentDark);
    shell.setOctaves(controls.octaves);
    shell.setVertOctaves(4);
    shell.setColors(currentBright, currentMid, currentDark);
    effect.setOctaves(controls.octaves);
    effect.setVertOctaves(2);
    effect.setColors(currentBright, currentMid, currentDark);

    if (controls.tesselations != prevTesselations || controls.shellRadius != prevShellRadius || controls.effectRadius != prevEffectRadius)
    {
      prevTesselations = controls.tesselations;
      prevShellRadius = controls.shellRadius;
      prevEffectRadius = controls.effectRadius;
      icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, prevTesselations);
      icosphere.create();
      shellSphere = new Icosphere(vec3.fromValues(0, 0, 0), prevShellRadius, prevTesselations);
      shellSphere.create();
      effectSphere = new Icosphere(vec3.fromValues(0, 0, 0), prevEffectRadius, prevTesselations);
      effectSphere.create();
    }

    renderer.render(camera, [bg, base, shell, effect], [[bgSphere], [icosphere], [shellSphere], [effectSphere]], time);
    stats.end();

    // Tell the browser to call `tick` again whenever it renders a new frame
    requestAnimationFrame(tick);
  }

  window.addEventListener('resize', function() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.setAspectRatio(window.innerWidth / window.innerHeight);
    camera.updateProjectionMatrix();
  }, false);

  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.setAspectRatio(window.innerWidth / window.innerHeight);
  camera.updateProjectionMatrix();

  // Start the render loop
  tick();
}

main();
