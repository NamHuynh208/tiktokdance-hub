// Logic thuần (không đụng DOM) để test được bằng node: node tests/engine.test.js

// Lọc nhiễu: chỉ coi là "đang ở tư thế X" khi X có xác suất >= threshold liên tục holdMs.
class Stabilizer {
  constructor(threshold, holdMs) {
    this.threshold = threshold;
    this.holdMs = holdMs;
    this.cand = null;
    this.since = 0;
  }
  update(now, label, prob) {
    const l = prob >= this.threshold ? label : null;
    if (l !== this.cand) { this.cand = l; this.since = now; }
    return this.cand && now - this.since >= this.holdMs ? this.cand : null;
  }
}

// Phần 1: phải vào tư thế trước (prev), rồi chuyển sang tư thế đích (target) trong transitionMs.
// update() trả về 'prevOk' | 'done' | 'timeout' | null.
function createTransition(prev, target, transitionMs) {
  let phase = 'prev';
  let deadline = 0;
  return {
    get phase() { return phase; },
    update(now, stable) {
      // Sau khi quá giờ phải rời tư thế trước rồi vào lại, không thì đồng hồ tự đếm lại ngay
      if (phase === 'reset' && stable !== prev) phase = 'prev';
      if (phase === 'prev' && stable === prev) {
        phase = prev === target ? 'leave' : 'target'; // lặp lại cùng động tác: phải hạ tay rồi làm lại
        deadline = now + transitionMs;
        return 'prevOk';
      }
      if (phase === 'leave' && stable !== prev) phase = 'target';
      if (phase === 'leave' || phase === 'target') {
        if (phase === 'target' && stable === target) { phase = 'done'; return 'done'; }
        if (now > deadline) { phase = 'reset'; return 'timeout'; }
      }
      return null;
    },
  };
}

// Phần 2 & 3: mỗi step có thời điểm t (giây trong nhạc), phải giữ đúng tư thế trong [t - before, t + after].
// o = { before, after, otherLabel, otherMaxMs }
// update() trả về { type: 'hit' | 'miss' | 'other' | 'end', index } hoặc null.
function createTimeline(steps, o) {
  let i = 0;
  let otherSince = null;
  let mustLeave = null; // nhãn vừa trúng: bước sau trùng nhãn phải rời tư thế rồi làm lại mới tính
  const hits = steps.map(() => 0); // xác suất lúc trúng, 0 = trượt
  return {
    hits,
    get index() { return i; },
    update(now, t, stable, label, prob) {
      if (i >= steps.length) return { type: 'end', index: i };
      const s = steps[i];

      if (label === o.otherLabel) {
        if (otherSince === null) otherSince = now;
        if (now - otherSince > o.otherMaxMs) {
          otherSince = now; // không báo dồn dập mỗi khung hình
          return { type: 'other', index: i };
        }
      } else {
        otherSince = null;
      }

      if (stable !== mustLeave) mustLeave = null;
      if (t >= s.t - o.before && t <= s.t + o.after && stable === s.label && stable !== mustLeave) {
        hits[i] = prob;
        mustLeave = s.label;
        return { type: 'hit', index: i++ };
      }
      if (t > s.t + o.after) return { type: 'miss', index: i++ };
      return null;
    },
  };
}

function scoreOf(hits) {
  return hits.reduce((sum, p) => sum + Math.round(100 * p), 0);
}

if (typeof module !== 'undefined') module.exports = { Stabilizer, createTransition, createTimeline, scoreOf };
