# HW 1: WebGL Fireball

## Results
Link to Demo: https://ziqiu-wang.github.io/hw01-fireball/

My Icecream Meteor:
![](icecream_meteor.png)

## Project Details

I built the meteor from the given sphere by reshaping it along a fixed travel axis (toward bottom right). The random flames are created by displacing the vertices in the vertex shader with a low-frequency sinusoidal wave along the vertex normals and then with a high-frequency, multi-octave Perlin FBM noise to add further surface details. Time offsets move both types of deformation from the meteor's head toward its tail, producing an effect of burning and roiling. Vertices near the tail are narrowed and extended into three uneven flame tongues using a simple cosine function. I also used noise-driven `discard` within the trailing hemisphere to bring gaps into the flame tongues.

The various colors on the meteor are controlled by four separate parameters adjustable from the control panel. The fragment shader code uses Perlin noise to create the color patterns and determines the scope of each color based on the vertex displacement and axial position. Smooth transitions between the color bands are achieved with `mix` and `smoothstep` functions.

The night sky in the background is rendered procedurally with a full-screen quad pass. Three layers of stars with varying parallax rates are created using a uniform grid, and random seeds are generated based on the UV coordinates to determine the star size, color, and twinkling frequency. The meteor's motion is achieved by moving the starfield in the direction opposite to the meteor axis.

Toolbox functions used in this project include: cosine/sine waves, step (square) wave, parabolic curve, smoothstep.

The control panel allows the viewer to adjust the amplitude of the low-frequency wave and the FBM noise, the number of FBM octaves, the ferocity or speed of the surface's roil, the length and width of the tail, the four color layers, and the perceived travel speed.

The default colors on the meteor give the impression of a multi-flavored icecream cone, hence the name.
