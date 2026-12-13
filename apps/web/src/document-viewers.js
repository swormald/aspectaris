import lock from '../document-viewer-lock.json';
import { dependency } from './project-loader.js';

const loaders = {
  async gallery() {
    await import('./generated-document-viewers/gallery/style.css');
    return (await import('./generated-document-viewers/gallery/viewer.js')).renderPublicationGallery;
  },
  async paper() {
    await import('./generated-document-viewers/paper/style.css');
    return (await import('./generated-document-viewers/paper/viewer.js')).renderPublication;
  },
};

export async function documentViewer(ref, base, format, role) {
  const registered = lock[role];
  if (!registered || ref?.id !== registered.id || ref.revision !== registered.revision
    || ref.manifest !== registered.manifest) {
    throw new Error('This document viewer revision is not registered.');
  }
  const { entry } = await dependency(ref, base, 'viewer-document');
  if (!entry.accepts?.includes(format)) throw new Error('This document viewer does not accept the paper database format.');
  return loaders[role]();
}
