import { createProjectTransitions } from './project-transitions.js';
import { manifest, readJson, webUrl } from './project-loader.js';

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function sourceLink(label, url) {
  const link = element('a', label);
  link.href = webUrl(url);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

export async function openOtResearch(config, base, page, showGlobe, earthScene) {
  const orgUrl = webUrl(config.organizations, base);
  const paperUrl = webUrl(config.papers, base);
  const [org, papers] = await Promise.all([
    manifest(orgUrl, 'db-shard'),
    manifest(paperUrl, 'db-shard'),
  ]);
  if (!org.provides?.includes('aspectaris.ot-organizations.v1')
    || !papers.provides?.includes('aspectaris.ot-papers.v1')) {
    throw new Error('Unsupported OT research database.');
  }
  const sites = await readJson(webUrl(org.entrypoints.snapshot, orgUrl));
  const sitesById = new Map(sites.map(site => [site.id, site]));
  if (!sites.length || sitesById.size !== sites.length || sites.some(site => !uuid.test(site.id))) {
    throw new Error('Invalid research site index.');
  }
  const byOrganization = webUrl(papers.entrypoints.byOrganization, paperUrl);
  const records = webUrl(papers.entrypoints.records, paperUrl);
  const panel = document.querySelector('.site-panel');
  panel.setAttribute('aria-label', 'OT research organizations');

  const filters = element('div', '', 'ot-filters');
  filters.append(element('strong', 'OT Research Atlas'));
  const diagnosis = element('p', 'Autism and sensory differences');
  const intervention = element('select');
  intervention.setAttribute('aria-label', 'Intervention');
  const strategies = [...new Set(sites.flatMap(site => site.strategies))].sort();
  intervention.add(new Option('All interventions', ''));
  for (const strategy of strategies) intervention.add(new Option(strategy));
  filters.append(diagnosis, intervention);
  panel.querySelector('.panel-header').after(filters);

  const gallery = element('section', '', 'ot-gallery');
  gallery.setAttribute('aria-label', 'Research publications');
  const requestedOrg = page.searchParams.get('organization');
  const requestedPaper = page.searchParams.get('paper');
  const scope = sitesById.has(requestedOrg) && requestedPaper ? 'paper'
    : sitesById.has(requestedOrg) && page.searchParams.get('scope') === 'research' ? 'research' : 'world';
  panel.dataset.otScope = scope;
  const detail = element('article', '', 'ot-paper-detail');
  const stage = document.querySelector('.map-stage');
  const transitions = createProjectTransitions(stage, ref => ref.href);
  (scope === 'world' ? document.querySelector('#site-details') : stage).append(gallery);

  const galleries = new Map();
  let activeSite;
  let selectedPaper;
  let galleryVersion = 0;

  function scopeLink(name, organization, paper) {
    const href = new URL(page);
    href.searchParams.delete('scope');
    href.searchParams.delete('organization');
    href.searchParams.delete('paper');
    if (organization) {
      href.searchParams.set('scope', 'research');
      href.searchParams.set('organization', organization);
    }
    if (paper) href.searchParams.set('paper', paper);
    return { name, href };
  }

  function updateNavigation() {
    const organization = sitesById.get(activeSite);
    if (!organization) return;
    const research = scopeLink(organization.name + ' publications', activeSite);
    const world = scopeLink('world map');
    world.href.searchParams.set('organization', activeSite);
    if (scope === 'world') transitions.update([], [research]);
    if (scope === 'research') transitions.update([world], selectedPaper
      ? [scopeLink(selectedPaper.title, activeSite, selectedPaper.id)] : []);
    if (scope === 'paper') transitions.update([research], []);
  }

  async function showPaper(id) {
    const heading = element('h1', 'Loading paper…');
    detail.replaceChildren(heading);
    gallery.replaceChildren(detail);
    try {
      if (!uuid.test(id)) throw new Error('Invalid paper ID.');
      const paper = await readJson(webUrl(id + '.json', records));
      if (paper.id !== id) throw new Error('Unexpected paper ID.');
      heading.textContent = paper.title;
      detail.append(element('p', [paper.author, paper.year, paper.design].join(' · ')));
      const facts = element('dl', '', 'ot-paper-facts');
      for (const [label, value] of [
        ['Population', paper.population], ['Ages studied', paper.age], ['Intervention', paper.strategy],
        ['Outcomes studied', paper.outcome],
      ]) facts.append(element('dt', label), element('dd', value));
      detail.append(facts);
      const affiliations = element('ul');
      for (const { id: orgId, role, source } of paper.organizations) {
        const organization = sitesById.get(orgId);
        if (!organization) continue;
        const row = element('li');
        row.append(sourceLink(organization.name, organization.website), document.createTextNode(' · ' + role + ' · '), sourceLink('Source', source));
        affiliations.append(row);
      }
      detail.append(element('h3', 'Organizations'), affiliations);
      const links = element('p', '', 'ot-paper-links');
      links.append(sourceLink('Open publication source', paper.source));
      if (paper.pdf) links.append(sourceLink('Open PDF', paper.pdf));
      detail.append(links);
    } catch {
      heading.textContent = 'Could not load paper';
    }
  }

  async function selectOrganization(id) {
    activeSite = id;
    selectedPaper = undefined;
    updateNavigation();
    const version = ++galleryVersion;
    if (scope === 'world') {
      const link = element('a', 'Explore publications');
      link.href = scopeLink(sitesById.get(id).name, id).href;
      gallery.replaceChildren(link);
      return;
    }
    if (scope === 'paper') {
      showPaper(requestedPaper);
      return;
    }
    const heading = element('h1', 'Publications');
    gallery.replaceChildren(heading, element('p', 'Loading publications…'));
    try {
      if (!galleries.has(id)) {
        const request = readJson(webUrl(id + '.json', byOrganization));
        request.catch(() => galleries.delete(id));
        galleries.set(id, request);
      }
      const rows = await galleries.get(id);
      if (version !== galleryVersion) return;
      const filtered = rows.filter(row => !intervention.value || row.strategy === intervention.value);
      const list = element('ul', '', 'ot-publication-list');
      for (const row of filtered) {
        const card = element('button', '', 'ot-publication');
        card.type = 'button';
        const thumbnail = element('span', String(row.year), 'ot-citation-thumbnail');
        thumbnail.setAttribute('aria-hidden', 'true');
        const summary = element('span');
        summary.append(element('strong', row.title), element('small', [row.year, row.design].join(' · ')));
        card.append(thumbnail, summary);
        card.setAttribute('aria-pressed', 'false');
        card.onclick = () => {
          list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
          card.setAttribute('aria-pressed', 'true');
          selectedPaper = row;
          updateNavigation();
          openPaper.href = scopeLink(row.title, id, row.id).href;
          openPaper.hidden = false;
        };
        const item = element('li');
        item.append(card);
        list.append(item);
      }
      const openPaper = element('a', 'Open selected paper', 'ot-open-paper');
      openPaper.hidden = true;
      gallery.replaceChildren(heading,
        filtered.length ? list : element('p', 'No publications for this intervention at this organization.'), openPaper);
      if (filtered.length === 1) list.querySelector('button').click();
    } catch {
      if (version === galleryVersion) gallery.replaceChildren(element('p', 'Could not load publications.'));
    }
  }

  function onSelect(id) {
    if (id === activeSite || (scope !== 'world' && id !== requestedOrg)) return;
    selectOrganization(id);
  }
  if (scope === 'world') {
    onSelect.setZoomReader = transitions.setZoomReader;
    const earth = await earthScene();
    showGlobe({ ...earth, sites, sitesById, lookupInstitution: async () => undefined }, 'OT Research Atlas', onSelect);
    if (sitesById.has(requestedOrg)) {
      document.querySelector(`#site-entries button[data-site-id="${requestedOrg}"]`)?.click();
    }
  } else {
    const organization = sitesById.get(requestedOrg);
    stage.dataset.otViewer = scope;
    stage.dataset.ready = '';
    stage.querySelector('.map-loader').hidden = true;
    stage.querySelector('#globe').hidden = true;
    stage.closest('.map').setAttribute('aria-label', scope === 'research' ? 'Publication gallery' : 'Paper viewer');
    document.querySelector('.map-credits').hidden = true;
    document.querySelector('.panel-toggle').hidden = true;
    document.querySelector('#site-details').replaceChildren();
    document.querySelector('#site-name').textContent = organization.name;
    diagnosis.textContent = organization.location;
    filters.append(sourceLink('Organization website', organization.website));
    intervention.hidden = scope === 'paper';

    let zoom = 1;
    function adjustZoom(delta) {
      zoom = Math.min(2, Math.max(0.35, zoom * Math.exp(delta / 500)));
      gallery.style.setProperty('--ot-scale', 1 / Math.sqrt(zoom));
    }
    transitions.setZoomReader(() => zoom);
    stage.addEventListener('wheel', event => {
      const zoomIn = event.deltaY < 0 && selectedPaper;
      const zoomOut = event.deltaY > 0 && gallery.scrollTop + gallery.clientHeight >= gallery.scrollHeight - 1;
      if (!zoomIn && !zoomOut && !event.ctrlKey) return;
      event.preventDefault();
      adjustZoom(event.deltaY);
    }, { passive: false });
    let lastGap;
    function trackPinch(event) {
      const [first, second] = event.touches;
      const gap = event.touches.length === 2
        ? Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)
        : undefined;
      if (gap && lastGap) adjustZoom(500 * Math.log(lastGap / gap));
      lastGap = gap;
    }
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
      stage.addEventListener(type, trackPinch, { passive: true });
    }
    onSelect(requestedOrg);
  }

  intervention.addEventListener('change', () => {
    const buttons = [...document.querySelectorAll('#site-entries button[data-site-id]')];
    for (const button of buttons) {
      const site = sitesById.get(button.dataset.siteId);
      button.parentElement.hidden = scope === 'world' && Boolean(intervention.value && !site.strategies.includes(intervention.value));
    }
    const matching = buttons.filter(button => !button.parentElement.hidden);
    if (scope === 'world' && !matching.some(button => button.dataset.siteId === activeSite)) {
      matching[0]?.click();
    } else if (scope !== 'paper' && activeSite) {
      selectOrganization(activeSite);
    }
  });

}
