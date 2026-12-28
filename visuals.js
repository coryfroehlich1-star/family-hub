// Drawn icons and picture strips. All our own SVG, so they work with no signal.
const IC = {
  phone: 'M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z',
  msg: 'M3 5h18v12H9l-5 4v-4H3zM7 9h10M7 13h6',
  drop: 'M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12z',
  pot: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2 12h3M19 12h3M9 7c-1-1 1-2 0-4M15 7c-1-1 1-2 0-4',
  jug: 'M9 3h6v3l3 3v12H6V9l3-3zM12 12c-1.500 2-2 3-2 4a2 2 0 0 0 4 0c0-1-.500-2-2-4z',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-6 0 2 1 3 2 3 1-2 1-5 1-8z',
  house: 'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6',
  door: 'M6 21V3h12v18M3 21h18M14 12h1',
  car: 'M3 17v-5l3-1 3-4h7l3 4 2 1v5zM7 17a2 2 0 1 0 4 0M14 17a2 2 0 1 0 4 0',
  bolt: 'M13 2L5 14h6l-1 8 9-13h-6z',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v5',
  fridge: 'M6 2h12v20H6zM6 10h12M9 5v3M9 13v4',
  snow: 'M12 2v20M3 7l18 10M21 7L3 17M9 4l3 2 3-2M9 20l3-2 3 2',
  temp: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8',
  sun: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  tornado: 'M3 4h18M5 8h13M8 12h9M9 16h5M11 20h2',
  waves: 'M2 8q3-3 5 0t5 0t5 0t5 0M2 13q3-3 5 0t5 0t5 0t5 0M2 18q3-3 5 0t5 0t5 0t5 0',
  cloud: 'M7 18a4 4 0 0 1 0-8 6 6 0 0 1 11 1 3.500 3.500 0 0 1 0 7zM11 18l-2 4M16 18l-2 4',
  bandage: 'M3 15L15 3l6 6L9 21zM10 10h.100M12 12h.100M14 14h.100M12 8h.100M10 14h.100',
  heart: 'M12 21C5 15 3 12 3 8a4.500 4.500 0 0 1 9-1 4.500 4.500 0 0 1 9 1c0 4-2 7-9 13zM4 11h5l2-3 2 6 2-3h5',
  press: 'M7 3v8M11 3v8M15 4v7M7 11h10v3a5 5 0 0 1-10 0zM4 21h16',
  lungs: 'M12 3v9M12 9l-3 3M12 9l3 3M9 9c-4 1-6 6-6 10 3 2 6 0 6-3zM15 9c4 1 6 6 6 10-3 2-6 0-6-3z',
  person: 'M9 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 21v-6a7 6 0 0 1 14 0v6',
  side: 'M2 20h20M5 13a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 16h7l-3-4M16 16l5 2',
  lie: 'M2 18h20M3 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 15h8l5-5',
  run: 'M13 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 11l4-3 3 2 2 3h3M13 10l-3 6 4 2 1 4M10 16l-3 2H4',
  bell: 'M6 17v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  extinguisher: 'M9 9h6v12H9zM12 9V5M8 5h8M8 5L4 9',
  lid: 'M4 11h16M10 8h4M12 8V6M5 14h14v5H5z',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  clock: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7v5l4 2',
  star: 'M12 3l2.500 6H21l-5 4 2 7-6-4-6 4 2-7-5-4h6.500z',
  compass: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M15 9l-2 5-4 1 2-5z',
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  pin: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM9.500 10a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0',
  whistle: 'M3 9h12l6-3v5h-6a6 6 0 1 1-12-2zM7 14a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  light: 'M3 8h7l3-3v14l-3-3H3zM16 9l5-3M16 12h6M16 15l5 3',
  radio: 'M3 9h18v12H3zM6 9l11-6M6 15a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 13h3M15 17h3',
  vest: 'M8 3L5 6v15h6V9L8 3zM16 3l3 3v15h-6V9zM5 14h6M13 14h6',
  boat: 'M3 15h18l-3 5H6zM12 15V3l7 9h-7',
  fish: 'M3 12c4-7 11-7 15 0-4 7-11 7-15 0zM18 12l4-5v10zM7 10h.100',
  paw: 'M8 19c0-3 2-5 4-5s4 2 4 5c0 2-2 1-4 1s-4 1-4-1zM4 11h.100M8 7h.100M16 7h.100M20 11h.100',
  leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19l9-9',
  knife: 'M3 21l6-6M8 14L19 3c2 5-1 11-7 13z',
  bag: 'M5 8h14v13H5zM9 8V5h6v3M9 13h6',
  list: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
  pill: 'M4.500 13.500l9-9a4.200 4.200 0 0 1 6 6l-9 9a4.200 4.200 0 0 1-6-6zM9 9l6 6',
  soap: 'M4 13h16v6H4zM8 7a2 2 0 1 0 .100 0M14 4a2.500 2.500 0 1 0 .100 0M17 9h.100',
  bucket: 'M5 8h14l-2 13H7zM4 8h16M8 8a4 5 0 0 1 8 0',
  food: 'M6 5h12v15H6zM6 9h12M6 16h12M9 5V3h6v2',
  stop: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12h8',
  no: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M6 6l12 12',
  check: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M8 12l3 3 5-6',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.100',
  people: 'M6 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 20v-3a7 5 0 0 1 14 0v3M16 5a3 3 0 0 1 0 6M18 13c3 1 4 2 4 4v3',
  baby: 'M7 8a5 5 0 1 0 10 0a5 5 0 1 0-10 0M10 8h.100M14 8h.100M8 14l-3 7h14l-3-7',
  quake: 'M3 21h18M5 21V8l7-5 7 5v13M13 5l-3 6 4 3-3 7',
  search: 'M4 10a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l6 6',
  book: 'M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14',
  print: 'M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z',
};
const ico = (name, color = 'currentColor', size = 24) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;vertical-align:middle"><path d="${IC[name] || IC.check}"/></svg>`;

// Picture strips: "icon:words". A leading ! marks something never to do.
const STRIPS = {
  'CPR and choking': 'phone:Call 911|heart:Push hard and fast|bolt:Use an AED|person:Choking: back blows',
  'Bleeding and burns': 'phone:Call 911|press:Press hard|drop:Cool burns 20 min|!no:No ice or butter',
  'Fire at home': 'run:Get out|door:Two ways out|bell:Test alarms|lid:Lid on grease fire|!drop:No water on grease',
  'Power outage': 'fridge:Keep it shut|bolt:Unplug electronics|!flame:No grill indoors|phone:Dizzy: air, then 911',
  'Safe water': 'jug:1 gallon each a day|pot:Boil 1 minute|drop:Or bleach|!waves:Never flood water',
  'Severe weather': 'bell:Warning: act now|tornado:Lowest inside room|!waves:Turn around|cloud:Indoors for thunder',
  'First things first': 'stop:Stop and think|warn:Look for danger|house:Get warm and sheltered|drop:Water before food',
  'Water': 'jug:Stored water first|pot:Boil 1 minute|sun:Rest in shade|!waves:Never flood water',
  'Staying warm': 'drop:Get dry|person:Layers and hat|house:One room|!flame:No grill indoors',
  'Shelter': 'house:Stay if safe|run:Leave if told|pin:Meeting place|car:Stay with the car',
  'Fire': 'sun:Outdoors only|drop:Water beside it|!no:No gasoline|flame:Tinder, kindling, logs',
  'First aid': 'eye:Is it safe?|phone:Call 911|!person:Don’t move neck injury|heart:Keep warm and calm',
  'Signaling for help': 'msg:Text if calls fail|whistle:Three blasts|light:Three flashes|pin:Stay put',
  'Car emergencies': 'car:Water: belt off|door:Window open|baby:Children out|run:Off the tracks',
  'Survival kit': 'pill:Medicines first|light:Light and whistle|jug:Water|bag:Warm layers',
  'Finding your way': 'stop:Stop if lost|sun:Sun shows direction|star:North Star at night|map:Carry a paper map',
  'Wild food': 'food:Stored food first|!leaf:Unsure: don’t eat|pot:Cook thoroughly|list:Licenses and limits',
  'Other disasters': 'quake:Drop, cover, hold on|run:Leave early|house:Get inside|radio:Follow officials',
  'On the water': 'vest:Wear a life jacket|!waves:Don’t cross flood water|boat:Stay with the boat|!drop:No sea water',
  'Get help now if': 'lungs:Trouble breathing|press:Heavy bleeding|temp:Fever and stiff neck|phone:Call 911',
  'Fever': 'temp:Take temperature|drop:Fluids|clock:Write the time|!pill:No aspirin under 19',
  'Diarrhea and dehydration': 'drop:Small sips often|food:Keep eating|baby:Keep breastfeeding|phone:Baby: call doctor',
  'Checking a sick person': 'msg:Ask what hurts|pill:Medicines, allergies|lungs:Watch breathing|eye:Color and alertness',
  'Wounds, breaks and bites': 'press:Press on bleeding|drop:Wash it|bandage:Cover|!no:Don’t straighten breaks',
  'Medicines': 'pill:Label dose|list:Keep a list|!people:Never share',
  'Staying healthy': 'soap:Wash hands|jug:Safe water|food:Cover food|bucket:Waste far from water',
  'Not breathing: CPR': 'phone:Call 911|heart:Push center of chest|bolt:AED as soon as it comes',
  'Choking': 'phone:Call 911|person:5 back blows|press:5 belly thrusts|!baby:Baby: chest, not belly',
  'Heavy bleeding': 'phone:Call 911|press:Press hard|bandage:Tourniquet|!no:Don’t loosen it',
  'Stroke or heart attack': 'phone:Call 911|clock:Note the time|heart:Sit and rest|!car:Don’t drive yourself',
  'Burn': 'drop:Cool water 20 min|bandage:Cover loosely|!snow:No ice|!no:Don’t pop blisters',
  'Allergic reaction': 'pill:Epinephrine pen, outer thigh|phone:Call 911|lie:Lie flat|clock:5 min: second pen',
  'Seizure': 'stop:Clear hard things|clock:Time it|side:Then onto side|!no:Nothing in mouth',
  'Carbon monoxide or gas': 'run:Everyone out|phone:Call 911 outside|people:Count everyone|!door:Don’t go back in',
  'rules': 'map:Know the zones|list:License|!no:No Sunday migratory birds',
  'outage-food': 'fridge:Fridge first|snow:Then freezer|food:Then shelf food|!no:Don’t taste to check',
  'cooking': 'temp:Use a thermometer|pot:Cook through|clock:Keep cold until cooked',
  'fillet': 'snow:Keep on ice|knife:Behind gill, to backbone|fish:Check advisories',
  'hunting': 'eye:Identify the target|list:License|knife:Dress cleanly|temp:Cook through',
  'fishing': 'fish:Know the fish|list:Check advisories|vest:Life jacket|temp:Cook through',
  'foraging': 'eye:Identify for certain|!leaf:Unsure: leave it|phone:Poison: 1-800-222-1222',
  'seasons': 'leaf:Spring|sun:Summer|paw:Fall|snow:Winter',
  'preserving': 'fridge:Keep it cold|pot:Pressure can low-acid food|drop:Treat water|temp:Heat meat before drying',
  'kit': 'bag:Pack the kit|baby:Watch young children|eye:Check for ticks|people:Practice together',
  'outage': 'jug:Count water|food:Count food|!flame:No grill indoors|people:Check on others',
  'nosignal': 'clock:Noon and 6 p.m.|msg:Text first|pin:Meeting place|list:Leave a note|radio:Radio',
};
// The family's own emergency pages are matched by words in their titles.
const BY_WORD = [[/nuclear|radiation/i, 'house:Get inside|door:Close windows|clock:Stay 24 hours|radio:Follow officials'],
  [/flood/i, 'run:Go to high ground|!waves:Never drive in|!food:No flooded food'], [/tornado|storm|weather/i, 'bell:Warning: act now|tornado:Lowest inside room|radio:Listen for news'],
  [/fire/i, 'run:Get out|phone:Call 911|!door:Don’t go back'], [/power|grid|outage/i, 'fridge:Keep it shut|light:Flashlights|!flame:No grill indoors'],
  [/water/i, 'jug:Stored water first|pot:Boil 1 minute'], [/quake/i, 'quake:Drop, cover, hold on|warn:Check for gas'],
  [/shutoff|house info/i, 'bolt:Power|drop:Water|flame:Gas'], [/medic/i, 'pill:Medicines|list:Written list'], [/sick|pandemic|outbreak|illness/i, 'soap:Wash hands|house:Stay apart']];

const strip = spec => {
  const box = el('div', { className: 'pstrip' });
  box.innerHTML = spec.split('|').map(x => {
    const never = x[0] === '!', [name, words] = x.slice(never ? 1 : 0).split(/:(.*)/s);
    return `<div${never ? ' class="never1"' : ''}>${ico(name, never ? '#ff7a80' : '#8fc0f0', 34)}<span>${words}</span></div>`;
  }).join('');
  return box;
};

// Small icons beside buttons, rows and headings. First match wins.
const MARKS = [[/^shelter/i, 'house'], [/water|bleach|boil/i, 'drop'], [/^food|to eat|eat in|no-cook|cooking|jerky/i, 'food'], [/warm|frostbite|hypotherm|cold emerg/i, 'temp'],
  [/first aid|wound|splint|bleeding|burn/i, 'bandage'], [/power|downed|generator/i, 'bolt'], [/toilet|keep well|washing/i, 'bucket'], [/medic|sugar|rehydration/i, 'pill'], [/reach family|message|who to call|signal plan/i, 'msg'],
  [/emergency cards|cpr|breathing|heart|stroke/i, 'heart'], [/resources|handbook|educate|survival basics|read more|guide$/i, 'book'], [/^ask/i, 'search'], [/more help/i, 'list'],
  [/choking/i, 'person'], [/fire|wildfire/i, 'flame'], [/tornado|weather|storm/i, 'tornado'], [/flood|fishing|fish|on the water|in the water|before you go/i, 'fish'], [/car\b|brakes/i, 'car'],
  [/kit|bag/i, 'bag'], [/way|lost|north|map|direction/i, 'compass'], [/signal|radio|send|seen from/i, 'radio'], [/check|sick|look|pulse|care/i, 'eye'], [/fever/i, 'temp'],
  [/hunt|animals|dressing/i, 'paw'], [/forag|wild|berries|nuts|pick|look-alike/i, 'leaf'], [/print/i, 'print'], [/rules|zones|license|where/i, 'map'], [/threat|warning|never|leave alone|throw/i, 'warn'],
  [/family|children|people|practice/i, 'people'], [/season|march|june|september|december|long/i, 'clock']];
const markFor = text => (MARKS.find(([re]) => re.test(text.replace(/^[\d.\-\s]+/, ''))) || [])[1];
function addMarks(root) {
  root.querySelectorAll('button.tile b, button.row b, button.ecards, button.ask, button.more, summary, .card > h3, .egrid .ecard').forEach(n => {
    if (n.dataset.pic || n.closest('.gauges, .paper')) return;
    n.dataset.pic = 1;
    // plant and mushroom names get no picture: a drawing must never look like identification
    if (page.startsWith('wild/foraging') && n.tagName === 'SUMMARY') return;
    const name = markFor(n.textContent);
    if (name) n.insertAdjacentHTML('afterbegin', `<span class="mk">${ico(name, '#8fc0f0', n.closest('.tile') ? 26 : 20)}</span>`);
  });
}
function addStrip(root) {
  const [kind, id] = page.split('/');
  const title = root.querySelector('.top h1')?.textContent || '';
  const spec = id !== undefined && kind === 'learn' ? STRIPS[topics[id]?.[0]] : id !== undefined && (kind === 'survival' || kind === 'doctor') ? STRIPS[(kind === 'doctor' ? doctor : survival)[id]?.[0]]
    : kind === 'cards' && id !== undefined ? STRIPS[eCards[id]?.[0]] : kind === 'wild' && id ? STRIPS[id] : kind === 'outage' || kind === 'nosignal' ? STRIPS[kind] : '';
  if (spec && !root.querySelector(':scope > .pstrip')) {
    const after = root.querySelector(':scope > .fmwarn') || root.querySelector(':scope > .fmhead') || root.querySelector(':scope > .call911') || root.querySelector(':scope > .top');
    if (after) after.after(strip(spec));
  }
  if (kind === 'emergency') root.querySelectorAll('details > summary').forEach(s => {
    if (s.parentNode.querySelector(':scope > .pstrip')) return;
    const found = BY_WORD.find(([re]) => re.test(s.textContent + ' ' + title));
    if (found) s.after(strip(found[1]));
  });
  if (page === 'wild/cooking' && !root.querySelector('.temps')) {
    const bar = (y, label, t, w, c) => [sT(4, y + 15, label, 13, '#edeef0', 'start'), sR(120, y, w, 22, c), sT(126 + w, y + 16, t + '°F', 13, '#edeef0', 'start')];
    const chart = viz('Temperatures at a glance', 124, [...bar(8, 'Fish', 145, 80, '#8fc0f0'), ...bar(46, 'Deer, rabbit', 160, 110, '#f0b350'), ...bar(84, 'Birds, raccoon', 165, 140, '#ff7a80')]);
    chart.classList.add('temps');
    root.querySelector(':scope > .pstrip')?.after(chart);
  }
}
const pictureUp = () => { const root = document.getElementById('app'); if (typeof page === 'undefined' || !root.firstChild) return; addStrip(root); addDiagrams(root); addMarks(root); };
new MutationObserver(pictureUp).observe(document.getElementById('app'), { childList: true, subtree: true });
