import { onRequestPost } from './functions/api/ai.js';
import { world } from './functions/api/world.js';

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === 'POST' && pathname === '/api/ai') return onRequestPost({ request, env });
    if (request.method === 'POST' && pathname === '/api/world') return world({ request, env });
    return env.ASSETS.fetch(request);
  }
};
