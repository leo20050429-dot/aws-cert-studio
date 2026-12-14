window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.KnowledgeView = (function () {
  let activeDomain = "ALL";
  let searchQuery = "";
  let onlyUnmastered = false;

  // Flashcards & Comparison sub-view state
  let fcSubTab = "cards"; // cards | tables
  let fcDomain = "ALL";
  let fcIndex = 0;
  let fcFlipped = false;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderKnowledge(container) {
    const store = window.AWS_PREP.Store;
    const kn = store.getKnowledge();
    const mastered = store.getState().masteredTopics || {};

    if (activeDomain !== "ALL" && !kn.domains.some(d => d.id === activeDomain)) {
      activeDomain = "ALL";
    }

    const q = searchQuery.trim().toLowerCase();
    const filtered = kn.topics.filter(t => {
      if (activeDomain !== "ALL" && t.domainId !== activeDomain) return false;
      if (onlyUnmastered && mastered[t.id]) return false;
      if (!q) return true;
      const hay = [t.title, t.core, t.takeaway, ...t.services, ...t.specs, ...t.traps].join(" ").toLowerCase();
      return hay.includes(q);
    });

    const totalDone = kn.topics.filter(t => mastered[t.id]).length;
    const pct = Math.round((totalDone / (kn.topics.length || 1)) * 100);

    container.innerHTML = `
      <div class="card card-compact mb-16">
        <div class="card-header" style="margin-bottom:8px;">
          <div class="card-title">📚 ${escapeHtml(kn.certCode)} 官方考綱知識準備</div>
          <span class="badge badge-green">已精熟 ${totalDone} / ${kn.topics.length} 個核心單元 (${pct}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill green" style="width:${pct}%"></div></div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeDomain === "ALL" ? "active" : ""}" data-domain="ALL">全部領域 (${kn.topics.length})</button>
        ${kn.domains.map(d => {
          const cnt = kn.topics.filter(t => t.domainId === d.id).length;
          return `<button class="tab-btn ${activeDomain === d.id ? "active" : ""}" data-domain="${d.id}">${escapeHtml(d.code)} (${d.weight}%) &bull; ${cnt}</button>`;
        }).join("")}
      </div>

      <div class="filter-bar">
        <input type="text" class="input" id="kn-search" placeholder="搜尋 AWS 服務、考點關鍵字（例如：S3、NACL、SageMaker、RAG、Spot...）" value="${escapeHtml(searchQuery)}" />
        <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
          <input type="checkbox" id="kn-unmastered" ${onlyUnmastered ? "checked" : ""} /> 只看尚未精熟
        </label>
      </div>

      ${filtered.length === 0 ? `
        <div class="card" style="text-align:center; padding:36px;">
          <p class="muted">找不到符合條件的單元，請清除搜尋條件試試。</p>
        </div>
      ` : filtered.map(t => {
        const domainObj = kn.domains.find(d => d.id === t.domainId);
        const isDone = Boolean(mastered[t.id]);
        return `
          <article class="topic-card ${isDone ? "mastered" : ""}">
            <div class="topic-head">
              <div>
                <div class="btn-row" style="gap:6px; margin-bottom:6px;">
                  <span class="badge badge-blue">${escapeHtml(domainObj ? domainObj.code : "")}</span>
                  ${t.services.map(s => `<span class="badge badge-accent">${escapeHtml(s)}</span>`).join("")}
                </div>
                <h3 class="topic-title">${escapeHtml(t.title)}</h3>
              </div>
              <button class="btn btn-sm ${isDone ? "btn-success" : "btn-secondary"}" data-toggle-topic="${t.id}">
                ${isDone ? "✅ 已精熟" : "⬜ 標記精熟"}
              </button>
            </div>

            <div class="topic-grid">
              <div class="topic-box">
                <h5>🧠 核心架構觀念</h5>
                <p>${escapeHtml(t.core)}</p>
              </div>
              <div class="topic-box spec">
                <h5>📐 必考規格與重點細節</h5>
                <ul>${t.specs.map(s => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
              </div>
              <div class="topic-box trap">
                <h5>⚠️ 考場常見陷阱（避坑！）</h5>
                <ul>${t.traps.map(tr => `<li>${escapeHtml(tr)}</li>`).join("")}</ul>
              </div>
              <div class="topic-box tip">
                <h5>⚡ 考場一秒判斷口訣</h5>
                <p><strong>${escapeHtml(t.takeaway)}</strong></p>
              </div>
            </div>
          </article>
        `;
      }).join("")}
    `;

    container.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        activeDomain = btn.dataset.domain;
        renderKnowledge(container);
      });
    });

    const searchEl = container.querySelector("#kn-search");
    searchEl.addEventListener("input", e => {
      searchQuery = e.target.value;
      renderKnowledge(container);
      const ref = container.querySelector("#kn-search");
      if (ref) {
        ref.focus();
        ref.setSelectionRange(ref.value.length, ref.value.length);
      }
    });

    container.querySelector("#kn-unmastered").addEventListener("change", e => {
      onlyUnmastered = e.target.checked;
      renderKnowledge(container);
    });

    container.querySelectorAll("[data-toggle-topic]").forEach(btn => {
      btn.addEventListener("click", () => {
        store.toggleTopicMastered(btn.dataset.toggleTopic);
        window.AWS_PREP.App.refreshTopbar();
        renderKnowledge(container);
      });
    });
  }

  function renderFlashcards(container) {
    const store = window.AWS_PREP.Store;
    const kn = store.getKnowledge();
    const levels = store.getState().flashcardLevels || {};

    if (fcDomain !== "ALL" && !kn.domains.some(d => d.id === fcDomain)) {
      fcDomain = "ALL";
    }

    const cards = kn.flashcards.filter(c => fcDomain === "ALL" || c.domainId === fcDomain);
    if (fcIndex >= cards.length) fcIndex = 0;
    const card = cards[fcIndex];
    const masteredCnt = kn.flashcards.filter(c => levels[c.id] === 3).length;

    container.innerHTML = `
      <div class="tabs">
        <button class="tab-btn ${fcSubTab === "cards" ? "active" : ""}" data-fc-tab="cards">🃏 互動記憶閃卡 (${masteredCnt}/${kn.flashcards.length} 精熟)</button>
        <button class="tab-btn ${fcSubTab === "tables" ? "active" : ""}" data-fc-tab="tables">📊 易混淆服務對照表 (${kn.comparisons.length} 張表)</button>
      </div>
      <div id="fc-body"></div>
    `;

    container.querySelectorAll("[data-fc-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        fcSubTab = btn.dataset.fcTab;
        renderFlashcards(container);
      });
    });

    const body = container.querySelector("#fc-body");
    if (fcSubTab === "tables") {
      body.innerHTML = kn.comparisons.map(tbl => `
        <div class="card mb-16">
          <div class="card-title mb-12">📌 ${escapeHtml(tbl.title)}</div>
          <div class="table-wrap">
            <table class="comp-table">
              <thead>
                <tr>${tbl.headers.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr>
              </thead>
              <tbody>
                ${tbl.rows.map(row => `<tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `).join("");
      return;
    }

    if (!card) {
      body.innerHTML = `<div class="card"><p class="muted">此領域目前沒有閃卡。</p></div>`;
      return;
    }

    const domainObj = kn.domains.find(d => d.id === card.domainId);
    const lvl = levels[card.id] || 0;
    const lvlBadge = lvl === 3
      ? `<span class="badge badge-green">完全掌握</span>`
      : lvl === 2
      ? `<span class="badge badge-accent">有點模糊</span>`
      : lvl === 1
      ? `<span class="badge badge-red">需要加強</span>`
      : `<span class="badge badge-blue">尚未評分</span>`;

    body.innerHTML = `
      <div class="filter-bar" style="justify-content:center;">
        <select class="select" id="fc-domain-select">
          <option value="ALL" ${fcDomain === "ALL" ? "selected" : ""}>全部領域 (${kn.flashcards.length} 張)</option>
          ${kn.domains.map(d => `<option value="${d.id}" ${fcDomain === d.id ? "selected" : ""}>${escapeHtml(d.code)} — ${escapeHtml(d.name)}</option>`).join("")}
        </select>
        <button class="btn btn-secondary btn-sm" id="fc-shuffle">🔀 隨機抽一張</button>
      </div>

      <div class="flashcard-stage">
        <div class="card-header" style="margin-bottom:10px;">
          <span class="muted">第 <strong>${fcIndex + 1}</strong> / ${cards.length} 張 &bull; ${escapeHtml(domainObj ? domainObj.code : "")}</span>
          ${lvlBadge}
        </div>

        <div class="flashcard-card" id="fc-card-face" role="button" tabindex="0" title="點擊翻轉查看解答">
          <div class="flashcard-face-label">${fcFlipped ? "✅ 考點解答與解析" : "❓ 考點快問（點擊卡片翻面）"}</div>
          <div class="flashcard-body ${fcFlipped ? "answer" : ""}">${escapeHtml(fcFlipped ? card.a : card.q)}</div>
          <div class="small muted">${fcFlipped ? "請根據熟悉度在下方評分（間隔重複記憶）" : "先在腦中想出 AWS 服務名稱，再點擊翻面核對！"}</div>
        </div>

        <div class="btn-row mt-16" style="justify-content:space-between;">
          <button class="btn btn-secondary" id="fc-prev">⬅ 上一張</button>
          <div class="btn-row">
            <button class="btn btn-danger btn-sm" data-rate="1">😵 忘記了</button>
            <button class="btn btn-secondary btn-sm" data-rate="2">🤔 有點模糊</button>
            <button class="btn btn-success btn-sm" data-rate="3">🔥 完全掌握</button>
          </div>
          <button class="btn btn-primary" id="fc-next">下一張 ➡</button>
        </div>
      </div>
    `;

    body.querySelector("#fc-domain-select").addEventListener("change", e => {
      fcDomain = e.target.value;
      fcIndex = 0;
      fcFlipped = false;
      renderFlashcards(container);
    });

    body.querySelector("#fc-shuffle").addEventListener("click", () => {
      fcIndex = Math.floor(Math.random() * cards.length);
      fcFlipped = false;
      renderFlashcards(container);
    });

    const cardEl = body.querySelector("#fc-card-face");
    const flip = () => {
      fcFlipped = !fcFlipped;
      renderFlashcards(container);
    };
    cardEl.addEventListener("click", flip);
    cardEl.addEventListener("keydown", e => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flip();
      }
    });

    body.querySelector("#fc-prev").addEventListener("click", () => {
      fcIndex = (fcIndex - 1 + cards.length) % cards.length;
      fcFlipped = false;
      renderFlashcards(container);
    });

    body.querySelector("#fc-next").addEventListener("click", () => {
      fcIndex = (fcIndex + 1) % cards.length;
      fcFlipped = false;
      renderFlashcards(container);
    });

    body.querySelectorAll("[data-rate]").forEach(btn => {
      btn.addEventListener("click", () => {
        store.setFlashcardLevel(card.id, Number(btn.dataset.rate));
        window.AWS_PREP.App.refreshTopbar();
        fcIndex = (fcIndex + 1) % cards.length;
        fcFlipped = false;
        renderFlashcards(container);
      });
    });
  }

  return { renderKnowledge, renderFlashcards };
})();
