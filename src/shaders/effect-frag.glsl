#version 300 es

precision highp float;

uniform float u_Time;
uniform vec3 u_CamPos;

uniform int u_Octaves;
uniform vec3 u_ColorOne;
uniform vec3 u_ColorTwo;
uniform vec3 u_ColorThree;

in vec4 fs_Pos;
in vec4 fs_Nor;

out vec4 out_Col;

// https://www.shadertoy.com/view/4dS3Wd

float hash(float p) { p = fract(p * 0.011); p *= p + 7.5; p *= p + p; return fract(p); }

float noise(vec3 x) {
    const vec3 step = vec3(110, 241, 171);

    vec3 i = floor(x);
    vec3 f = fract(x);

    float n = dot(i, step);

    vec3 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix( hash(n + dot(step, vec3(0, 0, 0))), hash(n + dot(step, vec3(1, 0, 0))), u.x),
                   mix( hash(n + dot(step, vec3(0, 1, 0))), hash(n + dot(step, vec3(1, 1, 0))), u.x), u.y),
               mix(mix( hash(n + dot(step, vec3(0, 0, 1))), hash(n + dot(step, vec3(1, 0, 1))), u.x),
                   mix( hash(n + dot(step, vec3(0, 1, 1))), hash(n + dot(step, vec3(1, 1, 1))), u.x), u.y), u.z);
}

float fbm(vec3 p) {
    int octaves = u_Octaves;
    const float lacunarity = 1.8;
    const float gain = 0.9;
    const float amplitude = 0.2;
    const float frequency = 0.3;

    float sum = 0.0;
    float amp = amplitude;
    float freq = frequency;
    float maxSum = 0.0;
    for (int i = 0; i < octaves; i++) {
        sum += amp * noise(p * freq);
        maxSum += amp;
        freq *= lacunarity;
        amp *= gain;
    }
    return sum / maxSum;
}

float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), power);
}

float heightGradient(vec3 pos) {
    return smoothstep(-1.0, 2.5, pos.y);
}

float heightGradient2(vec3 pos) {
    return smoothstep(2.5, -1.0, pos.y);
}

void main()
{
    vec3 p = fs_Pos.xyz * vec3(1.0, 15.0, 1.0) + vec3(u_Time, 1.5 * u_Time, u_Time) * -3.0;
    float noise = fbm(p);

    vec3 viewDir = normalize(u_CamPos - fs_Pos.xyz);
    vec3 normal = normalize(fs_Nor.xyz);
    float rim = fresnel(normal, viewDir, 0.8) + (heightGradient(fs_Pos.xyz) + 0.1);

    vec3 one = u_ColorOne;
    vec3 two = u_ColorTwo;
    vec3 three = u_ColorThree;

    noise = mix(noise, noise * (heightGradient2(fs_Pos.xyz) + 0.25), 0.4);
    out_Col = vec4(mix(one, three, rim), round(noise - 0.2) * 0.2);
}
