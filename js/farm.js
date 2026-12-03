// The farm: an experimental homepage drawn as a top-down pixel-art farm.
// Case studies are fields of wheat, writing is hay bales, side projects are an orchard,
// notes are seedlings in the plowed field and the barn is the about card.
// Everything is drawn in code on one small canvas and scaled up with crisp pixels. Plain script, no build step.
(function () {
	'use strict';

	const W = 560;
	const H = 360;

	// ---------- the ground plan, in art pixels ----------
	const ORCHARD = { x: 8, y: 8, w: 132, h: 90 };
	const WALL_V = 146; // the stone wall between the orchard and the plowed field
	const PLOW = { x: 158, y: 8, w: 394, h: 86 };
	const WALL_H = 102; // the long stone wall across the farm
	const YARD = { x: 8, y: 114, w: 92, h: 238 };
	const FENCE = 106;
	const STUBBLE = { x: 114, y: 114, w: 438, h: 58 };
	const BAND = { x: 114, y: 158, w: 438, h: 14 }; // the strip the combine is cutting
	const FIELD = { x: 114, y: 178, w: 438, h: 174 };
	const TRACK = 6;

	const C = {
		grass: ['#5a8a37', '#5f8f3a', '#679842', '#72a249', '#527f32'],
		soil: ['#5a331d', '#6b3f22', '#7a4a2a', '#84522f'],
		wheat: ['#b9862c', '#d4a23c', '#e2b44a', '#edc35e'],
		green: ['#5f8a30', '#7aa23a', '#8fb446', '#a6c457'],
		stubble: ['#bba06a', '#c9ae78', '#d4bb86', '#ddc795'],
		stone: ['#5d5a52', '#7f7b70', '#97928a', '#b0aaa0'],
		leaf: ['#1d3a1b', '#2d5527', '#3d6e31', '#4f8a3c', '#69a24c'],
		dirt: ['#8a6a44', '#9b7a50', '#a8875b', '#b6946a'],
		roof: ['#6e2a20', '#8f3627', '#a94434', '#bf5640'],
		slate: ['#3e4550', '#505866', '#626c7a', '#7a8592'],
		water: ['#2f5f7a', '#3a7090', '#4a83a3', '#7fb2c9'],
		fruit: ['#d2402f', '#e88a2a', '#e7cf3b', '#8d4fa8', '#e0607e', '#f2f0e0']
	};

	// ---------- tiny helpers ----------
	function hash(x, y, s) {
		let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
		h = Math.imul(h ^ (h >>> 13), 1274126177);
		h ^= h >>> 16;
		return (h >>> 0) / 4294967296;
	}
	function smooth(x, y, size, s) {
		const gx = x / size;
		const gy = y / size;
		const x0 = Math.floor(gx);
		const y0 = Math.floor(gy);
		const fx = gx - x0;
		const fy = gy - y0;
		const u = fx * fx * (3 - 2 * fx);
		const v = fy * fy * (3 - 2 * fy);
		const a = hash(x0, y0, s);
		const b = hash(x0 + 1, y0, s);
		const c = hash(x0, y0 + 1, s);
		const d = hash(x0 + 1, y0 + 1, s);
		return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
	}
	function rgb(hex) {
		const n = parseInt(hex.slice(1), 16);
		return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
	}
	const PAL = {};
	Object.keys(C).forEach((k) => { PAL[k] = C[k].map(rgb); });

	// ---------- the static ground, drawn once into a pixel buffer ----------
	const ground = document.createElement('canvas');
	ground.width = W;
	ground.height = H;
	const gctx = ground.getContext('2d');
	const img = gctx.createImageData(W, H);
	const px = img.data;

	function put(x, y, c) {
		if (x < 0 || y < 0 || x >= W || y >= H) {
			return;
		}
		const i = (y * W + x) * 4;
		px[i] = c[0];
		px[i + 1] = c[1];
		px[i + 2] = c[2];
		px[i + 3] = 255;
	}
	function shade(x, y, f) {
		if (x < 0 || y < 0 || x >= W || y >= H) {
			return;
		}
		const i = (y * W + x) * 4;
		px[i] *= f;
		px[i + 1] *= f;
		px[i + 2] *= f;
	}

	function grassAt(x, y) {
		const big = smooth(x, y, 28, 1);
		const n = hash(x, y, 2);
		let k = big < 0.35 ? 0 : big < 0.6 ? 1 : big < 0.8 ? 2 : 3;
		if (n > 0.93) {
			k = Math.min(4 - 0, k + 1);
		} else if (n < 0.05) {
			k = 4;
		}
		return PAL.grass[k];
	}
	function soilAt(x, y) {
		const wet = smooth(x, y, 40, 3);
		const row = y % 3;
		let k = row === 0 ? 0 : row === 1 ? 2 : 3;
		if (wet < 0.38 && k > 0) {
			k -= 1;
		}
		if (hash(x, y, 4) > 0.94) {
			k = Math.max(0, k - 1);
		}
		return PAL.soil[k];
	}
	function wheatAt(x, y, pal) {
		// rows of tiny ears: a stalk with a cross of grain, offset every other column of tiles
		const tx = x % 4;
		const ty = (y + (Math.floor(x / 4) % 2) * 2) % 5;
		const tone = smooth(x, y, 34, 5);
		let k = tone < 0.4 ? 1 : 2;
		if (tx === 1 && ty < 4) {
			k = 0;
		} else if (ty === 1 && tx !== 3) {
			k = 0;
		} else if (tx === 2 && ty === 3) {
			k = 3;
		}
		if (hash(x, y, 6) > 0.97) {
			k = 3;
		}
		return pal[k];
	}
	function stubbleAt(x, y) {
		let k = y % 2 === 0 ? 1 : 2;
		const tone = smooth(x, y, 30, 7);
		if (tone > 0.62) {
			k += 1;
		}
		if (hash(x, y, 8) > 0.9) {
			k = 0;
		}
		return PAL.stubble[Math.min(3, k)];
	}
	function dirtAt(x, y) {
		const n = hash(x, y, 9);
		const tone = smooth(x, y, 16, 10);
		let k = tone < 0.45 ? 1 : 2;
		if (n > 0.92) {
			k = 3;
		} else if (n < 0.06) {
			k = 0;
		}
		return PAL.dirt[k];
	}

	// ragged field edges, in 2px steps like a tilled boundary
	function ragged(r, x, y, amt, seed) {
		const jl = Math.floor(hash(Math.floor(y / 4), 0, seed) * amt) * 2;
		const jr = Math.floor(hash(Math.floor(y / 4), 1, seed) * amt) * 2;
		const jt = Math.floor(hash(Math.floor(x / 4), 2, seed) * amt) * 2;
		const jb = Math.floor(hash(Math.floor(x / 4), 3, seed) * amt) * 2;
		return x >= r.x + jl && x < r.x + r.w - jr && y >= r.y + jt && y < r.y + r.h - jb;
	}
	function inRect(r, x, y) {
		return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
	}

	function paintGround() {
		for (let y = 0; y < H; y++) {
			for (let x = 0; x < W; x++) {
				let c = grassAt(x, y);
				if (ragged(PLOW, x, y, 3, 11)) {
					c = soilAt(x, y);
				} else if (inRect(YARD, x, y) && ragged({ x: YARD.x + 2, y: YARD.y, w: YARD.w - 4, h: 112 }, x, y, 2, 12)) {
					c = dirtAt(x, y);
				} else if (ragged(STUBBLE, x, y, 2, 13)) {
					c = stubbleAt(x, y);
				} else if (inRect(FIELD, x, y)) {
					c = stubbleAt(x, y); // the tracks between fields
				}
				put(x, y, c);
			}
		}
	}

	function paintBand() {
		for (let y = BAND.y; y < BAND.y + BAND.h; y++) {
			for (let x = BAND.x; x < BAND.x + BAND.w; x++) {
				put(x, y, wheatAt(x, y, PAL.wheat));
			}
		}
	}

	// a field: wheat inside a parcel of the big field, ripe or still green
	function paintParcel(r, pal) {
		for (let y = r.y; y < r.y + r.h; y++) {
			for (let x = r.x; x < r.x + r.w; x++) {
				// soften the corners by a pixel or two
				const cx = Math.min(x - r.x, r.x + r.w - 1 - x);
				const cy = Math.min(y - r.y, r.y + r.h - 1 - y);
				if (cx + cy < 2) {
					continue;
				}
				put(x, y, wheatAt(x, y, pal));
			}
		}
		// a darker edge along the bottom and right, where the stalks shadow the track
		for (let x = r.x + 2; x < r.x + r.w; x++) {
			shade(x, r.y + r.h, 0.82);
		}
		for (let y = r.y + 2; y < r.y + r.h; y++) {
			shade(r.x + r.w, y, 0.82);
		}
	}

	function paintFence(r) {
		// a wooden post-and-rail fence around a parcel, with a gate on its left side
		const wood = [rgb('#4a2f1a'), rgb('#7a5132'), rgb('#9a6c44')];
		const x0 = r.x - 2;
		const y0 = r.y - 2;
		const x1 = r.x + r.w + 1;
		const y1 = r.y + r.h + 1;
		for (let x = x0; x <= x1; x++) {
			put(x, y0, wood[1]);
			put(x, y1, wood[1]);
		}
		for (let y = y0; y <= y1; y++) {
			if (y > r.y + r.h / 2 - 5 && y < r.y + r.h / 2 + 5) {
				continue; // the gate
			}
			put(x0, y, wood[1]);
			put(x1, y, wood[1]);
		}
		for (let x = x0; x <= x1; x += 8) {
			put(x, y0, wood[0]);
			put(x, y1, wood[0]);
		}
		for (let y = y0; y <= y1; y += 8) {
			put(x0, y, wood[0]);
			put(x1, y, wood[0]);
		}
		// the gate, swung open, and a padlocked post
		for (let i = 0; i < 9; i++) {
			put(x0 - i, r.y + r.h / 2 - 5, wood[2]);
		}
		put(x0, r.y + r.h / 2 + 5, rgb('#d8c050'));
		put(x0, r.y + r.h / 2 + 6, rgb('#d8c050'));
	}

	function paintWallH(y0, xa, xb) {
		let x = xa;
		let i = 0;
		while (x < xb) {
			const len = 3 + Math.floor(hash(i, y0, 20) * 4);
			const k = 1 + Math.floor(hash(i, y0, 21) * 3);
			for (let dx = 0; dx < len && x + dx < xb; dx++) {
				for (let dy = 0; dy < 4; dy++) {
					let kk = dy === 0 ? Math.min(3, k + 1) : dy === 3 ? 0 : k;
					if (dx === len - 1) {
						kk = 0;
					}
					put(x + dx, y0 + dy, PAL.stone[kk]);
				}
			}
			// shadow below the wall
			for (let dx = 0; dx < len; dx++) {
				shade(x + dx, y0 + 4, 0.7);
				shade(x + dx, y0 + 5, 0.85);
			}
			x += len;
			i++;
		}
	}
	function paintWallV(x0, ya, yb) {
		let y = ya;
		let i = 0;
		while (y < yb) {
			const len = 3 + Math.floor(hash(x0, i, 22) * 3);
			const k = 1 + Math.floor(hash(x0, i, 23) * 3);
			for (let dy = 0; dy < len && y + dy < yb; dy++) {
				for (let dx = 0; dx < 4; dx++) {
					let kk = dx === 0 ? Math.min(3, k + 1) : dx === 3 ? 0 : k;
					if (dy === len - 1) {
						kk = 0;
					}
					put(x0 + dx, y + dy, PAL.stone[kk]);
				}
				shade(x0 + 4, y + dy, 0.72);
				shade(x0 + 5, y + dy, 0.86);
			}
			y += len;
			i++;
		}
	}

	function paintPostFence(x0, ya, yb, gapA, gapB) {
		const wood = [rgb('#4a2f1a'), rgb('#7a5132')];
		for (let y = ya; y < yb; y++) {
			if (y >= gapA && y < gapB) {
				continue;
			}
			put(x0, y, wood[1]);
			put(x0 + 3, y, wood[1]);
			if (y % 10 === 0) {
				for (let dx = -1; dx < 5; dx++) {
					put(x0 + dx, y, wood[0]);
				}
				shade(x0 + 5, y + 1, 0.7);
			}
		}
	}

	function disc(cx, cy, r, fn) {
		for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
			for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
				const dx = x - cx;
				const dy = y - cy;
				const d = Math.sqrt(dx * dx + dy * dy);
				if (d <= r) {
					fn(x, y, dx, dy, d);
				}
			}
		}
	}

	function paintTree(cx, cy, r, fruitIdx, seed) {
		// shadow first, down and to the right
		disc(cx + 3, cy + 3, r, (x, y) => shade(x, y, 0.62));
		const lumpy = (dx, dy) => r - hash(Math.round(Math.atan2(dy, dx) * 3), seed, 30) * 1.6;
		disc(cx, cy, r, (x, y, dx, dy, d) => {
			if (d > lumpy(dx, dy)) {
				return;
			}
			const light = (-dx - dy) / (r * 1.4); // lit from the top left
			const n = hash(x, y, seed);
			let k = light > 0.35 ? 4 : light > 0 ? 3 : light > -0.45 ? 2 : 1;
			if (n > 0.85) {
				k = Math.max(1, k - 1);
			}
			if (d > lumpy(dx, dy) - 1) {
				k = 0; // outline
			}
			put(x, y, PAL.leaf[k]);
		});
		if (fruitIdx >= 0) {
			const fruit = PAL.fruit[fruitIdx % PAL.fruit.length];
			for (let i = 0; i < 6; i++) {
				const a = hash(i, seed, 31) * Math.PI * 2;
				const rr = hash(i, seed, 32) * (r - 3);
				put(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), fruit);
			}
		}
	}

	function paintSapling(cx, cy) {
		disc(cx, cy, 6, (x, y, dx, dy, d) => {
			if (d > 4.5) {
				put(x, y, PAL.soil[2]);
			} else {
				put(x, y, PAL.soil[1]);
			}
		});
		put(cx, cy, PAL.leaf[3]);
		put(cx - 1, cy - 1, PAL.leaf[4]);
		put(cx + 1, cy - 1, PAL.leaf[4]);
		put(cx, cy + 1, PAL.leaf[1]);
	}

	function paintPlant(x, y, stage) {
		const g = PAL.green;
		if (stage === 0) {
			put(x, y, g[2]);
			return;
		}
		if (stage === 1) {
			put(x, y, g[1]);
			put(x - 1, y, g[2]);
			put(x + 1, y, g[2]);
			put(x, y - 1, g[3]);
			return;
		}
		// a leafy head: a little cabbage-ish crop
		disc(x, y, stage === 2 ? 1.6 : 2.3, (px2, py2, dx, dy) => {
			put(px2, py2, dx + dy < 0 ? g[3] : g[1]);
		});
		shade(x + 2, y + 2, 0.7);
		if (stage === 3) {
			put(x, y, rgb('#c9d867'));
		}
	}

	function paintBale(cx, cy) {
		const straw = [rgb('#7d5d24'), rgb('#c79a3e'), rgb('#ddb85a'), rgb('#f0d68a')];
		disc(cx + 2, cy + 3, 6, (x, y) => shade(x, y, 0.62));
		disc(cx, cy, 6, (x, y, dx, dy, d) => {
			let k = Math.floor(d * 1.3) % 2 === 0 ? 2 : 1; // the rolled spiral
			if (dx + dy < -4) {
				k = 3;
			}
			if (d > 5.2) {
				k = 0;
			}
			put(x, y, straw[k]);
		});
		put(cx, cy, straw[0]);
	}

	function paintBarn(r) {
		// a red roof seen from above: two pitches either side of a ridge, with shingle courses
		const mid = r.y + Math.floor(r.h / 2);
		for (let y = r.y; y < r.y + r.h; y++) {
			for (let x = r.x; x < r.x + r.w; x++) {
				const top = y < mid;
				let k = top ? 3 : 1;
				if ((y - r.y) % 3 === 0) {
					k -= 1;
				}
				if (x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1) {
					k = 0;
				}
				if (y === mid || y === mid - 1) {
					k = top ? 2 : 0;
				}
				put(x, y, PAL.roof[Math.max(0, k)]);
			}
		}
		// a roof vent and a shadow
		for (let x = r.x + r.w / 2 - 3; x < r.x + r.w / 2 + 3; x++) {
			put(x, mid - 2, PAL.stone[3]);
			put(x, mid - 1, PAL.stone[2]);
			put(x, mid, PAL.stone[1]);
		}
		for (let y = r.y + 2; y < r.y + r.h + 3; y++) {
			for (let x = r.x + r.w; x < r.x + r.w + 3; x++) {
				shade(x, y, 0.65);
			}
		}
		for (let x = r.x + 2; x < r.x + r.w + 3; x++) {
			for (let y = r.y + r.h; y < r.y + r.h + 3; y++) {
				shade(x, y, 0.65);
			}
		}
	}

	function paintHouse(r) {
		const midX = r.x + Math.floor(r.w / 2);
		for (let y = r.y; y < r.y + r.h; y++) {
			for (let x = r.x; x < r.x + r.w; x++) {
				const left = x < midX;
				let k = left ? 3 : 1;
				if ((x - r.x) % 3 === 0) {
					k -= 1;
				}
				if (x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1 || x === midX) {
					k = 0;
				}
				put(x, y, PAL.slate[Math.max(0, k)]);
			}
		}
		// chimney
		for (let y = r.y + 4; y < r.y + 9; y++) {
			for (let x = midX + 4; x < midX + 9; x++) {
				put(x, y, y === r.y + 4 ? rgb('#c47a5a') : rgb('#8f4f37'));
			}
		}
		put(midX + 6, r.y + 6, rgb('#2a1c14'));
		for (let y = r.y + 2; y < r.y + r.h + 3; y++) {
			for (let x = r.x + r.w; x < r.x + r.w + 3; x++) {
				shade(x, y, 0.65);
			}
		}
		for (let x = r.x + 2; x < r.x + r.w + 3; x++) {
			for (let y = r.y + r.h; y < r.y + r.h + 3; y++) {
				shade(x, y, 0.65);
			}
		}
	}

	function paintSilo(cx, cy) {
		disc(cx + 3, cy + 3, 8, (x, y) => shade(x, y, 0.65));
		disc(cx, cy, 8, (x, y, dx, dy, d) => {
			const ring = Math.floor(d) % 3 === 0;
			let k = dx + dy < 0 ? 3 : 2;
			if (ring) {
				k -= 1;
			}
			if (d > 7.2) {
				k = 0;
			}
			put(x, y, PAL.stone[k]);
		});
		put(cx, cy, PAL.stone[3]);
	}

	function paintPond(cx, cy, rx, ry) {
		for (let y = cy - ry - 2; y <= cy + ry + 2; y++) {
			for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
				const e = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
				const wob = hash(Math.floor(x / 3), Math.floor(y / 3), 40) * 0.18;
				if (e < 1 - wob) {
					let k = e < 0.35 ? 0 : e < 0.7 ? 1 : 2;
					if (hash(x, y, 41) > 0.985) {
						k = 3;
					}
					put(x, y, PAL.water[k]);
				} else if (e < 1.18 - wob) {
					put(x, y, PAL.dirt[0]);
				}
			}
		}
		// reeds
		for (let i = 0; i < 10; i++) {
			const a = hash(i, 0, 42) * Math.PI * 2;
			const x = Math.round(cx + Math.cos(a) * (rx + 1));
			const y = Math.round(cy + Math.sin(a) * (ry + 1));
			put(x, y, PAL.leaf[3]);
			put(x, y - 1, PAL.leaf[4]);
		}
	}

	function paintMailbox(x, y) {
		for (let i = 0; i < 4; i++) {
			put(x + 1, y + 2 + i, rgb('#4a2f1a'));
		}
		for (let dx = -1; dx < 4; dx++) {
			for (let dy = 0; dy < 3; dy++) {
				put(x + dx, y + dy, dy === 0 ? rgb('#7f9db5') : rgb('#4f6d86'));
			}
		}
		put(x + 3, y - 1, rgb('#d2402f'));
		put(x + 3, y - 2, rgb('#d2402f'));
		shade(x + 4, y + 3, 0.6);
		shade(x + 2, y + 6, 0.6);
	}

	function paintPath(points, w) {
		for (let i = 0; i < points.length - 1; i++) {
			const [ax, ay] = points[i];
			const [bx, by] = points[i + 1];
			const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
			for (let s = 0; s <= steps; s++) {
				const x = Math.round(ax + ((bx - ax) * s) / steps);
				const y = Math.round(ay + ((by - ay) * s) / steps);
				for (let dy = -w; dy <= w; dy++) {
					for (let dx = -w; dx <= w; dx++) {
						if (dx * dx + dy * dy <= w * w + hash(x + dx, y + dy, 43) * 2) {
							put(x + dx, y + dy, dirtAt(x + dx, y + dy));
						}
					}
				}
			}
		}
	}

	// a few flowers and stones scattered on the grass
	function paintScatter() {
		for (let i = 0; i < 260; i++) {
			const x = Math.floor(hash(i, 1, 50) * W);
			const y = Math.floor(hash(i, 2, 50) * H);
			const i4 = (y * W + x) * 4;
			const isGrass = px[i4 + 1] > px[i4] + 25 && px[i4 + 1] > 110 && px[i4 + 1] < 175;
			if (!isGrass) {
				continue;
			}
			const kind = hash(i, 3, 50);
			if (kind < 0.25) {
				put(x, y, rgb('#f2ecd2'));
			} else if (kind < 0.4) {
				put(x, y, rgb('#e7cf3b'));
			} else if (kind < 0.5) {
				put(x, y, PAL.stone[2]);
				shade(x + 1, y + 1, 0.7);
			} else {
				put(x, y, PAL.grass[4]);
				put(x, y - 1, PAL.grass[3]);
			}
		}
	}

	// ---------- layout of the places, filled in once the content is known ----------
	function parcelRects(n) {
		const cols = 3;
		const rows = Math.ceil(n / cols);
		const w = Math.floor((FIELD.w - TRACK * (cols - 1)) / cols);
		const h = Math.floor((FIELD.h - TRACK * (rows - 1)) / rows);
		const out = [];
		for (let i = 0; i < n; i++) {
			const c = i % cols;
			const r = Math.floor(i / cols);
			out.push({ x: FIELD.x + c * (w + TRACK), y: FIELD.y + r * (h + TRACK), w, h });
		}
		return out;
	}
	function treeSpots(n) {
		const cols = 5;
		const out = [];
		for (let i = 0; i < n; i++) {
			const c = i % cols;
			const r = Math.floor(i / cols);
			const jx = Math.round((hash(i, 0, 60) - 0.5) * 4);
			const jy = Math.round((hash(i, 1, 60) - 0.5) * 4);
			out.push({ x: ORCHARD.x + 13 + c * 26 + (r % 2) * 6 + jx, y: ORCHARD.y + 13 + r * 29 + jy, r: 9 + Math.round(hash(i, 2, 60) * 2) });
		}
		return out;
	}
	function baleSpots(n) {
		const out = [];
		const span = STUBBLE.w - 100;
		for (let i = 0; i < n; i++) {
			out.push({ x: STUBBLE.x + 30 + Math.round((span * (i + 0.5)) / n), y: STUBBLE.y + 12 + Math.round(hash(i, 0, 61) * 4) });
		}
		return out;
	}
	function patchRects(n) {
		const cols = 4;
		const rows = Math.max(1, Math.ceil(n / cols));
		const m = 10;
		const gap = 10;
		const w = Math.floor((PLOW.w - m * 2 - gap * (cols - 1)) / cols);
		const h = Math.floor((PLOW.h - m * 2 - gap * (rows - 1)) / rows);
		const out = [];
		for (let i = 0; i < n; i++) {
			const c = i % cols;
			const r = Math.floor(i / cols);
			out.push({ x: PLOW.x + m + c * (w + gap), y: PLOW.y + m + r * (h + gap), w, h });
		}
		return out;
	}

	const BARN = { x: 16, y: 124, w: 62, h: 40 };
	const HOUSE = { x: 18, y: 188, w: 44, h: 32 };
	const SILO = [86, 140];
	const MAILBOX = [76, 232];

	function paintWorld(content) {
		paintGround();
		paintPath([[60, 166], [60, 186]], 3);
		paintPath([[62, 222], [62, 240], [100, 240], [114, 240]], 3);
		paintPond(52, 300, 30, 20);
		paintScatter();
		paintBand();

		const parcels = parcelRects(content.cases.length);
		content.cases.forEach((c, i) => {
			const r = parcels[i];
			c.rect = r;
			paintParcel(r, c.soon ? PAL.green : PAL.wheat);
			if (c.locked) {
				paintFence(r);
			}
		});

		paintWallV(WALL_V, 0, WALL_H);
		paintWallH(WALL_H, 0, W);
		paintPostFence(FENCE, WALL_H + 8, H, 234, 246);

		const trees = treeSpots(content.side.length + 1);
		content.side.forEach((s, i) => {
			const t = trees[i];
			s.spot = t;
			paintTree(t.x, t.y, t.r, i, 70 + i);
		});
		// the last spot in the orchard is a sapling: the next side project
		const last = trees[content.side.length];
		paintSapling(last.x, last.y);
		content.sapling = { x: last.x, y: last.y, r: 7 };

		const patches = patchRects(content.notes.length);
		content.notes.forEach((n, i) => {
			const r = patches[i];
			n.rect = r;
			// older notes have had longer to grow
			const age = content.notes.length - 1 - i;
			const stage = Math.min(3, Math.floor((age / Math.max(1, content.notes.length - 1)) * 3.99));
			for (let y = r.y + 4; y < r.y + r.h - 2; y += 6) {
				for (let x = r.x + 4; x < r.x + r.w - 2; x += 6) {
					const st = Math.max(0, Math.min(3, stage + (hash(x, y, 80) > 0.8 ? -1 : 0)));
					paintPlant(x, y - (y % 3), st);
				}
			}
		});

		const bales = baleSpots(content.writing.length);
		content.writing.forEach((w, i) => {
			w.spot = bales[i];
			paintBale(bales[i].x, bales[i].y);
		});

		paintBarn(BARN);
		paintHouse(HOUSE);
		paintSilo(SILO[0], SILO[1]);
		paintMailbox(MAILBOX[0], MAILBOX[1]);

		// a few trees along the yard and the far edges, for shelter
		[[96, 330, 9], [30, 352, 8], [548, 104, 0]].forEach(([x, y, r], i) => {
			if (r) {
				paintTree(x, y, r, -1, 90 + i);
			}
		});

		gctx.putImageData(img, 0, 0);
	}

	// ---------- moving things: the combine, the tractor and cloud shadows ----------
	const canvas = document.getElementById('farm-canvas');
	const ctx = canvas.getContext('2d');
	canvas.width = W;
	canvas.height = H;
	ctx.imageSmoothingEnabled = false;

	const stubbleStrip = document.createElement('canvas');
	stubbleStrip.width = BAND.w;
	stubbleStrip.height = BAND.h;
	(function () {
		const s = stubbleStrip.getContext('2d');
		const d = s.createImageData(BAND.w, BAND.h);
		for (let y = 0; y < BAND.h; y++) {
			for (let x = 0; x < BAND.w; x++) {
				const c = stubbleAt(BAND.x + x, BAND.y + y);
				const i = (y * BAND.w + x) * 4;
				d.data[i] = c[0];
				d.data[i + 1] = c[1];
				d.data[i + 2] = c[2];
				d.data[i + 3] = 255;
			}
		}
		s.putImageData(d, 0, 0);
	})();

	function cloud(seed, size) {
		// blocky, soft-edged shadows built at a quarter of the resolution
		const q = Math.ceil(size / 4);
		const c = document.createElement('canvas');
		c.width = q * 2;
		c.height = q;
		const s = c.getContext('2d');
		for (let y = 0; y < q; y++) {
			for (let x = 0; x < q * 2; x++) {
				const dx = (x - q) / q;
				const dy = (y - q / 2) / (q / 2);
				const e = dx * dx + dy * dy + (smooth(x, y, 3, seed) - 0.5) * 0.8;
				if (e < 1) {
					s.fillStyle = 'rgba(25, 35, 10,' + (e < 0.5 ? 0.16 : 0.09) + ')';
					s.fillRect(x, y, 1, 1);
				}
			}
		}
		return { c, w: q * 8, h: q * 4 };
	}
	const clouds = [
		Object.assign(cloud(1, 44), { x: 40, y: 150, v: 2.2 }),
		Object.assign(cloud(2, 34), { x: 320, y: 20, v: 1.6 }),
		Object.assign(cloud(3, 30), { x: 420, y: 250, v: 2.6 })
	];

	function rect(x, y, w, h, color) {
		ctx.fillStyle = color;
		ctx.fillRect(Math.round(x), Math.round(y), w, h);
	}

	function drawCombine(x, y, t) {
		// heading right: the cutting header at the front, a pale body and cab, dust behind
		for (let i = 0; i < 14; i++) {
			const dx = hash(i, Math.floor(t * 8), 100) * 26;
			const dy = (hash(i, Math.floor(t * 8), 101) - 0.5) * 16;
			ctx.fillStyle = 'rgba(226, 205, 150,' + (0.55 - dx / 60) + ')';
			ctx.fillRect(Math.round(x - 14 - dx), Math.round(y + dy), 2, 2);
		}
		rect(x - 16 + 2, y - 6 + 2, 18, 13, 'rgba(0,0,0,0.25)');
		rect(x - 16, y - 6, 18, 13, '#4c5a3a');
		rect(x - 15, y - 5, 16, 11, '#d4dcc0');
		rect(x - 15, y - 5, 16, 2, '#eef2e0');
		rect(x - 12, y - 3, 8, 7, '#b9c4a2'); // grain tank
		rect(x - 11, y - 2, 6, 5, '#c9b06a');
		rect(x - 3, y - 4, 4, 5, '#5b7d8f'); // cab glass
		rect(x - 3, y - 4, 4, 1, '#9ec2d1');
		rect(x - 18, y + 3, 4, 2, '#4c5a3a'); // unloading auger
		rect(x + 2, y - 2, 2, 5, '#4c5a3a');
		rect(x + 3, y - 11, 3, 23, '#3d4d2e'); // header
		rect(x + 4, y - 10, 1, 21, '#8fa070');
		rect(x + 6, y - 11, 1, 23, '#2a3520');
		rect(x - 14, y - 8, 5, 2, '#222');
		rect(x - 14, y + 7, 5, 2, '#222');
		rect(x - 3, y - 8, 4, 2, '#222');
		rect(x - 3, y + 7, 4, 2, '#222');
	}

	function drawTractor(x, y, load) {
		// a green tractor heading right, pulling a red grain trailer
		rect(x - 34 + 2, y - 6 + 2, 22, 13, 'rgba(0,0,0,0.25)');
		rect(x - 34, y - 6, 22, 13, '#6e2416');
		rect(x - 33, y - 5, 20, 11, '#b8452f');
		rect(x - 31, y - 3, 16, 7, '#4e5a5a');
		const fill = Math.round(14 * load);
		if (fill > 0) {
			rect(x - 30 + Math.round((14 - fill) / 2), y - 2, fill, 5, '#e2c27a');
			rect(x - 29 + Math.round((14 - fill) / 2), y - 1, Math.max(0, fill - 2), 2, '#efd79a');
		}
		rect(x - 12, y, 3, 1, '#2a2a2a'); // hitch
		rect(x - 9 + 2, y - 5 + 2, 15, 11, 'rgba(0,0,0,0.25)');
		rect(x - 10, y - 7, 6, 3, '#1e1e1e'); // rear wheels
		rect(x - 10, y + 5, 6, 3, '#1e1e1e');
		rect(x + 2, y - 6, 4, 2, '#1e1e1e'); // front wheels
		rect(x + 2, y + 5, 4, 2, '#1e1e1e');
		rect(x - 9, y - 4, 15, 9, '#1f6b2a');
		rect(x - 8, y - 3, 13, 7, '#2f8a3a');
		rect(x - 8, y - 3, 6, 7, '#3fa04a'); // cab roof
		rect(x - 7, y - 2, 4, 2, '#5cbb64');
		rect(x + 3, y - 1, 2, 3, '#e3d35c'); // lights
	}

	const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	let hx = BAND.x + BAND.w * 0.42; // how far the combine has cut
	let last = 0;
	let acc = 0;

	function frame(now) {
		const t = now / 1000;
		const dt = last ? Math.min(0.1, t - last) : 0;
		last = t;
		if (!reduced) {
			hx += dt * 7;
			if (hx > W + 50) {
				hx = BAND.x - 30; // next pass: the strip has grown back
			}
			clouds.forEach((c) => {
				c.x += c.v * dt;
				if (c.x > W + 10) {
					c.x = -c.w - 10;
				}
			});
		}
		// draw at a steady, slightly steppy frame rate, which suits the pixels
		acc += dt;
		if (acc < 1 / 15 && dt) {
			return requestAnimationFrame(frame);
		}
		acc = 0;

		ctx.drawImage(ground, 0, 0);
		const cut = Math.max(0, Math.min(BAND.w, Math.round(hx - BAND.x)));
		if (cut > 0) {
			ctx.drawImage(stubbleStrip, 0, 0, cut, BAND.h, BAND.x, BAND.y, cut, BAND.h);
		}
		ctx.save();
		ctx.beginPath();
		ctx.rect(FENCE + 6, STUBBLE.y - 4, W, STUBBLE.h + 10);
		ctx.clip();
		const progress = Math.max(0, Math.min(1, (hx - BAND.x) / BAND.w));
		drawTractor(Math.round(hx + 4), STUBBLE.y + 30, progress);
		drawCombine(Math.round(hx - 4), BAND.y + 6, reduced ? 0 : t);
		ctx.restore();

		clouds.forEach((c) => {
			ctx.drawImage(c.c, Math.round(c.x), Math.round(c.y), c.w, c.h);
		});

		if (!reduced) {
			requestAnimationFrame(frame);
		}
		return null;
	}

	// ---------- content: read from the homepage's list ----------
	const FALLBACK_NOTES = [
		{ slug: '2026-11-09-drift-desktop', label: 'drift desktop', project: 'drift', date: '2026-11-09', text: 'drift is a desktop app now. I pick the projects I care about once, they sit down the side, and clicking one opens its colours, type and screens in a quiet dark window.', image: 'img/notes/2026-11-09-drift-desktop.webp', alt: 'drift desktop app showing the projects sidebar and a Foundations page' },
		{ slug: '2026-11-04-arborist', label: 'arborist', project: 'arborist', date: '2026-11-04', text: 'I made a little menu bar app for my Mac called arborist. It shows all my git worktrees as leaves, grouped by project, and lets me clear away the finished ones.', image: 'img/notes/2026-11-04-arborist.webp', alt: "arborist's menu bar panel showing git worktrees as leaves grouped by project" },
		{ slug: '2026-11-02-drift-pages', label: 'drift Pages', project: 'drift', date: '2026-11-02', text: "drift's library now has a Pages section that shows what a site actually looks like. If there are no captures yet, it goes and takes them.", image: 'img/notes/2026-11-02-drift-pages.webp', alt: "drift's library open on the Pages section" },
		{ slug: '2026-11-01-farm-paused', label: 'Lantern 3D', project: 'farm', date: '2026-11-01', text: 'Where my farm game got to: a wizard heads out from a forest camp with a lantern and a little oil, collects what he finds and tries to get home before the light runs out.', image: 'img/notes/2026-11-01-farm-paused.webp', alt: 'The wizard walking a lantern-lit 3D forest at night' },
		{ slug: '2026-10-27-wizard-lantern', label: 'Wizard lantern', project: 'farm', date: '2026-10-27', text: 'The wizard carries a lantern now. It starts wide and pale gold at dawn, shrinks to a small amber circle by dusk, and camp fills it back up.', image: 'img/notes/2026-10-27-wizard-lantern.webp', alt: 'The wizard at dawn on a dark hex map, lit by a circle of lantern light' },
		{ slug: '2026-10-27-station-cards', label: 'Station cards', project: 'josephs.space', date: '2026-10-27', text: 'Every station on my homepage map now grows into its own card when you click it, and folds back into the station when you close it.', image: 'img/notes/2026-10-27-station-cards.webp', alt: "The homepage map with the hub's card open" },
		{ slug: '2026-10-27-rental-ledger', label: 'Rental ledger', project: 'property-management', date: '2026-10-27', text: 'My little rental app has gone a bit ledger. Ruled rows, a tenancy timeline, a calendar for the dates that matter, and overview rows you can just click and edit.', image: 'img/notes/2026-10-27-rental-ledger.webp', alt: "The rental app's overview page, with ruled ledger rows" },
		{ slug: '2026-10-27-drift-empty-repo', label: 'Empty repo', project: 'drift', date: '2026-10-27', text: "Drift 1.2.0 can now draw a repo's design system page with no setup at all. Point it at an empty repo and it says 'Nothing drifts. 0 open', which is honestly the dream.", image: 'img/notes/2026-10-27-drift-empty-repo.webp', alt: "Drift's design system page for an empty repo" }
	];
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	function when(iso) {
		const [y, m, d] = iso.split('-').map(Number);
		return MONTHS[m - 1] + ' ' + d + ', ' + y;
	}

	function readList(doc) {
		const text = (el, sel) => {
			const n = el.querySelector(sel);
			return n ? n.textContent.trim() : '';
		};
		const entries = (line) => [...doc.querySelectorAll('[data-line="' + line + '"] li')].map((li) => {
			const a = li.querySelector('a');
			return {
				id: li.dataset.station || '',
				title: a ? a.textContent.trim() : text(li, '.ml-title'),
				short: li.dataset.label || (a ? a.textContent.trim() : text(li, '.ml-title')),
				kicker: li.dataset.kicker || '',
				meta: text(li, '.ml-meta'),
				href: a ? a.getAttribute('href') : '',
				external: a ? a.target === '_blank' : false,
				cta: a ? a.dataset.cta || 'Open' : '',
				preview: li.dataset.preview ? li.dataset.preview + '-560.webp' : '',
				alt: li.dataset.previewAlt || '',
				soon: li.hasAttribute('data-soon')
			};
		});
		const cases = entries('case');
		cases.forEach((c) => { c.locked = /password/i.test(c.kicker); });
		const writing = entries('write');
		const bio = doc.querySelector('.bio-copy');
		const links = [...doc.querySelectorAll('.metro-dock .home-footer a')].map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim(), download: a.hasAttribute('download'), external: a.target === '_blank' }));
		return { cases, side: entries('side'), writing, bio: bio ? bio.innerHTML : '', links };
	}

	// where the content and links come from: this site by default; a copy of the page elsewhere can point both somewhere else
	const SOURCE = document.body.dataset.source || 'index.html';
	const SITE = document.body.dataset.site || '';
	function link(href) {
		return SITE && href && !/^[a-z]+:/i.test(href) ? new URL(href, SITE).href : href;
	}

	function loadContent() {
		return fetch(SOURCE, { cache: 'no-cache' })
			.then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
			.then((html) => readList(new DOMParser().parseFromString(html, 'text/html')));
	}
	function loadNotes() {
		const feed = window.siteNotes ? window.siteNotes.ready : Promise.resolve([]);
		return feed.then((list) => {
			const notes = list.length ? list.map((n) => ({ slug: n.slug, label: n.label || n.title || n.project, project: n.project, date: n.date, text: n.text, image: n.image, alt: n.alt })) : FALLBACK_NOTES;
			return notes.slice(0, 8);
		});
	}

	// ---------- the places you can click ----------
	const layer = document.getElementById('farm-layer');
	const world = document.getElementById('farm-world');
	const viewport = document.getElementById('farm-viewport');
	const card = document.getElementById('farm-card');
	const cardBody = card.querySelector('.farm-card-body');
	let scale = 3;
	const hots = [];

	function place(el, x, y, w, h) {
		hots.push({ el, x, y, w, h });
		layer.append(el);
	}
	function hot(label, tag, cls, open) {
		const b = document.createElement('button');
		b.type = 'button';
		b.className = 'farm-hot' + (cls ? ' ' + cls : '');
		b.setAttribute('aria-label', label);
		b.setAttribute('aria-haspopup', 'dialog');
		if (tag) {
			const t = document.createElement('span');
			t.className = 'farm-tag';
			t.innerHTML = tag;
			b.append(t);
		}
		b.addEventListener('click', (e) => {
			if (dragged) {
				e.preventDefault();
				return;
			}
			openCard(b, open);
		});
		return b;
	}
	function sign(text, x, y) {
		const s = document.createElement('div');
		s.className = 'farm-sign';
		const span = document.createElement('span');
		span.textContent = text;
		s.append(span);
		place(s, x, y, 0, 0);
	}
	function esc(s) {
		const d = document.createElement('div');
		d.textContent = s;
		return d.innerHTML;
	}

	function buildPlaces(content) {
		content.cases.forEach((c) => {
			const r = c.rect;
			const tag = esc(c.short) + (c.soon ? '<small>Still growing</small>' : c.locked ? '<small>Gated</small>' : c.kicker ? '<small>' + esc(c.kicker) + '</small>' : '');
			const b = hot(c.title + ', case study' + (c.kicker ? ', ' + c.kicker : ''), tag, '', () => entryCard('A field · case study', c));
			b.querySelector('.farm-tag').classList.add('farm-tag--field');
			place(b, r.x, r.y, r.w, r.h);
		});
		content.side.forEach((s) => {
			const t = s.spot;
			place(hot(s.title + ', side project', esc(s.title), 'farm-hot--round', () => entryCard('A tree in the orchard · side project', s)), t.x - t.r, t.y - t.r, t.r * 2, t.r * 2);
		});
		const sp = content.sapling;
		place(hot('Next project, a sapling', 'Next project', 'farm-hot--round', () => entryCard('A sapling', { title: 'Next project', meta: 'Something is always being planted. Check back next season.' })), sp.x - sp.r, sp.y - sp.r, sp.r * 2, sp.r * 2);
		content.writing.forEach((w) => {
			const t = w.spot;
			place(hot(w.title + ', writing', esc(w.short.length > 34 ? w.short.slice(0, 32) + '…' : w.short), 'farm-hot--round', () => entryCard('A hay bale · writing', w)), t.x - 8, t.y - 8, 16, 16);
		});
		content.notes.forEach((n) => {
			const r = n.rect;
			place(hot(n.label + ', note from ' + when(n.date), esc(n.label), '', () => noteCard(n)), r.x, r.y, r.w, r.h);
		});
		place(hot('About Joseph Korol, the barn', 'The barn · about', '', () => bioCard(content)), BARN.x, BARN.y, BARN.w, BARN.h);
		const email = content.links.find((l) => /^mailto:/.test(l.href));
		if (email) {
			const m = hot('Email, the mailbox', 'Mailbox · email', '', () => linksCard(content, 'The mailbox', 'Send a letter. Or an email.'));
			place(m, MAILBOX[0] - 4, MAILBOX[1] - 5, 12, 14);
		}

		sign('Side projects', ORCHARD.x + ORCHARD.w / 2, ORCHARD.y + ORCHARD.h + 4);
		sign('Notes', PLOW.x + PLOW.w / 2, PLOW.y + PLOW.h + 6);
		sign('Writing', STUBBLE.x + STUBBLE.w - 28, STUBBLE.y + 10);
		layout();
	}

	// ---------- the card ----------
	let openBtn = null;
	function openCard(btn, fill) {
		if (openBtn) {
			openBtn.classList.remove('is-open');
		}
		openBtn = btn;
		btn.classList.add('is-open');
		cardBody.textContent = '';
		fill();
		card.hidden = false;
		card.style.animation = 'none';
		void card.offsetWidth;
		card.style.animation = '';
	}
	function closeCard() {
		card.hidden = true;
		if (openBtn) {
			openBtn.classList.remove('is-open');
			openBtn.focus({ preventScroll: true });
			openBtn = null;
		}
	}
	card.querySelector('.farm-card-close').addEventListener('click', closeCard);
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && !card.hidden) {
			closeCard();
		}
	});

	function add(tag, cls, text) {
		const el = document.createElement(tag);
		if (cls) {
			el.className = cls;
		}
		if (text) {
			el.textContent = text;
		}
		cardBody.append(el);
		return el;
	}
	function header(where, title) {
		add('p', 'fc-where', where);
		const h = add('h2', 'fc-title', title);
		h.id = 'farm-card-title';
	}
	function entryCard(where, e) {
		header(where, e.title);
		if (e.kicker) {
			add('p', 'fc-kicker', e.kicker);
		}
		if (e.preview) {
			const im = add('img', 'fc-img');
			im.src = e.preview;
			im.alt = e.alt;
			im.width = 560;
			im.height = 350;
		}
		if (e.meta) {
			add('p', 'fc-meta', e.meta);
		}
		if (e.soon) {
			add('span', 'fc-soon', 'Coming soon');
		} else if (e.href) {
			const a = add('a', 'fc-cta', e.cta + ' →');
			a.href = link(e.href);
			if (e.external || SITE) {
				a.target = '_blank';
				a.rel = 'noopener noreferrer';
			}
		}
	}
	function noteCard(n) {
		header('Seedlings · note', n.label);
		add('p', 'fc-kicker', when(n.date) + (n.project ? ' · ' + n.project : ''));
		if (n.image) {
			const im = add('img', 'fc-img');
			im.src = n.image;
			im.alt = n.alt || '';
		}
		add('p', 'fc-meta', n.text);
		const a = add('a', 'fc-cta', 'All notes →');
		a.href = link('notes/#' + n.slug);
	}
	function bioCard(content) {
		header('The barn · about', 'Joseph Korol');
		add('p', 'fc-kicker', 'Product Designer');
		const bio = add('div', 'fc-bio');
		bio.innerHTML = content.bio; // from index.html in this repo
		bio.querySelectorAll('a[href]').forEach((a) => { a.href = link(a.getAttribute('href')); });
		linkRow(content);
	}
	function linksCard(content, title, line) {
		header('Contact', title);
		add('p', 'fc-meta', line);
		linkRow(content);
	}
	function linkRow(content) {
		const row = add('div', 'fc-links');
		content.links.forEach((l) => {
			const a = document.createElement('a');
			a.href = link(l.href);
			a.textContent = l.text;
			if (l.download) {
				a.setAttribute('download', '');
			}
			if (l.external || (SITE && !/^mailto:/.test(l.href))) {
				a.target = '_blank';
				a.rel = 'noopener noreferrer';
			}
			row.append(a);
		});
	}

	// ---------- scale and pan ----------
	let panX = 0;
	let panY = 0;
	function fitScale() {
		const s = Math.min(window.innerWidth / W, window.innerHeight / H);
		return Math.max(2, Math.round(s));
	}
	function clampPan() {
		const ww = W * scale;
		const wh = H * scale;
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		panX = ww <= vw ? (vw - ww) / 2 : Math.min(0, Math.max(vw - ww, panX));
		panY = wh <= vh ? (vh - wh) / 2 : Math.min(0, Math.max(vh - wh, panY));
		world.style.transform = 'translate(' + Math.round(panX) + 'px,' + Math.round(panY) + 'px)';
		if (typeof backdrop === 'function' && tileUrl) {
			backdrop();
		}
	}
	function layout() {
		const prev = scale;
		scale = fitScale();
		canvas.style.width = W * scale + 'px';
		canvas.style.height = H * scale + 'px';
		hots.forEach((h) => {
			h.el.style.left = h.x * scale + 'px';
			h.el.style.top = h.y * scale + 'px';
			if (h.w) {
				h.el.style.width = h.w * scale + 'px';
				h.el.style.height = h.h * scale + 'px';
			}
		});
		if (prev !== scale) {
			// keep the middle of the view where it was
			const cx = (window.innerWidth / 2 - panX) / prev;
			const cy = (window.innerHeight / 2 - panY) / prev;
			panX = window.innerWidth / 2 - cx * scale;
			panY = window.innerHeight / 2 - cy * scale;
		}
		clampPan();
	}

	let dragging = false;
	let dragged = false;
	let sx = 0;
	let sy = 0;
	let spx = 0;
	let spy = 0;
	viewport.addEventListener('pointerdown', (e) => {
		if (e.button !== 0) {
			return;
		}
		dragging = true;
		dragged = false;
		sx = e.clientX;
		sy = e.clientY;
		spx = panX;
		spy = panY;
	});
	window.addEventListener('pointermove', (e) => {
		if (!dragging) {
			return;
		}
		const dx = e.clientX - sx;
		const dy = e.clientY - sy;
		if (!dragged && Math.hypot(dx, dy) > 5) {
			dragged = true;
			viewport.classList.add('is-dragging');
		}
		if (dragged) {
			panX = spx + dx;
			panY = spy + dy;
			clampPan();
		}
	});
	window.addEventListener('pointerup', () => {
		dragging = false;
		viewport.classList.remove('is-dragging');
		setTimeout(() => { dragged = false; }, 0);
	});
	// keep a focused place in view when tabbing through
	layer.addEventListener('focusin', (e) => {
		const h = hots.find((x) => x.el === e.target);
		if (!h) {
			return;
		}
		const x = h.x * scale + panX;
		const y = h.y * scale + panY;
		const m = 80;
		if (x < m || x > window.innerWidth - m || y < m || y > window.innerHeight - m) {
			panX = window.innerWidth / 2 - (h.x + h.w / 2) * scale;
			panY = window.innerHeight / 2 - (h.y + h.h / 2) * scale;
			clampPan();
		}
	});
	window.addEventListener('resize', layout);

	// the grass carries on past the edges of the farm
	const tile = document.createElement('canvas');
	tile.width = 56;
	tile.height = 56;
	(function () {
		const t = tile.getContext('2d');
		for (let y = 0; y < 56; y++) {
			for (let x = 0; x < 56; x++) {
				const n = hash(x, y, 2);
				const k = n > 0.93 ? 3 : n < 0.05 ? 4 : (x + y * 3) % 7 === 0 ? 2 : 1;
				t.fillStyle = C.grass[k];
				t.fillRect(x, y, 1, 1);
			}
		}
	})();
	const tileUrl = tile.toDataURL();
	function backdrop() {
		viewport.style.backgroundImage = 'url(' + tileUrl + ')';
		viewport.style.backgroundSize = 56 * scale + 'px';
		viewport.style.backgroundPosition = Math.round(panX) + 'px ' + Math.round(panY) + 'px';
	}

	// ---------- go ----------
	layout();
	Promise.all([loadContent(), loadNotes()])
		.then(([content, notes]) => {
			content.notes = notes;
			paintWorld(content);
			buildPlaces(content);
			requestAnimationFrame(frame);
		})
		.catch(() => {
			paintWorld({ cases: [], side: [], writing: [], notes: [], links: [] });
			requestAnimationFrame(frame);
		});
})();
