# https://msc.sotarcloud.xyz/
<hr>
# MC Pulse — Kiểm tra Server Minecraft & Discord Webhook

Trang web cho phép bất kỳ ai nhập địa chỉ IP / tên miền máy chủ Minecraft (**Java Edition** hoặc **Bedrock Edition**) để kiểm tra:

- **Trạng thái hoạt động:** Online / Offline, địa chỉ kết nối, độ trễ API, MOTD giữ nguyên màu sắc Minecraft.
- **Phiên bản:** Tên phiên bản, Protocol ID, phần mềm máy chủ.
- **Người chơi đang online:** Số lượng người chơi hiện tại / tối đa, danh sách tên người chơi (kèm đầu skin Minecraft và bộ lọc tìm kiếm).
- **Tích hợp Discord Webhook:**
  - Nhập trực tiếp Discord Webhook URL, tùy chỉnh tên Bot và tin nhắn kèm theo.
  - **Chế độ chỉnh sửa tin nhắn cũ:** Tự động lưu Message ID theo từng server để dùng `PATCH` cập nhật lại đúng tin nhắn trạng thái trên Discord thay vì gửi tin nhắn mới gây spam (tự tạo tin mới nếu tin cũ đã bị xóa).
  - **Quản lý server theo từng Webhook:** Khi dán link Webhook, trang web tự động liệt kê các server mà Webhook đó đang theo dõi để bạn xem trạng thái, thời gian kiểm tra gần nhất, đếm ngược tới lần kiểm tra tiếp theo, cập nhật ngay hoặc xóa khỏi danh sách.
  - Xem trước giao diện Embed Discord ngay trên web trước khi gửi (hiển thị kèm thời gian kiểm tra và đếm ngược động trên Discord).
  - Hỗ trợ gửi/cập nhật ngay lập tức, gửi tin nhắn kiểm tra kết nối, và **tự động theo dõi định kỳ** (cập nhật mỗi lần kiểm tra hoặc chỉ khi đổi trạng thái Online ↔ Offline).
  - Chia sẻ liên kết kiểm tra nhanh qua tham số URL (`?ip=mc.hypixel.net&edition=java`).

## Hai chế độ chạy

### 1. Chế độ Web tĩnh (GitHub Pages / Cloudflare Pages / Vercel)
- Tải `index.html`, `styles.css`, `app.js` lên GitHub Pages là chạy ngay, không cần cài đặt thêm.
- Dữ liệu Webhook và danh sách server theo dõi được lưu trong `localStorage` của trình duyệt đang mở, và chế độ tự động theo dõi chạy khi tab trình duyệt còn mở.

### 2. Chế độ Host riêng 24/7 (`server.js` — Node.js >= 18, không cần `npm install`)
- Chạy `node server.js` (hoặc `npm start`) trên VPS / host Node.js của bạn (có thể cấu hình biến môi trường `PORT`, mặc định `3000`).
- Giao diện tự động nhận diện backend 24/7 qua `/api/health`:
  - Kiểm tra định kỳ và chỉnh sửa tin nhắn Discord **24/7 ngay cả khi bạn đóng trình duyệt hoặc tắt máy**.
  - Lưu danh sách server theo dõi tập trung trong `data/monitors.json` (đã thêm `data/` vào `.gitignore` để tránh lộ Webhook URL khi push code), nên mở trên bất kỳ thiết bị nào và dán lại link Webhook đều thấy và quản lý/xóa được đúng danh sách server đó.

## Cách lấy Discord Webhook URL

1. Mở kênh Discord bạn muốn nhận thông báo.
2. Nhấn biểu tượng bánh răng **Chỉnh sửa kênh (Edit Channel)** → **Tích hợp (Integrations)** → **Webhooks**.
3. Chọn **Webhook mới (New Webhook)** → **Sao chép URL Webhook (Copy Webhook URL)** và dán vào mục **Discord Webhook** trên trang web.
