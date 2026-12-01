/**
 * L05 Interactive Simulations (Plain JS + React 18, zero external sim libs)
 * 1. RingBufferWrapStepper: 8-slot power-of-two ring buffer with uint8_t free-running wraparound
 * 2. IsrVsMainRaceStepper: CPU instruction trace comparing unsafe count/reordering/MPSC vs safe SPSC
 */

import React, { useState } from 'react';
import { BilingualText, PredictBox, SimulationFrame } from '../../components/index.js';

const CAP = 8;
const MASK = CAP - 1;
const MOD_U8 = 256;

function hexByte(val) {
  return `0x${(val & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
}

function createInitialRingState(r = 0, w = 0) {
  const storage = Array(CAP).fill(null);
  const used = (w - r) & 0xff;
  let nextVal = 0xa0;
  for (let i = 0; i < used; i += 1) {
    const idx = (r + i) & 0xff;
    storage[idx & MASK] = nextVal;
    nextVal = ((nextVal + 1) & 0xff) || 0xa0;
  }
  return {
    writeIdx: w & 0xff,
    readIdx: r & 0xff,
    storage,
    nextVal,
    lastEvent: {
      en: 'Initialized empty 8-slot SPSC ring buffer (`write_idx = 0`, `read_idx = 0`).',
      vi: 'Đã khởi tạo ring buffer SPSC 8 ô rỗng (`write_idx = 0`, `read_idx = 0`).',
      kind: 'info',
    },
  };
}

export function RingBufferWrapStepper() {
  const [state, setState] = useState(() => createInitialRingState(0, 0));

  const used = (state.writeIdx - state.readIdx) & 0xff;
  const free = CAP - used;
  const isEmpty = used === 0;
  const isFull = used === CAP;
  const wSlot = state.writeIdx & MASK;
  const rSlot = state.readIdx & MASK;

  const pushCount = (count) => {
    setState((prev) => {
      const storage = [...prev.storage];
      let w = prev.writeIdx;
      const r = prev.readIdx;
      let nextVal = prev.nextVal;
      let pushed = 0;
      let rejected = false;

      for (let i = 0; i < count; i += 1) {
        const curUsed = (w - r) & 0xff;
        if (curUsed >= CAP) {
          rejected = true;
          break;
        }
        const byteVal = nextVal;
        storage[w & MASK] = byteVal;
        w = (w + 1) & 0xff;
        nextVal = ((nextVal + 1) & 0xff) || 0xa0;
        pushed += 1;
      }

      if (pushed === 0 && rejected) {
        return {
          ...prev,
          lastEvent: {
            en: 'FULL (`used == 8`): Push rejected without overwriting unread slot `storage[' + (r & MASK) + ']`.',
            vi: 'ĐẦY (`used == 8`): Từ chối đẩy thêm để không ghi đè ô chưa đọc `storage[' + (r & MASK) + ']`.',
            kind: 'warn',
          },
        };
      }

      return {
        writeIdx: w,
        readIdx: r,
        storage,
        nextVal,
        lastEvent: {
          en: rejected
            ? `Pushed ${pushed} byte(s) before reaching FULL (8/8); remaining byte rejected safely.`
            : `Pushed ${pushed} byte(s). New \`write_idx = ${w}\` (slot ${w & MASK}), \`used = (${w} - ${r}) & 0xFF = ${(w - r) & 0xff}\`.`,
          vi: rejected
            ? `Đã đẩy ${pushed} byte trước khi ĐẦY (8/8); byte dư được từ chối an toàn.`
            : `Đã đẩy ${pushed} byte. \`write_idx\` mới = ${w} (ô ${w & MASK}), \`used = (${w} - ${r}) & 0xFF = ${(w - r) & 0xff}\`.`,
          kind: rejected ? 'warn' : 'pass',
        },
      };
    });
  };

  const popOne = () => {
    setState((prev) => {
      const curUsed = (prev.writeIdx - prev.readIdx) & 0xff;
      if (curUsed === 0) {
        return {
          ...prev,
          lastEvent: {
            en: 'EMPTY (`write_idx == read_idx`): Pop returned `false`; consumer waits without reading garbage.',
            vi: 'RỖNG (`write_idx == read_idx`): Pop trả về `false`; consumer chờ mà không đọc dữ liệu rác.',
            kind: 'warn',
          },
        };
      }
      const r = prev.readIdx;
      const slot = r & MASK;
      const poppedByte = prev.storage[slot];
      const nextR = (r + 1) & 0xff;
      const storage = [...prev.storage];
      storage[slot] = null;
      return {
        ...prev,
        readIdx: nextR,
        storage,
        lastEvent: {
          en: `Popped ${hexByte(poppedByte)} from slot [${slot}]. New \`read_idx = ${nextR}\`, \`used = (${prev.writeIdx} - ${nextR}) & 0xFF = ${(prev.writeIdx - nextR) & 0xff}\`.`,
          vi: `Đã lấy ${hexByte(poppedByte)} tại ô [${slot}]. \`read_idx\` mới = ${nextR}, \`used = (${prev.writeIdx} - ${nextR}) & 0xFF = ${(prev.writeIdx - nextR) & 0xff}\`.`,
          kind: 'pass',
        },
      };
    });
  };

  const jumpNearWrap = () => {
    setState(createInitialRingState(253, 254));
  };

  const handleReset = () => {
    setState(createInitialRingState(0, 0));
  };

  return (
    <SimulationFrame
      titleEn="Simulation 1: 8-Slot SPSC Ring Buffer & Modulo-2^N Index Wraparound"
      titleVi="Mô Phỏng 1: Ring Buffer SPSC 8 Ô & Quay Vòng Chỉ Số Modulo-2^N"
      simplifiedHere={[
        {
          en: 'Uses an 8-bit (`uint8_t`, 0..255) free-running counter instead of 32-bit (`0..4,294,967,295`) so you can inspect wraparound at 255 -> 0 in a few clicks.',
          vi: 'Dùng bộ đếm tự do 8-bit (`uint8_t`, 0..255) thay cho 32-bit (`0..4,294,967,295`) để bạn quan sát trực tiếp phép quay vòng 255 -> 0 chỉ sau vài lần bấm.',
        },
        {
          en: 'Each button triggers a single atomic step rather than preemptive CPU scheduling (covered in Simulation 2 below).',
          vi: 'Mỗi nút bấm thực thi một bước tuần tự thay cho lập lịch chen ngang giữa các ngắt (được tách riêng ở Mô phỏng 2 bên dưới).',
        },
      ]}
      onReset={handleReset}
      predict={
        <PredictBox
          id="L05-sim-pred-1"
          promptEn="Predict BEFORE clicking: After clicking 'Jump Near 255 Wrap (r=253, w=254)', you click 'Push Byte' 4 times so `write_idx` wraps past 255 to `2` while `read_idx` stays `253`. What does `(uint8_t)(write_idx - read_idx)` equal?"
          promptVi="Dự đoán TRƯỚC KHI bấm: Sau khi bấm 'Nhảy tới gần mốc tràn 255 (r=253, w=254)', bạn bấm 'Push Byte' 4 lần để `write_idx` quay vòng qua 255 về `2` trong khi `read_idx` vẫn là `253`. Khi đó `(uint8_t)(write_idx - read_idx)` bằng bao nhiêu?"
          mode="choice"
          options={[
            {
              id: 'a',
              en: '`5` occupied slots (1 preloaded + 4 pushed), `3` slots free, zero negative math.',
              vi: '`5` ô đang có dữ liệu (1 ô sẵn + 4 ô mới đẩy), còn trống `3` ô, không hề ra số âm.',
            },
            {
              id: 'b',
              en: '`-251`, causing `rb_used()` to think the buffer is empty.',
              vi: '`-251`, khiến `rb_used()` tưởng nhầm bộ đệm bị rỗng.',
            },
            {
              id: 'c',
              en: '`0`, because wrapping past 255 resets occupancy.',
              vi: '`0`, vì vượt qua 255 sẽ đặt lại số phần tử về không.',
            },
          ]}
          revealEn="Correct logic: In unsigned 8-bit arithmetic modulo 256, `(2 - 253) & 0xFF = (-251 + 256) = 5`. Step `254 -> 255 -> 0 -> 1 -> 2` lands cleanly on `slot 2` (`2 & 7 = 2`), so all 5 queued items sit contiguously at slots `[5, 6, 7, 0, 1]`."
          revealVi="Giải thích: Trong số học không dấu 8-bit modulo 256, `(2 - 253) & 0xFF = (-251 + 256) = 5`. Các bước `254 -> 255 -> 0 -> 1 -> 2` nối liên tiếp từ ô `[5, 6, 7, 0, 1]` không bị đứt quãng."
        />
      }
    >
      <div className="sim-controls" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <button type="button" className="btn btn-primary" onClick={() => pushCount(1)}>
          Push Byte (+1) / Đẩy 1 Byte
        </button>
        <button type="button" className="btn btn-secondary" onClick={popOne}>
          Pop Byte (-1) / Lấy 1 Byte
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => pushCount(4)}>
          Burst +4 Bytes / Đẩy 4 Byte
        </button>
        <button type="button" className="btn btn-secondary" onClick={jumpNearWrap}>
          Jump Near 255 Wrap (r=253, w=254) / Nhảy sát mốc tràn 255
        </button>
      </div>

      <div
        className="sim-telemetry-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>write_idx (uint8_t)</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--wire-signal)' }}>
            {state.writeIdx} <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>(slot {wSlot})</span>
          </div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>read_idx (uint8_t)</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700, color: 'var(--wire-clock)' }}>
            {state.readIdx} <span style={{ fontSize: '0.82rem', opacity: 0.85 }}>(slot {rSlot})</span>
          </div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>used = (w - r) mod {MOD_U8}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.05rem', fontWeight: 700 }}>
            {used} / {CAP} <span style={{ fontSize: '0.8rem', opacity: 0.75 }}>(free {free})</span>
          </div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>Queue State / Trạng Thái</div>
          <div style={{ marginTop: '2px' }}>
            {isEmpty && <span className="badge badge-info">EMPTY (w == r)</span>}
            {isFull && <span className="badge badge-danger">FULL (used == 8)</span>}
            {!isEmpty && !isFull && <span className="badge badge-pass">ACTIVE ({used} queued)</span>}
          </div>
        </div>
      </div>

      <div
        role="region"
        aria-label="8-slot ring buffer memory array"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(84px, 1fr))',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        {state.storage.map((cell, slotIdx) => {
          const isW = slotIdx === wSlot;
          const isR = slotIdx === rSlot;
          const occupied = cell !== null;
          let borderColor = 'var(--border-subtle)';
          if (isW && isR) borderColor = 'var(--wire-power)';
          else if (isW) borderColor = 'var(--wire-signal)';
          else if (isR) borderColor = 'var(--wire-clock)';

          return (
            <div
              key={slotIdx}
              style={{
                border: `2px solid ${borderColor}`,
                borderRadius: '8px',
                padding: '8px 6px',
                textAlign: 'center',
                background: occupied ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
              }}
            >
              <div style={{ fontSize: '0.72rem', opacity: 0.75, fontFamily: 'var(--font-mono)' }}>
                slot[{slotIdx}]
              </div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  margin: '4px 0',
                  color: occupied ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {occupied ? hexByte(cell) : '---'}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', minHeight: '18px' }}>
                {isW && <span className="badge badge-info">W</span>}
                {isR && <span className="badge badge-warn">R</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="card"
        style={{
          padding: '10px 12px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.84rem',
          marginBottom: '8px',
        }}
      >
        <div>
          used = (uint8_t)({state.writeIdx} - {state.readIdx}) = {used} | next_write = {state.writeIdx} &amp; {MASK} = {wSlot} | next_read = {state.readIdx} &amp; {MASK} = {rSlot}
        </div>
      </div>

      <div
        className={`callout ${state.lastEvent.kind === 'warn' ? 'callout-warning' : 'callout-info'}`}
        style={{ marginBottom: 0 }}
      >
        <BilingualText en={state.lastEvent.en} vi={state.lastEvent.vi} />
      </div>
    </SimulationFrame>
  );
}

const RACE_SCENARIOS = {
  unsafe_count: {
    labelEn: 'Unsafe 1: Shared volatile count++ / count--',
    labelVi: 'Lỗi 1: Biến chung volatile count++ / count--',
    steps: [
      {
        ctx: 'Initial',
        state: { slot0: '0x41', writeIdx: 1, readIdx: 0, count: 1, regMain: '-', verdict: 'READY' },
        en: 'Initial state: 1 byte (`0x41`) is queued, so shared `volatile size_t count == 1`.',
        vi: 'Ban đầu: 1 byte (`0x41`) đang nằm trong đệm, biến dùng chung `volatile size_t count == 1`.',
      },
      {
        ctx: 'main()',
        state: { slot0: '0x41', writeIdx: 1, readIdx: 1, count: 1, regMain: 'R0 = 1', verdict: 'PREEMPT RISK' },
        en: '`main()` reads `0x41` and starts `rb->count--`: CPU executes `LDR R0, [count]` (`R0 = 1`) and `SUB R0, #1` (`R0 = 0`), BEFORE storing back to RAM.',
        vi: '`main()` đã đọc `0x41` và bắt đầu `rb->count--`: CPU thực thi `LDR R0, [count]` (`R0 = 1`) rồi `SUB R0, #1` (`R0 = 0`), CHƯA kịp ghi ngược xuống RAM.',
      },
      {
        ctx: 'USART2_IRQ',
        state: { slot0: '0x41', slot1: '0x42', writeIdx: 2, readIdx: 1, count: 2, regMain: 'R0 = 0 (saved)', verdict: 'ISR RAN' },
        en: 'UART RX interrupt preempts `main()`! Hardware pushes `R0=0` onto exception stack. ISR writes `0x42` into `slot[1]` and runs `count++`, storing `count = 2` in RAM.',
        vi: 'Ngắt UART RX chen ngang `main()`! Phần cứng cất `R0=0` lên stack ngắt. ISR ghi `0x42` vào `slot[1]` rồi chạy `count++`, lưu `count = 2` vào RAM.',
      },
      {
        ctx: 'main() resumes',
        state: { slot0: '0x41', slot1: '0x42', writeIdx: 2, readIdx: 1, count: 0, regMain: 'R0 = 0', verdict: 'LOST UPDATE BUG' },
        en: 'FAILURE: ISR returns, `main()` pops `R0 = 0` and executes `STR R0, [count]`. RAM now holds `count = 0` even though `0x42` is sitting unread in `slot[1]`!',
        vi: 'LỖI XẢY RA: ISR thoát ra, `main()` khôi phục `R0 = 0` và chạy `STR R0, [count]`. RAM ghi `count = 0` trong khi `0x42` vẫn nằm kẹt trong `slot[1]` chưa được đọc!',
      },
    ],
  },
  unsafe_order: {
    labelEn: 'Unsafe 2: Publish write_idx BEFORE writing storage[]',
    labelVi: 'Lỗi 2: Tăng write_idx TRƯỚC khi ghi storage[]',
    steps: [
      {
        ctx: 'Initial',
        state: { slot0: '0x00 (stale)', writeIdx: 0, readIdx: 0, count: '-', regMain: '-', verdict: 'READY' },
        en: 'Initial state: `write_idx = 0`, `read_idx = 0`, `storage[0]` still holds old `0x00` bytes.',
        vi: 'Ban đầu: `write_idx = 0`, `read_idx = 0`, `storage[0]` vẫn còn giá trị cũ `0x00`.',
      },
      {
        ctx: 'Producer (Core 0 / Low-prio)',
        state: { slot0: '0x00 (stale)', writeIdx: 1, readIdx: 0, count: '-', regMain: '-', verdict: 'INDEX PUBLISHED EARLY' },
        en: 'Buggy producer updates `write_idx = 1` FIRST (or compiler reorders non-atomic store), before writing `0x5A` into `storage[0]`.',
        vi: 'Producer viết sai cập nhật `write_idx = 1` TRƯỚC (hoặc trình biên dịch đảo thứ tự ghi), trước khi ghi `0x5A` vào `storage[0]`.',
      },
      {
        ctx: 'Consumer (Core 1 / Higher-prio)',
        state: { slot0: '0x00 (stale)', writeIdx: 1, readIdx: 1, count: '-', regMain: 'out = 0x00!', verdict: 'STALE DATA READ' },
        en: 'Consumer checks `write_idx != read_idx` (`1 != 0`), pops slot `0`, and reads stale `0x00` garbage before `0x5A` ever reaches `storage[0]`!',
        vi: 'Consumer thấy `write_idx != read_idx` (`1 != 0`), lấy ô `0`, và đọc phải rác cũ `0x00` trước khi `0x5A` kịp ghi vào `storage[0]`!',
      },
      {
        ctx: 'Producer finishes late',
        state: { slot0: '0x5A (never read!)', writeIdx: 1, readIdx: 1, count: '-', regMain: 'out = 0x00!', verdict: 'CORRUPTION' },
        en: 'FAILURE: Producer finally stores `0x5A` into `storage[0]`, after consumer already incremented `read_idx = 1` and consumed `0x00`.',
        vi: 'LỖI XẢY RA: Producer ghi trễ `0x5A` vào `storage[0]` sau khi consumer đã tăng `read_idx = 1` và xử lý nhầm `0x00`.',
      },
    ],
  },
  safe_spsc: {
    labelEn: 'Safe: C11 SPSC Lock-Free (Release -> Acquire)',
    labelVi: 'An Toàn: SPSC C11 Không Khóa (Release -> Acquire)',
    steps: [
      {
        ctx: 'Initial',
        state: { slot0: '0x00 (empty)', writeIdx: 0, readIdx: 0, count: 'none', regMain: '-', verdict: 'READY' },
        en: 'Initial state: Zero shared `count`. `main()` checks `atomic_load_explicit(&write_idx, acquire)` -> sees `0 == read_idx` (empty).',
        vi: 'Ban đầu: Không dùng biến chung `count`. `main()` kiểm tra `atomic_load_explicit(&write_idx, acquire)` -> thấy `0 == read_idx` (rỗng).',
      },
      {
        ctx: 'Producer: Write Payload',
        state: { slot0: '0x5A', writeIdx: 0, readIdx: 0, count: 'none', regMain: '-', verdict: 'PAYLOAD WRITTEN' },
        en: 'Producer loads `w = 0`, checks free space `(0 - 0) < cap`, and stores `storage[0] = 0x5A`. Note `write_idx` is still `0`, so consumer safely sees empty if it runs now.',
        vi: 'Producer đọc `w = 0`, kiểm tra còn chỗ `(0 - 0) < cap`, và ghi `storage[0] = 0x5A`. Lúc này `write_idx` vẫn bằng `0`, nên nếu consumer chạy ngay lúc này vẫn thấy rỗng an toàn.',
      },
      {
        ctx: 'Producer: Release Publish',
        state: { slot0: '0x5A', writeIdx: 1, readIdx: 0, count: 'none', regMain: '-', verdict: 'RELEASE PUBLISHED' },
        en: 'Producer runs `atomic_store_explicit(&write_idx, 1u, memory_order_release)`. Compiler + hardware barrier guarantee `0x5A` is visible in RAM before `write_idx = 1` becomes visible.',
        vi: 'Producer chạy `atomic_store_explicit(&write_idx, 1u, memory_order_release)`. Rào cản trình biên dịch + phần cứng bảo đảm `0x5A` đã nằm yên trong RAM trước khi `write_idx = 1` lộ ra.',
      },
      {
        ctx: 'Consumer: Acquire Read',
        state: { slot0: '0x5A (read ok)', writeIdx: 1, readIdx: 1, count: 'none', regMain: 'out = 0x5A', verdict: 'PASS (ZERO LOCKS)' },
        en: 'PASS: Consumer loads `write_idx == 1` with `memory_order_acquire`, reads valid `0x5A`, then advances ONLY its own `read_idx = 1` (`release`). Zero lost updates, zero disabled interrupts.',
        vi: 'ĐẠT CHUẨN: Consumer acquire-load `write_idx == 1`, đọc đúng `0x5A`, rồi chỉ tự tăng `read_idx = 1` (`release`). Không mất cập nhật, không cần tắt ngắt.',
      },
    ],
  },
  unsafe_2prod: {
    labelEn: 'Unsafe 3: 2 Producers Calling SPSC rb_push()',
    labelVi: 'Lỗi 3: 2 Producer Cùng Gọi SPSC rb_push()',
    steps: [
      {
        ctx: 'Initial',
        state: { slot0: 'empty', writeIdx: 0, readIdx: 0, count: 'none', regMain: '-', verdict: 'READY' },
        en: 'Two interrupt sources (`USART1_IRQ` and higher-priority `USART2_IRQ`) both violate SPSC by calling `rb_push()` on the SAME `rb`.',
        vi: 'Hai nguồn ngắt (`USART1_IRQ` và `USART2_IRQ` ưu tiên cao hơn) cùng vi phạm quy ước SPSC khi gọi `rb_push()` lên CÙNG một `rb`.',
      },
      {
        ctx: 'USART1_IRQ',
        state: { slot0: '0x11', writeIdx: 0, readIdx: 0, count: 'none', regMain: 'w1 = 0', verdict: 'CLAIM SLOT 0' },
        en: '`USART1_IRQ` reads `w1 = 0` (`memory_order_relaxed`) and writes `0x11` into `storage[0]`, BEFORE executing `atomic_store(&write_idx, 1)`.',
        vi: '`USART1_IRQ` đọc `w1 = 0` (`memory_order_relaxed`) và ghi `0x11` vào `storage[0]`, TRƯỚC khi kịp gọi `atomic_store(&write_idx, 1)`.',
      },
      {
        ctx: 'USART2_IRQ preempts',
        state: { slot0: '0x22 (OVERWROTE 0x11)', writeIdx: 1, readIdx: 0, count: 'none', regMain: 'w2 = 0', verdict: 'SLOT COLLISION' },
        en: '`USART2_IRQ` preempts `USART1`! `write_idx` is STILL `0`, so `USART2` ALSO reads `w2 = 0`, overwrites `storage[0] = 0x22`, and stores `write_idx = 1`.',
        vi: '`USART2_IRQ` chen ngang `USART1`! `write_idx` VẪN bằng `0`, nên `USART2` CŨNG đọc `w2 = 0`, ghi đè `storage[0] = 0x22`, và lưu `write_idx = 1`.',
      },
      {
        ctx: 'USART1_IRQ resumes',
        state: { slot0: '0x22', writeIdx: 1, readIdx: 0, count: 'none', regMain: 'stores 1 again', verdict: 'DATA LOST (0x11 GONE)' },
        en: 'FAILURE: `USART1_IRQ` resumes and overwrites `write_idx = w1 + 1 = 1`. Byte `0x11` is permanently destroyed — use two separate SPSC queues or a critical section for MPSC.',
        vi: 'LỖI XẢY RA: `USART1_IRQ` chạy tiếp và ghi đè `write_idx = w1 + 1 = 1`. Byte `0x11` bị mất vĩnh viễn — hãy tách hai SPSC riêng hoặc dùng vùng găng cho MPSC.',
      },
    ],
  },
};

export function IsrVsMainRaceStepper() {
  const [mode, setMode] = useState('unsafe_count');
  const [stepIdx, setStepIdx] = useState(0);

  const scenario = RACE_SCENARIOS[mode];
  const step = scenario.steps[stepIdx];
  const maxStep = scenario.steps.length - 1;

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setStepIdx(0);
  };

  const verdictBadgeClass = () => {
    if (step.state.verdict.includes('PASS')) return 'badge badge-pass';
    if (
      step.state.verdict.includes('BUG') ||
      step.state.verdict.includes('STALE') ||
      step.state.verdict.includes('CORRUPT') ||
      step.state.verdict.includes('LOST') ||
      step.state.verdict.includes('COLLISION')
    ) {
      return 'badge badge-danger';
    }
    if (step.state.verdict === 'READY') return 'badge badge-info';
    return 'badge badge-warn';
  };

  return (
    <SimulationFrame
      titleEn="Simulation 2: CPU Preemption & Memory-Ordering Trace Stepper"
      titleVi="Mô Phỏng 2: Theo Dõi Từng Bước Ngắt CPU & Thứ Tự Bộ Nhớ"
      simplifiedHere={[
        {
          en: 'Shows 4 deterministic micro-steps per failure/success pattern rather than cycle-accurate Thumb-2 pipeline stall cycles.',
          vi: 'Hiển thị 4 vi-bước tất định cho mỗi kịch bản lỗi/thành công thay vì đếm từng chu kỳ pipeline của tập lệnh Thumb-2.',
        },
        {
          en: 'Illustrates both Cortex-M4 single-core ISR preemption and Xtensa LX7 dual-core memory publication.',
          vi: 'Minh họa cả ngắt ISR chen ngang trên Cortex-M4 đơn nhân lẫn công bố bộ nhớ trên Xtensa LX7 hai nhân.',
        },
      ]}
      onReset={() => setStepIdx(0)}
    >
      <div className="segmented-group" style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
        {Object.entries(RACE_SCENARIOS).map(([key, sc]) => (
          <button
            key={key}
            type="button"
            className={`btn ${mode === key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => switchMode(key)}
            aria-pressed={mode === key}
          >
            {sc.labelEn}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
        <button
          type="button"
          className="btn btn-primary"
          disabled={stepIdx >= maxStep}
          onClick={() => setStepIdx((s) => Math.min(maxStep, s + 1))}
        >
          Next CPU Step / Bước CPU Tiếp Theo ({stepIdx + 1}/{scenario.steps.length})
        </button>
        <span className="badge badge-info">Context: {step.ctx}</span>
        <span className={verdictBadgeClass()}>{step.state.verdict}</span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '8px',
          marginBottom: '12px',
        }}
      >
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>storage[0]</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{step.state.slot0}</div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>write_idx / read_idx</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
            w={step.state.writeIdx} / r={step.state.readIdx}
          </div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>Shared count</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{String(step.state.count)}</div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', opacity: 0.78 }}>CPU Reg / Note</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{step.state.regMain}</div>
        </div>
      </div>

      <div className="callout callout-info" style={{ marginBottom: 0 }}>
        <BilingualText en={step.en} vi={step.vi} />
      </div>
    </SimulationFrame>
  );
}

export const widgets = {
  RingBufferWrapStepper,
  IsrVsMainRaceStepper,
};

export default widgets;
