// 確認計算規則第 1 版沒有被改到。執行：node tests/engine.test.js
// 比例與班級都是虛構的測試數字，與任何單位的實際規定無關。
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const box = {};
vm.runInNewContext('const TX=()=>"";const ZIPTXT="";' + src('core.js') + src('engine1.js') + ';Object.assign(out,{calcBudget,lectureBatches,closeCalc,refundRule,slotDates,eligibility,sessions,closeDue,iso,norm,ENGINES});', { out: box, console });
const S = { engine: 1, nhiRate: 2, unitPct: 12, fundPct: 20, workAdminPct: 40, leftPct: 60, execMonths: 2, closeMonths: 2, roomDays: 5, businessDesc: '', holidays: '2027-03-16 測試假日' };
const student = (fee, amount, status, refundDate) => ({ name: '某人', fee, amount, status, refundDate: refundDate || '', refundPct: '', absent: [] });
const c = box.norm({ name: '測試班', year: 116, month: 3, slots: [{ wd: 2, start: '2027-03-02', count: 6, hours: 3, time: '18:30-21:30', skip: '', dates: '', label: '', plan: [] }],
  teachers: [{ name: '甲', rate: 1000, hours: 18 }], fees: [{ name: '學費', price: 3000, qty: 10 }, { name: '優惠', price: 2500, qty: 4 }],
  opts: { work: { on: true, mode: 'pct', pct: 10 } },
  students: [...Array(9)].map(() => student('學費', 3000, '已繳費')).concat(student('優惠', 2500, '退費', '2027-03-01'), student('學費', 3000, '退費', '2027-03-03')),
  actual: { income: 28750, lecture: 18360, work: 2933, business: 200 }, closing: { mode: 'split' } }, S);
const amounts = b => Object.fromEntries(b.items.map(i => [i.key, i.amount]));
const plain = x => JSON.parse(JSON.stringify(x));

assert.deepEqual(plain(box.sessions(c, S).map(x => box.iso(x.d))), ['2027-03-02', '2027-03-09', '2027-03-23', '2027-03-30', '2027-04-06', '2027-04-13'], '遇假日順延');
assert.equal(box.iso(box.closeDue(c, S)), '2027-06-13');
const b1 = box.calcBudget(c, S), b2 = box.calcBudget(c, S, null, true);
assert.deepEqual([b1.income, plain(amounts(b1))], [40000, { lecture: 18360, business: 4760, work: 4080, unit: 4800, fund: 8000 }]);
assert.deepEqual([b1.get('work').admin, b1.get('work').host], [1600, 2400]);
assert.deepEqual([b2.gross, b2.refundTotal, b2.income, b2.heads], [32500, 3750, 28750, 9]);
assert.deepEqual(plain(amounts(b2)), { lecture: 18360, business: -1743, work: 2933, unit: 3450, fund: 5750 });
assert.deepEqual(['2027-03-01', '2027-03-02', '2027-03-15', '2027-03-16'].map(d => box.refundRule(c, S, d).pct), [90, 50, 50, 0], '退費比例');
assert.deepEqual(plain(box.lectureBatches(c, S).map(x => [x.amt, x.nhi])), [[12000, 240], [6000, 120]]);
const k = box.closeCalc(c, S); assert.deepEqual([k.used, k.unit, k.fund, k.left, k.keep], [21493, 3450, 5750, -1943, -1166]);
assert.equal(box.eligibility(c, S).filter(e => e.ok).length, 9);
console.log('計算規則第 1 版：通過');
