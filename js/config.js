// ====== CHỈ CẦN SỬA FILE NÀY khi có model, nhạc, video ======
const CONFIG = {
  // Thư mục chứa model.json, metadata.json, weights.bin (export từ Teachable Machine)
  modelURL: 'model/',

  // Tên lớp trong Teachable Machine (gõ y hệt, nên viết không dấu)
  NEUTRAL: 'Khac',      // tư thế bắt đầu, trước động tác 1: model không có lớp đứng yên, đứng thả tay được tính là 'Khac'
  NEUTRAL_NAME: 'Đứng thả tay', // tên hiển thị của tư thế bắt đầu
  OTHER: 'Khac',        // lớp "động tác khác / vật lạ"

  threshold: 0.75,      // xác suất tối thiểu để tính là đang ở tư thế
  holdMs: 250,          // phải giữ tư thế bao lâu (ms) mới tính

  // --- Phần 1: Tập nhảy ---
  tutorialVideo: 'assets/tutorial.mp4',
  transitionMs: 2500,   // từ động tác trước sang động tác này phải xong trong bao lâu (ms)

  // --- Phần 2 & 3: Check động tác / Challenge ---
  music: 'assets/music.mp3',
  windowBefore: 0.3,    // giây: được vào tư thế sớm hơn thời điểm t bao nhiêu (các động tác chỉ cách nhau ~0.65 s)
  windowAfter: 0.5,     // giây: được trễ hơn thời điểm t bao nhiêu
  otherMaxMs: 4000,     // rơi vào lớp OTHER lâu hơn mức này (ms) thì báo sai; bài có đoạn 3.7 s (5.6–9.2 s) toàn động tác ngoài 7 lớp

  // Các động tác theo thứ tự trong bài.
  //   label: tên lớp trong Teachable Machine
  //   name:  tên hiển thị
  //   video: [giây bắt đầu, giây kết thúc] đoạn mẫu trong tutorialVideo (phần 1)
  //   t:     giây trong file nhạc lúc phải ở tư thế này (phần 2, 3) — đo bằng trang ?mark
  // Thứ tự + số lần lặp lấy từ video mẫu (tutorialVideo, đã chậm 0.7x). Trái/phải tính theo người tập
  // (soi gương): người mẫu đưa tay bên TRÁI màn hình = tay trái của người tập. Động tác nào cũng trái trước.
  // t tính theo thời gian của video mẫu: music phải là tiếng của chính video đó (hoặc đo lại bằng ?mark).
  steps: [
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [1.0, 1.9],    t: 1.45 },
    { label: 'Nhich vai phai',    name: 'Nhích vai phải',           video: [1.6, 2.4],    t: 2.1 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái',           video: [2.2, 3.0],    t: 2.75 },
    { label: 'Nhich vai trai',    name: 'Nhích vai trái (lần 2)',   video: [2.9, 3.7],    t: 3.35 },
    { label: 'Cheo tay trai',     name: 'Đưa chéo tay trái',        video: [4.6, 5.8],    t: 5.4 },
    { label: 'Tay len cao trai',  name: 'Đưa tay trái lên cao',     video: [8.8, 9.8],    t: 9.45 },
    { label: 'Tay len cao phai',  name: 'Đưa tay phải lên cao',     video: [9.6, 10.4],   t: 10.1 },
    { label: 'Tay len cao trai',  name: 'Đưa tay trái lên cao',     video: [10.3, 11.2],  t: 10.85 },
    { label: 'Tay len cao phai',  name: 'Đưa tay phải lên cao',     video: [11.0, 11.9],  t: 11.5 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [11.9, 12.7],  t: 12.35 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [12.5, 13.3],  t: 13.0 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [13.1, 13.9],  t: 13.6 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [13.8, 14.6],  t: 14.25 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [14.5, 15.3],  t: 15.05 },
    { label: 'Vuong goc phai',    name: 'Tay phải vuông góc',       video: [15.2, 16.0],  t: 15.7 },
    { label: 'Vuong goc trai',    name: 'Tay trái vuông góc',       video: [15.9, 17.2],  t: 16.6 },
  ],

  // Supabase (phần 3). Để trống thì bảng xếp hạng tắt.
  supabase: {
    url: 'https://uifasfbjxwlcreowebgv.supabase.co',
    anonKey: 'sb_publishable_SnIaCLKB27BvytwDnamIKQ_lqtnP8o7', // khoá publishable (được phép public, KHÔNG dùng secret/service_role)
  },
};
