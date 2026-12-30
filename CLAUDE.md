# Working on Ekspedisi Satwa Nusantara

A web game where children aged 5 to 8 match Indonesian animals to their island and their food, in
Indonesian or English. What we build and why is in [docs/plans/v1.md](docs/plans/v1.md).

## Where things stand

- The design mockup was approved on 30 December 2026. It is the reference for every screen; see
  [the plan](docs/plans/v1.md#design-mockup).
- Version 0.1 is being built. The work is in
  [the epic](https://github.com/oriorasajambu/educational/issues/5) and its sub-issues.

## Commands

| Command            | What it does                                                                  |
| ------------------ | ----------------------------------------------------------------------------- |
| `npm run dev`      | Opens the site with live reload                                               |
| `npm run check`    | Format, lint, types, unit tests, build and size limit; run before a push      |
| `npm run test:e2e` | Browser tests; run `npx playwright install` once first                        |
| `npm run content`  | Checks the animal facts and writes them for the site; the others run it first |
| `npm run format`   | Formats every file                                                            |

One test file: `npx vitest run src/app.test.tsx`.

## Recording the voices

This runs on the owner's computer, with the owner's own Google Cloud project. Nothing about the
account is written into the repository.

1. Once: install the Google Cloud command line, switch on the Text-to-Speech API, and run
   `gcloud auth login` and `gcloud config set project YOUR-PROJECT`.
2. `npm run voice -- --count` says how many lines and characters it would send, and sends nothing.
3. `npm run voice` records every line that has no sound file or whose words changed.
4. Listen to the files in `public/voice/`. Delete one that sounds wrong and run step 3 again. A word
   the voice can't say goes into `pronunciations` in `content/voice.json`. A human recording with the
   same file name works too.
5. `npm run voice:heard -- id` marks everything in Indonesian as heard, and
   `npm run voice:heard -- id/phrase.who` marks one line.
6. Add a row to `art/CREDITS.md`, and commit the files with `content/recordings.json`.

`npm run ready` lists what is still missing before a pull request into `main`.

## Repository structure

| Folder             | What it holds                                                       | Exists |
| ------------------ | ------------------------------------------------------------------- | ------ |
| `src/`             | The app. Unit tests sit beside the file they test                   | Yes    |
| `src/core/`        | Shared parts: language, sound, profiles, saving, grown-ups, offline | Yes    |
| `src/games/satwa/` | This game: rules, screens, settings                                 | Yes    |
| `content/`         | Animal facts and every spoken line, as text files                   | Yes    |
| `public/art/`      | Pictures, each named after the id of what it shows                  | Yes    |
| `art/`             | Where every picture comes from, and its licence                     | Yes    |
| `public/voice/`    | Sound files, one folder per language                                | 0.1    |
| `tools/`           | Scripts for development and the build                               | Yes    |
| `e2e/`             | Browser tests                                                       | Yes    |
| `docs/`            | Plans, small next steps, and what was put off                       | Yes    |
| `.github/`         | Automatic checks, deployment and templates                          | Yes    |

- `src/core` never imports from `src/games`. A lint rule enforces it.
- The rules of the game are plain functions without screen, clock or storage. Screens never work out
  whether an answer was right.

## Branches

`dev` → `main` → `staging` → `production`

| Branch       | Purpose                                             | Site         |
| ------------ | --------------------------------------------------- | ------------ |
| `dev`        | Finished changes come together here; default branch | None         |
| `main`       | What testers play                                   | GitHub Pages |
| `staging`    | Release checks; created once there is a real host   | Later        |
| `production` | The public game; created once there is a real host  | Later        |

- **Names:** `feature/`, `fix/`, `chore/`, `docs/`, `content/` or `hotfix/`, then a short name, like
  `feature/journal`.
- **A change:** branch from `dev`, one pull request into `dev`, one change per pull request.
- **Changes that build on each other:** every pull request still goes into `dev`, never into another
  pull request's branch, and is merged with a merge commit. Its description links to the changes it
  adds on top of the one before. Merged in any order, nothing gets lost.
- **A promotion:** one pull request from `dev` to `main`, merged with a merge commit.
- **An urgent fix:** `hotfix/...` from `main`, a pull request into `main`, then one back into `dev`.
- **Only the owner merges**, promotes and changes repository settings.

## Documentation

| File                                 | What belongs there                                  |
| ------------------------------------ | --------------------------------------------------- |
| [README.md](README.md)               | For players, parents and teachers, in plain words   |
| `CLAUDE.md`                          | How to work here. Keep it short                     |
| [docs/plans/](docs/plans/v1.md)      | One file per plan or epic: what was decided and why |
| [docs/TODO.md](docs/TODO.md)         | Small next steps that have no issue yet             |
| [docs/DEFERRED.md](docs/DEFERRED.md) | What was put off, why, and what would bring it back |
| GitHub issues                        | Work in progress, as an epic with sub-issues        |

- A pull request updates every document it makes untrue.
- An item leaves `TODO.md` when it becomes an issue, so nothing is tracked twice.
- Something new that isn't in the plan goes to the owner first, not into the code.

## Rules for code

- Every screen is one SVG on the `Stage`. It is drawn in units, so it looks the same on every screen
  of its kind: phone, tablet or panel.
- The pages for grown-ups are the exception: ordinary text in HTML, sideways and upright. Links to
  other sites live only there. When the privacy text changes, raise `PRIVACY_VERSION`.
- `tools/offline.ts` builds the service worker after the site and gives it the list of finished files.
  To try playing offline, use `npm run build` and `npm run preview`, not `npm run dev`.
- Every line, label and text lives in `content/`, never in the code. `useSaying` says a line and gives
  its caption, and `Press` makes a drawing work as a button for touch, mouse and keyboard.
- Something that moves by itself or by a finger gets a class in `src/styles.css`, which also stops it
  for people who ask for less movement.
- Colours come from `src/core/theme.ts`. Only the pictures of animals and places add their own.
- Every pull request's **Browser** check attaches `screens`: pictures from real browsers.

## Rules for content

- An animal is one file in `content/animals/`. A `draft` may lack sources and stays out of the game;
  `sourced` has them all; `reviewed` was read by the biology teacher.
- Every fact needs two sources from different publishers. Wikipedia helps to find facts but isn't
  one of the two.
- "Endemic" means: found wild today on only one island or island group.
- Accept every island where the animal truly lives.
- Offer a food as a wrong choice only when the data marks it `never` for that animal.
- A question name never names the island.
- Write each spoken line as a whole sentence in both languages. Never glue parts together.
- Indonesian speaks to the child as "kamu".

## Rules for screens

- A child who can't read can finish every screen.
- Everything works by tap, by drag and by keyboard.
- Touch targets are 2 cm where they fit and never under 1.4 cm. On a classroom panel, everything a
  child touches sits in the lower half.
- Never use lives, timers, streaks, a buzzer or a red cross.
- Never show right or wrong by colour alone.

## Never

- Send anything from the device: no analytics, ads, web fonts or requests to other sites.
- Ask a child for a name, age or photo, or write about a real child anywhere in this repository.
- Commit keys, tokens or the built database.
- Delete storage that isn't named `ekspedisi-satwa`. Other games share this web address.
- Add a picture or a voice without noting in `art/CREDITS.md` where it came from and its licence.
