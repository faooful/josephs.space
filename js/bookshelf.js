// Bookshelf on the Site home page. Book data lives in BOOKS so a title can be added or removed in one place.
// Cover URLs come from faooful/book-club. If an image fails, the card falls back to a typographic cover.
(function () {
	'use strict';

	const BOOKS = [
		{ title: 'The 7 1/2 Deaths of Evelyn Hardcastle', author: 'Stuart Turton', cover: 'https://m.media-amazon.com/images/I/41X5x++M6kL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 248, w: 30, d: 22, spine: '#5c5854', coverTone: '#8a837a', ink: '#f3efe8' },
		{ title: 'White Teeth', author: 'Zadie Smith', cover: 'https://m.media-amazon.com/images/I/51Zr1BI2GWL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 214, w: 26, d: 20, spine: '#6d6560', coverTone: '#948b82', ink: '#f6f1ea' },
		{ title: 'Dark Matter', author: 'Blake Crouch', cover: 'https://m.media-amazon.com/images/I/51fDx4iZb8L._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 236, w: 28, d: 21, spine: '#4a4e52', coverTone: '#747a7e', ink: '#eef1f3' },
		{ title: 'This is Going to Hurt', author: 'Adam Kay', cover: 'https://m.media-amazon.com/images/I/41myGXwju9L._SY445_SX342_.jpg', status: 'Read', genre: 'nonfiction', h: 228, w: 28, d: 20, spine: '#6a5854', coverTone: '#948078', ink: '#f6f0ec' },
		{ title: 'The Plot', author: 'Jean Hanff Korelitz', cover: 'https://m.media-amazon.com/images/I/413BX0UWqEL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 226, w: 26, d: 20, spine: '#555c54', coverTone: '#7e867c', ink: '#f0f3ee' },
		{ title: 'Shoe Dog', author: 'Phil Knight', cover: 'https://m.media-amazon.com/images/I/41tHhIdXFeL._SY445_SX342_.jpg', status: 'Read', genre: 'nonfiction', h: 240, w: 32, d: 23, spine: '#6e6758', coverTone: '#968c78', ink: '#f5f1e6' },
		{ title: 'Exhalation', author: 'Ted Chiang', cover: 'https://m.media-amazon.com/images/I/71RUx22ZVuL._SY522_.jpg', status: 'Read', genre: 'fiction', h: 210, w: 25, d: 19, spine: '#5a6164', coverTone: '#82898c', ink: '#f1f3f4' },
		{ title: 'The Paris Apartment', author: 'Lucy Foley', cover: 'https://m.media-amazon.com/images/I/51+1WHxa3-L._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 224, w: 28, d: 21, spine: '#64585c', coverTone: '#8c7e82', ink: '#f4eef0' },
		{ title: 'Mercury Pictures Presents', author: 'Anthony Marra', cover: 'https://m.media-amazon.com/images/I/81LTBj0GrFL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 238, w: 30, d: 22, spine: '#6a5c50', coverTone: '#928272', ink: '#f5f0e8' },
		{ title: 'Mad Honey', author: 'Jodi Picoult & Jennifer Finney Boylan', cover: 'https://m.media-amazon.com/images/I/81ArVR7PF1L._AC_UL640_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 216, w: 27, d: 20, spine: '#6b6450', coverTone: '#948c72', ink: '#f4f0e4' },
		{ title: 'Sea of Tranquility', author: 'Emily St. John Mandel', cover: 'https://m.media-amazon.com/images/I/91vqWjwdHDL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 222, w: 27, d: 20, spine: '#4e585c', coverTone: '#768286', ink: '#eef2f3' },
		{ title: 'Parable of the Sower', author: 'Octavia E. Butler', cover: 'https://m.media-amazon.com/images/I/71ZLgz1U1lL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 234, w: 29, d: 21, spine: '#5e524c', coverTone: '#867870', ink: '#f4eee8' },
		{ title: 'Blitzed', author: 'Norman Ohler', cover: 'https://m.media-amazon.com/images/I/71draqy6pGL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 212, w: 25, d: 19, spine: '#525850', coverTone: '#7a8278', ink: '#eef1ec' },
		{ title: 'Hellhound on his Trail', author: 'Hampton Sides', cover: 'https://m.media-amazon.com/images/I/811bx2-otgL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 246, w: 32, d: 23, spine: '#4e4844', coverTone: '#766f6a', ink: '#f2ece6' },
		{ title: 'Black Cake', author: 'Charmaine Wilkerson', cover: 'https://m.media-amazon.com/images/I/81s971I-ggL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 220, w: 27, d: 20, spine: '#5a5054', coverTone: '#82767a', ink: '#f3eef0' },
		{ title: 'Demon Copperhead', author: 'Barbara Kingsolver', cover: 'https://m.media-amazon.com/images/I/91vbJgMZIeL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 252, w: 34, d: 24, spine: '#5c4c48', coverTone: '#84726c', ink: '#f5eee8' },
		{ title: 'The Wager', author: 'David Grann', cover: 'https://m.media-amazon.com/images/I/91lUa7PChXL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 228, w: 28, d: 21, spine: '#4c555a', coverTone: '#748084', ink: '#eef2f4' },
		{ title: 'The Heaven and Earth Grocery Store', author: 'James McBride', cover: 'https://m.media-amazon.com/images/I/81FS3wyevDL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 244, w: 30, d: 22, spine: '#62584c', coverTone: '#8a7e6e', ink: '#f4f0e6' },
		{ title: 'Before the Coffee Gets Cold', author: 'Toshikazu Kawaguchi', cover: 'https://m.media-amazon.com/images/I/81XuBDUvMaL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 230, w: 26, d: 20, spine: '#66584e', coverTone: '#8e7e72', ink: '#f5f0ea' },
		{ title: 'The God of the Woods', author: 'Liz Moore', cover: 'https://m.media-amazon.com/images/I/81gHfeKi+9L._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 232, w: 28, d: 21, spine: '#4e5850', coverTone: '#76827a', ink: '#eef2ee' },
		{ title: 'Death of the Author', author: 'Nnedi Okorafor', cover: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1734381178i/214329001.jpg', status: 'Read', genre: 'fiction', h: 224, w: 27, d: 20, spine: '#54505c', coverTone: '#7c7884', ink: '#f0eef4' }
	];

	const section = document.getElementById('bookshelf');
	const caseEl = document.getElementById('bookshelf-case');
	if (!section || !caseEl) {
		return;
	}

	const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
	const filters = section.querySelectorAll('[data-filter]');
	let filter = 'all';
	let lit = false;
	let aim = 0.34;
	let draggingLamp = false;
	let lampMoved = false;
	let lastFocus = null;
	let scroller = null;
	let scrollDrag = false;
	let scrollMoved = false;
	let scrollStartX = 0;
	let scrollStartLeft = 0;

	function clamp(n, a, b) {
		return Math.max(a, Math.min(b, n));
	}

	function setAim(next) {
		aim = clamp(next, 0.1, 0.9);
		caseEl.style.setProperty('--beam-x', (aim * 100).toFixed(2) + '%');
		caseEl.style.setProperty('--shade-tilt', ((aim - 0.34) * 26).toFixed(2) + 'deg');
	}

	function setLit(on) {
		lit = on;
		caseEl.classList.toggle('is-lit', lit);
		const lamp = caseEl.querySelector('.shelf-lamp');
		if (lamp) {
			lamp.setAttribute('aria-pressed', String(lit));
			lamp.setAttribute('aria-label', lit ? 'Turn the lamp off' : 'Turn the lamp on');
		}
	}

	function applyFilter() {
		caseEl.querySelectorAll('.shelf-book').forEach((btn) => {
			const book = BOOKS[Number(btn.dataset.index)];
			const show = filter === 'all' || book.genre === filter;
			btn.classList.toggle('is-dim', !show);
			btn.tabIndex = show ? 0 : -1;
			btn.setAttribute('aria-hidden', show ? 'false' : 'true');
		});
		filters.forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter)));
	}

	function bookButton(index) {
		const book = BOOKS[index];
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'shelf-book';
		btn.dataset.index = String(index);
		btn.style.setProperty('--h', book.h + 'px');
		btn.style.setProperty('--w', book.w + 'px');
		btn.style.setProperty('--d', book.d + 'px');
		btn.style.setProperty('--spine', book.spine);
		btn.style.setProperty('--cover', book.coverTone);
		btn.style.setProperty('--ink', book.ink);
		btn.setAttribute('aria-label', book.title + ' by ' + book.author + ', ' + book.status);
		btn.innerHTML = '<span class="shelf-book-shadow" aria-hidden="true"></span><span class="shelf-book-body"><span class="shelf-book-spine"><span class="shelf-book-title"></span></span><span class="shelf-book-fore" aria-hidden="true"></span><span class="shelf-book-top" aria-hidden="true"></span></span>';
		btn.querySelector('.shelf-book-title').textContent = book.title;
		btn.addEventListener('click', (e) => {
			if (scrollMoved) {
				e.preventDefault();
				return;
			}
			openCard(index, btn);
		});
		return btn;
	}

	function lampMarkup() {
		const lamp = document.createElement('button');
		lamp.type = 'button';
		lamp.className = 'shelf-lamp';
		lamp.setAttribute('aria-pressed', 'false');
		lamp.setAttribute('aria-label', 'Turn the lamp on');
		lamp.innerHTML = '<span class="shelf-lamp-shade" aria-hidden="true"></span><span class="shelf-lamp-stem" aria-hidden="true"></span><span class="shelf-lamp-base" aria-hidden="true"></span><span class="shelf-lamp-glow" aria-hidden="true"></span>';
		lamp.addEventListener('pointerdown', (e) => {
			if (e.button !== 0) {
				return;
			}
			draggingLamp = true;
			lampMoved = false;
			lamp.setPointerCapture(e.pointerId);
			caseEl.focus({ preventScroll: true });
		});
		lamp.addEventListener('pointermove', (e) => {
			if (!draggingLamp) {
				return;
			}
			const rect = caseEl.getBoundingClientRect();
			const next = (e.clientX - rect.left) / rect.width;
			if (Math.abs(next - aim) > 0.012) {
				lampMoved = true;
			}
			if (lit || lampMoved) {
				if (!lit) {
					setLit(true);
				}
				setAim(next);
			}
		});
		lamp.addEventListener('pointerup', () => {
			if (!draggingLamp) {
				return;
			}
			draggingLamp = false;
			if (!lampMoved) {
				setLit(!lit);
			}
		});
		lamp.addEventListener('pointercancel', () => {
			draggingLamp = false;
		});
		return lamp;
	}

	function bindScroll(row) {
		row.addEventListener('pointerdown', (e) => {
			if (e.button !== 0 || e.target.closest('.shelf-lamp')) {
				return;
			}
			scrollDrag = true;
			scrollMoved = false;
			scrollStartX = e.clientX;
			scrollStartLeft = row.scrollLeft;
		});
		row.addEventListener('pointermove', (e) => {
			if (!scrollDrag) {
				return;
			}
			const dx = e.clientX - scrollStartX;
			if (Math.abs(dx) > 4) {
				scrollMoved = true;
				row.setPointerCapture(e.pointerId);
				row.classList.add('is-dragging');
			}
			if (scrollMoved) {
				row.scrollLeft = scrollStartLeft - dx;
			}
		});
		function endScroll() {
			scrollDrag = false;
			row.classList.remove('is-dragging');
			window.setTimeout(() => {
				scrollMoved = false;
			}, 0);
		}
		row.addEventListener('pointerup', endScroll);
		row.addEventListener('pointercancel', endScroll);
	}

	function renderShelf() {
		caseEl.replaceChildren();
		const unit = document.createElement('div');
		unit.className = 'shelf-unit';
		scroller = document.createElement('div');
		scroller.className = 'shelf-scroller';
		scroller.append(lampMarkup());
		BOOKS.forEach((_, index) => scroller.append(bookButton(index)));
		bindScroll(scroller);
		const board = document.createElement('div');
		board.className = 'shelf-board';
		board.setAttribute('aria-hidden', 'true');
		board.innerHTML = '<span class="shelf-board-top"></span><span class="shelf-board-front"></span>';
		unit.append(scroller, board);
		const shade = document.createElement('div');
		shade.className = 'bookshelf-shade';
		shade.setAttribute('aria-hidden', 'true');
		const beam = document.createElement('div');
		beam.className = 'bookshelf-beam';
		beam.setAttribute('aria-hidden', 'true');
		caseEl.append(unit, shade, beam);
		setAim(aim);
		applyFilter();
	}

	const card = document.createElement('div');
	card.className = 'book-card';
	card.hidden = true;
	card.innerHTML = '<div class="book-card-backdrop" data-close-card></div><article class="book-card-panel" role="dialog" aria-modal="true" aria-labelledby="book-card-title"><button type="button" class="book-card-close" data-close-card aria-label="Close"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button><div class="book-card-cover"><img alt=""><div class="book-card-fallback" hidden><strong></strong><span></span></div></div><div class="book-card-copy"><h3 id="book-card-title"></h3><p class="book-card-author"></p><p class="book-card-status"></p></div></article>';
	document.body.append(card);

	const coverImg = card.querySelector('img');
	const fallback = card.querySelector('.book-card-fallback');

	function showFallback(book) {
		coverImg.hidden = true;
		fallback.hidden = false;
		fallback.style.background = book.spine;
		fallback.style.color = book.ink;
		fallback.querySelector('strong').textContent = book.title;
		fallback.querySelector('span').textContent = book.author;
	}

	function openCard(index, from) {
		const book = BOOKS[index];
		if (filter !== 'all' && book.genre !== filter) {
			return;
		}
		lastFocus = from;
		card.querySelector('#book-card-title').textContent = book.title;
		card.querySelector('.book-card-author').textContent = book.author;
		card.querySelector('.book-card-status').textContent = book.status;
		fallback.hidden = true;
		coverImg.hidden = false;
		coverImg.alt = 'Cover of ' + book.title;
		coverImg.onload = () => {
			coverImg.hidden = false;
			fallback.hidden = true;
		};
		coverImg.onerror = () => showFallback(book);
		coverImg.src = book.cover;
		card.hidden = false;
		document.body.classList.add('book-card-open');
		card.querySelector('.book-card-close').focus();
	}

	function closeCard() {
		if (card.hidden) {
			return;
		}
		card.hidden = true;
		document.body.classList.remove('book-card-open');
		coverImg.removeAttribute('src');
		if (lastFocus) {
			lastFocus.focus({ preventScroll: true });
		}
	}

	card.addEventListener('click', (e) => {
		if (e.target.closest('[data-close-card]')) {
			closeCard();
		}
	});

	filters.forEach((btn) => {
		btn.addEventListener('click', () => {
			filter = btn.dataset.filter;
			applyFilter();
		});
	});

	caseEl.addEventListener('keydown', (e) => {
		if (!card.hidden) {
			return;
		}
		if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
			e.preventDefault();
			if (!lit) {
				setLit(true);
			}
			setAim(aim + (e.key === 'ArrowRight' ? 0.06 : -0.06));
		}
	});

	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			closeCard();
		}
	});

	if (reduceQuery.matches) {
		caseEl.classList.add('is-still');
	}
	reduceQuery.addEventListener('change', () => {
		caseEl.classList.toggle('is-still', reduceQuery.matches);
	});

	renderShelf();
})();
