// Passes each request to the backend and adds what Vercel needs around it.
import http, { IncomingMessage, ServerResponse } from 'http';
import { del, get } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { canOpen } from './access';
import { keepAlive } from './background';
import { blobEnabled, openUpload, saveUpload } from './files';
import { forgetSignIn, readToken, rememberSignIn, userFromCookie } from './session';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

const MAX_UPLOAD = 60 * 1024 * 1024;
const LARGE = 4 * 1024 * 1024;

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const parts: Buffer[] = [];
  for await (const part of req) parts.push(part as Buffer);
  return Buffer.concat(parts);
}

function sendText(res: ServerResponse, status: number, text: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(text);
}

// Shown in the browser, everything else is downloaded
const VIEWABLE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

// Sends a stored file to someone who is allowed to see it
async function sendUpload(req: IncomingMessage, res: ServerResponse, route: string): Promise<void> {
  const user = readToken(req.headers.authorization) || userFromCookie(req.headers.cookie);
  if (!user) return sendText(res, 401, 'سجّل دخولك في ممكن أولًا عشان تفتح الملف');
  try {
    const pathname = decodeURIComponent(route.slice(1));
    if (!(await canOpen(pathname, user.memberId))) return sendText(res, 403, 'ما عندك صلاحية لفتح هذا الملف');
    const stored = await openUpload(pathname);
    if (!stored) return sendText(res, 404, 'الملف غير موجود');

    const type = stored.blob.contentType || 'application/octet-stream';
    const picture = /^\/uploads\/(avatars|banners)\//.test(route);
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', VIEWABLE.includes(type) ? 'inline' : 'attachment');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', picture ? 'private, max-age=3600' : 'private, no-store');
    await pipeline(Readable.fromWeb(stored.stream as any), res);
  } catch (err) {
    console.error('open upload:', err);
    if (res.headersSent) res.destroy();
    else sendText(res, 500, 'تعذّر فتح الملف');
  }
}

// Gives the browser permission to upload one large request body
async function uploadToken(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const result = await handleUpload({
      body: JSON.parse((await readBody(req)).toString()),
      request: req,
      onBeforeGenerateToken: async (pathname, payload) => {
        if (!readToken(payload) || !pathname.startsWith('tmp/')) throw new Error('unauthorized');
        return { maximumSizeInBytes: MAX_UPLOAD, addRandomSuffix: true };
      },
    });
    sendJson(res, 200, result);
  } catch (err) {
    console.error('upload token:', err);
    sendJson(res, 400, { error: 'تعذّر رفع الملف' });
  }
}

// Rebuilds a request whose body the browser sent through Blob
async function restoreLargeBody(req: IncomingMessage): Promise<IncomingMessage> {
  const { pathname } = JSON.parse((await readBody(req)).toString());
  if (typeof pathname !== 'string' || !pathname.startsWith('tmp/')) throw new Error('bad path');
  const stored = await get(pathname, { access: 'private' });
  if (!stored?.stream) throw new Error('missing body');
  const body = Buffer.from(await new Response(stored.stream).arrayBuffer());
  await del(pathname);

  const full = new http.IncomingMessage(req.socket);
  full.method = req.method;
  full.url = req.url;
  full.headers = {
    ...req.headers,
    'content-type': String(req.headers['x-body-type']),
    'content-length': String(body.length),
  };
  full.complete = true;
  full.push(body);
  full.push(null);
  return full;
}

// The organizer's notifications page has no style for "submission" and
// crashes on it, so it is shown as a general notification
function knownTypes(body: any): void {
  for (const item of body?.items || []) {
    if (item.type === 'submission') item.type = 'system';
  }
}

// Stores the uploaded file before the backend answers
function wrapResponse(req: IncomingMessage, res: ServerResponse): void {
  const route = (req.url || '').split('?')[0];
  function json(body: unknown) {
    rememberSignIn(res, (body as { token?: unknown } | null)?.token);
    if (route === '/organizers/notifications') knownTypes(body);
    const file = (req as any).file;
    const finish = () => {
      const text = JSON.stringify(body);
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      // Large answers are streamed, Vercel limits single ones to 4.5 MB
      for (let i = 0; text.length > LARGE && i < text.length; i += LARGE) {
        res.write(text.slice(i, i + LARGE));
      }
      res.end(text.length > LARGE ? undefined : text);
    };
    if (file && res.statusCode < 400) {
      saveUpload(file).then(finish, (err) => {
        console.error('save upload:', err);
        sendJson(res, 502, { error: 'تعذّر حفظ الملف، حاول مرة ثانية' });
      });
    } else {
      finish();
    }
    return res;
  }
  (res as any).json = json;
}

export function createHandler(app: Handler): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    keepAlive(res);
    req.url = (req.url || '/').replace(/^\/api(?=\/|\?|$)/, '') || '/';
    if (!req.url.startsWith('/')) req.url = '/' + req.url;
    const route = req.url.split('?')[0];

    if (route === '/_deploy/upload' && req.method === 'POST') return uploadToken(req, res);
    if (route === '/_deploy/sign-out') {
      forgetSignIn(res);
      return sendJson(res, 200, { ok: true });
    }

    if (route.startsWith('/uploads/') && blobEnabled()) {
      return sendUpload(req, res, route);
    }

    if (req.headers['x-large-body']) {
      if (!readToken(req.headers.authorization)) return sendJson(res, 401, { error: 'unauthenticated' });
      try {
        req = await restoreLargeBody(req);
      } catch (err) {
        console.error('large body:', err);
        return sendJson(res, 400, { error: 'تعذّر رفع الملف' });
      }
    }

    rememberSignIn(res, req.headers.authorization);
    wrapResponse(req, res);
    app(req, res);
  };
}
