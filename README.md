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

The app serves committed release snapshots from `apps/web/public/projects/`.
The pinned renderer source is staged in `apps/web/src/viewer/`. This keeps the
existing GitHub Pages build self-contained. GitHub Actions validates the
default shard and publishes `apps/web/dist` on a push to `main`.

To open a different staged project, use
`?project=./projects/<project-commit>/manifest.json`. A remote project can
also supply HTTP(S) URLs if its host permits browser requests from the app.
Project-relative dependency paths must resolve to their respective pinned
manifest URLs. The app accepts the viewer revision registered in its lock.

To release a change, edit and commit it in the companion repo, update the
dependency pin in the Project Repo, and commit that project revision.
Update `apps/web/project-lock.json` and run
`bash apps/web/scripts/sync-project.sh` from the app repo. The sync exports
the pinned commits and replaces the staged copies. Verify the build and
include the refreshed snapshot in the app commit.

Each site retains its old ID as `legacyId` and points to its institution via
`institutionId`. Edit shard records in the shard repo. Recognized chains
share an institution UUID; other records initially have their own
institution entry pending curation.
