# HW 1: WebGL Fireball
My implementation of the [fireball assignment](https://github.com/CIS-5660-Fall-2026/hw01-fireball/blob/main/README.md). The live demo can be viewed [here](http://vagorsol.github.io/hw01-fireball).
<center><img src="custom_render.gif" alt="A rendering of a flame against a starry sky." width=350></center>

In the **vertex shader**, a general layer ("wave") of noise is applied through a combination of sine and cosine functions. The top of the flame is achieved using Fractal Brownian noise, and applied only to the top half (along the `y-axis`) of the icosphere. A general "bobbing" animation is achieved using a triangle wave and sine/cosine functions.

In the **fragment shader**, Fractal Brownian noise drives the coloration, animated using `u_Time`. Gain is used to increase contrast of the pattern. A linear gradient is achieved using an impulse function and applied on top of the FBM pattern. 

The **background** is a simple color-to-black gradient overlayed by some animated Worley noise to add interest. Stars are scattered about using a hash function.

For **interactivity**, users can set the colors of the fireball and the background. They can also change the frequency and amplitude of the noise functions that drive the fireball's shape, as well as the number of octaves for the flames (the distortion on the upper half).

## References
- [Wave shader](https://www.mysimulator.uk/content/tutorials/webgl-shaders.html)
- [Fractal Brownian noise](https://thebookofshaders.com/13/)
- [Animated Worley noise](https://www.shadertoy.com/view/3d3fWN)
- [Starfield](https://www.shadertoy.com/view/Md2SR3)