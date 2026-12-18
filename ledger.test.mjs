import test from 'node:test';
import assert from 'node:assert/strict';
import { settle, summary, forecast, waLink } from './ledger.js';
const debt = (amount, date, due) => ({ type: 'debt', amount, date, due });
const pay = (amount, date) => ({ type: 'pay', amount, date });

test('ödəniş əvvəlcə köhnə borcu bağlayır', () => {
  const { debts } = settle([debt(500, '2026-01-02'), debt(1000, '2026-01-01'), pay(1200, '2026-01-10')]);
  assert.deepEqual(debts.map(d => d.left), [0, 300]);
});
test('artıq ödəniş sonrakı borcdan çıxılır', () => {
  const s = summary([pay(700, '2026-01-01'), debt(500, '2026-01-02')], '2026-02-01');
  assert.equal(s.balance, 0); assert.equal(s.credit, 200);
});
test('gecikmə və risk', () => {
  const s = summary([debt(1000, '2026-01-01', '2026-01-05')], '2026-03-01');
  assert.equal(s.overdue, 1000); assert.equal(s.risk, 'risk');
});
test('proqnoz: adi gecikmə nəzərə alınır, riskli ayrılır', () => {
  const good = { entries: [debt(100, '2026-01-01', '2026-01-01'), pay(100, '2026-01-08'), debt(400, '2026-03-01', '2026-03-03')] };
  const bad = { entries: [debt(900, '2026-01-01', '2026-01-01')] };
  const f = forecast([good, bad], '2026-03-01');
  assert.deepEqual(f.weeks, [0, 400, 0, 0]); assert.equal(f.doubtful, 900);
});
test('WhatsApp nömrəsi', () => {
  assert.match(waLink('050 123 45 67', 'a b'), /wa\.me\/994501234567\?text=a%20b$/);
  assert.equal(waLink('12', 'x'), null);
});
