window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.LabsView = (function () {
  let activeSubTab = "iam"; // iam | vpc | arch | cli
  let selectedIamId = null;
  let selectedVpcId = null;
  let selectedArchId = null;
  let selectedCliId = null;
  let lastTrackLoaded = null;
  let iamEditMode = "visual"; // visual | json
  let cliEditMode = "guided"; // guided | free
  const CLI_ONBOARD_KEY = "aws_cert_studio_cli_onboard_collapsed";
  let cliOnboardCollapsed = false;
  try {
    cliOnboardCollapsed = localStorage.getItem(CLI_ONBOARD_KEY) === "1";
  } catch (_) {}
  let cliWarmupStep = 0;
  const cliWarmupBuilt = { 0: [], 1: [], 2: [] };
  const cliWarmupDone = { 0: false, 1: false, 2: false };
  let showAllTracks = false;
  const ROLL_ID = "__ROLL__";
  const rolledLabs = { iam: null, vpc: null, arch: null, cli: null };
  const rolledSolvedIds = {};
  let rollDifficulty = "mixed";
  let aiGenerating = false;
  let showIamTestDetails = false;

  const iamDrafts = {};
  const iamLastResults = {};
  const vpcConfigs = {};
  const vpcTraces = {};
  const archSelections = {};
  const archEvaluations = {};
  const cliLogs = {};
  const cliHistory = {};
  const cliHistoryPos = {};
  const cliDraftInputs = {};
  const cliEditSlot = {};
  const cliShowAnatomy = {};
  const cliLastBadSlots = {};

  function syncLabCheckpoint() {
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    if (lastTrackLoaded !== track) {
      const cp = store.getCheckpoint("labs", track);
      activeSubTab = cp.subTab || "iam";
      if (cp.selectedId) {
        if (activeSubTab === "iam") selectedIamId = cp.selectedId;
        else if (activeSubTab === "vpc") selectedVpcId = cp.selectedId;
        else if (activeSubTab === "arch") selectedArchId = cp.selectedId;
        else if (activeSubTab === "cli") selectedCliId = cp.selectedId;
      }
      lastTrackLoaded = track;
    }
  }

  function applyResume(meta) {
    const store = window.AWS_PREP.Store;
    lastTrackLoaded = store.getState().activeTrack;
    if (!meta) return;
    if (meta.subTab) activeSubTab = meta.subTab;
    if (meta.labId) {
      if (activeSubTab === "iam") selectedIamId = meta.labId;
      else if (activeSubTab === "vpc") selectedVpcId = meta.labId;
      else if (activeSubTab === "arch") selectedArchId = meta.labId;
      else if (activeSubTab === "cli") selectedCliId = meta.labId;
    }
  }

  function recordLabProgress(subTab, lab) {
    if (!lab || lab.isRolled) return;
    const store = window.AWS_PREP.Store;
    store.saveCheckpoint("labs", { subTab, selectedId: lab.id });
    store.setLastActivity("labs", `實作沙盒：${lab.title}`, { subTab, labId: lab.id });
    window.AWS_PREP.App.refreshTopbar();
  }

  function completeLabOrRoll(subTab, lab, fixedToast, rollToast) {
    const store = window.AWS_PREP.Store;
    if (lab && lab.isRolled) {
      if (!rolledSolvedIds[lab.id]) {
        rolledSolvedIds[lab.id] = true;
        store.recordRollComplete(subTab);
      }
      window.AWS_PREP.App.toast(rollToast || "🎉 隨機實戰通關！按下「🎲 重新 Roll 一題」繼續挑戰！");
      return;
    }
    store.markLabComplete(lab.id);
    window.AWS_PREP.App.toast(fixedToast);
    window.AWS_PREP.App.refreshTopbar();
  }

  function ensureRolledLab(subTab, track) {
    if (!rolledLabs[subTab] || rolledLabs[subTab].track !== track) {
      rolledLabs[subTab] = window.AWS_PREP.LabGenerator.rollLocal(subTab, track, rollDifficulty);
    }
    return rolledLabs[subTab];
  }

  function renderRollSidebarItem(subTab, isActive) {
    const st = window.AWS_PREP.Store.getState();
    const tabSolved = (st.rollStats && st.rollStats.byTab && st.rollStats.byTab[subTab]) || 0;
    return `
      <button class="lab-list-item roll-item ${isActive ? "active" : ""}" data-id="${ROLL_ID}">
        <div class="lab-item-title">🎲 隨機抽題實戰（Roll 無限情境）</div>
        <div class="btn-row" style="gap:6px;">
          <span class="badge badge-purple">無限 Roll / AI</span>
          ${tabSolved > 0 ? `<span class="badge badge-green">已破 ${tabSolved} 題</span>` : ""}
        </div>
      </button>
    `;
  }

  function renderRollControlPanel(subTab, track, lab) {
    const gen = window.AWS_PREP.LabGenerator;
    const aiCfg = gen.loadAiConfig();
    const st = window.AWS_PREP.Store.getState();
    const totalRolled = (st.rollStats && st.rollStats.solved) || 0;
    const isSolvedNow = Boolean(rolledSolvedIds[lab.id]);
    const sourceLabel = lab.source === "gemini-api"
      ? "✨ Gemini API 即時生成"
      : lab.source === "ai-bridge"
      ? "🤖 AI 橋接匯入題"
      : "🎲 內建免費隨機出題機";
    const promptPreview = gen.buildAiPrompt(subTab, track, rollDifficulty);

    return `
      <div class="roll-control-panel">
        <div class="card-header" style="margin-bottom:10px;">
          <div class="btn-row" style="gap:8px; align-items:center;">
            <span class="roll-source-pill">${sourceLabel}</span>
            ${isSolvedNow ? `<span class="badge badge-green">✅ 本題已通關</span>` : `<span class="badge badge-accent">待解決情境</span>`}
          </div>
          <span class="small muted">🏆 隨機實戰累計通關：<strong>${totalRolled}</strong> 題（不影響固定課綱進度）</span>
        </div>

        <div class="btn-row" style="gap:8px; align-items:center;">
          <select class="select" id="roll-diff-select" style="padding:7px 10px; font-size:13px;">
            <option value="mixed" ${rollDifficulty === "mixed" ? "selected" : ""}>難度：隨機混合</option>
            <option value="入門" ${rollDifficulty === "入門" ? "selected" : ""}>難度：入門</option>
            <option value="中級" ${rollDifficulty === "中級" ? "selected" : ""}>難度：中級</option>
            <option value="進階" ${rollDifficulty === "進階" ? "selected" : ""}>難度：進階</option>
          </select>
          <button class="btn btn-primary btn-sm" id="btn-roll-local">🎲 重新 Roll 一題（免費離線）</button>
          <button class="btn btn-secondary btn-sm" id="btn-roll-gemini" ${aiGenerating ? "disabled" : ""}>${aiGenerating ? "⏳ Gemini 生成中..." : "✨ AI 一鍵生成新題（Gemini）"}</button>
          <button class="btn btn-secondary btn-sm" id="btn-copy-ai-prompt">🤖 複製指令連我出題</button>
        </div>

        <details class="ref-guide-drawer" id="roll-bridge-drawer">
          <summary class="ref-guide-summary">🤖 免費免 Key「連我出題」橋接：貼指令到 Antigravity 對話框 → 貼回 JSON 立即實作</summary>
          <div class="ref-guide-body">
            <p class="small muted mb-12">1️⃣ 按上方 <strong>「🤖 複製指令連我出題」</strong>，貼給 Antigravity（我）請我幫你出題 → 2️⃣ 把我回傳的 JSON 貼到下方，按 <strong>「📥 載入此題立即實作」</strong> 就能直接進真實引擎驗證！</p>
            <textarea id="roll-ai-json-input" class="textarea" style="width:100%; min-height:92px; font-family:var(--font-mono); font-size:12px;" placeholder="把 Antigravity / AI 回傳的題目 JSON 整段貼在這裡..."></textarea>
            <div class="btn-row mt-12">
              <button class="btn btn-success btn-sm" id="btn-import-ai-lab">📥 載入此題立即實作</button>
              <button class="btn btn-secondary btn-sm" id="btn-copy-prompt-inside">📋 再複製一次出題指令</button>
            </div>
            <details class="mt-12">
              <summary class="small muted" style="cursor:pointer;">👀 檢視完整 AI 出題指令內容（若無法自動複製可手動選取）</summary>
              <pre class="code-preview mt-12" style="max-height:160px; overflow:auto;">${escapeHtml(promptPreview)}</pre>
            </details>
          </div>
        </details>

        <details class="ref-guide-drawer" id="roll-apikey-drawer">
          <summary class="ref-guide-summary">⚙️ 選配：設定免費 Gemini API Key（網頁內一鍵直連 AI 出題） <span class="badge ${aiCfg.apiKey ? "badge-green" : "badge-blue"}" style="margin-left:6px;">${aiCfg.apiKey ? "已設定本機 Key" : "未設定"}</span></summary>
          <div class="ref-guide-body">
            <p class="small muted mb-12">API Key <strong>只存在你目前瀏覽器的本機儲存區</strong>，絕不會上傳 GitHub。可至 Google AI Studio 免費申請一組 Key。</p>
            <div class="btn-row mb-12" style="gap:8px;">
              <a class="btn btn-secondary btn-sm" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">🔑 前往 Google AI Studio 申請免費 Key</a>
              <select class="select" id="roll-gemini-model" style="padding:6px 10px; font-size:12.5px;">
                <option value="gemini-2.5-flash" ${aiCfg.model === "gemini-2.5-flash" ? "selected" : ""}>gemini-2.5-flash（推薦免費高速）</option>
                <option value="gemini-2.0-flash" ${aiCfg.model === "gemini-2.0-flash" ? "selected" : ""}>gemini-2.0-flash</option>
              </select>
            </div>
            <div class="btn-row" style="gap:8px;">
              <input type="password" class="input" id="roll-gemini-key-input" value="${escapeHtml(aiCfg.apiKey)}" placeholder="貼上 Gemini API Key (AIza...)" style="flex:1; min-width:200px;" autocomplete="off" />
              <button class="btn btn-primary btn-sm" id="btn-save-gemini-key">💾 儲存 Key</button>
              ${aiCfg.apiKey ? `<button class="btn btn-danger btn-sm" id="btn-clear-gemini-key">🗑️ 清除</button>` : ""}
            </div>
          </div>
        </details>
      </div>
    `;
  }

  function bindRollControlPanel(stage, subTab, track, rerenderFn) {
    const gen = window.AWS_PREP.LabGenerator;
    const diffSel = stage.querySelector("#roll-diff-select");
    if (diffSel) {
      diffSel.addEventListener("change", () => {
        rollDifficulty = diffSel.value;
        rerenderFn(stage, track);
      });
    }

    const rollBtn = stage.querySelector("#btn-roll-local");
    if (rollBtn) {
      rollBtn.addEventListener("click", () => {
        rolledLabs[subTab] = gen.rollLocal(subTab, track, rollDifficulty);
        window.AWS_PREP.App.toast("🎲 已抽出全新實戰情境！來挑戰看看！");
        rerenderFn(stage, track);
      });
    }

    const copyPrompt = () => {
      const promptText = gen.buildAiPrompt(subTab, track, rollDifficulty);
      const bridgeDrawer = stage.querySelector("#roll-bridge-drawer");
      if (bridgeDrawer) bridgeDrawer.open = true;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(promptText).then(() => {
          window.AWS_PREP.App.toast("📋 已複製 AI 出題指令！直接貼給 Antigravity（我）即可生成新題！");
        }).catch(() => {
          window.AWS_PREP.App.toast("已展開出題指令預覽，請直接選取複製貼給我！");
        });
      } else {
        window.AWS_PREP.App.toast("已展開出題指令預覽，請直接選取複製貼給我！");
      }
    };

    const copyBtn = stage.querySelector("#btn-copy-ai-prompt");
    if (copyBtn) copyBtn.addEventListener("click", copyPrompt);
    const copyInsideBtn = stage.querySelector("#btn-copy-prompt-inside");
    if (copyInsideBtn) copyInsideBtn.addEventListener("click", copyPrompt);

    const importBtn = stage.querySelector("#btn-import-ai-lab");
    if (importBtn) {
      importBtn.addEventListener("click", () => {
        const inp = stage.querySelector("#roll-ai-json-input");
        try {
          const newLab = gen.parseAndNormalizeAiLab(subTab, track, inp ? inp.value : "", "ai-bridge");
          rolledLabs[subTab] = newLab;
          window.AWS_PREP.App.toast("🤖 已載入 AI 生成的全新實戰題！開始動手解題吧！");
          rerenderFn(stage, track);
        } catch (err) {
          window.AWS_PREP.App.toast("❌ 匯入失敗：" + err.message);
        }
      });
    }

    const saveKeyBtn = stage.querySelector("#btn-save-gemini-key");
    if (saveKeyBtn) {
      saveKeyBtn.addEventListener("click", () => {
        const keyVal = stage.querySelector("#roll-gemini-key-input").value.trim();
        const modelVal = stage.querySelector("#roll-gemini-model").value;
        if (!keyVal) {
          window.AWS_PREP.App.toast("請先貼上 Gemini API Key。");
          return;
        }
        gen.saveAiConfig(keyVal, modelVal);
        window.AWS_PREP.App.toast("✅ 已將 Gemini API Key 儲存於本機瀏覽器！現在可直接點「✨ AI 一鍵生成新題」。");
        rerenderFn(stage, track);
      });
    }

    const clearKeyBtn = stage.querySelector("#btn-clear-gemini-key");
    if (clearKeyBtn) {
      clearKeyBtn.addEventListener("click", () => {
        gen.clearAiConfig();
        window.AWS_PREP.App.toast("已清除本機 Gemini API Key。");
        rerenderFn(stage, track);
      });
    }

    const gemBtn = stage.querySelector("#btn-roll-gemini");
    if (gemBtn) {
      gemBtn.addEventListener("click", async () => {
        const cfg = gen.loadAiConfig();
        if (!cfg.apiKey) {
          const keyDrawer = stage.querySelector("#roll-apikey-drawer");
          if (keyDrawer) keyDrawer.open = true;
          window.AWS_PREP.App.toast("尚未設定 Gemini API Key，請先於下方貼上免費 Key，或改用「🎲 重新 Roll 一題」／「🤖 複製指令連我出題」！");
          return;
        }
        aiGenerating = true;
        rerenderFn(stage, track);
        try {
          const newLab = await gen.generateWithGemini(subTab, track, rollDifficulty);
          rolledLabs[subTab] = newLab;
          aiGenerating = false;
          window.AWS_PREP.App.toast("✨ Gemini AI 已為你量身生成全新實戰情境！");
          rerenderFn(stage, track);
        } catch (err) {
          aiGenerating = false;
          window.AWS_PREP.App.toast("❌ " + err.message);
          rerenderFn(stage, track);
        }
      });
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineCode(str) {
    return escapeHtml(str).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function renderOpsSpecDrawer(lab) {
    if (!lab || !lab.opsSpec) return "";
    return `
      <details class="ops-spec-drawer mb-16">
        <summary class="ops-spec-summary">🛠️ 展開操作規格對照（技術參數 / ARN / 規則清單，建議先依上方真實考場情境推理再看）</summary>
        <div class="ops-spec-body">${formatInlineCode(lab.opsSpec)}</div>
      </details>
    `;
  }

  function matchGlossaryAlias(haystack, alias) {
    if (!alias) return false;
    if (/[\u4e00-\u9fff]/.test(alias)) {
      return haystack.includes(alias);
    }
    const esc = String(alias).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^A-Za-z0-9_])${esc}(?:[^A-Za-z0-9_]|$)`, "i").test(haystack);
  }

  function renderLabGlossaryDrawer(lab) {
    const glossary = (window.AWS_PREP.GUIDED && window.AWS_PREP.GUIDED.glossary) || [];
    if (!lab || !glossary.length) return "";
    const parts = [
      lab.title || "",
      lab.scenario || "",
      lab.goal || "",
      lab.desc || "",
      ...(lab.requirements || []),
      ...((lab.layers || []).flatMap(l => [l.name || "", ...(l.options || [])])),
      ...(lab.actionChips || [])
    ];
    const haystack = parts.join(" \n ");
    const hits = glossary.filter(item => {
      const list = Array.isArray(item.aliases) && item.aliases.length ? item.aliases : [item.term];
      return list.some(al => matchGlossaryAlias(haystack, al));
    });
    if (!hits.length) return "";
    const previewNames = hits.slice(0, 5).map(h => h.term.split("（")[0].split("(")[0].trim()).join("、");
    const moreTag = hits.length > 5 ? ` 等 ${hits.length} 個詞` : `（共 ${hits.length} 個）`;
    return `
      <details class="lab-glossary-drawer mb-16">
        <summary class="lab-glossary-summary">📖 本題出現的專有名詞白話解釋：${escapeHtml(previewNames)}${moreTag}（看不懂字先點我查，不劇透答案）</summary>
        <div class="lab-glossary-body">
          <div class="grid grid-2">
            ${hits.map(h => `
              <div class="glossary-mini-item">
                <div class="glossary-mini-term">${escapeHtml(h.term)}</div>
                <div class="small muted">${formatInlineCode(h.plain)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </details>
    `;
  }

  /* =========================================================
     REAL IAM POLICY EVALUATOR
     Implements Explicit Deny > Explicit Allow > Implicit Deny
     ========================================================= */
  function globMatch(pattern, value) {
    if (pattern === "*") return true;
    const escaped = String(pattern)
      .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*");
    const regex = new RegExp("^" + escaped + "$", "i");
    return regex.test(String(value));
  }

  function toArray(v) {
    if (Array.isArray(v)) return v;
    if (v === undefined || v === null) return [];
    return [v];
  }

  function matchCondition(condBlock, context) {
    if (!condBlock || typeof condBlock !== "object") return true;
    const ctx = context || {};
    for (const op of Object.keys(condBlock)) {
      const pairs = condBlock[op];
      for (const key of Object.keys(pairs)) {
        const expectedVals = toArray(pairs[key]).map(v => String(v).toLowerCase());
        const actualVal = ctx[key] !== undefined ? String(ctx[key]).toLowerCase() : "";

        if (op === "Bool" || op === "StringEquals" || op === "IpAddress") {
          if (!expectedVals.includes(actualVal)) return false;
        } else if (op === "StringNotEquals") {
          if (expectedVals.includes(actualVal)) return false;
        } else if (op === "StringLike") {
          const hit = expectedVals.some(p => globMatch(p, actualVal));
          if (!hit) return false;
        } else if (op === "StringNotLike") {
          const hit = expectedVals.some(p => globMatch(p, actualVal));
          if (hit) return false;
        } else {
          return false;
        }
      }
    }
    return true;
  }

  function evaluateIamPolicy(policyObj, req) {
    const statements = toArray(policyObj.Statement);
    let hasAllow = false;

    for (const stmt of statements) {
      if (!stmt || typeof stmt !== "object") continue;
      const actions = toArray(stmt.Action);
      const resources = toArray(stmt.Resource);
      const actionMatch = actions.some(a => globMatch(a, req.action));
      const resourceMatch = resources.some(r => globMatch(r, req.resource));
      const condMatch = matchCondition(stmt.Condition, req.context);

      if (actionMatch && resourceMatch && condMatch) {
        if (String(stmt.Effect).toLowerCase() === "deny") {
          return { decision: "Deny", reason: `命中明確拒絕規則 (Explicit Deny${stmt.Sid ? ": " + stmt.Sid : ""})` };
        }
        if (String(stmt.Effect).toLowerCase() === "allow") {
          hasAllow = true;
        }
      }
    }

    if (hasAllow) {
      return { decision: "Allow", reason: "命中明確允許規則 (Explicit Allow)，且無任何 Explicit Deny 衝突" };
    }
    return { decision: "Deny", reason: "未命中任何 Allow 規則，觸發預設隱式拒絕 (Implicit Deny)" };
  }

  /* =========================================================
     VPC PACKET TRACER ENGINE
     ========================================================= */
  function traceVpcLab(lab, cfg) {
    const hops = [];
    let success = true;

    if (lab.flowType === "internet-to-public") {
      hops.push({
        label: "1. 用戶端發起 HTTPS (443) 請求至 VPC Internet Gateway",
        ok: true,
        detail: "封包抵達 VPC 邊緣 IGW。"
      });
      if (cfg.pubRouteTarget === "igw") {
        hops.push({ label: "2. Public Subnet Route Table 檢查", ok: true, detail: "0.0.0.0/0 → IGW 路由正確，封包可雙向進出公網。" });
      } else if (cfg.pubRouteTarget === "nat-gw") {
        hops.push({ label: "2. Public Subnet Route Table 檢查", ok: false, detail: "路由錯誤！NAT Gateway 僅供 Private Subnet 單向出網，無法讓公網訪客主動連入 Public Subnet！" });
        success = false;
      } else if (cfg.pubRouteTarget === "vgw") {
        hops.push({ label: "2. Public Subnet Route Table 檢查", ok: false, detail: "路由錯誤！Virtual Private Gateway (VGW) 用於連線地端 VPN / Direct Connect，不是公開網際網路出口。" });
        success = false;
      } else if (cfg.pubRouteTarget === "s3-ep") {
        hops.push({ label: "2. Public Subnet Route Table 檢查", ok: false, detail: "路由錯誤！S3 Gateway Endpoint 僅負責存取 S3 流量，無法處理一般網際網路 HTTPS 訪客。" });
        success = false;
      } else {
        hops.push({ label: "2. Public Subnet Route Table 檢查", ok: false, detail: "缺少 0.0.0.0/0 → IGW 預設路由，封包無法通往網際網路！" });
        success = false;
      }
      if (success && cfg.naclInbound443) {
        hops.push({ label: "3. Public NACL Inbound 檢查 (Port 443)", ok: true, detail: "NACL 入站規則放行 TCP 443。" });
      } else if (success) {
        hops.push({ label: "3. Public NACL Inbound 檢查 (Port 443)", ok: false, detail: "NACL 阻擋了 TCP 443 入站流量！" });
        success = false;
      }
      if (success && cfg.sgInbound443) {
        hops.push({ label: "4. Web EC2 Security Group Inbound 檢查", ok: true, detail: "SG 放行 TCP 443（且因 SG 有狀態，自動放行回程封包）。" });
      } else if (success) {
        hops.push({ label: "4. Web EC2 Security Group Inbound 檢查", ok: false, detail: "EC2 Security Group 未放行 TCP 443 入站！" });
        success = false;
      }
      if (success && cfg.naclOutboundEphemeral) {
        hops.push({ label: "5. Public NACL Outbound 回程檢查 (Ephemeral Ports 1024-65535)", ok: true, detail: "NACL 出站已放行 1024-65535，HTTP 回應成功送達用戶端！🎉" });
      } else if (success) {
        hops.push({ label: "5. Public NACL Outbound 回程檢查 (Ephemeral Ports 1024-65535)", ok: false, detail: "阻斷！NACL 是無狀態（Stateless）的，忘記開出站臨時埠 1024–65535 導致回程封包被丟棄！" });
        success = false;
      }
    } else if (lab.flowType === "private-to-s3") {
      if (cfg.sgOutbound443) {
        hops.push({ label: "1. Private EC2 Security Group Outbound (TCP 443)", ok: true, detail: "EC2 允許 HTTPS (443) 出站請求。" });
      } else {
        hops.push({ label: "1. Private EC2 Security Group Outbound (TCP 443)", ok: false, detail: "阻斷！Security Group 出站未放行 HTTPS (443)，無法呼叫 S3 API。" });
        success = false;
      }
      if (success) {
        if (cfg.privRouteTarget === "s3-gateway-ep") {
          hops.push({ label: "2. Private Subnet Route Table 導流", ok: true, detail: "命中 pl-s3 → S3 Gateway VPC Endpoint！全程走 AWS 私網且網路處理費 $0！🎉" });
        } else if (cfg.privRouteTarget === "nat-gw") {
          hops.push({ label: "2. Private Subnet Route Table 導流", ok: false, detail: "不符需求！透過 NAT Gateway 存取 S3 會產生高額每 GB 資料處理費且經過公網端點。" });
          success = false;
        } else if (cfg.privRouteTarget === "igw") {
          hops.push({ label: "2. Private Subnet Route Table 導流", ok: false, detail: "錯誤！Private Subnet 主機沒有 Public IP，指向 IGW 既不通也違反私網設計！" });
          success = false;
        } else if (cfg.privRouteTarget === "s3-interface-ep") {
          hops.push({ label: "2. Private Subnet Route Table 導流", ok: false, detail: "不符零成本需求！S3 Interface Endpoint 會收取每小時 ENI 費與每 GB 處理費，應改選免費的 S3 Gateway Endpoint。" });
          success = false;
        } else {
          hops.push({ label: "2. Private Subnet Route Table 導流", ok: false, detail: "阻斷！Route Table 只有 local 路由，封包無法抵達 S3。" });
          success = false;
        }
      }
    } else if (lab.flowType === "private-to-internet") {
      if (!cfg.sgOutbound443) {
        hops.push({ label: "1. Private EC2 Security Group Outbound", ok: false, detail: "阻斷！SG 未放行 HTTPS (443) 出站。" });
        success = false;
      } else {
        hops.push({ label: "1. Private EC2 Security Group Outbound", ok: true, detail: "SG 允許主動出站連線外部套件庫。" });
      }
      if (success) {
        if (cfg.privRouteTarget === "nat-gw") {
          hops.push({ label: "2. Private Subnet Route Table 檢查", ok: true, detail: "0.0.0.0/0 正確指向位於 Public Subnet 的 NAT Gateway。" });
        } else if (cfg.privRouteTarget === "igw") {
          hops.push({ label: "2. Private Subnet Route Table 檢查", ok: false, detail: "錯誤！Private EC2 沒有 Public IP，直接指向 IGW 無法連線且違反私網設計！" });
          success = false;
        } else if (cfg.privRouteTarget === "egress-igw") {
          hops.push({ label: "2. Private Subnet Route Table 檢查", ok: false, detail: "協定不符！Egress-Only Internet Gateway 僅適用於 IPv6 流量，IPv4 私有子網需使用 NAT Gateway。" });
          success = false;
        } else if (cfg.privRouteTarget === "s3-ep") {
          hops.push({ label: "2. Private Subnet Route Table 檢查", ok: false, detail: "目標不符！S3 Gateway Endpoint 只能連 Amazon S3，無法連到外部 OS 軟體更新庫。" });
          success = false;
        } else {
          hops.push({ label: "2. Private Subnet Route Table 檢查", ok: false, detail: "阻斷！Private Route Table 缺少指向 NAT Gateway 的 0.0.0.0/0 路由。" });
          success = false;
        }
      }
      if (success) {
        if (cfg.pubHasNatGw && cfg.pubRouteTarget === "igw") {
          hops.push({ label: "3. Public Subnet NAT Gateway → IGW", ok: true, detail: "NAT Gateway 執行位址轉換並透過 IGW 成功下載更新，同時阻擋外部主動連入！🎉" });
        } else {
          hops.push({ label: "3. Public Subnet NAT Gateway → IGW", ok: false, detail: "阻斷！Public Subnet 必須先部署 NAT Gateway，且 Public Route Table 需指向 IGW。" });
          success = false;
        }
      }
    } else if (lab.flowType === "sagemaker-private") {
      hops.push({
        label: "1. 檢查 S3 Gateway Endpoint（拉取訓練資料與輸出模型）",
        ok: cfg.s3GatewayEp,
        detail: cfg.s3GatewayEp ? "已建立 S3 Gateway Endpoint，訓練容器可私網高速存取 S3。" : "失敗！無公網環境下缺少 S3 Gateway Endpoint，無法讀取訓練資料集。"
      });
      hops.push({
        label: "2. 檢查 ECR Interface Endpoint（拉取私有深度學習容器映像）",
        ok: cfg.ecrInterfaceEp,
        detail: cfg.ecrInterfaceEp ? "已建立 ECR (api + dkr) Interface Endpoint，安全拉取預打包套件映像。" : "失敗！隔離私網無法拉取 Amazon ECR Docker 映像檔。"
      });
      hops.push({
        label: "3. 檢查 SageMaker Network Isolation 合規設定",
        ok: cfg.networkIsolation,
        detail: cfg.networkIsolation ? "EnableNetworkIsolation=True 已啟用，徹底杜絕容器對外洩露模型資料！" : "不符資安合規！未開啟 Network Isolation，無法保證容器絕對斷網。"
      });
      if (cfg.attachIgw || cfg.useNatGw) {
        hops.push({
          label: "4. 零外網隔離稽核檢查",
          ok: false,
          detail: "嚴重違反零外網合規！高機密隔離訓練環境嚴禁掛載 Internet Gateway 或透過 NAT Gateway 連網，請取消勾選外網出口選項！"
        });
      } else {
        hops.push({
          label: "4. 零外網隔離稽核檢查",
          ok: true,
          detail: "未配置任何 IGW 或 NAT Gateway 外網出口，完全符合金融級零公網隔離標準！🎉"
        });
      }
      success = cfg.s3GatewayEp && cfg.ecrInterfaceEp && cfg.networkIsolation && !cfg.attachIgw && !cfg.useNatGw;
    } else if (lab.flowType === "three-tier-sg") {
      if (cfg.albSource === "0.0.0.0/0") {
        hops.push({
          label: "1. ALB Security Group Inbound (TCP 443)",
          ok: true,
          detail: "ALB 位於 Public Subnet，正確開放公網 0.0.0.0/0 連線 HTTPS (443)。"
        });
      } else {
        hops.push({
          label: "1. ALB Security Group Inbound (TCP 443)",
          ok: false,
          detail: "阻斷！外部訪客無法連到面向公網的 ALB，請將 ALB Inbound 來源設為 0.0.0.0/0。"
        });
        success = false;
      }

      if (cfg.appSource === "alb-sg") {
        hops.push({
          label: "2. App EC2 Security Group Inbound (TCP 8080)",
          ok: true,
          detail: "App 層精準參照 alb-sg 作為來源，完全防範外部直接繞過 ALB 攻擊應用程式！"
        });
      } else if (cfg.appSource === "0.0.0.0/0" || cfg.appSource === "10.0.0.0/16") {
        hops.push({
          label: "2. App EC2 Security Group Inbound (TCP 8080)",
          ok: false,
          detail: `資安違規！App 層來源設為 ${cfg.appSource} 範圍過大，違反最小暴露原則，應精準鎖定只允許 alb-sg。`
        });
        success = false;
      } else {
        hops.push({
          label: "2. App EC2 Security Group Inbound (TCP 8080)",
          ok: false,
          detail: `路由錯誤！ALB 轉發過來的封包來源為 alb-sg，設為 ${cfg.appSource} 會導致無法連線。`
        });
        success = false;
      }

      if (cfg.rdsSource === "app-sg") {
        hops.push({
          label: "3. RDS MySQL Security Group Inbound (TCP 3306)",
          ok: true,
          detail: "資料庫僅放行來自 app-sg 的 TCP 3306 查詢，三層 SG Chaining 完美達標！🎉"
        });
      } else if (cfg.rdsSource === "0.0.0.0/0" || cfg.rdsSource === "10.0.0.0/16") {
        hops.push({
          label: "3. RDS MySQL Security Group Inbound (TCP 3306)",
          ok: false,
          detail: `資安違規！資料庫嚴禁對大範圍網段（${cfg.rdsSource}）開放，應精準鎖定只允許 app-sg 連線。`
        });
        success = false;
      } else {
        hops.push({
          label: "3. RDS MySQL Security Group Inbound (TCP 3306)",
          ok: false,
          detail: `不符架構！與資料庫連線的是 App 層 (app-sg)，並非 ${cfg.rdsSource}。`
        });
        success = false;
      }
    } else if (lab.flowType === "enterprise-tgw") {
      if (cfg.vpcInterconnect === "tgw") {
        hops.push({
          label: "1. 50 個企業 VPC 互連拓樸檢查",
          ok: true,
          detail: "採用 AWS Transit Gateway 中心輻射（Hub-and-Spoke）架構，僅需 50 條 Attachment 即可全域集中路由管理！"
        });
      } else if (cfg.vpcInterconnect === "peering") {
        hops.push({
          label: "1. 50 個企業 VPC 互連拓樸檢查",
          ok: false,
          detail: "維護性爆炸！VPC Peering 不具遞移性，50 個 VPC 兩兩直連需維護 50×49/2 = 1,225 條連線與大量路由表。"
        });
        success = false;
      } else if (cfg.vpcInterconnect === "privatelink") {
        hops.push({
          label: "1. 50 個企業 VPC 互連拓樸檢查",
          ok: false,
          detail: "定位不符！AWS PrivateLink 適用於單向暴露特定服務端點，不適合 50 個 VPC 的全網狀雙向對等通訊。"
        });
        success = false;
      } else if (cfg.vpcInterconnect === "vgw") {
        hops.push({
          label: "1. 50 個企業 VPC 互連拓樸檢查",
          ok: false,
          detail: "維護性過差！為 50 個 VPC 各自管理獨立 Site-to-Site VPN 連線與路由表負擔極大，應集中接入 Transit Gateway。"
        });
        success = false;
      } else {
        hops.push({
          label: "1. 50 個企業 VPC 互連拓樸檢查",
          ok: false,
          detail: "安全與效能不符！企業內部 50 個 VPC 不應繞經公開網際網路 (NAT/IGW) 互通。"
        });
        success = false;
      }

      if (cfg.dxEncryption === "vpn-or-macsec") {
        hops.push({
          label: "2. AWS Direct Connect 實體專線傳輸加密檢查",
          ok: true,
          detail: "已於 Direct Connect 專線上疊加 Site-to-Site IPSec VPN 或 Layer 2 MACsec 加密，完全符合企業傳輸合規！🎉"
        });
      } else if (cfg.dxEncryption === "sg-nacl") {
        hops.push({
          label: "2. AWS Direct Connect 實體專線傳輸加密檢查",
          ok: false,
          detail: "觀念混淆！Security Group 與 NACL 只是防火牆存取控管（決定放行或阻擋），不會對專線封包執行加密。"
        });
        success = false;
      } else if (cfg.dxEncryption === "kms-s3") {
        hops.push({
          label: "2. AWS Direct Connect 實體專線傳輸加密檢查",
          ok: false,
          detail: "層級不符！AWS KMS 磁碟/物件加密保護的是靜態資料（Encryption at Rest），無法加密 Direct Connect 實體光纖鏈路傳輸。"
        });
        success = false;
      } else if (cfg.dxEncryption === "acm-cert") {
        hops.push({
          label: "2. AWS Direct Connect 實體專線傳輸加密檢查",
          ok: false,
          detail: "適用範圍錯誤！ACM 憑證掛載於 ALB / CloudFront 處理應用層 HTTPS，不能直接為底層 Direct Connect 專線提供鏈路加密。"
        });
        success = false;
      } else {
        hops.push({
          label: "2. AWS Direct Connect 實體專線傳輸加密檢查",
          ok: false,
          detail: "合規失敗！AWS Direct Connect 雖然是實體專屬光纖，但預設「不加密」，必須疊加 IPSec VPN 或 MACsec 才算端對端加密！"
        });
        success = false;
      }
    } else if (lab.flowType === "bedrock-private") {
      hops.push({
        label: "1. App Security Group Outbound (TCP 443)",
        ok: cfg.sgOutbound443,
        detail: cfg.sgOutbound443
          ? "Security Group 已放行 TCP 443 出站至 PrivateLink ENI。"
          : "阻斷！應用程式 SG 未放行 HTTPS (TCP 443) 出站，無法呼叫任何 AWS API。"
      });
      hops.push({
        label: "2. Amazon Bedrock Interface VPC Endpoint (bedrock-runtime)",
        ok: cfg.bedrockInterfaceEp,
        detail: cfg.bedrockInterfaceEp
          ? "已啟用 bedrock-runtime PrivateLink 端點，LLM 推論請求全程走 AWS 私網！"
          : "失敗！Private Subnet 無公網出口，缺少 bedrock-runtime Interface Endpoint 導致呼叫逾時。"
      });
      hops.push({
        label: "3. AWS KMS Interface VPC Endpoint (kms)",
        ok: cfg.kmsInterfaceEp,
        detail: cfg.kmsInterfaceEp
          ? "已啟用 kms Interface Endpoint，私網安全完成金鑰解密！"
          : "失敗！缺少 kms Interface Endpoint，應用程式無法在隔離私網內向 KMS 解密向量密鑰。"
      });
      if (cfg.useNatForBedrock || cfg.useS3EpInstead) {
        hops.push({
          label: "4. 純私網 PrivateLink 架構合規檢查",
          ok: false,
          detail: cfg.useNatForBedrock
            ? "違反合規！改走 NAT Gateway 會離開私網走公網端點並產生額外流量費，請取消勾選 NAT 選項。"
            : "服務不符！S3 Gateway Endpoint 僅支援 S3 與 DynamoDB，無法用來存取 Bedrock 或 KMS API，請取消勾選。"
        });
      } else {
        hops.push({
          label: "4. 純私網 PrivateLink 架構合規檢查",
          ok: true,
          detail: "全程經由 PrivateLink 內部介面端點，零公網暴露！🎉"
        });
      }
      success = cfg.sgOutbound443 && cfg.bedrockInterfaceEp && cfg.kmsInterfaceEp && !cfg.useNatForBedrock && !cfg.useS3EpInstead;
    }

    return { success, hops };
  }

  function renderVpcSvg(lab, cfg, tested) {
    const okColor = (cond) => !tested ? "#60a5fa" : (cond ? "#10b981" : "#ef4444");
    const txtColor = (cond) => !tested ? "#e2e8f0" : (cond ? "#34d399" : "#f87171");
    if (lab.flowType === "sagemaker-private") {
      return `
        <svg viewBox="0 0 720 190" width="100%" style="max-height:190px;">
          <rect x="12" y="14" width="460" height="162" rx="12" fill="rgba(59,130,246,0.08)" stroke="#3b82f6" stroke-dasharray="5 4"/>
          <text x="26" y="36" fill="#60a5fa" font-size="12" font-weight="700">VPC — Isolated Private Subnet (無 IGW / 無 NAT)</text>
          <rect x="34" y="62" width="160" height="84" rx="8" fill="#1d273b" stroke="${okColor(cfg.networkIsolation)}" stroke-width="2"/>
          <text x="114" y="92" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700">SageMaker Training</text>
          <text x="114" y="114" text-anchor="middle" fill="${txtColor(cfg.networkIsolation)}" font-size="11">Isolation: ${cfg.networkIsolation ? "ON" : "OFF"}</text>

          <rect x="265" y="48" width="185" height="46" rx="8" fill="#1d273b" stroke="${okColor(cfg.s3GatewayEp)}" stroke-width="1.8"/>
          <text x="357" y="75" text-anchor="middle" fill="#f1f5f9" font-size="12">S3 Gateway Endpoint (${cfg.s3GatewayEp ? "已啟用" : "未設定"})</text>

          <rect x="265" y="112" width="185" height="46" rx="8" fill="#1d273b" stroke="${okColor(cfg.ecrInterfaceEp)}" stroke-width="1.8"/>
          <text x="357" y="139" text-anchor="middle" fill="#f1f5f9" font-size="12">ECR Interface EP (${cfg.ecrInterfaceEp ? "已啟用" : "未設定"})</text>

          <line x1="194" y1="88" x2="265" y2="71" stroke="${okColor(cfg.s3GatewayEp)}" stroke-width="2"/>
          <line x1="194" y1="118" x2="265" y2="135" stroke="${okColor(cfg.ecrInterfaceEp)}" stroke-width="2"/>

          <rect x="520" y="48" width="175" height="46" rx="8" fill="rgba(255,153,0,0.14)" stroke="#ff9900"/>
          <text x="607" y="75" text-anchor="middle" fill="#ff9900" font-size="13" font-weight="700">Amazon S3 (資料/模型)</text>
          <rect x="520" y="112" width="175" height="46" rx="8" fill="rgba(168,85,247,0.14)" stroke="#a855f7"/>
          <text x="607" y="139" text-anchor="middle" fill="#c084fc" font-size="13" font-weight="700">Amazon ECR (映像檔)</text>

          <line x1="450" y1="71" x2="520" y2="71" stroke="${okColor(cfg.s3GatewayEp)}" stroke-width="2" stroke-dasharray="${tested && !cfg.s3GatewayEp ? "4 4" : "0"}"/>
          <line x1="450" y1="135" x2="520" y2="135" stroke="${okColor(cfg.ecrInterfaceEp)}" stroke-width="2" stroke-dasharray="${tested && !cfg.ecrInterfaceEp ? "4 4" : "0"}"/>
        </svg>
      `;
    }

    if (lab.flowType === "three-tier-sg") {
      const albOk = cfg.albSource === "0.0.0.0/0";
      const appOk = cfg.appSource === "alb-sg";
      const rdsOk = cfg.rdsSource === "app-sg";
      return `
        <svg viewBox="0 0 720 175" width="100%" style="max-height:175px;">
          <rect x="12" y="42" width="110" height="86" rx="10" fill="rgba(59,130,246,0.12)" stroke="#3b82f6" stroke-width="1.8"/>
          <text x="67" y="80" text-anchor="middle" fill="#60a5fa" font-size="13" font-weight="700">Internet</text>
          <text x="67" y="102" text-anchor="middle" fill="#94a3b8" font-size="11">0.0.0.0/0</text>

          <rect x="158" y="42" width="146" height="86" rx="10" fill="#1d273b" stroke="${okColor(albOk)}" stroke-width="2"/>
          <text x="231" y="76" text-anchor="middle" fill="#f1f5f9" font-size="12.5" font-weight="700">ALB (Public)</text>
          <text x="231" y="99" text-anchor="middle" fill="${txtColor(albOk)}" font-size="11">In 443: ${escapeHtml(cfg.albSource)}</text>

          <rect x="342" y="42" width="160" height="86" rx="10" fill="#1d273b" stroke="${okColor(appOk)}" stroke-width="2"/>
          <text x="422" y="76" text-anchor="middle" fill="#f1f5f9" font-size="12.5" font-weight="700">App EC2 (Private)</text>
          <text x="422" y="99" text-anchor="middle" fill="${txtColor(appOk)}" font-size="11">In 8080: ${escapeHtml(cfg.appSource)}</text>

          <rect x="540" y="42" width="166" height="86" rx="10" fill="#1d273b" stroke="${okColor(rdsOk)}" stroke-width="2"/>
          <text x="623" y="76" text-anchor="middle" fill="#f1f5f9" font-size="12.5" font-weight="700">RDS MySQL (Private)</text>
          <text x="623" y="99" text-anchor="middle" fill="${txtColor(rdsOk)}" font-size="11">In 3306: ${escapeHtml(cfg.rdsSource)}</text>

          <line x1="122" y1="85" x2="158" y2="85" stroke="${okColor(albOk)}" stroke-width="2.2"/>
          <line x1="304" y1="85" x2="342" y2="85" stroke="${okColor(appOk)}" stroke-width="2.2"/>
          <line x1="502" y1="85" x2="540" y2="85" stroke="${okColor(rdsOk)}" stroke-width="2.2"/>
        </svg>
      `;
    }

    if (lab.flowType === "enterprise-tgw") {
      const hubOk = cfg.vpcInterconnect === "tgw";
      const encOk = cfg.dxEncryption === "vpn-or-macsec";
      const hubLabels = {
        tgw: "AWS Transit Gateway",
        peering: "VPC Peering 網狀直連",
        privatelink: "AWS PrivateLink",
        vgw: "獨立 Site-to-Site VPN",
        igw: "NAT Gateway ＋ IGW"
      };
      const encLabels = {
        "none": "Direct Connect 預設連線",
        "sg-nacl": "Security Group 規則",
        "kms-s3": "AWS KMS 磁碟加密",
        "vpn-or-macsec": "DX + IPSec VPN / MACsec",
        "acm-cert": "AWS ACM 憑證"
      };
      const hubText = hubLabels[cfg.vpcInterconnect] || cfg.vpcInterconnect;
      const encText = encLabels[cfg.dxEncryption] || cfg.dxEncryption;
      return `
        <svg viewBox="0 0 720 175" width="100%" style="max-height:175px;">
          <rect x="14" y="42" width="150" height="86" rx="10" fill="#1d273b" stroke="#3b82f6" stroke-width="2"/>
          <text x="89" y="78" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700">50 個 AWS VPC</text>
          <text x="89" y="102" text-anchor="middle" fill="#94a3b8" font-size="11">跨部門工作負載</text>

          <rect x="210" y="42" width="210" height="86" rx="10" fill="rgba(255,153,0,0.10)" stroke="${okColor(hubOk)}" stroke-width="2"/>
          <text x="315" y="76" text-anchor="middle" fill="#ff9900" font-size="12.5" font-weight="700">核心互連骨幹</text>
          <text x="315" y="101" text-anchor="middle" fill="${txtColor(hubOk)}" font-size="11.5">${escapeHtml(hubText)}</text>

          <rect x="520" y="42" width="184" height="86" rx="10" fill="#1d273b" stroke="${okColor(encOk)}" stroke-width="2"/>
          <text x="612" y="76" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700">台北地端機房</text>
          <text x="612" y="101" text-anchor="middle" fill="${txtColor(encOk)}" font-size="11">${escapeHtml(encText)}</text>

          <line x1="164" y1="85" x2="210" y2="85" stroke="${okColor(hubOk)}" stroke-width="2.2"/>
          <line x1="420" y1="85" x2="520" y2="85" stroke="${okColor(encOk)}" stroke-width="2.2" stroke-dasharray="${tested && !encOk ? "5 4" : "0"}"/>
        </svg>
      `;
    }

    if (lab.flowType === "bedrock-private") {
      return `
        <svg viewBox="0 0 720 190" width="100%" style="max-height:190px;">
          <rect x="12" y="14" width="460" height="162" rx="12" fill="rgba(168,85,247,0.08)" stroke="#a855f7" stroke-dasharray="5 4"/>
          <text x="26" y="36" fill="#c084fc" font-size="12" font-weight="700">VPC — Private Subnet (無公網 / AWS PrivateLink)</text>
          <rect x="34" y="62" width="160" height="84" rx="8" fill="#1d273b" stroke="${okColor(cfg.sgOutbound443)}" stroke-width="2"/>
          <text x="114" y="92" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700">RAG 應用程式</text>
          <text x="114" y="114" text-anchor="middle" fill="${txtColor(cfg.sgOutbound443)}" font-size="11">SG Out 443: ${cfg.sgOutbound443 ? "Allow" : "Deny"}</text>

          <rect x="265" y="48" width="185" height="46" rx="8" fill="#1d273b" stroke="${okColor(cfg.bedrockInterfaceEp)}" stroke-width="1.8"/>
          <text x="357" y="75" text-anchor="middle" fill="#f1f5f9" font-size="11.5">bedrock-runtime EP (${cfg.bedrockInterfaceEp ? "已啟用" : "未設定"})</text>

          <rect x="265" y="112" width="185" height="46" rx="8" fill="#1d273b" stroke="${okColor(cfg.kmsInterfaceEp)}" stroke-width="1.8"/>
          <text x="357" y="139" text-anchor="middle" fill="#f1f5f9" font-size="11.5">kms Interface EP (${cfg.kmsInterfaceEp ? "已啟用" : "未設定"})</text>

          <line x1="194" y1="88" x2="265" y2="71" stroke="${okColor(cfg.sgOutbound443 && cfg.bedrockInterfaceEp)}" stroke-width="2"/>
          <line x1="194" y1="118" x2="265" y2="135" stroke="${okColor(cfg.sgOutbound443 && cfg.kmsInterfaceEp)}" stroke-width="2"/>

          <rect x="520" y="48" width="175" height="46" rx="8" fill="rgba(168,85,247,0.14)" stroke="#a855f7"/>
          <text x="607" y="75" text-anchor="middle" fill="#c084fc" font-size="13" font-weight="700">Amazon Bedrock</text>
          <rect x="520" y="112" width="175" height="46" rx="8" fill="rgba(255,153,0,0.14)" stroke="#ff9900"/>
          <text x="607" y="139" text-anchor="middle" fill="#ff9900" font-size="13" font-weight="700">AWS KMS</text>

          <line x1="450" y1="71" x2="520" y2="71" stroke="${okColor(cfg.bedrockInterfaceEp)}" stroke-width="2" stroke-dasharray="${tested && !cfg.bedrockInterfaceEp ? "4 4" : "0"}"/>
          <line x1="450" y1="135" x2="520" y2="135" stroke="${okColor(cfg.kmsInterfaceEp)}" stroke-width="2" stroke-dasharray="${tested && !cfg.kmsInterfaceEp ? "4 4" : "0"}"/>
        </svg>
      `;
    }

    const isS3 = lab.flowType === "private-to-s3";
    const rightLabel = isS3 ? "Amazon S3" : "Internet";
    const midLabel = lab.flowType === "internet-to-public"
      ? `IGW + NACL (Out:${cfg.naclOutboundEphemeral ? "OK" : "擋"})`
      : lab.flowType === "private-to-s3"
      ? `Route: ${cfg.privRouteTarget}`
      : `NAT GW (${cfg.pubHasNatGw ? "有" : "無"}) → IGW`;

    return `
      <svg viewBox="0 0 720 170" width="100%" style="max-height:170px;">
        <rect x="16" y="42" width="170" height="86" rx="10" fill="#1d273b" stroke="#3b82f6" stroke-width="2"/>
        <text x="101" y="78" text-anchor="middle" fill="#f1f5f9" font-size="13" font-weight="700">${lab.flowType === "internet-to-public" ? "Public EC2 (Web)" : "Private EC2 (App)"}</text>
        <text x="101" y="102" text-anchor="middle" fill="#94a3b8" font-size="11">SG 443: ${(cfg.sgInbound443 ?? cfg.sgOutbound443) ? "Allow" : "Deny"}</text>

        <rect x="246" y="42" width="228" height="86" rx="10" fill="rgba(255,153,0,0.12)" stroke="#ff9900" stroke-width="1.8"/>
        <text x="360" y="78" text-anchor="middle" fill="#ff9900" font-size="12.5" font-weight="700">VPC 路由與防火牆邊界</text>
        <text x="360" y="102" text-anchor="middle" fill="#e2e8f0" font-size="11.5">${escapeHtml(midLabel)}</text>

        <rect x="534" y="42" width="170" height="86" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981" stroke-width="1.8"/>
        <text x="619" y="88" text-anchor="middle" fill="#34d399" font-size="14" font-weight="700">${rightLabel}</text>

        <line x1="186" y1="85" x2="246" y2="85" stroke="#ff9900" stroke-width="2.2"/>
        <line x1="474" y1="85" x2="534" y2="85" stroke="#10b981" stroke-width="2.2"/>
      </svg>
    `;
  }

  function renderLabGuide(subTab) {
    if (subTab === "iam") {
      return `
        <details class="ref-guide-drawer mb-16">
          <summary class="ref-guide-summary">📖 不會寫？點此展開《IAM Policy 設定原理與語法白話手冊》（含 S3 代碼、/* 差別、Condition 寫法）</summary>
          <div class="ref-guide-body">
            <div class="grid grid-2">
              <div class="topic-box">
                <h5>1. 常見 Action 代碼各自是什麼功能？</h5>
                <ul>
                  <li><code>s3:ListBucket</code>：打開箱子<strong>看目錄清單</strong>（列出有哪些檔名，不能讀內容）。</li>
                  <li><code>s3:GetObject</code>：<strong>下載／讀取</strong>箱子裡的檔案內容。</li>
                  <li><code>s3:PutObject</code>：<strong>上傳／寫入</strong>新檔案或覆蓋舊檔。</li>
                  <li><code>s3:DeleteObject</code>：<strong>刪除</strong>檔案。</li>
                  <li><code>s3:*</code>：S3 <strong>全部動作</strong>（萬用字元 <code>*</code> = 全部，通常過度寬鬆！）。</li>
                  <li><code>kms:Decrypt</code>：用 KMS 金鑰<strong>解開加密資料</strong>（讀 KMS 加密檔案時，除了 s3:GetObject 外還必須有這個！）。</li>
                  <li><code>kms:Encrypt</code> / <code>kms:GenerateDataKey</code>：加密新資料。</li>
                  <li><code>ec2:RunInstances</code>：啟動建立新 EC2；<code>ec2:TerminateInstances</code>：刪除 EC2；<code>ec2:DescribeInstances</code>：僅查詢清單。</li>
                  <li><code>dynamodb:GetItem</code> / <code>dynamodb:Query</code>：精準讀取 NoSQL 資料表項目（比 <code>dynamodb:*</code> 安全）；<code>logs:PutLogEvents</code>：讓 Lambda 寫入 CloudWatch Logs。</li>
                  <li><code>bedrock:InvokeModel</code>：呼叫基礎模型推論（可將 Resource 鎖定單一模型 ARN 控管費用）；<code>sagemaker:DeleteModelPackage</code>：刪除 Model Registry 模型版本（常用 Explicit Deny 保護）。</li>
                </ul>
              </div>
              <div class="topic-box spec">
                <h5>2. Resource 有沒有斜線米字號（/*）差在哪？</h5>
                <ul>
                  <li><code>arn:aws:s3:::prod-reports</code>（<strong>沒有 /*</strong>）：指「<strong>整個大箱子本身</strong>」→ 搭配箱子層級動作，例如 <code>s3:ListBucket</code>。</li>
                  <li><code>arn:aws:s3:::prod-reports/*</code>（<strong>有 /*</strong>）：指「<strong>箱子裡面的所有檔案</strong>」→ 凡是讀、寫、刪檔案（<code>GetObject</code> / <code>PutObject</code> / <code>DeleteObject</code>）<strong>一定要加 /*</strong>，否則權限會失效！</li>
                  <li><code>*</code>（單獨一個米字號）：代表整個帳號的<strong>所有資源</strong>（除非像 <code>ec2:RunInstances</code> 這類動作，否則應盡量限縮到特定 ARN）。</li>
                </ul>
                <h5 style="margin-top:12px;">4. 權限衝突時怎麼判定？（黃金順序）</h5>
                <p><strong>Explicit Deny（明確拒絕） &gt; Explicit Allow（明確允許） &gt; Implicit Deny（沒寫一律預設拒絕）</strong>。<br/>因此「放行一般操作 + 擋住違規行為」通常需要<strong>兩條 Statement</strong>：一條 Allow、一條 Deny！</p>
              </div>
            </div>
            <div class="topic-box tip mt-12">
              <h5>3. Condition（附加條件）怎麼寫、怎麼想？</h5>
              <p class="mb-12">固定三層結構：<code>{ "比對方式 (Operator)": { "條件欄位 (Key)": "要比對的值 (Value)" } }</code></p>
              <div class="grid grid-2">
                <ul>
                  <li><strong>常用比對方式 (Operator)</strong>：
                    <br/>• <code>Bool</code>：比對真假值（<code>"true"</code> 或 <code>"false"</code>）
                    <br/>• <code>StringEquals</code>：文字<strong>完全等於</strong>才觸發
                    <br/>• <code>StringNotEquals</code>：文字<strong>不等於</strong>才觸發
                  </li>
                  <li><strong>常用條件欄位 (Key)</strong>：
                    <br/>• <code>aws:SecureTransport</code>：是否為加密 HTTPS 連線（<code>"true"</code>=HTTPS、<code>"false"</code>=不安全 HTTP）
                    <br/>• <code>aws:RequestedRegion</code>：發起操作的 AWS 區域（如 <code>"ap-northeast-1"</code> 東京區）
                    <br/>• <code>aws:MultiFactorAuthPresent</code>：是否通過 MFA 兩階段驗證
                  </li>
                </ul>
                <ul>
                  <li><strong>反向思考口訣（因為 Deny 最大！）</strong>：
                    <br/>• 要「強制只走 HTTPS」→ 寫 <code>Effect: Deny</code> ＋ <code>Bool</code> ＋ <code>aws:SecureTransport: "false"</code>（只要不是 HTTPS 就一律拒絕！）
                    <br/>• 要「只能在東京區啟動」→ 寫 <code>Effect: Deny</code> ＋ <code>StringNotEquals</code> ＋ <code>aws:RequestedRegion: "ap-northeast-1"</code>（只要區域不是東京就一律拒絕！）
                    <br/>• 要「刪除正式資源前必須先通過 MFA」→ 寫 <code>Effect: Deny</code> ＋ <code>Bool</code> ＋ <code>aws:MultiFactorAuthPresent: "false"</code>（只要沒過 MFA 就擋掉！）
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </details>
      `;
    }

    if (subTab === "vpc") {
      return `
        <details class="ref-guide-drawer mb-16">
          <summary class="ref-guide-summary">📖 不會設？點此展開《VPC 路由、防火牆與端點白話手冊》</summary>
          <div class="ref-guide-body">
            <div class="grid grid-2">
              <div class="topic-box">
                <h5>1. Route Table（路由表指路牌）怎麼選目標？</h5>
                <ul>
                  <li><code>local</code>：只能在同一個 VPC 社區內部互通，出不了門。</li>
                  <li><code>0.0.0.0/0 → Internet Gateway (IGW)</code>：給 <strong>Public Subnet</strong> 用，雙向連通外部網際網路。</li>
                  <li><code>0.0.0.0/0 → NAT Gateway</code>：給 <strong>Private Subnet</strong> 用，讓沒有公開 IP 的私網機器「單向出門下載更新」（注意：NAT Gateway 本身要放在有 IGW 的 Public Subnet，且會收每小時與每 GB 流量費）。</li>
                  <li><code>pl-s3 → S3 Gateway VPC Endpoint</code>：讓 Private Subnet 走 AWS 內部骨幹直連 S3（或 DynamoDB），<strong>完全不經公網且 $0 免費</strong>！</li>
                  <li><code>Interface VPC Endpoint (PrivateLink)</code>：透過私網 ENI 連線其他 AWS 服務（如 ECR 拉取容器映像、KMS、SageMaker），要收每小時與流量費。</li>
                </ul>
              </div>
              <div class="topic-box spec">
                <h5>2. Security Group (SG) vs. NACL & 隔離訓練</h5>
                <ul>
                  <li><strong>Security Group（有狀態）</strong>：裝在 EC2 門口；放行入站 TCP 443 後，回程自動放行。但主動連線外部（如存取 S3 / 下載套件）時，Outbound 必須放行 TCP 443。</li>
                  <li><strong>Network ACL（無狀態）</strong>：站在 Subnet 大門，<strong>入站與出站完全分開檢查</strong>！當訪客連入 443 號門時，伺服器回傳資料會隨機使用 <code>1024–65535</code>（臨時連接埠 Ephemeral Ports），因此 NACL 出站一定要放行 1024–65535，否則回應會被擋掉！</li>
                  <li><strong>Security Group Chaining（安全群組鏈）</strong>：三層架構中，不要對 App 或 RDS 開放 <code>0.0.0.0/0</code>，而是讓 <code>App SG</code> 來源只參照 <code>alb-sg</code>、<code>RDS SG</code> 來源只參照 <code>app-sg</code>。</li>
                  <li><strong>多 VPC 互連與專線加密</strong>：數十個 VPC 互連必選 <strong>AWS Transit Gateway</strong>（取代不具遞移性的 VPC Peering）；<strong>Direct Connect</strong> 實體專線預設不加密，合規需求需疊加 <strong>IPSec VPN</strong> 或 <strong>MACsec</strong>。</li>
                  <li><strong>隔離訓練與私網 AI（PrivateLink）</strong>：無公網的 Private Subnet 跑 SageMaker 需 <strong>S3 Gateway EP + ECR Interface EP + Network Isolation</strong>；私密呼叫 Bedrock + KMS 需建立 <strong>bedrock-runtime 與 kms Interface VPC Endpoints</strong> 並放行 SG Outbound 443。</li>
                </ul>
              </div>
            </div>
          </div>
        </details>
      `;
    }

    if (subTab === "arch") {
      return `
        <details class="ref-guide-drawer mb-16">
          <summary class="ref-guide-summary">📖 不確定怎麼挑服務？點此展開《AWS 架構與 ML 管線選型思考手冊》</summary>
          <div class="ref-guide-body">
            <div class="grid grid-2">
              <div class="topic-box">
                <h5>🏗️ SAA 雲端架構選型關鍵字</h5>
                <ul>
                  <li><strong>全球靜態加速 + 不公開 S3</strong> → CloudFront + S3 (OAC)；<strong>全球 UDP / 2 個靜態 Anycast IP</strong> → Global Accelerator。</li>
                  <li><strong>全球大檔加速上傳 S3</strong> → S3 Transfer Acceleration + Multipart Upload。</li>
                  <li><strong>嚴格順序 + 不可重複扣款</strong> → SQS FIFO（一般排隊用 SQS Standard；一對多通知用 SNS + 多個 SQS Fan-out）。</li>
                  <li><strong>無伺服器短任務 (&lt;15m)</strong> → Lambda；<strong>超過 15 分鐘長任務</strong> → ECS Fargate 或 AWS Batch（有 Checkpointing 可中斷就配 Spot 最省）。</li>
                  <li><strong>串流大數據湖（免管 Shard / 轉 Parquet / SQL / BI）</strong> → Data Firehose → S3 + Glue Crawler/Catalog → Athena → QuickSight。</li>
                  <li><strong>異質 DB 零停機遷移 &amp; 災難復原（Pilot Light）</strong> → AWS SCT + DMS (CDC) → Aurora Global Database + Route 53 Failover + Secrets Manager 自動輪換密碼。</li>
                  <li><strong>可重建冷資料 + 毫秒讀</strong> → S3 One Zone-IA；<strong>存取不可預測</strong> → S3 Intelligent-Tiering；<strong>多跳關係圖</strong> → Amazon Neptune。</li>
                </ul>
              </div>
              <div class="topic-box spec">
                <h5>🤖 MLA / 深度學習管線選型關鍵字</h5>
                <ul>
                  <li><strong>每天更新企業 PDF + 引用出處 + 免重訓</strong> → RAG（Bedrock Knowledge Bases + S3 + OpenSearch Serverless）。</li>
                  <li><strong>免管 GPU 呼叫基礎模型</strong> → Amazon Bedrock；<strong>遮罩 PII + 防 Prompt Injection</strong> → Bedrock Guardrails；<strong>推論稽核</strong> → CloudTrail + Model Invocation Logging。</li>
                  <li><strong>多節點 GPU 訓練高速讀 S3（消除 I/O 瓶頸）</strong> → Amazon FSx for Lustre；<strong>70B 單卡裝不下 OOM</strong> → Model Parallelism (FSDP) + Managed Spot + Checkpointing；<strong>梯度消失 / Loss NaN 自動止血</strong> → SageMaker Debugger。</li>
                  <li><strong>高併發深度學習推論降本</strong> → AWS Inferentia2 (Inf2) + Neuron SDK（或模型量化 Quantization / 多 LLM 共享用 Inference Components）。</li>
                  <li><strong>消除離線/線上特徵落差</strong> → SageMaker Feature Store；<strong>大檔 (&gt;25MB) / 長耗時 (&gt;60s) / GPU / 縮至 0</strong> → Asynchronous Inference。</li>
                  <li><strong>訓練前偏見（CI/DPL）&amp; 單筆可解釋性（SHAP）</strong> → SageMaker Clarify；<strong>零風險實流驗證</strong> → Shadow Testing；<strong>無標籤漂移自動重訓</strong> → Model Monitor (Data Quality) → EventBridge → Pipelines → Model Registry。</li>
                </ul>
              </div>
            </div>
          </div>
        </details>
      `;
    }

    return `
      <details class="ref-guide-drawer mb-16">
        <summary class="ref-guide-summary">📖 不會拼指令？點此展開《AWS CLI 語法公式與常見服務對照手冊》</summary>
        <div class="ref-guide-body">
          <div class="grid grid-2">
            <div class="topic-box">
              <h5>1. 萬用四段公式（所有 AWS CLI 都長這樣！）</h5>
              <p class="mb-12"><code>aws</code> &nbsp;+&nbsp; <code>&lt;服務名稱&gt;</code> &nbsp;+&nbsp; <code>&lt;動詞-名詞&gt;</code> &nbsp;+&nbsp; <code>--參數名 參數值</code></p>
              <ul>
                <li><strong><code>aws s3</code> vs. <code>aws s3api</code> 差在哪？</strong>
                  <br/>• <code>aws s3</code> 是高階檔案工具（像電腦檔案總管）：做 <code>cp</code>（複製上傳）、<code>ls</code>（列表）、<code>rm</code>（刪除）。
                  <br/>• <code>aws s3api</code> 是底層完整 API：用來改 Bucket 進階設定，例如 <code>put-bucket-versioning</code>（開版本控制）。
                </li>
                <li><strong>加密參數 <code>--sse</code></strong>：<code>aws:kms</code> 代表 SSE-KMS 金鑰加密；<code>AES256</code> 代表一般 SSE-S3 加密。</li>
                <li><strong><code>aws ec2 create-vpc-endpoint</code></strong>：Gateway Endpoint 是改路由表，所以綁 <code>--route-table-ids</code>（不是 <code>--subnet-ids</code>！）。</li>
              </ul>
            </div>
            <div class="topic-box spec">
              <h5>2. IAM / STS / SageMaker / Bedrock 常用動詞</h5>
              <ul>
                <li><strong><code>aws sts</code> vs. <code>aws iam</code></strong>：<code>sts</code> 專門核發臨時憑證（<code>assume-role</code> 扮演角色）；<code>iam</code> 是管理帳號或建立角色本身（<code>create-role</code>）。</li>
                <li><strong><code>aws sagemaker</code> 常見動詞開頭</strong>：
                  <br/>• <code>describe-</code>：查詢詳細狀態（如 <code>describe-endpoint</code>）
                  <br/>• <code>update-</code>：更新設定或審核狀態（如 <code>update-model-package</code> 設為 <code>Approved</code>）
                  <br/>• <code>start-</code>：啟動工作流（如 <code>start-pipeline-execution</code>）
                  <br/>• <code>delete-</code> / <code>stop-</code>：刪除或停止（小心別誤選！）
                </li>
                <li><strong><code>aws bedrock</code> vs. <code>aws bedrock-runtime</code></strong>：<code>bedrock</code> 用於管理與查詢清單（<code>list-foundation-models</code>）；真正送出 Prompt 執行模型推論要用 <code>bedrock-runtime invoke-model</code>！</li>
                <li><strong>其他必背 SAA CLI</strong>：<code>aws secretsmanager get-secret-value</code>（讀取加密帳密）、<code>aws dynamodb create-table --billing-mode PAY_PER_REQUEST</code>（建立按需免預估容量資料表）。</li>
              </ul>
            </div>
          </div>
        </div>
      </details>
    `;
  }

  /* =========================================================
     MAIN RENDER
     ========================================================= */
  function render(container) {
    syncLabCheckpoint();
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const labsData = window.AWS_PREP.LABS;
    const completed = store.getState().completedLabs || {};

    const allLabs = [
      ...labsData.iamLabs,
      ...labsData.vpcLabs,
      ...labsData.archLabs,
      ...labsData.cliLabs
    ];
    const scopeLabs = showAllTracks ? allLabs : allLabs.filter(x => x.track === track);
    const totalLabs = scopeLabs.length;
    const doneCount = scopeLabs.filter(x => completed[x.id]).length;
    const labPct = Math.round((doneCount / (totalLabs || 1)) * 100);
    const trackLabel = track === "SAA" ? "SAA-C03" : "MLA-C02";

    const iamCount = getVisibleLabs(labsData.iamLabs, track).length;
    const vpcCount = getVisibleLabs(labsData.vpcLabs, track).length;
    const archCount = getVisibleLabs(labsData.archLabs, track).length;
    const cliCount = getVisibleLabs(labsData.cliLabs, track).length;

    container.innerHTML = `
      <div class="card card-compact mb-16">
        <div class="card-header" style="margin-bottom:8px;">
          <div class="card-title">🧪 零成本互動實作練習沙盒（完全離線模擬，不花半毛 AWS 雲端費）</div>
          <span class="badge badge-green">已完成 ${doneCount} / ${totalLabs} 項實作 (${labPct}%)</span>
        </div>
        <div class="progress-track mb-12"><div class="progress-fill green" style="width:${labPct}%"></div></div>
        <div class="btn-row" style="justify-content:space-between; align-items:center;">
          <p class="muted" style="margin:0;">目前檢視範圍：<strong>${showAllTracks ? `SAA-C03 ＋ MLA-C02 全部 ${allLabs.length} 項實作（${trackLabel} 優先）` : `${trackLabel} 專屬完整實作（共 ${totalLabs} 項，依序編號）`}</strong></p>
          <button class="btn btn-secondary btn-sm" id="btn-toggle-lab-scope">
            ${showAllTracks ? `🎯 切換為只看 ${trackLabel} 實作` : `🌐 展開查看 SAA + MLA 全部 (${allLabs.length} 項)`}
          </button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${activeSubTab === "iam" ? "active" : ""}" data-subtab="iam">🔐 1. IAM Policy 除錯器 (${iamCount})</button>
        <button class="tab-btn ${activeSubTab === "vpc" ? "active" : ""}" data-subtab="vpc">🌐 2. VPC 封包追蹤實驗室 (${vpcCount})</button>
        <button class="tab-btn ${activeSubTab === "arch" ? "active" : ""}" data-subtab="arch">🏗️ 3. 架構 & ML 設計實戰 (${archCount})</button>
        <button class="tab-btn ${activeSubTab === "cli" ? "active" : ""}" data-subtab="cli">💻 4. AWS CLI 終端機實戰 (${cliCount})</button>
      </div>

      ${renderLabGuide(activeSubTab)}

      <div id="lab-stage"></div>
    `;

    container.querySelector("#btn-toggle-lab-scope").addEventListener("click", () => {
      showAllTracks = !showAllTracks;
      render(container);
    });

    container.querySelectorAll(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        activeSubTab = btn.dataset.subtab;
        store.saveCheckpoint("labs", { subTab: activeSubTab });
        const tabNames = { iam: "IAM Policy 除錯器", vpc: "VPC 封包追蹤實驗室", arch: "架構 & ML 設計實戰", cli: "AWS CLI 終端機實戰" };
        store.setLastActivity("labs", `實作沙盒：${tabNames[activeSubTab] || activeSubTab}`, { subTab: activeSubTab });
        window.AWS_PREP.App.refreshTopbar();
        render(container);
      });
    });

    const stage = container.querySelector("#lab-stage");
    if (activeSubTab === "iam") renderIamLab(stage, track);
    else if (activeSubTab === "vpc") renderVpcLab(stage, track);
    else if (activeSubTab === "arch") renderArchLab(stage, track);
    else renderCliLab(stage, track);
  }

  function sortByTrack(list, track) {
    return [...list].sort((a, b) => (a.track === track ? -1 : 1) - (b.track === track ? -1 : 1));
  }

  function getVisibleLabs(list, track) {
    if (showAllTracks) return sortByTrack(list, track);
    return list.filter(x => x.track === track);
  }

  /* ---------- 1. IAM Policy Lab (Visual Builder + JSON Mode) ---------- */
  function parsePolicySafe(jsonStr) {
    try {
      const obj = JSON.parse(jsonStr);
      if (!obj || typeof obj !== "object") return { ok: false, error: "Policy 必須為 JSON 物件" };
      const stmts = Array.isArray(obj.Statement)
        ? obj.Statement
        : obj.Statement && typeof obj.Statement === "object"
        ? [obj.Statement]
        : [];
      return {
        ok: true,
        policy: {
          Version: obj.Version || "2012-10-17",
          Statement: stmts.map((s, idx) => ({
            Sid: s.Sid || `Statement${idx + 1}`,
            Effect: String(s.Effect || "Allow").toLowerCase() === "deny" ? "Deny" : "Allow",
            Action: toArray(s.Action),
            Resource: Array.isArray(s.Resource) ? (s.Resource[0] || "*") : (s.Resource || "*"),
            Condition: s.Condition || null
          }))
        }
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  function serializePolicy(policyObj) {
    const clean = {
      Version: policyObj.Version || "2012-10-17",
      Statement: policyObj.Statement.map(s => {
        const out = {
          Sid: s.Sid,
          Effect: s.Effect,
          Action: s.Action.length === 1 ? s.Action[0] : s.Action,
          Resource: s.Resource
        };
        if (s.Condition && Object.keys(s.Condition).length > 0) {
          out.Condition = s.Condition;
        }
        return out;
      })
    };
    return JSON.stringify(clean, null, 2);
  }

  function extractConditionTriplet(cond) {
    if (!cond || typeof cond !== "object") return null;
    const op = Object.keys(cond)[0];
    if (!op || !cond[op]) return null;
    const key = Object.keys(cond[op])[0];
    if (!key) return null;
    const rawVal = cond[op][key];
    const val = Array.isArray(rawVal) ? String(rawVal[0]) : String(rawVal);
    return { op, key, val };
  }

  function renderIamLab(stage, track) {
    const store = window.AWS_PREP.Store;
    const completed = store.getState().completedLabs || {};
    const list = getVisibleLabs(window.AWS_PREP.LABS.iamLabs, track);
    const isRoll = selectedIamId === ROLL_ID;
    if (!isRoll && (!selectedIamId || !list.some(x => x.id === selectedIamId))) selectedIamId = list[0].id;
    const currentIdx = isRoll ? -1 : list.findIndex(x => x.id === selectedIamId);
    const lab = isRoll ? ensureRolledLab("iam", track) : list[currentIdx];

    if (!iamDrafts[lab.id]) {
      const savedDraft = lab.isRolled ? undefined : store.getLabDraft("iam", lab.id);
      iamDrafts[lab.id] = savedDraft !== undefined ? savedDraft : lab.starterPolicy;
    }
    const results = iamLastResults[lab.id];
    const parsedState = parsePolicySafe(iamDrafts[lab.id]);
    const effectiveMode = parsedState.ok ? iamEditMode : "json";

    const actionOptions = lab.actionChips || ["s3:*", "s3:GetObject", "s3:PutObject", "s3:DeleteObject", "kms:Decrypt", "ec2:RunInstances"];
    const resourceOptions = lab.resourceChips || ["*"];

    function updateDraft(newJson) {
      iamDrafts[lab.id] = newJson;
      if (!lab.isRolled) {
        store.saveLabDraft("iam", lab.id, newJson);
        recordLabProgress("iam", lab);
      }
    }

    let editorBodyHtml = "";
    if (effectiveMode === "visual" && parsedState.ok) {
      const stmts = parsedState.policy.Statement;
      editorBodyHtml = `
        <div class="visual-iam-wrap mt-12">
          ${stmts.map((s, idx) => {
            const cond = extractConditionTriplet(s.Condition);
            const allActionsForStmt = Array.from(new Set([...actionOptions, ...s.Action]));
            return `
              <div class="iam-stmt-card" data-stmt-idx="${idx}">
                <div class="card-header" style="margin-bottom:10px;">
                  <div class="btn-row" style="gap:8px;">
                    <span class="badge badge-cyan">Statement #${idx + 1}</span>
                    <button class="btn btn-sm ${s.Effect === "Allow" ? "btn-success" : "btn-secondary"}" data-stmt-effect="${idx}" data-val="Allow">Allow（允許）</button>
                    <button class="btn btn-sm ${s.Effect === "Deny" ? "btn-danger" : "btn-secondary"}" data-stmt-effect="${idx}" data-val="Deny">Deny（拒絕）</button>
                  </div>
                  ${stmts.length > 1 ? `<button class="btn btn-sm btn-danger" data-stmt-del="${idx}">🗑️ 刪除這條</button>` : ""}
                </div>

                <div class="mb-12">
                  <div class="small muted mb-12" style="margin-bottom:6px;"><strong>Action（點選要包含的 AWS 動作，可複選）：</strong></div>
                  <div class="chip-grid">
                    ${allActionsForStmt.map(act => `
                      <button class="service-chip ${s.Action.includes(act) ? "selected" : ""}" data-stmt-act="${idx}" data-act="${escapeHtml(act)}">${escapeHtml(act)}</button>
                    `).join("")}
                  </div>
                </div>

                <div class="mb-12">
                  <div class="small muted" style="margin-bottom:6px;"><strong>Resource（點選快捷 ARN 或直接編輯）：</strong></div>
                  <div class="chip-grid mb-12" style="margin-bottom:6px;">
                    ${resourceOptions.map(res => `
                      <button class="service-chip ${s.Resource === res ? "selected" : ""}" data-stmt-res-chip="${idx}" data-res="${escapeHtml(res)}">${escapeHtml(res)}</button>
                    `).join("")}
                  </div>
                  <input type="text" class="input" style="width:100%; font-family:var(--font-mono); font-size:12.5px;" data-stmt-res-input="${idx}" value="${escapeHtml(s.Resource)}" />
                </div>

                <div class="topic-box" style="margin-top:8px;">
                  <label style="cursor:pointer; font-size:13px; font-weight:600;">
                    <input type="checkbox" data-stmt-cond-toggle="${idx}" ${cond ? "checked" : ""} />
                    啟用 Condition（附加條件，例如限制 HTTPS 或 Region）
                  </label>
                  ${cond ? `
                    <div class="iam-cond-grid mt-12">
                      <div>
                        <div class="small muted">Operator</div>
                        <select class="select" style="width:100%; margin-top:4px;" data-stmt-cond-op="${idx}" title="${escapeHtml(cond.op)}">
                          ${["Bool", "StringEquals", "StringNotEquals", "StringLike", "StringNotLike", "IpAddress"].map(op => `<option value="${op}" ${cond.op === op ? "selected" : ""}>${op}</option>`).join("")}
                        </select>
                      </div>
                      <div>
                        <div class="small muted">Condition Key</div>
                        <select class="select" style="width:100%; margin-top:4px;" data-stmt-cond-key="${idx}" title="${escapeHtml(cond.key)}">
                          ${["aws:SecureTransport", "aws:RequestedRegion", "aws:MultiFactorAuthPresent", "aws:SourceIp", "aws:PrincipalOrgID", "aws:SourceVpc"].map(k => `<option value="${k}" ${cond.key === k ? "selected" : ""}>${k}</option>`).join("")}
                        </select>
                      </div>
                      <div>
                        <div class="small muted">Value</div>
                        <input type="text" class="input" style="width:100%; margin-top:4px; font-family:var(--font-mono);" data-stmt-cond-val="${idx}" value="${escapeHtml(cond.val)}" placeholder="false / ap-northeast-1" />
                      </div>
                    </div>
                  ` : ""}
                </div>
              </div>
            `;
          }).join("")}

          <button class="btn btn-secondary btn-sm mb-12" id="btn-add-stmt">＋ 新增一條 Statement 規則</button>

          <details class="mt-12">
            <summary class="small muted" style="cursor:pointer; user-select:none;">👀 展開檢視即時同步產生的真實 IAM Policy JSON</summary>
            <pre class="code-preview mt-12">${escapeHtml(iamDrafts[lab.id])}</pre>
          </details>
        </div>
      `;
    } else {
      editorBodyHtml = `
        <div class="mt-12">
          <div class="btn-row mb-12" style="justify-content:space-between;">
            <span class="badge ${parsedState.ok ? "badge-green" : "badge-red"}">
              ${parsedState.ok ? "✅ JSON 語法正確" : "❌ JSON 語法錯誤：" + escapeHtml(parsedState.error)}
            </span>
            <button class="btn btn-secondary btn-sm" id="btn-format-json">✨ 自動排版 JSON</button>
          </div>
          <div class="small muted" style="margin-bottom:6px;">快捷插入題目 ARN（免手敲長字串，點擊插入游標處）：</div>
          <div class="chip-grid mb-12">
            ${resourceOptions.map(res => `<button class="service-chip" data-insert-arn="${escapeHtml(res)}">${escapeHtml(res)}</button>`).join("")}
          </div>
          <textarea id="iam-editor" class="textarea code-editor" spellcheck="false">${escapeHtml(iamDrafts[lab.id])}</textarea>
          <div class="small muted mt-12" style="margin-top:4px;">💡 支援按 <code>Tab</code> 鍵自動縮排 2 格。</div>
        </div>
      `;
    }

    stage.innerHTML = `
      <div class="lab-split">
        <div class="card card-compact">
          <div class="card-title mb-12">IAM 實作清單</div>
          ${list.map((item, idx) => `
            <button class="lab-list-item ${!isRoll && item.id === lab.id ? "active" : ""}" data-id="${item.id}">
              <div class="lab-item-title">${completed[item.id] ? "✅ " : ""}任務 ${idx + 1}：${escapeHtml(item.title)}</div>
              <div class="btn-row" style="gap:6px;">
                <span class="badge ${item.track === "SAA" ? "badge-blue" : "badge-purple"}">${item.track}</span>
                <span class="badge badge-accent">${item.difficulty}</span>
              </div>
            </button>
          `).join("")}
          ${renderRollSidebarItem("iam", isRoll)}
        </div>

        <div class="card">
          ${isRoll ? renderRollControlPanel("iam", track, lab) : ""}
          <div class="card-header">
            <div>
              <div class="card-title">${isRoll ? "🎲 隨機實戰：" : `任務 ${currentIdx + 1}：`}${escapeHtml(lab.title)}</div>
              <p class="muted mt-12">${formatInlineCode(lab.scenario)}</p>
            </div>
          </div>

          ${renderLabGlossaryDrawer(lab)}
          ${renderOpsSpecDrawer(lab)}

          <div class="btn-row mb-12" style="justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:10px;">
            <div class="btn-row" style="gap:6px;">
              <button class="tab-btn ${effectiveMode === "visual" ? "active" : ""}" id="btn-iam-mode-visual">🧩 視覺積木模式（推薦，免手打逗號）</button>
              <button class="tab-btn ${effectiveMode === "json" ? "active" : ""}" id="btn-iam-mode-json">📝 JSON 程式碼模式</button>
            </div>
            <span class="small muted">評估順序：Explicit Deny &gt; Allow &gt; Implicit Deny</span>
          </div>

          ${editorBodyHtml}

          <div class="btn-row mt-16">
            <button class="btn btn-primary" id="btn-run-iam">▶ 執行 Policy 驗證測試</button>
            <button class="btn btn-secondary" id="btn-hint-iam">💡 提示</button>
            <button class="btn btn-secondary" id="btn-sol-iam">👀 載入參考解答</button>
            <button class="btn btn-secondary" id="btn-reset-iam">↺ 還原初始題目</button>
          </div>

          <div id="iam-hint-box" class="explanation-box" style="display:none;">
            <h4>💡 除錯提示</h4>
            <p class="muted">${formatInlineCode(lab.hint)}</p>
          </div>

          <div class="mt-16">
            <div class="card-header" style="margin-bottom:10px;">
              <div class="card-title" style="font-size:14.5px;">自動化權限測試案例</div>
              <button class="btn btn-secondary btn-sm" id="btn-toggle-iam-test-details">
                ${showIamTestDetails ? "🙈 隱藏測試底層 Action / ARN" : "🔍 顯示測試底層 Action / ARN"}
              </button>
            </div>
            ${results && results.error
              ? `<div class="test-result-row fail"><strong>JSON 語法錯誤：</strong> ${escapeHtml(results.error)}</div>`
              : lab.tests.map((t, idx) => {
                  const r = results && results.items ? results.items[idx] : null;
                  const cls = r ? (r.pass ? "pass" : "fail") : "";
                  const revealTech = showIamTestDetails || Boolean(r);
                  return `
                    <div class="test-result-row ${cls}">
                      <div>
                        <div><strong>測試 ${idx + 1}：</strong>${escapeHtml(t.desc)}</div>
                        ${revealTech ? `<div class="small muted">Action: <code>${escapeHtml(t.action)}</code> &bull; Resource: <code>${escapeHtml(t.resource)}</code></div>` : ""}
                        ${r ? `<div class="small mt-12" style="margin-top:4px;">模擬器結果：<strong>${r.actual}</strong>（${escapeHtml(r.reason)}）</div>` : ""}
                      </div>
                      <div>
                        ${r ? `<span class="badge ${r.pass ? "badge-green" : "badge-red"}">${r.pass ? "PASS" : "FAIL"}</span>` : `<span class="badge badge-blue">預期: ${t.expected}</span>`}
                      </div>
                    </div>
                  `;
                }).join("")}
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll(".lab-list-item").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedIamId = btn.dataset.id;
        if (selectedIamId !== ROLL_ID) {
          const targetLab = list.find(x => x.id === selectedIamId);
          if (targetLab) recordLabProgress("iam", targetLab);
        }
        renderIamLab(stage, track);
      });
    });

    if (isRoll) bindRollControlPanel(stage, "iam", track, renderIamLab);

    const toggleTestDetailsBtn = stage.querySelector("#btn-toggle-iam-test-details");
    if (toggleTestDetailsBtn) {
      toggleTestDetailsBtn.addEventListener("click", () => {
        showIamTestDetails = !showIamTestDetails;
        renderIamLab(stage, track);
      });
    }

    stage.querySelector("#btn-iam-mode-visual").addEventListener("click", () => {
      const check = parsePolicySafe(iamDrafts[lab.id]);
      if (!check.ok) {
        window.AWS_PREP.App.toast("❌ 目前 JSON 有語法錯誤，請先修正或點『還原初始題目』再切回視覺模式。");
        return;
      }
      iamEditMode = "visual";
      renderIamLab(stage, track);
    });

    stage.querySelector("#btn-iam-mode-json").addEventListener("click", () => {
      iamEditMode = "json";
      renderIamLab(stage, track);
    });

    // Visual Builder Event Bindings
    if (effectiveMode === "visual" && parsedState.ok) {
      const policy = parsedState.policy;

      stage.querySelectorAll("[data-stmt-effect]").forEach(btn => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.stmtEffect);
          policy.Statement[i].Effect = btn.dataset.val;
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      stage.querySelectorAll("[data-stmt-del]").forEach(btn => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.stmtDel);
          policy.Statement.splice(i, 1);
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      stage.querySelectorAll("[data-stmt-act]").forEach(btn => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.stmtAct);
          const act = btn.dataset.act;
          const arr = policy.Statement[i].Action;
          const pos = arr.indexOf(act);
          if (pos >= 0) {
            if (arr.length > 1) arr.splice(pos, 1);
            else window.AWS_PREP.App.toast("每條 Statement 至少需要保留 1 個 Action，請先點選其他 Action 再取消。");
          } else {
            arr.push(act);
          }
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      stage.querySelectorAll("[data-stmt-res-chip]").forEach(btn => {
        btn.addEventListener("click", () => {
          const i = Number(btn.dataset.stmtResChip);
          policy.Statement[i].Resource = btn.dataset.res;
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      stage.querySelectorAll("[data-stmt-res-input]").forEach(inp => {
        inp.addEventListener("change", () => {
          const i = Number(inp.dataset.stmtResInput);
          policy.Statement[i].Resource = inp.value.trim() || "*";
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      stage.querySelectorAll("[data-stmt-cond-toggle]").forEach(chk => {
        chk.addEventListener("change", () => {
          const i = Number(chk.dataset.stmtCondToggle);
          if (chk.checked) {
            policy.Statement[i].Condition = { Bool: { "aws:SecureTransport": "false" } };
          } else {
            policy.Statement[i].Condition = null;
          }
          updateDraft(serializePolicy(policy));
          renderIamLab(stage, track);
        });
      });

      const updateCondPart = (idx, field, val) => {
        const cur = extractConditionTriplet(policy.Statement[idx].Condition) || { op: "Bool", key: "aws:SecureTransport", val: "false" };
        cur[field] = val;
        policy.Statement[idx].Condition = { [cur.op]: { [cur.key]: cur.val } };
        updateDraft(serializePolicy(policy));
        renderIamLab(stage, track);
      };

      stage.querySelectorAll("[data-stmt-cond-op]").forEach(sel => {
        sel.addEventListener("change", () => updateCondPart(Number(sel.dataset.stmtCondOp), "op", sel.value));
      });
      stage.querySelectorAll("[data-stmt-cond-key]").forEach(sel => {
        sel.addEventListener("change", () => updateCondPart(Number(sel.dataset.stmtCondKey), "key", sel.value));
      });
      stage.querySelectorAll("[data-stmt-cond-val]").forEach(inp => {
        inp.addEventListener("change", () => updateCondPart(Number(inp.dataset.stmtCondVal), "val", inp.value.trim()));
      });

      stage.querySelector("#btn-add-stmt").addEventListener("click", () => {
        policy.Statement.push({
          Sid: `CustomRule${policy.Statement.length + 1}`,
          Effect: "Allow",
          Action: [actionOptions[0] || "s3:GetObject"],
          Resource: resourceOptions[0] || "*",
          Condition: null
        });
        updateDraft(serializePolicy(policy));
        renderIamLab(stage, track);
      });
    } else {
      // JSON Mode Event Bindings
      const editor = stage.querySelector("#iam-editor");
      editor.addEventListener("input", () => {
        updateDraft(editor.value);
      });
      editor.addEventListener("keydown", e => {
        if (e.key === "Tab") {
          e.preventDefault();
          const start = editor.selectionStart;
          const end = editor.selectionEnd;
          editor.value = editor.value.substring(0, start) + "  " + editor.value.substring(end);
          editor.selectionStart = editor.selectionEnd = start + 2;
          updateDraft(editor.value);
        }
      });

      const fmtBtn = stage.querySelector("#btn-format-json");
      if (fmtBtn) {
        fmtBtn.addEventListener("click", () => {
          try {
            const formatted = JSON.stringify(JSON.parse(editor.value), null, 2);
            updateDraft(formatted);
            renderIamLab(stage, track);
            window.AWS_PREP.App.toast("✨ 已自動排版 JSON！");
          } catch (err) {
            window.AWS_PREP.App.toast("❌ JSON 語法有誤無法排版：" + err.message);
          }
        });
      }

      stage.querySelectorAll("[data-insert-arn]").forEach(btn => {
        btn.addEventListener("click", () => {
          const text = btn.dataset.insertArn;
          const start = editor.selectionStart;
          const end = editor.selectionEnd;
          editor.value = editor.value.substring(0, start) + text + editor.value.substring(end);
          editor.selectionStart = editor.selectionEnd = start + text.length;
          editor.focus();
          updateDraft(editor.value);
        });
      });
    }

    stage.querySelector("#btn-hint-iam").addEventListener("click", () => {
      const box = stage.querySelector("#iam-hint-box");
      box.style.display = box.style.display === "none" ? "block" : "none";
    });

    stage.querySelector("#btn-sol-iam").addEventListener("click", () => {
      updateDraft(lab.solutionPolicy);
      delete iamLastResults[lab.id];
      window.AWS_PREP.App.toast("已載入參考解答，請點擊「執行 Policy 驗證測試」觀察評估原因！");
      renderIamLab(stage, track);
    });

    stage.querySelector("#btn-reset-iam").addEventListener("click", () => {
      iamDrafts[lab.id] = lab.starterPolicy;
      store.clearLabDraft("iam", lab.id);
      delete iamLastResults[lab.id];
      renderIamLab(stage, track);
    });

    stage.querySelector("#btn-run-iam").addEventListener("click", () => {
      const currentJson = iamDrafts[lab.id];
      try {
        const parsed = JSON.parse(currentJson);
        if (!parsed.Statement) throw new Error("缺少必要的 \"Statement\" 欄位。");
        const items = lab.tests.map(t => {
          const ev = evaluateIamPolicy(parsed, t);
          return {
            actual: ev.decision,
            reason: ev.reason,
            pass: ev.decision === t.expected
          };
        });
        iamLastResults[lab.id] = { items };
        if (items.every(x => x.pass)) {
          completeLabOrRoll("iam", lab, "🎉 全部測試通過！已記錄完成此 IAM 實作！", "🎉 隨機 IAM 實戰通關！按下「🎲 重新 Roll 一題」繼續挑戰！");
        } else {
          window.AWS_PREP.App.toast("還有部分測試未通過，請查看各筆評估原因進行修改。");
        }
      } catch (err) {
        iamLastResults[lab.id] = { error: err.message };
      }
      renderIamLab(stage, track);
    });
  }

  /* ---------- 2. VPC Packet Tracer Lab ---------- */
  function renderVpcLab(stage, track) {
    const store = window.AWS_PREP.Store;
    const completed = store.getState().completedLabs || {};
    const list = getVisibleLabs(window.AWS_PREP.LABS.vpcLabs, track);
    const isRoll = selectedVpcId === ROLL_ID;
    if (!isRoll && (!selectedVpcId || !list.some(x => x.id === selectedVpcId))) selectedVpcId = list[0].id;
    const currentIdx = isRoll ? -1 : list.findIndex(x => x.id === selectedVpcId);
    const lab = isRoll ? ensureRolledLab("vpc", track) : list[currentIdx];

    if (!vpcConfigs[lab.id]) {
      const savedVpc = lab.isRolled ? undefined : store.getLabDraft("vpc", lab.id);
      vpcConfigs[lab.id] = savedVpc ? Object.assign({}, lab.initialConfig, savedVpc) : Object.assign({}, lab.initialConfig);
    }
    const cfg = vpcConfigs[lab.id];
    const trace = vpcTraces[lab.id];

    let controlsHtml = "";
    if (lab.flowType === "internet-to-public") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>Public Subnet Route Table (0.0.0.0/0)</h5>
            <select class="select" id="vpc-pubRouteTarget" style="width:100%;">
              <option value="local-only" ${cfg.pubRouteTarget === "local-only" ? "selected" : ""}>僅 local（無對外路由）</option>
              <option value="igw" ${cfg.pubRouteTarget === "igw" ? "selected" : ""}>Internet Gateway (IGW)</option>
              <option value="nat-gw" ${cfg.pubRouteTarget === "nat-gw" ? "selected" : ""}>NAT Gateway</option>
              <option value="vgw" ${cfg.pubRouteTarget === "vgw" ? "selected" : ""}>Virtual Private Gateway</option>
              <option value="s3-ep" ${cfg.pubRouteTarget === "s3-ep" ? "selected" : ""}>S3 Gateway Endpoint</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>Web EC2 Security Group</h5>
            <label><input type="checkbox" id="vpc-sgInbound443" ${cfg.sgInbound443 ? "checked" : ""}/> 允許 Inbound TCP 443 (0.0.0.0/0)</label>
          </div>
          <div class="topic-box">
            <h5>Public NACL — Inbound 規則</h5>
            <label><input type="checkbox" id="vpc-naclInbound443" ${cfg.naclInbound443 ? "checked" : ""}/> Rule #100: Allow TCP 443 Inbound</label>
          </div>
          <div class="topic-box">
            <h5>Public NACL — Outbound 規則</h5>
            <label><input type="checkbox" id="vpc-naclOutboundEphemeral" ${cfg.naclOutboundEphemeral ? "checked" : ""}/> Rule #100: Allow Ephemeral (1024–65535)</label>
          </div>
        </div>
      `;
    } else if (lab.flowType === "private-to-s3") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>Private Subnet 存取 S3 路徑</h5>
            <select class="select" id="vpc-privRouteTarget" style="width:100%;">
              <option value="local-only" ${cfg.privRouteTarget === "local-only" ? "selected" : ""}>僅 local 路由</option>
              <option value="nat-gw" ${cfg.privRouteTarget === "nat-gw" ? "selected" : ""}>NAT Gateway</option>
              <option value="igw" ${cfg.privRouteTarget === "igw" ? "selected" : ""}>Internet Gateway (IGW)</option>
              <option value="s3-interface-ep" ${cfg.privRouteTarget === "s3-interface-ep" ? "selected" : ""}>S3 Interface Endpoint</option>
              <option value="s3-gateway-ep" ${cfg.privRouteTarget === "s3-gateway-ep" ? "selected" : ""}>S3 Gateway Endpoint</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>Private EC2 Security Group Outbound</h5>
            <label><input type="checkbox" id="vpc-sgOutbound443" ${cfg.sgOutbound443 ? "checked" : ""}/> 放行 Outbound HTTPS (TCP 443)</label>
          </div>
        </div>
      `;
    } else if (lab.flowType === "private-to-internet") {
      const pubDev = cfg.pubDevice || (cfg.pubHasNatGw ? "nat-gw" : "none");
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>Public Subnet 部署元件</h5>
            <select class="select" id="vpc-pubDevice" style="width:100%;">
              <option value="none" ${pubDev === "none" ? "selected" : ""}>無額外網路設備</option>
              <option value="nat-gw" ${pubDev === "nat-gw" ? "selected" : ""}>部署 NAT Gateway</option>
              <option value="bastion" ${pubDev === "bastion" ? "selected" : ""}>部署 Bastion Host</option>
              <option value="peering" ${pubDev === "peering" ? "selected" : ""}>建立 VPC Peering</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>Private Subnet Route Table (0.0.0.0/0)</h5>
            <select class="select" id="vpc-privRouteTarget" style="width:100%;">
              <option value="local-only" ${cfg.privRouteTarget === "local-only" ? "selected" : ""}>僅 local 路由</option>
              <option value="igw" ${cfg.privRouteTarget === "igw" ? "selected" : ""}>Internet Gateway (IGW)</option>
              <option value="nat-gw" ${cfg.privRouteTarget === "nat-gw" ? "selected" : ""}>NAT Gateway</option>
              <option value="egress-igw" ${cfg.privRouteTarget === "egress-igw" ? "selected" : ""}>Egress-Only IGW (IPv6)</option>
              <option value="s3-ep" ${cfg.privRouteTarget === "s3-ep" ? "selected" : ""}>S3 Gateway Endpoint</option>
            </select>
          </div>
        </div>
      `;
    } else if (lab.flowType === "sagemaker-private") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>S3 訓練資料連線</h5>
            <label><input type="checkbox" id="vpc-s3GatewayEp" ${cfg.s3GatewayEp ? "checked" : ""}/> 啟用 S3 Gateway Endpoint</label>
          </div>
          <div class="topic-box">
            <h5>容器映像檔拉取</h5>
            <label><input type="checkbox" id="vpc-ecrInterfaceEp" ${cfg.ecrInterfaceEp ? "checked" : ""}/> 啟用 ECR Interface Endpoints</label>
          </div>
          <div class="topic-box">
            <h5>訓練容器隔離設定</h5>
            <label><input type="checkbox" id="vpc-networkIsolation" ${cfg.networkIsolation ? "checked" : ""}/> 開啟 EnableNetworkIsolation</label>
          </div>
          <div class="topic-box">
            <h5>公網閘道配置</h5>
            <label><input type="checkbox" id="vpc-attachIgw" ${cfg.attachIgw ? "checked" : ""}/> 掛載 Internet Gateway (公網)</label>
          </div>
          <div class="topic-box">
            <h5>外部套件下載通道</h5>
            <label><input type="checkbox" id="vpc-useNatGw" ${cfg.useNatGw ? "checked" : ""}/> 透過 NAT Gateway 連 PyPI</label>
          </div>
        </div>
      `;
    } else if (lab.flowType === "three-tier-sg") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>ALB SG Inbound (443)</h5>
            <select class="select" id="vpc-albSource" style="width:100%;">
              <option value="0.0.0.0/0" ${cfg.albSource === "0.0.0.0/0" ? "selected" : ""}>0.0.0.0/0（公網來源）</option>
              <option value="10.0.0.0/16" ${cfg.albSource === "10.0.0.0/16" ? "selected" : ""}>10.0.0.0/16（VPC 網段）</option>
              <option value="alb-sg" ${cfg.albSource === "alb-sg" ? "selected" : ""}>alb-sg（ALB 群組）</option>
              <option value="app-sg" ${cfg.albSource === "app-sg" ? "selected" : ""}>app-sg（App 群組）</option>
              <option value="rds-sg" ${cfg.albSource === "rds-sg" ? "selected" : ""}>rds-sg（RDS 群組）</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>App EC2 SG Inbound (8080)</h5>
            <select class="select" id="vpc-appSource" style="width:100%;">
              <option value="0.0.0.0/0" ${cfg.appSource === "0.0.0.0/0" ? "selected" : ""}>0.0.0.0/0（公網來源）</option>
              <option value="10.0.0.0/16" ${cfg.appSource === "10.0.0.0/16" ? "selected" : ""}>10.0.0.0/16（VPC 網段）</option>
              <option value="alb-sg" ${cfg.appSource === "alb-sg" ? "selected" : ""}>alb-sg（ALB 群組）</option>
              <option value="app-sg" ${cfg.appSource === "app-sg" ? "selected" : ""}>app-sg（App 群組）</option>
              <option value="rds-sg" ${cfg.appSource === "rds-sg" ? "selected" : ""}>rds-sg（RDS 群組）</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>RDS MySQL SG Inbound (3306)</h5>
            <select class="select" id="vpc-rdsSource" style="width:100%;">
              <option value="0.0.0.0/0" ${cfg.rdsSource === "0.0.0.0/0" ? "selected" : ""}>0.0.0.0/0（公網來源）</option>
              <option value="10.0.0.0/16" ${cfg.rdsSource === "10.0.0.0/16" ? "selected" : ""}>10.0.0.0/16（VPC 網段）</option>
              <option value="alb-sg" ${cfg.rdsSource === "alb-sg" ? "selected" : ""}>alb-sg（ALB 群組）</option>
              <option value="app-sg" ${cfg.rdsSource === "app-sg" ? "selected" : ""}>app-sg（App 群組）</option>
              <option value="rds-sg" ${cfg.rdsSource === "rds-sg" ? "selected" : ""}>rds-sg（RDS 群組）</option>
            </select>
          </div>
        </div>
      `;
    } else if (lab.flowType === "enterprise-tgw") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>50 個企業 VPC 互連架構</h5>
            <select class="select" id="vpc-vpcInterconnect" style="width:100%;">
              <option value="peering" ${cfg.vpcInterconnect === "peering" ? "selected" : ""}>VPC Peering 網狀直連</option>
              <option value="tgw" ${cfg.vpcInterconnect === "tgw" ? "selected" : ""}>AWS Transit Gateway</option>
              <option value="privatelink" ${cfg.vpcInterconnect === "privatelink" ? "selected" : ""}>AWS PrivateLink 端點</option>
              <option value="vgw" ${cfg.vpcInterconnect === "vgw" ? "selected" : ""}>獨立 Site-to-Site VPN</option>
              <option value="igw" ${cfg.vpcInterconnect === "igw" ? "selected" : ""}>NAT Gateway ＋ IGW</option>
            </select>
          </div>
          <div class="topic-box">
            <h5>Direct Connect 傳輸加密</h5>
            <select class="select" id="vpc-dxEncryption" style="width:100%;">
              <option value="none" ${cfg.dxEncryption === "none" ? "selected" : ""}>Direct Connect 預設連線</option>
              <option value="sg-nacl" ${cfg.dxEncryption === "sg-nacl" ? "selected" : ""}>設定 Security Group 規則</option>
              <option value="kms-s3" ${cfg.dxEncryption === "kms-s3" ? "selected" : ""}>啟用 AWS KMS 磁碟加密</option>
              <option value="vpn-or-macsec" ${cfg.dxEncryption === "vpn-or-macsec" ? "selected" : ""}>DX 疊加 IPSec VPN / MACsec</option>
              <option value="acm-cert" ${cfg.dxEncryption === "acm-cert" ? "selected" : ""}>掛載 AWS ACM 憑證</option>
            </select>
          </div>
        </div>
      `;
    } else if (lab.flowType === "bedrock-private") {
      controlsHtml = `
        <div class="vpc-controls-grid">
          <div class="topic-box">
            <h5>Bedrock 私網端點</h5>
            <label><input type="checkbox" id="vpc-bedrockInterfaceEp" ${cfg.bedrockInterfaceEp ? "checked" : ""}/> 啟用 bedrock-runtime Interface EP</label>
          </div>
          <div class="topic-box">
            <h5>KMS 私網端點</h5>
            <label><input type="checkbox" id="vpc-kmsInterfaceEp" ${cfg.kmsInterfaceEp ? "checked" : ""}/> 啟用 kms Interface EP</label>
          </div>
          <div class="topic-box">
            <h5>App Security Group Outbound</h5>
            <label><input type="checkbox" id="vpc-sgOutbound443" ${cfg.sgOutbound443 ? "checked" : ""}/> 放行 Outbound TCP 443</label>
          </div>
          <div class="topic-box">
            <h5>NAT 外部轉發</h5>
            <label><input type="checkbox" id="vpc-useNatForBedrock" ${cfg.useNatForBedrock ? "checked" : ""}/> 透過 NAT Gateway 呼叫 Bedrock</label>
          </div>
          <div class="topic-box">
            <h5>Gateway 端點替代</h5>
            <label><input type="checkbox" id="vpc-useS3EpInstead" ${cfg.useS3EpInstead ? "checked" : ""}/> 改建 S3 Gateway Endpoint 代替</label>
          </div>
        </div>
      `;
    }

    stage.innerHTML = `
      <div class="lab-split">
        <div class="card card-compact">
          <div class="card-title mb-12">VPC 網路實驗清單</div>
          ${list.map((item, idx) => `
            <button class="lab-list-item ${!isRoll && item.id === lab.id ? "active" : ""}" data-id="${item.id}">
              <div class="lab-item-title">${completed[item.id] ? "✅ " : ""}情境 ${idx + 1}：${escapeHtml(item.title)}</div>
              <span class="badge ${item.track === "SAA" ? "badge-blue" : "badge-purple"}">${item.track}</span>
            </button>
          `).join("")}
          ${renderRollSidebarItem("vpc", isRoll)}
        </div>

        <div class="card">
          ${isRoll ? renderRollControlPanel("vpc", track, lab) : ""}
          <div class="card-title">${isRoll ? "🎲 隨機實戰：" : `情境 ${currentIdx + 1}：`}${escapeHtml(lab.title)}</div>
          <p class="muted mt-12 mb-16">${formatInlineCode(lab.goal)}</p>

          ${renderLabGlossaryDrawer(lab)}
          ${renderOpsSpecDrawer(lab)}

          <div class="vpc-diagram-wrap mb-16">
            ${renderVpcSvg(lab, cfg, Boolean(trace))}
          </div>

          ${controlsHtml}

          <div class="btn-row mt-16">
            <button class="btn btn-primary" id="btn-trace-vpc">📡 執行封包追蹤驗證 (Trace Packet)</button>
            <button class="btn btn-secondary" id="btn-reset-vpc">↺ 重置拓樸設定</button>
          </div>

          ${trace ? `
            <div class="hop-trace">
              ${trace.hops.map(h => `
                <div class="hop-item ${h.ok ? "ok" : "blocked"}">
                  <span>${h.ok ? "✅" : "❌"}</span>
                  <div>
                    <strong>${escapeHtml(h.label)}</strong>
                    <div class="small muted">${escapeHtml(h.detail)}</div>
                  </div>
                </div>
              `).join("")}
            </div>
            ${trace.success ? `
              <div class="explanation-box">
                <h4>🎯 架構核心解析</h4>
                <p class="muted">${escapeHtml(lab.explanation)}</p>
              </div>
            ` : ""}
          ` : ""}
        </div>
      </div>
    `;

    stage.querySelectorAll(".lab-list-item").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedVpcId = btn.dataset.id;
        if (selectedVpcId !== ROLL_ID) {
          const targetLab = list.find(x => x.id === selectedVpcId);
          if (targetLab) recordLabProgress("vpc", targetLab);
        }
        renderVpcLab(stage, track);
      });
    });

    if (isRoll) bindRollControlPanel(stage, "vpc", track, renderVpcLab);

    const bindInput = (id, key, isCheckbox) => {
      const el = stage.querySelector("#" + id);
      if (!el) return;
      el.addEventListener("change", () => {
        cfg[key] = isCheckbox ? el.checked : el.value;
        delete vpcTraces[lab.id];
        if (!lab.isRolled) {
          store.saveLabDraft("vpc", lab.id, cfg);
          recordLabProgress("vpc", lab);
        }
        renderVpcLab(stage, track);
      });
    };

    bindInput("vpc-pubRouteTarget", "pubRouteTarget", false);
    bindInput("vpc-privRouteTarget", "privRouteTarget", false);
    bindInput("vpc-sgInbound443", "sgInbound443", true);
    bindInput("vpc-sgOutbound443", "sgOutbound443", true);
    bindInput("vpc-naclInbound443", "naclInbound443", true);
    bindInput("vpc-naclOutboundEphemeral", "naclOutboundEphemeral", true);
    bindInput("vpc-pubHasNatGw", "pubHasNatGw", true);
    const pubDevEl = stage.querySelector("#vpc-pubDevice");
    if (pubDevEl) {
      pubDevEl.addEventListener("change", () => {
        cfg.pubDevice = pubDevEl.value;
        cfg.pubHasNatGw = pubDevEl.value === "nat-gw";
        delete vpcTraces[lab.id];
        if (!lab.isRolled) {
          store.saveLabDraft("vpc", lab.id, cfg);
          recordLabProgress("vpc", lab);
        }
        renderVpcLab(stage, track);
      });
    }
    bindInput("vpc-s3GatewayEp", "s3GatewayEp", true);
    bindInput("vpc-ecrInterfaceEp", "ecrInterfaceEp", true);
    bindInput("vpc-networkIsolation", "networkIsolation", true);
    bindInput("vpc-attachIgw", "attachIgw", true);
    bindInput("vpc-useNatGw", "useNatGw", true);
    bindInput("vpc-albSource", "albSource", false);
    bindInput("vpc-appSource", "appSource", false);
    bindInput("vpc-rdsSource", "rdsSource", false);
    bindInput("vpc-vpcInterconnect", "vpcInterconnect", false);
    bindInput("vpc-dxEncryption", "dxEncryption", false);
    bindInput("vpc-bedrockInterfaceEp", "bedrockInterfaceEp", true);
    bindInput("vpc-kmsInterfaceEp", "kmsInterfaceEp", true);
    bindInput("vpc-useNatForBedrock", "useNatForBedrock", true);
    bindInput("vpc-useS3EpInstead", "useS3EpInstead", true);

    stage.querySelector("#btn-trace-vpc").addEventListener("click", () => {
      const res = traceVpcLab(lab, cfg);
      vpcTraces[lab.id] = res;
      if (res.success) {
        completeLabOrRoll("vpc", lab, "🎉 封包追蹤全數通過！已標記完成此 VPC 實作！", "🎉 隨機 VPC 故障排解成功！按下「🎲 重新 Roll 一題」繼續挑戰！");
      } else {
        window.AWS_PREP.App.toast("封包在某個節點被攔截或未符合成本/安全規則，請檢查紅色節點！");
      }
      renderVpcLab(stage, track);
    });

    stage.querySelector("#btn-reset-vpc").addEventListener("click", () => {
      vpcConfigs[lab.id] = Object.assign({}, lab.initialConfig);
      store.clearLabDraft("vpc", lab.id);
      delete vpcTraces[lab.id];
      renderVpcLab(stage, track);
    });
  }

  /* ---------- 3. Architecture Designer Lab ---------- */
  function renderArchLab(stage, track) {
    const store = window.AWS_PREP.Store;
    const completed = store.getState().completedLabs || {};
    const list = getVisibleLabs(window.AWS_PREP.LABS.archLabs, track);
    const isRoll = selectedArchId === ROLL_ID;
    if (!isRoll && (!selectedArchId || !list.some(x => x.id === selectedArchId))) selectedArchId = list[0].id;
    const currentIdx = isRoll ? -1 : list.findIndex(x => x.id === selectedArchId);
    const lab = isRoll ? ensureRolledLab("arch", track) : list[currentIdx];

    if (!archSelections[lab.id]) {
      const savedArch = lab.isRolled ? undefined : store.getLabDraft("arch", lab.id);
      archSelections[lab.id] = savedArch ? Object.assign({}, savedArch) : {};
    }
    const sel = archSelections[lab.id];
    const evalDone = archEvaluations[lab.id];

    stage.innerHTML = `
      <div class="lab-split">
        <div class="card card-compact">
          <div class="card-title mb-12">架構設計題庫</div>
          ${list.map((item, idx) => `
            <button class="lab-list-item ${!isRoll && item.id === lab.id ? "active" : ""}" data-id="${item.id}">
              <div class="lab-item-title">${completed[item.id] ? "✅ " : ""}設計 ${idx + 1}：${escapeHtml(item.title)}</div>
              <span class="badge ${item.track === "SAA" ? "badge-blue" : "badge-purple"}">${item.track}</span>
            </button>
          `).join("")}
          ${renderRollSidebarItem("arch", isRoll)}
        </div>

        <div class="card">
          ${isRoll ? renderRollControlPanel("arch", track, lab) : ""}
          <div class="card-title">${isRoll ? "🎲 隨機實戰：" : `設計 ${currentIdx + 1}：`}${escapeHtml(lab.title)}</div>
          <div class="topic-box mt-12 mb-16">
            <h5>📋 業務與架構需求規格</h5>
            <ul>
              ${lab.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join("")}
            </ul>
          </div>

          ${renderLabGlossaryDrawer(lab)}

          ${lab.layers.map((layer, lIdx) => {
            const chosen = sel[lIdx];
            const isCorrect = evalDone && chosen === layer.answer;
            return `
              <div class="arch-layer">
                <div class="arch-layer-title">${escapeHtml(layer.name)} ${evalDone ? (isCorrect ? "✅ 正確" : "❌ 需調整") : ""}</div>
                <div class="chip-grid">
                  ${layer.options.map((opt, oIdx) => `
                    <button class="service-chip ${chosen === oIdx ? "selected" : ""}" data-layer="${lIdx}" data-opt="${oIdx}">
                      ${escapeHtml(opt)}
                    </button>
                  `).join("")}
                </div>
                ${evalDone ? `<div class="small mt-12" style="margin-top:8px; color:${isCorrect ? "var(--green)" : "var(--accent)"};">
                  <strong>最佳選型：${escapeHtml(layer.options[layer.answer])}</strong> — ${escapeHtml(layer.why)}
                </div>` : ""}
              </div>
            `;
          }).join("")}

          <div class="btn-row mt-16">
            <button class="btn btn-primary" id="btn-eval-arch">✅ 驗證 Well-Architected 設計</button>
            <button class="btn btn-secondary" id="btn-reset-arch">↺ 重新選擇</button>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll(".lab-list-item").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedArchId = btn.dataset.id;
        if (selectedArchId !== ROLL_ID) {
          const targetLab = list.find(x => x.id === selectedArchId);
          if (targetLab) recordLabProgress("arch", targetLab);
        }
        renderArchLab(stage, track);
      });
    });

    if (isRoll) bindRollControlPanel(stage, "arch", track, renderArchLab);

    stage.querySelectorAll(".service-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        const lIdx = Number(chip.dataset.layer);
        const oIdx = Number(chip.dataset.opt);
        sel[lIdx] = oIdx;
        if (!lab.isRolled) {
          store.saveLabDraft("arch", lab.id, sel);
          recordLabProgress("arch", lab);
        }
        renderArchLab(stage, track);
      });
    });

    stage.querySelector("#btn-eval-arch").addEventListener("click", () => {
      const answeredCount = Object.keys(sel).length;
      if (answeredCount < lab.layers.length) {
        window.AWS_PREP.App.toast("請先為每一層都選擇一個 AWS 服務組合！");
        return;
      }
      archEvaluations[lab.id] = true;
      const allRight = lab.layers.every((layer, idx) => sel[idx] === layer.answer);
      if (allRight) {
        completeLabOrRoll("arch", lab, "🎉 完美符合 AWS Well-Architected 最佳實踐！", "🎉 隨機架構設計全層過關！按下「🎲 重新 Roll 一題」繼續挑戰！");
      } else {
        window.AWS_PREP.App.toast("部分層級有更優解，請閱讀各層解析後再調整！");
      }
      renderArchLab(stage, track);
    });

    stage.querySelector("#btn-reset-arch").addEventListener("click", () => {
      archSelections[lab.id] = {};
      store.clearLabDraft("arch", lab.id);
      delete archEvaluations[lab.id];
      renderArchLab(stage, track);
    });
  }

  /* ---------- 4. Interactive AWS CLI Terminal Lab (Beginner Onboarding + Guided Slot Builder + Free Terminal) ---------- */
  function stableShuffleTokens(seedStr, tokens) {
    const arr = [...(tokens || [])];
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    for (let i = arr.length - 1; i > 0; i--) {
      h = Math.imul(h ^ (i + 17), 16777619);
      const j = Math.abs(h) % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function tokenizeCliCommand(str) {
    const out = [];
    const re = /'[^']*'|"[^"]*"|\S+/g;
    let m;
    while ((m = re.exec(str || "")) !== null) {
      out.push(m[0]);
    }
    return out;
  }

  const CLI_KNOWN_SERVICES = new Set([
    "s3", "s3api", "ec2", "vpc", "sts", "iam", "secretsmanager", "ssm",
    "dynamodb", "rds", "sagemaker", "bedrock", "bedrock-runtime",
    "codepipeline", "cloudwatch", "lambda", "sqs", "sns", "kms",
    "logs", "ecs", "eks", "route53", "cloudfront", "elb", "elbv2",
    "autoscaling", "glue", "athena"
  ]);

  const CLI_ACTION_RE = /^(cp|ls|mv|rm|sync|mb|rb|(put|get|create|delete|describe|list|update|start|stop|assume|invoke|enable|disable|attach|detach|modify|run|terminate|register|deregister|tag|untag|publish|send|receive|encrypt|decrypt|rotate|batch)-[a-z0-9-]+)$/;

  const CLI_SERVICE_HINTS = {
    s3: "高階檔案工具（上傳、複製、列清單）",
    s3api: "S3 底層 API（改儲存桶版本／加密設定）",
    ec2: "運算與 VPC 網路資源管理（含端點）",
    vpc: "網路概念名稱（請確認 CLI 對應服務模組）",
    sts: "臨時安全憑證服務（扮演角色）",
    iam: "帳號、群組與角色權限管理",
    secretsmanager: "自動輪換機密帳密保管庫",
    ssm: "Systems Manager（系統與參數商店）",
    dynamodb: "無伺服器 NoSQL 資料表服務",
    rds: "託管關聯式資料庫服務",
    sagemaker: "SageMaker ML 訓練、端點與管線",
    bedrock: "Bedrock 控制平面（查詢模型清單）",
    "bedrock-runtime": "Bedrock 資料平面（執行模型推論）",
    codepipeline: "CI/CD 軟體自動化部署管線",
    cloudwatch: "雲端監控指標與日誌服務"
  };

  const CLI_FLAG_HINTS = {
    "--bucket": "指定目標 S3 儲存桶名稱",
    "--versioning-configuration": "設定版本控制開關狀態",
    "--sse": "指定伺服器端加密演算法",
    "--vpc-id": "指定目標 VPC 編號",
    "--service-name": "指定要連線的 AWS 服務端點名",
    "--route-table-ids": "指定要寫入路由的路由表 ID",
    "--subnet-ids": "指定子網路 ID（Interface 端點用）",
    "--role-arn": "指定要扮演的目標 IAM Role ARN",
    "--role-session-name": "為本次臨時工作階段命名",
    "--user-name": "指定 IAM 使用者名稱",
    "--secret-id": "指定 Secrets Manager 密鑰名稱",
    "--parameter-name": "指定 SSM 參數名稱",
    "--name": "指定一般參數名稱",
    "--table-name": "指定 DynamoDB 資料表名稱",
    "--billing-mode": "指定資料表計費／容量模式",
    "--attribute-definitions": "定義主鍵欄位名稱與資料型別",
    "--key-schema": "定義 Partition Key / Sort Key",
    "--endpoint-name": "指定 SageMaker 推論端點名稱",
    "--monitoring-schedule-name": "指定漂移監控排程名稱",
    "--model-package-arn": "指定 Model Registry 模型版本 ARN",
    "--model-approval-status": "指定模型審核放行狀態",
    "--pipeline-name": "指定 SageMaker 管線名稱",
    "--model-id": "指定要呼叫的基礎模型 ID",
    "--body": "傳給模型的 JSON 推論請求內容",
    "--region": "指定執行指令的 AWS 區域代碼"
  };

  const CLI_VALUE_HINTS = {
    "Status=Enabled": "狀態值：啟用（Enabled）",
    "Status=Suspended": "狀態值：暫停（Suspended）",
    "aws:kms": "加密模式：AWS KMS 金鑰加密",
    AES256: "加密模式：一般 S3 預設加密",
    PAY_PER_REQUEST: "計費模式：按需計費（免預估容量）",
    PROVISIONED: "計費模式：預先佈建固定容量",
    Approved: "審核狀態：核准放行",
    Rejected: "審核狀態：退回拒絕"
  };

  function explainCliToken(tk, role) {
    if (!tk) return "";
    if (role === "prefix" || tk === "aws") return "固定開頭：呼叫 AWS CLI 工具";
    if (role === "service" || CLI_SERVICE_HINTS[tk]) {
      return CLI_SERVICE_HINTS[tk] || "目標 AWS 雲端服務模組";
    }
    if (role === "flag" || tk.startsWith("--")) {
      return CLI_FLAG_HINTS[tk] || "以 -- 開頭的參數欄位名稱";
    }
    if (role === "action") {
      if (tk === "cp") return "動詞 cp (copy)：複製／上傳檔案";
      if (tk === "ls") return "動詞 ls (list)：列出項目清單";
      if (tk === "mv") return "動詞 mv (move)：搬移並移除原檔";
      if (tk.startsWith("put-")) return "動詞 put-：寫入或套用組態設定";
      if (tk.startsWith("create-")) return "動詞 create-：新建雲端資源";
      if (tk.startsWith("delete-")) return "動詞 delete-：刪除現有資源";
      if (tk.startsWith("describe-")) return "動詞 describe-：查詢單一資源詳情";
      if (tk.startsWith("list-")) return "動詞 list-：列出清單或歷史紀錄";
      if (tk.startsWith("update-")) return "動詞 update-：修改屬性或審核狀態";
      if (tk.startsWith("start-")) return "動詞 start-：啟動執行工作流程";
      if (tk.startsWith("stop-")) return "動詞 stop-：停止執行中的工作";
      if (tk.startsWith("get-")) return "動詞 get-：讀取取得內容或密鑰";
      if (tk.startsWith("assume-")) return "動詞 assume-：臨時扮演角色取憑證";
      if (tk.startsWith("invoke-")) return "動詞 invoke-：呼叫並執行推論";
      return "要對服務執行的「動詞-名詞」操作";
    }
    if (CLI_VALUE_HINTS[tk]) return CLI_VALUE_HINTS[tk];
    if (tk.startsWith("s3://")) return "S3 雲端儲存桶與物件路徑";
    if (tk.startsWith("arn:")) return "AWS 資源唯一識別碼（ARN）";
    if (tk.startsWith("vpc-")) return "目標 VPC 資源編號";
    if (tk.startsWith("rtb-")) return "目標 Route Table 路由表編號";
    if (tk.startsWith("com.amazonaws.")) return "AWS 區域服務端點名稱";
    if (tk.startsWith("AttributeName=") && tk.includes("AttributeType=")) return "主鍵欄位名稱與型別定義";
    if (tk.startsWith("AttributeName=") && tk.includes("KeyType=")) return "主鍵結構（HASH = Partition Key）";
    if (tk.startsWith("'") || tk.startsWith("{")) return "JSON 格式請求內容";
    if (/\.(pdf|json|csv|parquet|zip|txt)$/i.test(tk)) return "本機來源或輸出檔案名稱";
    return "對應的資源名稱或設定值";
  }

  function analyzeCliLab(lab) {
    const solTokens = tokenizeCliCommand(lab.solution || "");
    const rawPool = Array.from(new Set([...(lab.tokenPool || []), ...solTokens]));
    const shuffledPool = stableShuffleTokens(lab.id + ":guided", rawPool);

    const solService = solTokens[1] || "";
    const solAction = solTokens[2] || "";
    const solValueSet = new Set(solTokens.slice(3).filter(t => !t.startsWith("--")));

    const buckets = { prefix: [], service: [], action: [], flag: [], value: [] };
    shuffledPool.forEach(tk => {
      if (tk === "aws") {
        buckets.prefix.push(tk);
      } else if (tk === solService || CLI_KNOWN_SERVICES.has(tk)) {
        buckets.service.push(tk);
      } else if (tk.startsWith("--")) {
        buckets.flag.push(tk);
      } else if (tk === solAction) {
        buckets.action.push(tk);
      } else if (!solValueSet.has(tk) && CLI_ACTION_RE.test(tk)) {
        buckets.action.push(tk);
      } else {
        buckets.value.push(tk);
      }
    });
    if (!buckets.prefix.length) buckets.prefix.push("aws");

    const slots = solTokens.map((tk, idx) => {
      if (idx === 0) {
        return {
          idx, role: "prefix", badge: "① 前綴", shortLabel: "aws",
          prompt: "步驟 1：所有 AWS CLI 都固定以 `aws` 開頭，點一下放入第 1 格"
        };
      }
      if (idx === 1) {
        return {
          idx, role: "service", badge: "② 服務", shortLabel: "AWS 服務",
          prompt: "步驟 2：這項任務要呼叫哪一個 AWS 服務模組？（可參考每個積木下方的白話說明）"
        };
      }
      if (idx === 2) {
        return {
          idx, role: "action", badge: "③ 動作", shortLabel: "動詞-名詞",
          prompt: "步驟 3：要對這個服務執行什麼動作？（注意英文動詞開頭，如 put- / describe- / list- / create-）"
        };
      }
      if (tk.startsWith("--")) {
        return {
          idx, role: "flag", badge: "④ --參數", shortLabel: "--旗標",
          prompt: "選擇要帶入的 `--參數旗標`（兩個減號開頭代表欄位名稱，順序前後對調也沒關係）"
        };
      }
      if (idx > 3 && solTokens[idx - 1].startsWith("--")) {
        return {
          idx, role: "value", badge: "參數值", shortLabel: "設定值",
          prompt: "填入緊接在剛才 `--旗標` 後面的對應數值或資源名稱"
        };
      }
      const posDesc = tk.startsWith("s3://")
        ? "目標 S3 路徑"
        : /\.json$/i.test(tk)
        ? "輸出檔名"
        : "檔案／目標";
      return {
        idx, role: "pos", badge: "位置參數", shortLabel: posDesc,
        prompt: `這個動作不需 -- 旗標，請直接填入對應的「${posDesc}」`
      };
    });

    return { solTokens, buckets, slots };
  }

  function diagnoseCliAttempt(raw, lab, analysis) {
    const userTokens = tokenizeCliCommand(raw);
    const low = raw.toLowerCase();
    const issues = [];
    const badSlots = new Set();

    if (!userTokens.length || userTokens[0].toLowerCase() !== "aws") {
      issues.push("① 工具前綴：AWS CLI 指令必須以 `aws` 開頭。");
      badSlots.add(0);
    }
    const expService = (analysis.solTokens[1] || "").toLowerCase();
    if (expService && (!userTokens[1] || userTokens[1].toLowerCase() !== expService)) {
      const got = userTokens[1] ? `目前填的是 "${userTokens[1]}"` : "尚未填寫服務名稱";
      issues.push(`② 目標服務：${got}，請確認該任務對應的是哪個 AWS 服務模組（例如高階工具 vs 底層 API、控制平面 vs 推論資料平面）。`);
      badSlots.add(1);
    }
    const expAction = (analysis.solTokens[2] || "").toLowerCase();
    if (expAction && (!userTokens[2] || userTokens[2].toLowerCase() !== expAction)) {
      const got = userTokens[2] ? `目前填的是 "${userTokens[2]}"` : "尚未填寫動作";
      issues.push(`③ 執行動作：${got}，請核對題目要做的操作與英文動詞（查詢 / 設定 / 建立 / 啟動 / 呼叫）。`);
      badSlots.add(2);
    }
    const missingExtra = lab.mustInclude.filter(tk => {
      const l = tk.toLowerCase();
      if (l === "aws" || l === expService || l === expAction) return false;
      return !low.includes(l);
    });
    if (missingExtra.length > 0) {
      issues.push(`④ 參數與數值：尚缺少或填錯 ${missingExtra.length} 項關鍵參數／數值，請核對任務描述中的資源名稱、--旗標與狀態值。`);
      for (let i = 3; i < analysis.slots.length; i++) {
        if (!userTokens[i]) badSlots.add(i);
      }
    }
    return { issues, badSlots };
  }

  const CLI_WARMUP_EXERCISES = [
    {
      title: "熱身 1／3：最簡單的 3 段式指令",
      goal: "列出帳號裡目前所有的 S3 儲存桶（Bucket）清單",
      steps: [
        { token: "aws", role: "prefix", label: "① 呼叫工具", desc: "所有 AWS CLI 的固定起手式" },
        { token: "s3", role: "service", label: "② 目標服務", desc: "進入 S3 雲端儲存服務" },
        { token: "ls", role: "action", label: "③ 執行動作", desc: "list 縮寫＝列出清單" }
      ],
      mockOut: "2026-06-12 09:15:00  corp-audit-logs\n2026-08-20 14:30:11  finance-vault",
      takeaway: "看懂了嗎？AWS CLI 就像按順序講英文句子：「叫 aws → 去 s3 → 列出清單 (ls)」！"
    },
    {
      title: "熱身 2／3：認識「動詞-名詞」連字號寫法",
      goal: "查詢目前終端機登入的是哪個 AWS 帳號與身分",
      steps: [
        { token: "aws", role: "prefix", label: "① 呼叫工具", desc: "固定以 aws 開頭" },
        { token: "sts", role: "service", label: "② 目標服務", desc: "安全權杖與身分服務" },
        { token: "get-caller-identity", role: "action", label: "③ 動詞-名詞", desc: "get(取得) + caller-identity(目前身分)" }
      ],
      mockOut: "{\"Account\": \"111122223333\", \"Arn\": \"arn:aws:iam::111122223333:user/cloud-learner\"}",
      takeaway: "幾乎所有底層動作都是「動詞-名詞」：看到 get- / describe- / list- 就是查詢；put- / create- / update- 就是設定或建立！"
    },
    {
      title: "熱身 3／3：認識「--參數名 數值」成對規則",
      goal: "查詢東京區（ap-northeast-1）的 EC2 主機清單",
      steps: [
        { token: "aws", role: "prefix", label: "① 呼叫工具", desc: "固定以 aws 開頭" },
        { token: "ec2", role: "service", label: "② 目標服務", desc: "EC2 運算與網路資源" },
        { token: "describe-instances", role: "action", label: "③ 動詞-名詞", desc: "describe(查詢詳情) + instances(主機)" },
        { token: "--region", role: "flag", label: "④ --參數旗標", desc: "兩個減號開頭＝欄位名稱（區域）" },
        { token: "ap-northeast-1", role: "value", label: "⑤ 對應數值", desc: "緊跟在旗標後面的設定值（東京區）" }
      ],
      mockOut: "{\"Region\": \"ap-northeast-1\", \"RunningInstances\": 2, \"Status\": \"healthy\"}",
      takeaway: "恭喜完成 30 秒熱身！只要記得「aws + 服務 + 動詞-名詞 + --參數 數值」，下方全部正式任務都能靠「新手引導分步拼裝」輕鬆過關！"
    }
  ];

  function renderCliOnboardingBanner() {
    if (cliOnboardCollapsed) {
      return `
        <div class="cli-onboard-collapsed mb-16">
          <div class="cli-onboard-collapsed-left">
            <span>🎓</span>
            <span><strong>從沒寫過 AWS CLI？</strong> 內建「四段萬用公式圖解 ＋ 30 秒互動點擊熱身」隨時可複習</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-onboard-toggle">展開零基礎教學</button>
        </div>
      `;
    }

    const ex = CLI_WARMUP_EXERCISES[cliWarmupStep] || CLI_WARMUP_EXERCISES[0];
    const built = cliWarmupBuilt[cliWarmupStep] || [];
    const nextIdx = built.length;
    const isStepDone = cliWarmupDone[cliWarmupStep];
    const doneTotal = Object.values(cliWarmupDone).filter(Boolean).length;

    return `
      <div class="card cli-onboard-card mb-16">
        <div class="cli-onboard-head">
          <div>
            <div class="cli-onboard-title">🎓 第一次寫 AWS CLI？30 秒看懂萬用公式＋互動熱身（完全不用背語法！）</div>
            <p class="small muted" style="margin:4px 0 0;">所有 AWS CLI 指令 100% 都照下面 4 個顏色積木的順序拼起來，先點右邊 3 個超短熱身，再挑戰下方實戰：</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-onboard-toggle">✓ 我看懂了，收合教學</button>
        </div>

        <div class="cli-onboard-grid mt-12">
          <!-- Left: 4-Color Universal Formula -->
          <div class="cli-formula-panel">
            <div class="cli-formula-label">📐 萬用四段積木公式（所有題目都長這樣）</div>
            <div class="cli-formula-pills">
              <div class="cli-f-pill role-prefix">
                <span class="cli-f-num">① 工具前綴</span>
                <code>aws</code>
                <small>固定起手式</small>
              </div>
              <span class="cli-f-plus">+</span>
              <div class="cli-f-pill role-service">
                <span class="cli-f-num">② 目標服務</span>
                <code>s3 / ec2 / sts</code>
                <small>要找哪項服務</small>
              </div>
              <span class="cli-f-plus">+</span>
              <div class="cli-f-pill role-action">
                <span class="cli-f-num">③ 動詞-名詞</span>
                <code>cp / describe-</code>
                <small>要做什麼動作</small>
              </div>
              <span class="cli-f-plus">+</span>
              <div class="cli-f-pill role-flag">
                <span class="cli-f-num">④ --參數 數值</span>
                <code>--bucket 名稱</code>
                <small>--開頭＋對應值</small>
              </div>
            </div>
            <div class="cli-verb-cheat">
              <strong>常見動詞一眼秒懂：</strong>
              <span><code>ls / list-</code> 列表</span>
              <span><code>get- / describe-</code> 查詢</span>
              <span><code>create-</code> 建立</span>
              <span><code>put- / update-</code> 設定更新</span>
              <span><code>start-</code> 啟動</span>
            </div>
          </div>

          <!-- Right: 3-Step Interactive Click Warmup -->
          <div class="cli-warmup-panel">
            <div class="cli-warmup-top">
              <div class="cli-warmup-tabs">
                ${CLI_WARMUP_EXERCISES.map((w, idx) => `
                  <button type="button" class="cli-warmup-tab ${idx === cliWarmupStep ? "active" : ""} ${cliWarmupDone[idx] ? "done" : ""}" data-warmup-tab="${idx}">
                    ${cliWarmupDone[idx] ? "✅ " : ""}${idx + 1}/3
                  </button>
                `).join("")}
              </div>
              <span class="small muted">已完成熱身 ${doneTotal}/3</span>
            </div>

            <div class="cli-warmup-goal">
              <strong>${escapeHtml(ex.title)}</strong>：${escapeHtml(ex.goal)}
            </div>

            <div class="cli-warmup-slots">
              ${ex.steps.map((st, idx) => {
                const filled = built[idx];
                const isActive = !isStepDone && idx === nextIdx;
                return `
                  <span class="cli-w-slot role-${st.role} ${filled ? "filled" : ""} ${isActive ? "active" : ""}">
                    <small>${escapeHtml(st.label)}</small>
                    <code>${filled ? escapeHtml(filled) : "？"}</code>
                  </span>
                `;
              }).join("")}
            </div>

            ${!isStepDone ? `
              <div class="cli-warmup-action-row">
                <button type="button" class="btn btn-primary btn-sm cli-warmup-next-btn" id="btn-warmup-pick">
                  ＋ 點此放入：<code>${escapeHtml(ex.steps[nextIdx].token)}</code>（${escapeHtml(ex.steps[nextIdx].desc)}）
                </button>
              </div>
            ` : `
              <div class="cli-warmup-output">
                <div class="cli-warmup-out-cmd">$ ${escapeHtml(ex.steps.map(s => s.token).join(" "))}</div>
                <pre>${escapeHtml(ex.mockOut)}</pre>
                <div class="cli-warmup-takeaway">💡 ${escapeHtml(ex.takeaway)}</div>
                <div class="btn-row mt-12" style="gap:8px;">
                  ${cliWarmupStep < CLI_WARMUP_EXERCISES.length - 1
                    ? `<button type="button" class="btn btn-primary btn-sm" id="btn-warmup-next-step">下一題熱身（${cliWarmupStep + 2}/3）→</button>`
                    : `<button type="button" class="btn btn-success btn-sm" id="btn-warmup-finish">🚀 學會了！收合熱身開始正式任務</button>`
                  }
                  <button type="button" class="btn btn-secondary btn-sm" id="btn-warmup-replay">↺ 重點一次</button>
                </div>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function renderCliAnatomyCard(lab, analysis) {
    return `
      <div class="cli-anatomy-card mt-12">
        <div class="cli-anatomy-head">
          <strong>🔍 本題指令逐段白話拆解（看懂結構就不用死背！）</strong>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-hide-anatomy">收合拆解</button>
        </div>
        <div class="cli-anatomy-list">
          ${analysis.solTokens.map((tk, idx) => {
            const slot = analysis.slots[idx] || { role: "value", badge: "參數" };
            return `
              <div class="cli-anatomy-row role-${slot.role}">
                <span class="cli-anatomy-badge">${escapeHtml(slot.badge)}</span>
                <code class="cli-anatomy-token">${escapeHtml(tk)}</code>
                <span class="cli-anatomy-desc">${escapeHtml(explainCliToken(tk, slot.role))}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderCliLab(stage, track) {
    const store = window.AWS_PREP.Store;
    const completed = store.getState().completedLabs || {};
    const list = getVisibleLabs(window.AWS_PREP.LABS.cliLabs, track);
    const isRoll = selectedCliId === ROLL_ID;
    if (!isRoll && (!selectedCliId || !list.some(x => x.id === selectedCliId))) selectedCliId = list[0].id;
    const currentIdx = isRoll ? -1 : list.findIndex(x => x.id === selectedCliId);
    const lab = isRoll ? ensureRolledLab("cli", track) : list[currentIdx];

    if (!cliLogs[lab.id]) {
      cliLogs[lab.id] = [
        "AWS CloudShell Simulator v2.2026 (離線免費實作環境)",
        "新手可直接用上方「🧭 新手引導分步拼裝」一格一格點選；熟練後可切換自由終端機手打（支援 ↑/↓ 歷史指令）。"
      ];
    }
    if (!cliHistory[lab.id]) cliHistory[lab.id] = [];
    if (cliHistoryPos[lab.id] === undefined) cliHistoryPos[lab.id] = cliHistory[lab.id].length;

    const analysis = analyzeCliLab(lab);
    const shuffledTokens = stableShuffleTokens(lab.id, lab.tokenPool || []);
    const draftVal = cliDraftInputs[lab.id] || "";
    const currentTokens = tokenizeCliCommand(draftVal);

    // Determine which slot is currently active in Guided Mode
    let targetSlotIdx = cliEditSlot[lab.id];
    if (targetSlotIdx === undefined || targetSlotIdx === null || targetSlotIdx > currentTokens.length || targetSlotIdx >= analysis.slots.length) {
      targetSlotIdx = Math.min(currentTokens.length, analysis.slots.length);
      cliEditSlot[lab.id] = null;
    }
    const allSlotsFilled = currentTokens.length >= analysis.slots.length && cliEditSlot[lab.id] === null;
    const activeSlot = !allSlotsFilled ? analysis.slots[targetSlotIdx] : null;

    // Build step-specific candidate chips for Guided Mode
    let activeCandidates = [];
    let activeStepPrompt = "";
    if (activeSlot) {
      const usedSet = new Set(
        currentTokens.filter((_, idx) => idx !== targetSlotIdx)
      );
      if (activeSlot.role === "prefix") {
        activeCandidates = analysis.buckets.prefix;
        activeStepPrompt = activeSlot.prompt;
      } else if (activeSlot.role === "service") {
        activeCandidates = analysis.buckets.service;
        activeStepPrompt = activeSlot.prompt;
      } else if (activeSlot.role === "action") {
        activeCandidates = analysis.buckets.action;
        activeStepPrompt = activeSlot.prompt;
      } else if (activeSlot.role === "flag") {
        const unusedFlags = analysis.buckets.flag.filter(tk => !usedSet.has(tk));
        activeCandidates = unusedFlags.length ? unusedFlags : analysis.buckets.flag;
        activeStepPrompt = activeSlot.prompt;
      } else {
        // value or pos
        const unusedVals = analysis.buckets.value.filter(tk => !usedSet.has(tk));
        activeCandidates = unusedVals.length ? unusedVals : analysis.buckets.value;
        const prevToken = targetSlotIdx > 0 ? currentTokens[targetSlotIdx - 1] : "";
        if (prevToken && prevToken.startsWith("--")) {
          const flagExplain = CLI_FLAG_HINTS[prevToken];
          activeStepPrompt = flagExplain
            ? `填入緊跟在 \`${prevToken}\` 後面的數值（${flagExplain}）`
            : `填入緊跟在 \`${prevToken}\` 後面的對應數值`;
        } else {
          activeStepPrompt = activeSlot.prompt;
        }
      }
    }

    const guidedBuilderHtml = `
      <div class="cli-guided-box mb-12">
        <div class="cli-guided-top">
          <div class="cli-guided-heading">🧭 互動語法槽位藍圖（點擊任意已填格子即可單獨替換）</div>
          <span class="badge ${allSlotsFilled ? "badge-green" : "badge-blue"}">
            ${allSlotsFilled ? `✅ 已拼完 ${analysis.slots.length}/${analysis.slots.length} 格` : `進度：第 ${Math.min(targetSlotIdx + 1, analysis.slots.length)} / ${analysis.slots.length} 格`}
          </span>
        </div>

        <div class="cli-slot-bar" role="list">
          ${analysis.slots.map((slot, idx) => {
            const val = currentTokens[idx];
            const isActive = !allSlotsFilled && idx === targetSlotIdx;
            const isErr = !isActive && cliLastBadSlots[lab.id] && cliLastBadSlots[lab.id].has(idx);
            return `
              <button type="button" class="cli-slot-pill role-${slot.role} ${val ? "filled" : "empty"} ${isActive ? "active" : ""} ${isErr ? "is-error" : ""}" data-cli-slot="${idx}" title="${val ? "點擊重新選擇這一格" : escapeHtml(slot.prompt)}">
                <span class="cli-slot-role">${escapeHtml(slot.badge)}</span>
                <span class="cli-slot-val">${val ? escapeHtml(val) : escapeHtml(slot.shortLabel)}</span>
              </button>
            `;
          }).join("")}
        </div>

        ${allSlotsFilled ? `
          <div class="cli-ready-banner">
            <span>🎯 全部 ${analysis.slots.length} 個語法槽位都已填妥！直接按下方 <strong>▶ 執行</strong> 驗證結果（或點上方任一格子微調）。</span>
            <button type="button" class="btn btn-primary btn-sm" id="btn-cli-quick-run">▶ 立即執行驗證</button>
          </div>
        ` : `
          <div class="cli-step-prompt">
            <strong>👉 ${formatInlineCode(activeStepPrompt)}</strong>
          </div>
          <div class="cli-choice-grid">
            ${activeCandidates.map(tk => {
              const chosen = currentTokens[targetSlotIdx] === tk;
              const microDesc = explainCliToken(tk, activeSlot.role);
              return `
                <button type="button" class="cli-choice-card role-${activeSlot.role} ${chosen ? "selected" : ""}" data-cli-pick="${escapeHtml(tk)}">
                  <code class="cli-choice-code">${escapeHtml(tk)}</code>
                  <span class="cli-choice-desc">${escapeHtml(microDesc)}</span>
                </button>
              `;
            }).join("")}
          </div>
        `}

        <div class="btn-row mt-12" style="gap:6px;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-backspace">⌫ 退回最後一格</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-clear-input">✖ 全部清空重拼</button>
          <span class="small muted">💡 下方終端機同步顯示真實指令，熟了也能直接手打！</span>
        </div>
      </div>
    `;

    const freeBuilderHtml = shuffledTokens.length ? `
      <div class="topic-box mb-12">
        <h5>🧱 自由積木拼裝區（點擊加入下方指令列，注意：內含易混淆干擾項！）</h5>
        <div class="chip-grid" style="margin-top:8px;">
          ${shuffledTokens.map(tk => `<button type="button" class="service-chip token-chip" data-cli-token="${escapeHtml(tk)}">${escapeHtml(tk)}</button>`).join("")}
        </div>
        <div class="btn-row mt-12" style="gap:6px;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-backspace">⌫ 退回最後一詞</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-clear-input">✖ 清空指令列</button>
          <span class="small muted">💡 也可直接在下方輸入框手打，或按鍵盤 <code>↑</code> 叫出剛打錯的指令微調</span>
        </div>
      </div>
    ` : "";

    stage.innerHTML = `
      ${renderCliOnboardingBanner()}

      <div class="lab-split">
        <div class="card card-compact">
          <div class="card-title mb-12">CLI 實戰任務</div>
          ${list.map((item, idx) => `
            <button class="lab-list-item ${!isRoll && item.id === lab.id ? "active" : ""}" data-id="${item.id}">
              <div class="lab-item-title">${completed[item.id] ? "✅ " : ""}CLI ${idx + 1}：${escapeHtml(item.title)}</div>
              <span class="badge ${item.track === "SAA" ? "badge-blue" : "badge-purple"}">${item.track}</span>
            </button>
          `).join("")}
          ${renderRollSidebarItem("cli", isRoll)}
        </div>

        <div class="card">
          ${isRoll ? renderRollControlPanel("cli", track, lab) : ""}
          <div class="card-title">${isRoll ? "🎲 隨機實戰：" : `CLI ${currentIdx + 1}：`}${escapeHtml(lab.title)}</div>
          <p class="muted mt-12 mb-16">${formatInlineCode(lab.desc)}</p>

          ${renderLabGlossaryDrawer(lab)}
          ${renderOpsSpecDrawer(lab)}

          <div class="btn-row mb-12" style="justify-content:space-between; border-bottom:1px solid var(--border); padding-bottom:10px;">
            <div class="btn-row" style="gap:6px;">
              <button type="button" class="tab-btn ${cliEditMode === "guided" ? "active" : ""}" id="btn-cli-mode-guided">🧭 新手引導分步拼裝（推薦）</button>
              <button type="button" class="tab-btn ${cliEditMode === "free" ? "active" : ""}" id="btn-cli-mode-free">⌨️ 自由終端機挑戰</button>
            </div>
            <span class="small muted">公式：<code>aws</code> + 服務 + 動作 + <code>--參數 值</code></span>
          </div>

          ${cliEditMode === "guided" ? guidedBuilderHtml : freeBuilderHtml}

          <div class="terminal-box">
            <div class="terminal-header">
              <span class="term-dot" style="background:#ef4444;"></span>
              <span class="term-dot" style="background:#f59e0b;"></span>
              <span class="term-dot" style="background:#10b981;"></span>
              <span style="margin-left:6px;">aws-cloudshell — ap-northeast-1</span>
            </div>
            <div class="terminal-output" id="term-output">${escapeHtml(cliLogs[lab.id].join("\n"))}</div>
            <form class="terminal-input-row" id="term-form">
              <span class="term-prompt">[cloudshell-user ~]$</span>
              <input type="text" class="term-input" id="term-input" value="${escapeHtml(draftVal)}" placeholder="${cliEditMode === "guided" ? "點上方步驟卡片會自動組裝到這裡，或直接手打..." : "點擊上方積木拼裝，或直接輸入 aws 指令..."}" autocomplete="off" />
              <button type="submit" class="btn btn-primary btn-sm">▶ 執行</button>
            </form>
          </div>

          <div class="btn-row mt-12">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-hint">💡 顯示語法提示</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-fill">📖 帶入範例並逐段拆解學習</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-cli-clear">🧹 清除終端機畫面</button>
          </div>

          ${cliShowAnatomy[lab.id] ? renderCliAnatomyCard(lab, analysis) : ""}
        </div>
      </div>
    `;

    const outEl = stage.querySelector("#term-output");
    outEl.scrollTop = outEl.scrollHeight;

    // Onboarding collapse / expand
    const onboardToggle = stage.querySelector("#btn-cli-onboard-toggle");
    if (onboardToggle) {
      onboardToggle.addEventListener("click", () => {
        cliOnboardCollapsed = !cliOnboardCollapsed;
        try { localStorage.setItem(CLI_ONBOARD_KEY, cliOnboardCollapsed ? "1" : "0"); } catch (_) {}
        renderCliLab(stage, track);
      });
    }

    // Interactive 3-step warmup handlers
    stage.querySelectorAll("[data-warmup-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        cliWarmupStep = Number(btn.dataset.warmupTab) || 0;
        renderCliLab(stage, track);
      });
    });

    const pickWarmupBtn = stage.querySelector("#btn-warmup-pick");
    if (pickWarmupBtn) {
      pickWarmupBtn.addEventListener("click", () => {
        const ex = CLI_WARMUP_EXERCISES[cliWarmupStep];
        const built = cliWarmupBuilt[cliWarmupStep] || [];
        if (built.length < ex.steps.length) {
          built.push(ex.steps[built.length].token);
          cliWarmupBuilt[cliWarmupStep] = built;
          if (built.length === ex.steps.length) {
            cliWarmupDone[cliWarmupStep] = true;
          }
          renderCliLab(stage, track);
        }
      });
    }

    const nextWarmupBtn = stage.querySelector("#btn-warmup-next-step");
    if (nextWarmupBtn) {
      nextWarmupBtn.addEventListener("click", () => {
        cliWarmupStep = Math.min(CLI_WARMUP_EXERCISES.length - 1, cliWarmupStep + 1);
        renderCliLab(stage, track);
      });
    }

    const finishWarmupBtn = stage.querySelector("#btn-warmup-finish");
    if (finishWarmupBtn) {
      finishWarmupBtn.addEventListener("click", () => {
        cliOnboardCollapsed = true;
        try { localStorage.setItem(CLI_ONBOARD_KEY, "1"); } catch (_) {}
        window.AWS_PREP.App.toast("🚀 熱身完成！現在跟著「新手引導分步拼裝」開始實戰吧！", { key: "cli-warmup" });
        renderCliLab(stage, track);
      });
    }

    const replayWarmupBtn = stage.querySelector("#btn-warmup-replay");
    if (replayWarmupBtn) {
      replayWarmupBtn.addEventListener("click", () => {
        cliWarmupBuilt[cliWarmupStep] = [];
        cliWarmupDone[cliWarmupStep] = false;
        renderCliLab(stage, track);
      });
    }

    // Mode switch (Guided vs Free)
    const guidedBtn = stage.querySelector("#btn-cli-mode-guided");
    if (guidedBtn) {
      guidedBtn.addEventListener("click", () => {
        cliEditMode = "guided";
        cliEditSlot[lab.id] = null;
        renderCliLab(stage, track);
      });
    }
    const freeBtn = stage.querySelector("#btn-cli-mode-free");
    if (freeBtn) {
      freeBtn.addEventListener("click", () => {
        cliEditMode = "free";
        cliEditSlot[lab.id] = null;
        renderCliLab(stage, track);
      });
    }

    // Sidebar lab switcher
    stage.querySelectorAll(".lab-list-item").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedCliId = btn.dataset.id;
        if (selectedCliId !== ROLL_ID) {
          const targetLab = list.find(x => x.id === selectedCliId);
          if (targetLab) recordLabProgress("cli", targetLab);
        }
        renderCliLab(stage, track);
      });
    });

    if (isRoll) bindRollControlPanel(stage, "cli", track, renderCliLab);

    // Guided slot click (click any filled slot to edit it in-place, or click next empty slot)
    stage.querySelectorAll("[data-cli-slot]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.cliSlot);
        if (idx < currentTokens.length) {
          cliEditSlot[lab.id] = idx;
          renderCliLab(stage, track);
        } else if (idx === currentTokens.length) {
          cliEditSlot[lab.id] = null;
          renderCliLab(stage, track);
        }
      });
    });

    // Guided choice card pick
    stage.querySelectorAll("[data-cli-pick]").forEach(btn => {
      btn.addEventListener("click", () => {
        const tk = btn.dataset.cliPick;
        const parts = tokenizeCliCommand(cliDraftInputs[lab.id] || "");
        if (cliEditSlot[lab.id] !== null && cliEditSlot[lab.id] !== undefined && cliEditSlot[lab.id] < parts.length) {
          parts[cliEditSlot[lab.id]] = tk;
          if (cliLastBadSlots[lab.id]) cliLastBadSlots[lab.id].delete(cliEditSlot[lab.id]);
          cliEditSlot[lab.id] = null;
        } else {
          if (cliLastBadSlots[lab.id]) cliLastBadSlots[lab.id].delete(parts.length);
          parts.push(tk);
        }
        cliDraftInputs[lab.id] = parts.join(" ");
        renderCliLab(stage, track);
      });
    });

    const inputEl = stage.querySelector("#term-input");
    inputEl.addEventListener("input", () => {
      cliDraftInputs[lab.id] = inputEl.value;
    });

    // ArrowUp / ArrowDown command history recall
    inputEl.addEventListener("keydown", e => {
      const hist = cliHistory[lab.id];
      if (!hist.length) return;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        cliHistoryPos[lab.id] = Math.max(0, cliHistoryPos[lab.id] - 1);
        inputEl.value = hist[cliHistoryPos[lab.id]] || "";
        cliDraftInputs[lab.id] = inputEl.value;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        cliHistoryPos[lab.id] = Math.min(hist.length, cliHistoryPos[lab.id] + 1);
        inputEl.value = hist[cliHistoryPos[lab.id]] || "";
        cliDraftInputs[lab.id] = inputEl.value;
      }
    });

    // Free-mode shuffled chips
    stage.querySelectorAll("[data-cli-token]").forEach(btn => {
      btn.addEventListener("click", () => {
        const tk = btn.dataset.cliToken;
        const cur = inputEl.value.trim();
        inputEl.value = cur ? `${cur} ${tk}` : tk;
        cliDraftInputs[lab.id] = inputEl.value;
        inputEl.focus();
      });
    });

    const bsBtn = stage.querySelector("#btn-cli-backspace");
    if (bsBtn) {
      bsBtn.addEventListener("click", () => {
        const parts = tokenizeCliCommand(inputEl.value);
        parts.pop();
        cliDraftInputs[lab.id] = parts.join(" ");
        cliEditSlot[lab.id] = null;
        delete cliLastBadSlots[lab.id];
        if (cliEditMode === "guided") {
          renderCliLab(stage, track);
        } else {
          inputEl.value = cliDraftInputs[lab.id];
          inputEl.focus();
        }
      });
    }

    const clrInpBtn = stage.querySelector("#btn-cli-clear-input");
    if (clrInpBtn) {
      clrInpBtn.addEventListener("click", () => {
        cliDraftInputs[lab.id] = "";
        cliEditSlot[lab.id] = null;
        delete cliLastBadSlots[lab.id];
        if (cliEditMode === "guided") {
          renderCliLab(stage, track);
        } else {
          inputEl.value = "";
          inputEl.focus();
        }
      });
    }

    function executeCliCommand() {
      const raw = (inputEl ? inputEl.value : cliDraftInputs[lab.id] || "").trim();
      if (!raw) return;
      cliHistory[lab.id].push(raw);
      cliHistoryPos[lab.id] = cliHistory[lab.id].length;
      cliLogs[lab.id].push(`\n$ ${raw}`);
      const low = raw.toLowerCase();

      if (low === "clear") {
        cliLogs[lab.id] = ["畫面已清除。"];
        cliDraftInputs[lab.id] = "";
        delete cliLastBadSlots[lab.id];
      } else if (low === "hint") {
        cliLogs[lab.id].push("💡 提示：" + lab.hint);
        cliDraftInputs[lab.id] = "";
      } else if (low === "solution") {
        cliLogs[lab.id].push("📌 標準答案：\n" + lab.solution);
        cliShowAnatomy[lab.id] = true;
        cliDraftInputs[lab.id] = "";
        delete cliLastBadSlots[lab.id];
      } else {
        const missing = lab.mustInclude.filter(token => !low.includes(token.toLowerCase()));
        if (missing.length === 0) {
          cliLogs[lab.id].push(lab.mockOutput);
          cliDraftInputs[lab.id] = "";
          cliEditSlot[lab.id] = null;
          delete cliLastBadSlots[lab.id];
          cliShowAnatomy[lab.id] = true;
          completeLabOrRoll("cli", lab, "🎉 指令完全正確！已記錄完成此 CLI 實作並展開逐段拆解！", "🎉 隨機 CLI 實戰通關！按下「🎲 重新 Roll 一題」繼續挑戰！");
        } else {
          const matched = lab.mustInclude.length - missing.length;
          const diag = diagnoseCliAttempt(raw, lab, analysis);
          // Keep user's draft intact so beginners can click a single slot to fix instead of retyping everything!
          cliDraftInputs[lab.id] = raw;
          cliEditSlot[lab.id] = null;
          cliLastBadSlots[lab.id] = diag.badSlots;
          const diagLines = diag.issues.length
            ? "\n" + diag.issues.map(line => `   • ${line}`).join("\n")
            : "";
          cliLogs[lab.id].push(
            `❌ 指令未完全符合任務需求（已符合 ${matched}/${lab.mustInclude.length} 項必要片段）：${diagLines}\n   👉 已保留你的指令！點擊上方藍圖中錯誤的格子即可單獨修改，或按「💡 顯示語法提示」。`
          );
        }
      }
      renderCliLab(stage, track);
      const nextInput = stage.querySelector("#term-input");
      if (nextInput && cliEditMode === "free") nextInput.focus();
    }

    stage.querySelector("#term-form").addEventListener("submit", e => {
      e.preventDefault();
      executeCliCommand();
    });

    const quickRunBtn = stage.querySelector("#btn-cli-quick-run");
    if (quickRunBtn) {
      quickRunBtn.addEventListener("click", () => executeCliCommand());
    }

    stage.querySelector("#btn-cli-hint").addEventListener("click", () => {
      cliLogs[lab.id].push("\n💡 提示：" + lab.hint);
      renderCliLab(stage, track);
    });

    stage.querySelector("#btn-cli-fill").addEventListener("click", () => {
      cliDraftInputs[lab.id] = lab.solution;
      cliEditSlot[lab.id] = null;
      delete cliLastBadSlots[lab.id];
      cliShowAnatomy[lab.id] = true;
      renderCliLab(stage, track);
    });

    stage.querySelector("#btn-cli-clear").addEventListener("click", () => {
      cliLogs[lab.id] = ["畫面已清除。可使用上方「新手引導分步拼裝」或直接輸入 AWS CLI 指令執行任務。"];
      renderCliLab(stage, track);
    });

    const hideAnatomyBtn = stage.querySelector("#btn-cli-hide-anatomy");
    if (hideAnatomyBtn) {
      hideAnatomyBtn.addEventListener("click", () => {
        cliShowAnatomy[lab.id] = false;
        renderCliLab(stage, track);
      });
    }
  }

  return { render, applyResume };
})();
