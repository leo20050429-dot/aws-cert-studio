window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.GuidedView = (function () {
  let subTab = "missions"; // missions | glossary
  let currentLessonId = null;
  let lastTrackLoaded = null;
  let glossaryQuery = "";

  // Runtime selections per lesson
  const practiceSel = {};       // { lessonId: { idx: optIdx } } or for mini-iam { effect, action, resource }
  const practiceChecked = {};   // { lessonId: { passed: bool, details: [...] } }
  const quizSel = {};           // { lessonId: optIdx }
  const quizChecked = {};       // { lessonId: bool }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getLessonsForTrack(track) {
    const g = window.AWS_PREP.GUIDED;
    return track === "MLA" ? g.MLA : g.SAA;
  }

  function syncCheckpoint() {
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const lessons = getLessonsForTrack(track);
    if (lastTrackLoaded !== track) {
      const cp = store.getCheckpoint("guided", track);
      subTab = cp.subTab || "missions";
      if (cp.lessonId && lessons.some(l => l.id === cp.lessonId)) {
        currentLessonId = cp.lessonId;
      } else {
        // Default to first uncompleted lesson so beginners continue right where they left off
        const doneMap = store.getState().completedGuided || {};
        const firstTodo = lessons.find(l => !doneMap[l.id]);
        currentLessonId = firstTodo ? firstTodo.id : lessons[0].id;
      }
      lastTrackLoaded = track;
    }
    if (!currentLessonId || !lessons.some(l => l.id === currentLessonId)) {
      currentLessonId = lessons[0].id;
    }
  }

  function applyResume(meta) {
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const lessons = getLessonsForTrack(track);
    lastTrackLoaded = track;
    if (meta && meta.subTab) subTab = meta.subTab;
    if (meta && meta.lessonId && lessons.some(l => l.id === meta.lessonId)) {
      currentLessonId = meta.lessonId;
    }
  }

  function saveGuidedProgress(lesson) {
    const store = window.AWS_PREP.Store;
    store.saveCheckpoint("guided", { subTab, lessonId: lesson ? lesson.id : currentLessonId });
    if (subTab === "glossary") {
      store.setLastActivity("guided", "零基礎白話小辭典", { subTab: "glossary", lessonId: currentLessonId });
    } else if (lesson) {
      store.setLastActivity("guided", `學中做第 ${lesson.stepNum} 關：${lesson.title}`, { subTab: "missions", lessonId: lesson.id });
    }
    window.AWS_PREP.App.refreshTopbar();
  }

  function evaluateMiniIam(sel) {
    const eff = sel.effect || "Allow";
    const act = sel.action || "s3:*";
    const res = sel.resource || "*";
    const tests = [
      {
        desc: "實習生讀取商品照片 (s3:GetObject on shop-photos/cat.jpg)",
        expected: "Allow",
        actual: eff === "Allow" && (act === "s3:*" || act === "s3:GetObject") && (res === "*" || res === "arn:aws:s3:::shop-photos/*") ? "Allow" : "Deny"
      },
      {
        desc: "實習生刪除商品照片 (s3:DeleteObject on shop-photos/cat.jpg)",
        expected: "Deny",
        actual: eff === "Allow" && (act === "s3:*" || act === "s3:DeleteObject") && (res === "*" || res === "arn:aws:s3:::shop-photos/*") ? "Allow" : "Deny"
      },
      {
        desc: "實習生偷看人資薪資表 (s3:GetObject on hr-salary/2026.csv)",
        expected: "Deny",
        actual: eff === "Allow" && (act === "s3:*" || act === "s3:GetObject") && (res === "*" || res === "arn:aws:s3:::hr-salary/*") ? "Allow" : "Deny"
      }
    ];
    const details = tests.map(t => ({
      desc: t.desc,
      expected: t.expected,
      actual: t.actual,
      pass: t.actual === t.expected
    }));
    return { passed: details.every(d => d.pass), details };
  }

  function maybeCompleteLesson(lesson, container) {
    const store = window.AWS_PREP.Store;
    const pRes = practiceChecked[lesson.id];
    const qOk = quizChecked[lesson.id] && quizSel[lesson.id] === lesson.quiz.answer;
    if (pRes && pRes.passed && qOk) {
      const alreadyDone = Boolean((store.getState().completedGuided || {})[lesson.id]);
      store.markGuidedComplete(lesson.id);
      const lessons = getLessonsForTrack(store.getState().activeTrack);
      const nextLesson = lessons.find(l => l.stepNum === lesson.stepNum + 1);
      if (nextLesson) {
        store.saveCheckpoint("guided", { subTab: "missions", lessonId: nextLesson.id });
        store.setLastActivity("guided", `學中做第 ${nextLesson.stepNum} 關：${nextLesson.title}`, { subTab: "missions", lessonId: nextLesson.id });
      } else {
        saveGuidedProgress(lesson);
      }
      window.AWS_PREP.App.refreshTopbar();
      if (!alreadyDone) {
        window.AWS_PREP.App.toast(`🎉 恭喜通過第 ${lesson.stepNum} 關！進度條已自動更新！`);
      }
    }
    render(container);
  }

  function render(container) {
    syncCheckpoint();
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const kn = store.getKnowledge(track);
    const lessons = getLessonsForTrack(track);
    const doneMap = store.getState().completedGuided || {};
    const doneCount = lessons.filter(l => doneMap[l.id]).length;
    const pct = Math.round((doneCount / (lessons.length || 1)) * 100);

    container.innerHTML = `
      <div class="card card-compact mb-16">
        <div class="card-header" style="margin-bottom:8px;">
          <div class="card-title">🌱 ${escapeHtml(kn.certCode)} 學中做實戰營（專為零基礎設計，一步一步做中學）</div>
          <span class="badge badge-green">已通關 ${doneCount} / ${lessons.length} 關 (${pct}%)</span>
        </div>
        <div class="progress-track mb-12"><div class="progress-fill green" style="width:${pct}%"></div></div>
        <p class="muted">完全不用先背厚重講義！每一關只要 5 分鐘：<strong>① 看生活白話比喻 → ② 馬上動手實作驗證 → ③ 寫 1 題過關確認</strong>，跟著闖關就能無痛入門！</p>
      </div>

      <div class="tabs">
        <button class="tab-btn ${subTab === "missions" ? "active" : ""}" data-g-tab="missions">🗺️ 一步步實戰關卡 (${doneCount}/${lessons.length})</button>
        <button class="tab-btn ${subTab === "glossary" ? "active" : ""}" data-g-tab="glossary">📖 零基礎白話小辭典 (${window.AWS_PREP.GUIDED.glossary.length} 詞)</button>
      </div>

      <div id="guided-stage"></div>
    `;

    container.querySelectorAll("[data-g-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        subTab = btn.dataset.gTab;
        const lesson = lessons.find(l => l.id === currentLessonId);
        saveGuidedProgress(lesson);
        render(container);
      });
    });

    const stage = container.querySelector("#guided-stage");
    if (subTab === "glossary") {
      renderGlossary(stage, track);
    } else {
      renderMission(stage, container, lessons, doneMap);
    }
  }

  function renderMission(stage, rootContainer, lessons, doneMap) {
    const lesson = lessons.find(l => l.id === currentLessonId) || lessons[0];
    const isDone = Boolean(doneMap[lesson.id]);
    const nextLesson = lessons.find(l => l.stepNum === lesson.stepNum + 1);
    const pRes = practiceChecked[lesson.id];
    const qSelected = quizSel[lesson.id];
    const qDone = Boolean(quizChecked[lesson.id]);
    const qCorrect = qDone && qSelected === lesson.quiz.answer;

    // Initialize practice state
    if (!practiceSel[lesson.id]) {
      if (lesson.practice.type === "mini-iam") {
        const initObj = {};
        lesson.practice.fields.forEach(f => { initObj[f.id] = f.initial; });
        practiceSel[lesson.id] = initObj;
      } else {
        practiceSel[lesson.id] = {};
      }
    }
    const pState = practiceSel[lesson.id];

    // Stepper bar
    const stepperHtml = `
      <div class="mission-stepper mb-16">
        ${lessons.map(l => {
          const passed = Boolean(doneMap[l.id]);
          const active = l.id === lesson.id;
          return `
            <button class="stepper-pill ${active ? "active" : ""} ${passed ? "passed" : ""}" data-lesson="${l.id}">
              <span class="stepper-dot">${passed ? "✓" : l.stepNum}</span>
              <span class="stepper-text">第 ${l.stepNum} 關</span>
            </button>
          `;
        }).join("")}
      </div>
    `;

    // Practice section HTML
    let practiceHtml = "";
    if (lesson.practice.type === "matching") {
      practiceHtml = `
        <div class="guided-section">
          <div class="guided-step-badge">STEP 2 &bull; 馬上動手做</div>
          <h4 class="mt-12">${escapeHtml(lesson.practice.title)}</h4>
          <p class="muted mb-12">${escapeHtml(lesson.practice.instruction)}</p>
          ${lesson.practice.items.map((item, idx) => {
            const chosen = pState[idx];
            const itemChecked = pRes && pRes.details ? pRes.details[idx] : null;
            return `
              <div class="arch-layer">
                <div class="arch-layer-title" style="color:var(--text-primary);">${escapeHtml(item.prompt)} ${itemChecked ? (itemChecked.pass ? "✅" : "❌") : ""}</div>
                <div class="chip-grid">
                  ${item.options.map((opt, oIdx) => `
                    <button class="service-chip ${chosen === oIdx ? "selected" : ""}" data-match-item="${idx}" data-match-opt="${oIdx}">
                      ${escapeHtml(opt)}
                    </button>
                  `).join("")}
                </div>
                ${itemChecked ? `
                  <div class="small mt-12" style="margin-top:8px; color:${itemChecked.pass ? "var(--green)" : "var(--accent)"};">
                    ${itemChecked.pass ? "✅ 答對了！" : `💡 建議改選「${escapeHtml(item.options[item.answer])}」：`} ${escapeHtml(item.explain)}
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
          <div class="btn-row mt-12">
            <button class="btn btn-primary" id="btn-check-practice">✅ 驗證實作結果</button>
            ${pRes && pRes.passed ? `<span class="badge badge-green">🎉 實作挑戰全數通過！請繼續完成下方 1 題過關確認</span>` : ""}
          </div>
        </div>
      `;
    } else if (lesson.practice.type === "mini-iam") {
      const liveJson = JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "InternPhotoAccess",
            Effect: pState.effect,
            Action: pState.action,
            Resource: pState.resource
          }
        ]
      }, null, 2);

      practiceHtml = `
        <div class="guided-section">
          <div class="guided-step-badge">STEP 2 &bull; 馬上動手做（免背語法，點選即生成真實 AWS JSON！）</div>
          <h4 class="mt-12">${escapeHtml(lesson.practice.title)}</h4>
          <p class="muted mb-12">${escapeHtml(lesson.practice.instruction)}</p>

          <div class="grid grid-2">
            <div>
              ${lesson.practice.fields.map(f => {
                const vals = f.values || f.options;
                return `
                  <div class="topic-box mb-12">
                    <h5>${escapeHtml(f.label)}</h5>
                    <select class="select" data-iam-field="${f.id}" style="width:100%; margin-top:4px;">
                      ${f.options.map((lbl, i) => `<option value="${escapeHtml(vals[i])}" ${pState[f.id] === vals[i] ? "selected" : ""}>${escapeHtml(lbl)}</option>`).join("")}
                    </select>
                  </div>
                `;
              }).join("")}
              <button class="btn btn-primary" id="btn-check-practice" style="width:100%;">▶ 測試這張門禁卡（即時跑 3 個安全場景）</button>
            </div>

            <div>
              <div class="small muted mb-12" style="margin-bottom:6px;">即時產生的 AWS IAM Policy JSON：</div>
              <pre class="code-preview">${escapeHtml(liveJson)}</pre>
            </div>
          </div>

          ${pRes && pRes.details ? `
            <div class="mt-16">
              ${pRes.details.map((d, i) => `
                <div class="test-result-row ${d.pass ? "pass" : "fail"}">
                  <div>
                    <strong>場景 ${i + 1}：</strong>${escapeHtml(d.desc)}
                    <div class="small muted">預期：${d.expected} &bull; 你的規則結果：<strong>${d.actual}</strong></div>
                  </div>
                  <span class="badge ${d.pass ? "badge-green" : "badge-red"}">${d.pass ? "PASS" : "FAIL"}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        </div>
      `;
    }

    stage.innerHTML = `
      ${stepperHtml}

      <div class="card">
        <div class="card-header">
          <div>
            <div class="btn-row" style="gap:6px; margin-bottom:6px;">
              <span class="badge badge-purple">${escapeHtml(lesson.level)}</span>
              <span class="badge badge-cyan">⏱ 約 ${escapeHtml(lesson.duration)}</span>
              ${isDone ? `<span class="badge badge-green">✅ 本關已完成</span>` : `<span class="badge badge-accent">進行中</span>`}
            </div>
            <h3 style="font-size:19px;">第 ${lesson.stepNum} 關：${escapeHtml(lesson.title)}</h3>
          </div>
        </div>

        <!-- STEP 1: Plain-language story & metaphors -->
        <div class="guided-section">
          <div class="guided-step-badge">STEP 1 &bull; 1 分鐘白話建立直覺</div>
          <p class="mt-12 mb-16" style="font-size:15px;">${escapeHtml(lesson.story)}</p>
          <div class="grid grid-2">
            ${lesson.metaphors.map(m => `
              <div class="metaphor-card">
                <div class="metaphor-icon">${m.icon}</div>
                <div>
                  <strong>${escapeHtml(m.name)}</strong>
                  <p class="small muted" style="margin-top:3px;">${escapeHtml(m.desc)}</p>
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- STEP 2: Interactive Hands-on Practice -->
        ${practiceHtml}

        <!-- STEP 3: 1-Question Quick Check -->
        <div class="guided-section">
          <div class="guided-step-badge">STEP 3 &bull; 1 題過關確認（做完 Step 2 + Step 3 即自動解鎖進度！）</div>
          <p class="mt-12 mb-12"><strong>${escapeHtml(lesson.quiz.question)}</strong></p>
          <div class="options-list">
            ${lesson.quiz.options.map((opt, idx) => {
              let cls = "";
              if (qDone) {
                if (idx === lesson.quiz.answer) cls = "correct";
                else if (idx === qSelected) cls = "wrong";
              } else if (idx === qSelected) {
                cls = "selected";
              }
              return `
                <button class="option-item ${cls}" data-quiz-opt="${idx}">
                  <span class="option-letter">${["A", "B", "C", "D"][idx]}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="btn-row mt-12">
            <button class="btn btn-success" id="btn-check-quiz">🎯 送出過關確認</button>
          </div>

          ${qDone ? `
            <div class="explanation-box">
              <h4>${qCorrect ? "✅ 答對了！" : "❌ 再試一次也沒關係！"}</h4>
              <p class="muted">${escapeHtml(lesson.quiz.explain)}</p>
            </div>
          ` : ""}
        </div>

        <!-- Completion / Next Step Footer -->
        ${isDone ? `
          <div class="resume-banner mt-16" style="margin-bottom:0;">
            <div>
              <strong>🎉 第 ${lesson.stepNum} 關通關完成！</strong>
              <p class="small muted" style="margin-top:4px;">${escapeHtml(lesson.nextTip)}</p>
            </div>
            <div class="btn-row">
              ${nextLesson
                ? `<button class="btn btn-primary" id="btn-next-lesson">➡ 前往第 ${nextLesson.stepNum} 關：${escapeHtml(nextLesson.title.slice(0, 14))}...</button>`
                : `<button class="btn btn-primary" id="btn-go-labs">🧪 進入四大實作沙盒</button>
                   <button class="btn btn-secondary" id="btn-go-exam">📝 試寫 5 題模擬練習</button>`}
            </div>
          </div>
        ` : ""}
      </div>
    `;

    // Bind Stepper clicks
    stage.querySelectorAll("[data-lesson]").forEach(btn => {
      btn.addEventListener("click", () => {
        currentLessonId = btn.dataset.lesson;
        const target = lessons.find(l => l.id === currentLessonId);
        saveGuidedProgress(target);
        render(rootContainer);
      });
    });

    // Bind Matching practice chips
    stage.querySelectorAll("[data-match-item]").forEach(btn => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.matchItem);
        const o = Number(btn.dataset.matchOpt);
        pState[i] = o;
        saveGuidedProgress(lesson);
        render(rootContainer);
      });
    });

    // Bind Mini-IAM dropdowns
    stage.querySelectorAll("[data-iam-field]").forEach(sel => {
      sel.addEventListener("change", () => {
        pState[sel.dataset.iamField] = sel.value;
        saveGuidedProgress(lesson);
        render(rootContainer);
      });
    });

    // Bind Check Practice
    const checkPracticeBtn = stage.querySelector("#btn-check-practice");
    if (checkPracticeBtn) {
      checkPracticeBtn.addEventListener("click", () => {
        if (lesson.practice.type === "matching") {
          const unanswered = lesson.practice.items.some((_, idx) => pState[idx] === undefined);
          if (unanswered) {
            window.AWS_PREP.App.toast("請先把每一題都選一個答案再驗證喔！");
            return;
          }
          const details = lesson.practice.items.map((item, idx) => ({
            pass: pState[idx] === item.answer
          }));
          const passed = details.every(d => d.pass);
          practiceChecked[lesson.id] = { passed, details };
          if (passed) {
            window.AWS_PREP.App.toast("🎉 實作挑戰全對！繼續完成下方 Step 3 即可通關！");
          } else {
            window.AWS_PREP.App.toast("有幾題可以調整，看看提示改選後再按一次驗證！");
          }
        } else if (lesson.practice.type === "mini-iam") {
          const res = evaluateMiniIam(pState);
          practiceChecked[lesson.id] = res;
          if (res.passed) {
            window.AWS_PREP.App.toast("🎉 門禁卡測試 3/3 全過！你剛寫出了符合最小權限的 AWS Policy！");
          } else {
            window.AWS_PREP.App.toast("門禁卡還有一點漏洞，看看哪個場景 FAIL 再調一下下拉選單！");
          }
        }
        maybeCompleteLesson(lesson, rootContainer);
      });
    }

    // Bind Quiz selection
    stage.querySelectorAll("[data-quiz-opt]").forEach(btn => {
      btn.addEventListener("click", () => {
        quizSel[lesson.id] = Number(btn.dataset.quizOpt);
        quizChecked[lesson.id] = false;
        render(rootContainer);
      });
    });

    // Bind Quiz check
    stage.querySelector("#btn-check-quiz").addEventListener("click", () => {
      if (quizSel[lesson.id] === undefined) {
        window.AWS_PREP.App.toast("請先選擇一個選項！");
        return;
      }
      quizChecked[lesson.id] = true;
      const isRight = quizSel[lesson.id] === lesson.quiz.answer;
      if (isRight && (!practiceChecked[lesson.id] || !practiceChecked[lesson.id].passed)) {
        window.AWS_PREP.App.toast("✅ 確認題答對了！別忘了把上方 Step 2 實作驗證通過就能正式通關！");
      }
      maybeCompleteLesson(lesson, rootContainer);
    });

    const nextBtn = stage.querySelector("#btn-next-lesson");
    if (nextBtn && nextLesson) {
      nextBtn.addEventListener("click", () => {
        currentLessonId = nextLesson.id;
        saveGuidedProgress(nextLesson);
        render(rootContainer);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    const goLabs = stage.querySelector("#btn-go-labs");
    if (goLabs) goLabs.addEventListener("click", () => window.AWS_PREP.App.navigate("labs"));
    const goExam = stage.querySelector("#btn-go-exam");
    if (goExam) goExam.addEventListener("click", () => window.AWS_PREP.App.navigate("exam"));
  }

  function renderGlossary(stage, track) {
    const q = glossaryQuery.trim().toLowerCase();
    const list = window.AWS_PREP.GUIDED.glossary
      .filter(g => {
        if (!q) return true;
        return g.term.toLowerCase().includes(q) || g.plain.toLowerCase().includes(q);
      })
      .sort((a, b) => (a.track === track ? -1 : 1) - (b.track === track ? -1 : 1));

    stage.innerHTML = `
      <div class="filter-bar">
        <input type="text" class="input" id="glossary-search" placeholder="輸入看不懂的 AWS 英文名詞（例如：VPC、IAM、443、RAG、OOM、JSON...）" value="${escapeHtml(glossaryQuery)}" />
      </div>
      <div class="grid grid-2">
        ${list.map(g => `
          <div class="card card-compact">
            <div class="card-header" style="margin-bottom:6px;">
              <strong>${escapeHtml(g.term)}</strong>
              <span class="badge ${g.track === "SAA" ? "badge-blue" : "badge-purple"}">${g.track}</span>
            </div>
            <p class="muted">${escapeHtml(g.plain)}</p>
          </div>
        `).join("")}
      </div>
    `;

    const input = stage.querySelector("#glossary-search");
    input.addEventListener("input", e => {
      glossaryQuery = e.target.value;
      renderGlossary(stage, track);
      const ref = stage.querySelector("#glossary-search");
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });
  }

  return { render, applyResume };
})();
