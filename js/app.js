window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.App = (function () {
  let currentView = "dashboard"; // dashboard | knowledge | flashcards | exam | labs

  const VIEW_TITLES = {
    dashboard: "總覽儀表板",
    knowledge: "考試知識準備",
    flashcards: "記憶閃卡與服務對照表",
    exam: "模擬考與錯題本",
    labs: "實作練習沙盒"
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    const host = document.getElementById("toast-container");
    if (!host) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function applyTheme(theme) {
    document.body.classList.remove("theme-dark", "theme-light");
    document.body.classList.add(theme === "light" ? "theme-light" : "theme-dark");
    const icon = document.getElementById("theme-icon");
    const lbl = document.getElementById("theme-label");
    if (icon && lbl) {
      icon.textContent = theme === "light" ? "🌙" : "☀️";
      lbl.textContent = theme === "light" ? "深色模式" : "淺色模式";
    }
  }

  function refreshTopbar() {
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const kn = store.getKnowledge();
    const ready = store.computeReadiness();
    const mistakeCnt = store.getMistakeCountForTrack();

    document.getElementById("view-title").textContent = VIEW_TITLES[currentView] || "AWS Cert Studio";
    document.getElementById("active-cert-badge").textContent = `${kn.certCode} ${kn.certName.replace("AWS Certified ", "")}`;
    document.getElementById("stat-streak").textContent = String(st.streak || 1);
    document.getElementById("stat-readiness").textContent = ready.percent + "%";

    const badge = document.getElementById("nav-mistake-badge");
    if (mistakeCnt > 0) {
      badge.hidden = false;
      badge.textContent = String(mistakeCnt);
    } else {
      badge.hidden = true;
    }

    document.querySelectorAll(".track-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.track === st.activeTrack);
    });
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
  }

  function navigate(view) {
    if (currentView === "exam" && view !== "exam") {
      window.AWS_PREP.ExamView.stopTimer();
    }
    currentView = view;
    document.getElementById("sidebar").classList.remove("open");
    renderCurrentView();
  }

  function renderCurrentView() {
    refreshTopbar();
    const container = document.getElementById("main-content");
    if (currentView === "dashboard") renderDashboard(container);
    else if (currentView === "knowledge") window.AWS_PREP.KnowledgeView.renderKnowledge(container);
    else if (currentView === "flashcards") window.AWS_PREP.KnowledgeView.renderFlashcards(container);
    else if (currentView === "exam") window.AWS_PREP.ExamView.render(container);
    else if (currentView === "labs") window.AWS_PREP.LabsView.render(container);
  }

  function renderDashboard(container) {
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const track = st.activeTrack;
    const kn = store.getKnowledge(track);
    const ready = store.computeReadiness(track);
    const allQ = store.getQuestions(track);
    const mistakeCnt = store.getMistakeCountForTrack(track);
    const masteredTopics = st.masteredTopics || {};

    container.innerHTML = `
      <section class="hero-banner mb-16">
        <div>
          <div class="badge badge-accent mb-12">零經費全套備考工作站 &bull; ${escapeHtml(kn.certCode)}</div>
          <h3>歡迎回來！你的 ${escapeHtml(kn.certCode)} 備考進度：${ready.percent}%</h3>
          <p class="muted">
            ${track === "SAA"
              ? "先穩穩拿下 SAA-C03 雲端架構師地基（考過後 AWS 會送 50% 折扣券），接著無縫銜接 MLA-C02 深度學習與 ML 工程師！"
              : "MLA-C02 專攻 SageMaker AI、深度學習分散式訓練、Foundation Model / RAG 與 MLOps，搭配下方四大模組反覆演練！"}
          </p>
        </div>
        <div class="btn-row">
          <button class="btn btn-primary" data-go="knowledge">📚 讀考點講義</button>
          <button class="btn btn-secondary" data-go="exam">📝 馬上刷模擬題</button>
          <button class="btn btn-secondary" data-go="labs">🧪 進入實作沙盒</button>
        </div>
      </section>

      <section class="grid grid-4 mb-16">
        <div class="kpi-card">
          <div class="kpi-label">📚 核心單元精熟度</div>
          <div class="kpi-value">${ready.topicsDone} / ${ready.topicsTotal}</div>
          <div class="kpi-sub">涵蓋全部 4 大官方領域</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">🃏 閃卡完全掌握</div>
          <div class="kpi-value">${ready.cardsMastered} / ${ready.cardsTotal}</div>
          <div class="kpi-sub">含 ${kn.comparisons.length} 張高頻服務對照表</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">📝 模擬考最高分</div>
          <div class="kpi-value">${ready.bestScaled !== null ? ready.bestScaled : "—"}</div>
          <div class="kpi-sub">題庫共 ${allQ.length} 題 &bull; 待消滅錯題 ${mistakeCnt} 題</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">🧪 本證照實作完成</div>
          <div class="kpi-value">${ready.labDone} / ${ready.labTotal}</div>
          <div class="kpi-sub">IAM / VPC / 架構設計 / CLI</div>
        </div>
      </section>

      <div class="grid grid-2">
        <section class="card">
          <div class="card-header">
            <div class="card-title">🎯 ${escapeHtml(kn.certCode)} 四大官方領域掌握度</div>
            <span class="badge badge-blue">及格 720 / 1000</span>
          </div>
          ${kn.domains.map(d => {
            const dTopics = kn.topics.filter(t => t.domainId === d.id);
            const dDone = dTopics.filter(t => masteredTopics[t.id]).length;
            const dPct = Math.round((dDone / (dTopics.length || 1)) * 100);
            return `
              <div class="domain-row">
                <div class="domain-row-head">
                  <span><strong>${escapeHtml(d.code)} (${d.weight}%)</strong> — ${escapeHtml(d.name)}</span>
                  <span>${dDone}/${dTopics.length} (${dPct}%)</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill ${dPct === 100 ? "green" : ""}" style="width:${dPct}%"></div>
                </div>
              </div>
            `;
          }).join("")}
        </section>

        <section class="card">
          <div class="card-title mb-12">🗺️ 零經費 4 週通關實戰流程</div>
          <div class="roadmap-step">
            <div class="roadmap-num">1</div>
            <div>
              <strong>吃透考綱知識（搭配免費 Skill Builder Plan）</strong>
              <p class="small muted">逐單元閱讀「考試知識準備」，特別背熟紅色『考場常見陷阱』並勾選已精熟。</p>
            </div>
          </div>
          <div class="roadmap-step">
            <div class="roadmap-num">2</div>
            <div>
              <strong>零風險本機實作（免綁信用卡、零帳單）</strong>
              <p class="small muted">在「實作練習沙盒」親手修完 IAM Policy、VPC 封包追蹤、架構選型與 AWS CLI 指令。</p>
            </div>
          </div>
          <div class="roadmap-step">
            <div class="roadmap-num">3</div>
            <div>
              <strong>閃卡速記＋對照表破除混淆</strong>
              <p class="small muted">通勤或零碎時間刷閃卡，把易搞混的服務差異（如 SG vs NACL、4 種 SageMaker 端點）印進腦中。</p>
            </div>
          </div>
          <div class="roadmap-step" style="margin-bottom:0;">
            <div class="roadmap-num">4</div>
            <div>
              <strong>計時模擬考＋清空錯題本</strong>
              <p class="small muted">開啟「正式模擬考（含 ESL +30 分鐘比例）」練手感，將錯題本全部消滅並穩定突破 800 分！</p>
            </div>
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.go));
    });
  }

  function setupModal() {
    const modal = document.getElementById("data-modal");
    const openBtn = document.getElementById("btn-data-modal");
    const closeBtn = document.getElementById("btn-close-modal");
    const statusEl = document.getElementById("custom-q-status");
    const store = window.AWS_PREP.Store;

    function updateCustomCount() {
      const st = store.getState();
      const s = (st.customQuestions.SAA || []).length;
      const m = (st.customQuestions.MLA || []).length;
      statusEl.textContent = `目前已匯入自訂題目：SAA-C03 (${s} 題)、MLA-C02 (${m} 題)`;
    }

    openBtn.addEventListener("click", () => {
      updateCustomCount();
      modal.hidden = false;
    });

    closeBtn.addEventListener("click", () => {
      modal.hidden = true;
    });

    modal.addEventListener("click", e => {
      if (e.target === modal) modal.hidden = true;
    });

    document.getElementById("btn-export-progress").addEventListener("click", () => {
      const blob = new Blob([store.exportJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `aws-cert-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast("已下載學習進度備份檔！");
    });

    document.getElementById("input-import-progress").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          store.importJson(reader.result);
          applyTheme(store.getState().theme);
          renderCurrentView();
          updateCustomCount();
          toast("✅ 學習進度還原成功！");
        } catch (err) {
          toast("❌ 還原失敗：" + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("btn-download-template").addEventListener("click", () => {
      const sample = [
        {
          id: "CUSTOM-001",
          domainId: store.getState().activeTrack === "MLA" ? "mla-d1" : "saa-d1",
          difficulty: "中",
          multiSelect: false,
          stem: "（範例題）在此填入你的 AWS 情境題幹...",
          options: ["選項 A 內容", "選項 B 內容（正解）", "選項 C 內容", "選項 D 內容"],
          answers: [1],
          keywords: ["關鍵字1", "關鍵字2"],
          summary: "在此填入核心考點解析。",
          rationales: ["選項 A 錯誤原因", "選項 B 正確原因", "選項 C 錯誤原因", "選項 D 錯誤原因"]
        }
      ];
      const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "aws-custom-questions-template.json";
      a.click();
      URL.revokeObjectURL(url);
      toast("已下載自訂題庫 JSON 範本！");
    });

    document.getElementById("input-import-questions").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const track = store.getState().activeTrack;
          const added = store.importCustomQuestions(track, parsed);
          updateCustomCount();
          renderCurrentView();
          toast(`✅ 成功匯入 ${added} 題自訂題目到 ${track === "MLA" ? "MLA-C02" : "SAA-C03"} 題庫！`);
        } catch (err) {
          toast("❌ 匯入失敗：" + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("btn-reset-progress").addEventListener("click", () => {
      if (confirm("確定要清空目前所有熟練度、閃卡進度、模擬考紀錄與實作紀錄嗎？（自訂題庫會保留）")) {
        store.resetProgress();
        renderCurrentView();
        modal.hidden = true;
        toast("已重置所有學習進度。");
      }
    });
  }

  function init() {
    const store = window.AWS_PREP.Store;
    applyTheme(store.getState().theme);

    document.querySelectorAll(".track-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        store.setTrack(btn.dataset.track);
        renderCurrentView();
        toast(`已切換備考目標：${btn.dataset.track === "SAA" ? "SAA-C03 雲端架構師" : "MLA-C02 ML / 深度學習工程師"}`);
      });
    });

    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.view));
    });

    document.getElementById("btn-theme-toggle").addEventListener("click", () => {
      const t = store.toggleTheme();
      applyTheme(t);
    });

    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    setupModal();
    renderCurrentView();
  }

  document.addEventListener("DOMContentLoaded", init);

  return { navigate, refreshTopbar, toast };
})();
