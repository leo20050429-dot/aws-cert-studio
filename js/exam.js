window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.ExamView = (function () {
  // Active runtime session (synced to Store.inProgressExam while unfinished)
  let session = null; // null = lobby view
  let timerHandle = null;

  // Lobby config
  let cfgMode = "practice"; // practice | timed | mistakes | bookmarks
  let cfgDomain = "ALL";
  let cfgCount = 15;
  let cfgEslExtra = true; // ESL +30 min equivalent scaling

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stopTimer() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function isAnswerCorrect(q, userSel) {
    if (!Array.isArray(userSel) || userSel.length !== q.answers.length) return false;
    const s1 = [...q.answers].sort((a, b) => a - b);
    const s2 = [...userSel].sort((a, b) => a - b);
    return s1.every((v, i) => v === s2[i]);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function persistSessionSnapshot() {
    if (!session || session.submitted) return;
    const store = window.AWS_PREP.Store;
    const answeredTotal = Object.keys(session.userAnswers).filter(k => (session.userAnswers[k] || []).length > 0).length;
    const snapshot = {
      track: session.track,
      mode: session.mode,
      questionIds: session.questions.map(q => q.id),
      currentIndex: session.currentIndex,
      userAnswers: session.userAnswers,
      revealed: session.revealed,
      flagged: session.flagged,
      remainingSec: session.remainingSec,
      savedAt: new Date().toLocaleString("zh-TW", { hour12: false })
    };
    store.saveInProgressExam(session.track, snapshot);
    store.setLastActivity(
      "exam",
      `模擬考進行中（第 ${session.currentIndex + 1} / ${session.questions.length} 題，已答 ${answeredTotal} 題）`,
      { examInProgress: true },
      session.track
    );
  }

  function startTimerIfNeeded(container) {
    stopTimer();
    if (!session || session.submitted || session.mode !== "timed") return;
    let tickCount = 0;
    timerHandle = setInterval(() => {
      if (!session || session.submitted) {
        stopTimer();
        return;
      }
      session.remainingSec -= 1;
      tickCount += 1;
      const pill = document.getElementById("exam-timer-pill");
      if (pill) {
        pill.textContent = "⏱ " + formatTime(session.remainingSec);
        if (session.remainingSec <= 120) pill.classList.add("warning");
      }
      if (tickCount % 5 === 0) {
        persistSessionSnapshot();
      }
      if (session.remainingSec <= 0) {
        finishExam(container);
      }
    }, 1000);
  }

  function resumeSavedExam(container) {
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const snap = store.getInProgressExam(track);
    if (!snap || !Array.isArray(snap.questionIds) || snap.questionIds.length === 0) {
      return false;
    }
    const allQ = store.getQuestions(track);
    const byId = {};
    allQ.forEach(q => { byId[q.id] = q; });
    const restoredQs = snap.questionIds.map(id => byId[id]).filter(Boolean);
    if (restoredQs.length === 0) {
      store.clearInProgressExam(track);
      return false;
    }

    session = {
      track,
      mode: snap.mode || "practice",
      questions: restoredQs,
      currentIndex: Math.min(snap.currentIndex || 0, restoredQs.length - 1),
      userAnswers: snap.userAnswers || {},
      revealed: snap.revealed || {},
      flagged: snap.flagged || {},
      submitted: false,
      remainingSec: snap.remainingSec || restoredQs.length * 120,
      result: null
    };

    startTimerIfNeeded(container);
    window.AWS_PREP.App.refreshTopbar();
    if (container) render(container);
    return true;
  }

  function startExam(container) {
    const store = window.AWS_PREP.Store;
    const state = store.getState();
    const track = state.activeTrack;
    let pool = store.getQuestions(track);

    if (cfgMode === "mistakes") {
      pool = pool.filter(q => state.mistakes[q.id]);
    } else if (cfgMode === "bookmarks") {
      pool = pool.filter(q => state.bookmarks[q.id]);
    } else if (cfgDomain !== "ALL") {
      pool = pool.filter(q => q.domainId === cfgDomain);
    }

    if (pool.length === 0) {
      window.AWS_PREP.App.toast("目前篩選條件下沒有題目（例如錯題本或收藏夾為空）！");
      return;
    }

    const picked = shuffle(pool).slice(0, Math.min(cfgCount, pool.length));
    const secPerQ = cfgEslExtra ? 150 : 120;

    session = {
      track,
      mode: cfgMode,
      questions: picked,
      currentIndex: 0,
      userAnswers: {},
      revealed: {},
      flagged: {},
      submitted: false,
      remainingSec: picked.length * secPerQ,
      result: null
    };

    persistSessionSnapshot();
    startTimerIfNeeded(container);
    window.AWS_PREP.App.refreshTopbar();
    render(container);
  }

  function finishExam(container) {
    if (!session || session.submitted) return;
    stopTimer();
    const store = window.AWS_PREP.Store;
    const kn = store.getKnowledge(session.track);

    let correct = 0;
    const domainStats = {};
    kn.domains.forEach(d => {
      domainStats[d.id] = { code: d.code, name: d.name, correct: 0, total: 0 };
    });

    session.questions.forEach((q, idx) => {
      const sel = session.userAnswers[idx] || [];
      const ok = isAnswerCorrect(q, sel);
      if (!domainStats[q.domainId]) {
        domainStats[q.domainId] = { code: q.domainId, name: q.domainId, correct: 0, total: 0 };
      }
      domainStats[q.domainId].total += 1;
      if (ok) {
        correct += 1;
        domainStats[q.domainId].correct += 1;
        store.recordCorrectQuestion(q.id);
        if (session.mode === "mistakes") {
          store.clearMistake(q.id);
        }
      } else {
        store.recordMistake(q.id);
      }
      session.revealed[idx] = true;
    });

    const total = session.questions.length;
    const ratio = total ? correct / total : 0;
    const scaledScore = Math.round(100 + ratio * 900);
    const passed = scaledScore >= 720;

    session.submitted = true;
    session.result = { correct, total, scaledScore, passed, domainStats };

    store.clearInProgressExam(session.track);
    store.addExamHistory({
      id: "EX-" + Date.now(),
      track: session.track,
      mode: session.mode,
      date: new Date().toLocaleString("zh-TW", { hour12: false }),
      correct,
      total,
      scaledScore,
      passed,
      domainStats
    });
    store.setLastActivity("exam", `完成模擬考（${scaledScore} / 1000）`, { examInProgress: false }, session.track);

    window.AWS_PREP.App.refreshTopbar();
    render(container);
  }

  function render(container) {
    const store = window.AWS_PREP.Store;
    const activeTrack = store.getState().activeTrack;
    if (session && session.track !== activeTrack) {
      persistSessionSnapshot();
      stopTimer();
      session = null;
    }

    if (!session) {
      renderLobby(container);
    } else if (session.submitted && session.viewSummary !== false) {
      renderSummary(container);
    } else {
      renderRunner(container);
    }
  }

  function renderLobby(container) {
    const store = window.AWS_PREP.Store;
    const state = store.getState();
    const track = state.activeTrack;
    const kn = store.getKnowledge(track);
    const allQ = store.getQuestions(track);
    const mistakeCnt = allQ.filter(q => state.mistakes[q.id]).length;
    const bookmarkCnt = allQ.filter(q => state.bookmarks[q.id]).length;
    const solvedCnt = allQ.filter(q => state.answeredCorrectly[q.id]).length;
    const solvedPct = Math.round((solvedCnt / (allQ.length || 1)) * 100);
    const history = state.examHistory.filter(h => h.track === track);
    const savedExam = store.getInProgressExam(track);

    if (cfgDomain !== "ALL" && !kn.domains.some(d => d.id === cfgDomain)) {
      cfgDomain = "ALL";
    }

    let resumeExamHtml = "";
    if (savedExam && Array.isArray(savedExam.questionIds) && savedExam.questionIds.length > 0) {
      const answeredCount = Object.keys(savedExam.userAnswers || {}).filter(k => (savedExam.userAnswers[k] || []).length > 0).length;
      const examPct = Math.round((answeredCount / savedExam.questionIds.length) * 100);
      resumeExamHtml = `
        <div class="resume-banner">
          <div style="flex:1; min-width:240px;">
            <div class="badge badge-green mb-12" style="margin-bottom:6px;">⏸ 偵測到上次尚未完成的測驗（自動存檔）</div>
            <div><strong>目前停在第 ${(savedExam.currentIndex || 0) + 1} / ${savedExam.questionIds.length} 題</strong>（已作答 ${answeredCount} 題，完成 ${examPct}% &bull; 存檔於 ${escapeHtml(savedExam.savedAt || "")}）</div>
            <div class="progress-track mt-12" style="max-width:360px;"><div class="progress-fill green" style="width:${examPct}%"></div></div>
          </div>
          <div class="btn-row">
            <button class="btn btn-primary" id="btn-resume-saved-exam">▶ 從第 ${(savedExam.currentIndex || 0) + 1} 題繼續作答</button>
            <button class="btn btn-danger btn-sm" id="btn-discard-saved-exam">🗑️ 放棄重考</button>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      ${resumeExamHtml}

      <div class="card card-compact mb-16">
        <div class="card-header" style="margin-bottom:8px;">
          <div class="card-title">📝 ${escapeHtml(kn.certCode)} 題庫征服進度</div>
          <span class="badge badge-green">已答對過 ${solvedCnt} / ${allQ.length} 題 (${solvedPct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill green" style="width:${solvedPct}%"></div></div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="card-title mb-12">🚀 啟動新測驗 / 刷題訓練</div>
          <p class="muted mb-16">目前題庫共 <strong>${allQ.length}</strong> 題高度擬真情境題（含單選、複選與每個選項詳解；你也可在左下角「資料/題庫管理」匯入更多自訂題目）。</p>

          <div class="topic-box mb-12">
            <h5>1. 選擇練習模式</h5>
            <div class="btn-row" style="margin-top:6px;">
              <button class="tab-btn ${cfgMode === "practice" ? "active" : ""}" data-mode="practice">📖 練習模式（即時看詳解）</button>
              <button class="tab-btn ${cfgMode === "timed" ? "active" : ""}" data-mode="timed">⏱ 正式模擬考（倒數計時）</button>
              <button class="tab-btn ${cfgMode === "mistakes" ? "active" : ""}" data-mode="mistakes">🔥 錯題特訓 (${mistakeCnt})</button>
              <button class="tab-btn ${cfgMode === "bookmarks" ? "active" : ""}" data-mode="bookmarks">⭐ 收藏複習 (${bookmarkCnt})</button>
            </div>
          </div>

          ${(cfgMode === "practice" || cfgMode === "timed") ? `
            <div class="topic-box mb-12">
              <h5>2. 選擇出題範圍（Official Domains）</h5>
              <select class="select" id="exam-domain-sel" style="width:100%; margin-top:4px;">
                <option value="ALL" ${cfgDomain === "ALL" ? "selected" : ""}>全領域綜合隨機出題 (${allQ.length} 題)</option>
                ${kn.domains.map(d => {
                  const cnt = allQ.filter(q => q.domainId === d.id).length;
                  return `<option value="${d.id}" ${cfgDomain === d.id ? "selected" : ""}>${escapeHtml(d.code)} — ${escapeHtml(d.name)} (${cnt} 題)</option>`;
                }).join("")}
              </select>
            </div>
          ` : ""}

          <div class="topic-box mb-16">
            <h5>3. 題數與計時設定</h5>
            <div class="btn-row" style="margin-top:6px;">
              ${[5, 10, 15, allQ.length].filter((v, i, a) => a.indexOf(v) === i).map(n => `
                <button class="btn btn-sm ${cfgCount === n ? "btn-primary" : "btn-secondary"}" data-count="${n}">${n === allQ.length ? `全部 (${n} 題)` : `${n} 題`}</button>
              `).join("")}
            </div>
            ${cfgMode === "timed" ? `
              <label class="small muted" style="display:block; margin-top:10px; cursor:pointer;">
                <input type="checkbox" id="exam-esl-chk" ${cfgEslExtra ? "checked" : ""} />
                啟用 <strong>ESL +30 分鐘比例</strong>（比照非英語母語考生申請延長作答時間，每題 2.5 分鐘）
              </label>
            ` : ""}
          </div>

          <button class="btn btn-primary" id="btn-start-exam" style="width:100%; padding:12px; font-size:15px;">
            🚀 開始作答
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">📈 最近模擬考紀錄 (${escapeHtml(kn.certCode)})</div>
            <span class="badge badge-blue">及格線：720 / 1000</span>
          </div>
          ${history.length === 0 ? `
            <div style="padding:36px 12px; text-align:center;">
              <p class="muted">尚未有模擬考紀錄！建議先用「練習模式」做 5～10 題熟悉 AWS 題幹關鍵字。</p>
            </div>
          ` : `
            <div class="table-wrap">
              <table class="comp-table">
                <thead>
                  <tr><th>時間</th><th>模式</th><th>答對</th><th>換算分數</th><th>狀態</th></tr>
                </thead>
                <tbody>
                  ${history.slice(0, 8).map(h => `
                    <tr>
                      <td class="small">${escapeHtml(h.date)}</td>
                      <td><span class="badge badge-blue">${h.mode === "timed" ? "計時模考" : h.mode === "mistakes" ? "錯題特訓" : h.mode === "bookmarks" ? "收藏" : "練習"}</span></td>
                      <td>${h.correct} / ${h.total}</td>
                      <td><strong>${h.scaledScore}</strong></td>
                      <td><span class="badge ${h.passed ? "badge-green" : "badge-red"}">${h.passed ? "PASS" : "加強"}</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    const resumeBtn = container.querySelector("#btn-resume-saved-exam");
    if (resumeBtn) {
      resumeBtn.addEventListener("click", () => {
        resumeSavedExam(container);
        window.AWS_PREP.App.toast("▶ 已還原上次測驗進度與已作答選項！");
      });
    }

    const discardBtn = container.querySelector("#btn-discard-saved-exam");
    if (discardBtn) {
      discardBtn.addEventListener("click", () => {
        store.clearInProgressExam(track);
        window.AWS_PREP.App.refreshTopbar();
        renderLobby(container);
        window.AWS_PREP.App.toast("已清除暫存測驗。");
      });
    }

    container.querySelectorAll("[data-mode]").forEach(btn => {
      btn.addEventListener("click", () => {
        cfgMode = btn.dataset.mode;
        renderLobby(container);
      });
    });

    const domSel = container.querySelector("#exam-domain-sel");
    if (domSel) {
      domSel.addEventListener("change", e => {
        cfgDomain = e.target.value;
      });
    }

    container.querySelectorAll("[data-count]").forEach(btn => {
      btn.addEventListener("click", () => {
        cfgCount = Number(btn.dataset.count);
        renderLobby(container);
      });
    });

    const eslChk = container.querySelector("#exam-esl-chk");
    if (eslChk) {
      eslChk.addEventListener("change", e => {
        cfgEslExtra = e.target.checked;
      });
    }

    container.querySelector("#btn-start-exam").addEventListener("click", () => startExam(container));
  }

  function renderRunner(container) {
    const store = window.AWS_PREP.Store;
    const state = store.getState();
    const kn = store.getKnowledge(session.track);
    const idx = session.currentIndex;
    const q = session.questions[idx];
    const domainObj = kn.domains.find(d => d.id === q.domainId);
    const sel = session.userAnswers[idx] || [];
    const isRevealed = Boolean(session.revealed[idx] || session.submitted);
    const isBookmarked = Boolean(state.bookmarks[q.id]);
    const isFlagged = Boolean(session.flagged[idx]);
    const letters = ["A", "B", "C", "D", "E", "F"];

    const answeredTotal = Object.keys(session.userAnswers).filter(k => (session.userAnswers[k] || []).length > 0).length;
    const runPct = Math.round((answeredTotal / (session.questions.length || 1)) * 100);

    container.innerHTML = `
      <div class="exam-topbar">
        <div class="btn-row">
          <span class="badge badge-accent">${escapeHtml(kn.certCode)}</span>
          <span class="badge badge-blue">${session.submitted ? "詳解檢討模式" : session.mode === "timed" ? "正式計時模考" : "即時詳解練習"}</span>
          <span class="muted">第 <strong>${idx + 1}</strong> / ${session.questions.length} 題（已答 ${answeredTotal} 題 &bull; ${runPct}%）</span>
        </div>
        <div class="btn-row">
          ${session.mode === "timed" && !session.submitted ? `<span class="timer-pill ${session.remainingSec <= 120 ? "warning" : ""}" id="exam-timer-pill">⏱ ${formatTime(session.remainingSec)}</span>` : ""}
          ${session.submitted
            ? `<button class="btn btn-primary btn-sm" id="btn-back-summary">📊 回到成績分析</button>`
            : `<button class="btn btn-primary btn-sm" id="btn-submit-exam">✅ 交卷並計算分數</button>
               <button class="btn btn-secondary btn-sm" id="btn-pause-exam">⏸ 暫存離開</button>`}
          ${session.submitted ? `<button class="btn btn-secondary btn-sm" id="btn-exit-exam">離開</button>` : ""}
        </div>
      </div>

      <div class="progress-track mb-16"><div class="progress-fill blue" style="width:${runPct}%"></div></div>

      <div class="exam-layout">
        <div class="card">
          <div class="card-header" style="margin-bottom:8px;">
            <div class="btn-row" style="gap:6px;">
              <span class="badge badge-blue">${escapeHtml(domainObj ? domainObj.code : q.domainId)}</span>
              <span class="badge badge-purple">${q.multiSelect ? `複選 ${q.answers.length} 項` : "單選題"}</span>
              <span class="badge badge-cyan">難度：${escapeHtml(q.difficulty)}</span>
              <span class="small muted">${escapeHtml(q.id)}</span>
            </div>
            <div class="btn-row" style="gap:6px;">
              <button class="btn btn-sm ${isFlagged ? "btn-primary" : "btn-secondary"}" id="btn-flag-q">${isFlagged ? "🚩 已標記" : "🏳️ 標記檢查"}</button>
              <button class="btn btn-sm ${isBookmarked ? "btn-primary" : "btn-secondary"}" id="btn-bm-q">${isBookmarked ? "⭐ 已收藏" : "☆ 收藏"}</button>
            </div>
          </div>

          <div class="question-stem">${escapeHtml(q.stem)}</div>

          <div class="options-list">
            ${q.options.map((opt, oIdx) => {
              const isSelected = sel.includes(oIdx);
              const isAns = q.answers.includes(oIdx);
              let cls = "";
              if (isRevealed) {
                cls += " locked";
                if (isAns) cls += " correct";
                else if (isSelected && !isAns) cls += " wrong";
              } else if (isSelected) {
                cls += " selected";
              }
              return `
                <button class="option-item ${cls}" data-opt="${oIdx}">
                  <span class="option-letter">${letters[oIdx]}</span>
                  <span>${escapeHtml(opt)}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="btn-row mt-16" style="justify-content:space-between;">
            <button class="btn btn-secondary" id="btn-prev-q" ${idx === 0 ? "disabled" : ""}>⬅ 上一題</button>
            <div class="btn-row">
              ${!isRevealed && session.mode !== "timed" ? `<button class="btn btn-success" id="btn-check-q">🔍 確認答案並看詳解</button>` : ""}
              ${idx < session.questions.length - 1
                ? `<button class="btn btn-primary" id="btn-next-q">下一題 ➡</button>`
                : !session.submitted
                ? `<button class="btn btn-primary" id="btn-finish-bottom">✅ 完成並交卷</button>`
                : ""}
            </div>
          </div>

          ${isRevealed ? `
            <div class="explanation-box">
              <h4>${isAnswerCorrect(q, sel) ? "✅ 答對了！考點核心解析" : "❌ 答錯了！正確答案為：" + q.answers.map(i => letters[i]).join(", ")}</h4>
              ${q.keywords && q.keywords.length ? `
                <div class="btn-row mb-12" style="gap:6px;">
                  <span class="small muted">🔑 題幹關鍵字：</span>
                  ${q.keywords.map(k => `<span class="badge badge-accent">${escapeHtml(k)}</span>`).join("")}
                </div>
              ` : ""}
              <p>${escapeHtml(q.summary)}</p>
              <div class="opt-rationale">
                ${q.options.map((_, oIdx) => {
                  const isAns = q.answers.includes(oIdx);
                  const r = (q.rationales && q.rationales[oIdx]) || "";
                  if (!r) return "";
                  return `
                    <div class="opt-rationale-row ${isAns ? "is-right" : "is-wrong"}">
                      <strong>選項 ${letters[oIdx]}${isAns ? "（正解）" : ""}：</strong>${escapeHtml(r)}
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          ` : ""}
        </div>

        <aside class="card card-compact">
          <div class="card-title mb-12" style="font-size:14px;">🧭 題目導覽器</div>
          <div class="q-nav-grid">
            ${session.questions.map((item, i) => {
              const s = session.userAnswers[i] || [];
              let cls = "";
              if (i === idx) cls += " current";
              if (session.flagged[i]) cls += " flagged";
              if (session.revealed[i] || session.submitted) {
                cls += isAnswerCorrect(item, s) ? " graded-ok" : " graded-bad";
              } else if (s.length > 0) {
                cls += " answered";
              }
              return `<button class="q-nav-btn ${cls}" data-jump="${i}">${i + 1}</button>`;
            }).join("")}
          </div>
          <div class="small muted mt-16">
            <div>💾 作答進度會自動即時存檔</div>
            <div>🟠 橘點：標記待檢查</div>
            <div>🔵 藍底：已作答</div>
            <div>🟢 綠底：答對 / 🔴 紅底：答錯</div>
          </div>
        </aside>
      </div>
    `;

    container.querySelectorAll(".option-item").forEach(btn => {
      btn.addEventListener("click", () => {
        if (isRevealed) return;
        const oIdx = Number(btn.dataset.opt);
        if (!q.multiSelect) {
          session.userAnswers[idx] = [oIdx];
        } else {
          const cur = new Set(session.userAnswers[idx] || []);
          if (cur.has(oIdx)) cur.delete(oIdx);
          else {
            if (cur.size >= q.answers.length) {
              window.AWS_PREP.App.toast(`此複選題需選擇 ${q.answers.length} 項，請先取消其中一項再改選。`);
              return;
            }
            cur.add(oIdx);
          }
          session.userAnswers[idx] = Array.from(cur);
        }
        persistSessionSnapshot();
        window.AWS_PREP.App.refreshTopbar();
        renderRunner(container);
      });
    });

    const checkBtn = container.querySelector("#btn-check-q");
    if (checkBtn) {
      checkBtn.addEventListener("click", () => {
        const curSel = session.userAnswers[idx] || [];
        if (curSel.length === 0) {
          window.AWS_PREP.App.toast("請先選擇答案！");
          return;
        }
        session.revealed[idx] = true;
        if (isAnswerCorrect(q, curSel)) {
          store.recordCorrectQuestion(q.id);
          if (session.mode === "mistakes") store.clearMistake(q.id);
        } else {
          store.recordMistake(q.id);
        }
        persistSessionSnapshot();
        window.AWS_PREP.App.refreshTopbar();
        renderRunner(container);
      });
    }

    container.querySelector("#btn-flag-q").addEventListener("click", () => {
      session.flagged[idx] = !session.flagged[idx];
      persistSessionSnapshot();
      renderRunner(container);
    });

    container.querySelector("#btn-bm-q").addEventListener("click", () => {
      store.toggleBookmark(q.id);
      renderRunner(container);
    });

    container.querySelector("#btn-prev-q").addEventListener("click", () => {
      if (idx > 0) {
        session.currentIndex -= 1;
        persistSessionSnapshot();
        window.AWS_PREP.App.refreshTopbar();
        renderRunner(container);
      }
    });

    const nextBtn = container.querySelector("#btn-next-q");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        session.currentIndex += 1;
        persistSessionSnapshot();
        window.AWS_PREP.App.refreshTopbar();
        renderRunner(container);
      });
    }

    const submitTop = container.querySelector("#btn-submit-exam");
    const submitBot = container.querySelector("#btn-finish-bottom");
    if (submitTop) submitTop.addEventListener("click", () => { session.viewSummary = true; finishExam(container); });
    if (submitBot) submitBot.addEventListener("click", () => { session.viewSummary = true; finishExam(container); });

    const pauseBtn = container.querySelector("#btn-pause-exam");
    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        persistSessionSnapshot();
        stopTimer();
        session = null;
        window.AWS_PREP.App.refreshTopbar();
        window.AWS_PREP.App.toast("⏸ 已暫存目前測驗進度！下次可一鍵從這題繼續作答。");
        renderLobby(container);
      });
    }

    const backSummary = container.querySelector("#btn-back-summary");
    if (backSummary) {
      backSummary.addEventListener("click", () => {
        session.viewSummary = true;
        renderSummary(container);
      });
    }

    const exitBtn = container.querySelector("#btn-exit-exam");
    if (exitBtn) {
      exitBtn.addEventListener("click", () => {
        stopTimer();
        session = null;
        renderLobby(container);
      });
    }

    container.querySelectorAll("[data-jump]").forEach(btn => {
      btn.addEventListener("click", () => {
        session.currentIndex = Number(btn.dataset.jump);
        persistSessionSnapshot();
        window.AWS_PREP.App.refreshTopbar();
        renderRunner(container);
      });
    });
  }

  function renderSummary(container) {
    const res = session.result;
    const kn = window.AWS_PREP.Store.getKnowledge(session.track);
    const pct = Math.round((res.correct / (res.total || 1)) * 100);

    container.innerHTML = `
      <div class="card mb-16">
        <div style="display:flex; align-items:center; gap:24px; flex-wrap:wrap;">
          <div class="score-circle ${res.passed ? "" : "fail"}">
            <div class="score-num">${res.scaledScore}</div>
            <div class="small muted">/ 1000</div>
            <span class="badge ${res.passed ? "badge-green" : "badge-red"}" style="margin-top:6px;">
              ${res.passed ? "PASSED 🎉" : "繼續加油"}
            </span>
          </div>
          <div style="flex:1; min-width:240px;">
            <h3>${escapeHtml(kn.certCode)} 模擬考成績報告</h3>
            <p class="muted mt-12">
              本次共答對 <strong>${res.correct} / ${res.total}</strong> 題（正確率 <strong>${pct}%</strong>）。
              AWS Associate 官方及格標準為 <strong>720 / 1000</strong>。
              ${res.passed ? "表現很穩！建議把錯題檢討完，持續往 80%+ 邁進。" : "答錯的題目已自動加入你的「錯題本」，強烈建議逐題檢討選項解析後再重練一次！"}
            </p>
            <div class="btn-row mt-16">
              <button class="btn btn-primary" id="btn-review-all">🔍 逐題檢討詳解</button>
              <button class="btn btn-secondary" id="btn-new-exam">🔄 回到模擬考大廳</button>
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-title mb-16">📊 各官方領域（Domain）表現診斷</div>
        ${Object.values(res.domainStats).filter(d => d.total > 0).map(d => {
          const dp = Math.round((d.correct / d.total) * 100);
          return `
            <div class="domain-row">
              <div class="domain-row-head">
                <span><strong>${escapeHtml(d.code)}</strong> — ${escapeHtml(d.name)}</span>
                <span>${d.correct} / ${d.total} (${dp}%)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${dp >= 72 ? "green" : ""}" style="width:${dp}%"></div>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;

    container.querySelector("#btn-review-all").addEventListener("click", () => {
      session.viewSummary = false;
      session.currentIndex = 0;
      renderRunner(container);
    });

    container.querySelector("#btn-new-exam").addEventListener("click", () => {
      session = null;
      renderLobby(container);
    });
  }

  return { render, stopTimer, resumeSavedExam, persistSessionSnapshot };
})();
