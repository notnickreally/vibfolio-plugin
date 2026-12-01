// The mod's code. Everything it knows about vibFolio arrives through the SDK,
// which asks vibFolio and gets an answer only for what the builder allowed.

import { connect } from './vibfolio-mod-sdk.js';

const vibfolio = connect();
const $ = (id) => document.getElementById(id);

// Build elements with textContent, never innerHTML: an entry or a project name
// is somebody's words, and words are never markup.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// A sentence for a failed call. `closed` is what every call says when the mod
// is opened outside vibFolio; `not_permitted` means the manifest did not ask.
function said(error) {
  if (error && error.code === 'closed') return 'Open this inside vibFolio to see your own things.';
  if (error && error.code === 'not_permitted') return 'This mod was not given permission for that.';
  return 'That did not load. Try again in a moment.';
}

async function start() {
  try {
    const me = await vibfolio.me();
    $('title').textContent = `Hello, ${me.name}`;
    $('lede').textContent = `@${me.handle}`;
  } catch (error) {
    $('lede').textContent = said(error);
    return;
  }

  try {
    const { projects } = await vibfolio.projects();
    const list = $('projects');
    if (projects.length === 0) {
      list.append(el('li', 'mod-dim', 'No projects yet.'));
      return;
    }
    for (const project of projects) {
      const row = el('li', 'row');
      row.append(el('span', 'row-name', project.name));
      const stage = el('span', 'stage', project.stage);
      stage.dataset.stage = project.stage;
      row.append(stage);
      row.append(el('span', 'row-figure', `${project.entries} entries`));
      list.append(row);
    }
  } catch (error) {
    $('projects').append(el('li', 'mod-dim', said(error)));
  }
}

start();
