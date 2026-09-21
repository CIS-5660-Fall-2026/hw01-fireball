#version 300 es
precision highp float;

uniform float u_Time;
uniform vec2  u_Resolution;
uniform mat4  u_ViewProj;
uniform mat4  u_InvViewProj;
uniform vec3  u_ColorMid;
uniform vec3  u_ColorOuter;

in vec2 fs_UV;
out vec4 out_Col;

float bias(float b, float t) {
    return pow(t, log(b) / log(0.5));
}

float gain(float g, float t) {
    return t < 0.5 ? bias(1.0 - g, 2.0 * t) * 0.5
                   : 1.0 - bias(1.0 - g, 2.0 - 2.0 * t) * 0.5;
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
    vec2 ndc = fs_UV * 2.0 - 1.0;

    vec4 nearP = u_InvViewProj * vec4(ndc, -1.0, 1.0);
    vec4 farP  = u_InvViewProj * vec4(ndc,  1.0, 1.0);
    vec3 dir = normalize(farP.xyz / farP.w - nearP.xyz / nearP.w);

    float neb = fbm(dir * 2.5 + vec3(0.0, 0.0, u_Time * 0.02), 5);
    vec3 col = mix(vec3(0.010, 0.010, 0.030), vec3(0.090, 0.030, 0.130), gain(0.6, neb));
    col += vec3(0.06, 0.02, 0.0) * smoothstep(0.55, 0.8, neb);

    const float N = 48.0;
    vec3 cell = floor(dir * N);
    vec3 f = fract(dir * N);
    float r = hash31(cell);
    vec3 starPos = vec3(hash31(cell + 1.7), hash31(cell + 3.1), hash31(cell + 5.3));
    float d = length(f - starPos);
    float star = smoothstep(0.10, 0.0, d) * step(0.86, r);
    float twinkle = 0.6 + 0.4 * sin(u_Time * (2.0 + 4.0 * r) + r * 40.0);
    col += vec3(0.85, 0.9, 1.0) * star * twinkle * (0.4 + 0.6 * hash31(cell + 9.0));

    vec4 c = u_ViewProj * vec4(0.0, 0.0, 0.0, 1.0);
    if (c.w > 0.0) {
        vec2 cndc = c.xy / c.w;
        vec2 aspect = vec2(u_Resolution.x / u_Resolution.y, 1.0);
        float dist = length((ndc - cndc) * aspect);
        float glowR = 2.4 / c.w;
        float glow = exp(-dist * dist / (glowR * glowR));
        glow *= 0.9 + 0.1 * sin(u_Time * 3.0);
        col += mix(u_ColorOuter, u_ColorMid, glow) * glow * 0.6;
    }

    out_Col = vec4(col, 1.0);
}
