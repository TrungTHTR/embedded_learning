import React from 'react';
import { BilingualText } from '../../components/index.js';

export const lab = {
  goal: {
    en: 'Physically connect ST Nucleo-F446RE, verify power/SWD jumpers, check ELF memory footprint, attach OpenOCD + arm-none-eabi-gdb, read DBGMCU_IDCODE (0xE0042000), halt/reset the core, and decode a Flash PC address with addr2line.',
    vi: 'Kết nối vật lý ST Nucleo-F446RE, kiểm tra các cầu nối nguồn/SWD, xem dung lượng tệp ELF, kết nối OpenOCD + arm-none-eabi-gdb, đọc thanh ghi DBGMCU_IDCODE (0xE0042000), dừng/reset lõi và giải mã địa chỉ PC bằng addr2line.',
  },
  parts: [
    {
      name: 'ST Nucleo-F446RE (MB1136)',
      en: 'Target MCU board with integrated ST-LINK/V2-1 programmer/debugger (`3.3 V` logic, `512 KB` Flash, `128 KB` SRAM).',
      vi: 'Bo mạch mục tiêu tích hợp sẵn mạch nạp/gỡ lỗi ST-LINK/V2-1 (mức logic `3,3 V`, `512 KB` Flash, `128 KB` SRAM).',
    },
    {
      name: 'USB Mini-B Data Cable (CN1)',
      en: 'Must carry D+/D- data wires (avoid charge-only USB cables); supplies `5 V` to `U5V` (`JP5`) and enumerates ST-LINK + Virtual COM Port.',
      vi: 'Phải có đủ dây dữ liệu D+/D- (tránh cáp chỉ sạc); cấp `5 V` vào `U5V` (`JP5`) và nhận diện ST-LINK + cổng COM ảo.',
    },
    {
      name: 'Host PC Toolchain',
      en: '`arm-none-eabi-gcc 15.2`, `arm-none-eabi-size`, `arm-none-eabi-gdb`, `arm-none-eabi-addr2line`, and `OpenOCD` (plus `usbipd-win` if running tools inside WSL2).',
      vi: '`arm-none-eabi-gcc 15.2`, `arm-none-eabi-size`, `arm-none-eabi-gdb`, `arm-none-eabi-addr2line` và `OpenOCD` (kèm `usbipd-win` nếu chạy trong WSL2).',
    },
    {
      name: 'Digital Multimeter (Optional check)',
      en: 'Verify `3.3 V` (`±5%`) between `CN6` pin 4 (`+3V3`) and `CN6` pin 6 (`GND`) if target voltage errors appear.',
      vi: 'Kiểm tra điện áp `3,3 V` (`±5%`) giữa chân 4 (`+3V3`) và chân 6 (`GND`) trên hàng cắm `CN6` nếu gặp lỗi không dò được điện áp đích.',
    },
  ],
  caution: {
    titleEn: 'Caution: Option Bytes (RDP Level 2), Jumper Positions, and 3.3 V Rails',
    titleVi: 'Thận trọng: Thanh ghi Option Bytes (RDP Level 2), Vị trí Jumper và Đường nguồn 3,3 V',
    en: 'Never write Flash Option Bytes (`FLASH_OPTCR`) with Readout Protection Level 2 (`0xCC`): Level 2 permanently disables SWD and bootloader access on STM32F446RE and cannot be undone. Keep `JP5` on `U5V`, `JP6 (IDD)` bridged ON, and `CN2` both jumpers ON. Never feed `5 V` into `+3V3` or non-5V-tolerant pins (`VDD` absolute max `3.6 V` — DS10693, Verify).',
    vi: 'Tuyệt đối không ghi vào Flash Option Bytes (`FLASH_OPTCR`) mức bảo vệ đọc Level 2 (`0xCC`): Level 2 khóa vĩnh viễn cổng SWD lẫn bootloader trên STM32F446RE và không thể khôi phục. Giữ `JP5` ở `U5V`, đóng `JP6 (IDD)`, và đóng cả 2 jumper `CN2`. Không cấp `5 V` vào chân `+3V3` hoặc các chân không chịu 5 V (`VDD` tối đa tuyệt đối `3,6 V` — DS10693, Verify).',
  },
  wiringFigure: {
    number: 'Lab Fig 1',
    titleEn: 'ST Nucleo-F446RE (MB1136) ST-LINK/V2-1 SWD & Jumper Map',
    titleVi: 'Sơ đồ chân SWD & Các Jumper trên ST Nucleo-F446RE (MB1136)',
    captionEn: 'Confirm CN1 USB Mini-B data cable, JP5 on U5V, JP6 (IDD) ON, and both CN2 jumpers ON before launching OpenOCD.',
    captionVi: 'Kiểm tra cáp dữ liệu USB Mini-B ở CN1, JP5 đặt ở U5V, cầu nối JP6 (IDD) đang đóng và cả hai cầu nối CN2 đang đóng trước khi chạy OpenOCD.',
    altEn: 'Illustrative diagram of Nucleo-F446RE PCB showing CN1 USB Mini-B, ST-LINK/V2-1, CN2 SWD jumpers, JP5 U5V, JP6 IDD, and SWDIO PA13, SWCLK PA14, NRST, USART2 VCP PA2/PA3, 3.3V, and GND connections.',
    altVi: 'Sơ đồ minh họa bo mạch Nucleo-F446RE gồm cổng USB CN1, khối ST-LINK/V2-1, jumper CN2, JP5 U5V, JP6 IDD cùng các đường SWDIO PA13, SWCLK PA14, NRST, USART2 PA2/PA3, 3.3V và GND.',
    notToScale: true,
    legend: [
      { colorVar: 'var(--wire-power)', dashed: false, en: 'Power (+5V U5V / +3.3V VDD)', vi: 'Nguồn (+5V U5V / +3,3V VDD)' },
      { colorVar: 'var(--wire-ground)', dashed: false, en: 'Ground (GND)', vi: 'Mass (GND)' },
      { colorVar: 'var(--wire-signal)', dashed: false, en: 'SWDIO (PA13) / VCP TX-RX (PA2/PA3)', vi: 'SWDIO (PA13) / Cổng ảo TX-RX (PA2/PA3)' },
      { colorVar: 'var(--wire-clock)', dashed: true, en: 'SWCLK (PA14) / NRST', vi: 'SWCLK (PA14) / NRST' },
    ],
    source: {
      docId: 'UM1724',
      title: 'STM32 Nucleo-64 Boards User Manual (MB1136)',
      section: 'JP5, JP6 (IDD), CN2 SWD, and VCP pinout',
      status: 'Verify',
      url: 'https://www.st.com/',
    },
    svg: (
      <svg width="700" height="270" viewBox="0 0 700 270">
        <rect x="16" y="18" width="250" height="234" rx="10" fill="var(--svg-node-bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <text x="30" y="42" fill="var(--text-primary)" fontSize="13" fontWeight="800">ST-LINK/V2-1 (Top PCB)</text>
        <rect x="30" y="56" width="110" height="36" rx="4" fill="var(--status-info-bg)" stroke="var(--wire-signal)" />
        <text x="38" y="78" fill="var(--text-primary)" fontSize="11" fontWeight="700">CN1 USB Mini-B</text>
        <rect x="150" y="56" width="100" height="36" rx="4" fill="var(--status-pass-bg)" stroke="var(--status-pass)" />
        <text x="158" y="78" fill="var(--text-primary)" fontSize="11" fontWeight="700">LD1 USB OK</text>

        <rect x="30" y="110" width="220" height="58" rx="6" fill="var(--status-warn-bg)" stroke="var(--wire-clock)" />
        <text x="40" y="130" fill="var(--text-primary)" fontSize="11" fontWeight="700">CN2 Jumpers: BOTH ON (Nucleo mode)</text>
        <text x="40" y="148" fill="var(--text-secondary)" fontSize="10">Bridges ST-LINK SWD &lt;-&gt; STM32F446RE</text>

        <rect x="30" y="182" width="220" height="54" rx="6" fill="var(--bg-surface)" stroke="var(--wire-power)" />
        <text x="40" y="202" fill="var(--text-primary)" fontSize="11" fontWeight="700">JP5 = U5V (USB 5 V input)</text>
        <text x="40" y="220" fill="var(--text-secondary)" fontSize="10">3.3 V LDO regulates U5V -&gt; VDD</text>

        <rect x="410" y="18" width="270" height="234" rx="10" fill="var(--svg-node-bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <text x="424" y="42" fill="var(--text-primary)" fontSize="13" fontWeight="800">STM32F446RE Target (Bottom)</text>

        <rect x="424" y="58" width="242" height="44" rx="6" fill="var(--status-danger-bg)" stroke="var(--wire-power)" />
        <text x="434" y="76" fill="var(--text-primary)" fontSize="11" fontWeight="700">JP6 (IDD): MUST BE ON</text>
        <text x="434" y="92" fill="var(--text-secondary)" fontSize="10">3.3 V VDD path (open only for uA meter)</text>

        <rect x="424" y="116" width="242" height="62" rx="6" fill="var(--bg-surface)" stroke="var(--wire-signal)" />
        <text x="434" y="136" fill="var(--text-primary)" fontSize="11" fontWeight="700">SWD Pins: PA13 (SWDIO), PA14 (SWCLK)</text>
        <text x="434" y="154" fill="var(--text-secondary)" fontSize="10">NRST hardware reset · VCP: PA2/PA3</text>
        <text x="434" y="170" fill="var(--text-muted)" fontSize="10">Flash: 0x08000000 · SRAM: 0x20000000</text>

        <rect x="424" y="192" width="242" height="44" rx="6" fill="var(--bg-surface)" stroke="var(--wire-ground)" />
        <text x="434" y="210" fill="var(--text-primary)" fontSize="11" fontWeight="700">CN6 Power Header: Pin 4 = +3V3, Pin 6 = GND</text>
        <text x="434" y="226" fill="var(--text-secondary)" fontSize="10">Shared common GND with ST-LINK</text>

        {/* Wires between ST-LINK and Target */}
        <line x1="266" y1="80" x2="410" y2="80" stroke="var(--wire-power)" strokeWidth="2.5" />
        <text x="282" y="74" fill="var(--wire-power)" fontSize="10" fontWeight="700">+3.3V via JP6</text>

        <line x1="266" y1="126" x2="410" y2="126" stroke="var(--wire-signal)" strokeWidth="2.2" />
        <text x="282" y="120" fill="var(--wire-signal)" fontSize="10" fontWeight="700">SWDIO (PA13)</text>

        <line x1="266" y1="150" x2="410" y2="150" stroke="var(--wire-clock)" strokeWidth="2.2" strokeDasharray="5 3" />
        <text x="282" y="144" fill="var(--wire-clock)" fontSize="10" fontWeight="700">SWCLK (PA14) + NRST</text>

        <line x1="266" y1="172" x2="410" y2="172" stroke="var(--wire-signal)" strokeWidth="1.8" />
        <text x="282" y="167" fill="var(--text-secondary)" fontSize="10">VCP UART2 (PA2/PA3)</text>

        <line x1="266" y1="216" x2="410" y2="216" stroke="var(--wire-ground)" strokeWidth="2.5" />
        <text x="305" y="210" fill="var(--wire-ground)" fontSize="10" fontWeight="700">Common GND</text>
      </svg>
    ),
  },
  procedure: [
    {
      en: 'Inspect the Nucleo-F446RE before plugging USB: confirm `JP5` is on `U5V`, `JP6 (IDD)` jumper cap is installed, and both `CN2` jumper caps are installed.',
      vi: 'Kiểm tra bo mạch Nucleo-F446RE trước khi cắm USB: xác nhận `JP5` đang đặt ở `U5V`, cầu nối `JP6 (IDD)` đã cắm và cả hai cầu nối `CN2` đều đang cắm.',
    },
    {
      en: 'Connect `CN1` to your PC with a verified USB Mini-B data cable and confirm `LD1` (ST-LINK communication LED) lights up.',
      vi: 'Nối cổng `CN1` với PC bằng cáp dữ liệu USB Mini-B chuẩn và kiểm tra đèn `LD1` (LED ST-LINK) sáng ổn định.',
    },
    {
      en: 'Check installed tools in terminal: run `arm-none-eabi-gcc --version`, `openocd --version`, and `arm-none-eabi-size` on a sample `.elf` (from Phase 2 starter or `STM32CubeProgrammer` probe).',
      vi: 'Kiểm tra công cụ trong terminal: chạy `arm-none-eabi-gcc --version`, `openocd --version`, và `arm-none-eabi-size` trên một tệp `.elf` mẫu.',
    },
    {
      en: 'Start OpenOCD in terminal 1: `openocd -f board/st_nucleo_f4.cfg`. Confirm it detects the ST-LINK interface, reports target voltage near `3.3 V`, and prints the Cortex-M4 FPB/DWT counts (`6 breakpoints, 4 watchpoints`).',
      vi: 'Chạy OpenOCD ở cửa sổ terminal 1: `openocd -f board/st_nucleo_f4.cfg`. Xác nhận nó nhận ra ST-LINK, báo điện áp đích gần `3,3 V` và in số lượng khe FPB/DWT của Cortex-M4 (`6 breakpoints, 4 watchpoints`).',
    },
    {
      en: 'Open terminal 2 and attach GDB: `arm-none-eabi-gdb build/firmware.elf -ex "target extended-remote localhost:3333"`. Run `monitor reset halt`, then inspect the silicon device ID register at `0xE0042000` with `x/1wx 0xE0042000`.',
      vi: 'Mở terminal 2 và gắn GDB: `arm-none-eabi-gdb build/firmware.elf -ex "target extended-remote localhost:3333"`. Chạy `monitor reset halt`, sau đó đọc thanh ghi mã định danh chip tại `0xE0042000` bằng lệnh `x/1wx 0xE0042000`.',
    },
    {
      en: 'Flash the `.elf` from GDB (`load`, then `monitor reset halt`), place 1 hardware breakpoint (`break main`), run `continue`, and inspect `$pc` (`info registers pc`).',
      vi: 'Nạp `.elf` ngay từ GDB (`load`, rồi `monitor reset halt`), đặt 1 breakpoint phần cứng (`break main`), chạy `continue` và xem thanh ghi `$pc` (`info registers pc`).',
    },
    {
      en: 'Exit GDB (`quit`) and decode that captured `$pc` address on Host using `arm-none-eabi-addr2line -e build/firmware.elf -f -C <PC_HEX>` to verify symbol resolution works.',
      vi: 'Thoát GDB (`quit`) và giải mã địa chỉ `$pc` vừa thu được trên Host bằng `arm-none-eabi-addr2line -e build/firmware.elf -f -C <PC_HEX>` để kiểm chứng bước tra ngược dòng lệnh.',
    },
  ],
  expectedObservations: [
    {
      en: 'OpenOCD startup log reports target voltage (~3.26–3.30 V) and Cortex-M4 hardware debug resources:',
      vi: 'Log khởi động OpenOCD báo điện áp đích (~3,26–3,30 V) và tài nguyên gỡ lỗi phần cứng Cortex-M4:',
      sample: `Info : STLINK V2JxxMxx (API v2) VID:PID 0483:374B
Info : Target voltage: 3.26xxxx
Info : [stm32f4x.cpu] Cortex-M4 r0p1 processor detected
Info : [stm32f4x.cpu] target has 6 breakpoints, 4 watchpoints
Info : Listening on port 3333 for gdb connections`,
    },
    {
      en: 'Reading `DBGMCU_IDCODE` (`0xE0042000`) returns low 12 bits `0x421` (`DEV_ID` for STM32F446xx, RM0390 — Verify):',
      vi: 'Đọc thanh ghi `DBGMCU_IDCODE` (`0xE0042000`) trả về 12 bit thấp `0x421` (`DEV_ID` của dòng STM32F446xx, RM0390 — Verify):',
      sample: `(gdb) monitor reset halt
(gdb) x/1wx 0xe0042000
0xe0042000:	0x10006421`,
    },
    {
      en: '`arm-none-eabi-addr2line` resolves the captured `$pc` back to exact C function name, file path, and line number:',
      vi: '`arm-none-eabi-addr2line` dịch địa chỉ `$pc` thu được về đúng tên hàm C, đường dẫn tệp và số dòng:',
      sample: `$ arm-none-eabi-addr2line -e build/firmware.elf -f -C 0x08000248
main
src/main.c:42`,
    },
  ],
  failureSignatures: [
    {
      symptomEn: 'OpenOCD prints `Target voltage: 0.000000` or fails `init mode failed (unable to connect to the target)` immediately on a fresh board.',
      symptomVi: 'OpenOCD báo `Target voltage: 0.000000` hoặc lỗi `init mode failed (unable to connect to the target)` ngay trên board mới.',
      meaningEn: '`JP6 (IDD)` jumper is missing (opening `VDD` to the MCU) or `JP5` is set to `E5V` without an external 5 V supply. Install `JP6` and place `JP5` on `U5V`.',
      meaningVi: 'Thiếu cầu nối `JP6 (IDD)` (làm hở nguồn `VDD` vào MCU) hoặc `JP5` đang đặt ở `E5V` mà không có nguồn 5 V ngoài. Hãy đóng `JP6` và chuyển `JP5` sang `U5V`.',
    },
    {
      symptomEn: 'No ST-LINK USB device or Virtual COM Port appears in Device Manager / `lsusb` even though `LD1` glows red.',
      symptomVi: 'Không thấy thiết bị USB ST-LINK hay cổng COM ảo trong Device Manager / `lsusb` dù đèn `LD1` có sáng.',
      meaningEn: 'The USB Mini-B cable is charge-only (missing D+/D- data wires) or, inside WSL2, `usbipd attach --wsl` has not forwarded the device yet.',
      meaningVi: 'Cáp USB Mini-B là cáp chỉ sạc (thiếu 2 dây dữ liệu D+/D-) hoặc trong WSL2 bạn chưa chạy `usbipd attach --wsl` để chuyển tiếp thiết bị.',
    },
    {
      symptomEn: 'OpenOCD fails with `Error: libusb_open() failed with LIBUSB_ERROR_ACCESS` or `unable to open stlink`.',
      symptomVi: 'OpenOCD lỗi `Error: libusb_open() failed with LIBUSB_ERROR_ACCESS` hoặc `unable to open stlink`.',
      meaningEn: 'On Linux/WSL2: missing `/etc/udev/rules.d/` permissions for ST-LINK VID `0x0483` (or another tool like STM32CubeProgrammer holds the USB handle). Close competing tools and configure udev rules.',
      meaningVi: 'Trên Linux/WSL2: thiếu quyền `/etc/udev/rules.d/` cho VID `0x0483` của ST-LINK (hoặc STM32CubeProgrammer đang giữ cổng USB). Đóng phần mềm đang chiếm cổng và cấu hình quyền udev.',
    },
    {
      symptomEn: 'Board worked yesterday, then SWD stopped connecting right after flashing new firmware.',
      symptomVi: 'Board hôm qua còn nạp được, sau khi nạp firmware mới thì SWD mất kết nối hoàn toàn.',
      meaningEn: 'Firmware reconfigured `PA13`/`PA14` away from SWD Alternate Function or entered deep sleep immediately at boot. Recover using Connect Under Reset (`reset_config srst_only srst_nogate connect_assert_srst` in OpenOCD or `mode=UR` in STM32CubeProgrammer).',
      meaningVi: 'Firmware mới vô tình đổi `PA13`/`PA14` khỏi chức năng SWD hoặc vào chế độ ngủ sâu ngay lúc khởi động. Khôi phục bằng chế độ Connect Under Reset (`reset_config srst_only srst_nogate connect_assert_srst` trong OpenOCD hoặc `mode=UR` trong STM32CubeProgrammer).',
    },
    {
      symptomEn: 'GDB prints `Cannot insert hardware breakpoint` when typing `continue`.',
      symptomVi: 'GDB báo `Cannot insert hardware breakpoint` khi gõ `continue`.',
      meaningEn: 'You exceeded the 6 Cortex-M4 FPB hardware breakpoint slots (`info breakpoints` to inspect, `delete <num>` to remove older breakpoints).',
      meaningVi: 'Bạn đã vượt quá 6 khe breakpoint phần cứng FPB của Cortex-M4 (dùng `info breakpoints` để xem và `delete <số>` để xóa bớt breakpoint cũ).',
    },
  ],
};
