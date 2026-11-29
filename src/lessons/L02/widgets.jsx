import React, { useState } from 'react';
import { BilingualText, SimulationFrame } from '../../components/index.js';

const FLASH_MAX_BYTES = 512 * 1024;
const SRAM_MAX_BYTES = 128 * 1024;

function ElfMemoryBudgetCalculator() {
  const [textKb, setTextKb] = useState(24);
  const [rodataKb, setRodataKb] = useState(4);
  const [dataKb, setDataKb] = useState(2);
  const [bssKb, setBssKb] = useState(16);
  const [stackKb, setStackKb] = useState(8);

  const textBytes = (textKb + rodataKb) * 1024;
  const dataBytes = dataKb * 1024;
  const bssBytes = bssKb * 1024;
  const stackBytes = stackKb * 1024;

  const flashUsed = textBytes + dataBytes;
  const sramUsed = dataBytes + bssBytes + stackBytes;
  const decTotal = textBytes + dataBytes + bssBytes;
  const flashPct = Math.min(100, Math.round((flashUsed / FLASH_MAX_BYTES) * 100));
  const sramPct = Math.min(100, Math.round((sramUsed / SRAM_MAX_BYTES) * 100));

  const flashOverflow = flashUsed > FLASH_MAX_BYTES;
  const sramOverflow = sramUsed > SRAM_MAX_BYTES;

  const handleReset = () => {
    setTextKb(24);
    setRodataKb(4);
    setDataKb(2);
    setBssKb(16);
    setStackKb(8);
  };

  return (
    <SimulationFrame
      titleEn="Interactive 1: STM32F446RE ELF Section & Flash/SRAM Budget Calculator"
      titleVi="Tương tác 1: Trình tính Ngân sách Bộ nhớ ELF (Flash / SRAM) trên STM32F446RE"
      simplifiedHere={[
        {
          en: 'Uses 1 KB granularity and ignores linker alignment padding and exact vector-table offsets.',
          vi: 'Dùng bước nhảy 1 KB và lược giản phần đệm căn chỉnh của linker cũng như độ lệch bảng vector.',
        },
        {
          en: 'Treats 128 KB SRAM as one contiguous pool rather than modeling the 112 KB SRAM1 + 16 KB SRAM2 split.',
          vi: 'Gộp 128 KB SRAM thành một khối liên tục thay vì mô hình hóa tách 112 KB SRAM1 + 16 KB SRAM2.',
        },
      ]}
      onReset={handleReset}
      predict={{
        id: 'L02-sim-pred-1',
        promptEn:
          'Suppose a global buffer `static uint8_t log_buf[32768];` is changed to `static uint8_t log_buf[32768] = {1};`. Before applying the preset below, predict what happens to `arm-none-eabi-size` and STM32 Flash usage:',
        promptVi:
          'Giả sử mảng toàn cục `static uint8_t log_buf[32768];` bị sửa thành `static uint8_t log_buf[32768] = {1};`. Trước khi bấm nút kịch bản bên dưới, hãy dự đoán điều gì xảy ra với `arm-none-eabi-size` và dung lượng Flash của STM32:',
        mode: 'choice',
        options: [
          {
            id: 'flash-grows',
            en: 'Those 32 KB move from `.bss` to `.data`, causing Flash usage (`text + data`) to grow by 32 KB even though SRAM usage stays the same.',
            vi: '32 KB đó chuyển từ `.bss` sang `.data`, làm dung lượng Flash (`text + data`) tăng thêm 32 KB dù tổng SRAM vẫn giữ nguyên.',
          },
          {
            id: 'only-1-byte',
            en: 'Only 1 byte is added to Flash because only element `[0]` was set to `1`.',
            vi: 'Flash chỉ tăng thêm 1 byte vì chỉ có phần tử `[0]` được gán bằng `1`.',
          },
        ],
        revealEn:
          'Correct logic: Under C initialization rules, providing `{1}` places the entire 32 KB array in `.data` rather than `.bss`, so the linker stores a full 32 KB initializer copy in Flash (`.text + .data`). Zero-initialized arrays (`static uint8_t log_buf[32768];`) stay in `.bss` and cost 0 bytes in Flash.',
        revealVi:
          'Lập luận đúng: Theo quy tắc khởi tạo của C, viết `{1}` đưa toàn bộ mảng 32 KB từ `.bss` sang `.data`, khiến linker phải cất cả bản sao khởi tạo 32 KB trong Flash (`.text + .data`). Mảng khởi tạo bằng 0 (`static uint8_t log_buf[32768];`) nằm ở `.bss` và tốn 0 byte Flash.',
      }}
    >
      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button
          type="button"
          className="btn btn-sm"
          onClick={handleReset}
        >
          <BilingualText en="Preset: Bare-Metal App" vi="Mẫu: Ứng dụng Bare-Metal" inline />
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setTextKb(24);
            setRodataKb(4);
            setDataKb(34);
            setBssKb(16);
            setStackKb(8);
          }}
        >
          <BilingualText en="Preset: Accidental {1} on 32 KB Array" vi="Mẫu: Gán nhầm {1} cho mảng 32 KB" inline />
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setTextKb(60);
            setRodataKb(8);
            setDataKb(20);
            setBssKb(104);
            setStackKb(16);
          }}
        >
          <BilingualText en="Preset: SRAM Overflow (> 128 KB)" vi="Mẫu: Tràn SRAM (> 128 KB)" inline />
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
        }}
      >
        {[
          { id: 'text', label: `.text (code): ${textKb} KB`, min: 4, max: 480, val: textKb, set: setTextKb },
          { id: 'rodata', label: `.rodata (const): ${rodataKb} KB`, min: 0, max: 128, val: rodataKb, set: setRodataKb },
          { id: 'data', label: `.data (init != 0): ${dataKb} KB`, min: 0, max: 96, val: dataKb, set: setDataKb },
          { id: 'bss', label: `.bss (zero-init): ${bssKb} KB`, min: 0, max: 112, val: bssKb, set: setBssKb },
          { id: 'stack', label: `Reserved stack: ${stackKb} KB`, min: 1, max: 32, val: stackKb, set: setStackKb },
        ].map((ctrl) => (
          <div key={ctrl.id} className="card" style={{ background: 'var(--bg-surface-alt)' }}>
            <label htmlFor={`elf-${ctrl.id}`} style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
              {ctrl.label}
            </label>
            <input
              id={`elf-${ctrl.id}`}
              type="range"
              min={ctrl.min}
              max={ctrl.max}
              value={ctrl.val}
              onChange={(e) => ctrl.set(Number(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>
        ))}
      </div>

      <pre className="code-lines" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <code>{`$ arm-none-eabi-size build/firmware.elf
   text    data     bss     dec     hex filename
${String(textBytes).padStart(7)} ${String(dataBytes).padStart(7)} ${String(bssBytes).padStart(7)} ${String(decTotal).padStart(7)} ${decTotal.toString(16).padStart(7)} build/firmware.elf`}</code>
      </pre>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        <div>
          <strong>
            Flash (0x08000000, max 512 KB): {Math.round(flashUsed / 1024)} KB / 512 KB ({flashPct}%)
          </strong>
          <div style={{ height: '14px', background: 'var(--bg-surface-alt)', border: '1px solid var(--border-subtle)', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${flashPct}%`,
                height: '100%',
                background: flashOverflow ? 'var(--wire-fault)' : 'var(--status-pass)',
              }}
            />
          </div>
        </div>

        <div>
          <strong>
            SRAM (0x20000000, max 128 KB, incl. {stackKb} KB stack): {Math.round(sramUsed / 1024)} KB / 128 KB ({sramPct}%)
          </strong>
          <div style={{ height: '14px', background: 'var(--bg-surface-alt)', border: '1px solid var(--border-subtle)', borderRadius: '4px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${sramPct}%`,
                height: '100%',
                background: sramOverflow ? 'var(--wire-fault)' : 'var(--wire-signal)',
              }}
            />
          </div>
        </div>
      </div>

      {(flashOverflow || sramOverflow) ? (
        <div className="callout callout-caution" style={{ marginTop: 'var(--space-3)' }} aria-live="polite">
          <BilingualText
            en={`Linker Error: ${flashOverflow ? 'FLASH overflowed 512 KB! ' : ''}${sramOverflow ? 'RAM overflowed 128 KB!' : ''} Reduce large arrays, move constants to const (.rodata), or move zero-initialized arrays into .bss.`}
            vi={`Lỗi Linker: ${flashOverflow ? 'Tràn FLASH quá 512 KB! ' : ''}${sramOverflow ? 'Tràn RAM quá 128 KB!' : ''} Hãy thu gọn mảng lớn, chuyển hằng số sang const (.rodata) hoặc giữ mảng khởi tạo bằng 0 ở .bss.`}
          />
        </div>
      ) : (
        <div className="callout callout-info" style={{ marginTop: 'var(--space-3)' }} aria-live="polite">
          <BilingualText
            en={`Link OK: Flash holds ${Math.round(flashUsed / 1024)} KB (.text + .rodata + .data initializer copy); SRAM holds ${Math.round(sramUsed / 1024)} KB (.data + .bss + reserved stack).`}
            vi={`Liên kết hợp lệ: Flash chứa ${Math.round(flashUsed / 1024)} KB (.text + .rodata + bản sao khởi tạo .data); SRAM chứa ${Math.round(sramUsed / 1024)} KB (.data + .bss + stack dự phòng).`}
          />
        </div>
      )}
    </SimulationFrame>
  );
}

function SwdDebugSessionSimulator() {
  const [cn2On, setCn2On] = useState(true);
  const [jp6On, setJp6On] = useState(true);
  const [swdPinsIntact, setSwdPinsIntact] = useState(true);
  const [connectUnderReset, setConnectUnderReset] = useState(false);
  const [requestedBreakpoints, setRequestedBreakpoints] = useState(2);

  const handleReset = () => {
    setCn2On(true);
    setJp6On(true);
    setSwdPinsIntact(true);
    setConnectUnderReset(false);
    setRequestedBreakpoints(2);
  };

  let status = 'ok';
  let logLines = [];
  let diagEn = '';
  let diagVi = '';

  if (!jp6On) {
    status = 'fail';
    logLines = [
      'Info : STLINK V2J42M27 (API v2) VID:PID 0483:374B',
      'Info : Target voltage: 0.000000',
      'Error: init mode failed (unable to connect to the target)',
    ];
    diagEn =
      'JP6 (IDD) is open, disconnecting 3.3 V VDD from the STM32F446RE. Close JP6 (or bridge with an ammeter) before connecting SWD.';
    diagVi =
      'Cầu nối JP6 (IDD) đang hở, làm ngắt nguồn 3,3 V VDD vào STM32F446RE. Đóng JP6 (hoặc nối nối tiếp qua đồng hồ đo dòng) trước khi kết nối SWD.';
  } else if (!cn2On) {
    status = 'fail';
    logLines = [
      'Info : STLINK V2J42M27 (API v2) VID:PID 0483:374B',
      'Info : Target voltage: 3.270000',
      'Error: init mode failed (unable to connect to the target)',
    ];
    diagEn =
      'VDD is present (3.27 V), but CN2 jumpers are OFF, disconnecting ST-LINK SWDIO/SWCLK from the STM32F446RE. Install both CN2 jumpers.';
    diagVi =
      'Đã có nguồn VDD (3,27 V), nhưng hai cầu nối CN2 đang tháo ra, làm đứt đường SWDIO/SWCLK từ ST-LINK xuống STM32F446RE. Hãy cắm lại cả hai jumper CN2.';
  } else if (!swdPinsIntact && !connectUnderReset) {
    status = 'fail';
    logLines = [
      'Info : Target voltage: 3.270000',
      'Error: init mode failed (unable to connect to the target — PA13/PA14 busy)',
    ];
    diagEn =
      'Previous firmware reconfigured PA13/PA14 as normal GPIO. Enable "Connect Under Reset" (NRST held LOW during SWD attach) to halt the CPU before main() alters PA13/PA14.';
    diagVi =
      'Firmware cũ đã cấu hình lại PA13/PA14 thành GPIO thường. Hãy bật "Connect Under Reset" (giữ NRST mức THẤP khi gắn SWD) để dừng CPU trước khi hàm main() đổi mất PA13/PA14.';
  } else if (requestedBreakpoints > 6) {
    status = 'warn';
    logLines = [
      'Info : [stm32f4x.cpu] Cortex-M4 r0p1 processor detected',
      'Info : [stm32f4x.cpu] target has 6 breakpoints, 4 watchpoints',
      'Info : Listening on port 3333 for gdb connections',
      `Warning: Cannot insert hardware breakpoint ${requestedBreakpoints} (only 6 FPB slots available!)`,
    ];
    diagEn =
      'SWD attached cleanly, but Cortex-M4 FPB supports 6 hardware Flash breakpoints. Delete older breakpoints in GDB (`delete <n>`) so <= 6 remain active.';
    diagVi =
      'SWD đã kết nối thành công, nhưng khối FPB của Cortex-M4 chỉ có 6 breakpoint phần cứng trên Flash. Hãy xóa bớt breakpoint cũ trong GDB (`delete <số>`) để còn <= 6.';
  } else {
    status = 'ok';
    logLines = [
      'Info : STLINK V2J42M27 (API v2) VID:PID 0483:374B',
      'Info : Target voltage: 3.270000',
      connectUnderReset
        ? 'Info : [stm32f4x.cpu] halted under SRST (Connect Under Reset recovered SWD!)'
        : 'Info : [stm32f4x.cpu] Cortex-M4 r0p1 processor detected',
      'Info : [stm32f4x.cpu] target has 6 breakpoints, 4 watchpoints',
      `Info : Active Flash breakpoints: ${requestedBreakpoints} / 6 · Ready on localhost:3333`,
    ];
    diagEn = connectUnderReset && !swdPinsIntact
      ? 'SWD recovered! Holding NRST LOW allowed ST-LINK to halt the core before firmware disabled PA13/PA14.'
      : 'Healthy SWD debug session ready for `monitor reset halt`, `load`, and single-stepping.';
    diagVi = connectUnderReset && !swdPinsIntact
      ? 'Đã cứu kết nối SWD thành công! Giữ NRST mức THẤP giúp ST-LINK dừng lõi trước khi firmware tắt PA13/PA14.'
      : 'Phiên gỡ lỗi SWD khỏe mạnh, sẵn sàng chạy `monitor reset halt`, `load` và chạy từng bước.';
  }

  return (
    <SimulationFrame
      titleEn="Interactive 2: ST-LINK / SWD Connection & Hardware Breakpoint Simulator"
      titleVi="Tương tác 2: Mô phỏng Kết nối ST-LINK / SWD & Breakpoint Phần cứng"
      simplifiedHere={[
        {
          en: 'Simulates deterministic jumper, reset, and FPB limit states rather than USB packet timing or noise on SWD wires.',
          vi: 'Mô phỏng trạng thái tất định của jumper, reset và giới hạn FPB thay vì mô phỏng định thời gói USB hay nhiễu trên dây SWD.',
        },
      ]}
      onReset={handleReset}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(13rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-3)',
        }}
      >
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={jp6On} onChange={(e) => setJp6On(e.target.checked)} />
          <BilingualText en="JP6 (IDD) jumper installed" vi="Đóng cầu nối JP6 (IDD)" />
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={cn2On} onChange={(e) => setCn2On(e.target.checked)} />
          <BilingualText en="CN2 SWD jumpers installed" vi="Đóng hai cầu nối CN2" />
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input
            type="checkbox"
            checked={swdPinsIntact}
            onChange={(e) => setSwdPinsIntact(e.target.checked)}
          />
          <BilingualText en="PA13/PA14 left in SWD mode" vi="PA13/PA14 giữ nguyên chế độ SWD" />
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input
            type="checkbox"
            checked={connectUnderReset}
            onChange={(e) => setConnectUnderReset(e.target.checked)}
          />
          <BilingualText en="OpenOCD Connect Under Reset" vi="Chế độ Connect Under Reset" />
        </label>
      </div>

      <div style={{ marginBottom: 'var(--space-3)', maxWidth: '20rem' }}>
        <label htmlFor="swd-bp-count" style={{ fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
          <BilingualText
            en={`Flash breakpoints requested in GDB: ${requestedBreakpoints} (FPB limit: 6)`}
            vi={`Số breakpoint Flash yêu cầu trong GDB: ${requestedBreakpoints} (giới hạn FPB: 6)`}
            inline
          />
        </label>
        <input
          id="swd-bp-count"
          type="range"
          min={1}
          max={8}
          value={requestedBreakpoints}
          onChange={(e) => setRequestedBreakpoints(Number(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <pre className="code-lines" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <code>{logLines.join('\n')}</code>
      </pre>

      <div
        className={`callout ${status === 'ok' ? 'callout-info' : status === 'warn' ? 'callout-warning' : 'callout-caution'}`}
        aria-live="polite"
      >
        <BilingualText en={diagEn} vi={diagVi} />
      </div>
    </SimulationFrame>
  );
}

export const widgets = (
  <div>
    <ElfMemoryBudgetCalculator />
    <SwdDebugSessionSimulator />
  </div>
);
