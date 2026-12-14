// Camera + MediaPipe Pose Landmarker (tìm 33 điểm trên người) + bộ phân loại tư thế model/pose_mlp.json.
// Mỗi khung hình gọi onFrame({ label, prob }). Thêm ?mock vào URL để chạy không cần webcam: bấm phím số để giả lập tư thế.
const norm = s => String(s).normalize('NFC').trim();
const SIZE = 600; // khung vuông, lật gương như ảnh lúc train
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';

const Pose = {
  running: false,

  async start(canvas, onFrame, onWarn) {
    if (this.running) return;
    this.running = true;
    const classes = [...new Set([CONFIG.NEUTRAL, CONFIG.OTHER, ...CONFIG.steps.map(s => s.label)].map(norm))]; // steps lặp lại nhãn
    if (new URLSearchParams(location.search).has('mock')) return startMock(canvas, onFrame, classes);

    try {
      const M = await (await fetch(CONFIG.modelURL + 'pose_mlp.json')).json();
      M.classes = M.classes.map(norm);
      const missing = classes.filter(c => !M.classes.includes(c)); // bắt lỗi gõ sai tên lớp trong config.js sớm
      if (missing.length) onWarn('Model không có lớp: ' + missing.join(', ') + ' — sửa js/config.js');

      const { PoseLandmarker, FilesetResolver, DrawingUtils } = await import(MP + '/vision_bundle.mjs');
      const vision = await FilesetResolver.forVisionTasks(MP + '/wasm');
      let landmarker;
      for (const delegate of ['GPU', 'CPU']) { // máy không có WebGL thì chạy CPU
        try {
          landmarker = await PoseLandmarker.createFromOptions(vision, {
            baseOptions: { modelAssetPath: MP_MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1 });
          break;
        } catch (e) { if (delegate === 'CPU') throw e; }
      }

      const video = document.createElement('video');
      video.playsInline = video.muted = true;
      video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
      await video.play();
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext('2d');
      const draw = new DrawingUtils(ctx);

      const loop = () => {
        const s = Math.min(video.videoWidth, video.videoHeight);
        ctx.clearRect(0, 0, SIZE, SIZE); // camera ngắt thì không còn hình đè lên, khung xương cũ sẽ vẽ chồng
        ctx.save();
        ctx.translate(SIZE, 0); ctx.scale(-1, 1); // lật gương: tay trái người tập nằm bên trái màn hình
        ctx.drawImage(video, (video.videoWidth - s) / 2, (video.videoHeight - s) / 2, s, s, 0, 0, SIZE, SIZE);
        ctx.restore();
        const lm = landmarker.detectForVideo(canvas, performance.now()).landmarks[0];
        if (lm) {
          draw.drawConnectors(lm, PoseLandmarker.POSE_CONNECTIONS, { color: '#ffffff', lineWidth: 2 });
          draw.drawLandmarks(lm, { color: '#ffa31a', radius: 3 });
          const p = classifyPose(lm, M), k = p.indexOf(Math.max(...p));
          onFrame({ label: M.classes[k], prob: p[k] });
        } else {
          onFrame({ label: norm(CONFIG.OTHER), prob: 1 }); // không thấy người
        }
        requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      this.running = false;
      onWarn('Không mở được camera/model: ' + e.message + ' (thử ?mock để chạy giả lập)');
    }
  },
};

function startMock(canvas, onFrame, classes) {
  let current = classes[0];
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  addEventListener('keydown', e => {
    const k = Number(e.key);
    if (k >= 1 && k <= classes.length && !e.target.matches?.('input')) current = classes[k - 1];
  });
  const loop = () => {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Arial';
    ctx.fillText('GIẢ LẬP — bấm phím số:', 24, 48);
    classes.forEach((c, i) => {
      ctx.fillStyle = c === current ? '#ffa31a' : '#aaa';
      ctx.fillText(`${i + 1}. ${c}`, 24, 100 + i * 42);
    });
    onFrame({ label: current, prob: 0.95 });
    requestAnimationFrame(loop);
  };
  loop();
}
