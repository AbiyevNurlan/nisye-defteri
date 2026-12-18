import { summary, forecast, waLink } from './ledger.js';

const KEY = 'nisye-v1';
const $ = s => document.querySelector(s);
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const money = q => (q / 100).toLocaleString('az-AZ', { maximumFractionDigits: 2 }) + ' ₼';
const date = s => s.split('-').reverse().join('.');
const RISK = { yaxsi: 'vaxtında ödəyir', diqqet: 'gecikir', risk: 'riskli' };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const valid = d => Array.isArray(d) && d.every(c => typeof c.name === 'string' && Array.isArray(c.entries) &&
  c.entries.every(e => ['debt', 'pay'].includes(e.type) && Number.isInteger(e.amount) && e.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(e.date)));
let data = [];
try { const d = JSON.parse(localStorage.getItem(KEY)); if (valid(d)) data = d; } catch {}
const save = () => { localStorage.setItem(KEY, JSON.stringify(data)); render(); };
const open = new Set();

function render() {
  const now = today();
  const rows = data.map(c => ({ c, s: summary(c.entries, now) })).sort((a, b) => b.s.overdue - a.s.overdue || b.s.balance - a.s.balance);
  const total = rows.reduce((t, r) => t + r.s.balance, 0), late = rows.reduce((t, r) => t + r.s.overdue, 0);
  $('#total').textContent = money(total);
  $('#sub').textContent = late ? `${money(late)} vaxtı keçib` : total ? 'Vaxtı keçən borc yoxdur' : 'İlk borcu aşağıda yazın';

  const f = forecast(data, now), max = Math.max(1, ...f.weeks);
  $('#forecast').replaceChildren(...f.weeks.map((v, i) => {
    const bar = el('span', { className: 'bar' }); bar.style.setProperty('--w', v / max);
    return el('li', {}, el('span', { textContent: i ? `${i + 1}-ci həftə` : 'Bu həftə' }), bar, el('b', { textContent: money(v) }));
  }));
  $('#fnote').textContent = [f.doubtful && `${money(f.doubtful)} şübhəlidir, plana salınmayıb.`, f.weeks[0] && `Vaxtı keçən borclar bu həftəyə yazılır.`, f.later && `${money(f.later)} daha gec gözlənilir.`].filter(Boolean).join(' ');

  $('#names').replaceChildren(...data.map(c => el('option', { value: c.name })));
  const q = $('#q').value.trim().toLocaleLowerCase('az');
  $('#list').replaceChildren(...rows.filter(r => r.c.name.toLocaleLowerCase('az').includes(q)).map(card));
}

function card({ c, s }) {
  const info = s.overdue ? `${s.lateDays} gün gecikib` : s.balance ? 'vaxtı hələ çatmayıb' : 'borcu yoxdur';
  const d = el('details', { open: open.has(c.name) });
  d.ontoggle = () => d.open ? open.add(c.name) : open.delete(c.name);
  d.append(el('summary', {}, el('span', { className: 'dot ' + s.risk, title: RISK[s.risk] }),
    el('span', { className: 'who' }, el('b', { textContent: c.name }), el('small', { textContent: `${info} · ${RISK[s.risk]}` })),
    el('strong', { textContent: money(s.balance) })));
  const text = `Salam, ${c.name}. Xatırlatma: ${money(s.balance)} borcunuz qalıb. Ödəyə bilsəniz, minnətdar olaram.`;
  const link = s.balance && waLink(c.phone, text);
  if (link) d.append(el('a', { className: 'wa', href: link, target: '_blank', rel: 'noopener', textContent: 'WhatsApp ilə xatırlat' }));
  d.append(el('ul', { className: 'history' }, ...c.entries.map((e, i) => {
    const del = el('button', { className: 'x', textContent: 'sil', type: 'button' });
    del.onclick = () => {
      if (!confirm(`${c.name}: ${money(e.amount)} qeydi silinsin?`)) return;
      c.entries.splice(i, 1); if (!c.entries.length) data.splice(data.indexOf(c), 1); save();
    };
    return el('li', {}, el('span', { textContent: `${date(e.date)} ${e.type === 'debt' ? 'borc' : 'ödəniş'}` }), el('b', { textContent: (e.type === 'debt' ? '+' : '−') + money(e.amount) }), del);
  })));
  return el('li', {}, d);
}

$('#add').onsubmit = ev => {
  ev.preventDefault();
  const f = new FormData(ev.target, ev.submitter);
  const name = f.get('name').trim(), amount = Math.round(Number(f.get('amount')) * 100), type = f.get('type') || 'debt';
  if (!name || amount <= 0) return;
  let c = data.find(c => c.name.toLocaleLowerCase('az') === name.toLocaleLowerCase('az'));
  if (!c && type === 'pay') return void ($('#msg').textContent = 'Bu adda borclu müştəri yoxdur.');
  if (!c) data.push(c = { name, phone: '', entries: [] });
  if (f.get('phone')) c.phone = f.get('phone');
  c.entries.push({ type, amount, date: today(), ...(type === 'debt' && f.get('due') ? { due: f.get('due') } : {}) });
  ev.target.reset();
  $('#msg').textContent = `${c.name}: ${money(amount)} ${type === 'debt' ? 'borc yazıldı' : 'ödəniş qeyd edildi'}.`;
  save();
};
$('#q').oninput = render;
$('#export').onclick = () => {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })), download: `nisye-${today()}.json` });
  a.click(); URL.revokeObjectURL(a.href);
};
$('#import').onchange = async ev => {
  try {
    const d = JSON.parse(await ev.target.files[0].text());
    if (!valid(d)) throw 0;
    if (!data.length || confirm('Hazırkı qeydlər nüsxə ilə əvəz edilsin?')) { data = d; save(); }
  } catch { $('#msg').textContent = 'Bu fayl ehtiyat nüsxəsi deyil.'; }
  ev.target.value = '';
};
$('#demo').onclick = () => {
  if (data.length && !confirm('Hazırkı qeydlər nümunə ilə əvəz edilsin?')) return;
  const ago = n => { const d = new Date(today()); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const D = (amount, a, due) => ({ type: 'debt', amount, date: ago(a), due: ago(due) });
  data = [
    { name: 'Nümunə: Əli', phone: '', entries: [D(4500, 20, 10), D(2000, 3, -12)] },
    { name: 'Nümunə: Leyla', phone: '', entries: [D(12000, 40, 30), { type: 'pay', amount: 12000, date: ago(29) }, D(8500, 5, -5)] },
    { name: 'Nümunə: Rauf', phone: '', entries: [D(23000, 90, 60)] },
  ];
  save();
};
render();
