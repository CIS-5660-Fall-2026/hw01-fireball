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
  unifColor: WebGLUniformLocation;
  unifInnerColor: WebGLUniformLocation;
  unifMiddleColor: WebGLUniformLocation;
  unifOuterColor: WebGLUniformLocation;
  unifHeadColor: WebGLUniformLocation;
  unifTime: WebGLUniformLocation;
  unifShapeAmplitude: WebGLUniformLocation;
  unifNoiseAmplitude: WebGLUniformLocation;
  unifNoiseOctaves: WebGLUniformLocation;
  unifRoilSpeed: WebGLUniformLocation;
  unifTailLength: WebGLUniformLocation;
  unifTailWidth: WebGLUniformLocation;
  unifResolution: WebGLUniformLocation;
  unifBackgroundSpeed: WebGLUniformLocation;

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
    this.unifColor      = gl.getUniformLocation(this.prog, "u_Color");
    this.unifInnerColor = gl.getUniformLocation(this.prog, "u_InnerColor");
    this.unifMiddleColor = gl.getUniformLocation(this.prog, "u_MiddleColor");
    this.unifOuterColor = gl.getUniformLocation(this.prog, "u_OuterColor");
    this.unifHeadColor = gl.getUniformLocation(this.prog, "u_HeadColor");
    this.unifTime       = gl.getUniformLocation(this.prog, "u_Time");
    this.unifShapeAmplitude = gl.getUniformLocation(this.prog, "u_ShapeAmplitude");
    this.unifNoiseAmplitude = gl.getUniformLocation(this.prog, "u_NoiseAmplitude");
    this.unifNoiseOctaves = gl.getUniformLocation(this.prog, "u_NoiseOctaves");
    this.unifRoilSpeed = gl.getUniformLocation(this.prog, "u_RoilSpeed");
    this.unifTailLength = gl.getUniformLocation(this.prog, "u_TailLength");
    this.unifTailWidth = gl.getUniformLocation(this.prog, "u_TailWidth");
    this.unifResolution = gl.getUniformLocation(this.prog, "u_Resolution");
    this.unifBackgroundSpeed = gl.getUniformLocation(this.prog, "u_BackgroundSpeed");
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

  setGeometryColor(color: vec4) {
    this.use();
    if (this.unifColor !== -1) {
      gl.uniform4fv(this.unifColor, color);
    }
  }

  setTime(time: number) {
    this.use();
    if (this.unifTime !== null) {
      gl.uniform1f(this.unifTime, time);
    }
  }

  setFireballParameters(
    shapeAmplitude: number,
    noiseAmplitude: number,
    noiseOctaves: number,
    roilSpeed: number,
    tailLength: number,
    tailWidth: number,
    innerColor: vec4,
    middleColor: vec4,
    outerColor: vec4,
    headColor: vec4,
  ) {
    this.use();
    if (this.unifShapeAmplitude !== null) {
      gl.uniform1f(this.unifShapeAmplitude, shapeAmplitude);
    }
    if (this.unifNoiseAmplitude !== null) {
      gl.uniform1f(this.unifNoiseAmplitude, noiseAmplitude);
    }
    if (this.unifNoiseOctaves !== null) {
      gl.uniform1i(this.unifNoiseOctaves, noiseOctaves);
    }
    if (this.unifRoilSpeed !== null) {
      gl.uniform1f(this.unifRoilSpeed, roilSpeed);
    }
    if (this.unifTailLength !== null) {
      gl.uniform1f(this.unifTailLength, tailLength);
    }
    if (this.unifTailWidth !== null) {
      gl.uniform1f(this.unifTailWidth, tailWidth);
    }
    if (this.unifInnerColor !== null) {
      gl.uniform3f(this.unifInnerColor, innerColor[0], innerColor[1], innerColor[2]);
    }
    if (this.unifMiddleColor !== null) {
      gl.uniform3f(this.unifMiddleColor, middleColor[0], middleColor[1], middleColor[2]);
    }
    if (this.unifOuterColor !== null) {
      gl.uniform3f(this.unifOuterColor, outerColor[0], outerColor[1], outerColor[2]);
    }
    if (this.unifHeadColor !== null) {
      gl.uniform3f(this.unifHeadColor, headColor[0], headColor[1], headColor[2]);
    }
  }

  setBackgroundParameters(width: number, height: number, speed: number) {
    this.use();
    if (this.unifResolution !== null) {
      gl.uniform2f(this.unifResolution, width, height);
    }
    if (this.unifBackgroundSpeed !== null) {
      gl.uniform1f(this.unifBackgroundSpeed, speed);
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
