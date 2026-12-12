import lock from '../project-lock.json';
import { loadProject } from './project-loader.js';
import { mountGlobe } from './viewer/viewer.js';
import { createSitePanel } from './site-panel/index.js';
import './style.css';

const status = document.querySelector('#map-status');
function showStatus(message) {
  status.textContent = message;
  status.hidden = false;
}

async function start() {
  const page = new URL(window.location.href);
  const defaultPath = `./projects/${lock.defaultProject}/manifest.json`;
  const url = new URL(page.searchParams.get('project') || defaultPath, page);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Project must use HTTP or HTTPS');
  const { sites, sitesById, lookupInstitution, ...scene } = await loadProject(url, lock.viewer);
  const showSite = createSitePanel(sites, site => {
    showSite(site, true);
    focusSite(site.id);
  }, lookupInstitution);
  showSite(sites[0], false);
  const focusSite = mountGlobe({
    container: document.querySelector('#globe'),
    sites,
    ...scene,
    showStatus,
    onSiteSelect: id => showSite(sitesById.get(id), true),
  });
}

start().catch(error => {
  document.querySelector('.map-loader').hidden = true;
  showStatus(`The project could not load. ${error.message}`);
});
