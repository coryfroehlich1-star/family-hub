'use strict';
const app = document.getElementById('app');
let data = null, page = 'home', familyKey = null;

const store = {
  get(k, d) { try { const v = localStorage.getItem('fh.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fh.' + k, JSON.stringify(v)); } catch {} },
};
function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  Object.assign(n, props);
  n.append(...kids.filter(k => k !== null && k !== undefined && k !== false));
  return n;
}
const card = (...kids) => el('div', { className: 'card' }, ...kids);
const p = (text, cls) => el('p', { textContent: text, className: cls || '' });
const h = (tag, text) => el(tag, { textContent: text });
const button = (text, onclick, cls) => el('button', { type: 'button', textContent: text, onclick, className: cls || '' });
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));

const calls = () => el('div', { className: 'calls' },
  el('a', { href: 'tel:911' }, 'Emergency', h('b', '911')),
  el('a', { href: 'tel:18002221222' }, 'Poison Help', h('b', '1-800-222-1222')));

// ---- unlocking ----
const locked = () => fetch('data.json').then(r => r.json());

async function open(rawKey, box) {
  familyKey = rawKey;
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(box.iv) }, key, bytes(box.data));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function derive(code, box) {
  const clean = code.toLowerCase().replace(/[^a-z0-9]/g, '');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(box.salt), iterations: box.iterations }, base, 256);
}

function lockScreen(message) {
  const code = el('input', { type: 'text', autocapitalize: 'none', autocomplete: 'off', spellcheck: false, placeholder: 'Words and number' });
  const note = p(message || 'You only need to do this once.', 'dim');
  const go = async () => {
    note.textContent = 'Checking…';
    try {
      const box = await locked(), key = await derive(code.value, box);
      data = await open(key, box);
      // With Face ID on, the key is only kept in its locked form.
      if (!store.get('bio')?.key) store.set('key', b64(key));
      show(store.get('me') ? 'home' : 'setup');
    } catch { note.textContent = 'That code didn’t open it. Check the spelling and try again.'; }
  };
  code.onkeydown = e => { if (e.key === 'Enter') go(); };
  app.replaceChildren(h('h1', 'Family Hub'), calls(),
    card(el('label', { className: 'f' }, 'Family passcode', code), el('p', {}, button('Open', go, 'light')), note));
}

// ---- Face ID / fingerprint ----
const random = n => crypto.getRandomValues(new Uint8Array(n));
const prfSalt = new TextEncoder().encode('family-hub-unlock');
const canBio = async () => !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
const ask = id => navigator.credentials.get({ publicKey: {
  challenge: random(32), userVerification: 'required', timeout: 60000,
  allowCredentials: [{ type: 'public-key', id: bytes(id), transports: ['internal'] }],
  extensions: { prf: { eval: { first: prfSalt } } } } });
const secretFrom = cred => (cred.getClientExtensionResults().prf || {}).results?.first;
const aes = (raw, use) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [use]);

async function register() {
  const made = await navigator.credentials.create({ publicKey: {
    challenge: random(32), rp: { name: 'Family Hub' }, user: { id: random(16), name: 'Family Hub', displayName: 'Family Hub' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
    extensions: { prf: { eval: { first: prfSalt } } }, timeout: 60000 } });
  const id = b64(made.rawId);
  let secret = secretFrom(made);
  if (!secret && made.getClientExtensionResults().prf?.enabled) secret = secretFrom(await ask(id));
  return { id, secret };
}
async function bioOn() {
  const { id, secret } = await register();
  const bio = { id };
  // Where the phone supports it, the saved key is itself locked by the fingerprint or face.
  if (secret) {
    const iv = random(12);
    bio.iv = b64(iv);
    bio.key = b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(secret, 'encrypt'), bytes(store.get('key'))));
    store.set('key', null);
  }
  store.set('bio', bio);
}
async function bioOff() {
  // Turning it off needs the key back, so it asks once more.
  const bio = store.get('bio');
  if (bio.key) store.set('key', b64(await bioKey(bio)));
  else await ask(bio.id);
  store.set('bio', null);
}
async function bioKey(bio) {
  const cred = await ask(bio.id);
  if (!bio.key) return bytes(store.get('key'));
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(bio.iv) }, await aes(secretFrom(cred), 'decrypt'), bytes(bio.key));
}
function bioScreen() {
  const note = p('', 'dim');
  const go = async () => {
    note.textContent = '';
    try {
      const bio = store.get('bio');
      data = await open(await bioKey(bio), await locked());
      show(store.get('me') ? 'home' : 'setup');
    } catch { note.textContent = 'That didn’t unlock it. Try again, or use the passcode.'; }
  };
  app.replaceChildren(h('h1', 'Family Hub'), calls(),
    card(el('div', { style: 'display:flex;flex-direction:column;gap:10px' },
      button('Unlock with Face ID or fingerprint', go, 'light'), button('Use passcode instead', () => lockScreen()), note)));
}
function bioCard() {
  const slot = el('div', {});
  canBio().then(yes => {
    if (!yes || store.get('bio') || store.get('bioNo')) return;
    const note = p('', 'dim');
    slot.append(card(h('h3', 'Open with Face ID or fingerprint?'),
      el('div', { style: 'display:flex;gap:8px;margin-top:8px' },
        button('Turn on', async () => { try { await bioOn(); slot.replaceChildren(card(p('Turned on.'))); } catch { note.textContent = 'It wasn’t turned on. You can try again.'; } }, 'light'),
        button('Not now', () => { store.set('bioNo', true); slot.replaceChildren(); })), note));
  });
  return slot;
}

// ---- setup ----
function setup() {
  const me = store.get('me', { name: '', home: '', town: '', people: [] });
  const field = (label, hint, value) => {
    const input = el('input', { type: 'text', value, placeholder: hint, maxLength: 120 });
    return [el('label', { className: 'f' }, label, input), input];
  };
  const [nameL, name] = field('Your name', 'First name', me.name);
  const [homeL, home] = field('Home address', 'Street, town, ZIP', me.home);
  const [townL, town] = field('Town for weather', 'Town, state', me.town);
  const list = el('div', { style: 'display:flex;flex-direction:column;gap:12px' });
  const people = [];
  const add = value => {
    const [l, i] = field('Emergency contact ' + (people.length + 1) + (people.length ? '' : ' (gets the Call button on Home)'), 'Name and number', value);
    people.push(i); list.append(l);
  };
  me.people.forEach(add);
  while (people.length < 2) add('');
  app.replaceChildren(store.get('me') ? header('My details') : h('h1', 'Family Hub'), p('Make it yours. This stays on your phone.'), nameL, homeL, townL, list,
    el('div', {}, button('Add another', () => add(''))),
    card(h('h3', 'Already filled in'), ...['Family meeting place: ' + data.meetingPlace, 'Meet-up plan and family jobs', 'Directions and maps', 'Area emergency numbers'].map(t => p('✓  ' + t))),
    button('Finish setup', () => {
      store.set('me', { name: name.value.trim(), home: home.value.trim(), town: town.value.trim(), people: people.map(i => i.value.trim()).filter(Boolean) });
      if (town.value.trim() !== me.town) store.set('place', null);
      show(trail.includes('me') ? 'me' : 'home');
    }, 'light'),
    ...(store.get('bio') ? [button('Turn off Face ID or fingerprint', async e => { try { await bioOff(); e.target.remove(); } catch {} })] : []));
}

// ---- weather ----
const states = Object.fromEntries('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'
  .split(',').map(s => [s.slice(0, 2), s.slice(3)]));
async function weather(slot) {
  const me = store.get('me');
  if (!me || !me.town) return;
  try {
    let place = store.get('place');
    if (!place) {
      const [town, rest = ''] = me.town.split(',');
      const st = rest.replace(/\d/g, '').trim();
      const found = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=20&countryCode=US&name=' + encodeURIComponent(town.trim()))).json();
      const want = (states[st.toUpperCase()] || st).toLowerCase();
      const hit = (found.results || []).find(r => !want || (r.admin1 || '').toLowerCase() === want);
      if (!hit) return;
      place = { lat: hit.latitude, lon: hit.longitude };
      store.set('place', place);
    }
    const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}&current=temperature_2m&temperature_unit=fahrenheit`)).json();
    slot.textContent = Math.round(w.current.temperature_2m) + '°';
  } catch {}
}

// ---- pages ----
function row(title, note, to) {
  return el('button', { type: 'button', className: 'row', onclick: () => show(to) },
    el('span', {}, h('b', title), h('small', note)), '›');
}
const goGroup = () => data.groups.find(g => g[2].includes('comp-directions'));
// Home is the emergency screen: calls, texts and six buttons, without scrolling.
function home() {
  const temp = el('span', { className: 'temp' });
  const tiles = data.groups.map(([name, about, ids], i) => ids[0] !== 'supplies' && !ids.includes('comp-directions') &&
    el('button', { type: 'button', className: 'tile', onclick: () => show('emergency/' + i) }, el('b', { textContent: name }), el('span', { textContent: about })));
  app.replaceChildren(
    el('div', { className: 'top' }, h('h1', 'Family Hub'), temp, offlineBadge()),
    calls(), textFamily(), callFirst(),
    el('div', { className: 'tiles' }, ...tiles.filter(Boolean)),
    bioCard());
  weather(temp);
}
function goPage() {
  return [el('div', { className: 'top' }, h('h1', goGroup()[0])), ...navigateButton(),
    row('Directions', 'Works without signal', 'card/comp-directions'), row('Maps', 'Saved on your phone', 'maps'),
    row('Family plan', 'When to come and how to find us', 'plan'), row(data.cards['family-plan'].title, 'What to do and bring', 'card/family-plan'), row('Family jobs', 'Who does what', 'card/family-jobs'),
    row('Print one-page plan', 'Glovebox and fridge', 'print')];
}
function mePage() {
  const me = store.get('me');
  return [el('div', { className: 'top' }, h('h1', me.name || 'Me')),
    row('My details', me.home || 'Name, address and contacts', 'setup'),
    row('My medical card', 'Stays on your phone', 'card/medical'),
    sizeButton(),
    button('Owner sign-in', () => show(owner ? 'edit' : 'owner'))];
}
function cardPage(id) {
  const c = data.cards[id];
  return [el('div', { className: 'top' }, button('‹ Back', back), h('h1', rowNames[id] || c.title)), card(...lines(c).filter(Boolean))];
}
const header = title => el('div', { className: 'top' }, button('‹ Back', back), h('h1', title));

function plan() {
  const f = data.flyer;
  return [el('div', { className: 'banner' }, h('i', 'FAMILY EMERGENCY PLAN'), h('b', f.title), f.subtitle), p(f.intro),
    ...f.sections.map(s => card(h('h3', s[0]), ...s.slice(1).map(t => p(t))))];
}
function maps() {
  return data.maps.map(m => card(h('h3', m.title), el('img', {
    className: 'map', src: m.src, alt: m.title + '. Tap to enlarge.', onclick: () => {
      const full = el('div', { className: 'full' }, el('img', { src: m.src, alt: m.title }), button('Close', () => full.remove(), 'light'));
      document.body.append(full);
    },
  })));
}
const tones = [['#4a86c5', '#24466b'], ['#c0444a', '#6e2226'], ['#b98a3c', '#6b4d1d'], ['#4f9168', '#27503a'], ['#7a6bb0', '#413866']];
const ringColors = ['#5aa7f0', '#f0b350'];
function gauge(l, i) {
  const full = Math.max(.015, Math.min(1, l.part)), color = ringColors[i % 2];
  return el('div', { className: 'gauge' },
    el('div', { className: 'ring', style: `background:conic-gradient(${color} ${full * 360}deg,#0d0e11 0);box-shadow:0 6px 14px #000a,0 0 22px ${color}33` },
      el('div', {}, h('b', l.days), h('small', `of ${data.supplies.days} days`))),
    h('b', l.label), h('small', `${l.short} ${l.unit} short`));
}
function category(kind, group, i, tone) {
  const [from, to] = tones[tone % tones.length];
  return el('button', { type: 'button', className: 'row', onclick: () => show(`supplies/${kind}/${i}`) },
    el('div', { className: 'badge', textContent: group[0][0], style: `background:linear-gradient(145deg,${from},${to})` }),
    el('span', {}, h('b', group[0])), el('span', { className: 'count', textContent: group.length - 1 }), '›');
}
function item(line, split) {
  const at = split ? line.indexOf(': ') : -1;
  return el('div', { className: 'item' }, el('i'), h('span', at > 0 ? line.slice(0, at) : line), at > 0 && h('b', line.slice(at + 2)));
}
let stockTab = 'need', stockFind = '';
function supplies(kind, which) {
  const s = data.supplies;
  const group = kind && s[kind]?.[which];
  if (group) return [el('div', { className: 'top' }, button('‹ Back', back), h('h1', group[0])),
    ...group.slice(1).map(line => item(line, kind === 'have'))];
  const list = el('div', { className: 'stack' });
  const find = el('input', { type: 'text', className: 'find', placeholder: 'Search supplies', value: stockFind, autocomplete: 'off', ariaLabel: 'Search supplies' });
  const draw = () => {
    stockFind = find.value;
    const q = find.value.trim().toLowerCase();
    if (q) {
      const found = [['have', 'We have'], ['need', 'Still need']].flatMap(([k, word]) => s[k].flatMap(g => {
        const hits = g.slice(1).filter(line => line.toLowerCase().includes(q));
        return hits.length ? [h('h2', word + ' · ' + g[0]), ...hits.map(line => item(line, k === 'have'))] : [];
      }));
      return list.replaceChildren(...(found.length ? found : [p('Nothing matches.', 'dim')]));
    }
    const tab = (k, word) => button(word, () => { stockTab = k; draw(); }, stockTab === k ? 'light' : '');
    list.replaceChildren(el('div', { className: 'gauges' }, ...s.levels.map(gauge)),
      el('div', { className: 'seg' }, tab('need', 'Still need'), tab('have', 'What we have')),
      ...s[stockTab].map((g, i) => category(stockTab, g, i, stockTab === 'need' ? i : s.need.length + i)),
      p(`For ${s.people} people, as of ${s.asOf}`, 'dim'), card(h('h3', 'About these numbers'), ...s.notes.map(t => p(t, 'dim'))));
  };
  find.oninput = draw;
  draw();
  return [el('div', { className: 'top' }, h('h1', 'Supplies')), find, list];
}
function lines(c) {
  const ticks = store.get('ticks', {});
  const out = [];
  if (c.editable) {
    const box = el('textarea', { value: store.get('text.' + c.id, c.body) });
    const me = store.get('me');
    if (c.id === 's-house' && me.home) box.value = box.value.replace(/^Home address:[^\n]*/m, 'Home address: ' + me.home);
    box.oninput = () => store.set('text.' + c.id, box.value);
    out.push(p('Type here. It saves on your phone.', 'dim'), box);
  } else if (c.body) out.push(el('p', { textContent: c.body, style: 'white-space:pre-wrap' }));
  for (const item of c.items) {
    if (item.text.startsWith('#')) out.push(el('h3', { textContent: item.text.replace(/^#\s*/, ''), style: 'margin-top:12px' }));
    else if (item.phone) out.push(p(item.text + (item.note ? ' · ' + item.note : '')), el('a', { className: 'tel', href: 'tel:' + item.phone.replace(/[^\d+]/g, ''), textContent: 'Call ' + item.phone }));
    else if (c.ticks) {
      const id = c.id + '/' + item.id;
      const box = el('input', { type: 'checkbox', checked: !!ticks[id] });
      box.onchange = () => { const t = store.get('ticks', {}); t[id] = box.checked; store.set('ticks', t); };
      out.push(el('label', { className: 'tick' }, box, h('span', item.text)));
    } else out.push(p(item.text));
  }
  return out;
}
function myContacts() {
  const people = store.get('me').people;
  if (!people.length) return [p('Add them under My details.', 'dim')];
  return people.flatMap(line => {
    const number = (line.match(/\+?[\d(][\d\s().-]{5,}\d/) || [''])[0];
    return [p(line), number && el('a', { className: 'tel', href: 'tel:' + number.replace(/[^\d+]/g, ''), textContent: 'Call ' + number })];
  });
}
// Opens a group text that is already written. Nothing is sent until Send is tapped.
const isApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
// Each writes a group text. Nothing is sent until Send is tapped.
const numberIn = line => (line.match(/\+?[\d(][\d\s().-]{5,}\d/) || [''])[0];
const dial = n => n.replace(/[^\d+]/g, '');
function textFamily() {
  const numbers = store.get('me').people.map(line => dial(numberIn(line))).filter(Boolean);
  const link = (label, message, cls) => el('a', { className: 'send ' + cls, textContent: label,
    href: isApple() ? `sms:${numbers.length ? '/open?addresses=' + numbers.join(',') + '&' : '&'}body=${encodeURIComponent(message)}` : `sms:${numbers.join(',')}?body=${encodeURIComponent(message)}` });
  return el('div', { className: 'status' }, link('I’m safe', 'I’m safe.', 'safe'),
    link('On my way', `I’m on my way to ${data.meetingPlace}.`, ''), link('Need help', 'I need help. Please call me.', 'help'));
}
// The first saved contact gets a one-tap call button.
function callFirst() {
  const line = store.get('me').people.find(numberIn);
  if (!line) return button('Add a family phone number', () => show('setup'), 'add');
  const name = line.replace(numberIn(line), '').replace(/[\s:,\-–]+$/, '').trim();
  return el('a', { className: 'send call', href: 'tel:' + dial(numberIn(line)), textContent: 'Call ' + (name || numberIn(line)) });
}
function navigateButton() {
  const to = encodeURIComponent(data.navAddress || data.meetingPlace);
  return [el('a', { className: 'send nav', target: '_blank', rel: 'noopener', textContent: 'Navigate to ' + data.meetingPlace,
    href: isApple() ? `https://maps.apple.com/?daddr=${to}` : `https://www.google.com/maps/dir/?api=1&destination=${to}` }),
    p('No signal? Use Directions below.', 'dim')];
}
function printPlan() {
  const f = data.flyer, part = s => [h('h3', s[0]), ...s.slice(1).map(t => p(t))];
  const people = store.get('me').people;
  return [el('div', { className: 'top noprint' }, button('‹ Back', back), h('h1', 'Printed plan')),
    button('Print', () => window.print(), 'light noprint'),
    p('If nothing happens, open Family Hub in Safari or Chrome and print from there.', 'dim noprint'),
    el('div', { className: 'sheet' }, h('small', 'FAMILY EMERGENCY PLAN'), h('h1', f.title), p(f.subtitle),
      ...part(f.sections[0]), ...part(f.sections[1]),
      h('h3', 'First'), p('☐ Get safe   ☐ Check on everyone   ☐ Text, don’t call   ☐ Grab medications'),
      h('h3', 'Numbers'), p('Emergency 911'), p('Poison Help 1-800-222-1222'), ...people.map(x => p(x)), p('______________________   ______________'))];
}
function offlineBadge() {
  const box = el('span', { className: 'ready', textContent: 'Saving…' });
  const check = async () => {
    const ok = !!window.caches && !!(await caches.match('data.json', { ignoreSearch: true })) && !!(await caches.match('app.js'));
    box.textContent = ok ? '✓ Ready offline' : 'Not saved offline yet';
    box.classList.toggle('ok', ok);
    return ok;
  };
  check().then(ok => { if (!ok) navigator.serviceWorker?.ready.then(() => setTimeout(check, 3000)); }).catch(() => {});
  return box;
}
function textSize() { document.body.classList.toggle('big', !!store.get('big')); }
const sizeButton = () => button(store.get('big') ? 'Larger text: on' : 'Larger text: off', () => { store.set('big', !store.get('big')); textSize(); show(page); });

// The first screen is a few big buttons; each opens a short page. The button names come with the family's content.
const rowNames = { 'comp-directions': 'Directions', 'family-jobs': 'Family jobs', flyer: 'Family plan', maps: 'Maps', me: 'Emergency contacts' };
function emergencyRow(id, open) {
  const stack = kids => el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, ...kids);
  const c = data.cards[id];
  const body = id === 'me' ? card(...myContacts().filter(Boolean)) : id === 'flyer' ? stack(plan()) : id === 'maps' ? stack(maps()) : card(...lines(c).filter(Boolean));
  return el('details', { open }, h('summary', rowNames[id] || c.title), body);
}
function emergency(which) {
  const group = data.groups[which];
  return [el('div', { className: 'top' }, button('‹ Back', back), h('h1', group[0])),
    ...group[2].map(id => emergencyRow(id, group[2].length === 1))];
}

// ---- moving around ----
const tabs = ['home', 'go', 'supplies', 'me'];
let trail = [];
const bar = el('nav', { className: 'noprint' });
function drawBar() {
  if (!bar.isConnected) document.body.append(bar);
  const on = [page, ...[...trail].reverse()].find(x => tabs.includes(x) && x !== 'home') || 'home';
  const tab = (to, icon, word) => el('button', { type: 'button', className: to === on ? 'on' : '', onclick: () => show(to) }, el('i', { textContent: icon }), word);
  bar.hidden = !store.get('me');
  bar.replaceChildren(tab('home', '⌂', 'Home'), tab('go', '➤', goGroup()[0].replace(/^Go to /, '')), tab('supplies', '▦', 'Supplies'), tab('me', '☺', 'Me'));
}
// One spare history entry lets the phone's Back button step back inside the app instead of closing it.
const guard = () => { if (page !== 'home' && !history.state?.inApp) history.pushState({ inApp: true }, ''); };
function back() { show(trail[trail.length - 1] || 'home'); }
window.addEventListener('popstate', () => {
  if (!data) return;
  const full = document.querySelector('.full');
  if (full) { full.remove(); return guard(); }
  if (page !== 'home' && store.get('me')) back();
  else if (page === 'home') history.back();
});
function show(next) {
  if (next === 'home') trail = [];
  else if (tabs.includes(next)) trail = ['home'];
  else if (trail.includes(next)) trail = trail.slice(0, trail.indexOf(next));
  else if (next !== page) trail.push(page);
  const same = next === page;
  page = next;
  if (page === 'owner' || page.startsWith('edit')) ownerScreen(page);
  else if (page === 'setup') setup();
  else if (page === 'home') home();
  else if (page === 'go') app.replaceChildren(...goPage());
  else if (page === 'me') app.replaceChildren(...mePage());
  else if (page === 'print') app.replaceChildren(...printPlan());
  else if (page === 'plan') app.replaceChildren(header('Family plan'), ...plan());
  else if (page.startsWith('supplies')) app.replaceChildren(...supplies(...page.split('/').slice(1)));
  else if (page === 'maps') app.replaceChildren(header('Maps'), ...maps());
  else if (page.startsWith('card/')) app.replaceChildren(...cardPage(page.slice(5)));
  else app.replaceChildren(...emergency(page.split('/')[1]));
  textSize();
  drawBar();
  guard();
  if (!same) window.scrollTo(0, 0);
}

(async function start() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  // Lock again after five minutes away.
  let left = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) left = Date.now();
    else if (left && store.get('bio') && Date.now() - left > 5 * 60000) location.reload();
  });
  if (store.get('bio')) return bioScreen();
  const saved = store.get('key');
  if (!saved) return lockScreen();
  try { data = await open(bytes(saved), await locked()); }
  catch { return lockScreen('Please enter the passcode again.'); }
  show(store.get('me') ? 'home' : 'setup');
})();
