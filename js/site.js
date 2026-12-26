// The Site / Map toggle and the looping clips on the Site view. The view itself is html[data-view], set in the page's
// head before it paints; this switches it, remembers the choice, and tells js/metro.js with a 'viewchange' event.
(function () {
	'use strict';

	const root = document.documentElement;
	const toggle = document.querySelector('.view-toggle');
	const buttons = toggle ? toggle.querySelectorAll('[data-set-view]') : [];
	const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	let siteScroll = 0; // where the Site view was left, so coming back from the map lands there

	function mark() {
		buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.setView === root.dataset.view)));
	}

	function setView(view) {
		if (view === root.dataset.view) {
			return;
		}
		if (view === 'map') {
			siteScroll = window.scrollY;
		}
		root.dataset.view = view;
		try {
			localStorage.setItem('view', view);
		} catch (e) {
			// storage can be off: the choice then lasts for this visit only
		}
		mark();
		if (view === 'site') {
			window.scrollTo({ top: siteScroll, behavior: 'instant' });
		}
		document.dispatchEvent(new CustomEvent('viewchange'));
	}

	// #site and #map come from the toggle on other pages: they choose a view, then leave the address clean
	function viewFromHash() {
		const view = location.hash.slice(1);
		if (view === 'site' || view === 'map') {
			setView(view);
			try {
				localStorage.setItem('view', view);
			} catch (e) {
				// as above
			}
			history.replaceState(null, '', location.pathname + location.search);
		}
	}

	if (toggle) {
		buttons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.setView)));
		const skip = document.querySelector('.skip-link');
		skip.addEventListener('click', () => setView('site'));
		mark();
		viewFromHash();
		window.addEventListener('hashchange', viewFromHash);
		toggle.hidden = false;
	}

	// Each clip loads and plays only while it is on screen; with reduced motion its poster stays.
	const clips = document.querySelectorAll('video.cover-pic');
	const seen = new Set();
	function play(v) {
		if (seen.has(v) && !reduceQuery.matches) {
			v.play().catch(() => {}); // a browser that refuses leaves the poster
		} else {
			v.pause();
		}
	}
	if (clips.length && 'IntersectionObserver' in window) {
		const io = new IntersectionObserver((entries) => {
			entries.forEach((en) => {
				seen[en.isIntersecting ? 'add' : 'delete'](en.target);
				play(en.target);
			});
		}, { rootMargin: '120px 0px' });
		clips.forEach((v) => io.observe(v));
		reduceQuery.addEventListener('change', () => clips.forEach(play));
	}
})();
