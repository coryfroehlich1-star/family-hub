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
      land();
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
      land();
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

// Saved details, or blanks on a phone that hasn't been set up yet.
const mine = () => store.get('me', { name: '', home: '', town: '', people: [] });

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
  // Name and number each get their own box. They are saved as one line, so older details carry over.
  const checks = [];
  const contact = (title, value) => {
    const [nameLabel, who] = field('Name', 'Name', value ? nameIn(value) : '');
    const [phoneLabel, phone] = field('Phone number', '555-555-5555', numberIn(value || ''));
    who.setAttribute('aria-label', title + ' name');
    Object.assign(phone, { type: 'tel', inputMode: 'tel', maxLength: 30 });
    phone.setAttribute('aria-label', title + ' phone number');
    const warn = el('div', { className: 'nonum', textContent: 'Add a phone number' });
    const check = () => { const bad = !!who.value.trim() && !numberIn(phone.value); warn.hidden = !bad; return bad; };
    who.addEventListener('input', check);
    phone.addEventListener('input', check);
    checks.push({ input: phone, check });
    check();
    return { box: el('div', { className: 'contact' }, el('h3', { textContent: title }), nameLabel, who, phoneLabel, phone, warn),
      line: () => (who.value.trim() + ' ' + phone.value.trim()).trim() };
  };
  const add = value => {
    const c = contact('Emergency contact ' + (people.length + 1) + (people.length ? '' : ' (gets the Call button on Home)'), value);
    people.push(c); list.append(c.box);
  };
  const away = contact('Out-of-area contact (someone far away)', me.away || '');
  me.people.forEach(add);
  while (people.length < 2) add('');
  let anyway = false;
  app.replaceChildren(store.get('me') ? header('My details') : h('h1', 'Family Hub'), p('Make it yours. This stays on your phone.'), nameL, homeL, townL, list, away.box,
    el('div', {}, button('Add another', () => add(''))),
    ...(store.get('me') ? [] : [button('Skip for now', () => { store.set('me', mine()); show('home'); })]),
    card(h('h3', 'Already filled in'), ...['Family meeting place: ' + data.meetingPlace, 'Meet-up plan and family jobs', 'Directions and maps', 'Area emergency numbers'].map(t => p('✓  ' + t))),
    button('Finish setup', e => {
      // Stop once at a box with no number. A second tap saves it as it is.
      const bad = checks.filter(c => c.check());
      if (bad.length && !anyway) {
        anyway = true;
        e.target.textContent = 'Save without the number';
        bad[0].input.scrollIntoView({ block: 'center' });
        bad[0].input.focus();
        return;
      }
      store.set('me', { name: name.value.trim(), home: home.value.trim(), town: town.value.trim(), people: people.map(c => c.line()).filter(Boolean), away: away.line() });
      if (town.value.trim() !== me.town) { store.set('place', null); store.set('alerts', null); }
      if (trail.includes('me')) show('me'); else land();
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
// Captains (the people in charge) always get the full view. Everyone else gets a few big buttons.
const captain = () => !!(store.get('captain') || store.get('owner') || store.get('ownerBio'));
// ---- at a glance, on the simple home screen ----
const infoCard = (title, to, ...lines) => el('button', { type: 'button', className: 'card info', onclick: () => show(to) }, el('small', { textContent: title }), ...lines);
const skyWords = code => code === 0 ? 'Clear' : code <= 3 ? 'Cloudy' : code <= 48 ? 'Foggy' : code <= 67 || (code >= 80 && code <= 82) ? 'Rain' : code <= 86 ? 'Snow' : 'Storms';
// One plain thing to do for the kind of warning that is active.
const ALERT_TIPS = [[/tornado/i, 'go to an inside room on the lowest floor.'], [/flood/i, 'never walk or drive through water.'], [/wind/i, 'bring in loose items and charge your phone.'],
  [/thunderstorm/i, 'stay indoors and away from windows.'], [/winter|snow|ice|blizzard|freez/i, 'stay off the roads and keep warm.'], [/heat/i, 'stay cool and drink water.'], [/cold|chill/i, 'cover up and check on each other.']];
function todayCard() {
  const day = new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const now = el('span', { className: 'now' }), alert = activeAlerts()[0];
  const tip = alert && (ALERT_TIPS.find(t => t[0].test(alert.event)) || [0, 'read the warning and follow it.'])[1];
  const at = nearby();
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit`, { signal: AbortSignal.timeout(8000) })
    .then(r => r.json()).then(w => now.replaceChildren(el('strong', { textContent: Math.round(w.current.temperature_2m) + '°' }), ' ' + skyWords(w.current.weather_code)))
    .catch(() => { now.textContent = 'Weather needs internet.'; });
  return infoCard('Today · ' + day, alert ? 'alerts' : 'threat', now,
    alert ? el('span', {}, el('b', { textContent: alert.event + ': ', style: 'color:#f0b350' }), tip) : el('span', { textContent: 'No weather warnings right now.' }));
}
function glanceCards() {
  const lines = data.pulse || PULSE, when = new Date((data.pulseDate || PULSE_DATE) + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' });
  const link = text => el('span', { className: 'go', textContent: text + ' ›' });
  const levels = (data.supplies?.levels || []).filter(l => l.days);
  return el('div', { className: 'stack' }, ...[
    todayCard(),
    infoCard('If we have to leave', 'go', el('span', {}, el('b', { textContent: goGroup()[0] }), ' · ' + data.meetingPlace), link('Tap for directions')),
    levels.length && infoCard('Family supplies', 'supplies', el('span', {}, ...levels.flatMap((l, i) => [i ? ' · ' : '', l.label + ' ', el('b', { textContent: l.days + ' days' })]))),
    lines.length && infoCard('World Pulse · ' + when, 'threat', ...lines.slice(0, 2).map(x => el('span', { textContent: x })), link('See all'))].filter(Boolean));
}
// The family's home: status, calls, needs, today, then everything else.
// ---- cyber watch ----
// Counts of ransomware claims, gathered hourly with the other feeds. Old numbers are left off rather than shown as new.
let drawCyber = () => {};
function cyberCard(full) {
  const box = el('div', { className: 'card cyber' });
  const draw = () => {
    const r = (store.get('threat') || {}).ransom, at = r && Date.parse(r.at);
    const fresh = at && Date.now() - at < 2 * 86400000;
    const tile = (title, key, than) => {
      const [now, before] = r[key], change = before ? Math.round((now - before) / before * 100) : 0;
      return el('div', { className: 'stat' }, el('small', { textContent: title }),
        el('div', {}, el('b', { textContent: now.toLocaleString('en-US') }),
          change !== 0 && el('em', { className: change > 0 ? 'up' : 'down', textContent: (change > 0 ? '▲ ' : '▼ ') + Math.abs(change) + '%' })),
        el('small', { textContent: (change > 0 ? 'more than ' : change < 0 ? 'fewer than ' : 'same as ') + than }));
    };
    box.replaceChildren(...[
      el('div', { className: 'head' }, el('span', { textContent: '🔒 CYBER WATCH' }),
        fresh && el('span', { textContent: 'Updated ' + new Date(at).toLocaleString([], new Date(at).toDateString() === new Date().toDateString()
          ? { hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric' }) })),
      el('h3', { textContent: 'Ransomware activity' }),
      el('p', { textContent: 'Businesses that hacker gangs say they hit. A claim is not proof.' }),
      fresh && el('div', { className: 'stats' }, tile('LAST 24 HOURS', 'day', 'the day before'), tile('LAST 7 DAYS', 'week', 'the week before'),
        tile('LAST 30 DAYS', 'month', 'the month before'), tile('ACTIVE GANGS', 'gangs', 'the month before')),
      full ? null : button('How to protect yourself ›', () => show('cyber'), 'go'),
      fresh && el('small', { textContent: 'Source: ransomware.live' })].filter(Boolean));
  };
  drawCyber = draw;
  draw();
  return box;
}
function cyberPage() {
  return [header('Cyber watch'), cyberCard(true),
    card(h('h3', 'Has a company you use been hit?'),
      p('Search the tracker for your bank, doctor, pharmacy or phone company. It needs internet.'),
      el('a', { className: 'send', href: 'https://www.ransomware.live/', target: '_blank', rel: 'noopener', textContent: 'Check the tracker ›' })),
    card(h('h3', 'Found one? Do these 3 things'),
      p('1. Change that password. Don’t use it anywhere else.'),
      p('2. Turn on the text or app code at sign-in.'),
      p('3. Watch your bank statements. Hang up on surprise calls asking for codes.'))];
}
// ---- well and pit toilet guides ----
// Our own drawings (fixed text only), so they work with no signal. No names or addresses: this file is public.
const DRAW = (() => {
const T=(x,y,t,s=13,c='#fff',a='middle',w=400)=>`<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}" font-weight="${w}">${t}</text>`;
const R=(x,y,w,h,f,r=4,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${x2}/>`;
const L=(d,c='#4aa8e8',w=6)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const svg=(h,b)=>`<svg viewBox="0 -16 358 ${h+16}" role="img">${b}</svg>`;
return {
  well: svg(300,R(0,110,358,190,'#5a4632',0)+R(48,100,34,190,'#9aa1a8')+R(52,220,26,66,'#4aa8e8',2)+R(58,240,14,36,'#2b2f36')+R(42,90,46,14,'#d9dde2')
 +L('M65 240 V130 H190 V96')+`<ellipse cx="190" cy="70" rx="34" ry="44" fill="#3b7fb5"/>`+L('M224 80 H330','#c98b5a')+`<circle cx="262" cy="52" r="17" fill="#fff"/>`+L('M262 52 L272 44','#c0392b',3)+L('M262 69 V80','#c98b5a',4)+R(288,40,34,30,'#8d939b')+L('M305 70 V80','#c98b5a',4)
 +T(65,80,'Well cap')+T(65,208,'Water',12)+T(128,148,'Black pipe',12)+T(190,75,'Tank',13,'#fff','middle',700)+T(262,28,'Gauge',12)+T(305,28,'Switch',12)+T(322,102,'To outlet',12)+T(100,262,'Pump (likely)',12,'#fff','start')),
  gen: svg(110,R(10,35,70,55,'#7a5b3c')+`<path d="M5 38 L45 8 L85 38Z" fill="#8d939b"/>`+R(280,55,56,35,'#c0392b')+L('M92 72 H268','#f0b350',3)+T(180,62,'20 ft or more',18,'#f0b350','middle',700)+T(45,106,'House',12)+T(308,106,'Outdoors only',12)),
  site: svg(170,R(0,0,358,170,'#2f3b26',10)+`<circle cx="45" cy="80" r="20" fill="#4aa8e8"/>`+R(285,58,44,48,'#b9834b')+L('M72 80 H278','#f0b350',3)+T(175,68,'at least 100 ft',18,'#f0b350','middle',700)+T(45,125,'Well or water')+T(307,125,'Toilet')+T(179,157,'Dry ground. No flood areas or slopes.',12,'#cfd6c6')),
  pit: svg(330,R(0,60,358,270,'#8a6a48',0)+R(110,60,140,150,'#e6dccb',0,'stroke="#6f6a64" stroke-width="5"')+R(113,120,134,87,'#7d5a3a',0)+L('M110 120 H250','#c0632b',3).replace('fill="none"','fill="none" stroke-dasharray="9 6"')
 +R(120,8,120,52,'#b9834b')+`<path d="M110 12 L180 -14 L250 12Z" fill="#8d939b"/>`+R(233,-4,9,66,'#222')+T(180,95,'Keep 2 ft empty',14,'#4a3d2c','middle',700)+T(180,160,'3 ft to fill',15,'#fff','middle',700)+T(180,180,'about 359 gallons',13)+L('M92 60 V210','#fff',2)+T(84,140,'5 ft',15,'#fff','end',700)
 +R(0,285,358,45,'#2f6f9e',0)+L('M270 210 V283','#f0b350',3)+T(278,252,'5 ft or more',14,'#f0b350','start',700)+T(180,313,'Highest groundwater',13))
};
})();
const tiles = (title, items, red) => card(h('h3', title), el('div', { className: 'gtiles' + (red ? ' red' : '') }, ...items.map(t => el('div', { textContent: t }))));
const warn = (text, amber) => el('div', { className: 'gwarn' + (amber ? ' amber' : ''), textContent: text });
const WELL_MORE = [
  ['Troubleshooting', ['Pump will not start: breaker, wiring, switch or motor.', 'Runs without water: low water, broken pipe or pump failure.', 'Pressure stalls: leak, worn pump, low water or blockage.',
    'Rapid cycling: waterlogged tank or failed diaphragm.', 'Pressure falls with no use: leak or failed check valve.', 'Sand, air or cloudy water: sediment, low water or well damage.',
    'Breaker trips: electrical fault or failing motor.', 'Too much pressure: faulty switch or blocked sensing port.']],
  ['Pressure tank', ['A sound tank’s air charge is 2 PSI below the pump’s start setting.', '20/40 = 18 PSI. 30/50 = 28. 40/60 = 38. 50/70 = 48.', 'If the tank is rusty, do not add air. Have it inspected.']],
  ['Water quality', ['Test coliform, E. coli, nitrates, lead, arsenic, iron, manganese, VOCs, pH and hardness.', 'No untested water for drinking, cooking or infants.']],
  ['Upkeep schedule', ['Monthly: leaks, rust, pressure, cycling.', 'Every 3 months: ground around the well and drainage.', 'Every 6 months: well cap and visible wiring.', 'Yearly: professional inspection, bacteria and nitrate test, backup power.']],
  ['Spares to keep', ['Gauge, pressure switch, relief valve, hose tap, fittings, drinking-water sealant and hose, containers, leak alarm, manuals.']],
];
const TOILET_MORE = [
  ['Picking the spot', ['At least 100 ft from water. At least 5 ft from the pit bottom to the highest groundwater. These are minimums, not a guarantee.', 'Stay away from flood areas, drainage channels, foundations, septic systems and slopes.', 'Locate buried electric, propane, water and sewer lines.']],
  ['Digging and building', ['Dig from the surface. Keep dug soil 2 ft or more back, and the machine farther.', 'Raise the slab, divert rain and seal insect gaps.', 'Add a roof, washable seat, screened vent and child-resistant door.']],
  ['Keeping it clean', ['Water and soap beside it, paper, covered bin and a light.', 'No wipes, diapers, trash, household water or chemicals.', 'Check daily. Stop using it if it moves, floods or leaks.']],
  ['Closing it', ['Close when the level is 2 ft below ground.', 'Backfill from outside, mound the soil, fence and mark the spot.']],
  ['Wet ground or poor soil', ['Use watertight above-ground containment with a plan to empty it.', 'Do not dig deeper to get past seepage.']],
];
// One short page: the warning and the thing to remember, then numbered sections that open on a tap.
const fold = (title, ...parts) => el('details', { className: 'drill' }, el('summary', { textContent: title }), ...parts);
const paras = list => list.map(x => p(x));
const sub = text => el('h4', { textContent: text });
const art_ = key => { const box = el('div', { className: 'draw' }); box.innerHTML = DRAW[key]; return box; };
const guidePart = (name, ...folds) => [h('h2', name), ...folds];
const moreOf = (list, title) => paras(list.find(x => x[0] === title)[1]);
function wellPage() {
  return [header('Well and pump'), warn('⛔ Keep the well breaker OFF until a professional checks it. Do not drink untested well water.'),
    tiles('Shut it down if', ['⚡ Breaker keeps tripping', '⏱ Runs, but no pressure', '💧 Leaks', '🎈 Tank bulging or pressure high'], true),
    ...guidePart('1. Understand it',
      fold('How it works', art_('well'), p('This is a typical layout, not our exact piping.')),
      fold('Pressure tank', ...moreOf(WELL_MORE, 'Pressure tank'))),
    ...guidePart('2. Fix it',
      fold('Before anyone uses it', ...paras(['Confirm it is separate from city water.', 'Get wiring, tank, pipes and fittings inspected.', 'A contractor restarts it and tests how fast it refills.',
        'Disinfect, flush and get certified lab results.', 'Do not open electrical boxes or remove pressurized fittings.'])),
      fold('Troubleshooting', ...moreOf(WELL_MORE, 'Troubleshooting'))),
    ...guidePart('3. Keep it safe',
      fold('Power and generator', art_('gen'), ...paras(['Check the pump’s voltage and starting surge.', 'Use a transfer switch. Never backfeed.'])),
      fold('Water quality', ...moreOf(WELL_MORE, 'Water quality'), p('Boiling does not remove chemicals. Retest after repairs or flooding.')),
      fold('Upkeep and spares', sub('Schedule'), ...moreOf(WELL_MORE, 'Upkeep schedule'), sub('Spares to keep'), ...moreOf(WELL_MORE, 'Spares to keep')))];
}
// Do-it-yourself steps for the shelter and wash stand. The liner and slab are bought as rated parts, never improvised.
const DIY_ART = (() => {
  const svg = (h, b) => `<svg viewBox="0 0 320 ${h}" role="img">${b}</svg>`;
  const t = (x, y, s, c = '#fff') => `<text x="${x}" y="${y}" font-size="13" fill="${c}" text-anchor="middle">${s}</text>`;
  const r = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
  const l = (d, c = '#d9a066', w = 6) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
  const frame = l('M95 130 V40 H225 V130 Z') + l('M95 85 H225');
  return {
    mark: svg(150, r(100, 30, 90, 90, 'none', 'stroke="#f0b350" stroke-width="4" stroke-dasharray="8 6"') + t(145, 80, '4 × 4 ft') + [[100, 30], [190, 30], [100, 120], [190, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#e0555b"/>`).join('') + t(255, 80, 'Stake corners', '#cfd6e0')),
    base: svg(130, r(0, 74, 320, 56, '#8a6a48') + r(125, 74, 70, 46, '#4a3d2c') + r(105, 62, 110, 12, '#9aa1a8') + r(40, 52, 30, 22, '#d9a066') + r(250, 52, 30, 22, '#d9a066') + t(160, 52, 'slab') + t(160, 104, 'pit') + t(55, 40, 'skid') + t(265, 40, 'skid')),
    frame: svg(150, frame + t(160, 147, '5 × 5 ft, about 7 ft tall')),
    close: svg(160, r(95, 45, 130, 95, '#b9834b') + r(135, 62, 50, 78, '#8a5a2b') + l('M80 40 L240 25', '#aab2bc', 12) + l('M213 10 V60', '#222', 9) + t(160, 156, 'Walls, door, roof, screened vent') + t(262, 20, 'vent', '#cfd6e0')),
    wash: svg(150, l('M100 130 V70 H220 V130') + r(135, 30, 40, 40, '#eef1f4') + l('M150 70 V86', '#4aa8e8', 4) + r(190, 48, 12, 22, '#63c28a') + r(130, 108, 45, 22, '#4b5563') + t(160, 146, 'Water with spigot, soap, catch bucket')),
  };
})();
const diyArt = key => { const box = el('div', { className: 'draw' }); box.innerHTML = DIY_ART[key]; return box; };
const DIY = [
  ['Materials list', null, ['Bought as a set: pit liner and a load-rated slab. Do not build these yourself.',
    'Skids: 2 treated 4×4, 8 ft.', 'Frame: about 20 2×4, 8 ft.', 'Walls and door: about 5 sheets of exterior plywood, 4×8.',
    'Roof: 3 metal panels, about 6 ft long.', 'Vent: 4 to 6 in pipe, 10 ft, with insect screen.',
    'Hardware: exterior screws, roofing screws, 2 hinges, inside and outside latches.',
    'Amounts are estimates. Measure your slab before cutting.']],
  ['Tools', null, ['Saw, drill and driver, tape measure, level, square, shovel, stakes and string, gloves, eye protection.']],
  ['Step 1: Mark the spot', 'mark', ['Call 811 before any digging.', 'Stake a 4 × 4 ft square on dry ground, 100 ft or more from water.']],
  ['Step 2: Dig, liner and slab', 'base', ['Dig from the surface. Never climb in.', 'Set the liner and slab the way their maker says.',
    'Rest the shelter skids on firm ground beside the pit, unless the slab is rated to carry the shelter too.']],
  ['Step 3: Build the frame', 'frame', ['Screw a 5 × 5 ft floor frame to the skids.', 'Stand 4 corner posts, front 7 ft, back 6 ft so rain runs off.', 'Add a rail at the middle and the top. Frame the door.']],
  ['Step 4: Close it in', 'close', ['Screw on the plywood, roof panels and door.', 'Run the vent from the pit up past the roof. Screen the top.', 'Seal gaps where insects could get in.']],
  ['Step 5: Wash stand', 'wash', ['Build a small table beside the door.', 'Set a water container with a spigot on it, with soap and a towel.', 'Catch the used water and pour it out away from the well and pit.']],
];
function toiletPage() {
  return [header('Emergency pit toilet'), warn('⚠️ Before digging: check the soil, the groundwater depth and buried lines.', true),
    tiles('Every time', ['🧼 Wash hands', '🧻 Waste and paper only', '🚪 Close the door', '⛔ Never climb in']),
    ...guidePart('1. Plan',
      fold('Where to put it', art_('site'), ...moreOf(TOILET_MORE, 'Picking the spot')),
      fold('How deep and how long', art_('pit'), ...paras(['4 × 4 × 5 ft, for 13 people:', 'If liquid can’t drain: about 10 weeks.', 'If it drains well: maybe 6 months.', 'Rough estimate. Have a second site or a backup.'])),
      fold('Wet ground or poor soil', ...moreOf(TOILET_MORE, 'Wet ground or poor soil'))),
    ...guidePart('2. Build',
      fold('Digging and building', ...paras(['Never go into the hole.', 'Use a proper liner and a load-rated slab. No plywood over an open pit.', 'Stop for seepage, cracks or crumbling walls.']), ...moreOf(TOILET_MORE, 'Digging and building'))),
    ...guidePart('Do it yourself', ...DIY.map(([title, key, list]) => fold(title, ...(key ? [diyArt(key)] : []), ...paras(list)))),
    ...guidePart('3. Use and close',
      fold('Keeping it clean', ...moreOf(TOILET_MORE, 'Keeping it clean')),
      fold('Closing it', ...moreOf(TOILET_MORE, 'Closing it'))),
    ...guidePart('Print or view',
      fold('Full checklist poster', el('a', { href: 'pit-toilet.jpg', target: '_blank', rel: 'noopener' }, el('img', { src: 'pit-toilet.jpg', className: 'poster', alt: 'Emergency pit toilet checklist, ten steps' }))))];
}
const foldHelp = () => el('details', { className: 'hfold' }, el('summary', {}, el('span', { className: 'hf' }, el('b', { textContent: 'Quick help' }))), helperCard());
// The two things people look for most, right under the call buttons.
const findRow = () => el('div', { className: 'findrow' },
  el('button', { type: 'button', className: 'inv', onclick: () => { stockTab = 'have'; stockFind = ''; show('supplies'); } },
    el('span', {}, el('b', { textContent: 'Inventory' }), el('small', { textContent: (data.supplies?.levels || []).filter(l => l.days).map(l => `${l.label} ${l.days} days`).join(' · ') || 'What we have' })),
    el('i', { textContent: '›' })),
  button('Ask Family Hub', () => show('ask')));
function easyHome() {
  const tile = (text, onclick) => el('button', { type: 'button', className: 'tile', onclick }, el('b', { textContent: text }));
  app.replaceChildren(el('div', { className: 'easyhome' },
    el('div', { className: 'top' }, h('h1', 'Family Hub'), offlineBadge()),
    statusBox(), alertBanner(),
    el('div', { className: 'pair' }, el('a', { className: 'send help', href: 'tel:911', textContent: 'Call 911' }), callFirst()),
    textFamily(true), findRow(), qaButton() || '', cyberCard(), ...[store.get('outage') && outageButton()].filter(Boolean), needGrid(), glanceCards(), foldHelp(),
    el('div', { className: 'tiles more4' }, tile('Emergency cards', () => show('cards')), tile('Resources', () => show('resources')), tile('More help', () => show('more'))),
    bioCard()));
}
function morePage() {
  const at = id => data.groups.findIndex(g => g[2].includes(id));
  return [header('More help'),
    row('Who to call', 'Family and area numbers', 'emergency/' + at('me')),
    row('Directions and maps', 'Works without signal', 'first'),
    row('Power is out', 'What to do', 'emergency/' + at('s-grid')),
    powerRow(),
    gridRow(),
    row('My medical card', 'Stays on your phone', 'card/medical'),
    row('My details', 'Your name, address and family numbers', 'setup'),
    ...learnRows(),
    el('a', { className: 'send', href: smsHref([], `Here’s my photo for Family Hub. My name is ${store.get('me')?.name || ''}`.trim()), textContent: 'Send my photo' }),
    p('Opens a text. Pick who keeps Family Hub up to date, attach your picture, then tap Send.', 'dim'),
    el('a', { className: 'send', href: 'tel:18002221222', textContent: 'Poison Help: 1-800-222-1222' }),
    sizeButton(),
    el('button', { type: 'button', className: 'quiet', onclick: () => show('captain'), textContent: 'Captains: open full version' })].filter(Boolean);
}
function captainPage() {
  const code = el('input', { type: 'password', autocomplete: 'off', autocapitalize: 'none', ariaLabel: 'Owner passcode' });
  const note = p('', 'dim');
  const go = async () => {
    note.textContent = 'Checking…';
    const check = b64(await crypto.subtle.digest('SHA-256', await ownerSecret(code.value)));
    if (check !== data.owner.check) return note.textContent = 'That owner passcode isn’t right.';
    store.set('captain', true); show('home');
  };
  return [header('Captains'), p('Only for the people in charge. Enter the owner passcode once; this phone then always opens the full version.', 'dim'),
    card(el('label', { className: 'f' }, 'Owner passcode', code), el('p', {}), button('Open full version', go, 'light'), note)];
}
function home() {
  stockTab = 'need';
  if (!captain()) return easyHome();
  const temp = el('span', { className: 'temp' });
  const tiles = data.groups.map(([name, about, ids], i) => ids[0] !== 'supplies' && !ids.includes('comp-directions') && !ids.includes('s-grid') &&
    el('button', { type: 'button', className: 'tile', onclick: () => show('emergency/' + i) }, el('b', { textContent: name }), el('span', { textContent: about })));
  const sections = {
    Family: [callFirst()],
    Emergency: [outageButton(), gridRow(), cardsButton()],
    Plans: [powerRow(), askButton(), el('div', { className: 'tiles' }, ...tiles.filter(Boolean))],
    News: [...worldPulse(), ...learnRows()],
  };
  const panel = el('div', { className: 'stack' });
  const phone = callFirst();
  sections.Family[0] = phone;
  if (phone.classList.contains('add')) phone.className = 'addline';
  const tabBar = el('div', { className: 'tabs' });
  const pick = name => {
    store.set('homeTab', name);
    panel.replaceChildren(...sections[name].filter(Boolean));
    [...tabBar.children].forEach(x => { x.className = x.textContent === name ? 'on' : ''; x.ariaPressed = String(x.textContent === name); });
  };
  tabBar.append(...Object.keys(sections).map(name => button(name, () => pick(name))));
  app.replaceChildren(el('div', { className: 'hub' },
    el('div', { className: 'top' }, h('h1', 'Family Hub'), offlineBadge(), temp),
    statusBox(), alertBanner(), textFamily(), findRow(), cyberCard(), needGrid(), resourcesButton(), qaButton() || '', foldHelp(), tabBar, panel,
    bioCard()));
  pick(sections[store.get('homeTab')] ? store.get('homeTab') : 'Family');
  weather(temp);
}
function goPage() {
  const b = data.backup;
  const label = text => el('h2', { textContent: text });
  const there = address => { const to = encodeURIComponent(address);
    return isApple() ? `https://maps.apple.com/?daddr=${to}` : `https://www.google.com/maps/dir/?api=1&destination=${to}`; };
  return [captain() ? el('div', { className: 'top' }, h('h1', b ? 'Meeting places' : goGroup()[0])) : header(goGroup()[0]),
    b && label('1 · Go here first'), navigateButton()[0],
    row(goGroup()[0].replace(/^Go to /, '') + ': directions, maps, plan', 'Works without signal', 'first'),
    b && label('2 · ' + b.heading),
    b && el('a', { className: 'send safe', target: '_blank', rel: 'noopener', href: there(b.address), textContent: 'Navigate to ' + b.name }),
    b && card(h('h3', b.name + ' house'), p(b.address), p(b.note, 'dim')),
    captain() && row('Print one-page plan', 'Glovebox and fridge', 'print')].filter(Boolean);
}
function firstPlace() {
  return [header(goGroup()[0]), ...navigateButton(),
    h('h2', 'Directions'), card(...lines(data.cards['comp-directions']).filter(Boolean)),
    row('Maps', 'Saved on your phone', 'maps'),
    row('Family plan', 'When to come and how to find us', 'plan'), row(data.cards['family-plan'].title, 'What to do and bring', 'card/family-plan'),
    row('Family jobs', 'Who does what', 'card/family-jobs')];
}
function mePage() {
  const me = mine();
  return [el('div', { className: 'top' }, h('h1', me.name || 'Me')),
    me.name && el('div', { className: 'mine' }, face(me.name, 110), !photoOf(me.name) && p('Text your photo to one of the two owners to have it added.', 'dim')),
    row('My details', me.home || 'Name, address and contacts', 'setup'),
    row('My medical card', 'Stays on your phone', 'card/medical'),
    button(store.get('loc') ? 'Location in status texts: on' : 'Location in status texts: off', locationToggle),
    store.get('loc') && p('A small dot on the text buttons means your location will be in the message. You still tap Send.', 'dim'),
    sizeButton(),
    button('Owner sign-in', () => show(owner ? 'edit' : 'owner'))].filter(Boolean);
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
// Food only. Each week has five buys, one for each of the five buyers. [what to buy, what not to buy]
const FOOD_WEEKS = [
  [['25 lb dry pinto beans', 'Not canned'], ['25 lb long-grain white rice', 'Not brown or instant'], ['1 gallon vegetable or canola oil', 'Not olive oil'], ['7 cans chicken, 12.5 oz', 'Nothing marked “keep refrigerated”'], ['1 bottle adult multivitamins, 200', 'Not gummies']],
  [['25 lb long-grain white rice', 'Not brown or instant'], ['25 lb old-fashioned rolled oats', 'Not flavored packets'], ['1 gallon vegetable or canola oil', 'Not olive oil'], ['6 cans chicken, 12.5 oz', 'Nothing marked “keep refrigerated”'], ['8 one-pound boxes dry pasta', 'Not fresh pasta']],
  [['7 cans chicken, 12.5 oz', 'Nothing marked “keep refrigerated”'], ['8 one-pound boxes dry pasta', 'Not fresh pasta'], ['12 cans carrots, peas or spinach', 'No corn or green beans'], ['12 cans peaches or pears in juice', 'Not glass jars'], ['1 gallon vegetable or canola oil', 'Not olive oil']],
  [['6 cans chicken, 12.5 oz', 'Nothing marked “keep refrigerated”'], ['1 bottle adult multivitamins, 200', 'Not gummies'], ['14 one-pound boxes dry pasta', 'Not fresh pasta'], ['12 cans carrots, peas or spinach', 'No corn or green beans'], ['12 cans peaches or pears in juice', 'Not glass jars']],
];
// Bought once, not weekly: one buy each, as soon as each person can. [what to buy, what to check]
const GEAR_ROUNDS = [
  [['2 battery carbon monoxide alarms', '“UL 2034” on the box'], ['1 water barrel, 55 gallon', 'New, food-grade, never held chemicals'], ['1 water barrel, 55 gallon', 'New, food-grade, never held chemicals'], ['Barrel pump, bung wrench, filling hose', 'Hose says “drinking water safe”'], ['1 fire extinguisher, 5 lb', '“ABC” rating']],
  [['2-burner propane camp stove, tank and hose', 'Fittings match. Outdoors only'], ['Gravity water filter and spare cartridges', 'Removes bacteria and parasites'], ['First aid kit', 'For 10 or more people'], ['6 food-grade 5-gallon buckets with lids', 'Marked food-grade'], ['1 fire extinguisher, 5 lb', '“ABC” rating']],
];
function gearList() {
  return el('details', { className: 'hfold' }, el('summary', {}, el('span', { className: 'hf' }, el('b', { textContent: 'Equipment to buy once' }))),
    ...GEAR_ROUNDS.map((list, r) => {
      const text = ['Equipment run: Round ' + (r + 1), ...list.map((l, n) => 'Buyer ' + (n + 1) + ': ' + l[0]), 'Reply when you’ve bought yours.'].join('\n');
      return el('div', {}, h('h3', r ? 'Round 2: next' : 'Round 1: buy first'),
        ...list.map(([buy, check], n) => el('div', { className: 'buy' }, h('small', 'Buyer ' + (n + 1)), h('b', buy), h('small', check))),
        el('a', { className: 'send safe wk', href: 'sms:?&body=' + encodeURIComponent(text), textContent: 'Text round ' + (r + 1) + ' to family' }));
    }));
}
// Only this week shows. It moves on by itself every Monday from Dec 28, 2026.
function foodWeeks() {
  const now = Math.max(0, Math.min(FOOD_WEEKS.length - 1, Math.floor((Date.now() - new Date(2026, 11, 28)) / 6048e5)));
  const items = list => list.map(([buy, not], n) => el('div', { className: 'buy' }, h('small', 'Buyer ' + (n + 1)), h('b', buy), h('small', not)));
  const text = ['Food run: Week ' + (now + 1), ...FOOD_WEEKS[now].map((l, n) => 'Buyer ' + (n + 1) + ': ' + l[0]), 'Reply with your buyer number.'].join('\n');
  const rest = FOOD_WEEKS.map((list, i) => i !== now && el('div', {}, h('h3', 'Week ' + (i + 1)), ...items(list))).filter(Boolean);
  return [el('div', { className: 'hfold week' }, h('h3', `Buy this week · ${now + 1} of ${FOOD_WEEKS.length}`), ...items(FOOD_WEEKS[now]),
      el('a', { className: 'send safe wk', href: 'sms:?&body=' + encodeURIComponent(text), textContent: 'Text this week to family' })),
    el('details', { className: 'hfold' }, el('summary', {}, el('span', { className: 'hf' }, el('b', { textContent: 'Other weeks' }))), ...rest,
      p('Skip dented, bulging or rusty cans. Pick dates at least a year out. Check allergies first.', 'dim')), gearList()];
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
      ...(stockTab === 'need' ? foodWeeks() : []), ...(stockTab === 'need' ? [h('h2', 'Everything still needed')] : []), ...s[stockTab].map((g, i) => category(stockTab, g, i, stockTab === 'need' ? i : s.need.length + i)),
      p(`For ${s.people} people, as of ${s.asOf}`, 'dim'), card(h('h3', 'About these numbers'), ...s.notes.map(t => p(t, 'dim'))));
  };
  find.oninput = draw;
  draw();
  return [el('div', { className: 'top' }, h('h1', 'Supplies')), find, list];
}
// One line per document; the "where is it kept" box opens only when tapped.
function whereRow(tick, id, name) {
  const row = el('div', { className: 'doc' });
  const closed = () => {
    const kept = store.get('where.' + id, '');
    const open = el('button', { type: 'button', className: 'kept', textContent: kept || 'Where?', ariaLabel: `Where ${name} is kept${kept ? ': ' + kept : ''}` });
    open.onclick = () => {
      const note = el('input', { type: 'text', className: 'where', value: store.get('where.' + id, ''), placeholder: 'Where is it kept?', maxLength: 80, ariaLabel: `Note: where ${name} is kept` });
      note.oninput = () => store.set('where.' + id, note.value);
      note.onblur = closed;
      note.onkeydown = e => { if (e.key === 'Enter') note.blur(); };
      row.replaceChildren(tick, note);
      note.focus();
    };
    row.replaceChildren(tick, open);
  };
  closed();
  return row;
}
function lines(c) {
  const ticks = store.get('ticks', {});
  const out = [];
  if (c.editable) {
    const box = el('textarea', { value: store.get('text.' + c.id, c.body) });
    const me = mine();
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
      const tick = el('label', { className: 'tick' }, box, h('span', item.text));
      out.push(c.where ? whereRow(tick, id, item.text) : tick);
    } else out.push(p(item.text));
  }
  return out;
}
function myContacts() {
  const people = mine().people;
  if (!people.length) return [p('Add them under My details.', 'dim')];
  return people.flatMap(line => {
    const number = (line.match(/\+?[\d(][\d\s().-]{5,}\d/) || [''])[0];
    const name = nameIn(line);
    return [el('div', { className: 'person' }, face(name, 48), el('div', {}, p(line),
      number && el('a', { className: 'tel', href: 'tel:' + number.replace(/[^\d+]/g, ''), textContent: 'Call ' + number })))];
  });
}
// Opens a group text that is already written. Nothing is sent until Send is tapped.
const isApple = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
// Each writes a group text. Nothing is sent until Send is tapped.
const numberIn = line => (line.match(/\+?[\d(][\d\s().-]{5,}\d/) || [''])[0];
const dial = n => n.replace(/[^\d+]/g, '');
// A recent position, only when the person turned this on. It is fetched ahead, so a tap opens the text at once.
let spot = null;
function findMe(done) {
  if (!store.get('loc') || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(pos => {
    spot = { at: Date.now(), link: `https://maps.google.com/?q=${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}` };
    done?.();
  }, () => { done?.(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
}
const fresh = () => store.get('loc') && spot && Date.now() - spot.at < 5 * 60000;
function smsHref(numbers, message) {
  const body = encodeURIComponent(message);
  return isApple() ? `sms:${numbers.length ? '/open?addresses=' + numbers.join(',') + '&' : '&'}body=${body}` : `sms:${numbers.join(',')}?body=${body}`;
}
function textFamily(easy) {
  const me = mine();
  const numbers = [...me.people, me.away || ''].map(line => dial(numberIn(line))).filter(Boolean);
  // Good news goes only to whoever an owner listed for check-ins. A call for help goes to everyone saved.
  const captains = (data.checkin || []).map(line => dial(numberIn(line))).filter(Boolean);
  const links = [['I’m safe', 'I’m safe.', 'safe'], ['On my way', `I’m on my way to ${data.meetingPlace}.`, 'way'], ['Need help', 'I need help. Please call me.', 'help']]
    .filter(([label]) => !easy || label !== 'On my way')
    .map(([label, message, cls]) => {
      const a = el('a', { className: 'send ' + cls, textContent: easy && label === 'Need help' ? 'I need help' : label });
      // a small pin in the corner shows that the location is in the message
      const status = cls === 'help' ? '' : cls;
      a.fill = () => { a.href = smsHref(status && captains.length ? captains : numbers, message + (fresh() ? ' My location: ' + spot.link : '')); a.classList.toggle('pin', !!fresh()); };
      a.fill();
      return a;
    });
  findMe(() => links.forEach(a => a.fill()));
  return el('div', { className: 'status' }, ...links);
}
async function locationToggle() {
  store.set('loc', !store.get('loc'));
  spot = null;
  show('me');
  findMe();
}
// ---- National Weather Service alerts ----
const nearby = () => store.get('place') || data.area || { lat: 39.8, lon: -76.98 };
const activeAlerts = () => (store.get('alerts')?.list || []).filter(x => !x.until || Date.parse(x.until) > Date.now());
async function fetchAlerts() {
  const at = nearby();
  const res = await fetch(`https://api.weather.gov/alerts/active?point=${(+at.lat).toFixed(4)},${(+at.lon).toFixed(4)}`, { headers: { Accept: 'application/geo+json' } });
  if (!res.ok) return;
  const list = ((await res.json()).features || []).map(x => x.properties).filter(x => x && x.event && x.status !== 'Test')
    .map(x => ({ event: x.event, headline: x.headline || '', text: x.description || '', todo: x.instruction || '', until: x.ends || x.expires || '' }));
  store.set('alerts', { at: Date.now(), list });
}
function alertBanner() {
  const slot = el('div', {});
  const draw = () => {
    const list = activeAlerts();
    slot.hidden = !list.length;
    if (list.length) slot.replaceChildren(el('button', { type: 'button', className: 'alert', onclick: () => show('alerts') },
      el('b', { textContent: 'Warning: ' + list[0].event + (list.length > 1 ? ` (+${list.length - 1})` : '') }), el('span', { textContent: '›' })));
  };
  draw();
  fetchAlerts().then(draw).catch(() => {});
  return slot;
}
function alertsPage() {
  const saved = store.get('alerts');
  return [header('Weather alerts'), saved && p('Checked ' + new Date(saved.at).toLocaleString(), 'dim'),
    ...activeAlerts().map(x => card(h('h3', x.event), p(x.headline, 'dim'), x.todo && el('p', { textContent: x.todo, style: 'white-space:pre-wrap;font-weight:600' }),
      el('p', { textContent: x.text, style: 'white-space:pre-wrap' }))),
    !activeAlerts().length && p('No alerts right now.', 'dim')].filter(Boolean);
}
// ---- the out-of-area contact ----
function awayCard() {
  const line = mine().away;
  if (!line || !numberIn(line)) return card(h('h3', 'Out-of-area contact'), p('One person far from home. When local calls jam, everyone checks in with them.', 'dim'), button('Add under My details', () => show('setup'), 'light'));
  const number = dial(numberIn(line));
  return card(h('h3', 'Out-of-area contact'), p(line), el('a', { className: 'tel', href: 'tel:' + number, textContent: 'Call' }), ' ',
    el('a', { className: 'tel', href: smsHref([number], 'Checking in. I’m OK. Please pass it on to the family.'), textContent: 'Text a check-in' }));
}
// Photos the owners published, matched to a contact by name.
const photoOf = name => Object.entries(data.photos || {}).find(([who]) => who.trim().toLowerCase() === (name || '').trim().toLowerCase())?.[1];
const face = (name, size) => photoOf(name)
  ? el('img', { className: 'face', src: photoOf(name), alt: '', style: `width:${size}px;height:${size}px` })
  : el('span', { className: 'face', textContent: (name || '?').trim().charAt(0).toUpperCase(), style: `width:${size}px;height:${size}px;font-size:${size / 2.4}px`, ariaHidden: 'true' });
const nameIn = line => line.replace(numberIn(line), '').replace(/[\s:,\-–]+$/, '').trim();
// The first saved contact gets a one-tap call button.
function callFirst() {
  const line = mine().people.find(numberIn);
  if (!line) return button('＋ Add a family phone number', () => show('setup'), 'add');
  const name = nameIn(line);
  return el('a', { className: 'send call', href: 'tel:' + dial(numberIn(line)) }, photoOf(name) && face(name, 34), 'Call ' + (name || numberIn(line)));
}
function navigateButton() {
  const to = encodeURIComponent(data.navAddress || data.meetingPlace);
  return [el('a', { className: 'send nav', target: '_blank', rel: 'noopener', textContent: 'Navigate to ' + data.meetingPlace,
    href: isApple() ? `https://maps.apple.com/?daddr=${to}` : `https://www.google.com/maps/dir/?api=1&destination=${to}` }),
    p('No signal? Use Directions below.', 'dim')];
}
function printPlan() {
  const f = data.flyer, part = s => [h('h3', s[0]), ...s.slice(1).map(t => p(t))];
  const people = mine().people;
  return [el('div', { className: 'top noprint' }, button('‹ Back', back), h('h1', 'Printed plan')),
    button('Print', () => window.print(), 'light noprint'),
    p('If nothing happens, open Family Hub in Safari or Chrome and print from there.', 'dim noprint'),
    el('div', { className: 'sheet' }, h('small', 'FAMILY EMERGENCY PLAN'), h('h1', f.title), p(f.subtitle),
      ...part(f.sections[0]), ...part(f.sections[1]),
      ...(data.backup ? [h('h3', 'Backup: ' + data.backup.heading), p(data.backup.name + ' house: ' + data.backup.address), p(data.backup.note)] : []),
      h('h3', 'First'), p('☐ Get safe   ☐ Check on everyone   ☐ Text, don’t call   ☐ Grab medications'),
      h('h3', 'Numbers'), p('Emergency 911'), p('Poison Help 1-800-222-1222'), ...people.map(x => p(x)), ...(mine().away ? [p('Out of area: ' + mine().away)] : []), p('______________________   ______________'))];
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
const rowNames = { 'comp-directions': 'Directions', 'family-jobs': 'Family jobs', flyer: 'Family plan', maps: 'Maps', me: 'Emergency contacts', 's-house': 'Shutoffs & house info' };
function emergencyRow(id, open) {
  const stack = kids => el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, ...kids);
  const c = data.cards[id];
  const body = id === 'me' ? card(...myContacts().filter(Boolean)) : id === 'flyer' ? stack(plan()) : id === 'maps' ? stack(maps()) : card(...lines(c).filter(Boolean));
  return el('details', { open }, h('summary', rowNames[id] || c.title), body);
}
function emergency(which) {
  const group = data.groups[which];
  return [el('div', { className: 'top' }, button('‹ Back', back), h('h1', group[0])),
    group[2].includes('me') && awayCard(),
    ...group[2].map(id => emergencyRow(id, group[2].length === 1))].filter(Boolean);
}

// ---- learning ----
// Each topic: title, note, the basics everyone sees, and extra detail for the people in charge.
const topics = [
  ['CPR and choking', 'What to do before help arrives', [
    'Not responding and not breathing normally: call 911 and put the phone on speaker.',
    'Adult: push hard and fast in the middle of the chest, about 2 inches deep, 100 to 120 times a minute. Don’t stop until help takes over.',
    'Use an AED as soon as there is one. It talks you through it.',
    'Choking and can’t cough, speak or breathe: 5 back blows, then 5 belly thrusts. Repeat.'], [
    'Children and babies need breaths too: 30 pushes, then 2 breaths.',
    'Choking baby under 1: 5 back blows, then 5 chest thrusts. No belly thrusts.',
    'If a choking person passes out, call 911 and start CPR.',
    'Pregnant, or too large to reach around: use chest thrusts instead of belly thrusts.']],
  ['Bleeding and burns', 'Basic first aid', [
    'Heavy bleeding: call 911 and press hard on the wound with a cloth. Don’t lift to look.',
    'Burn: cool it under cool running water for 20 minutes. No ice or butter.',
    'Take off rings and tight things near a burn before it swells.'], [
    'Bleeding from an arm or leg that pressure won’t stop: put a tourniquet 2 to 3 inches above the wound, not on a joint. Tighten until it stops and note the time.',
    'Get care for burns that are deep, larger than your palm, or on the face, hands, feet, groin or a joint.',
    'Shock (pale, clammy, confused): lay them flat, keep them warm, call 911.']],
  ['Fire at home', 'Alarms, escape and extinguishers', [
    'Get out, stay out, then call 911.',
    'Test smoke alarms every month.',
    'Know two ways out of each room and one meeting spot outside.',
    'Stay low under smoke. Feel a door before opening it.'], [
    'Walk the escape plan with everyone twice a year, once at night.',
    'Extinguisher, only for a small fire with a way out behind you: pull, aim low, squeeze, sweep.',
    'Grease fire: slide a lid on and turn off the heat. Never water.',
    'Replace smoke alarms after 10 years.']],
  ['Power outage', 'Food, heat and carbon monoxide', [
    'Generators, grills and camp stoves go outside only, at least 20 feet from doors and windows.',
    'Keep the fridge shut: food stays cold about 4 hours. A full freezer holds about 48 hours.',
    'Headache, dizziness or sleepiness indoors: get to fresh air and call 911.'], [
    'Put battery carbon monoxide alarms on every sleeping level.',
    'When in doubt, throw food out. Never taste it to check.',
    'Anyone on powered medical equipment needs a backup power plan now.',
    'Unplug electronics. Leave one light on so you know when power returns.']],
  ['Safe water', 'Storing and treating water', [
    'Store at least 1 gallon per person per day.',
    'Unsafe tap water: use bottled, or boil it at a rolling boil for 1 minute.',
    'Never drink flood water.'], [
    'Can’t boil: use unscented household bleach. Per gallon, 8 drops of 6% or 6 drops of 8.25%. Stir and wait 30 minutes.',
    'Cloudy water: filter it through a clean cloth first and double the drops.',
    'Boiling and bleach do not remove fuel or chemicals. Use other water.',
    'Above 6,500 feet, boil for 3 minutes.']],
  ['Severe weather', 'Watch or warning, where to go', [
    'A watch means it could happen. A warning means act now.',
    'Tornado warning: lowest floor, inside room, away from windows. Cover your head.',
    'Flooded road: turn around.',
    'Thunder: stay indoors until 30 minutes after the last one.'], [
    'Keep phone emergency alerts on and have a battery weather radio.',
    'Mobile home or car in a tornado warning: get to a sturdy building.',
    'Winter storm: fill medications early and keep the car fuel tank at least half full.',
    'Decide before the storm who checks on which relatives.']],
];
const trusted = [
  ['How to use Family Hub (video)', 'how-to.mp4'],
  ['Hands-only CPR', 'https://cpr.heart.org/en/cpr-courses-and-kits/hands-only-cpr'],
  ['Red Cross classes', 'https://www.redcross.org/take-a-class'],
  ['Ready.gov: make a plan', 'https://www.ready.gov/plan'],
  ['Ready.gov', 'https://www.ready.gov'],
  ['Off Grid Survival (private blog, not official)', 'https://offgridsurvival.com'],
  ['The Organic Prepper (private blog, not official)', 'https://www.theorganicprepper.com'],
  ['CDC: safe water in an emergency', 'https://www.cdc.gov/water-emergency/about/index.html'],
];
const learnRows = () => [row('Threat watch', 'Calm, Watch or Act', 'threat'), row('Educate yourself', 'CPR, fire, water and more', 'learn'), row('Links and videos', 'How-to video and trusted sites', 'links')];
function learnPage(which) {
  const t = topics[which];
  if (!t) return [header('Educate yourself'), ...topics.map((x, i) => row(x[0], x[1], 'learn/' + i)), row('Survival basics', 'Priorities, water, warmth, rescue and more', 'survival'), row('No doctor nearby', 'Home care when help is far', 'doctor')];
  const list = lines => card(...lines.map(x => p(x)));
  return [header(t[0]), list(t[2]), captain() && h('h2', 'More detail for captains'), captain() && list(t[3])].filter(Boolean);
}
function linksPage() {
  const link = ([title, url]) => el('a', { className: 'send', href: url, target: '_blank', rel: 'noopener', textContent: title });
  const family = (data.links || []).map(splitLink).filter(x => /^https:\/\//i.test(x[1]));
  return [header('Links and videos'), family.length && h('h2', 'From the family'), ...family.map(link),
    family.length && h('h2', 'Trusted sources'), ...trusted.map(link), p('Websites need internet.', 'dim')].filter(Boolean);
}
// A saved link is one line: the title, then the address.
const splitLink = line => { const at = line.search(/https:\/\//i); return at < 0 ? [line, ''] : [line.slice(0, at).replace(/[\s:|]+$/, '') || line.slice(at), line.slice(at).trim()]; };

// ---- survival basics ----
// Our own wording from public guidance. Title, note, everyone's list, more detail, what to look up in a survival handbook.
const survival = [
  ['First things first', 'What to do in what order', [
    'Stay calm, stop and think before you move.',
    'PLAN: Protection, Location, Acquisition, Navigation.',
    'Protection: get away from danger, then get sheltered and warm.',
    'Location: make yourself easy to find.',
    'Acquisition: water first, then food.',
    'Navigation: stay put unless moving is safer.'], [
    'Rule of threes, roughly: 3 minutes without air, 3 days without water, 3 weeks without food.',
    'What keeps people going: the will to live first, then knowledge, then gear.',
    'Stay with a wreck or vehicle if it is safe. It is easier to spot and gives shelter.',
    'Before a trip, tell someone your route and when you will be back.'], 'Essentials and Strategy, pages 12 to 61'],
  ['Water', 'Finding, storing and making it safe', [
    'Use stored water first: at least 1 gallon per person per day.',
    'Don’t ration drinking water. Save sweat instead: rest in shade, sip, and cut back on cooking and washing.',
    'Unsure it is safe? Boil it for 1 minute.',
    'Never drink flood water, sea water or water with fuel or chemicals in it.'], [
    'Hidden supplies at home: the water heater tank, melted ice cubes and liquid from canned food.',
    'Turn off the main water valve if the city supply may be contaminated.',
    'Outdoors, look in valley bottoms, collect rain and dew, or dig in a dry stream bed. Treat whatever you find.',
    'Melt ice or snow before drinking it, and never drink urine.',
    'Bleach amounts are under Safe water in Educate yourself.'], 'Essentials, pages 12 to 49'],
  ['Staying warm', 'Layers, dry clothes, one room', [
    'Get dry. Wet clothes pull heat away fast.',
    'Wear layers and cover your head and hands.',
    'Sit on something insulating, not bare ground.',
    'Gather everyone in one room.',
    'COLD: keep Clean, avoid Overheating, wear Loose layers, stay Dry.',
    'Never heat indoors with a grill, camp stove or generator.'], [
    'Cold warning signs: hard shivering, clumsiness, slurred speech, confusion. Call 911.',
    'Warm the chest and body first, with dry blankets. Don’t rub arms or legs.',
    'Sweet warm drinks only if fully awake. No alcohol.',
    'Frostbite: don’t rub it, and don’t rewarm it if it may freeze again.',
    'Block drafts and close unused rooms. Keep a carbon monoxide alarm on.'], 'Climate and Terrain, pages 62 to 107'],
  ['Shelter', 'When home isn’t safe', [
    'Stay home if it is safe. Leave if officials say to, or if there is fire, gas or serious damage.',
    'Go to the family meeting place if you can get there safely.',
    'Stuck in a car: stay with it, and run the engine only with the tailpipe clear.'], [
    'Outdoors, get out of wind and rain first, then insulate yourself from the ground.',
    'Avoid low ground that can flood and trees with dead limbs.',
    'A tarp over a tied rope makes a quick roof. A small space holds heat better.',
    'Give a snow shelter an air hole, especially with a flame inside.',
    'In a stuck car, run the engine about 10 minutes an hour with a window cracked.'], 'Camp Craft, pages 244 to 347'],
  ['Fire', 'Outdoors only, safely', [
    'Build fires outside only, well away from the house, tents and branches.',
    'Keep water or dirt beside it and never leave it alone.',
    'Never use gasoline to start or boost a fire.',
    'Order: tinder, then pencil-thin kindling, then fuel logs.'], [
    'Keep lighters and waterproof matches in each go-bag.',
    'Build up in steps: dry tinder, then small sticks, then larger wood.',
    'Check for burn bans and dry, windy weather first.',
    'Drown it, stir, and feel for heat before you leave.'], 'Camp Craft, pages 244 to 347'],
  ['First aid', 'Call 911 first', [
    'Check that it is safe for you before you help.',
    'Call 911 and follow what the dispatcher says.',
    'Don’t move someone with a head, neck or back injury unless they are in danger.',
    'Keep them warm and calm until help arrives.'], [
    'Treat in this order: breathing, bleeding, wounds, broken bones, shock.',
    'Note what happened, when, and any medicines or allergies.',
    'Possible broken bone: hold it still the way you found it.',
    'Heat stroke (hot, confused, collapsing) is an emergency: call 911 and cool them fast. Heavy sweating and cramps: shade, rest and water.',
    'Snakebite: stay still and call 911. Don’t cut or suck the bite.',
    'Keep a stocked first aid kit at home and in each car.',
    'CPR, choking, bleeding and burns are under Educate yourself.'], 'Health, pages 392 to 479'],
  ['Signaling for help', 'Three of anything', [
    'Try 911 even with a weak signal. A text may get through when a call won’t.',
    'Three of anything means distress: three whistle blasts, three flashes, three fires far apart.',
    'Stay where you are if people know where to look.'], [
    'Keep a whistle and flashlight in each go-bag. A whistle carries farther than shouting.',
    'SOS by light: three short, three long, three short.',
    'On a radio, speak with steady rhythm, speed, volume and pitch.',
    'Ground letters at least 10 feet long: V need help, X need medical help, Y yes, N no, arrow for the way you went.',
    'Helicopter: secure loose items, wait for the crew’s signal, approach from the front where the pilot sees you, never near the tail.',
    'A mirror can flash an aircraft. Bright cloth or large ground letters help too.',
    'Save battery: low power mode, and check messages at set times.'], 'Rescue, pages 504 to 527'],
  ['Car emergencies', 'Water, brakes, railway tracks', [
    'Car going into water: seatbelt off, window open, children out, then you. Do it at once.',
    'Stuck on railway tracks: everyone out right away. Don’t try to save the car.',
    'Brakes fail: foot off the gas, hazard lights on, shift down and slow with the parking brake gently.'], [
    'If the window won’t open, break a side window, not the windshield.',
    'At tracks, move away at an angle toward where the train is coming from, then call the number on the blue crossing sign, or 911.',
    'Pump the brake pedal, and steer for an uphill lane or soft shoulder.'], 'Strategy, pages 50 to 61'],
  ['Survival kit', 'Small things that matter', [
    'Waterproof matches or a lighter, flashlight and whistle.',
    'Water and a way to treat it, and a foil blanket.',
    'First aid supplies and any medicines you need.',
    'Warm, dry layers. Wool or fleece beats cotton.'], [
    'Add a candle, compass, sewing needle and thread, and a magnifying glass.',
    'A small tin holds a pocket kit. Check it and replace old items twice a year.',
    'A phone or GPS helps but can die, so carry a paper map too.',
    'Pick a pack that puts the weight on your hips.'], 'Essentials, pages 12 to 49'],
  ['Finding your way', 'Sun, stars and getting unlost', [
    'Lost? Stop. Stay where you are if people will look for you.',
    'Tell someone your route before you go.',
    'Keep a paper map and compass. Phones die.'], [
    'Shadow stick: mark the tip of its shadow, wait 15 to 20 minutes, mark again. The first mark is west, the second east.',
    'Watch: point the hour hand at the sun. South is halfway to 12 (use 1 in daylight saving time).',
    'At night, the two stars at the end of the Big Dipper’s cup point to the North Star.',
    'Thickening high clouds often mean rain is coming. Towering dark clouds mean thunderstorms.'], 'Reading the Signs and On the Move, pages 348 to 391'],
  ['Wild food', 'When in doubt, don’t eat it', [
    'Eat stored food first. People last far longer without food than without water.',
    'Never eat a wild plant or mushroom you can’t identify for certain.',
    'Short of water? Eat little, since digestion uses it.'], [
    'Avoid milky sap, bitter or soapy taste, and umbrella-shaped flower clusters.',
    'Cook meat and fish thoroughly.',
    'Fishing, hunting and trapping need licenses and have legal limits.',
    'Preserve extra meat by drying, smoking or salting.'], 'Food, pages 108 to 243'],
  ['Other disasters', 'Earthquake, wildfire, chemical, nuclear', [
    'Earthquake: drop, cover and hold on.',
    'Wildfire or evacuation order: leave early.',
    'Nuclear blast: don’t look at the flash. Get down, then get inside and stay there.',
    'Chemical release: follow officials. Get away upwind, or shut yourself inside.'], [
    'After a quake, expect aftershocks. If you smell gas, get out.',
    'Nuclear: go to a basement or the middle of a brick or concrete building for at least 24 hours. Remove outer clothes and wash skin and hair, without conditioner.',
    'Chemical: indoors, shut windows, vents and fans, and seal gaps with plastic and tape.',
    'Trapped by wildfire: get to water or already burned ground and call 911.',
    'Illness outbreak: stay apart, keep clean and wear a good mask.'], 'Disasters, pages 528 to 571'],
  ['On the water', 'Boats and river crossings', [
    'Wear a life jacket on boats.',
    'Don’t cross fast or flooded water.',
    'If a boat overturns but floats, stay with it.',
    'Never drink sea water.'], [
    'Abandoning a boat: dress warmly, wear the jacket and step up into the raft if you can.',
    'Marine radio emergencies go on VHF channel 16.',
    'If you must cross a stream: pick a wide, slow, straight part, unbuckle your pack’s waist belt, face upstream and use a pole.',
    'Catch rain for drinking and keep shaded from the sun.'], 'On the Move and Survival at Sea, pages 372 to 391 and 480 to 503'],
];
// ---- when there is no doctor ----
// Our own wording, for times when care can't be reached. Same layout as Survival basics.
const doctor = [
  ['Get help now if', 'Danger signs', [
    'Trouble breathing, chest pain, or blue or gray lips.',
    'Heavy bleeding, fainting, or new confusion.',
    'High fever with a stiff neck or a new rash.',
    'Severe belly pain, or vomiting that won’t stop.',
    'Call 911. Poison Help is 1-800-222-1222.'], [
    'Shock (pale, clammy, fast weak pulse, confused): lay them flat, stop bleeding, keep them warm.',
    'Very little or no urine, or too sleepy to drink, means serious dehydration.',
    'Severe allergic reaction: use an epinephrine pen if they have one, then call 911.'], 'first chapters and First Aid'],
  ['Fever', 'Rest, fluids, watch closely', [
    'Baby 3 months or younger with 100.4°F or higher: call a doctor right away.',
    'Rest, light clothing and plenty of fluids.',
    'No aspirin for anyone under 19.'], [
    'Acetaminophen or ibuprofen helps comfort. Follow the label by weight. No ibuprofen under 6 months.',
    'Cool with lukewarm water, never ice or alcohol.',
    'Baby 3 to 6 months with 101°F or higher: call the doctor.',
    'Write down temperatures and times.'], 'How to Take Care of a Sick Person'],
  ['Diarrhea and dehydration', 'Keep fluids going', [
    'Give small sips often, even after vomiting.',
    'Keep eating, and keep breastfeeding babies.',
    'Dry mouth, no tears or little urine: they need fluids now.',
    'Call a doctor for a baby, blood in the stool, or if it keeps getting worse.'], [
    'Store-bought rehydration packets or drink are best.',
    'Homemade: 1 liter clean water, half a level teaspoon salt, 8 level teaspoons sugar. Measure carefully, since too much salt is dangerous.',
    'Antibiotics don’t help most diarrhea.'], 'How to Take Care of a Sick Person'],
  ['Checking a sick person', 'What to notice', [
    'Ask what hurts, when it started and what changes it.',
    'Know their medicines and allergies.',
    'Look at breathing, skin color and how alert they are.'], [
    'Adult resting pulse is about 60 to 100 a minute. Children run faster.',
    'Adult resting breathing is about 12 to 20 a minute. Fast, labored or pulling in at the ribs is urgent.',
    'Normal temperature is about 98.6°F.',
    'Also check for a stiff neck, a hard or tender belly, uneven pupils and yellow eyes.'], 'How to Examine a Sick Person'],
  ['Wounds, breaks and bites', 'Clean, cover, hold still', [
    'Press on bleeding. Then wash small wounds with clean water and cover them.',
    'Possible broken bone: don’t straighten it. Hold it still.',
    'Sprain: rest, ice wrapped in cloth, gentle wrap, raise it.',
    'Animal or human bite: wash well and call a doctor.'], [
    'Splint past the joint above and below. Check fingers or toes stay warm and can feel.',
    'Don’t close deep, dirty or bite wounds yourself.',
    'Spreading redness, pus, heat or fever means infection: get care.',
    'Keep tetanus shots current.'], 'First Aid'],
  ['Medicines', 'Use less, use right', [
    'Take only what is needed, at the label dose.',
    'Antibiotics don’t work on colds or flu.',
    'Never share prescriptions.'], [
    'Keep a list of everyone’s medicines, doses and allergies.',
    'Dose children by weight, with the measure that comes with the medicine.',
    'Finish antibiotics as prescribed. Check expiration dates.',
    'Keep extra prescription medicine on hand when your doctor and insurer allow.'], 'Right and Wrong Use of Modern Medicines'],
  ['Staying healthy', 'Most sickness can be prevented', [
    'Wash hands with soap before food and after the toilet.',
    'Drink only safe water. Cover food.',
    'Brush teeth daily and keep shots up to date.'], [
    'No working toilet: keep waste well away from and downhill of any water.',
    'Empty standing water where mosquitoes breed.',
    'Eat a mix: grains, protein, fruit and vegetables.'], 'Prevention and Nutrition'],
];
// Step by step, shown to everyone under the short lines. Each entry: a heading, then its steps.
const guides = {
  'First things first': [
    ['In the first 5 minutes', ['Stop. Take a few slow breaths before you do anything.', 'Look for what can hurt you now: fire, gas smell, rising water, downed wires, traffic.', 'Get yourself out of danger, then help others if it is safe.', 'Count everyone. Check who is hurt.', 'Call 911 if anyone is in danger.']],
    ['In the first hour', ['Treat bleeding and breathing problems first.', 'Get everyone dry and out of wind, sun or cold.', 'Text your family captain: where you are, who is with you, who is hurt.', 'Turn on a radio for official instructions.', 'Fill clean containers with water while the tap still runs and is safe.']],
    ['Stay or go', ['Stay if the house is safe and you have water, heat and needed medicine.', 'Go if officials say so, or you lack safe water, heat or medicine you cannot do without.', 'Decide early and in daylight. Waiting makes the trip harder.', 'Leave a note with the time, who is with you and which way you are going.']]],
  'Water': [
    ['How much you need', ['Drinking and cooking: at least 1 gallon per person per day.', 'More for heat, illness, pregnancy and nursing.', 'A person who is very thirsty with dark urine needs water now.']],
    ['Where to find it at home', ['Water heater: turn off its power or gas, open a hot tap upstairs to let air in, then drain from the valve at the bottom into a clean container.', 'Pipes: open the highest tap, then draw from the lowest one.', 'Melted ice cubes and liquid in canned vegetables.', 'Do not drink water from radiators, water beds or swimming pools.']],
    ['Make it safe by boiling', ['If cloudy, let it settle, then pour it through a clean cloth or coffee filter.', 'Bring to a rolling boil for 1 minute. Above 6,500 feet, 3 minutes.', 'Let it cool covered, then keep it in a clean closed container.']],
    ['Make it safe with bleach', ['Use plain, unscented bleach. Read the strength on the label.', 'Per gallon of clear water: 8 drops of bleach that is 5% to 9% strength.', 'Stir and wait 30 minutes. It should smell faintly of chlorine.', 'No smell: add the same dose again and wait 15 more minutes.', 'Cloudy or very cold water: double the drops.']],
    ['If you have no stove or bleach', ['Fill clear plastic drink bottles, 2 liters or smaller, with clear water.', 'Lay them in full sun for 6 hours. If it is mostly cloudy, leave them 2 full days.', 'This kills many germs but not chemicals. Use it as a last choice.']]],
  'Staying warm': [
    ['Set up a warm room', ['Pick a small room with few windows, away from the north wind if you can.', 'Hang blankets over windows and doorways. Roll towels along the gaps under doors.', 'Pitch a tent or make a blanket tent over the beds to hold body heat.', 'Sleep close together. Put cardboard or cushions under you.']],
    ['Dress', ['Next to skin: wool or synthetic, not cotton.', 'Middle: fleece or sweater. Outer: something that stops wind and water.', 'Hat, dry socks, mittens. Change anything damp at once.', 'Eat something and drink: your body makes heat from food.']],
    ['Hypothermia', ['Signs: hard shivering, mumbling, stumbling, sleepiness. Shivering that stops is worse.', 'Call 911. Move them gently to warmth and take off wet clothes.', 'Wrap the chest, head and neck first. Skin-to-skin under blankets helps.', 'Warm packs wrapped in cloth on chest, armpits and groin.', 'If they are not breathing normally, start CPR.']],
    ['Frostbite', ['Signs: numb, white, grayish or waxy skin on fingers, toes, ears or nose.', 'Get inside. Take off rings and wet things.', 'Only if it will not freeze again: soak in warm water, comfortable to an unhurt elbow, about 20 to 30 minutes.', 'Do not rub it, walk on frozen feet, or use a heating pad or fire.', 'Get medical care.']]],
  'Shelter': [
    ['At home with damage', ['Smell gas: leave at once. Do not flip switches. Call from outside.', 'Cracks in walls, a sagging roof or a shifted foundation: stay out.', 'Water near outlets: do not step in it.', 'If you can stay, live in the one driest, soundest room.']],
    ['Outdoors with a tarp', ['Pick high, flat, dry ground, away from dead limbs and water channels.', 'Tie a rope between two trees about waist high.', 'Drape the tarp over it, open end away from the wind.', 'Weight or stake the edges. Lay leaves, cushions or cardboard underneath.']],
    ['Stranded in a car', ['Stay with the car. It is easier to find than a person.', 'Clear snow from the exhaust pipe before running the engine.', 'Run it about 10 minutes each hour with a window cracked.', 'Tie something bright to the antenna or door.', 'Use floor mats and maps as extra insulation.']]],
  'Fire': [
    ['Build it', ['Clear a 10 foot circle down to bare dirt or use a metal fire pit.', 'Gather three piles first: tinder, pencil-thin sticks, larger wood.', 'Tinder: dry grass, birch bark, dryer lint, shredded paper.', 'Make a small tepee of thin sticks over the tinder, leaving a gap on the windward side.', 'Light the tinder low. Add bigger pieces as each size catches.']],
    ['Wet weather', ['Split larger sticks to reach the dry wood inside.', 'Use standing dead branches, not wood lying on the ground.', 'Start on a platform of bark or sticks off the wet soil.', 'Cotton balls with petroleum jelly burn for several minutes.']],
    ['Put it out', ['Pour water on it, stir the ashes, pour again.', 'Feel above the ashes with the back of your hand. Warm means not out.']]],
  'First aid': [
    ['Choking', ['Adult or child who cannot cough, speak or breathe: call 911.', '5 back blows between the shoulder blades, then 5 thrusts just above the navel. Repeat.', 'Baby under 1: 5 back blows and 5 chest thrusts. Never belly thrusts.', 'Passes out: start CPR.']],
    ['Check the person', ['Make sure the scene is safe for you.', 'Tap and shout. No response and not breathing normally: call 911 and start CPR.', 'CPR for adults: push hard and fast in the center of the chest, about 2 inches deep, 100 to 120 a minute. If trained, 30 pushes then 2 breaths.', 'Use an AED as soon as one arrives and follow its voice.']],
    ['Heavy bleeding', ['Press hard with a clean cloth and do not lift to look.', 'Pack a deep wound with cloth and keep pressing.', 'Arm or leg still pouring: put a tourniquet 2 to 3 inches above the wound, not on a joint.', 'Tighten until bleeding stops. Write the time. Do not loosen it.', 'Still bleeding: put a second tourniquet above the first.']],
    ['Burns', ['Cool under cool running water for 20 minutes.', 'Remove rings and tight things before swelling.', 'Cover loosely with plastic wrap or a clean cloth. Leave blisters.', 'Call 911 for burns that are large, deep, on the face, hands or groin, or from electricity.']],
    ['Stroke and heart attack', ['Stroke (BE FAST): sudden loss of balance or eyesight, drooping face, weak arm, slurred speech. Call 911 and note the time it began.', 'Heart attack: chest pressure, pain into arm or jaw, breathless, sweating. Call 911.', 'Chew an aspirin only if 911 says to and they are not allergic.']]],
  'Signaling for help': [
    ['What to send', ['Text if calls fail: who, where, what is wrong, how many.', 'Keep the phone in low power mode and check at set times.', 'Three whistle blasts, pause, repeat.', 'At night, flash SOS: three short, three long, three short.']],
    ['Be seen from the air', ['Use an open spot. Make shapes at least 10 feet long in strong contrast.', 'V means need help. X means need medical help. An arrow shows which way you went.', 'Mirror: hold it by your eye, sight the aircraft between two raised fingers, and tilt until the flash crosses them.', 'When rescuers arrive, stay put and let them come to you.']]],
  'Car emergencies': [
    ['Car in water', ['Seatbelt off.', 'Window open or broken right away, before water reaches it.', 'Children out first, oldest helping youngest. Then you.', 'Do not call from inside. Get out, then call 911.']],
    ['Brakes fail', ['Lift off the gas and turn on hazard lights.', 'Pump the brake pedal.', 'Shift to a lower gear.', 'Pull the parking brake gently, a little at a time.', 'Steer to an uphill slope or soft shoulder. Do not turn the engine off while moving.']],
    ['Keep in the car', ['Blanket, warm hat and gloves.', 'Water, snacks, flashlight, first aid kit.', 'Jumper cables, scraper, a bag of sand or cat litter in winter.', 'Keep the tank at least half full.']]],
  'Survival kit': [
    ['One bag per person', ['Water for a day and food that needs no cooking.', 'Seven days of medicines, a written list of them, spare glasses.', 'Flashlight, spare batteries, whistle.', 'Phone charger and battery pack.', 'Warm layer, socks, sturdy shoes, rain gear.', 'Copies of ID and insurance, small bills, family phone numbers on paper.']],
    ['Shared house kit', ['First aid kit and a fire extinguisher.', 'Battery or crank weather radio.', 'Carbon monoxide alarm with batteries.', 'Manual can opener, lighter, matches, tarp, duct tape.', 'Toilet bags, soap and period supplies.']],
    ['Twice a year', ['Replace water and food near their dates.', 'Test lights and radio. Swap batteries.', 'Check medicine dates and clothing sizes.']]],
  'Finding your way': [
    ['If you are lost', ['Stop and sit down. Do not keep walking on a guess.', 'Think back to the last place you were sure of.', 'Stay put if anyone knows your route.', 'Move only if you have a clear, safe way out, and mark your path.']],
    ['Find north and south', ['Push a stick into level ground. Mark the tip of its shadow.', 'Wait 15 to 20 minutes and mark the new tip.', 'Stand with the first mark at your left foot and the second at your right. You face north.', 'At night, follow the two end stars of the Big Dipper cup to the North Star.']]],
  'Wild food': [
    ['Stretch stored food first', ['Eat what spoils first: fridge, freezer, then pantry.', 'Count calories and people, and set a daily amount.', 'Give children, pregnant people and the ill their share first.', 'Soak dry beans overnight to save fuel.']],
    ['Fishing', ['Buy a license and follow limits when rules are in force.', 'Fish early or late, near weeds, docks and fallen trees.', 'Keep fish alive or cold until cleaned. Cook until it flakes.']],
    ['What never to eat', ['Any mushroom you are not completely certain of.', 'Plants with milky sap or umbrella-shaped white flower clusters.', 'Food from a bulging, leaking or badly dented can.', 'Refrigerated food that has been above 40°F for over 2 hours.']]],
  'Other disasters': [
    ['Tornado', ['Basement or a windowless inner room on the lowest floor.', 'Cover your head and neck. Wear shoes.', 'Leave a mobile home or car for a sturdy building.']],
    ['Flood', ['Move to higher ground at once when warned.', 'Never walk or drive into moving or covered water.', 'Afterward, do not use flooded food, and have wiring checked.']],
    ['Earthquake', ['Drop to hands and knees. Cover under a sturdy table. Hold on.', 'Stay inside until shaking stops.', 'Then check for gas, fire and injuries.']],
    ['Nuclear or chemical', ['Get inside brick or concrete, a basement or the middle of the building.', 'Close windows and vents, turn off fans.', 'Stay at least 24 hours unless officials say otherwise.', 'Remove outer clothes, bag them, and wash.']]],
  'On the water': [
    ['Before you go', ['Life jacket on, not just aboard.', 'Check the forecast and tell someone when you will return.', 'Carry a whistle and keep the phone in a waterproof bag.']],
    ['In the water', ['Do not swim in cold water unless safety is very close.', 'Hold the boat or anything that floats.', 'Draw knees to chest to keep heat. Huddle if others are with you.', 'To help someone: reach or throw, do not jump in.']]],
  'Get help now if': [
    ['While you wait for help', ['Stay with them and keep watching breathing.', 'Unconscious but breathing: roll them onto their side.', 'Not breathing normally: start CPR.', 'Gather their medicine list and allergies.']],
    ['Severe allergic reaction', ['Signs: swelling of lips or throat, wheeze, hives with faintness.', 'Use epinephrine in the outer thigh at once, then call 911.', 'Lay them flat unless they cannot breathe that way.', 'Not better after 5 minutes: give a second dose if there is one.']],
    ['Seizure', ['Move hard things away. Put something soft under the head.', 'Do not hold them down or put anything in the mouth.', 'Turn them on their side when jerking stops.', 'Call 911 if it lasts over 5 minutes, repeats, or is their first.']]],
  'Fever': [
    ['Look after it', ['Take the temperature and write it with the time.', 'Offer small drinks often.', 'One light layer. Do not bundle them up.', 'Check breathing, alertness and urine every few hours.']],
    ['Medicine safely', ['Use the dose on the label, by weight for children.', 'Write down each dose so two people do not both give one.', 'Many cold remedies already contain acetaminophen. Do not double up.', 'Ask a pharmacist first with liver or kidney disease, stomach ulcers or blood thinners.']],
    ['Get care if', ['Fever lasts more than 3 days.', 'Stiff neck, rash that does not fade when pressed, trouble breathing or confusion.', 'A seizure, or they cannot keep fluids down.']]],
  'Diarrhea and dehydration': [
    ['Mix a rehydration drink', ['Wash hands.', '1 liter of safe water.', 'Half a level teaspoon of salt and 8 level teaspoons of sugar.', 'Stir and taste: no saltier than tears.', 'Make a fresh batch each day.']],
    ['How much to give', ['Under 2 years: a quarter to half cup after each loose stool.', '2 to 10 years: half to one cup after each loose stool.', 'Older: as much as they want.', 'Vomiting: wait 10 minutes, then a spoonful every minute or two.']],
    ['Stop it spreading', ['Sick person does not cook for others.', 'Wash hands with soap after every toilet visit and clean-up.', 'Clean surfaces with bleach solution.']]],
  'Checking a sick person': [
    ['Count pulse and breathing', ['Let them rest 5 minutes.', 'Pulse: two fingers on the wrist by the thumb. Count 30 seconds and double it.', 'Breathing: count chest rises for a full minute without telling them.', 'Write both down with the time.']],
    ['Check for dehydration', ['Dry mouth and tongue.', 'Sunken eyes, no tears.', 'Pinched skin on the belly is slow to fall flat.', 'Little or dark urine.']],
    ['Tell the doctor or 911', ['Age, weight, and main problem.', 'When it started and whether it is getting worse.', 'Temperature, pulse, breathing.', 'Medicines taken today, allergies, health conditions.']]],
  'Wounds, breaks and bites': [
    ['Clean a small wound', ['Wash your hands.', 'Stop bleeding with pressure.', 'Rinse with plenty of clean running water for several minutes.', 'Wash around it with soap. Pick out dirt.', 'Cover, and change the dressing daily or when wet.', 'Tetanus shot if the last was over 5 years ago and the wound is dirty.']],
    ['Splint a limb', ['Leave it in the position you found it.', 'Pad a board, rolled magazine or folded cardboard.', 'Reach past the joint above and below.', 'Tie snugly, not tight. Recheck color and feeling often.']],
    ['Bites', ['Animal or human: wash for 15 minutes and call a doctor. Ask about rabies.', 'Snake: call 911, stay still, remove rings, keep the limb level with the heart.', 'No cutting, sucking, ice or tourniquet on a snakebite.', 'Tick: pull straight out with fine tweezers close to the skin. Watch for rash or fever.']]],
  'Medicines': [
    ['Keep a medicine list', ['Name, what it is for, dose, time of day.', 'Allergies and doctor and pharmacy numbers.', 'One copy on the fridge, one in the go-bag.']],
    ['When supplies run short', ['Ask a doctor or pharmacist before stopping or splitting anything.', 'Never stop heart, seizure, blood thinner, steroid or insulin medicine on your own.', 'Tell aid workers early which medicines cannot be missed.']],
    ['Low blood sugar', ['Signs: shaky, sweaty, confused, hungry.', 'If awake and able to swallow: 4 glucose tablets or half a cup of juice.', 'Recheck in 15 minutes and repeat if needed, then eat.', 'Passed out: call 911. Put nothing in the mouth.']]],
  'Staying healthy': [
    ['Toilet without water', ['Line a bucket with two heavy bags. Keep a second bucket for urine.', 'Cover each use with sawdust, leaves or shredded paper.', 'Tie off at half full. Store away from food and water.']],
    ['Washing with little water', ['A jug with a small hole or tap makes a hand-washing station.', 'Wet, soap, scrub 20 seconds, rinse.', 'Hand sanitizer helps but does not kill every stomach germ.']],
    ['Look after the mind', ['Keep regular meal and sleep times.', 'Give everyone a job, including children.', 'Check on anyone quiet or alone. In crisis, call or text 988.']]],
};
// The one thing in each section that can kill if it is missed.
const warnings = {
  'First things first': 'Do not become the second casualty. Check the scene before you go in.',
  'Water': 'Never drink flood water or water with fuel or chemicals. Boiling and bleach will not fix it.',
  'Staying warm': 'Never burn a grill, camp stove or generator indoors. Carbon monoxide has no smell.',
  'Shelter': 'Gas smell: get out. Touch no switches.',
  'Fire': 'Never put gasoline on a fire.',
  'First aid': 'Call 911 first. Do not move a head, neck or back injury unless in danger.',
  'Signaling for help': 'Stay where rescuers expect you unless it is unsafe.',
  'Car emergencies': 'Never drive into water over the road.',
  'Survival kit': 'Medicines go first. Pack seven days.',
  'Finding your way': 'Do not travel in darkness or storm on a guess.',
  'Wild food': 'One wrong mushroom can kill. If not certain, do not eat it.',
  'Other disasters': 'Official orders override this manual.',
  'On the water': 'Cold water disables in minutes. Wear the jacket.',
  'Get help now if': 'Do not wait to see if danger signs pass.',
  'Fever': 'No aspirin under 19. Infant 3 months or younger with 100.4°F: get a doctor now.',
  'Diarrhea and dehydration': 'Too much salt is dangerous. Measure level spoons.',
  'Checking a sick person': 'Fast or labored breathing is an emergency.',
  'Wounds, breaks and bites': 'Do not cut or suck a snakebite.',
  'Medicines': 'Never share prescriptions or stop a vital medicine on your own.',
  'Staying healthy': 'Keep waste away from all water.',
};
const books = { survival: ['Survival basics', survival, 'Works without signal.', 'In your handbook', t => t + '.'],
  doctor: ['No doctor nearby', doctor, 'Call 911 or a doctor first. This is for when you can’t reach one. Works without signal.', 'Read more', t => 'Where There Is No Doctor: ' + t + '.'] };
function bookPage(book, which) {
  const [name, topicsIn, note, heading, pointer] = books[book];
  const t = topicsIn[which];
  const chapter = book === 'survival' ? 1 : 2;
  if (!t) return [header(name), el('div', { className: 'fmhead' }, el('small', { textContent: 'FAMILY FIELD MANUAL · PART ' + chapter }), el('b', { textContent: name })),
    p(note, 'dim'), row('Emergency cards', 'CPR, choking, bleeding and more, with pictures', 'cards'), row('Printable guide', 'For the fridge and go-bags', 'guide'), ...topicsIn.map((x, i) => row(chapter + '-' + (i + 1) + '  ' + x[0], x[1], book + '/' + i))];
  const no = chapter + '-' + (Number(which) + 1);
  const letter = i => String.fromCharCode(97 + i) + '. ';
  const block = lines => el('div', { className: 'fmblock' }, ...lines.map((x, i) => p(letter(i) + x)));
  const drawn = title => (stepPictures[title] || []).map(picture);
  const steps = (guides[t[0]] || []).map(([title, lines], n) => el('details', { className: 'fm' }, el('summary', { textContent: no + '.' + (n + 2) + '  ' + title }), ...drawn(title), block(lines)));
  return [header(name),
    el('div', { className: 'fmhead' }, el('small', { textContent: 'SECTION ' + no }), el('b', { textContent: t[0] })),
    warnings[t[0]] && el('div', { className: 'fmwarn' }, el('b', { textContent: 'WARNING' }), p(warnings[t[0]])),
    el('h2', { className: 'fmh', textContent: no + '.1  Immediate actions' }), block(t[2]),
    ...(steps.length ? [el('h2', { className: 'fmh', textContent: 'Procedures (tap to open)' }), ...steps] : []),
    ...(detail ? [el('h2', { className: 'fmh', textContent: 'Leader’s notes' }), block(t[3]), ...(t[4] ? [el('h2', { className: 'fmh', textContent: heading }), p(pointer(t[4]), 'dim')] : [])] : [])].filter(Boolean);
}

// ---- pictures ----
// From the Army first aid manual (pics.js). A problem with no good drawing there gets none.
const pictures = {
  cpr: ['Heel of the hand on the breastbone, arms straight. Push at least 2 inches.'],
  choke: ['The choking sign, and where the hands go for belly thrusts'],
  bleed: ['A tourniquet. Put it 2 to 3 inches above the wound and write the time on it.'],
  side: ['Recovery position: on their side, top knee bent'],
  shock: ['Lying flat with legs raised'],
  splintarm: ['Padded splint and sling for a forearm'],
  splintleg: ['Splint a leg with ties above and below the break'],
};
const picture = name => el('figure', {}, el('div', { className: 'pic' }, el('img', { src: art[name], alt: pictures[name][0] })), el('figcaption', { textContent: pictures[name][0] }));
const stepPictures = { 'Check the person': ['cpr'], 'Choking': ['choke'], 'Heavy bleeding': ['bleed'], 'While you wait for help': ['side', 'shock'], 'Splint a limb': ['splintarm', 'splintleg'] };

// ---- emergency cards ----
// One screen each, big enough to read at a glance. [name, picture, do this, never]
const eCards = [
  ['Not breathing: CPR', 'cpr', ['Call 911. Put the phone on speaker.', 'Push hard and fast in the center of the chest.', 'Trained: 30 pushes, 2 breaths.', 'Use an AED as soon as one comes.'], 'Do not stop until help takes over.'],
  ['Choking', 'choke', ['Can’t cough, speak or breathe? Call 911.', '5 back blows, then 5 belly thrusts. Repeat.', 'Baby under 1: 5 back blows, 5 chest thrusts.', 'Passes out: start CPR.'], 'No belly thrusts on a baby.'],
  ['Heavy bleeding', 'bleed', ['Call 911.', 'Press hard and do not let up.', 'Still pouring from arm or leg: tourniquet.', 'Still bleeding: a second one above it.'], 'Do not loosen a tourniquet.'],
  ['Stroke or heart attack', '', ['Call 911 at once.', 'Note the time it started.', 'Heart: sit and rest. Chew aspirin only if 911 says.'], 'Do not drive yourself.'],
  ['Burn', '', ['Cool running water, 20 minutes.', 'Take off rings and tight things.', 'Cover loosely with plastic wrap or clean cloth.'], 'No ice, butter or popping blisters.'],
  ['Allergic reaction', 'shock', ['Epinephrine pen in the outer thigh now.', 'Call 911. Lie flat, or sit if breathing is hard.', 'Not better after 5 minutes: second pen.'], 'Do not let them stand up and walk.'],
  ['Seizure', 'side', ['Move hard things away. Cushion the head.', 'Time it.', 'When jerking stops, roll onto side.', 'Call 911 if over 5 minutes, repeated or first ever.'], 'Nothing in the mouth. Do not hold down.'],
  ['Carbon monoxide or gas', '', ['Everyone out into fresh air now.', 'Call 911 from outside.', 'Count everyone.'], 'Do not go back in. No switches or flames.'],
];
const call911 = () => el('a', { className: 'btn call911', href: 'tel:911', textContent: 'CALL 911' });
function cardsPage() {
  return [header('Emergency cards'), call911(), p('Tap the problem.', 'dim'),
    el('div', { className: 'egrid' }, ...eCards.map((c, i) => button(c[0], () => show('cards/' + i), 'ecard')))];
}
function eCardPage(i) {
  const [name, pic, steps, never] = eCards[i];
  return [header(name), call911(), pic && picture(pic), el('ol', { className: 'esteps' }, ...steps.map(x => h('li', x))), el('div', { className: 'never' }, never)].filter(Boolean);
}

// ---- printable guide ----
function printPage() {
  const sheet = (name, pic, steps, never) => el('section', { className: 'psheet' }, h('h2', name), pic ? picture(pic) : '', el('ol', {}, ...steps.map(x => h('li', x))), h('b', never));
  return [header('Printable guide'), button('Print or save as PDF', () => window.print(), 'light'),
    p('Print it and keep it on the fridge and in each go-bag.', 'dim'),
    el('div', { className: 'paper' }, h('h1', 'CALL 911 · Poison Help 1-800-222-1222'),
      ...eCards.map(c => sheet(c[0], c[1], c[2], c[3])),
      sheet('Safe water', '', ['Use stored water first: 1 gallon per person per day.', 'Boil 1 minute (3 minutes above 6,500 feet).', 'Or 8 drops of 5–9% unscented bleach per gallon; 16 if cloudy. Wait 30 minutes.'], 'Never drink flood water or water with fuel or chemicals.'),
      sheet('Power outage', null, ['Fridge food is good about 4 hours with the door shut.', 'A full freezer lasts about 48 hours, half full 24.', 'Generator outside, 20 feet from doors and windows.', 'One warm room. Flashlights, not candles.'], 'Never use a grill, camp stove or generator indoors.'),
      h('p', 'Family meeting place: ______________________'), h('p', 'Out-of-area contact: ______________________'))];
}

// ---- outage mode ----
// Days without power, and what is left. The count lives on this phone, so one person should keep it.
const GALLONS = 1, CALORIES = 2000;
const num = x => Math.max(0, parseFloat(String(x ?? '').replace(/,/g, '')) || 0);
const dayOf = start => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(start).setHours(0, 0, 0, 0)) / 86400000) + 1;
const daysLeft = (have, each, people) => !people ? '–' : (d => d < 10 ? Math.floor(d * 10) / 10 : Math.floor(d))(have / (each * people));
const JOBS = ['Collect and treat water', 'Eat fridge food first, then freezer, then pantry', 'Check carbon monoxide alarms. Grills and generators stay outside',
  'Check on anyone older, ill or alone', 'Family check-in at the set times', 'Charge phones and lights. Never run a car in a garage'];
function outageStart(o, redraw) {
  const s = data.supplies, has = name => s?.levels?.find(l => l.label === name)?.have;
  const box = (label, value) => { const i = el('input', { inputMode: 'decimal', autocomplete: 'off', value: value ?? '' }); return [el('label', { className: 'f' }, label, i), i]; };
  const [pl, people] = box('People to feed', o?.people ?? s?.people);
  const [wl, water] = box('Gallons of drinking water', o?.water ?? has('Water'));
  const [fl, food] = box('Calories of food', o?.food ?? has('Food'));
  return card(pl, wl, fl, p(o ? 'Type what you counted.' : 'Filled in from the supply list. Change anything that is different today.', 'dim'),
    button(o ? 'Save the count' : 'Start outage mode', () => {
      store.set('outage', { start: o?.start || Date.now(), people: num(people.value), water: num(water.value), food: num(food.value), jobs: o?.jobs });
      redraw();
    }, 'light'));
}
let recount = false, ending = false;
function outagePage() {
  const redraw = () => { app.replaceChildren(...outagePage()); textSize(); };
  const o = store.get('outage'), safety = [
    h('h2', 'Stay safe'), card(p('• Never heat or cook indoors with a grill, camp stove or generator.'), p('• Headache or dizziness: get outside and call 911.'),
      p('• Cold: live in one room, cover windows, wear layers and a hat.'),
      p('• Most insulin vials and cartridges can stay at 59 to 86°F for up to 28 days. Check the label or ask a pharmacist. Never freeze it or leave it in heat.'),
      p('• Other fridge medicine: ask a pharmacist. Powered medical equipment: go where there is power.'),
      p('• Lake or creek water: filter through cloth, then boil 1 minute. Never use water with scum or a fuel smell.'))];
  const plan = row('No signal plan', 'Check-in times, radio, notes', 'nosignal');
  if (!o) return [header('Outage mode'), p('Start this when the power is out and may stay out. It counts the days and what is left.'), outageStart(null, redraw), plan, ...safety];
  const save = change => { store.set('outage', { ...o, ...change, undo: { water: o.water, food: o.food } }); redraw(); };
  const left = (title, days, have) => card(el('h3', { textContent: title }), el('b', { className: 'verdict', textContent: days + ' days left', style: 'color:' + (num(days) < 3 ? '#ff7a80' : num(days) < 7 ? '#f0b350' : '#63c28a') }), p(have, 'dim'));
  const today = new Date().toDateString(), done = o.jobs?.date === today ? o.jobs.done : [];
  const all = Math.round(o.people * CALORIES);
  return [header('Outage mode'), el('b', { className: 'verdict', textContent: 'Day ' + dayOf(o.start) }),
    left('Water', daysLeft(o.water, GALLONS, o.people), `${Math.round(o.water * 10) / 10} gallons for ${o.people} people, ${GALLONS} gallon each a day`),
    button('Used 1 gallon', () => save({ water: Math.max(0, o.water - 1) })), button('Used 5 gallons', () => save({ water: Math.max(0, o.water - 5) })),
    button('Added 5 gallons', () => save({ water: o.water + 5 })),
    left('Food', daysLeft(o.food, CALORIES, o.people), `${Math.round(o.food).toLocaleString('en-US')} calories, ${CALORIES.toLocaleString('en-US')} each a day`),
    button('Ate one meal, everyone', () => save({ food: Math.max(0, o.food - Math.round(all / 3)) })),
    button('Ate a full day, everyone', () => save({ food: Math.max(0, o.food - all) })),
    o.undo ? button('Undo last tap', () => { store.set('outage', { ...o, ...o.undo, undo: null }); redraw(); }) : null,
    button(recount ? 'Close recount' : 'Recount everything', () => { recount = !recount; redraw(); }),
    recount ? outageStart(o, () => { recount = false; redraw(); }) : null,
    h('h2', 'Today'), ...JOBS.map((job, i) => button((done.includes(i) ? '✓ ' : '○ ') + job, () => {
      store.set('outage', { ...o, jobs: { date: today, done: done.includes(i) ? done.filter(x => x !== i) : [...done, i] } }); redraw();
    })),
    plan, ...safety,
    button(ending ? 'Tap again to end and clear the count' : 'Power is back: end outage mode', () => {
      if (ending) store.set('outage', null);
      ending = !ending; redraw();
    })].filter(Boolean);
}
function noSignalPage() {
  return [header('No signal plan'), p('Suggested. Agree on it as a family, then print it for every house.'),
    h('h2', 'Check in'), card(p('• Noon and 6 p.m. every day.'), p('• Try a text first. Texts can get through when calls don’t.'), p('• No text for a day: someone goes to check, in daylight, two together.')),
    h('h2', 'Where to go'), card(p('• Meet at: ' + data.meetingPlace), p('• Stay put if roads are unsafe or officials say to.')),
    h('h2', 'Leave a note'), card(p('• Tape it inside the front door.'), p('• Write the date and time, who is with you, where you are going and which way.')),
    h('h2', 'Radio'), card(p('• News: weather radio, 162.400 to 162.550. Keep the clearest.'), p('• Walkie-talkies, if you have them: channel 3, on at noon and 6 p.m.')),
    button('Print this', () => window.print())];
}
const cardsButton = () => button('Emergency cards', () => show('cards'), 'ecards');
const outageButton = () => {
  const o = store.get('outage');
  return el('button', { type: 'button', className: 'send nav big', onclick: () => show('outage'), textContent: o ? 'Outage mode: day ' + dayOf(o.start) : 'Power is out' });
};

// ---- ask ----
// Searches what is already in the app. Questions are kept on this phone for review, and sent only if the person taps Send.
let asked = '';
const skip = new Set('a an the i im my me we our is are am has have had do does did what how to of in on for with and or if it its be can should need help get there someone somebody who when where why this that out up not no'.split(' '));
const alike = { blood: 'bleed', cut: 'bleed wound', hurt: 'wound', electricity: 'power', electric: 'power', blackout: 'power outage', outage: 'power', freezing: 'warm cold', cold: 'cold warm', hot: 'heat', temperature: 'fever', infant: 'baby', kid: 'children', child: 'children', throwing: 'vomit', puke: 'vomit', sick: 'fever vomit', breathe: 'breathing', gas: 'gas monoxide', twister: 'tornado', storm: 'storm tornado', quake: 'earthquake', radiation: 'nuclear', medicine: 'medicine medication', pills: 'medicine', phone: 'call', number: 'call', meet: 'meeting', go: 'meeting', food: 'food', drink: 'water', choke: 'choking', broken: 'broken splint', bite: 'bite', insulin: 'insulin fridge', purify: 'purify treat', treat: 'purify treat', signal: 'signal cell', cell: 'cell signal', ration: 'ration low' };
const stem = w => w.length > 4 ? w.replace(/(ing|es|ed|s)$/, '') : w;
function searchable() {
  const out = [], add = (from, title, to, lines) => out.push({ from, title, to, lines: lines.filter(Boolean) });
  const at = data.groups.findIndex(g => g[2].includes('me'));
  add('Family', 'Who to call', 'emergency/' + at, ['Family and area emergency numbers.', ...(store.get('me')?.people || [])]);
  add('Family', 'Meeting place and directions', 'go', [goGroup()[0] + '. Plan, directions and maps.']);
  add('Outage', 'Insulin and fridge medicine', 'outage', ['Most insulin can stay at room temperature for up to 28 days; check the label. Never freeze it. Other fridge medicine: ask a pharmacist.']);
  add('Outage', 'Purify lake or creek water', 'outage', ['Purify lake water: filter through cloth, then boil 1 minute.']);
  add('Outage', 'Water or food running low', 'outage', ['See days of water and food left. Ration food, not drinking water.']);
  add('Outage', 'No cell service or signal plan', 'nosignal', ['No signal: check in at noon and 6 p.m., leave a note, use the radio.']);
  add('Family', 'Threat watch', 'threat', ['Current alerts for power, internet, health and disasters.']);
  HELP.forEach(([short, title, lines], i) => add('Quick help', title, 'help/' + i, [short, ...lines]));
  if (captain()) add('Family', 'Supplies', 'supplies', ['Water and food we have and need.']);
  topics.forEach((t, i) => add('Educate yourself', t[0], 'learn/' + i, [t[1], ...t[2], ...(captain() ? t[3] : [])]));
  Object.entries(books).forEach(([key, [name, list]]) => list.forEach((t, i) => add(name, t[0], key + '/' + i, [t[1], ...t[2], ...(detail ? t[3] : []), ...(guides[t[0]] || []).flatMap(g => [g[0], ...g[1]])])));
  const captainsOnly = ['s-house', 'area-guide', 'docs'];
  Object.values(data.cards || {}).filter(c => captain() || !captainsOnly.includes(c.id)).forEach(c =>
    add('Family plan', c.title, 'card/' + c.id, c.id === 'medical' ? ['Your medical card.'] : [...(c.body || '').split('\n'), ...(c.items || []).map(x => x.text.replace(/^# /, ''))]));
  return out;
}
function find(question) {
  const typed = question.toLowerCase().replace(/[’']/g, '').replace(/running (out|low)( of)?/, ' low ').split(/[^a-z0-9]+/).filter(w => w.length > 1 && !skip.has(w));
  // Each typed word counts once, however many other words stand for it.
  const wanted = typed.map(w => [...new Set([w, ...(alike[w] || '').split(' ')].filter(Boolean).map(stem))]);
  const hits = (text, forms) => text.toLowerCase().split(/[^a-z0-9]+/).some(word => forms.some(f => f.length < 4 ? word === f : word.startsWith(f)));
  const score = text => wanted.filter(forms => hits(text, forms)).length;
  return searchable().map(x => {
    const lines = x.lines.map(line => [score(line), line]).sort((a, b) => b[0] - a[0]);
    const covered = score([x.title, ...x.lines].join(' '));
    return { ...x, line: lines[0]?.[1] || '', score: covered * 10 + score(x.title) * 8 + (lines[0]?.[0] || 0) * 3 };
  }).filter(x => x.score).sort((a, b) => b.score - a.score).slice(0, 5);
}
// The review list: one entry per question, newest first.
function keepQuestion(question) {
  const q = question.trim().replace(/\s+/g, ' ').slice(0, 120);
  if (q.length < 3) return;
  const top = find(q)[0];
  const rest = store.get('asks', []).filter(x => x.q.toLowerCase() !== q.toLowerCase());
  store.set('asks', [{ q, got: top ? top.title : '' }, ...rest].slice(0, 30));
}
function reviewList(redraw) {
  const asks = store.get('asks', []);
  if (!asks.length) return el('div', {});
  const lines = asks.map(x => x.q + ' → ' + (x.got || 'nothing found'));
  return el('div', { className: 'results' }, h('h2', `Questions to review (${asks.length})`), card(...lines.map(x => p(x))),
    el('a', { className: 'send', href: smsHref([], 'Family Hub questions to review:\n' + lines.join('\n')), textContent: 'Send these for review' }),
    p('Saved on this phone. Opens a text so you can check it before sending. Pick who keeps Family Hub up to date.', 'dim'),
    button('Clear this list', () => { store.set('asks', []); redraw(); }));
}
function askPage() {
  const box = el('input', { type: 'text', value: asked, placeholder: 'What do you need help with?', autocomplete: 'off', enterKeyHint: 'search', ariaLabel: 'Ask Family Hub' });
  const results = el('div', { className: 'results' });
  const review = el('div', {});
  const drawReview = () => review.replaceChildren(reviewList(drawReview));
  const draw = () => {
    asked = box.value;
    if (!asked.trim()) return results.replaceChildren(
      el('div', { className: 'chips' }, ...['Bleeding', 'Power is out', 'Fever', 'Water', 'Meeting place', 'Who to call'].map(word => button(word, () => { box.value = word; draw(); }))),
      p('Type, or use your keyboard’s microphone. Works without signal.', 'dim'));
    const found = find(asked);
    results.replaceChildren(el('a', { className: 'send help', href: 'tel:911', textContent: 'Call 911' }),
      ...found.map(x => el('button', { type: 'button', className: 'card hit', onclick: () => { keepQuestion(box.value); show(x.to); } }, el('small', { textContent: x.from }), el('b', { textContent: x.title + ' ›' }), el('span', { textContent: x.line }))),
      ...(found.length ? [] : [p('Nothing found. Try one word, like bleeding, water or power.', 'dim')]));
  };
  box.oninput = draw;
  box.onchange = () => { keepQuestion(box.value); drawReview(); };
  box.onkeydown = e => { if (e.key === 'Enter') box.blur(); };
  draw();
  drawReview();
  return [header('Ask Family Hub'), box, results, review];
}
const askButton = () => button('Ask Family Hub', () => show('ask'), 'ask');

// ---- questions and ideas ----
// Opens the sender's own email, already addressed. The addresses live only in the locked data.
const qaButton = () => data.qa?.length && el('button', { type: 'button', onclick: () => show('qa'), textContent: 'Questions & ideas' });
function qaPage() {
  const kinds = ['Question', 'Recommendation', 'Improvement'];
  let kind = kinds[0];
  const name = el('input', { type: 'text', value: store.get('me')?.name || '', placeholder: 'Your name', autocomplete: 'name' });
  const text = el('textarea', { placeholder: 'Type here', maxLength: 1500, style: 'min-height:150px' });
  const note = p('', 'dim');
  const send = el('a', { className: 'send help', textContent: 'Send' });
  const chips = el('div', { className: 'chips' });
  const fill = () => {
    const from = name.value.trim();
    send.href = 'mailto:' + data.qa.join(',') + '?subject=' + encodeURIComponent('Family Hub ' + kind.toLowerCase() + (from ? ' from ' + from : ''))
      + '&body=' + encodeURIComponent(text.value.trim() + (from ? '\n\n' + from : ''));
  };
  const draw = () => chips.replaceChildren(...kinds.map(k => el('button', { type: 'button', textContent: (k === kind ? '✓ ' : '') + k, ariaPressed: String(k === kind), onclick: () => { kind = k; draw(); fill(); } })));
  send.onclick = e => {
    if (!text.value.trim()) { e.preventDefault(); note.textContent = 'Type your message first.'; return text.focus(); }
    note.textContent = 'Now tap Send in your email.';
  };
  name.oninput = text.oninput = () => { note.textContent = ''; fill(); };
  draw(); fill();
  return [header('Questions & ideas'), chips,
    card(el('label', { className: 'f' }, 'Your name', name), el('label', { className: 'f' }, 'Your message', text)),
    send, note, p('This opens your email, addressed to ' + data.qa.join(' and ') + '.', 'dim')];
}

// ---- threat watch ----
// Public feeds, collected every hour by the repository's scheduled job. Nothing about the family is sent anywhere.
const THREAT_URL = 'https://raw.githubusercontent.com/coryfroehlich1-star/family-hub/threat-data/threat.json';
const LEVELS = [['Calm', '#63c28a'], ['Watch', '#f0b350'], ['Act', '#ff7a80']];
// The first names that get the full detail, stored as fingerprints.
const DETAIL = ['3f9ae4d29f2cc6639cba8a65cb128ce99d16a673300dbebe8accef5dde08c0a4', '552bdf4bbc9329b555b93e7c9b6a38f36c6edb58b0e7fca0392f79528cc1b9e6'];
let detail = false, detailFor = null;
const age = at => Date.now() - (typeof at === 'number' ? at : Date.parse(at));
const feedFresh = feed => !!feed && age(feed.at) < 24 * 3600000;
const safeUrl = u => /^https:\/\/(www\.who\.int|nvd\.nist\.gov|www\.cisa\.gov|www\.gdacs\.org|isc\.sans\.edu)\//.test(u || '');
const daysAgo = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
function threatLevels(t) {
  const sans = feedFresh(t.sans) ? t.sans.level : null;
  const month = feedFresh(t.who) ? t.who.items.filter(x => x.date >= daysAgo(30)) : null;
  const us = month && month.filter(x => /United States/i.test(x.title));
  const gdacs = feedFresh(t.gdacs) ? t.gdacs : null;
  const saved = store.get('alerts');
  const weather = saved && age(saved.at) < 6 * 3600000 ? activeAlerts() : null;
  const warning = weather && weather.find(x => /Warning$/.test(x.event));
  const usRed = !!gdacs && gdacs.usRed > 0;
  const net = sans && { green: 0, yellow: 1, orange: 2, red: 2 }[sans];
  const health = us && (us.length ? 1 : 0);
  // Without local weather, a quiet world feed is not enough to call it calm.
  const disaster = weather ? Math.max(warning ? 2 : weather.length ? 1 : 0, usRed ? 1 : 0) : usRed ? 1 : null;
  const known = [net, health, disaster].filter(x => x !== null && x !== undefined);
  return { sans, month, us, gdacs, weather, warning, net: net ?? null, health: health ?? null, disaster,
    overall: known.length ? Math.max(...known) : null, missing: known.length < 3 };
}
function trend(t, key, now) {
  const old = [...(t.history || [])].reverse().find(x => x.date <= daysAgo(7) && key in x);
  if (!old || now === null) return 'Not enough history yet';
  return now === old[key] ? 'Same' : (now > old[key] ? 'Up ' : 'Down ') + Math.abs(now - old[key]);
}
const badge = level => el('em', level === null ? { textContent: 'No data' } : { textContent: LEVELS[level][0], style: `color:${LEVELS[level][1]}` });
const topic = (title, level, ...body) => card(el('div', { className: 'th' }, h('h3', title), badge(level)), ...body);
const fact = (name, value) => el('div', { className: 'kv' }, el('span', { textContent: name }), el('b', { textContent: value ?? 'No data' }));
const bullets = (title, lines) => [h('h2', title), card(...lines.map(x => p('• ' + x)))];
// ---- World Pulse ----
// Headlines are typed by an owner, so each carries the date it was written. "Kind: what happened".
const PULSE = ['Conflict: Ukraine strikes resume after truce; EU airspace alerts.', 'Cyber: Major attacks hitting Rogers telecom and Orlando Health IT.',
  'Energy: Strait of Hormuz shipping restricted; U.S. diesel under $5.', 'U.S. / Weather: Cuba policy pushback in Congress; CA storm incoming.'];
const PULSE_DATE = '2026-12-27';
const PULSE_LINKS = [['Liveuamap', 'https://liveuamap.com'], ['BleepingComputer', 'https://www.bleepingcomputer.com'],
  ['Flight radar', 'https://globe.adsbexchange.com/?lat=39.8&lon=-77.0&zoom=8'], ['r/prepperintel', 'https://www.reddit.com/r/prepperintel'], ['Ground News', 'https://ground.news/blindspot']];
const PULSE_COLORS = ['#ef6b6b', '#b98cf0', '#f0b350', '#6aa8f0'];
function riskTiles(s) {
  return el('div', { className: 'risk' }, ...[['Power', s.net], ['Health', s.health], ['Disasters', s.disaster]].map(([name, n]) =>
    el('em', { style: 'color:' + (n === null ? '#a9afb8' : LEVELS[n][1]) }, name, el('strong', { textContent: n === null ? 'No data' : LEVELS[n][0] }))));
}
function worldPulse() {
  const lines = data.pulse || PULSE;
  if (!lines.length) return [];
  const day = new Date((data.pulseDate || PULSE_DATE) + 'T12:00').toLocaleDateString([], { month: 'short', day: 'numeric' });
  return [h('h2', 'World Pulse'), p('Updated ' + day + ' by the family captains', 'dim'),
    ...lines.map((line, i) => {
      const at = line.indexOf(':'), color = PULSE_COLORS[i % PULSE_COLORS.length];
      return el('div', { className: 'card pulse', style: 'border-left:5px solid ' + color },
        at > 0 && el('b', { textContent: line.slice(0, at), style: 'color:' + color }), el('span', { textContent: line.slice(at + 1).trim() }));
    }),
    p('Read more (needs internet)', 'dim'),
    el('div', { className: 'chips' }, ...PULSE_LINKS.map(([title, url]) => el('a', { href: url, target: '_blank', rel: 'noopener', textContent: title })))];
}
function threatPage() {
  const t = store.get('threat') || {};
  const s = threatLevels(t);
  const head = s.overall === 2 ? 'Take action' : s.overall === 1 ? 'Keep an eye out' : s.overall === null ? 'No data yet' : s.missing ? 'Can’t say yet' : 'All calm';
  const why = [s.net > 0 && `the internet alert level is ${s.sans}`, s.health > 0 && 'a WHO outbreak report names the United States',
    s.warning && s.warning.event.toLowerCase() + ' for your town', !s.warning && s.weather?.length && 'a weather alert is active for your town',
    s.gdacs?.usRed > 0 && 'there is a red disaster alert in the US'].filter(Boolean);
  const calm = s.missing ? 'Some information is missing, so check back later.' : 'Nothing unusual. No change needed to your day.';
  const plain = s.overall === 2 ? 'Follow the family plan and watch for texts.' : s.overall === 1 ? 'Nothing urgent. Something is worth watching.' : calm;
  const hero = el('div', { className: 'card' }, el('b', { className: 'verdict', textContent: head, style: s.overall === null ? '' : `color:${LEVELS[s.overall][1]}` }),
    p(detail ? (why.length ? 'Why: ' + why.join('; ') + '.' : calm) : plain));
  const updated = p(t.updated ? 'Feeds updated ' + new Date(t.updated).toLocaleString() : 'No feed information yet. Open this page with internet.', 'dim');
  const levels = p('Calm: nothing unusual. Watch: stay aware. Act: follow the family plan.', 'dim');
  const weatherRow = s.weather?.length ? row('Weather alerts', s.weather[0].event, 'alerts') : null;
  if (!detail) return [header('Family dashboard'), hero, riskTiles(s), cyberCard(), ...worldPulse(),
    topic('Power and internet', s.net,
      p(s.net === null ? 'No current information.' : s.net ? 'Internet problems are being reported.' : 'No major internet attacks reported.'),
      p('If power goes out: keep the fridge shut and use generators outside only.')),
    topic('Health', s.health,
      p(s.health === null ? 'No current information.' : s.health ? 'An outbreak report involves the US.' : 'No outbreak reports involving the US.'),
      p('Wash hands, stay home when sick and keep a week of medicines.')),
    topic('Disasters', s.disaster,
      p(!s.weather ? 'Local weather has not been checked yet.' : s.weather.length ? s.weather[0].event + ' for your town.' : 'No weather alerts for your town.'),
      s.gdacs?.usRed > 0 && p('There is a red disaster alert in the US.')),
    weatherRow,
    ...bullets('This week', ['Charge phones and battery packs', 'Check your go-bag', 'Fill the car to at least half']),
    ...bullets('Act if', ['A warning is issued for our area', 'Power or phones go down', 'A family captain texts you']),
    levels, updated].filter(Boolean);
  const kev = feedFresh(t.kev) ? t.kev : null;
  const worldCount = s.gdacs && s.gdacs.red + s.gdacs.orange;
  const reports = [
    ...(t.who?.items || []).slice(0, 3).map(x => ['Health · WHO', x.title, x.date, x.url]),
    ...(t.kev?.items || []).map(x => ['Cyber · CISA', x.title, x.sub + ' · added ' + x.date, x.url]),
    ...(t.gdacs?.items || []).map(x => ['Disaster · GDACS', x.title, x.level + ' alert · ' + x.date, x.url]),
  ].filter(x => safeUrl(x[3]));
  const todo = [s.overall === 2 ? 'A level is at Act: text the family now' : 'Text the family only if a level reaches Act',
    kev?.edge14 > 0 && 'Update your router and phones this week', 'Recheck water and food totals in Supplies'].filter(Boolean);
  return [header('Family dashboard'), hero, riskTiles(s), cyberCard(), ...worldPulse(),
    topic('Power and internet', s.net,
      fact('SANS internet alert level', s.sans && s.sans[0].toUpperCase() + s.sans.slice(1)),
      fact('Attacked flaws added, 14 days', kev?.count14),
      fact('Affecting routers, VPNs, grid gear', kev?.edge14),
      fact('Flaws added, vs last week', trend(t, 'kev', kev?.count14 ?? null))),
    topic('Health', s.health,
      fact('WHO reports, 30 days', s.month?.length),
      fact('Newest report', s.month?.[0]?.date),
      fact('Reports naming the US', s.us?.length),
      fact('Reports, vs last week', trend(t, 'who', s.month?.length ?? null))),
    topic('Disasters', s.disaster,
      fact('World alerts: red / orange', s.gdacs && s.gdacs.red + ' / ' + s.gdacs.orange),
      fact('US alerts: red / orange', s.gdacs && s.gdacs.usRed + ' / ' + s.gdacs.usOrange),
      fact('Weather alerts for your town', s.weather && (s.weather.length || 'None')),
      fact('World alerts, vs last week', trend(t, 'alerts', worldCount ?? null))),
    weatherRow,
    ...bullets('Suggested for you', todo), row('Supplies', 'What we have and need', 'supplies'),
    h('h2', 'Latest reports'),
    ...reports.map(([tag, title, sub, url]) => el('a', { className: 'card report', href: url, target: '_blank', rel: 'noopener' },
      el('small', { textContent: tag }), el('b', { textContent: title }), el('small', { textContent: sub + ' ›' }))),
    !reports.length && p('No reports yet.', 'dim'),
    p('Levels follow fixed rules. Internet: the SANS level. Health: Watch when a WHO report from the last 30 days names the US. Disasters: a local weather warning is Act, another local alert or a US red alert is Watch.', 'dim'),
    levels, updated].filter(Boolean);
}
// Whether this phone's first name gets the full detail. Answers true when that changes.
async function checkDetail() {
  const first = (store.get('me')?.name || '').trim().split(/\s+/)[0].toLowerCase();
  if (first === detailFor) return false;
  const print = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(first));
  detail = DETAIL.includes([...new Uint8Array(print)].map(x => x.toString(16).padStart(2, '0')).join(''));
  detailFor = first;
  return true;
}
// Draw what the phone already has, then again as newer information arrives.
async function refreshThreat() {
  const redraw = () => { if (page === 'threat') app.replaceChildren(...threatPage()), textSize(); };
  if (await checkDetail()) redraw();
  fetchAlerts().then(redraw).catch(() => {});
  try {
    const res = await fetch(THREAT_URL, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
    if (res.ok) { store.set('threat', await res.json()); redraw(); drawCyber(); }
  } catch {}
}

// The Threat watch reading at the top of both home pages.
function statusBox() {
  const box = el('button', { type: 'button', className: 'glance', onclick: () => show(box.to || 'threat') });
  const draw = () => {
    const t = store.get('threat') || {}, s = threatLevels(t);
    const level = s.overall === 0 && s.missing ? null : s.overall;
    const color = level === null ? '#a9afb8' : LEVELS[level][1];
    const head = level === 2 ? 'Take action' : level === 1 ? 'Keep an eye out' : level === 0 ? 'All calm' : 'Can’t say yet';
    const why = s.warning ? s.warning.event + ' for your town.' : s.weather?.length ? s.weather[0].event + ' for your town.'
      : s.net > 0 ? 'Internet problems are being reported.' : s.health > 0 ? 'An outbreak report involves the US.'
      : s.gdacs?.usRed > 0 ? 'Red disaster alert in the US.' : level === 0 ? 'Nothing unusual today.' : 'Some information is missing.';
    // The oldest reading in use, so an old Calm is not taken for a current one.
    const times = [Date.parse(t.updated), s.weather && store.get('alerts').at].filter(Boolean);
    const at = times.length ? new Date(Math.min(...times)) : null;
    const when = !at ? 'Not checked yet' : 'As of ' + at.toLocaleString([], at.toDateString() === new Date().toDateString()
      ? { hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const blind = s.net === null && s.health === null && s.disaster === null;
    box.to = blind ? 'outage' : 'threat';
    box.classList.toggle('blind', blind);
    box.style.borderColor = color;
    box.replaceChildren(
      el('b', { textContent: blind ? 'No current reading' : head, style: 'color:' + color }), el('span', { textContent: blind ? 'No signal? Tap for the outage plan.' : why }),
      el('div', {}, ...[['Power', s.net], ['Health', s.health], ['Disasters', s.disaster]].map(([name, n]) =>
        el('em', { style: 'color:' + (n === null ? '#a9afb8' : LEVELS[n][1]) }, name, el('strong', { textContent: n === null ? 'No data' : LEVELS[n][0] })))),
      el('small', { textContent: when + ' ›' }));
  };
  draw();
  fetchAlerts().then(draw).catch(() => {});
  fetch(THREAT_URL, { cache: 'no-cache', signal: AbortSignal.timeout(8000) })
    .then(async res => { if (res.ok) { store.set('threat', await res.json()); draw(); drawCyber(); } }).catch(() => {});
  return box;
}
// A phone left open shows a fresh reading when it is picked up again.
document.addEventListener('visibilitychange', () => { if (!document.hidden && data && page === 'home' && store.get('me')) home(); });

// ---- quick help ----
// Short power and water answers for the Home box and Ask. They are built in, so they work without signal.
// Water treatment and generator rules follow CDC and EPA emergency guidance.
const HELP = [
  ['Safe water', 'Make water safe to drink', ['Cloudy water: let it settle or pour it through a clean cloth first.',
    'Best: bring it to a rolling boil for 1 minute.',
    'Cannot boil: add 8 drops of 6% unscented bleach to 1 gallon (6 drops if it is 8.25%). Wait 30 minutes.',
    'Cloudy or very cold water: use 16 drops of 6% (12 if 8.25%) per gallon. Wait 30 minutes.',
    'Boiling and bleach do not remove fuel or chemicals. Never drink pool water.']],
  ['Generator', 'Run the generator safely', ['Outside only, at least 20 feet from doors and windows. Never in the garage.',
    'Keep carbon monoxide alarms on inside.',
    'Never plug it into a wall outlet. Use only the inlet box and transfer switch.',
    'Turn it off and let it cool before adding fuel. Keep it dry.',
    'Headache, dizzy or sick to your stomach: get to fresh air and call 911.']],
  ['Save power', 'Make the battery last', ['Keep the fridge and freezer shut. A shut fridge stays cold about 4 hours, a full freezer about 2 days.',
    'Charge phones and radios during the day, when the panels are working.',
    'Do not run heaters, kettles or anything that makes heat from the battery.',
    'Turn off lights and chargers you are not using.']],
  ['Flushing', 'Flush with no running water', ['Pour a bucket of water fast and straight into the bowl.',
    'Use pool water or rain water, not drinking water.',
    'If drains are backing up, stop. Line a bucket with a trash bag and use that.']],
  ['No tap water', 'Nothing comes out of the tap', ['City water may be off. Check with neighbors or the water company.',
    'If water comes back, boil it until officials say it is safe.',
    'Drink from stored jugs and totes first.',
    'The water heater tank holds water too. Turn off its power or gas before draining it.',
    'Rain and stream water must be filtered and then boiled or treated.']],
];
function helpPage(i) {
  const [, title, lines] = HELP[i] || HELP[0];
  const facts = i === 0 && el('div', { className: 'water-facts' }, ...[['1', 'minute', 'rolling boil'], ['8', 'drops', '6% bleach per gallon. 6 if 8.25%'], ['30', 'minutes', 'wait after bleach']]
    .map(([n, unit, note]) => el('div', {}, el('b', { textContent: n }), el('span', { textContent: unit }), el('small', { textContent: note }))));
  return [header(title), ...(facts ? [facts] : []), card(el('ol', { className: 'qh-steps' }, ...lines.map(t => h('li', t)))),
    ...(data.powerWater ? [button('Open the power and water plan', () => show('power'), 'light')] : []),
    el('a', { className: 'send help', href: 'tel:911', textContent: 'Call 911' })];
}
const helperCard = () => el('div', { className: 'card qh' }, h('h3', 'Quick help'),
  el('div', { className: 'qh-grid' }, ...HELP.slice(0, 4).map(([short], i) => button(short, () => show('help/' + i)))),
  button('Ask something else', () => show('ask'), 'qh-ask'));

// ---- power and water plan ----
// The photos, pins, steps and starting settings come from the family's locked content.
// The sums are general rules of thumb: a 400 W panel on a winter or summer day, a 5 kWh battery, a well pump.
const PW = { open: [0.75, 1.6], shaded: [0.2, 0.45], battery: 4.6, perGallon: 0.0036 };
// The two system diagrams. Each box: id, column (0 left, 1 right, 0.5 middle), row, name, what it does.
const PW_MAPS = {
  power: { boxes: [
    ['panels', 0, 0, 'Solar panels', 'Turn daylight into electricity. The main source, with no fuel to run out. Snow and shade cut it fast.'],
    ['gen', 1, 0, 'Generator', 'Backup for dark weeks. Always outside, at least 20 ft from doors and windows.'],
    ['control', 0, 1, 'Charge controller', 'Feeds panel power into the battery safely. Some inverters have one built in.'],
    ['inlet', 1, 1, 'Inlet box', 'Outdoor socket the generator plugs into. Never plug a generator into a wall outlet.'],
    ['battery', 0, 2, 'Battery', 'Stores the day’s power for night and cloudy days. Keep it indoors: these should not charge below freezing.'],
    ['charger', 1, 2, 'Battery charger', 'Lets the generator refill the battery when the panels fall behind.'],
    ['inverter', 0, 3, 'Inverter', 'Turns battery power into normal house power. It cannot run a 240 V well pump unless sized for it.'],
    ['grid', 1, 3, 'Power company', 'The normal supply. Off during an outage.'],
    ['switch', 0.5, 4, 'Transfer switch', 'Keeps your power and the power company apart, so line workers are not shocked. An electrician installs it.'],
    ['house', 0.5, 5, 'Chosen circuits', 'Only what you pick: fridge, freezer, lights and chargers.']],
    links: [['panels', 'control'], ['control', 'battery'], ['gen', 'inlet', 'gen'], ['inlet', 'charger', 'gen'], ['charger', 'battery', 'gen'],
      ['battery', 'inverter'], ['inverter', 'switch'], ['grid', 'switch', 'off'], ['switch', 'house']] },
  water: { boxes: [
    ['well', 0, 0, 'Old well', 'Not proven to work. It is not connected until someone finds it, tests the pump and tests the water.'],
    ['roof', 1, 0, 'Roof and gutters', 'Catch rain. About 0.6 gallons per square foot for each inch of rain, before losses.'],
    ['city', 0, 1, 'City water', 'The normal supply. Pressure may not last through a long outage, so fill containers early.'],
    ['flush', 1, 1, 'First-flush pipe', 'Throws away the first dirty water off the roof.'],
    ['jugs', 0, 2, 'Jugs and totes', 'Your cushion if the tap stops. Fill them while water is running, and keep them from freezing.'],
    ['barrels', 1, 2, 'Rain barrels', 'Covered and screened. Drain or protect them before a hard freeze.'],
    ['filter', 0.5, 3, 'Filter and disinfect', 'Rain water, and any water in doubt, goes through a filter and then boiling or the right disinfectant.'],
    ['drink', 0.5, 4, 'Drink and cook', 'Only safe water. Treatment does not remove fuel or chemicals.'],
    ['pool', 0, 5, 'Pool', 'Flushing water only. Never drink it or cook with it.'],
    ['toilet', 1, 5, 'Toilets', 'Pour a bucket into the bowl to flush.']],
    links: [['city', 'jugs'], ['jugs', 'filter'], ['roof', 'flush'], ['flush', 'barrels'], ['barrels', 'filter'],
      ['filter', 'drink'], ['pool', 'toilet', 'off']] },
};
function schematic(kind) {
  const { boxes, links } = PW_MAPS[kind], at = {};
  for (const b of boxes) at[b[0]] = { x: 6 + b[1] * 178, y: 6 + b[2] * 92 };
  const color = kind === 'power' ? '#f0b350' : '#5aa7f0';
  const paths = links.map(([from, to, type]) => {
    const a = at[from], b = at[to], x1 = a.x + 75, x2 = b.x + 75;
    const d = a.y === b.y ? (a.x > b.x ? `M${a.x} ${a.y + 30}H${b.x + 150}` : `M${a.x + 150} ${a.y + 30}H${b.x}`)
      : `M${x1} ${a.y + 60}V${a.y + 76}H${x2}V${b.y}`;
    return `<path class="pw-wire" d="${d}" stroke="${type === 'gen' ? '#ff7a80' : type === 'off' ? '#6b7079' : color}"/>`;
  }).join('');
  const nodes = boxes.map(([id, , , name]) => `<g class="pw-node" data-n="${id}" tabindex="0" role="button" aria-label="${name}">`
    + `<rect x="${at[id].x}" y="${at[id].y}" width="150" height="60" rx="14"/>`
    + `<text x="${at[id].x + 75}" y="${at[id].y + 27}">${name}</text><text class="v" data-v="${id}" x="${at[id].x + 75}" y="${at[id].y + 47}"></text></g>`).join('');
  const bottom = Math.max(...boxes.map(b => at[b[0]].y)) + 66;
  const art = el('div', { innerHTML: `<svg class="pw-map" viewBox="0 0 340 ${bottom}">${paths}${nodes}</svg>` });
  const info = el('div', { className: 'pw-info' }, 'Tap any box to see what it does.');
  const pick = id => {
    const box = boxes.find(b => b[0] === id);
    art.querySelectorAll('.pw-node').forEach(n => n.classList.toggle('on', n.dataset.n === id));
    info.replaceChildren(h('b', box[3]), h('span', box[4]));
  };
  art.querySelectorAll('.pw-node').forEach(n => {
    n.onclick = () => pick(n.dataset.n);
    n.onkeydown = e => { if (e.key === 'Enter') pick(n.dataset.n); };
  });
  return { node: el('div', { className: 'pw-card' }, h('h3', 'How it connects'), art, info),
    set: values => art.querySelectorAll('[data-v]').forEach(t => { t.textContent = values[t.dataset.v] || ''; }) };
}
function powerPage() {
  const plan = data.powerWater;
  if (!plan || plan.v !== 2) return [header('Power and water'), p(plan ? 'Load the newest plan file.' : 'Not added yet.', 'dim')];
  const s = { tab: 'power', summer: false, city: true, oldWell: false, rainOn: true, qty: {}, ...plan.start, ...store.get('pw', {}) };
  const save = () => store.set('pw', s);
  const num = (n, d = 0) => n.toLocaleString('en-US', { maximumFractionDigits: d });
  const div = (cls, ...kids) => el('div', { className: cls }, ...kids);
  const text = (cls, t) => el('div', { className: cls, textContent: t });
  const page = div('pw');
  const qty = l => s.qty[l[0]] ?? l[3];
  const gallons = () => s.people * s.level;
  const pumpKwh = () => s.oldWell ? gallons() * PW.perGallon : 0;
  const need = () => plan.loads.reduce((t, l) => t + l[2] * qty(l), pumpKwh());
  const perPanel = () => PW.open[+s.summer] - (PW.open[+s.summer] - PW.shaded[+s.summer]) * s.shade / 100;
  const made = () => s.panels * perPanel();
  const panelsNeeded = () => Math.ceil(need() * 1.15 / perPanel());
  const batteriesNeeded = () => Math.max(1, Math.ceil(need() * 3 / PW.battery));
  const powerOk = () => made() >= need() * 1.15 && s.batteries * PW.battery >= need() * 3;
  const rain = () => s.rainOn ? s.roof * s.rain * 0.623 * 0.8 / 30 : 0;

  let live = () => {};
  const change = () => { save(); live(); };
  const stepper = (name, note, get, set, min, max, by = 1) => {
    const out = el('b');
    const move = d => { set(Math.min(max, Math.max(min, get() + d))); out.textContent = num(get()); change(); };
    out.textContent = num(get());
    return div('pw-line', div('pw-name', h('span', name), h('small', note)),
      el('button', { type: 'button', textContent: '−', ariaLabel: 'Fewer ' + name, onclick: () => move(-by) }), out,
      el('button', { type: 'button', textContent: '+', ariaLabel: 'More ' + name, onclick: () => move(by) }));
  };
  const slider = (name, key, min, max, by, show) => {
    const out = el('b', { textContent: show(s[key]) });
    const input = el('input', { type: 'range', min, max, step: by, value: s[key], ariaLabel: name });
    input.oninput = () => { s[key] = +input.value; out.textContent = show(s[key]); change(); };
    return div('pw-slide', div('pw-between', h('span', name), out), input);
  };
  const choose = (options, get, set) => div('pw-choose', ...options.map(([value, label]) =>
    el('button', { type: 'button', textContent: label, className: get() === value ? 'on' : '', onclick: () => { set(value); save(); draw(); } })));
  const hero = () => {
    const ring = div('pw-ring'), big = el('b'), unit = el('small'), verdict = text('pw-verdict', ''), detail = text('pw-detail', '');
    ring.append(div('', big, unit));
    return { node: div('pw-hero', ring, verdict, detail), set: (share, value, label, ok, title, more, color) => {
      ring.style.background = `conic-gradient(${color} ${Math.min(1, share) * 360}deg,#ffffff14 0)`;
      big.textContent = value; unit.textContent = label;
      verdict.textContent = title; verdict.className = 'pw-verdict ' + (ok ? 'good' : 'short'); detail.textContent = more;
    } };
  };
  const meter = (name, color) => {
    const value = el('b'), fill = el('i'); fill.style.background = color;
    return { node: div('pw-meter', div('pw-between', h('span', name), value), div('pw-track', fill)),
      set: (v, max, label) => { fill.style.width = (max ? Math.min(100, v / max * 100) : 0) + '%'; value.textContent = label; } };
  };
  const photos = kind => plan.maps.filter(m => m.pins.some(q => q[2] === kind)).map(m => {
    const pins = m.pins.filter(q => q[2] === kind);
    const pick = i => [dots, notes].forEach(set => set.forEach((n, j) => n.classList.toggle('on', i === j)));
    const dots = pins.map((q, i) => el('button', { type: 'button', className: 'pw-pin', textContent: i + 1, ariaLabel: q[3],
      style: `left:${q[0]}%;top:${q[1]}%`, onclick: () => pick(i) }));
    const notes = pins.map((q, i) => el('div', { className: 'pw-note', onclick: () => pick(i) }, h('i', i + 1), el('div', {}, h('b', q[3]), h('span', q[4]))));
    const img = el('img', { src: m.img, alt: m.name, onclick: () => {
      const full = div('full', el('img', { src: m.img, alt: m.name }), button('Close', () => full.remove(), 'light'));
      document.body.append(full);
    } });
    return div('pw-card pw-photo', h('h3', m.name), div('pw-frame', img, ...dots), ...notes);
  });

  const powerTab = () => {
    const top = hero(), use = meter('You use', '#e3e3e6'), make = meter('Panels make', '#f0b350'), cost = text('pw-cost', '');
    const fix = button('', () => { s.panels = Math.min(40, panelsNeeded()); s.batteries = Math.min(12, batteriesNeeded()); save(); draw(); }, 'light');
    const pump = text('pw-small', ''), wiring = schematic('power');
    live = () => {
      const n = need(), m = made(), ok = powerOk(), days = s.batteries * PW.battery / (n || 1);
      top.set(n ? Math.min(days / 3, ok ? 1 : m / (n * 1.15)) : 1, num(days, 1), 'of 3 days', ok, ok ? 'Holds indefinitely' : days < 3 ? 'Need more battery' : 'Need more panels',
        `${m >= n * 1.15 ? 'A sunny day covers what you use.' : 'A sunny day does not cover what you use.'} With no sun, the battery lasts ${num(days, 1)} days. Plan settings, not a live reading.`, ok ? '#5fcf8f' : '#f0b350');
      wiring.set({ panels: `${s.panels} × 400 W`, battery: `${num(s.batteries * 5)} kWh`, gen: 'backup only', grid: 'off in outage',
        house: `${num(n, 1)} kWh a day` });
      const max = Math.max(n, m);
      use.set(n, max, num(n, 1) + ' kWh'); make.set(m, max, num(m, 1) + ' kWh');
      fix.hidden = ok; fix.textContent = `Fix it: ${panelsNeeded()} panels, ${batteriesNeeded()} batteries`;
      pump.textContent = s.oldWell ? `Old well pump adds about ${num(pumpKwh(), 2)} kWh. A 240 V pump needs a bigger inverter: have an electrician check.` : 'City water needs no pump here. The old well is not counted until it is tested.';
      const extra = s.oldWell ? [1000, 2500] : [0, 0];
      const money = i => '$' + num(2500 + 2000 * i + s.panels * (350 + 100 * i) + s.batteries * (1000 + 200 * i) + extra[i], 0);
      cost.textContent = `Rough power cost: ${money(0)} to ${money(1)}`;
    };
    return [top.node, div('pw-card', use.node, make.node, fix, cost), wiring.node,
      div('pw-card', h('h3', 'Your setup'),
        choose([[false, 'Winter'], [true, 'Summer']], () => s.summer, v => s.summer = v),
        slider('Tree shade', 'shade', 0, 100, 5, v => v + '%'),
        stepper('Solar panels', '400 W each', () => s.panels, v => s.panels = v, 0, 40),
        stepper('Batteries', '5 kWh each', () => s.batteries, v => s.batteries = v, 0, 12)),
      div('pw-card', h('h3', 'What stays on'),
        ...plan.loads.map(l => stepper(l[1], l[2] + ' kWh a day each', () => qty(l), v => s.qty[l[0]] = v, 0, l[4])), pump),
      ...photos('power')];
  };

  const waterTab = () => {
    const top = hero(), use = meter('You use', '#e3e3e6'), fall = meter('Rain brings', '#5aa7f0'), backup = text('pw-small', ''), pipes = schematic('water');
    live = () => {
      const g = gallons(), r = rain(), days = g ? s.stored / g : 0;
      const well = s.oldWell && powerOk(), ok = s.city || well || r >= g;
      const title = s.city ? 'City water is covering it' : well ? 'Old well is covering it' : ok ? 'Rain covers it on average' : 'Stored water will run out';
      top.set(s.city || well ? 1 : r / (g || 1), num(g), 'gallons a day', ok, title,
        `Stored water alone lasts ${num(days)} days.`, ok ? '#5aa7f0' : '#f0b350');
      pipes.set({ well: s.oldWell ? 'tested, working' : 'not tested', city: s.city ? 'running' : 'off', barrels: s.rainOn ? `${num(r)} gal a day` : 'off', jugs: `${num(s.stored)} gal`,
        drink: `${num(g)} gal a day` });
      const max = Math.max(g, r);
      use.set(g, max, num(g) + ' gal'); fall.set(r, max, num(r) + ' gal');
      backup.textContent = `${s.city ? 'If city water stops' : 'With city water off'}, rain covers ${num(Math.min(100, r / (g || 1) * 100))}% of this.`;
    };
    return [top.node, div('pw-card', use.node, fall.node, backup), pipes.node,
      div('pw-card', h('h3', 'How much'),
        stepper('People', 'living here', () => s.people, v => s.people = v, 1, 30),
        choose([[1, 'Drink'], [3, '+ Cook'], [10, '+ Wash']], () => s.level, v => s.level = v),
        p(`${s.level} gallon${s.level > 1 ? 's' : ''} per person a day`, 'dim'),
        stepper('Stored gallons', 'jugs and totes', () => s.stored, v => s.stored = v, 0, 5000, 100)),
      div('pw-card', h('h3', 'Where it comes from'), h('small', 'City water'),
        choose([[true, 'Running'], [false, 'Off']], () => s.city, v => s.city = v),
        h('small', 'Old well'), choose([[false, 'Not tested'], [true, 'Tested, works']], () => s.oldWell, v => s.oldWell = v),
        h('small', 'Rain barrels'), choose([[true, 'Collect rain'], [false, 'No rain']], () => s.rainOn, v => s.rainOn = v),
        ...(s.rainOn ? [slider('Roof feeding barrels', 'roof', 200, 3000, 100, v => num(v) + ' sq ft'),
          slider('Rain in a month', 'rain', 0, 6, 0.5, v => v + ' in')] : []),
        p('Filter and disinfect rain water before drinking. Test any well water first. Pool water is for flushing only.', 'dim')),
      ...photos('water')];
  };

  const planTab = () => {
    live = () => {};
    const ticks = store.get('ticks', {}), count = text('pw-detail', ''), fill = el('i');
    fill.style.background = '#5fcf8f';
    const tally = () => { const done = plan.steps.filter((_, i) => store.get('ticks', {})['power/' + i]).length;
      count.textContent = `${done} of ${plan.steps.length} done`; fill.style.width = done / plan.steps.length * 100 + '%'; };
    const rows = plan.steps.map((t, i) => {
      const id = 'power/' + i, tick = el('input', { type: 'checkbox', checked: !!ticks[id] });
      tick.onchange = () => { const x = store.get('ticks', {}); x[id] = tick.checked; store.set('ticks', x); tally(); };
      return el('label', { className: 'tick' }, tick, h('span', t));
    });
    tally();
    const list = (title, items) => div('pw-card', h('h3', title), el('ul', {}, ...items.map(t => h('li', t))));
    return [div('pw-card', h('h3', 'Do next'), count, div('pw-track', fill), ...rows),
      list('To last for years', plan.forever), list('Safety', plan.safety)];
  };

  const draw = () => {
    const body = { power: powerTab, water: waterTab, plan: planTab }[s.tab]();
    page.replaceChildren(choose([['power', 'Power'], ['water', 'Water'], ['plan', 'Plan']], () => s.tab, v => s.tab = v), ...body,
      p('Estimates for planning, not an electrical design.', 'dim'));
    live();
  };
  draw();
  return [header('Power and water'), page];
}
const powerRow = () => data.powerWater && row('Power and water plan', 'Running without the grid, for good', 'power');

const gridRow = () => row('Grid down', 'Blackout checklists, battery, pantry, radio', 'grid');

// ---- moving around ----
const tabs = ['home', 'go', 'supplies', 'me'];
let trail = [];
const bar = el('nav', { className: 'noprint' });
function drawBar() {
  if (!bar.isConnected) document.body.append(bar);
  const on = [page, ...[...trail].reverse()].find(x => tabs.includes(x) && x !== 'home') || 'home';
  const tab = (to, icon, word) => el('button', { type: 'button', className: to === on ? 'on' : '', onclick: () => show(to) }, el('i', { innerHTML: ico(icon) }), word);
  bar.hidden = !store.get('me') || !captain();
  // Without the bottom bar, these pages need their own way back.
  if (bar.hidden && page !== 'home' && tabs.includes(page) && ![...app.querySelectorAll('button')].some(b => b.textContent === '‹ Back')) {
    const out = button('‹ Back', back);
    out.classList.add('goback');
    const top = app.querySelector('.top');
    if (top) top.prepend(out); else app.prepend(el('div', { className: 'top' }, out));
  }
  bar.replaceChildren(tab('home', 'house', 'Home'), tab('go', 'run', goGroup()[0].replace(/^Go to /, '')), tab('supplies', 'food', 'Supplies'), tab('me', 'person', 'Me'));
}
// One spare history entry lets the phone's Back button step back inside the app instead of closing it.
const guard = () => { if (page !== 'home' && !history.state?.inApp) history.pushState({ inApp: true }, ''); };
function back() { show(trail[trail.length - 1] || 'home'); }
window.addEventListener('popstate', () => {
  if (!data) return;
  const full = document.querySelector('.full');
  if (full) { full.remove(); return guard(); }
  if (page !== 'home' && (store.get('me') || trail.length)) back();
  else if (page === 'home') history.back();
});
// A link can ask for one page, such as #threat. The Life Hub app opens pages this way.
// It opens even on a phone that isn't set up yet; Back then goes to setup.
const linked = /^(go|supplies|me|more|captain|first|alerts|print|plan|maps|threat|cards|guide|survival|doctor|learn|ask|outage|grid|nosignal|links|resources|wild|need\/[a-z]+|setup|card\/[\w-]+|emergency\/\d+)(\/[\w-]+)*$/;
const wantedPage = () => { const x = location.hash.slice(1); return linked.test(x) ? x : ''; };
// A link naming a page that no longer exists goes Home instead of stopping the app.
const openLinked = () => { try { if (wantedPage()) show(wantedPage()); } catch { show('home'); } };
function land() {
  show(store.get('me') ? 'home' : 'setup');
  openLinked();
}
window.addEventListener('hashchange', () => { if (data) openLinked(); });
function show(next) {
  if (next === 'home' && !store.get('me')) next = 'setup';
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
  else if (page === 'power') app.replaceChildren(...powerPage());
  else if (page === 'grid') app.replaceChildren(...gridPage());
  else if (page.startsWith('help/')) app.replaceChildren(...helpPage(+page.slice(5)));
  else if (page === 'more') app.replaceChildren(...morePage());
  else if (page === 'captain') app.replaceChildren(...captainPage());
  else if (page === 'me') app.replaceChildren(...mePage());
  else if (page === 'first') app.replaceChildren(...firstPlace());
  else if (page === 'alerts') app.replaceChildren(...alertsPage());
  else if (page === 'print') app.replaceChildren(...printPlan());
  else if (page === 'plan') app.replaceChildren(header('Family plan'), ...plan());
  else if (page.startsWith('supplies')) app.replaceChildren(...supplies(...page.split('/').slice(1)));
  else if (page === 'maps') app.replaceChildren(header('Maps'), ...maps());
  else if (page.startsWith('learn')) app.replaceChildren(...learnPage(page.split('/')[1]));
  else if (page === 'threat') { app.replaceChildren(...threatPage()); if (!same) refreshThreat(); }
  else if (page.startsWith('cards')) app.replaceChildren(...(page.includes('/') ? eCardPage(page.split('/')[1]) : cardsPage()));
  else if (page === 'guide') app.replaceChildren(...printPage());
  else if (page.startsWith('survival') || page.startsWith('doctor')) {
    const draw = () => app.replaceChildren(...bookPage(...page.split('/')));
    draw();
    checkDetail().then(changed => { if (changed && page === next) draw(), textSize(); });
  }
  else if (page === 'ask') {
    const draw = () => app.replaceChildren(...askPage());
    draw();
    checkDetail().then(changed => { if (changed && page === next) draw(), textSize(); });
  }
  else if (page === 'outage') { ending = false; app.replaceChildren(...outagePage()); }
  else if (page === 'nosignal') app.replaceChildren(...noSignalPage());
  else if (page === 'links') app.replaceChildren(...linksPage());
  else if (page === 'cyber') { app.replaceChildren(...cyberPage()); if (!same) refreshThreat(); }
  else if (page.startsWith('need/')) app.replaceChildren(...needPage(page.split('/')[1]));
  else if (page === 'qa' && data.qa?.length) app.replaceChildren(...qaPage());
  else if (page === 'resources') app.replaceChildren(...resourcesPage());
  else if (page === 'wellguide') app.replaceChildren(...wellPage());
  else if (page === 'pittoilet') app.replaceChildren(...toiletPage());
  else if (page.startsWith('wild')) app.replaceChildren(...wildPage(page.split('/')[1]));
  else if (page.startsWith('card/')) app.replaceChildren(...cardPage(page.slice(5)));
  else app.replaceChildren(...emergency(page.split('/')[1]));
  textSize();
  drawBar();
  guard();
  if (!same) window.scrollTo(0, 0);
}

(async function start() {
  if ('serviceWorker' in navigator) {
    // When a newer version has finished downloading, start it. Only from Home, so nothing being typed is lost.
    let updated = false;
    const had = !!navigator.serviceWorker.controller;
    const restart = () => { if (updated && page === 'home' && !document.hidden) { updated = false; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { updated = true; restart(); } });
    navigator.serviceWorker.register('sw.js').then(reg => {
      // A phone that leaves the app open still looks for a new version each time it is picked up.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) { restart(); reg.update().catch(() => {}); } });
    }).catch(() => {});
    addEventListener('click', () => setTimeout(restart, 0));
  }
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
  land();
})();
