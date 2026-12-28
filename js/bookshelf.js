// Bookshelf on the Site home page. Book data lives in BOOKS so a title can be added or removed in one place.
// Cover URLs come from faooful/book-club. If an image fails, the card falls back to a typographic cover.
(function () {
	'use strict';

	const BOOKS = [
		{ title: 'The 7 1/2 Deaths of Evelyn Hardcastle', author: 'Stuart Turton', spineAuthor: 'Turton', cover: 'https://m.media-amazon.com/images/I/41X5x++M6kL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 248, w: 34, spine: '#3d4a63', ink: '#f3eee4' },
		{ title: 'White Teeth', author: 'Zadie Smith', spineAuthor: 'Smith', cover: 'https://m.media-amazon.com/images/I/51Zr1BI2GWL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 214, w: 30, spine: '#8a4b3a', ink: '#f7efe6' },
		{ title: 'Dark Matter', author: 'Blake Crouch', spineAuthor: 'Crouch', cover: 'https://m.media-amazon.com/images/I/51fDx4iZb8L._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 236, w: 32, spine: '#1f2a33', ink: '#e8eef2' },
		{ title: 'This is Going to Hurt', author: 'Adam Kay', spineAuthor: 'Kay', cover: 'https://m.media-amazon.com/images/I/41myGXwju9L._SY445_SX342_.jpg', status: 'Read', genre: 'nonfiction', h: 228, w: 32, spine: '#c45c4a', ink: '#fff6f1' },
		{ title: 'The Plot', author: 'Jean Hanff Korelitz', spineAuthor: 'Korelitz', cover: 'https://m.media-amazon.com/images/I/413BX0UWqEL._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 220, w: 30, spine: '#4d5c48', ink: '#eef3ea' },
		{ title: 'Shoe Dog', author: 'Phil Knight', spineAuthor: 'Knight', cover: 'https://m.media-amazon.com/images/I/41tHhIdXFeL._SY445_SX342_.jpg', status: 'Read', genre: 'nonfiction', h: 242, w: 36, spine: '#c4a15a', ink: '#2a2418' },
		{ title: 'Exhalation', author: 'Ted Chiang', spineAuthor: 'Chiang', cover: 'https://m.media-amazon.com/images/I/71RUx22ZVuL._SY522_.jpg', status: 'Read', genre: 'fiction', h: 208, w: 28, spine: '#5a6d78', ink: '#f2f6f7' },
		{ title: 'The Paris Apartment', author: 'Lucy Foley', spineAuthor: 'Foley', cover: 'https://m.media-amazon.com/images/I/51+1WHxa3-L._SY445_SX342_.jpg', status: 'Read', genre: 'fiction', h: 232, w: 32, spine: '#6b4c5a', ink: '#f6eef1' },
		{ title: 'Mercury Pictures Presents', author: 'Anthony Marra', spineAuthor: 'Marra', cover: 'https://m.media-amazon.com/images/I/81LTBj0GrFL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 244, w: 34, spine: '#b56a3c', ink: '#fff4ea' },
		{ title: 'Mad Honey', author: 'Jodi Picoult & Jennifer Finney Boylan', spineAuthor: 'Picoult', cover: 'https://m.media-amazon.com/images/I/81ArVR7PF1L._AC_UL640_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 216, w: 30, spine: '#c9a227', ink: '#2b2410' },
		{ title: 'Sea of Tranquility', author: 'Emily St. John Mandel', spineAuthor: 'Mandel', cover: 'https://m.media-amazon.com/images/I/91vqWjwdHDL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 230, w: 31, spine: '#2f4f5c', ink: '#e7f1f4' },
		{ title: 'Parable of the Sower', author: 'Octavia E. Butler', spineAuthor: 'Butler', cover: 'https://m.media-amazon.com/images/I/71ZLgz1U1lL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 240, w: 33, spine: '#7a3e2e', ink: '#f8eee8' },
		{ title: 'Blitzed', author: 'Norman Ohler', spineAuthor: 'Ohler', cover: 'https://m.media-amazon.com/images/I/71draqy6pGL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 210, w: 28, spine: '#3f4a38', ink: '#eef2ea' },
		{ title: 'Hellhound on his Trail', author: 'Hampton Sides', spineAuthor: 'Sides', cover: 'https://m.media-amazon.com/images/I/811bx2-otgL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 250, w: 36, spine: '#4a3b32', ink: '#f3ebe3' },
		{ title: 'Black Cake', author: 'Charmaine Wilkerson', spineAuthor: 'Wilkerson', cover: 'https://m.media-amazon.com/images/I/81s971I-ggL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 222, w: 31, spine: '#5c3d4a', ink: '#f6eef1' },
		{ title: 'Demon Copperhead', author: 'Barbara Kingsolver', spineAuthor: 'Kingsolver', cover: 'https://m.media-amazon.com/images/I/91vbJgMZIeL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 256, w: 38, spine: '#8b3a2a', ink: '#fbeee8' },
		{ title: 'The Wager', author: 'David Grann', spineAuthor: 'Grann', cover: 'https://m.media-amazon.com/images/I/91lUa7PChXL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'nonfiction', h: 226, w: 32, spine: '#2c4554', ink: '#e8f0f4' },
		{ title: 'The Heaven and Earth Grocery Store', author: 'James McBride', spineAuthor: 'McBride', cover: 'https://m.media-amazon.com/images/I/81FS3wyevDL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 252, w: 35, spine: '#6a5a3a', ink: '#f6f0e4' },
		{ title: 'Before the Coffee Gets Cold', author: 'Toshikazu Kawaguchi', spineAuthor: 'Kawaguchi', cover: 'https://m.media-amazon.com/images/I/81XuBDUvMaL._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 238, w: 30, spine: '#7a5c48', ink: '#f8f1ea' },
		{ title: 'The God of the Woods', author: 'Liz Moore', spineAuthor: 'Moore', cover: 'https://m.media-amazon.com/images/I/81gHfeKi+9L._AC_UY436_FMwebp_QL65_.jpg', status: 'Read', genre: 'fiction', h: 234, w: 32, spine: '#355044', ink: '#eaf3ee' },
		{ title: 'Death of the Author', author: 'Nnedi Okorafor', spineAuthor: 'Okorafor', cover: 'https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1734381178i/214329001.jpg', status: 'Read', genre: 'fiction', h: 228, w: 31, spine: '#3a3358', ink: '#eeeaf6' }
	];

	const SHELVES = [
		{ books: [0, 1, 2, 3, 4, 5], lamp: true, meadow: true },
		{ books: [6, 7, 8, 9, 10, 11, 12, 13] },
		{ books: [14, 15, 16, 17, 18, 19, 20], watch: true }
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
	let aim = 0.26;
	let dragging = false;
	let dragMoved = false;
	let lastFocus = null;

	function clamp(n, a, b) {
		return Math.max(a, Math.min(b, n));
	}

	function setAim(next) {
		aim = clamp(next, 0.12, 0.88);
		caseEl.style.setProperty('--beam-x', (aim * 100).toFixed(2) + '%');
		caseEl.style.setProperty('--shade-tilt', ((aim - 0.26) * 28).toFixed(2) + 'deg');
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
		btn.style.setProperty('--spine', book.spine);
		btn.style.setProperty('--ink', book.ink);
		btn.setAttribute('aria-label', book.title + ' by ' + book.author + ', ' + book.status);
		btn.innerHTML = '<span class="shelf-book-pages" aria-hidden="true"></span><span class="shelf-book-spine"><span class="shelf-book-title"></span><span class="shelf-book-author"></span></span>';
		btn.querySelector('.shelf-book-title').textContent = book.title;
		btn.querySelector('.shelf-book-author').textContent = book.spineAuthor || book.author;
		btn.addEventListener('click', () => openCard(index, btn));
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
			dragging = true;
			dragMoved = false;
			lamp.setPointerCapture(e.pointerId);
			caseEl.focus({ preventScroll: true });
		});
		lamp.addEventListener('pointermove', (e) => {
			if (!dragging) {
				return;
			}
			const rect = caseEl.getBoundingClientRect();
			const next = (e.clientX - rect.left) / rect.width;
			if (Math.abs(next - aim) > 0.012) {
				dragMoved = true;
			}
			if (lit || dragMoved) {
				if (!lit) {
					setLit(true);
				}
				setAim(next);
			}
		});
		lamp.addEventListener('pointerup', () => {
			if (!dragging) {
				return;
			}
			dragging = false;
			if (!dragMoved) {
				setLit(!lit);
			}
		});
		lamp.addEventListener('pointercancel', () => {
			dragging = false;
		});
		return lamp;
	}

	function meadowMarkup() {
		const fig = document.createElement('div');
		fig.className = 'shelf-meadow';
		fig.setAttribute('aria-hidden', 'true');
		fig.innerHTML = '<span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>';
		return fig;
	}

	function watchMarkup() {
		const watch = document.createElement('div');
		watch.className = 'shelf-watch';
		watch.setAttribute('aria-hidden', 'true');
		watch.innerHTML = '<span class="shelf-watch-face"></span>';
		return watch;
	}

	function bookendMarkup() {
		const end = document.createElement('div');
		end.className = 'shelf-bookend';
		end.setAttribute('aria-hidden', 'true');
		return end;
	}

	function renderShelves() {
		caseEl.replaceChildren();
		SHELVES.forEach((shelf) => {
			const row = document.createElement('div');
			row.className = 'shelf-row';
			if (shelf.lamp) {
				row.append(lampMarkup());
			}
			shelf.books.forEach((index) => row.append(bookButton(index)));
			row.append(bookendMarkup());
			if (shelf.meadow) {
				row.append(meadowMarkup());
			}
			if (shelf.watch) {
				row.append(watchMarkup());
			}
			const board = document.createElement('div');
			board.className = 'shelf-board';
			board.setAttribute('aria-hidden', 'true');
			const unit = document.createElement('div');
			unit.className = 'shelf-unit';
			unit.append(row, board);
			caseEl.append(unit);
		});
		const shade = document.createElement('div');
		shade.className = 'bookshelf-shade';
		shade.setAttribute('aria-hidden', 'true');
		const beam = document.createElement('div');
		beam.className = 'bookshelf-beam';
		beam.setAttribute('aria-hidden', 'true');
		caseEl.append(shade, beam);
		setAim(aim);
		applyFilter();
	}

	const card = document.createElement('div');
	card.className = 'book-card';
	card.hidden = true;
	card.innerHTML = '<div class="book-card-backdrop" data-close-card></div><article class="book-card-panel" role="dialog" aria-modal="true" aria-labelledby="book-card-title"><button type="button" class="book-card-close" data-close-card>Close</button><div class="book-card-cover"><img alt=""><div class="book-card-fallback" hidden><strong></strong><span></span></div></div><h3 id="book-card-title"></h3><p class="book-card-author"></p><p class="book-card-status"></p></article>';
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

	renderShelves();
})();
