// Vercel pauses the function after the response. This keeps it awake
// until the emails and notifications started by the request are done.
import { waitUntil } from '@vercel/functions';
import type { ServerResponse } from 'http';

let running = 0;

export function track<T>(job: Promise<T>): Promise<T> {
  running++;
  const end = () => { running--; };
  job.then(end, end);
  return job;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function keepAlive(res: ServerResponse): void {
  waitUntil(
    (async () => {
      await new Promise<void>((resolve) => {
        res.once('finish', resolve);
        res.once('close', resolve);
      });
      const limit = Date.now() + 45000;
      let idle = 0;
      while (idle < 3 && Date.now() < limit) {
        await sleep(50);
        idle = running === 0 ? idle + 1 : 0;
      }
    })(),
  );
}
