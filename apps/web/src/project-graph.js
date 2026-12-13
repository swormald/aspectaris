import { webUrl } from './project-loader.js';
import { createProjectTransitions } from './project-transitions.js';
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

export function readProjectScene(config, legacyModelKey) {
  let model = config.model;
  let selected;
  // Older pinned scene configurations can still open one model at a time.
  if (!model) {
    const models = dependencies(config.models, 'models');
    selected = legacyModelKey || config.defaultModel;
    model = models.find(([key]) => key === selected)?.[1];
  }
  if (!model) throw new Error('The project model is not available.');
  const shards = dependencies(config.shards, 'shards').filter(([, ref]) => {
    if (ref?.models === undefined) return true;
    if (!selected || !Array.isArray(ref.models)) throw new Error('Invalid model scope on a shard.');
    return ref.models.includes(selected);
  });
  return { selected, model, shards: shards.map(([, ref]) => ref), shardKeys: shards.map(([key]) => key) };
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

export function addProjectNavigation(config, selected, base, page) {
  const panel = document.querySelector('.site-panel');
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
    panel.querySelector('.site-card').append(group);
    return { title, group, list, refs };
  });

  const transitions = groups.some(({ title }) => title !== 'Related projects')
    ? createProjectTransitions(document.querySelector('.map-stage'), ref => appLink(page, ref.url, ref.id))
    : undefined;

  function showPartLinks(partId, records = []) {
    const links = new Map();
    for (const { title, group, list, refs } of groups) {
      const visible = refs.filter(({ from }) => {
        if (!from) return true;
        if (from.model && from.model !== selected) return false;
        if (from.partId) return from.partId === partId;
        if (from.model) return true;
        if (from.shard) return records.some(record => record.shard === from.shard
          && (!from.recordId || record.recordId === from.recordId));
        return false;
      });
      links.set(title, visible);
      fillLinks(list, visible, page);
      group.hidden = !visible.length;
    }
    transitions?.update(links.get('Parent projects') || [], links.get('Sub-projects') || []);
  }
  showPartLinks.setZoomReader = transitions?.setZoomReader;
  showPartLinks();
  return showPartLinks;
}
