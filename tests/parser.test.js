// node tests/parser.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const P = require('../js/parser.js');
const ex = n => fs.readFileSync(path.join(__dirname, '../examples', n), 'utf8');

const g = P.parse(ex('good.txt'));
assert(g.ok); assert.strictEqual(g.author, '서윤호'); assert.strictEqual(g.target, '하늘');
assert.strictEqual(g.checklist.length, 14); // 마누라/서방, 강아지/고양이/돼지, 저기/그, 뭐야, 얘, 기타: 꼬맹이 포함
assert.deepStrictEqual(g.checklist.filter(o => o.checked).map(o => o.label), ['이름', '자기', '애기', '야', '꼬맹이']);
assert.strictEqual(g.checklist.find(o => o.label === '꼬맹이').extra, true);
assert.strictEqual(g.history.find(h => h.name === '이름').thought, '부를 때마다 내 거 같아서 좋다');
assert.strictEqual(g.favorite, '자기'); assert.strictEqual(g.thought, '설렘'); assert.deepStrictEqual(g.thoughtOptions, ['꼭 필요', '설렘', '쑥스러움', '상관없음']); // 빈 기타는 빠짐
assert.strictEqual(g.history.length, 7);
assert.strictEqual(g.history[0].name, '여보'); // 새벽 03:47 가장 최근
assert.strictEqual(g.history.find(h => h.name === '여보').used, false);
assert.strictEqual(g.history.find(h => h.name === '허니').query, '');
assert.strictEqual(P.parse('[ ] 이름 [ ] 기타:').checklist.length, 1); // 빈 기타는 버림
assert.strictEqual(g.problems.length, 0);
console.log('good  ✔', JSON.stringify({ author: g.author, favorite: g.favorite, thought: g.thought, thoughts: g.history.map(h => h.name + ':' + (h.thought || '기록 없음')), order: g.history.map(h => h.name + (h.used ? '' : '(삭제됨)') + '@' + (h.time || '기록 없음')) }));

const m = P.parse(ex('messy.txt'));
assert(m.ok); assert.strictEqual(m.author, '서윤호'); assert.strictEqual(m.target, '하늘');
assert.deepStrictEqual(m.checklist.map(o => [o.label, o.checked]),
  [['이름', true], ['자기', false], ['애기', true], ['여보', false], ['야', true], ['오빠/누나', true], ['공주님/왕자님', false], ['바보', true], ['꼬맹이', true]]);
assert.strictEqual(m.favorite, '자기'); // 여러 개 체크 → 첫 번째만
assert.strictEqual(m.thought, '부를 때마다 심장이 시끄러움'); // 기타에 직접 쓴 생각
const ae = m.history.find(h => h.name === '애기');
assert.strictEqual(ae.query, '<b>굵게</b> 부르면 싫어할까'); // 문자열 그대로 (화면엔 textContent)
assert.strictEqual(m.history.find(h => h.name === '이름').reason, ''); // 모자란 열은 빈칸
assert.strictEqual(m.history.find(h => h.name === '여보').reason, '아직은 이르지'); // 지문 제거
assert.strictEqual(m.history.find(h => h.name === '여보').used, false);
assert.strictEqual(m.history.find(h => h.name === '애기').thought, '귀여워서');
assert.strictEqual(m.history.find(h => h.name === '오빠').reason, ''); // 모자란 열은 빈칸
assert(m.history.some(h => h.name === '야')); // 체크했지만 표에 없음 → 기록 없음 항목
console.log('messy ✔', JSON.stringify({ author: m.author, checks: m.checklist.map(o => (o.checked ? '☑' : '☐') + o.label).join(' '), order: m.history.map(h => h.name + (h.used ? '' : '(삭제됨)') + '@' + (h.time || '기록 없음')), problems: m.problems }));

const w = P.parse(ex('wrong.txt'));
assert(!w.ok); console.log('wrong ✔ ok=false,', w.problems.join(' / '));

// 체크 표시 종류
for (const mk of ['[v]', '[V]', '[x]', '[o]', '[✓]', '☑', '[ v ]', '［ｖ］', '[✔]'])
  assert.strictEqual(P.parseCheckboxLine(P.normalize(`${mk} 산책 [ ] 영화`)).options[0].checked, true, mk);
for (const mk of ['[ ]', '[]', '☐', '［　］'])
  assert.strictEqual(P.parseCheckboxLine(P.normalize(`${mk} 산책 [v] 영화`)).options[0].checked, false, mk);
assert.deepStrictEqual(P.parseCheckboxLine('[v]  산책  [ ] 영화 [v] 통화 ').options.map(o => o.label), ['산책', '영화', '통화']);
console.log('marks ✔ [v] [V] [x] [o] [✓] ☑ ［ｖ］ / [ ] [] ☐');
assert.strictEqual(P.parse('작성자: {{char}}\n대상: {{user}}\n[v] 이름').author, ''); // 치환 안 된 자리표시자는 이름으로 안 씀
const none = P.parse('작성자: A\n평소 쓰는 호칭: [ ] 이름 [ ] 자기 [v] 기타: 없음\n듣고 싶은 호칭(하나만): [ ] 자기 [v] 기타: 딱히 없음\n| 호칭 | 빈도 |\n|---|---|\n| 자기 | 안 씀 |');
assert.strictEqual(none.favorite, '딱히 없음'); assert(!none.history.some(h => h.name === '없음')); // 없음은 기록을 만들지 않음
console.log('ALL PASS');
