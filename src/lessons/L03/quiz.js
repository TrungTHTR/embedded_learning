export const quiz = [
  {
    id: 'L03-Q1',
    type: 'mcq',
    promptEn:
      'What will happen if C11 code executes `int32_t limit = -1; uint32_t count = 5U; bool ok = (count < limit);` compiled without `-Wsign-conversion`?',
    promptVi:
      'Điều gì sẽ xảy ra nếu mã C11 thực thi `int32_t limit = -1; uint32_t count = 5U; bool ok = (count < limit);` khi biên dịch mà KHÔNG bật `-Wsign-conversion`?',
    options: [
      {
        id: 'a',
        en: '`ok` evaluates to `false` because `5` is greater than `-1`, matching normal arithmetic.',
        vi: '`ok` mang giá trị `false` vì `5` lớn hơn `-1` theo toán học thông thường.',
        misconception: {
          misconceptionEn: 'Assuming C compares mixed signed and unsigned integers using mathematical values.',
          misconceptionVi: 'Tưởng rằng C so sánh hai số nguyên trộn có dấu và không dấu theo giá trị toán học.',
          whyFailsEn:
            'Under ISO C11 usual arithmetic conversions (`6.3.1.8`), when `int32_t` and `uint32_t` have equal rank, the signed operand (`-1`) is silently converted to `uint32_t` (`0xFFFFFFFFU = 4294967295U`), so `5U < 4294967295U` evaluates to `true`!',
          whyFailsVi:
            'Theo quy tắc chuyển đổi số học thông thường trong ISO C11 (`6.3.1.8`), khi `int32_t` và `uint32_t` cùng bậc, toán hạng có dấu (`-1`) bị âm thầm đổi sang `uint32_t` (`0xFFFFFFFFU = 4294967295U`), khiến `5U < 4294967295U` cho kết quả `true`!',
        },
      },
      {
        id: 'b',
        en: '`limit` (`-1`) is silently converted to `uint32_t` (`4294967295U`), so `ok` evaluates to `true` (`5U < 4294967295U`) — a classic sign-conversion bug.',
        vi: '`limit` (`-1`) bị âm thầm đổi thành `uint32_t` (`4294967295U`), khiến `ok` thành `true` (`5U < 4294967295U`) — một lỗi lệch dấu kinh điển.',
      },
      {
        id: 'c',
        en: 'The C11 standard forbids comparing `int32_t` with `uint32_t`, so compilation always fails even without extra flags.',
        vi: 'Chuẩn C11 cấm so sánh `int32_t` với `uint32_t`, nên trình biên dịch luôn báo lỗi dừng biên dịch ngay cả khi không bật cờ bổ sung.',
        misconception: {
          misconceptionEn: 'Thinking mixed signed/unsigned comparison is a compile error by default in C11.',
          misconceptionVi: 'Nghĩ rằng so sánh trộn có dấu/không dấu mặc định là lỗi biên dịch trong C11.',
          whyFailsEn:
            'ISO C11 allows mixed signed/unsigned comparisons silently. You need `-Wsign-conversion` (plus `-Wall -Wextra -Werror`) to turn that silent hazard into a build-time error.',
          whyFailsVi:
            'Chuẩn ISO C11 cho phép so sánh trộn có dấu/không dấu một cách âm thầm. Bạn cần `-Wsign-conversion` (cùng `-Wall -Wextra -Werror`) mới biến bẫy này thành lỗi lúc biên dịch.',
        },
      },
      {
        id: 'd',
        en: 'Both operands convert to `int64_t` automatically so negative values are preserved.',
        vi: 'Cả hai toán hạng tự động mở rộng lên `int64_t` nên giá trị âm được bảo toàn.',
        misconception: {
          misconceptionEn: 'Assuming C promotes 32-bit mixed operands to 64-bit signed integers.',
          misconceptionVi: 'Cho rằng C tự nâng hai toán hạng 32-bit khác dấu lên số nguyên có dấu 64-bit.',
          whyFailsEn:
            'C does NOT widen 32-bit `int32_t`/`uint32_t` to 64-bit; it converts the signed operand to the unsigned type of the same rank.',
          whyFailsVi:
            'C KHÔNG tự mở rộng `int32_t`/`uint32_t` 32-bit lên 64-bit; nó ép toán hạng có dấu sang kiểu không dấu cùng bậc.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'In C11, comparing `int32_t` and `uint32_t` converts `-1` to `UINT32_MAX` (`4294967295U`), flipping the comparison result. Enabling `-Wsign-conversion -Werror` forces explicit bounds checks and matching signedness.',
    whyCorrectVi:
      'Trong C11, so sánh `int32_t` với `uint32_t` làm `-1` biến thành `UINT32_MAX` (`4294967295U`), đảo ngược kết quả so sánh. Bật `-Wsign-conversion -Werror` ép bạn kiểm tra biên và đồng nhất dấu tường minh.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Compiler Hygiene & Integer Conversions',
    sectionLabelVi: 'Phần 4: Kỷ luật Biên dịch & Chuyển đổi Số nguyên',
  },
  {
    id: 'L03-Q2',
    type: 'mcq',
    reusesLessonId: 'L02',
    promptEn:
      'Reusing L02: On STM32F446RE (`arm-none-eabi-gcc 15.2` with `-mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard`), what will happen if an ISR or fast loop runs `float volts = (float)adc * 3.3f / 4095.0;` (notice `4095.0` has NO `f` suffix)?',
    promptVi:
      'Dùng lại bài L02: Trên STM32F446RE (`arm-none-eabi-gcc 15.2` với `-mcpu=cortex-m4 -mfpu=fpv4-sp-d16 -mfloat-abi=hard`), điều gì sẽ xảy ra nếu một ISR hoặc vòng lặp nhanh chạy dòng `float volts = (float)adc * 3.3f / 4095.0;` (lưu ý `4095.0` KHÔNG có hậu tố `f`)?',
    options: [
      {
        id: 'a',
        en: 'The single-precision Cortex-M4F FPU executes the division natively in hardware because the left side `volts` is declared `float`.',
        vi: 'Khối FPU đơn chính xác trên Cortex-M4F thực thi phép chia bằng phần cứng vì biến `volts` bên trái khai báo là `float`.',
        misconception: {
          misconceptionEn: 'Believing the left-hand target variable type prevents intermediate `double` promotion on the right-hand side.',
          misconceptionVi: 'Tưởng rằng kiểu `float` của biến vế trái sẽ ngăn phép tính vế phải bị nâng lên `double`.',
          whyFailsEn:
            'In C11, `4095.0` without an `f` suffix has type `double`. Therefore `(float)adc * 3.3f` is promoted to 64-bit `double`, divided using slow software floating-point helpers (`__aeabi_ddiv`) on Cortex-M4F (which has single-precision hardware only), and then truncated back to `float`.',
          whyFailsVi:
            'Trong C11, hằng `4095.0` thiếu hậu tố `f` mang kiểu `double`. Do đó tích `(float)adc * 3.3f` bị ép lên `double` 64-bit, chia bằng hàm phần mềm chậm (`__aeabi_ddiv`) trên Cortex-M4F (vốn chỉ có phần cứng đơn chính xác), rồi mới ép ngược về `float`.',
        },
      },
      {
        id: 'b',
        en: 'Because `4095.0` is `double`, the expression promotes to 64-bit `double`, pulls in software double-precision math routines (`__aeabi_ddiv`) on Cortex-M4F, inflating Flash usage and execution cycles.',
        vi: 'Do `4095.0` là kiểu `double`, biểu thức bị nâng lên `double` 64-bit, kéo theo hàm toán học `double` bằng phần mềm (`__aeabi_ddiv`) trên Cortex-M4F, làm tăng dung lượng Flash và số chu kỳ thực thi.',
      },
      {
        id: 'c',
        en: '`arm-none-eabi-gcc` automatically converts `4095.0` to `float` whenever `-mfpu=fpv4-sp-d16` is set.',
        vi: '`arm-none-eabi-gcc` tự động đổi `4095.0` thành `float` mỗi khi bật cờ `-mfpu=fpv4-sp-d16`.',
        misconception: {
          misconceptionEn: 'Assuming FPU hardware flags change C11 literal type rules without `-fsingle-precision-constant`.',
          misconceptionVi: 'Nghĩ rằng cờ chọn FPU tự đổi quy tắc kiểu hằng số C11 mà không cần hậu tố `f`.',
          whyFailsEn:
            'C11 specifies unsuffixed floating constants are `double`. Using `4095.0f` (or scaled integer `mV` arithmetic) plus `-Wdouble-promotion -Werror` prevents silent software `double` emulation.',
          whyFailsVi:
            'Chuẩn C11 quy định hằng số thực không hậu tố là `double`. Cần viết `4095.0f` (hoặc dùng số nguyên tỉ lệ `mV`) kèm `-Wdouble-promotion -Werror` để chặn mô phỏng `double` phần mềm âm thầm.',
        },
      },
      {
        id: 'd',
        en: 'The Cortex-M4F triggers a HardFault whenever any `double` operation executes.',
        vi: 'Cortex-M4F phát sinh HardFault mỗi khi có bất kỳ phép tính `double` nào chạy.',
        misconception: {
          misconceptionEn: 'Thinking `double` crashes immediately rather than linking slow software emulation.',
          misconceptionVi: 'Tưởng rằng dùng `double` gây HardFault ngay lập tức thay vì âm thầm chạy giả lập phần mềm chậm chạp.',
          whyFailsEn:
            'The compiler emits valid Arm integer instructions (`__aeabi_d*` soft-float library calls), so it runs without faulting—at roughly an order of magnitude higher latency and extra Flash size.',
          whyFailsVi:
            'Trình biên dịch sinh mã lệnh hợp lệ gọi thư viện `__aeabi_d*` bằng phần mềm nên không gây HardFault — nhưng tốn nhiều chu kỳ CPU và dung lượng Flash hơn hẳn.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Cortex-M4F (`FPv4-SP-D16`) accelerates 32-bit `float` in hardware, not 64-bit `double`. One unsuffixed literal (`4095.0`) promotes the calculation to `double` software emulation (`-Wdouble-promotion` catches it at compile time).',
    whyCorrectVi:
      'Cortex-M4F (`FPv4-SP-D16`) chỉ tăng tốc phần cứng cho `float` 32-bit, không có `double` 64-bit. Chỉ một hằng thiếu hậu tố (`4095.0`) đã kéo cả phép tính sang giả lập phần mềm `double` (cờ `-Wdouble-promotion` bắt được ngay lúc biên dịch).',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Fixed-Width Types & FPU Discipline',
    sectionLabelVi: 'Phần 4: Kiểu độ rộng cố định & Kỷ luật FPU',
  },
  {
    id: 'L03-Q3',
    type: 'mcq',
    promptEn:
      'What will happen if `static volatile uint32_t pending_packets = 0;` is incremented in an ISR (`pending_packets++;`) while `main()` concurrently runs `pending_packets--;` without disabling interrupts or using C11 `<stdatomic.h>`?',
    promptVi:
      'Điều gì sẽ xảy ra nếu biến `static volatile uint32_t pending_packets = 0;` được tăng trong ISR (`pending_packets++;`) trong khi `main()` đồng thời chạy `pending_packets--;` mà không khóa ngắt hay dùng `<stdatomic.h>` của C11?',
    options: [
      {
        id: 'a',
        en: 'Updates are guaranteed safe because `volatile` forces the CPU to execute `++` and `--` as a single indivisible hardware instruction.',
        vi: 'Mọi phép cập nhật đều an toàn vì `volatile` ép CPU thực thi `++` và `--` như một lệnh phần cứng đơn lẻ không thể chia cắt.',
        misconception: {
          misconceptionEn: 'Confusing `volatile` (compiler visibility/no-caching) with hardware atomicity.',
          misconceptionVi: 'Nhầm lẫn `volatile` (bắt buộc đọc/ghi lại từ bộ nhớ, không giữ trong thanh ghi) với tính nguyên tử (atomicity).',
          whyFailsEn:
            'On Arm Cortex-M, `pending_packets--` compiles to a 3-step Load-Modify-Store sequence (`LDR`, `SUB`, `STR`). If the ISR preempts `main()` between `LDR` and `STR`, the ISR increment is overwritten and lost permanently when `main()` stores its stale value.',
          whyFailsVi:
            'Trên Arm Cortex-M, `pending_packets--` biên dịch thành chuỗi 3 bước Đọc-Sửa-Ghi (`LDR`, `SUB`, `STR`). Nếu ISR chen ngang `main()` giữa `LDR` và `STR`, lần tăng của ISR sẽ bị `main()` ghi đè bằng giá trị cũ và mất vĩnh viễn.',
        },
      },
      {
        id: 'b',
        en: 'A lost-update race condition occurs if the ISR preempts `main()` between `LDR` and `STR`, because `volatile` guarantees memory visibility rather than read-modify-write atomicity.',
        vi: 'Xảy ra xung đột mất cập nhật (lost-update) nếu ISR chen ngang `main()` giữa bước `LDR` và `STR`, vì `volatile` bảo đảm khả năng thấy bộ nhớ mới chứ không bảo đảm tính nguyên tử cho phép đọc-sửa-ghi.',
      },
      {
        id: 'c',
        en: 'The C11 compiler refuses to compile `pending_packets++` on a `volatile` variable.',
        vi: 'Trình biên dịch C11 từ chối biên dịch `pending_packets++` trên biến `volatile`.',
        misconception: {
          misconceptionEn: 'Assuming the compiler rejects non-atomic `volatile` read-modify-write code.',
          misconceptionVi: 'Tưởng rằng trình biên dịch tự chặn phép đọc-sửa-ghi trên biến `volatile`.',
          whyFailsEn:
            'Standard C11 compiles `volatile` increments cleanly with zero warnings (C++20 deprecated `volatile++`, not C11). You must use a critical section, SPSC lock-free index design (`L05`), or atomic primitives.',
          whyFailsVi:
            'C11 vẫn biên dịch `volatile++` bình thường không cảnh báo. Bạn phải tự bảo vệ bằng vùng găng (critical section), hàng đợi SPSC tách chỉ số đọc/ghi (`L05`) hoặc phép nguyên tử.',
        },
      },
      {
        id: 'd',
        en: 'AddressSanitizer immediately traps the race condition at compile time.',
        vi: 'AddressSanitizer lập tức bắt lỗi xung đột ngắt ngay lúc biên dịch.',
        misconception: {
          misconceptionEn: 'Mixing up compile-time checks, ASan memory-bounds checking, and hardware ISR races.',
          misconceptionVi: 'Nhầm lẫn giữa kiểm tra biên dịch, kiểm tra biên bộ nhớ ASan và lỗi tranh chấp ISR trên phần cứng.',
          whyFailsEn:
            'ASan checks spatial/temporal memory bounds at runtime on Host; it does not statically prove bare-metal ISR preemption safety.',
          whyFailsVi:
            'ASan chỉ kiểm tra biên và vòng đời bộ nhớ lúc chạy trên Host; nó không chứng minh tĩnh được an toàn ngắt phần cứng.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      '`volatile` prevents the compiler from caching `pending_packets` in a CPU register, yet `LDR -> SUB -> STR` remains interruptible. One ISR firing mid-sequence causes a silent lost count.',
    whyCorrectVi:
      '`volatile` ngăn trình biên dịch giữ `pending_packets` trong thanh ghi CPU, nhưng chuỗi `LDR -> SUB -> STR` vẫn có thể bị ngắt giữa chừng. Nếu ISR chen vào giữa là mất một lần đếm.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: ISR & volatile Discipline',
    sectionLabelVi: 'Phần 4: Kỷ luật ISR & volatile',
  },
  {
    id: 'L03-Q4',
    type: 'mcq',
    reusesLessonId: 'L01',
    promptEn:
      'Reusing L01: What will happen if you cast a received byte buffer `uint8_t rx[12]` starting at odd offset `&rx[1]` to a struct pointer `const pkt_t *p = (const pkt_t *)&rx[1]; uint32_t seq = p->seq;` and test it on Host Clang with `-fsanitize=undefined` (`L01`)?',
    promptVi:
      'Dùng lại bài L01: Điều gì sẽ xảy ra nếu bạn ép kiểu bộ đệm byte `uint8_t rx[12]` tại vị trí lẻ `&rx[1]` sang con trỏ struct `const pkt_t *p = (const pkt_t *)&rx[1]; uint32_t seq = p->seq;` rồi chạy thử trên Host Clang có `-fsanitize=undefined` (`L01`)?',
    options: [
      {
        id: 'a',
        en: 'UBSan traps a runtime error (`misaligned address ... for type const pkt_t`, and potentially strict-aliasing / unaligned access issues), proving why wire bytes must be parsed byte-by-byte instead of raw struct casts.',
        vi: 'UBSan bẫy lỗi ngay lúc chạy (`misaligned address ... for type const pkt_t`, cùng rủi ro sai căn chỉnh / strict aliasing), chứng minh vì sao gói tin phải giải mã từng byte thay vì ép kiểu con trỏ struct trần.',
      },
      {
        id: 'b',
        en: 'UBSan stays silent because `uint8_t` arrays are automatically 4-byte aligned at every odd index.',
        vi: 'UBSan im lặng vì mọi chỉ số lẻ trong mảng `uint8_t` đều tự động căn lề 4 byte.',
        misconception: {
          misconceptionEn: 'Assuming `&rx[1]` inherits the 4-byte alignment of `uint32_t`.',
          misconceptionVi: 'Nghĩ rằng địa chỉ `&rx[1]` giữ được độ căn lề 4 byte của `uint32_t`.',
          whyFailsEn:
            'If `rx` is 4-byte aligned, `&rx[1]` has address `...1` or `...5`, which is NOT divisible by 4. Dereferencing a `uint32_t` member through a misaligned `pkt_t *` is Undefined Behavior in C11 (`6.3.2.3p7`).',
          whyFailsVi:
            'Nếu `rx` căn lề 4 byte thì `&rx[1]` có địa chỉ tận cùng `...1` hoặc `...5`, không chia hết cho 4. Đọc trường `uint32_t` qua con trỏ `pkt_t *` lệch căn chỉnh là Undefined Behavior trong C11 (`6.3.2.3p7`).',
        },
      },
      {
        id: 'c',
        en: 'Clang inserts byte-by-byte deserialization automatically whenever you write `(const pkt_t *)`.',
        vi: 'Clang tự động sinh mã giải mã từng byte mỗi khi bạn viết phép ép kiểu `(const pkt_t *)`.',
        misconception: {
          misconceptionEn: 'Expecting a raw C pointer cast to rewrite misaligned or padded memory safely.',
          misconceptionVi: 'Kỳ vọng phép ép kiểu con trỏ C trần tự xử lý căn chỉnh và byte đệm an toàn.',
          whyFailsEn:
            'A pointer cast only reinterprets the address without copying bytes or fixing padding/endianness; you must reconstruct multi-byte integers explicitly with byte shifts or `memcpy`.',
          whyFailsVi:
            'Ép kiểu con trỏ chỉ đổi góc nhìn địa chỉ chứ không sao chép từng byte hay xử lý padding/endianness; bạn phải ghép số nguyên nhiều byte tường minh bằng dịch bit hoặc `memcpy`.',
        },
      },
      {
        id: 'd',
        en: 'It works identically across x86_64 PC, STM32F446RE, and ESP32-S3 with zero padding differences.',
        vi: 'Nó chạy giống hệt nhau trên PC x86_64, STM32F446RE và ESP32-S3 mà không khác nhau về byte đệm.',
        misconception: {
          misconceptionEn: 'Ignoring struct padding, endianness, and strict aliasing across architectures.',
          misconceptionVi: 'Bỏ qua byte đệm struct (padding), thứ tự byte (endianness) và strict aliasing giữa các kiến trúc.',
          whyFailsEn:
            'Padding, alignment faults (especially Arm `LDRD`/unaligned traps), and byte order vary across targets; explicit byte-by-byte serialization is portable everywhere.',
          whyFailsVi:
            'Byte đệm, lỗi căn chỉnh (đặc biệt trên Arm với lệnh `LDRD`) và thứ tự byte thay đổi theo kiến trúc; giải mã từng byte mới chạy đúng trên mọi nền tảng.',
        },
      },
    ],
    correctOptionId: 'a',
    whyCorrectEn:
      'Casting `&rx[1]` to a struct containing `uint32_t` creates a misaligned pointer, which C11 forbids as Undefined Behavior and Host UBSan (`L01`) catches immediately. Byte-by-byte shifts avoid alignment, padding, aliasing, and endianness bugs altogether.',
    whyCorrectVi:
      'Ép `&rx[1]` sang struct chứa `uint32_t` tạo ra con trỏ lệch căn chỉnh — là Undefined Behavior trong C11 và bị UBSan trên Host (`L01`) bắt ngay. Dịch bit từng byte loại bỏ hoàn toàn lỗi căn chỉnh, padding, aliasing và endianness.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Byte-by-Byte Serialization vs Struct Casts',
    sectionLabelVi: 'Phần 4: Tuần tự hóa từng byte so với Ép kiểu Struct',
  },
  {
    id: 'L03-Q5',
    type: 'numeric',
    promptEn:
      'What will happen if you serialize a canonical telemetry wire frame (`1`-byte sync `0xAA`, `1`-byte message ID, `4`-byte `uint32_t` sequence number, `2`-byte `int16_t` temperature, and `2`-byte CRC16) byte-by-byte onto the wire with zero struct padding — how many total bytes will be transmitted?',
    promptVi:
      'Điều gì sẽ xảy ra nếu bạn tuần tự hóa một khung tin đo lường chuẩn (`1` byte đồng bộ `0xAA`, `1` byte mã bản tin, `4` byte số thứ tự `uint32_t`, `2` byte nhiệt độ `int16_t` và `2` byte CRC16) từng byte lên đường truyền mà không có byte đệm struct — tổng cộng có bao nhiêu byte sẽ được truyền đi?',
    placeholder: 'Enter total wire bytes (e.g. 10)',
    acceptedAnswers: ['10', '10bytes', '10b'],
    correctDisplay: {
      en: '10 bytes (1 + 1 + 4 + 2 + 2)',
      vi: '10 byte (1 + 1 + 4 + 2 + 2)',
    },
    whyCorrectEn:
      'Byte-by-byte serialization writes strictly the field widths back-to-back with zero alignment padding: `1 + 1 + 4 + 2 + 2 = 10` bytes (whereas an unpacked C struct with those fields in RAM typically pads to `12` bytes).',
    whyCorrectVi:
      'Tuần tự hóa từng byte ghi khít các trường nối tiếp nhau không chèn byte đệm căn chỉnh: `1 + 1 + 4 + 2 + 2 = 10` byte (trong khi một struct C không nén trên RAM thường bị đệm lên `12` byte).',
    fallbackMisconception: {
      misconceptionEn: 'Counting RAM struct alignment padding (`12` bytes) or omitting the 2-byte CRC16 (`8` bytes).',
      misconceptionVi: 'Cộng nhầm byte đệm căn chỉnh của struct trong RAM (`12` byte) hoặc quên 2 byte CRC16 (`8` byte).',
      whyFailsEn:
        'Wire protocols pack exact payload bytes (`1 + 1 + 4 + 2 + 2 = 10`) independently of CPU struct padding rules.',
      whyFailsVi:
        'Giao thức đường truyền đóng gói đúng số byte trường dữ liệu (`1 + 1 + 4 + 2 + 2 = 10`), độc lập với quy tắc đệm căn chỉnh struct của CPU.',
    },
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: Telemetry Frame Serializer Example',
    sectionLabelVi: 'Phần 6: Ví dụ Bộ đóng gói Khung tin Đo lường',
  },
  {
    id: 'L03-Q6',
    type: 'short',
    promptEn:
      'What will happen if you compile `bool over = ((float)raw * 0.1 > 5.0f);` on Cortex-M4F with only `-Wall -Wextra -Werror` (no extra float flag): it compiles silently and invokes slow software `double` math! Which specific GCC/Clang warning flag must you add to catch this at compile time?',
    promptVi:
      'Điều gì sẽ xảy ra nếu bạn biên dịch `bool over = ((float)raw * 0.1 > 5.0f);` trên Cortex-M4F khi mới chỉ bật `-Wall -Wextra -Werror` (chưa thêm cờ kiểm tra kiểu thực): mã biên dịch im lặng và gọi hàm toán `double` phần mềm chậm chạp! Bạn phải thêm cờ cảnh báo cụ thể nào của GCC/Clang để bắt lỗi này ngay lúc biên dịch?',
    placeholder: 'e.g. -Wdouble-promotion',
    acceptedAnswers: ['-wdouble-promotion', 'wdouble-promotion'],
    correctDisplay: {
      en: '-Wdouble-promotion',
      vi: '-Wdouble-promotion',
    },
    whyCorrectEn:
      '`-Wall` and `-Wextra` do NOT warn when a `float` is implicitly promoted to `double` by an unsuffixed literal like `0.1`. Adding `-Wdouble-promotion` (promoted to an error by `-Werror`) catches every unintended `double` operation at compile time.',
    whyCorrectVi:
      '`-Wall` và `-Wextra` KHÔNG cảnh báo khi `float` bị nâng ngầm lên `double` bởi hằng số thiếu hậu tố `f` như `0.1`. Thêm `-Wdouble-promotion` (được `-Werror` biến thành lỗi) sẽ chặn mọi phép tính `double` ngoài ý muốn lúc biên dịch.',
    fallbackMisconception: {
      misconceptionEn: 'Relying on `-Wall -Wextra` or `-Wconversion` alone to catch `float` -> `double` widening.',
      misconceptionVi: 'Chỉ trông cậy vào `-Wall -Wextra` hoặc `-Wconversion` để bắt phép nâng `float` lên `double`.',
      whyFailsEn:
        'Widening `float` to `double` preserves precision so `-Wconversion` stays quiet on the multiplication/comparison itself; only `-Wdouble-promotion` explicitly flags implicit `float`-to-`double` promotion.',
      whyFailsVi:
        'Nâng `float` lên `double` không làm mất độ chính xác nên `-Wconversion` im lặng ở phép nhân/so sánh; phải dùng `-Wdouble-promotion` mới bắt đích danh việc ép `float` sang `double`.',
    },
    sectionAnchor: 'part-8-targets',
    sectionLabelEn: 'Part 8: Cortex-M4F & Host Compiler Flags',
    sectionLabelVi: 'Phần 8: Cờ Biên dịch trên Cortex-M4F & Host',
  },
  {
    id: 'L03-Q7',
    type: 'ordering',
    promptEn:
      'What will happen if a worker task hangs under a strict embedded Watchdog (`IWDG`) supervisor design? Order the 4 steps of the nominal-to-recovery supervisor cycle from earliest to latest:',
    promptVi:
      'Điều gì sẽ xảy ra nếu một tác vụ làm việc bị treo dưới kiến trúc giám sát Watchdog (`IWDG`) nghiêm ngặt? Hãy sắp xếp 4 bước của chu trình giám sát từ lúc chạy bình thường đến khi phục hồi (sớm nhất đến muộn nhất):',
    items: [
      {
        id: 'w1-work',
        en: 'Worker subsystems run bounded-timeout tasks and update their individual heartbeat timestamps/flags.',
        vi: 'Các phân hệ làm việc chạy với timeout hữu hạn và tự cập nhật dấu thời gian/cờ nhịp tim (heartbeat) riêng.',
      },
      {
        id: 'w2-check',
        en: 'The dedicated Supervisor task wakes periodically and verifies EVERY critical subsystem posted a fresh heartbeat within its deadline.',
        vi: 'Tác vụ Giám sát (Supervisor) định kỳ thức dậy và kiểm tra xem MỌI phân hệ trọng yếu đã báo nhịp tim mới trong hạn hay chưa.',
      },
      {
        id: 'w3-feed',
        en: 'Only if all heartbeats are healthy, the Supervisor refreshes the hardware `IWDG` counter.',
        vi: 'Chỉ khi tất cả nhịp tim đều khỏe mạnh, Supervisor mới làm tươi bộ đếm phần cứng `IWDG`.',
      },
      {
        id: 'w4-reset',
        en: 'If any subsystem froze (`deadlock` or `bus hang`), the Supervisor withholds the `IWDG` refresh so the hardware timer resets the MCU into a safe state.',
        vi: 'Nếu bất kỳ phân hệ nào bị treo (`deadlock` hay `treo bus`), Supervisor ngừng làm tươi `IWDG` để bộ định thời phần cứng tự reset MCU về trạng thái an toàn.',
      },
    ],
    initialOrder: ['w3-feed', 'w1-work', 'w4-reset', 'w2-check'],
    correctOrder: ['w1-work', 'w2-check', 'w3-feed', 'w4-reset'],
    correctDisplay: {
      en: 'Tasks update heartbeats → Supervisor checks all heartbeats → Refresh IWDG only if all pass → Withhold refresh on hang to reset',
      vi: 'Tác vụ báo heartbeat → Supervisor kiểm tra toàn bộ → Chỉ làm tươi IWDG khi đạt hết → Ngừng làm tươi nếu treo để tự reset',
    },
    whyCorrectEn:
      'An `IWDG` refresh is only meaningful as proof of whole-system liveness. Tasks report heartbeats, the supervisor verifies all deadlines, kicks `IWDG` if healthy, and withholds the kick on any hang so hardware recovery triggers.',
    whyCorrectVi:
      'Làm tươi `IWDG` chỉ có ý nghĩa khi chứng minh toàn hệ thống còn sống. Các tác vụ báo nhịp tim, Supervisor kiểm tra toàn bộ hạn định, chỉ làm tươi `IWDG` khi khỏe và ngừng làm tươi khi có phân hệ treo để phần cứng tự phục hồi.',
    fallbackMisconception: {
      misconceptionEn: 'Refreshing `IWDG` unconditionally before checking heartbeats, or inside a periodic timer ISR.',
      misconceptionVi: 'Làm tươi `IWDG` vô điều kiện trước khi kiểm tra nhịp tim, hoặc đặt lệnh làm tươi trong ngắt định thời.',
      whyFailsEn:
        'Unconditional or ISR-based `IWDG` kicks keep resetting the watchdog timer even while application tasks are permanently deadlocked.',
      whyFailsVi:
        'Làm tươi `IWDG` vô điều kiện hoặc trong ISR vẫn tiếp tục nạp lại bộ đếm ngay cả khi các tác vụ ứng dụng đã chết cứng hoàn toàn.',
    },
    sectionAnchor: 'part-10-mistakes',
    sectionLabelEn: 'Part 10: Watchdog & Bounded Timeout Mistakes',
    sectionLabelVi: 'Phần 10: Lỗi Watchdog & Chờ Hữu hạn',
  },
];
