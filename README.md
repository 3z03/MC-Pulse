# MC Pulse — Kiểm tra Server Minecraft & Discord Webhook

Trang web cho phép bất kỳ ai nhập địa chỉ IP / tên miền máy chủ Minecraft (**Java Edition** hoặc **Bedrock Edition**) để kiểm tra:

- **Trạng thái hoạt động:** Online / Offline, địa chỉ kết nối, độ trễ API, MOTD giữ nguyên màu sắc Minecraft.
- **Phiên bản:** Tên phiên bản, Protocol ID, phần mềm máy chủ.
- **Người chơi đang online:** Số lượng người chơi hiện tại / tối đa, danh sách tên người chơi (kèm đầu skin Minecraft và bộ lọc tìm kiếm).
- **Tích hợp Discord Webhook:**
  - Nhập trực tiếp Discord Webhook URL, tùy chỉnh tên Bot và tin nhắn kèm theo.
  - **Chế độ chỉnh sửa tin nhắn cũ:** Tự động lưu Message ID theo từng server để dùng `PATCH` cập nhật lại đúng tin nhắn trạng thái trên Discord thay vì gửi tin nhắn mới gây spam (tự tạo tin mới nếu tin cũ đã bị xóa).
  - Xem trước giao diện Embed Discord ngay trên web trước khi gửi.
  - Hỗ trợ gửi/cập nhật ngay lập tức, gửi tin nhắn kiểm tra kết nối, và **tự động theo dõi định kỳ** (cập nhật mỗi lần kiểm tra hoặc chỉ khi đổi trạng thái Online ↔ Offline).
  - Chia sẻ liên kết kiểm tra nhanh qua tham số URL (`?ip=mc.hypixel.net&edition=java`).

## Cách sử dụng

1. Mở trực tiếp file `index.html` bằng trình duyệt (Chrome, Edge, Firefox...) hoặc chạy qua Live Server / web server bất kỳ.
2. Để chia sẻ cho mọi người dùng công khai: tải toàn bộ thư mục này lên **GitHub Pages**, **Cloudflare Pages**, **Vercel** hoặc **Netlify** (đây là web tĩnh 100%, không cần backend).

## Cách lấy Discord Webhook URL

1. Mở kênh Discord bạn muốn nhận thông báo.
2. Nhấn biểu tượng bánh răng **Chỉnh sửa kênh (Edit Channel)** → **Tích hợp (Integrations)** → **Webhooks**.
3. Chọn **Webhook mới (New Webhook)** → **Sao chép URL Webhook (Copy Webhook URL)** và dán vào mục **Discord Webhook** trên trang web.
