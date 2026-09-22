#version 300 es

uniform mat4 u_Model;
uniform mat4 u_ViewProj;
uniform float u_Time;
uniform float u_ShapeAmplitude;
uniform float u_NoiseAmplitude;
uniform float u_RoilSpeed;
uniform int u_NoiseOctaves;
uniform float u_TailLength;
uniform float u_TailWidth;

in vec4 vs_Pos;
in vec4 vs_Nor;

out float fs_Axis;
out float fs_Tail;
out float fs_Lobe;
out float fs_Displacement;
out float fs_Pattern;

vec3 random(vec3 p)
{
    vec3 seed = vec3(
        dot(p, vec3(127.1, 311.7, 74.7)),
        dot(p, vec3(269.5, 183.3, 246.1)),
        dot(p, vec3(113.5, 271.9, 124.6))
    );
    return normalize(fract(sin(seed) * 43758.5) * 2.0 - 1.0);
}

float perlin(vec3 p)
{
    vec3 cell = floor(p);
    vec3 point = fract(p);
    vec3 fade = point * point * point * (point * (point * 6.0 - 15.0) + 10.0);

    float x00 = mix(
        dot(random(cell), point),
        dot(random(cell + vec3(1.0, 0.0, 0.0)), point - vec3(1.0, 0.0, 0.0)),
        fade.x
    );
    float x10 = mix(
        dot(random(cell + vec3(0.0, 1.0, 0.0)), point - vec3(0.0, 1.0, 0.0)),
        dot(random(cell + vec3(1.0, 1.0, 0.0)), point - vec3(1.0, 1.0, 0.0)),
        fade.x
    );
    float x01 = mix(
        dot(random(cell + vec3(0.0, 0.0, 1.0)), point - vec3(0.0, 0.0, 1.0)),
        dot(random(cell + vec3(1.0, 0.0, 1.0)), point - vec3(1.0, 0.0, 1.0)),
        fade.x
    );
    float x11 = mix(
        dot(random(cell + vec3(0.0, 1.0, 1.0)), point - vec3(0.0, 1.0, 1.0)),
        dot(random(cell + vec3(1.0, 1.0, 1.0)), point - vec3(1.0, 1.0, 1.0)),
        fade.x
    );

    return mix(mix(x00, x10, fade.y), mix(x01, x11, fade.y), fade.z);
}

float fbm(vec3 p)
{
    float sum = 0.0;
    float weight = 0.5;

    for (int i = 0; i < 8; ++i)
    {
        if (i >= u_NoiseOctaves) break;
        sum += perlin(p) * weight;
        p = p * 2.0 + vec3(5.0);
        weight *= 0.5;
    }

    return sum;
}

void main()
{
    vec3 sphere = vs_Pos.xyz;
    vec3 normal = normalize(vs_Nor.xyz);
    vec3 meteorAxis = normalize(vec3(2.0, -1.0, 0.0));
    float time = u_Time * u_RoilSpeed;

    fs_Axis = dot(sphere, meteorAxis);
    fs_Tail = smoothstep(0.0, 1.0, -fs_Axis);

    vec3 side = sphere - meteorAxis * fs_Axis;
    vec3 across = normalize(cross(meteorAxis, vec3(0.0, 0.0, 1.0)));
    vec3 around = normalize(cross(meteorAxis, across));
    float angle = atan(dot(side, around), dot(side, across));

    fs_Lobe = 0.5 + 0.5 * cos(angle * 3.0);
    float width = mix(1.0, u_TailWidth, fs_Tail * fs_Tail);
    float length = u_TailLength * fs_Tail * fs_Tail * mix(0.75, 1.0, fs_Lobe);
    vec3 meteor = meteorAxis * fs_Axis + side * width - meteorAxis * length;  // actual position

    float lowWave = 0.5 * (sin(fs_Axis * 4.0 + time * 2.0 + sphere.z * 2.0) + cos(sphere.y * 2.0 - time));  // low-frequency
    float detail = fbm(sphere * 4.0 + meteorAxis * time);  // high-frequency FBM
    float flameStrength = mix(0.5, 1.5, fs_Tail);  // try 0.5 - 10.5
    fs_Displacement = u_ShapeAmplitude * lowWave + u_NoiseAmplitude * detail * flameStrength;
    meteor += normal * fs_Displacement;

    fs_Pattern = 0.5 + perlin(sphere * 3.0 + meteorAxis * time * 2.0);

    gl_Position = u_ViewProj * u_Model * vec4(meteor, 1.0);
}
