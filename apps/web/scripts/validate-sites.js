import { deepStrictEqual, ok } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv';

const root = new URL('../', import.meta.url);
const read = (path, base = root) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const lock = read('project-lock.json');
const projectDir = new URL(`public/projects/${lock.defaultProject}/`, root);
const project = read('project.json', projectDir);
const ajv = new Ajv({ allErrors: true });
ajv.addFormat('uri', { type: 'string', validate: value => URL.canParse(value) });
const validate = ajv.compile(read('../../data/sites.schema.json'));
const ids = new Set();

for (const shard of project.shards) {
  const url = new URL(shard.manifest, projectDir);
  const manifest = read(url);
  deepStrictEqual(manifest.id, shard.id);
  deepStrictEqual(manifest.repoType, 'db-shard');
  const index = read(manifest.entrypoints.recordIndex, url);
  const sites = read(manifest.entrypoints.snapshot, url);
  ok(validate(sites), ajv.errorsText(validate.errors, { separator: '\n', dataVar: 'sites.json' }));
  for (const site of sites) {
    ok(!ids.has(site.id), `Duplicate site UUID: ${site.id}`);
    ids.add(site.id);
    const indexedSite = index[site.id];
    const institution = index[site.institutionId];
    deepStrictEqual(indexedSite, { type: 'site', path: `records/sites/${site.id}.json` });
    deepStrictEqual(institution, { type: 'institution', path: `records/institutions/${site.institutionId}.json` });
    deepStrictEqual(read(indexedSite.path, url), site);
    const record = read(institution.path, url);
    deepStrictEqual(record.id, site.institutionId);
    ok(typeof record.name === 'string' && record.name.trim(), 'Invalid institution name');
  }
}
console.log(`Validated ${ids.size} site records and their institution references.`);
