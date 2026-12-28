// 確認從上課地點取出教室號碼的結果。執行：node tests/room.test.js（地點都是虛構的）
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const box = {};
vm.runInNewContext('const TX=()=>"";const ZIPTXT="";' + src('core.js') + src('engine1.js') + src('engine2.js') + ';Object.assign(out,{roomOf,placeOf,syncRoom});', { out: box, console });

for (const [loc, room] of [
  ['甲大樓 1 樓 1101 教室。', '1101 教室'], ['某學院1101教室(甲大樓1樓底)(暫定)', '1101 教室'], ['甲大樓1101', '1101 教室'], ['1101教室暫定', '1101 教室'],
  ['乙學院 5101 教室(1 樓)、5301 教室(3 樓)', '5101 教室、5301 教室'], ['甲大樓 1101、1102 教室', '1101 教室、1102 教室'], ['1101教室和1102教室', '1101 教室、1102 教室'],
  ['甲大樓地下一樓 某中心 1002 數位教室', '1002 數位教室'], ['B101 教室', 'B101 教室'], ['某路116號 甲大樓3樓301室', '301 室'],
  ['體育館 2 樓韻律教室', '韻律教室'], ['甲大樓一樓 某學院書香教室', '書香教室'], ['綜合大樓演講廳', '演講廳'],
  ['本校甲校區，教室確認成班後公告', ''], ['本校甲校區教室', ''], ['甲大樓', ''], ['（開課前另行公告教室名稱）', ''], ['116年3月起 甲大樓', ''], ['', ''],
]) assert.equal(box.roomOf(loc), room, loc);

assert.equal(box.placeOf('甲大樓 1 樓 1101 教室', '1101 教室'), '甲大樓 1 樓 1101 教室', '已經寫了就不重複');
assert.equal(box.placeOf('甲大樓 1 樓 1101 教室', '1102 教室'), '甲大樓 1 樓 1102 教室', '改寫成核定的教室');
assert.equal(box.placeOf('甲大樓', '1101 教室'), '甲大樓 1101 教室', '沒寫就補上');

const c = { steps: {}, slots: [{}], location: '甲大樓 1101 教室' }, at = l => { if (l != null) c.location = l; box.syncRoom(c); return [c.roomReq, c.room]; };
assert.deepEqual(at(), ['1101 教室', '1101 教室'], '帶入兩個欄位');
assert.deepEqual(at('甲大樓 1102 教室'), ['1102 教室', '1102 教室'], '地點改了跟著改');
c.room = '1103 教室'; assert.deepEqual(at('甲大樓 1104 教室'), ['1104 教室', '1103 教室'], '改過的欄位不動');
c.steps.room = { done: true }; assert.deepEqual(at('甲大樓 1105 教室'), ['1104 教室', '1103 教室'], '完成後不動');
console.log('教室號碼：通過');
