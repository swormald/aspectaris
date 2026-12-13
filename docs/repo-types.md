# Aspectaris repo types

Open a GitHub repo, Pages URL, or manifest in
[Aspectaris](https://swormald.github.io/aspectaris/). The app reads
`repoType` to select a view. A regular `manifest.json` contains
`schemaVersion: 1`, a stable UUID in `id`, `repoType`, and `entrypoints`.
The public manifest lives at the repo and Pages root. Relative entrypoints
resolve from the manifest URL.

`docs/` contains documentation. `site/` contains the source for the
standalone site, and is copied or built into the Pages deployment. The
main and standalone map apps use the existing Vite layout under `apps/web/`.

## App

**`repoType: "app"`**. The root manifest and `apps/web/` contain the
launcher, loaders, shared UI, and registered renderers. Vite publishes
`apps/web/dist/`. [App README](../README.md)

## Project

**`repoType: "project"`**.

```text
aspectaris-project-body-demo/
├── README.md
├── manifest.json
├── project/project.json
├── site/index.html
└── .github/workflows/deploy-pages.yml
```

`entrypoints.project` points to `project/project.json`. The project pins
the model or Earth data, database shards, and viewer. Each dependency
reference includes `id`, `repoType`, `revision`, and `manifest`.
[Body configuration](https://swormald.github.io/aspectaris-project-body-demo/project/project.json) ·
[Longevity configuration](https://swormald.github.io/aspectaris-project-longevity-map/project/project.json)

## Database shard

**`repoType: "db-shard"`**. The root manifest declares a snapshot and its
format in `provides`. Data lives under `data/`. The longevity shard keeps
institution names and UUIDs alongside the sites in one snapshot. The
Pages workflow generates the old lookup paths for existing consumers.
The body shard joins stats by part UUID. The publication catalog uses
JSON Lines, a schema under `schemas/`, and a Data Package for its exports
and licensed copies.
[Longevity shard](https://github.com/swormald/aspectaris-db-longevity-research-sites#readme) ·
[Body stats](https://github.com/swormald/aspectaris-db-body-part-stats#readme) ·
[Publications](https://github.com/swormald/aspectaris-db-publications#readme)

## 3D viewer

**`repoType: "viewer-3d"`**. A root manifest identifies the viewer and
the formats it accepts. `src/` contains reusable renderer code, and
`site/` contains the Vite demo and any demo assets. Aspectaris bundles
its registered renderers.
[Globe viewer](https://github.com/swormald/aspectaris-viewer-3d-globe#readme) ·
[Model viewer](https://github.com/swormald/aspectaris-viewer-3d-model#readme)

## 3D object

**`repoType: "object-3d"`**. The root manifest points to geometry under
`assets/` or to a versioned external URL. A selectable GLB declares
`format: "glb-parts-v1"` and supplies a part index mapping UUIDs to model
nodes. Include source attribution and licensing information when required.
[Earth assets](https://github.com/swormald/aspectaris-3d-earth#readme) ·
[Human body](https://github.com/swormald/aspectaris-3d-human-body#readme)

## Stable manifest links

A `latest.json` can declare `repoType: "redirect"` and link to a pinned
manifest by UUID, type, commit SHA, and URL. The app follows one hop and
resolves payload paths from the target. Project dependencies use concrete
pins. [Full-body example](https://swormald.github.io/aspectaris-3d-human-body/full-body/latest.json)

The [template](https://github.com/swormald/aspectaris-template#readme) is
an optional starter. The runtime uses the published manifests directly.
