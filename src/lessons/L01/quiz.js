export const quiz = [
  {
    id: 'L01-Q1',
    type: 'mcq',
    promptEn:
      'What will happen if you compile `uint8_t rx_buf[12] = {0}; uint8_t v = rx_buf[12];` with `clang -std=c11 -O1 -g -fno-omit-frame-pointer -fsanitize=address` in WSL2 and run it?',
    promptVi:
      'Điều gì sẽ xảy ra nếu bạn biên dịch `uint8_t rx_buf[12] = {0}; uint8_t v = rx_buf[12];` bằng `clang -std=c11 -O1 -g -fno-omit-frame-pointer -fsanitize=address` trong WSL2 và chạy nó?',
    options: [
      {
        id: 'a',
        en: 'The program exits normally with code 0 because reading 1 byte past the array does not modify any memory.',
        vi: 'Chương trình thoát bình thường với mã 0 vì chỉ đọc lố 1 byte ngoài mảng nên không làm hỏng ô nhớ nào.',
        misconception: {
          misconceptionEn: 'Treating out-of-bounds reads as harmless because nothing is overwritten.',
          misconceptionVi: 'Coi việc đọc vượt biên là vô hại vì không ghi đè dữ liệu.',
          whyFailsEn:
            'ASan instruments every load as well as every store. For `rx_buf[12]`, bytes 8..11 occupy the first 4 bytes of the second 8-byte granule (shadow byte `0x04`). Offset 4 (`rx_buf[12]`) satisfies `(Addr & 7) + 1 = 5 > 4`, so ASan traps immediately with `stack-buffer-overflow READ of size 1`.',
          whyFailsVi:
            'ASan chèn kiểm tra cho cả thao tác đọc (load) lẫn ghi (store). Với `rx_buf[12]`, các byte 8..11 chiếm 4 byte đầu của khối 8 byte thứ hai (byte bóng `0x04`). Vị trí 4 (`rx_buf[12]`) thỏa `(Addr & 7) + 1 = 5 > 4`, nên ASan bẫy ngay lập tức với lỗi `stack-buffer-overflow READ of size 1`.',
        },
      },
      {
        id: 'b',
        en: 'ASan immediately aborts the process with a `stack-buffer-overflow` READ report naming `rx_buf`, the exact source line, and shadow byte `0x04`.',
        vi: 'ASan lập tức dừng tiến trình với báo cáo `stack-buffer-overflow` (READ), nêu rõ tên biến `rx_buf`, đúng dòng mã nguồn và byte bóng `0x04`.',
      },
      {
        id: 'c',
        en: 'ASan catches the bug only if `-O2` is turned off, because optimization removes redzones.',
        vi: 'ASan chỉ bắt được lỗi nếu tắt `-O2`, vì tối ưu hóa sẽ xóa mất vùng đỏ (redzone).',
        misconception: {
          misconceptionEn: 'Assuming ASan instrumentation is stripped out at `-O1` or `-O2`.',
          misconceptionVi: 'Nghĩ rằng bộ kiểm tra ASan bị trình tối ưu loại bỏ ở mức `-O1` hoặc `-O2`.',
          whyFailsEn:
            'ASan inserts redzones and shadow-memory checks inside the LLVM pass pipeline at `-O1` and `-O2` as well. In fact, Clang documentation recommends `-O1` or higher with ASan for fast execution.',
          whyFailsVi:
            'ASan vẫn chèn vùng đỏ và lệnh kiểm tra bộ nhớ bóng trong chuỗi LLVM ở cả `-O1` và `-O2`. Thực tế tài liệu Clang khuyến nghị dùng `-O1` trở lên cùng ASan để chạy nhanh.',
        },
      },
      {
        id: 'd',
        en: 'ASan skips local stack arrays smaller than 16 bytes and checks only `malloc()` allocations.',
        vi: 'ASan bỏ qua mảng cục bộ trên stack nhỏ hơn 16 byte và chỉ kiểm tra các vùng cấp phát bằng `malloc()`.',
        misconception: {
          misconceptionEn: 'Confusing ASan with a heap-only leak checker.',
          misconceptionVi: 'Nhầm ASan với công cụ chỉ kiểm tra rò rỉ bộ nhớ heap.',
          whyFailsEn:
            'ASan protects global variables, stack frames (even 1-byte or 12-byte arrays), and heap allocations by placing redzones around every object and encoding partial 8-byte granules (`0x01`–`0x07`).',
          whyFailsVi:
            'ASan bảo vệ biến toàn cục, khung ngăn xếp (kể cả mảng 1 byte hay 12 byte) và vùng heap bằng cách đặt vùng đỏ quanh mọi đối tượng và mã hóa các khối 8 byte lẻ (`0x01`–`0x07`).',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      '12 bytes fill one complete 8-byte granule (`0x00`) plus 4 bytes of the next granule (`0x04`). Accessing index `12` (`offset 4`) fails the shadow check `(4 + 1) > 4`, triggering an immediate abort with file/line diagnostics.',
    whyCorrectVi:
      '12 byte lấp đầy 1 khối 8 byte đầu (`0x00`) và 4 byte đầu của khối kế tiếp (`0x04`). Truy cập chỉ số `12` (độ lệch `4`) vi phạm phép kiểm `(4 + 1) > 4`, khiến ASan dừng ngay và in tệp/dòng lỗi.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: ASan Shadow Memory & Redzones',
    sectionLabelVi: 'Phần 4: Bộ nhớ bóng ASan & Vùng đỏ',
  },
  {
    id: 'L01-Q2',
    type: 'numeric',
    promptEn:
      'A stack array `uint8_t frame[13]` starts at an 8-byte aligned address `0x1010` under AddressSanitizer. What integer value (`0`–`7`, or hex like `0x05`) is stored in the SECOND shadow byte (covering `0x1018..0x101F`)?',
    promptVi:
      'Một mảng trên stack `uint8_t frame[13]` bắt đầu tại địa chỉ căn lề 8 byte `0x1010` dưới AddressSanitizer. Giá trị số nguyên nào (`0`–`7`, hoặc hex như `0x05`) được lưu trong byte bóng THỨ HAI (ứng với `0x1018..0x101F`)?',
    placeholder: 'e.g. 5 or 0x05',
    acceptedAnswers: ['5', '0x05', '0x5'],
    correctDisplay: {
      en: '5 (0x05)',
      vi: '5 (0x05)',
    },
    whyCorrectEn:
      'The first 8 bytes (`0x1010..0x1017`) are fully addressable (`0x00`). The remaining `13 - 8 = 5` bytes (`0x1018..0x101C`) occupy the first 5 bytes of the second 8-byte granule, so its shadow byte is `0x05`.',
    whyCorrectVi:
      '8 byte đầu (`0x1010..0x1017`) hợp lệ hoàn toàn (`0x00`). Phần còn lại `13 - 8 = 5` byte (`0x1018..0x101C`) nằm ở 5 byte đầu của khối 8 byte thứ hai, nên byte bóng của nó mang giá trị `0x05`.',
    fallbackMisconception: {
      misconceptionEn: 'Computing total length (`13`) or remaining redzone padding (`3`) instead of the count of valid leading bytes (`1..7`) in that 8-byte granule.',
      misconceptionVi: 'Tính theo tổng độ dài (`13`) hoặc số byte đệm dư (`3`) thay vì số byte hợp lệ nằm ở đầu khối 8 byte đó (`1..7`).',
      whyFailsEn:
        'Each shadow byte tracks an 8-byte granule: `0x00` means all 8 bytes are valid, and `1..7` means strictly the first `k` bytes of that 8-byte granule are addressable. Because `13 = 8 + 5`, the second granule has `5` valid bytes (`0x05`).',
      whyFailsVi:
        'Mỗi byte bóng đại diện cho một khối 8 byte: `0x00` nghĩa là cả 8 byte hợp lệ, còn `1..7` nghĩa là đúng `k` byte đầu của khối 8 byte đó hợp lệ. Vì `13 = 8 + 5`, khối thứ hai có `5` byte hợp lệ (`0x05`).',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: ASan Shadow Memory Granules',
    sectionLabelVi: 'Phần 4: Khối 8 byte của bộ nhớ bóng ASan',
  },
  {
    id: 'L01-Q3',
    type: 'mcq',
    promptEn:
      'What will happen if a C11 program on a 32-bit `int` host executes `int32_t mask = 1 << 31;` when compiled with `clang -std=c11 -O2 -fsanitize=undefined`?',
    promptVi:
      'Điều gì sẽ xảy ra nếu một chương trình C11 trên Host có `int` 32-bit thực thi dòng `int32_t mask = 1 << 31;` khi biên dịch bằng `clang -std=c11 -O2 -fsanitize=undefined`?',
    options: [
      {
        id: 'a',
        en: 'It silently produces `0x80000000` everywhere because bit shifts on signed and unsigned `int` behave identically in C11.',
        vi: 'Nó âm thầm tạo ra `0x80000000` ở mọi nơi vì dịch bit trên `int` có dấu và không dấu giống hệt nhau trong C11.',
        misconception: {
          misconceptionEn: 'Assuming C11 defines bit-shift overflow on signed `int` the same way as `uint32_t`.',
          misconceptionVi: 'Tưởng rằng C11 định nghĩa dịch bit tràn vào bit dấu trên `int` giống hệt `uint32_t`.',
          whyFailsEn:
            'In C11, an unsuffixed literal `1` has signed type `int`. Shifting `1` left into or past the sign bit (`1 << 31` on 32-bit `int`) is Undefined Behavior (`ISO/IEC 9899:2011` Section 6.5.7); use `1u << 31` (or `UINT32_C(1) << 31`) instead.',
          whyFailsVi:
            'Trong C11, hằng `1` không hậu tố có kiểu `int` có dấu. Dịch trái `1` chạm hoặc vượt bit dấu (`1 << 31` trên `int` 32-bit) là hành vi không xác định (Undefined Behavior, `ISO/IEC 9899:2011` Mục 6.5.7); cần viết `1u << 31` (hoặc `UINT32_C(1) << 31`).',
        },
      },
      {
        id: 'b',
        en: 'UBSan flags runtime error `left shift of 1 by 31 places cannot be represented in type int` (and `-Wshift-sign-overflow` warns if enabled).',
        vi: 'UBSan báo lỗi lúc chạy `left shift of 1 by 31 places cannot be represented in type int` (và `-Wshift-sign-overflow` cảnh báo nếu bật).',
      },
      {
        id: 'c',
        en: 'AddressSanitizer traps a stack overflow because `31` exceeds `sizeof(int)`.',
        vi: 'AddressSanitizer bẫy lỗi tràn stack vì `31` lớn hơn `sizeof(int)`.',
        misconception: {
          misconceptionEn: 'Mixing up bit index (`31` bits) with memory byte size (`4` bytes) and ASan vs UBSan roles.',
          misconceptionVi: 'Nhầm lẫn số thứ tự bit (`31` bit) với kích thước byte bộ nhớ (`4` byte) và vai trò giữa ASan với UBSan.',
          whyFailsEn:
            'No out-of-bounds memory access occurs on `1 << 31`; it is a value/type rule violation caught by UBSan (`-fsanitize=undefined`), not a memory-addressing violation caught by ASan.',
          whyFailsVi:
            'Không có truy cập bộ nhớ ngoài biên nào xảy ra ở `1 << 31`; đây là vi phạm quy tắc giá trị/kiểu do UBSan (`-fsanitize=undefined`) bắt, không phải lỗi địa chỉ của ASan.',
        },
      },
      {
        id: 'd',
        en: 'The shift returns `0` because shifting into bit 31 clears the integer.',
        vi: 'Phép dịch trả về `0` vì dịch vào bit 31 sẽ xóa số nguyên về 0.',
        misconception: {
          misconceptionEn: 'Confusing shifting by `31` with shifting by `32` (equal to bit width).',
          misconceptionVi: 'Nhầm dịch `31` bit với dịch `32` bit (bằng độ rộng kiểu).',
          whyFailsEn:
            'Shifting by 31 places lands on the sign bit of a 32-bit signed `int`, which is Undefined Behavior in C11. UBSan intercepts it cleanly instead of letting `-O2` optimize unpredictably.',
          whyFailsVi:
            'Dịch trái 31 vị trí rơi đúng vào bit dấu của `int` 32-bit có dấu, là Undefined Behavior trong C11. UBSan chặn lỗi này ngay thay vì để `-O2` tối ưu khó lường.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'In C11, `1` is signed `int`. Shifting `1 << 31` on a 32-bit `int` cannot be represented in signed `int`, so UBSan detects it at runtime. Writing `1u << 31` or `UINT32_C(1) << 31` makes the shift unsigned and well-defined.',
    whyCorrectVi:
      'Trong C11, `1` mang kiểu `int` có dấu. Phép `1 << 31` trên `int` 32-bit vượt khỏi miền biểu diễn có dấu nên UBSan bắt lỗi lúc chạy. Dùng `1u << 31` hoặc `UINT32_C(1) << 31` giúp phép dịch không dấu và hoàn toàn hợp lệ.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Clang Front-End & UBSan',
    sectionLabelVi: 'Phần 4: Bộ kiểm tra Clang & UBSan',
  },
  {
    id: 'L01-Q4',
    type: 'mcq',
    promptEn:
      'What will happen if `packet_parser.c` contains `#include "stm32f4xx.h"` and directly writes `USART2->DR = byte;` while you try to build and test it on Host (WSL2 Clang + ASan)?',
    promptVi:
      'Điều gì sẽ xảy ra nếu tệp `packet_parser.c` chứa `#include "stm32f4xx.h"` và ghi thẳng `USART2->DR = byte;` khi bạn biên dịch chạy kiểm thử trên Host (WSL2 Clang + ASan)?',
    options: [
      {
        id: 'a',
        en: 'WSL2 emulates the STM32F446RE peripheral registers automatically so `USART2->DR` prints to the Linux terminal.',
        vi: 'WSL2 tự động giả lập các thanh ghi ngoại vi STM32F446RE để `USART2->DR` in ra màn hình terminal Linux.',
        misconception: {
          misconceptionEn: 'Believing WSL2 is a hardware microcontroller simulator.',
          misconceptionVi: 'Nghĩ rằng WSL2 là trình giả lập phần cứng vi điều khiển.',
          whyFailsEn:
            'WSL2 runs an `x86_64` (or `arm64`) Linux PC kernel—it has no STM32 peripheral registers at address `0x40004400`. Even if vendor headers were copied over, dereferencing an STM32 MMIO address on Linux causes a segmentation fault (`SIGSEGV`).',
          whyFailsVi:
            'WSL2 chạy nhân Linux của PC (`x86_64` hoặc `arm64`) — hoàn toàn không có thanh ghi ngoại vi STM32 ở địa chỉ `0x40004400`. Dù có chép header của hãng sang, truy cập địa chỉ MMIO của STM32 trên Linux sẽ gây lỗi truy cập bộ nhớ (`SIGSEGV`).',
        },
      },
      {
        id: 'b',
        en: 'Host compilation fails (missing `stm32f4xx.h` / incompatible target intrinsics), blocking ASan/UBSan testing until the parser is decoupled behind a clean interface.',
        vi: 'Biên dịch trên Host thất bại (thiếu `stm32f4xx.h` hoặc lệnh phần cứng không tương thích), chặn khả năng chạy ASan/UBSan cho tới khi tách bộ phân tích ra sau giao diện sạch.',
      },
      {
        id: 'c',
        en: 'Clang converts `USART2->DR` into a mock stub automatically when `-fsanitize=address` is passed.',
        vi: 'Clang tự động biến `USART2->DR` thành hàm giả lập (mock) khi truyền cờ `-fsanitize=address`.',
        misconception: {
          misconceptionEn: 'Thinking compiler sanitizers generate hardware mocks.',
          misconceptionVi: 'Cho rằng sanitizer của trình biên dịch tự sinh mã giả lập phần cứng.',
          whyFailsEn:
            'Sanitizers check memory and language rules; they never invent peripheral abstractions. Decoupling core logic from MCU headers is an intentional software architecture rule (`Section 16` / `L12`).',
          whyFailsVi:
            'Sanitizer chỉ kiểm tra bộ nhớ và quy tắc ngôn ngữ; chúng không tự tạo lớp trừu tượng ngoại vi. Tách logic lõi khỏi header vi điều khiển là quy tắc kiến trúc chủ động (`Mục 16` / `L12`).',
        },
      },
      {
        id: 'd',
        en: 'ASan intercepts the missing header warning and substitutes standard `<stdio.h>`.',
        vi: 'ASan chặn cảnh báo thiếu header và thay thế bằng `<stdio.h>` chuẩn.',
        misconception: {
          misconceptionEn: 'Assuming missing vendor headers degrade gracefully to standard C headers.',
          misconceptionVi: 'Nghĩ rằng thiếu header của hãng thì trình biên dịch tự thay bằng thư viện C chuẩn.',
          whyFailsEn:
            'A missing `#include` stops preprocessing immediately with a fatal compiler error before any object file or sanitizer binary is produced.',
          whyFailsVi:
            'Thiếu tệp `#include` làm dừng bước tiền xử lý ngay lập tức với lỗi nghiêm trọng, không tạo ra tệp đối tượng hay tệp chạy sanitizer nào.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Hardware-dependent headers tie portable logic to MCU CMSIS definitions. Keeping `packet_parser.c` in pure C11 lets Host Clang + ASan/UBSan compile and stress-test it, while the STM32 build supplies the UART driver.',
    whyCorrectVi:
      'Header phụ thuộc phần cứng trói chặt logic vào định nghĩa CMSIS của MCU. Giữ `packet_parser.c` bằng C11 thuần giúp Clang + ASan/UBSan trên Host biên dịch và thử tải được, còn bản dựng STM32 chỉ cung cấp driver UART.',
    sectionAnchor: 'part-10-mistakes',
    sectionLabelEn: 'Part 10: Common Mistakes',
    sectionLabelVi: 'Phần 10: Lỗi thường gặp',
  },
  {
    id: 'L01-Q5',
    type: 'short',
    promptEn:
      'In an unsanitized C program (`ASan` disabled), `uint8_t buf[8];` sits next to `uint8_t mode = 0;` on the stack. A bug writes `buf[8] = 7;` inside the same stack page, and `main()` finishes with `return 0;`. What numeric exit status code does the OS usually receive?',
    promptVi:
      'Trong chương trình C không bật sanitizer (tắt `ASan`), `uint8_t buf[8];` nằm cạnh `uint8_t mode = 0;` trên stack. Một lỗi ghi `buf[8] = 7;` trong cùng trang bộ nhớ stack, rồi `main()` kết thúc bằng `return 0;`. Hệ điều hành thường nhận được mã thoát số mấy?',
    placeholder: 'Enter integer exit code (e.g. 0)',
    acceptedAnswers: ['0', 'exit0', 'exitcode0', 'zero'],
    correctDisplay: {
      en: '0 (silent corruption passes with exit code 0)',
      vi: '0 (lỗi ghi đè âm thầm vẫn thoát với mã 0)',
    },
    whyCorrectEn:
      'Without ASan redzones, the CPU only traps hardware page faults (4 KB OS pages). Writing 1 byte into an adjacent local variable stays inside the mapped stack page, silently corrupting `mode` while `main()` returns `0`.',
    whyCorrectVi:
      'Khi không có vùng đỏ ASan, CPU chỉ bẫy lỗi phần cứng ở ranh giới trang nhớ (4 KB của hệ điều hành). Ghi lố 1 byte vào biến cục bộ kế bên vẫn nằm trong trang stack đã cấp phát, âm thầm làm hỏng `mode` trong khi `main()` vẫn trả về `0`.',
    fallbackMisconception: {
      misconceptionEn: 'Expecting the OS or CPU to halt automatically on a 1-byte array overflow inside a stack frame.',
      misconceptionVi: 'Kỳ vọng hệ điều hành hoặc CPU tự động dừng chương trình khi tràn mảng 1 byte trong cùng khung stack.',
      whyFailsEn:
        'Virtual memory hardware protects 4 KB pages between processes, not 8-byte arrays inside one function frame. Byte-granular protection is exactly what `ASan` adds via shadow memory.',
      whyFailsVi:
        'Phần cứng bộ nhớ ảo bảo vệ ở mức trang 4 KB giữa các tiến trình, không bảo vệ từng mảng 8 byte bên trong một hàm. Bảo vệ chi tiết từng byte là lý do cần `ASan` và bộ nhớ bóng.',
    },
    sectionAnchor: 'part-7-simulations',
    sectionLabelEn: 'Part 7: Shadow Memory Explorer Simulation',
    sectionLabelVi: 'Phần 7: Mô phỏng Bộ nhớ bóng',
  },
  {
    id: 'L01-Q6',
    type: 'ordering',
    promptEn:
      'Order the 4 runtime steps from first to last when an ASan-instrumented binary executes `uint8_t x = buf[16];` and index `16` lands inside the right stack redzone:',
    promptVi:
      'Sắp xếp 4 bước diễn ra khi chạy từ đầu đến cuối khi tệp nhị phân có ASan thực thi `uint8_t x = buf[16];` và chỉ số `16` rơi vào vùng đỏ bên phải trên stack:',
    items: [
      {
        id: 'step-compute',
        en: 'Compute the corresponding shadow address: `(addr >> 3) + ShadowOffset`.',
        vi: 'Tính địa chỉ bộ nhớ bóng tương ứng: `(addr >> 3) + ShadowOffset`.',
      },
      {
        id: 'step-load',
        en: 'Load the 1-byte shadow value (`0xF3`, stack right redzone) before reading `buf[16]`.',
        vi: 'Đọc giá trị 1 byte trong bộ nhớ bóng (`0xF3`, vùng đỏ phải trên stack) trước khi đọc `buf[16]`.',
      },
      {
        id: 'step-check',
        en: 'Detect `shadow != 0` and `(addr & 7) + 1 > shadow` (in signed 8-bit comparison, `0xF3` is `-13`, so check fails).',
        vi: 'Phát hiện `shadow != 0` và `(addr & 7) + 1 > shadow` (so sánh số nguyên có dấu 8-bit: `0xF3` là `-13`, nên kiểm tra thất bại).',
      },
      {
        id: 'step-report',
        en: 'Call `__asan_report_load1`, print stack trace + shadow map using frame pointers/DWARF, and abort the process.',
        vi: 'Gọi `__asan_report_load1`, in dấu vết ngăn xếp + bản đồ bóng nhờ frame pointer/DWARF, rồi dừng tiến trình.',
      },
    ],
    initialOrder: ['step-report', 'step-compute', 'step-check', 'step-load'],
    correctOrder: ['step-compute', 'step-load', 'step-check', 'step-report'],
    correctDisplay: {
      en: 'Compute shadow address → Load shadow byte (0xF3) → Fail shadow check → Report & abort',
      vi: 'Tính địa chỉ bóng → Đọc byte bóng (0xF3) → Kiểm tra thất bại → In báo cáo & dừng',
    },
    whyCorrectEn:
      'Before executing the user load, ASan translates the pointer via `(addr >> 3) + ShadowOffset`, reads that shadow byte, sees a negative/non-zero poisoned marker (`0xF3`), and branches to `__asan_report_load1` to dump diagnostics and abort.',
    whyCorrectVi:
      'Trước khi thực hiện lệnh đọc của người dùng, ASan dịch địa chỉ qua `(addr >> 3) + ShadowOffset`, đọc byte bóng đó, thấy mã đánh dấu nhiễm độc khác 0 (`0xF3`), rồi rẽ nhánh vào `__asan_report_load1` để in chẩn đoán và dừng chương trình.',
    fallbackMisconception: {
      misconceptionEn: 'Thinking ASan performs the bad memory load first and checks shadow memory afterward, or reports errors before reading the shadow byte.',
      misconceptionVi: 'Nghĩ rằng ASan đọc ô nhớ lỗi trước rồi mới kiểm tra bộ nhớ bóng sau, hoặc báo lỗi trước khi đọc byte bóng.',
      whyFailsEn:
        'Instrumentation checks ALWAYS run BEFORE the real load/store so an invalid access is trapped before corrupting adjacent data or reading garbage.',
      whyFailsVi:
        'Lệnh kiểm tra được chèn LUÔN chạy TRƯỚC thao tác đọc/ghi thật để chặn truy cập sai trước khi làm hỏng dữ liệu kế bên.',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: ASan Instrumentation Sequence',
    sectionLabelVi: 'Phần 4: Trình tự chèn mã kiểm tra ASan',
  },
  {
    id: 'L01-Q7',
    type: 'mcq',
    promptEn:
      'What will happen if you pass `-fsanitize=address` directly to `arm-none-eabi-gcc` for a bare-metal `STM32F446RE` (`128 KB` SRAM, no OS) firmware build?',
    promptVi:
      'Điều gì sẽ xảy ra nếu bạn truyền thẳng cờ `-fsanitize=address` cho `arm-none-eabi-gcc` khi biên dịch firmware bare-metal cho `STM32F446RE` (`128 KB` SRAM, không có hệ điều hành)?',
    options: [
      {
        id: 'a',
        en: 'It works identically to WSL2 and allocates a 16 TB shadow region inside STM32 SRAM.',
        vi: 'Nó chạy giống hệt trên WSL2 và cấp phát vùng nhớ bóng 16 TB bên trong SRAM của STM32.',
        misconception: {
          misconceptionEn: 'Assuming bare-metal microcontrollers have OS virtual memory and multi-terabyte address spaces.',
          misconceptionVi: 'Cho rằng vi điều khiển bare-metal có bộ nhớ ảo của hệ điều hành và không gian địa chỉ hàng terabyte.',
          whyFailsEn:
            'STM32F446RE has `128 KB` of physical SRAM (`DS10693`) and a Cortex-M4F MPU without virtual-memory page translation (`PM0214`), so desktop ASan shadow mapping and `libasan` OS runtime do not exist.',
          whyFailsVi:
            'STM32F446RE chỉ có `128 KB` SRAM vật lý (`DS10693`) và khối MPU của Cortex-M4F không có phân trang bộ nhớ ảo (`PM0214`), nên bản đồ bóng và thư viện `libasan` của máy tính không tồn tại trên chip.',
        },
      },
      {
        id: 'b',
        en: 'Linking fails or runtime support (`libasan`) is unavailable for bare-metal `arm-none-eabi`; instead, run ASan on Host (PC) for portable C11 modules and pair it with strict flags, MPU, and HardFault decoding (`L09`) on MCU.',
        vi: 'Bước liên kết thất bại hoặc không có thư viện chạy (`libasan`) cho `arm-none-eabi` bare-metal; thay vào đó hãy chạy ASan trên Host (PC) cho các mô-đun C11 độc lập phần cứng, kết hợp cờ nghiêm ngặt, MPU và giải mã HardFault (`L09`) trên MCU.',
      },
      {
        id: 'c',
        en: 'The STM32Cube programmer automatically flashes WSL2 alongside your firmware.',
        vi: 'Trình nạp STM32Cube tự động nạp cả WSL2 cùng với firmware lên chip.',
        misconception: {
          misconceptionEn: 'Confusing host development tools with target firmware binaries.',
          misconceptionVi: 'Nhầm lẫn công cụ phát triển trên máy tính với mã máy chạy trên vi điều khiển.',
          whyFailsEn:
            'WSL2 runs only on your PC; the Nucleo board only receives the compiled ARM machine code inside `.elf`/`.bin`.',
          whyFailsVi:
            'WSL2 chỉ chạy trên PC; mạch Nucleo chỉ nhận mã máy ARM đã biên dịch trong tệp `.elf`/`.bin`.',
        },
      },
      {
        id: 'd',
        en: 'STM32 hardware skips ASan checks silently unless you connect a logic analyzer.',
        vi: 'Phần cứng STM32 âm thầm bỏ qua kiểm tra ASan trừ khi bạn cắm thêm logic analyzer.',
        misconception: {
          misconceptionEn: 'Thinking a logic analyzer activates CPU memory sanitizers.',
          misconceptionVi: 'Nghĩ rằng máy phân tích logic kích hoạt bộ kiểm tra bộ nhớ trong CPU.',
          whyFailsEn:
            'A logic analyzer observes external electrical pins passively (`L13`) and has nothing to do with compiler instrumentation or `libasan`.',
          whyFailsVi:
            'Logic analyzer chỉ đo thụ động các chân tín hiệu điện bên ngoài (`L13`), không liên quan gì đến mã chèn của trình biên dịch hay `libasan`.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Desktop ASan depends on virtual address reservation and OS runtime libraries (`libasan`). Because STM32F446RE has `128 KB` physical SRAM and no OS virtual memory, we decouple C11 logic to test with ASan on Host (`L01`/`L04`) and use HardFault/MPU tools on target (`L09`).',
    whyCorrectVi:
      'ASan trên máy tính phụ thuộc vào cấp phát không gian địa chỉ ảo và thư viện hệ điều hành (`libasan`). Vì STM32F446RE chỉ có `128 KB` SRAM vật lý và không có bộ nhớ ảo, ta tách logic C11 ra kiểm thử ASan trên Host (`L01`/`L04`) và dùng HardFault/MPU trên chip thật (`L09`).',
    sectionAnchor: 'part-8-targets',
    sectionLabelEn: 'Part 8: On Each Target',
    sectionLabelVi: 'Phần 8: Trên từng nền tảng',
  },
];
