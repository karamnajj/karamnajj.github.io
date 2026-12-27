# How it works

Read this before an interview. If you can explain the first three sections in your own words, you can defend the project.

## The short version

There are 65,536 grains on a desktop and 20,000 to 40,000 on smaller screens. For every form, each grain has a stored place. Scrolling gives one number, the *stage*, from 0 to 4. The graphics card looks up a grain's place in two neighbouring forms and works out where it is in between.

The processor sends the graphics card a handful of numbers per frame. It never loops over the grains.

## Where a grain belongs

**Forms are textures.** A texture is a grid of pixels, normally colours. Here each pixel holds a position. Grain number 5,000 reads pixel 5,000 in each texture.

| Form | How the positions are made |
|---|---|
| Name | The real `<h1>` is drawn on a hidden canvas. Grains go on the filled pixels |
| Figure | A body built from ellipsoids, described by signed distance functions. Points are scattered on the surface and tagged with a muscle |
| Tweets | One line of the model's confusion matrix per grain: the true label, and what each model predicted |
| Plate | Points are kept where a Chladni formula is near zero, which is where sand collects on a vibrating plate |
| Rings | The same idea for a round plate |

A *signed distance function* takes a point and returns its distance to a surface, negative inside. It describes a shape without a 3D model file.

**`place.glsl` does the blending.** For a stage of 1.5 it takes the figure (1) and the tweets (2) and:

1. gives each grain its own start time, so they leave in an order and not all at once
2. eases it from the old place to the new one along a curve, which passes near a narrow point like an hourglass
3. adds a little drift in the middle of the trip

This is a *pure function*: same scroll position in, same picture out. That is why it runs backwards as well as forwards. A test scrolls down and up and compares the stages.

## What the cursor does

Pushing needs memory. A grain has to know how fast it is moving, and a pure function has no memory. So there is a second, separate system.

One texture stores each grain's offset from its place and its velocity. Each frame, `physics.frag` reads it, adds the push from the cursor and the pull of a damped spring, and writes the result to a second texture. Then the two swap. This is called *ping-pong*, because a shader can't read and write the same texture.

The drawn position is `place + offset`. The spring always brings the offset back to zero, so physics never disturbs the scroll animation.

## The shaders

| File | Runs | Job |
|---|---|---|
| `place.glsl` | included in both programs | where the grain belongs |
| `physics.frag` | once per grain, twice per frame | update offset and velocity |
| `grain.vert` | once per grain | add the offset, project to the screen, choose size and colour, fade near text |
| `grain.frag` | once per pixel of each grain | round shape, and ink turning to sand over the dark section |

## Decisions worth knowing

- **HTML lays out the particles.** Every form has an empty element on the page. Its rectangle goes to the shader each frame. Responsive design stays in CSS.
- **Text is protected in the shader.** The rectangles of nearby text also go to the shader, and grains fade to 3.5% inside them.
- **The figure is drawn without a depth test.** Grains on the far side are faded by which way their surface faces.
- **Picking a muscle doesn't read pixels back from the graphics card**, because that stalls it. The code sends a ray through the same distance functions on the processor.
- **The heavy setup runs in a Web Worker**, so the page stays responsive.
- **Quality adapts.** If the typical frame takes longer than 21 ms, the site draws 30% fewer grains, down to 9,000. Grain order is shuffled, so fewer grains thin the whole form and don't cut part of it off.
- **Failure is normal.** Losing the graphics context, a failed download or no WebGL all lead to the static page.

## Ten questions an interviewer may ask

**1. Why not animate the particles in JavaScript?**
At 65,536 grains and 60 frames a second that is almost 4 million updates a second, plus uploading them all. The graphics card does them in parallel, and only a few numbers cross over per frame.

**2. How can it scrub backwards if there is physics?**
The two are separate. The scroll animation has no memory and depends only on scroll. Physics only stores the offset from it, which decays to zero.

**3. What is ping-pong rendering?**
Two textures. Read the old state from one, write the new state to the other, swap. Needed because reading and writing one texture at once is undefined.

**4. Why does each grain need its own delay?**
If they all move together, the form just fades into the next one. Delays make a front that travels through the shape, and that reads as pouring.

**5. How do you keep text readable over moving particles?**
The shader gets the text rectangles and fades grains there. `scripts/contrast.mjs` measures it: 40 scroll stops, four screen sizes, no visible line with a pixel behind it under 4.5:1.

**6. What happens without WebGL or with reduced motion?**
A small script in the head checks both before the first paint. The page then shows pictures and never downloads the 3D code. Tests cover both.

**7. How does it run on a weak phone?**
Fewer grains to start with, a capped pixel ratio, and a control that cuts more if frames are slow. Be honest here: say which phones you have tried it on.

**8. Why Astro and not React?**
The page is mostly text. Astro sends plain HTML and only the scripts I ask for. The controls are 7 kB, and Three.js loads after the page is usable.

**9. Is the recovery data real?**
It is demo data. The app's own recovery function ran on its built-in sample athlete, and the page says so. The tweet numbers are real test results.

**10. How much of this did you write?**
Tell the truth: you wrote the brief and Claude wrote the code. Then show you understand it. Change something small live, such as the spring stiffness (`46.0` in `physics.frag`) or how much grains spread their start times (`span` in `place.glsl`), and explain what happens.

## Words to know

- **Uniform**: a value that is the same for every grain in a frame, such as the stage.
- **Vertex shader**: decides where each point goes. **Fragment shader**: decides the colour of each pixel.
- **Device pixel ratio**: physical pixels per CSS pixel. Capped here, because twice the ratio is four times the pixels.
- **Damped spring**: pulls back in proportion to distance and brakes in proportion to speed.
