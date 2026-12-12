// Chạy: node tests/engine.test.js
const assert = require('assert');
const { Stabilizer, createTransition, createTimeline, scoreOf } = require('../js/engine.js');

// Stabilizer: phải giữ đủ lâu, xác suất thấp thì không tính
const st = new Stabilizer(0.75, 200);
assert.strictEqual(st.update(0, 'A', 0.9), null);
assert.strictEqual(st.update(250, 'A', 0.9), 'A');
assert.strictEqual(st.update(300, 'A', 0.5), null);
assert.strictEqual(st.update(310, 'B', 0.9), null);

// Transition: prev -> target trong hạn, quá hạn thì quay về chờ prev
const tr = createTransition('P', 'T', 1000);
assert.strictEqual(tr.update(0, 'T'), null); // chưa vào prev thì target không tính
assert.strictEqual(tr.update(10, 'P'), 'prevOk');
assert.strictEqual(tr.update(2000, 'P'), 'timeout');
assert.strictEqual(tr.update(2050, 'P'), null);   // vẫn giữ prev: không tự đếm lại
assert.strictEqual(tr.update(2060, null), null);
assert.strictEqual(tr.update(2100, 'P'), 'prevOk');
assert.strictEqual(tr.update(2500, 'T'), 'done');

// Transition lặp cùng động tác: giữ nguyên tư thế không tính, phải rời ra rồi vào lại
const rep = createTransition('P', 'P', 1000);
assert.strictEqual(rep.update(0, 'P'), 'prevOk');
assert.strictEqual(rep.update(100, 'P'), null);
assert.strictEqual(rep.update(200, null), null);
assert.strictEqual(rep.update(400, 'P'), 'done');

// Timeline
const steps = [{ label: 'A', t: 2 }, { label: 'B', t: 4 }];
const o = { before: 0.5, after: 0.5, otherLabel: 'Khac', otherMaxMs: 1000 };
let tl = createTimeline(steps, o);
assert.strictEqual(tl.update(0, 1.0, 'A', 'A', 0.9), null);            // sớm quá
assert.deepStrictEqual(tl.update(0, 1.8, 'A', 'A', 0.9), { type: 'hit', index: 0 });
assert.deepStrictEqual(tl.update(0, 4.6, null, 'X', 0.9), { type: 'miss', index: 1 });
assert.deepStrictEqual(tl.update(0, 5, null, 'X', 0.9), { type: 'end', index: 2 });
assert.strictEqual(scoreOf(tl.hits), 90);

// Bước lặp cùng nhãn: giữ nguyên tư thế không tính lần 2, phải rời ra rồi vào lại
tl = createTimeline([{ label: 'A', t: 2 }, { label: 'A', t: 2.5 }], { ...o, before: 1 });
assert.deepStrictEqual(tl.update(0, 1.9, 'A', 'A', 0.9), { type: 'hit', index: 0 });
assert.strictEqual(tl.update(0, 2.0, 'A', 'A', 0.9), null);
assert.strictEqual(tl.update(0, 2.1, null, 'Khac', 0.9), null);
assert.deepStrictEqual(tl.update(0, 2.2, 'A', 'A', 0.9), { type: 'hit', index: 1 });

tl = createTimeline(steps, o);
assert.strictEqual(tl.update(0, 0.1, null, 'Khac', 0.9), null);
assert.deepStrictEqual(tl.update(1500, 0.2, null, 'Khac', 0.9), { type: 'other', index: 0 });

console.log('engine OK');
