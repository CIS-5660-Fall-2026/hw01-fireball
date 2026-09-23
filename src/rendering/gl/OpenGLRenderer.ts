import {mat4, vec3, vec4} from 'gl-matrix';
import Drawable from './Drawable';
import Camera from '../../Camera';
import {gl} from '../../globals';
import ShaderProgram from './ShaderProgram';

// In this file, `gl` is accessible because it is imported above
class OpenGLRenderer {
  constructor(public canvas: HTMLCanvasElement) {
  }

  setClearColor(r: number, g: number, b: number, a: number) {
    gl.clearColor(r, g, b, a);
  }

  setSize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  clear() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  render(camera: Camera, progs: Array<ShaderProgram>, drawables: Array<Array<Drawable>>,
                         time: GLfloat) {
    let model = mat4.create();
    let viewProj = mat4.create();
    let color = vec4.fromValues(1, 0, 0, 1);

    mat4.identity(model);
    mat4.multiply(viewProj, camera.projectionMatrix, camera.viewMatrix);

    for (let i = 0; i < progs.length; i++) {
      let prog = progs[i];
      prog.setModelMatrix(model);
      prog.setViewProjMatrix(viewProj);
      prog.setGeometryColor(color);
      prog.setTime(time);
      prog.setCamPos(vec3.fromValues(camera.controls.eye[0], camera.controls.eye[1], camera.controls.eye[2]));
      for (let drawable of drawables[i]) {
        prog.draw(drawable);
      }
    }
  }
};

export default OpenGLRenderer;
