window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.Store = (function () {
  const STORAGE_KEY = "aws_cert_studio_state_v1";

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function nowLabel() {
    const d = new Date();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${mm}/${dd} ${hh}:${mi}`;
  }

  function defaultState() {
    return {
      activeTrack: "SAA", // SAA | MLA
      theme: "dark",      // dark | light
      streak: 1,
      lastStudyDate: todayStr(),
      updatedAt: 0,
      masteredTopics: {},     // { topicId: true }
      completedGuided: {},    // { lessonId: true }
      flashcardLevels: {},    // { cardId: 1 | 2 | 3 } (1=忘記, 2=模糊, 3=精熟)
      answeredCorrectly: {},  // { questionId: true }
      mistakes: {},           // { questionId: count }
      bookmarks: {},          // { questionId: true }
      completedLabs: {},      // { labId: true }
      completedConsole: {},   // { consoleMissionId: true }
      rollStats: {
        solved: 0,
        byTab: { iam: 0, vpc: 0, arch: 0, cli: 0 }
      },
      examHistory: [],        // [{ id, track, mode, date, correct, total, scaledScore, passed, domainStats }]
      customQuestions: {
        SAA: [],
        MLA: []
      },
      // Persistent resume & checkpoint tracking per certification track
      lastActivity: {
        SAA: null,
        MLA: null
      },
      inProgressExam: {
        SAA: null,
        MLA: null
      },
      checkpoints: {
        guided: {
          SAA: { subTab: "missions", lessonId: null },
          MLA: { subTab: "missions", lessonId: null }
        },
        knowledge: {
          SAA: { domain: "ALL", topicId: null },
          MLA: { domain: "ALL", topicId: null }
        },
        flashcards: {
          SAA: { subTab: "cards", domain: "ALL", index: 0 },
          MLA: { subTab: "cards", domain: "ALL", index: 0 }
        },
        labs: {
          SAA: { subTab: "iam", selectedId: null },
          MLA: { subTab: "iam", selectedId: null }
        }
      },
      labDrafts: {
        iam: {},
        vpc: {},
        arch: {}
      }
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const merged = Object.assign(base, parsed);
      merged.customQuestions = Object.assign({ SAA: [], MLA: [] }, parsed.customQuestions || {});
      merged.lastActivity = Object.assign({ SAA: null, MLA: null }, parsed.lastActivity || {});
      merged.inProgressExam = Object.assign({ SAA: null, MLA: null }, parsed.inProgressExam || {});
      merged.answeredCorrectly = Object.assign({}, parsed.answeredCorrectly || {});
      merged.completedGuided = Object.assign({}, parsed.completedGuided || {});
      merged.completedConsole = Object.assign({}, parsed.completedConsole || {});
      merged.rollStats = {
        solved: Number((parsed.rollStats && parsed.rollStats.solved) || 0),
        byTab: Object.assign({ iam: 0, vpc: 0, arch: 0, cli: 0 }, (parsed.rollStats && parsed.rollStats.byTab) || {})
      };
      merged.labDrafts = Object.assign({ iam: {}, vpc: {}, arch: {} }, parsed.labDrafts || {});
      merged.checkpoints = {
        guided: Object.assign(base.checkpoints.guided, (parsed.checkpoints && parsed.checkpoints.guided) || {}),
        knowledge: Object.assign(base.checkpoints.knowledge, (parsed.checkpoints && parsed.checkpoints.knowledge) || {}),
        flashcards: Object.assign(base.checkpoints.flashcards, (parsed.checkpoints && parsed.checkpoints.flashcards) || {}),
        labs: Object.assign(base.checkpoints.labs, (parsed.checkpoints && parsed.checkpoints.labs) || {})
      };
      updateStreak(merged);
      return merged;
    } catch (e) {
      return defaultState();
    }
  }

  function updateStreak(st) {
    const today = todayStr();
    if (!st.lastStudyDate) {
      st.lastStudyDate = today;
      st.streak = 1;
      return;
    }
    if (st.lastStudyDate === today) return;
    const prev = new Date(st.lastStudyDate + "T00:00:00");
    const curr = new Date(today + "T00:00:00");
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      st.streak = (st.streak || 1) + 1;
    } else if (diffDays > 1) {
      st.streak = 1;
    }
    st.lastStudyDate = today;
  }

  function save(opts) {
    try {
      updateStreak(state);
      if (!opts || !opts.preserveTimestamp) {
        state.updatedAt = Date.now();
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if ((!opts || !opts.skipCloudPush) && window.AWS_PREP.CloudSync) {
        window.AWS_PREP.CloudSync.scheduleAutoPush();
      }
    } catch (e) {
      console.warn("Unable to save localStorage state:", e);
    }
  }

  function getState() {
    return state;
  }

  function setTrack(track) {
    state.activeTrack = track === "MLA" ? "MLA" : "SAA";
    save();
  }

  function toggleTheme() {
    state.theme = state.theme === "dark" ? "light" : "dark";
    save();
    return state.theme;
  }

  function getKnowledge(track) {
    const t = track || state.activeTrack;
    return t === "MLA" ? window.AWS_PREP.KNOWLEDGE_MLA : window.AWS_PREP.KNOWLEDGE_SAA;
  }

  function getQuestions(track) {
    const t = track || state.activeTrack;
    const base = t === "MLA" ? window.AWS_PREP.QUESTIONS_MLA : window.AWS_PREP.QUESTIONS_SAA;
    const custom = (state.customQuestions && state.customQuestions[t]) || [];
    return [...base, ...custom];
  }

  function setLastActivity(view, label, meta, track) {
    const t = track || state.activeTrack;
    state.lastActivity[t] = {
      view,
      label,
      meta: meta || {},
      timestamp: nowLabel()
    };
    save();
  }

  function getLastActivity(track) {
    const t = track || state.activeTrack;
    return state.lastActivity[t] || null;
  }

  function saveInProgressExam(track, examSnapshot) {
    const t = track || state.activeTrack;
    state.inProgressExam[t] = examSnapshot;
    save();
  }

  function getInProgressExam(track) {
    const t = track || state.activeTrack;
    return state.inProgressExam[t] || null;
  }

  function clearInProgressExam(track) {
    const t = track || state.activeTrack;
    state.inProgressExam[t] = null;
    save();
  }

  function saveCheckpoint(section, data, track) {
    const t = track || state.activeTrack;
    if (!state.checkpoints[section]) state.checkpoints[section] = {};
    state.checkpoints[section][t] = Object.assign({}, state.checkpoints[section][t] || {}, data);
    save();
  }

  function getCheckpoint(section, track) {
    const t = track || state.activeTrack;
    return (state.checkpoints[section] && state.checkpoints[section][t]) || {};
  }

  function saveLabDraft(kind, labId, value) {
    if (!state.labDrafts[kind]) state.labDrafts[kind] = {};
    state.labDrafts[kind][labId] = value;
    save();
  }

  function getLabDraft(kind, labId) {
    return state.labDrafts[kind] ? state.labDrafts[kind][labId] : undefined;
  }

  function clearLabDraft(kind, labId) {
    if (state.labDrafts[kind]) {
      delete state.labDrafts[kind][labId];
      save();
    }
  }

  function toggleTopicMastered(topicId) {
    if (state.masteredTopics[topicId]) delete state.masteredTopics[topicId];
    else state.masteredTopics[topicId] = true;
    save();
  }

  function setFlashcardLevel(cardId, level) {
    state.flashcardLevels[cardId] = level;
    save();
  }

  function recordCorrectQuestion(qId) {
    state.answeredCorrectly[qId] = true;
    save();
  }

  function recordMistake(qId) {
    state.mistakes[qId] = (state.mistakes[qId] || 0) + 1;
    save();
  }

  function clearMistake(qId) {
    delete state.mistakes[qId];
    save();
  }

  function toggleBookmark(qId) {
    if (state.bookmarks[qId]) delete state.bookmarks[qId];
    else state.bookmarks[qId] = true;
    save();
  }

  function markLabComplete(labId) {
    state.completedLabs[labId] = true;
    save();
  }

  function markConsoleComplete(missionId) {
    if (!state.completedConsole) state.completedConsole = {};
    state.completedConsole[missionId] = true;
    save();
  }

  function recordRollComplete(subTab) {
    if (!state.rollStats) {
      state.rollStats = { solved: 0, byTab: { iam: 0, vpc: 0, arch: 0, cli: 0 } };
    }
    state.rollStats.solved = (state.rollStats.solved || 0) + 1;
    if (subTab && state.rollStats.byTab[subTab] !== undefined) {
      state.rollStats.byTab[subTab] += 1;
    }
    save();
    return state.rollStats;
  }

  function markGuidedComplete(lessonId) {
    state.completedGuided[lessonId] = true;
    save();
  }

  function addExamHistory(record) {
    state.examHistory.unshift(record);
    if (state.examHistory.length > 30) state.examHistory = state.examHistory.slice(0, 30);
    save();
  }

  function importCustomQuestions(track, list) {
    const t = track === "MLA" ? "MLA" : "SAA";
    if (!Array.isArray(list)) throw new Error("題庫格式必須為 JSON 陣列");
    const valid = [];
    list.forEach((q, idx) => {
      if (!q || !q.stem || !Array.isArray(q.options) || !Array.isArray(q.answers)) return;
      valid.push({
        id: q.id || `${t}-CUSTOM-${Date.now()}-${idx}`,
        domainId: q.domainId || (t === "MLA" ? "mla-d1" : "saa-d1"),
        difficulty: q.difficulty || "中",
        multiSelect: Boolean(q.multiSelect || q.answers.length > 1),
        stem: String(q.stem),
        options: q.options.map(String),
        answers: q.answers.map(Number),
        keywords: Array.isArray(q.keywords) ? q.keywords : [],
        summary: q.summary || "自訂匯入題目",
        rationales: Array.isArray(q.rationales) ? q.rationales : q.options.map(() => "")
      });
    });
    if (valid.length === 0) throw new Error("找不到合法題目，請確認符合範本欄位（stem, options, answers）。");
    state.customQuestions[t] = (state.customQuestions[t] || []).concat(valid);
    save();
    return valid.length;
  }

  function exportJson() {
    return JSON.stringify(state, null, 2);
  }

  function importJson(jsonText, opts) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object") throw new Error("無效的備份檔案");
    const base = defaultState();
    state = Object.assign(base, parsed);
    state.customQuestions = Object.assign({ SAA: [], MLA: [] }, parsed.customQuestions || {});
    state.lastActivity = Object.assign({ SAA: null, MLA: null }, parsed.lastActivity || {});
    state.inProgressExam = Object.assign({ SAA: null, MLA: null }, parsed.inProgressExam || {});
    state.answeredCorrectly = Object.assign({}, parsed.answeredCorrectly || {});
    state.completedGuided = Object.assign({}, parsed.completedGuided || {});
    state.completedConsole = Object.assign({}, parsed.completedConsole || {});
    state.rollStats = {
      solved: Number((parsed.rollStats && parsed.rollStats.solved) || 0),
      byTab: Object.assign({ iam: 0, vpc: 0, arch: 0, cli: 0 }, (parsed.rollStats && parsed.rollStats.byTab) || {})
    };
    state.labDrafts = Object.assign({ iam: {}, vpc: {}, arch: {} }, parsed.labDrafts || {});
    state.checkpoints = {
      guided: Object.assign(base.checkpoints.guided, (parsed.checkpoints && parsed.checkpoints.guided) || {}),
      knowledge: Object.assign(base.checkpoints.knowledge, (parsed.checkpoints && parsed.checkpoints.knowledge) || {}),
      flashcards: Object.assign(base.checkpoints.flashcards, (parsed.checkpoints && parsed.checkpoints.flashcards) || {}),
      labs: Object.assign(base.checkpoints.labs, (parsed.checkpoints && parsed.checkpoints.labs) || {})
    };
    save({
      skipCloudPush: Boolean(opts && opts.skipCloudPush),
      preserveTimestamp: Boolean(opts && opts.skipCloudPush && parsed.updatedAt)
    });
  }

  function resetProgress() {
    const keepCustom = state.customQuestions;
    const keepTheme = state.theme;
    const keepTrack = state.activeTrack;
    state = defaultState();
    state.customQuestions = keepCustom;
    state.theme = keepTheme;
    state.activeTrack = keepTrack;
    save();
  }

  function getMistakeCountForTrack(track) {
    const qs = getQuestions(track);
    return qs.filter(q => state.mistakes[q.id]).length;
  }

  function computeReadiness(track) {
    const t = track || state.activeTrack;
    const kn = getKnowledge(t);

    const guidedList = (window.AWS_PREP.GUIDED && window.AWS_PREP.GUIDED[t]) || [];
    const guidedTotal = guidedList.length || 1;
    const guidedDone = guidedList.filter(l => (state.completedGuided || {})[l.id]).length;
    const guidedScore = (guidedDone / guidedTotal) * 20;

    const topicsTotal = kn.topics.length || 1;
    const topicsDone = kn.topics.filter(x => state.masteredTopics[x.id]).length;
    const topicScore = (topicsDone / topicsTotal) * 25;

    const cardsTotal = kn.flashcards.length || 1;
    const cardsMastered = kn.flashcards.filter(c => state.flashcardLevels[c.id] === 3).length;
    const cardScore = (cardsMastered / cardsTotal) * 10;

    const labsData = window.AWS_PREP.LABS;
    const allTrackLabs = [
      ...labsData.iamLabs,
      ...labsData.vpcLabs,
      ...labsData.archLabs,
      ...labsData.cliLabs
    ].filter(l => l.track === t);
    const labTotal = allTrackLabs.length || 1;
    const labDone = allTrackLabs.filter(l => state.completedLabs[l.id]).length;
    const labScore = (labDone / labTotal) * 20;

    const qs = getQuestions(t);
    const questionsTotal = qs.length || 1;
    const questionsSolved = qs.filter(q => state.answeredCorrectly[q.id]).length;
    const questionCoverageScore = (questionsSolved / questionsTotal) * 25;

    const exams = state.examHistory.filter(e => e.track === t);

    return {
      percent: Math.min(100, Math.round(guidedScore + topicScore + cardScore + labScore + questionCoverageScore)),
      guidedDone,
      guidedTotal,
      topicsDone,
      topicsTotal,
      cardsMastered,
      cardsTotal,
      labDone,
      labTotal,
      questionsSolved,
      questionsTotal,
      examCount: exams.length,
      bestScaled: exams.length ? Math.max(...exams.map(e => e.scaledScore)) : null
    };
  }

  return {
    getState,
    setTrack,
    toggleTheme,
    getKnowledge,
    getQuestions,
    setLastActivity,
    getLastActivity,
    saveInProgressExam,
    getInProgressExam,
    clearInProgressExam,
    saveCheckpoint,
    getCheckpoint,
    saveLabDraft,
    getLabDraft,
    clearLabDraft,
    toggleTopicMastered,
    setFlashcardLevel,
    recordCorrectQuestion,
    recordMistake,
    clearMistake,
    toggleBookmark,
    markLabComplete,
    markConsoleComplete,
    recordRollComplete,
    markGuidedComplete,
    addExamHistory,
    importCustomQuestions,
    exportJson,
    importJson,
    resetProgress,
    getMistakeCountForTrack,
    computeReadiness
  };
})();
