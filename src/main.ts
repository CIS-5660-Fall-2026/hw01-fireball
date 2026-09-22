import {vec3, vec4} from 'gl-matrix';
import Stats from 'stats-js';
import * as DAT from 'dat.gui';
import Icosphere from './geometry/Icosphere';
import Square from './geometry/Square';
import OpenGLRenderer from './rendering/gl/OpenGLRenderer';
import Camera from './Camera';
import {setGL} from './globals';
import ShaderProgram, {Shader} from './rendering/gl/ShaderProgram';

import lambertVertSource from './shaders/lambert-vert.glsl?raw';
import lambertFragSource from './shaders/lambert-frag.glsl?raw';
import backgroundVertSource from './shaders/background-vert.glsl?raw';
import backgroundFragSource from './shaders/background-frag.glsl?raw';

// Define an object with application parameters and button callbacks
// This will be referred to by dat.GUI's functions that add GUI elements.
let gui: DAT.GUI;

const FIREBALL_DEFAULTS = {
  tesselations: 5,
  shapeAmplitude: 0.03,
  noiseAmplitude: 0.3,
  noiseOctaves: 8,
  roilSpeed: 3.5,
  tailLength: 5.0,
  tailWidth: 0.25,
  backgroundSpeed: 3.0,
  ////////
  //baseColor: '#ff0000',
  //innerColor: '#de0202',
  //middleColor: '#ff2000',
  //outerColor: '#ffa600',
  //headColor: '#ffffbf',
  ////////
  //innerColor: '#de0202',
  //middleColor: '#ff2000',
  //outerColor: '#ffa600',
  //headColor: '#ffffbf',
  ////////
  innerColor: '#ff8484',
  middleColor: '#5faaff',
  outerColor: '#ffa600',  // #0096ff
  headColor: '#ffffbf',
};

const controls = {
  ...FIREBALL_DEFAULTS,
  'Load Scene': loadScene, // A function pointer, essentially
  'Reset Fireball': resetFireball,
};

let icosphere: Icosphere;
let square: Square;
let prevTesselations: number = FIREBALL_DEFAULTS.tesselations;

function resetFireball() {
  Object.assign(controls, FIREBALL_DEFAULTS);
  gui.updateDisplay();
}

function colorToVec4(hexColor: string): vec4 {  // helper for converting hex color to vec4
  const colorValue = Number.parseInt(hexColor.replace('#', ''), 16);
  return vec4.fromValues(
    ((colorValue >> 16) & 255) / 255,
    ((colorValue >> 8) & 255) / 255,
    (colorValue & 255) / 255,
    1,
  );
}

function loadScene() {
  icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, controls.tesselations);
  icosphere.create();
  square = new Square(vec3.fromValues(0, 0, 0));
  square.create();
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
  gui = new DAT.GUI({width: 360});
  gui.add(controls, 'tesselations', 0, 8).step(1).name('Tessellations');  // original spelling was wrong :P
  gui.add(controls, 'shapeAmplitude', 0.0, 0.5).step(0.01).name('Big Wave Amplitude');
  gui.add(controls, 'noiseAmplitude', 0.0, 1.0).step(0.05).name('FBM Amplitude');
  gui.add(controls, 'noiseOctaves', 1, 8).step(1).name('FBM Octaves');
  gui.add(controls, 'roilSpeed', 0.0, 6.0).step(0.25).name('Roil Speed');
  gui.add(controls, 'tailLength', 0.0, 8.0).step(0.25).name('Tail Length');
  gui.add(controls, 'tailWidth', 0.25, 1.0).step(0.25).name('Tail Width');
  //gui.addColor(controls, 'baseColor').name('Base Color');
  gui.addColor(controls, 'innerColor').name('Inner Layer Color');
  gui.addColor(controls, 'middleColor').name('Middle Layer Color');
  gui.addColor(controls, 'outerColor').name('Outer Layer Color');
  gui.addColor(controls, 'headColor').name('Head Color');
  gui.add(controls, 'backgroundSpeed', 0.0, 6.0).step(0.25).name('Travel Speed');

  gui.add(controls, 'Load Scene');
  gui.add(controls, 'Reset Fireball');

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

  const lambert = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, lambertVertSource),
    new Shader(gl.FRAGMENT_SHADER, lambertFragSource),
  ]);
  const background = new ShaderProgram([
    new Shader(gl.VERTEX_SHADER, backgroundVertSource),
    new Shader(gl.FRAGMENT_SHADER, backgroundFragSource),
  ]);

  const startTime = performance.now();

  // This function will be called every frame
  function tick() {
    camera.update();
    stats.begin();
    gl.viewport(0, 0, window.innerWidth, window.innerHeight);
    renderer.clear();
    if(controls.tesselations != prevTesselations)
    {
      prevTesselations = controls.tesselations;
      icosphere = new Icosphere(vec3.fromValues(0, 0, 0), 1, prevTesselations);
      icosphere.create();
    }
    const deltaTime = (performance.now() - startTime) * 0.001;

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    background.setTime(deltaTime);
    background.setBackgroundParameters(canvas.width, canvas.height, controls.backgroundSpeed);
    background.draw(square);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    lambert.setTime(deltaTime);
    lambert.setFireballParameters(
      controls.shapeAmplitude,
      controls.noiseAmplitude,
      controls.noiseOctaves,
      controls.roilSpeed,
      controls.tailLength,
      controls.tailWidth,
      colorToVec4(controls.innerColor),
      colorToVec4(controls.middleColor),
      colorToVec4(controls.outerColor),
      colorToVec4(controls.headColor),
    );

    renderer.render(camera, lambert, [
      icosphere,
      // square,
    ], // colorToVec4(controls.baseColor));
    colorToVec4('#ff0000'));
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
