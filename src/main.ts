import {vec2, vec3, mat4} from 'gl-matrix';
import Stats from 'stats-js';
import * as DAT from 'dat.gui';
import Icosphere from './geometry/Icosphere';
import Square from './geometry/Square';
import OpenGLRenderer from './rendering/gl/OpenGLRenderer';
import Camera from './Camera';
import {setGL, gl} from './globals';
import ShaderProgram, {Shader} from './rendering/gl/ShaderProgram';

import fireballVertSource from './shaders/fireball-vert.glsl?raw';
import fireballFragSource from './shaders/fireball-frag.glsl?raw';
import backgroundVertSource from './shaders/background-vert.glsl?raw';
import backgroundFragSource from './shaders/background-frag.glsl?raw';

const DEFAULTS = {
  tesselations: 6,
  speed: 1.0,
  bulge: 0.8,
  noiseScale: 2.2,
  noiseAmplitude: 0.28,
  octaves: 4,
  flameRise: 0.7,
  explodeLoop: false,
  background: true,
  coreColor: [255, 236, 150] as [number, number, number],
  midColor: [255, 122, 24] as [number, number, number],
  outerColor: [110, 8, 2] as [number, number, number],
};

const controls = {
  ...DEFAULTS,
  coreColor: [...DEFAULTS.coreColor] as [number, number, number],
  midColor: [...DEFAULTS.midColor] as [number, number, number],
  outerColor: [...DEFAULTS.outerColor] as [number, number, number],
  'Reset to Defaults': resetDefaults,
};

let icosphere: Icosphere;
let square: Square;
let prevTesselations: number = DEFAULTS.tesselations;
let gui: DAT.GUI;

function loadScene() {
  icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, controls.tesselations);
  icosphere.create();
  square = new Square(vec3.fromValues(0, 0, 0));
  square.create();
}

function resetDefaults() {
  for (const key of Object.keys(DEFAULTS) as Array<keyof typeof DEFAULTS>) {
    const v = DEFAULTS[key];
    (controls as any)[key] = Array.isArray(v) ? [...v] : v;
  }
  refreshGui(gui);
}

function refreshGui(g: DAT.GUI) {
  for (const c of g.__controllers) c.updateDisplay();
  for (const name of Object.keys(g.__folders)) refreshGui(g.__folders[name]);
}

function toVec3Color(c: [number, number, number]): vec3 {
  return vec3.fromValues(c[0] / 255, c[1] / 255, c[2] / 255);
}

function main() {
  const stats = Stats();
  stats.setMode(0);
  stats.domElement.style.position = 'absolute';
  stats.domElement.style.left = '0px';
  stats.domElement.style.top = '0px';
  document.body.appendChild(stats.domElement);

  gui = new DAT.GUI({width: 320});
  gui.add(controls, 'tesselations', 0, 8).step(1).name('Tesselations');
  gui.add(controls, 'speed', 0, 3).step(0.05).name('Speed');

  const shape = gui.addFolder('Shape');
  shape.add(controls, 'bulge', 0, 3).step(0.05).name('Bulge (low freq)');
  shape.add(controls, 'noiseScale', 0.5, 8).step(0.1).name('Noise Scale');
  shape.add(controls, 'noiseAmplitude', 0, 1).step(0.01).name('Noise Amplitude');
  shape.add(controls, 'octaves', 1, 8).step(1).name('Noise Octaves');
  shape.add(controls, 'flameRise', 0, 2).step(0.05).name('Flame Rise');
  shape.add(controls, 'explodeLoop').name('Explode Loop');
  shape.open();

  const color = gui.addFolder('Color');
  color.addColor(controls, 'coreColor').name('Core');
  color.addColor(controls, 'midColor').name('Mid');
  color.addColor(controls, 'outerColor').name('Outer');
  color.open();

  gui.add(controls, 'background').name('Background');
  gui.add(controls, 'Reset to Defaults');

  const canvas = <HTMLCanvasElement> document.getElementById('canvas');
  const glCtx = <WebGL2RenderingContext> canvas.getContext('webgl2');
  if (!glCtx) {
    alert('WebGL 2 not supported!');
  }
  setGL(glCtx);

  loadScene();

  const camera = new Camera(vec3.fromValues(0, 0, 5), vec3.fromValues(0, 0, 0));

  const renderer = new OpenGLRenderer(canvas);
  renderer.setClearColor(0.01, 0.01, 0.03, 1);
  gl.enable(gl.DEPTH_TEST);

  const fireball = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, fireballVertSource),
    new Shader(gl.FRAGMENT_SHADER, fireballFragSource),
  ]);

  const background = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, backgroundVertSource),
    new Shader(gl.FRAGMENT_SHADER, backgroundFragSource),
  ]);

  let time = 0;
  let lastMs = performance.now();

  const viewProj = mat4.create();
  const invViewProj = mat4.create();
  const resolution = vec2.create();

  function tick() {
    camera.update();
    stats.begin();

    const nowMs = performance.now();
    time += ((nowMs - lastMs) / 1000) * controls.speed;
    lastMs = nowMs;

    gl.viewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.clear();
    if (controls.tesselations != prevTesselations) {
      prevTesselations = controls.tesselations;
      icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, prevTesselations);
      icosphere.create();
    }

    mat4.multiply(viewProj, camera.projectionMatrix, camera.viewMatrix);
    mat4.invert(invViewProj, viewProj);
    vec2.set(resolution, window.innerWidth, window.innerHeight);
    const camPos: vec3 = camera.controls.eye;

    const coreCol = toVec3Color(controls.coreColor);
    const midCol = toVec3Color(controls.midColor);
    const outerCol = toVec3Color(controls.outerColor);

    if (controls.background) {
      background.setFloat('u_Time', time);
      background.setVec2('u_Resolution', resolution);
      background.setMat4('u_InvViewProj', invViewProj);
      background.setVec3('u_ColorMid', midCol);
      background.setVec3('u_ColorOuter', outerCol);
      gl.depthMask(false);
      renderer.render(camera, background, [square]);
      gl.depthMask(true);
    }

    fireball.setFloat('u_Time', time);
    fireball.setFloat('u_Bulge', controls.bulge);
    fireball.setFloat('u_NoiseScale', controls.noiseScale);
    fireball.setFloat('u_NoiseAmp', controls.noiseAmplitude);
    fireball.setInt('u_Octaves', controls.octaves);
    fireball.setFloat('u_FlameRise', controls.flameRise);
    fireball.setFloat('u_Pulse', controls.explodeLoop ? 1.0 : 0.0);
    fireball.setVec3('u_CamPos', camPos);
    fireball.setVec3('u_ColorCore', coreCol);
    fireball.setVec3('u_ColorMid', midCol);
    fireball.setVec3('u_ColorOuter', outerCol);
    renderer.render(camera, fireball, [icosphere]);

    stats.end();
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

  tick();
}

main();
