# Embedded-Firmware Roadmap Course — Course Handbook & Architecture Guide
# Sổ tay Khóa học & Hướng dẫn Kiến trúc — Lộ trình Firmware Nhúng

---

## 1. Purpose & Learning Philosophy / Mục đích & Triết lý Giảng dạy

### English
This course is designed for a learner starting from zero prior embedded-systems knowledge and progressing to production-grade connected firmware (`13` months core + optional Embedded Linux extension). Every lesson follows a strict Socratic, three-layer structure:

1. **Intuition**: Everyday physical analogy with zero jargon.
2. **Mechanism**: Numbered step-by-step execution paired with inline SVG diagrams (schematics, memory maps, timing waveforms, and block architectures).
3. **Deep dive**: Collapsible hardware register details, clock/memory timing numbers, edge cases, and engineering trade-offs.

Key pedagogical guarantees:
- **Predict before reveal**: Think-first checkpoints require committing a prediction before the explanation unlocks.
- **Zero hidden prerequisites**: Every concept not yet covered in earlier lessons is introduced in a collapsible `Background` box, and technical terms carry interactive `<GlossaryTerm>` definitions.
- **Simulation honesty**: Interactive browser widgets run plain offline JavaScript models and display a permanent banner explaining what physical effects are omitted (`noise`, `jitter`, `tolerances`, `voltage drop`). Real hardware labs (`[HW]`) separate bench verification from simulations.
- **Source accountability**: Hardware claims carry `[DocID - Title - Section]` tags marked `Cited` or `Verify` alongside an end-of-page `Items to verify` checklist.

### Tiếng Việt
Khóa học này được thiết kế cho người bắt đầu từ con số 0 về hệ thống nhúng để tiến tới firmware kết nối ở mức sản phẩm thực tế (`13` tháng cốt lõi + phần mở rộng Embedded Linux tùy chọn). Mọi bài học tuân theo cấu trúc Socratic ba tầng chặt chẽ:

1. **Trực giác (Intuition)**: Phép so sánh đời thường không dùng thuật ngữ nặng.
2. **Cơ chế (Mechanism)**: Các bước hoạt động đánh số kèm hình vẽ SVG nội tuyến (sơ đồ mạch, bản đồ bộ nhớ, dạng sóng thời gian và sơ đồ khối).
3. **Đào sâu (Deep dive)**: Khối thu gọn chứa chi tiết thanh ghi phần cứng, số liệu thời gian/bộ nhớ, trường hợp biên và đánh đổi kỹ thuật.

Các cam kết sư phạm cốt lõi:
- **Đoán trước khi xem đáp án**: Các điểm "Hãy nghĩ trước" yêu cầu người học chốt dự đoán trước khi mở lời giải.
- **Không nhảy cóc kiến thức nền**: Mọi khái niệm chưa dạy ở bài trước được đặt trong hộp thu gọn `Background`, và thuật ngữ chuyên môn có chú giải tương tác `<GlossaryTerm>`.
- **Trung thực về mô phỏng**: Widget trên trình duyệt chạy bằng JavaScript thuần ngoại tuyến và luôn gắn biểu ngữ cố định nêu rõ những yếu tố vật lý đã lược giản (`nhiễu`, `jitter`, `sai số linh kiện`, `sụt áp`). Phần thực hành phần cứng thật (`[HW]`) tách biệt hoàn toàn với mô phỏng.
- **Trách nhiệm nguồn tài liệu**: Mọi thông số phần cứng đều gắn thẻ `[Mã tài liệu - Tên - Mục]` với trạng thái `Cited` hoặc `Verify` kèm danh sách `Items to verify` cuối mỗi trang.

---

## 2. 13-Month Roadmap & Gate Structure / Lộ trình 13 tháng & Cấu trúc Cổng kiểm tra

### English
- **Study Cadence**: `12 hours/week`, `56` core weeks (`13` months), including `1` buffer week at each of the four mastery gates (`G1`–`G4`).
- **Phase 0 (Weeks 1–2)**: Host WSL2 + Clang + ASan/UBSan (`L01`) and STM32 toolchain + ST-LINK SWD (`L02 [HW]`).
- **Phase 1 (Months 1–2)**: Strict C11 discipline, Host TDD, lock-free SPSC ring buffer, COBS framing, CRC16 (`L03`–`L07`), validated at **Gate 1 (`G1`)**.
- **Phase 2 (Months 3–4)**: Bare-metal STM32F446RE clocks/registers, HardFault decoding, custom `.noinit` linker script (`L08`–`L10`), validated at **Gate 2 (`G2`)**.
- **Phase 3 (Months 5–6.5)**: DMA, vendor LL/HAL wrappers, logic-analyzer decoding, UART IDLE DMA, I2C 9-clock recovery, SPI NOR flash (`L11`–`L16`), validated at **Gate 3 (`G3`)**.
- **Phase 4 (Months 6.5–8.5)**: Static FreeRTOS, priority inversion/inheritance, low-power modes, Active Object pattern, Watchdog supervisor, `µA` current measurement (`L17`–`L22`), validated at **Gate 4 (`G4`)**.
- **Phase 5A & 5B (Months 9–11)**: ESP32-S3 (`ESP-IDF v5.4`, BLE NimBLE, Flutter companion, mTLS), 2-node `500 kbps` CAN bus (`L23`–`L27`), and STM32 fail-safe bootloader with rollback (`L28`).
- **Phase 6 (Months 11.5–13)**: `pytest` HIL automation, KiCad schematic audit, dual-MCU OTA design (`L29`–`L31`), validated at **Capstone (`C1`)**.
- **Optional Extension**: Embedded Linux with C++20, SocketCAN (`vcan0`/`can0`), and ROS 2 (`L32`–`L34`).

### Tiếng Việt
- **Nhịp độ học**: `12 giờ/tuần`, `56` tuần cốt lõi (`13` tháng), gồm `1` tuần đệm cho mỗi trong bốn cổng kiểm tra (`G1`–`G4`).
- **Phase 0 (Tuần 1–2)**: Môi trường Host WSL2 + Clang + ASan/UBSan (`L01`) và bộ công cụ + gỡ lỗi SWD cho STM32 (`L02 [HW]`).
- **Phase 1 (Tháng 1–2)**: Kỷ luật C11 nghiêm ngặt, Host TDD, bộ đệm vòng SPSC khóa-tự-do, đóng khung COBS, CRC16 (`L03`–`L07`), nghiệm thu tại **Gate 1 (`G1`)**.
- **Phase 2 (Tháng 3–4)**: STM32F446RE thanh ghi trần, giải mã HardFault, tệp liên kết `.noinit` tùy biến (`L08`–`L10`), nghiệm thu tại **Gate 2 (`G2`)**.
- **Phase 3 (Tháng 5–6,5)**: DMA, bọc thư viện LL/HAL, bắt xung logic analyzer, UART IDLE DMA, cứu treo I2C 9 xung, SPI NOR flash (`L11`–`L16`), nghiệm thu tại **Gate 3 (`G3`)**.
- **Phase 4 (Tháng 6,5–8,5)**: FreeRTOS cấp phát tĩnh 100%, đảo ngược ưu tiên & kế thừa ưu tiên, chế độ tiết kiệm điện, Active Object, Watchdog supervisor, đo dòng `µA` (`L17`–`L22`), nghiệm thu tại **Gate 4 (`G4`)**.
- **Phase 5A & 5B (Tháng 9–11)**: ESP32-S3 (`ESP-IDF v5.4`, BLE NimBLE, ứng dụng Flutter, mTLS), mạng CAN `500 kbps` 2 nút (`L23`–`L27`), và bootloader an toàn lỗi có quay lui trên STM32 (`L28`).
- **Phase 6 (Tháng 11,5–13)**: Kiểm thử HIL tự động với `pytest`, kiểm duyệt mạch KiCad, thiết kế Dual-MCU OTA (`L29`–`L31`), nghiệm thu tại **Capstone (`C1`)**.
- **Phần mở rộng tùy chọn**: Embedded Linux với C++20, SocketCAN (`vcan0`/`can0`) và ROS 2 (`L32`–`L34`).

---

## 3. Hardware Kit, Instruments & Electrical Safety / Bộ phần cứng, Dụng cụ đo & An toàn Điện

### English
| Component | Specification & Role | Key Safety / Bench Rule |
| :--- | :--- | :--- |
| **ST Nucleo-F446RE (`MB1136`)** | Cortex-M4F (`512 KB` single-bank Flash, `128 KB` SRAM), ST-LINK/V2-1, `8 MHz` HSE bypass, `JP6 (IDD)` | Never set Option Bytes to `RDP Level 2` (`0xCC` — irreversible SWD lock); keep `VDD <= 3.6 V`; never skip `IWDG` planning during `1–2 s` single-bank sector erase stalls. |
| **ESP32-S3-DevKitC-1 (`N16R8`)** | Dual-core Xtensa LX7, `16 MB` Flash, `8 MB` Octal PSRAM, built-in USB-JTAG | Strictly `3.3 V` GPIO (`NOT 5 V tolerant`); enable Octal PSRAM in `idf.py menuconfig` to prevent bootloops. |
| **24 MHz 8-ch USB Logic Analyzer** | Non-intrusive capture via PulseView / Saleae Logic 2 | USB streaming stabilizes around `12–16 MS/s`; drop SPI `SCK` to `1–2 MHz` when verifying initial waveforms. |
| **True-RMS Multimeter (`µA` range)** | Series current measurement across Nucleo `JP6 (IDD)` | Eliminate `HIGH`-driven GPIO back-powering leaks before trusting sleep measurements. |
| **CAN Transceivers & Bus** | `2× NXP TJA1051T/3` (`3.3 V VIO`) or `TI SN65HVD230` + `120 Ω` terminators | Verify `~60 Ω` bus resistance (two `120 Ω` terminators in parallel) before powering nodes; ensure `Common GND`. |

### Tiếng Việt
| Thành phần | Thông số & Vai trò | Quy tắc An toàn & Đo kiểm |
| :--- | :--- | :--- |
| **ST Nucleo-F446RE (`MB1136`)** | Cortex-M4F (`512 KB` Flash đơn ngân hàng, `128 KB` SRAM), ST-LINK/V2-1, xung ngoại `8 MHz`, jumper `JP6 (IDD)` | Tuyệt đối không ghi Option Bytes sang `RDP Level 2` (`0xCC` — khóa SWD vĩnh viễn); giữ `VDD <= 3,6 V`; tính trước độ trễ đóng băng `1–2 giây` khi xóa sector Flash. |
| **ESP32-S3-DevKitC-1 (`N16R8`)** | Xtensa LX7 hai lõi, `16 MB` Flash, `8 MB` Octal PSRAM, USB-JTAG tích hợp | Chân GPIO chỉ chịu `3,3 V` (`KHÔNG chịu 5 V`); nhớ bật chế độ Octal PSRAM trong `idf.py menuconfig` để tránh bootloop. |
| **USB Logic Analyzer 8 kênh 24 MHz** | Bắt sóng không xâm lấn qua PulseView / Saleae Logic 2 | Tốc độ lấy mẫu qua USB ổn định ở `12–16 MS/s`; hạ xung `SCK` của SPI xuống `1–2 MHz` khi nghiệm thu dạng sóng ban đầu. |
| **Đồng hồ vạn năng True-RMS (`µA`)** | Đo dòng nối tiếp qua cầu nối `JP6 (IDD)` trên Nucleo | Triệt tiêu mọi chân GPIO xuất mức `HIGH` gây rò dòng ngược trước khi chốt số đo ngủ sâu. |
| **Bộ thu phát CAN & Bus** | `2× NXP TJA1051T/3` (`VIO 3,3 V`) hoặc `TI SN65HVD230` + trở đầu cuối `120 Ω` | Đo tổng trở hai đầu dây đạt `~60 Ω` (hai trở `120 Ω` song song) trước khi cấp nguồn; luôn nối chung mass (`Common GND`). |

---

## 4. Strict C11 Coding Discipline / Bộ quy tắc C11 Kỷ luật thép

### English
1. **Compiler Hygiene**: `-std=c11` (or `-std=gnu11` when vendor CMSIS requires GNU extensions), `-Wall -Wextra -Werror -Wconversion -Wsign-conversion`; verified clean at both `-Og` (with Host `ASan` + `UBSan`) and `-O2` / `-Os`.
2. **Deterministic Memory**: Zero `malloc`/`calloc`/`realloc`/`free`, zero variable-length arrays (VLAs), zero recursion in runtime code; use caller-allocated `static` buffers or fixed-block pools.
3. **Explicit Types & FPU Discipline**: Fixed-width `<stdint.h>`, `<stdbool.h>`, `<stddef.h>`; suffix `float` literals with `f` (`0.01f`) or use scaled integer units (`mV`, `m°C`) to avoid unintended `double` software emulation on Cortex-M4F.
4. **ISR & Concurrency Discipline**: Keep ISRs short and non-blocking (zero `printf`, zero delays, `*FromISR` + `portYIELD_FROM_ISR`); treat `volatile` strictly as MMIO/ISR visibility rather than atomicity.
5. **Bounded Waits & Watchdog**: Every hardware wait uses a bounded timeout and explicit error handling (never `HAL_MAX_DELAY`); refresh `IWDG` solely inside a supervisor task verifying all subsystem heartbeats.
6. **Clean Layering & Serialization**: Isolate domain logic from hardware drivers behind clean interfaces, and serialize wire payloads byte-by-byte with CRC checks instead of raw struct pointer casts.

### Tiếng Việt
1. **Kỷ luật Biên dịch**: `-std=c11` (hoặc `-std=gnu11` khi CMSIS của hãng cần mở rộng GNU), `-Wall -Wextra -Werror -Wconversion -Wsign-conversion`; chạy sạch ở cả `-Og` (kèm `ASan` + `UBSan` trên Host) lẫn `-O2` / `-Os`.
2. **Bộ nhớ Tất định**: Không dùng `malloc`/`calloc`/`realloc`/`free`, không dùng mảng VLA hay đệ quy lúc chạy; dùng vùng nhớ `static` do bên gọi cấp phát hoặc bộ đệm khối cố định.
3. **Kiểu Tường minh & FPU**: Dùng `<stdint.h>`, `<stdbool.h>`, `<stddef.h>`; thêm hậu tố `f` cho hằng số thực (`0.01f`) hoặc dùng số nguyên tỉ lệ (`mV`, `m°C`) để tránh ép kiểu `double` phần mềm trên Cortex-M4F.
4. **Kỷ luật Ngắt & Đồng thời**: Giữ ISR ngắn và không chặn (không `printf`, không hàm trễ, dùng `*FromISR` + `portYIELD_FROM_ISR`); chỉ dùng `volatile` cho thanh ghi MMIO/cờ ISR, không coi là nguyên tử (atomic).
5. **Chờ Hữu hạn & Watchdog**: Mọi thao tác I/O đều có timeout hữu hạn và xử lý lỗi (cấm `HAL_MAX_DELAY`); chỉ làm tươi `IWDG` trong tác vụ giám sát sau khi xác nhận nhịp tim (heartbeat) của các phân hệ.
6. **Phân lớp Sạch & Đóng gói Byte**: Tách nghiệp vụ khỏi driver phần cứng qua giao diện sạch, và tuần tự hóa gói tin từng byte kèm CRC thay vì ép kiểu con trỏ struct trần.

---

## 5. Learner Study Guide / Hướng dẫn Học tập cho Học viên

### English
1. Start on the **Roadmap Home** (`#/`) and optionally enter a personal **Start Date** to compute planned calendar windows.
2. Open a built lesson (`L01`, `L02`, `L03`, ...) and read parts **1 through 13** in order. Commit your guesses inside every **Think first** box before unlocking the explanation.
3. Use the interactive simulations in **Part 7**, inspect target specifics in **Part 8**, and for `[HW]` lessons complete **Part 9** on physical hardware and save your bench observations locally.
4. Complete all questions in the **Part 12 Prediction Quiz** before clicking **Check my answers**. A lesson marks `Completed` once its quiz is checked, and wrong answers link back to the section to review.
5. At each **Gate (`G1`–`G4`)** and **Capstone (`C1`)**, record verification evidence for every pass criterion (`Pass` / `Not yet` / `Unknown`). Only when all criteria are `Pass` does the gate mark `Passed`.
6. Use **Progress → Export progress (JSON)** regularly to back up your `localStorage` data.

### Tiếng Việt
1. Bắt đầu ở trang chủ **Roadmap** (`#/`) và có thể nhập **Ngày bắt đầu** tùy chọn để tính lịch học dự kiến.
2. Mở từng bài học đã dựng (`L01`, `L02`, `L03`, ...) và học tuần tự từ **Phần 1 đến Phần 13**. Hãy chốt câu trả lời trong mọi hộp **Hãy nghĩ trước** trước khi mở giải thích.
3. Thử nghiệm các mô phỏng ở **Phần 7**, đối chiếu nền tảng ở **Phần 8**, và với bài `[HW]` hãy làm **Phần 9** trên phần cứng thật rồi lưu nhật ký đo kiểm cục bộ.
4. Trả lời đủ toàn bộ câu hỏi ở **Phần 12** trước khi bấm **Kiểm tra đáp án**. Bài học chỉ đánh dấu `Đã hoàn thành` sau khi kiểm tra quiz; câu sai sẽ dẫn link quay lại phần cần đọc lại.
5. Ở mỗi **Gate (`G1`–`G4`)** và **Capstone (`C1`)**, ghi lại bằng chứng cho từng tiêu chí (`Đạt` / `Chưa` / `Chưa rõ`). Chỉ khi mọi tiêu chí đều `Đạt` thì gate mới chuyển trạng thái `Đạt`.
6. Dùng **Tiến độ → Xuất tiến độ (JSON)** định kỳ để sao lưu dữ liệu `localStorage`.

---

## 6. Codebase Architecture & Authoring Workflow / Kiến trúc Mã nguồn & Quy trình Biên soạn

### English
- **Runtime Dependencies**: Strictly `react`, `react-dom`, and `react-router-dom` (`HashRouter`, `vite.config.js` with `base: './'`). All styling lives in hand-written CSS (`src/styles/tokens.css`, `base.css`, `components.css`) respecting `prefers-color-scheme`, `prefers-reduced-motion`, and `360 px`–desktop viewports.
- **Course Diagram Color Tokens**: `--wire-power`, `--wire-ground`, `--wire-signal`, `--wire-clock`, `--wire-fault`.
- **Single Sources of Truth**:
  - `src/roadmap/plan.js`: Schedule, hardware metadata, coding rules, gate pass criteria, and cross-page link definitions.
  - `src/registry.js`: Controls `built` status and lazy module loaders (`BUILT_LOADERS`).
- **Adding a Page in Phase 2 (`BUILD <ID>`)**:
  1. Create `src/lessons/<ID>/` (`content.jsx`, `platforms.jsx`, `widgets.jsx`, `lab.jsx` for `[HW]`, `quiz.js` data-only, `index.js`) or `src/gates/<ID>/`.
  2. Register the module in `BUILT_LOADERS` inside `src/registry.js`.
  3. Verify `npm run build`, pure-JS `quiz.js` schema, zero forbidden words, and the 15-point Section 15 self-check checklist.

### Tiếng Việt
- **Thư viện Chạy (Dependencies)**: Chỉ dùng `react`, `react-dom` và `react-router-dom` (`HashRouter`, `vite.config.js` đặt `base: './'`). Toàn bộ giao diện viết bằng CSS thuần (`src/styles/tokens.css`, `base.css`, `components.css`), hỗ trợ `prefers-color-scheme`, `prefers-reduced-motion` và màn hình `360 px`–desktop.
- **Biến màu Sơ đồ Thống nhất**: `--wire-power`, `--wire-ground`, `--wire-signal`, `--wire-clock`, `--wire-fault`.
- **Nguồn Chân lý Duy nhất**:
  - `src/roadmap/plan.js`: Lịch trình, thông số phần cứng, kỷ luật code, tiêu chí đạt của Gate và liên kết giữa các trang.
  - `src/registry.js`: Quản lý trạng thái `built` và bộ nạp động (`BUILT_LOADERS`).
- **Thêm trang ở Giai đoạn 2 (`BUILD <ID>`)**:
  1. Tạo thư mục `src/lessons/<ID>/` (`content.jsx`, `platforms.jsx`, `widgets.jsx`, `lab.jsx` cho `[HW]`, `quiz.js` thuần dữ liệu, `index.js`) hoặc `src/gates/<ID>/`.
  2. Đăng ký mô-đun vào `BUILT_LOADERS` trong `src/registry.js`.
  3. Kiểm chứng `npm run build`, lược đồ `quiz.js` thuần JS, quét từ cấm và đối chiếu bảng tự kiểm Mục 15.
