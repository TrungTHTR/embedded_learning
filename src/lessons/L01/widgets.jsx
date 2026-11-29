import React, { useMemo, useState } from 'react';
import { BilingualText, SimulationFrame } from '../../components/index.js';

const BASE_ADDR = 0x1010;
const FRAME_BASE = 0x1000;
const FRAME_BYTES = 64;
const SHADOW_OFFSET = 0x7fff8000;

function hexByte(val) {
  return `0x${val.toString(16).toUpperCase().padStart(2, '0')}`;
}

function hexAddr(val) {
  return `0x${val.toString(16).toUpperCase().padStart(4, '0')}`;
}

function computeShadowArray(bufLen) {
  const shadows = new Array(8).fill(0xf3);
  shadows[0] = 0xf1;
  shadows[1] = 0xf1;
  shadows[2] = bufLen >= 8 ? 0x00 : bufLen;
  if (bufLen <= 8) {
    shadows[3] = 0xf3;
  } else if (bufLen === 16) {
    shadows[3] = 0x00;
  } else {
    shadows[3] = bufLen - 8;
  }
  shadows[4] = 0xf3;
  shadows[5] = 0xf3;
  shadows[6] = 0x04; // uint32_t crc_valid at 0x1030..0x1033
  shadows[7] = 0xf3;
  return shadows;
}

function describeShadowByte(s) {
  if (s === 0x00) return 'All 8 bytes valid';
  if (s >= 1 && s <= 7) return `First ${s} byte(s) valid`;
  if (s === 0xf1) return 'Stack left redzone';
  if (s === 0xf3) return 'Stack right redzone';
  return 'Poisoned';
}

function ShadowMemoryExplorer() {
  const [asanEnabled, setAsanEnabled] = useState(true);
  const [bufLen, setBufLen] = useState(10);
  const [offset, setOffset] = useState(10);
  const [opKind, setOpKind] = useState('write1');
  const [crcValid, setCrcValid] = useState(1);
  const [lastOutcome, setLastOutcome] = useState(null);

  const shadowMap = useMemo(() => computeShadowArray(bufLen), [bufLen]);
  const accessSize = opKind === 'write4' ? 4 : 1;
  const isWrite = opKind !== 'read1';
  const targetAddr = BASE_ADDR + offset;

  const handleReset = () => {
    setAsanEnabled(true);
    setBufLen(10);
    setOffset(10);
    setOpKind('write1');
    setCrcValid(1);
    setLastOutcome(null);
  };

  const handleExecute = () => {
    if (asanEnabled) {
      for (let b = 0; b < accessSize; b += 1) {
        const addr = targetAddr + b;
        const rel = addr - FRAME_BASE;
        const gIdx = rel >> 3;
        const byteInGranule = addr & 7;
        const sVal = gIdx >= 0 && gIdx < 8 ? shadowMap[gIdx] : 0xf3;
        const byteValid = sVal === 0x00 || (sVal >= 1 && sVal <= 7 && byteInGranule < sVal);
        if (!byteValid) {
          const shadowAddr = (addr >> 3) + SHADOW_OFFSET;
          setLastOutcome({
            kind: 'trapped',
            addr,
            shadowAddr,
            sVal,
            byteInGranule,
            en: `ASan ABORTED (${isWrite ? 'WRITE' : 'READ'} of size ${accessSize} at ${hexAddr(addr)}): Shadow addr 0x${shadowAddr.toString(16).toUpperCase()} holds ${hexByte(sVal)} (${describeShadowByte(sVal)}). Process halted immediately with file/line trace; crc_valid stayed ${crcValid}.`,
            vi: `ASan ĐÃ DỪNG CHƯƠNG TRÌNH (${isWrite ? 'GHI' : 'ĐỌC'} kích thước ${accessSize} tại ${hexAddr(addr)}): Địa chỉ bóng 0x${shadowAddr.toString(16).toUpperCase()} chứa ${hexByte(sVal)} (${describeShadowByte(sVal)}). Tiến trình bị ngắt ngay kèm dấu vết tệp/dòng; biến crc_valid vẫn giữ nguyên ${crcValid}.`,
          });
          return;
        }
      }
      setLastOutcome({
        kind: 'valid',
        en: `Valid ASan access (${isWrite ? 'WRITE' : 'READ'} ${accessSize}B at ${hexAddr(targetAddr)}): every byte fell inside addressable shadow range of buf[${bufLen}].`,
        vi: `Truy cập hợp lệ dưới ASan (${isWrite ? 'GHI' : 'ĐỌC'} ${accessSize}B tại ${hexAddr(targetAddr)}): mọi byte đều nằm trong vùng bóng hợp lệ của buf[${bufLen}].`,
      });
      return;
    }

    // Unsanitized layout: no redzones; crc_valid sits immediately after buf[bufLen].
    const crcStart = BASE_ADDR + bufLen;
    const crcEnd = crcStart + 3;
    const accessEnd = targetAddr + accessSize - 1;
    const overlapsCrc = isWrite && !(accessEnd < crcStart || targetAddr > crcEnd);
    const outOfBounds = offset < 0 || offset + accessSize > bufLen;

    if (overlapsCrc) {
      const nextCrc = 0xaa;
      setCrcValid(nextCrc);
      setLastOutcome({
        kind: 'silent-corrupt',
        en: `SILENT CORRUPTION (ASan OFF): Write at ${hexAddr(targetAddr)} overflowed buf[${bufLen}] and overwrote neighboring uint32_t crc_valid (${hexAddr(crcStart)}..${hexAddr(crcEnd)}) from 1 to ${nextCrc}, yet the program finished with exit code 0!`,
        vi: `HỎNG DỮ LIỆU ÂM THẦM (Tắt ASan): Lệnh ghi tại ${hexAddr(targetAddr)} tràn khỏi buf[${bufLen}] và ghi đè biến kế bên uint32_t crc_valid (${hexAddr(crcStart)}..${hexAddr(crcEnd)}) từ 1 thành ${nextCrc}, nhưng chương trình vẫn thoát với mã 0!`,
      });
    } else if (outOfBounds) {
      setLastOutcome({
        kind: 'silent-oob',
        en: `OUT-OF-BOUNDS UNTRAPPED (ASan OFF): Access at ${hexAddr(targetAddr)} stepped outside buf[${bufLen}] within the 4 KB stack page, so the OS did not trap it.`,
        vi: `VƯỢT BIÊN KHÔNG BỊ BẮT (Tắt ASan): Truy cập tại ${hexAddr(targetAddr)} vượt ngoài buf[${bufLen}] nhưng vẫn nằm trong trang stack 4 KB nên hệ điều hành không báo lỗi.`,
      });
    } else {
      setLastOutcome({
        kind: 'valid',
        en: `In-bounds access (${isWrite ? 'WRITE' : 'READ'} ${accessSize}B at ${hexAddr(targetAddr)}) inside buf[${bufLen}].`,
        vi: `Truy cập trong biên (${isWrite ? 'GHI' : 'ĐỌC'} ${accessSize}B tại ${hexAddr(targetAddr)}) thuộc phạm vi buf[${bufLen}].`,
      });
    }
  };

  return (
    <SimulationFrame
      titleEn="Interactive 1: ASan 1:8 Shadow Memory & Stack Redzone Explorer"
      titleVi="Tương tác 1: Trình khám phá Bộ nhớ bóng 1:8 và Vùng đỏ Stack của ASan"
      simplifiedHere={[
        {
          en: 'Uses a compact 64-byte stack slice (0x1000..0x103F) with illustrative addresses instead of a full 64-bit process virtual address space.',
          vi: 'Dùng lát cắt stack rút gọn 64 byte (0x1000..0x103F) với địa chỉ minh họa thay vì toàn bộ không gian địa chỉ ảo 64-bit.',
        },
        {
          en: 'Ignores dynamic stack-frame alignment variations across compiler optimization levels and ASan quarantine delays.',
          vi: 'Lược giản sai khác căn chỉnh khung stack theo mức tối ưu hóa và cơ chế cách ly (quarantine) bộ nhớ.',
        },
      ]}
      onReset={handleReset}
      predict={{
        id: 'L01-sim-pred-1',
        promptEn:
          'Set Buffer Length to 10 bytes (occupying 0x1010..0x1019) and enable ASan. Before clicking "Execute Memory Access" at offset +10 (address 0x101A), predict: does ASan catch an off-by-one write here even though 0x101A is still inside the second 8-byte granule (0x1018..0x101F)?',
        promptVi:
          'Đặt độ dài bộ đệm là 10 byte (chiếm 0x1010..0x1019) và bật ASan. Trước khi bấm "Execute Memory Access" tại độ lệch +10 (địa chỉ 0x101A), hãy dự đoán: ASan có bắt được lỗi ghi lố 1 byte ở đây dù 0x101A vẫn nằm trong khối 8 byte thứ hai (0x1018..0x101F) không?',
        mode: 'choice',
        options: [
          {
            id: 'yes',
            en: 'Yes — shadow byte 0x02 marks only the first 2 bytes of 0x1018..0x101F valid, so offset +10 (byte 2 of that granule) traps immediately.',
            vi: 'Có — byte bóng 0x02 đánh dấu chỉ 2 byte đầu của khối 0x1018..0x101F hợp lệ, nên độ lệch +10 (byte thứ 2 của khối đó) bị bẫy ngay.',
          },
          {
            id: 'no',
            en: 'No — ASan rounds every buffer up to 16 bytes, so indices 10..15 stay unguarded.',
            vi: 'Không — ASan làm tròn mọi bộ đệm lên 16 byte nên chỉ số 10..15 không được bảo vệ.',
          },
        ],
        revealEn:
          'Correct logic: 10 bytes = 8 + 2. Granule 0x1010..0x1017 gets shadow 0x00, and granule 0x1018..0x101F gets shadow 0x02. Accessing offset +10 checks `(0x101A & 7) + 1 = 3 > 2`, trapping the 1-byte overflow immediately without needing a full 8-byte jump.',
        revealVi:
          'Lập luận đúng: 10 byte = 8 + 2. Khối 0x1010..0x1017 mang byte bóng 0x00, còn khối 0x1018..0x101F mang byte bóng 0x02. Truy cập độ lệch +10 kiểm tra `(0x101A & 7) + 1 = 3 > 2`, bẫy ngay lỗi tràn 1 byte mà không cần đợi tràn hết khối 8 byte.',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            <BilingualText en="1. Sanitizer Mode" vi="1. Chế độ Sanitizer" inline />
          </div>
          <div className="segmented-group" role="group" aria-label="ASan mode">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={asanEnabled}
              onClick={() => setAsanEnabled(true)}
            >
              ASan ON
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={!asanEnabled}
              onClick={() => setAsanEnabled(false)}
            >
              ASan OFF
            </button>
          </div>
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <label htmlFor="sim-buflen" style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
            <BilingualText
              en={`2. Buffer length: uint8_t buf[${bufLen}]`}
              vi={`2. Độ dài mảng: uint8_t buf[${bufLen}]`}
              inline
            />
          </label>
          <input
            id="sim-buflen"
            type="range"
            min={1}
            max={16}
            value={bufLen}
            onChange={(e) => setBufLen(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <label htmlFor="sim-offset" style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
            <BilingualText
              en={`3. Access index: buf[${offset}] (${hexAddr(targetAddr)})`}
              vi={`3. Chỉ số truy cập: buf[${offset}] (${hexAddr(targetAddr)})`}
              inline
            />
          </label>
          <input
            id="sim-offset"
            type="range"
            min={-4}
            max={24}
            value={offset}
            onChange={(e) => setOffset(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <label htmlFor="sim-op" style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
            <BilingualText en="4. Operation" vi="4. Thao tác bộ nhớ" inline />
          </label>
          <select
            id="sim-op"
            className="select-field"
            value={opKind}
            onChange={(e) => setOpKind(e.target.value)}
          >
            <option value="read1">READ 1 byte (uint8_t)</option>
            <option value="write1">WRITE 1 byte (0xAA)</option>
            <option value="write4">WRITE 4 bytes (uint32_t)</option>
          </select>
        </div>
      </div>

      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" className="btn btn-primary" onClick={handleExecute}>
          <BilingualText en="Execute Memory Access" vi="Thực thi truy cập bộ nhớ" inline />
        </button>
        <span className="badge badge-info">
          crc_valid = {crcValid} ({hexByte(crcValid)})
        </span>
        {asanEnabled && (
          <span className="badge">
            Shadow formula: ({hexAddr(targetAddr)} &gt;&gt; 3) + 0x7FFF8000 = 0x
            {((targetAddr >> 3) + SHADOW_OFFSET).toString(16).toUpperCase()}
          </span>
        )}
      </div>

      {/* Visual 64-byte stack strip grouped by 8-byte granules */}
      <div style={{ overflowX: 'auto' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, minmax(5.75rem, 1fr))',
            gap: '6px',
            minWidth: '46rem',
          }}
          aria-label="Stack and shadow memory grid"
        >
          {shadowMap.map((sVal, gIdx) => {
            const gStart = FRAME_BASE + gIdx * 8;
            const shadowBg = !asanEnabled
              ? 'var(--bg-surface-alt)'
              : sVal === 0x00
                ? 'var(--status-pass-bg)'
                : sVal >= 1 && sVal <= 7
                  ? 'var(--status-info-bg)'
                  : 'var(--status-danger-bg)';

            return (
              <div
                key={gIdx}
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '6px',
                  background: shadowBg,
                }}
              >
                <div style={{ fontSize: '0.72rem', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                  {hexAddr(gStart)}..{hexAddr(gStart + 7)}
                </div>
                <div style={{ fontSize: '0.72rem', margin: '3px 0' }}>
                  {asanEnabled ? (
                    <span>
                      Shadow: <code>{hexByte(sVal)}</code>
                    </span>
                  ) : (
                    <span>No shadow</span>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2px' }}>
                  {Array.from({ length: 8 }, (_, byteOff) => {
                    const addr = gStart + byteOff;
                    const idx = addr - BASE_ADDR;
                    const inAccess = addr >= targetAddr && addr < targetAddr + accessSize;
                    const inBuf = idx >= 0 && idx < bufLen;
                    const crcBaseNoAsan = BASE_ADDR + bufLen;
                    const isCrc = asanEnabled
                      ? addr >= 0x1030 && addr <= 0x1033
                      : addr >= crcBaseNoAsan && addr < crcBaseNoAsan + 4;

                    let label = 'RZ';
                    if (inBuf) label = `b${idx}`;
                    else if (isCrc) label = 'crc';
                    else if (!asanEnabled) label = '--';

                    return (
                      <div
                        key={byteOff}
                        style={{
                          textAlign: 'center',
                          fontSize: '0.65rem',
                          fontFamily: 'var(--font-mono)',
                          padding: '2px 0',
                          borderRadius: '2px',
                          border: inAccess
                            ? '2px solid var(--accent-primary)'
                            : '1px solid var(--border-subtle)',
                          background: inAccess
                            ? 'var(--accent-soft)'
                            : inBuf
                              ? 'var(--status-pass-bg)'
                              : isCrc
                                ? 'var(--status-warn-bg)'
                                : 'var(--bg-surface)',
                          fontWeight: inAccess ? 800 : 500,
                        }}
                        title={`${hexAddr(addr)} (${label})`}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {lastOutcome && (
        <div
          className={`callout ${
            lastOutcome.kind === 'trapped' || lastOutcome.kind === 'silent-corrupt' || lastOutcome.kind === 'silent-oob'
              ? lastOutcome.kind === 'trapped'
                ? 'callout-info'
                : 'callout-caution'
              : 'callout-info'
          }`}
          style={{ marginTop: 'var(--space-3)' }}
          aria-live="polite"
        >
          <BilingualText en={lastOutcome.en} vi={lastOutcome.vi} />
        </div>
      )}
    </SimulationFrame>
  );
}

const BUG_CASES = [
  {
    id: 'oob',
    labelEn: 'Off-by-one stack write (i <= 16)',
    labelVi: 'Ghi tràn mảng stack 1 byte (i <= 16)',
    code: 'uint8_t buf[16];\nfor (size_t i = 0; i <= 16u; i++) { buf[i] = 0xAAu; }',
    evaluate: ({ warnings, asan }) => {
      if (asan) {
        return {
          status: 'caught',
          stageEn: 'Runtime Trap (ASan)',
          stageVi: 'Bẫy lúc chạy (ASan)',
          en: 'ASan traps `stack-buffer-overflow WRITE of size 1` at `i == 16` (`buf[16]` hits right redzone `0xF3`) and prints exact file/line.',
          vi: 'ASan bẫy lỗi `stack-buffer-overflow WRITE of size 1` tại `i == 16` (`buf[16]` chạm vùng đỏ phải `0xF3`) và in đúng tệp/dòng.',
        };
      }
      if (warnings) {
        return {
          status: 'maybe',
          stageEn: 'Warning-dependent / Uncaught at runtime',
          stageVi: 'Phụ thuộc cảnh báo / Lọt khi chạy',
          en: 'Compile warnings catch constant bounds only in trivial cases (`-Warray-bounds` at `-O2`), but dynamic loop limits still slip through without ASan.',
          vi: 'Cờ cảnh báo chỉ bắt được chỉ số hằng ở ca lộ rõ (`-Warray-bounds` ở `-O2`), còn biến chạy động vẫn lọt khi thiếu ASan.',
        };
      }
      return {
        status: 'missed',
        stageEn: 'Silent Bug Shipped',
        stageVi: 'Lỗi lọt âm thầm',
        en: 'Compiles cleanly and corrupts 1 adjacent stack byte silently without aborting.',
        vi: 'Biên dịch im lặng và ghi hỏng 1 byte kế bên trên stack mà không dừng.',
      };
    },
  },
  {
    id: 'shift',
    labelEn: 'Signed bit-shift UB (1 << 31)',
    labelVi: 'Dịch bit sai kiểu có dấu (1 << 31)',
    code: 'int32_t irq_mask = 1 << 31;',
    evaluate: ({ conversion, ubsan }) => {
      if (conversion) {
        return {
          status: 'caught',
          stageEn: 'Compile-Time Error (-Werror)',
          stageVi: 'Lỗi lúc biên dịch (-Werror)',
          en: 'Clang warning flags (`-Wshift-sign-overflow` / strict C11 checks) paired with `-Werror` can reject signed overflow shifts at compile time before running.',
          vi: 'Cảnh báo của Clang kết hợp `-Werror` giúp chặn dịch bit tràn bit dấu ngay lúc biên dịch trước khi chạy.',
        };
      }
      if (ubsan) {
        return {
          status: 'caught',
          stageEn: 'Runtime Trap (UBSan)',
          stageVi: 'Bẫy lúc chạy (UBSan)',
          en: 'UBSan halts with `runtime error: left shift of 1 by 31 places cannot be represented in type int`. Fix with `1u << 31`.',
          vi: 'UBSan dừng ngay với `runtime error: left shift of 1 by 31 places cannot be represented in type int`. Sửa bằng `1u << 31`.',
        };
      }
      return {
        status: 'missed',
        stageEn: 'Undefined Behavior Unchecked',
        stageVi: 'Hành vi không xác định (UB) bị bỏ lọt',
        en: 'Runs with C11 Undefined Behavior (`ISO/IEC 9899:2011 6.5.7`), risking broken masks under `-O2` optimization.',
        vi: 'Chạy với Hành vi không xác định của C11 (`ISO/IEC 9899:2011 6.5.7`), dễ sai mặt nạ bit khi bật tối ưu `-O2`.',
      };
    },
  },
  {
    id: 'narrow',
    labelEn: 'Silent narrowing (uint16_t 300 -> uint8_t)',
    labelVi: 'Cắt cụt kiểu ngầm (uint16_t 300 -> uint8_t)',
    code: 'uint16_t rx_len = 300u;\nuint8_t pkt_len = rx_len; /* truncates 300 to 44 */',
    evaluate: ({ conversion }) => {
      if (conversion) {
        return {
          status: 'caught',
          stageEn: 'Compile-Time Error (-Wconversion -Werror)',
          stageVi: 'Lỗi lúc biên dịch (-Wconversion -Werror)',
          en: '`-Wconversion` detects implicit loss of precision from `uint16_t` to `uint8_t`, and `-Werror` blocks the build until you add an explicit bounds check + cast.',
          vi: '`-Wconversion` phát hiện mất độ rộng từ `uint16_t` sang `uint8_t`, và `-Werror` chặn biên dịch cho tới khi bạn kiểm tra biên và ép kiểu tường minh.',
        };
      }
      return {
        status: 'missed',
        stageEn: 'Silent Truncation (300 -> 44)',
        stageVi: 'Cắt cụt âm thầm (300 -> 44)',
        en: 'Neither ASan nor UBSan flags unsigned narrowing because C11 defines modulo-256 truncation! Only `-Wconversion` catches this.',
        vi: 'Cả ASan lẫn UBSan đều không báo lỗi ép nhỏ số không dấu vì C11 định nghĩa phép cắt modulo 256! Chỉ `-Wconversion` mới bắt được lỗi này.',
      };
    },
  },
  {
    id: 'overflow-o2',
    labelEn: 'Signed overflow check deleted at -O2',
    labelVi: 'Kiểm tra tràn số có dấu bị -O2 xóa mất',
    code: 'bool bad_add(int32_t x) {\n  return (x + 100) < x; /* UB when x > INT32_MAX - 100 */\n}',
    evaluate: ({ ubsan, opt }) => {
      if (ubsan) {
        return {
          status: 'caught',
          stageEn: 'Runtime Trap (UBSan)',
          stageVi: 'Bẫy lúc chạy (UBSan)',
          en: 'UBSan catches `signed integer overflow` at runtime before `-O2` can fold `(x + 100) < x` to `false`.',
          vi: 'UBSan bắt `signed integer overflow` lúc chạy trước khi `-O2` rút gọn `(x + 100) < x` thành `false`.',
        };
      }
      if (opt === 'O2') {
        return {
          status: 'missed',
          stageEn: 'Check Deleted by -O2 Optimizer!',
          stageVi: 'Bị trình tối ưu -O2 xóa mất phép kiểm tra!',
          en: 'Assuming signed overflow never happens (C11 UB), Clang `-O2` optimizes `bad_add(x)` to always return `false`, silently breaking your safety guard!',
          vi: 'Do giả định tràn số có dấu không bao giờ xảy ra (UB của C11), Clang `-O2` tối ưu `bad_add(x)` luôn trả về `false`, âm thầm vô hiệu hóa chốt an toàn!',
        };
      }
      return {
        status: 'missed',
        stageEn: 'Latent UB (Works at -O0, Breaks at -O2)',
        stageVi: 'UB tiềm ẩn (Đúng ở -O0, Hỏng ở -O2)',
        en: 'Appears to return `true` under `-O0` two’s-complement wrap, then fails silently as soon as release `-O2` is enabled.',
        vi: 'Có vẻ trả về `true` ở `-O0`, nhưng hỏng âm thầm ngay khi chuyển sang bản phát hành `-O2`.',
      };
    },
  },
];

function FlagPipelineSimulator() {
  const [selectedBugId, setSelectedBugId] = useState('oob');
  const [warnings, setWarnings] = useState(true);
  const [conversion, setConversion] = useState(true);
  const [asan, setAsan] = useState(true);
  const [ubsan, setUbsan] = useState(true);
  const [opt, setOpt] = useState('O2');

  const activeBug = BUG_CASES.find((b) => b.id === selectedBugId) || BUG_CASES[0];
  const result = activeBug.evaluate({ warnings, conversion, asan, ubsan, opt });

  const handleReset = () => {
    setSelectedBugId('oob');
    setWarnings(true);
    setConversion(true);
    setAsan(true);
    setUbsan(true);
    setOpt('O2');
  };

  return (
    <SimulationFrame
      titleEn="Interactive 2: Strict C11 Flag & Sanitizer Pipeline Matrix"
      titleVi="Tương tác 2: Ma trận Cờ biên dịch C11 nghiêm ngặt & Sanitizer"
      simplifiedHere={[
        {
          en: 'Models deterministic compiler/sanitizer behavior for four representative C11 bugs rather than invoking a real compiler binary inside the browser.',
          vi: 'Mô hình hóa hành vi của trình biên dịch và sanitizer cho 4 lỗi C11 tiêu biểu thay vì chạy trình biên dịch thật trong trình duyệt.',
        },
      ]}
      onReset={handleReset}
    >
      <div style={{ marginBottom: 'var(--space-3)' }}>
        <label htmlFor="bug-select" style={{ fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
          <BilingualText en="Choose a firmware bug sample" vi="Chọn một mẫu lỗi firmware" inline />
        </label>
        <select
          id="bug-select"
          className="select-field"
          value={selectedBugId}
          onChange={(e) => setSelectedBugId(e.target.value)}
        >
          {BUG_CASES.map((b) => (
            <option key={b.id} value={b.id}>
              {b.labelEn} / {b.labelVi}
            </option>
          ))}
        </select>
      </div>

      <pre className="code-lines" style={{ padding: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
        <code>{activeBug.code}</code>
      </pre>

      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={warnings} onChange={(e) => setWarnings(e.target.checked)} />
          <code>-Wall -Wextra -Werror</code>
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={conversion} onChange={(e) => setConversion(e.target.checked)} />
          <code>-Wconversion -Wsign-conversion</code>
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={asan} onChange={(e) => setAsan(e.target.checked)} />
          <code>-fsanitize=address</code>
        </label>
        <label className="predict-option" style={{ margin: 0 }}>
          <input type="checkbox" checked={ubsan} onChange={(e) => setUbsan(e.target.checked)} />
          <code>-fsanitize=undefined</code>
        </label>
        <div className="segmented-group" role="group" aria-label="Optimization level">
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={opt === 'O0'}
            onClick={() => setOpt('O0')}
          >
            -O0
          </button>
          <button
            type="button"
            className="segmented-btn"
            aria-pressed={opt === 'O2'}
            onClick={() => setOpt('O2')}
          >
            -O2
          </button>
        </div>
      </div>

      <div
        className={`callout ${result.status === 'caught' ? 'callout-info' : 'callout-caution'}`}
        aria-live="polite"
      >
        <div className="callout-header">
          <span>{result.status === 'caught' ? '✓' : '⛔'}</span>
          <BilingualText en={result.stageEn} vi={result.stageVi} inline />
        </div>
        <BilingualText en={result.en} vi={result.vi} />
      </div>
    </SimulationFrame>
  );
}

export const widgets = (
  <div>
    <ShadowMemoryExplorer />
    <FlagPipelineSimulator />
  </div>
);
