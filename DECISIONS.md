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
9. **No live demo link.** The Firebase version isn't deployed. Karam decides about the older one.

## Files

10. **CV** is a copy of `Karam Alnajjar Claude Resume.pdf`, the file Karam chose on 27 December. It links back to this site, and its language levels match the ones shown here.
11. **Availability** was blank in the brief, so it isn't shown.

## Engineering

12. **Astro, strict TypeScript, Three.js, GLSL, GSAP ScrollTrigger**, as asked. TypeScript 5.9, because `@astrojs/check` doesn't support 7 yet.
13. **Scroll position and physics are separate.** Choreography is a pure function of scroll, so it scrubs both ways. Cursor physics is a small GPU simulation of the offset from that position, and it always decays to zero.
14. **The DOM lays out the particles.** Each form fills an empty HTML element, so CSS handles responsive placement.
15. **Text protection happens in the shader.** Grains fade out inside the rectangles of text blocks, so contrast doesn't depend on luck.
16. **The figure is original geometry**, generated in a Web Worker from signed distance functions. No model files.
17. **Two plate forms** cover the second half of the page. The brief asked for four meanings, and these two share one.

## Changed during the screenshot reviews

18. **Transitions pour through a narrow point.** Straight paths looked like static at the midpoint.
19. **"Under the hood" moved into the header.** As a floating button it covered text.
20. **The contact pattern became rings.** The first simple Chladni mode looked like a football pitch.
21. **The cursor pushes the figure at 12% of its normal strength.** At full strength, pointing at a muscle blew a hole in it.
22. **The static version swaps pictures** when you change rest days or the model. Before, its numbers changed and its picture didn't.
23. **"Built with Claude" is in the footer and README**, for the same reason as point 3.

## After the design critique, 31 December

- **Proof on the first screen.** GPA, stack and location sit under the role.
- **Experience and education** has its own section. The MomentoAI entry covers analytics only, since the brief leaves out email marketing.
- **The CV and the site now make the same claims.** The CV gives the whole-tweet result next to 83.5%, and the site mentions the early testers.
- **AI help is still stated, after what the app does.** The two projects Karam coded himself share a heading that says so.
- **Phones:** title and pitch come before the figure, Projects stays in the header, and Under the hood is for wide screens only. The footer links to HOW_IT_WORKS.md instead.
