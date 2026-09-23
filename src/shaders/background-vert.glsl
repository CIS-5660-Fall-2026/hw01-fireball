#version 300 es

uniform mat4 u_Model;
uniform mat4 u_ModelInvTr;
uniform mat4 u_ViewProj;

uniform float u_Time;

in vec4 vs_Pos;
out vec4 fs_Pos;
in vec4 vs_Nor;
out vec4 fs_Nor;

void main()
{
    mat3 invTranspose = mat3(u_ModelInvTr);
    fs_Nor = vec4(invTranspose * vec3(vs_Nor), 0);

    vec4 modelposition = u_Model * vs_Pos;
    
    fs_Pos = modelposition;
    gl_Position = u_ViewProj * modelposition;
}
