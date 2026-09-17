#version 300 es

uniform mat4 u_Model;
uniform mat4 u_ModelInvTr;
uniform mat4 u_ViewProj;

uniform float u_Time;
uniform int u_VertOctaves;

in vec4 vs_Pos;
out vec4 fs_Pos;
in vec4 vs_Nor;
out vec4 fs_Nor;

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
    int octaves = 6;
    const float lacunarity = 1.8;
    const float gain = 0.9;
    const float amplitude = 0.2;
    const float frequency = 0.4;

    float sum = 0.0;
    float amp = amplitude;
    float freq = frequency;
    for (int i = 0; i < octaves; i++) {
        sum += amp * noise(p * freq);
        freq *= lacunarity;
        amp *= gain;
    }
    return sum;
}

void main()
{
    mat3 invTranspose = mat3(u_ModelInvTr);
    fs_Nor = vec4(invTranspose * vec3(vs_Nor), 0);

    vec4 modelposition = u_Model * vs_Pos;

    float up = dot(clamp(fs_Nor.xyz, 0.0, 1.0), vec3(0.0, 1.0, 0.0));
    up = pow(up, 4.0);
    up = clamp(up, 0.0, 1.0);
    modelposition += vec4(0.0, up, 0.0, 0.0);
    modelposition += fs_Nor * 0.5 * clamp(fbm(modelposition.xyz + u_Time * -0.8), 0.0, 1.0);

    fs_Pos = modelposition;
    gl_Position = u_ViewProj * modelposition;
}
