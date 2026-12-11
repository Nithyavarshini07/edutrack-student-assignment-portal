import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStorageName } from '../middleware/upload.js';

export const uploadDirectory = fileURLToPath(new URL('../uploads/', import.meta.url));

export async function saveUploadedFile(file) {
  await mkdir(uploadDirectory, { recursive: true });
  const storageName = createStorageName(file.originalname);
  const filePath = path.join(uploadDirectory, storageName);
  await writeFile(filePath, file.buffer, { flag: 'wx' });
  return { storageName, filePath };
}

export async function removeUploadedFile(storageName) {
  if (!storageName) return;
  const filePath = path.join(uploadDirectory, path.basename(storageName));
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
