// A stand-in for vibFolio's side of the door, for trying a mod locally.
//
// It answers the SDK's hello with a port, exactly as vibFolio does, and then
// answers every call from a sample builder's data: a method vibFolio does not
// have is `unknown_method`, a permission the manifest did not ask for (or that
// is unticked here) is `not_permitted`, and a prepared entry or message opens
// a dialog that stands in for vibFolio's own. Storage lives in this page and
// is gone when it closes.

const $ = (id) => document.getElementById(id);
const policy = await (await fetch('policy.json')).json();
const manifest = await (await fetch('manifest.json')).json().catch(() => ({}));
const { origin: modOrigin, problems } = await (await fetch('mod-origin')).json();

// ─────────────────────────── the sample builder ───────────────────────────

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const now = Date.now();
const ago = (ms) => new Date(now - ms).toISOString();

const ME = { id: '6f1c2a54-8d0e-4b7a-9a31-2f5d7c9e1b40', handle: 'maya', name: 'Maya Okafor', avatarUrl: null, path: '/maya' };

const PROJECTS = [
  { id: '0b7e4c1a-2f63-4d8e-b5a9-7c1d3e2f4a60', name: 'Tidepool', slug: 'tidepool', tagline: 'A tide-chart app for surfers who hate ads', stage: 'building', entries: 41, followers: 128, path: '/maya/tidepool' },
  { id: '3d9a6e2b-7c14-4f0a-8e5d-1b2c3a4d5e70', name: 'Orbit', slug: 'orbit', tagline: 'Shared reading lists that stay small', stage: 'beta', entries: 17, followers: 54, path: '/maya/orbit' },
  { id: '8e2f5a3c-1d47-4b6e-9c0a-5d4e3f2a1b80', name: 'Ledgerline', slug: 'ledgerline', tagline: 'Receipts to a spreadsheet, nothing else', stage: 'idea', entries: 3, followers: 9, path: '/maya/ledgerline' },
];

const project = (p) => ({ id: p.id, name: p.name, slug: p.slug, stage: p.stage, handle: 'maya' });

function entry(id, p, number, body, at, extra = {}) {
  const code = p ? `${p.slug.toUpperCase()}/${String(number).padStart(3, '0')}` : null;
  return {
    id,
    code,
    path: p ? `/maya/${p.slug}/${number}` : `/e/${id}`,
    body,
    milestone: null,
    stageTo: null,
    stuck: false,
    postedAt: at,
    likes: 0,
    comments: 0,
    builder: { handle: 'maya', name: 'Maya Okafor' },
    draftedBy: null,
    project: p ? project(p) : null,
    ...extra,
  };
}

const [tide, orbit] = PROJECTS;
// One entry a day for the last five days, a gap, then two more — so a streak is five.
const MINE = [
  entry('e0000000-0000-4000-8000-000000000041', tide, 41, 'Swell height now reads from the buoy feed instead of the forecast. Two sources disagreed by a metre at Ocean Beach this morning; the buoy was right.', ago(2 * HOUR), { likes: 6, comments: 2 }),
  entry('e0000000-0000-4000-8000-000000000040', tide, 40, 'Dark mode for the chart. The tide line was unreadable on black, so it gets its own colour now.', ago(DAY + 3 * HOUR), { likes: 4 }),
  entry('e0000000-0000-4000-8000-000000000017', orbit, 17, 'Opened the beta to the first twenty readers.', ago(2 * DAY + 5 * HOUR), { milestone: 'Opened the beta', stageTo: 'beta', likes: 19, comments: 7 }),
  entry('e0000000-0000-4000-8000-000000000039', tide, 39, 'Stuck: the harbour API rate-limits at 60 calls an hour and I need one per spot. Caching per region?', ago(3 * DAY + 1 * HOUR), { stuck: true, comments: 4 }),
  entry('e0000000-0000-4000-8000-000000000038', tide, 38, 'Rewrote the spot picker. It was three screens; it is one now.', ago(4 * DAY + 6 * HOUR), { likes: 3 }),
  entry('e0000000-0000-4000-8000-000000000037', tide, 37, 'First version of the weekly tide summary email. Nobody asked for it yet.', ago(7 * DAY), { likes: 1 }),
  entry('e0000000-0000-4000-8000-000000000016', orbit, 16, 'Lists cap at twelve books. That is the product.', ago(9 * DAY), { likes: 8, comments: 1 }),
];

const OTHERS = [
  { ...entry('e0000000-0000-4000-8000-0000000000a1', null, 0, 'Shipped the offline mode for Fieldnote. The whole app fits in 180 KB now.', ago(40 * 60 * 1000), { likes: 11 }), builder: { handle: 'lena', name: 'Lena Voss' } },
  { ...entry('e0000000-0000-4000-8000-0000000000a2', null, 0, 'Asked Claude to write the migration and it wrote a good one. Reading it line by line anyway.', ago(5 * HOUR), { likes: 3 }), builder: { handle: 'noor', name: 'Noor Haddad' } },
];

const FEED = [...MINE, ...OTHERS].sort((a, b) => (a.postedAt < b.postedAt ? 1 : -1));

const AIDE = {
  lines: [
    { verb: 'aide_comment', said: 'commented', outcome: 'ok', at: ago(1 * HOUR) },
    { verb: 'aide_message', said: 'sent a message', outcome: 'ok', at: ago(3 * HOUR) },
    { verb: 'aide_comment', said: 'commented', outcome: 'ok', at: ago(5 * HOUR) },
    { verb: 'record_observation', said: 'wrote down something it noticed about you', outcome: 'ok', at: ago(7 * HOUR) },
    { verb: 'aide_comment', said: 'commented', outcome: 'refused', at: ago(9 * HOUR) },
    { verb: 'submit_turn', said: 'handed back a turn', outcome: 'ok', at: ago(11 * HOUR) },
  ],
  more: false,
};

const PAGE = 20;
function pageOf(list, before) {
  const start = before ? Math.max(0, list.findIndex((item) => item.id === before) + 1) : 0;
  const items = list.slice(start, start + PAGE);
  return { entries: items, before: start + PAGE < list.length ? items[items.length - 1].id : null };
}

// ─────────────────────────── storage ───────────────────────────

const boxes = { private: new Map(), shared: new Map() };
const box = (params) => boxes[params && params.shared ? 'shared' : 'private'];

// ─────────────────────────── the door ───────────────────────────

const asked = new Set(Array.isArray(manifest.permissions) ? manifest.permissions : []);
const granted = new Set(asked);

class Refused extends Error {
  constructor(code, message) {
    super(message ?? policy.errors[code]);
    this.code = code;
  }
}

function allowed(method, params) {
  const need = policy.methods[method].permission;
  if (need === null) return true;
  if (need === 'storage') return granted.has(params && params.shared ? 'storage.shared' : 'storage.private');
  return granted.has(need);
}

let asking = false;

async function answer(method, params) {
  if (!Object.prototype.hasOwnProperty.call(policy.methods, method)) throw new Refused('unknown_method');
  if (!allowed(method, params)) throw new Refused('not_permitted');
  const p = params ?? {};

  switch (method) {
    case 'me.read':
      return ME;
    case 'feed.read':
      return pageOf(FEED, p.before);
    case 'entries.read': {
      if (p.ids) return { entries: FEED.filter((item) => p.ids.includes(item.id)), before: null };
      if (p.project) return pageOf(MINE.filter((item) => item.project && item.project.id === p.project), p.before);
      if (p.author) {
        const handle = String(p.author).replace(/^@/, '').toLowerCase();
        return pageOf(FEED.filter((item) => item.builder.handle === handle), p.before);
      }
      throw new Refused('bad_params', 'Name exactly one of author, project or ids.');
    }
    case 'projects.read':
      if (p.handle && String(p.handle).replace(/^@/, '').toLowerCase() !== 'maya') return { projects: [] };
      return { projects: PROJECTS };
    case 'aide.activity.read':
      return AIDE;
    case 'storage.get':
      return { value: box(p).has(p.key) ? structuredClone(box(p).get(p.key)) : null };
    case 'storage.set': {
      const size = new TextEncoder().encode(JSON.stringify(p.value)).length;
      if (size > policy.limits.value) throw new Refused('failed', `A value is at most ${policy.limits.value / 1024} KB.`);
      box(p).set(p.key, structuredClone(p.value));
      return { saved: true };
    }
    case 'storage.delete':
      return { deleted: box(p).delete(p.key) };
    case 'storage.list':
      return {
        keys: [...box(p).entries()]
          .filter(([key]) => key.startsWith(p.prefix ?? ''))
          .map(([key, value]) => ({ key, bytes: JSON.stringify(value).length, updatedAt: new Date().toISOString() })),
      };
    case 'entry.prepare':
    case 'message.prepare': {
      if (asking) throw new Refused('busy');
      asking = true;
      try {
        const yes = await ask(method, p);
        if (method === 'entry.prepare') return yes ? { posted: true, entryId: crypto.randomUUID() } : { posted: false };
        return yes ? { sent: true, conversationId: crypto.randomUUID() } : { sent: false };
      } finally {
        asking = false;
      }
    }
    case 'ui.toast':
      toast(`${manifest.name ?? 'The mod'}: ${p.text}`);
      return { shown: true };
    case 'nav.go':
      toast(`vibFolio would open ${p.path}`);
      return { going: true };
  }
  throw new Refused('unknown_method');
}

function ask(method, params) {
  const entry = method === 'entry.prepare';
  const project = entry && params.project ? PROJECTS.find((p) => p.id === params.project) : null;
  $('ask-head').textContent = entry
    ? `${manifest.name ?? 'A mod'} wrote an entry for you to post${project ? ` in ${project.name}` : ''}`
    : `${manifest.name ?? 'A mod'} wrote a message to @${String(params.to).replace(/^@/, '')}`;
  $('ask-body').textContent = params.body ?? '';
  $('ask-meta').textContent = entry && params.milestone ? `Milestone: ${params.milestone}` : 'Nothing is posted until you press the button.';
  $('ask-yes').textContent = entry ? 'Post entry' : 'Send';
  const dialog = $('ask');
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => dialog.addEventListener('close', () => resolve(dialog.returnValue === 'yes'), { once: true }));
}

let toastTimer = 0;
function toast(text) {
  const node = $('toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (node.hidden = true), 3200);
}

function logCall(method, params, outcome) {
  const item = document.createElement('li');
  item.textContent = `${method} ${params && Object.keys(params).length ? JSON.stringify(params).slice(0, 80) : ''} → ${outcome}`;
  if (!outcome.startsWith('ok')) item.className = 'refused';
  $('calls').prepend(item);
  console.log(`[preview] ${item.textContent}`);
}

// ─────────────────────────── the frame ───────────────────────────

let frame = null;
let port = null;

window.addEventListener('message', (event) => {
  if (!frame || event.source !== frame.contentWindow || event.origin !== modOrigin) return;
  if (!event.data || event.data.vibfolio !== 'hello') return;
  port?.close();
  const channel = new MessageChannel();
  port = channel.port1;
  port.onmessage = async ({ data }) => {
    if (!data || (typeof data.id !== 'number' && typeof data.id !== 'string') || typeof data.method !== 'string') return;
    const reply = (body) => port.postMessage({ id: data.id, ...body });
    try {
      if (new TextEncoder().encode(JSON.stringify(data.params ?? {})).length > policy.limits.message) throw new Refused('too_large');
      const result = await answer(data.method, data.params);
      logCall(data.method, data.params, 'ok');
      reply({ result });
    } catch (error) {
      const code = error instanceof Refused ? error.code : 'failed';
      logCall(data.method, data.params, `${code} — ${error.message}`);
      reply({ error: { code, message: error.message } });
    }
  };
  frame.contentWindow.postMessage({ vibfolio: 'port', v: policy.protocol }, modOrigin, [channel.port2]);
});

const surfaces = Array.isArray(manifest.surfaces) ? manifest.surfaces : [];
const choices = surfaces.map((surface) =>
  surface.kind === 'rail.button'
    ? { label: `Pop-up from the rail (${surface.label})`, width: surface.width ?? 400, height: surface.height ?? 480, path: 'index.html' }
    : surface.kind === 'page'
      ? { label: `Page ${surface.path}`, width: null, height: 640, path: 'index.html' }
      : { label: 'Overlay', width: null, height: 640, path: 'index.html' },
);
if (!choices.length) choices.push({ label: 'Frame', width: null, height: 640, path: 'index.html' });
for (const [index, choice] of choices.entries()) {
  const option = document.createElement('option');
  option.value = String(index);
  option.textContent = choice.label;
  $('surface').append(option);
}

function load() {
  port?.close();
  port = null;
  const choice = choices[Number($('surface').value) || 0];
  frame = document.createElement('iframe');
  frame.title = `${manifest.name ?? 'The mod'}, a mod`;
  frame.sandbox = policy.sandbox;
  frame.referrerPolicy = 'no-referrer';
  frame.src = `${modOrigin}/${choice.path}`;
  frame.style.width = choice.width ? `${choice.width}px` : '100%';
  frame.style.height = `${choice.height}px`;
  frame.style.colorScheme = $('scheme').value;
  $('slot').replaceChildren(frame);
}

$('name').textContent = `${manifest.name ?? 'Mod'} ${manifest.version ?? ''}`;
$('title').textContent = manifest.name ?? '';
for (const permission of asked) {
  const item = document.createElement('li');
  const label = document.createElement('label');
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = true;
  box.addEventListener('change', () => (box.checked ? granted.add(permission) : granted.delete(permission)));
  label.append(box, ` ${permission}`);
  item.append(label);
  $('grants').append(item);
}
if (!asked.size) $('grants').innerHTML = '<li class="hint">None.</li>';
if (problems.length) {
  $('problems').hidden = false;
  for (const problem of problems) {
    const item = document.createElement('li');
    item.textContent = problem;
    $('problems').append(item);
  }
}
$('scheme').addEventListener('change', load);
$('surface').addEventListener('change', load);
$('reload').addEventListener('click', load);
load();
