// Uploaded files live in Vercel Blob instead of the server disk. The store is private.
import fs from 'fs';
import path from 'path';
import { del, get, put } from '@vercel/blob';
import { track } from './background';

export const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const root = () => path.join(process.cwd(), 'uploads');
const keyOf = (file: string) => 'uploads/' + path.relative(root(), file).split(path.sep).join('/');

// Copy a file multer just saved
export async function saveUpload(file: { path: string; mimetype: string }): Promise<void> {
  if (!blobEnabled() || !fs.existsSync(file.path)) return;
  await put(keyOf(file.path), fs.createReadStream(file.path), {
    access: 'private',
    addRandomSuffix: false,
    contentType: file.mimetype,
  });
  originalUnlink(file.path);
}

// Read a stored file, or null
export async function openUpload(pathname: string) {
  const stored = await get(pathname, { access: 'private' });
  return stored?.statusCode === 200 ? stored : null;
}

// When the backend deletes a file, delete the stored copy too
const originalUnlink = fs.unlinkSync;
fs.unlinkSync = (target: fs.PathLike) => {
  const file = String(target);
  if (blobEnabled() && file.startsWith(root() + path.sep) && !fs.existsSync(file)) {
    track(del(keyOf(file))).catch((err) => console.error('blob delete:', err));
    return;
  }
  originalUnlink(target);
};
