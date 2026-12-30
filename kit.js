// Grid down page: blackout checklists, battery runtime, pantry counts and radio channels.
// Ticks and counts are saved on this phone only. No names or addresses: this file is public.
const gridPage = (() => {
  const PLAY = {
    '15 min': ['Check on the family and pull the vehicle into the garage', 'Flip non-essential breakers off to protect against surge', 'Check flashlights and headlamps in each room', 'Power up the walkie-talkies and test channel 3'],
    '2 hr': ['Stage the battery bank and connect the refrigerator circuit', 'Fill the bathtub and spare containers if water pressure drops', 'Move perishables into one cooler space', 'Check weather radio for grid advisories'],
    '24 hr': ['Set out solar panels during peak daylight', 'Check how fast dry food and water are being used', 'Check fireplace draft and ventilation before night', 'Charge backup radio batteries'],
  };
  const DEF = { down: false, tab: 'Blackout', when: '15 min', done: {}, bank: 2000,
    loads: [['Fridge (avg)', 150, 1], ['LED lights', 20, 1], ['Radios and phones', 30, 1], ['Modem and router', 25, 0], ['Fan', 45, 0], ['Sump or aux pump', 350, 0]],
    stock: [['Water (gallons)', 18, 15], ['White rice (lb)', 20, 10], ['Canned beans', 8, 12], ['Canned chicken and tuna', 10, 12], ['Rolled oats (cans)', 4, 3], ['AA and AAA packs', 2, 3]] };
  const load = () => ({ ...structuredClone(DEF), ...store.get('grid', {}) });
  const redraw = () => { app.replaceChildren(...page_()); textSize(); drawBar(); };
  const change = fn => { const s = load(); fn(s); store.set('grid', s); redraw(); };
  const title = text => h('h3', text);
  const views = {
    Blackout: s => [card(title('Blackout playbook'),
      el('div', { className: 'seg' }, ...Object.keys(PLAY).map(k => button(k, () => change(x => { x.when = k; }), s.when === k ? 'light' : ''))),
      ...PLAY[s.when].map((text, i) => {
        const id = s.when + i;
        const box = el('input', { type: 'checkbox', checked: !!s.done[id], onchange: () => change(x => { if (box.checked) x.done[id] = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); else delete x.done[id]; }) });
        return el('label', { className: 'tick' }, box, el('span', { textContent: text + (s.done[id] ? ' (done ' + s.done[id] + ')' : '') }));
      })),
      button('Reset checklists', () => { if (confirm('Reset all checklists?')) change(x => { x.done = {}; }); }, 'quiet')],
    Power: s => {
      const watts = s.loads.reduce((sum, l) => sum + (l[2] ? l[1] : 0), 0);
      const bank = el('input', { type: 'text', inputMode: 'numeric', value: s.bank, onchange: () => change(x => { x.bank = Math.max(100, +bank.value || 2000); }) });
      const ring = el('div', { className: 'pw-ring', style: `background:conic-gradient(#f0b350 ${Math.min(100, watts / 6)}%,#34363c 0)` },
        el('div', {}, el('b', { textContent: watts ? (s.bank * 0.85 / watts).toFixed(1) : '--' }), el('small', { textContent: 'hours of runtime' })));
      return [el('div', { className: 'pw-card' }, el('div', { className: 'pw-hero' }, ring, el('div', { className: 'pw-detail', textContent: watts + ' W drawing, 85% efficiency' })),
          el('label', { className: 'f' }, 'Battery bank (Wh)', bank)),
        card(title('What is running'), el('div', { className: 'tiles' }, ...s.loads.map((l, i) =>
          el('button', { type: 'button', className: 'grid-load' + (l[2] ? ' on' : ''), ariaPressed: String(!!l[2]), onclick: () => change(x => { x.loads[i][2] ^= 1; }) }, l[0], el('small', { textContent: l[1] + 'W' })))))];
    },
    Pantry: s => {
      const low = s.stock.filter(x => x[1] < x[2]);
      const copy = button('Copy list', () => { navigator.clipboard?.writeText('ALDI restock list:\n' + low.map(([n, q, m]) => `- ${n}: need ${m - q}`).join('\n')).then(() => { copy.textContent = 'Copied'; }).catch(() => {}); }, 'light');
      const step = (i, d, text) => el('button', { type: 'button', textContent: text, ariaLabel: (d > 0 ? 'Add ' : 'Remove ') + s.stock[i][0], onclick: () => change(x => { x.stock[i][1] = Math.max(0, x.stock[i][1] + d); }) });
      return [card(title('Pantry and water'), ...s.stock.map(([n, q, m], i) => el('div', { className: 'pw-line' },
          el('span', { className: 'pw-name' }, n, el('small', { textContent: (q < m ? 'Low. ' : '') + 'Keep at least ' + m, style: q < m ? 'color:#f0b350' : '' })),
          step(i, -1, '-'), h('b', String(q)), step(i, 1, '+')))),
        card(title(`ALDI restock (${low.length})`), ...low.map(([n, q, m]) => p(`${n}: need ${m - q}`)), low.length ? copy : p('Everything is at or above minimum.', 'dim'))];
    },
    Radio: () => [p('Walkie-talkies on at noon and 6 p.m., channel 3. Same as the No signal plan.', 'dim'),
      ...[['Family check-in', 'Noon and 6 p.m.', 'Ch 3, 462.6125'], ['Spare', 'If channel 3 is busy', 'Ch 15, 462.5500, tone 141.3'], ['Second spare', 'If both are busy', 'Ch 17, 462.6000, tone 141.3'], ['Weather', 'Keep the clearest', '162.400 to 162.550']]
        .map(([name, note, value]) => el('div', { className: 'item' }, el('i'), el('s', { style: 'flex:1;text-decoration:none' }, h('strong', name), el('br'), el('small', { className: 'dim', textContent: note })), h('b', value)))],
  };
  function page_() {
    const s = load();
    const names = Object.keys(views).filter(k => !(s.down && k === 'Pantry'));
    const tab = names.includes(s.tab) ? s.tab : 'Blackout';
    return [header('Grid down'), textFamily(),
      button(s.down ? 'Exit grid down mode' : 'Grid down mode', () => change(x => { x.down = !x.down; }), 'send big' + (s.down ? ' nav' : '')),
      el('div', { className: 'tabs' }, ...names.map(k => button(k, () => change(x => { x.tab = k; }), tab === k ? 'on' : ''))),
      el('div', { className: 'stack' }, ...views[tab](s))];
  }
  return page_;
})();
