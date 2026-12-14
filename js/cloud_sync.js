window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.CloudSync = (function () {
  const CLOUD_KEY = "aws_cert_studio_cloud_v1";
  const GIST_FILENAME = "aws-cert-studio-sync.json";
  const GIST_DESC = "AWS Cert Studio — Cross-Device Progress Sync (Auto-managed)";
  const API_BASE = "https://api.github.com/gists";

  let cfg = loadCfg();
  let status = cfg.token ? "idle" : "unconfigured"; // unconfigured | idle | syncing | synced | error
  let statusText = cfg.token ? (cfg.lastSyncedAt ? `已同步 (${cfg.lastSyncedAt})` : "已連線雲端") : "僅存本機（點此開啟多裝置同步）";
  let debounceTimer = null;
  let suppressAutoPush = false;

  function loadCfg() {
    try {
      const raw = localStorage.getItem(CLOUD_KEY);
      if (!raw) return { token: "", gistId: "", autoSync: true, lastSyncedAt: "" };
      return Object.assign({ token: "", gistId: "", autoSync: true, lastSyncedAt: "" }, JSON.parse(raw));
    } catch (e) {
      return { token: "", gistId: "", autoSync: true, lastSyncedAt: "" };
    }
  }

  function saveCfg() {
    try {
      localStorage.setItem(CLOUD_KEY, JSON.stringify(cfg));
    } catch (e) {
      console.warn("Unable to save cloud config:", e);
    }
  }

  function nowTimeStr() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    return `${hh}:${mi}:${ss}`;
  }

  function notifyStatus(newStatus, msg) {
    status = newStatus;
    statusText = msg;
    if (window.AWS_PREP.App && typeof window.AWS_PREP.App.refreshSyncBadge === "function") {
      window.AWS_PREP.App.refreshSyncBadge();
    }
  }

  function getStatus() {
    return {
      status,
      statusText,
      connected: Boolean(cfg.token),
      gistId: cfg.gistId || "",
      autoSync: cfg.autoSync !== false,
      lastSyncedAt: cfg.lastSyncedAt || ""
    };
  }

  function headers(token) {
    return {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token,
      "Content-Type": "application/json"
    };
  }

  async function findExistingGist(token) {
    const resp = await fetch(`${API_BASE}?per_page=100`, {
      method: "GET",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token
      }
    });
    if (resp.status === 401) throw new Error("Token 無效或已過期，請重新產生具備 gist 權限的 Token。");
    if (!resp.ok) throw new Error(`連線 GitHub 失敗 (HTTP ${resp.status})`);
    const list = await resp.json();
    if (!Array.isArray(list)) return null;
    const hit = list.find(g => g.files && g.files[GIST_FILENAME]);
    return hit ? hit.id : null;
  }

  async function fetchGistContent(token, gistId) {
    const resp = await fetch(`${API_BASE}/${gistId}`, {
      method: "GET",
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token
      }
    });
    if (resp.status === 404) return null;
    if (resp.status === 401) throw new Error("Token 無效或權限不足（需勾選 gist）。");
    if (!resp.ok) throw new Error(`讀取雲端存檔失敗 (HTTP ${resp.status})`);
    const data = await resp.json();
    const fileObj = data.files && data.files[GIST_FILENAME];
    if (!fileObj || !fileObj.content) return null;
    return JSON.parse(fileObj.content);
  }

  async function createOrUpdateGist(token, gistId, payloadJson) {
    const body = JSON.stringify({
      description: GIST_DESC,
      public: false,
      files: {
        [GIST_FILENAME]: {
          content: payloadJson
        }
      }
    });

    if (gistId) {
      const resp = await fetch(`${API_BASE}/${gistId}`, {
        method: "PATCH",
        headers: headers(token),
        body
      });
      if (resp.ok) {
        const data = await resp.json();
        return data.id;
      }
      if (resp.status !== 404) {
        if (resp.status === 401) throw new Error("Token 無效或缺少 gist 權限。");
        throw new Error(`上傳雲端失敗 (HTTP ${resp.status})`);
      }
    }

    // Create new Secret Gist
    const createResp = await fetch(API_BASE, {
      method: "POST",
      headers: headers(token),
      body
    });
    if (createResp.status === 401) throw new Error("Token 無效或缺少 gist 權限（請確認已勾選 gist）。");
    if (!createResp.ok) throw new Error(`建立私人雲端 Gist 失敗 (HTTP ${createResp.status})`);
    const created = await createResp.json();
    return created.id;
  }

  async function connectAndSync(tokenInput) {
    const token = String(tokenInput || "").trim();
    if (!token) throw new Error("請先貼上 GitHub Personal Access Token（需勾選 gist 權限）。");

    notifyStatus("syncing", "🔄 連線 GitHub 私人雲端中...");
    try {
      let gistId = await findExistingGist(token);
      const store = window.AWS_PREP.Store;
      const localState = store.getState();
      const localUpdated = Number(localState.updatedAt || 0);

      if (gistId) {
        const cloudObj = await fetchGistContent(token, gistId);
        const cloudUpdated = Number((cloudObj && cloudObj.updatedAt) || 0);
        if (cloudObj && cloudUpdated > localUpdated) {
          suppressAutoPush = true;
          store.importJson(JSON.stringify(cloudObj), { skipCloudPush: true });
          suppressAutoPush = false;
          cfg.token = token;
          cfg.gistId = gistId;
          cfg.lastSyncedAt = nowTimeStr();
          saveCfg();
          notifyStatus("synced", `☁️ 已從雲端拉取最新進度 (${cfg.lastSyncedAt})`);
          return { action: "pulled", gistId };
        }
      }

      // Otherwise create or update cloud with local state
      const newId = await createOrUpdateGist(token, gistId, store.exportJson());
      cfg.token = token;
      cfg.gistId = newId;
      cfg.lastSyncedAt = nowTimeStr();
      saveCfg();
      notifyStatus("synced", `☁️ 雲端已同步 (${cfg.lastSyncedAt})`);
      return { action: gistId ? "pushed" : "created", gistId: newId };
    } catch (err) {
      notifyStatus("error", "⚠️ 同步失敗：" + err.message);
      throw err;
    }
  }

  async function pushNow() {
    if (!cfg.token) throw new Error("尚未連結 GitHub Token。");
    notifyStatus("syncing", "🔄 上傳進度至私人雲端...");
    try {
      const store = window.AWS_PREP.Store;
      if (!cfg.gistId) {
        cfg.gistId = (await findExistingGist(cfg.token)) || "";
      }
      const newId = await createOrUpdateGist(cfg.token, cfg.gistId, store.exportJson());
      cfg.gistId = newId;
      cfg.lastSyncedAt = nowTimeStr();
      saveCfg();
      notifyStatus("synced", `☁️ 雲端已同步 (${cfg.lastSyncedAt})`);
      return true;
    } catch (err) {
      notifyStatus("error", "⚠️ 上傳失敗");
      throw err;
    }
  }

  async function pullNow(forceOverwrite) {
    if (!cfg.token) throw new Error("尚未連結 GitHub Token。");
    notifyStatus("syncing", "🔄 檢查雲端最新進度...");
    try {
      if (!cfg.gistId) {
        cfg.gistId = (await findExistingGist(cfg.token)) || "";
      }
      if (!cfg.gistId) {
        notifyStatus("idle", "☁️ 雲端尚無存檔，將使用本機進度");
        return { updated: false, reason: "no-gist" };
      }
      const cloudObj = await fetchGistContent(cfg.token, cfg.gistId);
      if (!cloudObj) {
        notifyStatus("idle", "☁️ 雲端存檔為空");
        return { updated: false, reason: "empty" };
      }
      const store = window.AWS_PREP.Store;
      const localUpdated = Number(store.getState().updatedAt || 0);
      const cloudUpdated = Number(cloudObj.updatedAt || 0);

      if (forceOverwrite || cloudUpdated > localUpdated) {
        suppressAutoPush = true;
        store.importJson(JSON.stringify(cloudObj), { skipCloudPush: true });
        suppressAutoPush = false;
        cfg.lastSyncedAt = nowTimeStr();
        saveCfg();
        notifyStatus("synced", `☁️ 已同步雲端進度 (${cfg.lastSyncedAt})`);
        return { updated: true };
      }
      cfg.lastSyncedAt = nowTimeStr();
      saveCfg();
      notifyStatus("synced", `☁️ 已是最新 (${cfg.lastSyncedAt})`);
      return { updated: false, reason: "already-latest" };
    } catch (err) {
      notifyStatus("error", "⚠️ 雲端同步異常");
      throw err;
    }
  }

  function scheduleAutoPush() {
    if (suppressAutoPush || !cfg.token || cfg.autoSync === false) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      pushNow().catch(e => console.warn("Auto cloud push failed:", e.message));
    }, 2200);
  }

  function setAutoSync(enabled) {
    cfg.autoSync = Boolean(enabled);
    saveCfg();
  }

  function disconnect() {
    if (debounceTimer) clearTimeout(debounceTimer);
    cfg = { token: "", gistId: "", autoSync: true, lastSyncedAt: "" };
    saveCfg();
    notifyStatus("unconfigured", "僅存本機（點此開啟多裝置同步）");
  }

  /* =========================================================
     ULTRA-COMPACT BITMASK SYNC CODE (~25-45 chars!) & 1-TAP URL
     Format: AWS2-<guided>-<topics>-<labs>-<solved>-<mistakes>-<bm>-<cards>-<track+streak>
     ========================================================= */
  function getCanonicalIds() {
    const g = window.AWS_PREP.GUIDED || { SAA: [], MLA: [] };
    const ks = window.AWS_PREP.KNOWLEDGE_SAA || { topics: [], flashcards: [] };
    const km = window.AWS_PREP.KNOWLEDGE_MLA || { topics: [], flashcards: [] };
    const labs = window.AWS_PREP.LABS || { iamLabs: [], vpcLabs: [], archLabs: [], cliLabs: [] };
    const qs = window.AWS_PREP.QUESTIONS_SAA || [];
    const qm = window.AWS_PREP.QUESTIONS_MLA || [];

    return {
      guided: [...(g.SAA || []), ...(g.MLA || [])].map(x => x.id),
      topics: [...(ks.topics || []), ...(km.topics || [])].map(x => x.id),
      labs: [...(labs.iamLabs || []), ...(labs.vpcLabs || []), ...(labs.archLabs || []), ...(labs.cliLabs || [])].map(x => x.id),
      questions: [...qs, ...qm].map(x => x.id),
      flashcards: [...(ks.flashcards || []), ...(km.flashcards || [])].map(x => x.id)
    };
  }

  function packBoolMap(ids, mapObj) {
    let bits = 0n;
    const m = mapObj || {};
    for (let i = 0; i < ids.length; i++) {
      if (m[ids[i]]) bits |= (1n << BigInt(i));
    }
    return bits.toString(36).toUpperCase();
  }

  function unpackBoolMap(ids, base36Str, valueFn) {
    const out = {};
    const bits = parseBase36BigInt(base36Str);
    for (let i = 0; i < ids.length; i++) {
      if ((bits >> BigInt(i)) & 1n) {
        out[ids[i]] = valueFn ? valueFn() : true;
      }
    }
    return out;
  }

  function packCardLevels(ids, levelMap) {
    let bits = 0n;
    const m = levelMap || {};
    for (let i = 0; i < ids.length; i++) {
      const lvl = BigInt(Math.max(0, Math.min(3, Number(m[ids[i]] || 0))));
      if (lvl > 0n) bits |= (lvl << BigInt(i * 2));
    }
    return bits.toString(36).toUpperCase();
  }

  function unpackCardLevels(ids, base36Str) {
    const out = {};
    const bits = parseBase36BigInt(base36Str);
    for (let i = 0; i < ids.length; i++) {
      const lvl = Number((bits >> BigInt(i * 2)) & 3n);
      if (lvl > 0) out[ids[i]] = lvl;
    }
    return out;
  }

  function parseBase36BigInt(str) {
    const clean = String(str || "0").trim().toUpperCase();
    if (!/^[0-9A-Z]+$/.test(clean)) throw new Error("同步碼包含無效字元");
    let res = 0n;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean.charCodeAt(i);
      const digit = ch >= 48 && ch <= 57 ? ch - 48 : ch - 55;
      res = res * 36n + BigInt(digit);
    }
    return res;
  }

  function generateSyncCode() {
    const st = window.AWS_PREP.Store.getState();
    const ids = getCanonicalIds();
    const parts = [
      "AWS2",
      packBoolMap(ids.guided, st.completedGuided),
      packBoolMap(ids.topics, st.masteredTopics),
      packBoolMap(ids.labs, st.completedLabs),
      packBoolMap(ids.questions, st.answeredCorrectly),
      packBoolMap(ids.questions, st.mistakes),
      packBoolMap(ids.questions, st.bookmarks),
      packCardLevels(ids.flashcards, st.flashcardLevels),
      `${st.activeTrack === "MLA" ? "M" : "S"}${Math.max(1, Math.min(999, Number(st.streak || 1)))}`
    ];
    return parts.join("-");
  }

  function generateSyncLink() {
    const code = generateSyncCode();
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}#sync=${code}`;
  }

  function applySyncCode(rawInput) {
    let trimmed = String(rawInput || "").trim();
    // Allow pasting full sync URL directly!
    const hashMatch = trimmed.match(/#sync=([^\s&]+)/i);
    if (hashMatch) {
      trimmed = decodeURIComponent(hashMatch[1]).trim();
    }

    if (trimmed.startsWith("AWS2-")) {
      const parts = trimmed.split("-");
      if (parts.length !== 9) {
        throw new Error("短同步碼格式不完整，請重新複製完整代碼。");
      }
      const ids = getCanonicalIds();
      const store = window.AWS_PREP.Store;
      const cur = store.getState();
      const meta = parts[8].toUpperCase();
      const track = meta.startsWith("M") ? "MLA" : "SAA";
      const streak = Math.max(1, parseInt(meta.slice(1), 10) || 1);

      const merged = Object.assign({}, cur, {
        activeTrack: track,
        streak,
        completedGuided: unpackBoolMap(ids.guided, parts[1]),
        masteredTopics: unpackBoolMap(ids.topics, parts[2]),
        completedLabs: unpackBoolMap(ids.labs, parts[3]),
        answeredCorrectly: unpackBoolMap(ids.questions, parts[4]),
        mistakes: unpackBoolMap(ids.questions, parts[5], () => 1),
        bookmarks: unpackBoolMap(ids.questions, parts[6]),
        flashcardLevels: unpackCardLevels(ids.flashcards, parts[7]),
        updatedAt: Date.now()
      });
      store.importJson(JSON.stringify(merged));
      return true;
    }

    // Backward-compatible support for legacy AWSCS1 base64 code
    if (trimmed.startsWith("AWSCS1:")) {
      const b64 = trimmed.slice(7).replace(/\s+/g, "");
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      window.AWS_PREP.Store.importJson(json);
      return true;
    }

    throw new Error("同步碼格式錯誤（請貼上 AWS2-... 短碼或同步連結）。");
  }

  return {
    getStatus,
    connectAndSync,
    pushNow,
    pullNow,
    scheduleAutoPush,
    setAutoSync,
    disconnect,
    generateSyncCode,
    generateSyncLink,
    applySyncCode
  };
})();
