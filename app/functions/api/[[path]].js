export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const API_WORKER = 'https://genban-api.goboll2009.workers.dev';
  const targetUrl = API_WORKER + url.pathname + url.search;
  
  const init = {
    method: request.method,
    headers: request.headers,
    redirect: 'manual', // Pass through redirects (e.g. OAuth) without following
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }
  
  try {
    const response = await fetch(targetUrl, init);
    const newHeaders = new Headers(response.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');
    newHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    newHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Accept-Language');
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers: newHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: { code: 'PROXY_ERROR', message: 'API unavailable' } }), {
      status: 502,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  }
}
