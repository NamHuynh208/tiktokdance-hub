# Nhẹ Buông Conan — Tập nhảy cùng AI

**Demo:** https://namhuynh208.github.io/tiktokdance-hub/ (cần webcam)

Dùng MediaPipe Pose Landmarker và một mạng nơ-ron nhỏ tự train để chấm động tác nhảy ngay trên trình duyệt. Bảng xếp hạng lưu ở Supabase.

Web tĩnh (HTML/JS, không cần build) gồm 3 phần:

1. **Tập nhảy**: xem từng động tác theo thứ tự. AI phải thấy bạn **đi từ động tác trước sang động tác này** (đầu và cuối của chuyển động) trong thời gian cho phép thì mới qua bước.
2. **Check động tác**: nhảy theo nhạc. Động tác nào bị miss, hoặc bạn rơi vào lớp "Khác" quá lâu, thì báo sai ở động tác đó và dừng.
3. **Dance challenge**: nhảy hết bài để tính điểm, lưu bảng xếp hạng lên Supabase.

```
index.html          giao diện
css/style.css
js/config.js        ← CHỈ CẦN SỬA FILE NÀY (tên lớp, mốc thời gian, Supabase)
js/engine.js        logic nhận diện (có test: node tests/engine.test.js)
js/pose.js          camera + MediaPipe Pose Landmarker + bộ phân loại tư thế (+ chế độ giả lập ?mock)
js/app.js           3 phần của web
model/pose_mlp.json bộ phân loại tư thế (train từ ảnh của nhóm, xem Bước 3)
assets/             ← tutorial.mp4 (video mẫu) + music.mp3 (nhạc)
supabase.sql        tạo bảng xếp hạng
```

---

## Bước 1 — Làm phần Teachable Machine (độc lập, đây là phần được chấm chính)

1. Vào https://teachablemachine.withgoogle.com → **Get Started** → **Pose Project**.
2. Chọn **4–6 tư thế chốt** khác nhau rõ rệt trong bài (vd: che trán, giơ 2 tay, chỉ ngang, chống hông). Mỗi tư thế là 1 lớp.
3. Thêm 2 lớp bắt buộc:
   - `Dung yen`: đứng thẳng, tay buông. Đây là tư thế bắt đầu trước động tác 1.
   - `Khac`: đi lại, gãi đầu, nhảy lung tung, động tác chuyển tiếp giữa các pose, người khác đi ngang… Lớp này giúp xử lý "vật lạ".
4. Đặt tên lớp **không dấu** và ghi lại chính xác (phân biệt hoa thường và khoảng trắng).
5. Thu **≥ 50 mẫu mỗi lớp, ≥ 3 người** (mỗi người một dáng). Đổi chỗ đứng, khoảng cách, góc máy. Cả nhóm phải thống nhất **tay trái/phải** (video mẫu bị lật gương).
6. **Train Model** → thử ở khung Preview → **Save project to Drive**.
7. Soạn bộ thử ≥ 25 lần (bình thường / điều kiện khác / vật lạ), ghi vào Google Sheets, làm 3 phiên bản như đề yêu cầu.

> Không lấy khung hình từ video TikTok làm dữ liệu train. Đề yêu cầu nhóm tự thu.

## Bước 2 — Chạy thử web khi CHƯA có model (giả lập)

Webcam chỉ chạy trên `localhost` hoặc HTTPS, nên không mở file trực tiếp mà chạy server:

```powershell
python -m http.server 8000
```

Mở http://localhost:8000/?mock → bấm **Bật camera** → dùng **phím số** để giả lập tư thế (danh sách hiện trên khung camera). Cách này giúp thử cả 3 phần trước khi train xong.

## Bước 3 — Model trên web

Phần chấm chính vẫn là project Teachable Machine (Bước 1). Riêng web dùng cách nhận tư thế khác, chính xác hơn:

1. **MediaPipe Pose Landmarker** (Google, tải qua CDN) tìm 33 điểm trên người trong từng khung hình.
2. Lấy mũi, 2 vai, 2 khuỷu, 2 cổ tay, tính **so với giữa hai vai và chia cho độ rộng vai**. Nhờ vậy đứng cao/thấp, lệch trái/phải, xa/gần camera đều ra cùng một kết quả (model Teachable Machine thì phải học riêng từng chỗ đứng).
3. Một mạng nhỏ (14 → 64 → 8) trong `model/pose_mlp.json` đoán lớp. Mạng này train từ chính ảnh nhóm tự thu (cùng 8 lớp với Teachable Machine), cộng thêm ảnh lật gương có đổi nhãn trái ↔ phải.

Mở http://localhost:8000 (không có `?mock`). Nếu tên lớp trong `config.js` không khớp với model, web sẽ báo dòng vàng dưới camera.

## Bước 4 — Sửa `js/config.js`

- `NEUTRAL`, `OTHER`, `steps[].label`: đúng tên lớp trong model (`classes` trong `model/pose_mlp.json`).
- `steps[].name`: tên hiển thị tiếng Việt.
- **Phần 1**: chép video mẫu vào `assets/tutorial.mp4` (nên để nhóm tự quay). `steps[].video = [giây bắt đầu, giây kết thúc]` của đoạn mẫu từng động tác.
- **Phần 2, 3**: chép nhạc vào `assets/music.mp3`. Mở http://localhost:8000/?mark, tab **2. Check động tác** → **Phát nhạc** → đến lúc mỗi động tác thì bấm **Space**. Chép các số `t` hiện ra vào `steps[].t`.
- Chỉnh độ khó: `threshold`, `holdMs`, `transitionMs`, `windowBefore/After`, `otherMaxMs`.

## Bước 5 — Supabase (bảng xếp hạng)

1. Tạo project tại https://supabase.com (gói Free).
2. **SQL Editor** → dán nội dung `supabase.sql` → **Run**.
3. **Project Settings → API**: chép **Project URL** và khoá **anon / publishable** vào `supabase.url`, `supabase.anonKey` trong `config.js`.
   - Khoá này được phép để public. **Tuyệt đối không** dán khoá `service_role` / `secret`.
4. Vào tab **3. Challenge**, nhảy thử, bấm **Lưu điểm** → kiểm tra ở **Table Editor → scores**.

## Bước 6 — Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub (Public), vd `nhe-buong-conan`.
2. Đẩy code lên:
   ```powershell
   git init
   ```
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Web tập nhảy Nhẹ Buông Conan"
   ```
   ```powershell
   git branch -M main
   ```
   ```powershell
   git remote add origin https://github.com/<tên-bạn>/nhe-buong-conan.git
   ```
   ```powershell
   git push -u origin main
   ```
3. Trên GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**.
4. Sau khoảng 1 phút, web chạy ở `https://<tên-bạn>.github.io/nhe-buong-conan/`. Ghi link này vào `links.txt` khi nộp bài.

> Repo public nghĩa là ai cũng tải được nhạc và video trong `assets/`. Nên dùng video nhóm tự quay và chỉ một đoạn nhạc ngắn.
