// Browser side. Vercel accepts requests up to 4.5 MB, so bigger ones
// go to Blob first and the API picks them up from there.
import './sign-out';
import { cleanEmails } from './clean-emails';
import { upload } from '@vercel/blob/client';

const LIMIT = 4 * 1024 * 1024;
const originalFetch = window.fetch.bind(window);

function sizeOf(body) {
  if (typeof body === 'string') return body.length > LIMIT / 4 ? new Blob([body]).size : 0;
  if (!(body instanceof FormData)) return 0;
  let size = 0;
  for (const value of body.values()) size += typeof value === 'string' ? value.length : value.size;
  return size;
}

window.fetch = async (input, init = {}) => {
  const isApi = typeof input === 'string' && input.startsWith('/api/');
  if (isApi && typeof init.body === 'string') init = { ...init, body: cleanEmails(init.body) };
  if (!isApi || input.startsWith('/api/_deploy/') || sizeOf(init.body) <= LIMIT) {
    return originalFetch(input, init);
  }

  const headers = new Headers(init.headers);
  const request = new Response(init.body, { headers });
  const type = request.headers.get('content-type');
  const body = await request.blob();
  const stored = await upload('tmp/body', body, {
    access: 'private',
    contentType: 'application/octet-stream',
    handleUploadUrl: '/api/_deploy/upload',
    clientPayload: headers.get('authorization') || '',
  });

  headers.set('content-type', 'text/plain');
  headers.set('x-large-body', '1');
  headers.set('x-body-type', type);
  return originalFetch(input, { ...init, headers, body: JSON.stringify({ pathname: stored.pathname }) });
};
