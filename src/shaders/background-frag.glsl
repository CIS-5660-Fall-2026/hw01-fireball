#version 300 es

precision highp float;

uniform float u_Time;
uniform vec2 u_Resolution;
uniform float u_BackgroundSpeed;

in vec2 fs_UV;
out vec4 out_Col;

float hash21(vec2 p)
{
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

vec2 hash22(vec2 p)
{
    return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

vec3 starLayer(vec2 uv, vec2 backgroundMotion, float scale, float relativeMotionScale, float cutoff)
{
    vec2 gridPosition = uv * scale - backgroundMotion * relativeMotionScale;
    vec2 cell = floor(gridPosition);
    vec2 local = fract(gridPosition) - 0.5;
    vec2 offset = hash22(cell + 1.1) - 0.5;
    float radius = mix(0.015, 0.075, hash21(cell + 2.2));
    float star = 1.0 - smoothstep(radius, radius + 0.025, length(local - offset));  // soft glow around edge
    float seed = hash21(cell);
    star *= step(cutoff, seed);  // only retain a small amount of stars

    float seed2 = hash21(cell + 3.3);
    float phaseSeed = seed2 * 6.2832;
    float freqSeed = (seed2 + 1.0) * 1.5;
    float twinkle = 0.7 + 0.3 * sin(u_Time * freqSeed + phaseSeed);
    vec3 coolStarCol = vec3(0.45, 0.70, 1.0);
    vec3 warmStarCol = vec3(1.0, 0.65, 0.35);
    vec3 starColor = mix(coolStarCol, warmStarCol, hash21(cell + 4.4));
    return starColor * star * twinkle;
}

void main()
{
    vec2 uv = fs_UV * 2.0 - 1.0;
    uv.x *= u_Resolution.x / max(u_Resolution.y, 1.0);

    vec2 backgroundMotion = normalize(vec2(-2.0, 1.0)) * u_Time * u_BackgroundSpeed;
    vec3 sky = vec3(0.01, 0.01, 0.05);
    sky += starLayer(uv, backgroundMotion, 25.0, 0.3, 0.90) * 0.5;
    sky += starLayer(uv, backgroundMotion, 35.0, 0.5, 0.92) * 0.8;
    sky += starLayer(uv, backgroundMotion, 45.0, 0.7, 0.94);

    out_Col = vec4(sky, 1.0);
}
