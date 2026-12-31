# Verified content

Every claim on the site traces back to this file. Sources were read on 27 December 2026.
Rule: if the code and the brief disagree, the code wins and the difference is logged in DECISIONS.md.

## Person

| Fact | Source |
|---|---|
| Karam Alnajjar, BSc Computer Science, University of Pécs, Sept 2025 to June 2028 (expected) | resume, brief |
| Second-year student | brief facts, resume start date |
| Seeking software engineering and AI/ML internships in Europe | brief |
| karamnajj79@gmail.com, github.com/karamnajj, linkedin.com/in/karam-alnajjar | resume. GitHub returned 200. LinkedIn blocks automated checks, so it is unverified |
| CS50x (HarvardX), AI Fluency (Anthropic) | resume |
| ESN mentor since June 2026 | resume |
| Arabic native, English fluent, Italian A2-B1, Turkish conversational, German learning | brief, resume |
| GPA 4.8/5, expected graduation June 2028, available to work in Budapest | resume |
| Marketing Analytics Intern, MomentoAI, April 2024 to June 2025: Google Analytics, A/B tests, segmenting about 80,000 users | resume |

## Training Intelligence

Source: github.com/karamnajj/training-intelligence-app (public) and the local working copy.

- React 19, TypeScript, Vite, Tailwind, Express, Firebase Auth, Firestore, Gemini API, Capacitor.
- 95 exercises and 20 muscle groups: counted by importing the app's own modules.
- Logging, templates, plate calculator, recovery map, history, records, estimated 1RM (Epley), progression suggestions, workout generator with a rule-based fallback.
- The AI coach exists in the code. The server verifies a Firebase ID token, rate-limits, and tries four Gemini models in order.
- 21 unit tests in 3 files, all passing when run on a scratch copy.
- "I built this by directing AI coding tools (Google AI Studio and Claude), which wrote the code." (its README)
- "This is the Firebase version of the app, which isn't deployed yet." (its README)
- Data decision: three copies (browser, server file, Firestore) merged on each load became one Firestore copy with an offline cache. The server file was wiped on every restart. (RELIABILITY_UPGRADE.md)

### Demo data for the particle figure

`src/data/freshness.json` was produced by running the app's real `calculateMuscleExposures()` on its built-in guest athlete, at four points in time. It is demo data and labelled that way. `pectoralis_major` is left out because it duplicates the three chest regions, so the figure shows 19 regions.

- Around 10 people tried an earlier version: Karam's own count, from the resume. Nothing in the code can confirm it.

## Tweet sentiment

Source: github.com/karamnajj/tweet-sentiment-lstm (public), `results/*.json`.

| Trained on | Tested on | LSTM accuracy |
|---|---|---|
| selected phrases (the tutorial's setup) | selected phrases | 83.5% |
| selected phrases | full tweets | 57.1% |
| full tweets | full tweets | 68.4% |

- TF-IDF + logistic regression on full tweets: 67.4%. Majority class: 40.5%. One random seed.
- 4,122 test tweets. The two confusion matrices drive the particle lanes directly.
- Started from a published Keras tutorial. The current code was written with AI assistance (Claude). Both are stated in its README and on the site.

## Tool-calling assistant

Source: github.com/karamnajj/openai-api-learning (public).

- `project1.py`: multi-turn chat on the OpenAI Responses API that runs a Python function when the model asks and returns the output by `call_id`.
- `recipes.py`, `moviesai.py`: structured outputs through Pydantic models.
- The weather function returns a fixed value. The site says so.

## Gym management API

Source: the zipped course project in the Backend Technologies folder. No public repo, so no link.

- Java 17, Spring Boot 3.2.5, Spring Data JPA, MySQL, springdoc (Swagger UI), an AOP logging aspect.
- Members, trainers, plans and bookings: 4 controllers, 4 custom queries, 3 stored procedures.
- `mvn compile` passed on a scratch copy. It was not run against a database.
- Known gaps: passwords are stored as plain text and there is no login. The site says so.

## Left out on purpose

- HalalCheck: no code found on this machine.
