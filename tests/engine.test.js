// 確認已發布的計算規則沒有被改到。執行：node tests/engine.test.js
// 比例與班級都是虛構的測試數字，與任何單位的實際規定無關。
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const box = {};
vm.runInNewContext('const TX=()=>"";const ZIPTXT="";' + src('core.js') + src('engine1.js') + src('engine2.js') + ';Object.assign(out,{calcBudget,lectureBatches,closeCalc,refundRule,slotDates,eligibility,sessions,closeDue,iso,norm,ENGINES});', { out: box, console });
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

// 第 2 版：同樣的資料，金額和第 1 版一樣；規劃費、系所分配可選按收入比例或固定金額
const S2 = { ...S, engine: 2 }, c2 = opts => Object.assign(plain(c), { dept: '某系', opts: { ...plain(c.opts), ...opts } });
for (const o of [{}, { plan: { on: true, amt: 1500 }, split: { on: true, pct: 5 } }, { plan: { on: true, mode: 'fixed', amt: 1500 }, split: { on: true, mode: 'pct', pct: 5 }, print: { on: true, per: 30 }, custom: [{ name: '教材', amount: 500, nhi: true }] }])
  for (const actual of [false, true]) {
    const x = c2(o), a = box.calcBudget(x, S, null, actual), b = box.calcBudget(x, S2, null, actual);
    assert.deepEqual(plain(amounts(b)), plain(amounts(a)), '兩版金額相同'); assert.deepEqual([b.income, b.total], [a.income, a.total]);
    if (!actual) assert.deepEqual(plain(b.items.map(i => i.desc)), plain(a.items.map(i => i.desc)), '說明文字相同');
  }
const p1 = box.calcBudget(c2({ plan: { on: true, mode: 'pct', pct: 5 } }), S2);
assert.deepEqual([p1.get('plan').base, p1.get('plan').nhi, p1.get('plan').amount, p1.business, p1.total], [2000, 40, 2040, 2720, 40000], '規劃費按收入 5%');
const p2 = box.calcBudget(c2({ plan: { on: true, mode: 'pct', pct: 5 } }), S2, null, true);
assert.deepEqual([p2.income, p2.get('plan').base], [28750, 1438], '收入變動後，按比例的規劃費跟著重算');
const d1 = box.calcBudget(c2({ split: { on: true, mode: 'fixed', amt: 3000 } }), S2), d2 = box.calcBudget(c2({ split: { on: true, mode: 'pct', pct: 5 } }), S2);
assert.deepEqual([d1.get('unit').dept, d1.get('unit').amount, d1.total], [3000, 4800, 40000], '系所固定金額，開班單位費用總額不變');
assert.deepEqual([d2.get('unit').dept, d2.get('unit').amount], [2000, 4800], '系所按收入 5%');

// 修改後經費：每個項目可人工修改、可新增項目；沒有修改業務費時自動補平
const act = o => box.calcBudget(Object.assign(c2({}), o), S2, null, true);
const m0 = act({});
assert.deepEqual([m0.diff, m0.items.some(i => i.man), m0.autoIncome], [0, false, 28750], '沒有修改時不標示');
const m1 = act({ adj: { lecture: 12000, work: 1000, unit: 3000, fund: 5000 } });
assert.deepEqual(plain(amounts(m1)), { lecture: 12240, business: 7490, work: 1020, unit: 3000, fund: 5000 });
assert.deepEqual([m1.total, m1.diff, plain(m1.items.filter(i => i.man).map(i => [i.key, i.auto]))], [28750, 0, [['lecture', 18000], ['work', 2875], ['unit', 3450], ['fund', 5750]]]);
const m2 = act({ adj: { business: 1000 } });
assert.deepEqual([m2.business, m2.get('business').auto, m2.diff], [1000, -1743, 28750 - m2.total], '業務費人工修改後要核對收支');
const m3 = act({ incAdj: { f0: { qty: 11 }, r2500_90: { each: 2000 } }, incAdd: [{ id: 'a', kind: 'quit', name: '退班退費', price: 1500, qty: 1 }, { id: 'b', kind: 'in', name: '補助', price: 5000, qty: '' }], adjAdd: [{ id: 'c', name: '場地費', amount: 1000, nhi: true }] });
assert.deepEqual([m3.gross, m3.refundTotal, m3.income, m3.heads, m3.autoIncome], [35500, 3500, 35500, 9, 28750]);
assert.deepEqual([m3.get('add_c').amount, m3.diff, m3.total], [1020, 0, 35500], '新增項目後，業務費自動補平');
assert.deepEqual([m3.fees[0].man, m3.fees[1].man, m3.refunds.map(r => r.man).join()], [true, false, 'true,false']);
const m4 = act({ adjDesc: { fund: '第一行\n第二行' } });
assert.deepEqual([plain(m4.get('fund').desc), m4.get('fund').man], [['第一行', '第二行'], false]);
assert.deepEqual(plain(amounts(box.calcBudget(Object.assign(c2({}), { adj: { unit: 1 }, incAdj: { f0: { qty: 1 } }, adjAdd: [{ id: 'c', name: 'x', amount: 9 }] }), S2))), plain(amounts(box.calcBudget(c2({}), S2))), '預估經費不受影響');
assert.equal(box.closeCalc(Object.assign(c2({}), { adjAdd: [{ id: 'c', name: '場地費', amount: 1000 }], actual: { add_c: 800 } }), S2).run.find(i => i.key === 'add_c').act, 800, '新增項目可填實支');
// 同一課程一週開兩班：退費看學員自己那一班的上課日，停開的那一班全額退還，鐘點只算有開的班
const slot = (wd, start, time) => ({ wd, start, time, count: 6, hours: 3, skip: '', dates: '', label: '', plan: [] });
const twin = off => box.norm({ ...plain(c), v: 5, slots: [slot(2, '2027-03-02', '14:00-17:00'), { ...slot(3, '2027-03-03', '18:30-21:30'), ...(off ? { off: true } : {}) }],
  teachers: [{ name: '甲', rate: 1000, hours: 36 }], students: [...Array(6)].map((_, i) => ({ ...student('學費', 3000, '已繳費'), slot: i % 2 })) }, S2);
const t2 = twin(), pct = (d, k) => box.ENGINES[2].refundRule(t2, S2, d, { slot: k }).pct;
assert.deepEqual([pct('2027-03-02', 0), pct('2027-03-02', 1), pct('2027-03-03', 1)], [50, 90, 50], '各班從自己的開課日起算');
assert.equal(box.ENGINES[2].refundRule(twin(true), S2, '2027-03-20', { slot: 1 }).pct, 100, '停開的那一班全額退還');
assert.deepEqual([box.sessions(t2, S2).length, box.sessions(twin(true), S2).length, box.sessions(twin(true), S2, true).length], [12, 6, 12]);
assert.deepEqual([box.calcBudget(t2, S2, null, true), box.calcBudget(twin(true), S2, null, true)].map(b => b.teacherHours), [36, 18], '修改後經費的鐘點時數');
console.log('計算規則第 2 版：通過');
