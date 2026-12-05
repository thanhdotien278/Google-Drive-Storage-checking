# GDC Storage Check (`gdc`)

[![CI](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml/badge.svg)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/thanhdotien278/Google-Drive-Storage-checking)](https://github.com/thanhdotien278/Google-Drive-Storage-checking/releases)
[![Website](https://img.shields.io/badge/Website-gdc.3tsmart.com-0071e3)](https://gdc.3tsmart.com)

[English](README.md) · [Trang chủ](https://gdc.3tsmart.com) · [FAQ (EN/VI)](https://gdc.3tsmart.com/faq#vi) · [Privacy Policy](https://gdc.3tsmart.com/privacy)

Công cụ CLI mã nguồn mở giúp kiểm tra song song dung lượng đã dùng, dung lượng còn trống và trạng thái gói tài khoản (`Free`, `Google One`, `AI Plus`, `AI Pro`, `AI Ultra`, `Workspace/Unlimited`) trên nhiều tài khoản Google ngay từ terminal — chỉ đăng nhập 1 lần cho mỗi tài khoản và không cần tự tạo Google Cloud Project.

```text
~ % gdc
Alias     Email                   Purpose   Plan / Status                  Used     Free      Total      Usage
────────  ──────────────────────  ────────  ─────────────────────────────  ───────  ────────  ─────────  ────────────────────────
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)     1.42 TB  594.8 GB   2.00 TB   [███████░░░] 71.0%
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)        168.6 GB  31.4 GB   200 GB   [████████░░] 84.3% ⚠
archive   backup.vault@gmail.com  Backup    Free (15 GB) ⬇ was AI Pro      14.6 GB   410 MB    15 GB   [██████████] 97.3% ❗
studio    media@studio.org        Studio    Unlimited / Workspace          4.81 TB        -  Unlimited   Unlimited

Totals: 4/4 accounts | Used: 6.41 TB | Free: 626.6 GB+ | Capacity: 2.21 TB+Unlimited
```

*(Lệnh CLI được đặt là `gdc` để tránh trùng với alias `gds` = `git diff --staged` phổ biến trong zsh/Oh My Zsh.)*

---

## Tính năng chính

- **Kiểm tra đa tài khoản song song:** Truy vấn đồng thời tất cả tài khoản Google đã lưu bằng `Promise.allSettled`. Một tài khoản bị thu hồi quyền hoặc lỗi mạng không làm gián đoạn các tài khoản còn lại.
- **Zero-Config OAuth (Đăng nhập 1 lần):** Kết nối mặc định qua Shared OAuth Broker phi trạng thái tại [`https://gdc.3tsmart.com`](https://gdc.3tsmart.com) với chuẩn OAuth 2.0 Loopback (`127.0.0.1`) + PKCE (`S256`). Không cần tự tạo Google Cloud Project.
- **Nhận diện gói & cảnh báo tụt gói (`Downgrade Alerts`):** Tự động suy luận các mốc gói từ `15 GB` đến `30 TB` và `Unlimited`, kết hợp nhãn tùy chỉnh `--plan`, đồng thời cảnh báo `⬇ was ...` hoặc `⬆ was ...` khi dung lượng thực tế thay đổi.
- **Chi tiết theo dịch vụ & ngưỡng cảnh báo:** Thanh tiến trình phân màu tự động cảnh báo ở mức `80%` (⚠) và `95%` (❗). Thêm `--details` (`-d`) để tách riêng dung lượng **Drive**, **Gmail+Photos** và **Trash**.
- **Sắp xếp, lọc & đơn vị SI:** Sắp xếp theo `free`, `used`, `percent` hoặc `alias`; kiểm tra riêng 1 tài khoản qua `-a/--account`; chuyển hệ thập phân `1000` với `--si`; hoặc tắt màu ANSI bằng `NO_COLOR`.
- **Xuất JSON & CSV cho script:** Xuất payload `--json` có cấu trúc (đầy đủ bytes, phần trăm, cờ đổi gói) hoặc `--csv` chuẩn RFC để tích hợp cron job, shell script hay Google Sheets.
- **Gắn nhãn & danh sách offline:** Ghi chú `--purpose`, `--plan`, ngày gia hạn `--expires`; xem danh sách ngoại tuyến bằng `gdc list`; xóa và thu hồi token gọn gàng qua `gdc remove`.
- **Di chuyển máy dễ dàng, Self-Host & BYO:** Chỉ cần sao chép file `~/.config/gdc/store.json` (`0600`) khi đổi máy mà không cần đăng nhập lại, hoặc chuyển sang Cloudflare Worker tự host (`gdc init --broker`) hay OAuth Client cá nhân (`gdc init --file`).

---

## Minh họa các câu lệnh trên Terminal

### 1. Xem chi tiết Drive / Gmail+Photos / Trash (`gdc check --details`)

```text
~ % gdc check --details
Alias     Email             Plan / Status                Used      Free     Total   Usage                 Drive     Gmail+Photos  Trash
────────  ────────────────  ───────────────────────────  ────────  ───────  ──────  ────────────────────  ────────  ────────────  ───────
personal  alex@gmail.com    Google One / AI Pro (2 TB)   1.42 TB   594.8 GB 2.00 TB [███████░░░] 71.0%   1.18 TB   229.4 GB      16.2 GB
work      ops@acme.io       Google AI Plus (200 GB)      168.6 GB  31.4 GB  200 GB  [████████░░] 84.3% ⚠ 94.2 GB   68.9 GB       5.5 GB
archive   vault@gmail.com   Free (15 GB) ⬇ was AI Pro    14.6 GB   410 MB   15 GB   [██████████] 97.3% ❗11.9 GB   2.4 GB        310 MB

Totals: 3/3 accounts | Used: 1.60 TB | Free: 626.6 GB | Capacity: 2.21 TB
```

### 2. Sắp xếp, lọc 1 tài khoản và hệ thập phân SI (`--sort`, `-a`, `--si`)

```text
~ % gdc check --sort free --si
Alias     Email                   Purpose   Plan / Status                 Used      Free      Total    Usage
────────  ──────────────────────  ────────  ────────────────────────────  ────────  ────────  ───────  ──────────────────────
personal  alex.dev@gmail.com      Personal  Google One / AI Pro (2 TB)    1.56 TB   638.7 GB  2.20 TB  [███████░░░] 71.0%
work      team.ops@gmail.com      Work      Google AI Plus (200 GB)       181.0 GB  33.7 GB   215 GB   [████████░░] 84.3% ⚠
archive   backup.vault@gmail.com  Backup    Free (15 GB) ⬇ was AI Pro     15.7 GB   430 MB    16 GB    [██████████] 97.3% ❗

~ % gdc check --account work -d
Alias  Email               Purpose  Plan / Status            Used      Free     Total   Usage                 Drive    Gmail+Photos  Trash
─────  ──────────────────  ───────  ───────────────────────  ────────  ───────  ──────  ────────────────────  ───────  ────────────  ──────
work   team.ops@gmail.com  Work     Google AI Plus (200 GB)  168.6 GB  31.4 GB  200 GB  [████████░░] 84.3% ⚠  94.2 GB  68.9 GB       5.5 GB
```

### 3. Xuất dữ liệu JSON & CSV cho tự động hóa (`--json`, `--csv`)

<details>
<summary>Xem mẫu output của <code>gdc check --json</code> và <code>gdc check --csv</code></summary>

```json
{
  "checkedAt": "2026-12-05T13:45:00.000Z",
  "accounts": [
    {
      "ok": true,
      "alias": "personal",
      "email": "alex.dev@gmail.com",
      "purpose": "Personal",
      "quota": {
        "limitBytes": 2199023255552,
        "usageBytes": 1561306713292,
        "freeBytes": 637716542260,
        "usagePercent": 71.0,
        "status": "ok"
      },
      "plan": {
        "inferredPlan": "Google One / AI Pro (2 TB)",
        "change": "unchanged"
      }
    }
  ]
}
```

```csv
alias,email,purpose,plan,status,used_bytes,free_bytes,limit_bytes,usage_percent,used_human,free_human,limit_human,drive_bytes,other_bytes,trash_bytes,error
personal,alex.dev@gmail.com,Personal,Google One / AI Pro (2 TB),ok,1561306713292,637716542260,2199023255552,71.00,1.42 TB,594.8 GB,2.00 TB,1297416683520,246316187648,17573842124,
```

</details>

### 4. Vòng đời quản lý tài khoản (`add`, `tag`, `list`, `remove`)

```text
~ % gdc add personal --purpose "Personal" --plan "AI Pro" --expires 2027-01-15
Đang mở trình duyệt để xác thực Google (scope: drive.file)...
Đã thêm tài khoản [personal] (alex.dev@gmail.com) — AI Pro (2.00 TB), đã dùng 1.42 TB / 2.00 TB.

~ % gdc tag work --plan "AI Pro" --purpose "Team Assets" --expires 2027-03-01
Đã cập nhật thông tin cho [work] (team.ops@gmail.com).

~ % gdc list
Alias     Email                   Purpose      Plan Tag  Expires
────────  ──────────────────────  ───────────  ────────  ──────────
personal  alex.dev@gmail.com      Personal     AI Pro    2027-01-15
work      team.ops@gmail.com      Team Assets  AI Pro    2027-03-01
archive   backup.vault@gmail.com  Backup       (auto)    -

~ % gdc remove archive
Đã xóa tài khoản [archive] (backup.vault@gmail.com).
```

---

## Bảng tham chiếu lệnh CLI

| Lệnh | Cờ chính | Chức năng |
| :--- | :--- | :--- |
| `gdc` / `gdc check` | `-a` `-d` `--sort` `--si` `--json` `--csv` | Kiểm tra song song tất cả tài khoản đã lưu, hiển thị thanh phần trăm màu, cảnh báo và tổng dung lượng. |
| `gdc add [alias]` | `--purpose` `--plan` `--expires` | Mở trình duyệt xác thực OAuth 1 lần (`127.0.0.1` + PKCE) và lưu refresh token tại máy. |
| `gdc tag <alias>` | `--plan` `--purpose` `--expires` `--clear-plan` | Cập nhật nhãn gói, mục đích sử dụng, ngày gia hạn hoặc xóa nhãn để quay về tự động suy luận. |
| `gdc list` | — | Liệt kê alias, email, mục đích, nhãn gói và ngày hết hạn hoàn toàn offline. |
| `gdc remove <alias>` | `--no-revoke` | Xóa tài khoản khỏi máy và mặc định thu hồi refresh token phía Google. |
| `gdc init` | `-b/--broker` `-f/--file` `--client-id` `--client-secret` | Tùy chọn: trỏ tới Cloudflare Worker broker tự host hoặc nạp OAuth Client cá nhân (BYO). |

---

## Kiến trúc quyền tối thiểu & Không lưu trữ dữ liệu

Tuân thủ đầy đủ [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy). Không scrape web, không trích xuất cookie trình duyệt, và không lưu trữ token trên server.

1. **01 · CLI (`Loopback + PKCE`):** `gdc add` mở listener tạm trên `127.0.0.1` và sinh mã xác minh PKCE `S256`.
2. **02 · Google (`Official Consent`):** Người dùng đăng nhập Google và chỉ cấp quyền `drive.file` (Non-sensitive scope).
3. **03 · Broker (`Stateless Relay`):** `gdc.3tsmart.com` chuyển tiếp trao đổi/làm mới token trong bộ nhớ, không có database hay log chứa token.
4. **04 · Local (`Quota Read-Only`):** Token lưu tại `~/.config/gdc/store.json` (`0600`) để CLI gọi trực tiếp `GET /drive/v3/about?fields=user,storageQuota`.

- **Scope tối thiểu `drive.file`:** Chỉ yêu cầu `https://www.googleapis.com/auth/drive.file` để đọc `drive.about.get`. Ứng dụng **không thể liệt kê, đọc, tải về hay chỉnh sửa bất kỳ file cá nhân nào** trong Google Drive.
- **Broker phi trạng thái:** Chạy trên Cloudflare Workers tại `gdc.3tsmart.com` ([health](https://gdc.3tsmart.com/health)), chỉ relay yêu cầu tới `oauth2.googleapis.com/token` mà không lưu code, token hay email.
- **File cục bộ chỉ chủ sở hữu truy cập:** Thư mục `0700`, file `0600`. Chạy `gdc remove <alias>` bất kỳ lúc nào để thu hồi quyền ở Google.

Xem thêm [Privacy Policy](https://gdc.3tsmart.com/privacy) và [FAQ bảo mật song ngữ (EN / VI)](https://gdc.3tsmart.com/faq#vi).

---

## Cài đặt nhanh

Yêu cầu **Node.js >= 20**.

```bash
git clone https://github.com/thanhdotien278/Google-Drive-Storage-checking.git
cd Google-Drive-Storage-checking
npm install && npm run build && npm link
```

Sau khi `npm link`, bạn có thể gọi `gdc` từ mọi thư mục. Mặc định `gdc` dùng sẵn Shared OAuth Broker tại `https://gdc.3tsmart.com`, nên **không cần** tạo Google Cloud Project hay chạy `gdc init`:

```bash
gdc add personal --purpose "Cá nhân" --plan "AI Pro"
gdc check --details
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

## Phát triển & Kiểm thử

```bash
npm run build
npx vitest run --reporter=verbose
```

## License

[MIT](LICENSE)
