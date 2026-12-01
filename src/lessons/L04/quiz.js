export const quiz = [
  {
    id: 'L04-Q1',
    type: 'mcq',
    promptEn:
      'What will happen if `bool timeout_is_expired(uint32_t start_ms, uint32_t now_ms, uint32_t limit_ms)` returns `now_ms >= (start_ms + limit_ms)` when `start_ms = 0xFFFFFFC0u`, `now_ms = 0xFFFFFFE0u` (32 ms elapsed), and `limit_ms = 100u`?',
    promptVi:
      'Điều gì sẽ xảy ra nếu hàm `bool timeout_is_expired(uint32_t start_ms, uint32_t now_ms, uint32_t limit_ms)` trả về `now_ms >= (start_ms + limit_ms)` khi `start_ms = 0xFFFFFFC0u`, `now_ms = 0xFFFFFFE0u` (mới trôi qua 32 ms), và `limit_ms = 100u`?',
    options: [
      {
        id: 'a',
        en: 'It returns `false` correctly because `now_ms` has not wrapped around `UINT32_MAX` yet.',
        vi: 'Hàm trả về `false` đúng vì `now_ms` chưa bị tràn qua `UINT32_MAX`.',
        misconception: {
          misconceptionEn: 'Focusing only on whether `now_ms` wrapped while forgetting that `start_ms + limit_ms` itself wraps modulo 2^32.',
          misconceptionVi: 'Chỉ để ý xem `now_ms` đã tràn chưa mà quên mất bản thân phép cộng `start_ms + limit_ms` tự tràn theo modulo 2^32.',
          whyFailsEn:
            'In C11 unsigned 32-bit arithmetic, `0xFFFFFFC0u + 100u` wraps past `0xFFFFFFFFu` to `0x00000024u` (decimal 36). Comparing `0xFFFFFFE0u >= 0x00000024u` evaluates to `true` after 32 ms instead of waiting 100 ms.',
          whyFailsVi:
            'Trong số học 32-bit không dấu của C11, `0xFFFFFFC0u + 100u` bị tràn qua `0xFFFFFFFFu` về `0x00000024u` (36). Phép so sánh `0xFFFFFFE0u >= 0x00000024u` trả về `true` ngay sau 32 ms thay vì đợi đủ 100 ms.',
        },
      },
      {
        id: 'b',
        en: '`start_ms + 100u` wraps modulo 2^32 to `0x00000024u`, so `now_ms >= 0x00000024u` evaluates to `true` prematurely after 32 ms instead of 100 ms.',
        vi: 'Phép `start_ms + 100u` bị tràn modulo 2^32 thành `0x00000024u`, khiến `now_ms >= 0x00000024u` trả về `true` sớm ở 32 ms thay vì 100 ms.',
      },
      {
        id: 'c',
        en: 'UBSan aborts with a signed integer overflow runtime error on `start_ms + limit_ms`.',
        vi: 'UBSan dừng chương trình với lỗi tràn số có dấu tại `start_ms + limit_ms`.',
        misconception: {
          misconceptionEn: 'Confusing C11 signed overflow (Undefined Behavior) with unsigned wrap-around (well-defined modulo 2^32 arithmetic).',
          misconceptionVi: 'Nhầm tràn số có dấu (Undefined Behavior trong C11) với quay vòng số không dấu (được C11 định nghĩa rõ theo modulo 2^32).',
          whyFailsEn:
            'Both `start_ms` and `limit_ms` are `uint32_t`, so C11 defines wrap-around modulo `2^32` cleanly (`ISO/IEC 9899:2011` Section 6.2.5). UBSan does not trap it—only boundary TDD tests catch the logic bug.',
          whyFailsVi:
            'Cả `start_ms` và `limit_ms` đều là `uint32_t`, nên C11 định nghĩa quay vòng modulo `2^32` là hợp lệ (`ISO/IEC 9899:2011` Mục 6.2.5). UBSan không báo lỗi — chỉ ca kiểm thử biên TDD mới bắt được lỗi logic này.',
        },
      },
      {
        id: 'd',
        en: 'The comparison promotes both operands to `uint64_t`, preventing wrap-around automatically.',
        vi: 'Phép so sánh tự nâng cả hai toán hạng lên `uint64_t`, tự động tránh tràn số.',
        misconception: {
          misconceptionEn: 'Assuming arithmetic between two `uint32_t` values automatically widens to `uint64_t`.',
          misconceptionVi: 'Tưởng rằng phép toán giữa hai biến `uint32_t` tự động mở rộng thành `uint64_t`.',
          whyFailsEn:
            'On 32-bit Cortex-M4 and 64-bit x86_64 (`int` = 32 bits), `uint32_t + uint32_t` stays 32-bit `uint32_t`. Using `(uint32_t)(now_ms - start_ms) >= limit_ms` solves wrap-around cleanly in 32 bits.',
          whyFailsVi:
            'Trên Cortex-M4 32-bit lẫn x86_64 (`int` = 32 bit), `uint32_t + uint32_t` vẫn giữ kiểu `uint32_t` 32-bit. Dùng phép trừ `(uint32_t)(now_ms - start_ms) >= limit_ms` giải quyết quay vòng chuẩn xác ngay trong 32 bit.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      '`0xFFFFFFC0u + 100u = 0x00000024u` in `uint32_t`. Because `0xFFFFFFE0u >= 0x00000024u`, the naive `now >= start + limit` formula fires 68 ms early. Subtracting `(uint32_t)(now_ms - start_ms)` yields `0x20u` (32 ms) `< 100u`.',
    whyCorrectVi:
      '`0xFFFFFFC0u + 100u = 0x00000024u` trong kiểu `uint32_t`. Vì `0xFFFFFFE0u >= 0x00000024u`, công thức ngây thơ `now >= start + limit` kích hoạt sớm tới 68 ms. Phép trừ `(uint32_t)(now_ms - start_ms)` cho ra đúng `0x20u` (32 ms) `< 100u`.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Boundary & Wrap-Around TDD',
    sectionLabelVi: 'Phần 4: TDD Kiểm thử Biên & Quay vòng',
  },
  {
    id: 'L04-Q2',
    type: 'numeric',
    promptEn:
      'In unsigned 32-bit C11 arithmetic (`uint32_t`), `start_ms = 0xFFFFFFF0u` and `now_ms = 0x00000010u` (after the 32-bit SysTick counter wraps past `0xFFFFFFFFu`). What decimal integer value does `(uint32_t)(now_ms - start_ms)` evaluate to?',
    promptVi:
      'Trong số học 32-bit không dấu của C11 (`uint32_t`), `start_ms = 0xFFFFFFF0u` và `now_ms = 0x00000010u` (sau khi bộ đếm SysTick 32-bit quay vòng qua `0xFFFFFFFFu`). Biểu thức `(uint32_t)(now_ms - start_ms)` cho giá trị thập phân bằng bao nhiêu?',
    placeholder: 'Enter integer milliseconds (e.g. 32)',
    acceptedAnswers: ['32', '32ms'],
    correctDisplay: {
      en: '32 (16 ticks to wrap + 16 ticks after 0)',
      vi: '32 (16 nhịp chạm trần + 16 nhịp sau 0)',
    },
    whyCorrectEn:
      'Unsigned subtraction wraps modulo `2^32`: `0x00000010u - 0xFFFFFFF0u = 0x00000020u = 32` (`16` ms from `0xFFFFFFF0` to `0x00000000`, plus `16` ms from `0x00000000` to `0x00000010`).',
    whyCorrectVi:
      'Phép trừ không dấu quay vòng theo modulo `2^32`: `0x00000010u - 0xFFFFFFF0u = 0x00000020u = 32` (`16` ms từ `0xFFFFFFF0` tới `0x00000000`, cộng `16` ms từ `0x00000000` tới `0x00000010`).',
    fallbackMisconception: {
      misconceptionEn: 'Computing a negative signed difference or forgetting the 16 ticks between `0xFFFFFFF0` and `0x00000000` (`0x100000000`).',
      misconceptionVi: 'Tính ra hiệu âm hoặc quên 16 nhịp nằm giữa `0xFFFFFFF0` và `0x00000000` (`0x100000000`).',
      whyFailsEn:
        'Unsigned `uint32_t` subtraction wraps modulo `2^32`: add `2^32` (`0x100000000`) to `0x10` and subtract `0xFFFFFFF0` (`0x100000010 - 0xFFFFFFF0 = 0x20 = 32`).',
      whyFailsVi:
        'Phép trừ `uint32_t` quay vòng modulo `2^32`: cộng `2^32` (`0x100000000`) vào `0x10` rồi trừ `0xFFFFFFF0` (`0x100000010 - 0xFFFFFFF0 = 0x20 = 32`).',
    },
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: Wrap-Safe Timeout Worked Example',
    sectionLabelVi: 'Phần 6: Ví dụ Timeout An toàn Quay vòng',
  },
  {
    id: 'L04-Q3',
    type: 'mcq',
    promptEn:
      'What will happen if a developer puts `#ifdef UNIT_TEST ... #else HAL_I2C_Mem_Read(...) #endif` directly inside `thermal_guard.c` instead of separating hardware access behind a clean port seam?',
    promptVi:
      'Điều gì sẽ xảy ra nếu lập trình viên đặt `#ifdef UNIT_TEST ... #else HAL_I2C_Mem_Read(...) #endif` trực tiếp bên trong `thermal_guard.c` thay vì tách truy cập phần cứng qua một đường nối giao diện (port seam) sạch?',
    options: [
      {
        id: 'a',
        en: 'The host test suite exercises fake code inside `#ifdef UNIT_TEST` while the real `#else` production branch is never compiled or tested on Host—letting hardware bugs hide until target flashing.',
        vi: 'Bộ test trên Host chỉ chạy đoạn mã giả trong `#ifdef UNIT_TEST` còn nhánh `#else` chạy sản phẩm không hề được biên dịch hay kiểm thử trên Host — khiến lỗi ẩn sâu cho tới khi nạp chip.',
      },
      {
        id: 'b',
        en: 'Clang automatically compiles both `#ifdef UNIT_TEST` and `#else` branches during `CTest` runs.',
        vi: 'Clang tự động biên dịch cả nhánh `#ifdef UNIT_TEST` lẫn nhánh `#else` khi chạy `CTest`.',
        misconception: {
          misconceptionEn: 'Assuming the C preprocessor evaluates inactive `#ifdef` branches.',
          misconceptionVi: 'Tưởng rằng bộ tiền xử lý C vẫn kiểm tra và chạy các nhánh `#ifdef` không được kích hoạt.',
          whyFailsEn:
            'The C preprocessor deletes the `#else` branch completely before compilation when `UNIT_TEST` is defined, so typos, wrong arguments, or logic differences in `#else` are invisible to host tests.',
          whyFailsVi:
            'Bộ tiền xử lý C xóa sạch nhánh `#else` trước khi biên dịch khi `UNIT_TEST` được bật, nên sai sót hay khác biệt logic trong `#else` hoàn toàn tàng hình trước bài test trên Host.',
        },
      },
      {
        id: 'c',
        en: 'Using `#ifdef UNIT_TEST` enables hardware breakpoints on the PC.',
        vi: 'Dùng `#ifdef UNIT_TEST` giúp bật breakpoint phần cứng của STM32 trên PC.',
        misconception: {
          misconceptionEn: 'Confusing conditional compilation macros with SWD debug hardware (`L02`).',
          misconceptionVi: 'Nhầm macro biên dịch có điều kiện với phần cứng gỡ lỗi SWD (`L02`).',
          whyFailsEn:
            '`#ifdef` selects text lines at compile time; it has zero connection to SWD debug units.',
          whyFailsVi:
            '`#ifdef` chỉ chọn đoạn văn bản mã nguồn lúc biên dịch, không liên quan gì tới khối gỡ lỗi SWD.',
        },
      },
      {
        id: 'd',
        en: 'The linker merges both branches into Flash so STM32 runs the test stub too.',
        vi: 'Trình liên kết gộp cả hai nhánh vào Flash để STM32 chạy luôn cả bản giả lập test.',
        misconception: {
          misconceptionEn: 'Thinking `#ifdef` compiles both branches simultaneously into one binary.',
          misconceptionVi: 'Nghĩ rằng `#ifdef` biên dịch đồng thời cả hai nhánh vào cùng một tệp nhị phân.',
          whyFailsEn:
            'Only one branch survives preprocessing per build configuration—and that split means your tested logic diverges from your shipped logic.',
          whyFailsVi:
            'Mỗi lần dựng chỉ giữ lại một nhánh sau tiền xử lý — và chính sự tách đôi đó làm mã được test khác với mã đem chạy thật.',
        },
      },
    ],
    correctOptionId: 'a',
    whyCorrectEn:
      'True host TDD compiles the exact same `thermal_guard.c` lines for both Host (`CTest` + fakes) and MCU (`STM32`/`ESP32` port). Keeping `#ifdef` out of domain code ensures production logic is identical to tested logic.',
    whyCorrectVi:
      'TDD trên Host đúng chuẩn biên dịch chính xác cùng một tệp `thermal_guard.c` cho cả Host (`CTest` + fake) lẫn MCU (port `STM32`/`ESP32`). Không đặt `#ifdef` trong mã nghiệp vụ đảm bảo logic chạy thật trùng khớp với logic đã kiểm thử.',
    sectionAnchor: 'part-10-mistakes',
    sectionLabelEn: 'Part 10: Common Mistakes',
    sectionLabelVi: 'Phần 10: Lỗi thường gặp',
  },
  {
    id: 'L04-Q4',
    type: 'mcq',
    promptEn:
      'In a host TDD test verifying that `thermal_guard_step()` turns the heater OFF after 3 consecutive I2C timeouts, which test double inspects BOTH how many times `set_heater()` was called AND what boolean argument (`false`) it received?',
    promptVi:
      'Trong bài kiểm thử TDD trên Host nhằm xác nhận `thermal_guard_step()` tắt bộ sưởi sau 3 lần timeout I2C liên tiếp, loại bản thế kiểm thử (test double) nào ghi nhận ĐỒNG THỜI số lần `set_heater()` được gọi VÀ đối số boolean (`false`) đã truyền vào?',
    options: [
      {
        id: 'a',
        en: 'A Stub that returns a fixed constant (`0`) without recording calls or arguments.',
        vi: 'Một Stub chỉ trả về hằng số cố định (`0`) mà không ghi lại số lần gọi hay tham số.',
        misconception: {
          misconceptionEn: 'Confusing a Stub (canned input provider) with a Spy (output/call recorder).',
          misconceptionVi: 'Nhầm lẫn Stub (bên trả dữ liệu đầu vào cố định) với Spy (bên ghi chép lời gọi và tham số đầu ra).',
          whyFailsEn:
            'A Stub only feeds canned answers into the module under test (for example returning `THERMAL_ERR_TIMEOUT` from `read_temp_mc`); it does not verify outgoing commands.',
          whyFailsVi:
            'Stub chỉ cung cấp kết quả đầu vào giả cho mô-đun đang test (ví dụ trả về `THERMAL_ERR_TIMEOUT` từ `read_temp_mc`), chứ không kiểm tra lệnh đầu ra.',
        },
      },
      {
        id: 'b',
        en: 'A Spy that implements `set_heater(void *ctx, bool on)` by incrementing `call_count` and storing `last_on = on` for assertions.',
        vi: 'Một Spy cài đặt `set_heater(void *ctx, bool on)` bằng cách tăng `call_count` và lưu `last_on = on` để kiểm tra khẳng định (assertion).',
      },
      {
        id: 'c',
        en: 'A bare-metal GPIO register write (`GPIOA->ODR`) inside the test executable.',
        vi: 'Lệnh ghi thẳng thanh ghi GPIO (`GPIOA->ODR`) ngay trong tệp thực thi test.',
        misconception: {
          misconceptionEn: 'Trying to access MCU MMIO addresses from a Host Linux process.',
          misconceptionVi: 'Cố truy cập địa chỉ MMIO của vi điều khiển ngay từ tiến trình Linux trên Host.',
          whyFailsEn:
            'Dereferencing MCU peripheral addresses (`0x40020014`) on WSL2 causes a `SIGSEGV` segmentation fault.',
          whyFailsVi:
            'Truy cập địa chỉ ngoại vi MCU (`0x40020014`) trên WSL2 sẽ gây lỗi `SIGSEGV` ngay lập tức.',
        },
      },
      {
        id: 'd',
        en: 'A linker map file (`firmware.map`) generated by `arm-none-eabi-gcc`.',
        vi: 'Tệp bản đồ liên kết (`firmware.map`) sinh ra bởi `arm-none-eabi-gcc`.',
        misconception: {
          misconceptionEn: 'Confusing static memory layout reports (`L02`) with runtime behavioral test doubles.',
          misconceptionVi: 'Nhầm báo cáo bố cục bộ nhớ tĩnh (`L02`) với bản thế kiểm thử hành vi lúc chạy.',
          whyFailsEn:
            'A `.map` file lists symbol addresses at link time and cannot record runtime function invocations.',
          whyFailsVi:
            'Tệp `.map` chỉ liệt kê địa chỉ ký hiệu lúc liên kết, không thể ghi lại số lần gọi hàm lúc chạy.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'A Spy records side-effect calls made by the unit under test (`call_count`, `last_on`), enabling deterministic assertions on hardware outputs without real GPIO relays.',
    whyCorrectVi:
      'Spy ghi nhận các lời gọi tác động ra bên ngoài từ mô-đun đang test (`call_count`, `last_on`), cho phép kiểm tra khẳng định tất định đối với đầu ra phần cứng mà không cần rơ-le thật.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Seams, Stubs, Spies, and Fakes',
    sectionLabelVi: 'Phần 4: Đường nối (Seam), Stub, Spy và Fake',
  },
  {
    id: 'L04-Q5',
    type: 'ordering',
    promptEn:
      'Order the 4 steps of the Red → Green → Refactor embedded TDD cycle from first to last:',
    promptVi:
      'Sắp xếp 4 bước của chu trình TDD nhúng Đỏ (Red) → Xanh (Green) → Tái cấu trúc (Refactor) từ đầu đến cuối:',
    items: [
      {
        id: 'tdd-1-red-write',
        en: 'Define the clean C11 interface/seam and write a failing unit test covering a boundary or fault case.',
        vi: 'Định nghĩa giao diện/đường nối C11 sạch và viết ca kiểm thử thất bại bao phủ ca biên hoặc tiêm lỗi.',
      },
      {
        id: 'tdd-2-red-run',
        en: 'Run `ctest` and confirm the new test FAILS for the expected reason (`Red`) rather than passing accidentally.',
        vi: 'Chạy `ctest` và xác nhận bài test mới THẤT BẠI đúng lý do dự kiến (`Red`) chứ không vô tình xanh.',
      },
      {
        id: 'tdd-3-green',
        en: 'Write the minimal strict-C11 implementation (`zero malloc`, explicit types) until all tests pass under `-Og`/`-O2` + ASan/UBSan (`Green`).',
        vi: 'Viết mã C11 nghiêm ngặt tối thiểu (`không malloc`, kiểu tường minh) cho tới khi toàn bộ test xanh ở `-Og`/`-O2` + ASan/UBSan (`Green`).',
      },
      {
        id: 'tdd-4-refactor',
        en: 'Refactor duplication or helper names cleanly and re-run `ctest` to verify behavior stays green.',
        vi: 'Tái cấu trúc làm gọn mã trùng lặp hoặc tên hàm phụ trợ và chạy lại `ctest` để xác nhận mọi test vẫn xanh.',
      },
    ],
    initialOrder: ['tdd-3-green', 'tdd-1-red-write', 'tdd-4-refactor', 'tdd-2-red-run'],
    correctOrder: ['tdd-1-red-write', 'tdd-2-red-run', 'tdd-3-green', 'tdd-4-refactor'],
    correctDisplay: {
      en: 'Write failing test → Verify Red failure → Implement minimal C11 (Green) → Refactor & re-test',
      vi: 'Viết test thất bại → Xác nhận Đỏ (Red) → Viết C11 tối thiểu (Green) → Tái cấu trúc & chạy lại test',
    },
    whyCorrectEn:
      'Confirming `Red` before implementing proves the test actually exercises the requirement and catches broken assertions before you write production logic.',
    whyCorrectVi:
      'Xác nhận trạng thái `Đỏ` trước khi viết mã thực thi chứng minh bài test thực sự kiểm tra đúng yêu cầu và phát hiện lỗi khẳng định sai trước khi cài đặt nghiệp vụ.',
    fallbackMisconception: {
      misconceptionEn: 'Writing implementation code before seeing the test fail, or skipping the post-refactor re-test.',
      misconceptionVi: 'Viết mã cài đặt trước khi thấy test thất bại, hoặc bỏ qua bước chạy lại test sau khi tái cấu trúc.',
      whyFailsEn:
        'Skipping the `Red` check risks false-green tests that never fail even when logic is broken; skipping post-refactor `ctest` risks silent regressions.',
      whyFailsVi:
        'Bỏ qua bước kiểm chứng `Red` dễ tạo bài test luôn xanh giả tạo dù logic sai; bỏ qua chạy lại `ctest` sau refactor dễ làm lọt lỗi hồi quy.',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Red → Green → Refactor Cycle',
    sectionLabelVi: 'Phần 4: Chu trình Đỏ → Xanh → Tái cấu trúc',
  },
  {
    id: 'L04-Q6',
    type: 'mcq',
    reusesLessonId: 'L01',
    promptEn:
      'Reusing L01: What will happen if your host TDD suite compiles with `Clang -fsanitize=address,undefined` (`L01`) but contains ONLY one happy-path test (`len = 5`) while the `len = 0` or `len = MAX` branch has an out-of-bounds read?',
    promptVi:
      'Dùng lại bài L01: Điều gì sẽ xảy ra nếu bộ TDD trên Host biên dịch với `Clang -fsanitize=address,undefined` (`L01`) nhưng chỉ có DUY NHẤT một ca happy-path (`len = 5`) trong khi nhánh `len = 0` hoặc `len = MAX` có lỗi đọc ngoài biên?',
    options: [
      {
        id: 'a',
        en: 'ASan scans unexecuted `if` branches statically and aborts even if the test never calls `len = 0`.',
        vi: 'ASan tự động quét tĩnh các nhánh `if` chưa chạy và dừng chương trình kể cả khi test không gọi `len = 0`.',
        misconception: {
          misconceptionEn: 'Assuming dynamic runtime sanitizers (`ASan`/`UBSan`) analyze unexecuted paths statically.',
          misconceptionVi: 'Cho rằng sanitizer lúc chạy (`ASan`/`UBSan`) phân tích tĩnh được cả các nhánh chưa từng thực thi.',
          whyFailsEn:
            'As taught in `L01`, `ASan` and `UBSan` check ONLY instructions that actually execute at runtime. Uncovered boundary paths stay invisible until TDD cases drive them.',
          whyFailsVi:
            'Như đã học ở `L01`, `ASan` và `UBSan` CHỈ kiểm tra các lệnh thực sự chạy lúc thực thi. Nhánh biên chưa được gọi qua sẽ vô hình cho đến khi các ca TDD kích hoạt chúng.',
        },
      },
      {
        id: 'b',
        en: '`ctest` passes green on `len = 5`, leaving the `len = 0` / `len = MAX` overflow completely undetected until boundary TDD cases exercise those paths.',
        vi: '`ctest` báo xanh toàn bộ ở `len = 5`, khiến lỗi tràn ở `len = 0` / `len = MAX` bị bỏ lọt hoàn toàn cho tới khi các ca TDD biên đi qua những nhánh đó.',
      },
      {
        id: 'c',
        en: 'CMake automatically generates boundary values `0` and `MAX` for every C function.',
        vi: 'CMake tự động sinh thêm các giá trị biên `0` và `MAX` cho mọi hàm C.',
        misconception: {
          misconceptionEn: 'Thinking a build/test runner (`CMake`/`CTest`) writes edge-case inputs on its own.',
          misconceptionVi: 'Tưởng rằng công cụ dựng/chạy test (`CMake`/`CTest`) tự viết đầu vào biên thay cho lập trình viên.',
          whyFailsEn:
            '`CTest` runs only the test cases you explicitly write.',
          whyFailsVi:
            '`CTest` chỉ thực thi đúng những ca kiểm thử do bạn chủ động viết ra.',
        },
      },
      {
        id: 'd',
        en: 'GCC `-Wall` always converts unexecuted runtime array bounds bugs into compile errors.',
        vi: 'Cờ `-Wall` của GCC luôn biến mọi lỗi vượt biên mảng lúc chạy chưa thực thi thành lỗi biên dịch.',
        misconception: {
          misconceptionEn: 'Overestimating static warning coverage on runtime index expressions.',
          misconceptionVi: 'Đánh giá quá mức khả năng phát hiện tĩnh của cảnh báo đối với chỉ số mảng tính lúc chạy.',
          whyFailsEn:
            'Compiler warnings cannot prove runtime bounds across arbitrary function arguments (`len`); runtime TDD inputs plus ASan are required.',
          whyFailsVi:
            'Cảnh báo trình biên dịch không thể chứng minh biên mảng cho tham số động (`len`); cần đầu vào TDD lúc chạy kết hợp ASan.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'ASan verifies executed paths, and TDD provides the disciplined boundary/fault-injection inputs (`0`, `1`, `MAX - 1`, `MAX`, `NULL`, wrap-around) so ASan/UBSan can examine every dangerous corner.',
    whyCorrectVi:
      'ASan kiểm chứng các nhánh được chạy, còn TDD cung cấp bộ đầu vào biên và tiêm lỗi kỷ luật (`0`, `1`, `MAX - 1`, `MAX`, `NULL`, quay vòng) để ASan/UBSan soi tới mọi ngóc ngách rủi ro.',
    sectionAnchor: 'part-7-simulations',
    sectionLabelEn: 'Part 7: Interactive TDD & Fault-Injection Labs',
    sectionLabelVi: 'Phần 7: Mô phỏng TDD & Tiêm lỗi',
  },
  {
    id: 'L04-Q7',
    type: 'short',
    reusesLessonId: 'L03',
    promptEn:
      'Reusing L03: How many runtime `malloc()` or `free()` calls are permitted inside a hardware-decoupled C11 module (or its unit-test fake) under our Strict C11 discipline (`L03`)?',
    promptVi:
      'Dùng lại bài L03: Theo kỷ luật C11 nghiêm ngặt (`L03`), cho phép bao nhiêu lần gọi `malloc()` hoặc `free()` lúc chạy bên trong một mô-đun C11 tách biệt phần cứng (hoặc fake dùng cho unit test)?',
    placeholder: 'Enter integer count (e.g. 0)',
    acceptedAnswers: ['0', 'zero'],
    correctDisplay: {
      en: '0 (zero — use caller-provided static structs/buffers)',
      vi: '0 (không lần nào — dùng struct/bộ đệm tĩnh do bên gọi cấp phát)',
    },
    whyCorrectEn:
      'Strict C11 discipline (`L03`) mandates zero `malloc`/`free` in runtime firmware modules (`0`). Callers and test cases allocate deterministic `static` state structs on the stack or static storage.',
    whyCorrectVi:
      'Kỷ luật C11 nghiêm ngặt (`L03`) bắt buộc bằng `0` số lần gọi `malloc`/`free` trong mô-đun firmware lúc chạy. Bên gọi và ca kiểm thử tự cấp phát struct trạng thái tĩnh (`static`) hoặc trên ngăn xếp.',
    fallbackMisconception: {
      misconceptionEn: 'Thinking unit tests or host fakes should use `malloc()` for convenience while only the MCU uses `static` buffers.',
      misconceptionVi: 'Nghĩ rằng bản test hoặc fake trên Host có thể dùng `malloc()` cho tiện còn mỗi MCU mới cần `static`.',
      whyFailsEn:
        'Using `static` caller-owned context structs on Host verifies the exact memory contract and stack layout your STM32/ESP32 target will run.',
      whyFailsVi:
        'Dùng struct ngữ cảnh tĩnh do bên gọi sở hữu ngay trên Host giúp kiểm chứng chính xác hợp đồng bộ nhớ mà STM32/ESP32 sẽ chạy.',
    },
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: Strict C11 Worked Examples',
    sectionLabelVi: 'Phần 6: Ví dụ C11 Nghiêm ngặt',
  },
];
