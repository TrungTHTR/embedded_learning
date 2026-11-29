import React from 'react';
import { CodeWalkthrough } from '../../components/index.js';

const HOST_C11_CMD = `# Host PC (WSL2 Ubuntu + Clang): strict C11 at both -Og (sanitized) and -O2
clang -std=c11 -Og -g -fno-omit-frame-pointer \\
  -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion \\
  -fsanitize=address,undefined -fno-sanitize-recover=all \\
  src/sensor_scale.c src/telemetry_frame.c tests/test_all.c -o build/test_og

ASAN_OPTIONS=detect_leaks=1:abort_on_error=1 \\
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 \\
./build/test_og

# Verify release optimization (-O2) also builds cleanly with zero warnings
clang -std=c11 -O2 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion \\
  -c src/sensor_scale.c src/telemetry_frame.c`;

const HOST_C11_ANNOTATIONS = [
  {
    line: 2,
    endLine: 5,
    en: 'Enforces ISO C11 (-std=c11), promotes all narrowing, sign, and double-promotion warnings to hard errors (-Werror), and instruments runtime checks with ASan + UBSan at -Og.',
    vi: 'Ép chuẩn ISO C11 (-std=c11), nâng mọi cảnh báo ép kiểu hẹp, lệch dấu và ép kiểu double thành lỗi biên dịch (-Werror), đồng thời chèn kiểm tra lúc chạy ASan + UBSan ở mức -Og.',
  },
  {
    line: 7,
    endLine: 9,
    en: 'Aborts immediately on the first leak, out-of-bounds access, unaligned load, or signed-shift UB while printing full stack frames.',
    vi: 'Dừng ngay lập tức ở lỗi rò rỉ, truy cập vượt biên, đọc lệch căn chỉnh hoặc dịch bit có dấu UB đầu tiên kèm dấu vết ngăn xếp đầy đủ.',
  },
  {
    line: 12,
    endLine: 13,
    en: 'Re-compiling at -O2 proves that optimizer passes do not trigger new unused-variable or uninitialized warnings.',
    vi: 'Biên dịch lại ở mức -O2 chứng minh các bước tối ưu hóa không làm phát sinh thêm cảnh báo biến dư hay biến chưa khởi tạo.',
  },
];

const STM32_C11_CMD = `# Pure domain modules compile with strict -std=c11; CMSIS/register files use -std=gnu11
# 1. Pure domain logic (zero MCU headers):
arm-none-eabi-gcc -std=c11 -mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard \\
  -O2 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion \\
  -c src/sensor_scale.c src/telemetry_frame.c

# 2. Hardware driver layer (includes stm32f446xx.h / CMSIS):
arm-none-eabi-gcc -std=gnu11 -mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard \\
  -O2 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion \\
  -c drivers/stm32_uart_port.c`;

const STM32_C11_ANNOTATIONS = [
  {
    line: 3,
    endLine: 5,
    en: 'Hardware-decoupled files compile under strict -std=c11 with single-precision hardware FPU (-mfpu=fpv4-sp-d16 -mfloat-abi=hard) and -Wdouble-promotion to catch accidental 64-bit double software math.',
    vi: 'Các tệp tách biệt phần cứng biên dịch bằng -std=c11 nghiêm ngặt cùng FPU phần cứng đơn chính xác (-mfpu=fpv4-sp-d16 -mfloat-abi=hard) và -Wdouble-promotion để bắt lỗi ép kiểu double 64-bit chạy bằng phần mềm.',
  },
  {
    line: 8,
    endLine: 10,
    en: 'Driver files that include ST CMSIS headers pass -std=gnu11 (needed on GCC 15.2 because its default -std=gnu23 breaks legacy CMSIS inline assembly/attributes).',
    vi: 'Các tệp driver nhúng header CMSIS của ST truyền cờ -std=gnu11 (cần thiết trên GCC 15.2 vì mặc định -std=gnu23 gây lỗi với hợp ngữ nội tuyến và thuộc tính trong CMSIS cũ).',
  },
];

const ESP32_C11_CMD = `# Inside an ESP-IDF v5.4 component CMakeLists.txt (uses xtensa-esp32s3-elf-gcc)
idf_component_register(
    SRCS "sensor_scale.c" "telemetry_frame.c" "esp32_uart_port.c"
    INCLUDE_DIRS "include"
)

# Enforce strict C11 & warning flags strictly on YOUR component (not third-party IDF libs)
target_compile_options(\${COMPONENT_LIB} PRIVATE
    -std=c11
    -Wall
    -Wextra
    -Werror
    -Wconversion
    -Wsign-conversion
    -Wdouble-promotion
)`;

const ESP32_C11_ANNOTATIONS = [
  {
    line: 2,
    endLine: 5,
    en: 'Registers both pure C11 domain files and the ESP32-S3 UART adapter inside a dedicated ESP-IDF v5.4 component.',
    vi: 'Đăng ký cả tệp logic C11 thuần lẫn bộ chuyển đổi UART của ESP32-S3 trong một component riêng của ESP-IDF v5.4.',
  },
  {
    line: 8,
    endLine: 16,
    en: 'Applies -std=c11 and -Werror scoped to ${COMPONENT_LIB} PRIVATE so vendor/FreeRTOS headers do not fail your build while your code remains strictly checked (use -std=gnu11 if a file includes GNU-extended IDF macros).',
    vi: 'Áp dụng -std=c11 và -Werror ở phạm vi PRIVATE cho ${COMPONENT_LIB} để thư viện hãng/FreeRTOS không làm gãy bản dựng trong khi mã của bạn vẫn bị kiểm tra nghiêm ngặt (đổi sang -std=gnu11 nếu tệp dùng macro mở rộng GNU của IDF).',
  },
];

export const platforms = [
  {
    target: 'host',
    supported: true,
    board: 'Host PC (WSL2 Ubuntu + Clang)',
    level: 'Host-portable C11 + Sanitizers',
    sdk: 'Clang + CMake + Ninja + ASan/UBSan [version not verified]',
    en: 'Host (PC) is the primary laboratory for strict C11 verification: Clang enforces -std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion at compile time and pairs with AddressSanitizer + UndefinedBehaviorSanitizer at runtime in both -Og and -O2.',
    vi: 'Host (PC) là phòng thí nghiệm chính để kiểm chứng C11 nghiêm ngặt: Clang ép -std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion lúc biên dịch và kết hợp AddressSanitizer + UndefinedBehaviorSanitizer lúc chạy ở cả -Og lẫn -O2.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="Host Clang Strict C11 + Sanitizer Invocation"
          titleVi="Lệnh biên dịch C11 nghiêm ngặt + Sanitizer trên Host Clang"
          language="Shell (bash)"
          toolchain="WSL2 Ubuntu · Clang + ASan + UBSan [version not verified]"
          level="Host (PC)"
          code={HOST_C11_CMD}
          annotations={HOST_C11_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'stm32f446re',
    supported: true,
    hasWorkaround: true,
    board: 'ST Nucleo-F446RE (MB1136)',
    level: 'Bare-metal registers (Phase 2)',
    sdk: 'arm-none-eabi-gcc 15.2 (-std=c11 / -std=gnu11)',
    en: 'STM32F446RE supports strict C11 on all hardware-decoupled domain modules and -Wdouble-promotion with hardware single-precision FPU (-mfpu=fpv4-sp-d16 -mfloat-abi=hard). WORKAROUND: (1) Files including ST CMSIS headers must pass -std=gnu11 (GCC 15.2 defaults to -std=gnu23 and CMSIS uses GNU extensions); (2) Desktop ASan/UBSan do not run on 128 KB bare-metal SRAM, so verify logic on Host first and use static pools + MPU/HardFault checks (L09) on chip.',
    vi: 'STM32F446RE hỗ trợ C11 nghiêm ngặt trên mọi mô-đun nghiệp vụ tách phần cứng và cờ -Wdouble-promotion cho FPU đơn chính xác phần cứng (-mfpu=fpv4-sp-d16 -mfloat-abi=hard). GIẢI PHÁP THAY THẾ (WORKAROUND): (1) Các tệp nhúng header CMSIS của ST cần dùng -std=gnu11 (GCC 15.2 mặc định là -std=gnu23 và CMSIS dùng mở rộng GNU); (2) ASan/UBSan của PC không chạy trên 128 KB SRAM bare-metal, nên hãy kiểm chứng logic trên Host trước rồi dùng vùng nhớ tĩnh + kiểm tra MPU/HardFault (L09) trên chip.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="STM32F446RE Strict C11 vs CMSIS -std=gnu11 Layering"
          titleVi="Phân lớp -std=c11 nghiêm ngặt và -std=gnu11 CMSIS cho STM32F446RE"
          language="Shell"
          toolchain="arm-none-eabi-gcc 15.2.1 (-mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard)"
          level="Bare-metal STM32F446RE"
          code={STM32_C11_CMD}
          annotations={STM32_C11_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'esp32s3',
    supported: true,
    hasWorkaround: true,
    board: 'ESP32-S3-DevKitC-1 (ESP32-S3-WROOM-1-N16R8)',
    level: 'ESP-IDF v5.4 Component (C11)',
    sdk: 'ESP-IDF v5.4 (xtensa-esp32s3-elf-gcc)',
    en: 'ESP-IDF v5.4 supports C11 inside custom components via target_compile_options(${COMPONENT_LIB} PRIVATE ...). WORKAROUND: (1) Scope strict flags (-std=c11 -Werror -Wconversion -Wsign-conversion) to your own component rather than globally so third-party IDF libraries still compile, switching to -std=gnu11 only for files using GNU-extended FreeRTOS/IDF macros; (2) Full Clang ASan is unavailable on Xtensa LX7 hardware, so rely on Host testing plus IDF stack canary, heap poisoning, and static task allocation (xTaskCreateStatic).',
    vi: 'ESP-IDF v5.4 hỗ trợ C11 trong các component tự viết thông qua target_compile_options(${COMPONENT_LIB} PRIVATE ...). GIẢI PHÁP THAY THẾ (WORKAROUND): (1) Chỉ áp dụng các cờ nghiêm ngặt (-std=c11 -Werror -Wconversion -Wsign-conversion) ở phạm vi component của bạn chứ không áp toàn cục để thư viện IDF của hãng vẫn biên dịch được, và dùng -std=gnu11 nếu tệp có macro GNU của FreeRTOS/IDF; (2) ASan đầy đủ của Clang không có trên phần cứng Xtensa LX7, vì vậy hãy kiểm thử trên Host kết hợp kiểm tra tràn stack, heap poisoning và cấp phát tác vụ tĩnh (xTaskCreateStatic) của IDF.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="ESP-IDF v5.4 Component Strict C11 Configuration"
          titleVi="Cấu hình C11 nghiêm ngặt cho Component ESP-IDF v5.4"
          language="CMake"
          toolchain="ESP-IDF v5.4 · xtensa-esp32s3-elf-gcc"
          level="ESP32-S3 Component"
          code={ESP32_C11_CMD}
          annotations={ESP32_C11_ANNOTATIONS}
        />
      </div>
    ),
  },
];
