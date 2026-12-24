# josephs.space

Joseph Korol's site, served by GitHub Pages from `master`. Plain HTML, CSS and JS: nothing to install or build.

## Adding a note

Notes are short posts (one to three sentences, with an optional image). They show on [/notes](https://josephs.space/notes/), newest first, and the five newest are stations on the map's green Notes line, with an "All notes" station at the end.

1. Add a file named `notes/YYYY-MM-DD-slug.md`, for example `notes/2026-10-27-first-note.md`:

   ```markdown
   ---
   date: 2026-10-27
   title: Optional title
   label: First note
   project: Drift
   image: img/notes/2026-10-27-first-note.webp
   alt: What the image shows
   ---
   One to three sentences. Markdown works, including [links](https://example.com).
   ```

   Only the text is needed. `label` is the station's name on the map: one to three words, so two notes on the same project don't both read as the project name. It shows only on the map (not on /notes) and falls back to the title, then the project. `date` falls back to the date in the file name; `title`, `label`, `project`, `image` and `alt` are optional. A note with neither a label nor a title is labelled on the map by its project, or by its date if it has no project either. Put any image under `img/notes/`, and give its path from the site root. For a short clip, add `video: img/notes/….mp4` as well: /notes plays it muted on a loop, with `image` as its poster (the map keeps showing the image). Keep clips small: H.264, no audio, `-movflags +faststart`, a few MB at most.

2. Commit and push to `master`. That's all: GitHub Pages rebuilds the site and `notes/index.json` (the feed the map and /notes read) lists the new note a minute or so later.

With no notes, the map's Notes line stays a dashed "coming soon" stub.

How it works: GitHub Pages builds this repo with Jekyll, and `notes/index.json` is a small Jekyll template that lists every `notes/*.md`. `js/notes.js` reads that feed. Two consequences: the repo must not get a `.nojekyll` file, and a local copy served as plain files (for example `python3 -m http.server`) shows no notes, because the template is not filled in. To preview notes locally, run `jekyll serve` in the repo.

## Analytics

Visits are counted with [GoatCounter](https://www.goatcounter.com) (no cookies), and the numbers are at <https://josephs-space.goatcounter.com>. `js/analytics.js` counts page loads, stations opened on the map (as `/#/case/p44` and so on), and clicks on outside links, email, the CV and demos. The case study pages in `projects/` don't load it, because they redirect to their station. Give any other new page `<script src="../js/analytics.js" defer></script>` in its head.

To leave out your own visits, open <https://josephs.space/#toggle-goatcounter> once in each browser you use.
