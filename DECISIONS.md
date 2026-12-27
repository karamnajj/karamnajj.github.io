# Decisions

Made while Karam was asleep. Newest facts win, code beats the brief.

## Facts that changed

1. **Training Intelligence stack.** The brief says Next.js, FastAPI, SQLAlchemy, Alembic, PostgreSQL and JWT. The code is React, Vite, Express, Firebase and Gemini. The site follows the code.
2. **Second-year, not first-year.** The brief says both. The facts section and the September 2025 start both point to second year.
3. **How it was built.** The app's README and the resume say AI tools wrote the code under Karam's direction. The site says the same, in the section itself. An engineer will find it in the repo, so it has to be on the page first.
4. **AI coach is mentioned**, because the code has it.
5. **Sentiment project** is told through the honest result (83.5% falls to 57.1% on full tweets), not the headline number.
6. **Added the tool-calling assistant.** It wasn't in the numbered list, but the brief names the OpenAI API as a core skill and every skill needs a project behind it.
7. **Gym API included**, short, marked as a course project. It compiles. Its gaps are stated.
8. **HalalCheck left out.** No code found.
9. **No live demo link.** The Firebase version isn't deployed. See TODO_KARAM.md for the older one.

## Files

10. **CV** is an untouched copy of the newest resume, `Karam Alnajjar Resume - Software.pdf` (25 December).
11. **Availability** was blank in the brief, so it isn't shown.

## Engineering

12. **Astro, strict TypeScript, Three.js, GLSL, GSAP ScrollTrigger**, as asked. TypeScript 5.9, because `@astrojs/check` doesn't support 7 yet.
13. **Scroll position and physics are separate.** Choreography is a pure function of scroll, so it scrubs both ways. Cursor physics is a small GPU simulation of the offset from that position, and it always decays to zero.
14. **The DOM lays out the particles.** Each form fills an empty HTML element, so CSS handles responsive placement.
15. **Text protection happens in the shader.** Grains fade out inside the rectangles of text blocks, so contrast doesn't depend on luck.
16. **The figure is original geometry**, generated in a Web Worker from signed distance functions. No model files.
17. **Two plate forms** cover the second half of the page. The brief asked for four meanings, and these two share one.
