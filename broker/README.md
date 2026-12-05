# GDS OAuth Broker (Cloudflare Worker — Option A2)

Worker phi trạng thái (stateless) giúp `gds` chạy xác thực OAuth 2.0 cho nhiều người dùng mà **không phải tự tạo Google Cloud Project** và **không lộ `GOOGLE_CLIENT_SECRET`** trong CLI/Git.

Worker **không lưu trữ** `refresh_token`, `access_token`, `code`, `code_verifier` hay dữ liệu tài khoản Google nào; mọi token chỉ lưu cục bộ trên máy người dùng (`~/.config/gds/store.json`).

## Các endpoint

- `GET /health` → `{ "ok": true }`
- `GET /oauth/config` → `{ "clientId": "...", "scope": "https://www.googleapis.com/auth/drive.file" }`
- `POST /oauth/exchange` → Đổi `{ code, codeVerifier, redirectUri }` (chỉ chấp nhận `http://127.0.0.1:<port>/oauth2callback`) sang `{ accessToken, refreshToken, expiresIn }`
- `POST /oauth/refresh` → Đổi `{ refreshToken }` sang `{ accessToken, expiresIn }`

## Hướng dẫn thiết lập & deploy (1 lần cho maintainer)

### 1. Tạo 1 Google OAuth Desktop Client duy nhất
1. Tạo 1 Project trên [Google Cloud Console](https://console.cloud.google.com/) và bật **Google Drive API**.
2. Vào **Google Auth Platform / OAuth consent screen**:
   - Chọn User Type **External**, điền tên app, email hỗ trợ, homepage/privacy policy (có thể dùng GitHub Pages).
   - Ở **Scopes**, chỉ thêm `https://www.googleapis.com/auth/drive.file` (**Non-sensitive scope**).
   - Ở **Audience**, chuyển trạng thái sang **Publish App (`In Production`)** để `refresh_token` không hết hạn sau 7 ngày.
3. Tạo **OAuth Client** loại **Desktop app**, lấy `client_id` và `client_secret`.

### 2. Cấu hình & deploy Cloudflare Worker
```bash
cd broker
```

1. Mở `broker/wrangler.jsonc` và điền `GOOGLE_CLIENT_ID` vào mục `vars`.
   - Tuyệt đối **không** ghi `GOOGLE_CLIENT_SECRET` vào `wrangler.jsonc`.
2. Lưu `GOOGLE_CLIENT_SECRET` bằng Wrangler secret:
   ```bash
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   ```
3. (Khuyên dùng) Đồng bộ type binding và deploy Worker:
   ```bash
   npx wrangler types
   npx wrangler deploy
   ```
4. Kiểm tra healthcheck:
   ```bash
   curl https://<your-worker>.workers.dev/health
   ```

### 3. Kết nối CLI với Broker
- **Cho người dùng cuối:**
  ```bash
  gds init --broker https://<your-worker>.workers.dev
  gds add personal
  ```
  Hoặc đặt biến môi trường `GDS_BROKER_URL=https://<your-worker>.workers.dev`.
- **Khi phát hành bản public:** Maintainer có thể gán URL Worker vào `DEFAULT_BROKER_URL` trong `src/google/oauth.ts` để người dùng chạy thẳng `gds add` mà không cần `gds init`.

### 4. Gửi Google OAuth App Verification (miễn phí, không cần CASA)
Vì app chỉ yêu cầu scope `https://www.googleapis.com/auth/drive.file` (Non-sensitive scope), Google **không yêu cầu kiểm duyệt bảo mật CASA**. Sau khi chuẩn bị trang giới thiệu + Privacy Policy và quay video ngắn luồng `gds add`, bạn nộp xác minh trong Google Cloud Console để người dùng không gặp cảnh báo *"Google hasn't verified this app"*.
