# Aspectaris repo types

Open a GitHub repo URL, GitHub Pages URL, or direct manifest URL using
**Open repo** in [Aspectaris](https://swormald.github.io/aspectaris/). The app
reads `repoType` from the manifest and selects a view.

## Shared structure

A standalone repo publishes an `index.html` for visitors and a
`manifest.json` for Aspectaris. Static repos keep both in `docs/`.
Viewer repos build their homepage with Vite and copy their manifest from
`public/` into the output.

Every regular manifest declares `schemaVersion: 1`, a stable UUID in
`id`, a `repoType`, and an `entrypoints` object. A `name` supplies the
display label. Relative entrypoints resolve from the manifest URL.

## App

**`repoType: "app"`**

The launcher, project loader, shared viewport and sidebar, and registered
renderers. In this repo, the site starts at `apps/web/index.html`, the
launcher source is in `apps/web/src/`, and the manifest lives in
`apps/web/public/manifest.json`. GitHub Pages publishes `apps/web/dist/`.
[App README](../README.md)

## Project

**`repoType: "project"`**

The current body demo has this structure:

```text
aspectaris-project-body-demo/
├── .github/workflows/deploy-pages.yml
├── README.md
└── docs/
    ├── index.html
    ├── manifest.json
    └── project.json
```

- `docs/manifest.json` declares `entrypoints.project`.
- `docs/project.json` pins the viewer, data shards, and model or Earth
  assets. Each pinned reference carries the repo UUID, type, commit SHA,
  and manifest URL.
- `docs/index.html` describes the project and links back to Aspectaris.

The longevity project also sets the initial camera. The body project
declares `renderer: "glb-parts-v1"`.
[Longevity project README](https://github.com/swormald/aspectaris-project-longevity-map#readme) · [Body project README](https://github.com/swormald/aspectaris-project-body-demo#readme)

In the body project, `project.json` has one `object`, one `viewer`,
and a `shards` array. Each reference has the same fields:
`id`, `repoType`, `revision`, and `manifest`. The longevity project
uses `earth` in place of `object` and adds `initialCamera`.
[Body project configuration](https://swormald.github.io/aspectaris-project-body-demo/project.json) · [Longevity project configuration](https://swormald.github.io/aspectaris-project-longevity-map/project.json)

## Database shard

**`repoType: "db-shard"`**

- `docs/manifest.json` declares a snapshot entrypoint and a format in
  `provides`.
- The longevity directory publishes `sites.json`, an `index.json`
  lookup, and individual site and institution records under `records/`.
  A site UUID identifies a location, and `institutionId` links to its
  institution.
- The body stats shard publishes `stats.json`. Each record joins to a
  model part by `partId`.

The current browser supports `aspectaris.geo-sites.v1` and
`aspectaris.part-stats.v1`. The publications catalog currently uses a
Frictionless Data Package and JSON Lines. It still needs an Aspectaris
manifest and a registered publication view.
[Directory shard README](https://github.com/swormald/aspectaris-db-longevity-research-sites#readme) · [Body stats README](https://github.com/swormald/aspectaris-db-body-part-stats#readme)

## 3D viewer

**`repoType: "viewer-3d"`**

- `src/` contains the renderer and standalone demo code.
- `index.html` is the demo entrypoint.
- `public/manifest.json` declares the viewer UUID and formats it
  `accepts`.

Aspectaris bundles registered renderer code. A project selects a
supported viewer UUID and revision.
[Globe viewer README](https://github.com/swormald/aspectaris-viewer-3d-globe#readme) · [Model viewer README](https://github.com/swormald/aspectaris-viewer-3d-model#readme)

## 3D object

**`repoType: "object-3d"`**

- Earth declares country and region data through the `countries` and
  `regions` entrypoints.
- A selectable model declares `format: "glb-parts-v1"`, a `model`
  entrypoint, and a `parts` entrypoint. The part index maps stable UUIDs
  to named nodes in a self-contained GLB.
- The model can live in the repo or at a versioned external URL that
  allows browser requests. An optional `attribution` entrypoint links
  source and license metadata.

[Earth assets README](https://github.com/swormald/aspectaris-3d-earth#readme) · [Human body model README](https://github.com/swormald/aspectaris-3d-human-body#readme)

## Stable manifest links

A `latest.json` can declare `repoType: "redirect"` and point to a pinned
manifest using its expected UUID, type, commit SHA, and URL. Aspectaris
follows a single hop and resolves entrypoints from the target. Use a
concrete pinned manifest in project dependencies.
[Full-body example](https://swormald.github.io/aspectaris-3d-human-body/full-body/latest.json)

## Validation

The app checks manifests and pinned references when opening a repo. It
also checks supported viewer revisions, record shapes, and joins such as
`stats[].partId` to `parts[].id`. The default site snapshot has a
[JSON Schema](../data/sites.schema.json) and
[build validator](../apps/web/scripts/validate-sites.js).
The [repo template](https://github.com/swormald/aspectaris-template#readme)
includes a minimal Pages workflow and manifest check.
