// The Online cursor on the Site pages: Home, Projects, Work, case studies and Writing. It is part of the page, so it
// scrolls with it. It drifts to a clear spot in view, rests, and drifts on; it never rests on words, and clicks go
// through it. The map moves its own (js/metro.js). Both have the class .online-cursor, and both show only
// with html[data-online="true"] (css/main.css), which js/online.js sets while Joe is at their Mac.
(function () {
	'use strict';

	const root = document.documentElement;
	const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	const caseStudy = document.getElementById('metro-page'); // a case study opens over index.html and scrolls by itself
	const GAP = 8; // clear space kept around words
	const DRIFT_MS = 3000; // as in css/site.css

	const el = document.createElement('div');
	el.className = 'online-cursor site-cursor';
	el.setAttribute('aria-hidden', 'true');
	el.innerHTML = '<svg class="header-shape" viewBox="0 0 24 24" width="24" height="24"><path d="M18.464 16.929c.448.894-.55 1.819-1.409 1.304l-6.54-3.924a1 1 0 0 0-1.03 0l-6.54 3.924c-.858.515-1.857-.41-1.41-1.305l7.57-15.14a1 1 0 0 1 1.79 0z"/></svg><div class="cursor-label">Online</div>';

	let host = null;
	let spot = null; // where it rests, in its host's own coordinates
	let timer = 0;

	const wantedHost = () => (caseStudy && !caseStudy.hidden && caseStudy.querySelector('.mp-scroll')) || document.body;
	const onMap = () => root.dataset.view === 'map';

	// the host's top left corner on screen: it moves as the host scrolls
	function origin() {
		return host === document.body ? [-window.scrollX, -window.scrollY] : [host.getBoundingClientRect().left - host.scrollLeft, host.getBoundingClientRect().top - host.scrollTop];
	}

	// what is on screen that it should not rest on: words, buttons and pictures, though a project card's own picture is fine
	function busy() {
		const rects = [];
		const add = (r) => {
			if (r.width && r.height && r.bottom > 0 && r.top < window.innerHeight) {
				rects.push(r);
			}
		};
		const words = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, (n) => (n.data.trim() && !el.contains(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT));
		const range = document.createRange();
		while (words.nextNode()) {
			range.selectNodeContents(words.currentNode);
			[...range.getClientRects()].forEach(add);
		}
		host.querySelectorAll('img:not(.cover-pic), video:not(.cover-pic), button, .action, .site-bar, .mp-head').forEach((n) => add(n.getBoundingClientRect()));
		return rects;
	}

	const isClear = (x, y, w, h, rects) => rects.every((r) => x + w + GAP < r.left || x - GAP > r.right || y + h + GAP < r.top || y - GAP > r.bottom);

	// a clear spot on screen, or null when words fill it
	function findSpot() {
		const [ox, oy] = origin();
		const rects = busy();
		const w = el.offsetWidth;
		const h = el.offsetHeight;
		const wide = root.clientWidth - w - 16;
		const tall = Math.min(window.innerHeight, (host === document.body ? root.scrollHeight : host.scrollHeight) + oy) - h - 16;
		for (let i = 0; i < 80; i++) {
			const x = 8 + Math.random() * (wide - 8);
			const y = 16 + Math.random() * (tall - 16);
			if (isClear(x, y, w, h, rects)) {
				return [x - ox, y - oy];
			}
		}
		return null;
	}

	function place(to, drift) {
		el.classList.toggle('is-drifting', drift);
		el.style.transform = 'translate(' + to[0].toFixed(1) + 'px, ' + to[1].toFixed(1) + 'px)';
		el.classList.add('is-placed');
		spot = to;
	}

	function later(ms) {
		clearTimeout(timer);
		timer = setTimeout(step, ms);
	}

	function step() {
		if (onMap() || document.hidden || root.dataset.online !== 'true') {
			return; // 'viewchange', 'visibilitychange' and 'onlinechange' start it again
		}
		const next = findSpot();
		if (!next) {
			later(1500);
			return;
		}
		// left far behind by a scroll: come in from just past the edge of the screen, not all the way across the page
		const [, oy] = origin();
		if (spot && !reduceQuery.matches) {
			const y = spot[1] + oy;
			if (y < -80 || y > window.innerHeight + 40) {
				place([spot[0], (y < 0 ? -64 : window.innerHeight + 24) - oy], false);
				el.getBoundingClientRect(); // so the drift starts from there
			}
		}
		place(next, !!spot && !reduceQuery.matches);
		if (!reduceQuery.matches) {
			later(DRIFT_MS + 1200 + Math.random() * 4000);
		}
	}

	// a new page, view or width: start again from a clear spot on it
	function restart() {
		if (host !== wantedHost()) {
			host = wantedHost();
			host.append(el);
		}
		spot = null;
		el.classList.remove('is-placed', 'is-drifting');
		later(400);
	}

	// something opened, closed or loaded under it: move on if it now sits on words
	function check() {
		if (!spot || onMap()) {
			return;
		}
		const [ox, oy] = origin();
		if (!isClear(spot[0] + ox, spot[1] + oy, el.offsetWidth, el.offsetHeight, busy())) {
			later(0);
		}
	}

	let width = root.clientWidth;
	window.addEventListener('resize', () => {
		if (root.clientWidth !== width) { // not a phone's address bar sliding away
			width = root.clientWidth;
			restart();
		}
	});
	document.addEventListener('viewchange', restart);
	document.addEventListener('pagechange', restart);
	document.addEventListener('onlinechange', restart);
	document.addEventListener('visibilitychange', () => later(1000));
	document.addEventListener('toggle', check, true); // a note
	document.addEventListener('load', check, true); // a picture
	reduceQuery.addEventListener('change', restart);
	if (caseStudy) {
		new MutationObserver(restart).observe(caseStudy, { attributes: true, attributeFilter: ['hidden'] });
	}
	restart();
})();
