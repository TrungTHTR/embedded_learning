import React, { useMemo, useState } from 'react';
import { BilingualText, SimulationFrame } from '../../components/index.js';

const TIMEOUT_TESTS = [
  {
    id: 'T1',
    group: 'happy',
    start: 1000,
    now: 1050,
    limit: 100,
    expected: false,
    labelEn: 'Normal mid-wait (50 ms < 100 ms)',
    labelVi: 'Đang chờ bình thường (50 ms < 100 ms)',
  },
  {
    id: 'T2',
    group: 'happy',
    start: 1000,
    now: 1120,
    limit: 100,
    expected: true,
    labelEn: 'Normal expired (120 ms >= 100 ms)',
    labelVi: 'Hết giờ bình thường (120 ms >= 100 ms)',
  },
  {
    id: 'T3',
    group: 'boundary',
    start: 1000,
    now: 1100,
    limit: 100,
    expected: true,
    labelEn: 'Exact boundary (100 ms == 100 ms)',
    labelVi: 'Đúng ranh giới (100 ms == 100 ms)',
  },
  {
    id: 'T4',
    group: 'boundary',
    start: 0xffffffc0,
    now: 0xffffffe0,
    limit: 100,
    expected: false,
    labelEn: 'Pre-wrap false trigger check (32 ms elapsed, start+100 wraps)',
    labelVi: 'Trước điểm tràn (mới qua 32 ms, phép cộng start+100 bị tràn)',
  },
  {
    id: 'T5',
    group: 'boundary',
    start: 0xfffffff0,
    now: 0x00000060,
    limit: 100,
    expected: true,
    labelEn: 'Post-wrap expired (16 + 96 = 112 ms >= 100 ms)',
    labelVi: 'Sau điểm tràn (16 + 96 = 112 ms >= 100 ms)',
  },
];

function evalTimeoutImpl(impl, start, now, limit) {
  if (impl === 'stub') {
    return false;
  }
  if (impl === 'buggy') {
    const wrappedDeadline = (start + limit) >>> 0;
    return (now >>> 0) >= wrappedDeadline;
  }
  const elapsed = (now - start) >>> 0;
  return elapsed >= (limit >>> 0);
}

function hex32(val) {
  return `0x${(val >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function TddRedGreenStepper() {
  const [impl, setImpl] = useState('buggy');
  const [suite, setSuite] = useState('all');

  const activeTests = useMemo(
    () => (suite === 'happy' ? TIMEOUT_TESTS.filter((t) => t.group === 'happy') : TIMEOUT_TESTS),
    [suite]
  );

  const rows = activeTests.map((t) => {
    const actual = evalTimeoutImpl(impl, t.start, t.now, t.limit);
    const pass = actual === t.expected;
    const elapsed = (t.now - t.start) >>> 0;
    const wrappedSum = (t.start + t.limit) >>> 0;
    return { ...t, actual, pass, elapsed, wrappedSum };
  });

  const passCount = rows.filter((r) => r.pass).length;
  const allPass = passCount === rows.length;

  const handleReset = () => {
    setImpl('buggy');
    setSuite('all');
  };

  return (
    <SimulationFrame
      titleEn="Interactive 1: Red → Green → Refactor & 49.7-Day uint32_t Wrap-Around TDD"
      titleVi="Tương tác 1: Chu trình Đỏ → Xanh → Tái cấu trúc & TDD Quay vòng uint32_t 49,7 ngày"
      simplifiedHere={[
        {
          en: 'Evaluates 32-bit unsigned modular math in JS (`>>> 0`) instead of invoking a host C11 compiler executable.',
          vi: 'Mô phỏng số học 32-bit không dấu bằng JS (`>>> 0`) thay vì gọi trình biên dịch C11 thật trong trình duyệt.',
        },
        {
          en: 'Uses 5 curated test vectors rather than exhaustive randomized property fuzzing.',
          vi: 'Dùng 5 vector kiểm thử đại diện thay vì chạy sinh ngẫu nhiên hàng triệu mẫu.',
        },
      ]}
      onReset={handleReset}
      predict={{
        id: 'L04-sim-pred-1',
        promptEn:
          'Select `Buggy: now >= start + limit`. Before switching from `Happy Path Only` to `Boundary + 49.7-Day Wrap-Around`, predict which test (`T4` or `T5`) exposes a premature false timeout!',
        promptVi:
          'Chọn cài đặt `Buggy: now >= start + limit`. Trước khi chuyển từ `Happy Path Only` sang `Boundary + 49.7-Day Wrap-Around`, hãy dự đoán ca test nào (`T4` hay `T5`) sẽ phơi bày lỗi báo hết giờ sớm!',
        mode: 'choice',
        options: [
          {
            id: 't4',
            en: 'T4 (`start = 0xFFFFFFC0`, `now = 0xFFFFFFE0`): only 32 ms have elapsed, yet `start + 100` wraps to `0x00000024`, making `now >= wrapped_deadline` return `true` prematurely.',
            vi: 'T4 (`start = 0xFFFFFFC0`, `now = 0xFFFFFFE0`): mới qua 32 ms, nhưng `start + 100` tràn về `0x00000024`, làm `now >= wrapped_deadline` trả về `true` sớm.',
          },
          {
            id: 't5',
            en: 'T5 (`start = 0xFFFFFFF0`, `now = 0x00000060`): `now >= start + 100` misses expiration completely after wrap.',
            vi: 'T5 (`start = 0xFFFFFFF0`, `now = 0x00000060`): phép `now >= start + 100` không phát hiện hết giờ sau khi tràn.',
          },
        ],
        revealEn:
          'Correct: in `T4`, `0xFFFFFFC0 + 100 = 0x00000024`, so `0xFFFFFFE0 >= 0x00000024` fires after 32 ms! Notice also that under `Happy Path Only (T1–T2)`, the buggy code looks falsely Green.',
        revealVi:
          'Chính xác: ở `T4`, `0xFFFFFFC0 + 100 = 0x00000024`, nên `0xFFFFFFE0 >= 0x00000024` kích hoạt ngay sau 32 ms! Hãy để ý rằng nếu chỉ chạy `Happy Path Only (T1–T2)`, mã lỗi vẫn hiện màu Xanh giả tạo.',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(15rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-3)',
        }}
      >
        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            <BilingualText en="1. Code Under Test" vi="1. Hàm đang kiểm thử" inline />
          </div>
          <div className="segmented-group" role="group" aria-label="Timeout implementation">
            {[
              { id: 'stub', label: 'Stub (false)' },
              { id: 'buggy', label: 'now >= start+limit' },
              { id: 'safe', label: '(now-start) >= limit' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="segmented-btn"
                aria-pressed={impl === opt.id}
                onClick={() => setImpl(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            <BilingualText en="2. Active Test Suite" vi="2. Bộ kiểm thử áp dụng" inline />
          </div>
          <div className="segmented-group" role="group" aria-label="Test suite scope">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={suite === 'happy'}
              onClick={() => setSuite('happy')}
            >
              Happy Path (2)
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={suite === 'all'}
              onClick={() => setSuite('all')}
            >
              Boundary + Wrap (5)
            </button>
          </div>
        </div>
      </div>

      <div
        className={`callout ${allPass ? 'callout-info' : 'callout-caution'}`}
        style={{ marginBottom: 'var(--space-3)' }}
        aria-live="polite"
      >
        <strong>
          {allPass ? '✓ GREEN' : '✕ RED'} · {passCount} / {rows.length}{' '}
          <BilingualText en="tests passing" vi="ca test đạt" inline />
        </strong>
        {impl === 'buggy' && suite === 'happy' && (
          <BilingualText
            en="Warning: False Green! Happy-path tests alone fail to reveal the 49.7-day uint32_t overflow bug."
            vi="Cảnh báo: Xanh giả tạo! Chỉ chạy ca happy-path không hề phát hiện lỗi tràn số uint32_t ở mốc 49,7 ngày."
          />
        )}
      </div>

      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Test</th>
              <th>start_ms / now_ms</th>
              <th>uint32_t math</th>
              <th>Expected / Actual</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.id}</strong>
                  <div>
                    <BilingualText en={r.labelEn} vi={r.labelVi} />
                  </div>
                </td>
                <td>
                  <code>{hex32(r.start)}</code>
                  <br />
                  <code>{hex32(r.now)}</code>
                </td>
                <td>
                  {impl === 'buggy' ? (
                    <span>
                      <code>start+100 = {hex32(r.wrappedSum)}</code>
                    </span>
                  ) : (
                    <span>
                      <code>now-start = {r.elapsed} ms</code>
                    </span>
                  )}
                </td>
                <td>
                  <code>{String(r.expected)}</code> / <code>{String(r.actual)}</code>
                </td>
                <td>
                  <span className={`badge ${r.pass ? 'badge-pass' : 'badge-danger'}`}>
                    {r.pass ? '✓ PASS' : '✕ FAIL'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SimulationFrame>
  );
}

const THRESHOLD_MC = 80000;
const HYSTERESIS_MC = 2000;
const MAX_ERR_STREAK = 3;

function SeamFaultInjectorSim() {
  const [seamMode, setSeamMode] = useState('seam');
  const [tempMc, setTempMc] = useState(75000);
  const [faultKind, setFaultKind] = useState('ok');
  const [heaterOn, setHeaterOn] = useState(true);
  const [errStreak, setErrStreak] = useState(0);
  const [readCalls, setReadCalls] = useState(0);
  const [spyCalls, setSpyCalls] = useState(0);
  const [spyLastArg, setSpyLastArg] = useState(null);
  const [logs, setLogs] = useState([]);

  const handleReset = () => {
    setSeamMode('seam');
    setTempMc(75000);
    setFaultKind('ok');
    setHeaterOn(true);
    setErrStreak(0);
    setReadCalls(0);
    setSpyCalls(0);
    setSpyLastArg(null);
    setLogs([]);
  };

  const handleStep = () => {
    if (seamMode === 'direct') {
      setLogs((prev) => [
        {
          en: 'BLOCKED: Direct `HAL_I2C_Mem_Read()` / `GPIOA->ODR` dependency prevents Host Clang compilation (`stm32f4xx.h` missing). Switch to Decoupled Port Seam to run Host fault injection.',
          vi: 'BỊ CHẶN: Phụ thuộc thẳng `HAL_I2C_Mem_Read()` / `GPIOA->ODR` làm Host Clang không biên dịch được (thiếu `stm32f4xx.h`). Hãy chuyển sang Đường nối Tách lớp để chạy tiêm lỗi trên Host.',
        },
        ...prev.slice(0, 5),
      ]);
      return;
    }

    const nextRead = readCalls + 1;
    setReadCalls(nextRead);

    if (faultKind !== 'ok') {
      const nextStreak = errStreak + 1;
      setErrStreak(nextStreak);
      if (nextStreak >= MAX_ERR_STREAK) {
        setHeaterOn(false);
        setSpyCalls((c) => c + 1);
        setSpyLastArg(false);
        setLogs((prev) => [
          {
            en: `Tick #${nextRead}: Fault (${faultKind}) · streak=${nextStreak}/3 -> FAIL-SAFE! Spy recorded set_heater(false).`,
            vi: `Nhịp #${nextRead}: Tiêm lỗi (${faultKind}) · chuỗi lỗi=${nextStreak}/3 -> NGẮT AN TOÀN! Spy ghi nhận set_heater(false).`,
          },
          ...prev.slice(0, 5),
        ]);
      } else {
        setLogs((prev) => [
          {
            en: `Tick #${nextRead}: Fault (${faultKind}) · streak=${nextStreak}/3 (heater held at ${String(heaterOn)}).`,
            vi: `Nhịp #${nextRead}: Tiêm lỗi (${faultKind}) · chuỗi lỗi=${nextStreak}/3 (giữ trạng thái bộ sưởi ${String(heaterOn)}).`,
          },
          ...prev.slice(0, 5),
        ]);
      }
      return;
    }

    setErrStreak(0);
    let nextHeater = heaterOn;
    if (tempMc >= THRESHOLD_MC) {
      nextHeater = false;
    } else if (tempMc <= THRESHOLD_MC - HYSTERESIS_MC) {
      nextHeater = true;
    }

    setHeaterOn(nextHeater);
    setSpyCalls((c) => c + 1);
    setSpyLastArg(nextHeater);
    setLogs((prev) => [
      {
        en: `Tick #${nextRead}: Fake read ${tempMc} m°C (OK) -> streak reset to 0, Spy recorded set_heater(${String(nextHeater)}).`,
        vi: `Nhịp #${nextRead}: Fake đọc ${tempMc} m°C (OK) -> xóa chuỗi lỗi về 0, Spy ghi nhận set_heater(${String(nextHeater)}).`,
      },
      ...prev.slice(0, 5),
    ]);
  };

  return (
    <SimulationFrame
      titleEn="Interactive 2: Hardware Seam, Fake Sensor & Spy Fault-Injection Bench"
      titleVi="Tương tác 2: Bàn Tiêm lỗi Đường nối Phần cứng (Seam), Fake Cảm biến & Spy Rơ-le"
      simplifiedHere={[
        {
          en: 'Uses discrete step clicks rather than a live 1 ms hardware timer interrupt.',
          vi: 'Dùng nút bấm từng bước rời rạc thay vì ngắt định thời phần cứng 1 ms liên tục.',
        },
        {
          en: 'Omits thermal plant lag and I2C electrical pull-up waveforms (covered in L13 and L15).',
          vi: 'Lược giản quán tính nhiệt của hệ thống và dạng sóng điện áp trở kéo I2C (học ở L13 và L15).',
        },
      ]}
      onReset={handleReset}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(13.5rem, 1fr))',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-3)',
        }}
      >
        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
            <BilingualText en="1. Architecture Mode" vi="1. Kiến trúc mã nguồn" inline />
          </div>
          <div className="segmented-group" role="group" aria-label="Seam architecture mode">
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={seamMode === 'seam'}
              onClick={() => setSeamMode('seam')}
            >
              Port Seam (Host)
            </button>
            <button
              type="button"
              className="segmented-btn"
              aria-pressed={seamMode === 'direct'}
              onClick={() => setSeamMode('direct')}
            >
              Direct HAL Call
            </button>
          </div>
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <label htmlFor="sim-temp-mc" style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
            <BilingualText
              en={`2. Fake sensor temp: ${tempMc} m°C (${(tempMc / 1000).toFixed(1)} °C)`}
              vi={`2. Nhiệt độ Fake trả về: ${tempMc} m°C (${(tempMc / 1000).toFixed(1)} °C)`}
              inline
            />
          </label>
          <input
            id="sim-temp-mc"
            type="range"
            min={60000}
            max={95000}
            step={1000}
            value={tempMc}
            onChange={(e) => setTempMc(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div className="card" style={{ background: 'var(--bg-surface-alt)' }}>
          <label htmlFor="sim-fault-kind" style={{ fontWeight: 700, display: 'block', marginBottom: '0.35rem' }}>
            <BilingualText en="3. Fake I2C Return Status" vi="3. Mã trả về từ Fake I2C" inline />
          </label>
          <select
            id="sim-fault-kind"
            className="select-field"
            value={faultKind}
            onChange={(e) => setFaultKind(e.target.value)}
          >
            <option value="ok">THERMAL_OK (0)</option>
            <option value="nack">THERMAL_ERR_NACK (-1)</option>
            <option value="timeout">THERMAL_ERR_TIMEOUT (-2)</option>
          </select>
        </div>
      </div>

      <div className="badge-row" style={{ marginBottom: 'var(--space-3)' }}>
        <button type="button" className="btn btn-primary" onClick={handleStep}>
          <BilingualText en="Step 1 Control Tick" vi="Chạy 1 nhịp điều khiển" inline />
        </button>
        <span className="badge">read_temp_mc calls: {readCalls}</span>
        <span className="badge">Spy set_heater calls: {spyCalls}</span>
        <span className="badge">Spy last arg: {spyLastArg === null ? 'none' : String(spyLastArg)}</span>
        <span className={`badge ${errStreak >= MAX_ERR_STREAK ? 'badge-danger' : 'badge-info'}`}>
          error_streak: {errStreak} / 3
        </span>
        <span className={`badge ${heaterOn ? 'badge-warn' : 'badge-pass'}`}>
          Heater: {heaterOn ? 'ON' : 'OFF'}
        </span>
      </div>

      <div className="card" style={{ background: 'var(--bg-surface-alt)' }} aria-live="polite">
        <strong style={{ display: 'block', marginBottom: 'var(--space-2)' }}>
          <BilingualText en="Spy & Fault-Injection Log (Newest First)" vi="Nhật ký Spy & Tiêm lỗi (Mới nhất ở trên)" inline />
        </strong>
        {logs.length === 0 ? (
          <BilingualText
            en="Click 'Step 1 Control Tick' (or switch Fake I2C Status to TIMEOUT and click 3 times) to verify fail-safe heater shutoff."
            vi="Bấm 'Chạy 1 nhịp điều khiển' (hoặc chuyển mã Fake I2C sang TIMEOUT rồi bấm 3 lần) để kiểm chứng tính năng tự ngắt bộ sưởi an toàn."
          />
        ) : (
          <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
            {logs.map((entry, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-1)' }}>
                <BilingualText en={entry.en} vi={entry.vi} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </SimulationFrame>
  );
}

export const widgets = (
  <div>
    <TddRedGreenStepper />
    <SeamFaultInjectorSim />
  </div>
);
