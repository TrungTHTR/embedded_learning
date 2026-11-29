import React from 'react';
import { CodeWalkthrough } from '../../components/index.js';

const HOST_USBIPD_CODE = `# Option A: Windows-native OpenOCD + WSL2 GDB (reliable when USB/IP is unavailable)
# PowerShell on Windows:
openocd -f board/st_nucleo_f4.cfg
# Inside WSL2 Ubuntu: connect GDB to Windows host IP on port 3333
arm-none-eabi-gdb build/firmware.elf -ex "target extended-remote $(hostname).local:3333"

# Option B: Forward ST-LINK USB directly into WSL2 using usbipd-win
# PowerShell (Administrator) on Windows:
usbipd list
usbipd bind --busid <BUSID>
usbipd attach --wsl --busid <BUSID>`;

const HOST_USBIPD_ANNOTATIONS = [
  {
    line: 3,
    endLine: 5,
    en: 'Running OpenOCD on Windows exposes GDB server on TCP port 3333 while letting you build `.elf` files fast inside WSL2 ext4.',
    vi: 'Chạy OpenOCD trên Windows mở cổng máy chủ GDB TCP 3333 trong khi bạn vẫn biên dịch tệp `.elf` nhanh trên phân vùng ext4 của WSL2.',
  },
  {
    line: 9,
    endLine: 11,
    en: 'Alternatively, `usbipd-win` attaches the physical ST-LINK USB device straight into WSL2 `/dev/bus/usb` so OpenOCD and STM32CubeProgrammer run natively inside Ubuntu.',
    vi: 'Hoặc dùng `usbipd-win` để chuyển thẳng thiết bị USB ST-LINK vào `/dev/bus/usb` của WSL2 nhằm chạy OpenOCD và STM32CubeProgrammer trực tiếp trong Ubuntu.',
  },
];

const STM32_FLASH_CODE = `# 1. Inspect toolchain & exact memory footprint before flashing
arm-none-eabi-gcc --version
arm-none-eabi-size build/firmware.elf

# 2. Flash .elf directly via OpenOCD (verify + reset run)
openocd -f board/st_nucleo_f4.cfg -c "program build/firmware.elf verify reset exit"

# 3. Or flash raw .bin via STM32CubeProgrammer CLI (explicit 0x08000000 start address!)
STM32_Programmer_CLI -c port=SWD mode=UR -w build/firmware.bin 0x08000000 -v -rst`;

const STM32_FLASH_ANNOTATIONS = [
  {
    line: 2,
    endLine: 3,
    en: 'Always inspect `arm-none-eabi-size` first so you catch SRAM/Flash bloat (`.text + .data` in Flash, `.data + .bss` in SRAM) before touching hardware.',
    vi: 'Luôn kiểm tra `arm-none-eabi-size` trước để phát hiện phình Flash/SRAM (`.text + .data` vào Flash, `.data + .bss` vào SRAM) trước khi nạp chip.',
  },
  {
    line: 6,
    endLine: 6,
    en: '`program ... verify reset exit` reads section load addresses straight from the `.elf`, writes Flash, reads back bytes to verify, and resets the CPU.',
    vi: '`program ... verify reset exit` lấy thẳng địa chỉ nạp từ `.elf`, ghi Flash, đọc ngược lại để kiểm chứng rồi reset CPU.',
  },
  {
    line: 9,
    endLine: 9,
    en: 'Raw `.bin` carries zero base-address metadata, so `0x08000000` is mandatory. `mode=UR` (Under Reset) recovers boards whose firmware disabled SWD pins or entered Sleep.',
    vi: 'Tệp `.bin` thô không mang địa chỉ gốc nên bắt buộc ghi rõ `0x08000000`. Chế độ `mode=UR` (Under Reset) cứu được board khi firmware cũ tắt nhầm chân SWD hoặc vào chế độ ngủ.',
  },
];

export const platforms = [
  {
    target: 'host',
    supported: true,
    board: 'Host PC (Windows 11 + WSL2 Ubuntu)',
    level: 'Cross-Toolchain & Debug Host',
    sdk: 'arm-none-eabi-gcc 15.2 + OpenOCD + usbipd-win [version not verified]',
    en: 'The Host PC cross-compiles C11 into Arm Cortex-M4F `.elf` / `.bin` artifacts, inspects memory budgets (`arm-none-eabi-size`), runs `OpenOCD` + `arm-none-eabi-gdb` over USB (`ST-LINK/V2-1`), and translates numerical crash addresses back to C lines via `arm-none-eabi-addr2line`.',
    vi: 'Máy tính Host biên dịch chéo C11 sang tệp `.elf` / `.bin` cho Arm Cortex-M4F, kiểm tra ngân sách bộ nhớ (`arm-none-eabi-size`), chạy `OpenOCD` + `arm-none-eabi-gdb` qua USB (`ST-LINK/V2-1`), và dịch địa chỉ lỗi dạng số về dòng code C bằng `arm-none-eabi-addr2line`.',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="Connecting ST-LINK between Windows and WSL2"
          titleVi="Kết nối ST-LINK giữa Windows và WSL2"
          language="PowerShell / Bash"
          toolchain="usbipd-win + OpenOCD + arm-none-eabi-gdb [version not verified]"
          level="Host (PC)"
          code={HOST_USBIPD_CODE}
          annotations={HOST_USBIPD_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'stm32f446re',
    supported: true,
    board: 'ST Nucleo-F446RE (MB1136)',
    level: 'Bare-metal SWD & Flash (Phase 2)',
    sdk: 'arm-none-eabi-gcc 15.2 (-std=gnu11) + OpenOCD / STM32CubeProgrammer',
    en: 'ST Nucleo-F446RE integrates an ST-LINK/V2-1 debugger/programmer on the upper PCB connected to the STM32F446RE via CN2 jumpers (`SWDIO = PA13`, `SWCLK = PA14`, `NRST`, plus Virtual COM Port `USART2` on `PA2/PA3`). The MCU exposes 512 KB Flash (`0x08000000`), 128 KB SRAM (`0x20000000`), Cortex-M4 FPB hardware breakpoints (6 slots, Verify), and DWT watchpoints (4 slots, Verify).',
    vi: 'ST Nucleo-F446RE tích hợp sẵn mạch nạp/gỡ lỗi ST-LINK/V2-1 ở nửa mạch trên, nối với STM32F446RE qua hai jumper CN2 (`SWDIO = PA13`, `SWCLK = PA14`, `NRST`, cùng cổng COM ảo `USART2` trên `PA2/PA3`). Chip có 512 KB Flash (`0x08000000`), 128 KB SRAM (`0x20000000`), bộ breakpoint phần cứng FPB (6 khe, Verify) và watchpoint DWT (4 khe, Verify).',
    content: (
      <div style={{ marginTop: 'var(--space-3)' }}>
        <CodeWalkthrough
          titleEn="Inspecting, Flashing, and Verifying STM32F446RE"
          titleVi="Kiểm tra kích thước, Nạp và Xác minh trên STM32F446RE"
          language="Shell"
          toolchain="arm-none-eabi-gcc 15.2 (-std=gnu11) + OpenOCD + STM32CubeProgrammer [version not verified]"
          level="Bare-metal SWD"
          code={STM32_FLASH_CODE}
          annotations={STM32_FLASH_ANNOTATIONS}
        />
      </div>
    ),
  },
  {
    target: 'esp32s3',
    supported: false,
    hasWorkaround: true,
    board: 'ESP32-S3-DevKitC-1 (ESP32-S3-WROOM-1-N16R8)',
    level: 'ESP-IDF (C)',
    sdk: 'ESP-IDF v5.4 (C11)',
    en: 'ESP32-S3 uses a dual-core Xtensa LX7 architecture, NOT Arm Cortex-M, so `arm-none-eabi-gcc`, ST-LINK, and Arm 2-wire SWD do not apply here. WORKAROUND / ESP32-S3 Equivalent (taught in L23): ESP-IDF v5.4 uses `xtensa-esp32s3-elf-gcc`, flashes over USB via `esptool.py` (`idf.py flash monitor`), and debugs via ESP32-S3’s built-in USB-Serial/JTAG controller (`GPIO19`/`GPIO20`) paired with Espressif’s OpenOCD fork (`idf.py openocd` + `xtensa-esp32s3-elf-gdb`).',
    vi: 'ESP32-S3 dùng kiến trúc Xtensa LX7 hai lõi chứ KHÔNG phải Arm Cortex-M, vì vậy `arm-none-eabi-gcc`, ST-LINK và giao thức SWD 2 dây của Arm không áp dụng cho mạch này. GIẢI PHÁP THAY THẾ (WORKAROUND) / Tương đương trên ESP32-S3 (học ở bài L23): ESP-IDF v5.4 dùng `xtensa-esp32s3-elf-gcc`, nạp qua USB bằng `esptool.py` (`idf.py flash monitor`), và gỡ lỗi qua bộ điều khiển USB-Serial/JTAG tích hợp sẵn (`GPIO19`/`GPIO20`) kết hợp bản OpenOCD của Espressif (`idf.py openocd` + `xtensa-esp32s3-elf-gdb`).',
  },
];
