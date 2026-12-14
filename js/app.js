const $ = s => document.querySelector(s);
const C = CONFIG;
C.NEUTRAL = norm(C.NEUTRAL);
C.OTHER = norm(C.OTHER);
C.steps.forEach(s => { s.label = norm(s.label); });
const steps = C.steps;
const nameOf = label => (label === C.NEUTRAL ? (C.NEUTRAL_NAME || 'Đứng yên') : steps.find(s => s.label === label)?.name || label);

const stab = new Stabilizer(C.threshold, C.holdMs);
let onFrame = null; // phần nào đang chạy thì gắn handler vào đây

function setStatus(el, text, cls = '') {
  el.textContent = text;
  el.className = 'status ' + cls;
}
function warn(text) {
  $('#warn').textContent = text;
  $('#warn').hidden = false;
}
function renderChips(el, current = -1, results = []) {
  el.replaceChildren(...steps.map((s, i) => {
    const li = document.createElement('li');
    li.textContent = `${i + 1}. ${s.name}`;
    if (results[i]) li.className = results[i];
    else if (i === current) li.className = 'now';
    return li;
  }));
}

// ---------- Camera ----------
$('#camBtn').onclick = async () => {
  $('#camBtn').disabled = true;
  $('#live').textContent = 'Đang tải model…';
  await Pose.start($('#cam'), f => {
    const now = performance.now();
    const stable = stab.update(now, f.label, f.prob);
    $('#live').textContent = `${nameOf(f.label)} — ${Math.round(f.prob * 100)}%` + (stable ? ' ✓' : '');
    if (onFrame) onFrame(now, stable, f);
  }, warn);
  $('#camBtn').hidden = Pose.running;
  $('#camBtn').disabled = false;
};
function needCam(statusEl) {
  if (Pose.running) return false;
  setStatus(statusEl, 'Bật camera trước đã!', 'bad');
  return true;
}

// ---------- Tabs ----------
document.querySelectorAll('.tab').forEach(btn => {
  btn.onclick = () => {
    stopAll();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.pane').forEach(p => { p.hidden = p.id !== btn.dataset.tab; });
    document.body.className = btn.dataset.tab; // CSS đổi bố cục theo tab
    if (btn.dataset.tab === 'challenge') loadBoard();
  };
});
function stopAll() {
  onFrame = null;
  music.pause();
  video.pause();
}

// ---------- Phần 1: Tập nhảy ----------
const video = $('#tutorial');
video.src = C.tutorialVideo;
video.onerror = () => { $('#noVideo').hidden = false; };
let li = 0;
const learnDone = [];
$('#stepCount').textContent = steps.length;

function showStep() {
  const s = steps[li];
  const prev = li === 0 ? C.NEUTRAL : steps[li - 1].label;
  $('#learnTitle').textContent = `NHẸ BUÔNG CONAN - Động tác ${li + 1}/${steps.length}: ${s.name}`;
  $('#learnFrom').textContent = nameOf(prev);
  $('#learnTo').textContent = s.name;
  renderChips($('#learnChips'), li, learnDone);
  onFrame = null;
  setStatus($('#learnStatus'), 'Xem video mẫu, rồi bấm "Tôi thử".');
  video.currentTime = s.video[0];
  video.play().catch(() => {});
}
// Lặp lại đúng đoạn video của động tác đang tập
video.ontimeupdate = () => {
  const [a, b] = steps[li].video;
  if (video.currentTime >= b) video.currentTime = a;
  // Thanh thời gian tính theo đoạn của động tác đang tập
  const mmss = x => new Date(Math.max(0, x) * 1000).toISOString().slice(14, 19);
  $('#vCur').textContent = mmss(video.currentTime - a);
  $('#vDur').textContent = mmss(b - a);
  $('#vProg').style.width = Math.min(100, ((video.currentTime - a) / (b - a)) * 100) + '%';
};

$('#speed').onchange = e => { video.playbackRate = Number(e.target.value); };
video.playbackRate = Number($('#speed').value);
$('#learnPrev').onclick = () => { li = Math.max(0, li - 1); showStep(); };
$('#learnNext').onclick = () => { li = Math.min(steps.length - 1, li + 1); showStep(); };

$('#learnTry').onclick = () => {
  const st = $('#learnStatus');
  if (needCam(st)) return;
  const prev = li === 0 ? C.NEUTRAL : steps[li - 1].label;
  const tr = createTransition(prev, steps[li].label, C.transitionMs);
  video.pause();
  setStatus(st, `Vào tư thế: ${nameOf(prev)}`);
  onFrame = (now, stable) => {
    const ev = tr.update(now, stable);
    if (ev === 'prevOk') setStatus(st, `Giờ chuyển sang: ${steps[li].name}!`);
    if (ev === 'timeout') setStatus(st, `Chậm quá! Thả lỏng rồi vào lại "${nameOf(prev)}"`, 'bad');
    if (ev === 'done') {
      onFrame = null;
      learnDone[li] = 'ok';
      renderChips($('#learnChips'), li, learnDone);
      if (li === steps.length - 1) return setStatus(st, 'Xong cả bài! Sang phần 2 nhảy theo nhạc nhé', 'ok');
      setStatus(st, 'Chuẩn! Sang động tác tiếp…', 'ok');
      setTimeout(() => { li++; showStep(); }, 1200);
    }
  };
};

// ---------- Phần 2 & 3: nhảy theo nhạc ----------
const music = $('#music');
music.src = C.music;

function countdown(el, n) {
  return new Promise(resolve => {
    const tick = () => {
      if (n === 0) return resolve();
      setStatus(el, `Chuẩn bị… ${n--}`);
      setTimeout(tick, 1000);
    };
    tick();
  });
}

// stopOnFail = true: phần 2 (dừng ở động tác sai). false: phần 3 (nhảy hết bài, tính điểm).
// rate: tốc độ nhạc (phần 2, 3). Mốc t tính theo thời gian trong file nhạc nên không phải đổi; chỉ otherMaxMs (đồng hồ thật) giãn theo.
async function runTimeline(statusEl, chipsEl, stopOnFail, onEnd, rate = 1) {
  const results = [];
  renderChips(chipsEl, 0, results);
  await countdown(statusEl, 3);
  const tl = createTimeline(steps, {
    before: C.windowBefore, after: C.windowAfter, otherLabel: C.OTHER, otherMaxMs: C.otherMaxMs / rate,
  });
  music.currentTime = 0;
  music.playbackRate = rate;
  try { await music.play(); } catch { return setStatus(statusEl, 'Không phát được nhạc: kiểm tra ' + C.music, 'bad'); }
  setStatus(statusEl, `Sắp tới: ${steps[0].name}`);

  const finish = () => { onFrame = null; music.pause(); onEnd(tl, results); };
  onFrame = (now, stable, f) => {
    const ev = tl.update(now, music.currentTime, stable, f.label, f.prob);
    if (!ev) return;
    const s = steps[ev.index];
    if (ev.type === 'end') return finish();
    if (ev.type === 'hit') results[ev.index] = 'ok';
    if (ev.type === 'miss') results[ev.index] = 'bad';
    if (ev.type === 'other' && !stopOnFail) return; // challenge: chỉ tính trúng/trượt

    if (stopOnFail && ev.type !== 'hit') {
      results[ev.index] = 'bad';
      renderChips(chipsEl, ev.index, results);
      onFrame = null;
      music.pause();
      const why = ev.type === 'miss' ? 'bị miss' : `đứng ở "${nameOf(C.OTHER)}" quá lâu`;
      return setStatus(statusEl, `Sai ở động tác ${ev.index + 1}: ${s.name} (${why})`, 'bad');
    }
    renderChips(chipsEl, tl.index, results);
    if (tl.index < steps.length) setStatus(statusEl, `Sắp tới: ${steps[tl.index].name}`, ev.type === 'hit' ? 'ok' : 'bad');
    else finish();
  };
}

$('#checkStart').onclick = () => {
  const st = $('#checkStatus');
  if (needCam(st)) return;
  runTimeline(st, $('#checkChips'), true, () => setStatus(st, 'Đúng hết các động tác!', 'ok'), Number($('#checkSpeed').value));
};
renderChips($('#checkChips'));

// Trang đo thời điểm t cho config: mở index.html?mark
if (new URLSearchParams(location.search).has('mark')) {
  $('#markPanel').hidden = false;
  const marks = [];
  $('#markPlay').onclick = () => { marks.length = 0; music.currentTime = 0; music.play(); };
  addEventListener('keydown', e => {
    if (e.code !== 'Space' || music.paused) return;
    e.preventDefault();
    marks.push(music.currentTime.toFixed(2));
    $('#markOut').textContent = marks.map((t, i) => `động tác ${i + 1}: t: ${t}`).join('\n');
  });
}

// ---------- Phần 3: Challenge + Supabase ----------
const SB = C.supabase;
let lastScore = null, lastRate = 1;

async function sb(path, opts = {}) {
  const r = await fetch(`${SB.url}/rest/v1/${path}`, {
    ...opts,
    headers: { apikey: SB.anonKey, 'Content-Type': 'application/json', ...opts.headers },
  });
  if (!r.ok) throw new Error(await r.text());
  return r.status === 201 || r.status === 204 ? null : r.json();
}

async function loadBoard() {
  const board = $('#board');
  if (!SB.url) return board.replaceChildren(Object.assign(document.createElement('li'), { textContent: 'Chưa cấu hình Supabase trong js/config.js' }));
  try {
    const rows = await sb('scores?select=name,score&order=score.desc,created_at.asc&limit=10');
    board.replaceChildren(...rows.map(r => {
      const li = document.createElement('li');
      li.append(r.name + ' — ', Object.assign(document.createElement('b'), { textContent: r.score }));
      return li;
    }));
    if (!rows.length) board.innerHTML = '<li>Chưa có ai. Làm người đầu tiên!</li>';
  } catch (e) {
    board.replaceChildren(Object.assign(document.createElement('li'), { textContent: 'Lỗi tải bảng xếp hạng: ' + e.message }));
  }
}

$('#chStart').onclick = () => {
  const st = $('#chStatus');
  if (needCam(st)) return;
  if (!$('#playerName').value.trim()) return setStatus(st, 'Nhập tên trước đã!', 'bad');
  $('#chSave').hidden = true;
  lastRate = Number($('#chSpeed').value);
  runTimeline(st, $('#chChips'), false, tl => {
    lastScore = scoreOf(tl.hits);
    const n = tl.hits.filter(p => p > 0).length;
    setStatus(st, `Trúng ${n}/${steps.length} động tác — ${lastScore} điểm`, 'ok');
    $('#chSave').hidden = !SB.url;
  }, lastRate);
};

$('#chSave').onclick = async () => {
  const tag = lastRate === 1 ? '' : ` (${lastRate}x)`; // nhạc chậm thì ghi tốc độ cạnh tên cho bảng xếp hạng công bằng
  const name = $('#playerName').value.trim().slice(0, 30 - tag.length) + tag; // cột name tối đa 30 ký tự
  $('#chSave').disabled = true;
  try {
    await sb('scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ name, score: lastScore }) });
    $('#chSave').hidden = true;
    loadBoard();
  } catch (e) {
    setStatus($('#chStatus'), 'Lưu thất bại: ' + e.message, 'bad');
  }
  $('#chSave').disabled = false;
};

showStep();
