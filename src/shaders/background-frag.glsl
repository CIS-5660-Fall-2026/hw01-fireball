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

float fresnel(vec3 normal, vec3 viewDir, float power) {
    return pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), power);
}

float heightGradient(vec3 pos) {
    return smoothstep(1.0, -1.0, pos.y);
}

void main()
{
    vec3 viewDir = normalize(u_CamPos - fs_Pos.xyz);
    vec3 normal = normalize(-fs_Nor.xyz);
    float grad = clamp(fresnel(normal, viewDir, 0.25) * 5.0, 0.4, 1.0);
    grad = mix(grad, heightGradient(fs_Pos.xyz / 50.0), 0.5);

    vec3 one = u_ColorOne;
    vec3 two = u_ColorTwo;
    vec3 three = u_ColorThree;

    out_Col = vec4(mix(three * 0.1, three * 0.5, grad), 1.0);
}
