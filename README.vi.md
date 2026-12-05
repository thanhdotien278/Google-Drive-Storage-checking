# Google Drive Storage Checking CLI (`gdc`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)

[English](README.md)

Công cụ CLI nhẹ chạy trên terminal giúp kiểm tra nhanh dung lượng đã dùng, dung lượng còn trống và trạng thái gói tài khoản (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) cho nhiều tài khoản Google cùng lúc mà **không cần đăng nhập lại từng tài khoản** và **không cần tự tạo Google Cloud Project**.

*(Lệnh CLI được đặt là `gdc` để tránh trùng với alias `gds` = `git diff --staged` trong zsh/Oh My Zsh.)*

## Tính năng chính

- **Dùng ngay không cần cấu hình (`Zero-Config`):** Kết nối sẵn tới Shared OAuth Broker phi trạng thái tại `https://gdc.3tsmart.com` — chỉ cần chạy `gdc add` và đăng nhập Google 1 lần trên trình duyệt cho mỗi tài khoản.
- **Kiểm tra đa tài khoản song song:** Chỉ mất ~1 giây để kiểm tra nhiều tài khoản bằng `Promise.allSettled`.
- **Tuân thủ 100% chính sách Google:**
  - Chỉ gọi Google Drive API v3 chính thức (`GET /drive/v3/about?fields=user,storageQuota`).
  - Xác thực **OAuth 2.0 Desktop Loopback (`127.0.0.1`) + PKCE (S256)**.
  - Chỉ xin đúng 1 quyền tối thiểu `https://www.googleapis.com/auth/drive.file` (**Non-sensitive scope**): ứng dụng **không thể đọc, liệt kê hay truy cập bất kỳ file cá nhân nào** trong Google Drive của bạn.
  - Broker chỉ chuyển tiếp trao đổi/làm mới token, không lưu trữ hay ghi log token; không scrape web, không lưu mật khẩu.
- **Nhận diện gói & cảnh báo tụt gói (`Downgrade Detection`):**
  - Tự động suy luận gói từ `storageQuota.limit` (`15 GB`, `100 GB`, `200 GB`, `400 GB`, `2 TB`, `5 TB`, `10 TB`, `20 TB`, `30 TB`, `Unlimited`).
  - Cho phép gắn nhãn thủ công (`--plan`, `--purpose`, `--expires`) và tự động phát hiện cảnh báo `⬇ was ...` nếu tài khoản bị tụt hạn mức (ví dụ hết hạn gói AI Pro rớt về 15 GB Free).
- **Xuất dữ liệu linh hoạt:** Bảng terminal có progress bar + cảnh báo `80%`/`95%`, chi tiết `Drive / Gmail+Photos / Trash` (`--details`), `--json`, `--csv`.
- **Bảo mật cục bộ:** Refresh token và cấu hình lưu cục bộ tại `~/.config/gdc/store.json` với phân quyền chỉ chủ sở hữu đọc/ghi (`0700` cho thư mục, `0600` cho file).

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

Sau khi `npm link`, bạn có thể gọi lệnh `gdc` ở bất kỳ thư mục nào trong terminal.

*(Nếu nâng cấp từ phiên bản cũ từng dùng lệnh `gds`, chạy `npm unlink -g google-drive-storage-checking && npm link` để gỡ symlink `gds` cũ. Các tài khoản đã lưu tại `~/.config/gds/store.json` vẫn được `gdc` tự động đọc tương thích ngược; khi lưu mới sẽ ghi vào `~/.config/gdc/store.json`.)*

---

## Cách sử dụng nhanh (Mặc định với Shared OAuth Broker)

Mặc định `gdc` sử dụng Shared OAuth Broker tại `https://gdc.3tsmart.com`, nên bạn **không cần** tạo Google Cloud Project hay chạy `gdc init`.

### 1. Thêm các tài khoản Google (chỉ đăng nhập 1 lần/tài khoản)

```bash
gdc add personal --purpose "Cá nhân" --plan "AI Pro"
gdc add work --purpose "Công việc" --plan "AI Plus"
gdc add backup --purpose "Lưu trữ"
```

Trình duyệt sẽ mở trang đăng nhập Google chính thức để bạn cấp quyền cho từng tài khoản. Từ các lần sau, `gdc` tự làm mới token mà không hỏi đăng nhập lại.

### 2. Kiểm tra nhanh toàn bộ tài khoản

```bash
gdc
# hoặc
gdc check
```

Các tùy chọn hữu ích:

```bash
gdc check --details            # Xem thêm Drive / Gmail+Photos / Trash
gdc check --sort free          # Sắp xếp theo dung lượng trống giảm dần
gdc check --account personal   # Chỉ kiểm tra 1 tài khoản
gdc check --json               # Xuất JSON để tích hợp script khác
gdc check --csv                # Xuất CSV
```

### 3. Quản lý & gắn nhãn tài khoản

```bash
gdc list
gdc tag work --plan "AI Pro" --expires 2027-01-15
gdc remove backup              # Thu hồi refresh token phía Google và xóa khỏi máy
```

---

## Chuyển sang máy mới (không cần `gdc add` lại)

Toàn bộ danh sách tài khoản, nhãn gói (`--plan`, `--purpose`, `--expires`) và `refreshToken` đều được lưu trong một file duy nhất là `~/.config/gdc/store.json`. `refresh_token` của Google không khóa theo thiết bị, nên bạn có 2 lựa chọn:

### Cách 1: Chép `store.json` sang máy mới (nhanh nhất khi có nhiều tài khoản)

1. Cài `gdc` trên máy mới (`git clone` → `npm install && npm run build && npm link`).
2. Chép file `~/.config/gdc/store.json` từ máy cũ sang đúng đường dẫn trên máy mới qua kênh an toàn (AirDrop, `scp`, USB hoặc Password Manager — **tuyệt đối không commit lên Git**).
3. Đặt lại quyền truy cập chỉ chủ sở hữu:
   ```bash
   mkdir -p ~/.config/gdc && chmod 700 ~/.config/gdc
   chmod 600 ~/.config/gdc/store.json
   ```
4. Chạy `gdc` để kiểm tra ngay toàn bộ tài khoản mà không cần đăng nhập lại.

> **Lưu ý nếu dùng chung 1 file `store.json` trên 2 máy:** Mặc định `gdc remove <alias>` sẽ thu hồi token phía Google khiến máy còn lại cũng mất quyền. Nếu chỉ muốn gỡ tài khoản khỏi một máy, hãy dùng `gdc remove <alias> --no-revoke`.

### Cách 2: Đăng nhập mới trên máy mới

Nếu chỉ có ít tài khoản hoặc muốn mỗi máy dùng một `refresh_token` độc lập, cài `gdc` trên máy mới rồi chạy thẳng `gdc add <alias>`.

---

## Tùy chọn nâng cao: Custom Broker hoặc BYO OAuth Credentials

Mặc định không cần làm bước này. Chỉ dùng khi bạn muốn tự deploy OAuth Broker riêng hoặc tự quản lý Google Cloud Project quota của chính mình.

### Tùy chọn A: Tự host Cloudflare Worker OAuth Broker riêng

Xem hướng dẫn deploy tại [broker/README.md](broker/README.md), sau đó trỏ CLI tới Worker của bạn:

```bash
gdc init --broker https://<your-worker>.workers.dev
# hoặc đặt biến môi trường GDC_BROKER_URL
```

### Tùy chọn B: BYO OAuth Credentials (Google Cloud cá nhân)

Tuyệt đối **không commit** file credentials lên Git:

1. Truy cập [Google Cloud Console](https://console.cloud.google.com/) và tạo một Project mới (miễn phí, ví dụ `gdc-storage-check`).
2. Vào **APIs & Services → Library**, tìm **Google Drive API** và nhấn **Enable**.
3. Vào **APIs & Services → OAuth consent screen** (hoặc **Google Auth Platform**):
   - Chọn User Type là **External**, điền tên app và email hỗ trợ.
   - Ở mục **Scopes**, thêm `https://www.googleapis.com/auth/drive.file` (Non-sensitive scope).
4. **Tránh hết hạn token sau 7 ngày:**
   - Trong **Audience / OAuth consent screen**, nhấn **Publish App** để chuyển trạng thái từ `Testing` sang **`In Production`**.
   - Vì chỉ dùng scope `drive.file` (non-sensitive), Google **không yêu cầu kiểm duyệt bảo mật CASA**.
5. Vào **Clients → Create Client**, chọn Application type là **Desktop app**, tải về file JSON (`client_secret_*.json`) rồi nạp vào CLI:

```bash
gdc init --file ~/Downloads/client_secret_xxx.json
# hoặc chạy `gdc init` để nhập tay Client ID / Client Secret
```

---

## Biến môi trường

| Biến | Mặc định | Mô tả |
| :--- | :--- | :--- |
| `GDC_CONFIG_DIR` | `~/.config/gdc` | Thư mục lưu `store.json` (quyền `0700` / `0600`; hỗ trợ đọc fallback từ `GDS_CONFIG_DIR` / `~/.config/gds`). |
| `GDC_BROKER_URL` | `https://gdc.3tsmart.com` | Ghi đè URL của OAuth Broker (Cloudflare Worker; vẫn hỗ trợ `GDS_BROKER_URL`). |
| `NO_COLOR` | *(trống)* | Tắt màu ANSI khi xuất bảng terminal. |

---

## Lưu ý về nhận diện gói (`Free`, `AI Plus`, `AI Pro`, `AI Ultra`)

Google không cung cấp Public API chính thức trả về tên thương mại của gói Google One / Google AI. `gdc` giải quyết bằng 2 lớp:

1. **Tự động suy luận** từ `storageQuota.limit` do Drive API trả về.
2. **Nhãn xác nhận thủ công** (`--plan`) kết hợp kiểm tra tụt/nâng gói tự động (`expectedLimitBytes`), giúp phân biệt chính xác các gói trùng mốc dung lượng (ví dụ Google One 2 TB vs AI Pro 2 TB) và báo ngay khi gói hết hạn rớt về 15 GB.

---

## Câu hỏi thường gặp (FAQ)

### Nếu bị lộ file `~/.config/gdc/store.json` thì sẽ bị sao?

Mức độ ảnh hưởng nhẹ hơn nhiều so với lộ mật khẩu hay cookie phiên đăng nhập, nhưng vẫn cần thu hồi token ngay lập tức. Xem bản web song ngữ tại [gdc.3tsmart.com/faq#vi](https://gdc.3tsmart.com/faq#vi).

1. **Kẻ xấu KHÔNG làm được gì (nhờ scope tối thiểu `drive.file`):**
   - Không đăng nhập được vào tài khoản Google, không đổi được mật khẩu hay 2FA.
   - Không đọc, liệt kê, tải về, sửa hay xóa bất kỳ file cá nhân nào đã có sẵn trên Google Drive.
   - Không truy cập được Gmail, Google Photos, Calendar, Contacts hay thanh toán.
2. **Kẻ xấu LÀM ĐƯỢC gì với `store.json`:**
   - Đọc danh sách `email`, `alias`, ghi chú `purpose`, gói `manualPlan` và ngày hết hạn `expiresAt` lưu trong file.
   - Xem dung lượng Drive của các tài khoản đó.
   - Upload file rác làm đầy bộ nhớ Drive (vì scope `drive.file` cho phép tạo file mới và sửa/xóa các file do chính ứng dụng tạo).
   - *(Nếu dùng chế độ BYO)* Lấy được `clientId` / `clientSecret` của Google Cloud Project cá nhân để dùng ké quota API.
3. **Cách xử lý ngay lập tức:**
   - Chạy `gdc remove <alias>` cho từng tài khoản (gọi API thu hồi token phía Google), **hoặc** vào [Google Account Permissions](https://myaccount.google.com/permissions) → chọn **GDC Storage Check** → thu hồi quyền truy cập.
   - *(Nếu dùng BYO)* Xóa OAuth Client cũ trong Google Cloud Console và tạo cặp mới.
   - Sau khi thu hồi xong, chạy lại `gdc add <alias>` để cấp bộ token mới hoàn toàn sạch.

---

## Phát triển & Kiểm thử

```bash
npm run build
npx vitest run --reporter=verbose
```

## License

[MIT](LICENSE)
