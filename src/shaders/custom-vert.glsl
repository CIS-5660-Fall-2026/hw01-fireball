#version 300 es

uniform mat4 u_Model;       // The matrix that defines the transformation of the
                            // object we're rendering. In this assignment,
                            // this will be the result of traversing your scene graph.

uniform mat4 u_ModelInvTr;  // The inverse transpose of the model matrix.
                            // This allows us to transform the object's normals properly
                            // if the object has been non-uniformly scaled.

uniform mat4 u_ViewProj;    // The matrix that defines the camera's transformation.
                            // We've written a static matrix for you to use for HW2,
                            // but in HW3 you'll have to generate one yourself

uniform float u_Time;       // time

uniform int u_Octaves;
uniform float u_FreqNoise;
uniform float u_AmpNoise;
uniform float u_FreqFlame;
uniform float u_AmpFlame;

in vec4 vs_Pos;             // The array of vertex positions passed to the shader

in vec4 vs_Nor;             // The array of vertex normals passed to the shader

in vec4 vs_Col;             // The array of vertex colors passed to the shader.

out vec4 fs_Pos;            // The array of vertex positions that has been transformed.
out vec4 fs_Nor;            // The array of normals that has been transformed by u_ModelInvTr. This is implicitly passed to the fragment shader.
out vec4 fs_LightVec;       // The direction in which our virtual light lies, relative to each vertex. This is implicitly passed to the fragment shader.
out vec4 fs_Col;            // The color of each vertex. This is implicitly passed to the fragment shader.

const vec4 lightPos = vec4(5, 5, 3, 1); //The position of our virtual light, which is used to compute the shading of
                                        //the geometry in the fragment shader.

float hash(float p) { p = fract(p * 0.011); p *= p + 7.5; p *= p + p; return fract(p); }
float hash(vec2 p) {vec3 p3 = fract(vec3(p.xyx) * 0.13); p3 += dot(p3, p3.yzx + 3.333); return fract((p3.x + p3.y) * p3.z); }

float noise(vec3 p);
float fbm(vec3 p, int octaves, float freq, float amp);
float triangle_wave(float x, float freq, float amp);

void main()
{
    fs_Col = vs_Col;                         // Pass the vertex colors to the fragment shader for interpolation

    mat3 invTranspose = mat3(u_ModelInvTr);
    fs_Nor = vec4(invTranspose * vec3(vs_Nor), 0);          // Pass the vertex normals to the fragment shader for interpolation.
                                                            // Transform the geometry's normals by the inverse transpose of the
                                                            // model matrix. This is necessary to ensure the normals remain
                                                            // perpendicular to the surface after the surface is transformed by
                                                            // the model matrix.

    vec4 modelposition = u_Model * vs_Pos;   // Temporarily store the transformed vertex positions for use below

    // "Bobbing" animation
    float sideDistort = triangle_wave(modelposition.y, 0.5 * cos(modelposition.y + 1.5 * u_Time) * sin(modelposition.y * 2.0), 0.9);
    modelposition.y = modelposition.y + vs_Nor.y * 0.85 * sideDistort;

    // Animation applied "uniformly" to entire icosphere    
    float wave = sin(modelposition.y * u_FreqNoise + u_Time * 2.0)
                  * cos(modelposition.x * u_FreqNoise + u_Time * 1.5);
                
    modelposition = modelposition + vs_Nor * u_AmpNoise * wave;    

    // Flame top animation
    float topNoise = fbm(modelposition.xyz, u_Octaves, u_FreqFlame, u_AmpFlame); 
    modelposition.y = (modelposition.y >= 0.0) ? (0.25 * modelposition.y) + topNoise * vs_Nor.y : modelposition.y;

    fs_LightVec = lightPos - modelposition;  // Compute the direction in which the light source lies

    gl_Position = u_ViewProj * modelposition;// gl_Position is a built-in variable of OpenGL which is
                                             // used to render the final positions of the geometry's vertices
    fs_Pos = modelposition;
}

float noise(vec3 p) {
    const vec3 step = vec3(110.0, 241.0, 171.0);

    vec3 pInt = floor(p);
    vec3 pFract = fract(p);

    float n = dot(pInt, step);

    vec3 u = pFract * pFract * (3.0 - 2.0 * pFract);
    return mix(mix(mix( hash(n + dot(step, vec3(0, 0, 0))), hash(n + dot(step, vec3(1, 0, 0))), u.x),
                  mix( hash(n + dot(step, vec3(0, 1, 0))), hash(n + dot(step, vec3(1, 1, 0))), u.x), u.y),
               mix(mix( hash(n + dot(step, vec3(0, 0, 1))), hash(n + dot(step, vec3(1, 0, 1))), u.x),
                   mix( hash(n + dot(step, vec3(0, 1, 1))), hash(n + dot(step, vec3(1, 1, 1))), u.x), u.y), u.z);   
}

float fbm(vec3 p, int octaves, float freq, float amp) {
    float value = 0.0;
    for (int i = 0; i < octaves; ++i) {
        value += amp * noise(p);
        p *= 2.0;
        amp *= 0.5;
    }
    return value; 
}

float triangle_wave(float x, float freq, float amp) {
    return abs(mod(x * freq, amp) - (0.5 * amp));
}