// 순환 코스 선택(chooseLoops) 테스트: app.js에서 순수 함수만 꺼내 검증한다.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');

const src = fs.readFileSync(require('node:path').join(__dirname, '../public/app.js'), 'utf8').replace(/\r\n/g, '\n');
const a = src.indexOf('const MAX_OV='), b = src.indexOf('let drawing=0;');
assert.ok(a > 0 && b > a, 'chooseLoops block not found');
const { MAX_OV, chooseLoops } = new Function(`${src.slice(a, b)}; return {MAX_OV, chooseLoops};`)();

const cand = (rot, ov, km = 3, s = ov) => ({ rot, ov, km, s, ll: [] });
const fit = () => true, differ = () => false;   // same(): 서로 다른 모양으로 취급

test('겹침이 한도 이하인 후보만 순환 코스로 뽑는다', () => {
  const c = [cand(0, 0.05), cand(1, 0.2), cand(2, 0.34), cand(3, 0.36), cand(4, 0.9)];
  const pick = chooseLoops(c, fit, differ);
  assert.deepEqual(pick.map(x => x.rot), [0, 1, 2]);
  assert.ok(pick.every(x => x.ov <= MAX_OV));
});

test('왕복에 가까운 후보뿐이면 후보가 없다 (2차 선택에서 채우지 않는다)', () => {
  const c = [cand(0, 0.9), cand(1, 0.8), cand(2, 0.6), cand(3, 0.4)];
  assert.deepEqual(chooseLoops(c, fit, differ), []);
});

test('1차에서 3개가 안 차도 겹침 큰 후보로 채우지 않는다', () => {
  const c = [cand(0, 0.1), cand(1, 0.9), cand(2, 0.95)];
  assert.deepEqual(chooseLoops(c, fit, differ).map(x => x.rot), [0]);
});

test('2차 선택: 같은 방향이어도 모양이 다르고 겹침이 한도 이하면 채운다', () => {
  const c = [cand(0, 0.1), cand(0, 0.2), cand(0, 0.8)];
  const pick = chooseLoops(c, fit, differ);
  assert.deepEqual(pick.map(x => x.ov), [0.1, 0.2]);
});

test('시간 안에 들지 않는 후보는 겹침이 작아도 뽑지 않는다', () => {
  const c = [cand(0, 0.05, 9), cand(1, 0.05, 3)];
  const pick = chooseLoops(c, x => x.km <= 5, differ);
  assert.deepEqual(pick.map(x => x.rot), [1]);
});

test('비슷한 모양은 한 번만 뽑는다', () => {
  const c = [cand(0, 0.1), cand(1, 0.1), cand(2, 0.1)];
  const pick = chooseLoops(c, fit, (p, x) => Math.abs(p.rot - x.rot) < 1.5);
  assert.deepEqual(pick.map(x => x.rot), [0, 2]);
});

test('도로와 상관없는 원 그리기는 없다', () => {
  assert.ok(!src.includes('circleLoop'));
});
