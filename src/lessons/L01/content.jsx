import React from 'react';
import {
  BilingualText,
  Callout,
  DeepDiveBox,
  Figure,
  GlossaryTerm,
  PredictBox,
  SourceTag,
} from '../../components/index.js';

const EXAMPLE_1_CODE = `#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

/* Pure C11 module: zero MCU headers, zero malloc/free. */
bool frame_accumulate_safe(const uint8_t *buf, size_t len, uint32_t *out_sum) {
  if (buf == NULL || out_sum == NULL || len == 0u) {
    return false;
  }
  uint32_t acc = 0u;
  /* Buggy version used: for (size_t i = 0; i <= len; i++) -> ASan catches buf[len]! */
  for (size_t i = 0u; i < len; i++) {
    acc += (uint32_t)buf[i];
  }
  /* Safe unsigned shift: (1u << 15) instead of signed (1 << 15) or (1 << 31). */
  *out_sum = acc ^ (1u << 15);
  return true;
}

int main(void) {
  static const uint8_t sample_pkt[10] = {
    0x10u, 0x20u, 0x30u, 0x40u, 0x50u,
    0x60u, 0x70u, 0x80u, 0x90u, 0xA0u
  };
  uint32_t result = 0u;
  if (!frame_accumulate_safe(sample_pkt, sizeof(sample_pkt), &result)) {
    return 1;
  }
  return (result == 0x8370u) ? 0 : 2;
}`;

const EXAMPLE_1_ANNOTATIONS = [
  {
    line: 1,
    endLine: 3,
    en: 'Include only standard C11 headers (<stdbool.h>, <stddef.h>, <stdint.h>) so the file compiles identically on WSL2 Clang and later on STM32/ESP32.',
    vi: 'Chỉ nạp các tệp tiêu đề chuẩn C11 (<stdbool.h>, <stddef.h>, <stdint.h>) để mã biên dịch giống hệt nhau trên WSL2 Clang và sau này trên STM32/ESP32.',
  },
  {
    line: 6,
    endLine: 9,
    en: 'Check pointer arguments against NULL and empty lengths explicitly before dereferencing, returning a boolean status rather than relying on callers.',
    vi: 'Kiểm tra tường minh con trỏ NULL và độ dài bằng 0 trước khi truy cập dữ liệu, trả về trạng thái boolean thay vì tin tưởng mù quáng bên gọi.',
  },
  {
    line: 11,
    endLine: 14,
    en: 'Using `i < len` keeps every read inside indices 0..9. If written as `i <= len`, ASan traps `buf[10]` on the second 8-byte granule (shadow byte 0x02) immediately.',
    vi: 'Dùng `i < len` giữ mọi phép đọc trong chỉ số 0..9. Nếu viết nhầm `i <= len`, ASan sẽ bẫy ngay `buf[10]` tại khối 8 byte thứ hai (byte bóng 0x02).',
  },
  {
    line: 16,
    endLine: 16,
    en: 'The `u` suffix on `1u << 15` guarantees an unsigned shift, avoiding signed-shift Undefined Behavior caught by UBSan (`1 << 31` on 32-bit int).',
    vi: 'Hậu tố `u` trên `1u << 15` đảm bảo phép dịch không dấu, tránh hành vi không xác định (Undefined Behavior) của phép dịch có dấu mà UBSan bắt (`1 << 31` trên int 32-bit).',
  },
  {
    line: 21,
    endLine: 29,
    en: 'Use static fixed-size storage (`sample_pkt[10]`, zero `malloc`) and validate the exact expected output (`0x0370 ^ 0x8000 = 0x8370`).',
    vi: 'Dùng vùng nhớ tĩnh kích thước cố định (`sample_pkt[10]`, không dùng `malloc`) và kiểm chứng kết quả chính xác (`0x0370 ^ 0x8000 = 0x8370`).',
  },
];

const EXAMPLE_2_CODE = `cmake_minimum_required(VERSION 3.22)
project(l01_host_sanitizers LANGUAGES C)

option(ENABLE_SANITIZERS "Enable ASan and UBSan on host" ON)

add_library(fw_core STATIC
  src/frame_math.c
)
target_include_directories(fw_core PUBLIC include)
target_compile_features(fw_core PUBLIC c_std_11)
target_compile_options(fw_core PRIVATE
  -Wall -Wextra -Werror -Wconversion -Wsign-conversion
  -fno-omit-frame-pointer
)

add_executable(test_frame_math tests/test_frame_math.c)
target_link_libraries(test_frame_math PRIVATE fw_core)
target_compile_options(test_frame_math PRIVATE
  -Wall -Wextra -Werror -Wconversion -Wsign-conversion
  -fno-omit-frame-pointer
)

if(ENABLE_SANITIZERS)
  foreach(tgt IN ITEMS fw_core test_frame_math)
    target_compile_options(\${tgt} PRIVATE -fsanitize=address,undefined -fno-sanitize-recover=all)
    target_link_options(\${tgt} PRIVATE -fsanitize=address,undefined)
  endforeach()
endif()

enable_testing()
add_test(NAME frame_math_suite COMMAND test_frame_math)`;

const EXAMPLE_2_ANNOTATIONS = [
  {
    line: 1,
    endLine: 4,
    en: 'Pin a minimum CMake version (3.22 matches Ubuntu 22.04+ WSL2), restrict the project language to C, and expose an explicit sanitizer toggle.',
    vi: 'Khóa phiên bản CMake tối thiểu (3.22 tương thích Ubuntu 22.04+ trên WSL2), giới hạn ngôn ngữ dự án là C và mở tùy chọn bật/tắt sanitizer rõ ràng.',
  },
  {
    line: 6,
    endLine: 14,
    en: 'Isolate hardware-independent firmware code inside `fw_core` with strict C11 (`c_std_11`), all conversion warnings treated as errors (`-Werror`), and frame pointers kept intact (`-fno-omit-frame-pointer`) for clear stack traces.',
    vi: 'Cô lập mã firmware độc lập phần cứng vào thư viện `fw_core` với chuẩn C11 (`c_std_11`), biến mọi cảnh báo ép kiểu thành lỗi (`-Werror`) và giữ nguyên con trỏ khung (`-fno-omit-frame-pointer`) để in dấu vết rõ ràng.',
  },
  {
    line: 23,
    endLine: 28,
    en: 'Pass `-fsanitize=address,undefined` to BOTH compile and link options so instrumentation and runtime libraries (`libasan`/`libubsan`) match; `-fno-sanitize-recover=all` stops execution on the first UB error.',
    vi: 'Truyền `-fsanitize=address,undefined` cho CẢ bước biên dịch lẫn liên kết để mã chèn khớp với thư viện chạy (`libasan`/`libubsan`); `-fno-sanitize-recover=all` dừng ngay ở lỗi UB đầu tiên.',
  },
  {
    line: 30,
    endLine: 31,
    en: 'Register the binary with CTest so `ctest --test-dir build --output-on-failure` runs automated regression verification in one command.',
    vi: 'Đăng ký tệp chạy với CTest để lệnh `ctest --test-dir build --output-on-failure` tự động kiểm tra hồi quy chỉ bằng một câu lệnh.',
  },
];

const FIGURE_LEGEND_SYSTEM = [
  { colorVar: 'var(--wire-signal)', dashed: false, en: 'Data / Source / Test Flow', vi: 'Luồng Dữ liệu / Mã nguồn / Kiểm thử' },
  { colorVar: 'var(--wire-clock)', dashed: true, en: 'Hardware Abstraction Boundary', vi: 'Ranh giới Tách biệt Phần cứng' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Fault / Sanitizer Trap Path', vi: 'Đường Bẫy Lỗi / Sanitizer' },
];

const FIGURE_LEGEND_SHADOW = [
  { colorVar: 'var(--status-pass)', dashed: false, en: 'Valid Byte (Shadow 0x00 or 1..7)', vi: 'Byte Hợp lệ (Bóng 0x00 hoặc 1..7)' },
  { colorVar: 'var(--wire-fault)', dashed: false, en: 'Poisoned Redzone (Shadow 0xF1 / 0xF3)', vi: 'Vùng đỏ Nhiễm độc (Bóng 0xF1 / 0xF3)' },
  { colorVar: 'var(--wire-signal)', dashed: true, en: '1:8 Address Mapping (addr >> 3)', vi: 'Ánh xạ Địa chỉ 1:8 (addr >> 3)' },
];

export const content = {
  estimatedMinutes: 75,
  objectives: [
    {
      en: 'After this lesson you can explain why a self-contained WSL2 + Clang + ASan/UBSan host environment catches memory corruption and undefined behavior milliseconds after writing C code, before flashing hardware.',
      vi: 'Sau bài này bạn có thể giải thích vì sao môi trường Host độc lập WSL2 + Clang + ASan/UBSan bắt được lỗi hỏng bộ nhớ và hành vi không xác định chỉ trong vài mili-giây sau khi viết mã C, trước khi nạp xuống phần cứng.',
    },
    {
      en: 'After this lesson you can compute how AddressSanitizer (ASan) maps every 8 bytes of program RAM to 1 byte of shadow memory (`0x00`, `0x01`–`0x07`, `0xF1`–`0xF3`) and uses redzones to trap 1-byte overflows.',
      vi: 'Sau bài này bạn có thể tính được cách AddressSanitizer (ASan) ánh xạ mỗi 8 byte RAM chương trình sang 1 byte bộ nhớ bóng (`0x00`, `0x01`–`0x07`, `0xF1`–`0xF3`) và đặt vùng đỏ (redzone) để bẫy lỗi tràn 1 byte.',
    },
    {
      en: 'After this lesson you can configure and run a strict-C11 `CMake` + `Ninja` + `CTest` build inside WSL2 `ext4` with `-Wall -Wextra -Werror -Wconversion -Wsign-conversion` and active sanitizers at both `-Og` and `-O2`.',
      vi: 'Sau bài này bạn có thể cấu hình và chạy quy trình dựng C11 nghiêm ngặt bằng `CMake` + `Ninja` + `CTest` trong phân vùng `ext4` của WSL2 với `-Wall -Wextra -Werror -Wconversion -Wsign-conversion` và bật sanitizer ở cả `-Og` lẫn `-O2`.',
    },
    {
      en: 'After this lesson you can explain why `STM32F446RE` and `ESP32-S3` lack desktop shadow-memory ASan and design hardware-decoupled C11 modules that test safely on Host first.',
      vi: 'Sau bài này bạn có thể giải thích vì sao `STM32F446RE` và `ESP32-S3` không có ASan bộ nhớ bóng như máy tính và thiết kế mô-đun C11 tách biệt phần cứng để kiểm thử an toàn trên Host trước.',
    },
  ],

  backgrounds: [
    {
      titleEn: 'Bits, Bytes, RAM Addresses, and Pointers (Starting from Zero)',
      titleVi: 'Bit, Byte, Địa chỉ RAM và Con trỏ (Bắt đầu từ con số 0)',
      children: (
        <div>
          <BilingualText
            en="A bit is a single binary switch holding 0 or 1. Eight bits grouped together form 1 byte, representing numbers from 0 to 255 (written in hexadecimal as 0x00 to 0xFF)."
            vi="Một bit (bit) là một công tắc nhị phân chỉ chứa 0 hoặc 1. Tám bit ghép lại tạo thành 1 byte (byte), biểu diễn được giá trị từ 0 đến 255 (viết theo hệ thập lục phân là 0x00 đến 0xFF)."
          />
          <BilingualText
            en="Working memory (RAM) is organized like a long street of numbered 1-byte lockers: locker 0x1000, 0x1001, 0x1002, and so on. A pointer is a variable whose value is one of those locker numbers (an address)."
            vi="Bộ nhớ làm việc (RAM) được tổ chức như một dãy tủ khóa 1 byte đánh số liên tiếp: ô 0x1000, 0x1001, 0x1002, v.v. Con trỏ (pointer) là một biến lưu đúng số thứ tự của ô tủ đó (tức là một địa chỉ bộ nhớ)."
          />
          <BilingualText
            en="Crucial C behavior: if you ask C for a 16-byte array `uint8_t buf[16]` at lockers 0x1000..0x100F, C trusts you completely and does NOT insert runtime lock checks. Writing `buf[16] = 0xAA` quietly writes into locker 0x1010—which may belong to another variable right next door."
            vi="Đặc điểm then chốt của C: nếu bạn khai báo mảng 16 byte `uint8_t buf[16]` tại các ô 0x1000..0x100F, ngôn ngữ C tin tưởng tuyệt đối và KHÔNG tự chèn kiểm tra ranh giới lúc chạy. Lệnh `buf[16] = 0xAA` sẽ âm thầm ghi thẳng vào ô 0x1010 — nơi có thể đang chứa một biến khác ngay kế bên."
          />
        </div>
      ),
    },
    {
      titleEn: 'Source Code, Compilers, Machine Code, and OS Kernels',
      titleVi: 'Mã nguồn, Trình biên dịch, Mã máy và Nhân Hệ điều hành',
      children: (
        <div>
          <BilingualText
            en="Humans write C text files (`.c` and `.h` source code). A compiler (such as Clang or GCC) translates that text into binary machine instructions tailored to a specific CPU architecture—for example x86_64 on a PC versus Arm Cortex-M4 on an STM32 microcontroller."
            vi="Con người viết các tệp văn bản C (mã nguồn `.c` và `.h`). Trình biên dịch (compiler, như Clang hoặc GCC) dịch văn bản đó thành chuỗi lệnh mã máy nhị phân dành riêng cho từng kiến trúc CPU — ví dụ x86_64 trên máy tính PC so với Arm Cortex-M4 trên vi điều khiển STM32."
          />
          <BilingualText
            en="On a PC, programs run atop an operating system kernel (like the Linux kernel inside WSL2) that manages virtual memory, files, and process aborts. On a bare-metal microcontroller, there is no Linux kernel—your compiled machine code talks directly to physical RAM and hardware registers."
            vi="Trên máy tính PC, chương trình chạy trên nhân hệ điều hành (OS kernel, như nhân Linux bên trong WSL2) quản lý bộ nhớ ảo, tệp tin và ngắt tiến trình. Trên vi điều khiển chạy trần (bare-metal), không có nhân Linux — mã máy của bạn làm việc trực tiếp với RAM vật lý và thanh ghi phần cứng."
          />
        </div>
      ),
    },
    {
      titleEn: 'Stack Memory vs Heap Memory',
      titleVi: 'Bộ nhớ Ngăn xếp (Stack) và Bộ nhớ Vùng động (Heap)',
      children: (
        <div>
          <BilingualText
            en="When a C function runs, its local variables (like `uint8_t buf[10];` and `uint32_t crc_valid = 1;`) are placed automatically side by side in a fast, last-in-first-out region called the stack. When the function returns, that stack space is reclaimed automatically."
            vi="Khi một hàm C thực thi, các biến cục bộ của nó (như `uint8_t buf[10];` và `uint32_t crc_valid = 1;`) được xếp tự động cạnh nhau trong vùng nhớ nhanh theo cơ chế vào-sau-ra-trước gọi là ngăn xếp (stack). Khi hàm kết thúc, phần stack đó tự động được thu hồi."
          />
          <BilingualText
            en="By contrast, the heap is a pool where code requests variable-sized chunks manually at runtime using `malloc()` and returns them using `free()`. In strict embedded firmware (`Section 16`), runtime `malloc()` is banned because fragmenting a small RAM pool can crash a device after days of operation."
            vi="Ngược lại, vùng động (heap) là kho nhớ nơi chương trình xin cấp phát các khối kích thước tùy ý lúc chạy bằng `malloc()` và trả lại bằng `free()`. Trong firmware nhúng kỷ luật cao (`Mục 16`), `malloc()` lúc chạy bị cấm vì hiện tượng phân mảnh kho RAM nhỏ có thể làm treo thiết bị sau nhiều ngày vận hành."
          />
        </div>
      ),
    },
  ],

  whyItMatters: (
    <div>
      <BilingualText
        en="Real Firmware Problem: Imagine writing a serial packet decoder with a loop condition `for (size_t i = 0; i <= 16; i++)` instead of `i < 16`. That single extra character (`=`) writes 1 byte past a 16-byte stack array into whatever variable happens to sit at byte 16—such as a safety-interlock flag or loop counter."
        vi="Vấn đề thực tế trong Firmware: Hãy hình dung bạn viết bộ giải mã gói tin nối tiếp với điều kiện vòng lặp `for (size_t i = 0; i <= 16; i++)` thay vì `i < 16`. Ký tự `=` thừa ra đó sẽ ghi lố 1 byte vượt khỏi mảng 16 byte trên stack, đè đúng vào biến đứng ở byte thứ 16 — chẳng hạn cờ khóa an toàn hoặc biến đếm vòng lặp."
      />
      <BilingualText
        en="Without sanitizers, the microcontroller does not halt on that 1-byte overwrite; the device passes a 30-second desk test and fails unpredictably days later in the field. By keeping pure C11 logic hardware-independent and running it on a WSL2 host with Clang + ASan + UBSan first, that 1-byte bug aborts in milliseconds and points to the exact file and line."
        vi="Khi không có công cụ kiểm tra bộ nhớ (sanitizer), vi điều khiển không tự dừng ở cú ghi đè 1 byte đó; thiết bị vượt qua bài thử 30 giây trên bàn làm việc rồi treo khó hiểu ngoài hiện trường vài ngày sau. Bằng cách tách logic C11 thuần độc lập phần cứng và chạy thử trước trên máy Host WSL2 với Clang + ASan + UBSan, lỗi lố 1 byte ấy bị bắt dừng trong vài mili-giây và chỉ đích danh tệp cùng dòng mã."
      />
      <Callout
        type="info"
        titleEn="Everyday Analogy: Pressurized Glass Tank vs Sealed Ship Hull"
        titleVi="Phép so sánh đời thường: Bể kính thử áp lực so với Thân tàu hàn kín"
        en="Testing a new hydraulic valve inside a brightly lit glass water tank (`WSL2 + Clang + ASan/UBSan`) lets you spot a microscopic pinhole bubble instantly. Welding an untested valve inside a dark, sealed steel hull (`flashing straight onto an MCU`) forces you to guess why the ship slowly loses pressure weeks later."
        vi="Thử van thủy lực mới bên trong bể nước bằng kính sáng rõ (`WSL2 + Clang + ASan/UBSan`) giúp bạn thấy ngay bọt khí rò rỉ li ti. Hàn một chiếc van chưa kiểm định vào sâu trong thân tàu thép tối kín (`nạp thẳng lên vi điều khiển`) buộc bạn phải mò mẫm đoán xem vì sao tàu tụt áp nhiều tuần sau."
      />
    </div>
  ),

  coreConcept: (
    <div>
      {/* Sub-concept 4.1 */}
      <h3>
        <BilingualText
          en="4.1 Self-Contained WSL2 Host Environment & Native ext4 Filesystem"
          vi="4.1 Môi trường Host WSL2 độc lập và Hệ thống tệp ext4 gốc"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? Windows Subsystem for Linux 2 (WSL2) runs an authentic Linux kernel inside a lightweight virtual machine alongside Windows. It solves the cross-OS tooling gap: embedded teams build with Linux compilers, Clang sanitizers, CMake, Ninja, pytest, and virtual CAN networks (`vcan0`) on a Windows laptop without dual-booting or altering the Windows host registry."
        vi="Nó là gì & giải quyết vấn đề gì? Windows Subsystem for Linux 2 (WSL2) chạy một nhân Linux (Linux kernel) thật bên trong máy ảo siêu nhẹ song song với Windows. Nó giải quyết khoảng trống công cụ giữa hai hệ điều hành: kỹ sư nhúng biên dịch bằng trình biên dịch Linux, các sanitizer của Clang, CMake, Ninja, pytest và mạng CAN ảo (`vcan0`) ngay trên laptop Windows mà không cần cài song song hai hệ điều hành."
      />
      <BilingualText
        en="Layer 1 (Intuition): Think of WSL2 as a clean-room laboratory bench built inside your regular workshop. Tools on the bench follow Linux rules consistently, yet you still edit files in your Windows IDE (VS Code Remote-WSL)."
        vi="Tầng 1 (Trực giác): Hãy xem WSL2 như một bàn thí nghiệm phòng sạch đặt gọn ngay trong xưởng làm việc quen thuộc. Mọi dụng cụ trên bàn tuân theo chuẩn Linux nhất quán, trong khi bạn vẫn soạn mã bằng trình soạn thảo Windows (VS Code Remote-WSL)."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Windows Hyper-V boots a tiny utility VM running a real Linux kernel; (2) Your Ubuntu distro stores its files in a virtual disk formatted with native Linux ext4 (`~`); (3) Accessing Windows `C:\\` or `D:\\` passes through `/mnt/c` over a 9P filesystem bridge; (4) Keeping your build folder in `~/ws` (ext4) keeps builds fast and avoids line-ending friction, while separating pure C11 modules from MCU register drivers lets the same `.c` files run natively on Host."
        vi="Tầng 2 (Cơ chế): (1) Hyper-V của Windows khởi động một máy ảo tiện ích nhỏ chạy nhân Linux thật; (2) Bản Ubuntu của bạn lưu tệp trên đĩa ảo định dạng ext4 gốc (`~`); (3) Truy cập ổ `C:\\` hay `D:\\` của Windows phải đi qua `/mnt/c` qua cầu nối tệp 9P; (4) Đặt thư mục dựng trong `~/ws` (ext4) giúp biên dịch nhanh và tránh lỗi ký tự xuống dòng, đồng thời tách mô-đun C11 thuần khỏi trình điều khiển thanh ghi MCU giúp chính các tệp `.c` đó chạy gốc trên Host."
      />
      <BilingualText
        en="What goes wrong? Putting C/C++ repositories under `/mnt/c/...` or `/mnt/d/...` routes thousands of compiler `stat()` calls across the 9P bridge, slowing builds sharply and mixing Windows CRLF (`\\r\\n`) endings into shell scripts. Always store active WSL2 build trees inside `~/`."
        vi="Sai ở đâu thì hỏng? Đặt kho mã C/C++ dưới `/mnt/c/...` hoặc `/mnt/d/...` ép hàng nghìn lời gọi kiểm tra tệp `stat()` của trình biên dịch phải đi qua cầu nối 9P, làm chậm biên dịch rõ rệt và lẫn ký tự xuống dòng CRLF (`\\r\\n`) của Windows vào kịch bản shell. Luôn đặt cây mã làm việc WSL2 trong `~/`."
      />

      <DeepDiveBox
        titleEn="Deep dive: Why WSL2 enables ASan + SocketCAN (and 9P overhead)"
        titleVi="Đào sâu: Vì sao WSL2 chạy được ASan + SocketCAN (và chi phí cầu nối 9P)"
      >
        <BilingualText
          en="Unlike WSL1 (which translated Linux syscalls onto the Windows NT kernel), WSL2 executes real Linux virtual-memory `mmap` semantics needed by AddressSanitizer's multi-terabyte shadow reservation and supports Linux kernel modules such as `vcan` (`L33`). Inside WSL2, `ext4` resides inside `ext4.vhdx` mounted natively by the Linux kernel, whereas `/mnt/c` crosses a VM socket boundary per file metadata lookup."
          vi="Khác với WSL1 (vốn dịch lời gọi hệ thống Linux sang nhân Windows NT), WSL2 thực thi đúng ngữ nghĩa ánh xạ bộ nhớ ảo `mmap` của nhân Linux mà vùng nhớ bóng hàng terabyte của AddressSanitizer yêu cầu, đồng thời hỗ trợ các mô-đun nhân Linux như `vcan` (`L33`). Trong WSL2, `ext4` nằm trong tệp đĩa ảo gắn trực tiếp bởi nhân Linux, còn `/mnt/c` phải vượt qua ranh giới máy ảo ở mỗi lần tra cứu siêu dữ liệu tệp."
        />
      </DeepDiveBox>

      <Figure
        number="Fig 1"
        titleEn="Self-Contained WSL2 Host vs MCU Target Separation"
        titleVi="Tách biệt Môi trường Host WSL2 độc lập và Vi điều khiển đích"
        captionEn="Keeping hardware-independent C11 modules separate from MCU registers allows fast native builds on WSL2 ext4 (~/) with ASan/UBSan before cross-compiling for STM32F446RE or ESP32-S3."
        captionVi="Tách riêng các mô-đun C11 độc lập phần cứng khỏi thanh ghi MCU cho phép dựng nhanh trên phân vùng ext4 của WSL2 (~/) cùng ASan/UBSan trước khi biên dịch chéo cho STM32F446RE hoặc ESP32-S3."
        altEn="Architecture block diagram comparing WSL2 Ubuntu ext4 host path running Clang ASan/UBSan on pure C11 modules against cross-compilation to STM32 and ESP32 hardware drivers."
        altVi="Sơ đồ khối kiến trúc so sánh nhánh Host WSL2 Ubuntu ext4 chạy Clang ASan/UBSan trên mô-đun C11 thuần với nhánh biên dịch chéo sang driver phần cứng STM32 và ESP32."
        legend={FIGURE_LEGEND_SYSTEM}
        source={{ docId: 'MS-WSL2', title: 'Microsoft Learn: WSL2 Architecture', section: 'File system performance', status: 'Cited', url: 'https://learn.microsoft.com/en-us/windows/wsl/' }}
      >
        <svg width="700" height="250" viewBox="0 0 700 250">
          <rect x="12" y="14" width="210" height="220" rx="8" fill="var(--svg-node-bg)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <text x="24" y="36" fill="var(--text-primary)" fontSize="13" fontWeight="700">Pure C11 Core (Portable)</text>
          <rect x="26" y="52" width="182" height="44" rx="6" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="36" y="72" fill="var(--text-primary)" fontSize="11" fontWeight="700">Ring Buffer / COBS / CRC16</text>
          <text x="36" y="88" fill="var(--text-secondary)" fontSize="10">stdint.h, stdbool.h, zero malloc</text>
          <rect x="26" y="112" width="182" height="44" rx="6" fill="var(--bg-surface)" stroke="var(--wire-clock)" strokeDasharray="5 3" strokeWidth="1.8" />
          <text x="36" y="132" fill="var(--text-primary)" fontSize="11" fontWeight="700">Driver Interface (.h)</text>
          <text x="36" y="148" fill="var(--text-secondary)" fontSize="10">No stm32f4xx.h / esp_err.h</text>
          <rect x="26" y="172" width="182" height="46" rx="6" fill="var(--status-info-bg)" stroke="var(--status-info)" />
          <text x="36" y="192" fill="var(--text-primary)" fontSize="11" fontWeight="700">Host TDD Suite (CTest)</text>
          <text x="36" y="208" fill="var(--text-secondary)" fontSize="10">Boundary &amp; fault-injection tests</text>

          <line x1="222" y1="74" x2="292" y2="74" stroke="var(--wire-signal)" strokeWidth="2.5" />
          <polygon points="292,74 282,69 282,79" fill="var(--wire-signal)" />
          <line x1="222" y1="185" x2="292" y2="185" stroke="var(--wire-signal)" strokeWidth="2.5" />
          <polygon points="292,185 282,180 282,190" fill="var(--wire-signal)" />

          <rect x="296" y="14" width="390" height="104" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.8" />
          <text x="310" y="36" fill="var(--text-primary)" fontSize="13" fontWeight="700">WSL2 Ubuntu Native ext4 (~/ws)</text>
          <text x="310" y="56" fill="var(--text-secondary)" fontSize="11">Real Linux Kernel (mmap + vcan0) · Fast Ninja + CMake</text>
          <rect x="310" y="68" width="170" height="36" rx="5" fill="var(--bg-surface)" stroke="var(--wire-signal)" />
          <text x="320" y="90" fill="var(--text-primary)" fontSize="11" fontWeight="700">Clang -std=c11 -Werror</text>
          <rect x="494" y="68" width="178" height="36" rx="5" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="504" y="90" fill="var(--text-primary)" fontSize="11" fontWeight="700">ASan + UBSan Traps (ms)</text>

          <rect x="296" y="132" width="390" height="102" rx="8" fill="var(--svg-node-bg)" stroke="var(--wire-clock)" strokeDasharray="6 3" strokeWidth="1.8" />
          <text x="310" y="154" fill="var(--text-primary)" fontSize="13" fontWeight="700">Cross-Compiled Hardware Targets</text>
          <text x="310" y="174" fill="var(--text-secondary)" fontSize="11">arm-none-eabi-gcc 15.2 (-std=gnu11) -&gt; STM32F446RE (128 KB SRAM)</text>
          <text x="310" y="194" fill="var(--text-secondary)" fontSize="11">ESP-IDF v5.4 (C11) -&gt; ESP32-S3-DevKitC-1 (N16R8)</text>
          <text x="310" y="216" fill="var(--text-muted)" fontSize="10">Slow Windows /mnt/c 9P bridge avoided for build trees</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 1 */}
      <PredictBox
        id="L01-pred-1"
        promptEn="Suppose `uint8_t buf[8]` sits on the stack immediately before `uint8_t is_authenticated = 0;` in standard C compiled WITHOUT sanitizers. What happens at runtime when a bug executes `buf[8] = 1;`?"
        promptVi="Giả sử `uint8_t buf[8]` nằm trên stack ngay trước `uint8_t is_authenticated = 0;` trong mã C biên dịch KHÔNG bật sanitizer. Điều gì xảy ra lúc chạy khi một lỗi thực thi `buf[8] = 1;`?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'The compiler always refuses to compile `buf[8] = 1;`.',
            vi: 'Trình biên dịch luôn từ chối biên dịch dòng `buf[8] = 1;`.',
          },
          {
            id: 'b',
            en: 'The CPU automatically throws a hardware fault on every out-of-bounds array index.',
            vi: 'CPU tự động báo lỗi phần cứng ở mọi lần truy cập vượt chỉ số mảng.',
          },
          {
            id: 'c',
            en: 'The write lands in the adjacent byte on the stack—potentially flipping `is_authenticated` to `1` silently with zero crash.',
            vi: 'Lệnh ghi rơi vào byte kế tiếp trên stack — có thể âm thầm lật `is_authenticated` thành `1` mà không sập chương trình.',
          },
        ]}
        revealEn="Answer (c): C does not track array lengths at runtime, and CPU virtual memory hardware only guards 4 KB pages rather than individual 8-byte local variables. Without ASan redzones, `buf[8] = 1` silently overwrites neighboring memory inside the same stack page."
        revealVi="Đáp án (c): Ngôn ngữ C không theo dõi độ dài mảng lúc chạy, còn phần cứng bộ nhớ ảo của CPU chỉ bảo vệ theo trang 4 KB chứ không bảo vệ từng biến cục bộ 8 byte. Khi thiếu vùng đỏ ASan, `buf[8] = 1` âm thầm ghi đè vùng nhớ kế bên trong cùng trang stack."
      />

      {/* Sub-concept 4.2 */}
      <h3>
        <BilingualText
          en="4.2 Clang Strict C11 Front-End & UndefinedBehaviorSanitizer (UBSan)"
          vi="4.2 Bộ phân tích Clang C11 nghiêm ngặt & UndefinedBehaviorSanitizer (UBSan)"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? Clang is a C11 compiler built on LLVM, and UBSan (`-fsanitize=undefined`) is its runtime checker for language-rule violations called Undefined Behavior (UB). Together with strict warning flags (`-Wall -Wextra -Werror -Wconversion -Wsign-conversion`), they catch silent integer truncation, signedness mismatches, signed overflow, invalid shifts, and null/misaligned pointer dereferences."
        vi="Nó là gì & giải quyết vấn đề gì? Clang là trình biên dịch C11 xây dựng trên nền LLVM, còn UBSan (`-fsanitize=undefined`) là bộ kiểm tra lúc chạy đối với các vi phạm quy tắc ngôn ngữ gọi là Hành vi không xác định (Undefined Behavior — UB). Kết hợp cùng bộ cờ cảnh báo nghiêm ngặt (`-Wall -Wextra -Werror -Wconversion -Wsign-conversion`), chúng bắt được lỗi cắt cụt số nguyên âm thầm, lệch dấu, tràn số có dấu, dịch bit sai và truy cập con trỏ NULL hoặc lệch căn chỉnh."
      />
      <BilingualText
        en="Layer 1 (Intuition): Think of Clang warning flags as a structural engineer rejecting a bridge blueprint whenever a metric bolt is drawn into an imperial nut (`-Wconversion`), while UBSan is a live referee blowing the whistle the instant a player breaks a rule on the field."
        vi="Tầng 1 (Trực giác): Hãy xem các cờ cảnh báo của Clang như kỹ sư thẩm định từ chối bản vẽ cầu khi thấy bu-lông hệ mét lắp vào đai ốc hệ inch (`-Wconversion`), còn UBSan giống trọng tài thổi còi ngay tại khoảnh khắc cầu thủ phạm luật trên sân."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Clang's parser checks ISO C11 grammar (`-std=c11`) and raises diagnostics on narrowing or signed/unsigned conversions, promoted to hard failures by `-Werror`; (2) LLVM's UBSan pass inserts lightweight branch checks before risky operations (shifts, signed math, pointer alignment); (3) At runtime, if a check fails, `__ubsan_handle_*` prints the source line and halts when `-fno-sanitize-recover=all` is active; (4) Passing code then proceeds cleanly to `-O2` testing."
        vi="Tầng 2 (Cơ chế): (1) Bộ phân tích của Clang kiểm tra ngữ pháp ISO C11 (`-std=c11`) và báo lỗi nếu có ép kiểu hẹp hoặc trộn có dấu/không dấu nhờ `-Werror`; (2) Bước chèn mã UBSan của LLVM thêm các nhánh kiểm tra nhẹ trước phép toán rủi ro (dịch bit, số học có dấu, căn chỉnh con trỏ); (3) Khi chạy, nếu kiểm tra thất bại, `__ubsan_handle_*` in dòng lỗi và dừng nhờ `-fno-sanitize-recover=all`; (4) Mã sạch sau đó được kiểm thử tiếp ở mức tối ưu `-O2`."
      />
      <BilingualText
        en="What goes wrong? Without UBSan, C11 optimizers at `-O2` or `-Os` assume UB never occurs and may delete overflow checks (`if (x + 100 < x)`) or miscompile signed shifts (`1 << 31`), causing firmware to work under `-O0` debug builds and fail mysteriously in release builds."
        vi="Sai ở đâu thì hỏng? Khi thiếu UBSan, bộ tối ưu hóa ở `-O2` hoặc `-Os` mặc định rằng UB không bao giờ xảy ra nên có thể xóa bỏ phép kiểm tra tràn số (`if (x + 100 < x)`) hoặc sinh mã sai cho phép dịch bit có dấu (`1 << 31`), khiến firmware chạy đúng ở bản Debug `-O0` nhưng hỏng khó hiểu ở bản Release."
      />

      <Figure
        number="Fig 2"
        titleEn="Clang Compilation, Static Warnings, and Sanitizer Instrumentation Pipeline"
        titleVi="Chuỗi Biên dịch Clang, Cảnh báo Tĩnh và Chèn mã Sanitizer"
        captionEn="Static type/conversion checks reject issues at compile time (-Werror), while LLVM passes insert UBSan and ASan runtime guards before emitting the host test executable."
        captionVi="Kiểm tra kiểu/ép kiểu tĩnh chặn lỗi ngay lúc biên dịch (-Werror), trong khi các bước của LLVM chèn lớp bảo vệ UBSan và ASan lúc chạy trước khi xuất tệp thực thi kiểm thử trên Host."
        altEn="Pipeline flowchart showing C11 source entering Clang AST static checks, splitting to compile errors on warning, then LLVM IR ASan and UBSan instrumentation, then native test binary."
        altVi="Lưu đồ chuỗi xử lý từ mã nguồn C11 qua kiểm tra tĩnh AST của Clang, rẽ sang lỗi biên dịch nếu có cảnh báo, rồi qua bước chèn mã ASan và UBSan trong LLVM IR để tạo tệp thực thi kiểm thử."
        legend={FIGURE_LEGEND_SYSTEM}
        source={{ docId: 'CLANG-UBSAN', title: "Clang User's Manual: UBSan", section: 'UndefinedBehaviorSanitizer', status: 'Cited', url: 'https://clang.llvm.org/' }}
      >
        <svg width="700" height="205" viewBox="0 0 700 205">
          <rect x="14" y="34" width="120" height="58" rx="6" fill="var(--svg-node-bg)" stroke="var(--wire-signal)" strokeWidth="1.6" />
          <text x="26" y="58" fill="var(--text-primary)" fontSize="11" fontWeight="700">Pure C11 (.c/.h)</text>
          <text x="26" y="75" fill="var(--text-secondary)" fontSize="10">-std=c11</text>

          <line x1="134" y1="63" x2="170" y2="63" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <polygon points="170,63 161,58 161,68" fill="var(--wire-signal)" />

          <rect x="174" y="24" width="155" height="78" rx="6" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.6" />
          <text x="186" y="46" fill="var(--text-primary)" fontSize="11" fontWeight="700">Clang Front-End AST</text>
          <text x="186" y="64" fill="var(--text-secondary)" fontSize="10">-Wall -Wextra -Werror</text>
          <text x="186" y="80" fill="var(--text-secondary)" fontSize="10">-Wconversion -Wsign-conv</text>

          <line x1="251" y1="102" x2="251" y2="142" stroke="var(--wire-fault)" strokeWidth="2" />
          <polygon points="251,142 246,133 256,133" fill="var(--wire-fault)" />
          <rect x="174" y="146" width="155" height="44" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="186" y="166" fill="var(--text-primary)" fontSize="10" fontWeight="700">Compile Halt (0 ms)</text>
          <text x="186" y="180" fill="var(--text-secondary)" fontSize="9">Narrowing / sign bug blocked</text>

          <line x1="329" y1="63" x2="365" y2="63" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <polygon points="365,63 356,58 356,68" fill="var(--wire-signal)" />

          <rect x="369" y="24" width="158" height="78" rx="6" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" strokeWidth="1.6" />
          <text x="380" y="46" fill="var(--text-primary)" fontSize="11" fontWeight="700">LLVM Sanitizer Passes</text>
          <text x="380" y="64" fill="var(--text-secondary)" fontSize="10">ASan: shadow + redzones</text>
          <text x="380" y="80" fill="var(--text-secondary)" fontSize="10">UBSan: shift/overflow checks</text>

          <line x1="527" y1="63" x2="558" y2="63" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <polygon points="558,63 549,58 549,68" fill="var(--wire-signal)" />

          <rect x="562" y="24" width="124" height="78" rx="6" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="1.6" />
          <text x="572" y="46" fill="var(--text-primary)" fontSize="11" fontWeight="700">CTest Executable</text>
          <text x="572" y="64" fill="var(--text-secondary)" fontSize="10">x86_64 + libasan</text>
          <text x="572" y="80" fill="var(--text-secondary)" fontSize="10">-Og and -O2 runs</text>

          <line x1="624" y1="102" x2="624" y2="142" stroke="var(--wire-fault)" strokeWidth="2" />
          <polygon points="624,142 619,133 629,133" fill="var(--wire-fault)" />
          <rect x="530" y="146" width="156" height="44" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="540" y="166" fill="var(--text-primary)" fontSize="10" fontWeight="700">Runtime Abort + Trace</text>
          <text x="540" y="180" fill="var(--text-secondary)" fontSize="9">Exact file, line, byte offset</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 2 */}
      <PredictBox
        id="L01-pred-2"
        promptEn="AddressSanitizer uses 1 byte of shadow memory to track every 8 consecutive bytes of real RAM. Suppose `uint8_t data[13]` starts at 8-byte aligned address `0x1010` (`0x1010..0x101C`). How can the single shadow byte for `0x1018..0x101F` tell ASan that the first 5 bytes (`0x1018..0x101C`) are valid while the last 3 bytes (`0x101D..0x101F`) are poisoned?"
        promptVi="AddressSanitizer dùng 1 byte bộ nhớ bóng để theo dõi mỗi 8 byte RAM thật liên tiếp. Giả sử `uint8_t data[13]` bắt đầu tại địa chỉ căn lề 8 byte `0x1010` (`0x1010..0x101C`). Làm thế nào một byte bóng duy nhất cho khối `0x1018..0x101F` báo cho ASan biết 5 byte đầu (`0x1018..0x101C`) hợp lệ còn 3 byte cuối (`0x101D..0x101F`) bị nhiễm độc?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'A shadow byte value of `0x05` encodes "strictly the first 5 bytes in this 8-byte granule are addressable", whereas `0x00` means all 8 bytes are valid and negative values (`0xF1`–`0xFD`) mean all 8 bytes are poisoned.',
            vi: 'Giá trị byte bóng `0x05` mã hóa "đúng 5 byte đầu trong khối 8 byte này hợp lệ", còn `0x00` nghĩa là cả 8 byte hợp lệ và các giá trị âm (`0xF1`–`0xFD`) nghĩa là cả 8 byte bị nhiễm độc.',
          },
          {
            id: 'b',
            en: 'ASan splits every 8-byte granule into eight separate shadow bytes whenever an array length is not a multiple of 8.',
            vi: 'ASan tách mỗi khối 8 byte thành tám byte bóng riêng mỗi khi độ dài mảng không chia hết cho 8.',
          },
        ]}
        revealEn="Answer (a): Because valid object allocations always start on an 8-byte boundary (after any redzone), any partial granule at the tail of an object only ever has its first `k` bytes (`1 <= k <= 7`) valid. Storing `k` directly (`0x01`–`0x07`) encodes exact byte-level bounds in a single shadow byte."
        revealVi="Đáp án (a): Do vùng cấp phát hợp lệ luôn bắt đầu tại ranh giới chia hết cho 8 (sau vùng đỏ), khối 8 byte lẻ ở cuối đối tượng chỉ có `k` byte đầu tiên (`1 <= k <= 7`) là hợp lệ. Lưu thẳng số `k` (`0x01`–`0x07`) giúp mã hóa biên chính xác tới từng byte chỉ trong một byte bóng."
      />

      {/* Sub-concept 4.3 */}
      <h3>
        <BilingualText
          en="4.3 AddressSanitizer (ASan): Shadow Memory & Poisoned Redzones"
          vi="4.3 AddressSanitizer (ASan): Bộ nhớ bóng & Vùng đỏ nhiễm độc"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? AddressSanitizer (`-fsanitize=address`) is a fast memory-error detector compiled directly into your host test binary. It catches stack buffer overflows, heap overflows, global buffer overflows, use-after-free, and stack-use-after-return—bugs that standard C compilers cannot see statically."
        vi="Nó là gì & giải quyết vấn đề gì? AddressSanitizer (`-fsanitize=address`) là bộ phát hiện lỗi bộ nhớ tốc độ cao được biên dịch thẳng vào tệp kiểm thử trên Host. Nó bắt lỗi tràn bộ đệm stack, tràn heap, tràn biến toàn cục, dùng vùng nhớ đã giải phóng (use-after-free) và dùng con trỏ stack sau khi hàm thoát — những lỗi mà trình biên dịch C thông thường không thấy được ở bước tĩnh."
      />
      <BilingualText
        en="Layer 1 (Intuition): Imagine every storage crate (`uint8_t pkt[10]`) sitting on a warehouse floor surrounded by a strip of freshly painted red alarm paint (`redzone`). A security booth keeps a 1:8 scale floorplan (`shadow memory`). Before any worker picks up or drops a box, the booth checks the 1:8 map: stepping even 1 byte onto red paint sets off the siren immediately."
        vi="Tầng 1 (Trực giác): Hãy tưởng tượng mỗi kiện hàng (`uint8_t pkt[10]`) đặt trên sàn kho đều có dải sơn đỏ báo động bao quanh (`vùng đỏ — redzone`). Phòng bảo vệ giữ một sơ đồ thu nhỏ tỉ lệ 1:8 (`bộ nhớ bóng — shadow memory`). Trước khi bất kỳ công nhân nào nhấc hoặc đặt hàng, phòng bảo vệ tra sơ đồ 1:8: bước lố dù chỉ 1 byte lên dải sơn đỏ sẽ kích hoạt còi báo động ngay lập tức."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) At compile time, ASan pads local arrays, globals, and heap blocks with poisoned redzone bytes; (2) Every 8 bytes of real RAM map to 1 byte in shadow memory via `(addr >> 3) + ShadowOffset`; (3) Shadow `0x00` means all 8 bytes are valid, `1..7` means the first `k` bytes are valid, and `0xF1` (left redzone) / `0xF3` (right redzone) / `0xFD` (freed) mean poisoned; (4) Before every load/store, injected instructions inspect the shadow byte; (5) Any mismatch aborts immediately and prints the shadow neighborhood and frame-pointer backtrace."
        vi="Tầng 2 (Cơ chế): (1) Lúc biên dịch, ASan đệm quanh mảng cục bộ, biến toàn cục và khối heap bằng các byte vùng đỏ nhiễm độc; (2) Mỗi 8 byte RAM thật ánh xạ sang 1 byte bộ nhớ bóng qua công thức `(addr >> 3) + ShadowOffset`; (3) Giá trị bóng `0x00` nghĩa là cả 8 byte hợp lệ, `1..7` nghĩa là `k` byte đầu hợp lệ, còn `0xF1` (vùng đỏ trái) / `0xF3` (vùng đỏ phải) / `0xFD` (đã giải phóng) nghĩa là nhiễm độc; (4) Trước mỗi lệnh đọc/ghi, mã chèn kiểm tra byte bóng tương ứng; (5) Mọi sai lệch đều dừng ngay và in bản đồ bóng lân cận kèm dấu vết ngăn xếp."
      />
      <BilingualText
        en="What goes wrong? Two pitfalls happen in practice: (1) Forgetting `-g -fno-omit-frame-pointer` hides function names and line numbers in traces; (2) Running only a single happy-path test leaves untested branches unexecuted—ASan checks ONLY the memory accesses that actually execute during a run."
        vi="Sai ở đâu thì hỏng? Có hai cái bẫy phổ biến: (1) Quên cờ `-g -fno-omit-frame-pointer` làm dấu vết bị mất tên hàm và số dòng; (2) Chỉ chạy một ca thử đường thẳng (happy path) khiến các nhánh lỗi chưa chạy tới — ASan CHỈ kiểm tra những lần truy cập bộ nhớ thực sự được thực thi khi chạy test."
      />

      <Figure
        number="Fig 3"
        titleEn="ASan 1:8 Shadow Mapping for uint8_t pkt[10] at 0x1010..0x1019"
        titleVi="Ánh xạ Bộ nhớ bóng 1:8 của ASan cho uint8_t pkt[10] tại 0x1010..0x1019"
        captionEn="10 bytes fill the first 8-byte granule (0x1010..0x1017 -> shadow 0x00) and 2 bytes of the second granule (0x1018..0x101F -> shadow 0x02). Accessing pkt[10] at 0x101A checks (2 + 1) > 2 and traps immediately."
        captionVi="10 byte lấp đầy khối 8 byte đầu (0x1010..0x1017 -> bóng 0x00) và 2 byte đầu khối thứ hai (0x1018..0x101F -> bóng 0x02). Truy cập pkt[10] tại 0x101A kiểm tra (2 + 1) > 2 và bẫy ngay lập tức."
        altEn="Memory map diagram showing stack bytes 0x1000 to 0x102F divided into 8-byte granules mapped 8-to-1 to shadow bytes 0xF1, 0xF1, 0x00, 0x02, 0xF3, 0xF3."
        altVi="Sơ đồ bản đồ bộ nhớ từ 0x1000 đến 0x102F chia thành các khối 8 byte ánh xạ 8-sang-1 tới các byte bóng 0xF1, 0xF1, 0x00, 0x02, 0xF3, 0xF3."
        legend={FIGURE_LEGEND_SHADOW}
        source={{ docId: 'CLANG-ASAN', title: 'Clang AddressSanitizer Documentation', section: 'Algorithm & Shadow Memory', status: 'Cited', url: 'https://clang.llvm.org/' }}
      >
        <svg width="700" height="230" viewBox="0 0 700 230">
          <text x="16" y="24" fill="var(--text-primary)" fontSize="12" fontWeight="700">Real Stack RAM (8-byte granules, 48 bytes shown)</text>

          <rect x="16" y="36" width="108" height="58" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="24" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1000..0x1007</text>
          <text x="24" y="74" fill="var(--text-secondary)" fontSize="10">Left Redzone (8B)</text>

          <rect x="128" y="36" width="108" height="58" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="136" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1008..0x100F</text>
          <text x="136" y="74" fill="var(--text-secondary)" fontSize="10">Left Redzone (8B)</text>

          <rect x="240" y="36" width="108" height="58" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="248" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1010..0x1017</text>
          <text x="248" y="74" fill="var(--text-secondary)" fontSize="10">pkt[0..7] (8B valid)</text>

          <rect x="352" y="36" width="108" height="58" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="360" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1018..0x101F</text>
          <text x="360" y="74" fill="var(--text-secondary)" fontSize="10">pkt[8..9] + 6B pad</text>

          <rect x="464" y="36" width="108" height="58" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="472" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1020..0x1027</text>
          <text x="472" y="74" fill="var(--text-secondary)" fontSize="10">Right Redzone (8B)</text>

          <rect x="576" y="36" width="108" height="58" rx="4" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="584" y="56" fill="var(--text-primary)" fontSize="10" fontWeight="700">0x1028..0x102F</text>
          <text x="584" y="74" fill="var(--text-secondary)" fontSize="10">Right Redzone (8B)</text>

          {[70, 182, 294, 406, 518, 630].map((cx, i) => (
            <g key={i}>
              <line x1={cx} y1="94" x2={cx} y2="140" stroke="var(--wire-signal)" strokeDasharray="4 3" strokeWidth="1.6" />
              <polygon points={`${cx},140 ${cx - 4},132 ${cx + 4},132`} fill="var(--wire-signal)" />
            </g>
          ))}

          <text x="16" y="132" fill="var(--text-primary)" fontSize="12" fontWeight="700">Shadow Memory (1 byte per 8 RAM bytes: (addr &gt;&gt; 3) + ShadowOffset)</text>

          {[
            { x: 16, val: '0xF1', desc: 'Stack Left RZ', bg: 'var(--status-danger-bg)', stroke: 'var(--wire-fault)' },
            { x: 128, val: '0xF1', desc: 'Stack Left RZ', bg: 'var(--status-danger-bg)', stroke: 'var(--wire-fault)' },
            { x: 240, val: '0x00', desc: 'All 8B valid', bg: 'var(--status-pass-bg)', stroke: 'var(--status-pass)' },
            { x: 352, val: '0x02', desc: 'First 2B valid', bg: 'var(--status-info-bg)', stroke: 'var(--wire-signal)' },
            { x: 464, val: '0xF3', desc: 'Stack Right RZ', bg: 'var(--status-danger-bg)', stroke: 'var(--wire-fault)' },
            { x: 576, val: '0xF3', desc: 'Stack Right RZ', bg: 'var(--status-danger-bg)', stroke: 'var(--wire-fault)' },
          ].map((cell, idx) => (
            <g key={idx}>
              <rect x={cell.x} y="144" width="108" height="48" rx="4" fill={cell.bg} stroke={cell.stroke} />
              <text x={cell.x + 12} y="164" fill="var(--text-primary)" fontSize="12" fontWeight="800">{cell.val}</text>
              <text x={cell.x + 12} y="182" fill="var(--text-secondary)" fontSize="10">{cell.desc}</text>
            </g>
          ))}

          <text x="16" y="216" fill="var(--wire-fault)" fontSize="11" fontWeight="700">Trap example: pkt[10] @ 0x101A -&gt; (0x101A &amp; 7) + 1 = 3 &gt; shadow(0x02) -&gt; ABORT</text>
        </svg>
      </Figure>

      <Figure
        number="Fig 4"
        titleEn="Illustrative Edit-Compile-Verify Loop Time: Host WSL2 vs Target Flash"
        titleVi="Thời gian vòng lặp Sửa-Biên dịch-Kiểm chứng (Minh họa): Host WSL2 so với Nạp Chip"
        captionEn="Testing decoupled C11 modules in WSL2 (Ninja incremental build + CTest + ASan) takes sub-second feedback cycles compared to multi-second MCU cross-build, SWD flashing, and manual UART inspection."
        captionVi="Kiểm thử mô-đun C11 tách lớp trong WSL2 (dựng gia tăng Ninja + CTest + ASan) cho phản hồi dưới 1 giây so với chu kỳ nhiều giây để biên dịch chéo, nạp SWD và đọc UART trên mạch thật."
        altEn="Horizontal bar chart with labeled seconds axis comparing illustrative 0.3s WSL2 Host ASan loop against 20s MCU SWD flash loop."
        altVi="Biểu đồ cột ngang có trục đơn vị giây so sánh vòng lặp WSL2 Host ASan minh họa 0,3 giây với vòng lặp nạp SWD lên MCU khoảng 20 giây."
        legend={[
          { colorVar: 'var(--status-pass)', dashed: false, en: 'WSL2 Host Incremental Test Loop (~0.3 s illustrative)', vi: 'Vòng lặp Kiểm thử WSL2 Host (~0,3 giây minh họa)' },
          { colorVar: 'var(--wire-clock)', dashed: false, en: 'MCU Build + SWD Flash + Reset Loop (~20 s illustrative)', vi: 'Vòng lặp Dựng + Nạp SWD + Reset MCU (~20 giây minh họa)' },
        ]}
        source={{ docId: 'CMAKE-DOCS', title: 'CMake & CTest Documentation', section: 'CTest', status: 'Verify', url: 'https://cmake.org/' }}
      >
        <svg width="700" height="175" viewBox="0 0 700 175">
          <line x1="210" y1="24" x2="210" y2="132" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="210" y1="132" x2="660" y2="132" stroke="var(--border-strong)" strokeWidth="1.5" />
          {[0, 5, 10, 15, 20].map((sec) => {
            const x = 210 + (sec / 20) * 420;
            return (
              <g key={sec}>
                <line x1={x} y1="132" x2={x} y2="138" stroke="var(--border-strong)" />
                <text x={x - 8} y="154" fill="var(--text-secondary)" fontSize="11">{sec}s</text>
              </g>
            );
          })}
          <text x="390" y="169" fill="var(--text-muted)" fontSize="11">Cycle Duration (seconds, illustrative)</text>

          <text x="16" y="60" fill="var(--text-primary)" fontSize="11" fontWeight="700">WSL2 + Clang + ASan</text>
          <rect x="210" y="42" width="10" height="28" rx="3" fill="var(--status-pass)" />
          <text x="228" y="60" fill="var(--text-primary)" fontSize="11">~0.3 s (catches 1B OOB immediately)</text>

          <text x="16" y="106" fill="var(--text-primary)" fontSize="11" fontWeight="700">MCU Build + SWD Flash</text>
          <rect x="210" y="88" width="420" height="28" rx="3" fill="var(--wire-clock)" />
          <text x="222" y="106" fill="#ffffff" fontSize="11" fontWeight="700">~20 s (no 1:8 shadow map on chip)</text>
        </svg>
      </Figure>
    </div>
  ),

  deepDive: {
    titleEn: 'Deep dive: Exact ASan check formula, shadow byte table, and overhead',
    titleVi: 'Đào sâu: Công thức kiểm tra ASan, bảng mã byte bóng và chi phí hiệu năng',
    children: (
      <div>
        <BilingualText
          en="Before every memory access of N bytes (where N is 1, 2, or 4) at address `Addr`, Clang's AddressSanitizer pass injects the following check (inline or via runtime call):"
          vi="Trước mọi phép truy cập bộ nhớ N byte (với N là 1, 2 hoặc 4) tại địa chỉ `Addr`, bước chèn mã AddressSanitizer của Clang thêm phép kiểm tra sau (trực tiếp hoặc qua hàm runtime):"
        />
        <pre className="code-lines" style={{ padding: 'var(--space-3)' }}>
          <code>{`uint8_t *ShadowAddr = (uint8_t *)(((uintptr_t)Addr >> 3) + ShadowOffset);
int8_t k = (int8_t)(*ShadowAddr);
if (k != 0) {
  if ((int8_t)(((uintptr_t)Addr & 7u) + N) > k) {
    __asan_report_error(Addr, N);
  }
}`}</code>
        </pre>
        <div style={{ margin: 'var(--space-2) 0' }}>
          <SourceTag docId="CLANG-ASAN" title="Clang AddressSanitizer Documentation" section="Instrumentation Algorithm" status="Cited" url="https://clang.llvm.org/" />
        </div>
        <BilingualText
          en="Notice why signed comparison (`int8_t`) matters: redzone markers such as `0xF1` (-15) and `0xF3` (-13) are negative when read as `int8_t`, so `(Addr & 7) + N` (which is positive, >= 1) is always greater than `k`, triggering an immediate abort."
          vi="Hãy để ý vì sao phép so sánh có dấu (`int8_t`) lại quan trọng: các mã vùng đỏ như `0xF1` (-15) và `0xF3` (-13) mang giá trị âm khi đọc theo `int8_t`, nên `(Addr & 7) + N` (luôn dương >= 1) luôn lớn hơn `k`, kích hoạt dừng chương trình tức thì."
        />
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Shadow Byte</th>
                <th><BilingualText en="Meaning" vi="Ý nghĩa" inline /></th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>0x00</code></td>
                <td><BilingualText en="All 8 bytes in the granule are addressable." vi="Cả 8 byte trong khối đều hợp lệ để đọc/ghi." inline /></td>
                <td><SourceTag docId="CLANG-ASAN" title="ASan Shadow Encoding" status="Cited" /></td>
              </tr>
              <tr>
                <td><code>0x01..0x07</code></td>
                <td><BilingualText en="Only the first k bytes of the 8-byte granule are addressable." vi="Chỉ k byte đầu tiên của khối 8 byte là hợp lệ." inline /></td>
                <td><SourceTag docId="CLANG-ASAN" title="ASan Shadow Encoding" status="Cited" /></td>
              </tr>
              <tr>
                <td><code>0xF1 / 0xF2 / 0xF3</code></td>
                <td><BilingualText en="Stack left / mid / right redzone (poisoned)." vi="Vùng đỏ trái / giữa / phải trên stack (nhiễm độc)." inline /></td>
                <td><SourceTag docId="LLVM-ASAN" title="ASan Algorithm Wiki" status="Verify" /></td>
              </tr>
              <tr>
                <td><code>0xF5 / 0xF8</code></td>
                <td><BilingualText en="Stack use-after-return / stack use-after-scope." vi="Dùng biến stack sau khi hàm thoát / ngoài phạm vi khối." inline /></td>
                <td><SourceTag docId="LLVM-ASAN" title="ASan Algorithm Wiki" status="Verify" /></td>
              </tr>
              <tr>
                <td><code>0xFA / 0xFD</code></td>
                <td><BilingualText en="Heap left redzone / freed heap region." vi="Vùng đỏ trái trên heap / vùng heap đã giải phóng." inline /></td>
                <td><SourceTag docId="LLVM-ASAN" title="ASan Algorithm Wiki" status="Verify" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <BilingualText
          en="Overhead & Backtraces: On 64-bit Linux, ASan typically introduces ~2x CPU slowdown (Verify exact benchmark for your workload) and reserves ~16 TB of virtual address space (`1/8` of 128 TB user space) lazily backed by physical pages only as touched. Compiling with `-fno-omit-frame-pointer` keeps stack frames linked via the frame pointer register so ASan prints fast, complete backtraces."
          vi="Chi phí & Dấu vết ngăn xếp: Trên Linux 64-bit, ASan thường làm chậm CPU khoảng ~2 lần (Verify số đo thực tế trên bài toán của bạn) và đặt chỗ ~16 TB không gian địa chỉ ảo (`1/8` của 128 TB vùng người dùng), chỉ cấp trang RAM vật lý khi thực sự chạm tới. Biên dịch kèm `-fno-omit-frame-pointer` giữ các khung ngăn xếp nối chuỗi qua thanh ghi frame pointer để ASan in dấu vết đầy đủ và nhanh."
        />
      </div>
    ),
  },

  figures: [],

  keyTerms: [
    {
      term: 'WSL2 (Windows Subsystem for Linux 2)',
      en: 'A lightweight virtualized Linux kernel running inside Windows that provides native POSIX system calls, virtual memory mapping, and ext4 storage.',
      vi: 'Nhân Linux chạy trong máy ảo siêu nhẹ ngay trên Windows, cung cấp đầy đủ lời gọi hệ thống POSIX, ánh xạ bộ nhớ ảo và lưu trữ ext4 gốc.',
    },
    {
      term: 'Clang',
      en: 'An LLVM-based C/C++ compiler front-end prized for clear diagnostic messages, strict warning flags, and first-class sanitizer integration.',
      vi: 'Trình biên dịch C/C++ trên nền LLVM nổi bật nhờ thông báo lỗi rõ ràng, bộ cờ cảnh báo nghiêm ngặt và tích hợp sanitizer hoàn chỉnh.',
    },
    {
      term: 'ISO C11 (-std=c11)',
      en: 'The 2011 ISO C language standard used across this course for portable, deterministic embedded firmware.',
      vi: 'Chuẩn ngôn ngữ C năm 2011 của ISO dùng xuyên suốt khóa học cho firmware nhúng khả chuyển và tất định.',
    },
    {
      term: 'Undefined Behavior (UB)',
      en: 'Operations for which the C11 standard imposes no requirements (such as out-of-bounds access, signed overflow, or `1 << 31` on 32-bit `int`), allowing optimizers to produce unexpected machine code.',
      vi: 'Các thao tác mà chuẩn C11 không quy định kết quả (như vượt biên mảng, tràn số có dấu hoặc `1 << 31` trên `int` 32-bit), cho phép trình tối ưu sinh ra mã máy khó lường.',
    },
    {
      term: 'AddressSanitizer (ASan)',
      en: 'A compiler-injected runtime detector (`-fsanitize=address`) using 1:8 shadow memory and redzones to catch spatial and temporal memory errors.',
      vi: 'Bộ phát hiện lỗi bộ nhớ lúc chạy được trình biên dịch chèn vào (`-fsanitize=address`), dùng bộ nhớ bóng 1:8 và vùng đỏ để bắt lỗi vượt biên và vòng đời bộ nhớ.',
    },
    {
      term: 'UndefinedBehaviorSanitizer (UBSan)',
      en: 'A runtime checker (`-fsanitize=undefined`) that traps signed integer overflow, invalid bit shifts, division by zero, and misaligned pointer accesses.',
      vi: 'Bộ kiểm tra lúc chạy (`-fsanitize=undefined`) giúp bẫy tràn số nguyên có dấu, dịch bit sai, chia cho 0 và truy cập con trỏ lệch căn chỉnh.',
    },
    {
      term: 'Shadow Memory',
      en: 'Metadata memory where 1 byte encodes the addressability of 8 consecutive bytes of application RAM via `(addr >> 3) + ShadowOffset`.',
      vi: 'Bộ nhớ siêu dữ liệu mà 1 byte mã hóa tính hợp lệ truy cập của 8 byte RAM chương trình liên tiếp theo công thức `(addr >> 3) + ShadowOffset`.',
    },
    {
      term: 'Redzone',
      en: 'Extra poisoned guard bytes placed around stack arrays, globals, and heap allocations so any 1-byte overflow triggers an immediate ASan abort.',
      vi: 'Các byte bảo vệ nhiễm độc đặt quanh mảng stack, biến toàn cục và khối heap để bất kỳ cú tràn 1 byte nào cũng làm ASan dừng ngay lập tức.',
    },
    {
      term: 'Frame Pointer (-fno-omit-frame-pointer)',
      en: 'A CPU register tracking the base of each active function stack frame so sanitizers can unwind clean, human-readable call stacks.',
      vi: 'Thanh ghi CPU giữ địa chỉ gốc của mỗi khung hàm trên ngăn xếp để sanitizer lần ngược và in ra dấu vết lời gọi hàm rõ ràng.',
    },
    {
      term: 'CMake & Ninja',
      en: 'Cross-platform build-system generator (`CMake`) paired with a fast parallel build executor (`Ninja`) used for both host tests and STM32/ESP32 firmware.',
      vi: 'Công cụ sinh cấu hình dựng đa nền tảng (`CMake`) kết hợp trình thực thi dựng song song tốc độ cao (`Ninja`), dùng cho cả test trên Host lẫn firmware STM32/ESP32.',
    },
    {
      term: 'CTest',
      en: 'CMake’s built-in test runner that executes registered unit test binaries and reports pass/fail status cleanly in CI and terminal.',
      vi: 'Trình chạy kiểm thử tích hợp sẵn của CMake, thực thi các tệp test đã đăng ký và báo cáo Đạt/Trượt gọn gàng trên terminal lẫn CI.',
    },
    {
      term: 'Hardware-Decoupled Module',
      en: 'A pure C11 source file containing zero microcontroller register headers so it can be compiled and verified identically on PC and target MCU.',
      vi: 'Tệp mã nguồn C11 thuần không chứa header thanh ghi vi điều khiển, giúp biên dịch và kiểm chứng giống hệt nhau trên PC và vi điều khiển đích.',
    },
  ],

  workedExamples: [
    {
      titleEn: 'Example 1 (Simplest): Strict C11 Checksum Helper Tested with ASan + UBSan',
      titleVi: 'Ví dụ 1 (Mức cơ bản): Hàm tính tổng kiểm tra C11 nghiêm ngặt kiểm thử với ASan + UBSan',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en={
              <>
                This minimal <GlossaryTerm term="Hardware-Decoupled Module" enDef="Pure C11 code with zero MCU headers." viDef="Mã C11 thuần không chứa header vi điều khiển.">hardware-decoupled</GlossaryTerm> helper runs identically on WSL2 Clang and STM32/ESP32. Notice how changing <code>i &lt; len</code> to <code>i &lt;= len</code> or removing the <code>u</code> suffix on <code>1u &lt;&lt; 15</code> immediately triggers ASan or UBSan.
              </>
            }
            vi={
              <>
                Hàm hỗ trợ <GlossaryTerm term="Hardware-Decoupled Module" enDef="Pure C11 code with zero MCU headers." viDef="Mã C11 thuần không chứa header vi điều khiển.">tách biệt phần cứng</GlossaryTerm> này chạy giống hệt nhau trên WSL2 Clang và STM32/ESP32. Hãy để ý rằng đổi <code>i &lt; len</code> thành <code>i &lt;= len</code> hoặc bỏ hậu tố <code>u</code> trên <code>1u &lt;&lt; 15</code> sẽ kích hoạt ngay ASan hoặc UBSan.
              </>
            }
          />
        </div>
      ),
      code: {
        titleEn: 'src/frame_math.c',
        titleVi: 'src/frame_math.c',
        language: 'C11',
        toolchain: 'Clang on WSL2 Ubuntu (-std=c11 -O1 -g -fno-omit-frame-pointer -Wall -Wextra -Werror -Wconversion -Wsign-conversion -fsanitize=address,undefined) [version not verified]',
        level: 'Host-portable C11',
        code: EXAMPLE_1_CODE,
        annotations: EXAMPLE_1_ANNOTATIONS,
      },
    },
    {
      titleEn: 'Example 2 (Realistic): Reproducible CMake + Ninja + CTest Sanitizer Harness',
      titleVi: 'Ví dụ 2 (Thực tế): Khung dựng CMake + Ninja + CTest có bật Sanitizer tái lập được',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="Production embedded repositories enforce warnings and sanitizers inside `CMakeLists.txt` rather than relying on developers typing long flags manually. This exact structure carries forward into L04 (Host TDD) and Gate 1."
            vi="Các kho mã firmware chuẩn sản phẩm ép buộc cờ cảnh báo và sanitizer ngay trong `CMakeLists.txt` thay vì dựa vào việc lập trình viên tự gõ tay các cờ dài dòng. Đúng cấu trúc này sẽ dùng tiếp ở bài L04 (Host TDD) và Gate 1."
          />
        </div>
      ),
      code: {
        titleEn: 'CMakeLists.txt',
        titleVi: 'CMakeLists.txt',
        language: 'CMake',
        toolchain: 'CMake >= 3.22 + Ninja + Clang C11 [version not verified]',
        level: 'Host Build System',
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
            <BilingualText en="1. Building inside `/mnt/c/...` instead of WSL2 `ext4` (`~/...`)" vi="1. Dựng dự án bên trong `/mnt/c/...` thay vì phân vùng `ext4` (`~/...`) của WSL2" inline />
          </strong>
          <BilingualText
            en="Crossing the 9P filesystem bridge slows CMake/Ninja metadata lookups dramatically and risks CRLF line-ending errors in shell scripts. Keep active Linux build directories under `~/`."
            vi="Đi qua cầu nối tệp 9P làm chậm tra cứu tệp của CMake/Ninja đáng kể và dễ gây lỗi xuống dòng CRLF cho script. Luôn đặt thư mục dựng Linux trong `~/`."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="2. Omitting `-g -fno-omit-frame-pointer`" vi="2. Quên cờ `-g -fno-omit-frame-pointer`" inline />
          </strong>
          <BilingualText
            en="Without debug symbols and frame pointers, ASan reports raw hexadecimal instruction addresses instead of exact function names and source line numbers."
            vi="Nếu thiếu ký hiệu gỡ lỗi và con trỏ khung ngăn xếp, ASan chỉ in địa chỉ thập lục phân thô thay vì tên hàm và số dòng mã nguồn."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="3. Treating '0 ASan errors on 1 happy-path input' as proof of safety" vi="3. Coi '0 lỗi ASan với 1 đầu vào chuẩn' là bằng chứng sạch lỗi hoàn toàn" inline />
          </strong>
          <BilingualText
            en="ASan is a dynamic runtime check: it verifies only code paths and buffer offsets actually executed. You still must write boundary, empty, full, and fault-injection tests (L04)."
            vi="ASan là bộ kiểm tra động lúc chạy: nó chỉ kiểm chứng những nhánh lệnh và chỉ số bộ đệm thực sự được chạy qua. Bạn vẫn phải viết ca kiểm thử biên, rỗng, đầy và tiêm lỗi (bài L04)."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="4. Including MCU headers (`stm32f4xx.h` / `driver/gpio.h`) in core logic" vi="4. Nhúng header vi điều khiển (`stm32f4xx.h` / `driver/gpio.h`) vào logic lõi" inline />
          </strong>
          <BilingualText
            en="Mixing hardware registers directly into parsers or state machines blocks Host Clang compilation completely, forfeiting ASan/UBSan protection."
            vi="Trộn thanh ghi phần cứng trực tiếp vào bộ phân tích gói hoặc máy trạng thái sẽ chặn hoàn toàn khả năng biên dịch bằng Clang trên Host, mất đi lớp bảo vệ của ASan/UBSan."
          />
        </li>
        <li>
          <strong>
            <BilingualText en="5. Testing only at `-O0` and skipping `-O2` + sanitizers" vi="5. Chỉ kiểm thử ở mức `-O0` và bỏ qua `-O2` kèm sanitizer" inline />
          </strong>
          <BilingualText
            en="Certain UB bugs (such as signed overflow checks deleted by dead-code elimination) manifest only under `-O2` or `-Os`. Test both `-Og` and `-O2` before shipping."
            vi="Một số lỗi UB (như kiểm tra tràn số có dấu bị loại bỏ khi tối ưu) chỉ lộ ra ở `-O2` hoặc `-Os`. Hãy kiểm thử cả `-Og` lẫn `-O2` trước khi chốt mã."
          />
        </li>
      </ol>
    </div>
  ),

  recapBullets: [
    {
      en: 'Keep pure C11 logic free of MCU register headers so WSL2 Clang + ASan + UBSan can verify it in milliseconds before flashing.',
      vi: 'Giữ logic C11 thuần tách khỏi header thanh ghi vi điều khiển để WSL2 Clang + ASan + UBSan kiểm chứng trong vài mili-giây trước khi nạp chip.',
    },
    {
      en: 'Store WSL2 build trees inside native ext4 (`~/...`), never under `/mnt/c/...`, for speed and clean POSIX behavior.',
      vi: 'Đặt cây thư mục dựng WSL2 trên phân vùng ext4 gốc (`~/...`), không đặt dưới `/mnt/c/...`, để đạt tốc độ cao và chuẩn POSIX sạch.',
    },
    {
      en: 'ASan encodes 8 RAM bytes into 1 shadow byte (`0x00` valid, `0x01..0x07` partial prefix, `0xF1..0xFD` poisoned) to trap 1-byte overflows immediately.',
      vi: 'ASan mã hóa 8 byte RAM sang 1 byte bóng (`0x00` hợp lệ, `0x01..0x07` hợp lệ phần đầu, `0xF1..0xFD` nhiễm độc) để bẫy lỗi tràn 1 byte tức thì.',
    },
    {
      en: 'Combine `-Wall -Wextra -Werror -Wconversion -Wsign-conversion` with `-fsanitize=address,undefined` at both `-Og` and `-O2`.',
      vi: 'Kết hợp `-Wall -Wextra -Werror -Wconversion -Wsign-conversion` với `-fsanitize=address,undefined` ở cả `-Og` lẫn `-O2`.',
    },
    {
      en: 'Microcontrollers (`STM32F446RE`, `ESP32-S3`) lack desktop shadow-memory ASan, so host verification is your first line of defense.',
      vi: 'Vi điều khiển (`STM32F446RE`, `ESP32-S3`) không có ASan bộ nhớ bóng như máy tính, nên kiểm chứng trên Host là phòng tuyến đầu tiên.',
    },
  ],

  cheatSheet: (
    <div>
      <h3 style={{ marginTop: 0 }}>
        <BilingualText en="One-Screen Reference Sheet (L01)" vi="Bảng tra nhanh một màn hình (L01)" inline />
      </h3>
      <pre className="code-lines" style={{ padding: 'var(--space-3)' }}>
        <code>{`# Configure + Build + Run in WSL2 (native ext4 ~)
CC=clang cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=RelWithDebInfo -DENABLE_SANITIZERS=ON
cmake --build build
ASAN_OPTIONS=detect_leaks=1:abort_on_error=1:strict_string_checks=1 \\
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 \\
ctest --test-dir build --output-on-failure

# Strict C11 Flags
-std=c11 -O1 -g -fno-omit-frame-pointer -Wall -Wextra -Werror -Wconversion -Wsign-conversion
-fsanitize=address,undefined -fno-sanitize-recover=all

# Shadow Byte Legend (1 shadow byte = 8 RAM bytes at (addr >> 3) + ShadowOffset)
0x00       -> All 8 bytes valid
0x01..0x07 -> Only first k bytes valid
0xF1/0xF3  -> Stack Left / Right Redzone (poisoned)`}</code>
      </pre>
    </div>
  ),

  sources: [
    {
      docId: 'CLANG-ASAN',
      title: "Clang Compiler User's Manual — AddressSanitizer",
      section: 'Usage, options, and shadow memory algorithm',
      status: 'Cited',
      url: 'https://clang.llvm.org/',
    },
    {
      docId: 'CLANG-UBSAN',
      title: "Clang Compiler User's Manual — UndefinedBehaviorSanitizer",
      section: 'Available checks and -fno-sanitize-recover',
      status: 'Cited',
      url: 'https://clang.llvm.org/',
    },
    {
      docId: 'ISO-C11',
      title: 'ISO/IEC 9899:2011 Programming Languages — C',
      section: 'Section 3.4.3 (Undefined behavior) & Section 6.5.7 (Bitwise shift operators)',
      status: 'Cited',
      url: 'https://www.open-std.org/jtc1/sc22/wg14/',
    },
    {
      docId: 'MS-WSL2',
      title: 'Microsoft Learn — Windows Subsystem for Linux Documentation',
      section: 'Comparing WSL versions & file system performance',
      status: 'Cited',
      url: 'https://learn.microsoft.com/en-us/windows/wsl/',
    },
    {
      docId: 'CMAKE-DOCS',
      title: 'CMake & CTest Official Documentation',
      section: 'target_compile_options, target_compile_features, CTest',
      status: 'Cited',
      url: 'https://cmake.org/',
    },
    {
      docId: 'DS10693',
      title: 'STM32F446xC/E Datasheet',
      section: 'Memory map (512 KB Flash, 128 KB SRAM)',
      status: 'Cited',
      url: 'https://www.st.com/',
    },
    {
      docId: 'PM0214',
      title: 'STM32 Cortex-M4 MCUs and MPUs Programming Manual',
      section: 'Memory model & optional MPU (no virtual-memory MMU)',
      status: 'Cited',
      url: 'https://www.st.com/',
    },
    {
      docId: 'GCC-15',
      title: 'GNU Compiler Collection (GCC 15 Release Notes)',
      section: 'Default -std=gnu23 mode requiring explicit -std=gnu11 for legacy CMSIS',
      status: 'Verify',
      url: 'https://gcc.gnu.org/',
    },
    {
      docId: 'ESP-IDF-DOCS',
      title: 'ESP-IDF Programming Guide v5.4',
      section: 'Heap memory debugging, stack protection, Linux host target',
      status: 'Verify',
      url: 'https://docs.espressif.com/',
    },
  ],

  itemsToVerify: [
    {
      en: 'Verify exact `clang --version`, `cmake --version`, and `ninja --version` installed inside your local WSL2 Ubuntu distribution (`clang >= 14` recommended).',
      vi: 'Kiểm tra phiên bản chính xác của `clang --version`, `cmake --version` và `ninja --version` cài trong bản Ubuntu WSL2 của bạn (khuyến nghị `clang >= 14`).',
    },
    {
      en: 'Verify exact default `ASAN_OPTIONS` and `detect_leaks=1` behavior on your WSL2 Ubuntu release (some container/WSL configurations affect ptrace permissions for LSan).',
      vi: 'Kiểm tra hành vi mặc định của `ASAN_OPTIONS` và `detect_leaks=1` trên bản Ubuntu WSL2 của bạn (một số cấu hình ảnh hưởng quyền ptrace cho LeakSanitizer).',
    },
    {
      en: 'Verify `arm-none-eabi-gcc --version` default C standard (`-std=gnu23` on GCC 15.2) and ensure `-std=gnu11` is passed explicitly in MCU CMake files.',
      vi: 'Kiểm tra chuẩn C mặc định của `arm-none-eabi-gcc --version` (`-std=gnu23` trên GCC 15.2) và đảm bảo truyền tường minh `-std=gnu11` trong tệp CMake cho MCU.',
    },
    {
      en: 'Verify exact `CONFIG_HEAP_POISONING_COMPREHENSIVE` and `CONFIG_COMPILER_STACK_CHECK_MODE_STRONG` Kconfig symbol names inside your installed ESP-IDF v5.4 `idf.py menuconfig`.',
      vi: 'Kiểm tra tên chính xác các tùy chọn Kconfig `CONFIG_HEAP_POISONING_COMPREHENSIVE` và `CONFIG_COMPILER_STACK_CHECK_MODE_STRONG` trong `idf.py menuconfig` của ESP-IDF v5.4.',
    },
    {
      en: 'Verify exact STM32F446RE SRAM1 (`112 KB`) + SRAM2 (`16 KB`) address split in STMicroelectronics DS10693 / RM0390.',
      vi: 'Đối chiếu phân chia địa chỉ chính xác giữa SRAM1 (`112 KB`) và SRAM2 (`16 KB`) của STM32F446RE trong tài liệu ST DS10693 / RM0390.',
    },
  ],
};
