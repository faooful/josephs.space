// Shows the Online cursor only while Joe is at their Mac. The Mac tells a small service, and this asks it (both are in
// _online/). The answer goes on html[data-online]: css/main.css shows the cursor for "true" and hides it otherwise, so it
// stays hidden until the service has answered, and when it can't be reached.
(function () {
	'use strict';

	const SERVICE = ''; // the address setup.sh prints
	const root = document.documentElement;
	const EVERY_MS = 60 * 1000;
	let timer = 0;

	function show(online) {
		if (root.dataset.online !== String(online)) {
			root.dataset.online = String(online);
			document.dispatchEvent(new CustomEvent('onlinechange')); // js/cursor.js finds a clear spot again
		}
	}

	async function ask() {
		clearTimeout(timer);
		if (document.hidden) {
			return; // 'visibilitychange' asks again
		}
		try {
			const answer = await fetch(SERVICE, { signal: AbortSignal.timeout(10000) });
			show(answer.ok && (await answer.json()).online === true);
		} catch (e) {
			show(false);
		}
		clearTimeout(timer);
		timer = setTimeout(ask, EVERY_MS);
	}

	document.addEventListener('visibilitychange', ask);
	ask();
})();
