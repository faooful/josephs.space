// Notes feed. GitHub Pages builds notes/index.json from the notes/*.md files (see that file and the README),
// so adding a note is only adding a file. This script reads that feed for the map (js/metro.js) and, on
// /notes, draws the page. Plain script, no build step.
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

	// ---------- the /notes page ----------
	// The 3 newest notes in full, then one little line per project with its notes as stations, oldest on the
	// left and newest on the right. A station opens its note under the line. /notes/#slug (the map links here
	// that way) opens that note.
	const latestEl = document.getElementById('notes-latest');
	const projectsEl = document.getElementById('notes-projects');
	if (!latestEl || !projectsEl) {
		return;
	}

	function make(tag, cls, text) {
		const n = document.createElement(tag);
		if (cls) {
			n.className = cls;
		}
		if (text) {
			n.textContent = text;
		}
		return n;
	}

	function media(n, cls) {
		if (n.video) {
			// a short clip: plays muted on a loop like a gif, with the note's image as its poster
			const video = make('video', cls);
			video.src = n.video;
			if (n.image) {
				video.poster = n.image;
			}
			video.muted = true;
			video.autoplay = !matchMedia('(prefers-reduced-motion: reduce)').matches;
			video.loop = true;
			video.playsInline = true;
			video.preload = 'metadata';
			video.setAttribute('aria-label', n.alt);
			return video;
		}
		if (n.image) {
			const img = make('img', cls);
			img.src = n.image;
			img.alt = n.alt;
			img.loading = 'lazy';
			img.decoding = 'async';
			return img;
		}
		return null;
	}

	function meta(n, withProject) {
		const p = make('p', 'np-meta');
		const time = make('time', '', n.when);
		time.dateTime = n.date;
		p.append(time);
		if (withProject && n.project) {
			p.append(' · ' + n.project);
		}
		return p;
	}

	function body(n) {
		const text = make('div', 'np-text');
		text.innerHTML = n.html; // the note's own Markdown, rendered by the site build from a file in this repo
		return text;
	}

	const nameOf = (n) => n.title || n.label || n.project || n.when;
	const stationName = (n) => {
		const t = n.label || n.title || n.project || n.whenShort;
		return t.length > 22 ? t.slice(0, 21).trimEnd() + '…' : t;
	};
	const monthYear = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + iso.slice(0, 4);
	function between(first, last) { // dates of a project's oldest and newest notes -> "Oct to Nov 2026"
		const a = monthYear(first);
		const b = monthYear(last);
		if (a === b) {
			return b;
		}
		return first.slice(0, 4) === last.slice(0, 4) ? a.split(' ')[0] + ' to ' + b : a + ' to ' + b;
	}

	function latestCard(n) {
		const li = make('li', 'np-card');
		const m = media(n, 'np-card-media');
		if (m) {
			li.append(m);
		}
		li.append(meta(n, true), make('h3', 'np-card-title', nameOf(n)), body(n));
		return li;
	}

	const rows = [];
	function projectRow(name, list, index) { // list: newest first
		const row = make('section', 'np-row');
		row.id = 'project-' + (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'notes');
		const head = make('div', 'np-row-head');
		const h = make('h3', '', name);
		h.id = row.id + '-name';
		row.setAttribute('aria-labelledby', h.id);
		head.append(h, make('p', 'np-meta', list.length + (list.length === 1 ? ' note · ' : ' notes · ') + between(list[list.length - 1].date, list[0].date)));
		const track = make('div', 'np-track');
		const stops = make('ol', 'np-stops');
		const open = make('div', 'np-open');
		open.id = 'np-open-' + index;
		open.hidden = true;
		const buttons = [];
		list.slice().reverse().forEach((n) => {
			const li = make('li');
			const b = make('button', 'np-stop');
			b.type = 'button';
			b.id = n.slug;
			b.setAttribute('aria-expanded', 'false');
			b.setAttribute('aria-controls', open.id);
			b.append(make('span', 'np-glyph'), make('span', 'np-label', stationName(n)));
			b.addEventListener('click', () => show(b.getAttribute('aria-expanded') === 'true' ? null : n, true));
			li.append(b);
			stops.append(li);
			buttons.push([n, b]);
		});
		track.append(stops);
		row.append(head, track, open);

		function show(n, fromClick) {
			buttons.forEach(([x, b]) => {
				b.setAttribute('aria-expanded', String(x === n));
				b.classList.toggle('is-current', x === n);
			});
			open.replaceChildren();
			open.hidden = !n;
			if (n) {
				open.append(meta(n, false), make('h4', 'np-open-title', nameOf(n)), body(n));
				const m = media(n, 'np-open-media');
				if (m) {
					open.append(m);
				}
			}
			if (fromClick) {
				history.replaceState(null, '', n ? '#' + n.slug : location.pathname + location.search);
			}
		}
		rows.push({ row, track, buttons, show });
		return row;
	}

	function openFromHash() {
		const slug = decodeURIComponent(location.hash.slice(1));
		const hit = slug && rows.find((r) => r.buttons.some(([n]) => n.slug === slug));
		if (!hit) {
			return;
		}
		const [n, b] = hit.buttons.find(([x]) => x.slug === slug);
		hit.show(n, false);
		b.scrollIntoView({ block: 'nearest', inline: 'center' });
		hit.row.scrollIntoView({ block: 'start' });
	}

	ready.then((notes) => {
		document.getElementById('notes-count').textContent = notes.length ? String(notes.length) : '';
		document.getElementById('notes-empty').hidden = notes.length > 0;
		if (!notes.length) {
			return;
		}
		latestEl.append(...notes.slice(0, 3).map(latestCard));
		document.getElementById('notes-latest-sec').hidden = false;

		// projects in the order of their newest note; notes with no project go together at the end
		const groups = new Map();
		notes.forEach((n) => {
			const key = n.project || '';
			if (!groups.has(key)) {
				groups.set(key, []);
			}
			groups.get(key).push(n);
		});
		const keys = [...groups.keys()].filter(Boolean).concat(groups.has('') ? [''] : []);
		projectsEl.append(...keys.map((k, i) => projectRow(k || 'Other notes', groups.get(k), i)));
		document.getElementById('notes-projects-sec').hidden = false;
		// a long line starts scrolled to its newest stations
		rows.forEach((r) => { r.track.scrollLeft = r.track.scrollWidth; });
		openFromHash();
		addEventListener('hashchange', openFromHash);
	});
})();
