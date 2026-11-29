export const quiz = [
  {
    id: 'L02-Q1',
    type: 'numeric',
    promptEn:
      '`arm-none-eabi-size firmware.elf` prints `text = 18432`, `data = 512`, `bss = 8192`. How many bytes of STM32F446RE Flash (`0x08000000`) does this firmware image occupy?',
    promptVi:
      'Lệnh `arm-none-eabi-size firmware.elf` in ra `text = 18432`, `data = 512`, `bss = 8192`. Ảnh firmware này chiếm bao nhiêu byte trong bộ nhớ Flash (`0x08000000`) của STM32F446RE?',
    placeholder: 'Enter integer bytes (e.g. 18944)',
    acceptedAnswers: ['18944', '18944bytes', '18944b'],
    correctDisplay: {
      en: '18944 bytes (text 18432 + data 512)',
      vi: '18944 byte (text 18432 + data 512)',
    },
    whyCorrectEn:
      'Flash stores machine instructions + read-only constants (`text = 18432`) PLUS the initial values of non-zero global/static variables (`data = 512`), totaling `18432 + 512 = 18944` bytes. Zero-initialized `.bss` (`8192`) occupies SRAM at runtime, not Flash bytes.',
    whyCorrectVi:
      'Flash lưu mã máy + hằng số chỉ đọc (`text = 18432`) CỘNG với giá trị khởi tạo ban đầu của biến toàn cục/tĩnh khác 0 (`data = 512`), tổng là `18432 + 512 = 18944` byte. Vùng `.bss` (`8192`) chỉ chiếm SRAM khi chạy chứ không tốn byte trong Flash.',
    fallbackMisconception: {
      misconceptionEn: 'Either omitting `.data` (answering `18432`) or adding `.bss` (`27136`) into the Flash total.',
      misconceptionVi: 'Hoặc bỏ sót vùng `.data` (trả lời `18432`), hoặc cộng nhầm cả `.bss` (`27136`) vào dung lượng Flash.',
      whyFailsEn:
        'Non-zero initialized globals (`int x = 42;`) live in SRAM when running, so their initial `42` bytes must sit in Flash so `Reset_Handler` can copy them to SRAM on boot. Zero-initialized `.bss` needs no stored payload in Flash—startup zeroes SRAM in a loop.',
      whyFailsVi:
        'Biến khởi tạo khác 0 (`int x = 42;`) nằm trong SRAM khi chạy, nên giá trị `42` ban đầu phải lưu trong Flash để `Reset_Handler` sao chép sang SRAM lúc khởi động. Còn `.bss` khởi tạo bằng 0 không cần chép dữ liệu mẫu từ Flash — mã khởi động xóa vùng SRAM đó về 0 bằng vòng lặp.',
    },
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Cross-Compilation & ELF Artifacts',
    sectionLabelVi: 'Phần 4: Biên dịch chéo & Các tệp ELF/BIN',
  },
  {
    id: 'L02-Q2',
    type: 'mcq',
    promptEn:
      'What will happen if `firmware.elf` was linked for base address `0x08000000`, converted to raw `firmware.bin`, and flashed to `0x08004000` (without a bootloader or matching linker `ORIGIN`)?',
    promptVi:
      'Điều gì sẽ xảy ra nếu `firmware.elf` được liên kết cho địa chỉ gốc `0x08000000`, đổi sang tệp nhị phân thô `firmware.bin`, rồi nạp vào `0x08004000` (khi không có bootloader hay chỉnh `ORIGIN` trong linker script)?',
    options: [
      {
        id: 'a',
        en: 'STM32 hardware automatically detects the 16 KB offset and executes `firmware.bin` normally from `0x08004000`.',
        vi: 'Phần cứng STM32 tự động nhận ra độ lệch 16 KB và chạy `firmware.bin` bình thường từ `0x08004000`.',
        misconception: {
          misconceptionEn: 'Assuming raw `.bin` files contain relocation metadata or that Cortex-M4 boots from arbitrary Flash sectors.',
          misconceptionVi: 'Tưởng rằng tệp `.bin` thô chứa thông tin định vị lại (relocation) hoặc Cortex-M4 tự tìm điểm khởi động ở bất kỳ sector Flash nào.',
          whyFailsEn:
            'With default boot pins (`BOOT0 = 0`), Cortex-M4 fetches the initial MSP (`0x08000000`) and `Reset_Handler` (`0x08000004`) strictly from `0x08000000`, and `.bin` carries zero address metadata—plus absolute literal addresses inside `firmware.bin` still point to `0x08000xxx`.',
          whyFailsVi:
            'Với chân khởi động mặc định (`BOOT0 = 0`), Cortex-M4 luôn đọc MSP ban đầu (`0x08000000`) và `Reset_Handler` (`0x08000004`) cố định từ `0x08000000`, còn tệp `.bin` không hề mang địa chỉ gốc — ngoài ra các địa chỉ tuyệt đối trong mã máy vẫn trỏ về `0x08000xxx`.',
        },
      },
      {
        id: 'b',
        en: 'With `BOOT0 = 0`, the CPU still boots from `0x08000000` (either running stale code/erased `0xFFFFFFFF` and faulting), and even jumping manually fails because `.bin` contains no relocation info and its vector/absolute addresses point to `0x08000xxx`.',
        vi: 'Ở chế độ `BOOT0 = 0`, CPU vẫn khởi động từ `0x08000000` (chạy mã cũ hoặc gặp `0xFFFFFFFF` bị xóa rồi lỗi), và dù nhảy thủ công vẫn hỏng vì `.bin` không có thông tin địa chỉ còn bảng vector/địa chỉ tuyệt đối vẫn trỏ về `0x08000xxx`.',
      },
      {
        id: 'c',
        en: 'OpenOCD refuses to flash `.bin` unless you pass `-g3` to `arm-none-eabi-gcc`.',
        vi: 'OpenOCD từ chối nạp tệp `.bin` trừ khi bạn truyền cờ `-g3` cho `arm-none-eabi-gcc`.',
        misconception: {
          misconceptionEn: 'Confusing DWARF debug symbols (`-g3` inside `.elf`) with raw Flash bytes inside `.bin`.',
          misconceptionVi: 'Nhầm lẫn ký hiệu gỡ lỗi DWARF (`-g3` nằm trong `.elf`) với chuỗi byte thô nạp Flash trong `.bin`.',
          whyFailsEn:
            'A raw `.bin` file contains zero DWARF debug symbols; OpenOCD flashes raw bytes wherever you tell it (`0x08004000`), even if that address is mismatched with the linker script.',
          whyFailsVi:
            'Tệp `.bin` thô không chứa ký hiệu DWARF nào; OpenOCD vẫn ghi chuỗi byte vào đúng địa chỉ bạn chỉ định (`0x08004000`) dù bị lệch so với linker script.',
        },
      },
      {
        id: 'd',
        en: 'The `.data` section stays in `.elf` and is skipped by `objcopy -O binary`.',
        vi: 'Vùng `.data` nằm lại trong `.elf` và bị `objcopy -O binary` bỏ qua.',
        misconception: {
          misconceptionEn: 'Thinking `.bin` omits `.data` initializers.',
          misconceptionVi: 'Nghĩ rằng tệp `.bin` bỏ qua dữ liệu khởi tạo `.data`.',
          whyFailsEn:
            '`arm-none-eabi-objcopy -O binary` copies loadable sections (`text`, `rodata`, and `.data` load image); the bug here is address mismatch (`0x08000000` vs `0x08004000`), not missing `.data`.',
          whyFailsVi:
            '`arm-none-eabi-objcopy -O binary` vẫn sao chép các vùng nạp vào Flash (`text`, `rodata` và ảnh nạp `.data`); lỗi ở đây là sai lệch địa chỉ gốc (`0x08000000` so với `0x08004000`).',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Raw `.bin` files omit section base addresses, so flashing at the wrong offset leaves `0x08000000` empty/stale while hardcoding wrong absolute addresses inside the image. Flashing `.elf` directly (or passing the exact `0x08000000` base address to `.bin`) keeps addresses aligned.',
    whyCorrectVi:
      'Tệp `.bin` thô không chứa địa chỉ gốc, nên nạp sai độ lệch làm vùng `0x08000000` bị trống hoặc giữ mã cũ trong khi mọi địa chỉ tuyệt đối trong ảnh bị lệch. Nạp thẳng `.elf` (hoặc truyền đúng địa chỉ gốc `0x08000000` cho `.bin`) giúp địa chỉ khớp hoàn toàn.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: ELF vs BIN vs HEX Artifacts',
    sectionLabelVi: 'Phần 4: So sánh tệp ELF, BIN và HEX',
  },
  {
    id: 'L02-Q3',
    type: 'mcq',
    promptEn:
      'What will happen when you run `openocd -f board/st_nucleo_f4.cfg` if the `JP6 (IDD)` jumper cap on your ST Nucleo-F446RE is unplugged while the ST-LINK USB LED (`LD1`) is glowing?',
    promptVi:
      'Điều gì sẽ xảy ra khi bạn chạy `openocd -f board/st_nucleo_f4.cfg` nếu cầu nối `JP6 (IDD)` trên ST Nucleo-F446RE đang bị rút ra trong khi đèn USB ST-LINK (`LD1`) vẫn sáng?',
    options: [
      {
        id: 'a',
        en: 'OpenOCD flashes normally because USB powers both ST-LINK and STM32F446RE directly without `JP6`.',
        vi: 'OpenOCD vẫn nạp bình thường vì cổng USB cấp nguồn trực tiếp cho cả ST-LINK và STM32F446RE không qua `JP6`.',
        misconception: {
          misconceptionEn: 'Assuming `LD1` (ST-LINK power) proves the target STM32F446RE `VDD` rail is powered.',
          misconceptionVi: 'Tưởng rằng đèn `LD1` sáng (nguồn ST-LINK) đồng nghĩa chân `VDD` của chip STM32F446RE đã có điện.',
          whyFailsEn:
            'On Nucleo-F446RE (`MB1136`), `JP6 (IDD)` sits in series with the STM32F446RE `VDD` supply so you can insert an ammeter (`L22`). Removing `JP6` opens the `VDD` circuit to the target MCU even while ST-LINK stays powered.',
          whyFailsVi:
            'Trên Nucleo-F446RE (`MB1136`), `JP6 (IDD)` mắc nối tiếp trên đường cấp nguồn `VDD` cho STM32F446RE để bạn kẹp đồng hồ đo dòng (`L22`). Tháo `JP6` sẽ ngắt hoàn toàn nguồn `VDD` vào chip đích dù ST-LINK vẫn có điện.',
        },
      },
      {
        id: 'b',
        en: 'ST-LINK reports `target voltage = 0.000000` (or fails to probe the Cortex-M4 core) because `JP6 (IDD)` disconnects `VDD` to the STM32F446RE.',
        vi: 'ST-LINK báo `target voltage = 0.000000` (hoặc không thăm dò được lõi Cortex-M4) vì tháo `JP6 (IDD)` làm hở mạch nguồn `VDD` tới STM32F446RE.',
      },
      {
        id: 'c',
        en: 'The Nucleo board permanently locks Option Bytes into Readout Protection Level 2.',
        vi: 'Mạch Nucleo tự động khóa vĩnh viễn Option Bytes sang Readout Protection Level 2.',
        misconception: {
          misconceptionEn: 'Confusing an open supply jumper with an irreversible Flash Option Byte write.',
          misconceptionVi: 'Nhầm việc hở cầu nối nguồn với thao tác ghi Option Byte không thể đảo ngược.',
          whyFailsEn:
            'Unplugging `JP6` cuts power harmlessly and does not write Flash Option Bytes.',
          whyFailsVi:
            'Rút `JP6` chỉ làm ngắt nguồn an toàn, hoàn toàn không ghi vào thanh ghi Option Bytes trong Flash.',
        },
      },
      {
        id: 'd',
        en: 'STM32F446RE automatically switches to running from `USART2` TX parasitic power at 5 V.',
        vi: 'STM32F446RE tự động chuyển sang chạy bằng nguồn ký sinh 5 V qua chân `USART2` TX.',
        misconception: {
          misconceptionEn: 'Confusing unwanted GPIO back-powering leaks with normal power switching.',
          misconceptionVi: 'Nhầm hiện tượng rò dòng ngược ngoài ý muốn qua GPIO với cơ chế cấp nguồn hợp lệ.',
          whyFailsEn:
            'Back-powering through ESD diodes is a parasitic fault to eliminate (`L22`), never a valid SWD supply—and `LD1` / `JP6` open-VDD still prevents normal `OpenOCD` `VDD` sensing.',
          whyFailsVi:
            'Rò dòng qua diode ESD là lỗi ký sinh cần triệt tiêu (`L22`), không phải đường cấp nguồn hợp lệ — và hở `JP6` làm `OpenOCD` không đo được `VDD` chuẩn.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      '`JP6 (IDD)` feeds `VDD` to the STM32F446RE. When `JP6` is open (and no ammeter bridges it), ST-LINK USB stays alive (`LD1` lit) while the target MCU has 0 V `VDD`, so OpenOCD cannot sense target voltage or connect over SWD.',
    whyCorrectVi:
      '`JP6 (IDD)` dẫn nguồn `VDD` vào STM32F446RE. Khi rút `JP6` (và chưa nối đồng hồ đo dòng thay thế), mạch ST-LINK vẫn sống (`LD1` sáng) nhưng chip đích mất nguồn `VDD` (0 V), khiến OpenOCD không dò được điện áp đích hay kết nối SWD.',
    sectionAnchor: 'part-9-lab',
    sectionLabelEn: 'Part 9: Nucleo-F446RE Bench Lab & Jumpers',
    sectionLabelVi: 'Phần 9: Thực hành Nucleo-F446RE & Các Jumper',
  },
  {
    id: 'L02-Q4',
    type: 'mcq',
    promptEn:
      'What will happen in `arm-none-eabi-gdb` when debugging code running from STM32F446RE internal Flash (`0x0800xxxx`) if you already have 6 active breakpoints and add a 7th breakpoint (`break helper_fn`) before typing `continue`?',
    promptVi:
      'Điều gì sẽ xảy ra trong `arm-none-eabi-gdb` khi gỡ lỗi mã chạy từ Flash nội STM32F446RE (`0x0800xxxx`) nếu bạn đã đặt 6 breakpoint đang bật và thêm breakpoint thứ 7 (`break helper_fn`) trước khi gõ `continue`?',
    options: [
      {
        id: 'a',
        en: 'GDB silently ignores breakpoints 1 through 6 and replaces them with breakpoint 7.',
        vi: 'GDB âm thầm bỏ qua breakpoint 1 đến 6 và thay thế bằng breakpoint thứ 7.',
        misconception: {
          misconceptionEn: 'Assuming GDB silently deletes earlier breakpoints without warning.',
          misconceptionVi: 'Nghĩ rằng GDB tự động xóa âm thầm các breakpoint cũ mà không báo lỗi.',
          whyFailsEn:
            'GDB never drops user breakpoints silently; when the target Flash Patch and Breakpoint (FPB) hardware comparators are exhausted, GDB fails to insert the 7th breakpoint and prints an error.',
          whyFailsVi:
            'GDB không bao giờ tự xóa breakpoint của bạn một cách im lặng; khi hết bộ so sánh phần cứng FPB (Flash Patch and Breakpoint), GDB báo lỗi không chèn được breakpoint thứ 7.',
        },
      },
      {
        id: 'b',
        en: 'OpenOCD/GDB reports an error (`Cannot insert hardware breakpoint`) because the Cortex-M4 Flash Patch and Breakpoint (FPB) unit provides 6 hardware instruction comparators (`PM0214` / `Armv7-M`, Verify) and software `BKPT` patching cannot overwrite read-only Flash.',
        vi: 'OpenOCD/GDB báo lỗi (`Cannot insert hardware breakpoint`) vì khối FPB trên Cortex-M4 chỉ có 6 bộ so sánh lệnh phần cứng (`PM0214` / `Armv7-M`, Verify) và không thể tự vá lệnh `BKPT` phần mềm lên bộ nhớ Flash chỉ đọc.',
      },
      {
        id: 'c',
        en: 'GDB automatically moves the extra breakpoint to a DWT data watchpoint.',
        vi: 'GDB tự động chuyển breakpoint dư sang bộ theo dõi dữ liệu DWT.',
        misconception: {
          misconceptionEn: 'Confusing FPB instruction comparators with DWT data watchpoints.',
          misconceptionVi: 'Nhầm lẫn bộ so sánh địa chỉ lệnh FPB với điểm canh dữ liệu DWT.',
          whyFailsEn:
            'DWT watchpoints trigger on data read/write addresses (`watch var`), whereas Flash instruction breakpoints use FPB comparators. GDB does not convert `break` into a DWT watchpoint.',
          whyFailsVi:
            'DWT watchpoint kích hoạt khi đọc/ghi dữ liệu (`watch var`), còn breakpoint lệnh trong Flash dùng bộ so sánh FPB. GDB không tự đổi `break` thành watchpoint DWT.',
        },
      },
      {
        id: 'd',
        en: 'The STM32 erases Sector 0 of Flash to insert a software `BKPT` instruction.',
        vi: 'STM32 tự xóa Sector 0 của Flash để chèn lệnh `BKPT` phần mềm.',
        misconception: {
          misconceptionEn: 'Confusing RAM software breakpoints with normal GDB Flash debugging.',
          misconceptionVi: 'Nhầm cơ chế đặt breakpoint phần mềm trên RAM với gỡ lỗi bình thường trên Flash.',
          whyFailsEn:
            'GDB/OpenOCD uses hardware FPB breakpoints (`hbreak` behavior) for Flash addresses so Flash is not worn out or corrupted on every `continue`.',
          whyFailsVi:
            'GDB/OpenOCD dùng breakpoint phần cứng FPB cho địa chỉ Flash để không làm mòn hay hỏng Flash mỗi lần `continue`.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Cortex-M4 hardware typically provides 6 FPB instruction breakpoints (`Verify` exact count in OpenOCD startup log `6 breakpoints, 4 watchpoints`). When all 6 are occupied, `continue` fails until you disable or delete unused breakpoints.',
    whyCorrectVi:
      'Phần cứng Cortex-M4 thường có 6 breakpoint lệnh FPB (`Verify` con số chính xác trong log khởi động của OpenOCD `6 breakpoints, 4 watchpoints`). Khi cả 6 khe đã kín, lệnh `continue` báo lỗi cho tới khi bạn tắt hoặc xóa bớt breakpoint cũ.',
    sectionAnchor: 'part-4-core',
    sectionLabelEn: 'Part 4: Hardware Breakpoints & Watchpoints',
    sectionLabelVi: 'Phần 4: Breakpoint Phần cứng & Watchpoint',
  },
  {
    id: 'L02-Q5',
    type: 'ordering',
    promptEn:
      'Order the 4 steps from C compilation to post-crash source-line decoding on STM32F446RE:',
    promptVi:
      'Sắp xếp 4 bước từ lúc biên dịch C đến khi giải mã dòng mã nguồn sau sự cố trên STM32F446RE:',
    items: [
      {
        id: 's1-compile',
        en: 'Compile and link `firmware.elf` with `-std=gnu11 -Og -g3` (preserving DWARF symbols), and derive raw `firmware.bin` via `objcopy`.',
        vi: 'Biên dịch và liên kết `firmware.elf` với `-std=gnu11 -Og -g3` (giữ ký hiệu DWARF), rồi tách `firmware.bin` thô bằng `objcopy`.',
      },
      {
        id: 's2-flash',
        en: 'Flash `firmware.elf` (or `firmware.bin` at `0x08000000`) into STM32F446RE Flash over SWD using OpenOCD or STM32CubeProgrammer.',
        vi: 'Nạp `firmware.elf` (hoặc `firmware.bin` tại `0x08000000`) vào Flash của STM32F446RE qua giao tiếp SWD bằng OpenOCD hoặc STM32CubeProgrammer.',
      },
      {
        id: 's3-capture',
        en: 'Halt in `arm-none-eabi-gdb` (or read the fault log) to capture the numeric `PC` address (e.g. `0x080004a2`).',
        vi: 'Dừng CPU trong `arm-none-eabi-gdb` (hoặc đọc log lỗi) để thu lấy địa chỉ thanh ghi `PC` dạng số (ví dụ `0x080004a2`).',
      },
      {
        id: 's4-decode',
        en: 'Run `arm-none-eabi-addr2line -e firmware.elf -f -C 0x080004a2` on Host to translate the address back to the exact C function and line.',
        vi: 'Chạy `arm-none-eabi-addr2line -e firmware.elf -f -C 0x080004a2` trên Host để dịch địa chỉ về đúng tên hàm và số dòng C.',
      },
    ],
    initialOrder: ['s4-decode', 's2-flash', 's1-compile', 's3-capture'],
    correctOrder: ['s1-compile', 's2-flash', 's3-capture', 's4-decode'],
    correctDisplay: {
      en: 'Compile .elf (-g3) → Flash via SWD → Capture PC address → Decode with addr2line',
      vi: 'Biên dịch .elf (-g3) → Nạp qua SWD → Thu địa chỉ PC → Giải mã bằng addr2line',
    },
    whyCorrectEn:
      'You must keep the exact `.elf` produced by the same build that generated the flashed `.bin`, capture the runtime `PC` from the chip, and then query that matching `.elf` with `addr2line`.',
    whyCorrectVi:
      'Bạn phải giữ đúng tệp `.elf` sinh ra từ cùng lần dựng với tệp `.bin` đã nạp, thu địa chỉ `PC` từ chip rồi mới tra cứu trên chính tệp `.elf` khớp đó bằng `addr2line`.',
    fallbackMisconception: {
      misconceptionEn: 'Running `addr2line` on `.bin` instead of `.elf`, or decoding before flashing/capturing a matching build.',
      misconceptionVi: 'Chạy `addr2line` trên tệp `.bin` thay vì `.elf`, hoặc giải mã khi chưa nạp và thu địa chỉ từ bản dựng khớp.',
      whyFailsEn:
        'Only `.elf` carries DWARF address-to-line tables (`-g3`), and an `.elf` from a different build shifts function addresses completely.',
      whyFailsVi:
        'Chỉ tệp `.elf` mới chứa bảng ánh xạ địa chỉ-sang-dòng DWARF (`-g3`), và một tệp `.elf` từ lần dựng khác sẽ làm lệch toàn bộ địa chỉ hàm.',
    },
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: Worked Examples (ELF + addr2line)',
    sectionLabelVi: 'Phần 6: Ví dụ có lời giải (ELF + addr2line)',
  },
  {
    id: 'L02-Q6',
    type: 'mcq',
    reusesLessonId: 'L01',
    promptEn:
      'Reusing L01: What will happen if `ring_buffer.c` has a 1-byte stack array overflow and you skip Host `Clang + ASan` testing (`L01`), compiling directly with `arm-none-eabi-gcc` onto the STM32F446RE?',
    promptVi:
      'Dùng lại bài L01: Điều gì sẽ xảy ra nếu `ring_buffer.c` có lỗi tràn mảng stack 1 byte và bạn bỏ qua kiểm thử `Clang + ASan` trên Host (`L01`), biên dịch thẳng bằng `arm-none-eabi-gcc` xuống STM32F446RE?',
    options: [
      {
        id: 'a',
        en: 'The ST-LINK debugger automatically halts the STM32 on any 1-byte array overflow using ASan shadow memory.',
        vi: 'Mạch gỡ lỗi ST-LINK tự động dừng STM32 ở mọi lỗi tràn mảng 1 byte nhờ bộ nhớ bóng ASan.',
        misconception: {
          misconceptionEn: 'Assuming ST-LINK or `arm-none-eabi-gcc` runs desktop ASan redzones on bare-metal SRAM.',
          misconceptionVi: 'Tưởng rằng ST-LINK hoặc `arm-none-eabi-gcc` tự chạy vùng đỏ ASan trên SRAM của vi điều khiển.',
          whyFailsEn:
            'As covered in `L01`, STM32F446RE lacks virtual-memory ASan shadow maps. A 1-byte overflow silently corrupts adjacent SRAM variables or saved registers until a much later HardFault or logic glitch occurs.',
          whyFailsVi:
            'Như đã học ở `L01`, STM32F446RE không có bản đồ bóng ASan. Lỗi tràn 1 byte sẽ âm thầm ghi hỏng biến kế bên trong SRAM hoặc thanh ghi đã lưu cho đến khi phát sinh HardFault hay sai logic rất lâu sau đó.',
        },
      },
      {
        id: 'b',
        en: 'The 1-byte write silently corrupts adjacent SRAM on the STM32 without an immediate trap; you lose `L01`’s millisecond shadow-memory feedback.',
        vi: 'Cú ghi tràn 1 byte âm thầm làm hỏng ô nhớ SRAM kế bên trên STM32 mà không có bẫy tức thì; bạn mất đi phản hồi tức thời từ bộ nhớ bóng của `L01`.',
      },
      {
        id: 'c',
        en: 'OpenOCD refuses to load `.elf` files that contain any array indexing bug.',
        vi: 'OpenOCD từ chối nạp bất kỳ tệp `.elf` nào chứa lỗi chỉ số mảng.',
        misconception: {
          misconceptionEn: 'Thinking a Flash loader performs runtime memory verification.',
          misconceptionVi: 'Nghĩ rằng trình nạp Flash tự kiểm tra lỗi bộ nhớ lúc chạy.',
          whyFailsEn:
            'OpenOCD writes machine code bytes to Flash blindly; it cannot analyze C array bounds.',
          whyFailsVi:
            'OpenOCD chỉ ghi các byte mã máy vào Flash, hoàn toàn không phân tích biên mảng C.',
        },
      },
      {
        id: 'd',
        en: 'The FPB unit in Cortex-M4 automatically watches every byte of every local stack array.',
        vi: 'Khối FPB trong Cortex-M4 tự động canh giữ từng byte của mọi mảng cục bộ trên stack.',
        misconception: {
          misconceptionEn: 'Confusing the 6-slot Flash instruction comparator (FPB) with byte-level RAM shadowing.',
          misconceptionVi: 'Nhầm khối so sánh 6 địa chỉ lệnh Flash (FPB) với cơ chế theo dõi từng byte RAM.',
          whyFailsEn:
            'FPB compares Flash instruction fetch addresses (up to 6 breakpoints); it does not guard arbitrary stack array bounds.',
          whyFailsVi:
            'FPB chỉ so sánh địa chỉ nạp lệnh trên Flash (tối đa 6 breakpoint), không bảo vệ biên cho mảng stack.',
        },
      },
    ],
    correctOptionId: 'b',
    whyCorrectEn:
      'Host ASan (`L01`) catches 1-byte spatial errors deterministically before flashing. On bare-metal STM32F446RE, there are no redzones around local arrays, so the write silently alters neighboring SRAM.',
    whyCorrectVi:
      'ASan trên Host (`L01`) bắt lỗi tràn 1 byte tức thì trước khi nạp chip. Trên STM32F446RE bare-metal không có vùng đỏ quanh mảng cục bộ nên lệnh ghi âm thầm sửa hỏng vùng SRAM lân cận.',
    sectionAnchor: 'part-8-targets',
    sectionLabelEn: 'Part 8: On Each Target',
    sectionLabelVi: 'Phần 8: Trên từng nền tảng',
  },
  {
    id: 'L02-Q7',
    type: 'short',
    reusesLessonId: 'L01',
    promptEn:
      'Reusing L01: `arm-none-eabi-gcc 15.2` defaults to `-std=gnu23`, which breaks legacy STM32 CMSIS headers. Which explicit language-standard flag should you pass in `CMakeLists.txt` for STM32F446RE C11 builds?',
    promptVi:
      'Dùng lại bài L01: `arm-none-eabi-gcc 15.2` mặc định dùng `-std=gnu23`, gây lỗi khi biên dịch header CMSIS cũ của STM32. Bạn phải truyền cờ chuẩn ngôn ngữ tường minh nào trong `CMakeLists.txt` cho bản dựng C11 trên STM32F446RE?',
    placeholder: 'e.g. -std=gnu11',
    acceptedAnswers: ['-std=gnu11', 'gnu11'],
    correctDisplay: {
      en: '-std=gnu11',
      vi: '-std=gnu11',
    },
    whyCorrectEn:
      'Passing `-std=gnu11` forces C11 with GNU extensions required by CMSIS inline assembly/intrinsics (`__ASM`, `typeof`, etc.) and overrides GCC 15’s C23 default.',
    whyCorrectVi:
      'Truyền `-std=gnu11` ép trình biên dịch dùng C11 kèm mở rộng GNU mà CMSIS cần cho hợp ngữ nội tuyến/intrinsic, đồng thời ghi đè mặc định C23 của GCC 15.',
    fallbackMisconception: {
      misconceptionEn: 'Leaving the default standard (`-std=gnu23`) or passing strict `-std=c11` to files that include vendor CMSIS headers.',
      misconceptionVi: 'Giữ nguyên mặc định (`-std=gnu23`) hoặc truyền `-std=c11` thuần cho tệp có nhúng header CMSIS của hãng.',
      whyFailsEn:
        'Pure portable `.c` modules use `-std=c11`, whereas MCU-facing files including CMSIS headers need `-std=gnu11` on GCC 15.2.',
      whyFailsVi:
        'Các mô-đun C11 thuần khả chuyển dùng `-std=c11`, còn tệp giao tiếp MCU có nhúng CMSIS cần `-std=gnu11` trên GCC 15.2.',
    },
    sectionAnchor: 'part-6-examples',
    sectionLabelEn: 'Part 6: STM32 CMake Toolchain Example',
    sectionLabelVi: 'Phần 6: Ví dụ CMake Toolchain cho STM32',
  },
];
