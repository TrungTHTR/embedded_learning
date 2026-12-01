import React from 'react';
import { CodeWalkthrough } from '../../components/index.js';

const HOST_CMAKE_TDD = `# CMakeLists.txt — Dual-target seam: pure fw_core runs on Host & MCU
cmake_minimum_required(VERSION 3.22)
project(thermal_guard_tdd LANGUAGES C)

add_library(fw_core STATIC
  src/timeout_math.c
  src/thermal_guard.c
)
target_include_directories(fw_core PUBLIC include)
target_compile_features(fw_core PUBLIC c_std_11)
target_compile_options(fw_core PRIVATE
  -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion
)

# Host test binary links fw_core with deterministic fakes/spies (zero HAL!)
add_executable(test_thermal_guard
  tests/test_thermal_guard.c
  tests/fakes/fake_thermal_io.c
)
target_link_libraries(test_thermal_guard PRIVATE fw_core)
target_compile_options(test_thermal_guard PRIVATE
  -O1 -g -fno-omit-frame-pointer -fsanitize=address,undefined -fno-sanitize-recover=all
)
target_link_options(test_thermal_guard PRIVATE -fsanitize=address,undefined)

enable_testing()
add_test(NAME thermal_guard_host_tdd COMMAND test_thermal_guard)`;

const HOST_CMAKE_ANNOTATIONS = [
  {
    line: 5,
    endLine: 8,
    en: '`fw_core` compiles the exact same `timeout_math.c` and `thermal_guard.c` files shipped to STM32/ESP32—with zero `#ifdef UNIT_TEST` inside them.',
    vi: '`fw_core` biên dịch đúng các tệp `timeout_math.c` và `thermal_guard.c` sẽ nạp lên STM32/ESP32 — hoàn toàn không có `#ifdef UNIT_TEST` bên trong.',
  },
  {
    line: 11,
    endLine: 13,
    en: 'Enforce strict C11 warnings including `-Wdouble-promotion` so Host catches implicit `double` conversions before Cortex-M4F builds.',
    vi: 'Áp dụng cảnh báo C11 nghiêm ngặt kèm `-Wdouble-promotion` để Host bắt lỗi ép kiểu sang `double` ngay trước khi biên dịch cho Cortex-M4F.',
  },
  {
    line: 16,
    endLine: 24,
    en: 'The test executable links `fw_core` with `fake_thermal_io.c` and activates ASan + UBSan (`-fno-sanitize-recover=all`), catching memory and UB bugs in milliseconds.',
    vi: 'Tệp kiểm thử liên kết `fw_core` với `fake_thermal_io.c` và bật ASan + UBSan (`-fno-sanitize-recover=all`), bắt lỗi bộ nhớ và UB trong vài mili-giây.',
  },
];

const STM32_PORT_CODE = `/* ports/stm32_thermal_port.c — Thin hardware adapter (NOT compiled on Host) */
#include "thermal_io.h"
#include "i2c_bus.h"    /* Wrapped LL/HAL interface from L12/L15 */
#include "systick.h"    /* 1 ms tick counter from L08 */

static thermal_status_t stm32_read_temp_mc(void *ctx, int32_t *out_mc) {
  (void)ctx;
  /* Bounded timeout + CRC8 check inside i2c_bus adapter; zero HAL_MAX_DELAY */
  return i2c_bus_read_temp_mc(out_mc);
}

static void stm32_set_heater(void *ctx, bool on) {
  (void)ctx;
  heater_gpio_write(on);
}

const thermal_io_t g_stm32_thermal_io = {
  .ctx = NULL,
  .read_temp_mc = stm32_read_temp_mc,
  .set_heater = stm32_set_heater,
};`;

const STM32_PORT_ANNOTATIONS = [
  {
    line: 1,
    endLine: 4,
    en: 'Hardware adapter files (`ports/`) sit outside `fw_core` and include MCU-specific wrappers (`i2c_bus.h`, `systick.h`), keeping domain code portable.',
    vi: 'Tệp bộ chuyển đổi phần cứng (`ports/`) nằm ngoài `fw_core` và nạp lớp bọc MCU (`i2c_bus.h`, `systick.h`), giữ mã nghiệp vụ khả chuyển.',
  },
  {
    line: 6,
    endLine: 15,
    en: 'Implements the exact `thermal_io_t` seam contract tested on Host, preserving bounded timeouts rather than `HAL_MAX_DELAY`.',
    vi: 'Cài đặt đúng hợp đồng đường nối `thermal_io_t` đã kiểm thử trên Host, giữ nguyên timeout hữu hạn thay cho `HAL_MAX_DELAY`.',
  },
];

const ESP32_UNITY_CODE = `/* test/test_esp_port.c — ESP-IDF v5.4 Unity test component (on-target) */
#include "unity.h"
#include "thermal_guard.h"

TEST_CASE("thermal_guard shuts off heater after 3 timeouts", "[thermal]") {
  /* Same pure C11 guard logic verified on Host, exercised inside ESP-IDF Unity */
  TEST_ASSERT_TRUE(thermal_guard_run_smoke_check());
}`;

const ESP32_UNITY_ANNOTATIONS = [
  {
    line: 1,
    endLine: 8,
    en: 'WORKAROUND for ESP-IDF-coupled code: keep domain modules on Host Clang + ASan first, and wrap ESP-IDF driver tests (`NVS`, `TWAI`, `NimBLE`) inside ESP-IDF Unity `TEST_CASE(...)` suites.',
    vi: 'WORKAROUND cho mã gắn với ESP-IDF: kiểm thử mô-đun nghiệp vụ trên Host Clang + ASan trước, và bọc bài kiểm tra driver ESP-IDF (`NVS`, `TWAI`, `NimBLE`) bằng khung Unity `TEST_CASE(...)` của ESP-IDF.',
  },
];

export const platforms = [
  {
    target: 'host',
    supported: true,
    board: 'PC running WSL2 Ubuntu (x86_64)',
    level: 'Host-portable C11 + CTest',
    sdk: 'Clang + CMake + Ninja + CTest [version not verified]',
    en: 'Host (PC) is the primary TDD execution engine: `fw_core` builds cleanly as pure `-std=c11` with strict warnings and links against deterministic fakes/spies under `CTest` + ASan/UBSan at both `-Og` and `-O2`.',
    vi: 'Host (PC) là động cơ chạy TDD chính: `fw_core` biên dịch thuần `-std=c11` với cờ cảnh báo nghiêm ngặt và liên kết cùng fake/spy tất định dưới `CTest` + ASan/UBSan ở cả `-Og` và `-O2`.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="Host CMakeLists.txt Seam & Sanitizer Test Target"
          titleVi="CMakeLists.txt trên Host cho Đường nối Kiểm thử & Sanitizer"
          language="CMake"
          toolchain="CMake >= 3.22 + Ninja + Clang C11 [version not verified]"
          level="Host (PC)"
          code={HOST_CMAKE_TDD}
          annotations={HOST_CMAKE_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'stm32f446re',
    supported: true,
    hasWorkaround: false,
    board: 'ST Nucleo-F446RE (MB1136)',
    level: 'Bare-metal registers (Phase 2) / LL-HAL wrapper (Phase 3)',
    sdk: 'arm-none-eabi-gcc 15.2 (-std=gnu11 for ports, -std=c11 for core)',
    en: 'On STM32F446RE, `CTest` does not run on-chip; instead, the exact `fw_core` `.c` files compile unmodified with `arm-none-eabi-gcc 15.2` and link against thin `ports/stm32_*.c` adapters implementing the same `.h` seam (`-std=gnu11` when CMSIS headers are included). Real electrical timing and ISR latency are verified separately on hardware (`L13`, `G2`–`G4`).',
    vi: 'Trên STM32F446RE, `CTest` không chạy trực tiếp trên chip; thay vào đó, chính xác các tệp `.c` của `fw_core` được biên dịch nguyên vẹn bằng `arm-none-eabi-gcc 15.2` và liên kết với bộ chuyển đổi mỏng `ports/stm32_*.c` cài đặt cùng giao diện `.h` (`-std=gnu11` khi nạp header CMSIS). Định thời điện và độ trễ ngắt được nghiệm thu riêng trên phần cứng (`L13`, `G2`–`G4`).',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="STM32 Hardware Adapter Implementing thermal_io_t"
          titleVi="Bộ chuyển đổi Phần cứng STM32 cài đặt thermal_io_t"
          language="C11 / GNU11"
          toolchain="arm-none-eabi-gcc 15.2 (-std=gnu11)"
          level="Bare-metal / LL-HAL Adapter"
          code={STM32_PORT_CODE}
          annotations={STM32_PORT_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'esp32s3',
    supported: true,
    hasWorkaround: true,
    board: 'ESP32-S3-DevKitC-1 (ESP32-S3-WROOM-1-N16R8)',
    level: 'ESP-IDF (C)',
    sdk: 'ESP-IDF v5.4 (C11 + Unity component)',
    en: 'ESP32-S3 shares portable `fw_core` C11 modules tested on Host first. WORKAROUND for ESP-IDF-specific drivers (`NVS`, `TWAI`, `NimBLE`): ESP-IDF v5.4 bundles the Unity test framework (`TEST_CASE` run on-target via `idf.py flash monitor`, or ESP-IDF Linux host target preview `--preview set-target linux` — Verify exact support for your driver component).',
    vi: 'ESP32-S3 dùng chung các mô-đun C11 `fw_core` đã kiểm thử trên Host trước. GIẢI PHÁP THAY THẾ (WORKAROUND) cho các driver đặc thù ESP-IDF (`NVS`, `TWAI`, `NimBLE`): ESP-IDF v5.4 tích hợp sẵn bộ kiểm thử Unity (`TEST_CASE` chạy trên chip qua `idf.py flash monitor`, hoặc đích Linux host preview `--preview set-target linux` — Verify mức hỗ trợ chính xác theo từng thành phần).',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="ESP-IDF Unity Test Case Wrapper (Target Workaround)"
          titleVi="Bọc Ca kiểm thử Unity trên ESP-IDF (Workaround cho chip đích)"
          language="C11"
          toolchain="ESP-IDF v5.4 (Unity component) [version not verified]"
          level="ESP-IDF (C)"
          code={ESP32_UNITY_CODE}
          annotations={ESP32_UNITY_ANNOTATIONS}
        />
      </div>
    ),
  },
];
