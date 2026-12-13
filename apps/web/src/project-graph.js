import { webUrl } from './project-loader.js';
import { showRepo } from './repo-browser.js';

const uuidPattern = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const revisionPattern = /^[\da-f]{40}$/;

function appLink(page, repo, id) {
  const link = new URL(page.pathname, page);
  link.searchParams.set('repo', repo);
  if (id) link.searchParams.set('projectId', id);
  return link;
}

function dependencies(object, label) {
  if (!object || typeof object !== 'object' || Array.isArray(object)) {
    throw new Error(`Expected named project ${label}.`);
  }
  return Object.entries(object);
}

function projectRefs(references = [], base) {
  if (!Array.isArray(references)) throw new Error('Expected a list of project references.');
  return references.map(ref => {
    if (!ref || ref.repoType !== 'project' || !uuidPattern.test(ref.id) || typeof ref.name !== 'string') {
      throw new Error('Invalid project reference.');
    }
    const url = webUrl(ref.manifest, base);
    if (ref.revision !== undefined && (!revisionPattern.test(ref.revision) || !url.pathname.includes(`/${ref.revision}/`))) {
      throw new Error('Invalid project revision pin.');
    }
    return { ...ref, url };
  });
}

export function openCollection(config, title, base, page) {
  const content = showRepo(title);
  for (const [label, refs] of [
    ['Projects', projectRefs(config.projects, base)],
    ['Sub-projects', projectRefs(config.subprojects, base)],
  ]) {
    if (!refs.length) continue;
    const heading = document.createElement('h2');
    heading.textContent = label;
    const list = document.createElement('ul');
    fillLinks(list, refs, page);
    content.append(heading, list);
  }
}

export function selectProjectModel(config, requestedModel) {
  const models = dependencies(config.models, 'models');
  const selected = requestedModel || config.defaultModel;
  const active = models.find(([key]) => key === selected);
  if (!active) throw new Error('The selected model is not available in this project.');
  const shards = dependencies(config.shards, 'shards').filter(([, ref]) => {
    if (ref?.models === undefined) return true;
    if (!Array.isArray(ref.models) || !ref.models.every(key => models.some(([model]) => model === key))) {
      throw new Error('A shard references an unknown project model.');
    }
    return ref.models.includes(selected);
  });
  return { selected, models, active: active[1], shards: shards.map(([, ref]) => ref), shardKeys: shards.map(([key]) => key) };
}

function fillLinks(list, refs, page) {
  list.replaceChildren();
  for (const ref of refs) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = appLink(page, ref.url, ref.id);
    link.textContent = ref.name;
    row.append(link);
    list.append(row);
  }
}

export function addProjectNavigation(config, model, base, page) {
  const panel = document.querySelector('.site-panel');
  if (model.models.length > 1) {
    const label = document.createElement('label');
    label.className = 'project-model-picker';
    label.textContent = 'Model';
    const picker = document.createElement('select');
    for (const [key, ref] of model.models) picker.add(new Option(ref.name || key, key));
    picker.value = model.selected;
    picker.addEventListener('change', () => {
      const target = new URL(page);
      target.searchParams.set('model', picker.value);
      window.location.assign(target);
    });
    label.append(picker);
    panel.querySelector('.site-heading').before(label);
  }

  const groups = [
    ['Sub-projects', projectRefs(config.subprojects, base)],
    ['Parent projects', projectRefs(config.parents, base)],
    ['Related projects', projectRefs(config.projectLinks, base)],
  ].filter(([, refs]) => refs.length).map(([title, refs]) => {
    const group = document.createElement('nav');
    group.className = 'project-links';
    group.setAttribute('aria-label', title);
    const label = document.createElement('strong');
    label.textContent = title;
    const list = document.createElement('ul');
    group.append(label, list);
    panel.querySelector('.map-credits').before(group);
    return { group, list, refs };
  });

  function showPartLinks(partId, records = []) {
    for (const { group, list, refs } of groups) {
      const visible = refs.filter(({ from }) => {
        if (!from) return true;
        if (from.model) return from.model === model.selected && (!from.partId || from.partId === partId);
        if (from.shard) return records.some(record => record.shard === from.shard
          && (!from.recordId || record.recordId === from.recordId));
        return false;
      });
      fillLinks(list, visible, page);
      group.hidden = !visible.length;
    }
  }
  showPartLinks();
  return showPartLinks;
}
