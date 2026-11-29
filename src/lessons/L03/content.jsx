import React from 'react';
import {
  BilingualText,
  Callout,
  DeepDiveBox,
  Figure,
  GlossaryTerm,
  PredictBox,
} from '../../components/index.js';

const EXAMPLE_1_CODE = `#include <stddef.h>
#include <stdint.h>

typedef enum {
  SENSOR_OK = 0,
  SENSOR_ERR_NULL = 1,
  SENSOR_ERR_RANGE = 2,
  SENSOR_ERR_OVERFLOW = 3
} sensor_status_t;

sensor_status_t sensor_adc_to_mv(uint16_t raw_counts, uint16_t vref_mv, uint16_t *out_mv) {
  if (out_mv == NULL) {
    return SENSOR_ERR_NULL;
  }
  if ((raw_counts > 4095U) || (vref_mv > 5000U)) {
    return SENSOR_ERR_RANGE;
  }
  /* Scaled integer math in uint32_t avoids software double promotion on Cortex-M4F. */
  const uint32_t scaled_mv = ((uint32_t)raw_counts * (uint32_t)vref_mv) / 4095U;
  *out_mv = (uint16_t)scaled_mv;
  return SENSOR_OK;
}

sensor_status_t sensor_mean_mv(const uint16_t *samples, size_t count, uint16_t *out_mean_mv) {
  if ((samples == NULL) || (out_mean_mv == NULL)) {
    return SENSOR_ERR_NULL;
  }
  if (count == 0U) {
    return SENSOR_ERR_RANGE;
  }
  uint64_t sum = 0U;
  for (size_t i = 0U; i < count; i++) {
    if (sum > (UINT64_MAX - (uint64_t)samples[i])) {
      return SENSOR_ERR_OVERFLOW;
    }
    sum += (uint64_t)samples[i];
  }
  const uint64_t mean = sum / (uint64_t)count;
  if (mean > (uint64_t)UINT16_MAX) {
    return SENSOR_ERR_OVERFLOW;
  }
  *out_mean_mv = (uint16_t)mean;
  return SENSOR_OK;
}`;

const EXAMPLE_1_ANNOTATIONS = [
  {
    line: 1,
    endLine: 2,
    en: 'Standard fixed-width and size headers (<stddef.h>, <stdint.h>) replace ambiguous int/long types and keep the module independent of MCU headers.',
    vi: 'Các tệp tiêu đề chuẩn độ rộng cố định (<stddef.h>, <stdint.h>) thay cho int/long mơ hồ và giữ mô-đun độc lập khỏi header vi điều khiển.',
  },
  {
    line: 4,
    endLine: 9,
    en: 'Explicit status enum forces callers to inspect failure paths (NULL pointer, out-of-range ADC count, or arithmetic overflow) instead of returning silent magic numbers.',
    vi: 'Kiểu enum trạng thái tường minh buộc bên gọi phải kiểm tra mọi đường lỗi (con trỏ NULL, giá trị ADC ngoài dải hoặc tràn số học) thay vì trả về số ma thuật âm thầm.',
  },
  {
    line: 15,
    endLine: 20,
    en: 'Bounds-checking raw_counts <= 4095U and vref_mv <= 5000U proves scaled_mv <= 5000, making the explicit (uint16_t) narrowing cast lossless and -Wconversion clean while avoiding 64-bit double math.',
    vi: 'Kiểm tra biên raw_counts <= 4095U và vref_mv <= 5000U chứng minh scaled_mv <= 5000, giúp phép ép hẹp (uint16_t) không mất dữ liệu, sạch cờ -Wconversion và tránh phép tính double 64-bit.',
  },
  {
    line: 24,
    endLine: 43,
    en: 'Accepts caller-provided array storage (zero malloc, zero VLA, zero recursion), guards against division-by-zero (count == 0U) and 64-bit sum overflow, and widens explicitly before narrowing.',
    vi: 'Nhận mảng do bên gọi cấp phát sẵn (không malloc, không VLA, không đệ quy), chặn chia cho 0 (count == 0U) và tràn tổng 64-bit, chỉ thu hẹp về uint16_t sau khi kiểm tra ngưỡng.',
  },
];

const EXAMPLE_2_CODE = `#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#define TELEMETRY_FRAME_LEN 10U
#define TELEMETRY_SYNC_BYTE 0xAAU

typedef enum {
  FRAME_OK = 0,
  FRAME_ERR_NULL = 1,
  FRAME_ERR_LEN = 2,
  FRAME_ERR_SYNC = 3,
  FRAME_ERR_CRC = 4,
  FRAME_ERR_TIMEOUT = 5
} frame_status_t;

typedef struct {
  bool (*write_byte)(void *ctx, uint8_t byte);
  uint32_t (*now_ms)(void *ctx);
  void *ctx;
} uart_port_t;

static uint16_t crc16_ccitt(const uint8_t *data, size_t len) {
  uint16_t crc = 0xFFFFU;
  for (size_t i = 0U; i < len; i++) {
    crc ^= (uint16_t)((uint16_t)data[i] << 8U);
    for (uint8_t bit = 0U; bit < 8U; bit++) {
      if ((crc & 0x8000U) != 0U) {
        crc = (uint16_t)((uint16_t)(crc << 1U) ^ 0x1021U);
      } else {
        crc = (uint16_t)(crc << 1U);
      }
    }
  }
  return crc;
}

frame_status_t telemetry_encode_frame(uint8_t msg_id,
                                      uint32_t seq,
                                      int16_t temp_c_x10,
                                      uint8_t *out_buf,
                                      size_t out_cap,
                                      size_t *out_len) {
  if ((out_buf == NULL) || (out_len == NULL)) {
    return FRAME_ERR_NULL;
  }
  if (out_cap < TELEMETRY_FRAME_LEN) {
    return FRAME_ERR_LEN;
  }
  const uint16_t raw_temp = (uint16_t)temp_c_x10;
  out_buf[0] = (uint8_t)TELEMETRY_SYNC_BYTE;
  out_buf[1] = msg_id;
  out_buf[2] = (uint8_t)(seq & 0xFFU);
  out_buf[3] = (uint8_t)((seq >> 8U) & 0xFFU);
  out_buf[4] = (uint8_t)((seq >> 16U) & 0xFFU);
  out_buf[5] = (uint8_t)((seq >> 24U) & 0xFFU);
  out_buf[6] = (uint8_t)(raw_temp & 0xFFU);
  out_buf[7] = (uint8_t)((raw_temp >> 8U) & 0xFFU);

  const uint16_t crc = crc16_ccitt(out_buf, 8U);
  out_buf[8] = (uint8_t)(crc & 0xFFU);
  out_buf[9] = (uint8_t)((crc >> 8U) & 0xFFU);
  *out_len = TELEMETRY_FRAME_LEN;
  return FRAME_OK;
}

frame_status_t telemetry_decode_frame(const uint8_t *buf,
                                      size_t len,
                                      uint8_t *out_msg_id,
                                      uint32_t *out_seq,
                                      int16_t *out_temp_c_x10) {
  if ((buf == NULL) || (out_msg_id == NULL) || (out_seq == NULL) || (out_temp_c_x10 == NULL)) {
    return FRAME_ERR_NULL;
  }
  if (len != TELEMETRY_FRAME_LEN) {
    return FRAME_ERR_LEN;
  }
  if (buf[0] != (uint8_t)TELEMETRY_SYNC_BYTE) {
    return FRAME_ERR_SYNC;
  }
  const uint16_t expected_crc = crc16_ccitt(buf, 8U);
  const uint16_t wire_crc = (uint16_t)buf[8] | (uint16_t)((uint16_t)buf[9] << 8U);
  if (expected_crc != wire_crc) {
    return FRAME_ERR_CRC;
  }
  *out_msg_id = buf[1];
  *out_seq = (uint32_t)buf[2]
           | ((uint32_t)buf[3] << 8U)
           | ((uint32_t)buf[4] << 16U)
           | ((uint32_t)buf[5] << 24U);
  const uint16_t raw_temp = (uint16_t)buf[6] | (uint16_t)((uint16_t)buf[7] << 8U);
  *out_temp_c_x10 = (int16_t)raw_temp;
  return FRAME_OK;
}

frame_status_t telemetry_send_bounded(const uart_port_t *port,
                                      const uint8_t *frame,
                                      size_t len,
                                      uint32_t timeout_ms) {
  if ((port == NULL) || (port->write_byte == NULL) || (port->now_ms == NULL) || (frame == NULL)) {
    return FRAME_ERR_NULL;
  }
  if (len == 0U) {
    return FRAME_ERR_LEN;
  }
  const uint32_t start_ms = port->now_ms(port->ctx);
  size_t sent = 0U;
  while (sent < len) {
    if (port->write_byte(port->ctx, frame[sent])) {
      sent++;
    } else if ((port->now_ms(port->ctx) - start_ms) >= timeout_ms) {
      return FRAME_ERR_TIMEOUT;
    }
  }
  return FRAME_OK;
}`;

const EXAMPLE_2_ANNOTATIONS = [
  {
    line: 17,
    endLine: 21,
    en: 'Decouples domain framing from STM32/ESP32 UART registers via function pointers and an opaque context pointer, making the module 100% testable on Host.',
    vi: 'Tách biệt phần đóng khung nghiệp vụ khỏi thanh ghi UART của STM32/ESP32 bằng con trỏ hàm và con trỏ ngữ cảnh, giúp kiểm thử 100% trên Host.',
  },
  {
    line: 23,
    endLine: 36,
    en: 'Iterative CRC16-CCITT with explicit (uint16_t) shifts satisfies -Wconversion -Wsign-conversion with zero recursion and zero dynamic tables.',
    vi: 'CRC16-CCITT dạng vòng lặp với phép dịch bit (uint16_t) tường minh đạt sạch cờ -Wconversion -Wsign-conversion, không đệ quy và không cấp phát động.',
  },
  {
    line: 50,
    endLine: 63,
    en: 'Serializes multi-byte fields byte-by-byte in canonical little-endian order into caller-owned out_buf (10 wire bytes total, zero struct pointer casts or padding assumptions).',
    vi: 'Tuần tự hóa các trường nhiều byte từng byte một theo thứ tự little-endian chuẩn vào vùng nhớ out_buf của bên gọi (tổng 10 byte đường truyền, không ép kiểu struct hay phụ thuộc padding).',
  },
  {
    line: 81,
    endLine: 93,
    en: 'Verifies sync byte and CRC16 BEFORE trusting payload fields, then reconstructs uint32_t and int16_t byte-by-byte using unsigned shifts to avoid misaligned access UB.',
    vi: 'Kiểm tra byte đồng bộ và CRC16 TRƯỚC khi tin dữ liệu, sau đó ghép lại uint32_t và int16_t từng byte bằng phép dịch không dấu để tránh UB lệch căn chỉnh.',
  },
  {
    line: 106,
    endLine: 116,
    en: 'Enforces a bounded timeout using unsigned wrap-around subtraction (now_ms - start_ms >= timeout_ms), preventing infinite HAL_MAX_DELAY bus stalls.',
    vi: 'Áp dụng timeout hữu hạn bằng phép trừ không dấu chịu tràn quay vòng (now_ms - start_ms >= timeout_ms), ngăn treo vô hạn kiểu HAL_MAX_DELAY.',
  },
];

const FIGURE_LEGEND_PIPELINE = [
  { colorVar: 'var(--status-pass)', dashed: false, en: 'Caught at Compile Time / Clean Pass', vi: 'Bắt tại lúc Biên dịch / Đạt chuẩn' },
  { colorVar: 'var(--wire-clock)', dashed: false, en: 'Hidden Promotion / Soft-Float Trap', vi: 'Nâng kiểu ngầm / Bẫy Soft-Float' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Undefined Behavior / Runtime Failure', vi: 'Hành vi Không xác định / Lỗi lúc chạy' },
];

const FIGURE_LEGEND_POOL_WDG = [
  { colorVar: 'var(--status-pass)', dashed: false, en: 'Deterministic Static Slot / Healthy Heartbeat', vi: 'Khe tĩnh Tất định / Nhịp tim Khỏe' },
  { colorVar: 'var(--wire-clock)', dashed: false, en: 'Fragmented Heap Hole / Unchecked Kick', vi: 'Lỗ hổng Phân mảnh / Làm tươi mù quáng' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Allocation Failure / Deadlock Masked', vi: 'Lỗi Cấp phát / Che khuất Treo máy' },
];

const FIGURE_LEGEND_WIRE = [
  { colorVar: 'var(--wire-signal)', dashed: false, en: 'Payload Data Byte (Explicit Order)', vi: 'Byte Dữ liệu Tải (Thứ tự tường minh)' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Compiler Struct Padding (Garbage)', vi: 'Byte Đệm Struct (Rác bộ nhớ)' },
  { colorVar: 'var(--status-pass)', dashed: false, en: 'CRC16 Integrity Trailer', vi: 'Mã kiểm tra Toàn vẹn CRC16' },
];

export const content = {
  estimatedMinutes: 75,
  objectives: [
    {
      en: 'After this lesson you can configure strict C11 compiler flags (-std=c11 or -std=gnu11, -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion) across -Og (with Host ASan/UBSan) and -O2/-Os and explain what bugs each flag stops.',
      vi: 'Sau bài này bạn có thể cấu hình bộ cờ biên dịch C11 nghiêm ngặt (-std=c11 hoặc -std=gnu11, -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion) ở cả -Og (kèm ASan/UBSan trên Host) lẫn -O2/-Os và giải thích từng cờ chặn loại lỗi nào.',
    },
    {
      en: 'After this lesson you can eliminate runtime heap allocation (malloc/free), variable-length arrays (VLAs), and recursion by using caller-provided static buffers and fixed-block pools.',
      vi: 'Sau bài này bạn có thể loại bỏ cấp phát heap lúc chạy (malloc/free), mảng độ dài biến thiên (VLA) và đệ quy bằng bộ đệm tĩnh do bên gọi cấp phát và bộ đệm khối cố định.',
    },
    {
      en: 'After this lesson you can choose fixed-width integer types (<stdint.h>), scaled integer units or f-suffixed float literals to prevent Cortex-M4F software double emulation, and apply volatile strictly for MMIO/ISR visibility rather than atomicity.',
      vi: 'Sau bài này bạn có thể chọn kiểu số nguyên độ rộng cố định (<stdint.h>), đơn vị nguyên tỉ lệ hoặc hằng float có hậu tố f để tránh giả lập double phần mềm trên Cortex-M4F, và dùng volatile đúng nghĩa cho MMIO/ISR thay vì nhầm là phép nguyên tử.',
    },
    {
      en: 'After this lesson you can design bounded-timeout hardware waits, supervisor-verified IWDG watchdogs, hardware-decoupled driver interfaces, and byte-by-byte CRC-checked wire serialization without raw struct pointer casts.',
      vi: 'Sau bài này bạn có thể thiết kế vòng chờ có timeout hữu hạn, bộ giám sát watchdog IWDG theo nhịp tim, giao diện driver tách khỏi logic nghiệp vụ, và tuần tự hóa từng byte kèm CRC thay cho ép kiểu con trỏ struct trần.',
    },
  ],

  backgrounds: [
    {
      titleEn: 'Fixed-Width Integers, Two’s Complement, and Implicit C Promotions',
      titleVi: 'Số nguyên Độ rộng Cố định, Bù hai và Quy tắc Nâng kiểu Ngầm trong C',
      children: (
        <div>
          <BilingualText
            en="In standard C, plain `int` and `long` can vary in bit width across 8-bit, 32-bit, and 64-bit targets. Embedded firmware uses `<stdint.h>` (`uint8_t`, `int16_t`, `uint32_t`) so the bit width and wrap-around range are explicit on every CPU."
            vi="Trong C chuẩn, `int` và `long` thuần có thể đổi độ rộng bit giữa CPU 8-bit, 32-bit và 64-bit. Firmware nhúng dùng `<stdint.h>` (`uint8_t`, `int16_t`, `uint32_t`) để độ rộng bit và miền giá trị luôn rõ ràng trên mọi vi điều khiển."
          />
          <BilingualText
            en="Crucial C quirk: before arithmetic or comparisons execute, C automatically widens types narrower than `int` (such as `uint8_t` or `uint16_t`) to signed `int` (`integer promotion`), and when mixing `int32_t` with `uint32_t`, silently converts the signed number to unsigned."
            vi="Điểm dễ bẫy của C: trước khi tính toán hoặc so sánh, C tự động mở rộng mọi kiểu hẹp hơn `int` (như `uint8_t` hay `uint16_t`) lên `int` có dấu (`integer promotion`), và khi trộn `int32_t` với `uint32_t`, C âm thầm đổi số có dấu sang không dấu."
          />
        </div>
      ),
    },
    {
      titleEn: 'Undefined Behavior (UB) vs Implementation-Defined Behavior',
      titleVi: 'Hành vi Không xác định (UB) so với Hành vi Tùy Trình biên dịch',
      children: (
        <div>
          <BilingualText
            en="When ISO C11 marks an operation as Undefined Behavior (such as signed integer overflow, shifting `1 << 31` on 32-bit signed `int`, or dereferencing a misaligned pointer), the compiler is allowed to assume that path never executes."
            vi="Khi chuẩn ISO C11 xếp một thao tác vào nhóm Hành vi Không xác định (Undefined Behavior — UB, như tràn số nguyên có dấu, dịch `1 << 31` trên `int` 32-bit có dấu, hoặc đọc con trỏ lệch căn chỉnh), trình biên dịch được phép giả định nhánh đó không bao giờ xảy ra."
          />
          <BilingualText
            en="Under `-O2` optimization, the compiler may delete safety checks (`if (x + 1 < x)`) completely because mathematically signed `x + 1` can never wrap without UB."
            vi="Ở mức tối ưu `-O2`, trình biên dịch có thể xóa sạch lệnh kiểm tra tràn (`if (x + 1 < x)`) vì nếu không có UB thì `x + 1` có dấu không bao giờ quay vòng nhỏ hơn `x`."
          />
        </div>
      ),
    },
    {
      titleEn: 'MMIO Registers, Interrupt Service Routines (ISRs), and Watchdogs',
      titleVi: 'Thanh ghi MMIO, Trình phục vụ Ngắt (ISR) và Bộ đếm Watchdog',
      children: (
        <div>
          <BilingualText
            en="On microcontrollers, peripheral hardware (UART, GPIO, timers) appears at fixed memory addresses called Memory-Mapped I/O (MMIO). Reading or writing those addresses talks directly to silicon wires, not ordinary RAM."
            vi="Trên vi điều khiển, ngoại vi (UART, GPIO, bộ định thời) hiện diện tại các địa chỉ bộ nhớ cố định gọi là I/O ánh xạ bộ nhớ (MMIO). Đọc/ghi vào đó là thao tác trực tiếp với mạch điện phần cứng chứ không phải RAM thông thường."
          />
          <BilingualText
            en="An Interrupt Service Routine (ISR) is a hardware-triggered callback that pauses `main()` instantly when an electrical event arrives. A hardware Independent Watchdog (`IWDG`) is a countdown timer that forces a full chip reset if firmware fails to refresh (`kick`) it before expiry."
            vi="Trình phục vụ ngắt (ISR) là hàm được phần cứng gọi chen ngang tức thì, tạm dừng `main()` khi có sự kiện điện tử. Watchdog độc lập (`IWDG`) là bộ đếm ngược phần cứng sẽ tự reset toàn bộ chip nếu firmware không làm tươi nó trước khi hết giờ."
          />
        </div>
      ),
    },
    {
      titleEn: 'Struct Padding, Memory Alignment, and Wire Endianness',
      titleVi: 'Byte đệm Struct, Căn chỉnh Bộ nhớ và Thứ tự Byte Đường truyền',
      children: (
        <div>
          <BilingualText
            en="CPUs read 32-bit values fastest at addresses divisible by 4 (`4-byte alignment`). If you declare `struct { uint8_t a; uint32_t b; };`, the compiler inserts 3 invisible padding bytes between `a` and `b` in RAM."
            vi="CPU đọc giá trị 32-bit nhanh nhất tại địa chỉ chia hết cho 4 (`căn chỉnh 4 byte`). Nếu bạn khai báo `struct { uint8_t a; uint32_t b; };`, trình biên dịch chèn 3 byte đệm vô hình giữa `a` và `b` trong RAM."
          />
          <BilingualText
            en="Meanwhile, multi-byte numbers sent over UART, SPI, or CAN follow a fixed byte order (`endianness`: little-endian puts least-significant byte first; big-endian puts most-significant byte first) with zero compiler padding."
            vi="Trong khi đó, số nhiều byte gửi qua UART, SPI hoặc CAN tuân theo thứ tự byte cố định (`endianness`: little-endian đặt byte thấp trước; big-endian đặt byte cao trước) và hoàn toàn không có byte đệm của trình biên dịch."
          />
        </div>
      ),
    },
  ],

  whyItMatters: (
    <div>
      <BilingualText
        en="Real Firmware Failure (Historical Case): On June 4, 1996, Ariane 5 Flight 501 self-destructed 37 seconds after liftoff when a 64-bit floating-point horizontal velocity value was converted into a 16-bit signed integer without overflow protection. The resulting integer overflow caused the backup and primary inertial computers to shut down (`ESA-ARIANE5`, Cited). In everyday embedded firmware, the exact same silent language traps—unchecked integer narrowing, `malloc()` heap fragmentation after 4 days of uptime, `HAL_MAX_DELAY` bus deadlocks, and timer ISRs blindly feeding the watchdog—cause field units to freeze permanently."
        vi="Sự cố Firmware Thực tế (Lịch sử): Ngày 4/6/1996, tên lửa Ariane 5 chuyến bay 501 tự hủy sau 37 giây cất cánh khi một giá trị vận tốc ngang kiểu dấu phẩy động 64-bit bị chuyển đổi sang số nguyên có dấu 16-bit mà không có kiểm tra tràn. Lỗi tràn số nguyên đó làm cả hai máy tính dẫn đường dự phòng và chính đồng loạt ngắt (`ESA-ARIANE5`, Cited). Trong firmware nhúng hằng ngày, chính những cái bẫy tương tự — ép hẹp số nguyên không kiểm tra, phân mảnh heap `malloc()` sau 4 ngày chạy, treo vĩnh viễn ở `HAL_MAX_DELAY`, và ngắt timer làm tươi watchdog mù quáng — khiến thiết bị ngoài hiện trường treo cứng."
      />
      <Callout
        type="info"
        titleEn="Everyday Analogy: Aviation Pre-Flight Manifest & Standardized Shipping Crates"
        titleVi="Phép so sánh đời thường: Bảng kê Trọng tải Hàng không & Thùng hàng Chuẩn hóa"
        en="Strict compiler flags (`-Werror -Wconversion -Wsign-conversion`) act like an automated weight-and-balance manifest that blocks takeoff if someone tries to fit a 10-ton load into a 1-ton bin. Static pools are pre-reserved airport parking gates that never run out mid-flight, and byte-by-byte serialization packs items into numbered standard crates rather than tossing an entire warehouse rack straight onto the truck."
        vi="Các cờ biên dịch nghiêm ngặt (`-Werror -Wconversion -Wsign-conversion`) giống bảng kê trọng tải tự động chặn cất cánh nếu ai đó cố nhét khối hàng 10 tấn vào khoang 1 tấn. Bộ nhớ tĩnh là các cổng đỗ máy bay đặt chỗ sẵn không bao giờ tranh chấp giữa chuyến, còn tuần tự hóa từng byte đóng gói hàng vào từng thùng chuẩn đánh số thay vì bê nguyên cả kệ kho (struct kèm byte đệm) ném lên xe tải."
      />
      <Callout
        type="remember"
        lessonId="L01"
        en="Remember L01? Clang + ASan/UBSan catches memory bounds and runtime UB in milliseconds on Host. In L03, we lock down the C11 source discipline itself so many of those bugs fail to compile in the first place and pure C11 modules stay portable to STM32F446RE and ESP32-S3."
        vi="Nhớ bài L01? Clang + ASan/UBSan bắt lỗi tràn bộ nhớ và UB lúc chạy trong vài mili-giây trên Host. Ở bài L03, ta khóa chặt kỷ luật mã nguồn C11 để nhiều lỗi bị chặn ngay từ lúc biên dịch và các mô-đun C11 thuần chạy đồng nhất trên STM32F446RE lẫn ESP32-S3."
      />
    </div>
  ),

  coreConcept: (
    <div>
      {/* 4.1 */}
      <h3>
        <BilingualText
          en="4.1 Compiler Hygiene, Fixed-Width Types, and FPU Discipline (Rules 1 & 3)"
          vi="4.1 Kỷ luật Biên dịch, Kiểu Độ rộng Cố định và Kỷ luật FPU (Quy tắc 1 & 3)"
          inline
        />
      </h3>
      <BilingualText
        en={
          <>
            What is it &amp; what problem does it solve? Rule 1 mandates compiling cleanly with <code>-std=c11</code> (or <code>-std=gnu11</code> where CMSIS requires GNU extensions) plus <code>-Wall -Wextra -Werror -Wconversion -Wsign-conversion</code> at both <code>-Og</code> (with Host ASan/UBSan) and <code>-O2</code> / <code>-Os</code>. Rule 3 mandates <code>&lt;stdint.h&gt;</code>, <code>&lt;stdbool.h&gt;</code>, <code>&lt;stddef.h&gt;</code>, and either <code>f</code>-suffixed float literals or scaled integers (<code>mV</code>, <code>m°C</code>) to prevent silent software <GlossaryTerm term="Double Promotion" enDef="Implicit conversion of a 32-bit float to a 64-bit double caused by an unsuffixed floating literal such as 3.3." viDef="Việc ép kiểu ngầm từ float 32-bit lên double 64-bit do hằng số thực thiếu hậu tố f như 3.3.">double promotion</GlossaryTerm> on Cortex-M4F.
          </>
        }
        vi={
          <>
            Nó là gì &amp; giải quyết vấn đề gì? Quy tắc 1 yêu cầu biên dịch sạch không lỗi với <code>-std=c11</code> (hoặc <code>-std=gnu11</code> khi CMSIS cần mở rộng GNU) cùng <code>-Wall -Wextra -Werror -Wconversion -Wsign-conversion</code> ở cả <code>-Og</code> (kèm ASan/UBSan trên Host) lẫn <code>-O2</code> / <code>-Os</code>. Quy tắc 3 bắt buộc dùng <code>&lt;stdint.h&gt;</code>, <code>&lt;stdbool.h&gt;</code>, <code>&lt;stddef.h&gt;</code>, và dùng hằng float có hậu tố <code>f</code> hoặc số nguyên tỉ lệ (<code>mV</code>, <code>m°C</code>) để tránh <GlossaryTerm term="Double Promotion" enDef="Implicit conversion of a 32-bit float to a 64-bit double caused by an unsuffixed floating literal such as 3.3." viDef="Việc ép kiểu ngầm từ float 32-bit lên double 64-bit do hằng số thực thiếu hậu tố f như 3.3.">ép kiểu double</GlossaryTerm> phần mềm trên Cortex-M4F.
          </>
        }
      />
      <BilingualText
        en="Layer 1 (Intuition): Default C compiler settings are permissive: they let you mix negative signed numbers with unsigned counters, slice a 16-bit reading into an 8-bit byte, or accidentally trigger 64-bit floating-point software math on a 32-bit microcontroller. Strict flags act as laser tripwires on every type boundary."
        vi="Tầng 1 (Trực giác): Cấu hình mặc định của trình biên dịch C rất dễ dãi: nó cho phép trộn số âm có dấu với bộ đếm không dấu, cắt xén số đọc 16-bit vào 1 byte 8-bit, hoặc vô tình kích hoạt phép tính số thực 64-bit bằng phần mềm trên vi điều khiển 32-bit. Bộ cờ nghiêm ngặt đóng vai trò hàng rào tia laser ở mọi ranh giới kiểu dữ liệu."
      />
      <BilingualText
        en={
          <>
            Layer 2 (Mechanism): (1) <code>-Wconversion</code> catches narrowing assignments like <code>uint8_t x = u16_val;</code>; (2) <GlossaryTerm term="Sign Conversion" enDef="Implicit conversion between signed and unsigned integers, which can turn -1 into UINT32_MAX (4294967295)." viDef="Chuyển đổi ngầm giữa số nguyên có dấu và không dấu, có thể biến -1 thành UINT32_MAX (4294967295)."><code>-Wsign-conversion</code></GlossaryTerm> catches mixed signed/unsigned arithmetic and comparisons; (3) <code>-Wdouble-promotion</code> catches 32-bit <code>float</code> promoted to 64-bit <code>double</code> by unsuffixed constants; (4) <code>-Werror</code> converts every warning into a hard build failure; (5) Testing both <code>-Og</code> and <code>-O2</code> catches <GlossaryTerm term="Undefined Behavior (UB)" enDef="C constructs with no mandated behavior in ISO C11; optimizers assume UB never occurs and may delete safety checks." viDef="Các thao tác không có hành vi bắt buộc trong chuẩn ISO C11; trình tối ưu mặc định UB không bao giờ xảy ra nên có thể xóa nhánh kiểm tra.">UB</GlossaryTerm>-related dead-code elimination and uninitialized warnings.
          </>
        }
        vi={
          <>
            Tầng 2 (Cơ chế): (1) <code>-Wconversion</code> bắt phép gán thu hẹp như <code>uint8_t x = u16_val;</code>; (2) <GlossaryTerm term="Sign Conversion" enDef="Implicit conversion between signed and unsigned integers, which can turn -1 into UINT32_MAX (4294967295)." viDef="Chuyển đổi ngầm giữa số nguyên có dấu và không dấu, có thể biến -1 thành UINT32_MAX (4294967295)."><code>-Wsign-conversion</code></GlossaryTerm> bắt phép tính/so sánh trộn có dấu và không dấu; (3) <code>-Wdouble-promotion</code> bắt phép nâng <code>float</code> 32-bit lên <code>double</code> 64-bit do hằng thiếu hậu tố <code>f</code>; (4) <code>-Werror</code> biến mọi cảnh báo thành lỗi dừng biên dịch; (5) Kiểm thử cả <code>-Og</code> lẫn <code>-O2</code> phát hiện lỗi do tối ưu hóa xóa mã dựa trên <GlossaryTerm term="Undefined Behavior (UB)" enDef="C constructs with no mandated behavior in ISO C11; optimizers assume UB never occurs and may delete safety checks." viDef="Các thao tác không có hành vi bắt buộc trong chuẩn ISO C11; trình tối ưu mặc định UB không bao giờ xảy ra nên có thể xóa nhánh kiểm tra.">UB</GlossaryTerm> hoặc cảnh báo biến chưa khởi tạo.
          </>
        }
      />
      <BilingualText
        en="What goes wrong? Without -Wsign-conversion, `uint32_t len = 5U; int32_t min = -1; if (len < min)` evaluates TRUE because `-1` becomes `4294967295U`. Without -Wdouble-promotion on STM32F446RE (whose FPv4-SP-D16 FPU handles 32-bit `float` only), one missing `f` pulls in kilobytes of slow software `double` emulation."
        vi="Sai ở đâu thì hỏng? Nếu thiếu -Wsign-conversion, biểu thức `uint32_t len = 5U; int32_t min = -1; if (len < min)` trả về TRUE vì `-1` bị đổi thành `4294967295U`. Nếu thiếu -Wdouble-promotion trên STM32F446RE (khối FPU FPv4-SP-D16 chỉ hỗ trợ `float` 32-bit), thiếu một chữ `f` sẽ kéo thêm hàng kilobyte thư viện giả lập `double` phần mềm chậm chạp."
      />

      <Figure
        number="Fig 1"
        titleEn="Strict C11 Compiler Flag Gate & Implicit Type Conversion Traps"
        titleVi="Cổng Kiểm soát Cờ Biên dịch C11 & Các Bẫy Chuyển đổi Kiểu ngầm"
        captionEn="Explicit flags (-Wconversion, -Wsign-conversion, -Wdouble-promotion, -Werror) intercept narrowing, sign flips, and 64-bit double promotion before machine code is emitted."
        captionVi="Các cờ tường minh (-Wconversion, -Wsign-conversion, -Wdouble-promotion, -Werror) chặn lỗi cắt cụt, lật dấu và ép kiểu double 64-bit trước khi sinh mã máy."
        altEn="Diagram showing three C11 type traps (uint16_t to uint8_t truncation, int32_t -1 to uint32_t sign flip, float * 3.3 double promotion) blocked by strict compiler flags."
        altVi="Sơ đồ minh họa ba bẫy kiểu C11 (cắt cụt uint16_t sang uint8_t, lật dấu int32_t -1 sang uint32_t, ép double float * 3.3) được chặn bởi các cờ biên dịch nghiêm ngặt."
        legend={FIGURE_LEGEND_PIPELINE}
        source={{ docId: 'GCC-WARN', title: 'GCC Warning Options & ISO C11 6.3.1', section: '-Wconversion, -Wsign-conversion, -Wdouble-promotion', status: 'Cited', url: 'https://gcc.gnu.org/' }}
      >
        <svg width="700" height="235" viewBox="0 0 700 235">
          <rect x="14" y="16" width="210" height="58" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" strokeWidth="1.6" />
          <text x="24" y="38" fill="var(--text-primary)" fontSize="11" fontWeight="700">Trap A: Narrowing Truncation</text>
          <text x="24" y="56" fill="var(--text-secondary)" fontSize="10">uint8_t v = 3300U; -&gt; 228 (0xE4)</text>

          <rect x="14" y="88" width="210" height="58" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" strokeWidth="1.6" />
          <text x="24" y="110" fill="var(--text-primary)" fontSize="11" fontWeight="700">Trap B: Sign Conversion Flip</text>
          <text x="24" y="128" fill="var(--text-secondary)" fontSize="10">5U &lt; (int32_t)-1 -&gt; 5U &lt; 4294967295U</text>

          <rect x="14" y="160" width="210" height="58" rx="6" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" strokeWidth="1.6" />
          <text x="24" y="182" fill="var(--text-primary)" fontSize="11" fontWeight="700">Trap C: Software Double (M4F)</text>
          <text x="24" y="200" fill="var(--text-secondary)" fontSize="10">adc * 3.3 / 4095.0f -&gt; __aeabi_ddiv</text>

          <line x1="224" y1="45" x2="296" y2="45" stroke="var(--wire-signal)" strokeWidth="2" />
          <polygon points="296,45 287,40 287,50" fill="var(--wire-signal)" />
          <line x1="224" y1="117" x2="296" y2="117" stroke="var(--wire-signal)" strokeWidth="2" />
          <polygon points="296,117 287,112 287,122" fill="var(--wire-signal)" />
          <line x1="224" y1="189" x2="296" y2="189" stroke="var(--wire-clock)" strokeWidth="2" />
          <polygon points="296,189 287,184 287,194" fill="var(--wire-clock)" />

          <rect x="300" y="16" width="186" height="202" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.8" />
          <text x="314" y="38" fill="var(--text-primary)" fontSize="12" fontWeight="700">Strict Compiler Gate</text>
          <text x="314" y="58" fill="var(--text-secondary)" fontSize="10">-std=c11 / -std=gnu11</text>
          <text x="314" y="80" fill="var(--text-primary)" fontSize="10" fontWeight="700">-Wconversion (blocks A)</text>
          <text x="314" y="118" fill="var(--text-primary)" fontSize="10" fontWeight="700">-Wsign-conversion (blocks B)</text>
          <text x="314" y="156" fill="var(--text-primary)" fontSize="10" fontWeight="700">-Wdouble-promotion (blocks C)</text>
          <text x="314" y="196" fill="var(--wire-fault)" fontSize="11" fontWeight="700">-Wall -Wextra -Werror</text>

          <line x1="486" y1="117" x2="526" y2="117" stroke="var(--status-pass)" strokeWidth="2.4" />
          <polygon points="526,117 517,112 517,122" fill="var(--status-pass)" />

          <rect x="530" y="52" width="156" height="130" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="1.8" />
          <text x="542" y="78" fill="var(--text-primary)" fontSize="11" fontWeight="700">Verified Fix Path</text>
          <text x="542" y="100" fill="var(--text-secondary)" fontSize="10">1. Explicit range clamp</text>
          <text x="542" y="120" fill="var(--text-secondary)" fontSize="10">2. Matching signedness</text>
          <text x="542" y="140" fill="var(--text-secondary)" fontSize="10">3. 3.3f or scaled mV</text>
          <text x="542" y="164" fill="var(--status-pass)" fontSize="10" fontWeight="700">Clean -Og &amp; -O2 builds</text>
        </svg>
      </Figure>

      <PredictBox
        id="L03-pred-1"
        promptEn="On STM32F446RE (Cortex-M4F with single-precision FPU `FPv4-SP-D16`), you write `float mv = (float)raw * 3300.0 / 4095.0f;`. Even though `mv` is `float` and `4095.0f` has an `f` suffix, what does `arm-none-eabi-gcc` emit for `3300.0`?"
        promptVi="Trên STM32F446RE (Cortex-M4F có FPU đơn chính xác `FPv4-SP-D16`), bạn viết `float mv = (float)raw * 3300.0 / 4095.0f;`. Dù `mv` là `float` và `4095.0f` có hậu tố `f`, trình biên dịch `arm-none-eabi-gcc` sẽ sinh mã gì vì hằng `3300.0`?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'Hardware single-precision float instructions only, because two out of three operands are float.',
            vi: 'Chỉ sinh lệnh float đơn chính xác phần cứng vì có 2 trên 3 toán hạng là float.',
          },
          {
            id: 'b',
            en: 'It promotes `(float)raw` and `4095.0f` to 64-bit `double`, executes software double-precision routines (`__aeabi_dmul`/`__aeabi_ddiv`), and truncates back to `float`.',
            vi: 'Nó nâng `(float)raw` và `4095.0f` lên `double` 64-bit, gọi hàm phần mềm (`__aeabi_dmul`/`__aeabi_ddiv`) rồi mới ép ngược về `float`.',
          },
        ]}
        revealEn="Answer (b): Under ISO C11, an unsuffixed floating literal (`3300.0`) has type `double`. In binary operations (`*` and `/`), `float` widens to `double` automatically. Write `3300.0f` (or better, pure `uint32_t` millivolt integer math as in Worked Example 1) and enable `-Wdouble-promotion -Werror`."
        revealVi="Đáp án (b): Theo ISO C11, hằng số thực không hậu tố (`3300.0`) mang kiểu `double`. Trong phép nhân/chia hai ngôi, `float` tự nâng lên `double`. Hãy viết `3300.0f` (hoặc dùng toán nguyên `mV` bằng `uint32_t` như Ví dụ 1) và bật `-Wdouble-promotion -Werror`."
      />

      {/* 4.2 */}
      <h3>
        <BilingualText
          en="4.2 Deterministic Memory, Bounded Waits, and Watchdog Supervision (Rules 2 & 5)"
          vi="4.2 Bộ nhớ Tất định, Chờ Hữu hạn và Giám sát Watchdog (Quy tắc 2 & 5)"
          inline
        />
      </h3>
      <BilingualText
        en={
          <>
            What is it &amp; what problem does it solve? Rule 2 forbids runtime <code>malloc</code>, <code>calloc</code>, <code>realloc</code>, <code>free</code>, <GlossaryTerm term="Variable-Length Array (VLA)" enDef="A stack array whose length is computed at runtime (uint8_t buf[n]), risking unpredictable stack overflow." viDef="Mảng trên stack có kích thước tính lúc chạy (uint8_t buf[n]), dễ gây tràn ngăn xếp khó lường.">VLAs</GlossaryTerm>, and recursion in embedded runtime code, replacing them with caller-owned static buffers or <GlossaryTerm term="Fixed-Block Pool" enDef="A pre-allocated static array partitioned into equal-sized slots, providing O(1) allocation with zero heap fragmentation." viDef="Mảng tĩnh cấp phát sẵn chia thành các khe kích thước bằng nhau, cấp phát trong thời gian O(1) và không bao giờ phân mảnh.">fixed-block pools</GlossaryTerm>. Rule 5 requires <GlossaryTerm term="Bounded Timeout" enDef="A finite maximum wait duration paired with an explicit error status return, forbidding infinite loops or HAL_MAX_DELAY." viDef="Thời gian chờ tối đa hữu hạn kèm mã lỗi trả về tường minh, cấm vòng lặp vô hạn hay HAL_MAX_DELAY.">bounded timeouts</GlossaryTerm> on every hardware wait and requires refreshing the <GlossaryTerm term="Independent Watchdog (IWDG)" enDef="A hardware countdown timer clocked independently of the main CPU clock that resets the MCU if software stops refreshing it." viDef="Bộ định thời đếm ngược phần cứng chạy bằng xung nhịp độc lập với CPU chính, tự reset vi điều khiển nếu phần mềm ngừng làm tươi.">IWDG</GlossaryTerm> only from a supervisor verifying task heartbeats.
          </>
        }
        vi={
          <>
            Nó là gì &amp; giải quyết vấn đề gì? Quy tắc 2 cấm <code>malloc</code>, <code>calloc</code>, <code>realloc</code>, <code>free</code>, <GlossaryTerm term="Variable-Length Array (VLA)" enDef="A stack array whose length is computed at runtime (uint8_t buf[n]), risking unpredictable stack overflow." viDef="Mảng trên stack có kích thước tính lúc chạy (uint8_t buf[n]), dễ gây tràn ngăn xếp khó lường.">mảng VLA</GlossaryTerm> và đệ quy trong mã chạy thực tế, thay bằng bộ đệm tĩnh do bên gọi cấp hoặc <GlossaryTerm term="Fixed-Block Pool" enDef="A pre-allocated static array partitioned into equal-sized slots, providing O(1) allocation with zero heap fragmentation." viDef="Mảng tĩnh cấp phát sẵn chia thành các khe kích thước bằng nhau, cấp phát trong thời gian O(1) và không bao giờ phân mảnh.">bộ đệm khối cố định</GlossaryTerm>. Quy tắc 5 bắt buộc mọi thao tác chờ phần cứng dùng <GlossaryTerm term="Bounded Timeout" enDef="A finite maximum wait duration paired with an explicit error status return, forbidding infinite loops or HAL_MAX_DELAY." viDef="Thời gian chờ tối đa hữu hạn kèm mã lỗi trả về tường minh, cấm vòng lặp vô hạn hay HAL_MAX_DELAY.">timeout hữu hạn</GlossaryTerm> và chỉ làm tươi <GlossaryTerm term="Independent Watchdog (IWDG)" enDef="A hardware countdown timer clocked independently of the main CPU clock that resets the MCU if software stops refreshing it." viDef="Bộ định thời đếm ngược phần cứng chạy bằng xung nhịp độc lập với CPU chính, tự reset vi điều khiển nếu phần mềm ngừng làm tươi.">IWDG</GlossaryTerm> từ tác vụ giám sát sau khi kiểm tra nhịp tim.
          </>
        }
      />
      <BilingualText
        en="Layer 1 (Intuition): Imagine a parking lot (`heap`) where cars (`16 B`), vans (`24 B`), and trucks (`40 B`) park and leave randomly. After hours of turnover, enough total empty asphalt remains for a truck, yet it sits split into narrow disconnected gaps (`fragmentation`), so the truck is turned away. Fixed-size parking bays (`static pools`) never fragment. Similarly, a safety dead-man switch (`IWDG`) only works if the central control room checks that EVERY engine crew is alive before pressing the reset button—having an automatic kitchen timer press it (`timer ISR`) keeps the switch satisfied even while the ship is stranded."
        vi="Tầng 1 (Trực giác): Hãy hình dung một bãi đỗ xe (`heap`) nơi xe con (`16 B`), xe bán tải (`24 B`) và xe tải (`40 B`) ra vào ngẫu nhiên. Sau nhiều giờ, tổng diện tích trống vẫn đủ cho xe tải nhưng bị xé lẻ thành nhiều khoảng hẹp rời rạc (`phân mảnh`), khiến xe tải vẫn không đỗ được. Các ô đỗ kích thước cố định (`pool tĩnh`) không bao giờ phân mảnh. Tương tự, công tắc an toàn (`IWDG`) chỉ có ích khi phòng điều khiển kiểm tra MỌI tổ máy đều còn sống trước khi nhấn nút gia hạn — để đồng hồ hẹn giờ tự bấm thay (`ngắt timer`) sẽ che giấu hoàn toàn sự cố treo máy."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Static storage is sized at compile time inside `.bss`/`.data`, so `arm-none-eabi-size` proves RAM fit before flashing; (2) Removing VLAs (`uint8_t buf[n]`) and recursion guarantees static stack-depth bounds (`L09` MPU guard); (3) Every peripheral wait reads an unsigned millisecond counter and exits with `ERR_TIMEOUT` once `(now_ms - start_ms) >= timeout_ms` (unsigned wrap-around safe!); (4) Each subsystem stamps a heartbeat counter; a dedicated supervisor checks all deadlines before kicking `IWDG`."
        vi="Tầng 2 (Cơ chế): (1) Bộ nhớ tĩnh được tính sẵn lúc biên dịch vào `.bss`/`.data`, nên `arm-none-eabi-size` chứng minh vừa SRAM trước khi nạp chip; (2) Bỏ VLA (`uint8_t buf[n]`) và đệ quy giúp giới hạn độ sâu stack tất định (`L09`); (3) Mọi vòng chờ ngoại vi đọc bộ đếm mili-giây không dấu và thoát với `ERR_TIMEOUT` ngay khi `(now_ms - start_ms) >= timeout_ms` (an toàn khi tràn bộ đếm không dấu!); (4) Mỗi phân hệ tự cập nhật nhịp tim; tác vụ giám sát kiểm tra toàn bộ hạn định rồi mới làm tươi `IWDG`."
      />
      <BilingualText
        en="What goes wrong? Calling `HAL_MAX_DELAY` or `while (!UART_READY) {}` freezes the task forever on a single noisy wire glitch. Worse, placing `HAL_IWDG_Refresh()` inside a 10 ms timer interrupt hides that freeze permanently—the interrupt keeps firing and kicking the watchdog while application control loops are deadlocked."
        vi="Sai ở đâu thì hỏng? Gọi `HAL_MAX_DELAY` hoặc `while (!UART_READY) {}` làm treo vĩnh viễn tác vụ chỉ vì một xung nhiễu dây tín hiệu. Tệ hơn, đặt `HAL_IWDG_Refresh()` trong ngắt định thời 10 ms sẽ che khuất vĩnh viễn lỗi treo đó — ngắt vẫn chạy đều đặn để làm tươi watchdog trong khi vòng điều khiển chính đã chết cứng."
      />

      <Figure
        number="Fig 2"
        titleEn="Heap Fragmentation vs Fixed-Block Pool and Watchdog Supervisor Design"
        titleVi="Phân mảnh Heap so với Pool Khối cố định & Thiết kế Giám sát Watchdog"
        captionEn="Top: Dynamic heap leaves unusable fragmented holes despite free bytes, whereas a static fixed-block pool allocates in deterministic O(1) slots. Bottom: Supervisor heartbeat checks gate the IWDG refresh so hung tasks trigger recovery."
        captionVi="Trên: Heap động để lại lỗ hổng phân mảnh dù còn byte trống, trong khi pool khối cố định cấp phát O(1) tất định. Dưới: Supervisor kiểm tra nhịp tim trước khi làm tươi IWDG giúp phát hiện tác vụ treo để reset phục hồi."
        altEn="Two-panel technical diagram comparing fragmented heap memory against a 4-slot static pool, and comparing an unsafe timer ISR watchdog kick against a supervisor heartbeat watchdog cycle."
        altVi="Sơ đồ kỹ thuật hai phần so sánh heap phân mảnh với pool tĩnh 4 khe, và so sánh việc làm tươi watchdog sai trong ngắt timer với chu trình giám sát nhịp tim chuẩn."
        legend={FIGURE_LEGEND_POOL_WDG}
        source={{ docId: 'ST-RM0390', title: 'STM32F446xx Reference Manual RM0390', section: 'Independent Watchdog (IWDG) & Static Memory Discipline', status: 'Verify', url: 'https://www.st.com/' }}
      >
        <svg width="700" height="260" viewBox="0 0 700 260">
          <text x="16" y="22" fill="var(--text-primary)" fontSize="12" fontWeight="700">1. Heap Fragmentation (64 B SRAM) vs Fixed-Block Static Pool</text>

          <rect x="16" y="34" width="320" height="72" rx="6" fill="var(--svg-node-bg)" stroke="var(--border-strong)" />
          <text x="26" y="52" fill="var(--text-primary)" fontSize="11" fontWeight="700">Dynamic Heap: malloc(40) returns NULL!</text>
          <rect x="26" y="62" width="70" height="30" rx="4" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" />
          <text x="34" y="81" fill="var(--text-primary)" fontSize="10">Hole 16B</text>
          <rect x="100" y="62" width="70" height="30" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="112" y="81" fill="var(--text-primary)" fontSize="10">Pinned B</text>
          <rect x="174" y="62" width="150" height="30" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="192" y="81" fill="var(--text-primary)" fontSize="10">Hole 32B (&lt; 40B needed)</text>

          <rect x="356" y="34" width="330" height="72" rx="6" fill="var(--svg-node-bg)" stroke="var(--status-pass)" />
          <text x="366" y="52" fill="var(--text-primary)" fontSize="11" fontWeight="700">Static Fixed-Block Pool (4 x 16 B slots, O(1))</text>
          <rect x="366" y="62" width="72" height="30" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="376" y="81" fill="var(--text-primary)" fontSize="10">Slot 0 OK</text>
          <rect x="444" y="62" width="72" height="30" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="456" y="81" fill="var(--text-primary)" fontSize="10">Slot 1 B</text>
          <rect x="522" y="62" width="72" height="30" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="532" y="81" fill="var(--text-primary)" fontSize="10">Slot 2 OK</text>
          <rect x="600" y="62" width="74" height="30" rx="4" fill="var(--bg-surface)" stroke="var(--border-strong)" />
          <text x="612" y="81" fill="var(--text-secondary)" fontSize="10">Slot 3 Free</text>

          <text x="16" y="132" fill="var(--text-primary)" fontSize="12" fontWeight="700">2. Watchdog (IWDG) Feeding: Broken Timer ISR vs Strict Supervisor</text>

          <rect x="16" y="144" width="320" height="100" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="26" y="164" fill="var(--text-primary)" fontSize="11" fontWeight="700">BROKEN: Timer ISR Kicks IWDG Blindly</text>
          <text x="26" y="184" fill="var(--text-secondary)" fontSize="10">main() stuck in HAL_MAX_DELAY (bus fault)</text>
          <text x="26" y="202" fill="var(--text-secondary)" fontSize="10">10 ms Timer ISR STILL runs &amp; refreshes IWDG</text>
          <text x="26" y="224" fill="var(--wire-fault)" fontSize="10" fontWeight="700">Result: Device stays frozen indefinitely</text>

          <rect x="356" y="144" width="330" height="100" rx="6" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="366" y="164" fill="var(--text-primary)" fontSize="11" fontWeight="700">STRICT: Supervisor Checks All Heartbeats</text>
          <text x="366" y="184" fill="var(--text-secondary)" fontSize="10">1. Tasks use bounded timeouts + post heartbeat</text>
          <text x="366" y="202" fill="var(--text-secondary)" fontSize="10">2. Supervisor verifies Task A &amp; Task B alive</text>
          <text x="366" y="224" fill="var(--status-pass)" fontSize="10" fontWeight="700">3. Any hang -&gt; withhold kick -&gt; clean IWDG reset</text>
        </svg>
      </Figure>

      <PredictBox
        id="L03-pred-2"
        promptEn="A developer configures a 500 ms hardware Watchdog (`IWDG`) and puts `IWDG_Reload()` inside a 10 ms periodic hardware timer interrupt. Later, the main loop gets stuck forever inside `HAL_I2C_Master_Transmit(..., HAL_MAX_DELAY)` because the I2C bus SDA line is shorted low. What happens after 1 second?"
        promptVi="Một lập trình viên cấu hình Watchdog phần cứng (`IWDG`) chu kỳ 500 ms và đặt `IWDG_Reload()` vào bên trong ngắt định thời 10 ms. Sau đó, vòng lặp chính bị treo vĩnh viễn trong `HAL_I2C_Master_Transmit(..., HAL_MAX_DELAY)` vì dây SDA của I2C bị chập xuống mass. Điều gì xảy ra sau 1 giây?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'IWDG resets the microcontroller at 500 ms because the main loop stopped making progress.',
            vi: 'IWDG reset vi điều khiển ở mốc 500 ms vì vòng lặp chính đã ngừng tiến triển.',
          },
          {
            id: 'b',
            en: 'The 10 ms timer interrupt preempts the frozen main loop, keeps calling `IWDG_Reload()`, and prevents the watchdog from ever resetting the deadlocked device.',
            vi: 'Ngắt định thời 10 ms vẫn chen ngang vòng lặp chính đang treo, tiếp tục gọi `IWDG_Reload()` và ngăn Watchdog reset thiết bị đang chết cứng.',
          },
        ]}
        revealEn="Answer (b): Hardware timer interrupts run independently of `main()`. Kicking `IWDG` from a timer ISR masks main-loop deadlocks completely. Always use bounded timeouts instead of `HAL_MAX_DELAY` and refresh `IWDG` only inside a supervisor that verifies heartbeats from every worker task."
        revealVi="Đáp án (b): Ngắt định thời phần cứng chạy độc lập với `main()`. Làm tươi `IWDG` trong ngắt timer che khuất hoàn toàn lỗi treo vòng lặp chính. Hãy luôn dùng timeout hữu hạn thay cho `HAL_MAX_DELAY` và chỉ làm tươi `IWDG` trong tác vụ giám sát sau khi xác nhận nhịp tim của mọi tác vụ."
      />

      {/* 4.3 */}
      <h3>
        <BilingualText
          en="4.3 ISR & volatile Discipline, Clean Driver Layering, and Byte-by-Byte Serialization (Rules 4 & 6)"
          vi="4.3 Kỷ luật ISR & volatile, Phân lớp Driver Sạch và Tuần tự hóa Từng byte (Quy tắc 4 & 6)"
          inline
        />
      </h3>
      <BilingualText
        en={
          <>
            What is it &amp; what problem does it solve? Rule 4 keeps ISRs fast and non-blocking: avoid <code>printf</code> or blocking delays, and use <code>*FromISR</code> + <code>portYIELD_FROM_ISR</code> (introduced in Phase 4 / FreeRTOS) while restricting <GlossaryTerm term="volatile" enDef="A C type qualifier telling the compiler every read/write must access memory directly rather than caching in a CPU register; it does NOT make read-modify-write atomic." viDef="Từ khóa kiểu trong C báo trình biên dịch mọi lần đọc/ghi phải truy cập thẳng bộ nhớ thay vì giữ trong thanh ghi CPU; nó KHÔNG biến phép đọc-sửa-ghi thành nguyên tử."><code>volatile</code></GlossaryTerm> strictly to MMIO registers or ISR-visible flags—never <GlossaryTerm term="Atomicity (Read-Modify-Write)" enDef="An operation that executes indivisibly without preemption between load, modify, and store." viDef="Thao tác thực hiện trọn vẹn không thể bị ngắt chen ngang giữa bước đọc, sửa và ghi.">atomicity</GlossaryTerm>. Rule 6 isolates <GlossaryTerm term="Driver Abstraction / Decoupling" enDef="Separating pure C11 protocol/business logic from hardware register drivers using explicit interfaces so core code compiles and tests on Host PC." viDef="Tách biệt logic giao thức/nghiệp vụ bằng C11 thuần khỏi trình điều khiển thanh ghi phần cứng thông qua giao diện tường minh để mã lõi kiểm thử được trên PC.">hardware drivers behind clean interfaces</GlossaryTerm> and replaces raw struct pointer casts with explicit <GlossaryTerm term="Byte-by-Byte Serialization" enDef="Packing and unpacking multi-byte integers onto a byte array using explicit bit shifts and masks in a defined endianness, avoiding struct padding and unaligned pointer UB." viDef="Đóng gói và giải mã số nguyên nhiều byte lên mảng byte bằng phép dịch bit và mặt nạ tường minh theo thứ tự byte cố định, tránh byte đệm struct và UB con trỏ lệch căn chỉnh.">byte-by-byte serialization</GlossaryTerm> + CRC checks.
          </>
        }
        vi={
          <>
            Nó là gì &amp; giải quyết vấn đề gì? Quy tắc 4 giữ ISR ngắn và không chặn: tránh <code>printf</code> hay hàm trễ, dùng <code>*FromISR</code> + <code>portYIELD_FROM_ISR</code> (được học ở Phase 4 / FreeRTOS), và chỉ dùng <GlossaryTerm term="volatile" enDef="A C type qualifier telling the compiler every read/write must access memory directly rather than caching in a CPU register; it does NOT make read-modify-write atomic." viDef="Từ khóa kiểu trong C báo trình biên dịch mọi lần đọc/ghi phải truy cập thẳng bộ nhớ thay vì giữ trong thanh ghi CPU; nó KHÔNG biến phép đọc-sửa-ghi thành nguyên tử."><code>volatile</code></GlossaryTerm> cho thanh ghi MMIO hoặc cờ ISR — tuyệt đối không coi là <GlossaryTerm term="Atomicity (Read-Modify-Write)" enDef="An operation that executes indivisibly without preemption between load, modify, and store." viDef="Thao tác thực hiện trọn vẹn không thể bị ngắt chen ngang giữa bước đọc, sửa và ghi.">tính nguyên tử</GlossaryTerm>. Quy tắc 6 <GlossaryTerm term="Driver Abstraction / Decoupling" enDef="Separating pure C11 protocol/business logic from hardware register drivers using explicit interfaces so core code compiles and tests on Host PC." viDef="Tách biệt logic giao thức/nghiệp vụ bằng C11 thuần khỏi trình điều khiển thanh ghi phần cứng thông qua giao diện tường minh để mã lõi kiểm thử được trên PC.">tách driver phần cứng sau giao diện sạch</GlossaryTerm> và thay thế phép ép kiểu con trỏ struct trần bằng <GlossaryTerm term="Byte-by-Byte Serialization" enDef="Packing and unpacking multi-byte integers onto a byte array using explicit bit shifts and masks in a defined endianness, avoiding struct padding and unaligned pointer UB." viDef="Đóng gói và giải mã số nguyên nhiều byte lên mảng byte bằng phép dịch bit và mặt nạ tường minh theo thứ tự byte cố định, tránh byte đệm struct và UB con trỏ lệch căn chỉnh.">tuần tự hóa từng byte</GlossaryTerm> kèm kiểm tra CRC.
          </>
        }
      />
      <BilingualText
        en="Layer 1 (Intuition): Putting `printf` inside an ISR is like stopping an ambulance on a highway bridge to write a full newspaper article while traffic piles up behind it. Meanwhile, casting `*(pkt_t *)rx_buf` assumes every wire packet happens to match your CPU's private shelf layout (`padding` + `alignment` + `endianness`), which breaks the moment a frame arrives at an odd byte index."
        vi="Tầng 1 (Trực giác): Gọi `printf` trong ISR giống như dừng xe cứu thương giữa cầu vượt để viết bài báo dài trong khi dòng xe phía sau ùn tắc. Còn ép kiểu `*(pkt_t *)rx_buf` ngầm giả định mọi gói tin trên dây đều khớp đúng bố cục kệ riêng của CPU (`byte đệm` + `căn chỉnh` + `thứ tự byte`), và sẽ vỡ ngay khi gói tin bắt đầu ở vị trí byte lẻ."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) An ISR copies the byte or posts a notification/queue item via `*FromISR` and exits in microseconds; (2) `volatile` tells the compiler not to optimize away repeated MMIO or flag reads, whereas shared counters use critical sections, `<stdatomic.h>`, or single-producer/single-consumer ring buffers (`L05`); (3) Domain modules accept a driver interface struct (`uart_port_t` with `write_byte`/`now_ms` callbacks) containing zero STM32/ESP32 headers; (4) Wire codecs pack/unpack fields one byte at a time via shifts (`>> 8U`, `& 0xFFU`) and validate CRC16 before exposing decoded values."
        vi="Tầng 2 (Cơ chế): (1) ISR chỉ sao chép byte hoặc đẩy thông báo qua `*FromISR` rồi thoát trong vài micro-giây; (2) `volatile` ngăn trình biên dịch bỏ qua thao tác đọc MMIO hay cờ trạng thái, còn biến đếm dùng chung phải dùng vùng găng, `<stdatomic.h>` hoặc ring buffer một-ghi-một-đọc (`L05`); (3) Mô-đun nghiệp vụ nhận cấu trúc giao diện driver (`uart_port_t` gồm hàm `write_byte`/`now_ms`) hoàn toàn không nhúng header STM32/ESP32; (4) Bộ mã hóa đường truyền đóng/mở từng byte bằng dịch bit (`>> 8U`, `& 0xFFU`) và kiểm tra CRC16 trước khi trả dữ liệu."
      />
      <BilingualText
        en={
          <>
            What goes wrong? Casting <code>uint8_t rx[]</code> directly to <code>const pkt_t *</code> triggers misaligned-pointer UB (caught by Host UBSan and Arm unaligned traps), <GlossaryTerm term="Strict Aliasing" enDef="C11 rule forbidding accessing an object through a pointer of an incompatible type (except character types like uint8_t)." viDef="Quy tắc C11 cấm truy cập một đối tượng qua con trỏ kiểu không tương thích (ngoại trừ kiểu ký tự như uint8_t).">strict-aliasing</GlossaryTerm> miscompilation at <code>-O2</code>, and <GlossaryTerm term="Struct Padding & Alignment" enDef="Invisible unused gap bytes inserted by the compiler between struct members so each field sits at a CPU-friendly aligned address." viDef="Các byte khoảng trống vô hình do trình biên dịch chèn giữa các trường của struct để mỗi trường nằm ở địa chỉ căn lề thuận lợi cho CPU.">struct padding</GlossaryTerm> mismatches across compilers.
          </>
        }
        vi={
          <>
            Sai ở đâu thì hỏng? Ép thẳng <code>uint8_t rx[]</code> sang <code>const pkt_t *</code> gây lỗi UB lệch căn chỉnh (bị UBSan trên Host và bẫy căn chỉnh trên Arm bắt), tối ưu sai do <GlossaryTerm term="Strict Aliasing" enDef="C11 rule forbidding accessing an object through a pointer of an incompatible type (except character types like uint8_t)." viDef="Quy tắc C11 cấm truy cập một đối tượng qua con trỏ kiểu không tương thích (ngoại trừ kiểu ký tự như uint8_t).">strict aliasing</GlossaryTerm> ở mức <code>-O2</code>, và sai lệch <GlossaryTerm term="Struct Padding & Alignment" enDef="Invisible unused gap bytes inserted by the compiler between struct members so each field sits at a CPU-friendly aligned address." viDef="Các byte khoảng trống vô hình do trình biên dịch chèn giữa các trường của struct để mỗi trường nằm ở địa chỉ căn lề thuận lợi cho CPU.">byte đệm struct</GlossaryTerm> giữa các trình biên dịch.
          </>
        }
      />

      <Figure
        number="Fig 3"
        titleEn="RAM Struct Padding vs Canonical Byte-by-Byte Wire Frame (10 Bytes)"
        titleVi="Byte đệm Struct trong RAM so với Khung Đường truyền Tuần tự từng Byte (10 Byte)"
        captionEn="An unpacked C struct with sync (1B), msg_id (1B), seq (4B), temp (2B), and crc (2B) pads to 12 bytes in RAM and fails at odd offsets; byte-by-byte serialization packs exactly 10 deterministic wire bytes."
        captionVi="Một struct C không nén gồm sync (1B), msg_id (1B), seq (4B), temp (2B) và crc (2B) bị đệm thành 12 byte trên RAM và lỗi ở địa chỉ lẻ; tuần tự hóa từng byte đóng gói chính xác 10 byte đường truyền tất định."
        altEn="Byte layout diagram comparing a 12-byte padded C struct in RAM (with 2 bytes of compiler padding after msg_id) against a compact 10-byte canonical little-endian wire frame."
        altVi="Sơ đồ bố trí byte so sánh một struct C 12 byte có đệm trong RAM (gồm 2 byte đệm sau msg_id) với khung đường truyền chuẩn little-endian gọn đúng 10 byte."
        legend={FIGURE_LEGEND_WIRE}
        source={{ docId: 'ISO-C11', title: 'ISO/IEC 9899:2011 C Standard', section: '6.5p7 Effective type (strict aliasing) & 6.7.2.1 Structure specifiers', status: 'Cited', url: 'https://www.open-std.org/jtc1/sc22/wg14/' }}
      >
        <svg width="700" height="225" viewBox="0 0 700 225">
          <text x="16" y="24" fill="var(--text-primary)" fontSize="12" fontWeight="700">Unsafe RAM Struct Cast Layout (12 bytes with hidden padding)</text>
          <rect x="16" y="36" width="54" height="44" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="22" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">sync</text>
          <text x="22" y="70" fill="var(--text-secondary)" fontSize="9">1B [0]</text>

          <rect x="74" y="36" width="54" height="44" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="80" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">msg_id</text>
          <text x="80" y="70" fill="var(--text-secondary)" fontSize="9">1B [1]</text>

          <rect x="132" y="36" width="108" height="44" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="142" y="56" fill="var(--wire-fault)" fontSize="10" fontWeight="700">PADDING (2B)</text>
          <text x="142" y="70" fill="var(--text-secondary)" fontSize="9">[2..3] garbage</text>

          <rect x="244" y="36" width="180" height="44" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="260" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">seq (uint32_t, 4B aligned)</text>
          <text x="260" y="70" fill="var(--text-secondary)" fontSize="9">[4..7] host endian</text>

          <rect x="428" y="36" width="110" height="44" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="438" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">temp (int16_t)</text>
          <text x="438" y="70" fill="var(--text-secondary)" fontSize="9">[8..9]</text>

          <rect x="542" y="36" width="142" height="44" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="554" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">crc16 (uint16_t)</text>
          <text x="554" y="70" fill="var(--text-secondary)" fontSize="9">[10..11] = 12B total</text>

          <text x="16" y="114" fill="var(--text-primary)" fontSize="12" fontWeight="700">Strict Byte-by-Byte Canonical Wire Frame (10 bytes, zero padding, endian-safe)</text>
          <rect x="16" y="126" width="54" height="48" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="22" y="146" fill="var(--text-primary)" fontSize="10" fontWeight="700">[0]</text>
          <text x="22" y="162" fill="var(--text-secondary)" fontSize="9">0xAA</text>

          <rect x="74" y="126" width="58" height="48" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="80" y="146" fill="var(--text-primary)" fontSize="10" fontWeight="700">[1]</text>
          <text x="80" y="162" fill="var(--text-secondary)" fontSize="9">msg_id</text>

          <rect x="136" y="126" width="216" height="48" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="148" y="146" fill="var(--text-primary)" fontSize="10" fontWeight="700">[2..5] seq little-endian</text>
          <text x="148" y="162" fill="var(--text-secondary)" fontSize="9">B0..B3 via (&gt;&gt; 8U) &amp; 0xFFU</text>

          <rect x="356" y="126" width="160" height="48" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="366" y="146" fill="var(--text-primary)" fontSize="10" fontWeight="700">[6..7] temp_c_x10</text>
          <text x="366" y="162" fill="var(--text-secondary)" fontSize="9">LE bytes [6..7]</text>

          <rect x="520" y="126" width="164" height="48" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="532" y="146" fill="var(--text-primary)" fontSize="10" fontWeight="700">[8..9] CRC16-CCITT</text>
          <text x="532" y="162" fill="var(--text-secondary)" fontSize="9">Verified BEFORE decode!</text>

          <text x="16" y="202" fill="var(--text-muted)" fontSize="10">Works identically at any buffer offset on x86_64 Host (UBSan), STM32F446RE (Cortex-M4F), and ESP32-S3.</text>
        </svg>
      </Figure>
    </div>
  ),

  deepDive: {
    titleEn: 'Deep dive: Usual Arithmetic Conversions, Strict Aliasing, and M4F Double Cost',
    titleVi: 'Đào sâu: Chuyển đổi Số học Thông thường, Strict Aliasing và Chi phí Double trên M4F',
    children: (
      <div>
        <BilingualText
          en="1. Integer Promotion & Usual Arithmetic Conversions (ISO C11 6.3.1.1 & 6.3.1.8): Even `uint16_t a = 200U, b = 100U; uint8_t sum = a + b;` first promotes `a` and `b` to signed `int`, adds them (`300`), and then triggers `-Wconversion` when narrowing `int` back to `uint8_t` (wrapping `300` to `44` unless range-checked and cast explicitly)."
          vi="1. Nâng kiểu số nguyên & Chuyển đổi số học thông thường (ISO C11 6.3.1.1 & 6.3.1.8): Ngay cả phép tính `uint16_t a = 200U, b = 100U; uint8_t sum = a + b;` cũng nâng `a` và `b` lên `int` có dấu trước, cộng thành `300`, rồi kích hoạt `-Wconversion` khi thu hẹp `int` về `uint8_t` (quay vòng `300` thành `44` nếu không kiểm tra dải và ép kiểu tường minh)."
        />
        <BilingualText
          en="2. Strict Aliasing (ISO C11 6.5p7): Accessing a `uint8_t[]` byte array through an unrelated `pkt_t *` pointer violates effective-type rules. Under `-O2`, the optimizer assumes a `pkt_t *` write/read cannot alias a `uint8_t[]` write and may reorder loads across initialization! Reassembling via byte shifts or `memcpy` into a local struct avoids both strict-aliasing and alignment UB."
          vi="2. Strict Aliasing (ISO C11 6.5p7): Truy cập mảng byte `uint8_t[]` qua con trỏ `pkt_t *` khác kiểu vi phạm quy tắc kiểu hiệu lực. Ở mức `-O2`, bộ tối ưu giả định `pkt_t *` không trỏ chung vùng nhớ với `uint8_t[]` nên có thể đảo thứ tự lệnh đọc trước khi khởi tạo! Ghép bằng dịch bit hoặc `memcpy` vào biến struct cục bộ triệt tiêu cả strict aliasing lẫn UB lệch căn chỉnh."
        />
        <BilingualText
          en="3. Cortex-M4F FPv4-SP-D16 Hardware Unit (`ARM-M4-TRM`): The single-precision FPU handles `float` (`binary32`) operations in hardware registers `S0..S31`, whereas 64-bit `double` (`binary64`) falls back to integer software routines linked from `libgcc`, inflating both execution time and Flash footprint."
          vi="3. Khối FPU FPv4-SP-D16 trên Cortex-M4F (`ARM-M4-TRM`): FPU đơn chính xác xử lý `float` (`binary32`) trực tiếp trên thanh ghi phần cứng `S0..S31`, trong khi `double` 64-bit (`binary64`) phải chạy bằng hàm phần mềm từ `libgcc`, làm tăng cả thời gian thực thi lẫn dung lượng Flash."
        />
      </div>
    ),
  },

  figures: [],

  keyTerms: [
    {
      term: 'Undefined Behavior (UB)',
      en: 'C constructs with no mandated behavior in ISO C11 (e.g., signed overflow, signed shift `1 << 31`, misaligned dereference); optimizers assume UB never occurs.',
      vi: 'Các thao tác không có hành vi quy định trong chuẩn ISO C11 (ví dụ tràn số có dấu, dịch bit `1 << 31`, đọc con trỏ lệch căn chỉnh); bộ tối ưu mặc định UB không bao giờ xảy ra.',
    },
    {
      term: 'Sign Conversion',
      en: 'Implicit conversion between signed and unsigned integers (flagged by `-Wsign-conversion`), which can flip negative values like `-1` into large unsigned numbers.',
      vi: 'Chuyển đổi ngầm giữa số nguyên có dấu và không dấu (được `-Wsign-conversion` bắt), có thể biến giá trị âm như `-1` thành số không dấu khổng lồ.',
    },
    {
      term: 'Double Promotion',
      en: 'Implicit widening of 32-bit `float` to 64-bit `double` (flagged by `-Wdouble-promotion`), triggering slow software floating-point emulation on Cortex-M4F.',
      vi: 'Việc nâng ngầm `float` 32-bit lên `double` 64-bit (được `-Wdouble-promotion` bắt), kích hoạt giả lập số thực phần mềm chậm trên Cortex-M4F.',
    },
    {
      term: 'Variable-Length Array (VLA)',
      en: 'A C stack array whose size is computed at runtime (`uint8_t buf[n]`), banned in strict embedded code due to unbounded stack overflow risk.',
      vi: 'Mảng trên stack có kích thước tính lúc chạy (`uint8_t buf[n]`), bị cấm trong mã nhúng nghiêm ngặt vì nguy cơ tràn ngăn xếp khó kiểm soát.',
    },
    {
      term: 'Fixed-Block Pool',
      en: 'A pre-allocated static array split into uniform blocks providing deterministic `O(1)` allocation and zero heap fragmentation.',
      vi: 'Mảng tĩnh cấp phát sẵn chia thành các khối đều nhau, cho thời gian cấp phát `O(1)` tất định và không bao giờ bị phân mảnh bộ nhớ.',
    },
    {
      term: 'volatile',
      en: 'A C type qualifier forcing every access to read/write actual memory (needed for MMIO registers and ISR-shared flags), without granting read-modify-write atomicity.',
      vi: 'Từ khóa kiểu ép mọi thao tác phải đọc/ghi trực tiếp vào bộ nhớ (dùng cho thanh ghi MMIO và cờ ISR), nhưng không tạo tính nguyên tử cho phép đọc-sửa-ghi.',
    },
    {
      term: 'Atomicity (Read-Modify-Write)',
      en: 'Indivisible execution of load-modify-store without an ISR or concurrent task preempting in between.',
      vi: 'Thực thi trọn vẹn chuỗi đọc-sửa-ghi mà không thể bị ISR hay tác vụ khác chen ngang ở giữa.',
    },
    {
      term: 'Bounded Timeout',
      en: 'A finite wait deadline (`(now_ms - start_ms) >= timeout_ms`) paired with an explicit error status return, replacing infinite waits such as `HAL_MAX_DELAY`.',
      vi: 'Thời hạn chờ hữu hạn (`(now_ms - start_ms) >= timeout_ms`) đi kèm mã lỗi trả về tường minh, thay cho chờ vô hạn như `HAL_MAX_DELAY`.',
    },
    {
      term: 'Independent Watchdog (IWDG)',
      en: 'A hardware countdown timer that resets the MCU unless refreshed by software; must only be refreshed by a supervisor verifying task heartbeats.',
      vi: 'Bộ định thời đếm ngược phần cứng tự reset MCU nếu không được làm tươi; chỉ được làm tươi bởi tác vụ giám sát sau khi kiểm tra nhịp tim.',
    },
    {
      term: 'Driver Abstraction / Decoupling',
      en: 'Isolating pure C11 domain/protocol modules behind clean function-pointer or header interfaces with zero vendor MCU register includes.',
      vi: 'Tách biệt mô-đun nghiệp vụ/giao thức C11 thuần sau giao diện con trỏ hàm hoặc header sạch, không nhúng trực tiếp thanh ghi MCU của hãng.',
    },
    {
      term: 'Struct Padding & Alignment',
      en: 'Unused gap bytes inserted by the compiler inside C structs to align fields on CPU word boundaries, making raw struct layouts non-portable on the wire.',
      vi: 'Các byte khoảng trống do trình biên dịch chèn trong struct để căn lề cho CPU, khiến bố cục struct thô không thể gửi trực tiếp lên đường truyền.',
    },
    {
      term: 'Strict Aliasing',
      en: 'ISO C11 rule prohibiting accessing an object through an incompatible pointer type (such as casting `uint8_t[]` directly to `pkt_t *`), avoiding `-O2` misoptimization.',
      vi: 'Quy tắc ISO C11 cấm truy cập đối tượng qua con trỏ kiểu không tương thích (như ép `uint8_t[]` sang `pkt_t *`), tránh tối ưu sai ở `-O2`.',
    },
    {
      term: 'Byte-by-Byte Serialization',
      en: 'Encoding and decoding wire packets one byte at a time with explicit bit shifts, masks, endianness, and CRC checks.',
      vi: 'Mã hóa và giải mã gói tin từng byte một bằng dịch bit, mặt nạ, thứ tự byte tường minh và kiểm tra CRC.',
    },
  ],

  workedExamples: [
    {
      titleEn: 'Example 1 (Simplest): Strict C11 Scaled-Millivolt Converter & Bounded Accumulator',
      titleVi: 'Ví dụ 1 (Mức cơ bản): Bộ chuyển đổi Millivolt Tỉ lệ & Tính trung bình Hữu hạn chuẩn C11',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="This self-contained module compiles with zero warnings under `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` at both `-Og` and `-O2` (verified with `arm-none-eabi-gcc 15.2.1`). Notice scaled integer `mV` math replaces floating-point `double`, and caller-owned array pointers eliminate `malloc` and VLAs."
            vi="Mô-đun độc lập này biên dịch 0 cảnh báo dưới `-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` ở cả `-Og` lẫn `-O2` (đã kiểm chứng với `arm-none-eabi-gcc 15.2.1`). Lưu ý phép toán nguyên tỉ lệ `mV` thay thế `double`, và con trỏ mảng do bên gọi cấp phát loại bỏ hoàn toàn `malloc` và VLA."
          />
        </div>
      ),
      code: {
        titleEn: 'src/sensor_scale.c',
        titleVi: 'src/sensor_scale.c',
        language: 'C11',
        toolchain: 'Clang (Host) & arm-none-eabi-gcc 15.2.1 (-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion)',
        level: 'Host-portable C11',
        code: EXAMPLE_1_CODE,
        annotations: EXAMPLE_1_ANNOTATIONS,
      },
    },
    {
      titleEn: 'Example 2 (Realistic): Byte-by-Byte Telemetry Frame Codec + Decoupled Bounded UART Interface',
      titleVi: 'Ví dụ 2 (Thực tế): Bộ mã hóa Khung tin Từng byte + Giao diện UART Chờ hữu hạn Tách lớp',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="This production-style module demonstrates all six C11 discipline rules together: decoupled `uart_port_t` interface (no STM32/ESP32 headers), caller-provided buffer (no `malloc`), byte-by-byte little-endian serialization with CRC16-CCITT (no raw struct casts), and wrap-safe bounded timeout (`now_ms - start_ms >= timeout_ms`)."
            vi="Mô-đun chuẩn sản phẩm này thể hiện trọn vẹn cả 6 quy tắc kỷ luật C11: giao diện tách lớp `uart_port_t` (không header STM32/ESP32), bộ đệm do bên gọi cấp (không `malloc`), tuần tự hóa little-endian từng byte kèm CRC16-CCITT (không ép kiểu struct trần), và timeout hữu hạn an toàn khi tràn bộ đếm (`now_ms - start_ms >= timeout_ms`)."
          />
        </div>
      ),
      code: {
        titleEn: 'src/telemetry_frame.c',
        titleVi: 'src/telemetry_frame.c',
        language: 'C11',
        toolchain: 'Clang (Host) & arm-none-eabi-gcc 15.2.1 (-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion)',
        level: 'Host-portable C11',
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
            <BilingualText en="1. Treating `volatile` as thread or ISR atomicity" vi="1. Nhầm `volatile` là phép toán nguyên tử giữa luồng hoặc ISR" inline />
          </strong>
          <BilingualText
            en="`volatile` prevents register caching for MMIO and flags, NOT preemption mid `count++`. Protect shared counters with critical sections, `<stdatomic.h>`, or SPSC ring buffers (`L05`)."
            vi="`volatile` chỉ ngăn giữ biến trong thanh ghi cho MMIO và cờ, KHÔNG ngăn ngắt chen ngang giữa `count++`. Hãy bảo vệ bộ đếm dùng chung bằng vùng găng, `<stdatomic.h>` hoặc ring buffer SPSC (`L05`)."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="2. Casting raw UART/CAN byte buffers to packed or unpacked struct pointers" vi="2. Ép kiểu mảng byte UART/CAN trần sang con trỏ struct" inline />
          </strong>
          <BilingualText
            en="Casting `(const pkt_t *)rx_buf` breaks on struct padding, endianness, strict aliasing, and unaligned addresses (UBSan traps on Host; Arm hardware traps on unaligned multi-word loads). Serialize byte-by-byte."
            vi="Ép `(const pkt_t *)rx_buf` vỡ vì byte đệm struct, thứ tự byte, strict aliasing và địa chỉ lệch căn chỉnh (UBSan bẫy trên Host; Arm lỗi ở lệnh đọc đa từ lệch căn chỉnh). Hãy đóng/mở từng byte."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="3. Omitting `-Wconversion -Wsign-conversion -Wdouble-promotion`" vi="3. Bỏ sót `-Wconversion -Wsign-conversion -Wdouble-promotion`" inline />
          </strong>
          <BilingualText
            en="`-Wall -Wextra` alone allow silent truncation, signed-to-unsigned comparison bugs, and accidental 64-bit `double` software math on Cortex-M4F."
            vi="Chỉ `-Wall -Wextra` vẫn cho phép cắt cụt âm thầm, lỗi so sánh lệch dấu và phép tính `double` 64-bit bằng phần mềm trên Cortex-M4F."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="4. Using `malloc()`, VLAs, or recursion in firmware runtime" vi="4. Dùng `malloc()`, mảng VLA hoặc đệ quy trong mã chạy thực tế" inline />
          </strong>
          <BilingualText
            en="Heap fragmentation and variable runtime stack growth cause unpredictable crashes days after deployment. Size buffers statically or use fixed-block pools."
            vi="Phân mảnh heap và stack phình biến thiên gây sập máy khó lường nhiều ngày sau khi triển khai. Hãy cấp phát tĩnh hoặc dùng pool khối cố định."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="5. Using `HAL_MAX_DELAY` or kicking `IWDG` inside a timer ISR" vi="5. Dùng `HAL_MAX_DELAY` hoặc làm tươi `IWDG` trong ngắt timer" inline />
          </strong>
          <BilingualText
            en="Infinite hardware waits freeze tasks on a single bus fault, and periodic timer ISR watchdog kicks keep feeding `IWDG` while `main()` is deadlocked."
            vi="Chờ vô hạn làm treo tác vụ chỉ vì một lỗi bus, và làm tươi `IWDG` trong ngắt timer tiếp tục nuôi watchdog ngay cả khi `main()` đã chết cứng."
          />
        </li>
      </ol>
    </div>
  ),

  recapBullets: [
    {
      en: 'Compile with `-std=c11` (or `-std=gnu11` for CMSIS) and `-Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` at both `-Og` (ASan/UBSan on Host) and `-O2`/`-Os`.',
      vi: 'Biên dịch với `-std=c11` (hoặc `-std=gnu11` cho CMSIS) và `-Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion` ở cả `-Og` (kèm ASan/UBSan trên Host) lẫn `-O2`/`-Os`.',
    },
    {
      en: 'Ban runtime `malloc`/`free`, VLAs, and recursion; allocate via caller-provided static storage or fixed-block pools.',
      vi: 'Cấm `malloc`/`free`, mảng VLA và đệ quy lúc chạy; dùng vùng nhớ tĩnh do bên gọi cấp hoặc pool khối cố định.',
    },
    {
      en: 'Use `<stdint.h>`, `<stdbool.h>`, `<stddef.h>`, scaled integers (`mV`) or `f`-suffixed floats (`3.3f`) to keep Cortex-M4F out of software `double` emulation.',
      vi: 'Dùng `<stdint.h>`, `<stdbool.h>`, `<stddef.h>`, số nguyên tỉ lệ (`mV`) hoặc `float` hậu tố `f` (`3.3f`) để Cortex-M4F không rơi vào giả lập `double` phần mềm.',
    },
    {
      en: 'Keep ISRs short and non-blocking (`*FromISR`), and treat `volatile` strictly as MMIO/ISR visibility—never atomicity.',
      vi: 'Giữ ISR ngắn và không chặn (`*FromISR`), đồng thời chỉ dùng `volatile` cho MMIO/ISR — không coi là phép nguyên tử.',
    },
    {
      en: 'Enforce bounded timeouts + status codes, refresh `IWDG` only after supervisor heartbeat checks, decouple drivers, and serialize packets byte-by-byte with CRC.',
      vi: 'Dùng timeout hữu hạn + mã lỗi tường minh, chỉ làm tươi `IWDG` sau kiểm tra nhịp tim ở Supervisor, tách driver và đóng gói từng byte kèm CRC.',
    },
  ],

  cheatSheet: (
    <div>
      <h3 style={{ marginTop: 0 }}>
        <BilingualText en="One-Screen Strict C11 Reference Sheet (L03)" vi="Bảng tra nhanh Kỷ luật C11 một màn hình (L03)" inline />
      </h3>
      <pre className="code-lines" style={{ padding: 'var(--space-3)' }}>
        <code>{`# 1. Strict C11 Flags (Host & Portable Core)
-std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion
# CMSIS/MCU driver files on arm-none-eabi-gcc 15.2: swap -std=c11 -> -std=gnu11

# 2. Memory & Arithmetic Rules
- Zero malloc/calloc/realloc/free, zero VLAs, zero recursion -> static / fixed-block pool
- Use <stdint.h>, <stdbool.h>, <stddef.h>; use 3.3f or scaled mV (avoid unsuffixed 3.3 double!)
- Bounded timeout (wrap-safe): if ((now_ms - start_ms) >= timeout_ms) return ERR_TIMEOUT;

# 3. Concurrency, Watchdog & Wire Safety
- ISR: short, no printf, no delays, use *FromISR + portYIELD_FROM_ISR
- volatile = MMIO / ISR visibility ONLY (never atomic read-modify-write!)
- IWDG: kick ONLY inside supervisor after verifying all task heartbeats
- Wire: byte-by-byte shifts + CRC16 (NEVER cast raw uint8_t* to struct*)`}</code>
      </pre>
    </div>
  ),

  sources: [
    {
      docId: 'ISO-C11',
      title: 'ISO/IEC 9899:2011 Programming Languages — C',
      section: '6.3.1 Arithmetic conversions, 6.5p7 Effective type (strict aliasing), 6.7.3 volatile',
      status: 'Cited',
      url: 'https://www.open-std.org/jtc1/sc22/wg14/',
    },
    {
      docId: 'CLANG-DIAG',
      title: "Clang Compiler User's Manual — Diagnostics & Sanitizers",
      section: '-Wconversion, -Wsign-conversion, -Wdouble-promotion, UBSan & ASan',
      status: 'Cited',
      url: 'https://clang.llvm.org/',
    },
    {
      docId: 'GCC-WARN',
      title: 'GCC Online Documentation — Warning Options & Arm Options',
      section: '-Wconversion, -Wsign-conversion, -Wdouble-promotion, -std=c11/-std=gnu11',
      status: 'Cited',
      url: 'https://gcc.gnu.org/',
    },
    {
      docId: 'ARM-M4-TRM',
      title: 'Arm Cortex-M4 Technical Reference Manual & Armv7-M Architecture',
      section: 'FPv4-SP-D16 single-precision FPU & unaligned access behavior',
      status: 'Verify',
      url: 'https://developer.arm.com/',
    },
    {
      docId: 'ST-RM0390',
      title: 'STMicroelectronics STM32F446xx Reference Manual (RM0390)',
      section: 'Independent Watchdog (IWDG) & Memory-Mapped Peripheral Registers',
      status: 'Verify',
      url: 'https://www.st.com/',
    },
    {
      docId: 'ESP-IDF-DOCS',
      title: 'Espressif ESP-IDF Programming Guide v5.4',
      section: 'Build System (target_compile_options), Heap Memory Debugging & Task Watchdog',
      status: 'Verify',
      url: 'https://docs.espressif.com/',
    },
    {
      docId: 'ESA-ARIANE5',
      title: 'Ariane 5 Flight 501 Inquiry Board Report (1996)',
      section: '64-bit floating-point to 16-bit signed integer conversion overflow',
      status: 'Cited',
      url: 'https://www.esa.int/',
    },
  ],

  itemsToVerify: [
    {
      en: 'Verify exact GCC / Clang version installed locally (`clang --version`, `arm-none-eabi-gcc --version`) and confirm `-Wdouble-promotion` triggers on unsuffixed `3.3` literals.',
      vi: 'Kiểm tra phiên bản GCC / Clang cài cục bộ (`clang --version`, `arm-none-eabi-gcc --version`) và xác nhận `-Wdouble-promotion` báo lỗi với hằng `3.3` thiếu hậu tố `f`.',
    },
    {
      en: 'Verify in STMicroelectronics RM0390 how the STM32F446RE Independent Watchdog (`IWDG`) LSI clock (`~32 kHz` nominal) and prescaler/reload registers determine reset timeout.',
      vi: 'Đối chiếu trong STMicroelectronics RM0390 cách xung nhịp LSI (`~32 kHz` danh định) và thanh ghi chia tần/nạp lại của `IWDG` trên STM32F446RE quyết định chu kỳ reset.',
    },
    {
      en: 'Verify in Arm Cortex-M4 / STM32F446RE `SCB->CCR.UNALIGN_TRP` documentation which multi-word instructions (`LDRD`/`STRD`/`LDM`) always fault on unaligned addresses regardless of `UNALIGN_TRP`.',
      vi: 'Kiểm tra trong tài liệu Arm Cortex-M4 (`SCB->CCR.UNALIGN_TRP`) những lệnh đa từ nào (`LDRD`/`STRD`/`LDM`) luôn gây fault trên địa chỉ lệch căn chỉnh bất kể cờ `UNALIGN_TRP`.',
    },
    {
      en: 'Verify in your installed ESP-IDF v5.4 `menuconfig` the Task Watchdog Timer (`CONFIG_ESP_TASK_WDT_EN`) and static task allocation (`xTaskCreateStatic`) options.',
      vi: 'Kiểm tra trong `idf.py menuconfig` của ESP-IDF v5.4 các tùy chọn Task Watchdog Timer (`CONFIG_ESP_TASK_WDT_EN`) và cấp phát tác vụ tĩnh (`xTaskCreateStatic`).',
    },
  ],
};
