/**
 * L05 Platform Guides: Host C11 (Clang + Sanitizers), STM32F446RE (Single-Core ISR->main), ESP32-S3 (Dual-Core SMP)
 */

import React from 'react';
import { BilingualText, Callout, CodeWalkthrough } from '../../components/index.js';

export const platforms = [
  {
    target: 'host',
    supported: true,
    hasWorkaround: false,
    board: 'WSL2 / Linux Host (x86_64 / arm64)',
    level: 'C11 <stdatomic.h> + ASan / UBSan / TSan',
    sdk: 'Clang / GCC C11 + Unity-style TDD',
    en: 'Compile `ring_buffer.c` and the L04-style unit + stress tests natively with Clang C11, UBSan, ASan, and ThreadSanitizer (`-fsanitize=thread`) to verify both wraparound math and SPSC acquire/release ordering across two real host POSIX threads (`pthread_t`).',
    vi: 'Biên dịch `ring_buffer.c` cùng bộ unit test chuẩn L04 và stress test ngay trên host bằng Clang C11 kèm UBSan, ASan, và ThreadSanitizer (`-fsanitize=thread`) để kiểm chứng cả phép toán quay vòng lẫn thứ tự bộ nhớ acquire/release SPSC trên hai luồng POSIX thật (`pthread_t`).',
    content: (
      <div>
        <BilingualText
          en="Why test SPSC on Host first? ThreadSanitizer (`-fsanitize=thread`) instruments every non-atomic load and store in two parallel OS threads. If you accidentally leave `write_idx` or `read_idx` non-atomic (or weaken `memory_order_release` to `relaxed` when moving data between cores), TSan flags the exact data race line immediately — something a bare-metal single-core bench rarely surfaces consistently."
          vi="Vì sao kiểm thử SPSC trên Host trước? ThreadSanitizer (`-fsanitize=thread`) gắn bộ dò vào mọi thao tác đọc/ghi không nguyên tử giữa hai luồng OS chạy song song. Nếu bạn vô tình để `write_idx` hoặc `read_idx` không atomic (hoặc hạ `memory_order_release` xuống `relaxed`), TSan chỉ ra đúng dòng xảy ra data race ngay lập tức — điều rất khó tái hiện đều trên mạch một nhân."
        />

        <CodeWalkthrough
          titleEn="Compile & Run Host TDD + ThreadSanitizer SPSC Stress"
          titleVi="Biên dịch & Chạy Host TDD + Stress Test SPSC với ThreadSanitizer"
          language="bash"
          toolchain="WSL2 Ubuntu + clang"
          level="Host POSIX C11"
          code={`# 1. Functional + UINT32_MAX wraparound tests (ASan + UBSan)
clang -std=c11 -Wall -Wextra -Werror -O1 -g -fsanitize=address,undefined \\
  ring_buffer.c test_ring_buffer_tdd.c -o build/test_rb_ubsan && ./build/test_rb_ubsan

# 2. Multi-threaded SPSC memory-order verification (ThreadSanitizer)
clang -std=c11 -Wall -Wextra -Werror -O2 -g -fsanitize=thread -pthread \\
  ring_buffer.c test_ring_buffer_tsan.c -o build/test_rb_tsan && ./build/test_rb_tsan`}
          annotations={[
            {
              line: 2,
              en: 'Detects out-of-bounds buffer indexing (such as invalid `cap = 0` or wrong bitmask) and undefined shifts immediately.',
              vi: 'Phát hiện ngay lỗi ghi tràn mảng (như `cap = 0` hoặc mặt nạ sai) và phép dịch bit không xác định.',
            },
            {
              line: 6,
              en: 'TSan verifies that the producer release store to `write_idx` synchronizes-with the consumer acquire load before reading `storage[]`.',
              vi: 'TSan kiểm chứng lệnh release store vào `write_idx` đồng bộ hóa (synchronizes-with) với acquire load ở consumer trước khi đọc `storage[]`.',
            },
          ]}
        />

        <Callout
          type="info"
          titleEn="ASan vs TSan mutual exclusion"
          titleVi="ASan và TSan không chạy chung một lần biên dịch"
          en="Compile two separate host binaries: `-fsanitize=address,undefined` cannot be combined with `-fsanitize=thread` in Clang/GCC. Keep `ring_buffer.c` free of POSIX headers (`<pthread.h>` lives only inside `test_ring_buffer_tsan.c`)."
          vi="Biên dịch hai file chạy riêng: `-fsanitize=address,undefined` không kết hợp chung với `-fsanitize=thread` trong Clang/GCC. Giữ `ring_buffer.c` sạch hoàn toàn khỏi thư viện POSIX (`<pthread.h>` chỉ đặt trong `test_ring_buffer_tsan.c`)."
        />
      </div>
    ),
  },
  {
    target: 'stm32f446re',
    supported: true,
    hasWorkaround: false,
    board: 'ST NUCLEO-F446RE (Cortex-M4, Single-Core)',
    level: 'Bare-metal / CMSIS + C11 <stdatomic.h>',
    sdk: 'arm-none-eabi-gcc 15.2 / STM32CubeF4',
    en: 'Single-core Cortex-M4 (`USART2_IRQHandler` as sole producer -> `main()` loop as sole consumer). Compiler barrier / `memory_order_release` (`DMB` on Armv7-M or single-core compiler ordering) keeps payload writes ahead of `write_idx` publication with zero interrupt masking.',
    vi: 'Cortex-M4 đơn nhân (`USART2_IRQHandler` là producer duy nhất -> vòng lặp `main()` là consumer duy nhất). Rào cản trình biên dịch / `memory_order_release` (phát sinh `DMB` trên Armv7-M) giữ thao tác ghi dữ liệu hoàn tất trước khi công bố `write_idx` mà không cần tắt ngắt.',
    content: (
      <div>
        <BilingualText
          en="On STM32F446RE there is only ONE CPU core, so `USART2_IRQHandler` and `main()` never execute at the same instant in parallel silicon pipelines — the ISR preempts `main()` sequentially. However, the C compiler (`-O2`) IS allowed to reorder non-volatile / non-atomic stores, and Cortex-M4 write buffers can interact with DMA engines later in L08. Using C11 `atomic_store_explicit(..., memory_order_release)` prevents compiler reordering AND emits the proper Armv7-M barrier (`dmb ish`) cleanly."
          vi="Trên STM32F446RE chỉ có MỘT nhân CPU, nên `USART2_IRQHandler` và `main()` không bao giờ chạy song song vật lý — ISR chỉ chen ngang `main()` tuần tự. Tuy nhiên, trình biên dịch (`-O2`) ĐƯỢC PHÉP sắp xếp lại thứ tự ghi biến thường, và bộ đệm ghi của Cortex-M4 có thể ảnh hưởng khi dùng với DMA ở L08. Dùng `atomic_store_explicit(..., memory_order_release)` vừa chặn trình biên dịch đảo lệnh, vừa phát sinh lệnh rào cản Armv7-M (`dmb ish`) đúng chuẩn."
        />

        <CodeWalkthrough
          titleEn="STM32F446RE UART2 ISR Producer -> main() Consumer Pattern"
          titleVi="Mẫu Producer trong ngắt UART2 ISR -> Consumer trong main() trên STM32F446RE"
          language="c"
          toolchain="arm-none-eabi-gcc 15.2"
          level="Register / CMSIS"
          code={`static uint8_t s_rx_buf[128];
static rb_spsc_t s_rx_rb;
static volatile uint32_t s_rx_overflow_drops = 0u;

void USART2_IRQHandler(void) {
  uint32_t sr = USART2->SR;
  if ((sr & USART_SR_RXNE) != 0u) {
    uint8_t byte = (uint8_t)(USART2->DR & 0xFFu); // Reading DR clears RXNE
    if (!rb_push(&s_rx_rb, byte)) {
      s_rx_overflow_drops++; // Only ISR touches s_rx_overflow_drops here
    }
  }
}

void app_poll_uart(void) {
  uint8_t ch = 0u;
  while (rb_pop(&s_rx_rb, &ch)) {
    process_byte(ch); // Sole consumer runs in thread/main context
  }
}`}
          annotations={[
            {
              line: 8,
              en: 'Reading `USART2->DR` inside the ISR drains hardware RDR in nanoseconds before returning, preventing STM32 `ORE` (Overrun Error) while `main()` is busy.',
              vi: 'Đọc `USART2->DR` ngay trong ISR giải phóng thanh ghi nhận phần cứng trong vài nano-giây rồi thoát, ngăn lỗi tràn `ORE` của STM32 khi `main()` đang bận.',
            },
            {
              line: 9,
              en: 'Strict SPSC: ONLY `USART2_IRQHandler` calls `rb_push(&s_rx_rb, ...)`; NEVER call `rb_push` on `s_rx_rb` from `main()` or a second UART ISR.',
              vi: 'Tuân thủ chặt SPSC: CHỈ DUY NHẤT `USART2_IRQHandler` gọi `rb_push(&s_rx_rb, ...)`; KHÔNG bao giờ gọi `rb_push` lên `s_rx_rb` từ `main()` hay một ngắt UART thứ hai.',
            },
          ]}
        />

        <Callout
          type="warning"
          titleEn="Check `libatomic` / `C11` 32-bit lock-free guarantees on Cortex-M4"
          titleVi="Kiểm tra tính không khóa 32-bit của `<stdatomic.h>` trên Cortex-M4"
          en="Aligned 32-bit `atomic_uint_least32_t` loads/stores on Armv7E-M (`-mcpu=cortex-m4`) compile directly to native `LDR`/`STR` + `DMB` instructions (no `-latomic` library calls needed). Verify with `arm-none-eabi-objdump -d` that `rb_push` and `rb_pop` contain zero calls to `__atomic_load_4` or mutex stubs."
          vi="Các lệnh đọc/ghi `atomic_uint_least32_t` 32-bit căn lề chuẩn trên Armv7E-M (`-mcpu=cortex-m4`) biên dịch thẳng thành `LDR`/`STR` + `DMB` phần cứng (không cần thư viện `-latomic`). Kiểm tra bằng `arm-none-eabi-objdump -d` để chắc chắn `rb_push` và `rb_pop` không gọi tới `__atomic_load_4` hay hàm giả lập khóa."
        />
      </div>
    ),
  },
  {
    target: 'esp32s3',
    supported: true,
    hasWorkaround: false,
    board: 'Espressif ESP32-S3 (Dual-Core Xtensa LX7 SMP)',
    level: 'ESP-IDF v5.4 (C11 Atomics + Optional FreeRTOS Ringbuf)',
    sdk: 'esp-idf v5.4 (xtensa-esp32s3-elf-gcc)',
    en: 'Dual-core Xtensa LX7 is true hardware SMP: Core 0 ISR/task and Core 1 task execute simultaneously and can reorder memory accesses unless hardware `MEMW` barriers (emitted by C11 `<stdatomic.h>` release/acquire) separate payload stores from index publication.',
    vi: 'Xtensa LX7 hai nhân là kiến trúc đa xử lý đối xứng (SMP) thực thụ: tác vụ/ISR trên Core 0 và tác vụ trên Core 1 chạy song song cùng lúc và có thể đảo thứ tự bộ nhớ nếu thiếu rào cản phần cứng `MEMW` (được phát sinh bởi C11 `<stdatomic.h>` release/acquire) ngăn cách thao tác ghi dữ liệu với công bố chỉ số.',
    content: (
      <div>
        <BilingualText
          en={'Unlike single-core Cortex-M4 where disabling interrupts or a bare `asm volatile("":::"memory")` compiler barrier often hides missing hardware fences, ESP32-S3 runs two Xtensa LX7 cores simultaneously. A compiler-only barrier does NOT prevent Core 1 from reading stale `storage[]` bytes across store buffers or cache synchronization boundaries — you MUST use C11 `<stdatomic.h>` acquire/release (`atomic_load_explicit` / `atomic_store_explicit`), or use ESP-IDF FreeRTOS `xRingbufferCreateStatic` when you need blocking wait queues or multiple producers.'}
          vi="Khác với Cortex-M4 một nhân (nơi tắt ngắt hoặc chỉ rào cản trình biên dịch dễ che lấp lỗi thiếu rào cản phần cứng), ESP32-S3 chạy hai nhân Xtensa LX7 cùng một thời điểm. Rào cản chỉ ở mức trình biên dịch KHÔNG ngăn được Core 1 đọc phải byte cũ trong `storage[]` qua bộ đệm ghi hay đồng bộ cache — bạn BẮT BUỘC phải dùng C11 `<stdatomic.h>` acquire/release (`atomic_load_explicit` / `atomic_store_explicit`), hoặc dùng `xRingbufferCreateStatic` của ESP-IDF FreeRTOS khi cần hàng đợi chờ có chặn (blocking) hoặc nhiều producer."
        />

        <CodeWalkthrough
          titleEn="ESP32-S3 Notes: C11 SPSC in DRAM vs FreeRTOS Ringbuf"
          titleVi="Lưu ý ESP32-S3: SPSC C11 trong DRAM và FreeRTOS Ringbuf"
          language="c"
          toolchain="ESP-IDF v5.4 (xtensa-esp32s3-elf-gcc)"
          level="SMP RTOS + IRAM ISR"
          code={`// 1. Place SPSC state + storage in internal DRAM (NEVER in flash / PSRAM if ISR touches it!)
static DMA_ATTR uint8_t s_rx_buf[256];
static DRAM_ATTR rb_spsc_t s_rx_rb;

// 2. If your ISR runs with ESP_INTR_FLAG_IRAM (SPI flash cache disabled during OTA/NVS writes),
//    every function called inside the ISR (including rb_push) MUST carry IRAM_ATTR or be inline!
static inline IRAM_ATTR bool rb_push_isr(rb_spsc_t *rb, uint8_t byte) {
  return rb_push(rb, byte); // Ensure rb_push is static inline in header when called from IRAM ISR
}`}
          annotations={[
            {
              line: 2,
              en: 'Internal SRAM (`DRAM_ATTR` / `DMA_ATTR`) ensures ISR writes never hit external SPI PSRAM / flash cache misses.',
              vi: 'Đặt bộ đệm trong SRAM nội (`DRAM_ATTR` / `DMA_ATTR`) bảo đảm ISR không chạm vào PSRAM ngoài hay bị miss cache flash.',
            },
            {
              line: 7,
              en: 'Under `ESP_INTR_FLAG_IRAM`, flash cache is temporarily disabled during NVS/flash writes — calling non-inlined code sitting in flash crashes with Cache Disabled panic.',
              vi: 'Khi dùng cờ `ESP_INTR_FLAG_IRAM`, cache flash bị tạm tắt lúc ghi NVS/flash — gọi hàm nằm trong flash chưa inline sẽ gây crash Cache Disabled.',
            },
          ]}
        />

        <Callout
          type="info"
          titleEn="When to choose ESP-IDF `freertos/ringbuf.h` instead of bare SPSC"
          titleVi="Khi nào nên chọn `freertos/ringbuf.h` của ESP-IDF thay vì SPSC thuần"
          en="Use bare lock-free SPSC (`ring_buffer.h`) when an ultra-fast ISR streams raw bytes to one consumer without RTOS blocking overhead. Switch to `xRingbufferCreateStatic` (`freertos/ringbuf.h`) when multiple producer tasks contend for the queue or the consumer task should sleep (`xRingbufferReceive` with timeout) rather than polling."
          vi="Dùng SPSC không khóa thuần (`ring_buffer.h`) khi ngắt siêu nhanh đẩy luồng byte thô sang một consumer mà không muốn tốn chi phí của RTOS. Chuyển sang `xRingbufferCreateStatic` (`freertos/ringbuf.h`) khi có nhiều task cùng đẩy dữ liệu hoặc task nhận cần ngủ chờ (`xRingbufferReceive` kèm timeout) thay vì thăm dò liên tục."
        />
      </div>
    ),
  },
];

export default platforms;
