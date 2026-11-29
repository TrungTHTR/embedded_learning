# Embedded-Firmware Roadmap Course Website

Static, offline-ready, bilingual (`EN+VI`) interactive course shell for the 13-month Embedded-Firmware Roadmap (`L01`–`L34`, `G1`–`G4`, `C1`).

Website tĩnh, sẵn sàng chạy ngoại tuyến (offline), song ngữ (`EN+VI`) cho lộ trình học Firmware Nhúng 13 tháng (`L01`–`L34`, `G1`–`G4`, `C1`).

---

## 1. Architecture & Phase 2 Workflow / Kiến trúc & Quy trình Giai đoạn 2

- **Framework**: React 18 + Vite + `react-router-dom` (`HashRouter`), plain JavaScript, hand-written CSS with design tokens (zero external UI kits, zero CDN assets, zero internet fonts).
- **Khung công nghệ**: React 18 + Vite + `react-router-dom` (`HashRouter`), JavaScript thuần, CSS tự viết dùng biến thiết kế (design tokens — không dùng bộ UI sẵn, không CDN, không tải font qua mạng).
- **Key Files / Các tệp trọng tâm**:
  - `src/roadmap/plan.js`: 39-item curriculum schedule, hardware/instrument metadata, Strict C11 coding discipline, cross-page dependency links, and Gate/Capstone pass criteria.
  - `src/registry.js`: Single source of truth controlling `built: false | true` and dynamic `loadModule` imports for every page.
  - `src/components/`: 15 reusable pedagogical components (`BilingualText`, `Callout`, `Figure`, `GlossaryTerm`, `CodeWalkthrough`, `PredictBox`, `TargetTabs`, `SimulationFrame`, `LabBlock`, `PredictionQuiz`, `LessonLinks`, `SourceTag`, `ProgressStore`, `RoadmapGraph`, `GateChecklist`).
  - `src/store/progressStore.js`: Versioned `localStorage` persistence wrapped in `try/catch` with JSON export/import/reset.
  - `src/lessons/<ID>/` & `src/gates/<ID>/`: Created one page at a time during Phase 2 when you send `BUILD <ID>`.

---

## 2. Offline Local Build & Preview / Dựng và Xem trước Cục bộ (Offline)

### English
1. Ensure Node.js (`>= 20`) and `npm` are on your `PATH`. On this Windows machine, Visual Studio bundles Node.js (`v24.22.1`) and `npm` (`11.19.0`), so prepend it in PowerShell if `node` is not already in `PATH`:
   ```powershell
   $env:PATH = "D:\IDE\Visual Studio\Product\MSBuild\Microsoft\VisualStudio\NodeJs;$env:PATH"
   ```
2. Install dependencies once while online:
   ```powershell
   npm install
   ```
3. Build the static bundle and serve it locally over HTTP (works fully offline once `node_modules` is installed):
   ```powershell
   npm run build
   npm run preview
   ```
4. Open the local URL printed by `npm run preview` (typically `http://localhost:4173/`).

### Tiếng Việt
1. Đảm bảo Node.js (`>= 20`) và `npm` có trong `PATH`. Trên máy Windows này, Visual Studio có sẵn Node.js (`v24.22.1`) và `npm` (`11.19.0`), vì vậy hãy thêm vào đầu `PATH` trong PowerShell nếu lệnh `node` chưa nhận diện:
   ```powershell
   $env:PATH = "D:\IDE\Visual Studio\Product\MSBuild\Microsoft\VisualStudio\NodeJs;$env:PATH"
   ```
2. Cài đặt gói phụ thuộc một lần khi có mạng:
   ```powershell
   npm install
   ```
3. Dựng bản tĩnh và chạy máy chủ xem trước cục bộ qua HTTP (hoạt động hoàn toàn offline sau khi đã cài `node_modules`):
   ```powershell
   npm run build
   npm run preview
   ```
4. Mở địa chỉ cục bộ do `npm run preview` in ra (thường là `http://localhost:4173/`).

---

## 3. Why Double-Clicking `dist/index.html` May Not Work (+ Optional Single-File Build) / Vì sao bấm đôi `dist/index.html` có thể không chạy (+ Cách dựng một-file tùy chọn)

### English
Modern browsers block `<script type="module">` requests when opened via the `file://` protocol because ES modules enforce CORS checks and `file://` origins are treated as opaque (`null`) origins. That is why opening `dist/index.html` directly by double-clicking it usually yields a blank page, whereas `npm run preview` (or any static HTTP server such as `python -m http.server`) works immediately.

If you need a single standalone `.html` file that opens directly via double-click (`file://`):
1. Install `vite-plugin-singlefile` as a dev dependency:
   ```powershell
   npm install -D vite-plugin-singlefile
   ```
2. Create an optional `vite.singlefile.config.js`:
   ```js
   import { defineConfig } from 'vite';
   import react from '@vitejs/plugin-react';
   import { viteSingleFile } from 'vite-plugin-singlefile';

   export default defineConfig({
     plugins: [react(), viteSingleFile()],
     base: './',
     build: {
       outDir: 'dist-singlefile',
     },
   });
   ```
3. Build with:
   ```powershell
   npx vite build --config vite.singlefile.config.js
   ```
4. Open `dist-singlefile/index.html`. Note that some browsers still restrict `localStorage` under `file://`, in which case the site's in-memory fallback and **Export/Import JSON** controls remain usable.

### Tiếng Việt
Trình duyệt hiện đại chặn thẻ `<script type="module">` khi mở qua giao thức `file://` vì ES module áp dụng kiểm tra CORS trong khi nguồn `file://` bị coi là nguồn mờ (`null` origin). Do đó, bấm đôi trực tiếp vào `dist/index.html` thường chỉ hiện trang trắng, trong khi chạy qua `npm run preview` (hoặc bất kỳ máy chủ HTTP tĩnh nào như `python -m http.server`) sẽ hoạt động bình thường.

Nếu bạn cần một tệp `.html` duy nhất mở được trực tiếp bằng cách bấm đôi (`file://`):
1. Cài thêm gói `vite-plugin-singlefile` vào nhóm phát triển (`devDependencies`):
   ```powershell
   npm install -D vite-plugin-singlefile
   ```
2. Tạo tệp cấu hình tùy chọn `vite.singlefile.config.js`:
   ```js
   import { defineConfig } from 'vite';
   import react from '@vitejs/plugin-react';
   import { viteSingleFile } from 'vite-plugin-singlefile';

   export default defineConfig({
     plugins: [react(), viteSingleFile()],
     base: './',
     build: {
       outDir: 'dist-singlefile',
     },
   });
   ```
3. Dựng bản một-file bằng lệnh:
   ```powershell
   npx vite build --config vite.singlefile.config.js
   ```
4. Mở `dist-singlefile/index.html`. Lưu ý rằng một số trình duyệt vẫn hạn chế `localStorage` ở chế độ `file://`; khi đó cơ chế lưu tạm trong bộ nhớ và nút **Xuất/Nhập JSON** vẫn hoạt động bình thường.

---

## 4. Deploy to GitHub Pages / Đưa lên GitHub Pages

### English
1. Initialize a Git repository in this project root (if not already initialized), commit all files, and push to a GitHub repository on branch `main`:
   ```powershell
   git init -b main
   git add .
   git commit -m "Initialize Embedded Firmware Roadmap Course shell"
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` runs `npm ci` and `npm run build`, uploads `./dist`, and deploys automatically on every push to `main` (or manually via **Actions → Run workflow**).
4. Because `vite.config.js` uses `base: './'` and `src/App.jsx` uses `HashRouter` (`#/...`), sub-path deployments such as `https://<your-user>.github.io/<your-repo>/` work across deep links and page refreshes (`F5`) without returning `404`.

### Tiếng Việt
1. Khởi tạo kho Git tại thư mục gốc dự án này (nếu chưa có), commit toàn bộ tệp và đẩy lên kho GitHub ở nhánh `main`:
   ```powershell
   git init -b main
   git add .
   git commit -m "Initialize Embedded Firmware Roadmap Course shell"
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```
2. Trên GitHub, vào **Settings → Pages → Build and deployment → Source** và chọn **GitHub Actions**.
3. Tệp `.github/workflows/deploy.yml` đi kèm sẽ tự chạy `npm ci` và `npm run build`, tải thư mục `./dist` lên và xuất bản tự động mỗi khi push vào `main` (hoặc chạy tay tại **Actions → Run workflow**).
4. Do `vite.config.js` đặt `base: './'` và `src/App.jsx` dùng `HashRouter` (`#/...`), việc chạy trên đường dẫn con như `https://<your-user>.github.io/<your-repo>/` không gặp lỗi `404` khi mở liên kết sâu hay tải lại trang (`F5`).

---

## 5. Deploy to a Second Free Host (Cloudflare Pages) / Đưa lên Host miễn phí thứ hai (Cloudflare Pages)

### English
1. Push your repository to GitHub (or GitLab).
2. Log in to the **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Select your repository and configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**. Every future push to `main` triggers an automatic static deployment.

### Tiếng Việt
1. Đẩy kho mã lên GitHub (hoặc GitLab).
2. Đăng nhập **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Chọn kho mã của bạn và điền cấu hình dựng:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Bấm **Save and Deploy**. Mọi lần đẩy mã lên `main` sau đó đều tự động cập nhật bản tĩnh mới.
