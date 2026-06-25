/**
 * Genban Email Relay Worker (Multi-tenant, dual-backend)
 * 
 * Primary: Cloudflare Email Sending (env.EMAIL.send)
 * Fallback: MailChannels API (HTTP-based, no SMTP needed)
 */

interface EmailRequest {
  to: string;
  subject: string;
  body: string;
  market?: 'europe' | 'us' | 'me' | 'sea';
  fromName?: string;
  fromEmail?: string;
}

interface QueuedEmail extends EmailRequest {
  id: string;
  createdAt: string;
}

async function sendViaMailChannels(data: EmailRequest, env: Env): Promise<{ messageId: string }> {
  const fromEmail = data.fromEmail || 'sales@cabletiesmfg.com';
  const fromName = data.fromName || 'Cable Ties MFG';
  
  const resp = await fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: data.to }] }],
      from: { email: fromEmail, name: fromName },
      subject: data.subject,
      content: [{ type: 'text/plain', value: data.body }],
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`MailChannels: ${resp.status} ${errText}`);
  }
  return { messageId: `mc-${crypto.randomUUID()}` };
}

async function sendEmail(data: EmailRequest, env: Env): Promise<{ messageId: string }> {
  const fromEmail = data.fromEmail || 'sales@cabletiesmfg.com';
  const fromName = data.fromName || 'Cable Ties MFG';

  // Try Cloudflare Email Sending first
  try {
    const response = await env.EMAIL.send({
      to: data.to,
      from: { email: fromEmail, name: fromName },
      subject: data.subject,
      text: data.body,
    });
    return response;
  } catch (e: any) {
    console.log(`CF Email failed, trying MailChannels: ${e.message}`);
    return sendViaMailChannels(data, env);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const auth = request.headers.get('Authorization');

    if (auth !== `Bearer ${env.AUTH_TOKEN}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    if (url.pathname === '/' && request.method === 'POST') {
      return handleSendNow(request, env);
    }
    if (url.pathname === '/queue' && request.method === 'POST') {
      return handleQueueAdd(request, env);
    }
    if (url.pathname === '/queue' && request.method === 'GET') {
      return handleQueueList(env);
    }
    if (url.pathname === '/queue' && request.method === 'DELETE') {
      return handleQueueClear(env);
    }

    return new Response('Not found', { status: 404 });
  },

  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    const hour = new Date(event.scheduledTime).getUTCHours();
    const marketMap: Record<number, string> = {
      5: 'me', 7: 'europe', 13: 'us', 1: 'sea',
    };
    const market = marketMap[hour] || 'any';

    const list = await env.EMAIL_QUEUE.list({ prefix: 'email:' });
    const toSend: { key: string; email: QueuedEmail }[] = [];

    for (const key of list.keys) {
      const raw = await env.EMAIL_QUEUE.get(key.name);
      if (!raw) continue;
      const email: QueuedEmail = JSON.parse(raw);
      if (!email.market || email.market === market || market === 'any') {
        toSend.push({ key: key.name, email });
      }
    }

    let sent = 0, failed = 0;
    for (const item of toSend) {
      try {
        await sendEmail(item.email, env);
        await env.EMAIL_QUEUE.delete(item.key);
        sent++;
      } catch (e: any) {
        console.error(`Failed ${item.email.to}: ${e.message}`);
        failed++;
      }
    }
    console.log(`[${event.cron}] ${market}: sent=${sent} failed=${failed}`);
  },
};

async function handleSendNow(request: Request, env: Env): Promise<Response> {
  try {
    const data: EmailRequest = await request.json();
    const response = await sendEmail(data, env);
    return Response.json({ success: true, id: response.messageId });
  } catch (e: any) {
    return Response.json({ success: false, error: e.message }, { status: 500 });
  }
}

async function handleQueueAdd(request: Request, env: Env): Promise<Response> {
  try {
    const data: EmailRequest = await request.json();
    const id = crypto.randomUUID();
    const key = `email:${Date.now()}:${id}`;
    const email: QueuedEmail = { ...data, id, createdAt: new Date().toISOString() };
    await env.EMAIL_QUEUE.put(key, JSON.stringify(email));

    const sendTimeMap: Record<string, string> = {
      me: 'Next 05:00 UTC (Beijing 13:00 / Middle East 09:00)',
      europe: 'Next 07:00 UTC (Beijing 15:00 / Europe 09:00)',
      us: 'Next 13:00 UTC (Beijing 21:00 / US East 09:00)',
      sea: 'Next 01:00 UTC (Beijing 09:00 / SE Asia 09:00)',
    };
    return Response.json({
      success: true, id,
      market: data.market || 'any',
      sendTime: sendTimeMap[data.market || ''] || 'Next cron trigger',
    });
  } catch (e: any) {
    return Response.json({ success: false, error: e.message }, { status: 500 });
  }
}

async function handleQueueList(env: Env): Promise<Response> {
  const list = await env.EMAIL_QUEUE.list({ prefix: 'email:' });
  const emails: QueuedEmail[] = [];
  for (const key of list.keys) {
    const raw = await env.EMAIL_QUEUE.get(key.name);
    if (raw) emails.push(JSON.parse(raw));
  }
  return Response.json({ count: emails.length, emails });
}

async function handleQueueClear(env: Env): Promise<Response> {
  const list = await env.EMAIL_QUEUE.list({ prefix: 'email:' });
  let deleted = 0;
  for (const key of list.keys) { await env.EMAIL_QUEUE.delete(key.name); deleted++; }
  return Response.json({ success: true, deleted });
}

interface Env {
  EMAIL: {
    send: (params: {
      to: string | string[];
      from: { email: string; name: string };
      subject: string;
      text?: string;
      html?: string;
    }) => Promise<{ messageId: string }>;
  };
  EMAIL_QUEUE: {
    put: (key: string, value: string) => Promise<void>;
    get: (key: string) => Promise<string | null>;
    delete: (key: string) => Promise<void>;
    list: (options?: { prefix?: string }) => Promise<{ keys: { name: string }[] }>;
  };
  AUTH_TOKEN: string;
}
