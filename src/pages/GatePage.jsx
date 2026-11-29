import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BilingualText,
  Callout,
  Figure,
  GateChecklist,
  HintLadder,
  LessonLinks,
  SourcesSection,
} from '../components/index.js';
import { PLAN_BY_ID, computePlannedDates } from '../roadmap/plan.js';
import { getRegistryEntry } from '../registry.js';
import { useApp } from '../context/AppContext.jsx';

export function GatePage({ kind = 'gate' }) {
  const { id } = useParams();
  const planItem = PLAN_BY_ID[id];
  const regEntry = getRegistryEntry(id);
  const { progress, setLastVisited } = useApp();

  const [moduleData, setModuleData] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    if (planItem && (planItem.type === 'gate' || planItem.type === 'capstone') && regEntry?.built) {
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

  if (!planItem || (planItem.type !== 'gate' && planItem.type !== 'capstone')) {
    return (
      <section className="section-block">
        <h1>
          <BilingualText
            en={kind === 'capstone' ? 'Capstone not found' : 'Gate not found'}
            vi={kind === 'capstone' ? 'Không tìm thấy Capstone' : 'Không tìm thấy Gate'}
            inline
          />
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
            {planItem.hw && <span className="badge badge-warn">[HW] Hardware Verification</span>}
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
            titleEn="Phase 1 Shell — Gate / Capstone Not Built Yet"
            titleVi="Khung Giai đoạn 1 — Trang Gate / Capstone chưa được biên soạn"
            en={`Send "BUILD ${planItem.id}" in Phase 2 to author the architecture figure, interactive pass-criteria checklist, Socratic hint ladder, self-review prompts, and sources.`}
            vi={`Hãy gửi lệnh "BUILD ${planItem.id}" ở Giai đoạn 2 để biên soạn hình kiến trúc, checklist tiêu chí đạt tương tác, thang gợi ý Socratic, câu hỏi tự rà soát và nguồn tham khảo.`}
          />
        </section>

        <section className="section-block">
          <h2 className="section-heading">
            <BilingualText en="Required lessons" vi="Các bài cần học" inline />
          </h2>
          <LessonLinks mode="required" links={planItem.requiredLessons || []} />
        </section>

        <section className="section-block">
          <h2 className="section-heading">
            <BilingualText
              en="Planned Pass Criteria (Preview)"
              vi="Tiêu chí đạt dự kiến (Xem trước)"
              inline
            />
          </h2>
          <ol>
            {(planItem.passCriteria || []).map((c, idx) => (
              <li key={idx} style={{ marginBottom: 'var(--space-2)' }}>
                <BilingualText en={c.en} vi={c.vi} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="section-block">
        <Callout
          type="caution"
          en={`Failed to load ${planItem.id}: ${loadError}`}
          vi={`Lỗi tải trang ${planItem.id}: ${loadError}`}
        />
      </section>
    );
  }

  if (!moduleData) {
    return (
      <section className="section-block">
        <BilingualText en={`Loading ${planItem.id}...`} vi={`Đang tải ${planItem.id}...`} />
      </section>
    );
  }

  return (
    <article>
      {/* Part 1: Deliverable + architecture figure */}
      <section className="section-block">
        <div className="badge-row" style={{ marginBottom: 'var(--space-2)' }}>
          <span className="section-part-badge">{planItem.id}</span>
          <span className="badge">
            <BilingualText en={planItem.plannedLabel.en} vi={planItem.plannedLabel.vi} inline />
          </span>
        </div>

        <h1 style={{ marginTop: 0 }}>
          <BilingualText en={planItem.title.en} vi={planItem.title.vi} />
        </h1>

        <h2 className="section-heading">
          <span className="section-part-badge">01</span>
          <BilingualText en="Deliverable" vi="Sản phẩm cần làm" inline />
        </h2>
        {moduleData.deliverable}
        {moduleData.architectureFigure && (
          <Figure {...moduleData.architectureFigure}>
            {moduleData.architectureFigure.svg}
          </Figure>
        )}
      </section>

      {/* Part 2: Required lessons + uncovered concepts */}
      <section className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">02</span>
          <BilingualText en="Required Lessons" vi="Các bài cần học" inline />
        </h2>
        <LessonLinks mode="required" links={planItem.requiredLessons || []} />
        {moduleData.uncoveredConcepts && (
          <Callout
            type="warning"
            titleEn="Concepts Needed Here Not Covered by a Dedicated Lesson"
            titleVi="Khái niệm Gate này cần nhưng chưa có bài học riêng"
          >
            {moduleData.uncoveredConcepts}
          </Callout>
        )}
      </section>

      {/* Part 3: Pass criteria */}
      <section className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">03</span>
          <BilingualText en="Pass Criteria" vi="Tiêu chí đạt" inline />
        </h2>
        <GateChecklist
          gateId={planItem.id}
          mode="criteria"
          passCriteria={planItem.passCriteria || []}
        />
      </section>

      {/* Part 4: Hint ladder */}
      <section className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">04</span>
          <BilingualText en="Socratic Hint Ladder" vi="Thang gợi ý Socratic" inline />
        </h2>
        <HintLadder gateId={planItem.id} hints={moduleData.hints || []} />
      </section>

      {/* Part 5: Self-review prompts */}
      <section className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">05</span>
          <BilingualText en="Self-Review Prompts" vi="Câu hỏi tự rà soát" inline />
        </h2>
        <GateChecklist
          gateId={planItem.id}
          mode="selfReview"
          selfReviewPrompts={moduleData.selfReviewPrompts || []}
        />
      </section>

      {/* Part 6: Result */}
      <section className="section-block">
        <h2 className="section-heading">
          <span className="section-part-badge">06</span>
          <BilingualText en="Result" vi="Kết quả" inline />
        </h2>
        <GateChecklist
          gateId={planItem.id}
          mode="result"
          passCriteria={planItem.passCriteria || []}
          goBackTo={planItem.goBackTo || []}
        />
      </section>

      {/* Part 7: Sources and Items to verify */}
      <SourcesSection
        sources={moduleData.sources || []}
        itemsToVerify={moduleData.itemsToVerify || []}
      />
    </article>
  );
}
