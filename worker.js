import { onRequestPost } from './functions/api/ai.js';

export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/ai' && request.method === 'POST') {
      return onRequestPost({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
