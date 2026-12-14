import { waitUntil } from '@vercel/functions';

export function runInBackground(task) {
  waitUntil(Promise.resolve(task));
}
