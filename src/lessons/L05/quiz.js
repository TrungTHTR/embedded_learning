/**
 * L05 Quiz — Pure JS Data (No JSX)
 * Lock-free single-producer/single-consumer (SPSC) ring buffer.
 * 7 prediction-style questions; 2 reuse L03 (bitmasks) and L04 (TDD).
 */

export const quiz = [
  {
    id: 'L05-Q1',
    type: 'mcq',
    promptEn:
      'What will happen if a ring buffer tracks occupancy with a shared `volatile size_t count` that the UART RX interrupt increments (`count++`) while `main()` decrements (`count--`) without disabling interrupts?',
    promptVi:
      'Điều gì sẽ xảy ra nếu ring buffer theo dõi số byte đang chứa bằng biến dùng chung `volatile size_t count`, trong đó ngắt UART RX tăng (`count++`) còn `main()` giảm (`count--`) mà không tắt ngắt?',
    codeSnippet:
      '// Main loop (consumer)\nif (rb->count > 0u) {\n  *out = rb->buf[rb->tail++ & mask];\n  rb->count--; // Read -> Modify -> Store\n}\n// UART RX ISR can preempt between Read and Store and run rb->count++',
    options: [
      {
        id: 'a',
        en: '`volatile` guarantees atomic increment and decrement, so `count` stays exact across ISRs.',
        vi: '`volatile` bảo đảm phép tăng và giảm là nguyên tử (atomic), nên `count` luôn chính xác qua ngắt ISR.',
        misconception: {
          misconceptionEn: '`volatile` makes `++` / `--` atomic.',
          misconceptionVi: '`volatile` làm phép `++` / `--` trở thành nguyên tử (atomic).',
          whyFailsEn:
            'In C11, `volatile` forces memory load/store instructions rather than keeping `count` in a CPU register, but `count--` still compiles to separate LDR, SUB, and STR instructions on Arm Cortex-M. An ISR firing between LDR and STR is followed by STR overwriting the ISR update.',
          whyFailsVi:
            'Trong C11, `volatile` buộc CPU phát sinh lệnh đọc/ghi bộ nhớ thay vì giữ `count` trong thanh ghi, nhưng `count--` vẫn biên dịch thành 3 lệnh LDR, SUB, STR tách rời trên Arm Cortex-M. Ngắt ISR chen vào giữa LDR và STR sẽ bị lệnh STR ghi đè mất phần tăng của ISR.',
        },
      },
      {
        id: 'b',
        en: 'Lost update: `main()` can overwrite the ISR `count++` increment, causing `count` to drift low and making `main()` miss queued bytes.',
        vi: 'Mất cập nhật (lost update): `main()` có thể ghi đè lên lần tăng `count++` của ISR, làm `count` bị hụt và khiến `main()` bỏ sót byte đang nằm trong bộ đệm.',
      },
      {
        id: 'c',
        en: 'The compiler rejects `count--` on a `volatile` field at compile time.',
        vi: 'Trình biên dịch báo lỗi biên dịch khi thấy `count--` trên biến `volatile`.',
        misconception: {
          misconceptionEn: 'Compound modifications on `volatile` variables are compile errors.',
          misconceptionVi: 'Phép sửa đổi kép trên biến `volatile` bị cấm lúc biên dịch.',
          whyFailsEn:
            '`count--` on `volatile` is legal C11 syntax (prior to C++20 deprecation of compound volatile ops). The hazard is a silent runtime read-modify-write race, not a syntax error.',
          whyFailsVi:
            '`count--` trên biến `volatile` là cú pháp C11 hợp lệ. Rủi ro là race condition đọc-sửa-ghi âm thầm khi chạy, không phải lỗi cú pháp.',
        },
      },
      {
        id: 'd',
        en: 'The buffer overflows silently because `count` becomes negative.',
        vi: 'Bộ đệm tràn âm thầm vì `count` trở thành số âm.',
        misconception: {
          misconceptionEn: '`size_t` can hold negative values after underflow.',
          misconceptionVi: '`size_t` có thể mang giá trị âm sau khi tràn dưới.',
          whyFailsEn:
            '`size_t` is unsigned, so it cannot turn negative; when `main()` loses an ISR increment, `count` stays `0` or undercounts, leaving unread bytes stranded or underflowing to `SIZE_MAX` if decremented at `0`.',
          whyFailsVi:
            '`size_t` là kiểu không dấu nên không thành số âm; khi `main()` làm mất lần tăng của ISR, `count` giữ `0` hoặc đếm thiếu, khiến byte chưa đọc bị kẹt lại hoặc quay vòng lên `SIZE_MAX` nếu trừ từ `0`.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Because `count--` is a non-atomic Read-Modify-Write sequence, ISR preemption between reading `count` and writing `count - 1` drops the ISR update completely. Free-running `write_idx` (producer-only write) and `read_idx` (consumer-only write) eliminate shared counters.',
    whyCorrectVi:
      'Vì `count--` là chuỗi Đọc-Sửa-Ghi không nguyên tử, ngắt ISR chen giữa lúc đọc `count` và ghi `count - 1` sẽ làm mất hoàn toàn lần tăng của ISR. Tách thành `write_idx` (chỉ producer ghi) và `read_idx` (chỉ consumer ghi) loại bỏ hoàn toàn biến đếm dùng chung.',
    sectionAnchor: 'part-3-why',
    sectionLabelEn: 'Part 3: Why It Matters',
    sectionLabelVi: 'Phần 3: Vì Sao Điều Này Quan Trọng',
  },
  {
    id: 'L05-Q2',
    type: 'numeric',
    promptEn:
      'What will `(uint32_t)(write_idx - read_idx)` evaluate to when `uint32_t read_idx = 0xFFFFFFFCu` and the producer pushes 7 bytes so `write_idx` wraps cleanly to `0x00000003u`? Enter the decimal byte count.',
    promptVi:
      'Biểu thức `(uint32_t)(write_idx - read_idx)` cho kết quả bao nhiêu khi `uint32_t read_idx = 0xFFFFFFFCu` và producer đẩy 7 byte khiến `write_idx` quay vòng về `0x00000003u`? Nhập số byte ở hệ thập phân.',
    placeholder: 'e.g. 7',
    acceptedAnswers: ['7', '7 bytes', '0x7', '0x07'],
    correctDisplay: {
      en: '7 bytes',
      vi: '7 byte',
    },
    whyCorrectEn:
      'Unsigned `uint32_t` subtraction in C11 is defined modulo 2^32 (ISO/IEC 9899:2011 §6.2.5/9). Stepping forward from `0xFFFFFFFC` seven times crosses `0xFFFFFFFF -> 0x00000000` and lands on `0x00000003`, so `(uint32_t)(0x00000003u - 0xFFFFFFFCu) == 7u` with zero special wraparound branch.',
    whyCorrectVi:
      'Phép trừ `uint32_t` không dấu trong C11 được định nghĩa theo modulo 2^32 (ISO/IEC 9899:2011 §6.2.5/9). Tiến từ `0xFFFFFFFC` 7 bước đi qua mốc `0xFFFFFFFF -> 0x00000000` đến `0x00000003`, nên `(uint32_t)(0x00000003u - 0xFFFFFFFCu) == 7u` mà không cần nhánh rẽ xử lý tràn đặc biệt.',
    fallbackMisconception: {
      misconceptionEn: 'Wraparound makes `write_idx < read_idx` break subtraction.',
      misconceptionVi: 'Khi quay vòng `write_idx < read_idx` thì phép trừ bị sai hoặc âm.',
      whyFailsEn:
        'Using signed `int32_t` subtraction or comparing `write_idx > read_idx` breaks at wraparound, whereas `uint32_t` modulo-2^32 subtraction `(uint32_t)(write_idx - read_idx)` remains exact as long as buffer capacity is <= 2^31.',
      whyFailsVi:
        'Dùng `int32_t` có dấu hoặc so sánh `write_idx > read_idx` mới bị hỏng khi quay vòng, còn phép trừ không dấu `(uint32_t)(write_idx - read_idx)` theo modulo 2^32 vẫn chính xác miễn sức chứa <= 2^31.',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Core Concept',
    sectionLabelVi: 'Phần 4: Khái Niệm Cốt Lõi',
  },
  {
    id: 'L05-Q3',
    type: 'mcq',
    promptEn:
      'What will happen if `rb_init(rb, buf, cap)` checks power-of-two with ONLY `(cap & (cap - 1u)) == 0u` (omitting `cap >= 2u`), and a caller passes `cap = 0` or `cap = 1`?',
    promptVi:
      'Điều gì sẽ xảy ra nếu `rb_init(rb, buf, cap)` kiểm tra lũy thừa của 2 chỉ bằng `(cap & (cap - 1u)) == 0u` (thiếu `cap >= 2u`), và hàm gọi truyền `cap = 0` hoặc `cap = 1`?',
    options: [
      {
        id: 'a',
        en: 'Both `cap = 0` and `cap = 1` pass the check: `cap = 0` sets `mask = 0xFFFFFFFFu` and causes an out-of-bounds write on the first push, while `cap = 1` gives `mask = 0` with edge constraints.',
        vi: 'Cả `cap = 0` và `cap = 1` đều lọt qua kiểm tra: `cap = 0` tạo `mask = 0xFFFFFFFFu` gây ghi tràn bộ nhớ ở lần push đầu tiên, còn `cap = 1` tạo `mask = 0` dễ gây bẫy biên.',
      },
      {
        id: 'b',
        en: '`0u - 1u` triggers signed overflow and traps inside hardware fault handler.',
        vi: '`0u - 1u` gây tràn số có dấu và kích hoạt lỗi phần cứng.',
        misconception: {
          misconceptionEn: '`0u - 1u` is undefined behavior or hardware-trapped.',
          misconceptionVi: '`0u - 1u` là hành vi không xác định hoặc bị phần cứng ngắt lỗi.',
          whyFailsEn:
            'Because `0u` is unsigned, `0u - 1u` silently wraps to `UINT32_MAX` (`0xFFFFFFFFu`), and `0u & 0xFFFFFFFFu == 0u`, so `cap = 0` silently passes the validation!',
          whyFailsVi:
            'Vì `0u` không dấu, `0u - 1u` âm thầm quay vòng thành `UINT32_MAX` (`0xFFFFFFFFu`), và `0u & 0xFFFFFFFFu == 0u`, nên `cap = 0` vượt qua điều kiện kiểm tra một cách âm thầm!',
        },
      },
      {
        id: 'c',
        en: '`rb_push()` safely rejects every push with `false` when `cap = 0` because `used == cap`.',
        vi: '`rb_push()` an toàn trả về `false` khi `cap = 0` vì `used == cap`.',
        misconception: {
          misconceptionEn: 'Validation failure only blocks pushes harmlessly.',
          misconceptionVi: 'Lỗi kiểm tra chỉ làm `rb_push()` từ chối một cách vô hại.',
          whyFailsEn:
            'While `(w - r) == 0u` catches `used == 0` when `cap = 0`, accepting an invalid `0`-byte buffer corrupts downstream invariants (like `rb_capacity()`, `mask = cap - 1u = UINT32_MAX`, and any `cap = 1` caller expecting >= 2 slots). Always guard `(cap >= 2u) && ((cap & (cap - 1u)) == 0u)`.',
          whyFailsVi:
            'Dù `(w - r) == 0u` có thể chặn lúc đẩy với `cap = 0`, việc chấp nhận bộ đệm `0` byte làm hỏng bất biến `mask = UINT32_MAX` và cho phép `cap = 1` lọt qua. Luôn chặn chặt bằng `(cap >= 2u) && ((cap & (cap - 1u)) == 0u)`.',
        },
      },
      {
        id: 'd',
        en: 'Bitwise AND automatically clamps indices to `0` regardless of `cap`.',
        vi: 'Phép AND bit tự động kẹp mọi chỉ số về `0` bất kể `cap`.',
        misconception: {
          misconceptionEn: '`idx & (cap - 1u)` always stays inside `buf` even for `cap = 0`.',
          misconceptionVi: '`idx & (cap - 1u)` luôn nằm trong `buf` kể cả khi `cap = 0`.',
          whyFailsEn:
            'When `cap = 0`, `cap - 1u` is `0xFFFFFFFFu`, so `idx & mask` returns `idx` unchanged instead of `0`.',
          whyFailsVi:
            'Khi `cap = 0`, `cap - 1u` bằng `0xFFFFFFFFu`, nên `idx & mask` giữ nguyên `idx` thay vì kẹp về `0`.',
        },
      },
    ],
    correctOptionId: 'a',
    whyCorrectEn:
      '`(0u & (0u - 1u)) == 0u` and `(1u & 0u) == 0u` both evaluate to true. Explicitly enforcing `(cap >= 2u) && ((cap & (cap - 1u)) == 0u)` rejects `0`, `1`, and every non-power-of-two capacity.',
    whyCorrectVi:
      'Cả `(0u & (0u - 1u)) == 0u` và `(1u & 0u) == 0u` đều trả về đúng. Bắt buộc thêm `(cap >= 2u) && ((cap & (cap - 1u)) == 0u)` sẽ loại hoàn toàn `0`, `1`, và mọi kích thước không phải lũy thừa của 2.',
    sectionAnchor: 'part-10-mistakes',
    sectionLabelEn: 'Part 10: Common Mistakes',
    sectionLabelVi: 'Phần 10: Các Lỗi Thường Gặp',
  },
  {
    id: 'L05-Q4',
    type: 'mcq',
    promptEn:
      'What will happen if a firmware author reuses this lock-free SPSC ring buffer verbatim with TWO concurrent producers (both `USART1_IRQHandler` and `USART2_IRQHandler` calling `rb_push()` on the same `rb`)?',
    promptVi:
      'Điều gì sẽ xảy ra nếu lập trình viên dùng nguyên xi ring buffer SPSC không khóa này cho HAI producer chạy đồng thời (cả `USART1_IRQHandler` lẫn `USART2_IRQHandler` cùng gọi `rb_push()` lên một `rb`)?',
    options: [
      {
        id: 'a',
        en: 'Data corruption / lost writes: if `USART2` preempts `USART1` inside `rb_push()`, both read the same `write_idx`, write the same slot, and overwrite each other.',
        vi: 'Hỏng dữ liệu / mất gói ghi: nếu `USART2` chen ngang `USART1` bên trong `rb_push()`, cả hai đọc cùng một `write_idx`, ghi đè lên cùng một ô nhớ và làm sai lệch chỉ số.',
      },
      {
        id: 'b',
        en: 'Hardware NVIC priority prevents any corruption automatically.',
        vi: 'Ưu tiên phần cứng NVIC tự động ngăn mọi hỏng dữ liệu.',
        misconception: {
          misconceptionEn: 'Any two interrupts cannot overlap on Cortex-M.',
          misconceptionVi: 'Hai ngắt không bao giờ chen nhau trên Cortex-M.',
          whyFailsEn:
            'If `USART2` has higher preemption priority than `USART1`, `USART2` interrupts `USART1` mid-`rb_push()`. Worse, even if both had the same priority on a dual-core MCU like ESP32-S3, Core 0 and Core 1 can run `rb_push()` in parallel.',
          whyFailsVi:
            'Nếu `USART2` có mức ưu tiên preempt cao hơn `USART1`, `USART2` sẽ ngắt giữa chừng hàm `rb_push()` của `USART1`. Trên MCU hai nhân như ESP32-S3, Core 0 và Core 1 còn có thể chạy `rb_push()` song song cùng lúc.',
        },
      },
      {
        id: 'c',
        en: '`atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)` turns SPSC into MPSC safely.',
        vi: '`atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)` tự động biến SPSC thành MPSC an toàn.',
        misconception: {
          misconceptionEn: '`atomic_store` protects a read-then-store slot claim across two writers.',
          misconceptionVi: '`atomic_store` bảo vệ được thao tác đọc-rồi-ghi slot giữa hai bên cùng ghi.',
          whyFailsEn:
            'An atomic load followed later by an atomic store is NOT an atomic compare-exchange (CAS). Two producers can load the same `w`, write different bytes to `storage[w & mask]`, and both store `w + 1u`.',
          whyFailsVi:
            'Một lệnh `atomic_load` rồi sau đó `atomic_store` KHÔNG phải là phép hoán đổi-so-sánh nguyên tử (CAS). Hai producer vẫn đọc cùng giá trị `w`, ghi đè lên cùng ô `storage[w & mask]`, rồi đều ghi `w + 1u`.',
        },
      },
      {
        id: 'd',
        en: 'The ring buffer drops one byte safely without altering the queue.',
        vi: 'Ring buffer tự động bỏ an toàn một byte mà không làm hỏng hàng đợi.',
        misconception: {
          misconceptionEn: 'A race only loses the second byte cleanly.',
          misconceptionVi: 'Tranh chấp chỉ làm rơi gọn byte thứ hai.',
          whyFailsEn:
            'Because two writers advance `write_idx` unpredictably (or overwrite an already-claimed slot while storing `w + 1` once), `read_idx` can also see a partially initialized slot or skip a slot.',
          whyFailsVi:
            'Vì hai bên cùng sửa `write_idx` có thể làm hụt bước tăng hoặc ghi đè ô đang ghi dở, consumer có thể đọc phải ô rác hoặc lệch nhịp toàn bộ hàng đợi.',
        },
      },
    ],
    correctOptionId: 'a',
    whyCorrectEn:
      'This lock-free algorithm depends strictly on the Single-Producer / Single-Consumer contract: only ONE context writes `write_idx` and writes `storage[w & mask]`. Multiple writers require MPSC atomics (CAS) or a critical section / separate per-UART SPSC queues.',
    whyCorrectVi:
      'Thuật toán không khóa này phụ thuộc tuyệt đối vào quy ước Một-Producer / Một-Consumer: chỉ DUY NHẤT một ngữ cảnh được ghi `write_idx` và `storage[w & mask]`. Nhiều bên ghi đòi hỏi thuật toán MPSC (CAS), vùng găng (critical section), hoặc tách riêng hai hàng đợi SPSC cho từng UART.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Core Concept',
    sectionLabelVi: 'Phần 4: Khái Niệm Cốt Lõi',
  },
  {
    id: 'L05-Q5',
    type: 'ordering',
    promptEn:
      'Order the 4 steps so a producer and consumer never observe stale payload bytes on either a single-core MCU with compiler reordering or a dual-core SMP MCU (like ESP32-S3):',
    promptVi:
      'Sắp xếp đúng 4 bước để producer và consumer không bao giờ đọc phải byte cũ (stale) dù trình biên dịch sắp xếp lại lệnh hay trên MCU hai nhân SMP (như ESP32-S3):',
    items: [
      {
        id: 'write_slot',
        en: 'Producer writes payload byte into `storage[w & mask]`.',
        vi: 'Producer ghi byte dữ liệu vào `storage[w & mask]`.',
      },
      {
        id: 'barrier_pub',
        en: 'Release semantics / compiler+hardware write barrier completes prior payload write before index update.',
        vi: 'Ngữ nghĩa Release / rào cản ghi của trình biên dịch và phần cứng bảo đảm lệnh ghi dữ liệu hoàn tất trước khi cập nhật chỉ số.',
      },
      {
        id: 'publish_write',
        en: 'Producer publishes `write_idx = w + 1u` (`memory_order_release`).',
        vi: 'Producer công bố `write_idx = w + 1u` (`memory_order_release`).',
      },
      {
        id: 'read_check_pub',
        en: 'Consumer loads `write_idx` with `memory_order_acquire`, verifies non-empty, then reads `storage[r & mask]`.',
        vi: 'Consumer đọc `write_idx` bằng `memory_order_acquire`, kiểm tra khác rỗng, rồi mới đọc `storage[r & mask]`.',
      },
    ],
    initialOrder: ['publish_write', 'read_check_pub', 'write_slot', 'barrier_pub'],
    correctOrder: ['write_slot', 'barrier_pub', 'publish_write', 'read_check_pub'],
    correctDisplay: {
      en: 'Write payload to `storage[w & mask]` -> Release fence/order -> Publish `write_idx = w + 1u` -> Consumer acquire-loads `write_idx` before reading `storage[r & mask]`',
      vi: 'Ghi dữ liệu vào `storage[w & mask]` -> Rào cản Release -> Công bố `write_idx = w + 1u` -> Consumer acquire-load `write_idx` trước khi đọc `storage[r & mask]`',
    },
    whyCorrectEn:
      'Publishing `write_idx` before writing `storage[w & mask]` creates a window where the consumer sees `write_idx != read_idx` and reads uninitialized or stale memory from that slot. Release-before-acquire pairs establish a C11 happens-before edge from the slot write to the slot read.',
    whyCorrectVi:
      'Công bố `write_idx` trước khi ghi `storage[w & mask]` tạo ra khe hở khiến consumer thấy `write_idx != read_idx` và đọc nhầm dữ liệu cũ trong ô nhớ. Cặp release trước - acquire sau tạo quan hệ happens-before chuẩn C11 từ lúc ghi ô đến lúc đọc ô.',
    fallbackMisconception: {
      misconceptionEn: 'Updating `write_idx` first reserves the slot cleanly.',
      misconceptionVi: 'Cập nhật `write_idx` trước để giữ chỗ rồi mới ghi dữ liệu vào mảng.',
      whyFailsEn:
        'Incrementing `write_idx` announces to the consumer that the slot is ready to read. Once visible, the consumer can read `storage[w & mask]` immediately—before the producer stores the payload.',
      whyFailsVi:
        'Tăng `write_idx` là tín hiệu báo cho consumer biết ô đã sẵn sàng để đọc. Ngay khi thấy chỉ số mới, consumer sẽ đọc `storage[w & mask]` ngay trước khi producer kịp ghi dữ liệu.',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Core Concept',
    sectionLabelVi: 'Phần 4: Khái Niệm Cốt Lõi',
  },
  {
    id: 'L05-Q6',
    type: 'short',
    reusesLessonId: 'L03',
    promptEn:
      '(Reuses L03 bitmasks) In a ring buffer with power-of-two capacity `cap = 64` (so `mask = cap - 1u = 63u`), what single bitwise C expression replaces the slow `% cap` division inside an ISR?',
    promptVi:
      '(Tái sử dụng phép toán bit của L03) Trong ring buffer có sức chứa là lũy thừa của 2 `cap = 64` (nên `mask = cap - 1u = 63u`), biểu thức C thao tác bit đơn lẻ nào thay thế cho phép chia `% cap` chậm chạp bên trong ngắt ISR?',
    placeholder: 'e.g. idx & (cap - 1u)',
    acceptedAnswers: [
      'idx & (cap - 1u)',
      'idx & (cap - 1)',
      'idx & mask',
      'idx & 63',
      'idx & 63u',
      'idx & 0x3f',
      'idx & 0x3fu',
      'idx & 0x3F',
      'idx & 0x3Fu',
      'w & mask',
      'r & mask',
    ],
    correctDisplay: {
      en: '`idx & (cap - 1u)` (or `idx & mask`, which for `cap = 64` is `idx & 63u` / `idx & 0x3Fu`)',
      vi: '`idx & (cap - 1u)` (hoặc `idx & mask`, với `cap = 64` là `idx & 63u` / `idx & 0x3Fu`)',
    },
    whyCorrectEn:
      'From L03, `cap = 64 = 0b0100_0000`, so `cap - 1u = 63 = 0b0011_1111` keeps the lower 6 bits (`0..63`) in one single-cycle `AND` instruction instead of an integer divide.',
    whyCorrectVi:
      'Từ L03, `cap = 64 = 0b0100_0000` nên `cap - 1u = 63 = 0b0011_1111` giữ lại 6 bit thấp (`0..63`) chỉ bằng một lệnh `AND` 1 chu kỳ xung nhịp thay cho phép chia nguyên.',
    fallbackMisconception: {
      misconceptionEn: 'Bitwise OR `|`, shift `>>`, or modulo `%` is needed to wrap indices.',
      misconceptionVi: 'Cần dùng phép OR `|`, dịch bit `>>`, hoặc chia dư `%` để quay vòng chỉ số.',
      whyFailsEn:
        'Only bitwise AND with `(cap - 1u)` zeros all bits above bit 5 (`log2(64) - 1`), mapping every unsigned integer `idx` cleanly into `0..63`.',
      whyFailsVi:
        'Chỉ có phép AND bit với `(cap - 1u)` mới xóa sạch các bit từ bit 6 trở lên, ánh xạ mọi số nguyên không dấu `idx` vào khoảng `0..63`.',
    },
    sectionAnchor: 'part-2-builds-on',
    sectionLabelEn: 'Part 2: What This Lesson Builds On',
    sectionLabelVi: 'Phần 2: Bài Này Xây Dựng Trên Kiến Thức Nào',
  },
  {
    id: 'L05-Q7',
    type: 'mcq',
    reusesLessonId: 'L04',
    promptEn:
      '(Reuses L04 TDD) You want a fast host unit test verifying that `rb_push()`, `rb_pop()`, and `rb_used()` stay exact when `uint32_t write_idx` and `read_idx` cross `UINT32_MAX -> 0`. What will happen if you seed `write_idx = read_idx = UINT32_MAX - 2u` in a test fixture instead of pushing 4.29 billion bytes?',
    promptVi:
      '(Tái sử dụng TDD của L04) Bạn muốn viết unit test chạy nhanh trên host để kiểm chứng `rb_push()`, `rb_pop()`, và `rb_used()` luôn đúng khi `uint32_t write_idx` và `read_idx` vượt mốc `UINT32_MAX -> 0`. Điều gì xảy ra nếu test khởi tạo `write_idx = read_idx = UINT32_MAX - 2u` thay vì đẩy 4,29 tỷ byte?',
    options: [
      {
        id: 'a',
        en: 'The test hits the `UINT32_MAX -> 0` wraparound boundary in microseconds under ASan/UBSan and runs deterministically in CI on every commit.',
        vi: 'Bài test chạm đúng biên quay vòng `UINT32_MAX -> 0` chỉ trong vài micro-giây dưới ASan/UBSan và chạy tất định trong CI ở mọi commit.',
      },
      {
        id: 'b',
        en: 'Seeding indices near `UINT32_MAX` invalidates the test because real UART bytes always start at `0`.',
        vi: 'Gán chỉ số gần `UINT32_MAX` làm bài test vô nghĩa vì UART ngoài đời luôn bắt đầu từ `0`.',
        misconception: {
          misconceptionEn: 'Unit tests must start from `0` and run sequentially for days.',
          misconceptionVi: 'Unit test phải bắt đầu từ `0` và chạy tuần tự nhiều ngày.',
          whyFailsEn:
            'White-box / boundary-seeded host tests (from L04) verify the exact state transition across `UINT32_MAX` in microseconds without changing hardware timing or waiting 100+ hours at 115200 bps.',
          whyFailsVi:
            'Bài test rẽ thẳng vào giá trị biên (từ L04) kiểm chứng chính xác bước chuyển trạng thái qua `UINT32_MAX` trong vài micro-giây thay vì chờ hơn 100 giờ ở tốc độ 115200 bps.',
        },
      },
      {
        id: 'c',
        en: 'UBSan flags `UINT32_MAX - 2u` incrementing past `UINT32_MAX` as signed overflow error.',
        vi: 'UBSan báo lỗi tràn số có dấu khi tăng quá `UINT32_MAX`.',
        misconception: {
          misconceptionEn: 'Unsigned wraparound is undefined behavior in C11.',
          misconceptionVi: 'Quay vòng số nguyên không dấu là hành vi không xác định (UB) trong C11.',
          whyFailsEn:
            'Unsigned integer overflow is strictly well-defined modulo 2^32 in C11 (`-fsanitize=undefined` does NOT flag it unless `-fsanitize=unsigned-integer-overflow` is explicitly enabled as an informational check).',
          whyFailsVi:
            'Tràn số nguyên không dấu được định nghĩa chuẩn theo modulo 2^32 trong C11 (`-fsanitize=undefined` không coi là lỗi trừ khi bật cờ thông tin riêng `-fsanitize=unsigned-integer-overflow`).',
        },
      },
      {
        id: 'd',
        en: 'The ring buffer loses sync with `storage[idx & mask]` unless `cap` divides `UINT32_MAX` evenly.',
        vi: 'Ring buffer bị lệch vị trí `storage[idx & mask]` trừ khi `cap` chia hết `UINT32_MAX`.',
        misconception: {
          misconceptionEn: 'Wraparound across `2^32` shifts `(idx & mask)` off by 1.',
          misconceptionVi: 'Vượt mốc `2^32` làm `(idx & mask)` bị lệch đi 1 ô.',
          whyFailsEn:
            'For any power-of-two `cap = 2^k` (`k <= 31`), `2^32` is an exact multiple of `2^k`! Thus `0xFFFFFFFFu & mask == mask` and the very next value `0u & mask == 0`, preserving slot continuity without any gap.',
          whyFailsVi:
            'Với mọi lũy thừa của 2 `cap = 2^k` (`k <= 31`), `2^32` luôn chia hết cho `2^k`! Vì vậy `0xFFFFFFFFu & mask == mask` và ngay sau đó `0u & mask == 0`, nối tiếp ô nhớ hoàn hảo không hề bị nhảy cóc.',
        },
      },
    ],
    correctOptionId: 'a',
    whyCorrectEn:
      'Since `2^32` is divisible by every power-of-two `cap`, seeding `UINT32_MAX - 2u` puts the queue right before the 32-bit rollover in microseconds, exercising exact wrap behavior under Clang ASan/UBSan in L04 TDD style.',
    whyCorrectVi:
      'Vì `2^32` chia hết cho mọi lũy thừa của 2 `cap`, khởi tạo tại `UINT32_MAX - 2u` đưa hàng đợi đến sát mốc tràn 32-bit chỉ trong vài micro-giây, kiểm thử chính xác hành vi quay vòng dưới Clang ASan/UBSan theo chuẩn TDD L04.',
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: Worked Examples',
    sectionLabelVi: 'Phần 6: Ví Dụ Minh Họa Hoàn Chỉnh',
  },
];

export default quiz;
