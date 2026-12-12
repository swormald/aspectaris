# Aspectaris

An interactive globe of longevity clinics, companies, and research centers.

[Style guide](docs/style-guide.md)

[Directory criteria](docs/directory.md)

## Repository chain

The app opens a pinned project manifest. That project references the
institution shard, the Earth geometry, and the viewer by UUID and commit.

| Repo | Owns | Minimal site |
|---|---|---|
| This repo | App shell, project loader, sidebar | Vite build in `apps/web/dist` |
| `../aspectaris-project-longevity-map` | Project and dependency pins | `docs/index.html` |
| `../aspectaris-db-longevity-research-sites` | Institution and site records | `docs/index.html` |
| `../aspectaris-3d-earth` | Earth geometry and attribution | `docs/index.html` |
| `../aspectaris-viewer-3d-globe` | Renderer and standalone demo | Vite build in `dist` |

## Develop and publish

```sh
npm --prefix apps/web ci
npm --prefix apps/web run dev
npm --prefix apps/web run build
```

Click **Open repo** in the live app and paste an Aspectaris GitHub repo URL,
Pages URL, or direct manifest URL. The public manifest is `manifest.json`.
Individual companion sites publish themselves through GitHub Actions.

The live landing map loads a commit-pinned configuration from the project
repo. The configuration pins its database, Earth assets, and registered
viewer. The browser fetches the data and geometry from those companion
commits. A direct database link opens a searchable table with a globe view.
The viewer implementation ships with the app, and pasted links cannot install
new viewer code.

To update the default release, publish the companion commits, update the
project’s pins, and update `live` in `apps/web/project-lock.json`. When the
viewer changes, run `bash apps/web/scripts/sync-project.sh` to export the
registered viewer source from the sibling checkout before building.

Older project links can still use the staged release under
`apps/web/public/projects/`. For new repos, start with the
[Aspectaris GitHub template](https://github.com/swormald/aspectaris-template).

Each site retains its old ID as `legacyId` and points to its institution via
`institutionId`. Edit shard records in the shard repo. Recognized chains
share an institution UUID; other records initially have their own
institution entry pending curation.
