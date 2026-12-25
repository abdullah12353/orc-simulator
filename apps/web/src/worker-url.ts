/** Where the rooms are: `VITE_WORKER_URL`, or `npm run dev:worker` on its usual port. */
export const WORKER_URL = ((import.meta.env.VITE_WORKER_URL as string | undefined) || 'http://127.0.0.1:8787').trim().replace(/\/+$/, '');
