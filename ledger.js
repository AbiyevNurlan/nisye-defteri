// Borc hesablaması. Məbləğlər qəpiklə (tam ədəd), tarixlər 'YYYY-MM-DD'.
const DAY = 864e5;
export const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

// Ödənişlər ən köhnə borcdan başlayaraq bağlanır (FIFO).
export function settle(entries) {
  const byDate = (a, b) => a.date.localeCompare(b.date);
  const debts = entries.filter(e => e.type === 'debt').sort(byDate)
    .map(e => ({ ...e, due: e.due || e.date, left: e.amount, paidOn: null }));
  let credit = 0;
  for (const p of entries.filter(e => e.type === 'pay').sort(byDate)) {
    let money = p.amount;
    for (const d of debts) {
      if (!money) break;
      const take = Math.min(money, d.left);
      d.left -= take; money -= take;
      if (take && !d.left) d.paidOn = p.date;
    }
    credit += money; // artıq ödəniş
  }
  for (const d of debts) {
    const take = Math.min(credit, d.left);
    d.left -= take; credit -= take;
    if (take && !d.left) d.paidOn = d.date;
  }
  return { debts, credit };
}

export function summary(entries, today) {
  const { debts, credit } = settle(entries);
  const open = debts.filter(d => d.left);
  const balance = open.reduce((s, d) => s + d.left, 0);
  const late = open.filter(d => d.due < today);
  const overdue = late.reduce((s, d) => s + d.left, 0);
  const lateDays = late.reduce((m, d) => Math.max(m, days(d.due, today)), 0);
  // Keçmiş ödənişlərdə orta gecikmə (gün), məbləğə görə çəkili
  const closed = debts.filter(d => d.paidOn);
  const sum = closed.reduce((s, d) => s + d.amount, 0);
  const habit = sum ? Math.round(closed.reduce((s, d) => s + Math.max(0, days(d.due, d.paidOn)) * d.amount, 0) / sum) : null;
  let risk = 'yaxsi';
  if (lateDays > 30 || habit > 30) risk = 'risk';
  else if (lateDays > 7 || habit > 7) risk = 'diqqet';
  return { balance, overdue, lateDays, habit, risk, credit, open };
}

// Gözlənilən daxilolma: hər açıq borc son tarix + müştərinin adi gecikməsi gününə düşür.
// Hazırda risk sayılan müştərinin pulu plana salınmır.
export function forecast(customers, today, weeks = 4) {
  const out = Array(weeks).fill(0);
  let doubtful = 0, later = 0;
  for (const c of customers) {
    const s = summary(c.entries, today);
    for (const d of s.open) {
      if (s.risk === 'risk') { doubtful += d.left; continue; }
      const wait = Math.max(0, days(today, d.due) + (s.habit || 0));
      const w = Math.floor(wait / 7);
      if (w < weeks) out[w] += d.left; else later += d.left;
    }
  }
  return { weeks: out, later, doubtful };
}

export function waLink(phone, text) {
  let n = String(phone || '').replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = '994' + n.slice(1);
  else if (n.length === 9) n = '994' + n;
  return n.length >= 11 ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}
