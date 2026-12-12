export function bindDetailsDrawer() {
  const panel = document.querySelector('.site-panel');
  const panelToggle = document.querySelector('.panel-toggle');
  function setPanelExpanded(expanded) {
    panel.toggleAttribute('data-expanded', expanded);
    panelToggle.setAttribute('aria-expanded', String(expanded));
    panelToggle.setAttribute('aria-label', expanded ? 'Hide details' : 'Show details');
  }

  panelToggle.addEventListener('click', () => setPanelExpanded(!panel.hasAttribute('data-expanded')));

  return setPanelExpanded;
}

export function createSitePanel(sites, onSelect, lookupInstitution) {
  const picker = document.querySelector('#site-picker');
  const setPanelExpanded = bindDetailsDrawer();
  const details = {
    name: document.querySelector('#site-name'),
    location: document.querySelector('#site-location'),
    addressRow: document.querySelector('#site-address-row'),
    address: document.querySelector('#site-address'),
    institutionRow: document.querySelector('#site-institution-row'),
    institution: document.querySelector('#site-institution'),
    focus: document.querySelector('#site-focus'),
    type: document.querySelector('#site-type'),
    website: document.querySelector('#site-website'),
    websiteDomain: document.querySelector('#site-website-domain'),
  };

  const locations = new Map();
  const sitesById = new Map(sites.map(site => [site.id, site]));
  const sortedSites = [...sites].sort((left, right) =>
    left.location.localeCompare(right.location) || left.name.localeCompare(right.name)
  );
  for (const site of sortedSites) {
    if (!locations.has(site.location)) {
      const group = document.createElement('optgroup');
      group.label = site.location;
      picker.append(group);
      locations.set(site.location, group);
    }
    locations.get(site.location).append(new Option(site.name, site.id));
  }
  picker.addEventListener('change', () => {
    const site = sitesById.get(picker.value);
    if (site) onSelect(site);
  });

  let selectionVersion = 0;
  return function showSite(site, expand) {
    picker.value = site.id;
    details.name.textContent = site.name;
    details.location.textContent = site.location;
    details.address.textContent = site.address ?? '';
    details.addressRow.hidden = !site.address;
    details.focus.textContent = site.focus;
    details.type.textContent = site.type;
    details.website.href = site.website;
    details.websiteDomain.textContent = new URL(site.website).hostname.replace(/^www\./, '');
    details.website.setAttribute('aria-label', `Visit ${site.name} website (opens in a new tab)`);
    const version = ++selectionVersion;
    details.institutionRow.hidden = true;
    if (expand) {
      setPanelExpanded(true);
      lookupInstitution(site.id).then(institution => {
        if (version !== selectionVersion || !institution || institution.name === site.name) return;
        details.institution.textContent = institution.name;
        details.institutionRow.hidden = false;
      }).catch(error => console.warn('Institution details are unavailable', error));
    }
  };
}
