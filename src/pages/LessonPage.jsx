import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BackgroundBox,
  BilingualText,
  Callout,
  CodeWalkthrough,
  DeepDiveBox,
  Figure,
  KeyTermsList,
  LabBlock,
  LessonLinks,
  PredictionQuiz,
  SimulationFrame,
  SourcesSection,
  TargetTabs,
} from '../components/index.js';
import { PLAN_BY_ID, computePlannedDates } from '../roadmap/plan.js';
import { getRegistryEntry } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

export function LessonPage() {
  const { id } = useParams();
  const planItem = PLAN_BY_ID[id];
  const regEntry = getRegistryEntry(id);
  const { progress, setLastVisited } = useApp();

  const [moduleData, setModuleData] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (planItem && planItem.type === 'lesson' && regEntry?.built) {
      setLastVisited(planItem.id, regEntry.routePath);
    }
  }, [planItem, regEntry, setLastVisited]);

  useEffect(() => {
    let active = true;
    setModuleData(null);
    setLoadError(null);
    if (regEntry?.built && typeof regEntry.loadModule === 'function') {
      regEntry
        .loadModule()
        .then((mod) => {
          if (active) setModuleData(mod.default || mod);
        })
        .catch((err) => {
          if (active) setLoadError(err.message);
        });
    }
    return () => {
      active = false;
    };
  }, [id, regEntry]);

  if (!planItem || planItem.type !== 'lesson') {
    return (
      <section className="section-block">
        <h1>
          <BilingualText en="Lesson not found" vi="Không tìm thấy bài học" inline />
        </h1>
        <Link to="/" className="btn">
          <BilingualText en="Back to Roadmap" vi="Quay lại Lộ trình" inline />
        </Link>
      </section>
    );
  }

  const dates = computePlannedDates(
    progress.startDate,
    planItem.startWeek,
    planItem.endWeek
  );

  if (!regEntry?.built) {
    return (
      <div>
        <section className="section-block">
          <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
            <span className="section-part-badge">{planItem.id}</span>
            <span className="badge">
              ◷ <BilingualText en="Coming soon" vi="Sắp có" inline />
            </span>
            {planItem.hw && <span className="badge badge-warn">[HW] Hardware Lab</span>}
            {planItem.supporting && <span className="badge">(+) Supporting Lesson</span>}
            <span className="badge">
              <BilingualText en={planItem.plannedLabel.en} vi={planItem.plannedLabel.vi} inline />
            </span>
          </div>

          <h1 style={{ marginTop: 0 }}>
            <BilingualText en={planItem.title.en} vi={planItem.title.vi} />
          </h1>

          {dates && (
            <p>
              <strong>
                <BilingualText en="Planned window:" vi="Khoảng thời gian dự kiến:" inline />
              </strong>{' '}
              <code>{dates.start}</code> → <code>{dates.end}</code>
            </p>
          )}

          <Callout
            type="info"
            titleEn="Phase 1 Shell — Lesson Not Built Yet"
            titleVi="Khung Giai đoạn 1 — Bài học chưa được biên soạn"
            en={`Send "BUILD ${planItem.id}" in Phase 2 to author the full 13-part lesson, interactive simulations, SVG figures, target tabs, ${planItem.hw ? 'hardware lab, ' : ''}and prediction quiz.`}
            vi={`Hãy gửi lệnh "BUILD ${planItem.id}" ở Giai đoạn 2 để biên soạn đầy đủ bài học 13 phần, mô phỏng tương tác, hình vẽ SVG, thẻ nền tảng, ${planItem.hw ? 'bài thực hành phần cứng, ' : ''}và bài kiểm tra dự đoán.`}
          />
        </section>

        <section className="section-block">
          <h2 className="section-heading">
            <BilingualText en="Builds on" vi="Cần ôn từ bài nào" inline />
          </h2>
          <LessonLinks mode="buildsOn" links={planItem.buildsOn} />
        </section>

        <section className="section-block">
          <h2 className="section-heading">
            <BilingualText en="Reused in" vi="Dùng lại ở bài nào" inline />
          </h2>
          <LessonLinks mode="reusedIn" links={planItem.reusedIn} />
        </section>
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="section-block">
        <Callout type="caution" en={`Failed to load ${planItem.id}: ${loadError}`} vi={`Lỗi tải bài ${planItem.id}: ${loadError}`} />
      </section>
    );
  }

  if (!moduleData) {
    return (
      <section className="section-block">
        <BilingualText en={`Loading ${planItem.id}...`} vi={`Đang tải bài ${planItem.id}...`} />
      </section>
    );
  }

  const { content, platforms, widgets, lab, quiz } = moduleData;
  const lessonCompleted = Boolean(progress.lessons[planItem.id]?.completed);

  const quickNavItems = [
    { id: 'part-2-builds-on', label: '02 Builds on' },
    { id: 'part-3-why', label: '03 Why' },
    { id: 'part-4-core', label: '04 Core' },
    { id: 'part-5-terms', label: '05 Terms' },
    { id: 'part-6-examples', label: '06 Examples' },
    { id: 'part-7-simulations', label: '07 Sim' },
    { id: 'part-8-targets', label: '08 Targets' },
    ...(planItem.hw ? [{ id: 'part-9-lab', label: '09 Lab [HW]' }] : []),
    { id: 'part-10-mistakes', label: '10 Pitfalls' },
    { id: 'part-11-recap', label: '11 Recap' },
    { id: 'part-12-quiz', label: '12 Quiz' },
    { id: 'sources-heading', label: '13 Sources' },
  ];

  const jumpTo = (targetId) => {
    const el = document.getElementById(targetId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <article>
      <nav className="lesson-quicknav" aria-label="Lesson section quick jump">
        {quickNavItems.map((nav) => (
          <button
            key={nav.id}
            type="button"
            className="quicknav-btn"
            onClick={() => jumpTo(nav.id)}
          >
            {nav.label}
          </button>
        ))}
      </nav>

      {/* Part 1: Header */}
      <section id="part-1-header" className="section-block">
        <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
          <span className="section-part-badge">{planItem.id}</span>
          <span className="badge badge-info">
            ~{content.estimatedMinutes || planItem.estimatedMinutes} min
          </span>
          {planItem.hw && <span className="badge badge-warn">[HW] Hardware Lab</span>}
          {lessonCompleted ? (
            <span className="badge badge-pass">
              ✓ <BilingualText en="Completed" vi="Đã hoàn thành" inline />
            </span>
          ) : (
            <span className="badge">
              ○ <BilingualText en="In progress" vi="Đang học" inline />
            </span>
          )}
        </div>

        <h1 style={{ marginTop: 0 }}>
          <BilingualText en={planItem.title.en} vi={planItem.title.vi} />
        </h1>

        <h3>
          <BilingualText
            en="After this lesson you can:"
            vi="Sau bài này bạn có thể:"
            inline
          />
        </h3>
        <ul>
          {(content.objectives || []).map((obj, idx) => (
            <li key={idx} style={{ marginBottom: 'var(--space-1)' }}>
              <BilingualText en={obj.en} vi={obj.vi} />
            </li>
          ))}
        </ul>
      </section>

      {/* Part 2: Before you start */}
      <section id="part-2-builds-on" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">02</span>
          <BilingualText
            en="Before You Start (Builds On)"
            vi="Trước khi bắt đầu (Cần ôn từ bài nào)"
            inline
          />
        </h2>
        <LessonLinks mode="buildsOn" links={planItem.buildsOn} />
        {(content.backgrounds || []).map((bg, idx) => (
          <BackgroundBox key={idx} {...bg} />
        ))}
      </section>

      {/* Part 3: Why it matters */}
      <section id="part-3-why" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">03</span>
          <BilingualText en="Why It Matters" vi="Vì sao quan trọng" inline />
        </h2>
        {content.whyItMatters}
      </section>

      {/* Part 4: Core concept in three layers */}
      <section id="part-4-core" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">04</span>
          <BilingualText
            en="Core Concept (Three Layers)"
            vi="Khái niệm cốt lõi (Ba tầng: Trực giác → Cơ chế → Đào sâu)"
            inline
          />
        </h2>
        {content.coreConcept}
        {content.deepDive && <DeepDiveBox {...content.deepDive} />}
        {(content.figures || []).map((fig, idx) => (
          <Figure key={idx} {...fig}>
            {fig.svg}
          </Figure>
        ))}
      </section>

      {/* Part 5: Key terms */}
      <section id="part-5-terms" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">05</span>
          <BilingualText en="Key Terms" vi="Thuật ngữ chính" inline />
        </h2>
        <KeyTermsList terms={content.keyTerms || []} />
      </section>

      {/* Part 6: Worked examples */}
      <section id="part-6-examples" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">06</span>
          <BilingualText en="Worked Examples" vi="Ví dụ có lời giải" inline />
        </h2>
        {(content.workedExamples || []).map((ex, idx) => (
          <div key={idx} style={{ marginBottom: 'var(--space-4)' }}>
            <h3>
              <BilingualText en={ex.titleEn} vi={ex.titleVi} inline />
            </h3>
            {ex.intro}
            <CodeWalkthrough {...ex.code} />
          </div>
        ))}
      </section>

      {/* Part 7: Interactive simulations */}
      <section id="part-7-simulations" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">07</span>
          <BilingualText
            en="Interactive Simulations (Predict-First)"
            vi="Mô phỏng tương tác (Dự đoán trước)"
            inline
          />
        </h2>
        {typeof widgets === 'function'
          ? widgets({ SimulationFrame })
          : widgets}
      </section>

      {/* Part 8: On each target */}
      <section id="part-8-targets" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">08</span>
          <BilingualText en="On Each Target" vi="Trên từng nền tảng" inline />
        </h2>
        <TargetTabs targets={platforms || []} />
      </section>

      {/* Part 9: Hands-on lab ([HW] only) */}
      {planItem.hw && (
        <section id="part-9-lab" className="section-block">
          <h2 className="section-heading">
            <span className="section-part-badge">09</span>
            <BilingualText
              en="Hands-On Hardware Lab [HW]"
              vi="Thực hành phần cứng thật [HW]"
              inline
            />
          </h2>
          {lab ? (
            <LabBlock lessonId={planItem.id} {...lab} />
          ) : (
            <Callout
              type="warning"
              en="Lab specification missing for this [HW] lesson."
              vi="Thiếu nội dung thực hành cho bài [HW] này."
            />
          )}
        </section>
      )}

      {/* Part 10: Common mistakes and misconceptions */}
      <section id="part-10-mistakes" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">10</span>
          <BilingualText
            en="Common Mistakes and Misconceptions"
            vi="Lỗi thường gặp và Hiểu lầm phổ biến"
            inline
          />
        </h2>
        {content.commonMistakes}
      </section>

      {/* Part 11: Recap, cheat sheet, and Reused in */}
      <section id="part-11-recap" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">11</span>
          <BilingualText
            en="Recap, One-Screen Cheat Sheet & Reused In"
            vi="Tóm tắt, Bảng tra nhanh & Dùng lại ở bài nào"
            inline
          />
        </h2>
        <ul>
          {(content.recapBullets || []).slice(0, 5).map((b, idx) => (
            <li key={idx} style={{ marginBottom: 'var(--space-1)' }}>
              <BilingualText en={b.en} vi={b.vi} />
            </li>
          ))}
        </ul>
        {content.cheatSheet && <div className="cheat-sheet-box">{content.cheatSheet}</div>}
        <h3>
          <BilingualText en="Reused in" vi="Dùng lại ở bài nào" inline />
        </h3>
        <LessonLinks mode="reusedIn" links={planItem.reusedIn} />
      </section>

      {/* Part 12: Final prediction quiz */}
      <section id="part-12-quiz" className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">12</span>
          <BilingualText
            en="Final Prediction Quiz"
            vi="Bài tự đoán cuối bài"
            inline
          />
        </h2>
        <PredictionQuiz lessonId={planItem.id} questions={quiz || []} />
      </section>

      {/* Part 13: Sources and Items to verify */}
      <SourcesSection
        sources={content.sources || []}
        itemsToVerify={content.itemsToVerify || []}
      />
    </article>
  );
}
