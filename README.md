# josephs.space

Joseph Korol's site, served by GitHub Pages from `master`. Plain HTML, CSS and JS: nothing to install or build.

## Site and Map

`index.html` has two views, switched on the right of the top bar: Map, the metro map, and Site, a normal page. New visitors get Map; the last choice is remembered in the browser. `/#map` and `/#site` link straight to one.

In Site, `index.html` holds three pages: Home (the bio, the project cards, then work case studies and writing as rows; the hat links to it), Projects (`/#projects`, every project as a picture card, of which Home shows the first six: the rest have `cover--more`; `data-page="home projects"` puts a section on both) and Work (`/#work`, the case studies with a line on each). Writing is its own page, with the notes in it. The left of the bar links to LinkedIn and GitHub.

Both views come from the same list in `index.html` (`#metro-list`). Each `li[data-station]` is an item on a page and a station on the map: its first link's text is the station's title, `.ml-meta` its description, and `data-kicker`, `data-cta`, `data-preview` and the rest fill the station's page. The page can show items in any order; the map takes its order from `PLACES` in `js/metro.js`, and an item without a place there shows only on the page. A project card's button says what it does: Play for games, Watch for clips, View for the rest. Each section heading has a small coloured inline SVG drawing. Company logos live in `img/logos/` (96px squares). Card pictures and looping clips live in `img/covers/` (clips: H.264, no audio, with their first frame as the poster; about 720px wide, subject in the middle, since the name sits over the top and the words over the bottom).

The green Online cursor drifts about both views: `js/cursor.js` moves it on the pages (part of the page, never resting on words, clicks go through) and `js/metro.js` on the map. One switch hides both: `data-online="false"` on `<html>`.

A new post needs a row in `index.html` and in `writing/index.html`, and its date in `#post-dates` at the top of `writing/index.html` (its file name and `YYYY-MM-DD`), which places the notes around it. The bar, the Site view and the light look of `/writing` are in `css/site.css`; the toggle and pages are `js/site.js`. The bar's markup is repeated in each page, since there is no build step.

## Adding a note

Notes are short posts (one to three sentences, with an optional image). They show on [/writing](https://josephs.space/writing/) among the posts, newest first: both are a title and a month. A post opens its page; a note has a small "Note" label and opens in place, to its text and picture or clip. On a shared day a post goes above a note, and notes go by file name, newest name first. The old /notes and /notes/#a-note addresses go on to the same place in /writing. The five newest are stations on the map's green Notes line, with an "All notes" station at the end.

1. Add a file named `notes/YYYY-MM-DD-slug.md`, for example `notes/2026-10-27-first-note.md`:

   ```markdown
   ---
   date: 2026-10-27
   title: A few words from the note
   label: First note
   project: Drift
   image: img/notes/2026-10-27-first-note.webp
   alt: What the image shows
   ---
   One to three sentences. Markdown works, including [links](https://example.com).
   ```

   `title` is the note's row on /writing: short, in the note's own words. `label` is the station's name on the map: one to three words, so two notes on the same project don't both read as the project name. It shows only on the map (not in /writing) and falls back to the title, then the project; without a title, the row uses the label or project instead. `date` falls back to the date in the file name; `label`, `project`, `image` and `alt` are optional. A note with neither a label nor a title is labelled on the map by its project, or by its date if it has no project either. Put any image under `img/notes/`, and give its path from the site root. For a short clip, add `video: img/notes/….mp4` as well: /writing plays it muted on a loop while it is open and on screen, with `image` as its poster (the map keeps showing the image). Keep clips small: H.264, no audio, `-movflags +faststart`, a few MB at most.

   Keep a note to what it says itself: a note that only announces a post repeats the post's row beside it.

2. Commit and push to `master`. That's all: GitHub Pages rebuilds the site and `notes/index.json` (the feed the map and /writing read) lists the new note a minute or so later.

With no notes, the map's Notes line stays a dashed "coming soon" stub.

How it works: GitHub Pages builds this repo with Jekyll, and `notes/index.json` is a small Jekyll template that lists every `notes/*.md`. `js/notes.js` reads that feed. Two consequences: the repo must not get a `.nojekyll` file, and a local copy served as plain files (for example `python3 -m http.server`) shows no notes, because the template is not filled in. To preview notes locally, run `jekyll serve` in the repo.

## Analytics

Visits are counted with [GoatCounter](https://www.goatcounter.com) (no cookies), and the numbers are at <https://josephs-space.goatcounter.com>. `js/analytics.js` counts page loads, the pages within `index.html` (`/`, `/#projects`, `/#work`, and `/#map` for the map), case studies and stations opened over them (as `/#/case/p44` and so on), notes opened on the Writing page (as `/writing/#2026-12-26-first-play-test` and so on), and clicks on outside links, email, the CV and demos. The case study pages in `projects/` and the old `/notes` page don't load it, because they redirect. Give any other new page `<script src="../js/analytics.js" defer></script>` in its head.

To leave out your own visits, open <https://josephs.space/#toggle-goatcounter> once in each browser you use.
