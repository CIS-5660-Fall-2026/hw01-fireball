# HW 1: WebGL Fireball

Yao Tang, CIS 5660 Fall 2026

Live demo: https://yaotang23.github.io/hw01-fireball/

<p align="center">
  <img width="800" src="screenshots/fireball.png">
</p>

<p align="center">
  <img width="800" src="screenshots/explode.png">
</p>
<p align="center">(with "Explode Loop" turned on)</p>

## What I did

**Vertex shader** (`fireball-vert.glsl`). The icosphere is displaced along its normals by the sum of:

- a low-frequency, high-amplitude layer made of a few sinusoids over (x, y, z) plus a triangle wave that sweeps a ridge up the sphere, all phase-shifted by time
- a higher-frequency fBm layer (3D value noise, quintic interpolation, up to 8 octaves) sampled at `p * noiseScale` and advected along -y so the detail rises like flame
- a "flame tongue" term that adds extra outward displacement near the top, weighted by `bias(0.3, smoothstep(-0.2, 1, y))`, and a small vertical stretch so the silhouette elongates upward
- an optional explode loop: `sawtooth(t)` drives `impulse(k, x)`, which scales and offsets the displacement

Since the displacement is procedural I rebuild the normal with finite differences (evaluate the displaced surface at two nearby tangent points and take the cross product), so shading follows the real shape instead of the sphere.

**Fragment shader** (`fireball-frag.glsl`). The interpolated displacement is remapped to a "heat" value: recessed parts are hot, protruding tongues are cool. Heat goes through `bias` and `gain`, gets a bit of time-varying fBm flicker, then picks a color from a three-stop gradient (outer, mid, core). Shading is mostly emissive with a small `N·V` term, a faint Lambert term, and a Fresnel rim that fades toward the outer color. The explode envelope pushes the color toward the core color, and a `parabola(sawtooth(t))` gives a slow heartbeat.

**Toolbox functions used:** bias, gain, smoothstep, triangle wave, sawtooth wave, impulse, parabola, plus fBm.

**GUI** (dat.GUI): tesselations, speed, bulge amplitude, noise scale, noise amplitude, noise octaves, flame rise, explode loop toggle, the three gradient colors, background toggle, and a "Reset to Defaults" button.

**Extra spice: background.** A fullscreen quad is drawn first with depth writes off. Each pixel reconstructs its world-space view ray from the inverse view-projection matrix, so the sky rotates with the camera. The ray samples a drifting fBm nebula and a hashed twinkling starfield, and a warm glow is added around the fireball's projected screen position (tinted with the current mid/outer colors).

## Running

```bash
npm install
npm run dev
npm run build
```
