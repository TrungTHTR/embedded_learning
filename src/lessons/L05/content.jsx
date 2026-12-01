/**
 * L05 Content — (+) Lock-free single-producer/single-consumer ring buffer
 * Strictly no lab.jsx (hw: false). Reuses L03 (bitmasks) & L04 (Host TDD); reused in G1, L08, L14.
 */

import React from 'react';
import {
  BackgroundBox,
  BilingualText,
  Callout,
  CodeWalkthrough,
  DeepDiveBox,
  Figure,
  GlossaryTerm,
  PredictBox,
  SourceTag,
} from '../../components/index.js';

export const content = {
  estimatedMinutes: 90,

  objectives: [
    {
      en: 'Explain why an interrupt service routine (ISR) and `main()` lose data when sharing a `volatile` counter (`count++` / `count--`) without synchronization.',
      vi: 'Giải thích vì sao ngắt ISR và vòng lặp `main()` bị mất dữ liệu khi dùng chung biến đếm `volatile` (`count++` / `count--`) mà không đồng bộ.',
    },
    {
      en: 'Derive how two single-writer free-running `uint32_t` indices (`write_idx`, `read_idx`) plus a power-of-two bitmask (`idx & (cap - 1u)`) track empty, active, and full states cleanly across `UINT32_MAX -> 0` wraparound.',
      vi: 'Thiết lập công thức dùng hai chỉ số `uint32_t` chạy tự do có một bên ghi (`write_idx`, `read_idx`) kèm mặt nạ lũy thừa của 2 (`idx & (cap - 1u)`) để theo dõi chính xác trạng thái rỗng, đang chứa, đầy xuyên qua mốc quay vòng `UINT32_MAX -> 0`.',
    },
    {
      en: 'Apply C11 `<stdatomic.h>` `memory_order_release` and `memory_order_acquire` so both compiler optimization and dual-core SMP store buffers (such as ESP32-S3) never expose stale bytes.',
      vi: 'Áp dụng C11 `<stdatomic.h>` với `memory_order_release` và `memory_order_acquire` để cả trình biên dịch lẫn bộ đệm ghi đa nhân SMP (như ESP32-S3) không bao giờ đọc nhầm dữ liệu cũ.',
    },
    {
      en: 'Write and verify a zero-allocation `ring_buffer` module with unit tests covering invalid capacities (`0`, `1`, `6`), full-queue rejection, and `UINT32_MAX` rollover.',
      vi: 'Viết và kiểm chứng module `ring_buffer` không cấp phát động cùng unit test phủ các trường hợp sức chứa không hợp lệ (`0`, `1`, `6`), từ chối khi đầy, và tràn vòng qua `UINT32_MAX`.',
    },
  ],

  backgrounds: [
    {
      titleEn: 'Prerequisite 1: ISR Preemption & Exception Stack Context',
      titleVi: 'Kiến Thức Nền 1: Ngắt ISR Chen Ngang & Ngữ Cảnh Stack Ngắt',
      children: (
        <div>
          <BilingualText
            en="When a hardware peripheral raises an interrupt (for example, a UART receiver finishes shifting 1 byte into its receive register), the CPU pauses `main()` between ANY two machine instructions — even in the middle of a single C statement like `count--` — saves core registers onto the stack, jumps into the ISR, and restores registers when the ISR returns."
            vi="Khi ngoại vi phần cứng phát ngắt (ví dụ bộ thu UART vừa nhận xong 1 byte vào thanh ghi đệm), CPU tạm dừng `main()` ở GIỮA BẤT KỲ hai lệnh máy nào — kể cả giữa một câu lệnh C duy nhất như `count--` — cất thanh ghi vào stack, nhảy vào ISR, rồi khôi phục thanh ghi khi ISR kết thúc."
          />
        </div>
      ),
    },
    {
      titleEn: 'Prerequisite 2: Read-Modify-Write (RMW) & Why volatile Does Not Synchronize',
      titleVi: 'Kiến Thức Nền 2: Chuỗi Đọc-Sửa-Ghi (RMW) & Vì Sao volatile Không Tạo Tính Nguyên Tử',
      children: (
        <div>
          <BilingualText
            en="In C11 (ISO/IEC 9899:2011 §6.7.3), `volatile` tells the compiler: do not cache this object in a register or delete loads/stores, because hardware or an ISR may read/write it outside the normal flow. It does NOT fuse multiple instructions into one atomic operation: `count++` on Arm Cortex-M4 compiles to `LDR -> ADD -> STR` (3 separate steps), and `volatile` provides zero cross-core memory barriers on SMP CPUs."
            vi="Trong C11 (ISO/IEC 9899:2011 §6.7.3), `volatile` chỉ bảo trình biên dịch: đừng giữ biến này trong thanh ghi hay xóa bớt lệnh đọc/ghi, vì phần cứng hoặc ISR có thể sửa nó. Nó KHÔNG gộp nhiều lệnh máy thành một phép toán nguyên tử: `count++` trên Arm Cortex-M4 vẫn biên dịch thành `LDR -> ADD -> STR` (3 bước tách rời), và `volatile` không tạo rào cản bộ nhớ giữa hai nhân SMP."
          />
        </div>
      ),
    },
    {
      titleEn: 'Prerequisite 3: Unsigned Modulo-2^N Arithmetic & Bitmasks (From L03)',
      titleVi: 'Kiến Thức Nền 3: Số Học Không Dấu Modulo-2^N & Mặt Nạ Bit (Từ L03)',
      children: (
        <div>
          <BilingualText
            en="Recall from L03 that for any power of two `cap = 2^k` (such as `8`, `64`, `256`), `cap - 1u` is an all-ones binary mask across the bottom `k` bits (`64 - 1 = 63 = 0b0011_1111`). Therefore `idx & (cap - 1u)` gives the exact remainder `idx % cap` in a single cycle without a hardware divide instruction. Moreover, C11 unsigned `uint32_t` arithmetic wraps cleanly modulo `2^32` (never undefined behavior)."
            vi="Nhắc lại từ L03 rằng với mọi lũy thừa của 2 `cap = 2^k` (như `8`, `64`, `256`), giá trị `cap - 1u` tạo ra chuỗi `k` bit `1` liên tiếp ở trọng số thấp (`64 - 1 = 63 = 0b0011_1111`). Vì vậy `idx & (cap - 1u)` cho kết quả hệt như `idx % cap` chỉ trong 1 chu kỳ mà không cần lệnh chia. Ngoài ra, số học `uint32_t` không dấu trong C11 quay vòng chuẩn theo modulo `2^32` (không phải hành vi không xác định UB)."
          />
        </div>
      ),
    },
  ],

  whyItMatters: (
    <div>
      <BilingualText
        en={
          <>
            Imagine a UART running at 115,200 bps sending 11,520 bytes per second — one byte arrives every <code>86.8 us</code>. If your <code>main()</code> loop takes <code>5 ms</code> to parse a telemetry frame or update a display, <code>58</code> UART bytes arrive while <code>main()</code> is busy. Reading the UART hardware register directly in <code>main()</code> drops bytes with a hardware Overrun Error (<code>ORE</code>). You need a{' '}
            <GlossaryTerm
              term="ring buffer (circular buffer)"
              enDef="A fixed-size FIFO array whose write and read indices wrap around from the end of the array back to index 0, reusing memory indefinitely with zero heap allocation."
              viDef="Mảng FIFO kích thước cố định mà chỉ số ghi và chỉ số đọc quay vòng từ cuối mảng về vị trí 0, tái sử dụng vùng nhớ mãi mãi mà không cần cấp phát heap."
            >
              ring buffer
            </GlossaryTerm>{' '}
            between the super-fast UART RX interrupt and the slower <code>main()</code> parser.
          </>
        }
        vi={
          <>
            Hãy hình dung cổng UART chạy ở tốc độ 115.200 bps truyền 11.520 byte mỗi giây — trung bình <code>86,8 us</code> lại có 1 byte tới. Nếu vòng lặp <code>main()</code> mất <code>5 ms</code> để phân tích khung dữ liệu hoặc vẽ màn hình, có tới <code>58</code> byte ập đến trong lúc <code>main()</code> đang bận. Nếu đọc thanh ghi UART trực tiếp trong <code>main()</code>, phần cứng sẽ báo lỗi tràn (<code>ORE</code>) và mất byte. Bạn cần một{' '}
            <GlossaryTerm
              term="ring buffer (circular buffer)"
              enDef="A fixed-size FIFO array whose write and read indices wrap around from the end of the array back to index 0, reusing memory indefinitely with zero heap allocation."
              viDef="Mảng FIFO kích thước cố định mà chỉ số ghi và chỉ số đọc quay vòng từ cuối mảng về vị trí 0, tái sử dụng vùng nhớ mãi mãi mà không cần cấp phát heap."
            >
              ring buffer (bộ đệm vòng)
            </GlossaryTerm>{' '}
            nằm giữa ngắt UART siêu nhanh và bộ giải mã chậm hơn trong <code>main()</code>.
          </>
        }
      />

      <Callout
        type="info"
        titleEn="Everyday Analogy: Restaurant Kitchen Pass-Through Counter"
        titleVi="Ẩn Dụ Đời Thường: Quầy Trả Món Có Đánh Số Ở Bếp Nhà Hàng"
        en="Think of an 8-slot numbered pass-through shelf between one chef (producer) and one waiter (consumer). Instead of sharing one chalk tally on the wall that both try to erase and rewrite at the same time (losing counts), the chef keeps a private 'Dishes Placed' counter (`write_idx`) and places each new plate in `slot = write_idx % 8` BEFORE bumping `write_idx`. The waiter keeps a private 'Dishes Served' counter (`read_idx`), sees how many plates sit waiting via `write_idx - read_idx`, picks up `slot = read_idx % 8`, and bumps ONLY `read_idx`. Neither ever writes the other person's counter!"
        vi="Hãy hình dung một kệ đẩy gồm 8 khay đánh số cố định nối giữa một đầu bếp (producer) và một phục vụ bàn (consumer). Thay vì dùng chung một con số tổng trên bảng để cả hai cùng xóa đi viết lại cùng lúc (gây đếm sai), đầu bếp tự giữ bảng ghi 'Tổng số món đã đặt lên' (`write_idx`), đặt món vào `ô = write_idx % 8` RỒI MỚI tăng `write_idx`. Phục vụ bàn tự giữ bảng 'Tổng số món đã bưng đi' (`read_idx`), biết số món đang chờ qua `write_idx - read_idx`, lấy món ở `ô = read_idx % 8`, rồi CHỈ tăng `read_idx`. Không ai từng sửa bảng đếm của người kia!"
      />

      <Callout
        type="remember"
        lessonId="L03"
        titleEn="Reuses L03: Bitmasks Replace Slow Division Inside ISRs"
        titleVi="Tái Sử Dụng L03: Mặt Nạ Bit Thay Thế Phép Chia Chậm Trong ISR"
        en="In L03 you used bitmasks (`val & mask`) to isolate register fields in one cycle. Here, forcing power-of-two capacity (`cap`) lets the ISR map a 32-bit counter onto array slot `idx & (cap - 1u)` without invoking integer division inside a time-critical interrupt."
        vi="Ở L03 bạn đã dùng mặt nạ bit (`val & mask`) để tách trường thanh ghi chỉ trong 1 chu kỳ. Tại đây, quy định sức chứa là lũy thừa của 2 (`cap`) giúp ISR ánh xạ chỉ số 32-bit vào ô mảng `idx & (cap - 1u)` mà không phải gọi lệnh chia nguyên trong ngắt nhạy thời gian."
      />

      <Callout
        type="remember"
        lessonId="L04"
        titleEn="Reuses L04: Host TDD Catches 32-Bit Wraparound Before Flashing Hardware"
        titleVi="Tái Sử Dụng L04: Host TDD Bắt Lỗi Quay Vòng 32-Bit Trước Khi Nạp Mạch"
        en="Waiting for `uint32_t` (`4,294,967,295` bytes) to wrap at 115,200 bps on physical hardware takes over 103 hours of continuous traffic. Following L04 TDD, we seed `write_idx = read_idx = UINT32_MAX - 2u` on the host and prove wraparound correctness in microseconds."
        vi="Nếu đợi `uint32_t` (`4.294.967.295` byte) tràn qua mốc 0 trên UART 115.200 bps thật sẽ mất hơn 103 giờ chạy liên tục. Áp dụng TDD từ L04, ta khởi tạo `write_idx = read_idx = UINT32_MAX - 2u` ngay trên host để kiểm chứng quay vòng chỉ trong vài micro-giây."
      />
    </div>
  ),

  coreConcept: (
    <div>
      <h3>
        <BilingualText
          en="Layer 1: Big Picture — Single-Writer Ownership & Strictly Stated Assumptions"
          vi="Tầng 1: Bức Tranh Tổng Thể — Quyền Sở Hữu Một Bên Ghi & Các Giả Định Bắt Buộc"
          inline
        />
      </h3>
      <BilingualText
        en={
          <>
            A{' '}
            <GlossaryTerm
              term="lock-free"
              enDef="A concurrent algorithm guaranteeing system-wide progress without blocking locks or disabling interrupts, because each shared index has only one writer."
              viDef="Thuật toán đồng thời bảo đảm hệ thống luôn tiến triển mà không dùng mutex khóa hay tắt ngắt, nhờ mỗi chỉ số dùng chung chỉ có duy nhất một bên được quyền ghi."
            >
              lock-free
            </GlossaryTerm>{' '}
            <GlossaryTerm
              term="SPSC (Single-Producer / Single-Consumer)"
              enDef="Concurrency contract with strictly one producer context calling push and strictly one consumer context calling pop."
              viDef="Quy ước đồng thời trong đó chỉ có duy nhất một ngữ cảnh ghi (producer) gọi push và duy nhất một ngữ cảnh đọc (consumer) gọi pop."
            >
              SPSC
            </GlossaryTerm>{' '}
            ring buffer eliminates interrupt-disabling critical sections by splitting queue ownership across two independent counters:
          </>
        }
        vi={
          <>
            Một bộ đệm vòng{' '}
            <GlossaryTerm
              term="lock-free"
              enDef="A concurrent algorithm guaranteeing system-wide progress without blocking locks or disabling interrupts, because each shared index has only one writer."
              viDef="Thuật toán đồng thời bảo đảm hệ thống luôn tiến triển mà không dùng mutex khóa hay tắt ngắt, nhờ mỗi chỉ số dùng chung chỉ có duy nhất một bên được quyền ghi."
            >
              không khóa (lock-free)
            </GlossaryTerm>{' '}
            kiểu{' '}
            <GlossaryTerm
              term="SPSC (Single-Producer / Single-Consumer)"
              enDef="Concurrency contract with strictly one producer context calling push and strictly one consumer context calling pop."
              viDef="Quy ước đồng thời trong đó chỉ có duy nhất một ngữ cảnh ghi (producer) gọi push và duy nhất một ngữ cảnh đọc (consumer) gọi pop."
            >
              SPSC (Một Producer / Một Consumer)
            </GlossaryTerm>{' '}
            loại bỏ nhu cầu tắt ngắt nhờ tách quyền sở hữu hàng đợi qua hai bộ đếm độc lập:
          </>
        }
      />

      <ul>
        <li>
          <BilingualText
            en="Producer (e.g., `USART2_IRQHandler` or Core 0 TX task) is the ONLY context allowed to write `write_idx` and write `storage[w & mask]`. It may read `read_idx`."
            vi="Producer (ví dụ `USART2_IRQHandler` hoặc task trên Core 0) là ngữ cảnh DUY NHẤT được phép ghi `write_idx` và ghi `storage[w & mask]`. Nó chỉ đọc `read_idx`."
          />
        </li>
        <li>
          <BilingualText
            en="Consumer (e.g., `main()` loop or Core 1 parser task) is the ONLY context allowed to write `read_idx` and read `storage[r & mask]`. It may read `write_idx`."
            vi="Consumer (ví dụ vòng lặp `main()` hoặc task giải mã trên Core 1) là ngữ cảnh DUY NHẤT được phép ghi `read_idx` và đọc `storage[r & mask]`. Nó chỉ đọc `write_idx`."
          />
        </li>
        <li>
          <BilingualText
            en="Capacity `cap` MUST be a power of two with `2 <= cap <= 2^31` (e.g., `64`, `256`, `1024`), so `(uint32_t)(w - r)` spans `[0, cap]` without ever overflowing half the 32-bit range and `cap` uses ALL `cap` slots (no wasted sentinel slot!)."
            vi="Sức chứa `cap` BẮT BUỘC phải là lũy thừa của 2 với `2 <= cap <= 2^31` (ví dụ `64`, `256`, `1024`), nhờ đó `(uint32_t)(w - r)` nằm trọn trong `[0, cap]` mà không vượt nửa dải 32-bit và sử dụng hết 100% cả `cap` ô nhớ (không cần bỏ phí 1 ô trống làm dấu!)."
          />
        </li>
      </ul>

      <Figure
        number="5.1"
        titleEn="Circular Memory Layout with Free-Running write_idx & read_idx (cap = 8)"
        titleVi="Bố Cục Bộ Nhớ Vòng Với write_idx & read_idx Chạy Tự Do (cap = 8)"
        captionEn="Free-running unsigned indices keep climbing across 0..2^32-1 while bitwise masking (idx & 7) folds them cleanly around storage[0..7]. Because indices never reset back to 0..7, used = (uint32_t)(w - r) distinguishes EMPTY (0) from FULL (8) with all 8 slots usable."
        captionVi="Hai chỉ số không dấu chạy tự do tiếp tục tăng qua 0..2^32-1 trong khi phép mặt nạ bit (idx & 7) gập chúng tuần hoàn trên mảng storage[0..7]. Vì chỉ số không bị reset về 0..7, biểu thức used = (uint32_t)(w - r) phân biệt rành mạch RỖNG (0) với ĐẦY (8) mà vẫn dùng trọn cả 8 ô."
        altEn="Diagram comparing linear memory slots 0 through 7 mapped circularly with write index at 258 (slot 2) and read index at 254 (slot 6), leaving 4 queued bytes at slots 6, 7, 0, and 1."
        altVi="Sơ đồ minh họa 8 ô bộ nhớ từ 0 đến 7 nối vòng với write_idx ở 258 (ô 2) và read_idx ở 254 (ô 6), chứa 4 byte đang chờ đọc tại các ô 6, 7, 0, và 1."
        notToScale
        legend={[
          { colorVar: 'var(--wire-signal)', en: 'Producer write cursor (`write_idx & mask`)', vi: 'Con trỏ ghi của Producer (`write_idx & mask`)' },
          { colorVar: 'var(--wire-clock)', en: 'Consumer read cursor (`read_idx & mask`)', vi: 'Con trỏ đọc của Consumer (`read_idx & mask`)' },
          { colorVar: 'var(--wire-power)', dashed: true, en: 'Wrap boundary across slot[7] -> slot[0]', vi: 'Ranh giới quay vòng từ slot[7] -> slot[0]' },
        ]}
        source={<SourceTag docId="C11-625" title="ISO/IEC 9899:2011 C11 Standard" section="§6.2.5/9 Unsigned modulo 2^N" status="Cited" url="https://www.open-std.org/jtc1/sc22/wg14/" />}
      >
        <svg viewBox="0 0 680 230" width="100%" role="img" aria-label="Ring buffer slots 0 to 7 showing wraparound">
          <rect x="20" y="18" width="640" height="44" rx="6" fill="none" stroke="var(--border-subtle)" strokeWidth="1.5" />
          <text x="34" y="44" fill="var(--text-primary)" fontSize="13" fontFamily="var(--font-mono)">
            Example after 256-wrap: read_idx = 254 (slot 6) | write_idx = 258 (slot 2) | used = 258 - 254 = 4 slots
          </text>

          {[0, 1, 2, 3, 4, 5, 6, 7].map((slot) => {
            const x = 35 + slot * 76;
            const queued = slot === 6 || slot === 7 || slot === 0 || slot === 1;
            const isW = slot === 2;
            const isR = slot === 6;
            return (
              <g key={slot}>
                <rect
                  x={x}
                  y="95"
                  width="68"
                  height="64"
                  rx="6"
                  fill={queued ? 'rgba(56, 189, 248, 0.18)' : 'none'}
                  stroke={isW ? 'var(--wire-signal)' : isR ? 'var(--wire-clock)' : 'var(--text-muted)'}
                  strokeWidth={isW || isR ? '2.5' : '1.4'}
                />
                <text x={x + 34} y="116" textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontFamily="var(--font-mono)">
                  slot[{slot}]
                </text>
                <text x={x + 34} y="142" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">
                  {queued ? 'BYTE' : 'free'}
                </text>
              </g>
            );
          })}

          {/* Wrap path slot 7 back to slot 0 */}
          <path
            d="M 601 163 C 601 205, 69 205, 69 163"
            fill="none"
            stroke="var(--wire-power)"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <polygon points="69,161 64,171 74,171" fill="var(--wire-power)" />
          <text x="340" y="213" textAnchor="middle" fill="var(--wire-power)" fontSize="12" fontFamily="var(--font-mono)">
            Circular wrap: (255 &amp; 7) = 7  -&gt;  (256 &amp; 7) = 0  (no gap!)
          </text>

          {/* Write & Read markers */}
          <line x1="221" y1="68" x2="221" y2="91" stroke="var(--wire-signal)" strokeWidth="2.5" />
          <polygon points="221,94 216,85 226,85" fill="var(--wire-signal)" />
          <text x="221" y="80" dx="8" fill="var(--wire-signal)" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
            W (258&amp;7=2)
          </text>

          <line x1="525" y1="68" x2="525" y2="91" stroke="var(--wire-clock)" strokeWidth="2.5" />
          <polygon points="525,94 520,85 530,85" fill="var(--wire-clock)" />
          <text x="525" y="80" dx="8" fill="var(--wire-clock)" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
            R (254&amp;7=6)
          </text>
        </svg>
      </Figure>

      <PredictBox
        id="L05-core-pred-1"
        promptEn="Checkpoint 1: If you used `write_idx = (write_idx + 1u) & mask` (wrapping `write_idx` itself back to `0..7` instead of keeping it free-running `0..2^32-1`), when `write_idx == read_idx` inside an 8-slot array, how can `rb_is_empty()` tell the difference between 0 bytes stored and 8 bytes stored?"
        promptVi="Điểm Kiểm Tra 1: Nếu bạn gán `write_idx = (write_idx + 1u) & mask` (ép chính `write_idx` quay về `0..7` thay vì để nó chạy tự do `0..2^32-1`), khi `write_idx == read_idx` trên mảng 8 ô thì hàm `rb_is_empty()` phân biệt trạng thái chứa 0 byte và chứa 8 byte bằng cách nào?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'It CANNOT without either wasting 1 slot (`usable = cap - 1`) or adding an extra shared state variable.',
            vi: 'KHÔNG THỂ phân biệt được nếu không bỏ phí 1 ô (`usable = cap - 1`) hoặc thêm biến trạng thái dùng chung.',
          },
          {
            id: 'b',
            en: '`write_idx > read_idx` tells them apart automatically.',
            vi: 'So sánh `write_idx > read_idx` sẽ tự động phân biệt được.',
          },
        ]}
        revealEn="Correct: Folding `write_idx` back into `0..7` makes FULL look identical to EMPTY (`write_idx == read_idx`). Keeping both indices free-running across `0..UINT32_MAX` solves it cleanly: `used = (uint32_t)(w - r)` equals `0` ONLY when empty and `cap` ONLY when full, unlocking all 100% of `cap` slots with zero extra flags."
        revealVi="Chính xác: Ép `write_idx` quay về `0..7` khiến lúc ĐẦY trùng hệt lúc RỖNG (`write_idx == read_idx`). Giữ cả hai chỉ số chạy tự do trên `0..UINT32_MAX` giải quyết triệt để: `used = (uint32_t)(w - r)` chỉ bằng `0` khi rỗng và bằng `cap` khi đầy, tận dụng trọn 100% số ô nhớ."
      />

      <h3>
        <BilingualText
          en="Layer 2: Visual Model — Why Shared volatile count Fails & How Release/Acquire Fixes Memory Order"
          vi="Tầng 2: Mô Hình Trực Quan — Vì Sao Biến Chung volatile count Hỏng & Cách Release/Acquire Bảo Đảm Thứ Tự Bộ Nhớ"
          inline
        />
      </h3>

      <Figure
        number="5.2"
        titleEn="Lost Update Race on Shared volatile size_t count (main() vs UART RX ISR)"
        titleVi="Tranh Chấp Mất Cập Nhật Trên Biến Chung volatile size_t count (main() vs Ngắt UART RX)"
        captionEn="Even with `volatile`, `count--` executes as three separate Thumb-2 instructions (`LDR -> SUB -> STR`). Preemption by `USART2_IRQHandler` between `LDR` and `STR` causes `main()` to write back stale `0`, erasing the ISR's increment."
        captionVi="Ngay cả khi khai báo `volatile`, `count--` vẫn tách thành ba lệnh Thumb-2 riêng lẻ (`LDR -> SUB -> STR`). Ngắt `USART2_IRQHandler` chen ngang giữa `LDR` và `STR` làm `main()` ghi đè giá trị cũ `0`, xóa mất lần tăng của ISR."
        altEn="Timeline diagram along horizontal time axis t in microseconds showing main() loading count=1, USART2_IRQ preempting to write count=2, and main() resuming to overwrite RAM count with 0."
        altVi="Biểu đồ trục thời gian t (micro-giây) minh họa main() đọc count=1, ngắt USART2_IRQ chen vào ghi count=2, sau đó main() chạy tiếp và ghi đè count=0 xuống RAM."
        notToScale
        legend={[
          { colorVar: 'var(--wire-clock)', en: '`main()` consumer execution timeline', vi: 'Luồng thực thi consumer trong `main()`' },
          { colorVar: 'var(--wire-signal)', en: '`USART2_IRQHandler` preemption window', vi: 'Cửa sổ ngắt `USART2_IRQHandler` chen ngang' },
          { colorVar: 'var(--wire-fault)', en: 'Stale `STR` overwrites ISR increment -> lost update', vi: 'Lệnh `STR` cũ ghi đè phần tăng của ISR -> mất dữ liệu' },
        ]}
        source={<SourceTag docId="ARM-PM0214" title="Arm Cortex-M4 Programming Manual" section="§3.3 Load/Store & Exception Entry" status="Cited" url="https://developer.arm.com/" />}
      >
        <svg viewBox="0 0 680 230" width="100%" role="img" aria-label="Lost update race timeline between main and ISR">
          <line x1="40" y1="195" x2="645" y2="195" stroke="var(--text-muted)" strokeWidth="1.5" />
          <polygon points="650,195 640,190 640,200" fill="var(--text-muted)" />
          <text x="645" y="214" textAnchor="end" fill="var(--text-muted)" fontSize="12" fontFamily="var(--font-mono)">
            Time t (us)
          </text>

          {/* main lane */}
          <text x="36" y="55" fill="var(--wire-clock)" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">main()</text>
          <rect x="95" y="34" width="145" height="36" rx="5" fill="rgba(56, 189, 248, 0.14)" stroke="var(--wire-clock)" strokeWidth="1.8" />
          <text x="167" y="56" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontFamily="var(--font-mono)">LDR R0,[count]=1; SUB</text>

          <rect x="465" y="34" width="170" height="36" rx="5" fill="rgba(244, 63, 94, 0.18)" stroke="var(--wire-fault)" strokeWidth="2" />
          <text x="550" y="56" textAnchor="middle" fill="var(--wire-fault)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-mono)">STR R0=0 -&gt; OVERWRITES!</text>

          {/* ISR lane */}
          <text x="36" y="132" fill="var(--wire-signal)" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">ISR</text>
          <rect x="255" y="110" width="195" height="40" rx="5" fill="rgba(16, 185, 129, 0.14)" stroke="var(--wire-signal)" strokeWidth="2" />
          <text x="352" y="134" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontFamily="var(--font-mono)">LDR 1 -&gt; ADD -&gt; STR count=2</text>

          {/* Preempt arrows */}
          <path d="M 240 52 L 255 122" stroke="var(--wire-signal)" strokeWidth="1.8" strokeDasharray="4 3" />
          <path d="M 450 122 L 465 52" stroke="var(--wire-fault)" strokeWidth="1.8" strokeDasharray="4 3" />

          {/* RAM count state */}
          <text x="167" y="182" textAnchor="middle" fill="var(--text-muted)" fontSize="11" fontFamily="var(--font-mono)">RAM count = 1</text>
          <text x="352" y="182" textAnchor="middle" fill="var(--wire-signal)" fontSize="11" fontFamily="var(--font-mono)">RAM count = 2</text>
          <text x="550" y="182" textAnchor="middle" fill="var(--wire-fault)" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)">RAM count = 0 (WRONG!)</text>
        </svg>
      </Figure>

      <Figure
        number="5.3"
        titleEn="C11 SPSC Memory-Ordering Contract (Happens-Before Edge Across Cores or Compiler)"
        titleVi="Giao Ước Thứ Tự Bộ Nhớ SPSC C11 (Quan Hệ Happens-Before Xuyên Nhân & Trình Biên Dịch)"
        captionEn="Writing the payload into `storage[w & mask]` MUST happen before publishing `write_idx` with `memory_order_release`, and reading `write_idx` with `memory_order_acquire` MUST happen before reading `storage[r & mask]`."
        captionVi="Thao tác ghi dữ liệu vào `storage[w & mask]` PHẢI hoàn tất trước khi công bố `write_idx` với `memory_order_release`, và consumer PHẢI đọc `write_idx` bằng `memory_order_acquire` trước khi đọc `storage[r & mask]`."
        altEn="Two-lane sequence diagram showing Producer writing payload then release-storing write_idx, synchronizing with Consumer acquire-loading write_idx before reading payload and release-storing read_idx."
        altVi="Biểu đồ hai luồng trình tự: Producer ghi payload rồi release-store write_idx, đồng bộ với Consumer acquire-load write_idx trước khi đọc payload và release-store read_idx."
        notToScale
        legend={[
          { colorVar: 'var(--wire-signal)', en: 'Producer (`rb_push`) ordered operations', vi: 'Các bước có thứ tự của Producer (`rb_push`)' },
          { colorVar: 'var(--wire-clock)', en: 'Consumer (`rb_pop`) ordered operations', vi: 'Các bước có thứ tự của Consumer (`rb_pop`)' },
          { colorVar: 'var(--wire-power)', dashed: true, en: 'C11 `synchronizes-with` release/acquire edge (`DMB` / `MEMW`)', vi: 'Cạnh đồng bộ `synchronizes-with` release/acquire (`DMB` / `MEMW`)' },
        ]}
        source={<SourceTag docId="C11-5124" title="ISO/IEC 9899:2011 C11 Standard" section="§5.1.2.4 & §7.17 Atomics" status="Cited" url="https://www.open-std.org/jtc1/sc22/wg14/" />}
      >
        <svg viewBox="0 0 680 220" width="100%" role="img" aria-label="C11 Release-Acquire SPSC ordering diagram">
          {/* Producer */}
          <text x="145" y="28" textAnchor="middle" fill="var(--wire-signal)" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">
            PRODUCER (ISR / Core 0)
          </text>
          <rect x="35" y="42" width="220" height="40" rx="6" fill="rgba(16, 185, 129, 0.12)" stroke="var(--wire-signal)" strokeWidth="1.8" />
          <text x="145" y="66" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-mono)">
            1. storage[w &amp; mask] = byte;
          </text>

          <line x1="145" y1="82" x2="145" y2="108" stroke="var(--wire-signal)" strokeWidth="2" />
          <polygon points="145,112 140,103 150,103" fill="var(--wire-signal)" />

          <rect x="20" y="114" width="250" height="46" rx="6" fill="rgba(16, 185, 129, 0.2)" stroke="var(--wire-signal)" strokeWidth="2.2" />
          <text x="145" y="135" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-mono)">
            2. atomic_store_explicit(
          </text>
          <text x="145" y="151" textAnchor="middle" fill="var(--wire-signal)" fontSize="11.5" fontFamily="var(--font-mono)">
            &amp;write_idx, w+1, RELEASE)
          </text>

          {/* Sync edge */}
          <path d="M 272 137 L 406 62" stroke="var(--wire-power)" strokeWidth="2.2" strokeDasharray="6 4" />
          <polygon points="409,60 398,61 403,69" fill="var(--wire-power)" />
          <text x="338" y="90" textAnchor="middle" fill="var(--wire-power)" fontSize="11" fontWeight="700" fontFamily="var(--font-mono)">
            synchronizes-with
          </text>

          {/* Consumer */}
          <text x="535" y="28" textAnchor="middle" fill="var(--wire-clock)" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">
            CONSUMER (main / Core 1)
          </text>
          <rect x="410" y="42" width="250" height="46" rx="6" fill="rgba(56, 189, 248, 0.2)" stroke="var(--wire-clock)" strokeWidth="2.2" />
          <text x="535" y="62" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-mono)">
            3. w = atomic_load_explicit(
          </text>
          <text x="535" y="78" textAnchor="middle" fill="var(--wire-clock)" fontSize="11.5" fontFamily="var(--font-mono)">
            &amp;write_idx, ACQUIRE)
          </text>

          <line x1="535" y1="88" x2="535" y2="112" stroke="var(--wire-clock)" strokeWidth="2" />
          <polygon points="535,115 530,106 540,106" fill="var(--wire-clock)" />

          <rect x="425" y="116" width="220" height="36" rx="6" fill="rgba(56, 189, 248, 0.12)" stroke="var(--wire-clock)" strokeWidth="1.8" />
          <text x="535" y="138" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontFamily="var(--font-mono)">
            4. *out = storage[r &amp; mask];
          </text>

          <line x1="535" y1="152" x2="535" y2="170" stroke="var(--wire-clock)" strokeWidth="2" />
          <rect x="410" y="172" width="250" height="36" rx="6" fill="rgba(56, 189, 248, 0.15)" stroke="var(--wire-clock)" strokeWidth="1.8" />
          <text x="535" y="194" textAnchor="middle" fill="var(--text-primary)" fontSize="11.5" fontFamily="var(--font-mono)">
            5. store(&amp;read_idx, r+1, RELEASE)
          </text>
        </svg>
      </Figure>

      <h3>
        <BilingualText
          en="Layer 3: Exact Equations, Single-Core vs SMP Trade-Offs & Design Limits"
          vi="Tầng 3: Công Thức Chính Xác, So Sánh Đơn Nhân vs SMP & Giới Hạn Thiết Kế"
          inline
        />
      </h3>
      <BilingualText
        en="Why keep C11 `<stdatomic.h>` even when targeting single-core STM32? First, `memory_order_relaxed` on your own index (`w = atomic_load_explicit(&rb->write_idx, memory_order_relaxed)`) costs ZERO extra barrier instructions because the producer never races with itself on `write_idx`. Second, `memory_order_release` when publishing `write_idx` / `read_idx` stops compiler `-O2` instruction reordering on single-core Cortex-M4 AND emits the hardware `MEMW`/`DMB` fence needed on dual-core ESP32-S3 SMP with the exact same portable C11 source code."
        vi="Vì sao nên giữ chuẩn C11 `<stdatomic.h>` ngay cả khi chạy trên STM32 một nhân? Thứ nhất, đọc chỉ số của chính mình bằng `memory_order_relaxed` (`w = atomic_load_explicit(&rb->write_idx, memory_order_relaxed)`) KHÔNG tốn thêm bất kỳ lệnh rào cản nào vì producer không bao giờ tự tranh chấp với chính nó trên `write_idx`. Thứ hai, `memory_order_release` khi công bố `write_idx` / `read_idx` vừa ngăn trình biên dịch `-O2` đảo lệnh trên Cortex-M4 một nhân, vừa phát sinh lệnh rào cản phần cứng `MEMW`/`DMB` bắt buộc trên ESP32-S3 SMP hai nhân mà không phải sửa một dòng mã C11 nào."
      />

      <PredictBox
        id="L05-core-pred-2"
        promptEn="Checkpoint 2: When `cap = 16`, `write_idx = 20`, and `read_idx = 4`, can `rb_push(rb, 0xAA)` succeed?"
        promptVi="Điểm Kiểm Tra 2: Khi `cap = 16`, `write_idx = 20`, và `read_idx = 4`, lệnh `rb_push(rb, 0xAA)` có đẩy được không?"
        mode="choice"
        options={[
          {
            id: 'a',
            en: 'No — `(uint32_t)(20 - 4) == 16 == cap`, so the buffer is FULL and `rb_push` returns `false` without overwriting slot `4`.',
            vi: 'Không — `(uint32_t)(20 - 4) == 16 == cap`, nên bộ đệm đang ĐẦY và `rb_push` trả về `false` để không ghi đè ô `4`.',
          },
          {
            id: 'b',
            en: 'Yes — slot `20 & 15 = 4` overwrites the oldest unread byte automatically.',
            vi: 'Có — ô `20 & 15 = 4` tự động ghi đè lên byte cũ nhất chưa đọc.',
          },
        ]}
        revealEn="Correct: `rb_push` returns `false` (drop-newest / preserve unread stream). If a telemetry application specifically wants overwrite-oldest mode when full, that requires advancing `read_idx` — which breaks SPSC single-writer safety because two contexts would write `read_idx`! Therefore, true lock-free SPSC rejects on full."
        revealVi="Chính xác: `rb_push` trả về `false` (từ chối byte mới để giữ nguyên dữ liệu chưa đọc). Nếu ứng dụng muốn chế độ ghi đè byte cũ khi đầy thì phải tăng cả `read_idx` — việc này phá vỡ quy tắc SPSC vì lúc đó hai bên cùng ghi `read_idx`! Do đó, SPSC không khóa đúng chuẩn sẽ từ chối khi đầy."
      />
    </div>
  ),

  deepDive: {
    titleEn: 'Under the Hood: Armv7-M DMB, Xtensa LX7 MEMW, False Sharing & Next Modules',
    titleVi: 'Đi Sâu Hơn: Lệnh DMB trên Armv7-M, MEMW trên Xtensa LX7, False Sharing & Liên Kết Các Bài Sau',
    children: (
      <div>
        <BilingualText
          en="1) What compiles from `memory_order_release` / `acquire`? On Arm Cortex-M4 (`arm-none-eabi-gcc -mcpu=cortex-m4`), aligned 32-bit `atomic_load_explicit` and `atomic_store_explicit` lower to `LDR` + `DMB ISH` and `DMB ISH` + `STR` (Armv7-M Architecture Reference Manual §A3.7.3). On ESP32-S3 Xtensa LX7, GCC emits `MEMW` fences around shared DRAM accesses so Core 0 and Core 1 observe coherent order. (Note: internal SRAM DRAM must be used for ISRs on ESP32-S3 — never flash or uncached/PSRAM buffers under IRAM ISRs)."
          vi="1) `memory_order_release` / `acquire` biên dịch ra lệnh gì? Trên Arm Cortex-M4 (`arm-none-eabi-gcc -mcpu=cortex-m4`), thao tác 32-bit căn lề chuẩn được biên dịch thành `LDR` + `DMB ISH` và `DMB ISH` + `STR` (Armv7-M ARM §A3.7.3). Trên ESP32-S3 Xtensa LX7, GCC phát sinh rào cản `MEMW` quanh các truy cập DRAM dùng chung để Core 0 và Core 1 thấy thứ tự nhất quán."
        />
        <BilingualText
          en="2) What about cache-line false sharing (`alignas(64)`)? On desktop x86_64 or multi-core Cortex-A CPUs with L1 data caches, placing `write_idx` and `read_idx` in the same 64-byte cache line causes cache-line ping-ponging. On Cortex-M4 (zero D-cache) and ESP32-S3 (`DRAM` internal SRAM), keeping `rb_spsc_t` compact (16 bytes) avoids wasting scarce microcontroller SRAM while preserving strict atomic correctness."
          vi="2) Còn hiện tượng false sharing trên đường cache (`alignas(64)`) thì sao? Trên CPU desktop x86_64 hoặc Cortex-A có L1 D-cache, đặt `write_idx` và `read_idx` chung dòng cache 64 byte sẽ làm bật qua lại dòng cache. Trên Cortex-M4 (không có D-cache) và SRAM nội ESP32-S3, giữ struct `rb_spsc_t` gọn nhẹ (16 byte) tiết kiệm RAM vi điều khiển mà vẫn đúng chuẩn atomic."
        />
        <BilingualText
          en="3) Where you will reuse this exact design: Gate G1 tests this ring buffer inside your live UART CLI parser; L08 upgrades the producer from per-byte ISR pushes to DMA half-transfer / idle-line block advances (`rb_commit_write(n)`); L14 applies the exact same SPSC pattern to frame-based telemetry queues."
          vi="3) Nơi tái sử dụng thiết kế này: Cổng G1 tích hợp trực tiếp ring buffer này vào bộ phân tích lệnh UART CLI; L08 nâng cấp producer từ ngắt từng byte sang cập nhật theo khối từ DMA half-transfer / idle-line; L14 áp dụng cùng mô hình SPSC cho hàng đợi gói tin telemetry."
        />
      </div>
    ),
  },

  figures: [],

  keyTerms: [
    {
      term: 'Ring Buffer (Circular Buffer)',
      en: 'Fixed-capacity FIFO byte/element array where write and read cursors wrap seamlessly from slot `cap - 1` back to slot `0`.',
      vi: 'Mảng FIFO kích thước cố định nơi con trỏ ghi và con trỏ đọc quay vòng liền mạch từ ô `cap - 1` trở về ô `0`.',
    },
    {
      term: 'SPSC (Single-Producer / Single-Consumer)',
      en: 'Concurrency model with strictly one writer context calling push and strictly one reader context calling pop.',
      vi: 'Mô hình đồng thời chỉ có duy nhất một ngữ cảnh ghi (push) và duy nhất một ngữ cảnh đọc (pop).',
    },
    {
      term: 'Lock-Free',
      en: 'Property ensuring progress without mutexes or disabled interrupts; requires single-writer index ownership and atomic release/acquire ordering.',
      vi: 'Tính chất bảo đảm tiến triển mà không dùng mutex hay tắt ngắt; dựa vào quyền sở hữu một bên ghi trên mỗi chỉ số và thứ tự atomic release/acquire.',
    },
    {
      term: 'Free-Running Unsigned Index',
      en: 'Monotonically incrementing `uint32_t` counter (`0..2^32-1`) masked only during array lookup (`idx & mask`), unlocking all `cap` slots.',
      vi: 'Bộ đếm `uint32_t` tăng liên tục (`0..2^32-1`) chỉ áp mặt nạ lúc truy cập mảng (`idx & mask`), giúp dùng trọn cả `cap` ô nhớ.',
    },
    {
      term: 'Read-Modify-Write (RMW) Race',
      en: 'Lost-update bug when an ISR preempts between `LDR` and `STR` of a non-atomic compound operation like `count++` or `count--`.',
      vi: 'Lỗi mất cập nhật khi ngắt ISR chen vào giữa `LDR` và `STR` của thao tác ghép không nguyên tử như `count++` hay `count--`.',
    },
    {
      term: 'volatile Qualifier',
      en: 'C type qualifier preventing register caching/dead-store elimination; it does NOT make RMW atomic or emit SMP hardware barriers.',
      vi: 'Từ khóa C ngăn giữ biến trong thanh ghi hay tối ưu bỏ lệnh đọc/ghi; KHÔNG làm RMW nguyên tử và không tạo rào cản SMP.',
    },
    {
      term: 'memory_order_release',
      en: 'C11 atomic store ordering guaranteeing every prior memory write (the payload byte) completes before the index update becomes visible.',
      vi: 'Thứ tự ghi atomic C11 bảo đảm mọi lệnh ghi trước đó (byte dữ liệu) hoàn tất trước khi giá trị chỉ số mới lộ ra.',
    },
    {
      term: 'memory_order_acquire',
      en: 'C11 atomic load ordering guaranteeing no subsequent read (`storage[r & mask]`) starts until after the index check succeeds.',
      vi: 'Thứ tự đọc atomic C11 bảo đảm không lệnh đọc nào phía sau (`storage[r & mask]`) được chạy trước khi hoàn tất kiểm tra chỉ số.',
    },
    {
      term: 'memory_order_relaxed',
      en: 'C11 atomic operation with atomicity only and no cross-thread ordering barrier; safe when reading a counter ONLY you modify.',
      vi: 'Thao tác atomic C11 chỉ giữ tính nguyên tử không xé byte và không chèn rào cản; an toàn khi đọc lại chỉ số do CHÍNH mình sở hữu.',
    },
    {
      term: 'Bitwise Index Mask (`cap - 1u`)',
      en: 'For power-of-two `cap`, `(idx & (cap - 1u))` equals `idx % cap` in 1 CPU cycle with zero hardware divide.',
      vi: 'Với `cap` là lũy thừa của 2, `(idx & (cap - 1u))` tương đương `idx % cap` chỉ trong 1 chu kỳ CPU mà không cần phép chia.',
    },
    {
      term: 'Overrun Error (`ORE`)',
      en: 'UART peripheral hardware flag asserted when a new byte arrives before the firmware has read the previous receive register byte.',
      vi: 'Cờ lỗi phần cứng UART kích hoạt khi byte mới tới trước lúc firmware kịp đọc byte trước đó trong thanh ghi đệm nhận.',
    },
    {
      term: 'Happens-Before',
      en: 'Formal C11 memory-model relation established when a `release` store synchronizes-with an `acquire` load reading the stored value.',
      vi: 'Quan hệ thứ tự chuẩn trong mô hình bộ nhớ C11 hình thành khi một lệnh `release` store đồng bộ hóa với một lệnh `acquire` load đọc được giá trị đó.',
    },
  ],

  workedExamples: [
    {
      titleEn: 'Worked Example 1: Portable C11 Lock-Free SPSC Module (`ring_buffer.h` + `ring_buffer.c`)',
      titleVi: 'Ví Dụ 1: Module SPSC Không Khóa Chuẩn C11 Di Động (`ring_buffer.h` + `ring_buffer.c`)',
      intro: (
        <BilingualText
          en="Notice the strict discipline: zero `malloc()`, zero global state, power-of-two guard `cap >= 2u && (cap & (cap - 1u)) == 0u`, `cap <= (1u << 30)` so `uint32_t` wrap math stays unambiguous, and C11 `<stdatomic.h>` release/acquire edges."
          vi="Hãy chú ý tính kỷ luật chặt chẽ: không `malloc()`, không biến toàn cục, kiểm tra lũy thừa của 2 kèm `cap >= 2u`, giới hạn `cap <= (1u << 30)` để phép trừ `uint32_t` luôn tường minh, và dùng chuẩn C11 `<stdatomic.h>` release/acquire."
        />
      ),
      code: {
        titleEn: 'ring_buffer.h & ring_buffer.c (C11, Zero Dynamic Allocation)',
        titleVi: 'ring_buffer.h & ring_buffer.c (C11, Không Cấp Phát Động)',
        language: 'c',
        toolchain: 'clang -std=c11 / arm-none-eabi-gcc -std=c11',
        level: 'Portable Embedded C11',
        code: `// ===== ring_buffer.h =====
#ifndef RING_BUFFER_H
#define RING_BUFFER_H

#include <stdbool.h>
#include <stdatomic.h>
#include <stdint.h>

typedef struct {
  uint8_t *storage;
  uint32_t cap;
  uint32_t mask;
  atomic_uint_least32_t write_idx; // Written ONLY by sole producer
  atomic_uint_least32_t read_idx;  // Written ONLY by sole consumer
} rb_spsc_t;

bool     rb_init(rb_spsc_t *rb, uint8_t *backing_buf, uint32_t cap);
void     rb_reset(rb_spsc_t *rb);
uint32_t rb_capacity(const rb_spsc_t *rb);
uint32_t rb_used(const rb_spsc_t *rb);
uint32_t rb_free(const rb_spsc_t *rb);
bool     rb_is_empty(const rb_spsc_t *rb);
bool     rb_is_full(const rb_spsc_t *rb);
bool     rb_push(rb_spsc_t *rb, uint8_t byte);      // Producer-only
bool     rb_pop(rb_spsc_t *rb, uint8_t *out_byte);  // Consumer-only
bool     rb_peek(const rb_spsc_t *rb, uint8_t *out_byte);

#endif // RING_BUFFER_H

// ===== ring_buffer.c =====
#include "ring_buffer.h"
#include <stddef.h>

static bool is_valid_power_of_two_cap(uint32_t cap) {
  return (cap >= 2u) && (cap <= (1u << 30)) && ((cap & (cap - 1u)) == 0u);
}

bool rb_init(rb_spsc_t *rb, uint8_t *backing_buf, uint32_t cap) {
  if ((rb == NULL) || (backing_buf == NULL) || !is_valid_power_of_two_cap(cap)) {
    return false;
  }
  rb->storage = backing_buf;
  rb->cap = cap;
  rb->mask = cap - 1u;
  atomic_init(&rb->write_idx, 0u);
  atomic_init(&rb->read_idx, 0u);
  return true;
}

void rb_reset(rb_spsc_t *rb) {
  if (rb == NULL) {
    return;
  }
  // Call only while producer and consumer are quiescent (e.g. peripheral disabled)
  atomic_store_explicit(&rb->write_idx, 0u, memory_order_relaxed);
  atomic_store_explicit(&rb->read_idx, 0u, memory_order_release);
}

uint32_t rb_capacity(const rb_spsc_t *rb) {
  return (rb != NULL) ? rb->cap : 0u;
}

uint32_t rb_used(const rb_spsc_t *rb) {
  if (rb == NULL) {
    return 0u;
  }
  uint32_t w = atomic_load_explicit(&rb->write_idx, memory_order_acquire);
  uint32_t r = atomic_load_explicit(&rb->read_idx, memory_order_acquire);
  return (uint32_t)(w - r);
}

uint32_t rb_free(const rb_spsc_t *rb) {
  return (rb != NULL) ? (rb->cap - rb_used(rb)) : 0u;
}

bool rb_is_empty(const rb_spsc_t *rb) {
  return rb_used(rb) == 0u;
}

bool rb_is_full(const rb_spsc_t *rb) {
  return (rb != NULL) && (rb_used(rb) >= rb->cap);
}

bool rb_push(rb_spsc_t *rb, uint8_t byte) {
  if (rb == NULL) {
    return false;
  }
  uint32_t w = atomic_load_explicit(&rb->write_idx, memory_order_relaxed);
  uint32_t r = atomic_load_explicit(&rb->read_idx, memory_order_acquire);
  if ((uint32_t)(w - r) >= rb->cap) {
    return false; // Queue full: reject newest byte cleanly
  }
  rb->storage[w & rb->mask] = byte;
  atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release);
  return true;
}

bool rb_pop(rb_spsc_t *rb, uint8_t *out_byte) {
  if ((rb == NULL) || (out_byte == NULL)) {
    return false;
  }
  uint32_t r = atomic_load_explicit(&rb->read_idx, memory_order_relaxed);
  uint32_t w = atomic_load_explicit(&rb->write_idx, memory_order_acquire);
  if (w == r) {
    return false; // Queue empty
  }
  *out_byte = rb->storage[r & rb->mask];
  atomic_store_explicit(&rb->read_idx, r + 1u, memory_order_release);
  return true;
}

bool rb_peek(const rb_spsc_t *rb, uint8_t *out_byte) {
  if ((rb == NULL) || (out_byte == NULL)) {
    return false;
  }
  uint32_t r = atomic_load_explicit(&rb->read_idx, memory_order_relaxed);
  uint32_t w = atomic_load_explicit(&rb->write_idx, memory_order_acquire);
  if (w == r) {
    return false;
  }
  *out_byte = rb->storage[r & rb->mask];
  return true;
}`,
        annotations: [
          {
            line: 33,
            en: 'Guards against `NULL`, `cap = 0`, `cap = 1`, non-powers-of-two (like `6`), and capacities exceeding `2^30`.',
            vi: 'Chặn đứng `NULL`, `cap = 0`, `cap = 1`, số không phải lũy thừa của 2 (như `6`), và kích thước vượt quá `2^30`.',
          },
          {
            line: 82,
            en: 'Producer loads its own `write_idx` as `relaxed` (no self-race) and `read_idx` as `acquire` so slots freed by consumer are safe to reuse.',
            vi: 'Producer đọc `write_idx` của chính mình bằng `relaxed` (không tự tranh chấp) và đọc `read_idx` bằng `acquire` để tái sử dụng ô vừa được giải phóng.',
          },
          {
            line: 86,
            en: 'CRITICAL ORDER: payload store `rb->storage[w & rb->mask] = byte` strictly precedes `atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)`.',
            vi: 'THỨ TỰ TỐI QUAN TRỌNG: lệnh ghi dữ liệu `rb->storage[w & rb->mask] = byte` luôn đứng trước `atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)`.',
          },
        ],
      },
    },
    {
      titleEn: 'Worked Example 2: Host TDD Suite Testing Invalid Capacities, Overflow Rejection & UINT32_MAX Wraparound',
      titleVi: 'Ví Dụ 2: Bộ Test TDD Trên Host Kiểm Tra Sức Chứa Sai, Từ Chối Đầy & Quay Vòng UINT32_MAX',
      intro: (
        <BilingualText
          en="Built directly in the L04 Host TDD pattern: every invariant is checked assertively under `-fsanitize=address,undefined`, including seeding near `UINT32_MAX` to cover the 4-billion-byte rollover in microseconds."
          vi="Xây dựng theo đúng mẫu Host TDD từ L04: mọi bất biến được kiểm chứng bằng assert dưới `-fsanitize=address,undefined`, bao gồm khởi tạo gần `UINT32_MAX` để kiểm thử mốc tràn 4 tỷ byte chỉ trong vài micro-giây."
        />
      ),
      code: {
        titleEn: 'test_ring_buffer_tdd.c',
        titleVi: 'test_ring_buffer_tdd.c',
        language: 'c',
        toolchain: 'clang -std=c11 -fsanitize=address,undefined',
        level: 'Host Unit Test (L04 TDD)',
        code: `#include "ring_buffer.h"
#include <assert.h>
#include <stdint.h>
#include <stdio.h>

static void test_init_rejects_invalid_inputs(void) {
  uint8_t buf[8];
  rb_spsc_t rb;
  assert(!rb_init(NULL, buf, 8u));
  assert(!rb_init(&rb, NULL, 8u));
  assert(!rb_init(&rb, buf, 0u)); // Would trick naive (cap & (cap - 1)) == 0
  assert(!rb_init(&rb, buf, 1u)); // Rejected by cap >= 2u guard
  assert(!rb_init(&rb, buf, 6u)); // Non-power-of-two rejected
  assert(rb_init(&rb, buf, 8u));
  assert(rb_capacity(&rb) == 8u);
  assert(rb_is_empty(&rb));
}

static void test_full_rejection_preserves_oldest(void) {
  uint8_t buf[4];
  rb_spsc_t rb;
  assert(rb_init(&rb, buf, 4u));

  for (uint8_t i = 0u; i < 4u; i++) {
    assert(rb_push(&rb, (uint8_t)(0x10u + i)));
  }
  assert(rb_is_full(&rb));
  assert(rb_free(&rb) == 0u);
  assert(!rb_push(&rb, 0xFFu)); // Must reject 5th byte cleanly

  uint8_t out = 0u;
  for (uint8_t i = 0u; i < 4u; i++) {
    assert(rb_pop(&rb, &out));
    assert(out == (uint8_t)(0x10u + i)); // Oldest bytes 0x10..0x13 intact
  }
  assert(rb_is_empty(&rb));
  assert(!rb_pop(&rb, &out));
}

static void test_uint32_wraparound_boundary(void) {
  uint8_t buf[8];
  rb_spsc_t rb;
  assert(rb_init(&rb, buf, 8u));

  // White-box seed 2 steps before UINT32_MAX
  atomic_init(&rb.write_idx, UINT32_MAX - 2u);
  atomic_init(&rb.read_idx, UINT32_MAX - 2u);
  assert(rb_is_empty(&rb));

  // Push 7 bytes crossing UINT32_MAX -> 0 -> 4
  for (uint8_t i = 0u; i < 7u; i++) {
    assert(rb_push(&rb, (uint8_t)(0xA0u + i)));
  }
  assert(rb_used(&rb) == 7u);
  assert(atomic_load_explicit(&rb.write_idx, memory_order_relaxed) == 4u);

  uint8_t out = 0u;
  for (uint8_t i = 0u; i < 7u; i++) {
    assert(rb_peek(&rb, &out));
    assert(out == (uint8_t)(0xA0u + i));
    assert(rb_pop(&rb, &out));
    assert(out == (uint8_t)(0xA0u + i));
  }
  assert(rb_is_empty(&rb));
  assert(atomic_load_explicit(&rb.read_idx, memory_order_relaxed) == 4u);
}

int main(void) {
  test_init_rejects_invalid_inputs();
  test_full_rejection_preserves_oldest();
  test_uint32_wraparound_boundary();
  puts("ALL L05 SPSC RING BUFFER TDD TESTS PASSED");
  return 0;
}`,
        annotations: [
          {
            line: 11,
            en: 'Verifies both `cap = 0` and `cap = 1` fail initialization rather than corrupting bitmasks.',
            vi: 'Kiểm chứng cả `cap = 0` và `cap = 1` đều bị từ chối khi khởi tạo thay vì làm hỏng mặt nạ bit.',
          },
          {
            line: 43,
            en: 'Seeds `UINT32_MAX - 2u` so pushing 7 bytes forces `write_idx` across `0xFFFFFFFF -> 0x00000000` cleanly to `4u`.',
            vi: 'Gán trước mốc `UINT32_MAX - 2u` để đẩy 7 byte ép `write_idx` vượt mốc `0xFFFFFFFF -> 0x00000000` sang `4u`.',
          },
        ],
      },
    },
  ],

  commonMistakes: [
    {
      mistakeEn: 'Using a shared `volatile size_t count` incremented in ISR and decremented in `main()`.',
      mistakeVi: 'Dùng chung biến `volatile size_t count` vừa tăng trong ISR vừa giảm trong `main()`.',
      fixEn: 'Remove shared counters entirely; derive occupancy on demand via `(uint32_t)(write_idx - read_idx)` using single-writer atomic indices.',
      fixVi: 'Xóa bỏ hoàn toàn biến đếm dùng chung; tính số byte đang chứa tức thời qua `(uint32_t)(write_idx - read_idx)` từ hai chỉ số atomic một-bên-ghi.',
    },
    {
      mistakeEn: 'Publishing `write_idx` BEFORE storing the payload into `storage[w & mask]` (or omitting `release`/`acquire`).',
      mistakeVi: 'Cập nhật `write_idx` TRƯỚC khi ghi byte vào `storage[w & mask]` (hoặc bỏ qua `release`/`acquire`).',
      fixEn: 'Write `storage[w & mask]` first, then execute `atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)`; pair with `memory_order_acquire` on the consumer.',
      fixVi: 'Ghi `storage[w & mask]` trước, sau đó mới gọi `atomic_store_explicit(&rb->write_idx, w + 1u, memory_order_release)`; phía consumer phải đọc `write_idx` với `memory_order_acquire`.',
    },
    {
      mistakeEn: 'Checking power-of-two with `(cap & (cap - 1u)) == 0u` alone and letting `cap = 0` or `cap = 1` pass.',
      mistakeVi: 'Kiểm tra lũy thừa của 2 chỉ bằng `(cap & (cap - 1u)) == 0u` làm lọt `cap = 0` hoặc `cap = 1`.',
      fixEn: 'Always write `(cap >= 2u) && (cap <= (1u << 30)) && ((cap & (cap - 1u)) == 0u)` in `rb_init()`.',
      fixVi: 'Luôn kiểm tra đủ `(cap >= 2u) && (cap <= (1u << 30)) && ((cap & (cap - 1u)) == 0u)` trong `rb_init()`.',
    },
    {
      mistakeEn: 'Calling `rb_push()` on the SAME SPSC buffer from two different ISRs or two RTOS producer tasks.',
      mistakeVi: 'Gọi `rb_push()` lên CÙNG một bộ đệm SPSC từ hai ngắt khác nhau hoặc hai task RTOS khác nhau.',
      fixEn: 'Give each UART/peripheral its own dedicated SPSC `rb_spsc_t`, or switch to an RTOS queue / MPSC critical section when multiple writers exist.',
      fixVi: 'Cấp cho mỗi cổng UART/ngoại vi một `rb_spsc_t` riêng biệt, hoặc chuyển sang hàng đợi RTOS / vùng găng MPSC nếu bắt buộc nhiều bên ghi chung.',
    },
    {
      mistakeEn: 'Comparing `write_idx > read_idx` instead of `(uint32_t)(write_idx - read_idx)` — breaks after 4 GiB wraps `write_idx` below `read_idx`.',
      mistakeVi: 'So sánh `write_idx > read_idx` thay vì `(uint32_t)(write_idx - read_idx)` — hỏng khi quay vòng 4 GiB làm `write_idx` nhỏ hơn `read_idx`.',
      fixEn: 'Always test empty with `w == r` and compute occupancy with unsigned difference `(uint32_t)(w - r)`.',
      fixVi: 'Luôn kiểm tra rỗng bằng `w == r` và tính số lượng bằng hiệu không dấu `(uint32_t)(w - r)`.',
    },
  ],

  recapBullets: [
    {
      en: '`volatile` does NOT make `count++` / `count--` atomic or safe across an ISR or SMP cores; single-writer ownership eliminates the RMW race.',
      vi: '`volatile` KHÔNG làm `count++` / `count--` trở thành nguyên tử hay an toàn qua ngắt/đa nhân SMP; quyền sở hữu một-bên-ghi xóa bỏ hoàn toàn tranh chấp RMW.',
    },
    {
      en: 'Keep `write_idx` and `read_idx` free-running `uint32_t` values (`0..2^32-1`) and apply `idx & (cap - 1u)` ONLY when indexing `storage[]` — unlocking 100% of slots.',
      vi: 'Giữ `write_idx` và `read_idx` chạy tự do ở kiểu `uint32_t` (`0..2^32-1`) và chỉ áp `idx & (cap - 1u)` khi truy cập `storage[]` — tận dụng 100% ô nhớ.',
    },
    {
      en: 'Validate `(cap >= 2u) && (cap <= (1u << 30)) && ((cap & (cap - 1u)) == 0u)` in `rb_init()`, rejecting `0`, `1`, and non-powers-of-two cleanly.',
      vi: 'Kiểm tra `(cap >= 2u) && (cap <= (1u << 30)) && ((cap & (cap - 1u)) == 0u)` trong `rb_init()` để chặn sạch `0`, `1`, và số không phải lũy thừa của 2.',
    },
    {
      en: 'Always write/read `storage[]` BEFORE release-publishing `write_idx` or `read_idx`, and acquire-load the peer index first — guaranteeing correctness on both Cortex-M4 and dual-core ESP32-S3.',
      vi: 'Luôn ghi/đọc `storage[]` TRƯỚC khi release-store `write_idx` hoặc `read_idx`, và acquire-load chỉ số của đối tác trước tiên — bảo đảm đúng cả trên Cortex-M4 lẫn ESP32-S3 hai nhân.',
    },
    {
      en: 'Verify `UINT32_MAX -> 0` wraparound in microseconds via L04 Host TDD (`ASan`/`UBSan`) plus two-thread `ThreadSanitizer` stress tests.',
      vi: 'Kiểm chứng quay vòng `UINT32_MAX -> 0` chỉ trong vài micro-giây bằng Host TDD của L04 (`ASan`/`UBSan`) kèm stress test hai luồng với `ThreadSanitizer`.',
    },
  ],

  cheatSheet: (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>
              Operation / Thao Tác
            </th>
            <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>
              Exact Expression / Biểu Thức Chuẩn
            </th>
            <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>
              Memory Order / Thứ Tự Atomic
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>Capacity Guard / Kiểm Tra Sức Chứa</td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}>
              (cap &gt;= 2u) &amp;&amp; ((cap &amp; (cap - 1u)) == 0u)
            </td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>Init check</td>
          </tr>
          <tr>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>Slot Mapping / Ánh Xạ Ô Nhớ</td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}>
              storage[idx &amp; mask]
            </td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>1-cycle AND</td>
          </tr>
          <tr>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>Occupancy / Số Byte Đang Chứa</td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}>
              (uint32_t)(w - r)
            </td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>0 = empty, cap = full</td>
          </tr>
          <tr>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>Push Publish / Công Bố Đẩy Byte</td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)', fontFamily: 'var(--font-mono)' }}>
              storage[w &amp; mask] = b; store(&amp;write_idx, w + 1u)
            </td>
            <td style={{ padding: '8px', borderBottom: '1px solid var(--border-subtle)' }}>memory_order_release</td>
          </tr>
          <tr>
            <td style={{ padding: '8px' }}>Pop Consume / Lấy Byte &amp; Giải Phóng</td>
            <td style={{ padding: '8px', fontFamily: 'var(--font-mono)' }}>
              load(&amp;write_idx); *out = storage[r &amp; mask]; store(&amp;read_idx, r + 1u)
            </td>
            <td style={{ padding: '8px' }}>acquire on w, release on r</td>
          </tr>
        </tbody>
      </table>
    </div>
  ),

  sources: [
    {
      docId: 'C11-STD',
      title: 'ISO/IEC 9899:2011 C Standard (WG14) — Unsigned Modulo Arithmetic (§6.2.5/9), Volatile (§6.7.3), Atomics (§5.1.2.4, §7.17)',
      section: '§5.1.2.4, §6.2.5/9, §6.7.3, §7.17',
      status: 'Cited',
      url: 'https://www.open-std.org/jtc1/sc22/wg14/',
    },
    {
      docId: 'ARM-PM0214',
      title: 'Arm Cortex-M4 Devices Generic User Guide / ST PM0214 — Load/Store & DMB Memory Barrier',
      section: 'Memory Access Ordering & DMB',
      status: 'Cited',
      url: 'https://developer.arm.com/',
    },
    {
      docId: 'ST-RM0390',
      title: 'STMicroelectronics RM0390 — STM32F446xx Reference Manual (USART RXNE & Overrun Error ORE)',
      section: 'USART Status Register (USART_SR)',
      status: 'Cited',
      url: 'https://www.st.com/',
    },
    {
      docId: 'ESP-IDF-RB',
      title: 'Espressif ESP-IDF Documentation — FreeRTOS Ring Buffers & SMP Atomic Memory Consistency (ESP32-S3)',
      section: 'Ring Buffer API & IRAM Interrupt Placement',
      status: 'Verify',
      url: 'https://docs.espressif.com/',
    },
    {
      docId: 'CLANG-SAN',
      title: 'LLVM / Clang Documentation — AddressSanitizer, UndefinedBehaviorSanitizer & ThreadSanitizer',
      section: 'Sanitizer Compiler Flags',
      status: 'Cited',
      url: 'https://clang.llvm.org/',
    },
  ],

  itemsToVerify: [
    {
      en: 'Inspect disassembled `rb_push` and `rb_pop` from `arm-none-eabi-objdump -d` on STM32F446RE (`-std=c11 -mcpu=cortex-m4 -O2`) to confirm zero calls to `__atomic_load_4` / mutex stubs.',
      vi: 'Kiểm tra mã máy `rb_push` và `rb_pop` bằng `arm-none-eabi-objdump -d` cho STM32F446RE (`-std=c11 -mcpu=cortex-m4 -O2`) để chắc chắn không gọi hàm giả lập `__atomic_load_4` / mutex.',
    },
    {
      en: 'Compile `test_ring_buffer_tdd.c` with `clang -std=c11 -fsanitize=address,undefined` and a two-pthread stress test with `-fsanitize=thread -pthread` cleanly with 0 warnings.',
      vi: 'Biên dịch `test_ring_buffer_tdd.c` bằng `clang -std=c11 -fsanitize=address,undefined` và stress test 2 pthread với `-fsanitize=thread -pthread` đạt 0 cảnh báo.',
    },
    {
      en: 'Verify `ESP_INTR_FLAG_IRAM` ISR placement on ESP32-S3 (making `rb_push` `static inline IRAM_ATTR` or placing backing array in `DRAM_ATTR`) if flash cache is disabled during NVS/OTA writes.',
      vi: 'Kiểm tra vị trí đặt ISR khi bật `ESP_INTR_FLAG_IRAM` trên ESP32-S3 (đưa `rb_push` thành `static inline IRAM_ATTR` và mảng trong `DRAM_ATTR`) nếu flash cache bị tắt lúc ghi NVS/OTA.',
    },
    {
      en: 'Verify STM32F446RE `USART2_IRQHandler` overrun counter remains 0 during sustained 115,200 bps burst while `main()` runs a simulated 5 ms task delay (checked in G1 / L08).',
      vi: 'Kiểm chứng bộ đếm tràn UART `USART2_IRQHandler` trên STM32F446RE giữ nguyên bằng 0 khi nhận chuỗi 115.200 bps liên tục trong lúc `main()` trễ 5 ms (thực nghiệm ở G1 / L08).',
    },
  ],
};

export default content;
