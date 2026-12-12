// Camera + model Teachable Machine. Mỗi khung hình gọi onFrame({ label, prob }).
// Thêm ?mock vào URL để chạy không cần model/webcam: bấm phím số để giả lập tư thế.
const norm = s => String(s).normalize('NFC').trim();
const SIZE = 600; // khung vuông (Teachable Machine cũng thu dữ liệu khung vuông), đủ nét khi phóng to

const Pose = {
  running: false,

  async start(canvas, onFrame, onWarn) {
    if (this.running) return;
    this.running = true;
    const classes = [...new Set([CONFIG.NEUTRAL, CONFIG.OTHER, ...CONFIG.steps.map(s => s.label)].map(norm))]; // steps lặp lại nhãn
    if (new URLSearchParams(location.search).has('mock')) return startMock(canvas, onFrame, classes);

    try {
      const model = await tmPose.load(CONFIG.modelURL + 'model.json', CONFIG.modelURL + 'metadata.json');
      const webcam = new tmPose.Webcam(SIZE, SIZE, true); // true = lật gương
      await webcam.setup();
      await webcam.play();
      canvas.width = canvas.height = SIZE;
      const ctx = canvas.getContext('2d');
      let checked = false;

      const loop = async () => {
        webcam.update();
        const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
        const pred = await model.predict(posenetOutput);
        if (!checked) {
          // Bắt lỗi gõ sai tên lớp trong config.js sớm
          const have = pred.map(p => norm(p.className));
          const missing = classes.filter(c => !have.includes(c));
          if (missing.length) onWarn('Model không có lớp: ' + missing.join(', ') + ' — sửa js/config.js');
          checked = true;
        }
        ctx.drawImage(webcam.canvas, 0, 0);
        if (pose) {
          tmPose.drawKeypoints(pose.keypoints, 0.5, ctx);
          tmPose.drawSkeleton(pose.keypoints, 0.5, ctx);
        }
        const top = pred.reduce((a, b) => (b.probability > a.probability ? b : a));
        onFrame({ label: norm(top.className), prob: top.probability });
        requestAnimationFrame(loop);
      };
      loop();
    } catch (e) {
      this.running = false;
      onWarn('Không mở được camera/model: ' + e.message + ' (đã chép model vào thư mục model/ chưa? thử ?mock để chạy giả lập)');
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
