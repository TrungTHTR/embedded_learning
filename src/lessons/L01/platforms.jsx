import React from 'react';
import { CodeWalkthrough } from '../../components/index.js';

const HOST_COMMANDS = `# 1. Verify toolchain inside WSL2 Ubuntu (avoid /mnt/c for fast ext4 builds)
mkdir -p ~/ws/l01_host_sanitizers && cd ~/ws/l01_host_sanitizers
clang --version
cmake --version
ninja --version

# 2. Configure with Clang + Debug symbols + ASan + UBSan
CC=clang cmake -B build -G Ninja \\
  -DCMAKE_BUILD_TYPE=RelWithDebInfo \\
  -DENABLE_SANITIZERS=ON

# 3. Build and run CTest with strict runtime options
cmake --build build
ASAN_OPTIONS=detect_leaks=1:abort_on_error=1:strict_string_checks=1 \\
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 \\
ctest --test-dir build --output-on-failure`;

const HOST_ANNOTATIONS = [
  {
    line: 2,
    endLine: 2,
    en: 'Create the workspace inside the Linux home directory (~, stored on native ext4) rather than /mnt/c/..., avoiding Windows-to-Linux 9P filesystem overhead and CRLF line-ending mismatches.',
    vi: 'Tạo thư mục làm việc trong thư mục gốc Linux (~, nằm trên phân vùng ext4 gốc) thay vì /mnt/c/..., tránh độ trễ cầu nối tệp 9P từ Windows và lỗi ký tự xuống dòng CRLF.',
  },
  {
    line: 3,
    endLine: 5,
    en: 'Always record exact local tool versions before debugging so compiler defaults (like C11 vs C23) are never guessed.',
    vi: 'Luôn kiểm tra và ghi nhận phiên bản công cụ cục bộ trước khi gỡ lỗi để không đoán mò chuẩn mặc định của trình biên dịch (như C11 so với C23).',
  },
  {
    line: 8,
    endLine: 11,
    en: 'CC=clang selects Clang for C compilation; -G Ninja generates fast parallel build files; -DENABLE_SANITIZERS=ON activates -fsanitize=address,undefined.',
    vi: 'CC=clang chỉ định dùng Clang để biên dịch C; -G Ninja tạo cấu hình dựng song song nhanh; -DENABLE_SANITIZERS=ON bật -fsanitize=address,undefined.',
  },
  {
    line: 15,
    endLine: 17,
    en: 'ASAN_OPTIONS and UBSAN_OPTIONS force immediate process abort + stack trace printing on the very first memory or undefined-behavior error instead of continuing with corrupted state.',
    vi: 'ASAN_OPTIONS và UBSAN_OPTIONS ép dừng ngay tiến trình và in dấu vết ngăn xếp ngay ở lỗi bộ nhớ hoặc hành vi không xác định đầu tiên, không chạy tiếp với trạng thái đã hỏng.',
  },
];

export const platforms = [
  {
    target: 'host',
    supported: true,
    board: 'PC running WSL2 Ubuntu (x86_64)',
    level: 'Host-portable C11',
    sdk: 'Clang + CMake + Ninja + CTest (version not verified)',
    en: 'WSL2 Ubuntu runs a genuine Linux kernel with full virtual memory mapping, making Clang + AddressSanitizer (ASan) + UndefinedBehaviorSanitizer (UBSan) + LeakSanitizer natively supported.',
    vi: 'WSL2 Ubuntu chạy nhân Linux thật với ánh xạ bộ nhớ ảo đầy đủ, do đó Clang + AddressSanitizer (ASan) + UndefinedBehaviorSanitizer (UBSan) + LeakSanitizer được hỗ trợ gốc hoàn toàn.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="WSL2 Native Build & Sanitizer Run Commands"
          titleVi="Các lệnh dựng và chạy Sanitizer trên WSL2"
          language="Shell (bash)"
          toolchain="WSL2 Ubuntu · Clang + CMake + Ninja (version not verified)"
          level="Host (PC)"
          code={HOST_COMMANDS}
          annotations={HOST_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'stm32f446re',
    supported: false,
    hasWorkaround: true,
    board: 'ST Nucleo-F446RE (MB1136)',
    level: 'Bare-metal registers (Phase 2)',
    sdk: 'arm-none-eabi-gcc 15.2 (-std=gnu11)',
    en: 'STM32F446RE lacks WSL2 and lacks shadow-memory AddressSanitizer (it has 128 KB physical SRAM and a Cortex-M4F MPU with no virtual-memory MMU or libasan runtime). WORKAROUND: (1) Keep algorithms and parsers in pure C11 without MCU headers and verify them with Clang + ASan/UBSan on Host (PC) first; (2) On target, enforce -std=gnu11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion (required on GCC 15.2 because its default is -std=gnu23), static allocation, MPU stack guards, and HardFault + .noinit post-mortem decoding (L09, L10).',
    vi: 'STM32F446RE không có WSL2 và không hỗ trợ AddressSanitizer dùng bộ nhớ bóng (chip có 128 KB SRAM vật lý và khối MPU của Cortex-M4F, không có MMU bộ nhớ ảo hay thư viện chạy libasan). GIẢI PHÁP THAY THẾ (WORKAROUND): (1) Giữ các thuật toán và bộ phân tích gói bằng C11 thuần không nhúng header vi điều khiển để kiểm chứng trước bằng Clang + ASan/UBSan trên Host (PC); (2) Trên chip đích, ép cờ -std=gnu11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion (bắt buộc với GCC 15.2 vì mặc định là -std=gnu23), cấp phát tĩnh, vùng bảo vệ MPU và giải mã hộp đen HardFault + .noinit (L09, L10).',
  },
  {
    target: 'esp32s3',
    supported: false,
    hasWorkaround: true,
    board: 'ESP32-S3-DevKitC-1 (ESP32-S3-WROOM-1-N16R8)',
    level: 'ESP-IDF (C)',
    sdk: 'ESP-IDF v5.4 (C11)',
    en: 'ESP32-S3 hardware lacks Clang 1:8 shadow-memory ASan on-chip. WORKAROUND: (1) Test portable C11 modules with WSL2 Clang + ASan/UBSan on Host (PC) first (and optionally ESP-IDF Linux host target in L23); (2) On ESP32-S3-DevKitC-1 (ESP-IDF v5.4), enable compiler stack smashing protection (CONFIG_COMPILER_STACK_CHECK_MODE_STRONG), heap poisoning (CONFIG_HEAP_POISONING_COMPREHENSIVE — status: Verify exact menuconfig option), and FreeRTOS stack overflow watchpoints.',
    vi: 'Phần cứng ESP32-S3 không hỗ trợ AddressSanitizer bộ nhớ bóng 1:8 trực tiếp trên chip. GIẢI PHÁP THAY THẾ (WORKAROUND): (1) Kiểm thử trước các mô-đun C11 khả chuyển bằng WSL2 Clang + ASan/UBSan trên Host (PC) (và tùy chọn đích Linux của ESP-IDF ở bài L23); (2) Trên ESP32-S3-DevKitC-1 (ESP-IDF v5.4), bật bảo vệ ngăn xếp (CONFIG_COMPILER_STACK_CHECK_MODE_STRONG), đánh dấu nhiễu heap (CONFIG_HEAP_POISONING_COMPREHENSIVE — trạng thái: Verify tên mục menuconfig chính xác) và điểm canh tràn stack của FreeRTOS.',
  },
];
