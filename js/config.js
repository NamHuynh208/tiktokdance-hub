// ====== CHỈ CẦN SỬA FILE NÀY khi có model, nhạc, video ======
const CONFIG = {
  // Thư mục chứa model.json, metadata.json, weights.bin (export từ Teachable Machine)
  modelURL: 'model/',

  // Tên lớp trong Teachable Machine (gõ y hệt, nên viết không dấu)
  NEUTRAL: 'Dung yen',  // tư thế bắt đầu, trước động tác 1
  OTHER: 'Khac',        // lớp "động tác khác / vật lạ"

  threshold: 0.75,      // xác suất tối thiểu để tính là đang ở tư thế
  holdMs: 250,          // phải giữ tư thế bao lâu (ms) mới tính

  // --- Phần 1: Tập nhảy ---
  tutorialVideo: 'assets/tutorial.mp4',
  transitionMs: 2500,   // từ động tác trước sang động tác này phải xong trong bao lâu (ms)

  // --- Phần 2 & 3: Check động tác / Challenge ---
  music: 'assets/music.mp3',
  windowBefore: 0.6,    // giây: được vào tư thế sớm hơn thời điểm t bao nhiêu
  windowAfter: 0.8,     // giây: được trễ hơn thời điểm t bao nhiêu
  otherMaxMs: 1500,     // rơi vào lớp OTHER lâu hơn mức này (ms) thì báo sai

  // Các động tác theo thứ tự trong bài.
  //   label: tên lớp trong Teachable Machine
  //   name:  tên hiển thị
  //   video: [giây bắt đầu, giây kết thúc] đoạn mẫu trong tutorialVideo (phần 1)
  //   t:     giây trong file nhạc lúc phải ở tư thế này (phần 2, 3) — đo bằng trang ?mark
  steps: [
    { label: 'Che tran',  name: 'Che trán kiểu Conan', video: [0.0, 2.5], t: 3.0 },
    { label: 'Gio 2 tay', name: 'Giơ cao hai tay',     video: [2.5, 5.0], t: 5.5 },
    { label: 'Chi ngang', name: 'Chỉ tay sang ngang',  video: [5.0, 7.5], t: 8.0 },
    { label: 'Chong hong', name: 'Chống hông',         video: [7.5, 10],  t: 10.5 },
  ],

  // Supabase (phần 3). Để trống thì bảng xếp hạng tắt.
  supabase: {
    url: 'https://uifasfbjxwlcreowebgv.supabase.co',
    anonKey: 'sb_publishable_SnIaCLKB27BvytwDnamIKQ_lqtnP8o7', // khoá publishable (được phép public, KHÔNG dùng secret/service_role)
  },
};
