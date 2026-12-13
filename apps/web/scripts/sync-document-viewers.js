import { mkdir, readFile, writeFile } from 'node:fs/promises';

const lock = JSON.parse(await readFile(new URL('../document-viewer-lock.json', import.meta.url), 'utf8'));

async function download(url) {
  const response = await fetch(url, { redirect: 'error' });
  if (!response.ok) throw new Error(`Could not load pinned viewer file ${url.pathname} (HTTP ${response.status})`);
  return response.text();
}

await Promise.all(Object.entries(lock).map(async ([role, ref]) => {
  const url = new URL(ref.manifest);
  if (url.hostname !== 'raw.githubusercontent.com' || url.protocol !== 'https:'
    || !/^[\da-f]{40}$/.test(ref.revision) || !url.pathname.endsWith(`/${ref.revision}/manifest.json`)) {
    throw new Error('Invalid viewer source pin.');
  }
  const manifest = JSON.parse(await download(url));
  if (manifest.id !== ref.id || manifest.repoType !== 'viewer-document') throw new Error('Unexpected viewer source.');
  const target = new URL(`../src/generated-document-viewers/${role}/`, import.meta.url);
  await mkdir(target, { recursive: true });
  await Promise.all(Object.entries({ 'viewer.js': 'module', 'style.css': 'stylesheet' }).map(async ([file, key]) => {
    const path = manifest.entrypoints[key];
    if (path !== `src/${file}`) throw new Error(`Unsupported viewer ${key} path.`);
    await writeFile(new URL(file, target), await download(new URL(path, url)));
  }));
}));
