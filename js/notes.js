// Notes feed. GitHub Pages builds notes/index.json from the notes/*.md files (see that file and the README),
// so adding a note is only adding a file. This script reads that feed for the map (js/metro.js) and, on
// /writing, sets each note among the posts by date. Plain script, no build step.
(function () {
	'use strict';

	const root = new URL('..', document.currentScript.src); // the site root: this file lives in js/
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	// 2026-10-27 -> "Oct 27, 2026" (short: "Oct 27"), read as written, with no time zone shift
	function formatDate(iso, short) {
		const [y, m, d] = iso.split('-').map(Number);
		return MONTHS[m - 1] + ' ' + d + (short ? '' : ', ' + y);
	}

	function asText(html) {
		const t = document.createElement('template');
		t.innerHTML = html;
		return t.content.textContent.replace(/\s+/g, ' ').trim();
	}

	function normalise(raw) {
		const slug = String(raw && raw.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
		const date = String(raw && raw.date || '');
		if (!slug || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
			return null;
		}
		const html = String(raw.html || '').trim();
		const image = raw.image ? new URL(String(raw.image).replace(/^\/+/, ''), root).href : '';
		const video = raw.video ? new URL(String(raw.video).replace(/^\/+/, ''), root).href : '';
		return {
			slug,
			date,
			title: raw.title ? String(raw.title).trim() : '',
			label: raw.label ? String(raw.label).trim() : '', // the map station's name; the map falls back to title, then project
			project: raw.project ? String(raw.project).trim() : '',
			html,
			text: asText(html),
			image,
			video,
			alt: raw.alt ? String(raw.alt) : '',
			when: formatDate(date, false),
			whenShort: formatDate(date, true)
		};
	}

	// newest first; two notes on one day go by file name, newest name first
	const newestFirst = (a, b) => (a.date === b.date ? (a.slug < b.slug ? 1 : -1) : (a.date < b.date ? 1 : -1));

	// Any failure (no feed, a local copy served without Jekyll, a slow network) is an empty feed,
	// which leaves the map's Notes line as its dashed "coming soon" stub.
	function load() {
		const feed = fetch(new URL('notes/index.json', root), { cache: 'no-cache' })
			.then((r) => (r.ok ? r.json() : []))
			.then((list) => (Array.isArray(list) ? list : []).map(normalise).filter(Boolean).sort(newestFirst))
			.catch(() => []);
		const late = new Promise((resolve) => setTimeout(() => resolve([]), 2500));
		return Promise.race([feed, late]);
	}

	const ready = load();
	window.siteNotes = { ready, root };

	// ---------- /writing: notes among the posts ----------
	// The posts are rows in writing/index.html; each note joins them as a row of the same kind, which opens in place.
	// Newest first. On a shared day a post goes above a note, posts keep their order in the page,
	// and notes go by file name, newest name first. A post missing from #post-dates keeps its place
	// under the post above it.
	const list = document.querySelector('.writing-index-page main .rows');
	if (!list) {
		return;
	}

	let dates = {};
	try {
		dates = JSON.parse(document.getElementById('post-dates').textContent);
	} catch (e) {
		// no dates: the posts stay as written and the notes follow them
	}

	const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

	function make(tag, cls, text) {
		const el = document.createElement(tag);
		if (cls) {
			el.className = cls;
		}
		if (text) {
			el.textContent = text;
		}
		return el;
	}

	function monthYear(iso) {
		const [y, m] = iso.split('-').map(Number);
		return MONTHS[m - 1] + ' ' + y;
	}

	// a row like a post's: its title, a small "Note" label and its month. It opens in place.
	function noteRow(n) {
		const li = make('li', 'row row--note');
		li.id = n.slug;
		const note = make('details', 'note');
		const head = make('summary');
		const name = make('span', 'note-name');
		name.append(make('b', '', n.title || n.label || n.project || 'Untitled'), ' ', make('span', 'note-tag', 'Note'));
		head.append(name);
		const end = make('span', 'row-end');
		const time = make('time', '', monthYear(n.date));
		time.dateTime = n.date;
		time.title = n.when;
		end.append(time);
		head.append(end);
		const body = make('div', 'note-body');
		const text = make('div', 'note-text');
		text.innerHTML = n.html; // the note's own Markdown, rendered by the site build from a file in this repo
		body.append(text);
		if (n.video) {
			// a short clip: muted on a loop like a gif, playing only while on screen, with the image as its poster
			const video = make('video', 'note-pic');
			video.src = n.video;
			if (n.image) {
				video.poster = n.image;
			}
			video.muted = true;
			video.loop = true;
			video.playsInline = true;
			video.preload = 'none';
			video.setAttribute('aria-label', n.alt);
			body.append(video);
		} else if (n.image) {
			const img = make('img', 'note-pic');
			img.src = n.image;
			img.alt = n.alt;
			img.loading = 'lazy';
			img.decoding = 'async';
			body.append(img);
		}
		note.append(head, body);
		li.append(note);
		return li;
	}

	// the posts, with their dates
	let above = '9999-12-31';
	const posts = [...list.children].map((li, i) => {
		const a = li.querySelector('a');
		const date = (a && dates[a.getAttribute('href')]) || above;
		above = date;
		return { li, date, kind: 0, order: i };
	});

	function play(v, on) {
		if (on && !reduceQuery.matches) {
			v.play().catch(() => {}); // a browser that refuses leaves the poster
		} else {
			v.pause();
		}
	}

	ready.then((notes) => {
		const items = posts.concat(notes.map((n) => ({ li: noteRow(n), date: n.date, kind: 1, slug: n.slug })));
		items.sort((a, b) => {
			if (a.date !== b.date) {
				return a.date < b.date ? 1 : -1;
			}
			if (a.kind !== b.kind) {
				return a.kind - b.kind;
			}
			return a.kind === 0 ? a.order - b.order : (a.slug < b.slug ? 1 : -1);
		});
		list.replaceChildren(...items.map((it) => it.li));

		const clips = list.querySelectorAll('video.note-pic');
		if (clips.length && 'IntersectionObserver' in window) {
			const seen = new Set();
			const io = new IntersectionObserver((entries) => {
				entries.forEach((en) => {
					seen[en.isIntersecting ? 'add' : 'delete'](en.target);
					play(en.target, en.isIntersecting);
				});
			}, { rootMargin: '120px 0px' });
			clips.forEach((v) => io.observe(v));
			reduceQuery.addEventListener('change', () => clips.forEach((v) => play(v, seen.has(v))));
		}

		// a link to one note (/writing/#slug, or the old /notes/#slug) opens it and goes to it
		function openLinked() {
			const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
			if (target && list.contains(target)) {
				target.querySelector('details').open = true;
				target.scrollIntoView();
			}
		}
		openLinked();
		window.addEventListener('hashchange', openLinked);
	});
})();
