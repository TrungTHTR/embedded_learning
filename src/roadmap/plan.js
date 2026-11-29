export const COURSE_META = {
  title: {
    en: 'Embedded-Firmware Roadmap Course (13 Months + Extension)',
    vi: 'Khóa học Lộ trình Firmware Nhúng (13 tháng + Mở rộng)',
  },
  hoursPerWeek: 12,
  bufferWeeksPerGate: 1,
  coreMonths: 13,
  coreWeeks: 56,
  boards: {
    stm32: {
      name: 'ST Nucleo-F446RE (MB1136)',
      mcu: 'STM32F446RE (ARM Cortex-M4F, 512 KB Single-Bank Flash, 128 KB SRAM)',
      notes: {
        en: 'Onboard ST-LINK/V2-1, 8 MHz HSE bypass clock, JP6 (IDD) current jumper, arm-none-eabi-gcc 15.2 (-std=gnu11 for CMSIS).',
        vi: 'Tích hợp mạch nạp ST-LINK/V2-1, xung ngoại HSE bypass 8 MHz, cầu nối đo dòng JP6 (IDD), biên dịch bằng arm-none-eabi-gcc 15.2 (-std=gnu11 khi dùng CMSIS).',
      },
    },
    esp32: {
      name: 'ESP32-S3-DevKitC-1 (ESP32-S3-WROOM-1-N16R8)',
      mcu: 'ESP32-S3 (Dual-core Xtensa LX7, 16 MB Flash, 8 MB Octal PSRAM)',
      notes: {
        en: 'Built-in USB-JTAG, 3.3 V GPIO limit (not 5 V tolerant), built with ESP-IDF v5.4 in C11.',
        vi: 'Tích hợp USB-JTAG, chân GPIO giới hạn 3,3 V (không chịu 5 V), biên dịch với ESP-IDF v5.4 bằng C11.',
      },
    },
    host: {
      name: 'Host PC (WSL2 Ubuntu + Clang + ASan/UBSan)',
      notes: {
        en: 'C11 strict warnings, AddressSanitizer, UndefinedBehaviorSanitizer, CMake, Ninja, pytest, Flutter/Dart, and SocketCAN vcan0 for extension labs.',
        vi: 'Cờ cảnh báo C11 nghiêm ngặt, AddressSanitizer, UndefinedBehaviorSanitizer, CMake, Ninja, pytest, Flutter/Dart và SocketCAN vcan0 cho phần mở rộng.',
      },
    },
  },
  instruments: [
    {
      name: '24 MHz 8-channel USB Logic Analyzer (fx2lafw / PulseView / Saleae Logic 2)',
      purpose: {
        en: 'Non-intrusive capture of UART, I2C (including 9-clock recovery), SPI (1–2 MHz capture rate budget), CAN frames, and RTOS GPIO timing.',
        vi: 'Bắt tín hiệu không xâm lấn cho UART, I2C (gồm chuỗi phục hồi 9 xung), SPI (hạ SCK 1–2 MHz cho ổn định mẫu), khung CAN và mốc thời gian GPIO của RTOS.',
      },
    },
    {
      name: 'True-RMS Digital Multimeter (µA range) across Nucleo JP6 (IDD)',
      purpose: {
        en: 'Measure deep-sleep and Tickless Idle current in microamps; optionally pair with Nordic PPK2 for transient profiling.',
        vi: 'Đo dòng chế độ ngủ sâu và Tickless Idle ở thang µA qua jumper JP6 (IDD); có thể bổ sung Nordic PPK2 để soi xung dòng biến thiên.',
      },
    },
    {
      name: '2× NXP TJA1051T/3 (3.3 V VIO) or TI SN65HVD230 CAN Transceivers + 120 Ω resistors',
      purpose: {
        en: 'Physical 500 kbps CAN bus linking ESP32-S3 (TWAI) and STM32F446RE (bxCAN1) in L27, L31, and C1.',
        vi: 'Mạng CAN vật lý 500 kbps kết nối ESP32-S3 (TWAI) và STM32F446RE (bxCAN1) ở L27, L31 và C1.',
      },
    },
  ],
  codingDiscipline: [
    {
      en: 'Compile cleanly with -std=c11 (or -std=gnu11 where CMSIS requires GNU extensions), -Wall -Wextra -Werror -Wconversion -Wsign-conversion at both -Og (with ASan + UBSan on Host) and -O2 / -Os.',
      vi: 'Biên dịch sạch không cảnh báo với -std=c11 (hoặc -std=gnu11 khi CMSIS cần), -Wall -Wextra -Werror -Wconversion -Wsign-conversion ở cả -Og (kèm ASan + UBSan trên Host) và -O2 / -Os.',
    },
    {
      en: 'Zero malloc, calloc, realloc, free, variable-length arrays (VLAs), or recursion in runtime code; use caller-provided static storage or fixed-block pools.',
      vi: 'Tuyệt đối không dùng malloc, calloc, realloc, free, mảng độ dài biến thiên (VLA) hoặc đệ quy trong mã chạy thực tế; dùng vùng nhớ tĩnh (static) do bên gọi cấp phát hoặc bộ đệm khối cố định (fixed-block pool).',
    },
    {
      en: 'Use fixed-width <stdint.h>, <stdbool.h>, and <stddef.h> types; prefer f-suffixed float literals or scaled integer units (mV, m°C) to avoid unintended software double promotion on Cortex-M4F.',
      vi: 'Dùng kiểu có độ rộng cố định từ <stdint.h>, <stdbool.h>, <stddef.h>; ưu tiên hằng float có hậu tố f hoặc số nguyên tỉ lệ (mV, m°C) để tránh ép kiểu double phần mềm trên Cortex-M4F.',
    },
    {
      en: 'Keep interrupt service routines (ISRs) short and non-blocking (no printf, no delays, use *FromISR APIs and portYIELD_FROM_ISR); treat volatile as memory-mapped I/O or ISR visibility, never as atomicity.',
      vi: 'Giữ trình phục vụ ngắt (ISR) ngắn và không chặn (không printf, không hàm trễ, dùng API *FromISR và portYIELD_FROM_ISR); chỉ dùng volatile cho thanh ghi ánh xạ bộ nhớ (MMIO) hoặc cờ ISR, không coi là phép nguyên tử (atomic).',
    },
    {
      en: 'Enforce bounded timeouts and explicit status checks on every hardware wait (never HAL_MAX_DELAY); refresh watchdog (IWDG) only from a supervisor verifying task heartbeats, never inside a timer ISR.',
      vi: 'Mọi vòng chờ phần cứng phải có giới hạn thời gian (timeout) hữu hạn và kiểm tra mã lỗi (không dùng HAL_MAX_DELAY); chỉ làm tươi watchdog (IWDG) từ tác vụ giám sát sau khi kiểm tra nhịp tim (heartbeat), không làm tươi trong ngắt định thời.',
    },
    {
      en: 'Isolate hardware drivers behind clean interfaces decoupled from domain logic, and serialize/deserialize wire packets byte-by-byte with CRC checks instead of raw struct pointer casts.',
      vi: 'Tách biệt trình điều khiển phần cứng sau giao diện sạch độc lập với logic nghiệp vụ, và tuần tự hóa/giải mã gói tin từng byte kèm kiểm tra CRC thay vì ép kiểu con trỏ struct trần.',
    },
  ],
};

export const PHASES = [
  {
    id: 'P0',
    title: {
      en: 'Phase 0: Self-contained host environment and tools',
      vi: 'Chặng 0 (Phase 0): Môi trường Host độc lập và bộ công cụ',
    },
    plannedLabel: { en: 'Weeks 1–2', vi: 'Tuần 1–2' },
    startWeek: 1,
    endWeek: 2,
    isExtension: false,
    items: ['L01', 'L02'],
  },
  {
    id: 'P1',
    title: {
      en: 'Phase 1: Embedded C11 discipline and host TDD',
      vi: 'Chặng 1 (Phase 1): Kỷ luật Embedded C11 và TDD trên Host',
    },
    plannedLabel: { en: 'Months 1–2', vi: 'Tháng 1–2' },
    startWeek: 3,
    endWeek: 9,
    bufferWeeks: 1,
    isExtension: false,
    items: ['L03', 'L04', 'L05', 'L06', 'L07', 'G1'],
  },
  {
    id: 'P2',
    title: {
      en: 'Phase 2: Bare-metal STM32F446RE and HardFault decoding',
      vi: 'Chặng 2 (Phase 2): STM32F446RE thanh ghi trần (bare-metal) và giải mã HardFault',
    },
    plannedLabel: { en: 'Months 3–4', vi: 'Tháng 3–4' },
    startWeek: 10,
    endWeek: 17,
    bufferWeeks: 1,
    isExtension: false,
    items: ['L08', 'L09', 'L10', 'G2'],
  },
  {
    id: 'P3',
    title: {
      en: 'Phase 3: DMA, LL/HAL wrapping and logic-analyzer capture',
      vi: 'Chặng 3 (Phase 3): DMA, bọc LL/HAL và bắt tín hiệu bằng Logic Analyzer',
    },
    plannedLabel: { en: 'Months 5–6.5', vi: 'Tháng 5–6,5' },
    startWeek: 18,
    endWeek: 27,
    bufferWeeks: 1,
    isExtension: false,
    items: ['L11', 'L12', 'L13', 'L14', 'L15', 'L16', 'G3'],
  },
  {
    id: 'P4',
    title: {
      en: 'Phase 4: FreeRTOS static allocation, priority inversion and low-power',
      vi: 'Chặng 4 (Phase 4): FreeRTOS cấp phát tĩnh, đảo ngược ưu tiên và tiết kiệm năng lượng',
    },
    plannedLabel: { en: 'Months 6.5–8.5', vi: 'Tháng 6,5–8,5' },
    startWeek: 28,
    endWeek: 36,
    bufferWeeks: 1,
    isExtension: false,
    items: ['L17', 'L18', 'L19', 'L20', 'L21', 'L22', 'G4'],
  },
  {
    id: 'P5A',
    title: {
      en: 'Phase 5A: ESP32-S3 (ESP-IDF, BLE, mTLS) and CAN bus with 2 nodes',
      vi: 'Chặng 5A (Phase 5A): ESP32-S3 (ESP-IDF, BLE, mTLS) và mạng CAN 2 nút',
    },
    plannedLabel: { en: 'Months 9–10', vi: 'Tháng 9–10' },
    startWeek: 37,
    endWeek: 44,
    isExtension: false,
    items: ['L23', 'L24', 'L25', 'L26', 'L27'],
  },
  {
    id: 'P5B',
    title: {
      en: 'Phase 5B: STM32 fail-safe bootloader and rollback',
      vi: 'Chặng 5B (Phase 5B): Bootloader an toàn lỗi và quay lui (rollback) trên STM32',
    },
    plannedLabel: { en: 'Month 11', vi: 'Tháng 11' },
    startWeek: 45,
    endWeek: 48,
    isExtension: false,
    items: ['L28'],
  },
  {
    id: 'P6',
    title: {
      en: 'Phase 6: Capstone',
      vi: 'Chặng 6 (Phase 6): Đồ án tổng hợp (Capstone)',
    },
    plannedLabel: { en: 'Months 11.5–13', vi: 'Tháng 11,5–13' },
    startWeek: 49,
    endWeek: 56,
    isExtension: false,
    items: ['L29', 'L30', 'L31', 'C1'],
  },
  {
    id: 'EXT',
    title: {
      en: 'Extension (optional): Embedded Linux, SocketCAN and ROS 2',
      vi: 'Phần mở rộng (tùy chọn): Embedded Linux, SocketCAN và ROS 2',
    },
    plannedLabel: { en: 'Optional (Post-Month 13)', vi: 'Tùy chọn (Sau tháng 13)' },
    startWeek: null,
    endWeek: null,
    isExtension: true,
    items: ['L32', 'L33', 'L34'],
  },
];

export const PLAN_ITEMS = [
  // Phase 0
  {
    id: 'L01',
    type: 'lesson',
    phaseId: 'P0',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Week 1', vi: 'Tuần 1' },
    startWeek: 1,
    endWeek: 1,
    estimatedMinutes: 60,
    title: {
      en: 'WSL2 + Clang + AddressSanitizer (ASan): a self-contained host environment',
      vi: 'WSL2 + Clang + AddressSanitizer (ASan): môi trường Host độc lập',
    },
    buildsOn: [],
    reusedIn: [
      { id: 'L03', how: { en: 'Runs strict C11 warning flags locally.', vi: 'Biên dịch cục bộ với các cờ cảnh báo C11 nghiêm ngặt.' } },
      { id: 'L04', how: { en: 'Executes host-side TDD suites with ASan/UBSan.', vi: 'Chạy bộ kiểm thử TDD trên Host kèm ASan/UBSan.' } },
      { id: 'G1', how: { en: 'Verifies Gate 1 ring buffer and parser under sanitizers.', vi: 'Kiểm chứng bộ đệm vòng và bộ phân tích gói Gate 1 dưới sanitizer.' } },
      { id: 'L32', how: { en: 'Provides the Linux toolchain base for C++20.', vi: 'Cung cấp nền công cụ Linux cho C++20.' } },
    ],
  },
  {
    id: 'L02',
    type: 'lesson',
    phaseId: 'P0',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Week 2', vi: 'Tuần 2' },
    startWeek: 2,
    endWeek: 2,
    estimatedMinutes: 75,
    title: {
      en: 'STM32 tools: toolchain, flashing and debugging for the STM32F446RE',
      vi: 'Công cụ STM32: trình biên dịch chéo, nạp chương trình và gỡ lỗi cho STM32F446RE',
    },
    buildsOn: [
      {
        id: 'L01',
        concept: { en: 'CMake, Ninja, and terminal build workflows', vi: 'Quy trình dựng bằng CMake, Ninja và dòng lệnh' },
        reason: { en: 'Cross-compilation extends the same build structure to arm-none-eabi-gcc.', vi: 'Biên dịch chéo mở rộng cùng cấu trúc dựng sang arm-none-eabi-gcc.' },
      },
    ],
    reusedIn: [
      { id: 'L08', how: { en: 'Flashes and inspects bare-metal STM32F446RE images.', vi: 'Nạp và soi ảnh firmware bare-metal trên STM32F446RE.' } },
      { id: 'L09', how: { en: 'Uses GDB and addr2line to decode HardFault addresses.', vi: 'Dùng GDB và addr2line để giải mã địa chỉ HardFault.' } },
      { id: 'G2', how: { en: 'Decodes post-mortem crash reports via debug tools.', vi: 'Giải mã báo cáo hộp đen sau reset bằng công cụ gỡ lỗi.' } },
    ],
  },

  // Phase 1
  {
    id: 'L03',
    type: 'lesson',
    phaseId: 'P1',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Month 1 (Wk 3)', vi: 'Tháng 1 (Tuần 3)' },
    startWeek: 3,
    endWeek: 3,
    estimatedMinutes: 75,
    title: {
      en: 'Embedded C11 strict discipline',
      vi: 'Kỷ luật Embedded C11 nghiêm ngặt',
    },
    buildsOn: [
      {
        id: 'L01',
        concept: { en: 'Clang compiler diagnostics and sanitizers', vi: 'Cảnh báo trình biên dịch Clang và sanitizer' },
        reason: { en: 'Every C11 discipline rule is enforced by compiler flags and ASan/UBSan.', vi: 'Mọi quy tắc C11 được kiểm chứng bằng cờ biên dịch và ASan/UBSan.' },
      },
    ],
    reusedIn: [
      { id: 'L04', how: { en: 'Shapes deterministic, host-testable C interfaces.', vi: 'Định hình giao diện C tất định, kiểm thử được trên Host.' } },
      { id: 'L05', how: { en: 'Applies static storage and unsigned wrap-around rules.', vi: 'Áp dụng cấp phát tĩnh và quy tắc tràn số không dấu.' } },
      { id: 'L08', how: { en: 'Requires -std=gnu11 and volatile discipline on registers.', vi: 'Áp dụng -std=gnu11 và kỷ luật volatile cho thanh ghi.' } },
      { id: 'G1', how: { en: 'All Gate 1 files must build with zero warnings.', vi: 'Toàn bộ mã Gate 1 phải biên dịch 0 cảnh báo.' } },
    ],
  },
  {
    id: 'L04',
    type: 'lesson',
    phaseId: 'P1',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Month 1 (Wk 4)', vi: 'Tháng 1 (Tuần 4)' },
    startWeek: 4,
    endWeek: 4,
    estimatedMinutes: 75,
    title: {
      en: 'Host-side TDD (test-driven development) for embedded code',
      vi: 'Phát triển hướng kiểm thử trên Host (Host-side TDD) cho mã nhúng',
    },
    buildsOn: [
      {
        id: 'L01',
        concept: { en: 'Clang + ASan/UBSan test execution', vi: 'Chạy kiểm thử với Clang + ASan/UBSan' },
        reason: { en: 'Catches out-of-bounds and undefined behavior on every test run.', vi: 'Phát hiện đọc/ghi ngoài biên và hành vi không xác định ở mọi lần chạy test.' },
      },
      {
        id: 'L03',
        concept: { en: 'Static memory and hardware-decoupled C contracts', vi: 'Bộ nhớ tĩnh và giao diện C tách khỏi phần cứng' },
        reason: { en: 'Code must run cleanly on PC without MCU registers.', vi: 'Mã phải chạy độc lập trên PC không phụ thuộc thanh ghi vi điều khiển.' },
      },
    ],
    reusedIn: [
      { id: 'L05', how: { en: 'Drives boundary and wrap-around tests for ring buffer.', vi: 'Kiểm thử các ca biên và quay vòng chỉ số của ring buffer.' } },
      { id: 'L06', how: { en: 'Verifies COBS framing edge cases before MCU deployment.', vi: 'Kiểm chứng trường hợp biên của COBS trước khi xuống chip.' } },
      { id: 'L12', how: { en: 'Enables mocking LL/HAL hardware interfaces on Host.', vi: 'Cho phép giả lập giao diện LL/HAL để kiểm thử trên Host.' } },
      { id: 'G1', how: { en: 'Proves parser recovery against fault-injected byte streams.', vi: 'Chứng minh bộ phân tích phục hồi trước luồng byte tiêm lỗi.' } },
    ],
  },
  {
    id: 'L05',
    type: 'lesson',
    phaseId: 'P1',
    hw: false,
    supporting: true,
    plannedLabel: { en: 'Month 1.5 (Wk 5)', vi: 'Tháng 1,5 (Tuần 5)' },
    startWeek: 5,
    endWeek: 5,
    estimatedMinutes: 90,
    title: {
      en: 'Lock-free single-producer/single-consumer ring buffer',
      vi: 'Bộ đệm vòng khóa-tự-do một bên ghi / một bên đọc (SPSC ring buffer)',
    },
    buildsOn: [
      {
        id: 'L03',
        concept: { en: 'Unsigned integer wrap-around and volatile boundaries', vi: 'Tràn số nguyên không dấu và ranh giới dùng volatile' },
        reason: { en: 'Distinguishes full vs empty without a shared count variable.', vi: 'Phân biệt đầy và rỗng mà không cần biến đếm count dùng chung.' },
      },
      {
        id: 'L04',
        concept: { en: 'Host-side boundary and stress tests', vi: 'Kiểm thử biên và tải cao trên Host' },
        reason: { en: 'Exercises empty, full, single-slot, and index wrap-around cases.', vi: 'Kiểm tra trạng thái rỗng, đầy, còn 1 ô và quay vòng chỉ số.' },
      },
    ],
    reusedIn: [
      { id: 'G1', how: { en: 'Forms the streaming byte queue feeding the packet parser.', vi: 'Làm hàng đợi byte nối giữa bộ thu và bộ tách gói tin.' } },
      { id: 'L08', how: { en: 'Buffers incoming USART2 RX bytes from the ISR safely.', vi: 'Đệm an toàn byte nhận từ ngắt USART2 RX.' } },
      { id: 'L14', how: { en: 'Transfers variable-length UART DMA chunks to processing.', vi: 'Chuyển các cụm dữ liệu UART DMA sang tầng xử lý.' } },
    ],
  },
  {
    id: 'L06',
    type: 'lesson',
    phaseId: 'P1',
    hw: false,
    supporting: true,
    plannedLabel: { en: 'Month 1.5 (Wk 6)', vi: 'Tháng 1,5 (Tuần 6)' },
    startWeek: 6,
    endWeek: 6,
    estimatedMinutes: 75,
    title: {
      en: 'COBS framing',
      vi: 'Đóng khung gói tin bằng COBS (Consistent Overhead Byte Stuffing)',
    },
    buildsOn: [
      {
        id: 'L03',
        concept: { en: 'Bounded static buffers and byte-by-byte indexing', vi: 'Bộ đệm tĩnh có giới hạn và truy cập từng byte' },
        reason: { en: 'Eliminates raw pointer casts and bounds packet size.', vi: 'Loại bỏ ép kiểu con trỏ trần và giới hạn kích thước gói.' },
      },
      {
        id: 'L04',
        concept: { en: 'Fault-injection unit tests', vi: 'Kiểm thử đơn vị có tiêm lỗi' },
        reason: { en: 'Verifies resynchronization after truncated or corrupted frames.', vi: 'Kiểm chứng đồng bộ lại sau khi gói bị cắt cụt hoặc nhiễu.' },
      },
    ],
    reusedIn: [
      { id: 'G1', how: { en: 'Pairs with CRC16 to frame binary packets across serial links.', vi: 'Kết hợp với CRC16 để đóng khung gói nhị phân trên đường nối tiếp.' } },
      { id: 'L14', how: { en: 'Extracts complete frames out of UART IDLE-line DMA bursts.', vi: 'Tách trọn vẹn các khung từ cụm nhận UART IDLE-line DMA.' } },
      { id: 'L29', how: { en: 'Frames binary telemetry between DUT and pytest HIL host.', vi: 'Đóng khung dữ liệu đo giữa mạch thật và pytest HIL.' } },
    ],
  },
  {
    id: 'L07',
    type: 'lesson',
    phaseId: 'P1',
    hw: false,
    supporting: true,
    plannedLabel: { en: 'Month 2 (Wk 7)', vi: 'Tháng 2 (Tuần 7)' },
    startWeek: 7,
    endWeek: 7,
    estimatedMinutes: 75,
    title: {
      en: 'CRC16 (all parameters stated)',
      vi: 'Mã kiểm tra dư vòng CRC16 (nêu rõ mọi tham số)',
    },
    buildsOn: [
      {
        id: 'L03',
        concept: { en: 'Bitwise shifts, explicit uint16_t widths, byte serialization', vi: 'Phép dịch bit, kiểu uint16_t tường minh và tuần tự hóa từng byte' },
        reason: { en: 'Avoids endianness and unaligned-access faults when checking frames.', vi: 'Tránh lỗi thứ tự byte (endianness) và lệch căn chỉnh bộ nhớ khi kiểm tra khung.' },
      },
    ],
    reusedIn: [
      { id: 'G1', how: { en: 'Appends and verifies frame integrity at the receiver.', vi: 'Đính kèm và kiểm tra toàn vẹn khung ở bên nhận.' } },
      { id: 'L28', how: { en: 'Extends integrity verification ideas to bootloader firmware images.', vi: 'Mở rộng nguyên lý kiểm tra toàn vẹn sang ảnh firmware của bootloader.' } },
      { id: 'C1', how: { en: 'Protects OTA chunks and telemetry frames across CAN.', vi: 'Bảo vệ từng mảnh OTA và khung đo lường qua mạng CAN.' } },
    ],
  },
  {
    id: 'G1',
    type: 'gate',
    phaseId: 'P1',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'End of Month 2 (Wks 8–9 incl. 1-wk buffer)', vi: 'Cuối tháng 2 (Tuần 8–9 gồm 1 tuần đệm)' },
    startWeek: 8,
    endWeek: 9,
    title: {
      en: 'Gate 1: Lock-free ring buffer + COBS/CRC16 parser',
      vi: 'Cổng kiểm tra 1 (Gate 1): Bộ đệm vòng khóa-tự-do + Bộ phân tích COBS/CRC16',
    },
    requiredLessons: ['L01', 'L03', 'L04', 'L05', 'L06', 'L07'],
    goBackTo: ['L01', 'L03', 'L04', 'L05', 'L06', 'L07'],
    passCriteria: [
      {
        en: 'Static SPSC ring buffer enforces power-of-two capacity, uses zero dynamic allocation, distinguishes full vs empty without a shared count, and documents memory-ordering assumptions.',
        vi: 'Bộ đệm vòng SPSC tĩnh kiểm tra dung lượng lũy thừa của 2, không cấp phát động, phân biệt đầy/rỗng không dùng biến count chung và ghi rõ giả định thứ tự bộ nhớ (memory ordering).',
      },
      {
        en: 'COBS + explicit-parameter CRC16-CCITT framer serializes byte-by-byte without unaligned pointer casts and recovers cleanly via state machine from leading garbage, truncated frames, bad CRC, and oversized payloads.',
        vi: 'Bộ đóng gói COBS + CRC16-CCITT tường minh tham số xử lý từng byte không ép kiểu lệch địa chỉ và tự phục hồi bằng máy trạng thái (state machine) trước nhiễu đầu dòng, gói cụt, sai CRC và dữ liệu quá cỡ.',
      },
      {
        en: 'Builds with zero warnings under strict C11 flags and passes host unit tests with ASan + UBSan at -Og and -O2.',
        vi: 'Biên dịch 0 cảnh báo với cờ C11 nghiêm ngặt và vượt qua kiểm thử đơn vị (unit test) trên Host kèm ASan + UBSan ở cả -Og và -O2.',
      },
    ],
  },

  // Phase 2
  {
    id: 'L08',
    type: 'lesson',
    phaseId: 'P2',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 3 (Wks 10–12)', vi: 'Tháng 3 (Tuần 10–12)' },
    startWeek: 10,
    endWeek: 12,
    estimatedMinutes: 105,
    title: {
      en: 'Bare-metal STM32F446RE: startup code, clocks, registers',
      vi: 'STM32F446RE thanh ghi trần (bare-metal): mã khởi động, cây xung nhịp và thanh ghi',
    },
    buildsOn: [
      {
        id: 'L02',
        concept: { en: 'arm-none-eabi-gcc toolchain, OpenOCD/ST-LINK flashing', vi: 'Bộ công cụ arm-none-eabi-gcc và nạp chip qua OpenOCD/ST-LINK' },
        reason: { en: 'Required to build and flash bare-metal ELF/BIN artifacts.', vi: 'Cần thiết để biên dịch và nạp tệp ELF/BIN thanh ghi trần.' },
      },
      {
        id: 'L05',
        concept: { en: 'SPSC ring buffer for ISR-to-main byte handoff', vi: 'Bộ đệm vòng SPSC chuyển byte từ ISR về main' },
        reason: { en: 'USART2 RX IRQ pushes bytes into the ring buffer without blocking.', vi: 'Ngắt nhận USART2 đẩy byte vào bộ đệm vòng không gây nghẽn.' },
      },
    ],
    reusedIn: [
      { id: 'L09', how: { en: 'Provides the USART2 CLI and clock/SysTick foundation for fault triggers.', vi: 'Cung cấp giao diện CLI qua USART2 và SysTick để kích hoạt lỗi kiểm tra.' } },
      { id: 'L10', how: { en: 'Connects Reset_Handler startup flow to custom linker sections.', vi: 'Nối luồng khởi động Reset_Handler với các vùng nhớ trong linker script.' } },
      { id: 'L11', how: { en: 'Register-level intuition carries directly into DMA stream configuration.', vi: 'Tư duy thanh ghi là nền để cấu hình trực tiếp các luồng DMA.' } },
      { id: 'G2', how: { en: 'Supplies RCC->CSR reset-cause detection, PLL, SysTick, and USART2.', vi: 'Cung cấp bộ đọc nguyên nhân reset RCC->CSR, PLL, SysTick và USART2.' } },
    ],
  },
  {
    id: 'L09',
    type: 'lesson',
    phaseId: 'P2',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 3.5 (Wks 13–14)', vi: 'Tháng 3,5 (Tuần 13–14)' },
    startWeek: 13,
    endWeek: 14,
    estimatedMinutes: 90,
    title: {
      en: 'HardFault decoding',
      vi: 'Giải mã lỗi HardFault trên ARM Cortex-M4',
    },
    buildsOn: [
      {
        id: 'L02',
        concept: { en: 'addr2line and ELF symbol lookup', vi: 'Dùng addr2line và tra cứu ký hiệu từ tệp ELF' },
        reason: { en: 'Translates captured PC and LR addresses back to exact C source lines.', vi: 'Đổi địa chỉ PC và LR thu được về đúng dòng mã nguồn C.' },
      },
      {
        id: 'L08',
        concept: { en: 'Cortex-M4 exception entry and bare-metal registers', vi: 'Cơ chế vào ngắt ngoại lệ Cortex-M4 và thanh ghi' },
        reason: { en: 'Explains MSP/PSP selection and stacked exception frame layout.', vi: 'Giải thích chọn MSP/PSP và bố cục khung thanh ghi đẩy lên ngăn xếp.' },
      },
    ],
    reusedIn: [
      { id: 'L10', how: { en: 'Persists decoded HardFault frame inside .noinit across NVIC_SystemReset.', vi: 'Lưu khung HardFault vào vùng .noinit để sống sót qua NVIC_SystemReset.' } },
      { id: 'G2', how: { en: 'Drives the post-mortem crash box report over UART.', vi: 'Tạo báo cáo hộp đen sau sự cố qua cổng UART.' } },
    ],
  },
  {
    id: 'L10',
    type: 'lesson',
    phaseId: 'P2',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 4 (Wk 15)', vi: 'Tháng 4 (Tuần 15)' },
    startWeek: 15,
    endWeek: 15,
    estimatedMinutes: 75,
    title: {
      en: 'Custom linker script and the .noinit section',
      vi: 'Tùy biến tệp liên kết (linker script) và vùng nhớ .noinit',
    },
    buildsOn: [
      {
        id: 'L08',
        concept: { en: 'Startup copy of .data and zeroing of .bss', vi: 'Mã khởi động sao chép .data và xóa .bss về 0' },
        reason: { en: 'Shows why normal globals vanish on reset unless placed outside .bss.', vi: 'Giải thích vì sao biến toàn cục thường bị xóa khi reset nếu không đặt ngoài .bss.' },
      },
      {
        id: 'L09',
        concept: { en: 'Captured fault struct and integrity validation', vi: 'Cấu trúc dữ liệu vết lỗi và kiểm tra toàn vẹn' },
        reason: { en: 'Crash records need magic/CRC checks to distinguish cold boot vs fault.', vi: 'Bản ghi lỗi cần mã nhận dạng/CRC để phân biệt bật nguồn mới với reset do lỗi.' },
      },
    ],
    reusedIn: [
      { id: 'G2', how: { en: 'Reserves 256 B .noinit_crash_log at the top of SRAM1.', vi: 'Dành riêng 256 B .noinit_crash_log ở cuối SRAM1.' } },
      { id: 'L28', how: { en: 'Linker flash partitioning splits Bootloader, Metadata, App, and Staging.', vi: 'Phân vùng Flash bằng linker script tách Bootloader, Metadata, App và Staging.' } },
    ],
  },
  {
    id: 'G2',
    type: 'gate',
    phaseId: 'P2',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'End of Month 4 (Wks 16–17 incl. 1-wk buffer)', vi: 'Cuối tháng 4 (Tuần 16–17 gồm 1 tuần đệm)' },
    startWeek: 16,
    endWeek: 17,
    title: {
      en: 'Gate 2: Custom linker script (.noinit) + bare-metal CLI crash box',
      vi: 'Cổng kiểm tra 2 (Gate 2): Linker script (.noinit) + Hộp đen sự cố CLI bare-metal',
    },
    requiredLessons: ['L02', 'L05', 'L08', 'L09', 'L10'],
    goBackTo: ['L02', 'L05', 'L08', 'L09', 'L10'],
    passCriteria: [
      {
        en: 'Custom stm32f446re.ld defines STM32F446RE non-uniform Flash sectors, SRAM1, and a .noinit crash-log section preserved across Reset_Handler.',
        vi: 'Tệp liên kết stm32f446re.ld khai báo đúng các sector Flash không đều của STM32F446RE, SRAM1 và vùng .noinit giữ nguyên qua Reset_Handler.',
      },
      {
        en: 'Bare-metal CMSIS setup configures FLASH->ACR wait states before PLL clock switch, non-blocking 1 ms SysTick, RCC->CSR reset-cause reporting, and interrupt-driven USART2 backed by the G1 ring buffer.',
        vi: 'Cấu hình thanh ghi trần CMSIS đặt chu kỳ chờ FLASH->ACR trước khi chuyển xung PLL, SysTick 1 ms không chặn, đọc nguyên nhân khởi động lại từ RCC->CSR và nhận USART2 bằng ngắt ghép với bộ đệm vòng G1.',
      },
      {
        en: 'Deliberate CLI fault writes stacked registers (R0–R3, R12, LR, PC, xPSR) + SCB->CFSR + integrity check into .noinit, triggers NVIC_SystemReset(), prints the post-mortem report after reboot, and decodes fault lines with addr2line at -Og and -O2.',
        vi: 'Lệnh gây lỗi trên CLI ghi khung thanh ghi trên ngăn xếp (R0–R3, R12, LR, PC, xPSR) + SCB->CFSR + mã kiểm tra vào .noinit, gọi NVIC_SystemReset(), in báo cáo hộp đen sau khi khởi động lại và giải mã dòng lỗi bằng addr2line ở cả -Og và -O2.',
      },
    ],
  },

  // Phase 3
  {
    id: 'L11',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 5 (Wks 18–19)', vi: 'Tháng 5 (Tuần 18–19)' },
    startWeek: 18,
    endWeek: 19,
    estimatedMinutes: 90,
    title: {
      en: 'DMA (direct memory access)',
      vi: 'Truy cập bộ nhớ trực tiếp DMA (Direct Memory Access)',
    },
    buildsOn: [
      {
        id: 'L08',
        concept: { en: 'Memory-mapped registers and peripheral clocks', vi: 'Thanh ghi ánh xạ bộ nhớ và xung nhịp ngoại vi' },
        reason: { en: 'DMA controllers transfer directly between peripheral data registers and SRAM.', vi: 'Bộ điều khiển DMA truyền thẳng giữa thanh ghi dữ liệu ngoại vi và SRAM.' },
      },
    ],
    reusedIn: [
      { id: 'L14', how: { en: 'Circular DMA streams UART RX into memory with HT/TC interrupts.', vi: 'DMA chế độ vòng đưa dữ liệu nhận UART vào SRAM kèm ngắt nửa/đầy bộ đệm.' } },
      { id: 'G3', how: { en: 'Powers zero-byte-IRQ UART and ADC sampling pipelines.', vi: 'Vận hành luồng nhận UART và lấy mẫu ADC không tốn ngắt từng byte.' } },
    ],
  },
  {
    id: 'L12',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 5 (Wk 20)', vi: 'Tháng 5 (Tuần 20)' },
    startWeek: 20,
    endWeek: 20,
    estimatedMinutes: 75,
    title: {
      en: 'Wrapping LL/HAL behind your own interface',
      vi: 'Bọc thư viện STM32 LL/HAL sau giao diện riêng (Interface Wrapper)',
    },
    buildsOn: [
      {
        id: 'L04',
        concept: { en: 'Dependency inversion for host-side unit testing', vi: 'Đảo ngược phụ thuộc để chạy kiểm thử đơn vị trên Host' },
        reason: { en: 'Application logic calls your clean interface, swapped with fakes on PC.', vi: 'Logic nghiệp vụ gọi qua giao diện sạch, thay bằng bản giả lập khi test trên PC.' },
      },
      {
        id: 'L08',
        concept: { en: 'Underlying peripheral behavior beneath LL/HAL', vi: 'Hoạt động thanh ghi thực tế bên dưới LL/HAL' },
        reason: { en: 'Helps spot vendor pitfalls such as __HAL_LOCK races on full-duplex UART.', vi: 'Giúp phát hiện bẫy của hãng như khóa __HAL_LOCK khi UART song công.' },
      },
    ],
    reusedIn: [
      { id: 'L14', how: { en: 'Exposes clean UART stream events decoupled from HAL callbacks.', vi: 'Cung cấp sự kiện luồng UART sạch tách khỏi callback của HAL.' } },
      { id: 'L15', how: { en: 'Wraps I2C transactions with bounded timeouts and recovery hooks.', vi: 'Bọc giao dịch I2C kèm timeout hữu hạn và hàm phục hồi bus.' } },
      { id: 'L16', how: { en: 'Decouples W25Q64 SPI flash logic from STM32 SPI hardware.', vi: 'Tách logic bộ nhớ W25Q64 khỏi phần cứng SPI của STM32.' } },
      { id: 'G3', how: { en: 'Enforces clean driver boundaries across all Phase 3 peripherals.', vi: 'Đảm bảo phân lớp sạch cho toàn bộ ngoại vi của Gate 3.' } },
    ],
  },
  {
    id: 'L13',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 5.5 (Wk 21)', vi: 'Tháng 5,5 (Tuần 21)' },
    startWeek: 21,
    endWeek: 21,
    estimatedMinutes: 75,
    title: {
      en: 'Capturing and decoding signals with a logic analyzer',
      vi: 'Bắt và giải mã tín hiệu bằng máy phân tích logic (Logic Analyzer)',
    },
    buildsOn: [
      {
        id: 'L08',
        concept: { en: 'GPIO toggling, pull-ups, and UART signaling', vi: 'Đảo trạng thái GPIO, trở kéo lên và tín hiệu UART' },
        reason: { en: 'Uses GPIO markers and serial buses as observable hardware probes.', vi: 'Dùng chân GPIO đánh dấu thời điểm và các bus nối tiếp làm đầu dò phần cứng.' },
      },
    ],
    reusedIn: [
      { id: 'L15', how: { en: 'Captures stuck SDA and the 9-clock recovery waveform.', vi: 'Bắt dạng sóng SDA bị kẹt và chuỗi phục hồi 9 xung SCL.' } },
      { id: 'L16', how: { en: 'Verifies SPI Mode 0/3 edges and CS timing at 1–2 MHz SCK.', vi: 'Kiểm chứng cạnh xung SPI Mode 0/3 và thời gian chân CS ở SCK 1–2 MHz.' } },
      { id: 'L18', how: { en: 'Measures priority-inversion latency spikes via GPIO pulses.', vi: 'Đo độ trễ vọt lên do đảo ngược ưu tiên bằng xung GPIO.' } },
      { id: 'L27', how: { en: 'Decodes real 500 kbps CAN frames on the wire.', vi: 'Giải mã khung truyền CAN 500 kbps thực tế trên đường dây.' } },
      { id: 'G3', how: { en: 'Requires at least 3 captured hardware waveforms.', vi: 'Yêu cầu tối thiểu 3 ảnh chụp dạng sóng phần cứng.' } },
    ],
  },
  {
    id: 'L14',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 5.5 (Wk 22)', vi: 'Tháng 5,5 (Tuần 22)' },
    startWeek: 22,
    endWeek: 22,
    estimatedMinutes: 90,
    title: {
      en: 'UART IDLE-line reception with DMA',
      vi: 'Nhận UART bằng phát hiện đường rảnh (IDLE-line) kết hợp DMA',
    },
    buildsOn: [
      {
        id: 'L05',
        concept: { en: 'Ring buffer producer/consumer index math', vi: 'Tính toán chỉ số ghi/đọc trên bộ đệm vòng' },
        reason: { en: 'Computes new byte spans from old_pos vs DMA NDTR.', vi: 'Tính số byte mới nhận từ vị trí cũ so với thanh ghi NDTR của DMA.' },
      },
      {
        id: 'L11',
        concept: { en: 'Circular DMA half-transfer and transfer-complete events', vi: 'Sự kiện nửa bộ đệm và đầy bộ đệm của DMA vòng' },
        reason: { en: 'Handles continuous streams even before an IDLE pause occurs.', vi: 'Xử lý luồng liên tục ngay cả khi chưa kịp có khoảng lặng IDLE.' },
      },
      {
        id: 'L12',
        concept: { en: 'Vendor LL/HAL wrapper design', vi: 'Thiết kế lớp bọc LL/HAL' },
        reason: { en: 'Avoids __HAL_LOCK hazards while passing spans to COBS/G1 parser.', vi: 'Tránh bẫy __HAL_LOCK khi đẩy dữ liệu sang bộ tách gói G1.' },
      },
    ],
    reusedIn: [
      { id: 'G3', how: { en: 'Forms the high-throughput serial receiver in Gate 3.', vi: 'Là khối thu nối tiếp tốc độ cao trong Gate 3.' } },
    ],
  },
  {
    id: 'L15',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 6 (Wks 23–24)', vi: 'Tháng 6 (Tuần 23–24)' },
    startWeek: 23,
    endWeek: 24,
    estimatedMinutes: 90,
    title: {
      en: 'I2C bus lock-up and 9-clock recovery',
      vi: 'Treo bus I2C và quy trình phục hồi bằng 9 xung clock',
    },
    buildsOn: [
      {
        id: 'L12',
        concept: { en: 'Bounded-timeout wrapper interfaces', vi: 'Giao diện bọc có timeout hữu hạn' },
        reason: { en: 'Replaces infinite wait loops with timeout detection + recovery.', vi: 'Thay thế vòng chờ vô tận bằng phát hiện timeout và phục hồi.' },
      },
      {
        id: 'L13',
        concept: { en: 'Logic-analyzer protocol capture and pull-up edge check', vi: 'Bắt xung bằng logic analyzer và kiểm tra sườn lên trở kéo' },
        reason: { en: 'Verifies rise time with 2.2k–4.7k pull-ups and confirms 9-clock recovery.', vi: 'Kiểm tra thời gian sườn lên với trở kéo 2,2k–4,7k và xác nhận chuỗi 9 xung.' },
      },
    ],
    reusedIn: [
      { id: 'G3', how: { en: 'Recovers SHT31/LSM6DS3 I2C sensors from mid-transaction SDA shorts.', vi: 'Phục hồi cảm biến I2C SHT31/LSM6DS3 khi chập SDA giữa giao dịch.' } },
    ],
  },
  {
    id: 'L16',
    type: 'lesson',
    phaseId: 'P3',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 6.5 (Wk 25)', vi: 'Tháng 6,5 (Tuần 25)' },
    startWeek: 25,
    endWeek: 25,
    estimatedMinutes: 90,
    title: {
      en: 'SPI flash driver',
      vi: 'Trình điều khiển bộ nhớ SPI NOR Flash',
    },
    buildsOn: [
      {
        id: 'L12',
        concept: { en: 'Decoupled driver interfaces and host testability', vi: 'Giao diện driver tách biệt và khả năng kiểm thử trên Host' },
        reason: { en: 'Page-boundary split math can be unit-tested on Host before hardware runs.', vi: 'Thuật toán cắt trang 256 byte kiểm thử được trên Host trước khi chạy chip.' },
      },
      {
        id: 'L13',
        concept: { en: 'Low-speed SPI capture (1–2 MHz SCK)', vi: 'Bắt sóng SPI ở tốc độ vừa phải (SCK 1–2 MHz)' },
        reason: { en: 'Confirms JEDEC ID, status register polling, and page writes on wire.', vi: 'Xác nhận lệnh đọc JEDEC ID, cờ bận và ghi trang trên dây thật.' },
      },
    ],
    reusedIn: [
      { id: 'G3', how: { en: 'Stores logged sensor records across 256 B pages and 4 KB sectors.', vi: 'Lưu bản ghi cảm biến qua ranh giới trang 256 B và sector 4 KB.' } },
      { id: 'L28', how: { en: 'Optional external staging memory pattern for OTA images.', vi: 'Mẫu lưu vùng chờ ngoài tùy chọn cho ảnh cập nhật OTA.' } },
    ],
  },
  {
    id: 'G3',
    type: 'gate',
    phaseId: 'P3',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'End of Month 6.5 (Wks 26–27 incl. 1-wk buffer)', vi: 'Cuối tháng 6,5 (Tuần 26–27 gồm 1 tuần đệm)' },
    startWeek: 26,
    endWeek: 27,
    title: {
      en: 'Gate 3: UART IDLE DMA + I2C 9-clock recovery + SPI flash',
      vi: 'Cổng kiểm tra 3 (Gate 3): UART IDLE DMA + Phục hồi I2C 9 xung + SPI Flash',
    },
    requiredLessons: ['L11', 'L12', 'L13', 'L14', 'L15', 'L16'],
    goBackTo: ['L11', 'L12', 'L13', 'L14', 'L15', 'L16'],
    passCriteria: [
      {
        en: 'USART IDLE-line + circular DMA receives variable-length bursts without per-byte interrupts behind a vendor-decoupled driver interface.',
        vi: 'USART phát hiện đường rảnh (IDLE-line) kết hợp DMA vòng nhận cụm dữ liệu độ dài biến thiên không tốn ngắt từng byte, bọc sau giao diện trình điều khiển tách biệt thư viện hãng.',
      },
      {
        en: 'I2C driver enforces bounded timeouts, detects stuck-low SDA, executes 9 open-drain SCL recovery clocks + STOP, and resumes sensor reads without power cycling.',
        vi: 'Trình điều khiển I2C áp dụng timeout hữu hạn, phát hiện kẹt mức thấp SDA, phát 9 xung SCL cực máng hở (open-drain) kèm điều kiện STOP để cứu bus mà không rút nguồn.',
      },
      {
        en: 'SPI NOR flash (W25Q64) driver handles non-blocking WIP/BUSY polling with timeout, 256-byte page-boundary splits, and 4 KB sector erases, backed by >= 3 logic-analyzer waveform captures.',
        vi: 'Trình điều khiển bộ nhớ SPI NOR flash (W25Q64) kiểm tra cờ bận WIP/BUSY không chặn có timeout, cắt dữ liệu qua ranh giới trang 256 byte và xóa sector 4 KB, kèm tối thiểu 3 ảnh chụp dạng sóng logic analyzer.',
      },
    ],
  },

  // Phase 4
  {
    id: 'L17',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 7 (Wks 28–29)', vi: 'Tháng 7 (Tuần 28–29)' },
    startWeek: 28,
    endWeek: 29,
    estimatedMinutes: 90,
    title: {
      en: 'FreeRTOS with static allocation',
      vi: 'FreeRTOS với cấp phát bộ nhớ tĩnh 100%',
    },
    buildsOn: [
      {
        id: 'L03',
        concept: { en: 'Zero-malloc deterministic memory discipline', vi: 'Kỷ luật bộ nhớ tất định không dùng malloc' },
        reason: { en: 'Disables pvPortMalloc and sizes every StaticTask_t and stack array upfront.', vi: 'Tắt pvPortMalloc và định cỡ trước mọi StaticTask_t cùng mảng ngăn xếp.' },
      },
      {
        id: 'L08',
        concept: { en: 'Cortex-M4 NVIC priorities and SysTick', vi: 'Mức ưu tiên ngắt NVIC và SysTick trên Cortex-M4' },
        reason: { en: 'Explains configMAX_SYSCALL_INTERRUPT_PRIORITY and PendSV context switch.', vi: 'Giải thích configMAX_SYSCALL_INTERRUPT_PRIORITY và chuyển ngữ cảnh qua PendSV.' },
      },
    ],
    reusedIn: [
      { id: 'L18', how: { en: 'Creates static tasks, semaphores, and mutexes to test scheduling.', vi: 'Tạo tĩnh các task, semaphore và mutex để khảo sát lập lịch.' } },
      { id: 'L20', how: { en: 'Provides static queues and task notifications for Active Objects.', vi: 'Cung cấp hàng đợi tĩnh và thông báo tác vụ cho Active Object.' } },
      { id: 'L23', how: { en: 'Transfers FreeRTOS concepts onto ESP-IDF dual-core SMP.', vi: 'Chuyển đổi kiến thức FreeRTOS sang hệ đa lõi SMP của ESP-IDF.' } },
      { id: 'G4', how: { en: 'Requires verified >= 25–30% stack high-water-mark margin.', vi: 'Yêu cầu dư tối thiểu 25–30% stack high-water-mark.' } },
    ],
  },
  {
    id: 'L18',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 7.5 (Wk 30)', vi: 'Tháng 7,5 (Tuần 30)' },
    startWeek: 30,
    endWeek: 30,
    estimatedMinutes: 90,
    title: {
      en: 'Priority inversion and priority inheritance',
      vi: 'Đảo ngược độ ưu tiên (Priority Inversion) và kế thừa độ ưu tiên',
    },
    buildsOn: [
      {
        id: 'L13',
        concept: { en: 'GPIO timing markers captured on a logic analyzer', vi: 'Đánh dấu mốc thời gian bằng chân GPIO trên logic analyzer' },
        reason: { en: 'Directly measures high-priority task starvation before and after Mutex fix.', vi: 'Đo trực tiếp thời gian task ưu tiên cao bị kẹt trước và sau khi sửa bằng Mutex.' },
      },
      {
        id: 'L17',
        concept: { en: 'Preemptive priority-based FreeRTOS scheduling', vi: 'Lập lịch ưu tiên chiếm quyền trong FreeRTOS' },
        reason: { en: 'Shows how a medium-priority task preempts a low-priority lock holder.', vi: 'Minh họa cách task ưu tiên trung bình chiếm quyền của task đang giữ khóa.' },
      },
    ],
    reusedIn: [
      { id: 'G4', how: { en: 'Gate 4 mandates logic-analyzer proof of inversion + inheritance fix.', vi: 'Gate 4 yêu cầu bằng chứng logic analyzer cho lỗi đảo ngược và cách sửa.' } },
    ],
  },
  {
    id: 'L19',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 7.5 (Wk 31)', vi: 'Tháng 7,5 (Tuần 31)' },
    startWeek: 31,
    endWeek: 31,
    estimatedMinutes: 90,
    title: {
      en: 'Low-power modes',
      vi: 'Các chế độ tiết kiệm năng lượng (Low-Power Modes)',
    },
    buildsOn: [
      {
        id: 'L08',
        concept: { en: 'Clock tree gating and GPIO pin states', vi: 'Ngắt xung nhịp ngoại vi và trạng thái chân GPIO' },
        reason: { en: 'Unused clocks and driven HIGH GPIOs cause parasitic current leakage.', vi: 'Xung nhịp chưa tắt và chân GPIO xuất HIGH gây rò dòng ký sinh.' },
      },
      {
        id: 'L17',
        concept: { en: 'FreeRTOS idle hook and Tickless Idle', vi: 'Hàm móc rảnh (Idle hook) và chế độ Tickless Idle' },
        reason: { en: 'Suppresses periodic 1 ms SysTick wakes when all tasks are blocked.', vi: 'Tắt đánh thức SysTick mỗi 1 ms khi mọi task đều đang ngủ chờ.' },
      },
    ],
    reusedIn: [
      { id: 'L22', how: { en: 'Provides the low-power firmware states measured at µA resolution.', vi: 'Cung cấp các trạng thái tiết kiệm điện để đo ở thang µA.' } },
      { id: 'G4', how: { en: 'Verifies Tickless Idle current without GPIO back-powering.', vi: 'Kiểm chứng dòng ngủ Tickless Idle không bị rò dòng ngược qua GPIO.' } },
    ],
  },
  {
    id: 'L20',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 8 (Wk 32)', vi: 'Tháng 8 (Tuần 32)' },
    startWeek: 32,
    endWeek: 32,
    estimatedMinutes: 90,
    title: {
      en: 'Active Object pattern',
      vi: 'Mẫu kiến trúc Đối tượng chủ động (Active Object Pattern)',
    },
    buildsOn: [
      {
        id: 'L17',
        concept: { en: 'Static queues and direct-to-task notifications', vi: 'Hàng đợi tĩnh và thông báo trực tiếp tới tác vụ' },
        reason: { en: 'Each Active Object encapsulates its own state and event loop.', vi: 'Mỗi Active Object sở hữu trạng thái riêng và vòng lặp xử lý sự kiện.' },
      },
    ],
    reusedIn: [
      { id: 'G4', how: { en: 'Eliminates shared mutable globals across subsystems in Gate 4.', vi: 'Loại bỏ biến toàn cục dùng chung giữa các phân hệ trong Gate 4.' } },
      { id: 'L31', how: { en: 'Organizes STM32 node CAN, sensor, and OTA tasks cleanly.', vi: 'Tổ chức gọn các task CAN, cảm biến và OTA trên nút STM32.' } },
    ],
  },
  {
    id: 'L21',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 8 (Wk 33)', vi: 'Tháng 8 (Tuần 33)' },
    startWeek: 33,
    endWeek: 33,
    estimatedMinutes: 75,
    title: {
      en: 'Watchdog supervisor',
      vi: 'Tác vụ giám sát Watchdog (Watchdog Supervisor)',
    },
    buildsOn: [
      {
        id: 'L08',
        concept: { en: 'RCC->CSR watchdog reset flag', vi: 'Cờ báo nguyên nhân reset do watchdog trong RCC->CSR' },
        reason: { en: 'Confirms after reboot whether IWDG fired.', vi: 'Xác nhận sau khi khởi động lại xem IWDG có kích hoạt hay không.' },
      },
      {
        id: 'L17',
        concept: { en: 'Static FreeRTOS EventGroups', vi: 'EventGroup cấp phát tĩnh trong FreeRTOS' },
        reason: { en: 'Collects heartbeat bits from every critical task before refreshing IWDG.', vi: 'Thu thập bit nhịp tim từ mọi task trọng yếu trước khi nạp lại IWDG.' },
      },
    ],
    reusedIn: [
      { id: 'G4', how: { en: 'Guards Gate 4 against silent task deadlocks.', vi: 'Bảo vệ Gate 4 khỏi tình trạng treo ngầm từng task.' } },
      { id: 'L28', how: { en: 'Triggers rollback when a newly flashed app fails watchdog checks.', vi: 'Kích hoạt quay lui khi firmware mới nạp sập watchdog.' } },
    ],
  },
  {
    id: 'L22',
    type: 'lesson',
    phaseId: 'P4',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 8.5 (Wk 34)', vi: 'Tháng 8,5 (Tuần 34)' },
    startWeek: 34,
    endWeek: 34,
    estimatedMinutes: 75,
    title: {
      en: 'Measuring current at the µA level',
      vi: 'Đo dòng điện tiêu thụ ở mức microamp (µA)',
    },
    buildsOn: [
      {
        id: 'L19',
        concept: { en: 'Stop/Tickless Idle modes and GPIO leakage paths', vi: 'Chế độ ngủ Stop/Tickless Idle và đường rò dòng qua GPIO' },
        reason: { en: 'Explains why meter burden voltage and floating pins skew µA readings.', vi: 'Giải thích vì sao sụt áp nội trở đồng hồ và chân thả nổi làm sai số đo µA.' },
      },
    ],
    reusedIn: [
      { id: 'G4', how: { en: 'Validates sleep current across Nucleo JP6 (IDD) in Gate 4.', vi: 'Kiểm chứng dòng ngủ qua cầu nối JP6 (IDD) trên Nucleo cho Gate 4.' } },
    ],
  },
  {
    id: 'G4',
    type: 'gate',
    phaseId: 'P4',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'End of Month 8.5 (Wks 35–36 incl. 1-wk buffer)', vi: 'Cuối tháng 8,5 (Tuần 35–36 gồm 1 tuần đệm)' },
    startWeek: 35,
    endWeek: 36,
    title: {
      en: 'Gate 4: Active Object node + watchdog supervisor + µA current measurement',
      vi: 'Cổng kiểm tra 4 (Gate 4): Nút Active Object + Watchdog Supervisor + Đo dòng µA',
    },
    requiredLessons: ['L13', 'L17', 'L18', 'L19', 'L20', 'L21', 'L22'],
    goBackTo: ['L13', 'L17', 'L18', 'L19', 'L20', 'L21', 'L22'],
    passCriteria: [
      {
        en: 'FreeRTOS uses 100% static allocation (configSUPPORT_DYNAMIC_ALLOCATION = 0) with >= 25–30% verified uxTaskGetStackHighWaterMark() margin on every task after sustained load.',
        vi: 'FreeRTOS cấp phát tĩnh 100% (configSUPPORT_DYNAMIC_ALLOCATION = 0) và mọi tác vụ (task) còn dư tối thiểu 25–30% ngăn xếp qua uxTaskGetStackHighWaterMark() sau thời gian chạy tải.',
      },
      {
        en: 'Priority inversion across 3 tasks is reproduced with a binary semaphore, captured on a logic analyzer, and resolved with a priority-inheriting Mutex.',
        vi: 'Tái hiện hiện tượng đảo ngược độ ưu tiên (priority inversion) giữa 3 task bằng semaphore nhị phân, bắt xung trên logic analyzer và khắc phục bằng Mutex có kế thừa độ ưu tiên (priority inheritance).',
      },
      {
        en: 'Subsystems communicate exclusively as Active Objects via queues/notifications, IWDG is refreshed solely by a heartbeat-checking supervisor task, and sleep/tickless-idle current is verified in µA across JP6 (IDD) with zero GPIO back-powering leaks.',
        vi: 'Các phân hệ giao tiếp theo mẫu Đối tượng chủ động (Active Object) qua hàng đợi/thông báo, IWDG được làm tươi duy nhất bởi task giám sát kiểm tra nhịp tim (heartbeat), và dòng ngủ đạt mức µA đo qua JP6 (IDD) không rò dòng ngược qua chân GPIO.',
      },
    ],
  },

  // Phase 5A
  {
    id: 'L23',
    type: 'lesson',
    phaseId: 'P5A',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 9 (Wks 37–38)', vi: 'Tháng 9 (Tuần 37–38)' },
    startWeek: 37,
    endWeek: 38,
    estimatedMinutes: 90,
    title: {
      en: 'ESP32-S3 with ESP-IDF',
      vi: 'Lập trình ESP32-S3 với ESP-IDF',
    },
    buildsOn: [
      {
        id: 'L17',
        concept: { en: 'Static FreeRTOS tasks and deterministic memory habits', vi: 'Tác vụ FreeRTOS tĩnh và kỷ luật bộ nhớ tất định' },
        reason: { en: 'ESP-IDF runs dual-core FreeRTOS SMP; pinning and stack budgets still apply.', vi: 'ESP-IDF chạy FreeRTOS SMP đa lõi; vẫn cần kiểm soát gắn lõi và ngân sách stack.' },
      },
    ],
    reusedIn: [
      { id: 'L24', how: { en: 'Configures NimBLE stack in sdkconfig and ESP-IDF components.', vi: 'Cấu hình ngăn xếp NimBLE trong sdkconfig và các thành phần ESP-IDF.' } },
      { id: 'L26', how: { en: 'Stores certificates and runs mTLS MQTT client tasks.', vi: 'Lưu chứng chỉ và chạy tác vụ MQTT mTLS.' } },
      { id: 'L27', how: { en: 'Drives the ESP32-S3 TWAI peripheral for CAN communication.', vi: 'Điều khiển ngoại vi TWAI của ESP32-S3 cho truyền thông CAN.' } },
      { id: 'C1', how: { en: 'Forms the ESP32-S3 gateway firmware foundation in Capstone.', vi: 'Làm nền firmware cổng kết nối ESP32-S3 cho đồ án Capstone.' } },
    ],
  },
  {
    id: 'L24',
    type: 'lesson',
    phaseId: 'P5A',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 9.5 (Wks 39–40)', vi: 'Tháng 9,5 (Tuần 39–40)' },
    startWeek: 39,
    endWeek: 40,
    estimatedMinutes: 90,
    title: {
      en: 'BLE on the ESP32-S3',
      vi: 'Giao tiếp BLE (Bluetooth Low Energy) trên ESP32-S3',
    },
    buildsOn: [
      {
        id: 'L23',
        concept: { en: 'ESP-IDF components, NVS, and event loop', vi: 'Thành phần ESP-IDF, bộ nhớ NVS và vòng lặp sự kiện' },
        reason: { en: 'BLE GATT provisioning persists Wi-Fi/broker credentials into NVS.', vi: 'Cấp cấu hình qua BLE GATT lưu thông tin Wi-Fi/broker vào NVS.' },
      },
    ],
    reusedIn: [
      { id: 'L25', how: { en: 'Exposes the GATT services and characteristics consumed by Flutter.', vi: 'Cung cấp các dịch vụ và đặc tính GATT để ứng dụng Flutter giao tiếp.' } },
      { id: 'C1', how: { en: 'Provisions the ESP32-S3 gateway in the Capstone workflow.', vi: 'Cấp cấu hình ban đầu cho cổng ESP32-S3 trong quy trình Capstone.' } },
    ],
  },
  {
    id: 'L25',
    type: 'lesson',
    phaseId: 'P5A',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 10 (Wk 41)', vi: 'Tháng 10 (Tuần 41)' },
    startWeek: 41,
    endWeek: 41,
    estimatedMinutes: 90,
    title: {
      en: 'BLE companion phone app in Flutter (Dart) talking to the ESP32-S3',
      vi: 'Ứng dụng điện thoại đồng hành bằng Flutter (Dart) giao tiếp BLE với ESP32-S3',
    },
    buildsOn: [
      {
        id: 'L24',
        concept: { en: 'GATT service/characteristic UUIDs and read/write/notify flows', vi: 'UUID dịch vụ/đặc tính GATT và luồng đọc/ghi/thông báo' },
        reason: { en: 'Mobile client must match MTU, UUIDs, and byte framing on ESP32-S3.', vi: 'Ứng dụng di động phải khớp MTU, UUID và định dạng byte trên ESP32-S3.' },
      },
    ],
    reusedIn: [
      { id: 'C1', how: { en: 'Optional mobile provisioning/status interface for the Capstone node.', vi: 'Giao diện di động tùy chọn để cấu hình và xem trạng thái hệ thống Capstone.' } },
    ],
  },
  {
    id: 'L26',
    type: 'lesson',
    phaseId: 'P5A',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 10 (Wk 42)', vi: 'Tháng 10 (Tuần 42)' },
    startWeek: 42,
    endWeek: 42,
    estimatedMinutes: 90,
    title: {
      en: 'mTLS (mutual TLS) on the ESP32-S3',
      vi: 'Bảo mật mTLS (Mutual TLS) trên ESP32-S3',
    },
    buildsOn: [
      {
        id: 'L23',
        concept: { en: 'ESP-IDF networking, SNTP time sync, and partition layout', vi: 'Mạng ESP-IDF, đồng bộ thời gian SNTP và bố cục phân vùng' },
        reason: { en: 'X.509 certificate expiry checks require valid time and trusted CA chains.', vi: 'Kiểm tra hạn chứng chỉ X.509 đòi hỏi đồng hồ đúng và chuỗi CA tin cậy.' },
      },
    ],
    reusedIn: [
      { id: 'L31', how: { en: 'Secures MQTT OTA image delivery from broker to ESP32-S3.', vi: 'Bảo vệ kênh tải ảnh firmware OTA qua MQTT từ broker tới ESP32-S3.' } },
      { id: 'C1', how: { en: 'Authenticates both broker and gateway in Capstone.', vi: 'Xác thực hai chiều giữa broker và gateway trong đồ án Capstone.' } },
    ],
  },
  {
    id: 'L27',
    type: 'lesson',
    phaseId: 'P5A',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 10 (Wks 43–44)', vi: 'Tháng 10 (Tuần 43–44)' },
    startWeek: 43,
    endWeek: 44,
    estimatedMinutes: 105,
    title: {
      en: 'CAN bus with 2 nodes (ESP32-S3 TWAI ↔ STM32F446RE bxCAN1)',
      vi: 'Mạng CAN Bus với 2 nút (ESP32-S3 TWAI ↔ STM32F446RE bxCAN1)',
    },
    buildsOn: [
      {
        id: 'L13',
        concept: { en: 'Logic-analyzer protocol decoding', vi: 'Giải mã giao thức trên logic analyzer' },
        reason: { en: 'Verifies 500 kbps bit timing, ACK slot, and arbitration on the bus.', vi: 'Kiểm chứng thời gian bit 500 kbps, khe ACK và phân xử trên bus.' },
      },
      {
        id: 'L23',
        concept: { en: 'ESP-IDF TWAI driver setup', vi: 'Cấu hình trình điều khiển TWAI trên ESP-IDF' },
        reason: { en: 'Provides the second live node so CAN ACK succeeds.', vi: 'Cung cấp nút sống thứ hai để khung truyền nhận được bit ACK.' },
      },
    ],
    reusedIn: [
      { id: 'L31', how: { en: 'Carries fragmented STM32 OTA chunks from ESP32-S3 to STM32.', vi: 'Truyền các mảnh firmware OTA từ ESP32-S3 sang STM32.' } },
      { id: 'C1', how: { en: 'Forms the real-time fieldbus backbone of Capstone.', vi: 'Là trục truyền thông thời gian thực của đồ án Capstone.' } },
      { id: 'L33', how: { en: 'Connects STM32 bxCAN to a Linux SocketCAN gateway.', vi: 'Nối STM32 bxCAN với cổng Linux SocketCAN.' } },
    ],
  },

  // Phase 5B
  {
    id: 'L28',
    type: 'lesson',
    phaseId: 'P5B',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 11 (Wks 45–48)', vi: 'Tháng 11 (Tuần 45–48)' },
    startWeek: 45,
    endWeek: 48,
    estimatedMinutes: 120,
    title: {
      en: 'STM32 fail-safe bootloader and rollback',
      vi: 'Bootloader an toàn lỗi và cơ chế quay lui (rollback) trên STM32',
    },
    buildsOn: [
      {
        id: 'L07',
        concept: { en: 'Integrity checksum / CRC verification', vi: 'Kiểm tra toàn vẹn dữ liệu bằng mã kiểm tra / CRC' },
        reason: { en: 'Bootloader must validate staging and active images before jumping.', vi: 'Bootloader phải kiểm tra toàn vẹn ảnh trước khi nhảy sang ứng dụng.' },
      },
      {
        id: 'L10',
        concept: { en: 'Custom linker script memory partitioning', vi: 'Phân vùng bộ nhớ bằng tệp liên kết tùy biến' },
        reason: { en: 'Separates Bootloader, Metadata, Active App, and Staging Flash sectors.', vi: 'Tách riêng các sector Flash cho Bootloader, Metadata, Active App và Staging.' },
      },
      {
        id: 'L21',
        concept: { en: 'IWDG supervisor and boot-attempt confirmation', vi: 'Giám sát IWDG và xác nhận lần khởi động thành công' },
        reason: { en: 'Detects unhealthy new images and triggers automatic rollback.', vi: 'Phát hiện bản firmware mới bị treo và tự động quay lui.' },
      },
    ],
    reusedIn: [
      { id: 'L31', how: { en: 'Applies staged OTA images delivered over CAN.', vi: 'Nạp và kích hoạt ảnh OTA đặt sẵn trong vùng chờ qua CAN.' } },
      { id: 'C1', how: { en: 'Delivers Capstone fail-safe rollback on power loss or bad images.', vi: 'Đảm bảo khả năng quay lui an toàn khi mất nguồn hoặc ảnh lỗi ở Capstone.' } },
    ],
  },

  // Phase 6
  {
    id: 'L29',
    type: 'lesson',
    phaseId: 'P6',
    hw: true,
    supporting: true,
    plannedLabel: { en: 'Month 11.5 (Wks 49–50)', vi: 'Tháng 11,5 (Tuần 49–50)' },
    startWeek: 49,
    endWeek: 50,
    estimatedMinutes: 90,
    title: {
      en: 'Hardware-in-the-loop (HIL) testing with pytest',
      vi: 'Kiểm thử phần cứng trong vòng lặp (HIL) bằng pytest',
    },
    buildsOn: [
      {
        id: 'L04',
        concept: { en: 'Automated test assertions and fault injection', vi: 'Khẳng định kiểm thử tự động và tiêm lỗi' },
        reason: { en: 'Applies structured pass/fail suites against real hardware over serial/MQTT.', vi: 'Áp dụng bộ kiểm thử đạt/trượt lên mạch thật qua nối tiếp hoặc MQTT.' },
      },
      {
        id: 'L06',
        concept: { en: 'COBS binary packet framing', vi: 'Đóng khung gói nhị phân COBS' },
        reason: { en: 'Python test harness encodes and decodes framed commands reliably.', vi: 'Bộ test Python mã hóa và giải mã các lệnh đóng khung tin cậy.' },
      },
    ],
    reusedIn: [
      { id: 'C1', how: { en: 'Automates happy-path and fault-injection OTA verification in Capstone.', vi: 'Tự động hóa kiểm thử OTA chuẩn và tiêm lỗi cho đồ án Capstone.' } },
    ],
  },
  {
    id: 'L30',
    type: 'lesson',
    phaseId: 'P6',
    hw: false,
    supporting: true,
    plannedLabel: { en: 'Month 12 (Wk 51)', vi: 'Tháng 12 (Tuần 51)' },
    startWeek: 51,
    endWeek: 51,
    estimatedMinutes: 75,
    title: {
      en: 'KiCad design audit',
      vi: 'Kiểm duyệt thiết kế sơ đồ nguyên lý trên KiCad',
    },
    buildsOn: [
      {
        id: 'L15',
        concept: { en: 'Open-drain I2C pull-ups and electrical bus integrity', vi: 'Trở kéo I2C cực máng hở và toàn vẹn tín hiệu điện' },
        reason: { en: 'Audits pull-up sizing, decoupling caps, NRST, BOOT0, and CAN 120 Ω.', vi: 'Kiểm tra trị số trở kéo, tụ lọc nguồn, mạch NRST, BOOT0 và trở CAN 120 Ω.' },
      },
      {
        id: 'L22',
        concept: { en: 'GPIO back-powering and voltage-domain safety', vi: 'Rò dòng ngược qua GPIO và an toàn miền điện áp' },
        reason: { en: 'Spots 3.3 V vs 5 V hazards and leakage paths before PCB fabrication.', vi: 'Phát hiện rủi ro 3,3 V so với 5 V và đường rò dòng trước khi đặt mạch.' },
      },
    ],
    reusedIn: [
      { id: 'C1', how: { en: 'Produces the required schematic review checklist for Capstone.', vi: 'Tạo biên bản kiểm duyệt mạch nguyên lý bắt buộc cho Capstone.' } },
    ],
  },
  {
    id: 'L31',
    type: 'lesson',
    phaseId: 'P6',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'Month 12.5 (Wks 52–53)', vi: 'Tháng 12,5 (Tuần 52–53)' },
    startWeek: 52,
    endWeek: 53,
    estimatedMinutes: 105,
    title: {
      en: 'Dual-MCU OTA (over-the-air update) design',
      vi: 'Thiết kế hệ thống cập nhật từ xa hai vi điều khiển (Dual-MCU OTA)',
    },
    buildsOn: [
      {
        id: 'L20',
        concept: { en: 'Active Object state-machine orchestration', vi: 'Điều phối máy trạng thái theo mẫu Active Object' },
        reason: { en: 'Coordinates chunk reception and flash writes without blocking control.', vi: 'Điều phối nhận mảnh OTA và ghi Flash mà không làm treo vòng điều khiển.' },
      },
      {
        id: 'L26',
        concept: { en: 'mTLS MQTT transport', vi: 'Truyền tải MQTT trên nền mTLS' },
        reason: { en: 'Delivers signed firmware metadata and payloads to ESP32-S3.', vi: 'Truyền dữ liệu đặc tả và ảnh firmware xuống ESP32-S3 an toàn.' },
      },
      {
        id: 'L27',
        concept: { en: '2-node 500 kbps CAN transport', vi: 'Truyền tải mạng CAN 500 kbps hai nút' },
        reason: { en: 'Transfers firmware blocks from ESP32-S3 to STM32.', vi: 'Truyền các khối firmware từ ESP32-S3 sang STM32.' },
      },
      {
        id: 'L28',
        concept: { en: 'STM32 fail-safe bootloader and single-bank Flash stall handling', vi: 'Bootloader an toàn lỗi STM32 và xử lý đóng băng Flash đơn ngân hàng' },
        reason: { en: 'Handles 1–2 s sector erase stalls without dropping CAN OTA or IWDG.', vi: 'Xử lý khoảng dừng xóa sector 1–2 giây mà không rớt OTA hay sập IWDG.' },
      },
    ],
    reusedIn: [
      { id: 'C1', how: { en: 'Integrates all subsystems into the verified Capstone architecture.', vi: 'Tích hợp toàn bộ các phân hệ thành kiến trúc Capstone hoàn chỉnh.' } },
    ],
  },
  {
    id: 'C1',
    type: 'capstone',
    phaseId: 'P6',
    hw: true,
    supporting: false,
    plannedLabel: { en: 'End of Month 13 (Wks 54–56)', vi: 'Cuối tháng 13 (Tuần 54–56)' },
    startWeek: 54,
    endWeek: 56,
    title: {
      en: 'Capstone: Dual-MCU OTA + pytest HIL + KiCad audit',
      vi: 'Đồ án tổng hợp (Capstone): Dual-MCU OTA + Kiểm thử HIL pytest + Kiểm duyệt KiCad',
    },
    requiredLessons: ['L23', 'L24', 'L26', 'L27', 'L28', 'L29', 'L30', 'L31'],
    goBackTo: ['L23', 'L24', 'L26', 'L27', 'L28', 'L29', 'L30', 'L31'],
    passCriteria: [
      {
        en: 'ESP32-S3 gateway (BLE-provisioned, MQTT over mTLS) receives an STM32 firmware image and streams verified chunks over 500 kbps CAN (120 Ω terminated) into the STM32 staging slot while tolerating single-bank Flash erase stalls.',
        vi: 'Cổng kết nối ESP32-S3 (cấp cấu hình qua BLE, chạy MQTT trên mTLS) nhận ảnh firmware STM32 và truyền các mảnh có kiểm tra qua mạng CAN 500 kbps (có trở đầu cuối 120 Ω) xuống vùng chờ (staging slot) của STM32 mà vẫn chịu được khoảng dừng khi xóa Flash đơn ngân hàng (single-bank).',
      },
      {
        en: 'STM32 fail-safe bootloader verifies image integrity, executes a clean peripheral/IRQ/VTOR/MSP jump, tracks boot attempts, and automatically rolls back on mid-update power loss or 3 consecutive watchdog failures.',
        vi: 'Bộ nạp khởi động an toàn lỗi (fail-safe bootloader) trên STM32 kiểm tra toàn vẹn ảnh, thực hiện bước nhảy sạch (tắt ngắt, đặt lại ngoại vi/VTOR/MSP), đếm số lần khởi động và tự động quay lui (rollback) khi mất điện giữa chừng hoặc sập watchdog 3 lần liên tiếp.',
      },
      {
        en: 'Automated pytest HIL tests pass happy-path and fault-injection OTA runs on real hardware, paired with a completed KiCad schematic design-audit report.',
        vi: 'Bộ kiểm thử phần cứng trong vòng lặp (pytest HIL) vượt qua cả kịch bản chuẩn lẫn tiêm lỗi (fault injection) trên mạch thật, kèm biên bản rà soát sơ đồ nguyên lý trên KiCad.',
      },
    ],
  },

  // Extension (optional)
  {
    id: 'L32',
    type: 'lesson',
    phaseId: 'EXT',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Extension', vi: 'Mở rộng' },
    startWeek: null,
    endWeek: null,
    estimatedMinutes: 90,
    title: {
      en: 'Embedded Linux with C++20',
      vi: 'Embedded Linux với ngôn ngữ C++20',
    },
    buildsOn: [
      {
        id: 'L01',
        concept: { en: 'WSL2 Ubuntu toolchain and sanitizers', vi: 'Bộ công cụ WSL2 Ubuntu và các trình dò lỗi sanitizer' },
        reason: { en: 'Builds modern C++20 RAII wrappers and epoll loops under ASan/TSan.', vi: 'Biên dịch lớp bọc RAII C++20 và vòng lặp epoll dưới ASan/TSan.' },
      },
    ],
    reusedIn: [
      { id: 'L33', how: { en: 'Wraps SocketCAN file descriptors inside the epoll event loop.', vi: 'Bọc bộ mô tả tệp SocketCAN bên trong vòng lặp sự kiện epoll.' } },
      { id: 'L34', how: { en: 'Bridges Linux gateway telemetry into ROS 2 C++20 nodes.', vi: 'Đưa dữ liệu cổng Linux lên các nút ROS 2 viết bằng C++20.' } },
    ],
  },
  {
    id: 'L33',
    type: 'lesson',
    phaseId: 'EXT',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Extension', vi: 'Mở rộng' },
    startWeek: null,
    endWeek: null,
    estimatedMinutes: 90,
    title: {
      en: 'SocketCAN',
      vi: 'Lập trình mạng CAN trên Linux với SocketCAN',
    },
    buildsOn: [
      {
        id: 'L27',
        concept: { en: 'CAN frame IDs, arbitration, and 500 kbps bus behavior', vi: 'Mã khung CAN, phân xử và hoạt động bus 500 kbps' },
        reason: { en: 'Maps MCU CAN frames to Linux virtual (vcan0) and physical (can0) sockets.', vi: 'Ánh xạ khung CAN từ vi điều khiển lên socket ảo (vcan0) và thật (can0) trên Linux.' },
      },
      {
        id: 'L32',
        concept: { en: 'C++20 RAII file descriptors and epoll', vi: 'Quản lý bộ mô tả tệp theo RAII C++20 và epoll' },
        reason: { en: 'Reads non-blocking CAN sockets cleanly without thread sprawl.', vi: 'Đọc socket CAN không chặn một cách gọn gàng không cần nhiều luồng.' },
      },
    ],
    reusedIn: [
      { id: 'L34', how: { en: 'Feeds live CAN telemetry into ROS 2 topics.', vi: 'Cấp dữ liệu CAN thời gian thực vào các chủ đề (topic) ROS 2.' } },
    ],
  },
  {
    id: 'L34',
    type: 'lesson',
    phaseId: 'EXT',
    hw: false,
    supporting: false,
    plannedLabel: { en: 'Extension', vi: 'Mở rộng' },
    startWeek: null,
    endWeek: null,
    estimatedMinutes: 90,
    title: {
      en: 'ROS 2',
      vi: 'Hệ điều hành Robot ROS 2',
    },
    buildsOn: [
      {
        id: 'L32',
        concept: { en: 'Embedded Linux C++20 daemon design', vi: 'Thiết kế dịch vụ nền Embedded Linux bằng C++20' },
        reason: { en: 'ROS 2 Jazzy nodes extend the Linux gateway into robotics middleware.', vi: 'Nút ROS 2 Jazzy mở rộng cổng Linux sang lớp trung gian cho robot.' },
      },
      {
        id: 'L33',
        concept: { en: 'SocketCAN telemetry ingestion', vi: 'Thu nhận dữ liệu đo lường qua SocketCAN' },
        reason: { en: 'Publishes hardware node data and relays commands over CAN.', vi: 'Xuất bản dữ liệu từ nút phần cứng và truyền lệnh điều khiển qua CAN.' },
      },
    ],
    reusedIn: [],
  },
];

export const PLAN_BY_ID = Object.fromEntries(PLAN_ITEMS.map((item) => [item.id, item]));
export const PHASES_BY_ID = Object.fromEntries(PHASES.map((phase) => [phase.id, phase]));

export function computePlannedDates(startDateStr, startWeek, endWeek) {
  if (!startDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(startDateStr) || !startWeek || !endWeek) {
    return null;
  }
  const [y, m, d] = startDateStr.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  start.setDate(start.getDate() + (startWeek - 1) * 7);
  const end = new Date(y, m - 1, d);
  end.setDate(end.getDate() + endWeek * 7 - 1);

  const fmt = (dt) => {
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };
  return { start: fmt(start), end: fmt(end) };
}
