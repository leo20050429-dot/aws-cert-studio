window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.App = (function () {
  let currentView = "dashboard"; // dashboard | knowledge | flashcards | exam | labs

  const VIEW_TITLES = {
    dashboard: "總覽儀表板",
    guided: "🌱 學中做實戰營（零基礎一步步練）",
    knowledge: "考試知識準備",
    flashcards: "記憶閃卡與服務對照表",
    exam: "模擬考與錯題本",
    labs: "實作練習沙盒",
    console: "🖥️ 擬真 AWS Management Console",
    syssim: "⚡ AWS 系統即時模擬器"
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const keyedToasts = new Map();

  function toast(msg, opts) {
    const host = document.getElementById("toast-container");
    if (!host) return;
    const key = opts && opts.key ? String(opts.key) : "";
    const duration = (opts && opts.duration) || 3000;

    // 1. Update existing toast in-place when same key or identical message is already visible
    let el = key ? keyedToasts.get(key) : null;
    if (!el || !host.contains(el)) {
      el = Array.from(host.children).find(n => n.textContent === msg) || null;
    }

    if (el) {
      el.textContent = msg;
      el.classList.remove("toast-bump");
      void el.offsetWidth;
      el.classList.add("toast-bump");
      clearTimeout(el._dismissTimer);
      el._dismissTimer = setTimeout(() => {
        if (key && keyedToasts.get(key) === el) keyedToasts.delete(key);
        el.remove();
      }, duration);
      return;
    }

    // 2. Cap simultaneous stacked toasts at 2 for clean uncluttered UI
    while (host.children.length >= 2) {
      const oldest = host.firstElementChild;
      if (!oldest) break;
      clearTimeout(oldest._dismissTimer);
      if (oldest.dataset.toastKey && keyedToasts.get(oldest.dataset.toastKey) === oldest) {
        keyedToasts.delete(oldest.dataset.toastKey);
      }
      oldest.remove();
    }

    el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    if (key) {
      el.dataset.toastKey = key;
      keyedToasts.set(key, el);
    }
    host.appendChild(el);
    el._dismissTimer = setTimeout(() => {
      if (key && keyedToasts.get(key) === el) keyedToasts.delete(key);
      el.remove();
    }, duration);
  }

  let skyVeilTimer = null;

  const SUN_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
  const MOON_SVG = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

  function applyTheme(theme, animate) {
    const isDay = theme === "light";
    document.body.classList.remove("theme-dark", "theme-light");
    document.body.classList.add(isDay ? "theme-light" : "theme-dark");

    const icon = document.getElementById("theme-icon");
    const lbl = document.getElementById("theme-label");
    if (icon && lbl) {
      icon.innerHTML = isDay ? MOON_SVG : SUN_SVG;
      lbl.textContent = isDay ? "切換星空黑夜" : "切換晴空白天";
    }

    const skyBtn = document.getElementById("btn-topbar-sky-toggle");
    if (skyBtn) {
      skyBtn.setAttribute("aria-checked", isDay ? "true" : "false");
      skyBtn.title = isDay
        ? "目前：☀️ 晴空白天（點擊切換星空黑夜）"
        : "目前：🌙 星空黑夜（點擊切換晴空白天）";
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", isDay ? "#d8eeff" : "#081124");
    }

    if (animate) {
      const veil = document.getElementById("sky-transition-veil");
      if (veil) {
        clearTimeout(skyVeilTimer);
        veil.classList.remove("veil-to-day", "veil-to-night");
        void veil.offsetWidth;
        veil.classList.add(isDay ? "veil-to-day" : "veil-to-night");
        skyVeilTimer = setTimeout(() => {
          veil.classList.remove("veil-to-day", "veil-to-night");
        }, 460);
      }
    }
  }

  function toggleDayNightTheme() {
    const t = window.AWS_PREP.Store.toggleTheme();
    applyTheme(t, true);
    toast(t === "light" ? "☀️ 已切換至晴空白天" : "🌙 已切換至星空黑夜", {
      key: "sky-theme",
      duration: 2100
    });
  }

  function refreshSyncBadge() {
    if (!window.AWS_PREP.CloudSync) return;
    const info = window.AWS_PREP.CloudSync.getStatus();
    const topBtn = document.getElementById("topbar-sync-label");
    const sideText = document.getElementById("sidebar-sync-text");
    const sideDot = document.getElementById("sidebar-sync-dot");
    if (topBtn) {
      if (info.status === "syncing") topBtn.textContent = "同步中...";
      else if (info.connected && info.status === "error") topBtn.textContent = "同步異常";
      else if (info.connected) topBtn.textContent = info.lastSyncedAt ? `已同步 ${info.lastSyncedAt.slice(0, 5)}` : "已連線雲端";
      else topBtn.textContent = "多裝置同步";
    }
    if (sideText) {
      sideText.textContent = info.statusText;
    }
    if (sideDot) {
      sideDot.style.background = info.status === "error" ? "var(--red)" : info.connected ? "var(--green)" : "var(--accent)";
    }
  }

  function refreshTopbar() {
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const kn = store.getKnowledge();
    const ready = store.computeReadiness();
    const mistakeCnt = store.getMistakeCountForTrack();
    const lastAct = store.getLastActivity();
    const savedExam = store.getInProgressExam();

    document.getElementById("view-title").textContent = VIEW_TITLES[currentView] || "AWS Cert Studio";
    const wsPrefix = st.activeTrack === "MLA" ? "雲端 2" : "雲端 1";
    const certTextEl = document.getElementById("active-cert-text");
    if (certTextEl) {
      certTextEl.textContent = `${wsPrefix} · ${kn.certCode}`;
    } else {
      document.getElementById("active-cert-badge").textContent = `${wsPrefix} · ${kn.certCode}`;
    }
    document.getElementById("stat-streak").textContent = String(st.streak || 1);
    document.getElementById("stat-readiness").textContent = ready.percent + "%";

    // Update live tabular counts in grouped sidebar navigation
    const setNavCnt = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    setNavCnt("nav-count-guided", `${ready.guidedDone}/${ready.guidedTotal}`);
    setNavCnt("nav-count-knowledge", `${ready.topicsDone}/${ready.topicsTotal}`);
    setNavCnt("nav-count-flashcards", `${ready.cardsMastered}/${ready.cardsTotal}`);
    setNavCnt("nav-count-exam", String(ready.questionsTotal));
    setNavCnt("nav-count-labs", `${ready.labDone}/${ready.labTotal}`);
    const conAll = ((window.AWS_PREP.CONSOLE_MISSIONS && window.AWS_PREP.CONSOLE_MISSIONS.missions) || []).filter(m => m.id !== "con-free");
    const conDone = conAll.filter(m => st.completedConsole && st.completedConsole[m.id]).length;
    setNavCnt("nav-count-console", `${conDone}/${conAll.length || 12}`);

    // Update Persistent Global Progress Bar (hide on Dashboard to avoid duplicate hero progress CTA)
    const gpStrip = document.getElementById("global-progress-strip");
    if (gpStrip) {
      gpStrip.hidden = currentView === "dashboard";
    }
    const gpTitle = document.getElementById("gp-title");
    const gpPct = document.getElementById("gp-percent");
    const gpBreak = document.getElementById("gp-breakdown");
    const gpFill = document.getElementById("gp-fill");
    const gpLast = document.getElementById("gp-last-text");
    const gpBtn = document.getElementById("btn-global-resume");

    if (gpTitle && gpPct && gpBreak && gpFill && gpLast && gpBtn) {
      gpTitle.textContent = `${kn.certCode} 整體完成進度`;
      gpPct.textContent = `${ready.percent}%`;
      gpBreak.textContent = `學中做 ${ready.guidedDone}/${ready.guidedTotal} • 知識 ${ready.topicsDone}/${ready.topicsTotal} • 閃卡 ${ready.cardsMastered}/${ready.cardsTotal} • 題庫 ${ready.questionsSolved}/${ready.questionsTotal} • 實作 ${ready.labDone}/${ready.labTotal}`;
      gpFill.style.width = `${ready.percent}%`;
      gpFill.classList.toggle("green", ready.percent >= 70);

      if (savedExam && Array.isArray(savedExam.questionIds) && savedExam.questionIds.length > 0 && (!lastAct || lastAct.view === "exam")) {
        gpLast.textContent = `未完成測驗：第 ${(savedExam.currentIndex || 0) + 1}/${savedExam.questionIds.length} 題`;
        gpBtn.textContent = "繼續上次測驗 →";
      } else if (lastAct) {
        gpLast.textContent = `上次進度：${lastAct.label} (${lastAct.timestamp})`;
        gpBtn.textContent = "從上次進度繼續 →";
      } else {
        gpLast.textContent = "零基礎推薦：從「學中做第 1 關」開始";
        gpBtn.textContent = "開始第 1 關（學中做）→";
      }
    }

    const badge = document.getElementById("nav-mistake-badge");
    if (mistakeCnt > 0) {
      badge.hidden = false;
      badge.textContent = String(mistakeCnt);
    } else {
      badge.hidden = true;
    }

    document.body.dataset.track = st.activeTrack || "SAA";
    const miniPill = document.getElementById("track-mini-pill");
    if (miniPill) miniPill.textContent = st.activeTrack || "SAA";
    document.querySelectorAll(".track-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.track === st.activeTrack);
    });
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
    updateMenuIndicators();
    refreshSyncBadge();
  }

  let navMetricsCache = null;
  let lastActivePillH = 0;
  let lastHoverPillH = 0;

  function invalidateNavCache() {
    navMetricsCache = null;
  }

  function getNavItemMetrics(item) {
    if (!navMetricsCache) {
      navMetricsCache = new WeakMap();
      const menu = document.getElementById("nav-menu");
      if (menu) {
        menu.querySelectorAll(".nav-item").forEach(el => {
          navMetricsCache.set(el, { top: el.offsetTop, height: el.offsetHeight });
        });
      }
    }
    const cached = navMetricsCache.get(item);
    if (cached && cached.height > 0) return cached;
    const measured = { top: item.offsetTop, height: item.offsetHeight };
    navMetricsCache.set(item, measured);
    return measured;
  }

  function updateMenuIndicators(instant) {
    // 1. Sliding active neon pill on sidebar nav
    const activeItem = document.querySelector("#nav-menu .nav-item.active");
    const activePill = document.getElementById("nav-active-pill");
    if (activeItem && activePill) {
      const m = getNavItemMetrics(activeItem);
      if (instant) activePill.classList.add("no-anim");
      activePill.style.transform = `translateY(${m.top}px)`;
      if (m.height && m.height !== lastActivePillH) {
        activePill.style.height = `${m.height}px`;
        lastActivePillH = m.height;
      }
      activePill.classList.add("ready");
      if (instant) {
        requestAnimationFrame(() => activePill.classList.remove("no-anim"));
      }
    }
    // 2. Sliding capsule on SAA/MLA track switcher
    const trackSlider = document.getElementById("track-slider");
    const track = (document.body.dataset.track || "SAA").toUpperCase();
    if (trackSlider) {
      trackSlider.style.transform = track === "MLA" ? "translateX(calc(100% + 6px))" : "translateX(0)";
    }
  }

  function setupDynamicMenu() {
    const navMenu = document.getElementById("nav-menu");
    const hoverPill = document.getElementById("nav-hover-pill");
    if (navMenu && hoverPill) {
      const moveHoverPill = item => {
        const m = getNavItemMetrics(item);
        hoverPill.style.transform = `translateY(${m.top}px)`;
        if (m.height && m.height !== lastHoverPillH) {
          hoverPill.style.height = `${m.height}px`;
          lastHoverPillH = m.height;
        }
        hoverPill.classList.add("visible");
      };
      navMenu.querySelectorAll(".nav-item").forEach(item => {
        item.addEventListener("mouseenter", () => moveHoverPill(item));
        item.addEventListener("focus", () => moveHoverPill(item));
      });
      navMenu.addEventListener("mouseleave", () => {
        hoverPill.classList.remove("visible");
      });
      navMenu.addEventListener("focusout", e => {
        if (!navMenu.contains(e.relatedTarget)) hoverPill.classList.remove("visible");
      });
    }

    const backdrop = document.getElementById("sidebar-backdrop");
    const sidebar = document.getElementById("sidebar");
    if (backdrop && sidebar) {
      backdrop.addEventListener("click", () => {
        sidebar.classList.remove("open");
        backdrop.classList.remove("visible");
      });
    }

    // Track slot now has fixed height on desktop so nav items never shift on hover;
    // simply hide hover pill when pointer leaves sidebar and resync on viewport resize.
    if (sidebar) {
      sidebar.addEventListener("mouseleave", () => {
        if (hoverPill) hoverPill.classList.remove("visible");
      });
    }

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        invalidateNavCache();
        updateMenuIndicators(true);
      }, 140);
    }, { passive: true });

    // Desktop Pin / Auto-Drawer toggle (persisted separately in localStorage)
    const pinBtn = document.getElementById("btn-sidebar-pin");
    const PIN_KEY = "aws_cert_studio_sidebar_pinned";
    const applyPinned = (pinned) => {
      document.body.classList.toggle("sidebar-pinned", Boolean(pinned));
      if (pinBtn) {
        pinBtn.classList.toggle("pinned", Boolean(pinned));
        pinBtn.setAttribute("aria-pressed", pinned ? "true" : "false");
        pinBtn.title = pinned ? "已釘選展開（點此切回滑鼠滑出抽屜模式）" : "自動抽屜模式（點此常駐釘選展開）";
      }
      invalidateNavCache();
      requestAnimationFrame(() => updateMenuIndicators(true));
    };
    try {
      applyPinned(localStorage.getItem(PIN_KEY) === "1");
    } catch (_) {}
    if (pinBtn) {
      pinBtn.addEventListener("click", () => {
        const next = !document.body.classList.contains("sidebar-pinned");
        try { localStorage.setItem(PIN_KEY, next ? "1" : "0"); } catch (_) {}
        applyPinned(next);
        toast(next ? "📌 工具列已釘選展開" : "✨ 工具列已切回滑鼠滑出抽屜模式", { key: "sidebar-pin" });
      });
    }

    // Collapsed mini track pill quick toggle (transfers between Cloud 1 SAA <-> Cloud 2 MLA)
    const miniPillBtn = document.getElementById("track-mini-pill");
    if (miniPillBtn) {
      miniPillBtn.addEventListener("click", () => {
        const store = window.AWS_PREP.Store;
        const effectiveCurrent = pendingTrack || store.getState().activeTrack;
        const nextTrack = effectiveCurrent === "SAA" ? "MLA" : "SAA";
        switchWorkspaceTrack(nextTrack);
      });
    }
  }

  // =========================================================
  // Cloud Workspace 1 (SAA-C03) <-> Cloud Workspace 2 (MLA-C02)
  // Spatial Workspace Transfer Engine (Zero Toast Spam)
  // =========================================================
  let pendingTrack = null;
  let wsSwapTimer = null;
  let wsEnterTimer = null;
  let wsSweepTimer = null;
  let wsHudTimer = null;

  function clearWorkspaceAnimClasses(container) {
    if (!container) return;
    container.classList.remove("view-enter", "ws-leave-left", "ws-leave-right", "ws-enter-from-right", "ws-enter-from-left");
  }

  function showWorkspaceTransferHud(targetTrack, toCloud2) {
    const hud = document.getElementById("ws-transfer-hud");
    if (!hud) return;
    const node1 = document.getElementById("ws-hud-node-1");
    const node2 = document.getElementById("ws-hud-node-2");
    const arrow = document.getElementById("ws-hud-arrow");
    const sub = document.getElementById("ws-hud-sub");
    const dot1 = document.getElementById("ws-space-dot-1");
    const dot2 = document.getElementById("ws-space-dot-2");

    const isMla = targetTrack === "MLA";
    if (node1) {
      node1.classList.toggle("active", !isMla);
      node1.classList.toggle("is-saa", !isMla);
    }
    if (node2) {
      node2.classList.toggle("active", isMla);
      node2.classList.toggle("is-mla", isMla);
    }
    if (arrow) {
      arrow.textContent = toCloud2 ? "━━▶" : "◀━━";
    }
    if (sub) {
      sub.textContent = isMla
        ? "已轉移至 雲端工作區 2 • ML / 深度學習工程師"
        : "已轉移至 雲端工作區 1 • 雲端架構師";
    }
    if (dot1) dot1.classList.toggle("active", !isMla);
    if (dot2) dot2.classList.toggle("active", isMla);

    const alreadyVisible = hud.classList.contains("visible");
    hud.classList.remove("dir-to-1", "dir-to-2", "hud-enter", "hud-bump");
    void hud.offsetWidth;
    hud.classList.add("visible", toCloud2 ? "dir-to-2" : "dir-to-1", alreadyVisible ? "hud-bump" : "hud-enter");

    clearTimeout(wsHudTimer);
    wsHudTimer = setTimeout(() => {
      hud.classList.remove("visible", "hud-enter", "hud-bump", "dir-to-1", "dir-to-2");
    }, 1650);
  }

  function playWorkspaceSweep(toCloud2) {
    const sweep = document.getElementById("ws-transfer-sweep");
    if (!sweep) return;
    clearTimeout(wsSweepTimer);
    sweep.classList.remove("sweep-to-1", "sweep-to-2");
    void sweep.offsetWidth;
    sweep.classList.add(toCloud2 ? "sweep-to-2" : "sweep-to-1");
    wsSweepTimer = setTimeout(() => {
      sweep.classList.remove("sweep-to-1", "sweep-to-2");
    }, 480);
  }

  function switchWorkspaceTrack(targetTrack) {
    const store = window.AWS_PREP.Store;
    const effectiveCurrent = pendingTrack || store.getState().activeTrack;
    if (!targetTrack || targetTrack === effectiveCurrent) return;

    const toCloud2 = targetTrack === "MLA";
    pendingTrack = targetTrack;

    // Immediately update switcher capsule, mini pill & theme accent on frame 0
    document.body.dataset.track = targetTrack;
    const miniPill = document.getElementById("track-mini-pill");
    if (miniPill) miniPill.textContent = targetTrack;
    document.querySelectorAll(".track-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.track === targetTrack);
    });
    const trackSlider = document.getElementById("track-slider");
    if (trackSlider) {
      trackSlider.style.transform = toCloud2 ? "translateX(calc(100% + 6px))" : "translateX(0)";
    }

    showWorkspaceTransferHud(targetTrack, toCloud2);

    const container = document.getElementById("main-content");
    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    clearTimeout(wsSwapTimer);
    clearTimeout(wsEnterTimer);

    const commitSwitch = () => {
      pendingTrack = null;
      if (currentView === "exam") {
        window.AWS_PREP.ExamView.persistSessionSnapshot();
        window.AWS_PREP.ExamView.stopTimer();
      }
      store.setTrack(targetTrack);
      renderCurrentView();

      if (container && !reducedMotion) {
        clearWorkspaceAnimClasses(container);
        void container.offsetWidth;
        const enterClass = toCloud2 ? "ws-enter-from-right" : "ws-enter-from-left";
        container.classList.add(enterClass);
        const cleanupEnter = () => container.classList.remove(enterClass);
        container.addEventListener("animationend", cleanupEnter, { once: true });
        wsEnterTimer = setTimeout(cleanupEnter, 360);
      }
    };

    if (reducedMotion || !container) {
      commitSwitch();
      return;
    }

    // Stage 1: Crisp directional departure warp + chromatic portal sweep
    playWorkspaceSweep(toCloud2);
    clearWorkspaceAnimClasses(container);
    void container.offsetWidth;
    container.classList.add(toCloud2 ? "ws-leave-left" : "ws-leave-right");

    // Stage 2: Swap workspace content & glide in from destination side
    wsSwapTimer = setTimeout(commitSwitch, 95);
  }

  function resumeLastProgress() {
    const store = window.AWS_PREP.Store;
    const lastAct = store.getLastActivity();
    const savedExam = store.getInProgressExam();
    const container = document.getElementById("main-content");

    // Priority 1: if last activity was an in-progress exam (or saved exam exists and no other activity)
    if (savedExam && (!lastAct || lastAct.view === "exam")) {
      currentView = "exam";
      refreshTopbar();
      if (window.AWS_PREP.ExamView.resumeSavedExam(container)) {
        toast("▶ 已從上次中斷的模擬考題目繼續！");
        return;
      }
    }

    if (!lastAct) {
      // First-time user: start cleanly on Guided Learn-by-Doing Mission 1!
      navigate("guided");
      toast("🌱 歡迎零基礎起步！從第 1 關邊看白話比喻邊動手實作，每一步都會自動存檔。");
      return;
    }

    if (lastAct.view === "guided") {
      window.AWS_PREP.GuidedView.applyResume(lastAct.meta);
      navigate("guided");
      toast(`▶ 已回到學中做進度：${lastAct.label}`);
    } else if (lastAct.view === "knowledge") {
      window.AWS_PREP.KnowledgeView.applyResume("knowledge", lastAct.meta);
      container.dataset.shouldScrollTopic = "1";
      navigate("knowledge");
      toast(`▶ 已回到上次進度：${lastAct.label}`);
    } else if (lastAct.view === "flashcards") {
      window.AWS_PREP.KnowledgeView.applyResume("flashcards", lastAct.meta);
      navigate("flashcards");
      toast(`▶ 已回到上次閃卡進度：${lastAct.label}`);
    } else if (lastAct.view === "labs") {
      window.AWS_PREP.LabsView.applyResume(lastAct.meta);
      navigate("labs");
      toast(`▶ 已回到上次實作沙盒：${lastAct.label}`);
    } else if (lastAct.view === "exam") {
      currentView = "exam";
      refreshTopbar();
      if (!window.AWS_PREP.ExamView.resumeSavedExam(container)) {
        window.AWS_PREP.ExamView.render(container);
      }
      toast(`▶ 已回到模擬考：${lastAct.label}`);
    } else if (lastAct.view === "console") {
      navigate("console");
      toast(`▶ 已回到擬真 AWS 控制台：${lastAct.label}`);
    } else if (lastAct.view === "syssim") {
      navigate("syssim");
      toast(`▶ 已回到 AWS 系統即時模擬器`);
    } else {
      navigate("knowledge");
    }
  }

  function navigate(view) {
    if (pendingTrack) {
      clearTimeout(wsSwapTimer);
      clearTimeout(wsEnterTimer);
      window.AWS_PREP.Store.setTrack(pendingTrack);
      pendingTrack = null;
    }
    if (currentView === "exam" && view !== "exam") {
      window.AWS_PREP.ExamView.persistSessionSnapshot();
      window.AWS_PREP.ExamView.stopTimer();
    }
    if (currentView === "syssim" && view !== "syssim" && window.AWS_PREP.SysSimView) {
      window.AWS_PREP.SysSimView.stopEngine();
    }
    currentView = view;
    document.getElementById("sidebar").classList.remove("open");
    const backdrop = document.getElementById("sidebar-backdrop");
    if (backdrop) backdrop.classList.remove("visible");
    renderCurrentView();
    const container = document.getElementById("main-content");
    if (container) {
      clearWorkspaceAnimClasses(container);
      void container.offsetWidth;
      container.classList.add("view-enter");
      clearTimeout(container._viewEnterTimer);
      const cleanup = () => container.classList.remove("view-enter");
      container.addEventListener("animationend", cleanup, { once: true });
      container._viewEnterTimer = setTimeout(cleanup, 320);
    }
  }

  function renderCurrentView() {
    refreshTopbar();
    const container = document.getElementById("main-content");
    if (currentView === "dashboard") renderDashboard(container);
    else if (currentView === "guided") window.AWS_PREP.GuidedView.render(container);
    else if (currentView === "knowledge") window.AWS_PREP.KnowledgeView.renderKnowledge(container);
    else if (currentView === "flashcards") window.AWS_PREP.KnowledgeView.renderFlashcards(container);
    else if (currentView === "exam") window.AWS_PREP.ExamView.render(container);
    else if (currentView === "labs") window.AWS_PREP.LabsView.render(container);
    else if (currentView === "console") window.AWS_PREP.ConsoleSimView.render(container);
    else if (currentView === "syssim") window.AWS_PREP.SysSimView.render(container);
    if (window.AWS_PREP.Assistant && typeof window.AWS_PREP.Assistant.onViewChanged === "function") {
      window.AWS_PREP.Assistant.onViewChanged();
    }
  }

  function renderDotMatrix(pillars) {
    // 4 pillar clusters x 5 columns x 5 rows = 100 crisp static CSS dots (0% animation cost)
    const silhouettes = [
      [3, 4, 5, 4, 3],
      [2, 3, 4, 3, 2],
      [3, 4, 4, 5, 3],
      [4, 5, 5, 5, 4]
    ];
    return `
      <div class="dash-dot-matrix" aria-label="四大備考權重進度點陣圖">
        ${pillars.map((p, idx) => {
          const cols = silhouettes[idx] || [3, 4, 5, 4, 3];
          const totalDots = cols.reduce((a, b) => a + b, 0);
          const litCount = p.pct > 0 ? Math.max(1, Math.round((p.pct / 100) * totalDots)) : 0;
          let running = 0;
          const colHtml = cols.map(h => {
            const dots = [];
            for (let r = 0; r < 5; r++) {
              const activeInSilhouette = r < h;
              let cls = "dm-dot";
              if (!activeInSilhouette) {
                cls += " dm-ghost";
              } else {
                const isLit = running < litCount;
                running += 1;
                if (isLit) cls += p.focal ? " dm-lit-focal" : " dm-lit";
                else if (p.focal && r === 0) cls += " dm-cue";
              }
              dots.push(`<span class="${cls}"></span>`);
            }
            return `<div class="dm-col">${dots.join("")}</div>`;
          }).join("");
          return `
            <div class="dm-cluster ${p.focal ? "is-focal" : ""}" title="${escapeHtml(p.label)}（權重 ${p.weight}%）：已完成 ${p.pct}%">
              <div class="dm-cols">${colHtml}</div>
              <div class="dm-meta">
                <span class="dm-name">${escapeHtml(p.short)}</span>
                <strong class="dm-pct">${p.pct}%</strong>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderDashboard(container) {
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const track = st.activeTrack;
    const kn = store.getKnowledge(track);
    const ready = store.computeReadiness(track);
    const mistakeCnt = store.getMistakeCountForTrack(track);
    const masteredTopics = st.masteredTopics || {};
    const lastAct = store.getLastActivity(track);
    const savedExam = store.getInProgressExam(track);

    const kPct = Math.round((ready.topicsDone / (ready.topicsTotal || 1)) * 100);
    const cPct = Math.round((ready.cardsMastered / (ready.cardsTotal || 1)) * 100);
    const qPct = Math.round((ready.questionsSolved / (ready.questionsTotal || 1)) * 100);
    const pracDone = ready.labDone + ready.guidedDone;
    const pracTotal = ready.labTotal + ready.guidedTotal;
    const pPct = Math.round((pracDone / (pracTotal || 1)) * 100);

    const conAll = ((window.AWS_PREP.CONSOLE_MISSIONS && window.AWS_PREP.CONSOLE_MISSIONS.missions) || []).filter(m => m.id !== "con-free");
    const conDone = conAll.filter(m => st.completedConsole && st.completedConsole[m.id]).length;
    const sysCtx = window.AWS_PREP.SysSimView && window.AWS_PREP.SysSimView.getLiveContext
      ? window.AWS_PREP.SysSimView.getLiveContext()
      : { passedCount: 0, totalMissions: 12 };

    const certShortName = kn.certName.replace("AWS Certified ", "");
    const wsTag = track === "MLA" ? "雲端工作區 2 · MLA-C02" : "雲端工作區 1 · SAA-C03";

    const matrixPillars = [
      { short: "知識", label: "核心單元精熟", weight: 25, pct: kPct, focal: false },
      { short: "閃卡", label: "閃卡完全掌握", weight: 10, pct: cPct, focal: false },
      { short: "題庫", label: "題庫答對覆蓋", weight: 25, pct: qPct, focal: false },
      { short: "實作營", label: "實作沙盒＋學中做", weight: 40, pct: pPct, focal: true }
    ];

    container.innerHTML = `
      <!-- 1. Overview Card (Yasir Balance-Overview Inspired: Squircle Badge + Tabular KPI + Sculptural Dot-Matrix) -->
      <section class="card dash-overview-card mb-20">
        <div class="dash-overview-top">
          <div class="dash-overview-id">
            <span class="dash-squircle ${track === "MLA" ? "sq-violet" : "sq-amber"}" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
            </span>
            <div>
              <div class="dash-overview-title">${escapeHtml(kn.certCode)} 備考總覽</div>
              <div class="dash-overview-sub">${escapeHtml(wsTag)} &bull; ${escapeHtml(certShortName)}</div>
            </div>
          </div>
          <span class="dash-status-pill ${ready.percent >= 70 ? "is-good" : ""}">
            ${ready.percent > 0 ? `↑ 總進度 ${ready.percent}%` : "官方及格線 720 / 1000"}
          </span>
        </div>

        <div class="dash-overview-body">
          <div class="dash-overview-left">
            <div class="dash-hero-metric">
              <span class="dash-hero-num">${ready.percent}%</span>
              <span class="dash-hero-unit">整體備考完成度</span>
            </div>
            <p class="dash-hero-desc">
              ${lastAct
                ? `上次學習足跡：<strong>${escapeHtml(lastAct.label)}</strong>（${escapeHtml(lastAct.timestamp)}）`
                : track === "SAA"
                ? "零成本全套架構師實戰工作站：先穩穩拿下 SAA-C03 地基（考過送 50% 折扣券），再無縫銜接 MLA-C02。"
                : "專攻 SageMaker AI、分散式訓練、Foundation Model / RAG 與 MLOps，系統即時追蹤每一步進度。"}
            </p>
            <div class="dash-hero-actions">
              <button class="btn btn-primary dash-cta-primary" id="btn-dash-resume">
                ${savedExam
                  ? `繼續未完成測驗（第 ${(savedExam.currentIndex || 0) + 1}/${savedExam.questionIds.length} 題）→`
                  : lastAct
                  ? "從上次進度繼續 →"
                  : "零基礎開始：第 1 關學中做 →"}
              </button>
              <button class="btn btn-secondary dash-cta-ghost" data-go="labs">實作沙盒</button>
              <button class="btn btn-secondary dash-cta-ghost" data-go="exam">模擬考</button>
            </div>
          </div>

          <div class="dash-overview-right">
            <div class="dash-matrix-head">
              <span>權重分佈點陣（共 100%）</span>
              <span class="dash-matrix-legend">實作營權重最高 40%</span>
            </div>
            ${renderDotMatrix(matrixPillars)}
          </div>
        </div>
      </section>

      <!-- 2. Section Bar + Quick Segmented Triggers -->
      <div class="dash-section-bar mb-12">
        <div class="dash-section-title">
          <h3>互動實驗室與模擬環境</h3>
          <span class="dash-count-pill">${sysCtx.totalMissions + conAll.length} 關</span>
        </div>
        <div class="dash-seg-links" role="group" aria-label="快捷入口">
          <button type="button" class="dash-seg-btn" data-go="guided">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>
            <span>學中做 (${ready.guidedDone}/${ready.guidedTotal})</span>
          </button>
          <button type="button" class="dash-seg-btn is-elevated" data-go="labs">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
            <span>實作沙盒 (${ready.labDone}/${ready.labTotal})</span>
          </button>
          <button type="button" class="dash-seg-btn" data-go="exam">
            <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>
            <span>模擬考 (${ready.questionsSolved}/${ready.questionsTotal})</span>
          </button>
        </div>
      </div>

      <!-- 3. Nested Surface Trays: Two Flagship Simulators -->
      <section class="grid grid-2 mb-20">
        <div class="dash-tray">
          <div class="dash-tray-head">
            <span class="dash-tray-label">
              <span class="dash-live-dot" aria-hidden="true"></span>
              即時架構模擬
            </span>
            <span class="dash-count-pill">${sysCtx.totalMissions}</span>
          </div>
          <button type="button" class="dash-nested-card" data-go="syssim">
            <div class="dash-nested-top">
              <span class="dash-micro-tag">LIVE TOPOLOGY &bull; 60FPS</span>
              <span class="dash-status-pill is-sky">徽章 ${sysCtx.passedCount} / ${sysCtx.totalMissions}</span>
            </div>
            <div class="dash-nested-title-row">
              <span class="dash-squircle sq-sky" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </span>
              <h4>AWS 系統即時模擬器</h4>
            </div>
            <p class="dash-nested-desc">即時封包粒子流動、一鍵炸毀 AZ-1a 與 DDoS 混沌故障注入、月費試算及 12 道企業救火關卡。</p>
            <div class="dash-nested-footer">
              <span>獨立救火徽章系統</span>
              <span class="dash-link-cue">進入模擬器 →</span>
            </div>
          </button>
        </div>

        <div class="dash-tray">
          <div class="dash-tray-head">
            <span class="dash-tray-label">擬真雲端控制台</span>
            <span class="dash-count-pill">${conAll.length}</span>
          </div>
          <button type="button" class="dash-nested-card" data-go="console">
            <div class="dash-nested-top">
              <span class="dash-micro-tag">CONSOLE SANDBOX &bull; 9 大服務</span>
              <span class="dash-status-pill is-amber">工單 ${conDone} / ${conAll.length}</span>
            </div>
            <div class="dash-nested-title-row">
              <span class="dash-squircle sq-amber" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              </span>
              <h4>擬真 AWS Management Console</h4>
            </div>
            <p class="dash-nested-desc">9 大核心服務互動面板、Region 切換、跨元件自動路由寫入與 12 道零帳單合規稽核工單。</p>
            <div class="dash-nested-footer">
              <span>完全離線零帳單風險</span>
              <span class="dash-link-cue">開啟控制台 →</span>
            </div>
          </button>
        </div>
      </section>

      <!-- 4. Four Core Study Pillars (Squircle Icons + Tabular Fractions + Hairline Footers) -->
      <section class="grid grid-4 mb-20">
        <button type="button" class="kpi-card dash-kpi-card" data-go="knowledge">
          <div class="dash-kpi-head">
            <span class="dash-squircle sq-emerald" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H9a3 3 0 0 1 3 3v14a2.5 2.5 0 0 0-2.5-2.5H4.5A2.5 2.5 0 0 0 2 20V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H15a3 3 0 0 0-3 3v14a2.5 2.5 0 0 1 2.5-2.5h5A2.5 2.5 0 0 1 22 20V5.5z"/></svg>
            </span>
            <span class="dash-kpi-name">核心單元精熟</span>
            <span class="dash-kpi-wt">25%</span>
          </div>
          <div class="dash-kpi-num-row">
            <span class="kpi-value">${ready.topicsDone}<span class="dash-kpi-denom"> / ${ready.topicsTotal}</span></span>
            <span class="dash-pct-chip">${kPct}%</span>
          </div>
          <div class="progress-track dash-thin-track"><div class="progress-fill green" style="width:${kPct}%"></div></div>
          <div class="dash-kpi-foot">官方考綱與架構陷阱解析 →</div>
        </button>

        <button type="button" class="kpi-card dash-kpi-card" data-go="flashcards">
          <div class="dash-kpi-head">
            <span class="dash-squircle sq-sky" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 2 8 12 13 22 8 12 3"/><polyline points="2 13 12 18 22 13"/><polyline points="2 18 12 23 22 18"/></svg>
            </span>
            <span class="dash-kpi-name">記憶閃卡掌握</span>
            <span class="dash-kpi-wt">10%</span>
          </div>
          <div class="dash-kpi-num-row">
            <span class="kpi-value">${ready.cardsMastered}<span class="dash-kpi-denom"> / ${ready.cardsTotal}</span></span>
            <span class="dash-pct-chip">${cPct}%</span>
          </div>
          <div class="progress-track dash-thin-track"><div class="progress-fill blue" style="width:${cPct}%"></div></div>
          <div class="dash-kpi-foot">高頻服務速記與對照矩陣 →</div>
        </button>

        <button type="button" class="kpi-card dash-kpi-card" data-go="exam">
          <div class="dash-kpi-head">
            <span class="dash-squircle sq-amber" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>
            </span>
            <span class="dash-kpi-name">題庫答對覆蓋</span>
            <span class="dash-kpi-wt">25%</span>
          </div>
          <div class="dash-kpi-num-row">
            <span class="kpi-value">${ready.questionsSolved}<span class="dash-kpi-denom"> / ${ready.questionsTotal}</span></span>
            <span class="dash-pct-chip">${qPct}%</span>
          </div>
          <div class="progress-track dash-thin-track"><div class="progress-fill" style="width:${qPct}%"></div></div>
          <div class="dash-kpi-foot">最高模考分 ${ready.bestScaled !== null ? ready.bestScaled : "—"} &bull; 錯題 ${mistakeCnt} 題</div>
        </button>

        <button type="button" class="kpi-card dash-kpi-card" data-go="labs">
          <div class="dash-kpi-head">
            <span class="dash-squircle sq-violet" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
            </span>
            <span class="dash-kpi-name">實作沙盒＋學中做</span>
            <span class="dash-kpi-wt">40%</span>
          </div>
          <div class="dash-kpi-num-row">
            <span class="kpi-value">${pracDone}<span class="dash-kpi-denom"> / ${pracTotal}</span></span>
            <span class="dash-pct-chip">${pPct}%</span>
          </div>
          <div class="progress-track dash-thin-track"><div class="progress-fill green" style="width:${pPct}%"></div></div>
          <div class="dash-kpi-foot">學中做 ${ready.guidedDone}/${ready.guidedTotal} 關 &bull; 沙盒 ${ready.labDone}/${ready.labTotal} 項</div>
        </button>
      </section>

      <!-- 5. Lower Analytical Trays: Official Domains + Tree-Connected 4-Step Roadmap -->
      <div class="grid grid-2">
        <section class="dash-tray">
          <div class="dash-tray-head">
            <span class="dash-tray-label">${escapeHtml(kn.certCode)} 四大官方領域掌握度</span>
            <span class="dash-status-pill is-sky">及格 720 / 1000</span>
          </div>
          <div class="dash-nested-surface">
            ${kn.domains.map((d, idx) => {
              const dTopics = kn.topics.filter(t => t.domainId === d.id);
              const dDone = dTopics.filter(t => masteredTopics[t.id]).length;
              const dPct = Math.round((dDone / (dTopics.length || 1)) * 100);
              return `
                <div class="dash-domain-item" data-go="knowledge" role="button" tabindex="0">
                  <div class="dash-domain-top">
                    <div class="dash-domain-title">
                      <span class="dash-domain-code">D${idx + 1} · ${d.weight}%</span>
                      <span>${escapeHtml(d.name)}</span>
                    </div>
                    <span class="dash-domain-stat">${dDone}/${dTopics.length} <em>(${dPct}%)</em></span>
                  </div>
                  <div class="progress-track dash-thin-track">
                    <div class="progress-fill ${dPct === 100 ? "green" : ""}" style="width:${dPct}%"></div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>

        <section class="dash-tray">
          <div class="dash-tray-head">
            <span class="dash-tray-label">零基礎「學中做」通關路線</span>
            <span class="dash-count-pill">4 步驟</span>
          </div>
          <div class="dash-nested-surface dash-roadmap-tree">
            <button type="button" class="dash-step-item" data-go="guided">
              <span class="dash-step-idx">01</span>
              <div class="dash-step-body">
                <strong>先闖完「學中做實戰營」（零基礎必走）</strong>
                <span>每關 5 分鐘：生活比喻 → 互動演練 → 1 題驗證（目前 ${ready.guidedDone}/${ready.guidedTotal} 關）。</span>
              </div>
              <span class="dash-step-arrow" aria-hidden="true">→</span>
            </button>

            <button type="button" class="dash-step-item" data-go="labs">
              <span class="dash-step-idx">02</span>
              <div class="dash-step-body">
                <strong>挑戰四大零風險實作沙盒（含 CLI 新手分步引導）</strong>
                <span>親手改 IAM 積木、追 VPC 封包、排架構與分步拼裝 AWS CLI，零帳單壓力。</span>
              </div>
              <span class="dash-step-arrow" aria-hidden="true">→</span>
            </button>

            <button type="button" class="dash-step-item" data-go="knowledge">
              <span class="dash-step-idx">03</span>
              <div class="dash-step-body">
                <strong>查漏補缺：知識準備 ＋ 83 詞白話辭典 ＋ 閃卡對照</strong>
                <span>累積實作手感後再複習考點陷阱與服務比較矩陣，記憶效率提升 3 倍。</span>
              </div>
              <span class="dash-step-arrow" aria-hidden="true">→</span>
            </button>

            <button type="button" class="dash-step-item is-last" data-go="exam">
              <span class="dash-step-idx">04</span>
              <div class="dash-step-body">
                <strong>模擬考練習模式（支援中斷續考）＋ 清空錯題本</strong>
                <span>從每次 5 題不計時起手，系統自動收錄錯題，穩穩刷到 800+ 再上考場。</span>
              </div>
              <span class="dash-step-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      </div>
    `;

    container.querySelector("#btn-dash-resume").addEventListener("click", resumeLastProgress);
    container.querySelectorAll("[data-go]").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.go));
    });
  }

  function setupModal() {
    const modal = document.getElementById("data-modal");
    const openBtn = document.getElementById("btn-data-modal");
    const topSyncBtn = document.getElementById("btn-topbar-sync");
    const sideSyncBtn = document.getElementById("sidebar-sync-pill");
    const closeBtn = document.getElementById("btn-close-modal");
    const statusEl = document.getElementById("custom-q-status");
    const cloudBadge = document.getElementById("cloud-status-badge");
    const cloudSetupBox = document.getElementById("cloud-setup-box");
    const cloudConnectedBox = document.getElementById("cloud-connected-box");
    const cloudConnectedInfo = document.getElementById("cloud-connected-info");
    const cloudMsg = document.getElementById("cloud-msg");
    const chkAutoSync = document.getElementById("chk-cloud-autosync");
    const store = window.AWS_PREP.Store;
    const cloud = window.AWS_PREP.CloudSync;

    function updateModalUI() {
      const st = store.getState();
      const s = (st.customQuestions.SAA || []).length;
      const m = (st.customQuestions.MLA || []).length;
      statusEl.textContent = `目前已匯入自訂題目：SAA-C03 (${s} 題)、MLA-C02 (${m} 題)`;

      if (cloud) {
        const previewEl = document.getElementById("sync-code-preview");
        if (previewEl) {
          try { previewEl.textContent = cloud.generateSyncCode(); } catch (e) {}
        }
        const info = cloud.getStatus();
        if (info.connected) {
          cloudBadge.textContent = info.status === "error" ? "同步異常" : "已連線私人雲端";
          cloudBadge.className = "badge " + (info.status === "error" ? "badge-red" : "badge-green");
          cloudSetupBox.hidden = true;
          cloudConnectedBox.hidden = false;
          cloudConnectedInfo.textContent = `☁️ 已連結私人 Gist（ID: ${info.gistId ? info.gistId.slice(0, 10) + "..." : "待建立"}）${info.lastSyncedAt ? " • 最後同步：" + info.lastSyncedAt : ""}`;
          chkAutoSync.checked = info.autoSync;
        } else {
          cloudBadge.textContent = "僅存本機";
          cloudBadge.className = "badge badge-blue";
          cloudSetupBox.hidden = false;
          cloudConnectedBox.hidden = true;
        }
      }
    }

    function openModal() {
      cloudMsg.textContent = "";
      updateModalUI();
      modal.hidden = false;
    }

    openBtn.addEventListener("click", openModal);
    if (topSyncBtn) topSyncBtn.addEventListener("click", openModal);
    if (sideSyncBtn) sideSyncBtn.addEventListener("click", openModal);

    closeBtn.addEventListener("click", () => {
      modal.hidden = true;
    });

    modal.addEventListener("click", e => {
      if (e.target === modal) modal.hidden = true;
    });

    // Cloud Sync Handlers
    document.getElementById("btn-cloud-connect").addEventListener("click", async () => {
      const tokenEl = document.getElementById("input-gh-token");
      const tokenVal = tokenEl.value.trim();
      cloudMsg.style.color = "var(--cyan)";
      cloudMsg.textContent = "🔄 正在驗證 Token 並尋找你的私人 Gist 存檔...";
      try {
        const res = await cloud.connectAndSync(tokenVal);
        tokenEl.value = "";
        cloudMsg.style.color = "var(--green)";
        if (res.action === "pulled") {
          cloudMsg.textContent = "✅ 已偵測到你在其他裝置的雲端存檔，並自動同步最新進度回來！";
          applyTheme(store.getState().theme);
          renderCurrentView();
        } else if (res.action === "created") {
          cloudMsg.textContent = "✅ 已在你的 GitHub 建立專屬私人 Gist 並完成首次備份！在手機貼上同一組 Token 就能互通。";
        } else {
          cloudMsg.textContent = "✅ 已連線並將本機較新進度同步上雲端！";
        }
        updateModalUI();
        refreshSyncBadge();
        toast("☁️ 多裝置雲端同步設定完成！");
      } catch (err) {
        cloudMsg.style.color = "var(--red)";
        cloudMsg.textContent = "❌ " + err.message;
        refreshSyncBadge();
      }
    });

    chkAutoSync.addEventListener("change", () => {
      cloud.setAutoSync(chkAutoSync.checked);
      toast(chkAutoSync.checked ? "已開啟背景自動同步" : "已改為手動同步模式");
    });

    document.getElementById("btn-cloud-pull").addEventListener("click", async () => {
      cloudMsg.style.color = "var(--cyan)";
      cloudMsg.textContent = "🔄 正在從雲端拉取最新進度...";
      try {
        const res = await cloud.pullNow(true);
        if (res.updated) {
          applyTheme(store.getState().theme);
          renderCurrentView();
          cloudMsg.style.color = "var(--green)";
          cloudMsg.textContent = "✅ 已成功從雲端載入最新進度！";
          toast("☁️ 已拉取雲端最新進度！");
        } else {
          cloudMsg.style.color = "var(--text-secondary)";
          cloudMsg.textContent = "ℹ️ 雲端目前尚無存檔。";
        }
        updateModalUI();
      } catch (err) {
        cloudMsg.style.color = "var(--red)";
        cloudMsg.textContent = "❌ " + err.message;
      }
    });

    document.getElementById("btn-cloud-push").addEventListener("click", async () => {
      cloudMsg.style.color = "var(--cyan)";
      cloudMsg.textContent = "🔄 正在上傳本機進度至私人雲端...";
      try {
        await cloud.pushNow();
        cloudMsg.style.color = "var(--green)";
        cloudMsg.textContent = "✅ 本機進度已強制同步上雲端！";
        updateModalUI();
        toast("☁️ 進度已上傳雲端！");
      } catch (err) {
        cloudMsg.style.color = "var(--red)";
        cloudMsg.textContent = "❌ " + err.message;
      }
    });

    document.getElementById("btn-cloud-disconnect").addEventListener("click", () => {
      if (confirm("確定要解除這台裝置的雲端同步連線嗎？（雲端 Gist 存檔不會被刪除，隨時可重新連結）")) {
        cloud.disconnect();
        cloudMsg.style.color = "var(--text-secondary)";
        cloudMsg.textContent = "已解除本機雲端連線，目前改回僅存於本機瀏覽器。";
        updateModalUI();
        refreshSyncBadge();
      }
    });

    // Ultra-Short Sync Code & 1-Tap Sync Link Handlers
    const copyLinkBtn = document.getElementById("btn-copy-synclink");
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", async () => {
        try {
          const link = cloud.generateSyncLink();
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(link);
            toast("🔗 已複製「點開即同步」連結！傳到 LINE 給自己，手機一點開就自動同步！");
          } else {
            document.getElementById("input-synccode").value = link;
            document.getElementById("input-synccode").select();
            toast("已將同步連結顯示於下方欄位，請按 Ctrl+C 複製！");
          }
        } catch (err) {
          toast("❌ 產生同步連結失敗：" + err.message);
        }
      });
    }

    document.getElementById("btn-copy-synccode").addEventListener("click", async () => {
      try {
        const code = cloud.generateSyncCode();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
          toast(`📋 已複製超短同步碼 (${code.length} 字)！`);
        } else {
          document.getElementById("input-synccode").value = code;
          document.getElementById("input-synccode").select();
          toast("已將短碼顯示於下方欄位，請按 Ctrl+C 複製！");
        }
      } catch (err) {
        toast("❌ 產生同步碼失敗：" + err.message);
      }
    });

    document.getElementById("btn-apply-synccode").addEventListener("click", () => {
      const inp = document.getElementById("input-synccode");
      try {
        cloud.applySyncCode(inp.value);
        inp.value = "";
        applyTheme(store.getState().theme);
        renderCurrentView();
        updateModalUI();
        toast("✅ 已透過同步碼成功還原另一台裝置的進度！");
      } catch (err) {
        toast("❌ " + err.message);
      }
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
          updateModalUI();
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
          updateModalUI();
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
        switchWorkspaceTrack(btn.dataset.track);
      });
    });

    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.view));
    });

    document.getElementById("btn-global-resume").addEventListener("click", resumeLastProgress);

    document.getElementById("btn-theme-toggle").addEventListener("click", toggleDayNightTheme);
    const topSkyBtn = document.getElementById("btn-topbar-sky-toggle");
    if (topSkyBtn) topSkyBtn.addEventListener("click", toggleDayNightTheme);

    const crumbWsBtn = document.getElementById("active-cert-badge");
    if (crumbWsBtn) {
      crumbWsBtn.addEventListener("click", () => {
        const nextTrack = store.getState().activeTrack === "SAA" ? "MLA" : "SAA";
        switchWorkspaceTrack(nextTrack);
      });
    }

    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      const sb = document.getElementById("sidebar");
      const bd = document.getElementById("sidebar-backdrop");
      const opening = !sb.classList.contains("open");
      sb.classList.toggle("open", opening);
      if (bd) bd.classList.toggle("visible", opening);
      if (opening) {
        invalidateNavCache();
        requestAnimationFrame(() => updateMenuIndicators(true));
      }
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        document.getElementById("sidebar")?.classList.remove("open");
        document.getElementById("sidebar-backdrop")?.classList.remove("visible");
        const dm = document.getElementById("data-modal");
        const gm = document.getElementById("glossary-modal");
        if (dm && !dm.hidden) dm.hidden = true;
        if (gm && !gm.hidden) gm.hidden = true;
      }
    });

    setupDynamicMenu();
    setupModal();
    setupGlossaryModal();

    // Auto-import progress if opened via a 1-tap #sync=AWS2-... link!
    if (window.location.hash && window.location.hash.toLowerCase().startsWith("#sync=") && window.AWS_PREP.CloudSync) {
      try {
        window.AWS_PREP.CloudSync.applySyncCode(window.location.hash);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
        const pct = store.computeReadiness().percent;
        toast(`🔗 已自動從同步連結載入你的跨裝置進度（目前完成度 ${pct}%）！`);
      } catch (err) {
        toast("❌ 同步連結無效：" + err.message);
      }
    }

    renderCurrentView();
    requestAnimationFrame(() => updateMenuIndicators(true));

    // Auto-pull latest cloud progress on page startup if connected
    if (window.AWS_PREP.CloudSync && window.AWS_PREP.CloudSync.getStatus().connected) {
      window.AWS_PREP.CloudSync.pullNow(false).then(res => {
        if (res && res.updated) {
          applyTheme(store.getState().theme);
          renderCurrentView();
          toast("☁️ 已自動從雲端同步最新跨裝置進度！");
        }
      }).catch(err => console.warn("Startup cloud pull skipped:", err.message));
    }
  }

  function setupGlossaryModal() {
    const modal = document.getElementById("glossary-modal");
    const openBtn = document.getElementById("btn-topbar-glossary");
    const closeBtn = document.getElementById("btn-close-glossary");
    const searchInp = document.getElementById("input-glossary-search");
    const trackSel = document.getElementById("select-glossary-track");
    const listEl = document.getElementById("glossary-modal-list");
    const countEl = document.getElementById("glossary-count-note");
    if (!modal || !openBtn || !listEl) return;

    const renderList = () => {
      const glossary = (window.AWS_PREP.GUIDED && window.AWS_PREP.GUIDED.glossary) || [];
      const q = (searchInp.value || "").trim().toLowerCase();
      const tr = trackSel.value || "ALL";
      const filtered = glossary.filter(item => {
        if (tr !== "ALL" && item.track !== tr) return false;
        if (!q) return true;
        const aliases = Array.isArray(item.aliases) ? item.aliases.join(" ") : "";
        return (item.term + " " + aliases + " " + item.plain).toLowerCase().includes(q);
      });
      countEl.textContent = `顯示 ${filtered.length} / ${glossary.length} 個專有名詞白話解釋`;
      if (!filtered.length) {
        listEl.innerHTML = `<div class="muted" style="padding:18px; text-align:center;">找不到符合「${escapeHtml(searchInp.value)}」的名詞，試試縮短英文關鍵字（例如 S3、Glue、FSDP、CDC）。</div>`;
        return;
      }
      listEl.innerHTML = filtered.map(item => `
        <div class="glossary-mini-item">
          <div class="card-header" style="margin-bottom:4px;">
            <span class="glossary-mini-term">${escapeHtml(item.term)}</span>
            <span class="badge ${item.track === "SAA" ? "badge-blue" : "badge-purple"}">${item.track}</span>
          </div>
          <div class="small muted">${escapeHtml(item.plain).replace(/`([^`]+)`/g, "<code>$1</code>")}</div>
        </div>
      `).join("");
    };

    openBtn.addEventListener("click", () => {
      modal.hidden = false;
      renderList();
      setTimeout(() => searchInp.focus(), 40);
    });
    closeBtn.addEventListener("click", () => {
      modal.hidden = true;
    });
    modal.addEventListener("click", e => {
      if (e.target === modal) modal.hidden = true;
    });
    searchInp.addEventListener("input", renderList);
    trackSel.addEventListener("change", renderList);
  }

  document.addEventListener("DOMContentLoaded", init);

  return { navigate, getCurrentView: () => currentView, refreshTopbar, refreshSyncBadge, toast, resumeLastProgress, switchWorkspaceTrack };
})();
