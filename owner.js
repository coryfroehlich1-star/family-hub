'use strict';
/* Owner screens: the two owners edit supplies and the family plan, then publish for everyone.
   The GitHub key stays on the owner's phone, locked with the owner passcode. */
const REPO = location.hostname.split('.')[0] + '/family-hub';
const BRANCH = 'gh-pages';
let owner = null;   // { token } while signed in

async function github(path, options = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...options, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + owner.token, Accept: 'application/vnd.github+json', ...(options.headers || {}) },
  });
  if (!r.ok) throw Object.assign(new Error('github ' + r.status), { status: r.status });
  return r;
}
async function ownerSecret(code) {
  const box = { salt: data.owner.salt, iterations: data.owner.iterations };
  return derive(code, box);
}
async function signIn(code, pasted) {
  const secret = await ownerSecret(code);
  const check = b64(await crypto.subtle.digest('SHA-256', secret));
  if (check !== data.owner.check) throw new Error('passcode');
  const key = await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const saved = store.get('owner');
  let token = pasted;
  if (!token) {
    if (!saved) throw new Error('nokey');
    token = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(saved.iv) }, key, bytes(saved.token)));
  }
  owner = { token };
  try {
    const repo = await (await github('')).json();
    if (!repo.permissions || !repo.permissions.push) throw new Error('readonly');
  } catch (e) { owner = null; throw e; }
  const iv = random(12);
  store.set('captain', true);
  store.set('owner', { iv: b64(iv), token: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(token))) });
}

// Face ID or fingerprint for owners: the saved GitHub key is locked by it, so no passcode is needed.
async function ownerBioOn() {
  let id = store.get('bio')?.id, secret = id && secretFrom(await ask(id));
  if (!secret) ({ id, secret } = await register());
  if (!secret) throw new Error('unsupported');
  const iv = random(12);
  store.set('ownerBio', { id, iv: b64(iv), token: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(secret, 'encrypt'), new TextEncoder().encode(owner.token))) });
}
async function ownerBioSignIn() {
  const saved = store.get('ownerBio');
  const key = await aes(secretFrom(await ask(saved.id)), 'decrypt');
  owner = { token: new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(saved.iv) }, key, bytes(saved.token))) };
  try {
    const repo = await (await github('')).json();
    if (!repo.permissions || !repo.permissions.push) throw new Error('readonly');
  } catch (e) { owner = null; throw e; }
}
function ownerBioCard() {
  const slot = el('div', {});
  canBio().then(yes => {
    if (!yes) return;
    const note = p('', 'dim');
    if (store.get('ownerBio')) return slot.append(button('Stop using Face ID or fingerprint for owner sign-in', () => { store.set('ownerBio', null); show('edit'); }));
    slot.append(card(h('h3', 'Sign in with Face ID or fingerprint next time?'),
      el('div', { style: 'margin-top:8px' }, button('Turn on', async () => {
        try { await ownerBioOn(); show('edit'); }
        catch (e) { note.textContent = e.message === 'unsupported' ? 'This phone can’t do that here. Keep using the passcode.' : 'It wasn’t turned on. You can try again.'; }
      }, 'light')), note));
  });
  return slot;
}

function ownerSignIn() {
  const code = el('input', { type: 'password', autocomplete: 'off', autocapitalize: 'none' });
  const token = el('input', { type: 'password', autocomplete: 'off', placeholder: store.get('owner') ? 'Saved on this phone' : 'Paste the key' });
  const note = p('', 'dim');
  const go = async () => {
    note.textContent = 'Checking…';
    try { await signIn(code.value, token.value.trim()); await refresh(); show('edit'); }
    catch (e) {
      note.textContent = e.message === 'passcode' ? 'That owner passcode isn’t right.'
        : e.message === 'nokey' ? 'Paste the GitHub key the first time on this phone.'
        : e.status === 401 || e.status === 404 || e.message === 'readonly' ? 'That GitHub key can’t change this site. Check it, or paste a new one.'
        : 'Couldn’t reach GitHub. You need internet to sign in.';
    }
  };
  const quick = store.get('ownerBio') && button('Sign in with Face ID or fingerprint', async () => {
    note.textContent = '';
    try { await ownerBioSignIn(); await refresh(); show('edit'); }
    catch (e) { note.textContent = e.status ? 'Your saved GitHub key no longer works. Sign in with the passcode and paste a new one.' : 'That didn’t work. Try again, or use the passcode.'; }
  }, 'light');
  app.replaceChildren(header('Owner sign-in'), p('Only for the two people who keep this up to date.', 'dim'),
    ...(quick ? [quick] : []),
    card(el('label', { className: 'f' }, 'Owner passcode', code), el('p', {}),
      el('label', { className: 'f' }, 'GitHub key (first time on this phone)', token), el('p', {}), button('Sign in', go, 'light'), note));
}

// ---- the draft ----
// Only the parts an owner changed are kept, so two owners editing different parts don't undo each other.
const draft = () => store.get('draft', {});
function section(key, from = data) {
  const [kind, name] = key.split(':');
  if (kind === 'have' || kind === 'need') return (from.supplies[kind].find(g => g[0] === name) || [name]).slice(1);
  if (kind === 'level') return [from.supplies.levels[+name].have];
  if (kind === 'photo') return [from.photos?.[name] || ''];
  if (kind === 'links') return from.links || [];
  if (kind === 'checkin') return from.checkin || [];
  if (kind === 'roster') return from.roster || [];
  if (kind === 'pulse') return from.pulse || PULSE;
  if (kind === 'power') return [from.powerWater ? JSON.stringify(from.powerWater) : ''];
  if (name === 'intro') return [from.flyer.intro];
  return from.flyer.sections[+name].slice(1);
}
const current = key => draft()[key] ?? section(key);
function change(key, lines) {
  const d = draft();
  if (JSON.stringify(lines) === JSON.stringify(section(key))) delete d[key]; else d[key] = lines;
  store.set('draft', d);
}
function label(key) {
  const [kind, name] = key.split(':');
  if (kind === 'have') return name;
  if (kind === 'need') return 'Still need: ' + name;
  if (kind === 'level') return data.supplies.levels[+name].label + ' on hand';
  if (kind === 'photo') return 'Photo: ' + name;
  if (kind === 'links') return 'Links and videos';
  if (kind === 'checkin') return 'Who gets check-ins';
  if (kind === 'roster') return 'Names on family status';
  if (kind === 'pulse') return 'World Pulse headlines';
  if (kind === 'power') return 'Power and water plan';
  return name === 'intro' ? 'Family plan: opening' : 'Family plan: ' + data.flyer.sections[+name][0];
}
const number = s => parseFloat(String(s).replace(/,/g, ''));
function applyDraft(target) {
  for (const [key, lines] of Object.entries(draft())) {
    const [kind, name] = key.split(':');
    if (kind === 'have' || kind === 'need') {
      const i = target.supplies[kind].findIndex(g => g[0] === name);
      if (i >= 0) target.supplies[kind][i] = [name, ...lines]; else target.supplies[kind].push([name, ...lines]);
    } else if (kind === 'level') {
      const l = target.supplies.levels[+name], have = number(lines[0]), need = number(l.need);
      l.have = have.toLocaleString('en-US');
      l.part = Math.min(1, have / need);
      l.days = String(Math.round(have / need * number(target.supplies.days) * 10) / 10);
      l.short = Math.max(0, Math.round(need - have)).toLocaleString('en-US');
    } else if (kind === 'photo') {
      target.photos = { ...target.photos };
      if (lines[0]) target.photos[name] = lines[0]; else delete target.photos[name];
    } else if (kind === 'links') target.links = lines;
    else if (kind === 'checkin') target.checkin = lines;
    else if (kind === 'roster') target.roster = lines;
    else if (kind === 'power') target.powerWater = JSON.parse(lines[0]);
    else if (kind === 'pulse') { target.pulse = lines; target.pulseDate = new Date().toLocaleDateString('en-CA'); }
    else if (name === 'intro') target.flyer.intro = lines.join(' ');
    else target.flyer.sections[+name] = [target.flyer.sections[+name][0], ...lines];
  }
  if (Object.keys(draft()).some(k => /^(have|need|level):/.test(k))) target.supplies.asOf = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  target.published = new Date().toISOString();
  return target;
}

// ---- publishing ----
async function latest() {
  const { sha } = await (await github(`/contents/data.json?ref=${BRANCH}`)).json();
  const box = await (await github(`/git/blobs/${sha}`, { headers: { Accept: 'application/vnd.github.raw+json' } })).json();
  return { sha, box };
}
async function publish() {
  const { sha, box } = await latest();
  const next = applyDraft(await open(familyKey, box));
  const key = await crypto.subtle.importKey('raw', familyKey, 'AES-GCM', false, ['encrypt']);
  const iv = random(12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(next))));
  let text = '';
  for (let i = 0; i < sealed.length; i += 0x8000) text += String.fromCharCode(...sealed.subarray(i, i + 0x8000));
  const file = JSON.stringify({ salt: box.salt, iterations: box.iterations, iv: b64(iv), data: btoa(text) });
  await github('/contents/data.json', { method: 'PUT', body: JSON.stringify({ message: 'Owner update', sha, branch: BRANCH, content: btoa(file) }) });
  data = next;
  store.set('draft', {});
}
/** Signed-in owners start from what is published now, not from this phone's saved copy. */
async function refresh() {
  try { data = await open(familyKey, (await latest()).box); return true; } catch { return false; }
}

// ---- screens ----
const link = (title, note, to) => row(title, note, to);
function editMenu() {
  const changes = Object.keys(draft());
  const note = p('', 'dim');
  const send = el('button', { type: 'button', className: 'light', textContent: 'Publish to everyone', style: 'width:100%', disabled: !changes.length });
  send.onclick = async () => {
    send.disabled = true; note.textContent = 'Publishing…';
    try { await publish(); show('edit'); app.append(card(p('Published. Others get it the next time they open with internet. It can take a few minutes.'))); }
    catch (e) {
      send.disabled = false;
      note.textContent = e.status === 409 ? 'The other owner just published. Tap Publish again.' : 'Not published. Check your internet and try again. Your changes are saved.';
    }
  };
  app.replaceChildren(header('Edit'), p('Changes stay on your phone until you publish.', 'dim'), ownerBioCard(),
    link('What we have', 'Add, change or remove supplies', 'edit/have'),
    link('Still need', 'Check things off as we get them', 'edit/need'),
    link('Family plan', 'Change the wording or directions', 'edit/flyer'),
    link('Family photos', 'Add the pictures people send you', 'edit/photos'),
    link('Links and videos', 'Add pages and videos for everyone', 'edit/links'),
    link('Power and water plan', 'Add or update it from a plan file', 'edit/power'),
    link('World Pulse', 'Change the headlines on the family dashboard', 'edit/pulse'),
    link('Who gets check-ins', 'The only people texted by I’m safe and On my way', 'edit/checkin'),
    card(h('h3', changes.length ? `${changes.length} ${changes.length === 1 ? 'change' : 'changes'} not published` : 'Nothing to publish'),
      ...changes.map(k => p(label(k), 'dim')), send, note,
      data.published && p('Last published ' + new Date(data.published).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), 'dim'),
      changes.length > 0 && button('Throw away my changes', () => { if (confirm('Throw away your unpublished changes?')) { store.set('draft', {}); show('edit'); } })));
}
const back2 = (title, to) => el('div', { className: 'top' }, button('‹ Back', () => show(to)), h('h1', title));

function pick(kind) {
  const groups = data.supplies[kind];
  const totals = kind === 'have' ? data.supplies.levels.map((l, i) => {
    const input = el('input', { type: 'text', inputMode: 'decimal', value: current('level:' + i)[0] });
    input.onchange = () => { if (number(input.value) >= 0) change('level:' + i, [input.value.trim()]); else input.value = current('level:' + i)[0]; };
    return el('label', { className: 'f' }, `${l.label} on hand, ${l.unit}`, input);
  }) : [];
  app.replaceChildren(back2(kind === 'have' ? 'What we have' : 'Still need', 'edit'),
    ...groups.map(g => link(g[0], current(kind + ':' + g[0]).length + ' items', `edit/${kind}:${g[0]}`)),
    ...(totals.length ? [card(h('h3', 'Totals'), p('These drive the days of water and food.', 'dim'), ...totals)] : []));
}
function editList(key) {
  const [kind] = key.split(':');
  const lines = current(key);
  const split = line => { const i = line.indexOf(': '); return kind === 'have' && i > 0 ? [line.slice(0, i), line.slice(i + 2)] : [line, '']; };
  const join = (name, amount) => amount ? `${name}: ${amount}` : name;
  const save = next => { change(key, next); show('edit/' + key); };
  const rows = lines.map((line, i) => {
    const [name, amount] = split(line);
    const box = el('div', { style: 'display:flex;gap:8px;align-items:center;padding:6px 0' });
    const view = () => box.replaceChildren(el('span', { style: 'flex:1' }, name, amount && el('div', { className: 'dim', textContent: amount })), button('Edit', edit));
    const edit = () => {
      const a = el('input', { type: 'text', value: name }), b = kind === 'have' ? el('input', { type: 'text', value: amount, placeholder: 'How much' }) : null;
      box.replaceChildren(el('div', { style: 'flex:1;display:flex;flex-direction:column;gap:6px' }, a, b,
        el('div', { style: 'display:flex;gap:8px' },
          button('Save', () => { if (a.value.trim()) save(lines.map((l, n) => n === i ? join(a.value.trim(), b ? b.value.trim() : '') : l)); }, 'light'),
          button(kind === 'need' ? 'Got it' : 'Remove', () => save(lines.filter((_, n) => n !== i))))));
    };
    view();
    return box;
  });
  const a = el('input', { type: 'text', placeholder: 'Name' }), b = kind === 'have' ? el('input', { type: 'text', placeholder: 'Amount' }) : null;
  app.replaceChildren(back2(key.slice(key.indexOf(':') + 1), 'edit/' + kind), card(...rows),
    card(el('label', { className: 'f' }, 'New item', a), b && el('p', {}), b && el('label', { className: 'f' }, 'How much', b), el('p', {}),
      button('Add', () => { if (a.value.trim()) save([...lines, join(a.value.trim(), b ? b.value.trim() : '')]); }, 'light')));
}
function editPlan() {
  const keys = ['flyer:intro', ...data.flyer.sections.map((_, i) => 'flyer:' + i)];
  app.replaceChildren(back2('Family plan', 'edit'), p('One paragraph or step per line. It saves as you type.', 'dim'),
    ...keys.map((key, i) => {
      const box = el('textarea', { value: current(key).join('\n') });
      box.oninput = () => change(key, box.value.split('\n').map(s => s.trim()).filter(Boolean));
      return card(h('h3', i ? data.flyer.sections[i - 1][0] : 'Opening'), box);
    }));
}
// A square 200 pixel copy from the middle of the picture, small enough to travel with the plan.
async function squarePhoto(file) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(picture.width, picture.height), canvas = el('canvas', { width: 200, height: 200 });
  canvas.getContext('2d').drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, 200, 200);
  return canvas.toDataURL('image/jpeg', 0.8);
}
function editPhotos() {
  const names = [...new Set([...Object.keys(data.photos || {}), ...Object.keys(draft()).filter(k => k.startsWith('photo:')).map(k => k.slice(6))])];
  const note = p('', 'dim');
  const name = el('input', { type: 'text', placeholder: 'Name, spelled as in contacts', maxLength: 40 });
  const file = el('input', { type: 'file', accept: 'image/*', ariaLabel: 'Choose a photo' });
  file.onchange = async () => {
    const who = name.value.trim();
    if (!who) { note.textContent = 'Type the name first, then choose the photo.'; file.value = ''; return; }
    try { change('photo:' + who, [await squarePhoto(file.files[0])]); show('edit/photos'); }
    catch { note.textContent = 'That picture couldn’t be read. Try another.'; }
  };
  app.replaceChildren(back2('Family photos', 'edit'), p('Only add a photo the person sent you or agreed to. Everyone in the family will see it.', 'dim'),
    ...names.filter(n => current('photo:' + n)[0]).map(n => card(el('div', { className: 'person' },
      el('img', { className: 'face', src: current('photo:' + n)[0], alt: '', style: 'width:56px;height:56px' }), h('b', n),
      button('Remove', () => { change('photo:' + n, ['']); show('edit/photos'); })))),
    card(el('label', { className: 'f' }, 'Name', name), el('p', {}), el('label', { className: 'f' }, 'Photo', file), note));
}
function editLinks() {
  const lines = current('links');
  const save = next => { change('links', next); show('edit/links'); };
  const title = el('input', { type: 'text', placeholder: 'What it is', maxLength: 60 });
  const url = el('input', { type: 'url', placeholder: 'https://', autocapitalize: 'none' });
  const note = p('', 'dim');
  app.replaceChildren(back2('Links and videos', 'edit'), p('Paste a web page or video address. Publish when you’re done.', 'dim'),
    ...lines.map((line, i) => card(h('h3', splitLink(line)[0]), p(splitLink(line)[1], 'dim'), button('Remove', () => save(lines.filter((_, n) => n !== i))))),
    card(el('label', { className: 'f' }, 'Title', title), el('p', {}), el('label', { className: 'f' }, 'Address', url), el('p', {}),
      button('Add', () => {
        const to = url.value.trim();
        if (!title.value.trim() || !/^https:\/\/\S+$/i.test(to)) return note.textContent = 'Enter a title and an address that starts with https://';
        save([...lines, title.value.trim() + ' ' + to]);
      }, 'light'), note));
}
function editPulse() {
  const lines = current('pulse');
  const save = next => { change('pulse', next); show('edit/pulse'); };
  const kind = el('input', { type: 'text', placeholder: 'Conflict, Cyber, Weather…', maxLength: 30 });
  const what = el('input', { type: 'text', placeholder: 'One short sentence', maxLength: 140 });
  const note = p('', 'dim');
  app.replaceChildren(back2('World Pulse', 'edit'), p('Remove old headlines, add new ones, then publish. The date updates itself.', 'dim'),
    ...lines.map((line, i) => card(p(line), button('Remove', () => save(lines.filter((_, n) => n !== i))))),
    card(el('label', { className: 'f' }, 'Kind', kind), el('p', {}), el('label', { className: 'f' }, 'Headline', what), el('p', {}),
      button('Add', () => {
        if (!kind.value.trim() || !what.value.trim()) return note.textContent = 'Fill in both boxes.';
        save([...lines, kind.value.trim() + ': ' + what.value.trim()]);
      }, 'light'), note));
}
function editRoster() {
  const lines = current('roster');
  const save = next => { change('roster', next); show('edit/roster'); };
  const name = el('input', { type: 'text', placeholder: 'Name, as typed under My details', maxLength: 40 });
  app.replaceChildren(back2('Family status names', 'edit'), p('These names always show on Home, even before they check in. Publish when you’re done.', 'dim'),
    ...lines.map((line, i) => card(h('h3', line), button('Remove', () => save(lines.filter((_, n) => n !== i))))),
    card(el('label', { className: 'f' }, 'Name', name), el('p', {}), button('Add', () => { if (name.value.trim()) save([...lines, name.value.trim()]); }, 'light')));
}
function editCheckIn() {
  const lines = current('checkin');
  const save = next => { change('checkin', next); show('edit/checkin'); };
  const name = el('input', { type: 'text', placeholder: 'Name', maxLength: 60 });
  const phone = el('input', { type: 'tel', placeholder: '555-555-5555', maxLength: 30 });
  const note = p('', 'dim');
  app.replaceChildren(back2('Who gets check-ins', 'edit'), p('When someone taps I’m safe or On my way, only these people are texted. Publish when you’re done.', 'dim'),
    ...lines.map((line, i) => card(h('h3', line), button('Remove', () => save(lines.filter((_, n) => n !== i))))),
    card(el('label', { className: 'f' }, 'Name', name), el('p', {}), el('label', { className: 'f' }, 'Phone number', phone), el('p', {}),
      button('Add', () => {
        if (!name.value.trim() || !numberIn(phone.value)) return note.textContent = 'Enter a name and a phone number.';
        save([...lines, name.value.trim() + ' ' + phone.value.trim()]);
      }, 'light'), note));
}
// The plan arrives as a file, so its details are only ever stored locked.
function editPower() {
  const note = p(draft()['power:plan'] ? 'Plan file ready. Go back and publish.' : '', 'dim');
  const file = el('input', { type: 'file', accept: '.json,application/json', ariaLabel: 'Choose the plan file' });
  file.onchange = async () => {
    try {
      const plan = JSON.parse(await file.files[0].text());
      const listed = ['facts', 'maps', 'safety', 'costs', 'steps', 'buy'];
      if (typeof plan.intro !== 'string' || !listed.every(k => Array.isArray(plan[k])) || !plan.power?.bars || !plan.water?.need) throw 0;
      if (!plan.maps.every(m => String(m[1]).startsWith('data:image/'))) throw 0;
      change('power:plan', [JSON.stringify(plan)]);
      note.textContent = 'Plan file ready. Go back and publish.';
    } catch { note.textContent = 'That isn’t a plan file.'; }
  };
  app.replaceChildren(back2('Power and water plan', 'edit'), card(h('h3', 'Choose the plan file'), file, note));
}
function ownerScreen(next) {
  if (next === 'owner' || !owner) return ownerSignIn();
  const what = next.slice(5);
  if (!what) editMenu();
  else if (what === 'have' || what === 'need') pick(what);
  else if (what === 'flyer') editPlan();
  else if (what === 'photos') editPhotos();
  else if (what === 'links') editLinks();
  else if (what === 'checkin') editCheckIn();
  else if (what === 'roster') editRoster();
  else if (what === 'pulse') editPulse();
  else if (what === 'power') editPower();
  else editList(what);
}
