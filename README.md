# Heath Jeffrey's Portfolio

A React and TypeScript portfolio site built with Vite.

## Pages

The top navigation links to hash-addressable pages for Home, Number Puzzle,
Jingle Tweaker, Sector Sim Studio, App 4, and App 5. The same navigation and
Return to Top link are available on every page. Each app page has a portfolio-
themed introduction above its framed app area. App 4 and App 5 are reserved for
future teaching-oriented tools.

The Number Puzzle page embeds the Psychometric Pattern Pilot app. It includes
five difficulty levels, hints and answer explanations, an on-screen calculator,
locally saved progress, and a site-wide light/dark theme preference. Theme
controls are in the shared top navigation. Its puzzle logic and UI are
maintained under `src/number-puzzle/`, based on
[psych-pattern-puzzle](https://github.com/Beyond-Malachi/psych-pattern-puzzle).

Sector Sim Studio is a separate, embedded scenario-based communication
prototype under `src/sector-sim-studio/`. Its role switch demonstrates learner,
tutor, and administrator views; tutors can edit scenarios and review completed
practice, while administrators can configure the scenario template and manage
demo learners and collections. Header controls switch demo role and conversation
mode. A sample-setting switch presents three
distinct cohorts: first-year systems analysis in a computer science degree,
client-intake practice in Cert IV Veterinary Nursing, and CEFR B1 workplace
English for financial-services staff. The scenario editor starts with four required
fields; administrators can add optional fields to the single template. The
Practice view supports a server-side OpenAI partner as well as a local scripted
demo. App state lives in React memory and is cleared when the page is refreshed
or left; the app does not use browser storage or authentication. Its warm,
paper-and-coffee interface is intentionally distinct from the rest of the
portfolio.

Jingle Tweaker is an in-session melody sketchpad under
`src/jingle-tweaker/`. It starts with a generated four-bar treble-clef melody,
supports manual note entry from whole through sixteenth notes and ties, and
plays melodies with browser audio. Pitches stay within A3-C6 with adjacent
notes at most an octave apart. Rhythm tweaks adjust one pair in bars 1 and 3 or
bars 2 and 4, using bounded tied durations. The three newest melody or rhythm
variants appear newest first; labels count from 001 through 999 before
wrapping. Scores and variants are held in React memory and cleared when the
page is refreshed or left. Chord suggestions and export options are planned
for later versions. Jingle Tweaker uses the same green visual theme as Number
Puzzle; App 4 and App 5 use the warm visual theme of Sector Sim Studio.

### OpenAI roleplay integration

The Practice view can use either an OpenAI-powered conversation partner or the
local scripted demo. The Vercel Web Standard function at `api/roleplay.ts`
calls the OpenAI Responses API using `OPENAI_API_KEY` from the server
environment; `vercel.json` packages its imported TypeScript modules with the
function, and the browser never receives the key. To try it locally,
copy `.env.example` to `.env.local`, add your key as `OPENAI_API_KEY`, then
restart `npm run dev`. Never use a `VITE_` prefix, put a key in source control,
or paste it into chat. In Vercel, enable `OPENAI_API_KEY` for the deployment
environment (Production, and Preview if needed) under Project Environment
Variables, then redeploy.

The handler uses `gpt-4.1-mini`, disables response storage, limits request size,
turn history, output length, and per-IP request rate, and only sends hidden
details that match the learner's current elicitation type. These limits are
best-effort in-memory protection, not authentication or a production billing
control. If the site is public, apply provider spending limits and host-level
rate limits before enabling the AI option broadly.

AI mode sends the scenario and conversation to OpenAI to generate responses.
Do not enter real names, patient records, financial account data, or other
sensitive information. App state is not persisted, but `store: false` is not a
promise about provider-side retention; review the OpenAI API data controls for
your account before using real learner or client data.

## Run locally

```shell
npm install
npm run dev
```

## Tests

Run the boundary-value test suites with:

```shell
npm test
```

The suites under `test/number-puzzle/` cover calculator numeric limits, puzzle
difficulty and generation boundaries, and progress history and persistence.
The suite under `test/sector-sim-studio/` covers local elicitation responses
and feedback scoring. The suite under `test/jingle-tweaker/` covers four-bar
melody generation, pitch changes, and rhythm conservation.

## Project links and media

Project content is configured in `src/App.tsx`. Each project's `links` array
supports these types:

- `github-repository` for source code hosted on GitHub
- `live-demo` for a deployed web app hosted on Vercel
- `design-report` and `test-report` for PDF reports

The link text is generated from the type. Provide each destination as a URL; for
PDFs stored in this site, use a path such as
`/media/projects/jingle-tweaker/design-report.pdf`.

Put screenshots, architecture diagrams, and small PDFs in
`public/media/projects/<project-id>/`. Vite and Vercel serve files from
`public` at the site root, so a file at
`public/media/projects/jingle-tweaker/architecture.png` is referenced as
`/media/projects/jingle-tweaker/architecture.png`.

The `media` array supports up to three items per project:

```ts
media: [
  {
    type: 'image',
    src: '/media/projects/jingle-tweaker/screenshot.png',
    title: 'Jingle Tweaker screenshot',
    alt: 'Screenshot of the Jingle Tweaker interface',
  },
  {
    type: 'pdf',
    src: '/media/projects/jingle-tweaker/design-report.pdf',
    title: 'Design report',
  },
  {
    type: 'youtube',
    videoId: 'YOUTUBE_VIDEO_ID',
    title: 'Project demo',
  },
]
```

Use the YouTube video ID (the value after `v=` in a standard YouTube URL) for
unlisted demo videos. For GitHub repositories, Vercel live demos, and PDF
reports, add entries to that project's `links` array. The Jingle Tweaker mock
screenshot is already configured at
`/media/projects/jingle-tweaker/JingleTweakerMock.jpg`.
