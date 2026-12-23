import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { env } from '../config/env';

// Trust the file's own bytes, not the name or MIME type the browser sent. SVG is deliberately excluded.
function extensionOf(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  if (b.toString('ascii', 0, 4) === 'GIF8') return 'gif';
  return null;
}

export async function saveImage(buffer: Buffer): Promise<string | null> {
  const ext = extensionOf(buffer);
  if (!ext) return null;
  const name = `${randomUUID()}.${ext}`;
  await mkdir(env.UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(env.UPLOAD_DIR, name), buffer);
  return `${env.PUBLIC_URL.replace(/\/$/, '')}/uploads/${name}`;
}
