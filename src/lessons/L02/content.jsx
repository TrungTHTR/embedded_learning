import React from 'react';
import {
  BilingualText,
  Callout,
  Figure,
  GlossaryTerm,
  PredictBox,
  SourceTag,
} from '../../components/index.js';

const TOOLCHAIN_CMAKE_CODE = `# cmake/stm32f446re_toolchain.cmake (Cross-compiler configuration)
set(CMAKE_SYSTEM_NAME Generic)
set(CMAKE_SYSTEM_PROCESSOR arm)

set(CMAKE_C_COMPILER arm-none-eabi-gcc)
set(CMAKE_OBJCOPY    arm-none-eabi-objcopy)
set(CMAKE_SIZE       arm-none-eabi-size)

# Cortex-M4F with single-precision hardware FPU (fpv4-sp-d16, hard ABI)
set(MCU_FLAGS "-mcpu=cortex-m4 -mthumb -mfpu=fpv4-sp-d16 -mfloat-abi=hard")

# GCC 15.2 defaults to -std=gnu23; force -std=gnu11 for CMSIS compatibility!
set(CMAKE_C_FLAGS_INIT "\${MCU_FLAGS} -std=gnu11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -ffunction-sections -fdata-sections")
set(CMAKE_C_FLAGS_DEBUG_INIT "-Og -g3")
set(CMAKE_C_FLAGS_RELEASE_INIT "-O2 -g3")
set(CMAKE_EXE_LINKER_FLAGS_INIT "-Wl,--gc-sections -Wl,-Map=firmware.map")`;

const TOOLCHAIN_CMAKE_ANNOTATIONS = [
  {
    line: 2,
    endLine: 3,
    en: '`Generic` tells CMake there is no Linux/Windows operating system on the target MCU, preventing host-library assumptions.',
    vi: '`Generic` báo cho CMake biết chip đích không có hệ điều hành Linux/Windows, tránh kéo theo các thư viện mặc định của máy tính.',
  },
  {
    line: 10,
    endLine: 10,
    en: 'Selects Thumb-2 instructions (`-mthumb`), Cortex-M4 core, and hardware single-precision FPU (`fpv4-sp-d16`, `-mfloat-abi=hard`). Remember to suffix float literals with `f` (`0.01f`) so Cortex-M4F does not fall back to software `double`.',
    vi: 'Chọn tập lệnh Thumb-2 (`-mthumb`), lõi Cortex-M4 và bộ tính dấu phẩy động phần cứng độ chính xác đơn (`fpv4-sp-d16`, `-mfloat-abi=hard`). Nhớ thêm hậu tố `f` sau hằng số thực (`0.01f`) để Cortex-M4F không rơi về tính `double` bằng phần mềm.',
  },
  {
    line: 13,
    endLine: 15,
    en: 'Forces `-std=gnu11` to override GCC 15.2’s `-std=gnu23` default, enables strict warnings, and preserves `-g3` DWARF debug info even in `-O2` builds so `addr2line` always works.',
    vi: 'Ép `-std=gnu11` để ghi đè mặc định `-std=gnu23` của GCC 15.2, bật cảnh báo nghiêm ngặt, và giữ thông tin gỡ lỗi DWARF (`-g3`) kể cả ở `-O2` để `addr2line` luôn tra được dòng mã.',
  },
  {
    line: 16,
    endLine: 16,
    en: '`--gc-sections` drops unused functions/data at link time and emits `firmware.map` showing exact symbol addresses in Flash and SRAM.',
    vi: '`--gc-sections` loại bỏ hàm/biến không dùng khi liên kết và xuất tệp `firmware.map` ghi rõ địa chỉ từng ký hiệu trong Flash và SRAM.',
  },
];

const GDB_SESSION_CODE = `# Terminal 1: Start OpenOCD GDB server connected to Nucleo-F446RE ST-LINK/V2-1
openocd -f board/st_nucleo_f4.cfg

# Terminal 2: Inspect section sizes, then attach GDB and flash .elf
arm-none-eabi-size build/firmware.elf
arm-none-eabi-gdb build/firmware.elf -ex "target extended-remote localhost:3333"
(gdb) monitor reset halt
(gdb) load
(gdb) break main
(gdb) continue
(gdb) info registers pc lr sp
(gdb) quit

# Translate any captured Flash address back to exact C file and line
arm-none-eabi-addr2line -e build/firmware.elf -f -C 0x08000248`;

const GDB_SESSION_ANNOTATIONS = [
  {
    line: 2,
    endLine: 2,
    en: 'Launches OpenOCD using the built-in Nucleo-F4 board script (ST-LINK/V2-1 SWD + STM32F4 target config), opening GDB TCP port 3333.',
    vi: 'Khởi chạy OpenOCD bằng tệp cấu hình tích hợp cho dòng Nucleo-F4 (ST-LINK/V2-1 SWD + cấu hình STM32F4), mở cổng GDB TCP 3333.',
  },
  {
    line: 5,
    endLine: 6,
    en: 'Verify `text + data` fits inside 512 KB Flash and `data + bss` leaves comfortable SRAM stack room, then attach GDB to OpenOCD (`localhost:3333`) with full `.elf` symbols.',
    vi: 'Kiểm tra `text + data` nằm gọn trong 512 KB Flash và `data + bss` còn đủ SRAM cho ngăn xếp, rồi gắn GDB vào OpenOCD (`localhost:3333`) cùng đầy đủ ký hiệu của `.elf`.',
  },
  {
    line: 7,
    endLine: 11,
    en: '`monitor reset halt` resets the MCU and freezes it before instruction 1; `load` writes `.elf` sections into Flash; `break main` allocates 1 of 6 FPB hardware breakpoints; `info registers` reads core CPU registers non-intrusively.',
    vi: '`monitor reset halt` đặt lại vi điều khiển và giữ đứng trước lệnh đầu tiên; `load` nạp các vùng trong `.elf` vào Flash; `break main` dùng 1 trong 6 khe breakpoint phần cứng FPB; `info registers` đọc thanh ghi lõi CPU không làm xáo trộn timing.',
  },
  {
    line: 15,
    endLine: 15,
    en: '`addr2line` queries DWARF tables inside `firmware.elf` to map `0x08000248` to its exact C function and line number—vital for L09 HardFault post-mortem decoding.',
    vi: '`addr2line` tra bảng DWARF bên trong `firmware.elf` để đổi `0x08000248` ra đúng tên hàm và số dòng C — kỹ năng nền cho bài L09 giải mã HardFault.',
  },
];

const LEGEND_MEMORY = [
  { colorVar: 'var(--status-pass)', dashed: false, en: 'Non-volatile Flash (0x08000000, 512 KB)', vi: 'Bộ nhớ Flash không mất dữ liệu (0x08000000, 512 KB)' },
  { colorVar: 'var(--wire-signal)', dashed: false, en: 'Volatile SRAM (0x20000000, 128 KB)', vi: 'RAM tĩnh SRAM (0x20000000, 128 KB)' },
  { colorVar: 'var(--wire-clock)', dashed: true, en: 'Boot Copy / Startup Transfer', vi: 'Sao chép khi khởi động (Reset_Handler)' },
];

const LEGEND_SWD = [
  { colorVar: 'var(--wire-signal)', dashed: false, en: 'SWDIO (PA13, Bidirectional Data)', vi: 'SWDIO (PA13, Dữ liệu hai chiều)' },
  { colorVar: 'var(--wire-clock)', dashed: true, en: 'SWCLK (PA14) & NRST', vi: 'SWCLK (PA14) & NRST' },
  { colorVar: 'var(--wire-power)', dashed: false, en: '3.3 V VDD (via JP6 IDD)', vi: 'Nguồn 3,3 V VDD (qua JP6 IDD)' },
  { colorVar: 'var(--wire-ground)', dashed: false, en: 'Common GND', vi: 'Mass chung (Common GND)' },
];

export const content = {
  estimatedMinutes: 75,
  objectives: [
    {
      en: 'After this lesson you can explain cross-compilation (`x86_64` host building `Arm Cortex-M4F` code), why `arm-none-eabi-gcc 15.2` requires `-std=gnu11`, and how `.elf`, `.bin`, `.hex`, and `.map` differ.',
      vi: 'Sau bài này bạn có thể giải thích biên dịch chéo (máy Host `x86_64` tạo mã máy `Arm Cortex-M4F`), vì sao `arm-none-eabi-gcc 15.2` cần `-std=gnu11`, và sự khác nhau giữa `.elf`, `.bin`, `.hex`, `.map`.',
    },
    {
      en: 'After this lesson you can compute Flash (`text + data`) and SRAM (`data + bss + stack`) budgets from `arm-none-eabi-size` before flashing.',
      vi: 'Sau bài này bạn có thể tính ngân sách Flash (`text + data`) và SRAM (`data + bss + stack`) từ kết quả `arm-none-eabi-size` trước khi nạp chip.',
    },
    {
      en: 'After this lesson you can wire, flash, halt, inspect registers, and set hardware breakpoints/watchpoints on `ST Nucleo-F446RE` via `ST-LINK/V2-1`, `OpenOCD`, and `arm-none-eabi-gdb`, and decode Flash addresses using `arm-none-eabi-addr2line`.',
      vi: 'Sau bài này bạn có thể kết nối, nạp firmware, dừng CPU, soi thanh ghi và đặt breakpoint/watchpoint phần cứng trên `ST Nucleo-F446RE` qua `ST-LINK/V2-1`, `OpenOCD`, `arm-none-eabi-gdb`, và giải mã địa chỉ Flash bằng `arm-none-eabi-addr2line`.',
    },
    {
      en: 'After this lesson you can recover an SWD-locked STM32 board with Connect Under Reset while avoiding irreversible Flash Option Byte (`RDP Level 2`) bricks.',
      vi: 'Sau bài này bạn có thể cứu kết nối SWD bị khóa bằng chế độ Connect Under Reset đồng thời tránh thao tác sai Option Byte (`RDP Level 2`) gây hỏng vĩnh viễn vi điều khiển.',
    },
  ],

  backgrounds: [
    {
      titleEn: 'Native Compilation vs Cross-Compilation',
      titleVi: 'Biên dịch Gốc (Native) so với Biên dịch Chéo (Cross-Compilation)',
      children: (
        <div>
          <BilingualText
            en="In L01, `clang` ran on your x86_64 PC and emitted x86_64 machine instructions for that same PC—that is native compilation. An STM32F446RE uses an Arm Cortex-M4F CPU (`Thumb-2` instruction set) and has no keyboard, screen, or compiler on chip."
            vi="Ở bài L01, `clang` chạy trên PC x86_64 và sinh mã máy x86_64 cho chính PC đó — đó là biên dịch gốc (native compilation). STM32F446RE dùng nhân CPU Arm Cortex-M4F (tập lệnh `Thumb-2`) và không có bàn phím, màn hình hay trình biên dịch trên chip."
          />
          <BilingualText
            en="A cross-compiler (`arm-none-eabi-gcc`) runs on your x86_64 PC (`host`) yet outputs Arm Thumb-2 instructions (`target`) with zero operating system (`none-eabi`: no Linux/Windows ABI)."
            vi="Trình biên dịch chéo (`arm-none-eabi-gcc`) chạy trên PC x86_64 (`host`) nhưng xuất ra mã máy Arm Thumb-2 (`target`) cho hệ thống không có hệ điều hành (`none-eabi`: không theo ABI Linux hay Windows)."
          />
        </div>
      ),
    },
    {
      titleEn: 'Non-Volatile Flash vs Volatile SRAM on a Microcontroller',
      titleVi: 'Bộ nhớ Flash không mất dữ liệu so với SRAM trên Vi điều khiển',
      children: (
        <div>
          <BilingualText
            en="Flash memory (`512 KB` at `0x08000000` on STM32F446RE) keeps its contents when power is unplugged; your compiled machine code and read-only constants live here. Writing to Flash requires erasing entire multi-kilobyte sectors first."
            vi="Bộ nhớ Flash (`512 KB` tại `0x08000000` trên STM32F446RE) giữ nguyên dữ liệu khi ngắt điện; mã máy đã biên dịch và các hằng số chỉ đọc nằm ở đây. Muốn ghi đè Flash phải xóa trọn cả sector nhiều kilobyte trước."
          />
          <BilingualText
            en="SRAM (`128 KB` at `0x20000000` on STM32F446RE) is fast read/write working memory for variables and the stack, but loses its contents when power is removed."
            vi="SRAM (`128 KB` tại `0x20000000` trên STM32F446RE) là bộ nhớ làm việc đọc/ghi nhanh cho biến và ngăn xếp, nhưng mất toàn bộ dữ liệu khi mất nguồn."
          />
        </div>
      ),
    },
    {
      titleEn: 'Firmware Artifact Formats: .elf vs .bin vs .hex vs .map',
      titleVi: 'Các định dạng tệp Firmware: .elf, .bin, .hex và .map',
      children: (
        <div>
          <BilingualText
            en="`.elf` (Executable and Linkable Format) is the rich master output containing machine code, exact load addresses, and optional DWARF source-line debug tables—GDB and `addr2line` require `.elf`. `.bin` is a flat raw array of Flash bytes with NO address header (you must tell the flasher `0x08000000`). `.hex` (Intel HEX) is ASCII text storing bytes together with their target addresses and line checksums. `.map` is a human-readable text report listing where every function and variable was placed."
            vi="`.elf` (Executable and Linkable Format) là tệp gốc đầy đủ nhất chứa mã máy, địa chỉ nạp chính xác và bảng gỡ lỗi DWARF ánh xạ từng dòng nguồn — GDB và `addr2line` bắt buộc cần `.elf`. `.bin` là dãy byte thô liên tiếp KHÔNG có thông tin địa chỉ gốc (bạn phải chỉ rõ `0x08000000` khi nạp). `.hex` (Intel HEX) là tệp chữ ASCII lưu từng đoạn byte kèm địa chỉ đích và mã kiểm tra. `.map` là báo cáo dạng chữ liệt kê vị trí chính xác của mọi hàm và biến."
          />
        </div>
      ),
    },
  ],

  whyItMatters: (
    <div>
      <BilingualText
        en="Real Firmware Problem: Flashing an un-debuggable microcontroller with only an LED and `printf` turns every freeze into guesswork—even adding `printf` changes timing by milliseconds and hides race conditions. With SWD hardware debugging (`ST-LINK + OpenOCD + GDB`) and `addr2line`, you freeze the CPU in place, inspect live hardware registers and SRAM without altering timing, and pinpoint the exact crashing line."
        vi="Vấn đề thực tế trong Firmware: Nạp chip mà chỉ có mỗi đèn LED và `printf` biến mọi lần treo máy thành trò đoán mò — thậm chí thêm `printf` còn làm chậm hàng mili-giây và che khuất lỗi xung đột thời gian (race condition). Với gỡ lỗi phần cứng SWD (`ST-LINK + OpenOCD + GDB`) và `addr2line`, bạn có thể dừng đứng CPU tại chỗ, soi trực tiếp thanh ghi phần cứng và SRAM mà không làm sai lệch định thời, rồi chỉ ra đúng dòng gây sập."
      />
      <Callout
        type="info"
        titleEn="Everyday Analogy: Submarine Periscope & Black-Box Index"
        titleVi="Phép so sánh đời thường: Kính tiềm vọng tàu ngầm & Bảng tra hộp đen"
        en="Debugging an STM32 without SWD is like guessing what broke inside a sealed submarine from bubbles on the surface (`LED blinks`). SWD is an inspection port wired straight into the engine gauges (`registers & memory`), and `firmware.elf` + `addr2line` is the indexed blueprint translating any gauge coordinate back to the exact pipe."
        vi="Gỡ lỗi STM32 mà thiếu SWD giống như đoán hỏng hóc bên trong tàu ngầm đang lặn thông qua bọt khí nổi lên (`đèn LED nháy`). SWD là cổng soi trực tiếp vào đồng hồ máy (`thanh ghi & bộ nhớ`), còn `firmware.elf` + `addr2line` là bản thiết kế đánh số giúp tra từ tọa độ bất kỳ về đúng đường ống."
      />
      <Callout
        type="remember"
        lessonId="L01"
        en="Remember L01? Always test pure C11 logic on Host with Clang + ASan/UBSan first—STM32 hardware has no 1:8 shadow memory, so Host sanitizers remain your fastest first net."
        vi="Nhớ bài L01? Luôn kiểm thử logic C11 thuần bằng Clang + ASan/UBSan trên Host trước — phần cứng STM32 không có bộ nhớ bóng 1:8 nên sanitizer trên Host vẫn là lưới lọc nhanh nhất."
      />
    </div>
  ),

  coreConcept: (
    <div>
      {/* Sub-concept 4.1 */}
      <h3>
        <BilingualText
          en="4.1 Cross-Compilation, GCC 15.2 -std=gnu11, and Memory Sections (.text, .data, .bss)"
          vi="4.1 Biên dịch chéo, GCC 15.2 -std=gnu11 và Các vùng bộ nhớ (.text, .data, .bss)"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? The Arm GNU toolchain (`arm-none-eabi-gcc`, `ld`, `size`, `objcopy`, `addr2line`) turns C11 source files and a linker script into Flash-ready machine code sized to fit `512 KB` Flash and `128 KB` SRAM (`DS10693`)."
        vi="Nó là gì & giải quyết vấn đề gì? Bộ công cụ Arm GNU (`arm-none-eabi-gcc`, `ld`, `size`, `objcopy`, `addr2line`) biến mã nguồn C11 và tệp liên kết (linker script) thành mã máy sẵn sàng nạp chip, vừa khít trong `512 KB` Flash và `128 KB` SRAM (`DS10693`)."
      />
      <BilingualText
        en="Layer 1 (Intuition): Think of Flash as a warehouse shipping crate (`.text` tools + `.data` pre-packed starting supplies) and SRAM as the factory workbench opened each morning (`.data` unpacked from Flash + `.bss` clean empty trays zeroed before shift start)."
        vi="Tầng 1 (Trực giác): Hãy xem Flash như thùng hàng vận chuyển từ kho (máy móc `.text` + vật tư khởi điểm đóng sẵn trong `.data`), còn SRAM là bàn làm việc mỗi sáng mở ca (`.data` được dỡ từ Flash sang + các khay trống `.bss` được lau sạch về 0 trước khi chạy)."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) `arm-none-eabi-gcc 15.2` compiles `.c` files—passing `-std=gnu11` is essential because GCC 15 defaults to `-std=gnu23` and rejects older vendor CMSIS headers; (2) The linker places `.text` + `.rodata` in Flash (`0x08000000`), places `.data` runtime addresses (VMA) in SRAM (`0x20000000`) with an initializer load copy (LMA) in Flash, and reserves `.bss` in SRAM; (3) `arm-none-eabi-size` prints `text`, `data`, `bss`: Flash bytes = `text + data`, SRAM bytes = `data + bss` (plus stack); (4) `objcopy` extracts `.bin`/`.hex` while keeping `.elf` with `-g3` DWARF debug info."
        vi="Tầng 2 (Cơ chế): (1) `arm-none-eabi-gcc 15.2` biên dịch tệp `.c` — bắt buộc truyền `-std=gnu11` vì GCC 15 mặc định là `-std=gnu23` sẽ báo lỗi với header CMSIS cũ; (2) Trình liên kết đặt `.text` + `.rodata` vào Flash (`0x08000000`), đặt địa chỉ chạy (VMA) của `.data` ở SRAM (`0x20000000`) kèm bản sao giá trị đầu (LMA) ở Flash, và chừa chỗ `.bss` ở SRAM; (3) `arm-none-eabi-size` in ra `text`, `data`, `bss`: dung lượng Flash = `text + data`, dung lượng SRAM = `data + bss` (cộng thêm ngăn xếp); (4) `objcopy` trích `.bin`/`.hex` trong khi vẫn giữ `.elf` kèm bảng gỡ lỗi DWARF `-g3`."
      />
      <BilingualText
        en="What goes wrong? Initializing a large static array with non-zero syntax (`static uint8_t buf[32768] = {1};`) moves all 32 KB out of `.bss` into `.data`, silently inflating Flash consumption by 32 KB; and flashing `.bin` to the wrong base address breaks every jump."
        vi="Sai ở đâu thì hỏng? Khởi tạo mảng tĩnh lớn bằng giá trị khác 0 (`static uint8_t buf[32768] = {1};`) đẩy cả 32 KB từ `.bss` sang `.data`, làm phình dung lượng Flash thêm 32 KB; và nạp `.bin` sai địa chỉ gốc làm gãy mọi phép nhảy lệnh."
      />

      <Figure
        number="Fig 1"
        titleEn="Where .text, .rodata, .data, and .bss Live in STM32F446RE Flash vs SRAM"
        titleVi="Vị trí của .text, .rodata, .data và .bss trong Flash và SRAM của STM32F446RE"
        captionEn="Flash holds code (.text), constants (.rodata), and the load copy of .data. On reset, startup code copies .data into SRAM and zeroes .bss."
        captionVi="Flash lưu mã lệnh (.text), hằng số (.rodata) và bản sao nạp của .data. Khi khởi động lại, mã startup sao chép .data sang SRAM và xóa .bss về 0."
        altEn="Memory map block diagram comparing 512 KB Flash at 0x08000000 containing .text, .rodata, and .data LMA against 128 KB SRAM at 0x20000000 containing .data VMA, .bss, and stack."
        altVi="Sơ đồ bản đồ bộ nhớ so sánh 512 KB Flash tại 0x08000000 chứa .text, .rodata, bản sao .data với 128 KB SRAM tại 0x20000000 chứa .data VMA, .bss và ngăn xếp."
        legend={LEGEND_MEMORY}
        source={{ docId: 'DS10693', title: 'STM32F446xC/E Datasheet', section: 'Memory map (512 KB Flash, 128 KB SRAM)', status: 'Cited', url: 'https://www.st.com/' }}
      >
        <svg width="700" height="225" viewBox="0 0 700 225">
          <rect x="20" y="18" width="280" height="190" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="1.8" />
          <text x="34" y="40" fill="var(--text-primary)" fontSize="13" fontWeight="800">FLASH (0x08000000, 512 KB)</text>
          <rect x="34" y="54" width="252" height="44" rx="4" fill="var(--bg-surface)" stroke="var(--status-pass)" />
          <text x="44" y="73" fill="var(--text-primary)" fontSize="11" fontWeight="700">.isr_vector + .text (Machine code)</text>
          <text x="44" y="89" fill="var(--text-secondary)" fontSize="10">Counted in `size` text column</text>

          <rect x="34" y="106" width="252" height="38" rx="4" fill="var(--bg-surface)" stroke="var(--status-pass)" />
          <text x="44" y="129" fill="var(--text-primary)" fontSize="11" fontWeight="700">.rodata (const tables / strings)</text>

          <rect x="34" y="152" width="252" height="42" rx="4" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" />
          <text x="44" y="170" fill="var(--text-primary)" fontSize="11" fontWeight="700">.data LMA (Non-zero initializers)</text>
          <text x="44" y="185" fill="var(--text-secondary)" fontSize="10">Flash used = text + data</text>

          <line x1="286" y1="172" x2="414" y2="76" stroke="var(--wire-clock)" strokeWidth="2.2" strokeDasharray="5 3" />
          <polygon points="414,76 404,77 410,85" fill="var(--wire-clock)" />
          <text x="304" y="114" fill="var(--wire-clock)" fontSize="10" fontWeight="700">Reset_Handler copy</text>

          <rect x="400" y="18" width="280" height="190" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.8" />
          <text x="414" y="40" fill="var(--text-primary)" fontSize="13" fontWeight="800">SRAM (0x20000000, 128 KB)</text>
          <rect x="414" y="54" width="252" height="42" rx="4" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" />
          <text x="424" y="73" fill="var(--text-primary)" fontSize="11" fontWeight="700">.data VMA (Mutable globals != 0)</text>
          <text x="424" y="89" fill="var(--text-secondary)" fontSize="10">Counted in `size` data column</text>

          <rect x="414" y="104" width="252" height="44" rx="4" fill="var(--bg-surface)" stroke="var(--wire-signal)" />
          <text x="424" y="123" fill="var(--text-primary)" fontSize="11" fontWeight="700">.bss (Zero-init globals; 0B in Flash)</text>
          <text x="424" y="139" fill="var(--text-secondary)" fontSize="10">Zeroed by Reset_Handler loop</text>

          <rect x="414" y="156" width="252" height="38" rx="4" fill="var(--bg-surface)" stroke="var(--wire-signal)" />
          <text x="424" y="179" fill="var(--text-primary)" fontSize="11" fontWeight="700">Stack (grows down from 0x20020000)</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 1 */}
      <PredictBox
        id="L02-pred-1"
        promptEn="You compile firmware with `arm-none-eabi-gcc` and get `firmware.elf`, then run `arm-none-eabi-objcopy -O binary firmware.elf firmware.bin`. If you pass `firmware.bin` to `arm-none-eabi-addr2line -e firmware.bin 0x08000248`, what happens?"
        promptVi="Bạn biên dịch firmware bằng `arm-none-eabi-gcc` được `firmware.elf`, rồi chạy `arm-none-eabi-objcopy -O binary firmware.elf firmware.bin`. Nếu bạn đưa `firmware.bin` cho `arm-none-eabi-addr2line -e firmware.bin 0x08000248`, điều gì xảy ra?"
        mode="choice"
        options={[
          {
            id: 'fail',
            en: '`addr2line` fails with an unrecognized file format error because `.bin` is raw machine bytes stripped of ELF headers and DWARF debug tables.',
            vi: '`addr2line` báo lỗi không nhận diện định dạng tệp vì `.bin` chỉ là dãy byte thô đã bị lược bỏ phần đầu ELF và bảng gỡ lỗi DWARF.',
          },
          {
            id: 'ok',
            en: '`addr2line` prints the exact C line because `objcopy -O binary` embeds debug symbols inside the binary file.',
            vi: '`addr2line` vẫn in đúng dòng C vì `objcopy -O binary` nhúng sẵn ký hiệu gỡ lỗi vào tệp nhị phân.',
          },
        ]}
        revealEn="Answer (a): `objcopy -O binary` strips all ELF headers and DWARF debug tables, leaving only raw Flash bytes. Always preserve `firmware.elf` (compiled with `-g3`) from the exact build you flashed so `addr2line` and GDB can resolve symbols."
        revealVi="Đáp án (a): `objcopy -O binary` xóa sạch phần đầu ELF và bảng gỡ lỗi DWARF, chỉ giữ lại các byte nạp Flash thô. Luôn giữ lại tệp `firmware.elf` (biên dịch với `-g3`) của đúng lần dựng đã nạp chip để `addr2line` và GDB tra cứu được dòng mã."
      />

      {/* Sub-concept 4.2 */}
      <h3>
        <BilingualText
          en="4.2 ST-LINK/V2-1, 2-Wire SWD, OpenOCD, and GDB"
          vi="4.2 ST-LINK/V2-1, Giao tiếp SWD 2 dây, OpenOCD và GDB"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? Serial Wire Debug (<GlossaryTerm term='SWD' enDef='Arm 2-wire debug interface (SWDIO + SWCLK) for halting, stepping, and flashing Cortex-M cores.' viDef='Giao diện gỡ lỗi 2 dây của Arm (SWDIO + SWCLK) để dừng, chạy từng bước và nạp Flash lõi Cortex-M.'>SWD</GlossaryTerm>) is Arm’s 2-pin debug bus (`SWDIO` on `PA13`, `SWCLK` on `PA14`, plus `NRST` and `GND`). On ST Nucleo-F446RE, the upper ST-LINK/V2-1 chip translates USB commands from `OpenOCD` into SWD electrical signals, while exposing a TCP server on port `3333` for `arm-none-eabi-gdb`."
        vi="Nó là gì & giải quyết vấn đề gì? Serial Wire Debug (<GlossaryTerm term='SWD' enDef='Arm 2-wire debug interface (SWDIO + SWCLK) for halting, stepping, and flashing Cortex-M cores.' viDef='Giao diện gỡ lỗi 2 dây của Arm (SWDIO + SWCLK) để dừng, chạy từng bước và nạp Flash lõi Cortex-M.'>SWD</GlossaryTerm>) là bus gỡ lỗi 2 dây của Arm (`SWDIO` tại `PA13`, `SWCLK` tại `PA14`, kèm `NRST` và `GND`). Trên ST Nucleo-F446RE, khối ST-LINK/V2-1 ở nửa mạch trên dịch lệnh USB từ `OpenOCD` thành tín hiệu điện SWD, đồng thời mở cổng TCP `3333` cho `arm-none-eabi-gdb`."
      />
      <BilingualText
        en="Layer 1 (Intuition): GDB is the human control console speaking C function names, OpenOCD is the bilingual translator turning GDB requests into USB packets, and ST-LINK/V2-1 is the hardware probe physically tapping `PA13`/`PA14` on the silicon."
        vi="Tầng 1 (Trực giác): GDB là bảng điều khiển hiểu tên hàm C, OpenOCD là phiên dịch viên chuyển yêu cầu GDB thành gói USB, còn ST-LINK/V2-1 là đầu dò phần cứng chạm trực tiếp vào hai chân `PA13`/`PA14` trên chip."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Plug USB Mini-B into `CN1` with `JP5 = U5V`, `JP6 (IDD) = ON`, `CN2 = ON`; (2) `OpenOCD` opens USB VID:PID `0483:374B` and sends SWD read/write packets to the Cortex-M4 Debug Access Port; (3) `OpenOCD` listens on `localhost:3333`; (4) `arm-none-eabi-gdb` reads `.elf` symbol tables locally and issues halt, register-read, and Flash-programming commands over TCP `3333`."
        vi="Tầng 2 (Cơ chế): (1) Cắm cáp USB Mini-B vào `CN1` với `JP5 = U5V`, `JP6 (IDD) = ON`, `CN2 = ON`; (2) `OpenOCD` mở thiết bị USB VID:PID `0483:374B` và gửi gói đọc/ghi SWD tới cổng Debug Access Port của Cortex-M4; (3) `OpenOCD` lắng nghe tại `localhost:3333`; (4) `arm-none-eabi-gdb` đọc bảng ký hiệu `.elf` trên máy tính và gửi lệnh dừng lõi, đọc thanh ghi, nạp Flash qua cổng TCP `3333`."
      />
      <BilingualText
        en="What goes wrong? Missing `JP6 (IDD)` causes `Target voltage: 0.000000`, missing `CN2` disconnects `PA13`/`PA14`, and firmware that accidentally configures `PA13`/`PA14` as GPIO outputs locks out normal SWD attachment until you hold `NRST` low with Connect Under Reset."
        vi="Sai ở đâu thì hỏng? Thiếu cầu nối `JP6 (IDD)` gây lỗi `Target voltage: 0.000000`, thiếu `CN2` làm hở đường `PA13`/`PA14`, còn firmware lỡ cấu hình lại `PA13`/`PA14` làm chân GPIO thường sẽ khóa SWD thông thường cho tới khi giữ `NRST` mức thấp bằng chế độ Connect Under Reset."
      />

      <Figure
        number="Fig 2"
        titleEn="Host GDB ↔ OpenOCD ↔ ST-LINK/V2-1 ↔ STM32F446RE SWD Debug Chain"
        titleVi="Chuỗi Gỡ lỗi Host GDB ↔ OpenOCD ↔ ST-LINK/V2-1 ↔ STM32F446RE qua SWD"
        captionEn="GDB reads DWARF symbols from firmware.elf locally and talks to OpenOCD on TCP 3333; OpenOCD drives ST-LINK/V2-1 over USB to control the STM32F446RE via SWDIO (PA13), SWCLK (PA14), and NRST."
        captionVi="GDB đọc ký hiệu DWARF từ firmware.elf trên máy Host và trao đổi với OpenOCD qua cổng TCP 3333; OpenOCD điều khiển ST-LINK/V2-1 qua USB để làm chủ STM32F446RE qua SWDIO (PA13), SWCLK (PA14) và NRST."
        altEn="Signal flow diagram showing PC running arm-none-eabi-gdb connected via TCP 3333 to OpenOCD, over USB to ST-LINK/V2-1, and via CN2 SWDIO PA13, SWCLK PA14, NRST, JP6 3.3V, and GND to STM32F446RE."
        altVi="Sơ đồ luồng tín hiệu từ PC chạy arm-none-eabi-gdb qua TCP 3333 tới OpenOCD, qua USB tới ST-LINK/V2-1, và qua CN2 SWDIO PA13, SWCLK PA14, NRST, JP6 3.3V và GND tới STM32F446RE."
        legend={LEGEND_SWD}
        source={{ docId: 'OPENOCD-DOCS', title: "OpenOCD User's Guide", section: 'ST-LINK & GDB Server', status: 'Cited', url: 'https://openocd.org/' }}
      >
        <svg width="700" height="190" viewBox="0 0 700 190">
          <rect x="12" y="28" width="146" height="126" rx="8" fill="var(--svg-node-bg)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <text x="24" y="52" fill="var(--text-primary)" fontSize="12" fontWeight="800">arm-none-eabi-gdb</text>
          <text x="24" y="72" fill="var(--text-secondary)" fontSize="10">Reads firmware.elf</text>
          <text x="24" y="88" fill="var(--text-secondary)" fontSize="10">DWARF line tables</text>
          <text x="24" y="108" fill="var(--text-muted)" fontSize="10">load / break / step</text>

          <line x1="158" y1="88" x2="200" y2="88" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <text x="160" y="78" fill="var(--text-secondary)" fontSize="9">TCP :3333</text>

          <rect x="202" y="28" width="136" height="126" rx="8" fill="var(--status-info-bg)" stroke="var(--wire-signal)" strokeWidth="1.5" />
          <text x="214" y="52" fill="var(--text-primary)" fontSize="12" fontWeight="800">OpenOCD</text>
          <text x="214" y="72" fill="var(--text-secondary)" fontSize="10">st_nucleo_f4.cfg</text>
          <text x="214" y="88" fill="var(--text-secondary)" fontSize="10">GDB &lt;-&gt; ST-LINK</text>
          <text x="214" y="108" fill="var(--text-muted)" fontSize="10">connect_assert_srst</text>

          <line x1="338" y1="88" x2="380" y2="88" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <text x="344" y="78" fill="var(--text-secondary)" fontSize="9">USB CN1</text>

          <rect x="382" y="28" width="128" height="126" rx="8" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" strokeWidth="1.5" />
          <text x="394" y="52" fill="var(--text-primary)" fontSize="12" fontWeight="800">ST-LINK/V2-1</text>
          <text x="394" y="72" fill="var(--text-secondary)" fontSize="10">CN2 Jumpers ON</text>
          <text x="394" y="88" fill="var(--text-secondary)" fontSize="10">JP5 = U5V (5V-&gt;3V3)</text>
          <text x="394" y="108" fill="var(--text-muted)" fontSize="10">+ VCP UART2</text>

          <line x1="510" y1="54" x2="558" y2="54" stroke="var(--wire-power)" strokeWidth="2.2" />
          <text x="513" y="47" fill="var(--wire-power)" fontSize="9">3.3V JP6</text>
          <line x1="510" y1="80" x2="558" y2="80" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <text x="513" y="74" fill="var(--wire-signal)" fontSize="9">SWDIO</text>
          <line x1="510" y1="106" x2="558" y2="106" stroke="var(--wire-clock)" strokeWidth="2.2" strokeDasharray="4 3" />
          <text x="513" y="100" fill="var(--wire-clock)" fontSize="9">SWCLK/RST</text>
          <line x1="510" y1="132" x2="558" y2="132" stroke="var(--wire-ground)" strokeWidth="2.2" />
          <text x="518" y="126" fill="var(--wire-ground)" fontSize="9">GND</text>

          <rect x="560" y="28" width="128" height="126" rx="8" fill="var(--status-pass-bg)" stroke="var(--status-pass)" strokeWidth="1.5" />
          <text x="572" y="52" fill="var(--text-primary)" fontSize="12" fontWeight="800">STM32F446RE</text>
          <text x="572" y="72" fill="var(--text-secondary)" fontSize="10">PA13 / PA14 SWD</text>
          <text x="572" y="88" fill="var(--text-secondary)" fontSize="10">FPB (6) + DWT (4)</text>
          <text x="572" y="108" fill="var(--text-muted)" fontSize="10">0xE0042000 IDCODE</text>
        </svg>
      </Figure>

      {/* Predict Checkpoint 2 */}
      <PredictBox
        id="L02-pred-2"
        promptEn="Suppose you flash firmware that configures `PA13` and `PA14` as push-pull GPIO outputs at the top of `main()`. Afterwards, normal `openocd -f board/st_nucleo_f4.cfg` fails with `unable to connect to the target`. Why does `Connect Under Reset` (`connect_assert_srst`) still recover the chip without throwing the board away?"
        promptVi="Giả sử bạn lỡ nạp firmware cấu hình `PA13` và `PA14` thành chân xuất GPIO push-pull ngay đầu hàm `main()`. Sau đó `openocd -f board/st_nucleo_f4.cfg` bình thường bị lỗi `unable to connect to the target`. Vì sao chế độ `Connect Under Reset` (`connect_assert_srst`) vẫn cứu được chip mà không làm hỏng board?"
        mode="choice"
        options={[
          {
            id: 'srst',
            en: 'Holding `NRST` LOW keeps the CPU frozen at reset before `main()` runs, so `PA13`/`PA14` stay in their hardware-default `SWDIO`/`SWCLK` alternate function while SWD attaches and halts the core.',
            vi: 'Giữ chân `NRST` ở mức THẤP khiến CPU đóng băng tại trạng thái reset trước khi `main()` chạy, nên `PA13`/`PA14` vẫn giữ mặc định phần cứng là `SWDIO`/`SWCLK` để SWD gắn vào và dừng lõi.',
          },
          {
            id: 'jtag',
            en: 'OpenOCD switches wirelessly to Bluetooth to erase Flash when `PA13` is busy.',
            vi: 'OpenOCD tự chuyển sang kết nối không dây để xóa Flash khi `PA13` bận.',
          },
        ]}
        revealEn="Answer (a): After every hardware reset, STM32F446RE puts `PA13` (`SWDIO`) and `PA14` (`SWCLK`) in debug alternate function until software explicitly overwrites `GPIOA->MODER`. Holding `NRST` active during SWD handshake lets the debugger halt instruction 0 before bad software executes."
        revealVi="Đáp án (a): Sau mỗi lần reset phần cứng, STM32F446RE mặc định gán `PA13` (`SWDIO`) và `PA14` (`SWCLK`) ở chức năng gỡ lỗi cho tới khi phần mềm ghi đè `GPIOA->MODER`. Giữ `NRST` khi bắt tay SWD cho phép mạch gỡ lỗi chặn đứng lệnh 0 trước khi mã lỗi kịp chạy."
      />

      {/* Sub-concept 4.3 */}
      <h3>
        <BilingualText
          en="4.3 Hardware Breakpoints (FPB), Data Watchpoints (DWT), and Option-Byte Safety"
          vi="4.3 Breakpoint Phần cứng (FPB), Watchpoint Dữ liệu (DWT) và An toàn Option Byte"
          inline
        />
      </h3>
      <BilingualText
        en="What is it & what problem does it solve? On desktop Linux (`L01`), GDB sets unlimited breakpoints by temporarily replacing an instruction byte in writable RAM with `0xCC`. On STM32F446RE, code executes directly from read-only Flash, so Cortex-M4 uses silicon comparator hardware instead: the Flash Patch and Breakpoint unit (FPB, `6` instruction breakpoints) and the Data Watchpoint and Trace unit (DWT, `4` address watchpoints, `PM0214` — Verify count on OpenOCD log)."
        vi="Nó là gì & giải quyết vấn đề gì? Trên Linux máy tính (`L01`), GDB đặt vô hạn breakpoint bằng cách tạm ghi đè byte lệnh `0xCC` vào RAM. Trên STM32F446RE, mã chạy trực tiếp từ Flash chỉ đọc, nên Cortex-M4 dùng bộ so sánh phần cứng: khối FPB (Flash Patch and Breakpoint, `6` breakpoint lệnh) và khối DWT (Data Watchpoint and Trace, `4` watchpoint dữ liệu, `PM0214` — Verify số lượng trong log OpenOCD)."
      />
      <BilingualText
        en="Layer 1 (Intuition): FPB is a 6-slot laser tripwire aimed at Flash instruction addresses (`stop when CPU fetches 0x08000310`), whereas DWT is a 4-slot motion sensor aimed at a variable's RAM address (`stop the instant anything overwrites variable X at 0x20000104`)."
        vi="Tầng 1 (Trực giác): FPB giống 6 cảm biến tia laser chĩa vào địa chỉ lệnh trên Flash (`dừng khi CPU đọc lệnh 0x08000310`), còn DWT giống 4 cảm biến chuyển động canh gác địa chỉ biến trong SRAM (`dừng ngay khoảnh khắc có lệnh ghi vào biến X tại 0x20000104`)."
      />
      <BilingualText
        en="Layer 2 (Mechanism): (1) Typing `break fn` asks OpenOCD to program one of the 6 FPB comparators with `fn`'s Flash address; (2) Typing `watch my_flag` programs a DWT comparator with `&my_flag` (`0x2000xxxx`) so even an ISR corrupting `my_flag` halts CPU immediately; (3) When an unhalted fault prints `PC = 0x080004A2`, `arm-none-eabi-addr2line` maps it back to C source using `firmware.elf`."
        vi="Tầng 2 (Cơ chế): (1) Gõ `break fn` yêu cầu OpenOCD nạp địa chỉ Flash của `fn` vào 1 trong 6 bộ so sánh FPB; (2) Gõ `watch my_flag` nạp địa chỉ SRAM `&my_flag` vào bộ so sánh DWT để kể cả khi ngắt ISR ghi đè `my_flag`, CPU cũng dừng tức thì; (3) Khi lỗi tự ghi địa chỉ `PC = 0x080004A2`, `arm-none-eabi-addr2line` tra ngược từ `firmware.elf` ra đúng dòng mã C."
      />

      <Callout
        type="caution"
        titleEn="Caution: Never Write Option Bytes (RDP Level 2) Unless Deploying Final Locked Production"
        titleVi="Thận trọng: Không bao giờ ghi Option Bytes (RDP Level 2) khi đang học và phát triển"
        en="STM32F446RE Option Bytes control Flash Readout Protection (RDP). Level 0 is unlocked; Level 1 locks Flash reading but can be erased back to Level 0; Level 2 (`0xCC`, RM0390 — Verify) permanently fuses SWD and system bootloader OFF forever, bricking the chip for all future labs."
        vi="Option Bytes trên STM32F446RE điều khiển mức bảo vệ đọc Flash (RDP). Level 0 mở khóa hoàn toàn; Level 1 khóa đọc Flash nhưng còn hạ về Level 0 được; Level 2 (`0xCC`, RM0390 — Verify) cắt cầu chì khóa vĩnh viễn cả SWD lẫn bootloader hệ thống, làm brick chip không thể dùng cho các bài học sau."
      />

      <Figure
        number="Fig 3"
        titleEn="Cortex-M4 FPB Breakpoints (6), DWT Watchpoints (4), and addr2line Lookup"
        titleVi="Khối Breakpoint FPB (6), Watchpoint DWT (4) trên Cortex-M4 và Tra cứu addr2line"
        captionEn="FPB compares Flash instruction fetches (up to 6 slots); DWT compares SRAM/peripheral data writes (up to 4 slots); addr2line translates any captured PC back to C lines via firmware.elf."
        captionVi="FPB so sánh địa chỉ nạp lệnh trên Flash (tối đa 6 khe); DWT so sánh địa chỉ ghi/đọc dữ liệu SRAM (tối đa 4 khe); addr2line dịch mọi giá trị PC thu được về dòng C qua firmware.elf."
        altEn="Diagram showing Cortex-M4 Core connected to FPB (6 Flash instruction comparators), DWT (4 SRAM data watchpoint comparators), and host addr2line reading firmware.elf."
        altVi="Sơ đồ minh họa lõi Cortex-M4 nối với FPB (6 bộ so sánh lệnh Flash), DWT (4 bộ canh dữ liệu SRAM) và công cụ addr2line trên Host đọc firmware.elf."
        legend={[
          { colorVar: 'var(--status-pass)', dashed: false, en: 'FPB Instruction Fetch Monitor (6 slots)', vi: 'Bộ canh địa chỉ lệnh FPB (6 khe)' },
          { colorVar: 'var(--wire-signal)', dashed: false, en: 'DWT Data Address Monitor (4 slots)', vi: 'Bộ canh địa chỉ dữ liệu DWT (4 khe)' },
          { colorVar: 'var(--wire-fault)', dashed: true, en: 'Debug Halt / PC Capture -> addr2line', vi: 'Dừng lõi / Thu PC -> addr2line' },
        ]}
        source={{ docId: 'PM0214', title: 'STM32 Cortex-M4 Programming Manual', section: 'Debug support (FPB & DWT)', status: 'Verify', url: 'https://www.st.com/' }}
      >
        <svg width="700" height="190" viewBox="0 0 700 190">
          <rect x="16" y="24" width="160" height="140" rx="8" fill="var(--svg-node-bg)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <text x="28" y="48" fill="var(--text-primary)" fontSize="12" fontWeight="800">Cortex-M4 Core</text>
          <text x="28" y="70" fill="var(--text-secondary)" fontSize="10">I-Code Bus (Flash fetch)</text>
          <text x="28" y="92" fill="var(--text-secondary)" fontSize="10">D-Code / System Bus</text>
          <text x="28" y="118" fill="var(--text-primary)" fontSize="11" fontWeight="700">PC = 0x080004A2</text>

          <line x1="176" y1="66" x2="226" y2="54" stroke="var(--status-pass)" strokeWidth="2.2" />
          <rect x="228" y="22" width="210" height="64" rx="6" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
          <text x="240" y="44" fill="var(--text-primary)" fontSize="11" fontWeight="800">FPB Unit (6 Flash Slots)</text>
          <text x="240" y="62" fill="var(--text-secondary)" fontSize="10">GDB `break main` (Flash 0x0800xxxx)</text>
          <text x="240" y="77" fill="var(--text-muted)" fontSize="9">7th Flash breakpoint -&gt; Error!</text>

          <line x1="176" y1="96" x2="226" y2="122" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <rect x="228" y="98" width="210" height="66" rx="6" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
          <text x="240" y="120" fill="var(--text-primary)" fontSize="11" fontWeight="800">DWT Unit (4 Data Slots)</text>
          <text x="240" y="138" fill="var(--text-secondary)" fontSize="10">GDB `watch var` (SRAM 0x2000xxxx)</text>
          <text x="240" y="153" fill="var(--text-muted)" fontSize="9">Traps writes by ISR or DMA-free CPU</text>

          <line x1="438" y1="90" x2="486" y2="90" stroke="var(--wire-fault)" strokeWidth="2.2" strokeDasharray="5 3" />
          <polygon points="486,90 477,85 477,95" fill="var(--wire-fault)" />

          <rect x="490" y="24" width="194" height="140" rx="8" fill="var(--status-danger-bg)" stroke="var(--wire-fault)" />
          <text x="502" y="48" fill="var(--text-primary)" fontSize="12" fontWeight="800">Host addr2line</text>
          <text x="502" y="70" fill="var(--text-secondary)" fontSize="10">Input: 0x080004A2</text>
          <text x="502" y="88" fill="var(--text-secondary)" fontSize="10">+ firmware.elf (-g3)</text>
          <text x="502" y="114" fill="var(--text-primary)" fontSize="10" fontWeight="700">Output: src/main.c:42</text>
          <text x="502" y="138" fill="var(--text-muted)" fontSize="9">Foundation for L09 HardFault</text>
        </svg>
      </Figure>
    </div>
  ),

  deepDive: {
    titleEn: 'Deep dive: GCC 15.2 -std=gnu11, -Og -g3, .bin base addresses, and usbipd-win',
    titleVi: 'Đào sâu: GCC 15.2 -std=gnu11, -Og -g3, địa chỉ gốc .bin và usbipd-win',
    children: (
      <div>
        <BilingualText
          en="1) GCC 15.2 Language Standard Pitfall: Starting with GCC 15, the default C dialect switched to `-std=gnu23` (where `bool`, `true`, `false` are keywords and empty parameter lists `void fn()` mean `void fn(void)`). Legacy STMicroelectronics CMSIS headers shipped with older Cube packages can trigger compile errors under C23, so always pin `-std=gnu11` in STM32 `CMakeLists.txt`."
          vi="1) Bẫy chuẩn ngôn ngữ trên GCC 15.2: Từ GCC 15, chuẩn mặc định chuyển sang `-std=gnu23` (khiến `bool`, `true`, `false` trở thành từ khóa và danh sách tham số rỗng `void fn()` mang nghĩa `void fn(void)`). Các header CMSIS cũ của ST có thể báo lỗi hàng loạt dưới C23, nên hãy luôn khóa `-std=gnu11` trong `CMakeLists.txt` của STM32."
        />
        <BilingualText
          en="2) Why `-Og` + `-g3` instead of `-O0`: `-O0` bloats Cortex-M4 machine code and hides uninitialized-variable warnings; `-Og` keeps debugging step-friendly while enabling optimization diagnostics, and `-g3` includes macro definitions and full DWARF line info inside `.elf` (which takes zero bytes on the STM32 Flash itself because debug sections are not marked `ALLOC`)."
          vi="2) Vì sao chọn `-Og` + `-g3` thay vì `-O0`: `-O0` làm phình mã máy Cortex-M4 và giấu mất một số cảnh báo biến chưa khởi tạo; `-Og` vẫn cho phép nhảy từng bước dễ dàng mà vẫn bật kiểm tra tối ưu, còn `-g3` nhúng cả macro và bảng dòng DWARF vào `.elf` (không tốn bất kỳ byte nào trên Flash thật của STM32 vì các vùng debug không mang cờ `ALLOC`)."
        />
        <BilingualText
          en="3) Always test both `-Og` and `-O2` / `-Os`: Per the course coding discipline, firmware must pass both Debug (`-Og`) and Release (`-O2` / `-Os`) on hardware so missing `volatile` qualifiers on peripheral registers or ISR flags are exposed immediately."
          vi="3) Luôn kiểm thử cả `-Og` lẫn `-O2` / `-Os`: Theo kỷ luật lập trình của khóa học, firmware phải chạy đúng ở cả bản Debug (`-Og`) lẫn Release (`-O2` / `-Os`) trên mạch thật để lộ ngay lỗi thiếu từ khóa `volatile` ở thanh ghi ngoại vi hoặc cờ ngắt."
        />
      </div>
    ),
  },

  figures: [],

  keyTerms: [
    {
      term: 'Cross-Compiler (arm-none-eabi-gcc)',
      en: 'A compiler executing on your PC (`x86_64`) that produces bare-metal Arm Thumb-2 machine code (`none-eabi`: no OS kernel ABI).',
      vi: 'Trình biên dịch chạy trên PC (`x86_64`) để sinh mã máy Arm Thumb-2 chạy trần không hệ điều hành (`none-eabi`).',
    },
    {
      term: 'ELF (.elf)',
      en: 'Master linked binary holding machine sections, load addresses, symbol tables, and DWARF source-line debug metadata.',
      vi: 'Tệp nhị phân chuẩn sau liên kết chứa mã máy, địa chỉ nạp, bảng ký hiệu và siêu dữ liệu gỡ lỗi DWARF ánh xạ từng dòng nguồn.',
    },
    {
      term: 'BIN (.bin) & HEX (.hex)',
      en: 'Raw contiguous Flash byte dump (`.bin`, needs explicit `0x08000000` offset) vs address-tagged ASCII image (`.hex`).',
      vi: 'Tệp byte thô liên tiếp (`.bin`, phải chỉ rõ địa chỉ `0x08000000` khi nạp) so với tệp ASCII có gắn sẵn địa chỉ từng dòng (`.hex`).',
    },
    {
      term: '.text / .rodata / .data / .bss',
      en: 'Linker sections: code & constants in Flash (`.text`/`.rodata`), non-zero mutable globals copied from Flash to SRAM (`.data`), and zeroed SRAM globals (`.bss`).',
      vi: 'Các phân vùng liên kết: mã lệnh & hằng số ở Flash (`.text`/`.rodata`), biến khởi tạo khác 0 chép từ Flash sang SRAM (`.data`), và biến khởi tạo bằng 0 ở SRAM (`.bss`).',
    },
    {
      term: 'SWD (Serial Wire Debug)',
      en: 'Arm 2-pin debug protocol (`SWDIO` on `PA13`, `SWCLK` on `PA14`, plus `NRST` and `GND`) used to program and halt STM32 MCUs.',
      vi: 'Giao thức gỡ lỗi 2 dây của Arm (`SWDIO` ở `PA13`, `SWCLK` ở `PA14`, kèm `NRST` và `GND`) để nạp và điều khiển lõi STM32.',
    },
    {
      term: 'ST-LINK/V2-1',
      en: 'The integrated USB-to-SWD programmer/debugger and Virtual COM Port bridge on the upper section of the ST Nucleo-F446RE board.',
      vi: 'Mạch chuyển USB sang SWD và cổng COM ảo tích hợp sẵn ở phần nửa trên của bo mạch ST Nucleo-F446RE.',
    },
    {
      term: 'OpenOCD',
      en: 'Open On-Chip Debugger daemon translating USB probe traffic (ST-LINK) into a GDB TCP server (`localhost:3333`) and flasher.',
      vi: 'Dịch vụ gỡ lỗi mã nguồn mở chuyển giao tiếp đầu dò USB (ST-LINK) thành máy chủ GDB TCP (`localhost:3333`) và trình nạp Flash.',
    },
    {
      term: 'Connect Under Reset (SRST)',
      en: 'Debugger mode asserting `NRST` LOW while initiating SWD so locked pins (`PA13`/`PA14`) or sleeping cores are halted before firmware runs.',
      vi: 'Chế độ giữ chân `NRST` mức THẤP khi bắt tay SWD giúp cứu kết nối khi firmware trước đó khóa chân `PA13`/`PA14` hoặc cho chip ngủ.',
    },
    {
      term: 'FPB (Flash Patch and Breakpoint)',
      en: 'Cortex-M4 hardware unit providing 6 instruction address comparators for setting breakpoints inside read-only Flash.',
      vi: 'Khối phần cứng trên Cortex-M4 cung cấp 6 bộ so sánh địa chỉ lệnh để đặt breakpoint trong bộ nhớ Flash chỉ đọc.',
    },
    {
      term: 'DWT (Data Watchpoint and Trace)',
      en: 'Cortex-M4 hardware debug block offering 4 data watchpoints (`watch var`) and cycle counting (`CYCCNT`).',
      vi: 'Khối gỡ lỗi phần cứng trên Cortex-M4 cung cấp 4 điểm canh dữ liệu (`watch var`) và bộ đếm chu kỳ xung (`CYCCNT`).',
    },
    {
      term: 'arm-none-eabi-addr2line',
      en: 'Utility reading DWARF tables inside `.elf` to map raw hexadecimal Flash addresses back to exact C function and line numbers.',
      vi: 'Công cụ đọc bảng DWARF trong `.elf` để dịch địa chỉ thập lục phân trên Flash về đúng tên hàm và số dòng C.',
    },
    {
      term: 'Option Bytes (RDP)',
      en: 'Non-volatile STM32 configuration bytes; setting Readout Protection Level 2 (`0xCC`) permanently disables SWD and bricks development access.',
      vi: 'Các byte cấu hình không mất dữ liệu của STM32; đặt mức bảo vệ đọc Level 2 (`0xCC`) sẽ khóa vĩnh viễn SWD và làm brick khả năng nạp sửa.',
    },
  ],

  workedExamples: [
    {
      titleEn: 'Example 1 (Simplest): Minimal CMake Toolchain File for STM32F446RE (GCC 15.2 -std=gnu11)',
      titleVi: 'Ví dụ 1 (Mức cơ bản): Tệp CMake Toolchain chuẩn cho STM32F446RE (GCC 15.2 -std=gnu11)',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="Save this reusable toolchain file once and pass `-DCMAKE_TOOLCHAIN_FILE=cmake/stm32f446re_toolchain.cmake` when building STM32 targets in Phase 2 onward."
            vi="Lưu tệp toolchain dùng lại này một lần và truyền `-DCMAKE_TOOLCHAIN_FILE=cmake/stm32f446re_toolchain.cmake` khi dựng firmware STM32 từ Chặng 2 trở đi."
          />
        </div>
      ),
      code: {
        titleEn: 'cmake/stm32f446re_toolchain.cmake',
        titleVi: 'cmake/stm32f446re_toolchain.cmake',
        language: 'CMake',
        toolchain: 'arm-none-eabi-gcc 15.2 (-std=gnu11) + CMake + Ninja',
        level: 'Cross-Toolchain Config',
        code: TOOLCHAIN_CMAKE_CODE,
        annotations: TOOLCHAIN_CMAKE_ANNOTATIONS,
      },
    },
    {
      titleEn: 'Example 2 (Realistic): Full Build-Size-Flash-Debug-addr2line Workflow',
      titleVi: 'Ví dụ 2 (Thực tế): Chuỗi Kiểm tra Kích thước - Nạp - Gỡ lỗi GDB - Giải mã addr2line',
      intro: (
        <div style={{ marginBottom: 'var(--space-2)' }}>
          <BilingualText
            en="This end-to-end terminal sequence verifies memory budget, flashes the `.elf`, inspects core registers, and translates a captured Flash `$pc` back to C source."
            vi="Chuỗi lệnh hoàn chỉnh này kiểm tra ngân sách bộ nhớ, nạp tệp `.elf`, đọc thanh ghi lõi và dịch một địa chỉ `$pc` thu được về đúng dòng mã nguồn C."
          />
        </div>
      ),
      code: {
        titleEn: 'OpenOCD + GDB + addr2line Session',
        titleVi: 'Phiên làm việc OpenOCD + GDB + addr2line',
        language: 'Shell + GDB',
        toolchain: 'OpenOCD + arm-none-eabi-gdb + arm-none-eabi-addr2line [version not verified]',
        level: 'Bare-metal SWD',
        code: GDB_SESSION_CODE,
        annotations: GDB_SESSION_ANNOTATIONS,
      },
    },
  ],

  commonMistakes: (
    <div>
      <ol>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="1. Omitting -std=gnu11 on arm-none-eabi-gcc 15.2" vi="1. Quên truyền -std=gnu11 trên arm-none-eabi-gcc 15.2" inline />
          </strong>
          <BilingualText
            en="GCC 15 defaults to `-std=gnu23`, causing cryptic syntax errors inside older CMSIS device headers. Set `-std=gnu11` explicitly."
            vi="GCC 15 mặc định dùng `-std=gnu23`, gây lỗi cú pháp hàng loạt trong các tệp CMSIS cũ. Hãy đặt tường minh `-std=gnu11`."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="2. Deleting firmware.elf after generating firmware.bin" vi="2. Xóa tệp firmware.elf sau khi đã tạo firmware.bin" inline />
          </strong>
          <BilingualText
            en="Without the matching `.elf`, `addr2line` and GDB cannot resolve crash addresses back to source lines."
            vi="Thiếu tệp `.elf` khớp với bản đã nạp, `addr2line` và GDB không thể tra ngược địa chỉ lỗi về dòng mã nguồn."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="3. Ignoring the `data` column in arm-none-eabi-size" vi="3. Bỏ qua cột `data` khi đọc kết quả arm-none-eabi-size" inline />
          </strong>
          <BilingualText
            en="Non-zero initialized arrays consume BOTH Flash (`text + data`) and SRAM (`data + bss`). Keep large buffers zero-initialized (`.bss`) or `const` (`.rodata`)."
            vi="Mảng khởi tạo khác 0 chiếm dụng CẢ Flash (`text + data`) lẫn SRAM (`data + bss`). Hãy giữ mảng đệm lớn ở dạng khởi tạo bằng 0 (`.bss`) hoặc `const` (`.rodata`)."
          />
        </li>
        <li style={{ marginBottom: 'var(--space-3)' }}>
          <strong>
            <BilingualText en="4. Leaving more than 6 Flash breakpoints active in GDB" vi="4. Để quá 6 breakpoint trên Flash đang bật cùng lúc trong GDB" inline />
          </strong>
          <BilingualText
            en="Cortex-M4 FPB supports 6 hardware instruction comparators (`Verify`). Delete unused breakpoints (`delete <id>`) instead of piling them up."
            vi="Khối FPB của Cortex-M4 chỉ có 6 bộ so sánh lệnh phần cứng (`Verify`). Hãy xóa bớt breakpoint cũ (`delete <id>`) thay vì cộng dồn."
          />
        </li>
        <li>
          <strong>
            <BilingualText en="5. Using a charge-only Mini-B USB cable or missing JP6/CN2" vi="5. Dùng cáp USB Mini-B chỉ sạc hoặc quên đóng JP6/CN2" inline />
          </strong>
          <BilingualText
            en="Charge-only cables light `LD1` without enumerating USB, and an unplugged `JP6 (IDD)` leaves the STM32 at 0 V."
            vi="Cáp chỉ sạc vẫn làm đèn `LD1` sáng nhưng không nhận thiết bị USB, còn hở cầu nối `JP6 (IDD)` làm STM32 mất nguồn 0 V."
          />
        </li>
      </ol>
    </div>
  ),

  recapBullets: [
    {
      en: 'Pin `-std=gnu11` when cross-compiling CMSIS code with `arm-none-eabi-gcc 15.2` and keep `-g3` in `.elf` for `addr2line`.',
      vi: 'Luôn khóa `-std=gnu11` khi biên dịch chéo mã CMSIS bằng `arm-none-eabi-gcc 15.2` và giữ `-g3` trong `.elf` cho `addr2line`.',
    },
    {
      en: 'Flash footprint is `text + data` (at `0x08000000`); SRAM footprint is `data + bss + stack` (at `0x20000000`).',
      vi: 'Dung lượng Flash là `text + data` (tại `0x08000000`); dung lượng SRAM là `data + bss + stack` (tại `0x20000000`).',
    },
    {
      en: 'ST-LINK/V2-1 + `OpenOCD` + `arm-none-eabi-gdb` debug non-intrusively over 2-wire SWD (`PA13`/`PA14`) using `6` FPB breakpoints and `4` DWT watchpoints.',
      vi: 'ST-LINK/V2-1 + `OpenOCD` + `arm-none-eabi-gdb` gỡ lỗi không xâm lấn qua SWD 2 dây (`PA13`/`PA14`) với `6` breakpoint FPB và `4` watchpoint DWT.',
    },
    {
      en: 'Recover SWD-locked boards with Connect Under Reset (`NRST` held low), and confirm `JP5 = U5V`, `JP6 (IDD) = ON`, and `CN2 = ON`.',
      vi: 'Cứu bo mạch bị khóa SWD bằng Connect Under Reset (giữ `NRST` thấp), và kiểm tra `JP5 = U5V`, `JP6 (IDD) = ON`, `CN2 = ON`.',
    },
    {
      en: 'Never program Option Bytes to RDP Level 2 (`0xCC`), which permanently disables SWD and bricks development access.',
      vi: 'Tuyệt đối không ghi Option Bytes sang RDP Level 2 (`0xCC`), thao tác khóa vĩnh viễn SWD và làm brick khả năng nạp sửa.',
    },
  ],

  cheatSheet: (
    <div>
      <h3 style={{ marginTop: 0 }}>
        <BilingualText en="One-Screen Reference Sheet (L02)" vi="Bảng tra nhanh một màn hình (L02)" inline />
      </h3>
      <pre className="code-lines" style={{ padding: 'var(--space-3)' }}>
        <code>{`# Cross-build sanity (GCC 15.2 + Cortex-M4F)
-mcpu=cortex-m4 -mthumb -mfpu=fpv4-sp-d16 -mfloat-abi=hard -std=gnu11 -Og -g3

# Size check (Flash = text + data <= 512 KB; SRAM = data + bss + stack <= 128 KB)
arm-none-eabi-size build/firmware.elf

# OpenOCD + GDB + addr2line
openocd -f board/st_nucleo_f4.cfg
arm-none-eabi-gdb build/firmware.elf -ex "target extended-remote localhost:3333"
arm-none-eabi-addr2line -e build/firmware.elf -f -C <PC_HEX>

# Connect-Under-Reset recovery (when PA13/PA14 overwritten)
openocd -f board/st_nucleo_f4.cfg -c "reset_config srst_only srst_nogate connect_assert_srst"`}</code>
      </pre>
    </div>
  ),

  sources: [
    {
      docId: 'DS10693',
      title: 'STM32F446xC/E Datasheet',
      section: 'Memory sizes (512 KB Flash, 128 KB SRAM), VDD operating limits, pinout',
      status: 'Cited',
      url: 'https://www.st.com/',
    },
    {
      docId: 'RM0390',
      title: 'STM32F446xx Reference Manual',
      section: 'Embedded Flash Option Bytes (RDP Level 0/1/2), DBGMCU_IDCODE (0xE0042000)',
      status: 'Verify',
      url: 'https://www.st.com/',
    },
    {
      docId: 'UM1724',
      title: 'STM32 Nucleo-64 Boards User Manual (MB1136)',
      section: 'ST-LINK/V2-1, JP5 (U5V), JP6 (IDD), CN2 SWD jumpers, VCP PA2/PA3',
      status: 'Verify',
      url: 'https://www.st.com/',
    },
    {
      docId: 'PM0214',
      title: 'STM32 Cortex-M4 MCUs and MPUs Programming Manual',
      section: 'Core debug, FPB breakpoints (6) & DWT watchpoints (4)',
      status: 'Verify',
      url: 'https://www.st.com/',
    },
    {
      docId: 'ARM-GNU-TC',
      title: 'Arm GNU Toolchain Downloads & Documentation',
      section: 'arm-none-eabi-gcc, Cortex-M4F flags',
      status: 'Cited',
      url: 'https://developer.arm.com/',
    },
    {
      docId: 'GCC-15',
      title: 'GNU Compiler Collection (GCC 15 Release Notes)',
      section: 'Default -std=gnu23 mode requiring explicit -std=gnu11',
      status: 'Verify',
      url: 'https://gcc.gnu.org/',
    },
    {
      docId: 'GNU-BINUTILS',
      title: 'GNU Binutils Documentation',
      section: 'size, objcopy, and addr2line utilities',
      status: 'Cited',
      url: 'https://www.gnu.org/software/binutils/',
    },
    {
      docId: 'OPENOCD-DOCS',
      title: "OpenOCD User's Guide",
      section: 'ST-LINK interface, reset_config connect_assert_srst, GDB TCP server',
      status: 'Cited',
      url: 'https://openocd.org/',
    },
    {
      docId: 'GDB-DOCS',
      title: 'GDB: The GNU Project Debugger Documentation',
      section: 'Remote debugging, hardware breakpoints, watchpoints',
      status: 'Cited',
      url: 'https://www.sourceware.org/gdb/',
    },
    {
      docId: 'USBIPD-WIN',
      title: 'usbipd-win Project Landing Page',
      section: 'Sharing locally connected USB devices with WSL2',
      status: 'Verify',
      url: 'https://github.com/dorssel/usbipd-win',
    },
    {
      docId: 'ESP-IDF-DOCS',
      title: 'ESP-IDF Programming Guide v5.4',
      section: 'ESP32-S3 USB-Serial/JTAG & idf.py flash/openocd',
      status: 'Verify',
      url: 'https://docs.espressif.com/',
    },
  ],

  itemsToVerify: [
    {
      en: 'Verify exact `arm-none-eabi-gcc --version`, `openocd --version`, and `STM32_Programmer_CLI --version` paths installed on your PC.',
      vi: 'Kiểm tra phiên bản và đường dẫn chính xác của `arm-none-eabi-gcc --version`, `openocd --version` và `STM32_Programmer_CLI --version` trên máy của bạn.',
    },
    {
      en: 'Verify `UM1724` (MB1136) board jumper silkscreen labels (`JP5`, `JP6 IDD`, `CN2`, `CN1`, `CN6` pin 4/6) on your physical Nucleo-F446RE board.',
      vi: 'Đối chiếu nhãn in lụa các jumper (`JP5`, `JP6 IDD`, `CN2`, `CN1`, chân 4/6 trên `CN6`) trong `UM1724` và ngay trên bo mạch Nucleo-F446RE thật của bạn.',
    },
    {
      en: 'Verify exact `DBGMCU_IDCODE` (`0xE0042000`, low 12 bits `0x421`) and Option Byte `RDP` register values in STMicroelectronics `RM0390`.',
      vi: 'Kiểm tra giá trị chính xác của `DBGMCU_IDCODE` (`0xE0042000`, 12 bit thấp `0x421`) và thanh ghi Option Byte `RDP` trong tài liệu ST `RM0390`.',
    },
    {
      en: 'Verify exact FPB comparator count (`6 breakpoints`) and DWT comparator count (`4 watchpoints`) printed by OpenOCD when attached to your STM32F446RE.',
      vi: 'Xác nhận số khe FPB (`6 breakpoints`) và DWT (`4 watchpoints`) thực tế được OpenOCD in ra khi gắn vào STM32F446RE của bạn.',
    },
  ],
};
