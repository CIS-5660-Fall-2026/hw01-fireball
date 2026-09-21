#version 300 es
precision highp float;

uniform mat4 u_Model;
uniform mat4 u_ModelInvTr;
uniform mat4 u_ViewProj;

uniform float u_Time;
uniform float u_Bulge;
uniform float u_NoiseScale;
uniform float u_NoiseAmp;
uniform int   u_Octaves;
uniform float u_FlameRise;
uniform float u_Pulse;

in vec4 vs_Pos;
in vec4 vs_Nor;

out vec4  fs_Nor;
out vec4  fs_Pos;
out vec4  fs_LightVec;
out float fs_Disp;
out float fs_Noise;
out float fs_Boom;

const vec4 lightPos = vec4(5.0, 5.0, 3.0, 1.0);

float bias(float b, float t) {
    return pow(t, log(b) / log(0.5));
}

float triangleWave(float x, float freq, float amp) {
    return abs(mod(x * freq, amp) - 0.5 * amp);
}

float sawtoothWave(float x, float freq, float amp) {
    return (x * freq - floor(x * freq)) * amp;
}

float impulse(float k, float x) {
    float h = k * x;
    return h * exp(1.0 - h);
}

float hash31(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
}

float valueNoise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y),
               mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}

float fbm(vec3 p, int octaves) {
    float sum = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    float norm = 0.0;
    for (int i = 0; i < 8; ++i) {
        if (i >= octaves) break;
        sum += amp * valueNoise3D(p * freq);
        norm += amp;
        freq *= 2.02;
        amp *= 0.5;
    }
    return sum / norm;
}

float displace(vec3 p, out float noiseOut, out float boomOut, out float upOut) {
    float t = u_Time;

    float low = sin(p.x * 1.6 + t * 0.8) * sin(p.y * 1.9 - t * 0.6)
              + 0.7 * sin(p.z * 2.3 + p.x * 0.7 + t * 1.1)
              + 0.8 * (smoothstep(0.0, 1.0, triangleWave(p.y + t * 0.25, 1.0, 2.0)) - 0.5);
    low *= 0.3 * u_Bulge;

    vec3 q = p * u_NoiseScale + vec3(t * 0.13, -t * 0.9, t * 0.07);
    float n = fbm(q, u_Octaves);
    noiseOut = n;
    float high = (n - 0.5) * 2.0 * u_NoiseAmp;

    float up = smoothstep(-0.2, 1.0, p.y);
    upOut = up;
    float flame = u_FlameRise * bias(0.3, up) * n * n * 1.5;

    float d = low + high + flame;

    float boom = 0.0;
    if (u_Pulse > 0.5) {
        float phase = sawtoothWave(t, 0.35, 1.0);
        boom = impulse(6.0, phase);
        d = d * (1.0 + 1.5 * boom) + 0.6 * boom;
    }
    boomOut = boom;
    return d;
}

vec3 surface(vec3 p, out float noiseOut, out float boomOut, out float dispOut) {
    float up;
    float d = displace(p, noiseOut, boomOut, up);
    dispOut = d;
    vec3 pos = p + p * d;
    pos.y += 0.35 * u_FlameRise * up * up * (0.5 + noiseOut);
    return pos;
}

void main()
{
    vec3 p = normalize(vs_Pos.xyz);
    vec3 n = normalize(vs_Nor.xyz);

    float noise, boom, d;
    vec3 displaced = surface(p, noise, boom, d);

    // finite-difference normal
    vec3 helper = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tng = normalize(cross(n, helper));
    vec3 btn = cross(n, tng);
    const float eps = 0.04;
    float dn, db, dd;
    vec3 pt = normalize(p + tng * eps);
    vec3 pb = normalize(p + btn * eps);
    vec3 dpt = surface(pt, dn, db, dd);
    vec3 dpb = surface(pb, dn, db, dd);
    vec3 newNor = normalize(cross(dpt - displaced, dpb - displaced));
    if (dot(newNor, n) < 0.0) newNor = -newNor;

    mat3 invTranspose = mat3(u_ModelInvTr);
    fs_Nor = vec4(normalize(invTranspose * newNor), 0.0);

    vec4 modelposition = u_Model * vec4(displaced, 1.0);
    fs_Pos = modelposition;
    fs_LightVec = lightPos - modelposition;
    fs_Disp = d;
    fs_Noise = noise;
    fs_Boom = boom;

    gl_Position = u_ViewProj * modelposition;
}
