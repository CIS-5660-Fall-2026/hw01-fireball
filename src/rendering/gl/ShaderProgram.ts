import {vec4, mat4} from 'gl-matrix';
import Drawable from './Drawable';
import {gl} from '../../globals';

var activeProgram: WebGLProgram = null;

export class Shader {
  shader: WebGLShader;

  constructor(type: number, source: string) {
    this.shader = gl.createShader(type);
    gl.shaderSource(this.shader, source);
    gl.compileShader(this.shader);

    if (!gl.getShaderParameter(this.shader, gl.COMPILE_STATUS)) {
      throw gl.getShaderInfoLog(this.shader);
    }
  }
};

class ShaderProgram {
  prog: WebGLProgram;

  attrPos: number;
  attrNor: number;
  attrCol: number;

  unifModel: WebGLUniformLocation;
  unifModelInvTr: WebGLUniformLocation;
  unifViewProj: WebGLUniformLocation;
  unifColorPrimary: WebGLUniformLocation;
  unifColorSecondary: WebGLUniformLocation;
  unifTime: WebGLUniformLocation;

  unifOctaves: WebGLUniformLocation;
  unifFreqNoise: WebGLUniformLocation;
  unifAmpNoise:WebGLUniformLocation;
  unifFreqFlame: WebGLUniformLocation;
  unifAmpFlame: WebGLUniformLocation;

  constructor(shaders: Array<Shader>) {
    this.prog = gl.createProgram();

    for (let shader of shaders) {
      gl.attachShader(this.prog, shader.shader);
    }
    gl.linkProgram(this.prog);
    if (!gl.getProgramParameter(this.prog, gl.LINK_STATUS)) {
      throw gl.getProgramInfoLog(this.prog);
    }

    this.attrPos = gl.getAttribLocation(this.prog, "vs_Pos");
    this.attrNor = gl.getAttribLocation(this.prog, "vs_Nor");
    this.attrCol = gl.getAttribLocation(this.prog, "vs_Col");

    this.unifModel      = gl.getUniformLocation(this.prog, "u_Model");
    this.unifModelInvTr = gl.getUniformLocation(this.prog, "u_ModelInvTr");
    this.unifViewProj   = gl.getUniformLocation(this.prog, "u_ViewProj");
    this.unifColorPrimary = gl.getUniformLocation(this.prog, "u_ColorPrimary");
    this.unifColorSecondary = gl.getUniformLocation(this.prog, "u_ColorSecondary");
    this.unifTime       = gl.getUniformLocation(this.prog, "u_Time");

    this.unifOctaves = gl.getUniformLocation(this.prog, "u_Octaves");
    this.unifFreqNoise = gl.getUniformLocation(this.prog, "u_FreqNoise");
    this.unifAmpNoise = gl.getUniformLocation(this.prog, "u_AmpNoise");
    this.unifFreqFlame = gl.getUniformLocation(this.prog, "u_FreqFlame");
    this.unifAmpFlame = gl.getUniformLocation(this.prog, "u_AmpFlame");
  }

  use() {
    if (activeProgram !== this.prog) {
      gl.useProgram(this.prog);
      activeProgram = this.prog;
    }
  }

  setModelMatrix(model: mat4) {
    this.use();
    if (this.unifModel !== -1) {
      gl.uniformMatrix4fv(this.unifModel, false, model);
    }

    if (this.unifModelInvTr !== -1) {
      let modelinvtr: mat4 = mat4.create();
      mat4.transpose(modelinvtr, model);
      mat4.invert(modelinvtr, modelinvtr);
      gl.uniformMatrix4fv(this.unifModelInvTr, false, modelinvtr);
    }
  }

  setViewProjMatrix(vp: mat4) {
    this.use();
    if (this.unifViewProj !== -1) {
      gl.uniformMatrix4fv(this.unifViewProj, false, vp);
    }
  }

  setGeometryColor(colorPrimary: vec4, colorSecondary: vec4) {
    this.use();
    if (this.unifColorPrimary !== -1) {
      gl.uniform4fv(this.unifColorPrimary, colorPrimary);
    }
    if (this.unifColorSecondary !== -1) {
      gl.uniform4fv(this.unifColorSecondary, colorSecondary);
    }
  }

  setTime(time: number){
    this.use();
    if (this.unifTime !== -1) {
      gl.uniform1f(this.unifTime, time);
    }
  }

  setOctaves(octaves: number) {
    this.use();
    if(this.unifOctaves !== -1) {
      gl.uniform1i(this.unifOctaves, octaves);
    }
  }

  setNoise(freq: number, amp: number) {
    this.use();
    if (this.unifFreqNoise !== -1) {
      gl.uniform1f(this.unifFreqNoise, freq);
    }
    if (this.unifAmpNoise !== -1) {
      gl.uniform1f(this.unifAmpNoise, amp);
    }
  }

  setFlame(freq: number, amp: number) {
    this.use();
    if (this.unifFreqFlame !== -1) {
      gl.uniform1f(this.unifFreqFlame, freq);
    }
    if (this.unifAmpFlame !== -1) {
      gl.uniform1f(this.unifAmpFlame, amp);
    }
  }

  draw(d: Drawable) {
    this.use();

    if (this.attrPos != -1 && d.bindPos()) {
      gl.enableVertexAttribArray(this.attrPos);
      gl.vertexAttribPointer(this.attrPos, 4, gl.FLOAT, false, 0, 0);
    }

    if (this.attrNor != -1 && d.bindNor()) {
      gl.enableVertexAttribArray(this.attrNor);
      gl.vertexAttribPointer(this.attrNor, 4, gl.FLOAT, false, 0, 0);
    }

    d.bindIdx();
    gl.drawElements(d.drawMode(), d.elemCount(), gl.UNSIGNED_INT, 0);

    if (this.attrPos != -1) gl.disableVertexAttribArray(this.attrPos);
    if (this.attrNor != -1) gl.disableVertexAttribArray(this.attrNor);
  }
};

export default ShaderProgram;
