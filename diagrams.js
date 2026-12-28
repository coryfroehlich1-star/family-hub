// Larger diagrams for shelter building, hunting and fishing. Our own drawings, so they work with no signal.
const WHITE = '#edeef0', BLUE = '#8fc0f0', AMBER = '#f0b350', RED = '#ff7a80', GREEN = '#7ddc9a', GREY = '#a9afb8';
const sC = (x, y, r, fill = 'none', stroke = WHITE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const num1 = (x, y, n, fill = AMBER) => `<circle cx="${x}" cy="${y}" r="11" fill="${fill}"/>` + sT(x, y + 5, n, 13, '#141518');
const tree = x => sL(`M${x} 150V40`, '#a8895c', 8) + sL(`M${x} 56l-16-20M${x} 70l15-18`, '#a8895c', 4);
const ground = y => sL(`M6 ${y}H314`, GREY, 3);
const wind = (x, y) => sL(`M${x} ${y}h40M${x + 32} ${y - 7}l9 7-9 7M${x} ${y + 14}h26`, BLUE) + sT(x + 20, y - 10, 'wind', 13, BLUE);
const fishShape = (x, y, s = 1, c = BLUE) => `<g transform="translate(${x} ${y}) scale(${s})">${sL('M0 0c14-18 42-18 58 0-16 18-44 18-58 0zM58 0l16-13v26z', c, 2.5, c + '33')}${sC(12, -3, 1.5, c, c)}</g>`;
const steps = list => { const ol = el('ol', { style: 'margin:10px 0 0;padding-left:1.3em;line-height:1.45' }, ...list.map(x => h('li', x))); return ol; };
const sheet = (title, height, parts, list) => { const box = viz(title, height, parts); if (list) box.append(steps(list)); return box; };

const DIAGRAMS = {
  'survival/Shelter': () => [
    sheet('1. Pick the spot', 180, [sL('M6 132q70 0 100-34h110q34 40 98 56', GREY, 3), sL('M132 98l30-30 30 30', GREEN, 4, '#7ddc9a22'), sT(162, 52, 'Yes: high, flat, dry', 14, GREEN),
      sL('M48 122V60', '#a8895c', 7), sL('M48 72l30-16M48 66l-20-14', '#a8895c', 3), sT(52, 40, 'No: dead limbs', 13, RED),
      sL('M250 140q14-6 28 2t30 4', BLUE, 4), sT(236, 170, 'No: water runs here', 13, RED)]),
    sheet('Tarp A-frame', 190, [ground(150), tree(34), tree(286), sL('M34 88H286', AMBER, 2.5), sL('M86 150L112 88h106l30 62', BLUE, 4, '#8fc0f022'), sL('M112 88l30 62h106M86 150h56', BLUE, 2),
      sL('M86 150l-8 8M142 150l-4 9M248 150l8 8', WHITE), sT(160, 76, 'rope waist high', 13, AMBER), sT(160, 176, 'stake or weigh the edges', 13, WHITE), wind(40, 26)],
      ['Tie a rope between two trees.', 'Drape the tarp over it. Open end away from the wind.', 'Stake or weigh down the edges.', 'Put leaves, cushions or cardboard under you.']),
    sheet('Lean-to: quickest', 180, [ground(150), tree(230), tree(286), sL('M230 76h56', AMBER, 3), sL('M96 150L230 76h56L152 150z', BLUE, 4, '#8fc0f022'), sL('M96 150l-9 8M152 150l-6 9', WHITE),
      sR(176, 138, 64, 10, '#a8895c'), sT(208, 168, 'bed off the ground', 13), wind(20, 98)],
      ['Tie the high edge between two trees.', 'Stake the low edge on the windy side.', 'Sit or sleep under the slope.']),
    sheet('No tarp: debris hut', 180, [ground(150), sL('M40 150L248 72', '#a8895c', 8), sL('M248 150V72M240 62l8 10 8-10', '#a8895c', 7),
      ...[[80, 135], [112, 123], [144, 111], [176, 99], [208, 87]].map(([x, y]) => sL(`M${x} ${y}l16 ${150 - y}`, '#a8895c', 3)),
      sL('M24 150q50-40 110-64t126-30l14 14', GREEN, 6), sT(96, 52, 'thick leaves on top', 13, GREEN), sT(160, 172, 'leaves inside for a bed', 13)],
      ['Rest one long pole on a stump or forked stick.', 'Lean short sticks along both sides.', 'Pile leaves and brush thickly, arm-deep if you can.', 'Keep it just big enough for your body.']),
    sheet('Snow shelter: keep air coming in', 180, [sL('M20 150Q40 30 160 28T300 150z', WHITE, 3, '#ffffff18'), sL('M62 150v-22h40v-34h142v56', BLUE, 3, '#1a1c21'), sL('M176 62l14-44', AMBER, 8), sT(244, 24, 'air hole', 14, AMBER),
      sT(172, 122, 'sleep up high', 13), sT(62, 170, 'low door', 13)], ['Keep the air hole open, more so with any flame.', 'Sleep on a platform above the door.'])],
  'wild/hunting': () => [
    sheet('Stay this far from buildings', 170, [sL('M14 130V92l28-24 28 24v38z', WHITE, 3, '#ffffff14'), ground(130),
      sL('M76 104h90M158 98l8 6-8 6', AMBER), sT(122, 92, '50 yards', 15, AMBER), sT(122, 124, 'bow', 13, AMBER),
      sL('M76 52h226M294 46l8 6-8 6', RED), sT(196, 40, '150 yards', 15, RED), sT(196, 72, 'firearm', 13, RED), sT(160, 158, 'Traps: 50 feet or more from trails and roads', 12, GREY)]),
    sheet('Know what is behind it', 190, [ground(150), sL('M6 150q50 0 74-70 22 62 60 70', GREEN, 3, '#7ddc9a22'),
      sC(52, 130, 8, '#a8895c', '#a8895c'), sT(96, 172, 'Yes: hill behind stops it', 13, GREEN),
      sL('M170 150q40-60 80-60t64 60', GREY, 3, '#ffffff0d'), sC(246, 78, 9, '#a8895c', '#a8895c'), sT(244, 40, 'No: on the skyline', 13, RED), sL('M230 58l30 36M260 58l-30 36', RED, 4)],
      ['Never shoot at movement, sound or a shape.', 'Never shoot toward water, roads, homes or trails.', 'Wear the required orange.']),
    sheet('Deer: main cuts', 200, [sL('M58 78q40-14 100-6t66-2l20-34 16-6 4-14 8 16 22 16-6 10-22-2-14 40-14 20v58h-10l-6-56-20 4-4 52h-10l-2-52q-40 6-66-2l-12 54h-10l6-58-14 2-8 56h-10l4-66q-20-20-18-30z', WHITE, 2.5, '#ffffff10'),
      num1(84, 100, 1), num1(198, 104, 2), num1(140, 80, 3), num1(108, 104, 4), sL('M70 72q60-10 150-4l28-32', RED, 3, 'none'), sT(150, 40, 'Do not cut brain or spine', 13, RED)],
      ['Hindquarters', 'Shoulders', 'Backstraps, along the back', 'Tenderloins, inside near the rear']),
    sheet('Field dressing in order', 50, [...[1, 2, 3, 4, 5].map((n, i) => num1(32 + i * 64, 25, n)), ...[0, 1, 2, 3].map(i => sL(`M${50 + i * 64} 25h26M${70 + i * 64} 19l6 6-6 6`, GREY))],
      ['Set up: legal, tagged, gloves on. Skip a sick or found-dead animal.', 'Shallow belly cut. Lift it away and don’t puncture stomach, gut or bladder.', 'Skin and split at the joints. Keep hair and dirt off.', 'Chill fast to 40°F or colder.', 'Wash hands, knife and boards. Label the meat.'])],
  'wild/fishing': () => [
    sheet('Where to cast', 180, [sL('M6 40H314', BLUE, 3), sL('M6 120h130q30 6 46 40h132', '#a8895c', 4),
      sL('M20 120q-6-30 4-56M34 120q8-26-2-48M48 120q-4-20 6-40', GREEN, 4), sT(36, 140, 'weeds', 13, GREEN),
      sR(78, 30, 54, 10, '#a8895c'), sL('M88 40v30M120 40v30', '#a8895c', 5), sT(105, 22, 'dock', 13),
      sL('M196 160l30-60 8 18M222 108l-20-12', '#a8895c', 6), sT(226, 90, 'fallen tree', 13), sT(160, 176, 'drop-off', 13, AMBER), fishShape(60, 98, .5), fishShape(236, 134, .7)]),
    sheet('Bobber rig: panfish', 180, [sL('M6 40H314', BLUE, 3), sL('M20 8L150 36v104', WHITE, 1.5), sC(150, 40, 13, RED, WHITE), sC(150, 104, 5, GREY, GREY), sL('M150 140v10a9 9 0 0 1-18 0v-5', WHITE, 3), sL('M128 146q6 14 14 2t12 6', '#e58f8f', 4),
      sT(206, 32, 'bobber', 13), sT(204, 108, 'small weight', 13), sT(230, 156, 'small hook + worm', 13), fishShape(36, 130, .9)]),
    sheet('Bottom rig: catfish', 170, [sL('M6 30H314', BLUE, 3), sL('M6 140H314', '#a8895c', 4), sL('M20 6L90 134', WHITE, 1.5), sL('M90 134h96', WHITE, 1.5), sR(78, 126, 24, 12, GREY), sL('M186 134a8 8 0 1 0 14-4', WHITE, 3), sT(90, 162, 'sinker on bottom', 13), sT(214, 162, 'baited hook', 13), fishShape(216, 112, .9, AMBER)]),
    sheet('Clinch knot: hook to line', 210, [
      sC(34, 56, 11), sL('M45 56h36l8 14v24', WHITE, 3), sL('M45 50h80', BLUE, 2.5), sL('M45 62h46', AMBER, 2.5), num1(18, 20, 1), sT(88, 28, 'through the eye', 13),
      sC(184, 56, 11), sL('M195 50h114', BLUE, 2.5), sL('M195 62h14q8-26 16-12t16 0 16 0 16 0 16 0', AMBER, 2.5), num1(178, 20, 2), sT(250, 28, 'wrap 5 times', 13),
      sC(34, 156, 11), sL('M45 150h100', BLUE, 2.5), sL('M45 162h10q6-24 14-12t12 0 12 0 12 0q10 34-34 26T52 142', AMBER, 2.5), num1(18, 120, 3), sT(96, 196, 'back through first loop', 13),
      sC(184, 156, 11), sL('M195 156h14', WHITE, 3), sR(208, 146, 34, 20, AMBER), sL('M242 156h68', BLUE, 3), sL('M236 146l8-14', AMBER, 3), num1(178, 120, 4), sT(252, 196, 'wet, pull, trim', 13)],
      ['Thread the line through the hook eye.', 'Wrap the loose end around the main line 5 times.', 'Push the end through the small loop beside the eye.', 'Wet it, pull tight and trim.']),
  ],
  'wild/fillet': () => [
    sheet('Where to cut', 170, [sL('M30 90C70 20 190 30 250 80l48-34v88l-48-34C190 150 70 160 30 90z', WHITE, 3, '#ffffff10'), sC(60, 76, 4, WHITE), sL('M92 46q14 44 0 88', GREY, 2.5),
      sL('M104 48v44', RED, 5), sL('M104 88C150 78 200 82 244 90M232 82l12 8-13 7', RED, 5), num1(104, 30, 1, RED), num1(184, 66, 2, RED), sT(160, 162, 'keep the knife on the backbone', 13, RED)])],
};
function addDiagrams(root) {
  const [kind, id] = page.split('/');
  const key = kind === 'survival' && id !== undefined ? 'survival/' + survival[id]?.[0] : page;
  if (!DIAGRAMS[key] || root.querySelector(':scope > .diagram')) return;
  const after = root.querySelector(':scope > .pstrip');
  if (!after) return;
  const boxes = DIAGRAMS[key]();
  boxes.forEach(b => { b.classList.add('diagram'); b.querySelector('h3').dataset.pic = 1; });
  after.after(...boxes);
}
