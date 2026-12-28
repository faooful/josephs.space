// Home map: Mini Metro style radial hub. Plain script, no build step.
// The site's normal page in index.html (#metro-list) is the source of truth for stations; this file adds geometry,
// drawing, pan and zoom, popups, the intro, and one requestAnimationFrame loop for trains,
// passengers and pulses. Reduced motion skips the intro and freezes the live layer.
// While the Site view is showing (js/site.js), the map sits hidden with its loop stopped.
// The Notes line comes from the notes feed (js/notes.js), so the map waits for it and draws once.
(window.siteNotes ? window.siteNotes.ready : Promise.resolve([])).then(function (notes) {
	'use strict';

	const body = document.body;
	const view = document.getElementById('metro-view');
	const svg = document.getElementById('metro-svg');
	if (!body.classList.contains('metro-page') || !view || !svg) {
		return;
	}

	const NS = 'http://www.w3.org/2000/svg';
	const WORLD = { w: 1440, h: 900 };
	const HUB = [720, 450];
	const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	const onMap = () => document.documentElement.dataset.view === 'map';

	// ---------- geometry (world units, octilinear only) ----------
	// route: the solid part trains run on. stubs: dashed "coming soon" segments.
	const LINES = {
		case: { route: [[590, 450], [420, 450], [330, 540], [330, 640], [400, 710], [530, 710]], stubs: [[[708, 450], [590, 450]]], trains: 3 },
		side: { route: [[720, 450], [720, 200], [790, 130], [1230, 130], [1280, 180], [1280, 730]], stubs: [[[1280, 730], [1280, 800]]], trains: 3 },
		write: { route: [[732, 450], [732, 210], [900, 210], [900, 36]], stubs: [], trains: 2 },
		// Notes with no notes yet: a short dashed stub off the hub, no route, no trains (see the notes feed below)
		notes: { route: null, stubs: [[[720, 450], [720, 560]]], trains: 0 }
	};
	const LINE_NAMES = { case: 'Case Studies', side: 'Side Projects', write: 'Writing', notes: 'Notes' };
	const LINE_ORDER = ['case', 'side', 'write', 'notes'];
	const SHAPES = { case: 'square', side: 'circle', write: 'triangle', notes: 'diamond' };

	// id: [x, y, label dx, label dy, anchor], in the order the stations come along their lines
	const PLACES = {
		datadog: [630, 450, 0, -26, 'middle'], p44: [530, 450, 0, -26, 'middle'], spotify: [440, 450, 0, -26, 'middle'],
		hologram: [375, 495, -22, 0, 'end'], google: [330, 575, -22, 0, 'end'], slo: [330, 630, -22, 0, 'end'],
		ubuntu: [450, 710, 0, 28, 'middle'], cell: [530, 710, 0, 28, 'middle'],
		slowwindow: [726, 402, -26, 0, 'end'], seeds: [726, 354, -26, 0, 'end'], checkdeck: [726, 306, -26, 0, 'end'], keep: [726, 258, -26, 0, 'end'], drift: [726, 210, -26, 0, 'end'],
		postcards: [820, 210, 0, 28, 'middle'],
		prmap: [755, 165, -22, 0, 'end'], cli: [830, 130, 0, 28, 'middle'],
		obs: [900, 130, 14, 28, 'start'], workbench: [1000, 130, 0, -26, 'middle'], signals: [1090, 130, 0, 28, 'middle'],
		mocking: [1180, 130, 0, -26, 'middle'],
		frost: [1280, 270, 22, 0, 'start'], dota: [1280, 345, 22, 0, 'start'], notetab: [1280, 420, 22, 0, 'start'],
		reading: [1280, 495, 22, 0, 'start'], ffind: [1280, 570, 22, 0, 'start'], fsound: [1280, 645, 22, 0, 'start'],
		druids: [1280, 720, 22, 0, 'start'],
		taste: [900, 76, 22, 0, 'start'], 'writing-index': [900, 36, 22, 0, 'start']
	};
	const DECO = [{ id: 'next-project', line: 'side', label: 'Next project', place: [1280, 790, 22, 0, 'start'] }];
	// The few places where waiting passengers would sit on a line or a label.
	const PAX_SIDE = { slowwindow: [-1, 1], seeds: [-1, 1], checkdeck: [-1, 1], keep: [-1, 1], drift: [-1, 1], cli: [-1, 0], obs: [1, 1], postcards: [0, -1], 'writing-index': [-1, 0], taste: [-1, 0] };

	// ---------- the notes feed ----------
	// The 5 newest notes and an 'All notes' terminus go into the list's Notes section, so they are stations like
	// any other. They run down from the hub and then east, one slot each; with no notes the stub stays.
	const list = document.getElementById('metro-list');
	const NOTE_STOPS = 5;
	const NOTE_SLOTS = [[720, 545, -22, 0, 'end'], [830, 630, 0, 28, 'middle'], [920, 630, 0, -26, 'middle'], [1010, 630, 0, 28, 'middle'], [1100, 630, 0, -26, 'middle'], [1190, 630, 0, 28, 'middle']];
	const shortLabel = (t) => (t.length > 20 ? t.slice(0, 19).trimEnd() + '\u2026' : t);

	const notesBySlug = new Map(notes.map((n) => [n.slug, n]));
	function noteLi(id, kicker, label, href, cta, title, meta, image, alt, slug) {
		const li = document.createElement('li');
		li.dataset.station = id;
		if (slug) {
			li.dataset.note = slug;
		}
		li.dataset.label = label;
		if (kicker) {
			li.dataset.kicker = kicker;
			const k = document.createElement('span');
			k.className = 'ml-kicker';
			k.textContent = kicker;
			li.append(k);
		}
		if (image) {
			li.dataset.image = image;
			li.dataset.previewAlt = alt;
		}
		const a = document.createElement('a');
		a.href = href;
		a.dataset.cta = cta;
		a.textContent = title;
		li.append(a);
		if (meta) {
			const m = document.createElement('span');
			m.className = 'ml-meta';
			m.textContent = meta;
			li.append(m);
		}
		return li;
	}

	const noteList = list.querySelector('section[data-line="notes"] ul');
	const newest = notes.slice(0, NOTE_STOPS);
	if (newest.length && noteList) {
		noteList.replaceChildren(...newest.map((n) => noteLi('note-' + n.slug, [n.when, n.project].filter(Boolean).join(' \u00b7 '),
			shortLabel(n.label || n.title || n.project || n.whenShort), 'writing/#' + n.slug, 'Read it in Writing', n.title || n.text, n.title ? n.text : '', n.image, n.alt, n.slug)),
		noteLi('all-notes', '', 'All notes', 'writing/', 'Read all writing', 'All notes', 'Every note and post, newest first.', '', ''));
		const stops = NOTE_SLOTS.slice(0, newest.length + 1);
		stops.forEach((slot, i) => {
			PLACES[i < newest.length ? 'note-' + newest[i].slug : 'all-notes'] = slot;
		});
		const end = stops[stops.length - 1];
		LINES.notes = { route: [HUB, [720, 560], [790, 630], [end[0], 630]], stubs: [], trains: 1 };
	}

	// ---------- read stations from the list ----------
	const stations = new Map();

	function textOf(el, sel) {
		const found = el.querySelector(sel);
		return found ? found.textContent.trim() : '';
	}

	function entryFrom(li, line) {
		const link = li.querySelector('a');
		return {
			line,
			title: link ? link.textContent.trim() : textOf(li, '.ml-title'),
			meta: textOf(li, '.ml-meta'),
			kicker: li.dataset.kicker || '',
			company: li.dataset.company || '',
			link,
			cta: link ? (link.dataset.cta || 'Open') : '',
			soon: li.hasAttribute('data-soon'),
			preview: li.dataset.preview || '',
			image: li.dataset.image || '',
			previewAlt: li.dataset.previewAlt || '',
			note: li.dataset.note || ''
		};
	}

	// The page can show its items in any order; the map always takes them line by line, along each line.
	// An item with no place here is on the page but not on the map.
	const placeOrder = Object.keys(PLACES);
	const lineItems = (line) => Array.from(list.querySelectorAll('section[data-line="' + line + '"] li[data-station]'))
		.filter((li) => PLACES[li.dataset.station])
		.sort((a, b) => placeOrder.indexOf(a.dataset.station) - placeOrder.indexOf(b.dataset.station));

	LINE_ORDER.forEach((line) => {
		lineItems(line).forEach((li) => {
			const id = li.dataset.station;
			const entry = entryFrom(li, line);
			const known = stations.get(id);
			if (known) {
				known.entries.push(entry);
				known.lines.push(line);
				return;
			}
			stations.set(id, { id, place: PLACES[id], lines: [line], entries: [entry], label: li.dataset.label || entry.title, soon: entry.soon });
		});
	});

	// ---------- svg helpers ----------
	function el(tag, attrs, parent) {
		const node = document.createElementNS(NS, tag);
		for (const key in attrs) {
			node.setAttribute(key, attrs[key]);
		}
		if (parent) {
			parent.appendChild(node);
		}
		return node;
	}

	function roundedPath(pts, r) {
		let d = 'M' + pts[0][0] + ' ' + pts[0][1];
		for (let i = 1; i < pts.length - 1; i++) {
			const [px, py] = pts[i - 1];
			const [cx, cy] = pts[i];
			const [nx, ny] = pts[i + 1];
			const l1 = Math.hypot(cx - px, cy - py);
			const l2 = Math.hypot(nx - cx, ny - cy);
			const rr = Math.min(r, l1 / 2, l2 / 2);
			d += ' L' + (cx - (cx - px) / l1 * rr) + ' ' + (cy - (cy - py) / l1 * rr) + ' Q' + cx + ' ' + cy + ' ' + (cx + (nx - cx) / l2 * rr) + ' ' + (cy + (ny - cy) / l2 * rr);
		}
		const last = pts[pts.length - 1];
		return d + ' L' + last[0] + ' ' + last[1];
	}

	function tBar(g, pts, cls) {
		const [ax, ay] = pts[pts.length - 2];
		const [bx, by] = pts[pts.length - 1];
		const len = Math.hypot(bx - ax, by - ay);
		const ux = (bx - ax) / len;
		const uy = (by - ay) / len;
		return el('line', { x1: bx - uy * 13, y1: by + ux * 13, x2: bx + uy * 13, y2: by - ux * 13, class: cls }, g);
	}

	function glyphPath(shape, x, y, s) {
		const h = s / 2;
		if (shape === 'square') {
			const q = h * 0.9;
			return 'M' + (x - q) + ' ' + (y - q) + 'h' + 2 * q + 'v' + 2 * q + 'h' + -2 * q + 'Z';
		}
		if (shape === 'triangle') {
			const t = s * 1.1;
			return 'M' + x + ' ' + (y - t * 0.58) + 'L' + (x + t / 2) + ' ' + (y + t * 0.29) + 'L' + (x - t / 2) + ' ' + (y + t * 0.29) + 'Z';
		}
		if (shape === 'diamond') {
			const t = h * 1.15;
			return 'M' + x + ' ' + (y - t) + 'L' + (x + t) + ' ' + y + 'L' + x + ' ' + (y + t) + 'L' + (x - t) + ' ' + y + 'Z';
		}
		return 'M' + (x - h) + ' ' + y + 'a' + h + ' ' + h + ' 0 1 0 ' + s + ' 0a' + h + ' ' + h + ' 0 1 0 ' + -s + ' 0Z';
	}

	// ---------- draw ----------
	const world = el('g', { class: 'm-world' }, svg);
	const gBack = el('g', { class: 'm-back', 'aria-hidden': 'true' }, world);
	const gLines = el('g', { 'aria-hidden': 'true' }, world);
	const gLive = el('g', { class: 'm-live', 'aria-hidden': 'true' }, world);
	const gStations = el('g', {}, world);
	const gLabels = el('g', { 'aria-hidden': 'true' }, world);

	// Backdrop: a faint district grid, one river and three parks, all behind the lines.
	for (let x = 0; x <= WORLD.w; x += 80) {
		el('line', { x1: x, y1: -200, x2: x, y2: WORLD.h + 200, class: 'm-grid' }, gBack);
	}
	for (let y = 0; y <= WORLD.h; y += 80) {
		el('line', { x1: -200, y1: y, x2: WORLD.w + 200, y2: y, class: 'm-grid' }, gBack);
	}
	el('path', { class: 'm-river', d: 'M-80 840 C 180 800 360 640 560 600 S 900 560 1080 470 S 1320 300 1540 250' }, gBack);
	el('rect', { class: 'm-park', x: 980, y: 220, width: 170, height: 110, rx: 24 }, gBack);
	el('rect', { class: 'm-park', x: 450, y: 610, width: 190, height: 130, rx: 24 }, gBack);
	el('rect', { class: 'm-park', x: 420, y: 140, width: 150, height: 120, rx: 24 }, gBack);

	const routes = {};
	const drawables = []; // for the intro: { el, len, from } solid lines drawn outward
	const fadeIns = []; // stubs, caps and decorations that fade in after the lines
	for (const key in LINES) {
		const spec = LINES[key];
		spec.stubs.forEach((pts) => {
			const stub = el('path', { d: roundedPath(pts, 16), class: 'm-stub m-' + key }, gLines);
			fadeIns.push(stub);
		});
		if (!spec.route) {
			fadeIns.push(tBar(gLines, spec.stubs[0], 'm-cap m-' + key + ' m-stub'));
			// no legend: a hover title and a label say what the dashed stub is
			const tag = LINE_NAMES[key] + ', coming soon';
			const hint = el('g', { class: 'm-stub-hint', role: 'img', 'aria-label': tag }, gStations);
			el('title', {}, hint).textContent = tag;
			el('path', { d: roundedPath(spec.stubs[0], 16), class: 'm-stub-hit' }, hint);
			continue;
		}
		const path = el('path', { d: roundedPath(spec.route, 16), class: 'm-line m-' + key }, gLines);
		const len = path.getTotalLength();
		const last = spec.stubs.length && spec.stubs[spec.stubs.length - 1][0][0] === spec.route[spec.route.length - 1][0] && spec.stubs[spec.stubs.length - 1][0][1] === spec.route[spec.route.length - 1][1]
			? spec.stubs[spec.stubs.length - 1] : spec.route;
		const cap = tBar(gLines, last, 'm-cap m-' + key + (last === spec.route ? '' : ' m-stub'));
		fadeIns.push(cap);
		// sample every 2 units so trains never call getPointAtLength in the loop
		const n = Math.ceil(len / 2) + 1;
		const xs = new Float32Array(n);
		const ys = new Float32Array(n);
		for (let i = 0; i < n; i++) {
			const p = path.getPointAtLength(Math.min(len, i * 2));
			xs[i] = p.x;
			ys[i] = p.y;
		}
		routes[key] = { key, path, len, xs, ys, stops: [] };
		const offset = key === 'case' ? 0.18 : 0; // red starts after Datadog's dashed stretch
		drawables.push({ el: path, len, delay: offset });
	}

	function nearestOn(route, x, y) {
		let best = Infinity;
		let at = 0;
		for (let i = 0; i < route.xs.length; i++) {
			const d = (route.xs[i] - x) ** 2 + (route.ys[i] - y) ** 2;
			if (d < best) {
				best = d;
				at = i;
			}
		}
		return { s: at * 2, d: Math.sqrt(best) };
	}

	function hubDistance(line, x, y) {
		const r = routes[line];
		const hit = nearestOn(r, x, y);
		return hit.d < 14 ? hit.s : Math.hypot(x - HUB[0], y - HUB[1]);
	}

	const stationEls = new Map();
	const labelEls = new Map();

	function drawStation(st, deco) {
		const [x, y, dx, dy, anchor] = st.place;
		const inter = st.lines.length > 1;
		const shape = inter ? 'circle' : SHAPES[st.lines[0]];
		const size = inter ? 28 : 22;
		const cls = 'st' + (inter ? ' st--inter' : '') + (st.soon ? ' st--soon' : '') + (deco ? ' st--deco st--soon' : '');
		const g = el('g', deco ? { class: cls, 'aria-hidden': 'true' } : { class: cls, tabindex: '0', role: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-id': st.id }, gStations);
		if (!deco) {
			const lineNames = st.lines.map((l) => LINE_NAMES[l]).join(' and ');
			const extra = st.soon ? ', coming soon' : '';
			g.setAttribute('aria-label', st.label + extra + ', ' + lineNames);
		}
		el('circle', { cx: x, cy: y, r: 22, class: 'st-hit' }, g);
		el('circle', { cx: x, cy: y, r: size / 2 + 8, class: 'st-ring' }, g);
		el('path', { d: glyphPath(shape, x, y, size), class: 'st-glyph' }, g);
		const label = el('text', { x: x + dx, y: y + dy, 'text-anchor': anchor, 'dominant-baseline': 'middle', class: deco || st.soon ? 'm-label-sm' : 'm-label' }, gLabels);
		label.textContent = st.label;
		const along = hubDistance(st.lines[0], x, y);
		const item = { st, g, label, x, y, shape, size, along, line: st.lines[0], waiting: [] };
		if (!deco) {
			stationEls.set(st.id, item);
			labelEls.set(st.id, label);
		}
		return item;
	}

	stations.forEach((st) => drawStation(st, false));
	const decoItems = DECO.map((d) => drawStation({ id: d.id, place: d.place, lines: [d.line], label: d.label, entries: [] }, true));
	decoItems.forEach((d) => {
		fadeIns.push(d.g, d.label);
	});
	// hub: opens the bio from the list, so the words live in one place. First in tab order.
	const [bioName, bioRole] = textOf(list, '.ml-ident').split(' · ');
	const hub = el('g', { class: 'st st--hub', tabindex: '0', role: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'data-id': 'hub', 'aria-label': bioName + ', ' + bioRole + ', about' }, gStations);
	gStations.insertBefore(hub, gStations.querySelector('.st[data-id]'));
	el('circle', { cx: HUB[0], cy: HUB[1], r: 30, class: 'st-hit' }, hub);
	el('circle', { cx: HUB[0], cy: HUB[1], r: 28, class: 'st-ring' }, hub);
	el('path', { d: glyphPath('circle', HUB[0], HUB[1], 40), class: 'st-glyph' }, hub);
	const hubName = el('text', { x: HUB[0] + 30, y: HUB[1] + 32, class: 'm-label-hub m-hub-label', 'dominant-baseline': 'middle' }, gLabels);
	hubName.textContent = bioName;
	const hubRole = el('text', { x: HUB[0] + 30, y: HUB[1] + 52, class: 'm-label-sm m-hub-label', 'dominant-baseline': 'middle' }, gLabels);
	hubRole.textContent = bioRole;
	const hubItem = { bio: true, g: hub, label: hubName, x: HUB[0], y: HUB[1], shape: 'circle', size: 40 };

	// stops along each route, for trains
	stationEls.forEach((item) => {
		item.st.lines.forEach((line) => {
			const hit = nearestOn(routes[line], item.x, item.y);
			if (hit.d < 14) {
				routes[line].stops.push({ s: hit.s, item });
			}
		});
	});
	for (const key in routes) {
		routes[key].stops.sort((a, b) => a.s - b.s);
	}
	const liveStops = []; // stations where passengers wait (not "coming soon")
	stationEls.forEach((item) => {
		if (!item.st.soon) {
			liveStops.push(item);
		}
	});

	// ---------- camera ----------
	const cam = { k: 1, tx: 0, ty: 0 };
	let vw = view.clientWidth;
	let vh = view.clientHeight;
	const small = () => vw <= 640;
	const fitK = () => Math.min(vw / (WORLD.w + 80), vh / (WORLD.h + 80));
	const maxK = 2.6;
	const fitPad = () => Math.min(small() ? 24 : 40, vw / 8, vh / 8);
	const panPad = () => Math.min(small() ? 28 : 48, vw / 8, vh / 8);

	function growBox(box, x0, y0, x1, y1) {
		box.minX = Math.min(box.minX, x0);
		box.minY = Math.min(box.minY, y0);
		box.maxX = Math.max(box.maxX, x1);
		box.maxY = Math.max(box.maxY, y1);
	}

	function addLabelBox(box, node, x, y, anchor, size) {
		const text = (node && node.textContent) || '';
		const w = Math.max(size, text.length * size * 0.62);
		const h = size * 1.25;
		let x0 = x;
		if (anchor === 'middle') {
			x0 = x - w / 2;
		} else if (anchor === 'end') {
			x0 = x - w;
		}
		growBox(box, x0, y - h / 2, x0 + w, y + h / 2);
		try {
			const drawn = node.getBBox();
			if (drawn.width > 0 && drawn.height > 0) {
				growBox(box, drawn.x, drawn.y, drawn.x + drawn.width, drawn.y + drawn.height);
			}
		} catch (e) {
			// getBBox can fail while the map is hidden; the estimate above still holds
		}
	}

	// Stations, labels, the hub and the line ends: the drawn map, not the backdrop grid.
	function measureContent() {
		const box = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
		const addMark = (x, y, r) => growBox(box, x - r, y - r, x + r, y + r);
		stationEls.forEach((item) => {
			addMark(item.x, item.y, 20);
			const [, , dx, dy, anchor] = item.st.place;
			addLabelBox(box, item.label, item.x + dx, item.y + dy, anchor, item.st.soon ? 13 : 14);
		});
		decoItems.forEach((item) => {
			addMark(item.x, item.y, 18);
			addLabelBox(box, item.label, item.x + 22, item.y, 'start', 13);
		});
		addMark(HUB[0], HUB[1], 30);
		addLabelBox(box, hubName, HUB[0] + 30, HUB[1] + 32, 'start', 16);
		addLabelBox(box, hubRole, HUB[0] + 30, HUB[1] + 52, 'start', 13);
		for (const key in LINES) {
			const spec = LINES[key];
			(spec.route || []).concat(...(spec.stubs || [])).forEach(([x, y]) => addMark(x, y, 14));
		}
		const pad = 12;
		box.minX -= pad;
		box.minY -= pad;
		box.maxX += pad;
		box.maxY += pad;
		box.w = Math.max(1, box.maxX - box.minX);
		box.h = Math.max(1, box.maxY - box.minY);
		return box;
	}

	const content = measureContent();
	// Fit the whole map in the viewport with a little air, so zooming out never leaves a tiny map in empty canvas.
	const minK = () => Math.min((vw - fitPad() * 2) / content.w, (vh - fitPad() * 2) / content.h);

	function restView() {
		if (small()) {
			return { k: Math.max(1, minK()), cx: 845, cy: 420 };
		}
		return { k: Math.max(minK(), Math.min(1.3, fitK() * 1.15)), cx: 770, cy: 430 };
	}

	function setCam(k, cx, cy) {
		cam.k = k;
		cam.tx = vw / 2 - cx * k;
		cam.ty = vh / 2 - cy * k;
		applyCam();
	}

	function clampAxis(t, viewSize, minW, maxW) {
		const pad = panPad();
		const start = minW * cam.k;
		const end = maxW * cam.k;
		const size = end - start;
		if (size + pad * 2 <= viewSize) {
			return Math.min(viewSize - pad - end, Math.max(pad - start, t));
		}
		if (size <= viewSize) {
			return Math.min(viewSize - end, Math.max(-start, t));
		}
		// Zoomed in: an outermost station or label can sit at the center, and no further.
		return Math.min(viewSize / 2 - start, Math.max(viewSize / 2 - end, t));
	}

	function clampCam() {
		cam.tx = clampAxis(cam.tx, vw, content.minX, content.maxX);
		cam.ty = clampAxis(cam.ty, vh, content.minY, content.maxY);
	}

	function drawCam() {
		world.setAttribute('transform', 'translate(' + cam.tx.toFixed(2) + ' ' + cam.ty.toFixed(2) + ') scale(' + cam.k.toFixed(4) + ')');
		drawCursor();
	}

	function applyCam() {
		const nextK = Math.min(maxK, Math.max(minK(), cam.k));
		if (nextK !== cam.k) {
			const cx = (vw / 2 - cam.tx) / cam.k;
			const cy = (vh / 2 - cam.ty) / cam.k;
			cam.k = nextK;
			cam.tx = vw / 2 - cx * cam.k;
			cam.ty = vh / 2 - cy * cam.k;
		}
		clampCam();
		drawCam();
		svg.classList.toggle('is-far', cam.k < 0.62);
	}

	function zoomAt(factor, sx, sy) {
		const k = Math.min(maxK, Math.max(minK(), cam.k * factor));
		cam.tx = sx - (sx - cam.tx) * (k / cam.k);
		cam.ty = sy - (sy - cam.ty) * (k / cam.k);
		cam.k = k;
		applyCam();
	}

	const toScreen = (x, y) => [x * cam.k + cam.tx, y * cam.k + cam.ty];

	// ---------- the Online cursor ----------
	// It lives at a point on the map, so it pans and zooms with it. It drifts to a station in view, pauses, drifts on.
	const cursorEl = view.querySelector('.home-cursor');
	const cursor = { x: 860, y: 330, from: null, to: null, t: 0, wait: 1.5, toStation: false };
	const DRIFT_S = 3;

	function drawCursor() {
		const [sx, sy] = toScreen(cursor.x, cursor.y);
		const s = Math.min(1.6, Math.max(0.6, cam.k)); // grows and shrinks with the map, within what stays readable
		cursorEl.style.transform = 'translate(' + (sx - 4).toFixed(1) + 'px, ' + (sy - 4).toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
	}

	function cursorTarget() {
		cursor.toStation = !cursor.toStation;
		if (cursor.toStation) {
			const inView = liveStops.filter((item) => {
				const [sx, sy] = toScreen(item.x, item.y);
				return sx > 40 && sx < vw - 120 && sy > 100 && sy < vh - 80;
			});
			if (inView.length) {
				const item = inView[Math.floor(Math.random() * inView.length)];
				return [item.x, item.y];
			}
		}
		const sx = 40 + Math.random() * Math.max(0, vw - 160);
		const sy = 100 + Math.random() * Math.max(0, vh - 180);
		return [(sx - cam.tx) / cam.k, (sy - cam.ty) / cam.k];
	}

	function stepCursor(dt) {
		if (!cursor.to) {
			cursor.wait -= dt;
			if (cursor.wait <= 0) {
				cursor.from = [cursor.x, cursor.y];
				cursor.to = cursorTarget();
				cursor.t = 0;
			}
			return;
		}
		cursor.t = Math.min(1, cursor.t + dt / DRIFT_S);
		const e = DRIFT(cursor.t);
		cursor.x = mix(cursor.from[0], cursor.to[0], e);
		cursor.y = mix(cursor.from[1], cursor.to[1], e);
		if (cursor.t >= 1) {
			cursor.to = null;
			cursor.wait = 1.2 + Math.random() * 4;
		}
		drawCursor();
	}

	// ---------- station pages ----------
	// A station opens as a page of its own, and its line comes with it: the route, sampled in screen space, comes off the
	// map and straightens point by point into a track across the top of the page, unzipping outward from the station you
	// clicked, while the page fills in behind it. The stations on that line travel to evenly spaced stops on the track.
	// Back and forward walk every station line by line (the hub's About page first), the marker sliding along the track;
	// crossing onto another line draws the new line's track in. Closing folds the track back into the map.
	// The track is a plain SVG path rebuilt each frame from samples read once, so frames do no layout reads.
	const page = document.getElementById('metro-page');
	const pageTrack = page.querySelector('.mp-track');
	const pageStops = page.querySelector('.mp-stops');
	const pageBody = page.querySelector('.mp-body');
	const pageScroll = page.querySelector('.mp-scroll');
	const pageFade = page.querySelectorAll('.mp-bg, .mp-head');
	const pageChrome = page.querySelectorAll('.mp-bar, .mp-nav');
	const pageClose = page.querySelector('.mp-close');
	const pageLine = page.querySelector('.mp-line');
	const pageCount = page.querySelector('.mp-count');
	const prevBtn = page.querySelector('.mp-prev');
	const nextBtn = page.querySelector('.mp-next');
	const bar = document.querySelector('.site-bar');
	const dock = document.querySelector('.metro-dock');

	const mix = (a, b, e) => a + (b - a) * e;
	const f1 = (v) => v.toFixed(1);
	const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

	// cubic-bezier easing, tabulated once so a frame only looks it up
	function bezier(x1, y1, x2, y2) {
		const n = 256;
		const xs = [];
		const ys = [];
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			const u = 1 - t;
			xs.push(3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t);
			ys.push(3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t);
		}
		return (x) => {
			if (x <= 0) {
				return 0;
			}
			if (x >= 1) {
				return 1;
			}
			let i = 1;
			while (xs[i] < x) {
				i++;
			}
			return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
		};
	}
	const SWEEP = bezier(0.7, 0, 0.2, 1); // lifts off slowly, sweeps, settles
	const GLIDE = bezier(0.16, 1, 0.3, 1); // expo-out, for the marker moving between stops
	const DRIFT = bezier(0.25, 0.46, 0.45, 0.94); // the Online cursor
	const OPEN_MS = 900;
	const CLOSE_MS = 700;
	const UNZIP = 0.3; // how much of the sweep the far ends of the line wait for the clicked station's end

	// the order pages come in: About, then each line's stations as the list gives them
	const lineStops = { hub: [hubItem] };
	const seq = [{ item: hubItem, line: 'hub' }];
	LINE_ORDER.forEach((line) => {
		lineStops[line] = [];
		lineItems(line).forEach((li) => {
			const item = stationEls.get(li.dataset.station);
			if (item && !lineStops[line].includes(item)) {
				lineStops[line].push(item);
				seq.push({ item, line });
			}
		});
	});
	const seqIndex = (item, line) => seq.findIndex((s) => s.item === item && s.line === line);

	// the whole line as drawn on the map, dashed stretches included, sampled evenly in world units
	function fullRoute(line) {
		const spec = LINES[line];
		if (!spec.route) {
			return spec.stubs[0];
		}
		const same = (a, b) => a[0] === b[0] && a[1] === b[1];
		let pts = spec.route.slice();
		spec.stubs.forEach((s) => {
			if (same(s[s.length - 1], pts[0])) {
				pts = s.slice(0, -1).concat(pts);
			} else if (same(s[0], pts[pts.length - 1])) {
				pts = pts.concat(s.slice(1));
			}
		});
		return pts;
	}

	const SAMPLES = 180;
	const geoCache = {};
	function lineGeo(line) {
		if (geoCache[line]) {
			return geoCache[line];
		}
		const pts = line === 'hub' ? [[HUB[0] - 1, HUB[1]], [HUB[0] + 1, HUB[1]]] : fullRoute(line);
		const probe = el('path', { d: roundedPath(pts, 16), visibility: 'hidden' }, svg);
		const len = probe.getTotalLength();
		const xs = new Float32Array(SAMPLES);
		const ys = new Float32Array(SAMPLES);
		for (let i = 0; i < SAMPLES; i++) {
			const q = probe.getPointAtLength((len * i) / (SAMPLES - 1));
			xs[i] = q.x;
			ys[i] = q.y;
		}
		probe.remove();
		const stops = lineStops[line];
		const at = [];
		stops.forEach((item, k) => {
			let best = Infinity;
			let idx = 0;
			for (let i = 0; i < SAMPLES; i++) {
				const d = (xs[i] - item.x) ** 2 + (ys[i] - item.y) ** 2;
				if (d < best) {
					best = d;
					idx = i;
				}
			}
			at.push(k ? Math.max(idx, at[k - 1]) : idx);
		});
		geoCache[line] = { line, xs, ys, stops, at };
		return geoCache[line];
	}

	const trackY = () => (small() ? 72 : 88);
	const stopXs = (g) => {
		const n = g.stops.length;
		const m = small() ? 32 : Math.max(64, vw * 0.07);
		return g.stops.map((_, i) => (n === 1 ? vw / 2 : m + (i * (vw - 2 * m)) / (n - 1)));
	};

	// the straight track: every sample's place on it, stations on their stops and the ends run off the page
	function straightPoints(g, sx) {
		const N = SAMPLES;
		const n = sx.length;
		const gap = n > 1 ? sx[1] - sx[0] : vw / 3;
		const anchors = [];
		if (g.at[0] > 0) {
			anchors.push([0, sx[0] - gap * 0.6]);
		}
		g.at.forEach((i, k) => {
			if (!anchors.length || anchors[anchors.length - 1][0] < i) {
				anchors.push([i, sx[k]]);
			}
		});
		if (anchors[anchors.length - 1][0] < N - 1) {
			anchors.push([N - 1, sx[n - 1] + gap * 0.6]);
		}
		const out = new Float32Array(N);
		let a = 0;
		for (let i = 0; i < N; i++) {
			while (a < anchors.length - 2 && anchors[a + 1][0] < i) {
				a++;
			}
			const [i0, x0] = anchors[a];
			const [i1, x1] = anchors[Math.min(a + 1, anchors.length - 1)];
			out[i] = i1 === i0 ? x0 : mix(x0, x1, clamp((i - i0) / (i1 - i0), 0, 1));
		}
		return out;
	}

	// the track's drawing, built once per line: one path and a glyph per station
	const trackLine = el('path', { class: 'mp-line-path' }, pageTrack);
	const trackGlyphs = el('g', {}, pageTrack);
	const trackRing = el('circle', { class: 'mp-ring', r: 0 }, pageTrack);
	let track = null; // { g, cur, src: [xs, ys] screen, dst: xs, Y, glyphs, delay, e, w0 }

	function glyphSize(item, current, n = track.g.stops.length) {
		const room = n > 1 ? (vw - (small() ? 64 : 2 * Math.max(64, vw * 0.07))) / (n - 1) : vw;
		const base = Math.min(small() ? 16 : 20, room * 0.5); // a crowded track on a phone gets smaller stations
		return base * (Math.min(item.size, 28) / 22) * (current ? 1.45 : 1);
	}

	// sets up a track for line, its marker on stop cur, coming from the map as it is drawn now
	function buildTrack(line, cur) {
		const g = lineGeo(line);
		const Y = trackY();
		const sx = stopXs(g);
		const srcX = new Float32Array(SAMPLES);
		const srcY = new Float32Array(SAMPLES);
		for (let i = 0; i < SAMPLES; i++) {
			srcX[i] = g.xs[i] * cam.k + cam.tx;
			srcY[i] = g.ys[i] * cam.k + cam.ty;
		}
		const from = g.at[cur];
		const delay = new Float32Array(SAMPLES);
		const far = Math.max(from, SAMPLES - 1 - from) || 1;
		for (let i = 0; i < SAMPLES; i++) {
			delay[i] = (UNZIP * Math.abs(i - from)) / far;
		}
		trackGlyphs.replaceChildren();
		const glyphs = g.stops.map((item, k) => {
			const node = el('path', { class: 'mp-glyph' + (item.st && item.st.soon ? ' mp-glyph--soon' : '') }, trackGlyphs);
			const [mx, my] = toScreen(item.x, item.y);
			return { item, node, k, mx, my, ms: item.size * cam.k * (k === cur ? 1.22 : 1), x: sx[k], s: glyphSize(item, k === cur, g.stops.length), d: delay[g.at[k]] };
		});
		pageTrack.style.setProperty('--mp-line', line === 'hub' ? 'var(--home-primary)' : 'var(--line-' + line + ')');
		page.style.setProperty('--mp-line', line === 'hub' ? 'var(--home-primary)' : 'var(--line-' + line + ')');
		track = { line, g, cur, srcX, srcY, dst: straightPoints(g, sx), sx, Y, glyphs, delay, w0: 10 * cam.k, e: 0, ringX: sx[cur], ringS: glyphSize(g.stops[cur], true, g.stops.length) };
		trackLine.style.opacity = '';
		trackLine.style.strokeDasharray = '';
		return track;
	}

	// one frame of the morph: q 0 is the line on the map, 1 the straight track; each point waits its turn (the unzip)
	function drawTrack(t, q) {
		t.e = q;
		const span = 1 - UNZIP;
		let d = '';
		const at = (i) => SWEEP(clamp((q - t.delay[i]) / span, 0, 1));
		// the ends run off the page: they leave from the line's own ends
		const e0 = at(0);
		d += 'M' + f1(mix(t.srcX[0], -40, e0)) + ' ' + f1(mix(t.srcY[0], t.Y, e0));
		for (let i = 0; i < SAMPLES; i++) {
			const e = at(i);
			d += 'L' + f1(mix(t.srcX[i], t.dst[i], e)) + ' ' + f1(mix(t.srcY[i], t.Y, e));
		}
		const e1 = at(SAMPLES - 1);
		d += 'L' + f1(mix(t.srcX[SAMPLES - 1], vw + 40, e1)) + ' ' + f1(mix(t.srcY[SAMPLES - 1], t.Y, e1));
		trackLine.setAttribute('d', d);
		trackLine.style.strokeWidth = f1(mix(t.w0, small() ? 6 : 8, SWEEP(q))) + 'px';
		t.glyphs.forEach((gl) => {
			const e = SWEEP(clamp((q - gl.d) / span, 0, 1));
			gl.node.setAttribute('d', glyphPath(gl.item.shape, mix(gl.mx, gl.x, e), mix(gl.my, t.Y, e), mix(gl.ms, gl.s, e)));
			gl.node.style.strokeWidth = f1(mix(3 * cam.k, 3, e)) + 'px';
		});
		const ringOn = clamp((q - 0.85) / 0.15, 0, 1);
		trackRing.setAttribute('cx', f1(t.ringX));
		trackRing.setAttribute('cy', f1(t.Y));
		trackRing.setAttribute('r', f1(t.ringS / 2 + 9));
		trackRing.style.opacity = ringOn;
	}

	// one rAF tween at a time for the track; a new one takes over from wherever the last one got to
	let tweenRaf = 0;
	function tween(ms, fn, done) {
		cancelAnimationFrame(tweenRaf);
		const t0 = performance.now();
		const step = (now) => {
			const p = Math.min(1, (now - t0) / ms);
			fn(p);
			if (p < 1) {
				tweenRaf = requestAnimationFrame(step);
			} else {
				tweenRaf = 0;
				if (done) {
					done();
				}
			}
		};
		fn(0);
		tweenRaf = requestAnimationFrame(step);
	}

	// ---------- what a page says ----------
	function lineKey(line) {
		const key = document.createElementNS(NS, 'svg');
		key.setAttribute('class', 'm-line-key m-key--' + line);
		key.setAttribute('viewBox', '0 0 24 12');
		key.setAttribute('aria-hidden', 'true');
		el('path', { d: 'M0 6H24', class: 'k-line' }, key);
		el('path', { d: glyphPath(SHAPES[line], 12, 6, 8), class: 'k-glyph' }, key);
		return key;
	}

	const make = (tag, cls, text) => {
		const n = document.createElement(tag);
		if (cls) {
			n.className = cls;
		}
		if (text != null) {
			n.textContent = text;
		}
		return n;
	};

	// the biggest thing the page can show: the demo itself, a full screenshot, or the preview at full width
	function media(entry) {
		const href = entry.link ? entry.link.getAttribute('href') : '';
		const fig = make('figure', 'mp-media');
		if (/\.mp4$/i.test(href)) {
			const v = document.createElement('video');
			v.src = entry.link.href;
			v.muted = true;
			v.loop = true;
			v.autoplay = !reduceQuery.matches;
			v.playsInline = true;
			v.controls = true;
			v.preload = 'metadata';
			if (entry.preview) {
				v.poster = entry.preview + '-560.webp';
			}
			v.setAttribute('aria-label', entry.previewAlt || entry.title + ' demo');
			fig.classList.add('mp-media--video');
			fig.append(v);
			return fig;
		}
		const img = document.createElement('img');
		img.decoding = 'async';
		img.alt = entry.previewAlt;
		img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
		if (/\.(png|jpe?g|webp)$/i.test(href)) {
			img.src = entry.link.href;
			fig.classList.add('mp-media--full');
		} else if (entry.image) {
			img.src = entry.image;
			fig.classList.add('mp-media--note');
		} else if (entry.preview) {
			img.src = entry.preview + '-560.webp';
			img.width = 560;
			img.height = 350;
		} else {
			return null;
		}
		fig.append(img);
		return fig;
	}

	// ---------- the whole story on the page ----------
	// A case study or a post is read from its own page and set here in full, section by section, so it is never a click
	// away. Only plain reading elements are carried over (text, headings, lists, tables, pictures, video, code), each
	// rebuilt with its own few attributes and its links and sources resolved against the page it came from.
	const KEEP = new Set(['P', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION', 'IMG', 'VIDEO', 'A', 'CODE', 'PRE', 'STRONG', 'EM', 'B', 'I', 'BR', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD']);
	const UNWRAP = new Set(['DIV', 'SPAN', 'SECTION', 'ARTICLE', 'MAIN', 'LABEL']);

	// a link to a page that is also a station opens that station's page instead
	function stationHashFor(url) {
		const s = seq.find((x) => x.line !== 'hub' && x.item.st.entries.some((en) => en.line === x.line && en.link && en.link.href === url));
		return s ? hashFor(s) : '';
	}

	function clean(node, base, out) {
		node.childNodes.forEach((n) => {
			if (n.nodeType === 3) {
				out.append(n.textContent.replace(/\s+/g, ' '));
				return;
			}
			if (n.nodeType !== 1) {
				return;
			}
			const tag = n.tagName;
			if (n.classList.contains('pill-link') || tag === 'SCRIPT' || tag === 'STYLE') {
				return;
			}
			if (UNWRAP.has(tag) || !KEEP.has(tag)) {
				if (UNWRAP.has(tag)) {
					clean(n, base, out);
				}
				return;
			}
			const c = document.createElement(tag);
			const abs = (v) => new URL(v, base).href;
			if (tag === 'IMG') {
				if (!n.getAttribute('src')) {
					return;
				}
				c.src = abs(n.getAttribute('src'));
				c.alt = n.getAttribute('alt') || '';
				c.loading = 'lazy';
				c.decoding = 'async';
			} else if (tag === 'VIDEO') {
				if (!n.getAttribute('src')) {
					return;
				}
				c.src = abs(n.getAttribute('src'));
				if (n.getAttribute('poster')) {
					c.poster = abs(n.getAttribute('poster'));
				}
				c.muted = true;
				c.loop = true;
				c.playsInline = true;
				c.autoplay = !reduceQuery.matches;
				c.controls = true;
				c.preload = 'metadata';
				if (n.getAttribute('aria-label')) {
					c.setAttribute('aria-label', n.getAttribute('aria-label'));
				}
			} else if (tag === 'A') {
				const href = n.getAttribute('href') || '';
				if (/^(https?:|mailto:|\.|[\w-])/i.test(href) && !/^javascript:/i.test(href)) {
					const url = abs(href);
					const hash = stationHashFor(url);
					c.href = hash || url;
					if (!hash && new URL(url).origin !== location.origin) {
						c.target = '_blank';
						c.rel = 'noopener noreferrer';
					}
				}
			} else if (tag === 'P' && n.classList.contains('figure-note')) {
				c.className = 'mp-note';
			}
			clean(n, base, c);
			if (tag === 'P' && !c.textContent.trim() && !c.querySelector('img, video')) {
				return;
			}
			out.append(c);
		});
	}

	const articles = new Map();
	function articleFor(entry) {
		const href = entry.link ? entry.link.getAttribute('href') : '';
		const kind = /^projects\/[\w-]+\.html$/.test(href) ? 'case' : /^writing\/[\w-]+\.html$/.test(href) ? 'post' : '';
		if (!kind || !window.fetch) {
			return null;
		}
		if (!articles.has(href)) {
			const base = entry.link.href;
			articles.set(href, fetch(base).then((r) => (r.ok ? r.text() : Promise.reject(r.status))).then((html) => {
				const doc = new DOMParser().parseFromString(html, 'text/html');
				const h1 = doc.querySelector('header h1, h1');
				const lede = kind === 'case' && h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : '';
				const parts = [];
				doc.querySelectorAll('main > section').forEach((sec) => {
					const head = sec.querySelector('.section-col1 h2');
					const col = sec.querySelector('.section-col2');
					const bodyEl = document.createElement('div');
					if (col) {
						clean(col, base, bodyEl);
					}
					if (!head && !bodyEl.textContent.trim() && !bodyEl.querySelector('img, video')) {
						return;
					}
					parts.push({ head: head ? head.textContent.trim() : '', body: bodyEl });
				});
				return parts.length ? { kind, lede, parts } : null;
			}).catch(() => null));
		}
		return articles.get(href);
	}

	function articleBox(entry, ready) {
		const box = make('div', 'mp-article is-loading');
		box.setAttribute('aria-busy', 'true');
		ready.then((a) => {
			box.classList.remove('is-loading');
			box.removeAttribute('aria-busy');
			if (!box.isConnected && !box.parentNode) {
				return;
			}
			if (!a) {
				// it could not be read here: fall back to the page itself
				const more = entry.link.cloneNode(false);
				more.removeAttribute('data-cta');
				more.className = 'mp-cta';
				more.textContent = entry.cta;
				box.replaceChildren(more);
				return;
			}
			const isCase = a.kind === 'case';
			if (isCase) {
				// a case study reads like a sheet: its first picture leads, the facts sit in a rail beside the lede,
				// and each section's heading holds in that rail while its body scrolls past
				box.classList.add('mp-case');
				const facts = make('dl', 'mp-facts');
				[['Year', entry.kicker], ['Company', entry.company], ['Focus', entry.meta]].forEach(([k, v]) => {
					if (v) {
						const row = make('div');
						row.append(make('dt', '', k), make('dd', '', v));
						facts.append(row);
					}
				});
				box.append(facts);
			}
			if (a.lede) {
				box.append(make('p', 'mp-lede', a.lede));
			}
			const first = isCase && a.parts.length ? a.parts[0].body.querySelector('img') : null;
			if (first) {
				const lead = make('figure', 'mp-lead');
				first.loading = 'eager';
				lead.append(first);
				box.append(lead);
			}
			a.parts.forEach((p) => {
				const part = make('div', 'mp-part');
				const head = make('div', 'mp-part-rail');
				if (p.head) {
					head.append(make('h2', 'mp-part-head', p.head));
				}
				const copy = make('div', 'mp-part-copy');
				copy.append(...p.body.childNodes);
				if (isCase) {
					part.append(head, copy);
				} else {
					part.append(...head.childNodes, ...copy.childNodes);
				}
				box.append(part);
			});
			const own = entry.link.cloneNode(false);
			own.removeAttribute('data-cta');
			if (a.kind === 'case') {
				own.href = entry.link.href.replace(/(\.html)(?=$|#)/, '$1?own'); // the page itself would send us back here
			}
			own.className = 'mp-own';
			own.textContent = a.kind === 'case' ? 'Open the case study on its own page' : 'Open the post on its own page';
			box.append(own);
			if (isCase) {
				box.append(onward(entry));
			}
			if (!reduceQuery.matches) {
				box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
			}
		});
		return box;
	}

	// the end of a case study carries on down the line: the stops after this one, as big rows on the line itself,
	// then round to the start, so finishing one story is the start of the next
	function onward(entry) {
		const stops = lineStops.case;
		const k = stops.findIndex((item) => item.st.entries.includes(entry));
		const rest = stops.slice(k + 1).concat(stops.slice(0, Math.max(k, 0))).filter((item) => {
			const en = item.st.entries.find((x) => x.line === 'case');
			return en && !en.soon && en.link && /^projects\//.test(en.link.getAttribute('href'));
		});
		const nav = make('nav', 'mp-onward');
		nav.setAttribute('aria-label', 'More case studies');
		const head = make('p', 'mp-onward-head');
		head.append(lineKey('case'), make('span', 'in-map', 'Next on the line'), make('span', 'in-site', 'More case studies'));
		nav.append(head);
		const ul = make('ul');
		rest.forEach((item) => {
			const en = item.st.entries.find((x) => x.line === 'case');
			const li = make('li');
			const a = make('a', 'mp-onward-link');
			a.href = hashFor({ item, line: 'case' });
			a.append(make('i', 'mp-onward-stop'));
			const words = make('span', 'mp-onward-words');
			words.append(make('span', 'mp-onward-kicker', en.kicker || ''), make('span', 'mp-onward-title', item.st.label), make('span', 'mp-onward-meta', en.meta || ''));
			a.append(words);
			a.addEventListener('click', (e) => {
				e.preventDefault();
				const index = seqIndex(item, 'case');
				if (reduceQuery.matches) {
					go(index);
					return;
				}
				const from = pageScroll.scrollTop;
				pageScroll.scrollTo({ top: 0, behavior: 'smooth' });
				setTimeout(() => go(index), Math.min(640, from / 8 + 160));
			});
			li.append(a);
			ul.append(li);
		});
		nav.append(ul);
		return nav;
	}

	// a note's whole text (its own Markdown, rendered by the site build), and its clip or picture
	function noteBody(n) {
		const box = make('div', 'mp-article mp-note-body');
		const tpl = document.createElement('template');
		tpl.innerHTML = n.html;
		const holder = document.createElement('div');
		clean(tpl.content, location.href, holder);
		box.append(...holder.childNodes);
		return box;
	}

	// the index stations list their stations, each one opening its page here
	function indexList(line) {
		const ul = make('ul', 'mp-index');
		lineStops[line].forEach((item) => {
			const en = item.st.entries.find((x) => x.line === line);
			if (!en || !en.link || /^(writing|notes)\/?$/.test(en.link.getAttribute('href'))) {
				return;
			}
			const li = make('li');
			const a = make('a', 'mp-index-link');
			a.href = hashFor({ item, line });
			if (en.kicker) {
				a.append(make('span', 'mp-index-kicker', en.kicker));
			}
			a.append(make('span', 'mp-index-title', en.title));
			if (en.meta && line !== 'notes') {
				a.append(make('span', 'mp-index-meta', en.meta));
			}
			li.append(a);
			ul.append(li);
		});
		return ul;
	}

	function entrySection(entry, first) {
		const sec = make('section', 'mp-sec');
		const kicker = make('div', 'mp-kicker');
		kicker.append(lineKey(entry.line), make('span', '', LINE_NAMES[entry.line] + (entry.kicker ? ' · ' + entry.kicker : '')));
		if (entry.soon) {
			kicker.append(make('span', 'coming-soon-badge', 'Coming soon'));
		}
		const note = entry.note ? notesBySlug.get(entry.note) : null;
		// a note without a title takes its station's name
		const title = make(first ? 'h1' : 'h2', 'mp-title', note && !note.title ? note.label || note.project || 'Note' : entry.title);
		if (first) {
			title.id = 'mp-title';
			title.tabIndex = -1;
		}
		sec.append(kicker, title);
		const ready = note ? null : articleFor(entry);
		const href = entry.link ? entry.link.getAttribute('href') : '';
		const index = /^writing\/?$/.test(href) ? 'write' : /^notes\/?$/.test(href) ? 'notes' : '';
		if (entry.meta && !note && !(ready && entry.line === 'case')) {
			sec.append(make('p', 'mp-meta', entry.meta));
		}
		// a button only where the thing itself lives elsewhere: a site or a demo
		if (entry.link && !ready && !note && !index) {
			const a = entry.link.cloneNode(false);
			a.removeAttribute('data-cta');
			a.className = 'mp-cta';
			a.textContent = entry.cta;
			if (a.target === '_blank') {
				a.append(make('span', 'mp-cta-out', ' ↗'));
			}
			sec.append(a);
		}
		if (note) {
			sec.append(noteBody(note));
		}
		// the article brings its own pictures; everything else gets its biggest one here
		const fig = ready ? null : note && note.video ? noteVideo(note) : media(entry);
		if (fig) {
			sec.append(fig);
		}
		if (ready) {
			sec.append(articleBox(entry, ready));
		}
		if (index) {
			sec.append(indexList(index));
		}
		return sec;
	}

	function noteVideo(n) {
		const fig = make('figure', 'mp-media mp-media--video');
		const v = document.createElement('video');
		v.src = n.video;
		if (n.image) {
			v.poster = n.image;
		}
		v.muted = true;
		v.loop = true;
		v.autoplay = !reduceQuery.matches;
		v.playsInline = true;
		v.controls = true;
		v.preload = 'metadata';
		v.setAttribute('aria-label', n.alt || n.title || 'Note clip');
		fig.append(v);
		return fig;
	}

	// the hub's page: the name, the whole bio and the contact links, all cloned from the list
	function aboutSection() {
		const sec = make('section', 'mp-sec mp-about');
		const kicker = make('div', 'mp-kicker', bioRole);
		const title = make('h1', 'mp-title', bioName);
		title.id = 'mp-title';
		title.tabIndex = -1;
		sec.append(kicker, title);
		list.querySelectorAll('.bio-copy p').forEach((p, i) => {
			const copy = p.cloneNode(true);
			copy.className = i ? 'mp-body-copy' : 'mp-meta';
			sec.append(copy);
		});
		const links = make('div', 'mp-links');
		list.querySelectorAll('.home-footer a').forEach((a) => links.append(a.cloneNode(true)));
		sec.append(links);
		return sec;
	}

	function fillPage(s) {
		pageScroll.scrollTop = 0;
		if (s.line === 'hub') {
			pageBody.replaceChildren(aboutSection());
		} else {
			// the entry on this page's line leads; an interchange's other entries follow
			const entries = s.item.st.entries.slice().sort((a, b) => (a.line === s.line ? -1 : b.line === s.line ? 1 : 0));
			pageBody.replaceChildren(...entries.map((en, i) => entrySection(en, i === 0)));
		}
		pageBody.classList.toggle('is-case', s.line === 'case' && !!pageBody.querySelector('.mp-article'));
		const stops = lineStops[s.line];
		const k = stops.indexOf(s.item);
		pageLine.replaceChildren();
		if (s.line !== 'hub') {
			pageLine.append(lineKey(s.line));
		}
		pageLine.append(make('span', '', s.line === 'hub' ? 'About' : LINE_NAMES[s.line]));
		pageCount.textContent = s.line === 'hub' ? '' : k + 1 + ' of ' + stops.length;
		const name = (x) => (x.line === 'hub' ? 'About' : x.item.st.label);
		const prev = seq[cur - 1];
		const next = seq[cur + 1];
		prevBtn.disabled = !prev;
		nextBtn.disabled = !next;
		prevBtn.querySelector('.mp-nav-name').textContent = prev ? name(prev) : '';
		nextBtn.querySelector('.mp-nav-name').textContent = next ? name(next) : '';
		prevBtn.setAttribute('aria-label', prev ? 'Previous: ' + name(prev) : 'Previous');
		nextBtn.setAttribute('aria-label', next ? 'Next: ' + name(next) : 'Next');
	}

	// buttons over the track's stops, so every station on the line is one click (or one tab) away
	function placeStops() {
		const t = track;
		pageStops.replaceChildren();
		if (!t || t.line === 'hub') {
			return;
		}
		const roomy = t.sx.length < 2 || t.sx[1] - t.sx[0] >= 118;
		pageStops.classList.toggle('is-roomy', roomy);
		t.g.stops.forEach((item, k) => {
			const b = make('button', 'mp-stop');
			b.type = 'button';
			b.style.left = f1(t.sx[k]) + 'px';
			b.style.top = f1(t.Y) + 'px';
			b.setAttribute('aria-label', item.st.label + (item.st.soon ? ', coming soon' : ''));
			if (k === t.cur) {
				b.setAttribute('aria-current', 'page');
				b.classList.add('is-current');
			}
			if (k === 0) {
				b.classList.add('is-first');
			}
			if (k === t.g.stops.length - 1) {
				b.classList.add('is-last');
			}
			// the label sits clear of the station and, on the current one, of its ring
			const label = make('span', 'mp-stop-label', item.st.label);
			const r = k === t.cur ? glyphSize(item, true, t.g.stops.length) / 2 + 10 : glyphSize({ size: 28 }, false, t.g.stops.length) / 2; // one baseline for every other stop
			label.style.top = f1(22 + r + 8) + 'px';
			b.append(label);
			b.addEventListener('click', () => go(seqIndex(item, t.line)));
			pageStops.append(b);
		});
	}

	// ---------- opening, moving, closing ----------
	let cur = -1; // the page showing, in seq; -1 when the map is showing
	let busy = false; // opening or closing (moves are queued to the end of either)
	const hashFor = (s) => (s.line === 'hub' ? '#/about' : '#/' + s.line + '/' + s.item.st.id);
	function seqFromHash() {
		const m = location.hash.match(/^#\/(?:(\w+)\/)?([\w-]+)$/);
		if (!m) {
			return -1;
		}
		if (!m[1]) {
			return m[2] === 'about' ? 0 : seq.findIndex((s) => s.line !== 'hub' && s.item.st.id === m[2]);
		}
		return seq.findIndex((s) => s.line === m[1] && s.line !== 'hub' && s.item.st.id === m[2]);
	}

	function setMapInert(on) {
		[view, bar, dock, list].forEach((n) => {
			n.inert = on;
			n.toggleAttribute('aria-hidden', on);
		});
	}

	function openPage(index, fromMap) {
		if (index < 0 || busy) {
			return;
		}
		cur = index;
		const s = seq[index];
		busy = true;
		endIntro();
		page.hidden = false;
		setMapInert(true);
		body.classList.add('is-paged');
		fillPage(s);
		const t = buildTrack(s.line, lineStops[s.line].indexOf(s.item));
		pageStops.replaceChildren();
		const quick = reduceQuery.matches || !fromMap;
		const land = () => {
			busy = false;
			stopLoop(); // nothing on the map is seen while a page is up
			placeStops();
			pageStops.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
			const title = page.querySelector('#mp-title');
			if (title && page.contains(document.activeElement) === false) {
				title.focus({ preventScroll: true });
			}
		};
		if (quick) {
			drawTrack(t, 1);
			page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' }).onfinish = land;
			return;
		}
		s.item.g.classList.add('is-open');
		pageFade.forEach((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 120, easing: 'ease-out', fill: 'backwards' }));
		pageChrome.forEach((n) => n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: OPEN_MS - 300, easing: 'ease-out', fill: 'backwards' }));
		pageBody.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: OPEN_MS - 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' });
		tween(OPEN_MS, (p) => drawTrack(t, p), () => {
			s.item.g.classList.remove('is-open');
			land();
		});
	}

	function closePage(instant) {
		if (cur < 0 || busy) {
			return;
		}
		const s = seq[cur];
		cur = -1;
		busy = true;
		body.classList.remove('is-paged');
		startLoop();
		pageStops.replaceChildren();
		const done = () => {
			busy = false;
			page.hidden = true;
			setMapInert(false);
			const from = onMap() ? s.item.g : s.line !== 'hub' && list.querySelector('section[data-line="' + s.line + '"] li[data-station="' + s.item.st.id + '"] a');
			if (from) {
				from.focus({ preventScroll: true });
			}
			pageBody.replaceChildren(); // stops any demo still playing
		};
		if (instant || reduceQuery.matches || !onMap()) {
			page.animate([{ opacity: 1 }, { opacity: 0 }], { duration: instant ? 0 : 200, easing: 'ease-out' }).onfinish = done;
			return;
		}
		// the map brings the station into view behind the page, then the track folds back into it
		const [sx, sy] = toScreen(s.item.x, s.item.y);
		if (sx < 120 || sx > vw - 120 || sy < 160 || sy > vh - 160) {
			cam.tx += vw / 2 - sx;
			cam.ty += vh / 2 - sy;
			applyCam();
		}
		const t = buildTrack(s.line, lineStops[s.line].indexOf(s.item));
		const ms = CLOSE_MS;
		// held at their ends until the page is gone, then let go
		const outs = [pageBody.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 200, easing: 'ease-in', fill: 'forwards' })];
		pageChrome.forEach((n) => outs.push(n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' })));
		pageFade.forEach((n) => outs.push(n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, delay: ms - 420, easing: 'ease-in-out', fill: 'forwards' })));
		s.item.g.classList.add('is-open');
		tween(ms, (p) => drawTrack(t, 1 - p), () => {
			s.item.g.classList.remove('is-open');
			done();
			outs.forEach((a) => a.cancel());
		});
	}

	// next or previous: along the track on the same line, or a new line drawn in
	function go(index) {
		if (index < 0 || index >= seq.length || index === cur || busy || cur < 0) {
			return;
		}
		const dir = index > cur ? 1 : -1;
		const s = seq[index];
		const was = track;
		cur = index;
		history.replaceState({ mp: true }, '', hashFor(s));
		const quick = reduceQuery.matches;
		// the page's words swap with a short slide in the direction of travel
		const swap = () => {
			fillPage(s);
			if (!quick) {
				pageBody.animate([{ opacity: 0, transform: 'translateX(' + 32 * dir + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
			}
			const title = page.querySelector('#mp-title');
			if (title && !pageStops.contains(document.activeElement) && document.activeElement !== prevBtn && document.activeElement !== nextBtn) {
				title.focus({ preventScroll: true });
			}
		};
		if (quick) {
			swap();
		} else {
			pageBody.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + -24 * dir + 'px)' }], { duration: 140, easing: 'ease-in' }).onfinish = swap;
		}
		const k = lineStops[s.line].indexOf(s.item);
		if (was && was.line === s.line) {
			// the marker glides to the next stop; the old stop shrinks back, the new one grows
			const from = was.cur;
			const r0 = was.ringX;
			const s0 = was.ringS;
			was.cur = k;
			placeStops();
			const run = (p) => {
				const e = quick ? 1 : GLIDE(p);
				was.glyphs.forEach((gl) => {
					const target = glyphSize(gl.item, gl.k === k);
					const start = glyphSize(gl.item, gl.k === from);
					gl.s = mix(start, target, e);
				});
				was.ringX = mix(r0, was.sx[k], e);
				was.ringS = mix(s0, glyphSize(s.item, true), e);
				drawTrack(was, 1);
			};
			if (quick) {
				run(1);
			} else {
				tween(520, run);
			}
			return;
		}
		// another line: the old track fades, the new one draws across from the side we're heading
		const t = buildTrack(s.line, k);
		t.glyphs.forEach((gl) => {
			gl.mx = gl.x;
			gl.my = t.Y;
			gl.ms = gl.s;
		});
		t.srcX = t.dst;
		t.srcY = new Float32Array(SAMPLES).fill(t.Y);
		t.w0 = small() ? 6 : 8;
		drawTrack(t, 1);
		placeStops();
		if (quick) {
			return;
		}
		const L = vw + 80;
		trackLine.style.strokeDasharray = L + ' ' + L;
		const order = t.glyphs.slice().sort((a, b) => (a.x - b.x) * dir);
		order.forEach((gl) => (gl.node.style.opacity = 0));
		trackRing.style.opacity = 0;
		tween(700, (p) => {
			const e = SWEEP(p);
			const reach = e * L;
			trackLine.style.strokeDashoffset = f1(dir > 0 ? L - reach : reach - L);
			const head = dir > 0 ? reach - 40 : vw + 40 - reach;
			order.forEach((gl) => {
				const passed = dir > 0 ? head - gl.x : gl.x - head;
				gl.node.style.opacity = clamp(passed / 40, 0, 1);
			});
			trackRing.style.opacity = clamp((p - 0.8) / 0.2, 0, 1);
		}, () => {
			trackLine.style.strokeDasharray = '';
			trackLine.style.strokeDashoffset = '';
			order.forEach((gl) => (gl.node.style.opacity = ''));
		});
		pageStops.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 400, easing: 'ease-out', fill: 'backwards' });
	}

	function openStation(item) {
		if (cur >= 0 || busy) {
			return;
		}
		hideHint();
		openFrom(item === hubItem ? 0 : seqIndex(item, item.line), true);
	}

	function openFrom(index, fromMap) {
		history.pushState({ mp: true }, '', hashFor(seq[index]));
		openedHere = true;
		openPage(index, fromMap);
	}

	// In the Site view a case study opens over the page, so closing it lands where you were reading.
	list.addEventListener('click', (e) => {
		const a = e.target.closest('section[data-line="case"] a[href^="projects/"]');
		if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || cur >= 0 || busy) {
			return;
		}
		const item = stationEls.get(a.closest('li').dataset.station);
		if (item && articleFor(item.st.entries.find((en) => en.line === 'case'))) {
			e.preventDefault();
			openFrom(seqIndex(item, 'case'), false);
		}
	});

	// closing goes back through history when the page was opened from the map or the site, so the browser's back does the same
	function leavePage() {
		if (cur < 0 || busy) {
			return;
		}
		if (openedHere) {
			openedHere = false;
			history.back();
		} else {
			history.replaceState(null, '', location.pathname + location.search);
			closePage(false);
		}
	}
	let openedHere = false;

	window.addEventListener('popstate', () => {
		const index = seqFromHash();
		if (index < 0) {
			openedHere = false;
			closePage(false);
		} else if (cur < 0) {
			openPage(index, false);
		} else {
			go(index);
		}
	});

	pageClose.addEventListener('click', leavePage);
	prevBtn.addEventListener('click', () => go(cur - 1));
	nextBtn.addEventListener('click', () => go(cur + 1));
	page.addEventListener('keydown', (e) => {
		if (e.target.closest('video, input, textarea')) {
			return;
		}
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			go(cur + (e.key === 'ArrowRight' ? 1 : -1));
		}
	});

	// a resized window re-lays the track for the new width
	function relayTrack() {
		if (cur < 0 || busy || !track) {
			return;
		}
		const s = seq[cur];
		const t = buildTrack(s.line, lineStops[s.line].indexOf(s.item));
		t.srcX = t.dst;
		t.srcY = new Float32Array(SAMPLES).fill(t.Y);
		t.glyphs.forEach((gl) => {
			gl.mx = gl.x;
			gl.my = t.Y;
			gl.ms = gl.s;
		});
		t.w0 = small() ? 6 : 8;
		drawTrack(t, 1);
		placeStops();
	}

	// ---------- intro ----------
	const intro = { on: false, t: 0, dur: 2600 };
	const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
	const clamp01 = (t) => Math.max(0, Math.min(1, t));

	function introFrame() {
		const p = clamp01(intro.t / intro.dur);
		const rest = restView();
		const k = rest.k * (2.4 - 1.4 * ease(p));
		setCam(k, HUB[0] + (rest.cx - HUB[0]) * ease(p), HUB[1] + (rest.cy - HUB[1]) * ease(p));
		const draw = ease(clamp01(intro.t / 1800));
		drawables.forEach((d) => {
			const q = clamp01((draw - d.delay) / (1 - d.delay));
			d.el.style.strokeDashoffset = String(d.len * (1 - q));
			d.reach = q * d.len;
		});
		stationEls.forEach((item) => {
			const r = drawables.find((d) => d.el === routes[item.line].path);
			const a = item.st.soon ? clamp01((intro.t - 500) / 400) : clamp01((r.reach - item.along + 20) / 60);
			item.g.style.opacity = a;
			item.label.style.opacity = a;
		});
		const late = clamp01((intro.t - 1700) / 700);
		fadeIns.forEach((n) => {
			n.style.opacity = late;
		});
		hubName.style.opacity = late;
		hubRole.style.opacity = late;
		gLive.style.opacity = clamp01((intro.t - 1900) / 700);
		if (p >= 1) {
			endIntro();
		}
	}

	function startIntro() {
		intro.on = true;
		intro.t = 0;
		drawables.forEach((d) => {
			d.el.style.strokeDasharray = d.len + ' ' + d.len;
		});
		introFrame();
	}

	function endIntro() {
		if (!intro.on) {
			return;
		}
		intro.on = false;
		drawables.forEach((d) => {
			d.el.style.strokeDasharray = '';
			d.el.style.strokeDashoffset = '';
		});
		stationEls.forEach((item) => {
			item.g.style.opacity = '';
			item.label.style.opacity = '';
		});
		fadeIns.concat([hubName, hubRole, gLive]).forEach((n) => {
			n.style.opacity = '';
		});
		const rest = restView();
		setCam(rest.k, rest.cx, rest.cy);
	}

	// ---------- live layer: trains, passengers, pulses ----------
	const PAX_POOL = 64;
	const pool = [];
	const gPax = el('g', {}, gLive);
	const gTrains = el('g', {}, gLive);
	const gPulse = el('g', {}, gLive);
	for (let i = 0; i < PAX_POOL; i++) {
		pool.push(el('path', { class: 'm-pax', d: '', visibility: 'hidden' }, gPax));
	}
	const pulses = [];
	for (let i = 0; i < 10; i++) {
		pulses.push({ node: el('circle', { class: 'm-pulse', r: 0, opacity: 0 }, gPulse), t: 1, x: 0, y: 0 });
	}

	const shapeKeys = ['circle', 'square', 'triangle', 'diamond'];
	let seed = 7;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return (seed - 1) / 2147483646;
	};

	function paxSlot(item, i) {
		const [, , dx, dy] = item.st.place;
		let dir = PAX_SIDE[item.st.id];
		if (!dir) {
			const len = Math.hypot(dx, dy) || 1;
			dir = [-dx / len, -dy / len];
		}
		const perp = [-dir[1] || 1, dir[0]];
		const bx = item.x + dir[0] * 20;
		const by = item.y + dir[1] * 20;
		const off = (i - 1.5) * 9;
		return [bx + perp[0] * off, by + perp[1] * off];
	}

	function relayout(item) {
		item.waiting.forEach((node, i) => {
			const [x, y] = paxSlot(item, i);
			node.setAttribute('d', glyphPath(node.dataset.shape, x, y, 6));
		});
	}

	function spawnAt(item) {
		if (item.waiting.length >= 4 || !pool.length) {
			return false;
		}
		const node = pool.pop();
		let shape = shapeKeys[Math.floor(rand() * 4)];
		if (shape === SHAPES[item.line]) {
			shape = shapeKeys[(shapeKeys.indexOf(shape) + 1) % 4];
		}
		node.dataset.shape = shape;
		node.setAttribute('visibility', 'visible');
		item.waiting.push(node);
		relayout(item);
		return true;
	}

	function pulseAt(item, line) {
		const p = pulses.find((q) => q.t >= 1);
		if (!p) {
			return;
		}
		p.t = 0;
		p.node.setAttribute('cx', item.x);
		p.node.setAttribute('cy', item.y);
		p.node.setAttribute('class', 'm-pulse m-pulse--' + line);
	}

	const trains = [];
	for (const key in routes) {
		const r = routes[key];
		for (let i = 0; i < LINES[key].trains; i++) {
			const g = el('g', { class: 'm-train m-train--' + key }, gTrains);
			el('rect', { x: -15, y: -9, width: 30, height: 18, rx: 3 }, g);
			const seats = [];
			for (let j = 0; j < 6; j++) {
				seats.push(el('circle', { cx: -7 + (j % 3) * 7, cy: j < 3 ? -3 : 3, r: 2, class: 'm-pax', visibility: 'hidden' }, g));
			}
			const frac = (i + 0.35) / LINES[key].trains;
			trains.push({ g, seats, r, s: r.len * frac, dir: i % 2 ? -1 : 1, dwell: 0, load: Math.floor(rand() * 3), speed: 46 + rand() * 10 });
		}
	}

	function placeTrain(tr) {
		const r = tr.r;
		const i = Math.max(0, Math.min(r.xs.length - 1, Math.round(tr.s / 2)));
		const a = Math.max(0, i - 3);
		const b = Math.min(r.xs.length - 1, i + 3);
		const ang = Math.atan2(r.ys[b] - r.ys[a], r.xs[b] - r.xs[a]) * 57.2958;
		tr.g.setAttribute('transform', 'translate(' + r.xs[i].toFixed(1) + ' ' + r.ys[i].toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
	}

	function showLoad(tr) {
		tr.seats.forEach((seat, j) => seat.setAttribute('visibility', j < tr.load ? 'visible' : 'hidden'));
	}

	function arrive(tr, stop) {
		const item = stop.item;
		tr.dwell = 0.9;
		const off = Math.floor(rand() * (tr.load + 1));
		tr.load -= off;
		while (item.waiting.length && tr.load < 6) {
			const node = item.waiting.pop();
			node.setAttribute('visibility', 'hidden');
			pool.push(node);
			tr.load++;
		}
		relayout(item);
		showLoad(tr);
		pulseAt(item, tr.r.key);
	}

	function stepTrain(tr, dt) {
		if (tr.dwell > 0) {
			tr.dwell -= dt;
			return;
		}
		const from = tr.s;
		let to = from + tr.dir * tr.speed * dt;
		if (to >= tr.r.len || to <= 0) {
			to = Math.max(0, Math.min(tr.r.len, to));
			tr.dir = -tr.dir;
			tr.dwell = 1.2;
		}
		const lo = Math.min(from, to);
		const hi = Math.max(from, to);
		for (const stop of tr.r.stops) {
			if (stop.s > lo && stop.s <= hi && stop.s !== from) {
				to = stop.s;
				tr.s = to;
				arrive(tr, stop);
				placeTrain(tr);
				return;
			}
		}
		tr.s = to;
		placeTrain(tr);
	}

	// seed a calm starting state (also the frozen state under reduced motion)
	liveStops.forEach((item, i) => {
		const n = i % 3;
		for (let j = 0; j < n; j++) {
			spawnAt(item);
		}
	});
	trains.forEach((tr) => {
		placeTrain(tr);
		showLoad(tr);
	});

	let spawnIn = 0.6;
	let idlePulseIn = 1.4;

	function stepLive(dt) {
		trains.forEach((tr) => stepTrain(tr, dt));
		spawnIn -= dt;
		if (spawnIn <= 0) {
			spawnIn = 0.5 + rand() * 0.9;
			spawnAt(liveStops[Math.floor(rand() * liveStops.length)]);
		}
		idlePulseIn -= dt;
		if (idlePulseIn <= 0) {
			idlePulseIn = 1.2 + rand() * 1.6;
			const item = liveStops[Math.floor(rand() * liveStops.length)];
			pulseAt(item, item.line);
		}
		pulses.forEach((p) => {
			if (p.t >= 1) {
				return;
			}
			p.t = Math.min(1, p.t + dt / 1.4);
			p.node.setAttribute('r', (13 + 13 * p.t).toFixed(1));
			p.node.setAttribute('opacity', (0.45 * (1 - p.t)).toFixed(3));
		});
	}

	// ---------- the one loop ----------
	let raf = 0;
	let last = 0;

	function frame(now) {
		const dt = Math.min(0.05, (now - last) / 1000 || 0);
		last = now;
		if (intro.on) {
			intro.t += dt * 1000;
			introFrame();
		}
		stepLive(dt);
		stepCursor(dt);
		raf = requestAnimationFrame(frame);
	}

	function startLoop() {
		if (raf || !onMap() || reduceQuery.matches || document.hidden || body.classList.contains('is-paged')) {
			return;
		}
		last = performance.now();
		raf = requestAnimationFrame(frame);
	}

	function stopLoop() {
		if (raf) {
			cancelAnimationFrame(raf);
		}
		raf = 0;
	}

	document.addEventListener('visibilitychange', () => (document.hidden ? stopLoop() : startLoop()));
	reduceQuery.addEventListener('change', () => {
		if (reduceQuery.matches) {
			endIntro();
			stopLoop();
			pulses.forEach((p) => {
				p.t = 1;
				p.node.setAttribute('opacity', 0);
			});
		} else {
			startLoop();
		}
	});

	// ---------- input ----------
	const pointers = new Map();
	let drag = null;

	function stationFrom(target) {
		const g = target && target.closest ? target.closest('.st[data-id]') : null;
		if (!g) {
			return null;
		}
		return g === hub ? hubItem : stationEls.get(g.dataset.id);
	}

	view.addEventListener('pointerdown', (e) => {
		endIntro();
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (pointers.size === 1) {
			drag = { x: e.clientX, y: e.clientY, tx: cam.tx, ty: cam.ty, moved: false, item: stationFrom(e.target) };
		} else if (pointers.size === 2) {
			const [a, b] = Array.from(pointers.values());
			drag = { pinch: true, d: Math.hypot(a.x - b.x, a.y - b.y), k: cam.k, moved: true, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
		}
		view.setPointerCapture(e.pointerId);
	});

	view.addEventListener('pointermove', (e) => {
		if (!pointers.has(e.pointerId) || !drag) {
			return;
		}
		pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
		if (drag.pinch && pointers.size >= 2) {
			const [a, b] = Array.from(pointers.values());
			const d = Math.hypot(a.x - b.x, a.y - b.y);
			const mx = (a.x + b.x) / 2;
			const my = (a.y + b.y) / 2;
			cam.tx += mx - drag.mx;
			cam.ty += my - drag.my;
			hideHint();
			drag.mx = mx;
			drag.my = my;
			zoomAt((drag.k * d / drag.d) / cam.k, mx, my);
			return;
		}
		if (drag.pinch) {
			return;
		}
		const dx = e.clientX - drag.x;
		const dy = e.clientY - drag.y;
		if (!drag.moved && Math.hypot(dx, dy) > 6) {
			drag.moved = true;
			hideHint();
			view.classList.add('is-dragging');
		}
		if (drag.moved) {
			cam.tx = drag.tx + dx;
			cam.ty = drag.ty + dy;
			applyCam();
		}
	});

	function endPointer(e) {
		if (!pointers.has(e.pointerId)) {
			return;
		}
		pointers.delete(e.pointerId);
		if (drag && !drag.moved && e.type === 'pointerup') {
			if (drag.item) {
				openStation(drag.item);
			}
		}
		if (pointers.size === 0) {
			drag = null;
			view.classList.remove('is-dragging');
		} else if (drag && drag.pinch) {
			drag = { x: 0, y: 0, tx: cam.tx, ty: cam.ty, moved: true, pinch: true };
		}
	}
	view.addEventListener('pointerup', endPointer);
	view.addEventListener('pointercancel', endPointer);

	view.addEventListener('wheel', (e) => {
		e.preventDefault();
		endIntro();
		const unit = e.deltaMode === 1 ? 16 : 1;
		const rate = e.ctrlKey ? 0.01 : 0.0018; // trackpad pinch arrives as ctrl + wheel
		zoomAt(Math.exp(-e.deltaY * unit * rate), e.clientX, e.clientY);
	}, { passive: false });

	// hover: highlight the station and show its label even when zoomed far out
	gStations.addEventListener('pointerover', (e) => {
		const item = stationFrom(e.target);
		if (item) {
			item.g.classList.add('is-hot');
			item.label.classList.add('is-hot');
		}
	});
	gStations.addEventListener('pointerout', (e) => {
		const item = stationFrom(e.target);
		if (item && !item.g.contains(e.relatedTarget)) {
			item.g.classList.remove('is-hot');
			item.label.classList.remove('is-hot');
		}
	});

	view.addEventListener('focusin', (e) => {
		const item = stationFrom(e.target);
		if (!item) {
			return;
		}
		item.label.classList.add('is-hot');
		const [sx, sy] = toScreen(item.x, item.y);
		if (sx < 80 || sy < 80 || sx > vw - 80 || sy > vh - 80) {
			cam.tx += vw / 2 - sx;
			cam.ty += vh / 2 - sy;
			applyCam();
		}
	});
	view.addEventListener('focusout', (e) => {
		const item = stationFrom(e.target);
		if (item) {
			item.label.classList.remove('is-hot');
		}
	});

	document.addEventListener('keydown', (e) => {
		if (intro.on) {
			endIntro();
		}
		if (e.key === 'Escape') {
			leavePage();
			return;
		}
		const inMap = view.contains(document.activeElement);
		if (!inMap) {
			return;
		}
		const item = stationFrom(document.activeElement);
		if (item && (e.key === 'Enter' || e.key === ' ')) {
			e.preventDefault();
			openStation(item);
			return;
		}
		const pan = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
		if (pan) {
			e.preventDefault();
			cam.tx += pan[0];
			cam.ty += pan[1];
			applyCam();
		} else if (e.key === '+' || e.key === '=') {
			zoomAt(1.25, vw / 2, vh / 2);
		} else if (e.key === '-' || e.key === '_') {
			zoomAt(0.8, vw / 2, vh / 2);
		} else if (e.key === '0') {
			const rest = restView();
			setCam(rest.k, rest.cx, rest.cy);
		}
	});

	function resized() {
		const cx = (vw / 2 - cam.tx) / cam.k;
		const cy = (vh / 2 - cam.ty) / cam.k;
		vw = view.clientWidth;
		vh = view.clientHeight;
		setCam(Math.min(maxK, Math.max(minK(), cam.k)), cx, cy);
		relayTrack();
	}
	window.addEventListener('resize', resized);

	// ---------- the map's instructions: shown on a phone until the first drag, pinch or tap on a station, then not again ----------
	const hint = document.querySelector('.metro-hint');
	const HINT_MS = 8000;
	let hintTimer = 0;
	function showHint() {
		let seen = false;
		try {
			seen = localStorage.getItem('mapHint') === 'seen';
		} catch (e) {
			// storage can be off: the hint then shows on every visit
		}
		if (!seen && small()) {
			hint.classList.add('is-on');
			clearTimeout(hintTimer);
			hintTimer = setTimeout(hideHint, HINT_MS);
		}
	}
	function hideHint() {
		if (!hint.classList.contains('is-on')) {
			return;
		}
		clearTimeout(hintTimer);
		hint.classList.remove('is-on');
		try {
			localStorage.setItem('mapHint', 'seen');
		} catch (e) {
			// as above
		}
	}

	// ---------- start ----------
	const landing = seqFromHash(); // a link to a station's page opens straight onto it
	let introDue = landing < 0 && !new URLSearchParams(location.search).has('nointro');
	function showMap() {
		if (introDue && !reduceQuery.matches) {
			startIntro();
		}
		introDue = false;
		showHint();
		startLoop();
	}
	const rest = restView();
	setCam(rest.k, rest.cx, rest.cy);
	if (onMap()) {
		showMap();
	}
	document.addEventListener('viewchange', () => {
		if (onMap()) {
			resized();
			showMap();
		} else {
			endIntro();
			stopLoop();
		}
	});
	if (landing >= 0) {
		openPage(landing, false);
	}

	// test hook: a read-only view of state for the checks in the PR package
	window.__metro = { cam, cursor, stations: stationEls, open: (id) => openStation(id === 'hub' ? hubItem : stationEls.get(id)), go, page: () => cur, endIntro, restView, intro, trains, minK, maxK, content, zoomAt, clampCam };
});
