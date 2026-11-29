import React, { useMemo, useState } from 'react';
import { BilingualText, SimulationFrame } from '../../components/index.js';

const HAZARDS = [
  {
    id: 'sign-compare',
    titleEn: 'Implicit Signed-to-Unsigned Assignment',
    titleVi: 'Gán Ngầm Có dấu sang Không dấu',
    buggyCode: `int32_t delta = -5;
uint32_t timeout_ms = delta; // Wraps -5 to 4294967291U!`,
    fixedCode: `int32_t delta = -5;
uint32_t timeout_ms = (delta > 0) ? (uint32_t)delta : 0U; // Safe: 0U`,
    requiredFlags: ['Wsign-conversion', 'Wconversion'],
    warnText: 'warning: conversion to uint32_t from int32_t may change the sign of the result [-Wsign-conversion]',
    runtimeBugEn: 'SILENT LOGIC BUG: -Wall and -Wextra emit 0 warnings! ISO C11 converts -5 to uint32_t (4294967291U ms = ~49.7 days timeout).',
    runtimeBugVi: 'LỖI LOGIC ÂM THẦM: -Wall và -Wextra hoàn toàn im lặng (0 cảnh báo)! Chuẩn ISO C11 đổi -5 sang uint32_t (4294967291U ms ≈ 49,7 ngày chờ).',
    ubsanTraps: false,
  },
  {
    id: 'narrowing-u8',
    titleEn: 'Silent Narrowing Truncation',
    titleVi: 'Cắt cụt Độ rộng Âm thầm',
    buggyCode: `uint16_t raw_mv = 3300U;
uint8_t clamped = raw_mv; // Truncates to 3300 mod 256 = 228!`,
    fixedCode: `uint16_t raw_mv = 3300U;
uint8_t clamped = (raw_mv > UINT8_MAX) ? UINT8_MAX : (uint8_t)raw_mv;`,
    requiredFlags: ['Wconversion'],
    warnText: 'warning: conversion from uint16_t to uint8_t may change value [-Wconversion]',
    runtimeBugEn: 'SILENT DATA LOSS: High bits are dropped silently: 3300 (0x0CE4) narrows to 0xE4 (228 mV instead of 255 mV cap).',
    runtimeBugVi: 'MẤT DỮ LIỆU ÂM THẦM: Các bit cao bị cắt bỏ lặng lẽ: 3300 (0x0CE4) bị cắt còn 0xE4 (228 mV thay vì trần 255 mV).',
    ubsanTraps: false,
  },
  {
    id: 'double-promo',
    titleEn: 'Accidental Double Promotion (M4F)',
    titleVi: 'Ép kiểu Double ngoài ý muốn (M4F)',
    buggyCode: `float adc = 2048.0f;
bool over = (adc * 3.3 / 4095.0f) > 1.65f; // 3.3 lacks 'f' -> double!`,
    fixedCode: `float adc = 2048.0f;
bool over = (adc * 3.3f / 4095.0f) > 1.65f; // Pure 32-bit FPv4-SP-D16`,
    requiredFlags: ['Wdouble-promotion'],
    warnText: 'warning: implicit conversion from float to double to match other operand [-Wdouble-promotion]',
    runtimeBugEn: 'HIDDEN SOFT-FLOAT BLOAT: 3.3 is 64-bit double. Cortex-M4F pulls in software __aeabi_dmul/__aeabi_ddiv routines, slowing the loop.',
    runtimeBugVi: 'PHÌNH MÃ SOFT-FLOAT: Hằng 3.3 là double 64-bit. Cortex-M4F phải kéo thư viện phần mềm __aeabi_dmul/__aeabi_ddiv làm chậm vòng lặp.',
    ubsanTraps: false,
  },
  {
    id: 'signed-shift-ub',
    titleEn: 'Signed Shift Overflow (UB)',
    titleVi: 'Tràn Dịch Bit Có dấu (UB)',
    buggyCode: `uint32_t bit31 = (uint32_t)(1 << 31); // '1' is signed int!`,
    fixedCode: `uint32_t bit31 = (UINT32_C(1) << 31U); // Unsigned & well-defined`,
    requiredFlags: [],
    warnText: 'UBSan runtime trap (note: -Wall -Wextra -Wconversion stay silent in C11 GCC; GCC needs -Wshift-overflow=2 or -fsanitize=undefined)',
    runtimeBugEn: 'UNDEFINED BEHAVIOR: -Wall -Wextra -Wconversion stay silent on 1 << 31 in C11 GCC (GCC needs -Wshift-overflow=2, or Host UBSan -fsanitize=undefined at runtime); -O2 may misoptimize adjacent bitmasks.',
    runtimeBugVi: 'HÀNH VI KHÔNG XÁC ĐỊNH (UB): -Wall -Wextra -Wconversion vẫn im lặng với 1 << 31 trong GCC C11 (GCC cần -Wshift-overflow=2 hoặc chạy UBSan -fsanitize=undefined); mức -O2 có thể tối ưu sai mặt nạ bit kế bên.',
    ubsanTraps: true,
  },
  {
    id: 'unaligned-cast',
    titleEn: 'Unaligned Struct Pointer Cast',
    titleVi: 'Ép kiểu Con trỏ Struct Lệch Căn chỉnh',
    buggyCode: `uint8_t rx[12] = {0};
const pkt_t *p = (const pkt_t *)&rx[1]; // Misaligned + aliasing UB!`,
    fixedCode: `uint8_t rx[12] = {0};
uint32_t seq = (uint32_t)rx[2] | ((uint32_t)rx[3] << 8U)
             | ((uint32_t)rx[4] << 16U) | ((uint32_t)rx[5] << 24U);`,
    requiredFlags: ['Wcast-align'],
    warnText: 'warning / UBSan: cast from uint8_t * to const pkt_t * increases required alignment from 1 to 4 [-Wcast-align]',
    runtimeBugEn: 'UB + PADDING TRAP: Odd offset &rx[1] violates 4-byte alignment (UBSan traps; STM32 LDRD/strict-aliasing can fault) and wire bytes rarely match RAM struct padding.',
    runtimeBugVi: 'BẪY UB + PADDING: Vị trí lẻ &rx[1] vi phạm căn lề 4 byte (UBSan bẫy lỗi; STM32 LDRD có thể fault) và byte truyền ít khi khớp padding struct trong RAM.',
    ubsanTraps: true,
  },
];

const INITIAL_FLAGS = {
  Wall: true,
  Wextra: true,
  Wconversion: false,
  WsignConversion: false,
  WdoublePromotion: false,
  WcastAlign: false,
  Werror: false,
  ubsan: false,
};

function FlagHazardInspector() {
  const [flags, setFlags] = useState(INITIAL_FLAGS);
  const [selectedId, setSelectedId] = useState('sign-compare');
  const [useFixed, setUseFixed] = useState(false);

  const hazard = useMemo(
    () => HAZARDS.find((h) => h.id === selectedId) || HAZARDS[0],
    [selectedId]
  );

  const toggleFlag = (key) => {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const applyPreset = (mode) => {
    if (mode === 'permissive') {
      setFlags({
        Wall: true,
        Wextra: false,
        Wconversion: false,
        WsignConversion: false,
        WdoublePromotion: false,
        WcastAlign: false,
        Werror: false,
        ubsan: false,
      });
    } else {
      setFlags({
        Wall: true,
        Wextra: true,
        Wconversion: true,
        WsignConversion: true,
        WdoublePromotion: true,
        WcastAlign: true,
        Werror: true,
        ubsan: true,
      });
    }
  };

  const handleReset = () => {
    setFlags(INITIAL_FLAGS);
    setSelectedId('sign-compare');
    setUseFixed(false);
  };

  const flagActive = (req) => {
    if (req === 'Wall') return flags.Wall;
    if (req === 'Wextra') return flags.Wextra;
    if (req === 'Wconversion') return flags.Wconversion;
    if (req === 'Wsign-conversion') return flags.WsignConversion;
    if (req === 'Wdouble-promotion') return flags.WdoublePromotion;
    if (req === 'Wcast-align') return flags.WcastAlign;
    return false;
  };

  const compileDiagnosed = !useFixed && hazard.requiredFlags.some(flagActive);
  const compileBlocked = compileDiagnosed && flags.Werror;
  const runtimeUbsanCatch = !useFixed && !compileBlocked && hazard.ubsanTraps && flags.ubsan;

  let statusKind = 'pass';
  let statusEn = '';
  let statusVi = '';

  if (useFixed) {
    statusKind = 'pass';
    statusEn = 'CLEAN BUILD & SAFE RUNTIME: Passes -std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion and ASan/UBSan with 0 warnings and deterministic output.';
    statusVi = 'BIÊN DỊCH SẠCH & CHẠY AN TOÀN: Đạt -std=c11 -Wall -Wextra -Werror -Wconversion -Wsign-conversion -Wdouble-promotion cùng ASan/UBSan với 0 cảnh báo và kết quả tất định.';
  } else if (compileBlocked) {
    statusKind = 'pass';
    statusEn = `CAUGHT AT COMPILE TIME (-Werror): Build halted before binary emission -> ${hazard.warnText}`;
    statusVi = `BẮT NGAY LÚC BIÊN DỊCH (-Werror): Quá trình dựng dừng trước khi tạo tệp nhị phân -> ${hazard.warnText}`;
  } else if (compileDiagnosed) {
    statusKind = 'warn';
    statusEn = `WARNING PRINTED ONLY (no -Werror): Compiler emitted ${hazard.warnText}, yet still produced a binary with the bug inside!`;
    statusVi = `CHỈ IN CẢNH BÁO (chưa bật -Werror): Trình biên dịch in ${hazard.warnText}, nhưng vẫn xuất tệp chạy chứa sẵn lỗi bên trong!`;
  } else if (runtimeUbsanCatch) {
    statusKind = 'warn';
    statusEn = 'MISSED AT COMPILE TIME -> CAUGHT AT RUNTIME BY UBSAN: Compiler flags missed it, so Host -fsanitize=undefined trapped and aborted on execution.';
    statusVi = 'LỌT QUA LÚC BIÊN DỊCH -> BỊ UBSAN BẮT LÚC CHẠY: Cờ cảnh báo bỏ sót, nên -fsanitize=undefined trên Host đã bẫy và dừng ngay khi thực thi.';
  } else {
    statusKind = 'danger';
    statusEn = `ESCAPED INTO FIRMWARE (0 warnings!): ${hazard.runtimeBugEn}`;
    statusVi = `LỌT THẲNG VÀO FIRMWARE (0 cảnh báo!): ${hazard.runtimeBugVi}`;
  }

  return (
    <SimulationFrame
      titleEn="Interactive 1: Strict C11 Flag & Type-Hazard Checker"
      titleVi="Tương tác 1: Bộ kiểm tra Cờ Biên dịch C11 Nghiêm ngặt & Bẫy Kiểu dữ liệu"
      simplifiedHere={[
        {
          en: 'Models Clang/GCC warning and UBSan detection rules for five representative C11 idioms instead of running a full compiler binary inside the browser.',
          vi: 'Mô phỏng quy tắc bắt cảnh báo Clang/GCC và UBSan cho năm mẫu mã C11 tiêu biểu thay vì chạy toàn bộ trình biên dịch trong trình duyệt.',
        },
        {
          en: 'Assumes 32-bit int and standard two’s-complement hardware matching x86_64 Host, STM32F446RE, and ESP32-S3.',
          vi: 'Giả định int 32-bit và biểu diễn bù hai tiêu chuẩn tương ứng Host x86_64, STM32F446RE và ESP32-S3.',
        },
      ]}
      onReset={handleReset}
      predict={{
        id: 'L03-sim-pred-1',
        promptEn:
          'Select "Accidental Double Promotion (M4F)" with only -Wall and -Wextra enabled (no -Wdouble-promotion). Predict whether the compiler warns about `adc * 3.3 / 4095.0f` promoting to 64-bit `double`.',
        promptVi:
          'Chọn "Ép kiểu Double ngoài ý muốn (M4F)" khi mới chỉ bật -Wall và -Wextra (chưa bật -Wdouble-promotion). Hãy dự đoán trình biên dịch có cảnh báo việc `adc * 3.3 / 4095.0f` bị nâng lên `double` 64-bit hay không.',
        mode: 'choice',
        options: [
          {
            id: 'quiet',
            en: 'No — -Wall and -Wextra stay completely quiet; -Wdouble-promotion is required to catch it.',
            vi: 'Không — -Wall và -Wextra hoàn toàn im lặng; bắt buộc phải bật thêm -Wdouble-promotion mới bắt được.',
          },
          {
            id: 'warns',
            en: 'Yes — -Wall automatically flags every double promotion on Arm Cortex-M4F.',
            vi: 'Có — -Wall tự động cảnh báo mọi phép nâng lên double trên Arm Cortex-M4F.',
          },
        ],
        revealEn:
          'Correct: `-Wall` and `-Wextra` do NOT include `-Wdouble-promotion`. Without adding `-Wdouble-promotion` explicitly, `3.3` silently drags the Cortex-M4F into software 64-bit math with zero compiler warnings.',
        revealVi:
          'Chính xác: `-Wall` và `-Wextra` KHÔNG bao gồm `-Wdouble-promotion`. Nếu không thêm tường minh `-Wdouble-promotion`, hằng `3.3` âm thầm kéo Cortex-M4F sang tính toán phần mềm 64-bit mà không có lấy một cảnh báo nào.',
      }}
    >
      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" className="btn btn-sm" onClick={() => applyPreset('permissive')}>
          <BilingualText en="Preset: Permissive Default (-Wall only)" vi="Mẫu: Mặc định lỏng (-Wall)" inline />
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => applyPreset('strict')}>
          <BilingualText en="Preset: Strict Course C11 + UBSan" vi="Mẫu: C11 Kỷ luật thép + UBSan" inline />
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
            <BilingualText en="1. Select C11 Hazard Snippet" vi="1. Chọn Mẫu Lỗi C11" inline />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {HAZARDS.map((h) => (
              <button
                key={h.id}
                type="button"
                className="predict-option"
                aria-pressed={selectedId === h.id}
                style={{
                  borderColor: selectedId === h.id ? 'var(--accent-primary)' : undefined,
                  fontWeight: selectedId === h.id ? 700 : 400,
                }}
                onClick={() => {
                  setSelectedId(h.id);
                  setUseFixed(false);
                }}
              >
                <BilingualText en={h.titleEn} vi={h.titleVi} inline />
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
            <BilingualText en="2. Toggle Compiler & Sanitizer Flags" vi="2. Bật/Tắt Cờ Biên dịch & Sanitizer" inline />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {[
              { key: 'Wall', label: '-Wall' },
              { key: 'Wextra', label: '-Wextra' },
              { key: 'Wconversion', label: '-Wconversion' },
              { key: 'WsignConversion', label: '-Wsign-conversion' },
              { key: 'WdoublePromotion', label: '-Wdouble-promotion' },
              { key: 'WcastAlign', label: '-Wcast-align' },
              { key: 'Werror', label: '-Werror' },
              { key: 'ubsan', label: '-fsanitize=undefined' },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className="segmented-btn"
                aria-pressed={flags[item.key]}
                style={{
                  border: '1px solid var(--border-strong)',
                  borderRadius: 'var(--radius-sm)',
                  background: flags[item.key] ? 'var(--status-info-bg)' : 'var(--bg-surface)',
                  fontWeight: flags[item.key] ? 700 : 400,
                }}
                onClick={() => toggleFlag(item.key)}
              >
                {flags[item.key] ? '✓ ' : ''}
                {item.label}
              </button>
            ))}
          </div>

          <div className="segmented-group" role="group" aria-label="Code version">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={!useFixed}
              onClick={() => setUseFixed(false)}
            >
              <BilingualText en="Buggy Snippet" vi="Mã có lỗi" inline />
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={useFixed}
              onClick={() => setUseFixed(true)}
            >
              <BilingualText en="Strict C11 Fix" vi="Mã sửa chuẩn C11" inline />
            </button>
          </div>
        </div>
      </div>

      <pre className="code-lines" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <code>{useFixed ? hazard.fixedCode : hazard.buggyCode}</code>
      </pre>

      <div
        className={`callout ${
          statusKind === 'pass'
            ? 'callout-info'
            : statusKind === 'warn'
            ? 'callout-warning'
            : 'callout-caution'
        }`}
        aria-live="polite"
        role="status"
      >
        <BilingualText en={statusEn} vi={statusVi} />
      </div>
    </SimulationFrame>
  );
}

const HEAP_STEPS = [
  {
    labelEn: 'Step 0: Initial 64-byte SRAM Pool (all free)',
    labelVi: 'Bước 0: Vùng SRAM 64 byte ban đầu (trống toàn bộ)',
    heapSlots: [
      { id: 'free0', bytes: 64, state: 'free', label: '64B Free' },
    ],
    poolSlots: [
      { id: 0, state: 'free', label: 'Slot 0 (16B)' },
      { id: 1, state: 'free', label: 'Slot 1 (16B)' },
      { id: 2, state: 'free', label: 'Slot 2 (16B)' },
      { id: 3, state: 'free', label: 'Slot 3 (16B)' },
    ],
    noteEn: 'Both approaches start with 64 bytes of SRAM available.',
    noteVi: 'Cả hai cơ chế đều bắt đầu với 64 byte SRAM trống.',
  },
  {
    labelEn: 'Step 1: Alloc A (16 B) + Alloc B (16 B) + Alloc C (16 B)',
    labelVi: 'Bước 1: Cấp phát A (16 B) + B (16 B) + C (16 B)',
    heapSlots: [
      { id: 'A', bytes: 16, state: 'used', label: 'A (16B)' },
      { id: 'B', bytes: 16, state: 'used', label: 'B (16B)' },
      { id: 'C', bytes: 16, state: 'used', label: 'C (16B)' },
      { id: 'free1', bytes: 16, state: 'free', label: '16B Free' },
    ],
    poolSlots: [
      { id: 0, state: 'used', label: 'Slot 0: A' },
      { id: 1, state: 'used', label: 'Slot 1: B' },
      { id: 2, state: 'used', label: 'Slot 2: C' },
      { id: 3, state: 'free', label: 'Slot 3 (16B)' },
    ],
    noteEn: '48 B used, 16 B free in both layouts.',
    noteVi: 'Đã dùng 48 B, còn trống 16 B ở cả hai mô hình.',
  },
  {
    labelEn: 'Step 2: free(A) and free(C) while B stays pinned',
    labelVi: 'Bước 2: Giải phóng A và C trong khi B vẫn giữ chỗ',
    heapSlots: [
      { id: 'hole1', bytes: 16, state: 'hole', label: 'Hole 16B' },
      { id: 'B', bytes: 16, state: 'used', label: 'B (16B)' },
      { id: 'free2', bytes: 32, state: 'hole', label: 'Free 32B' },
    ],
    poolSlots: [
      { id: 0, state: 'free', label: 'Slot 0 (Free)' },
      { id: 1, state: 'used', label: 'Slot 1: B' },
      { id: 2, state: 'free', label: 'Slot 2 (Free)' },
      { id: 3, state: 'free', label: 'Slot 3 (Free)' },
    ],
    noteEn: '48 B total SRAM is free! Notice Heap has a 16 B hole separated from 32 B by B.',
    noteVi: 'Tổng SRAM trống là 48 B! Lưu ý Heap có một lỗ trống 16 B bị khối B ngăn cách khỏi 32 B còn lại.',
  },
  {
    labelEn: 'Step 3: Request 40-byte Telemetry Frame vs Fixed 16-byte Packet Slots',
    labelVi: 'Bước 3: Xin khung 40 byte trên Heap so với Cấp phát Khối cố định',
    heapSlots: [
      { id: 'hole1', bytes: 16, state: 'fail', label: '16B (Too small)' },
      { id: 'B', bytes: 16, state: 'used', label: 'B (Pinned!)' },
      { id: 'free2', bytes: 32, state: 'fail', label: '32B (Too small)' },
    ],
    poolSlots: [
      { id: 0, state: 'pass', label: 'Slot 0: D1 (16B)' },
      { id: 1, state: 'used', label: 'Slot 1: B' },
      { id: 2, state: 'pass', label: 'Slot 2: D2 (16B)' },
      { id: 3, state: 'free', label: 'Slot 3 (Free)' },
    ],
    noteEn: 'HEAP FAILS (malloc(40) == NULL) despite 48 free bytes! Fixed-Block Pool deterministically hands out O(1) 16 B slots with zero fragmentation.',
    noteVi: 'HEAP THẤT BẠI (malloc(40) == NULL) dù còn tới 48 byte trống! Bộ đệm khối cố định cấp phát O(1) từng khe 16 B hoàn toàn tất định, không phân mảnh.',
  },
];

function MemoryAndWatchdogSim() {
  const [mode, setMode] = useState('memory');
  const [heapStep, setHeapStep] = useState(0);
  const [tickMs, setTickMs] = useState(0);
  const [busHung, setBusHung] = useState(false);
  const [faultStartMs, setFaultStartMs] = useState(null);

  const handleReset = () => {
    setMode('memory');
    setHeapStep(0);
    setTickMs(0);
    setBusHung(false);
    setFaultStartMs(null);
  };

  const stepInfo = HEAP_STEPS[heapStep];

  const elapsedFaultMs = busHung && faultStartMs !== null ? tickMs - faultStartMs : 0;
  const badDogKicked = tickMs > 0 && tickMs % 20 === 0;
  const goodTimeoutTripped = busHung && elapsedFaultMs >= 50;
  const goodResetTriggered = busHung && elapsedFaultMs >= 100;

  return (
    <SimulationFrame
      titleEn="Interactive 2: Heap Fragmentation vs Static Pool & Watchdog Supervisor"
      titleVi="Tương tác 2: Phân mảnh Heap so với Pool Tĩnh & Giám sát Watchdog"
      simplifiedHere={[
        {
          en: 'Uses a compact 64-byte SRAM arena and 10 ms discrete ticks instead of full 128 KB STM32 SRAM and microsecond hardware timers.',
          vi: 'Dùng vùng SRAM rút gọn 64 byte và bước thời gian 10 ms thay vì toàn bộ 128 KB SRAM của STM32 và bộ định thời phần cứng từng micro-giây.',
        },
        {
          en: 'Omits allocator header metadata bytes (`8-16 B` overhead per `malloc` block), which makes real MCU heap fragmentation even worse than shown.',
          vi: 'Lược giản phần byte siêu dữ liệu của hàm cấp phát (`8-16 B` mỗi khối `malloc`), vốn khiến phân mảnh trên MCU thực tế còn nặng hơn mô hình.',
        },
      ]}
      onReset={handleReset}
    >
      <div className="segmented-group" role="group" aria-label="Simulation mode" style={{ marginBottom: 'var(--space-3)' }}>
        <button
          type="button"
          className="segmented-btn"
          aria-pressed={mode === 'memory'}
          onClick={() => setMode('memory')}
        >
          <BilingualText en="A. Heap Fragmentation vs Static Pool" vi="A. Phân mảnh Heap & Pool Tĩnh" inline />
        </button>
        <button
          type="button"
          className="segmented-btn"
          aria-pressed={mode === 'watchdog'}
          onClick={() => setMode('watchdog')}
        >
          <BilingualText en="B. Watchdog ISR Bug vs Supervisor" vi="B. Lỗi Watchdog ISR & Giám sát" inline />
        </button>
      </div>

      {mode === 'memory' ? (
        <div>
          <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
            {HEAP_STEPS.map((st, idx) => (
              <button
                key={idx}
                type="button"
                className={`btn btn-sm ${heapStep === idx ? 'btn-primary' : ''}`}
                aria-pressed={heapStep === idx}
                onClick={() => setHeapStep(idx)}
              >
                {`Step ${idx}`}
              </button>
            ))}
          </div>

          <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
            <BilingualText en={stepInfo.labelEn} vi={stepInfo.labelVi} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                <BilingualText en="Dynamic Heap (malloc / free)" vi="Heap Động (malloc / free)" inline />
              </div>
              <div style={{ display: 'flex', gap: '4px', width: '100%' }}>
                {stepInfo.heapSlots.map((slot) => (
                  <div
                    key={slot.id}
                    style={{
                      flex: slot.bytes,
                      padding: '0.6rem 0.4rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      textAlign: 'center',
                      border: '1px solid var(--border-strong)',
                      background:
                        slot.state === 'used'
                          ? 'var(--status-info-bg)'
                          : slot.state === 'fail'
                          ? 'var(--status-danger-bg)'
                          : slot.state === 'hole'
                          ? 'var(--status-warn-bg)'
                          : 'var(--bg-surface)',
                    }}
                  >
                    {slot.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
                <BilingualText en="Fixed-Block Static Pool (4 x 16 B)" vi="Pool Tĩnh Khối Cố định (4 x 16 B)" inline />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                {stepInfo.poolSlots.map((slot) => (
                  <div
                    key={slot.id}
                    style={{
                      padding: '0.6rem 0.25rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      textAlign: 'center',
                      border: '1px solid var(--border-strong)',
                      background:
                        slot.state === 'pass'
                          ? 'var(--status-pass-bg)'
                          : slot.state === 'used'
                          ? 'var(--status-info-bg)'
                          : 'var(--bg-surface)',
                    }}
                  >
                    {slot.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            className={`callout ${heapStep === 3 ? 'callout-warning' : 'callout-info'}`}
            aria-live="polite"
            role="status"
          >
            <BilingualText en={stepInfo.noteEn} vi={stepInfo.noteVi} />
          </div>
        </div>
      ) : (
        <div>
          <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setTickMs((t) => Math.min(t + 10, (faultStartMs ?? 0) + 200))}
            >
              <BilingualText en="Advance +10 ms" vi="Tiến +10 ms" inline />
            </button>
            <button
              type="button"
              className={`btn btn-sm ${busHung ? 'btn-danger' : ''}`}
              aria-pressed={busHung}
              onClick={() => {
                setBusHung((prev) => {
                  const next = !prev;
                  setFaultStartMs(next ? tickMs : null);
                  return next;
                });
              }}
            >
              <BilingualText
                en={busHung ? 'Fault Active: Bus Hung (Click to Clear)' : 'Inject Sensor Bus Hang'}
                vi={busHung ? 'Đang kẹt Bus (Bấm để Gỡ lỗi)' : 'Tiêm lỗi Treo Bus Cảm biến'}
                inline
              />
            </button>
            <span className="badge badge-info">
              {`t = ${tickMs} ms${busHung && faultStartMs !== null ? ` (fault +${elapsedFaultMs} ms)` : ''}`}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
            <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.4rem' }}>
                <BilingualText
                  en="Broken Design: HAL_MAX_DELAY + Timer ISR Feeds IWDG"
                  vi="Thiết kế Lỗi: HAL_MAX_DELAY + Ngắt Timer làm tươi IWDG"
                  inline
                />
              </div>
              <div aria-live="polite">
                <BilingualText
                  en={
                    busHung
                      ? `Bus Task: FROZEN FOREVER in HAL_MAX_DELAY. Timer ISR ${badDogKicked ? 'STILL kicked IWDG!' : 'keeps ticking.'} Watchdog NEVER resets -> silent zombie product.`
                      : `Bus Task: OK. Timer ISR kicks IWDG blindly every 20 ms.`
                  }
                  vi={
                    busHung
                      ? `Tác vụ Bus: ĐỨNG CỨNG MÃI MÃI trong HAL_MAX_DELAY. Ngắt Timer ${badDogKicked ? 'VẪN làm tươi IWDG!' : 'vẫn chạy.'} Watchdog KHÔNG BAO GIỜ reset -> sản phẩm treo câm lặng.`
                      : `Tác vụ Bus: Bình thường. Ngắt Timer làm tươi IWDG mù quáng mỗi 20 ms.`
                  }
                />
              </div>
            </div>

            <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
              <div style={{ fontWeight: 700, marginBottom: '0.4rem' }}>
                <BilingualText
                  en="Strict Design: 50 ms Bounded Timeout + Supervisor Heartbeat"
                  vi="Thiết kế Chuẩn: Timeout 50 ms + Supervisor kiểm Nhịp tim"
                  inline
                />
              </div>
              <div aria-live="polite">
                <BilingualText
                  en={
                    goodResetTriggered
                      ? `Fault +100 ms (t = ${tickMs} ms): Supervisor withheld IWDG kick because heartbeat stopped -> Hardware IWDG cleanly reset MCU to safe state!`
                      : goodTimeoutTripped
                      ? `Fault +50 ms (t = ${tickMs} ms): Bus read returned ERR_TIMEOUT cleanly! If task stalls, Supervisor refuses to feed IWDG (reset at +100 ms).`
                      : 'All task heartbeats healthy -> Supervisor refreshes IWDG cleanly.'
                  }
                  vi={
                    goodResetTriggered
                      ? `Sau lỗi +100 ms (t = ${tickMs} ms): Supervisor ngừng làm tươi IWDG do mất nhịp tim -> Phần cứng IWDG tự reset MCU về trạng thái an toàn!`
                      : goodTimeoutTripped
                      ? `Sau lỗi +50 ms (t = ${tickMs} ms): Đọc bus trả về ERR_TIMEOUT gọn gàng! Nếu tác vụ kẹt, Supervisor từ chối làm tươi IWDG (reset ở +100 ms).`
                      : 'Mọi nhịp tim đều khỏe -> Supervisor làm tươi IWDG hợp lệ.'
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </SimulationFrame>
  );
}

export const widgets = (
  <div>
    <FlagHazardInspector />
    <MemoryAndWatchdogSim />
  </div>
);
