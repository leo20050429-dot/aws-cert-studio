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
     ZERO-TOKEN SYNC CODE (UTF-8 Safe Base64 for LINE / Keep)
     ========================================================= */
  function generateSyncCode() {
    const json = window.AWS_PREP.Store.exportJson();
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return "AWSCS1:" + btoa(binary);
  }

  function applySyncCode(rawCode) {
    const trimmed = String(rawCode || "").trim();
    if (!trimmed.startsWith("AWSCS1:")) {
      throw new Error("同步碼格式錯誤（正確開頭應為 AWSCS1:）。");
    }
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

  return {
    getStatus,
    connectAndSync,
    pushNow,
    pullNow,
    scheduleAutoPush,
    setAutoSync,
    disconnect,
    generateSyncCode,
    applySyncCode
  };
})();
