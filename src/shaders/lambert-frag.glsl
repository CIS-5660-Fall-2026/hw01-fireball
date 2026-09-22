#version 300 es

precision highp float;

uniform vec4 u_Color;  // Unused in this new code
uniform vec3 u_InnerColor;
uniform vec3 u_MiddleColor;
uniform vec3 u_OuterColor;
uniform vec3 u_HeadColor;
uniform float u_Time;
uniform float u_ShapeAmplitude;
uniform float u_NoiseAmplitude;
uniform float u_RoilSpeed;

in float fs_Axis;
in float fs_Tail;
in float fs_Lobe;
in float fs_Displacement;
in float fs_Pattern;

out vec4 out_Col;

float parabola(float x)
{
    return 2.5 * x * (1.0 - x);  // 4.0
}

void main()
{
    float tip = mix(-0.5, -0.75, fs_Lobe);
    if (fs_Axis < tip) discard;

    float threshold = mix(0.25, 0.6, smoothstep(0.25, 1.0, fs_Tail));
    if (fs_Tail > 0.25 && fs_Pattern < threshold) discard;

    float range = max(u_ShapeAmplitude + u_NoiseAmplitude, 0.05);
    float height = smoothstep(-range, range, fs_Displacement);
    float head = smoothstep(-0.25, 0.75, fs_Axis);
    float movingBand = 0.5 + 0.5 * sin(fs_Axis * 4.0 + u_Time * u_RoilSpeed * 2.0);

    float colorLabel = clamp(head * 0.5 + height * 0.5 + parabola(height) * movingBand * 0.25 + (fs_Pattern - 0.5) * 0.5, 0.0, 1.0);  // which color + small transition area

    //vec3 inner = mix(u_Color.rgb, u_InnerColor, 0.5);
    //vec3 middle = mix(u_Color.rgb, u_MiddleColor, 0.5);
    vec3 inner = u_InnerColor;
    vec3 middle = u_MiddleColor;
    vec3 outer = u_OuterColor;
    vec3 headCol = u_HeadColor;

    vec3 color = inner;
    color = mix(color, middle, smoothstep(0.25, 0.3, colorLabel));
    color = mix(color, outer, smoothstep(0.5, 0.55, colorLabel));
    color = mix(color, headCol, smoothstep(0.75, 0.8, colorLabel));

    out_Col = vec4(color, u_Color.a);
}
