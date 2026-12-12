import lock from '../project-lock.json';
import { loadEarth, loadProject, loadSites, manifest } from './project-loader.js';
import { repoManifestUrl, showRepo, showTable } from './repo-browser.js';
import { mountGlobe } from './viewer/viewer.js';
import { createSitePanel } from './site-panel/index.js';
import './style.css';

const page = new URL(window.location.href);
const status = document.querySelector('#map-status');
const dialog = document.querySelector('#repo-dialog');
const repoInput = document.querySelector('#repo-url');
const viewer = { id: lock.viewer.id, revisions: [lock.viewer.revision, lock.live.viewerRevision] };
const initialCamera = { lat: 27, lng: -77, altitude: 1.75 };

document.querySelector('#open-repo').addEventListener('click', () => dialog.showModal());
document.querySelector('#close-repo').addEventListener('click', () => dialog.close());
document.querySelector('#repo-form').addEventListener('submit', event => {
  event.preventDefault();
  const next = new URL(page.pathname, page);
  next.searchParams.set('repo', repoInput.value.trim());
  window.location.assign(next);
});

function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

function showGlobe({ sites, sitesById, lookupInstitution, ...scene }, title) {
  const focusSite = mountGlobe({
    container: document.querySelector('#globe'),
    sites,
    ...scene,
    showStatus,
    onSiteSelect: id => showSite?.(sitesById.get(id), true),
  });
  let showSite;
  if (sites.length) {
    showSite = createSitePanel(sites, site => {
      showSite(site, true);
      focusSite(site.id);
    }, lookupInstitution);
    showSite(sites[0], false);
  } else {
    document.querySelector('#site-picker').hidden = true;
    document.querySelector('.panel-toggle').hidden = true;
    document.querySelector('#site-details').hidden = true;
    document.querySelector('#site-name').textContent = title;
  }
}

async function earthScene(url) {
  const entry = await manifest(url, 'object-3d');
  return { ...await loadEarth({ entry, url }), initialCamera };
}

async function start() {
  const input = page.searchParams.get('repo');
  if (!input) {
    const project = page.searchParams.get('project') || lock.live.project;
    const url = new URL(project, page);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Project URLs must use HTTP or HTTPS.');
    showGlobe(await loadProject(url, viewer));
    return;
  }

  repoInput.value = input;
  const url = repoManifestUrl(input, page);
  const entry = await manifest(url);
  const title = entry.name || entry.repoType;
  document.title = `${title} · Aspectaris`;

  switch (entry.repoType) {
    case 'project':
      showGlobe(await loadProject(url, viewer));
      break;
    case 'db-shard': {
      const data = await loadSites([{ entry, url }]);
      if (page.searchParams.get('view') === 'globe') {
        showGlobe({ ...data, ...await earthScene(new URL(lock.live.earth)) });
      } else {
        const globeUrl = new URL(page);
        globeUrl.searchParams.set('view', 'globe');
        showTable(data, title, globeUrl);
      }
      break;
    }
    case 'object-3d':
      showGlobe({ ...await earthScene(url), sites: [] }, title);
      break;
    case 'viewer-3d': {
      if (entry.id !== viewer.id) throw new Error('This viewer is not registered in Aspectaris.');
      const demoUrl = new URL(lock.live.demoShard);
      const demoShard = await manifest(demoUrl, 'db-shard');
      const data = await loadSites([{ entry: demoShard, url: demoUrl }]);
      showGlobe({ ...data, sites: data.sites.slice(0, 5), ...await earthScene(new URL(lock.live.earth)) });
      break;
    }
    case 'app':
      showRepo(title).textContent = 'Open a project, database, viewer, or Earth assets repo to get started.';
      break;
    default:
      throw new Error(`Unsupported repository type: ${entry.repoType}`);
  }
}

start().catch(error => {
  showRepo('Could not open repository').textContent = error.message;
});
