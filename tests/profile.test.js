// 確認個人設定檔只帶入課程設計，不會帶入學員、進度或文件。執行：node tests/profile.test.js（內容都是虛構的）
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const fn = (f, n) => { const l = src(f).split('\n').find(x => x.startsWith(`function ${n}(`)); assert(l, `${f} 找不到 ${n}`); return l + '\n'; };
const box = {};
vm.runInNewContext('const TX=()=>"";const ZIPTXT="";const APP={S:{},classes:[],me:{owner:"",ext:""}};const SS=()=>APP.S;const basisOf=()=>({});const STEPS=[{k:"course"},{k:"budget"}];let CFG=null;const checkCfg=async o=>{if(o.bad)throw new Error("bad cfg");};'
  + src('core.js') + src('engine1.js') + src('engine2.js') + ';APP.S={...DEFAULT_SETTINGS,engine:2,location:"甲大樓",minStudents:10,teacherRate:800};' + ['syncHours', 'syncYm', 'teacherHours'].map(n => fn('ui.js', n)).join('') + src('prof.js')
  + ';Object.assign(out,{APP,profPick,readProf,profClass,profHave,profLeft,openChecks,validate});', { out: box, console, JSON });
const plain = o => JSON.parse(JSON.stringify(o));

const slot = { label: '', wd: 6, start: '2027-03-06', count: 3, hours: 2, time: '09:30-11:30', skip: '', dates: '', loc: '', plan: [{ u: '一', c: '甲', t: '' }, { u: '二', c: '乙', t: '' }, { u: '三', c: '丙', t: '' }] };
const cls = {
  name: '116年3月 測試花藝班', owner: '王小明', ext: '0000', target: '有興趣者', purpose: '第一行\n第二行', deadline: '2027-02-20', minStudents: 8, material: '自備\n剪刀', notes: '', slotMode: '', planSplit: false,
  slots: [slot], fees: [{ name: '原價', price: 3000, qty: 10, cond: '', until: '' }], teachers: [{ name: '林老師', title: '老師', rate: 800, hours: 0, bio: '簡介', cv: { job: '講師' } }], opts: { plan: { on: true, mode: 'pct', pct: 5 } },
  students: [{ name: '不該出現' }], steps: { course: { done: true } }, outputs: { plan: { file: 'x' } }, planCode: 'A1', lock: { at: '2027-01-01' }, review: { date: '2027-01-01' }, __proto__x: 1,
};
(async () => {
  const p = plain(box.profPick(cls));
  for (const k of ['students', 'steps', 'outputs', 'planCode', 'lock', 'review', 'id', 'basis']) assert(!(k in p), `不可帶入 ${k}`);
  assert.equal(p.name, '測試花藝班', '班名拿掉年月');
  assert.equal(p.purpose, '第一行\n第二行', '多行欄位保留換行');
  assert.equal(p.material, '自備 剪刀', '單行欄位不留換行');

  const file = { kind: '企推個人設定檔', v: 1, owner: '王小明', ext: '0000', date: '2026-12-28', classes: [{ key: 'k1', src: '第 1 頁', c: cls, warn: [{ k: 'course', t: '請確認日期' }, { k: '不存在', t: '其他' }, { k: 'budget', t: '' }] }] };
  const r = await box.readProf(plain(file)), x = r.classes[0];
  assert.deepEqual(plain(x.warn), [{ k: 'course', t: '請確認日期' }, { k: 'course', t: '其他' }], '沒有這個步驟就放在第一步，空白的不要');
  const c = box.profClass(x);
  assert.equal(c.teachers[0].hours, 6, '鐘點時數由課表計算'); assert.deepEqual([c.year, c.month], [116, 3], '開課年月由第一堂課決定');
  assert.equal(c.location, '甲大樓', '沒寫地點時用預設地點'); assert.equal(c.minStudents, 8); assert.equal(c.students.length, 0); assert.equal(c.opts.plan.pct, 5); assert.equal(c.opts.work.on, false);
  assert.deepEqual(plain(box.validate(c, box.APP.S, false).errors), [], '帶入後可以直接通過檢核');
  assert.equal(box.openChecks(c).length, 2); c.checks[0].done = true; assert.equal(box.openChecks(c, 'course').length, 1);

  assert.equal(box.profLeft(r), 1); box.APP.classes.push({ c }); assert.equal(box.profLeft(r), 0, '同一班不會重複建立');
  const again = plain(box.profPick(c)); assert.deepEqual(again.slots, p.slots, '匯出再匯入，課表不變'); assert.deepEqual(again.fees, p.fees);

  const no = async (o, m) => assert.rejects(box.readProf(plain(o)), e => m.test(e.message));
  await no({ ...file, v: 2 }, /更新程式/); await no({ ...file, v: undefined }, /格式不對/); await no({ ...file, classes: [] }, /沒有班級/); await no({ ...file, classes: [null, 3, { c: {} }] }, /沒有班級/); await no({ ...file, cfg: { bad: 1 } }, /bad cfg/);

  // 每節以 50 分鐘計算
  const t = (time, hours) => { const q = plain(cls); q.slots[0].time = time; q.slots[0].hours = hours; const v = box.validate(box.profClass({ key: '', src: '', c: box.profPick(q), warn: [] }), box.APP.S, false); return [v.errors.filter(m => m.includes(time)).length, v.warns.filter(m => m.includes(time)).length]; };
  assert.deepEqual(t('18:40-21:20', 3), [0, 1], '50 分鐘一節只提醒'); assert.deepEqual(t('18:40-21:00', 3), [1, 0], '時間不夠仍是錯誤'); assert.deepEqual(t('18:30-21:30', 3), [0, 0]);
  console.log('profile ok');
})().catch(e => { console.error(e); process.exit(1); });
