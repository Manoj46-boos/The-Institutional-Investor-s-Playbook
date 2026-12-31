#!/usr/bin/env node
/**
 * hf-upload.mjs — publish one file to the Hugging Face Hub through the
 * documented routes, with the token read from the ENVIRONMENT only
 * (HF_TOKEN or HUGGINGFACE_TOKEN). Never from code, never written to disk.
 *
 *   node tools/hf-upload.mjs --file film.mp4 --repo datasets/<user>/<name>
 *   node tools/hf-upload.mjs --file film.mp4 --repo <user>/<model>   [--path films/episode7.mp4]
 *
 * Routes (Hub API reference):
 *   create  POST /api/repos/create            { type: "model",    name, organization, private }
 *           POST /api/datasets/create          { type: "dataset", name, organization, private }
 *   upload  POST /api/models/<id>/upload/main/<path>      (multipart: file)
 *           POST /api/datasets/<id>/upload/main/<path>    (multipart: file)
 */
import fs from 'node:fs';
import path from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const file = arg('file', '');
const repo = arg('repo', '');
const repoPath = arg('path', '') || path.basename(file);
if (!file || !repo || !fs.existsSync(file)) {
  console.error('usage: node tools/hf-upload.mjs --file <file> --repo <user/model | datasets/user/name> [--path <path in repo>]');
  process.exit(2);
}
const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_TOKEN;
if (!token) { console.error('[hf] HF_TOKEN not set — nothing uploaded (the token comes from the environment only)'); process.exit(2); }

const isDataset = repo.startsWith('datasets/');
const repoId = isDataset ? repo.slice('datasets/'.length) : repo;
const api = 'https://huggingface.co/api';
const headers = { Authorization: `Bearer ${token}` };

try {
  const res = await fetch(`${api}/${isDataset ? 'datasets' : 'repos'}/create`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: isDataset ? 'dataset' : 'model', name: repoId.split('/')[1], organization: repoId.split('/')[0], private: false }),
  });
  void res; // 409 = already exists; the upload below is the real gate
} catch { /* exists or no permission — the upload below is the real gate */ }

const form = new FormData();
form.append('file', new Blob([fs.readFileSync(file)], { type: 'video/mp4' }), path.basename(repoPath));
const up = await fetch(`${api}/${isDataset ? 'datasets' : 'models'}/${repoId}/upload/main/${repoPath.split('/').map(encodeURIComponent).join('/')}`, {
  method: 'POST', headers, body: form,
});
if (!up.ok) { console.error(`[hf] upload failed: ${up.status} ${await up.text()}`); process.exit(1); }
const info = await fetch(`${api}/${isDataset ? 'datasets' : 'models'}/${repoId}`, { headers }).then((r) => r.json()).catch(() => null);
const revision = info && info.sha ? ` (revision ${String(info.sha).slice(0, 7)})` : '';
console.log(`[hf] uploaded to https://huggingface.co/${isDataset ? 'datasets/' : ''}${repoId}/blob/main/${repoPath}${revision}`);
