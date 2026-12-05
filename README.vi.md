# Google Drive Storage Checking CLI (`gds`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)

[English](README.md)

Công cụ CLI nhẹ chạy trên terminal giúp kiểm tra nhanh dung lượng đã dùng, dung lượng còn trống và trạng thái gói tài khoản (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) cho nhiều tài khoản Google cùng lúc mà **không cần đăng nhập lại từng tài khoản**.

## Tính năng chính

- **Kiểm tra đa tài khoản song song:** Chỉ mất ~1 giây để kiểm tra nhiều tài khoản bằng `Promise.allSettled`.
- **Tuân thủ 100% chính sách Google:**
  - Chỉ gọi Google Drive API v3 chính thức (`GET /drive/v3/about?fields=user,storageQuota`).
  - Xác thực **OAuth 2.0 Desktop Loopback (`127.0.0.1`) + PKCE (S256)**.
  - Chỉ xin đúng 1 quyền tối thiểu `https://www.googleapis.com/auth/drive.file` (**Non-sensitive scope**): ứng dụng **không thể đọc, liệt kê hay truy cập bất kỳ file cá nhân nào** trong Google Drive của bạn.
  - Không scrape web, không trích xuất cookie trình duyệt, không lưu mật khẩu.
- **Nhận diện gói & cảnh báo tụt gói (`Downgrade Detection`):**
  - Tự động suy luận gói từ `storageQuota.limit` (`15 GB`, `100 GB`, `200 GB`, `400 GB`, `2 TB`, `5 TB`, `10 TB`, `20 TB`, `30 TB`, `Unlimited`).
  - Cho phép gắn nhãn thủ công (`--plan`, `--purpose`, `--expires`) và tự động phát hiện cảnh báo `⬇ was ...` nếu tài khoản bị tụt hạn mức (ví dụ hết hạn gói AI Pro rớt về 15 GB Free).
- **Xuất dữ liệu linh hoạt:** Bảng terminal có progress bar + cảnh báo `80%`/`95%`, chi tiết `Drive / Gmail+Photos / Trash` (`--details`), `--json`, `--csv`.
- **Bảo mật cục bộ:** Credentials và refresh token lưu tại `~/.config/gds/store.json` với phân quyền chỉ chủ sở hữu đọc/ghi (`0700` cho thư mục, `0600` cho file).

---

## Cài đặt

Yêu cầu **Node.js >= 20**.

```bash
git clone https://github.com/thanhdotien278/Google-Drive-Storage-checking.git
cd Google-Drive-Storage-checking
npm install
npm run build
npm link
```

Sau khi `npm link`, bạn có thể gọi lệnh `gds` ở bất kỳ thư mục nào trong terminal.

---

## Hướng dẫn thiết lập OAuth (chọn 1 trong 2 chế độ)

### Chế độ 1: Shared OAuth Broker — Khuyên dùng cho người dùng phổ thông

Người dùng **không cần tự tạo Google Cloud Project**; chỉ cần trỏ CLI tới một Cloudflare Worker OAuth Broker (xem hướng dẫn deploy cho maintainer tại [broker/README.md](broker/README.md)):

```bash
gds init --broker https://<your-worker>.workers.dev
# hoặc đặt biến môi trường GDS_BROKER_URL
```

Sau khi cấu hình `DEFAULT_BROKER_URL` trong bản phát hành hoặc chạy `gds init --broker`, người dùng chỉ cần `gds add` và bấm cho phép trên trình duyệt 1 lần duy nhất cho mỗi tài khoản.

### Chế độ 2: BYO OAuth Credentials (Tùy chọn cho người dùng nâng cao)

Nếu muốn tự quản lý quota Google Cloud Project của riêng mình (tuyệt đối không commit file credentials lên Git):

1. Truy cập [Google Cloud Console](https://console.cloud.google.com/) và tạo một Project mới (miễn phí, ví dụ `gds-storage-check`).
2. Vào **APIs & Services → Library**, tìm **Google Drive API** và nhấn **Enable**.
3. Vào **APIs & Services → OAuth consent screen** (hoặc **Google Auth Platform**):
   - Chọn User Type là **External**, điền tên app và email hỗ trợ.
   - Ở mục **Scopes**, thêm `https://www.googleapis.com/auth/drive.file` (Non-sensitive scope).
4. **Rất quan trọng — tránh hết hạn token sau 7 ngày:**
   - Trong **Audience / OAuth consent screen**, nhấn **Publish App** để chuyển trạng thái từ `Testing` sang **`In Production`**.
   - Vì chỉ dùng scope `drive.file` (non-sensitive), Google **không yêu cầu kiểm duyệt bảo mật CASA**. Khi ở trạng thái `In Production`, `refresh_token` dùng lâu dài và bạn chỉ phải đăng nhập OAuth 1 lần cho mỗi tài khoản.
   - *(Khi đăng nhập lần đầu, Google có thể hiện cảnh báo "Google hasn't verified this app"; bạn chọn **Advanced → Go to ... (unsafe)** vì đây là app do chính bạn tạo).*
5. Vào **Clients → Create Client**, chọn Application type là **Desktop app**, sau đó tải về file JSON (`client_secret_*.json`).

---

## Cách sử dụng

### 1. Khởi tạo OAuth (Broker hoặc BYO)

```bash
# Dùng OAuth Broker (không cần tự tạo Google Cloud Project)
gds init --broker https://<your-worker>.workers.dev

# Hoặc dùng BYO Client Secrets cá nhân
gds init --file ~/Downloads/client_secret_xxx.json
```

Hoặc chạy `gds init` để nhập trực tiếp theo hướng dẫn.

### 2. Thêm các tài khoản Google (chỉ đăng nhập 1 lần/tài khoản)

```bash
gds add personal --purpose "Cá nhân" --plan "AI Pro"
gds add work --purpose "Công việc" --plan "AI Plus"
gds add backup --purpose "Lưu trữ"
```

### 3. Kiểm tra nhanh toàn bộ tài khoản

```bash
gds
# hoặc
gds check
```

Các tùy chọn hữu ích:

```bash
gds check --details            # Xem thêm Drive / Gmail+Photos / Trash
gds check --sort free          # Sắp xếp theo dung lượng trống giảm dần
gds check --account personal   # Chỉ kiểm tra 1 tài khoản
gds check --json               # Xuất JSON để tích hợp script khác
gds check --csv                # Xuất CSV
```

### 4. Quản lý & gắn nhãn tài khoản

```bash
gds list
gds tag work --plan "AI Pro" --expires 2027-01-15
gds remove backup              # Thu hồi refresh token phía Google và xóa khỏi máy
```

### Biến môi trường

| Biến | Mặc định | Mô tả |
| :--- | :--- | :--- |
| `GDS_CONFIG_DIR` | `~/.config/gds` | Thư mục lưu `store.json` (quyền `0700` / `0600`). |
| `GDS_BROKER_URL` | *(trống)* | Ghi đè URL của OAuth Broker (Cloudflare Worker). |
| `NO_COLOR` | *(trống)* | Tắt màu ANSI khi xuất bảng terminal. |

---

## Lưu ý về nhận diện gói (`Free`, `AI Plus`, `AI Pro`, `AI Ultra`)

Google không cung cấp Public API chính thức trả về tên thương mại của gói Google One / Google AI. `gds` giải quyết bằng 2 lớp:

1. **Tự động suy luận** từ `storageQuota.limit` do Drive API trả về.
2. **Nhãn xác nhận thủ công** (`--plan`) kết hợp kiểm tra tụt/nâng gói tự động (`expectedLimitBytes`), giúp phân biệt chính xác các gói trùng mốc dung lượng (ví dụ Google One 2 TB vs AI Pro 2 TB) và báo ngay khi gói hết hạn rớt về 15 GB.

---

## Phát triển & Kiểm thử

```bash
npm run build
npx vitest run --reporter=verbose
```

## License

[MIT](LICENSE)
