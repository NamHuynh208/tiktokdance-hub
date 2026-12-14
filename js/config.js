// ====== CHỈ CẦN SỬA FILE NÀY khi có model, nhạc, video ======
const CONFIG = {
  // Thư mục chứa pose_mlp.json: bộ phân loại tư thế chạy trên điểm khớp MediaPipe (train từ ảnh của nhóm)
  modelURL: 'model/',

  // Tên lớp trong model (gõ y hệt, viết không dấu)
  NEUTRAL: 'Khac',      // tư thế bắt đầu, trước động tác 1: model không có lớp đứng yên, đứng thả tay được tính là 'Khac'
  NEUTRAL_NAME: 'Khác', // tên hiển thị của lớp Khac (cũng là tư thế bắt đầu: đứng thả tay)
  OTHER: 'Khac',        // lớp "động tác khác / vật lạ"

  threshold: 0.6,       // xác suất tối thiểu để tính là đang ở tư thế; 0.75 làm rớt lần giơ tay phải lên cao (model phân vân trái/phải ~50–60%)
  holdMs: 150,          // phải giữ tư thế bao lâu (ms) mới tính; nhạc tốc độ thật có tư thế chỉ giữ ~0.2 s

  // --- Phần 1: Tập nhảy ---
  tutorialVideo: 'assets/tutorial.mp4',
  transitionMs: 2500,   // từ động tác trước sang động tác này phải xong trong bao lâu (ms)

  // --- Phần 2 & 3: Check động tác / Challenge ---
  music: 'assets/music.mp3',
  windowBefore: 1.0,    // giây: được làm sớm hơn t bao nhiêu; lớn hơn khoảng cách giữa các động tác (~0.45 s) nên xong động tác trước là làm động tác sau được ngay
  windowAfter: 0.6,     // giây: được trễ hơn t bao nhiêu (gồm cả độ trễ holdMs + model)
  otherMaxMs: 4000,     // rơi vào lớp OTHER lâu hơn mức này (ms) thì báo sai; dạo đầu ~2.8 s đứng thả tay

  // Các động tác theo thứ tự trong bài.
  //   label: tên lớp trong model
  //   name:  tên hiển thị
  //   video: [giây bắt đầu, giây kết thúc] đoạn mẫu trong tutorialVideo (phần 1)
  //   t:     giây trong file nhạc lúc phải ở tư thế này (phần 2, 3) — đo bằng trang ?mark
  // Thứ tự + số lần lặp lấy từ video mẫu (tutorialVideo, đã chậm 0.7x). Trái/phải tính theo người tập
  // (soi gương): người mẫu đưa tay bên TRÁI màn hình = tay trái của người tập. Động tác nào cũng trái trước.
  // 20 bước = các tư thế model MediaPipe giữ ≥ 0.15 s trên video mẫu (6.7–9.3 s: nhích vai / vuông góc trái xen nhau).
  // music = MV "Nhẹ Buông" (Hằng ssi, YouTube NbKCJtFkQ4s) cắt từ giây 58.73, tốc độ thật. Video mẫu = MV chậm 0.7x
  // bắt đầu ở giây 60.65 của MV, nên t (giây trong music) = 1.92 + 0.7 × giây trong video mẫu.
  steps: [
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [1.0, 1.9],    t: 2.93 },
    { label: 'Nhich vai phai',    name: 'Nhích vai phải',           video: [1.6, 2.4],    t: 3.39 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [2.2, 3.0],    t: 3.84 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái (lần 2)',   video: [2.9, 3.7],    t: 4.26 },
    { label: 'Cheo tay trai',     name: 'Đưa chéo tay trái',        video: [4.6, 5.8],    t: 5.70 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [6.4, 7.2],    t: 6.72 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [7.0, 7.9],    t: 7.07 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [7.8, 8.6],    t: 7.67 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [8.4, 9.3],    t: 8.07 },
    { label: 'Tay len cao trai',  name: 'Đưa tay trái lên cao',     video: [8.8, 9.8],    t: 8.54 },
    { label: 'Tay len cao phai',  name: 'Đưa tay phải lên cao',     video: [9.6, 10.4],   t: 8.99 },
    { label: 'Tay len cao trai',  name: 'Đưa tay trái lên cao',     video: [10.3, 11.2],  t: 9.51 },
    { label: 'Tay len cao phai',  name: 'Đưa tay phải lên cao',     video: [11.0, 11.9],  t: 9.97 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [11.9, 12.7],  t: 10.56 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [12.5, 13.3],  t: 11.02 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [13.1, 13.9],  t: 11.44 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [13.8, 14.6],  t: 11.89 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [14.5, 15.3],  t: 12.46 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [15.2, 16.0],  t: 12.91 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [15.9, 17.2],  t: 13.54 },
  ],

  // Supabase (phần 3). Để trống thì bảng xếp hạng tắt.
  supabase: {
    url: 'https://uifasfbjxwlcreowebgv.supabase.co',
    anonKey: 'sb_publishable_SnIaCLKB27BvytwDnamIKQ_lqtnP8o7', // khoá publishable (được phép public, KHÔNG dùng secret/service_role)
  },
};
