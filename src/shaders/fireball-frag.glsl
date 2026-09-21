#version 300 es
precision highp float;

uniform float u_Time;
uniform vec3  u_CamPos;
uniform vec3  u_ColorCore;
uniform vec3  u_ColorMid;
uniform vec3  u_ColorOuter;

in vec4  fs_Nor;
in vec4  fs_Pos;
in vec4  fs_LightVec;
in float fs_Disp;
in float fs_Noise;
in float fs_Boom;

out vec4 out_Col;

float bias(float b, float t) {
    return pow(t, log(b) / log(0.5));
}

float gain(float g, float t) {
    return t < 0.5 ? bias(1.0 - g, 2.0 * t) * 0.5
                   : 1.0 - bias(1.0 - g, 2.0 - 2.0 * t) * 0.5;
}

float sawtoothWave(float x, float freq, float amp) {
    return (x * freq - floor(x * freq)) * amp;
}

float parabola(float x, float k) {
    return pow(4.0 * x * (1.0 - x), k);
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
    float sum = 0.0, amp = 0.5, freq = 1.0, norm = 0.0;
    for (int i = 0; i < 6; ++i) {
        if (i >= octaves) break;
        sum += amp * valueNoise3D(p * freq);
        norm += amp;
        freq *= 2.02;
        amp *= 0.5;
    }
    return sum / norm;
}

void main()
{
    float h = smoothstep(-0.3, 0.8, fs_Disp);
    float heat = 0.75 * (1.0 - h) + 0.25 * (1.0 - fs_Noise);
    heat = bias(0.42, heat);
    heat = gain(0.6, heat);

    float flicker = fbm(fs_Pos.xyz * 4.0 + vec3(0.0, -u_Time * 1.5, 0.0), 3);
    heat = clamp(heat + (flicker - 0.5) * 0.3, 0.0, 1.0);

    vec3 col = mix(u_ColorOuter, u_ColorMid, smoothstep(0.0, 0.5, heat));
    col = mix(col, u_ColorCore, smoothstep(0.6, 1.0, heat));

    vec3 N = normalize(fs_Nor.xyz);
    vec3 V = normalize(u_CamPos - fs_Pos.xyz);
    float NdotV = clamp(dot(N, V), 0.0, 1.0);
    float lambert = clamp(dot(N, normalize(fs_LightVec.xyz)), 0.0, 1.0);
    col *= 0.8 + 0.3 * pow(NdotV, 1.5) + 0.12 * lambert;

    float fres = pow(1.0 - NdotV, 2.5);
    col = mix(col, u_ColorOuter * 0.7, fres * 0.6);

    col = mix(col, u_ColorCore * 1.2, fs_Boom * 0.8);

    float beat = parabola(sawtoothWave(u_Time, 0.5, 1.0), 2.0);
    col *= 1.0 + 0.08 * beat;

    out_Col = vec4(col, 1.0);
}
