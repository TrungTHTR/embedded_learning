import React from 'react';
import {
  BilingualText,
  Callout,
  Figure,
  GlossaryTerm,
  PredictBox,
} from '../../components/index.js';

const EXAMPLE_1_CODE = `#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>

/* Production module under test: zero hardware headers, zero malloc. */
static bool timeout_is_expired(uint32_t start_ms, uint32_t now_ms, uint32_t limit_ms) {
  /* Unsigned subtraction wraps modulo 2^32 cleanly per ISO C11 6.2.5. */
  const uint32_t elapsed_ms = (uint32_t)(now_ms - start_ms);
  return elapsed_ms >= limit_ms;
}

#define ASSERT_EQ_BOOL(expected, actual, failures) do { \\
  if ((expected) != (actual)) { \\
    (failures)++; \\
    (void)printf("FAIL line %d: expected %d, got %d\\n", \\
                 __LINE__, (int)(expected), (int)(actual)); \\
  } \\
} while (0)

int main(void) {
  uint32_t failures = 0u;
  /* 1. Happy path */
  ASSERT_EQ_BOOL(false, timeout_is_expired(1000u, 1050u, 100u), failures);
  /* 2. Exact boundary */
  ASSERT_EQ_BOOL(true,  timeout_is_expired(1000u, 1100u, 100u), failures);
  /* 3. Pre-wrap false-trigger check (start + 100 wraps, only 32 ms elapsed) */
  ASSERT_EQ_BOOL(false, timeout_is_expired(0xFFFFFFC0u, 0xFFFFFFE0u, 100u), failures);
  /* 4. Post-wrap expiration (16 ms before 0 + 96 ms after 0 = 112 ms) */
  ASSERT_EQ_BOOL(true,  timeout_is_expired(0xFFFFFFF0u, 0x00000060u, 100u), failures);
  return (failures == 0u) ? 0 : 1;
}`;

const EXAMPLE_1_ANNOTATIONS = [
  {
    line: 6,
    endLine: 10,
    en: 'Subtracting `(uint32_t)(now_ms - start_ms)` leverages well-defined unsigned modulo-2^32 arithmetic (`ISO C11 6.2.5`), avoiding false triggers when `start_ms + limit_ms` wraps.',
    vi: 'Phép trừ `(uint32_t)(now_ms - start_ms)` tận dụng số học modulo 2^32 không dấu chuẩn (`ISO C11 6.2.5`), tránh kích hoạt sớm khi `start_ms + limit_ms` bị tràn.',
  },
  {
    line: 12,
    endLine: 18,
    en: 'A 7-line `do { ... } while (0)` assertion macro provides zero-dependency unit testing under `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion`.',
    vi: 'Macro khẳng định `do { ... } while (0)` ngắn gọn giúp kiểm thử đơn vị không cần thư viện ngoài dưới bộ cờ `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion`.',
  },
  {
    line: 26,
    endLine: 29,
    en: 'Boundary and 49.7-day wrap-around vectors (`0xFFFFFFC0u`, `0xFFFFFFF0u` -> `0x00000060u`) expose bugs that happy-path tests around `1000u` miss completely.',
    vi: 'Các vector biên và quay vòng 49,7 ngày (`0xFFFFFFC0u`, `0xFFFFFFF0u` -> `0x00000060u`) vạch trần lỗi mà các bài test quanh `1000u` bỏ sót hoàn toàn.',
  },
];

const EXAMPLE_2_CODE = `#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

typedef enum {
  THERMAL_OK = 0,
  THERMAL_ERR_TIMEOUT = -2
} thermal_status_t;

/* Hardware seam: domain logic calls this table rather than HAL/registers. */
typedef struct {
  void *ctx;
  thermal_status_t (*read_temp_mc)(void *ctx, int32_t *out_mc);
  void (*set_heater)(void *ctx, bool on);
} thermal_io_t;

typedef struct {
  bool heater_on;
  uint8_t err_streak;
} thermal_guard_t;

void thermal_guard_step(thermal_guard_t *state, const thermal_io_t *io) {
  if (state == NULL || io == NULL || io->read_temp_mc == NULL || io->set_heater == NULL) {
    return;
  }
  int32_t temp_mc = 0;
  if (io->read_temp_mc(io->ctx, &temp_mc) != THERMAL_OK) {
    if (state->err_streak < UINT8_MAX) {
      state->err_streak++;
    }
    if (state->err_streak >= 3u) {
      state->heater_on = false;
      io->set_heater(io->ctx, false);
    }
    return;
  }
  state->err_streak = 0u;
  if (temp_mc >= 80000) {
    state->heater_on = false;
  } else if (temp_mc <= 78000) {
    state->heater_on = true;
  }
  io->set_heater(io->ctx, state->heater_on);
}

/* Host Fake + Spy context allocated statically inside unit test. */
typedef struct {
  thermal_status_t next_status;
  int32_t next_temp_mc;
  uint32_t spy_set_calls;
  bool spy_last_heater;
} fake_io_ctx_t;

static thermal_status_t fake_read(void *ctx, int32_t *out_mc) {
  fake_io_ctx_t *f = (fake_io_ctx_t *)ctx;
  *out_mc = f->next_temp_mc;
  return f->next_status;
}

static void spy_set_heater(void *ctx, bool on) {
  fake_io_ctx_t *f = (fake_io_ctx_t *)ctx;
  f->spy_set_calls++;
  f->spy_last_heater = on;
}

int main(void) {
  static fake_io_ctx_t fake = { THERMAL_ERR_TIMEOUT, 0, 0u, true };
  static thermal_guard_t guard = { true, 0u };
  const thermal_io_t io = { &fake, fake_read, spy_set_heater };

  thermal_guard_step(&guard, &io); /* streak = 1 */
  thermal_guard_step(&guard, &io); /* streak = 2 */
  thermal_guard_step(&guard, &io); /* streak = 3 -> Spy must see false! */

  return (!guard.heater_on && fake.spy_set_calls == 1u && !fake.spy_last_heater) ? 0 : 1;
}`;

const EXAMPLE_2_ANNOTATIONS = [
  {
    line: 11,
    endLine: 15,
    en: '`thermal_io_t` is the hardware seam: `ctx` holds caller state (fake struct on Host, hardware handle on MCU) with zero global variables.',
    vi: '`thermal_io_t` là đường nối phần cứng: `ctx` giữ trạng thái bên gọi (struct fake trên Host, handle phần cứng trên MCU) mà không cần biến toàn cục.',
  },
  {
    line: 22,
    endLine: 44,
    en: 'Pure C11 domain logic uses integer millidegrees (`int32_t temp_mc`, zero `double`) and shuts the heater off deterministically after 3 consecutive read failures.',
    vi: 'Logic nghiệp vụ C11 thuần dùng đơn vị số nguyên mili-độ (`int32_t temp_mc`, không dùng `double`) và ngắt bộ sưởi an toàn sau 3 lỗi đọc liên tiếp.',
  },
  {
    line: 47,
    endLine: 64,
    en: '`fake_read` acts as a Stub/Fake feeding controlled faults (`THERMAL_ERR_TIMEOUT`), while `spy_set_heater` acts as a Spy recording call count and final argument.',
    vi: '`fake_read` đóng vai Stub/Fake bơm lỗi có kiểm soát (`THERMAL_ERR_TIMEOUT`), còn `spy_set_heater` đóng vai Spy ghi lại số lần gọi và đối số cuối.',
  },
  {
    line: 66,
    endLine: 75,
    en: 'All test objects use static storage (`zero malloc`) and verify exact fail-safe shutoff in microseconds on Host with ASan + UBSan.',
    vi: 'Mọi đối tượng test đều cấp phát tĩnh (`không malloc`) và kiểm chứng ngắt an toàn trong vài micro-giây trên Host với ASan + UBSan.',
  },
];

const LEGEND_SEAM = [
  { colorVar: 'var(--status-pass)', dashed: false, en: 'Unchanged Pure C11 Domain Core', vi: 'Lõi Nghiệp vụ C11 Thuần Không Đổi' },
  { colorVar: 'var(--wire-clock)', dashed: true, en: 'Hardware Seam (.h Interface)', vi: 'Đường nối Phần cứng (Giao diện .h)' },
  { colorVar: 'var(--wire-signal)', dashed: false, en: 'Host Test Doubles (Fake / Stub / Spy)', vi: 'Bản thế Test trên Host (Fake / Stub / Spy)' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Target MCU Drivers (STM32 / ESP32)', vi: 'Trình điều khiển MCU Đích (STM32 / ESP32)' },
];

export const content = {
  estimatedMinutes: 80,
  objectives: [
    {
      en: 'After this lesson you can run a disciplined Red → Green → Refactor TDD loop on Host (`WSL2 + Clang + ASan/UBSan + CTest`) to catch logic, wrap-around, and memory bugs before flashing hardware.',
      vi: 'Sau bài này bạn có thể chạy chu trình TDD Đỏ → Xanh → Tái cấu trúc kỷ luật trên Host (`WSL2 + Clang + ASan/UBSan + CTest`) để bắt lỗi logic, quay vòng bộ đếm và bộ nhớ trước khi nạp mạch.',
    },
    {
      en: 'After this lesson you can decouple firmware algorithms from MCU registers using clean C11 hardware seams (link-time ports or `ops` + `ctx` function-pointer structs) without `#ifdef UNIT_TEST` inside business logic.',
      vi: 'Sau bài này bạn có thể tách thuật toán firmware khỏi thanh ghi vi điều khiển bằng đường nối phần cứng C11 sạch (port lúc liên kết hoặc struct con trỏ hàm `ops` + `ctx`) mà không chèn `#ifdef UNIT_TEST` vào mã nghiệp vụ.',
    },
    {
      en: 'After this lesson you can build deterministic Stubs, Spies, and Fakes in static C11 to test boundary values (`0`, `1`, `MAX`, `UINT32_MAX` wrap-around) and inject sensor/bus faults (`NACK`, `TIMEOUT`) on PC.',
      vi: 'Sau bài này bạn có thể viết Stub, Spy và Fake tất định bằng C11 tĩnh để kiểm thử các giá trị biên (`0`, `1`, `MAX`, quay vòng `UINT32_MAX`) và tiêm lỗi cảm biến/bus (`NACK`, `TIMEOUT`) trên PC.',
    },
    {
      en: 'After this lesson you can state clearly what Host TDD proves (pure logic, state machines, serialization, memory safety) versus what still requires real hardware (`[HW]` electrical waveforms, ISR timing, clock tree).',
      vi: 'Sau bài này bạn có thể phân biệt rành mạch phần Host TDD chứng minh được (logic thuần, máy trạng thái, đóng gói byte, an toàn bộ nhớ) với phần vẫn cần phần cứng thật (`[HW]` dạng sóng điện, định thời ISR, cây xung nhịp).',
    },
  ],

  backgrounds: [
    {
      titleEn: 'Unit Tests and Assertions (Starting from Zero)',
      titleVi: 'Kiểm thử Đơn vị (Unit Test) và Khẳng định (Assertion)',
      children: (
        <div>
          <BilingualText
            en="A unit test is a small, automated C function on your PC that calls one firmware module (`unit under test`) with known inputs and checks that the outputs match expectations using an assertion (`ASSERT_EQ`)."
            vi="Kiểm thử đơn vị (unit test) là một hàm C tự động cỡ nhỏ chạy trên PC, gọi đúng một mô-đun firmware (`đối tượng kiểm thử`) với đầu vào biết trước và kiểm tra đầu ra bằng câu khẳng định (`assertion`, ví dụ `ASSERT_EQ`)."
          />
          <BilingualText
            en="Instead of manually typing commands over UART every time you edit one line of code, `CTest` runs dozens of assertions in under 1 second and returns exit code `0` only if every check passes."
            vi="Thay vì gõ tay lệnh qua UART mỗi lần sửa một dòng mã, `CTest` chạy hàng chục phép khẳng định trong chưa đầy 1 giây và chỉ trả về mã thoát `0` khi mọi kiểm tra đều đạt."
          />
        </div>
      ),
    },
    {
      titleEn: 'C Function Pointers and Interface Structs (`ops` + `ctx`)',
      titleVi: 'Con trỏ Hàm trong C và Struct Giao diện (`ops` + `ctx`)',
      children: (
        <div>
          <BilingualText
            en="In C, a variable can store the memory address of a function, called a function pointer: `int32_t (*read_fn)(void *ctx)`. Putting function pointers inside a `struct` lets your firmware algorithm call `io->read_fn(io->ctx)` without knowing whether `read_fn` talks to a real STM32 I2C sensor or a test fake array on your laptop."
            vi="Trong C, một biến có thể giữ địa chỉ bộ nhớ của một hàm, gọi là con trỏ hàm (function pointer): `int32_t (*read_fn)(void *ctx)`. Đặt các con trỏ hàm vào trong một `struct` cho phép thuật toán firmware gọi `io->read_fn(io->ctx)` mà không cần biết `read_fn` đang đọc cảm biến I2C thật trên STM32 hay mảng giả lập trên máy tính."
          />
          <BilingualText
            en="The accompanying `void *ctx` (`context pointer`) passes caller-owned state cleanly into the callback so neither fakes nor hardware drivers need shared global variables."
            vi="Con trỏ `void *ctx` (`con trỏ ngữ cảnh`) đi kèm giúp truyền trạng thái do bên gọi sở hữu vào hàm callback mà cả fake lẫn driver phần cứng đều không cần biến toàn cục."
          />
        </div>
      ),
    },
    {
      titleEn: 'Link-Time Seams vs Runtime Function-Pointer Seams',
      titleVi: 'Đường nối Lúc Liên kết (Link-Time) so với Đường nối Con trỏ Hàm (Runtime)',
      children: (
        <div>
          <BilingualText
            en="A seam is the boundary where you swap real hardware for a test double without editing the module under test. A link-time seam declares a prototype in a `.h` file (e.g. `hal_i2c_read()`) and links `stm32_i2c.c` for the MCU build versus `fake_i2c.c` for the Host test build."
            vi="Đường nối (seam) là ranh giới nơi bạn tráo phần cứng thật bằng bản thế kiểm thử mà không sửa mã nguồn mô-đun đang kiểm thử. Đường nối lúc liên kết khai báo nguyên mẫu hàm trong tệp `.h` (ví dụ `hal_i2c_read()`) rồi liên kết `stm32_i2c.c` khi dựng cho MCU và `fake_i2c.c` khi dựng test trên Host."
          />
          <BilingualText
            en="A function-pointer seam passes a `struct` of callbacks (like `thermal_io_t`) as an argument, allowing each individual test case inside one executable to swap behaviors dynamically."
            vi="Đường nối con trỏ hàm truyền một `struct` chứa các hàm callback (như `thermal_io_t`) qua tham số, giúp từng ca kiểm thử riêng lẻ trong cùng tệp chạy có thể đổi hành vi tức thì."
          />
        </div>
      ),
    },
  ],

  whyItMatters: (
    <div>
      <BilingualText
        en="Real Firmware Problem: A 1-millisecond `uint32_t` system tick counter wraps from `0xFFFFFFFF` back to `0x00000000` every `49.7` days (`2^32 ms ≈ 49.71 days`). Waiting 49.7 days on a real STM32 bench to see if your timeout formula breaks—or physically shorting `SDA` to `GND` 100 times for every refactor—is impossibly slow."
        vi="Vấn đề thực tế trong Firmware: Bộ đếm tick hệ thống `uint32_t` chu kỳ 1 mili-giây sẽ quay vòng từ `0xFFFFFFFF` về `0x00000000` sau mỗi `49,7` ngày (`2^32 ms ≈ 49,71 ngày`). Chờ 49,7 ngày trên mạch STM32 thật để xem công thức timeout có lỗi hay không — hoặc chập tay chân `SDA` xuống `GND` 100 lần sau mỗi lần sửa mã — là bất khả thi."
      />
      <BilingualText
        en="Host-side Test-Driven Development (TDD) solves this by letting you drive `49.7`-day wrap-around timestamps (`0xFFFFFFF0 -> 0x00000060`) and inject three consecutive I2C bus timeouts in `< 5 ms` on your PC before flashing a single byte."
        vi="Phát triển hướng kiểm thử trên Host (Host-side TDD) giải quyết vấn đề này bằng cách cho phép bạn đẩy thẳng các mốc thời gian quay vòng `49,7` ngày (`0xFFFFFFF0 -> 0x00000060`) và tiêm ba lỗi timeout I2C liên tiếp chỉ trong `< 5 ms` trên PC trước khi nạp một byte nào lên chip."
      />
      <Callout
        type="info"
        titleEn="Everyday Analogy: Automotive ABS Bench Rig vs Highway Crash Testing"
        titleVi="Phép so sánh đời thường: Bệ thử Phanh ABS trong Xưởng so với Thử Xe ngoài Cao tốc"
        en="Automotive engineers do not validate anti-lock braking software by driving a real car into an icy highway wall after every code tweak. They mount the exact ABS control unit onto a bench rig that feeds simulated wheel-lock pulses (`Fake`) and measures brake-valve commands (`Spy`) deterministically—then run final track tests on real asphalt (`[HW]`)."
        vi="Kỹ sư ô tô không kiểm chứng phần mềm chống bó cứng phanh ABS bằng cách lái xe thật lao lên mặt đường đóng băng sau mỗi lần sửa mã. Họ gắn bộ điều khiển ABS lên bệ thử cung cấp xung khóa bánh giả lập (`Fake`) và đo lệnh đóng mở van phanh (`Spy`) tất định — rồi mới chạy thử nghiệm thu trên đường nhựa thật (`[HW]`)."
      />
      <Callout
        type="remember"
        lessonId="L01"
        en="Remember L01? Host Clang + ASan/UBSan checks ONLY the lines and offsets your tests actually execute—TDD provides the boundary inputs so ASan can guard every path."
        vi="Nhớ bài L01? Clang + ASan/UBSan trên Host CHỈ kiểm tra những dòng lệnh và chỉ số mà ca test thực sự chạy qua — TDD cung cấp đầu vào biên để ASan bảo vệ mọi nhánh."
      />
      <Callout
        type="remember"
        lessonId="L03"
        en="Remember L03? Keeping business logic in strict C11 (zero malloc, fixed-width types, zero MCU register macros) is what makes Host TDD compilation possible."
        vi="Nhớ bài L03? Giữ logic nghiệp vụ bằng C11 nghiêm ngặt (không malloc, kiểu độ rộng cố định, không macro thanh ghi MCU) chính là điều kiện giúp biên dịch TDD trên Host thành công."
      />
    </div>
  ),

  coreConcept: (
    <div>
      {/* Sub-concept 4.1 */}
      <h3>
        <BilingualText
          en="4.1 The Red → Green → Refactor Cycle for Embedded C11"
          vi="4.1 Chu trình Đỏ (Red) → Xanh (Green) → Tái cấu trúc (Refactor) cho C11 Nhúng"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? Test-Driven Development (<GlossaryTerm term='TDD' enDef='Writing a failing test before production code, making it pass cleanly, then refactoring.' viDef='Viết bài test thất bại trước mã sản phẩm, sửa cho test xanh rồi tái cấu trúc gọn gàng.'>TDD</GlossaryTerm>) writes an executable specification first, preventing untested edge cases and untestable hardware coupling from sneaking into firmware."
        vi="Nó là gì & giải quyết vấn đề gì? Phát triển hướng kiểm thử (<GlossaryTerm term='TDD' enDef='Writing a failing test before production code, making it pass cleanly, then refactoring.' viDef='Viết bài test thất bại trước mã sản phẩm, sửa cho test xanh rồi tái cấu trúc gọn gàng.'>TDD</GlossaryTerm>) viết đặc tả chạy được trước tiên, ngăn ngừa các ca biên bị bỏ sót và ngăn logic bị trói chặt vào thanh ghi phần cứng."
      />
      <BilingualText
        en="Layer 1 (Intuition): Like designing a padlock key-slot specification first and verifying that a blank metal strip fails to turn it (`Red`), before cutting the exact teeth (`Green`) and polishing the edges (`Refactor`)."
        vi="Tầng 1 (Trực giác): Giống việc tạo khuôn kiểm tra ổ khóa trước và xác nhận thanh kim loại trơn không mở được (`Đỏ`), rồi mới cắt răng chìa khóa chuẩn (`Xanh`) và mài nhẵn (`Tái cấu trúc`)."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Write one small C11 test asserting a single requirement (e.g., 49.7-day wrap boundary); (2) Run `ctest` and observe it FAIL (`Red`)—proving the test itself is wired and capable of catching bugs; (3) Write minimal strict C11 (`zero malloc`, `-Wall -Wextra -Werror -Wconversion -Wsign-conversion`, ASan/UBSan) until `ctest` passes (`Green`); (4) Refactor names or duplicated logic, then re-run `ctest` at both `-Og` and `-O2`."
        vi="Tầng 2 (Cơ chế): (1) Viết một ca test C11 nhỏ khẳng định đúng một yêu cầu (ví dụ biên quay vòng 49,7 ngày); (2) Chạy `ctest` và xác nhận nó THẤT BẠI (`Đỏ`) — chứng minh bài test thực sự được nối và bắt được lỗi; (3) Viết mã C11 nghiêm ngặt tối thiểu (`không malloc`, `-Wall -Wextra -Werror -Wconversion -Wsign-conversion`, ASan/UBSan) cho tới khi `ctest` đạt (`Xanh`); (4) Tái cấu trúc tên hàm/đoạn lặp, rồi chạy lại `ctest` ở cả `-Og` và `-O2`."
      />
      <BilingualText
        en="What goes wrong? Skipping the `Red` verification step or writing only happy-path tests (`1000 -> 1050 ms`) creates false confidence: broken tests or wrap-around flaws pass quietly until field deployment."
        vi="Sai ở đâu thì hỏng? Bỏ qua bước kiểm chứng `Đỏ` hoặc chỉ viết test đường thẳng (`1000 -> 1050 ms`) tạo cảm giác an toàn giả: bài test hỏng hoặc lỗi tràn số vẫn báo xanh cho đến khi thiết bị chạy thực tế."
      />

      <Figure
        number="Fig 1"
        titleEn="Embedded Host TDD Loop: Red → Green → Refactor with ASan + UBSan"
        titleVi="Vòng lặp TDD Nhúng trên Host: Đỏ → Xanh → Tái cấu trúc kèm ASan + UBSan"
        captionEn="Every increment verifies failure first (Red), passes strict C11 + sanitizers (Green), and stays verified at both -Og and -O2 after cleanup (Refactor)."
        captionVi="Mỗi bước tăng tiến đều kiểm chứng thất bại trước (Red), vượt qua C11 nghiêm ngặt + sanitizer (Green), và giữ xanh ở cả -Og lẫn -O2 sau khi dọn mã (Refactor)."
        altEn="Three-stage state diagram showing Red (write failing boundary/fault test, verify failure), Green (write strict C11 logic passing CTest + ASan/UBSan), and Refactor (clean structure and re-run at -Og and -O2)."
        altVi="Sơ đồ ba bước thể hiện Đỏ (viết test biên/tiêm lỗi và xác nhận thất bại), Xanh (viết C11 nghiêm ngặt vượt qua CTest + ASan/UBSan), và Tái cấu trúc (làm sạch mã và chạy lại ở -Og và -O2)."
        legend={[
          { colorVar: 'var(--wire-fault)', dashed: false, en: 'RED: Failing Test / Bug Exposed', vi: 'ĐỎ: Ca test thất bại / Phơi bày lỗi' },
          { colorVar: 'var(--status-pass)', dashed: false, en: 'GREEN: Strict C11 + ASan/UBSan Pass', vi: 'XANH: Đạt C11 Nghiêm ngặt + ASan/UBSan' },
          { colorVar: 'var(--wire-signal)', dashed: false, en: 'REFACTOR: Clean Code & Re-test (-Og/-O2)', vi: 'TÁI CẤU TRÚC: Dọn mã & Chạy lại (-Og/-O2)' },
        ]}
        source={{ docId: 'CMAKE-DOCS', title: 'CMake & CTest Documentation', section: 'Testing with CTest', status: 'Cited', url: 'https://cmake.org/' }}
      >
        <svg width="700" height="190" viewBox="0 0 700 190">
          <rect x="20" y="34" width="186" height="114" rx="8" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" strokeWidth="2" />
          <text x="34" y="58" fill="var(--text-primary)" fontSize="13" fontWeight="800">1. RED (Fail First)</text>
          <text x="34" y="80" fill="var(--text-secondary)" fontSize="10.5">Write boundary / fault test</text>
          <text x="34" y="98" fill="var(--text-secondary)" fontSize="10.5">Confirm `ctest` fails</text>
          <text x="34" y="116" fill="var(--text-secondary)" fontSize="10.5">for the expected reason</text>

          <line x1="206" y1="90" x2="252" y2="90" stroke="var(--wire-signal)" strokeWidth="2.5" />
          <polygon points="252,90 243,85 243,95" fill="var(--wire-signal)" />

          <rect x="256" y="34" width="192" height="114" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="2" />
          <text x="270" y="58" fill="var(--text-primary)" fontSize="13" fontWeight="800">2. GREEN (Minimal C11)</text>
          <text x="270" y="80" fill="var(--text-secondary)" fontSize="10.5">Zero malloc, explicit widths</text>
          <text x="270" y="98" fill="var(--text-secondary)" fontSize="10.5">-Werror -Wconversion</text>
          <text x="270" y="116" fill="var(--text-secondary)" fontSize="10.5">ASan + UBSan pass</text>

          <line x1="448" y1="90" x2="494" y2="90" stroke="var(--wire-signal)" strokeWidth="2.5" />
          <polygon points="494,90 485,85 485,95" fill="var(--wire-signal)" />

          <rect x="498" y="34" width="186" height="114" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="2" />
          <text x="512" y="58" fill="var(--text-primary)" fontSize="13" fontWeight="800">3. REFACTOR</text>
          <text x="512" y="80" fill="var(--text-secondary)" fontSize="10.5">Remove duplication</text>
          <text x="512" y="98" fill="var(--text-secondary)" fontSize="10.5">Re-run `ctest` (-Og &amp; -O2)</text>
          <text x="512" y="116" fill="var(--text-secondary)" fontSize="10.5">Zero warnings, 0 leaks</text>

          <path d="M 591 148 L 591 172 L 113 172 L 113 148" fill="none" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="5 3" />
          <polygon points="113,148 108,157 118,157" fill="var(--border-strong)" />
          <text x="275" y="167" fill="var(--text-muted)" fontSize="10">Next requirement / edge case</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 1 */}
      <PredictBox
        id="L04-pred-1"
        promptEn={'Suppose `thermal_guard.c` includes `#include "stm32f4xx_hal.h"` and calls `HAL_I2C_Mem_Read()` directly inside `thermal_guard_step()`. You wrap that call in `#ifdef UNIT_TEST ... #else ... #endif` so `Clang` on WSL2 compiles. What hidden risk remains?'}
        promptVi={'Giả sử `thermal_guard.c` nạp `#include "stm32f4xx_hal.h"` và gọi thẳng `HAL_I2C_Mem_Read()` trong `thermal_guard_step()`. Bạn bọc lệnh đó trong `#ifdef UNIT_TEST ... #else ... #endif` để `Clang` trên WSL2 biên dịch được. Rủi ro tiềm ẩn nào vẫn còn?'}
        mode="choice"
        options={[
          {
            id: 'diverge',
            en: 'Host TDD never compiles or tests the `#else` production branch, so bugs, wrong register/buffer parameters, or behavior differences in `#else` ship untested to the STM32.',
            vi: 'TDD trên Host không bao giờ biên dịch hay chạy thử nhánh `#else` sản phẩm, nên lỗi logic hoặc sai tham số trong `#else` sẽ lọt thẳng lên STM32 chưa qua kiểm chứng.',
          },
          {
            id: 'faster',
            en: 'Zero risk—`Clang` always validates inactive `#else` blocks during unit-test runs.',
            vi: 'Không có rủi ro — `Clang` luôn kiểm tra các khối `#else` không hoạt động khi chạy unit test.',
          },
        ]}
        revealEn="Answer (a): Preprocessing strips `#else` before the compiler checks types or executes tests. Replacing `#ifdef UNIT_TEST` with a clean port seam lets Host and MCU compile the exact same `.c` domain logic."
        revealVi="Đáp án (a): Bộ tiền xử lý xóa sạch khối `#else` trước khi trình biên dịch kiểm kiểu hoặc chạy test. Thay `#ifdef UNIT_TEST` bằng đường nối giao diện sạch giúp cả Host và MCU biên dịch đúng cùng một đoạn mã nghiệp vụ."
      />

      {/* Sub-concept 4.2 */}
      <h3>
        <BilingualText
          en="4.2 Hardware Seams and Test Doubles: Stub, Spy, and Fake"
          vi="4.2 Đường nối Phần cứng (Seam) và Các Bản thế Kiểm thử: Stub, Spy và Fake"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? A hardware <GlossaryTerm term='Hardware Seam' enDef='A clean C interface separating hardware-independent logic from MCU register/HAL calls.' viDef='Giao diện C sạch tách biệt logic độc lập phần cứng khỏi lệnh gọi thanh ghi hoặc HAL của MCU.'>seam</GlossaryTerm> splits your firmware into portable domain code (`.c`) and thin target adapters (`ports/*.c`). At test time, three lightweight test doubles plug into that seam without `malloc()`:"
        vi="Nó là gì & giải quyết vấn đề gì? Một <GlossaryTerm term='Hardware Seam' enDef='A clean C interface separating hardware-independent logic from MCU register/HAL calls.' viDef='Giao diện C sạch tách biệt logic độc lập phần cứng khỏi lệnh gọi thanh ghi hoặc HAL của MCU.'>đường nối phần cứng (seam)</GlossaryTerm> chia firmware thành mã nghiệp vụ khả chuyển (`.c`) và bộ chuyển đổi đích mỏng (`ports/*.c`). Khi kiểm thử, ba loại bản thế tĩnh sau lắp vào đường nối đó mà không cần `malloc()`:"
      />
      <ul>
        <li>
          <BilingualText
            en="Stub: Feeds fixed, canned return values into the module (e.g. always returning `THERMAL_ERR_TIMEOUT` to trigger error handling)."
            vi="Stub: Trả về giá trị cố định dựng sẵn cho mô-đun (ví dụ luôn trả `THERMAL_ERR_TIMEOUT` để kích hoạt nhánh xử lý lỗi)."
          />
        </li>
        <li>
          <BilingualText
            en="Spy: Records outgoing calls and arguments (`call_count++`, `last_heater = on`) so the test asserts side effects."
            vi="Spy: Ghi lại số lần gọi và đối số đầu ra (`call_count++`, `last_heater = on`) để bài test khẳng định tác động ra ngoài."
          />
        </li>
        <li>
          <BilingualText
            en="Fake: Implements a lightweight, deterministic working model in static RAM (for example an in-memory 256-byte EEPROM/Flash byte array for `L16` page-split tests)."
            vi="Fake: Cài đặt mô hình hoạt động nhẹ, tất định ngay trên RAM tĩnh (ví dụ mảng byte 256 byte giả lập Flash/EEPROM cho bài test cắt trang của `L16`)."
          />
        </li>
      </ul>
      <BilingualText
        en="Layer 1 (Intuition): Think of a standard 3-prong wall socket (`thermal_io_t`). Your kettle (`thermal_guard.c`) plugs identically into a home outlet (`STM32 I2C`) or a lab voltage simulator (`Host Fake + Spy`) without rewiring inside the kettle."
        vi="Tầng 1 (Trực giác): Hãy xem giao diện `thermal_io_t` như ổ cắm 3 chấu tiêu chuẩn. Ấm đun nước (`thermal_guard.c`) cắm vừa cả ổ điện ở nhà (`I2C STM32`) lẫn bộ tạo điện áp mô phỏng trong phòng thí nghiệm (`Fake + Spy trên Host`) mà không phải tháo ruột ấm ra nối lại dây."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Define a pure `.h` contract (`thermal_io_t` with `ctx`, `read_temp_mc`, `set_heater`); (2) Compile `thermal_guard.c` once into static library `fw_core` (`-std=c11`); (3) On Host `CTest`, pass `&fake_ctx` + `fake_read` + `spy_set_heater`; (4) On STM32/ESP32, pass the real `ports/` adapter implementing the same `thermal_io_t`."
        vi="Tầng 2 (Cơ chế): (1) Định nghĩa hợp đồng `.h` thuần (`thermal_io_t` gồm `ctx`, `read_temp_mc`, `set_heater`); (2) Biên dịch `thermal_guard.c` vào thư viện tĩnh `fw_core` (`-std=c11`); (3) Khi chạy `CTest` trên Host, truyền `&fake_ctx` + `fake_read` + `spy_set_heater`; (4) Trên STM32/ESP32, truyền bộ chuyển đổi `ports/` thật cài đặt cùng `thermal_io_t`."
      />
      <BilingualText
        en="What goes wrong? Over-complicated mocks with dynamic allocation (`malloc`) or fragile call-order scripts break on harmless refactors and hide real static-memory behavior."
        vi="Sai ở đâu thì hỏng? Lạm dụng mock phức tạp có cấp phát động (`malloc`) hoặc kịch bản kiểm tra thứ tự gọi cứng nhắc sẽ dễ gãy khi tái cấu trúc vô hại và che lấp hành vi bộ nhớ tĩnh thật."
      />

      <Figure
        number="Fig 2"
        titleEn="Dual-Target Seam Architecture: Identical Domain Core on Host and MCU"
        titleVi="Kiến trúc Đường nối Hai Đích: Lõi Nghiệp vụ Giống hệt nhau trên Host và MCU"
        captionEn="Both Host CTest and Target MCU link the exact same pure C11 domain files behind a clean .h seam—zero #ifdef UNIT_TEST in domain logic."
        captionVi="Cả CTest trên Host lẫn MCU đích đều liên kết chính xác cùng tệp nghiệp vụ C11 thuần qua đường nối .h sạch — không có #ifdef UNIT_TEST trong logic."
        altEn="Architecture diagram showing pure C11 domain core connecting across a dashed .h hardware seam either upward to Host CTest fakes/spies or downward to STM32/ESP32 peripheral ports."
        altVi="Sơ đồ kiến trúc cho thấy lõi nghiệp vụ C11 thuần nối qua đường nối .h nét đứt tới Fake/Spy trên Host hoặc trình điều khiển ngoại vi trên STM32/ESP32."
        legend={LEGEND_SEAM}
        source={{ docId: 'ISO-C11', title: 'ISO/IEC 9899:2011 C Standard', section: '6.3.2.3 / 6.7.2.1 Function pointers & structs', status: 'Cited', url: 'https://www.open-std.org/jtc1/sc22/wg14/' }}
      >
        <svg width="700" height="210" viewBox="0 0 700 210">
          <rect x="18" y="42" width="218" height="126" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="2" />
          <text x="32" y="66" fill="var(--text-primary)" fontSize="12" fontWeight="800">Pure C11 Domain Core</text>
          <text x="32" y="88" fill="var(--text-secondary)" fontSize="10.5">thermal_guard.c / timeout.c</text>
          <text x="32" y="106" fill="var(--text-secondary)" fontSize="10.5">Zero HAL/CMSIS headers</text>
          <text x="32" y="124" fill="var(--text-secondary)" fontSize="10.5">Zero malloc · -std=c11</text>
          <text x="32" y="146" fill="var(--text-muted)" fontSize="10">Compiled identically for both!</text>

          <rect x="272" y="42" width="142" height="126" rx="8" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" strokeDasharray="5 3" strokeWidth="2" />
          <text x="284" y="70" fill="var(--text-primary)" fontSize="12" fontWeight="800">Port Seam (.h)</text>
          <text x="284" y="92" fill="var(--text-secondary)" fontSize="10.5">thermal_io_t</text>
          <text x="284" y="110" fill="var(--text-secondary)" fontSize="10.5">- ctx</text>
          <text x="284" y="128" fill="var(--text-secondary)" fontSize="10.5">- read_temp_mc()</text>
          <text x="284" y="146" fill="var(--text-secondary)" fontSize="10.5">- set_heater()</text>

          <line x1="236" y1="105" x2="272" y2="105" stroke="var(--wire-clock)" strokeWidth="2.5" strokeDasharray="5 3" />

          <line x1="414" y1="74" x2="460" y2="54" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <polygon points="460,54 450,53 454,62" fill="var(--wire-signal)" />
          <rect x="464" y="18" width="218" height="78" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.8" />
          <text x="478" y="40" fill="var(--text-primary)" fontSize="12" fontWeight="800">Host Target (WSL2 CTest)</text>
          <text x="478" y="60" fill="var(--text-secondary)" fontSize="10.5">Fake Sensor + Relay Spy</text>
          <text x="478" y="78" fill="var(--text-secondary)" fontSize="10.5">Clang + ASan + UBSan (-Og/-O2)</text>

          <line x1="414" y1="136" x2="460" y2="156" stroke="var(--wire-fault)" strokeWidth="2.2" />
          <polygon points="460,156 454,148 450,157" fill="var(--wire-fault)" />
          <rect x="464" y="114" width="218" height="78" rx="8" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" strokeWidth="1.8" />
          <text x="478" y="136" fill="var(--text-primary)" fontSize="12" fontWeight="800">MCU Targets (STM32/ESP32)</text>
          <text x="478" y="156" fill="var(--text-secondary)" fontSize="10.5">ports/stm32_thermal_port.c</text>
          <text x="478" y="174" fill="var(--text-secondary)" fontSize="10.5">Real I2C + GPIO + SysTick [HW]</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 2 */}
      <PredictBox
        id="L04-pred-2"
        promptEn="Your Host TDD suite achieves 100% pass rate on `ring_buffer.c` and `i2c_recovery_fsm.c`. Before flashing the real STM32F446RE, which failure can Host TDD NEVER detect on its own?"
        promptVi="Bộ TDD trên Host của bạn đạt 100% xanh cho `ring_buffer.c` và `i2c_recovery_fsm.c`. Trước khi nạp lên mạch STM32F446RE thật, lỗi nào mà Host TDD KHÔNG BAO GIỜ tự phát hiện được?"
        mode="choice"
        options={[
          {
            id: 'hw-elec',
            en: 'Missing 2.2 kΩ–4.7 kΩ physical I2C pull-up resistors causing slow RC rise times, or forgetting `FLASH->ACR` wait states before raising PLL clock speed.',
            vi: 'Thiếu điện trở kéo lên vật lý 2,2 kΩ–4,7 kΩ trên bus I2C làm méo sườn lên, hoặc quên cài chu kỳ chờ `FLASH->ACR` trước khi tăng xung PLL.',
          },
          {
            id: 'wrap',
            en: '32-bit unsigned wrap-around arithmetic bugs or off-by-one array indexing inside the ring buffer.',
            vi: 'Lỗi quay vòng số học 32-bit không dấu hoặc lỗi lệch 1 phần tử trong mảng của bộ đệm vòng.',
          },
        ]}
        revealEn="Answer (a): Host TDD verifies pure software logic, boundaries, and memory safety, whereas electrical pull-ups, clock-tree wait states, real DMA bursts, and ISR preemption require on-target `[HW]` labs and logic-analyzer captures (`L08`, `L13`, `L15`)."
        revealVi="Đáp án (a): Host TDD kiểm chứng logic phần mềm thuần, ca biên và an toàn bộ nhớ, trong khi trở kéo điện vật lý, chu kỳ chờ cây xung nhịp, xung DMA thật và chen ngang ngắt ISR đòi hỏi thực hành `[HW]` trên mạch thật và bắt sóng logic analyzer (`L08`, `L13`, `L15`)."
      />

      {/* Sub-concept 4.3 */}
      <h3>
        <BilingualText
          en="4.3 Boundary & Fault-Injection Design — And Where Host TDD Stops"
          vi="4.3 Thiết kế Ca kiểm thử Biên & Tiêm lỗi — Và Giới hạn của Host TDD"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? Boundary and fault-injection test design replaces vague happy-path checks with targeted inputs at `0`, `1`, `capacity - 1`, `capacity`, `NULL`, `UINT32_MAX` wrap-around, and consecutive I/O timeouts, while clearly bounding what belongs on PC versus on real silicon."
        vi="Nó là gì & giải quyết vấn đề gì? Thiết kế ca kiểm thử biên và tiêm lỗi thay thế các bài thử đường thẳng mơ hồ bằng đầu vào nhắm thẳng vào `0`, `1`, `capacity - 1`, `capacity`, `NULL`, quay vòng `UINT32_MAX` và lỗi timeout I/O liên tiếp, đồng thời phân định rõ phần kiểm trên PC và phần kiểm trên chip thật."
      />
      <BilingualText
        en="Layer 1 (Intuition): Testing an elevator only at 2 passengers on Floor 3 proves almost nothing; real engineering tests `0` kg, max `800` kg, `801` kg overload alarm, and sudden power loss mid-travel."
        vi="Tầng 1 (Trực giác): Thử thang máy chỉ với 2 người ở tầng 3 hầu như chưa chứng minh được gì; kỹ sư thật phải thử mức `0` kg, tối đa `800` kg, còi quá tải `801` kg và ngắt điện đột ngột giữa hành trình."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) List every edge condition (`NULL` pointer, `0` length, full capacity, `UINT32_MAX` rollover, error streaks); (2) Write one focused test case per condition; (3) Run under Host Clang ASan/UBSan at both `-Og` and `-O2`; (4) Pair the green Host suite with `[HW]` bench validation (`L02`, `L08`, `L13`) for silicon registers, voltage rails, and interrupt latency."
        vi="Tầng 2 (Cơ chế): (1) Liệt kê mọi điều kiện biên (con trỏ `NULL`, độ dài `0`, đầy bộ đệm, quay vòng `UINT32_MAX`, chuỗi lỗi liên tiếp); (2) Viết một ca test riêng cho từng điều kiện; (3) Chạy dưới Host Clang ASan/UBSan ở cả `-Og` và `-O2`; (4) Kết hợp bộ test Host đã xanh với nghiệm thu phần cứng `[HW]` (`L02`, `L08`, `L13`) để kiểm tra thanh ghi thật, điện áp và độ trễ ngắt."
      />
      <BilingualText
        en="What goes wrong? Treating Host TDD as a substitute for `[HW]` oscilloscope/logic-analyzer proof—or conversely skipping Host TDD and debugging pure logic bugs on bare-metal Flash—wastes days."
        vi="Sai ở đâu thì hỏng? Coi Host TDD như sự thay thế cho đo kiểm `[HW]` bằng logic analyzer — hoặc ngược lại bỏ qua Host TDD để đi dò lỗi logic thuần ngay trên Flash — đều gây lãng phí nhiều ngày công."
      />

      <Figure
        number="Fig 3"
        titleEn="Verification Responsibility Matrix: Host TDD vs Real Hardware [HW]"
        titleVi="Ma trận Phân chia Trách nhiệm Kiểm chứng: Host TDD so với Phần cứng Thật [HW]"
        captionEn="Host TDD covers pure logic, boundaries, wrap-around, and ASan/UBSan safety in milliseconds; real [HW] labs verify clocks, interrupts, electrical pull-ups, and timing."
        captionVi="Host TDD bao phủ logic thuần, ca biên, quay vòng bộ đếm và an toàn ASan/UBSan trong vài mili-giây; thực hành [HW] kiểm chứng xung nhịp, ngắt, trở kéo điện và định thời thật."
        altEn="Two-column responsibility chart with a time-scale bar comparing sub-second Host TDD + ASan/UBSan checks against multi-second real hardware verification on STM32/ESP32."
        altVi="Biểu đồ so sánh hai cột trách nhiệm kèm thanh thang thời gian giữa kiểm thử Host TDD + ASan/UBSan dưới 1 giây và nghiệm thu phần cứng thật trên STM32/ESP32."
        legend={[
          { colorVar: 'var(--status-pass)', dashed: false, en: 'Verified on Host (WSL2 Clang + CTest + ASan/UBSan)', vi: 'Kiểm chứng trên Host (WSL2 Clang + CTest + ASan/UBSan)' },
          { colorVar: 'var(--wire-clock)', dashed: false, en: 'Verified on Real Silicon ([HW] + Logic Analyzer)', vi: 'Kiểm chứng trên Chip Thật ([HW] + Logic Analyzer)' },
        ]}
        source={{ docId: 'CLANG-ASAN', title: "Clang User's Manual", section: 'AddressSanitizer & UBSan', status: 'Cited', url: 'https://clang.llvm.org/' }}
      >
        <svg width="700" height="205" viewBox="0 0 700 205">
          <rect x="16" y="18" width="322" height="148" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="1.8" />
          <text x="28" y="40" fill="var(--text-primary)" fontSize="12" fontWeight="800">Host TDD (PC, &lt; 100 ms/run)</text>
          <text x="28" y="64" fill="var(--text-secondary)" fontSize="10.5">✓ Ring buffer / COBS / CRC16 math</text>
          <text x="28" y="84" fill="var(--text-secondary)" fontSize="10.5">✓ 32-bit 49.7-day wrap-around tests</text>
          <text x="28" y="104" fill="var(--text-secondary)" fontSize="10.5">✓ 3-error timeout fault injection (Fake/Spy)</text>
          <text x="28" y="124" fill="var(--text-secondary)" fontSize="10.5">✓ 1-byte overflow &amp; UB traps (ASan/UBSan)</text>
          <text x="28" y="144" fill="var(--text-secondary)" fontSize="10.5">✓ -Og and -O2 optimizer equivalence</text>

          <rect x="362" y="18" width="322" height="148" rx="8" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" strokeWidth="1.8" />
          <text x="374" y="40" fill="var(--text-primary)" fontSize="12" fontWeight="800">Real Hardware [HW] (Bench + Probes)</text>
          <text x="374" y="64" fill="var(--text-secondary)" fontSize="10.5">⚡ RCC PLL &amp; FLASH-&gt;ACR wait states</text>
          <text x="374" y="84" fill="var(--text-secondary)" fontSize="10.5">⚡ Real NVIC ISR latency &amp; DMA bursts</text>
          <text x="374" y="104" fill="var(--text-secondary)" fontSize="10.5">⚡ I2C pull-up rise time &amp; 9-clock recovery</text>
          <text x="374" y="124" fill="var(--text-secondary)" fontSize="10.5">⚡ Single-bank Flash erase stalls (1–2 s)</text>
          <text x="374" y="144" fill="var(--text-secondary)" fontSize="10.5">⚡ Sleep current (µA) &amp; CAN 500 kbps bus</text>

          <line x1="40" y1="186" x2="660" y2="186" stroke="var(--border-strong)" strokeWidth="1.5" />
          <text x="40" y="200" fill="var(--text-muted)" fontSize="10">0 ms (Host Unit Logic)</text>
          <text x="455" y="200" fill="var(--text-muted)" fontSize="10">Seconds–Minutes (Real Silicon [HW])</text>
        </svg>
      </Figure>
    </div>
  ),

  deepDive: {
    titleEn: 'Deep dive: Link-time vs function-pointer seams, and zero-dependency macros vs Unity',
    titleVi: 'Đào sâu: Đường nối lúc liên kết so với con trỏ hàm, và macro thuần so với Unity',
    children: (
      <div>
        <BilingualText
          en="Choosing Link-Time vs Function-Pointer Seams: A link-time seam (`i2c_bus.h` linked with `fake_i2c.c` on Host or `stm32_i2c.c` on MCU) adds zero runtime indirect-call overhead (0 extra bytes of SRAM per instance) and lets the linker inline or optimize across static boundaries at `-O2`. By contrast, a function-pointer struct (`thermal_io_t`) costs 12 bytes (`3` pointers on 32-bit ARM) and an indirect `BLX` branch, yet lets a single test executable inject different fake behaviors per test case or manage two sensor instances cleanly."
          vi="Chọn Đường nối lúc liên kết hay Con trỏ hàm: Đường nối lúc liên kết (`i2c_bus.h` nối với `fake_i2c.c` trên Host hoặc `stm32_i2c.c` trên MCU) không tốn chi phí gọi gián tiếp lúc chạy (0 byte SRAM thêm cho mỗi thực thể) và cho phép linker tối ưu xuyên ranh giới ở `-O2`. Ngược lại, struct con trỏ hàm (`thermal_io_t`) tốn 12 byte (`3` con trỏ trên ARM 32-bit) và một lệnh rẽ nhánh gián tiếp `BLX`, nhưng cho phép một tệp test duy nhất tiêm hành vi fake khác nhau cho từng ca test hoặc quản lý đồng thời nhiều cảm biến."
        />
        <BilingualText
          en="Test Framework Footprint: Starting with a tiny 7-line strict-C11 assertion macro keeps Phase 1 dependency-free. For larger projects or on-target ESP-IDF suites (`L23`), ThrowTheSwitch Unity (`Verify` exact version bundled in ESP-IDF v5.4) integrates directly into `CMake`/`CTest` while remaining pure C11."
          vi="Khung kiểm thử: Bắt đầu bằng macro khẳng định C11 nghiêm ngặt dài 7 dòng giúp Phase 1 không cần phụ thuộc ngoài. Với dự án lớn hơn hoặc bộ test chạy trên chip ESP-IDF (`L23`), thư viện Unity của ThrowTheSwitch (`Verify` phiên bản đóng gói sẵn trong ESP-IDF v5.4) tích hợp thẳng vào `CMake`/`CTest` mà vẫn giữ C11 thuần."
        />
      </div>
    ),
  },

  figures: [],

  keyTerms: [
    {
      term: 'TDD (Test-Driven Development)',
      en: 'Iterative engineering practice of writing a failing automated test first (`Red`), implementing minimal strict code (`Green`), and cleaning up (`Refactor`).',
      vi: 'Phương pháp viết bài kiểm thử tự động thất bại trước (`Red`), viết mã tối thiểu cho đạt (`Green`), rồi tái cấu trúc (`Refactor`).',
    },
    {
      term: 'Hardware Seam',
      en: 'An explicit C header interface separating pure hardware-independent domain logic from MCU registers or vendor HAL/LL calls.',
      vi: 'Giao diện tệp tiêu đề C tường minh tách biệt logic nghiệp vụ độc lập phần cứng khỏi thanh ghi MCU hay hàm HAL/LL của hãng.',
    },
    {
      term: 'Test Double',
      en: 'Umbrella term for any deterministic host replacement (Stub, Spy, or Fake) substituted across a hardware seam during testing.',
      vi: 'Thuật ngữ chung chỉ các thành phần thay thế tất định trên Host (Stub, Spy hoặc Fake) lắp vào đường nối phần cứng khi kiểm thử.',
    },
    {
      term: 'Stub',
      en: 'A test double returning pre-configured canned values or error codes into the module under test.',
      vi: 'Bản thế kiểm thử trả về các giá trị hoặc mã lỗi dựng sẵn cho mô-đun đang được kiểm tra.',
    },
    {
      term: 'Spy',
      en: 'A test double that records outgoing invocations and passed arguments (`call_count`, `last_arg`) for assertion verification.',
      vi: 'Bản thế kiểm thử ghi nhận số lần hàm được gọi và đối số truyền ra ngoài (`call_count`, `last_arg`) để đối chiếu khẳng định.',
    },
    {
      term: 'Fake',
      en: 'A simplified, working in-memory implementation of a dependency (e.g. a static byte array emulating a 256-byte EEPROM page).',
      vi: 'Bản cài đặt rút gọn nhưng chạy thật trong RAM của một phần phụ thuộc (ví dụ mảng byte tĩnh mô phỏng trang EEPROM 256 byte).',
    },
    {
      term: 'Boundary Value Test',
      en: 'A test targeting exact edge transitions (`0`, `1`, `capacity - 1`, `capacity`, `UINT32_MAX`) where off-by-one and wrap bugs hide.',
      vi: 'Ca kiểm thử nhắm thẳng vào các điểm chuyển biên (`0`, `1`, `capacity - 1`, `capacity`, `UINT32_MAX`) nơi lỗi lệch 1 và tràn số hay ẩn náu.',
    },
    {
      term: 'Fault Injection',
      en: 'Deliberately returning hardware failure statuses (`NACK`, `TIMEOUT`, corrupted CRC) through a seam to verify safe recovery.',
      vi: 'Chủ động bơm các mã lỗi phần cứng (`NACK`, `TIMEOUT`, sai CRC) qua đường nối để kiểm chứng khả năng phục hồi an toàn.',
    },
    {
      term: 'Unsigned Wrap-Around',
      en: 'Well-defined C11 modulo-`2^N` arithmetic on unsigned types (`uint32_t`), enabling wrap-safe elapsed time `(uint32_t)(now - start)`.',
      vi: 'Phép toán modulo `2^N` được C11 định nghĩa rõ trên kiểu không dấu (`uint32_t`), cho phép tính thời gian trôi qua an toàn bằng `(uint32_t)(now - start)`.',
    },
    {
      term: 'Link-Time Seam',
      en: 'Swapping `.c` implementations at link time (`fake_port.c` on Host vs `stm32_port.c` on MCU) behind one `.h` interface.',
      vi: 'Tráo đổi tệp `.c` cài đặt tại bước liên kết (`fake_port.c` trên Host so với `stm32_port.c` trên MCU) sau một giao diện `.h`.',
    },
    {
      term: 'Function-Pointer Seam (`ops` + `ctx`)',
      en: 'Passing hardware callbacks and a `void *ctx` state pointer via a `struct` parameter so tests swap doubles dynamically.',
      vi: 'Truyền các con trỏ hàm phần cứng và con trỏ ngữ cảnh `void *ctx` qua tham số `struct` để từng ca test đổi bản thế linh hoạt.',
    },
    {
      term: 'False Green',
      en: 'A misleading passing test suite caused by testing only happy paths or never observing the initial `Red` failure.',
      vi: 'Tình trạng bộ kiểm thử báo xanh giả tạo do chỉ kiểm tra luồng thuận hoặc chưa từng kiểm chứng trạng thái `Red` ban đầu.',
    },
  ],

  workedExamples: [
    {
      titleEn: 'Example 1 (Simplest): Wrap-Safe 32-bit Timeout & Boundary TDD Suite',
      titleVi: 'Ví dụ 1 (Mức cơ bản): Hàm Timeout 32-bit An toàn Quay vòng & Bộ kiểm thử Biên TDD',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="Zero external libraries, zero `malloc`, pure `-std=c11`. Notice how test 3 checks pre-wrap `0xFFFFFFC0u -> 0xFFFFFFE0u` and test 4 crosses `UINT32_MAX`."
            vi="Không thư viện ngoài, không `malloc`, chuẩn `-std=c11` thuần. Hãy chú ý ca 3 kiểm tra trước điểm tràn `0xFFFFFFC0u -> 0xFFFFFFE0u` và ca 4 vượt qua mốc `UINT32_MAX`."
          />
        </div>
      ),
      code: {
        titleEn: 'src/timeout_tdd.c',
        titleVi: 'src/timeout_tdd.c',
        language: 'C11',
        toolchain: 'Clang on WSL2 Ubuntu (-std=c11 -O1 -g -Wall -Wextra -Werror -Wconversion -Wsign-conversion -fsanitize=address,undefined) [version not verified]',
        level: 'Host-portable C11',
        code: EXAMPLE_1_CODE,
        annotations: EXAMPLE_1_ANNOTATIONS,
      },
    },
    {
      titleEn: 'Example 2 (Realistic): Thermal Guard State Machine with Seam, Fake, and Spy',
      titleVi: 'Ví dụ 2 (Thực tế): Máy trạng thái Bảo vệ Nhiệt dùng Đường nối, Fake và Spy',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="Uses scaled integer millidegrees (`int32_t`, `80000 m°C = 80.0 °C` — zero `double`), caller-owned static state, a clean `thermal_io_t` seam, and 3-timeout fault injection verified by a Spy."
            vi="Dùng đơn vị số nguyên mili-độ (`int32_t`, `80000 m°C = 80,0 °C` — không dùng `double`), trạng thái tĩnh do bên gọi cấp phát, đường nối `thermal_io_t` sạch, và tiêm 3 lỗi timeout liên tiếp kiểm chứng bởi Spy."
          />
        </div>
      ),
      code: {
        titleEn: 'src/thermal_guard_tdd.c',
        titleVi: 'src/thermal_guard_tdd.c',
        language: 'C11',
        toolchain: 'Clang on WSL2 / arm-none-eabi-gcc 15.2 (-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion) [version not verified]',
        level: 'Hardware-Decoupled C11',
        code: EXAMPLE_2_CODE,
        annotations: EXAMPLE_2_ANNOTATIONS,
      },
    },
  ],

  commonMistakes: (
    <div>
      <ol>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="1. Using `#ifdef UNIT_TEST` inside business logic" vi="1. Đặt `#ifdef UNIT_TEST` ngay bên trong mã nghiệp vụ" inline />
          </strong>
          <BilingualText
            en="Leaving `#else HAL_...` untested creates silent divergence between host tests and flashed firmware. Use a `.h` port seam so domain `.c` files compile identically everywhere."
            vi="Để nhánh `#else HAL_...` không được kiểm thử tạo ra sự sai khác âm thầm giữa bài test trên Host và firmware nạp chip. Hãy dùng đường nối `.h` để tệp `.c` nghiệp vụ biên dịch giống hệt nhau."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="2. Writing happy-path tests only and skipping boundaries" vi="2. Chỉ viết ca test đường thẳng và bỏ qua giá trị biên" inline />
          </strong>
          <BilingualText
            en="Testing `len = 5` never reveals off-by-one bugs at `0` or `MAX`, nor 49.7-day `uint32_t` rollover bugs around `0xFFFFFFFF`."
            vi="Thử `len = 5` không bao giờ lộ lỗi lệch 1 ở `0` hay `MAX`, cũng không thấy lỗi quay vòng `uint32_t` 49,7 ngày quanh `0xFFFFFFFF`."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="3. Skipping the `Red` check (never watching the new test fail)" vi="3. Bỏ qua bước kiểm chứng `Red` (chưa từng thấy bài test mới thất bại)" inline />
          </strong>
          <BilingualText
            en="An unexecuted test function or inverted assertion always prints `PASS`. Always verify `Red` before fixing."
            vi="Một hàm test bị quên gọi hoặc viết ngược điều kiện luôn in `PASS`. Luôn kiểm chứng trạng thái `Red` trước khi sửa mã."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="4. Using `malloc()` inside host test doubles" vi="4. Dùng `malloc()` trong bản thế kiểm thử trên Host" inline />
          </strong>
          <BilingualText
            en="Dynamic allocations in fakes hide stack footprint issues and diverge from our strict zero-malloc C11 discipline."
            vi="Cấp phát động trong fake che giấu vấn đề kích thước ngăn xếp và đi ngược lại kỷ luật C11 không `malloc`."
          />
        </li>
        <li>
          <strong>
            <BilingualText en="5. Assuming green Host TDD proves real-hardware timing & wiring" vi="5. Cho rằng Host TDD xanh là đã chứng minh xong định thời & đấu dây phần cứng" inline />
          </strong>
          <BilingualText
            en="Host tests cannot detect swapped pins, missing I2C pull-ups, `FLASH->ACR` wait states, or DMA/ISR race windows—always pair Host TDD with `[HW]` bench validation (`L13`, `G2`–`G4`)."
            vi="Bài test trên Host không thể phát hiện cắm nhầm chân, thiếu trở kéo I2C, thiếu chu kỳ chờ `FLASH->ACR` hay cửa sổ xung đột DMA/ISR — luôn kết hợp Host TDD với đo kiểm `[HW]` (`L13`, `G2`–`G4`)."
          />
        </li>
      </ol>
    </div>
  ),

  recapBullets: [
    {
      en: 'Follow Red → Green → Refactor: watch each boundary or fault test fail (`Red`) before writing minimal strict-C11 code (`Green`).',
      vi: 'Tuân thủ Đỏ → Xanh → Tái cấu trúc: luôn thấy bài test biên hoặc tiêm lỗi thất bại (`Red`) trước khi viết mã C11 tối thiểu (`Green`).',
    },
    {
      en: 'Separate hardware behind `.h` seams (link-time ports or `ops` + `ctx` structs); never hide production paths behind `#ifdef UNIT_TEST`.',
      vi: 'Tách phần cứng sau đường nối `.h` (port lúc liên kết hoặc struct `ops` + `ctx`); không giấu nhánh chạy thật sau `#ifdef UNIT_TEST`.',
    },
    {
      en: 'Use static Stubs (inputs), Spies (call/argument assertions), and Fakes (in-memory models) with zero `malloc()`.',
      vi: 'Dùng Stub tĩnh (đầu vào), Spy (khẳng định lệnh gọi/đối số) và Fake (mô hình trên RAM) với `0` lần gọi `malloc()`.',
    },
    {
      en: 'Explicitly test `0`, `1`, `MAX`, `NULL`, `(uint32_t)(now - start)` rollover, and consecutive I/O faults under `-Og` and `-O2` + ASan/UBSan.',
      vi: 'Kiểm thử tường minh `0`, `1`, `MAX`, `NULL`, quay vòng `(uint32_t)(now - start)` và chuỗi lỗi I/O dưới cả `-Og` lẫn `-O2` + ASan/UBSan.',
    },
    {
      en: 'Remember the boundary: Host TDD proves logic and memory safety; `[HW]` bench work proves electrical signals, clocks, and real interrupts.',
      vi: 'Nhớ rõ ranh giới: Host TDD chứng minh logic và an toàn bộ nhớ; thực hành `[HW]` chứng minh tín hiệu điện, xung nhịp và ngắt thật.',
    },
  ],

  cheatSheet: (
    <div>
      <h3 style={{ marginTop: 0 }}>
        <BilingualText en="One-Screen Reference Sheet (L04)" vi="Bảng tra nhanh một màn hình (L04)" inline />
      </h3>
      <pre className="code-lines" style={{ padding: 'var(--space-3)' }}>
        <code>{`# Wrap-safe 32-bit timeout (ISO C11 unsigned modulo arithmetic)
bool expired = ((uint32_t)(now_ms - start_ms)) >= limit_ms;

# Test Double Cheat Sheet
Stub -> Returns canned sensor/error values (e.g. THERMAL_ERR_TIMEOUT)
Spy  -> Records outgoing calls & arguments (call_count, last_on)
Fake -> Lightweight static-RAM model (e.g. 256B flash page array)

# Run Host TDD Suite at BOTH -Og and -O2 with ASan + UBSan
CC=clang cmake -B build_og -G Ninja -DCMAKE_BUILD_TYPE=Debug
cmake --build build_og && ctest --test-dir build_og --output-on-failure
CC=clang cmake -B build_o2 -G Ninja -DCMAKE_BUILD_TYPE=RelWithDebInfo
cmake --build build_o2 && ctest --test-dir build_o2 --output-on-failure`}</code>
      </pre>
    </div>
  ),

  sources: [
    {
      docId: 'ISO-C11',
      title: 'ISO/IEC 9899:2011 Programming Languages — C',
      section: '6.2.5 (Unsigned modulo-2^N wrap-around), 6.3.2.3 & 6.7.2.1 (Function pointers & structs)',
      status: 'Cited',
      url: 'https://www.open-std.org/jtc1/sc22/wg14/',
    },
    {
      docId: 'CMAKE-DOCS',
      title: 'CMake & CTest Official Documentation',
      section: 'add_library, add_test, ctest --output-on-failure',
      status: 'Cited',
      url: 'https://cmake.org/',
    },
    {
      docId: 'CLANG-ASAN',
      title: "Clang Compiler User's Manual",
      section: 'AddressSanitizer & UndefinedBehaviorSanitizer runtime verification',
      status: 'Cited',
      url: 'https://clang.llvm.org/',
    },
    {
      docId: 'ARM-GNU-TC',
      title: 'Arm GNU Toolchain Downloads & Documentation',
      section: 'arm-none-eabi-gcc -std=c11 / -std=gnu11',
      status: 'Cited',
      url: 'https://developer.arm.com/',
    },
    {
      docId: 'ESP-IDF-DOCS',
      title: 'ESP-IDF Programming Guide v5.4',
      section: 'Unit Testing in ESP-IDF (Unity TEST_CASE & Linux host target)',
      status: 'Verify',
      url: 'https://docs.espressif.com/',
    },
    {
      docId: 'UNITY-TEST',
      title: 'ThrowTheSwitch Unity Test Framework for C',
      section: 'Embedded C unit testing macros & memory footprint',
      status: 'Verify',
      url: 'https://www.throwtheswitch.org/',
    },
  ],

  itemsToVerify: [
    {
      en: 'Verify your host `ctest --version` and Clang `-fsanitize=address,undefined` behavior at both `-Og` and `-O2` inside WSL2 Ubuntu.',
      vi: 'Kiểm tra phiên bản `ctest --version` và hành vi Clang `-fsanitize=address,undefined` ở cả `-Og` lẫn `-O2` trên WSL2 Ubuntu của bạn.',
    },
    {
      en: 'Verify ESP-IDF v5.4 Unity component macro names (`TEST_CASE`) and Linux host-target support (`--preview set-target linux`) for any ESP-IDF drivers you test.',
      vi: 'Kiểm tra tên macro Unity (`TEST_CASE`) trong ESP-IDF v5.4 và mức hỗ trợ đích Linux (`--preview set-target linux`) cho các driver ESP-IDF bạn dùng.',
    },
    {
      en: 'Verify zero `#ifdef UNIT_TEST` macros appear inside pure domain `.c` files in your own repository.',
      vi: 'Rà soát kho mã của bạn để chắc chắn không có macro `#ifdef UNIT_TEST` nằm trong các tệp nghiệp vụ `.c` thuần.',
    },
    {
      en: 'Verify `arm-none-eabi-gcc 15.2` compiles your `fw_core` `.c` files cleanly with `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` alongside `-std=gnu11` for `ports/*.c`.',
      vi: 'Kiểm chứng `arm-none-eabi-gcc 15.2` biên dịch sạch các tệp `fw_core` `.c` với `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` cùng `-std=gnu11` cho `ports/*.c`.',
    },
  ],
};
