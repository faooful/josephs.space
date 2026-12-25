/* Visitor counts, kept by GoatCounter (no cookies, no personal data). Joe's dashboard: https://josephs-space.goatcounter.com
   Counts each page load, each station opened on the map (metro.js calls siteStats.view), and clicks that leave
   the site: outside links, email, the CV and demo files.
   To leave your own visits out, open https://josephs.space/#toggle-goatcounter once in each browser you use. */
(function () {
	const CODE = 'josephs-space'; // the name chosen when signing up at goatcounter.com
	const HOSTS = ['josephs.space', 'www.josephs.space']; // local copies and previews are not counted

	const live = HOSTS.includes(location.hostname);
	const waiting = []; // counted before GoatCounter's script has arrived

	function send(hit) {
		if (!live) {
			return;
		}
		if (window.goatcounter && window.goatcounter.count) {
			window.goatcounter.count(hit);
		} else {
			waiting.push(hit);
		}
	}

	window.siteStats = {
		view: (path, title) => send({ path, title })
	};
	if (!live) {
		return;
	}

	// a link straight to a station is counted by the map, as that station
	if (!location.hash.startsWith('#/')) {
		send({ path: location.pathname, title: document.title });
	}

	function eventFor(a) {
		const url = new URL(a.href, location.href);
		if (url.protocol === 'mailto:') {
			return 'email';
		}
		if (!/^https?:$/.test(url.protocol)) {
			return '';
		}
		if (url.origin !== location.origin) {
			return 'out: ' + url.host + url.pathname.replace(/\/$/, '');
		}
		const file = decodeURIComponent(url.pathname).split('/').pop();
		if (/\.pdf$/i.test(file)) {
			return 'cv';
		}
		return /\.(mp4|png)$/i.test(file) ? 'demo: ' + file : '';
	}

	function onClick(e) {
		const a = e.target instanceof Element && e.target.closest('a[href]');
		if (!(a instanceof HTMLAnchorElement) || (e.type === 'auxclick' && e.button !== 1)) {
			return;
		}
		const path = eventFor(a);
		if (path) {
			send({ path, title: a.textContent.trim(), event: true });
		}
	}
	document.addEventListener('click', onClick, true);
	document.addEventListener('auxclick', onClick, true); // middle click

	window.goatcounter = { no_onload: true, endpoint: 'https://' + CODE + '.goatcounter.com/count' };
	const script = document.createElement('script');
	script.async = true;
	script.src = 'https://gc.zgo.at/count.js';
	script.addEventListener('load', () => waiting.splice(0).forEach(send));
	document.head.append(script);
})();
