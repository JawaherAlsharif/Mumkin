// Passes each request to the backend and adds what Vercel needs around it.
import http, { IncomingMessage, ServerResponse } from 'http';
import { del, get } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { verifyJwt } from '../backend/src/lib/jwt';
import { keepAlive } from './background';
import { blobEnabled, saveUpload, uploadUrl } from './files';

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

function isSignedIn(header: string | undefined | null): boolean {
  try {
    verifyJwt(String(header || '').replace(/^Bearer /, ''));
    return true;
  } catch {
    return false;
  }
}

// Gives the browser permission to upload one large request body
async function uploadToken(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const result = await handleUpload({
      body: JSON.parse((await readBody(req)).toString()),
      request: req,
      onBeforeGenerateToken: async (pathname, payload) => {
        if (!isSignedIn(payload) || !pathname.startsWith('tmp/')) throw new Error('unauthorized');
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
  const stored = await get(pathname, { access: 'public' });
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

// Stores the uploaded file before the backend answers
function wrapResponse(req: IncomingMessage, res: ServerResponse): void {
  function json(body: unknown) {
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

    if (route.startsWith('/uploads/') && blobEnabled()) {
      const url = await uploadUrl(decodeURIComponent(route.slice(1)));
      if (!url) return sendJson(res, 404, { error: 'not found' });
      res.statusCode = 302;
      res.setHeader('Location', url);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end();
      return;
    }

    if (req.headers['x-large-body']) {
      if (!isSignedIn(req.headers.authorization)) return sendJson(res, 401, { error: 'unauthenticated' });
      try {
        req = await restoreLargeBody(req);
      } catch (err) {
        console.error('large body:', err);
        return sendJson(res, 400, { error: 'تعذّر رفع الملف' });
      }
    }

    wrapResponse(req, res);
    app(req, res);
  };
}
