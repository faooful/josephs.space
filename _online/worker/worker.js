// Says whether Joe is online, and nothing else.
//   GET /   anyone: {"online": true} or {"online": false}
//   POST /  Joe's Mac only (Authorization: Bearer <ONLINE_KEY>), with the body "online" or "offline"
// "online" lasts three minutes unless the Mac repeats it, so a Mac that sleeps, shuts down or loses its connection
// goes offline by itself. Only the time it runs out is stored: no history, and that time is never sent out.
import { DurableObject } from 'cloudflare:workers';

const LASTS_MS = 3 * 60 * 1000;

export class Presence extends DurableObject {
	async isOnline() {
		return Date.now() < ((await this.ctx.storage.get('until')) ?? 0);
	}

	async set(online) {
		await this.ctx.storage.put('until', online ? Date.now() + LASTS_MS : 0);
	}
}

// compares hashes, so the time it takes says nothing about the key
async function hasKey(request, key) {
	if (!key) {
		return false;
	}
	const hash = (text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	const [sent, wanted] = await Promise.all([hash(request.headers.get('Authorization') ?? ''), hash('Bearer ' + key)]);
	return crypto.subtle.timingSafeEqual(sent, wanted);
}

export default {
	async fetch(request, env) {
		if (new URL(request.url).pathname !== '/') {
			return new Response('Not found', { status: 404 });
		}
		const presence = env.PRESENCE.get(env.PRESENCE.idFromName('joe'));

		if (request.method === 'GET') {
			return Response.json({ online: await presence.isOnline() }, {
				headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' },
			});
		}

		if (request.method === 'POST') {
			if (!(await hasKey(request, env.ONLINE_KEY))) {
				return new Response('Not allowed', { status: 401 });
			}
			const status = (await request.text()).trim();
			if (status !== 'online' && status !== 'offline') {
				return new Response('Send "online" or "offline"', { status: 400 });
			}
			await presence.set(status === 'online');
			return new Response(null, { status: 204 });
		}

		return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, POST' } });
	},
};
