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
  const [org, papers, earth] = await Promise.all([
    manifest(orgUrl, 'db-shard'),
    manifest(paperUrl, 'db-shard'),
    earthScene,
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
  document.querySelector('#site-details').append(gallery);
  const dialog = element('dialog', '', 'ot-paper-dialog');
  dialog.setAttribute('aria-labelledby', 'ot-paper-title');
  const close = element('button', 'Close paper');
  close.type = 'button';
  close.onclick = () => dialog.close();
  const detail = element('article');
  dialog.append(close, detail);
  document.body.append(dialog);

  const galleries = new Map();
  let activeSite;
  let activePaper;
  let galleryVersion = 0;

  function updateUrl(paperId) {
    const url = new URL(window.location.href);
    if (activeSite) url.searchParams.set('organization', activeSite);
    if (paperId) url.searchParams.set('paper', paperId);
    else url.searchParams.delete('paper');
    history.replaceState(null, '', url);
  }

  dialog.addEventListener('close', () => {
    activePaper = undefined;
    updateUrl();
  });

  async function showPaper(id) {
    if (!uuid.test(id)) return;
    activePaper = id;
    updateUrl(id);
    const heading = element('h2', 'Loading paper…');
    heading.id = 'ot-paper-title';
    detail.replaceChildren(heading);
    if (!dialog.open) dialog.showModal();
    try {
      const paper = await readJson(webUrl(id + '.json', records));
      if (activePaper !== id) return;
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
      if (activePaper === id) heading.textContent = 'Could not load paper';
    }
  }

  async function selectOrganization(id) {
    activeSite = id;
    const version = ++galleryVersion;
    gallery.replaceChildren(element('h3', 'Publications'), element('p', 'Loading publications…'));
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
        card.onclick = () => showPaper(row.id);
        const item = element('li');
        item.append(card);
        list.append(item);
      }
      gallery.replaceChildren(element('h3', 'Publications'),
        filtered.length ? list : element('p', 'No publications for this intervention at this organization.'));
    } catch {
      if (version === galleryVersion) gallery.replaceChildren(element('p', 'Could not load publications.'));
    }
  }

  let initializing = true;
  showGlobe({ ...earth, sites, sitesById, lookupInstitution: async () => undefined }, 'OT Research Atlas', id => {
    selectOrganization(id);
    if (!initializing) updateUrl();
  });
  initializing = false;
  intervention.addEventListener('change', () => {
    for (const button of document.querySelectorAll('#site-entries button[data-site-id]')) {
      const site = sitesById.get(button.dataset.siteId);
      button.parentElement.hidden = Boolean(intervention.value && !site.strategies.includes(intervention.value));
    }
    if (activeSite) selectOrganization(activeSite);
  });

  const requestedOrg = page.searchParams.get('organization');
  if (sitesById.has(requestedOrg)) {
    document.querySelector(`#site-entries button[data-site-id="${requestedOrg}"]`)?.click();
  }
  const requestedPaper = page.searchParams.get('paper');
  if (requestedPaper) showPaper(requestedPaper);
}
