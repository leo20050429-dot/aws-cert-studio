window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.SysSimView = (function () {
  const PROGRESS_KEY = "aws_cert_studio_sys_sim_v1";

  let mode = "mission"; // "mission" | "free"
  let missionFilter = "ALL"; // "ALL" | "SAA" | "MLA"
  let activeMissionId = "sys-saa-1";
  let activeTemplateId = "three-tier";
  let selectedNode = "edge"; // edge | network | gateway | compute | queue | cache | database | storage | ai
  let inspectorTab = "config"; // config | metrics | sla

  let config = null;
  let chaos = { az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false };
  let isRunning = true;

  // Dynamic runtime state
  let rt = {
    tickCount: 0,
    liveEc2: 2,
    liveSmGpu: 1,
    sqsDepth: 0,
    failoverActive: false,
    lastMetrics: null,
    history: [], // [{ avail, p95, load, rps }]
    logs: [],
    lastTrace: null,
    validation: null // { active, ticksPassed, ticksRequired, failedReason }
  };

  let hostEl = null;
  let tickTimer = null;
  let rafId = null;
  let particles = [];
  let lastRafTs = 0;
  let lastParticleDrawTs = 0;
  let svgCache = null;
  let lastHudHtml = "";

  const PARTICLE_POOL_SIZE = 18;
  const PARTICLE_FRAME_MS = 33; // ~30fps smooth flow, halves DOM/compositor work

  const SIM_VB_W = 980;
  const SIM_VB_H = 486;

  // Exact geometry of the 9 static topology SVG paths (pure math evaluation = zero SVG layout queries)
  const SIM_PATHS = {
    "path-user-edge":  { type: "L", x0: 112, y0: 148, x1: 112, y1: 198 },
    "path-edge-net":   { type: "C", x0: 210, y0: 236, x1: 228, y1: 236, x2: 236, y2: 134, x3: 264, y3: 134 },
    "path-net-comp":   { type: "L", x0: 468, y0: 134, x1: 496, y1: 134 },
    "path-comp-sqs":   { type: "L", x0: 598, y0: 172, x1: 598, y1: 296 },
    "path-comp-gw":    { type: "C", x0: 496, y0: 154, x1: 476, y1: 206, x2: 480, y2: 328, x3: 468, y3: 328 },
    "path-comp-cache": { type: "C", x0: 700, y0: 116, x1: 718, y1: 116, x2: 720, y2: 114, x3: 738, y3: 114 },
    "path-comp-db":    { type: "C", x0: 700, y0: 140, x1: 718, y1: 164, x2: 720, y2: 208, x3: 738, y3: 208 },
    "path-gw-s3":      { type: "C", x0: 468, y0: 354, x1: 556, y1: 414, x2: 656, y2: 312, x3: 738, y3: 302 },
    "path-comp-ai":    { type: "C", x0: 700, y0: 158, x1: 716, y1: 266, x2: 720, y2: 396, x3: 738, y3: 396 }
  };

  // Exact node box rects in viewBox 980x486 coordinates for canvas alert ring overlay
  const SIM_NODE_RECTS = {
    edge:     [14,  198, 196, 76],
    network:  [264, 96,  204, 76],
    compute:  [496, 96,  204, 76],
    gateway:  [264, 296, 204, 76],
    queue:    [496, 296, 204, 76],
    cache:    [738, 76,  204, 76],
    database: [738, 170, 204, 76],
    storage:  [738, 264, 204, 76],
    ai:       [738, 358, 204, 76]
  };

  function evalPathPoint(pathId, t) {
    const p = SIM_PATHS[pathId];
    if (!p) return null;
    if (p.type === "L") {
      return { x: p.x0 + (p.x1 - p.x0) * t, y: p.y0 + (p.y1 - p.y0) * t };
    }
    const u = 1 - t;
    const uu = u * u;
    const tt = t * t;
    const uuu = uu * u;
    const ttt = tt * t;
    return {
      x: uuu * p.x0 + 3 * uu * t * p.x1 + 3 * u * tt * p.x2 + ttt * p.x3,
      y: uuu * p.y0 + 3 * uu * t * p.y1 + 3 * u * tt * p.y2 + ttt * p.y3
    };
  }

  function dataApi() {
    return window.AWS_PREP.SYS_SIM_DATA;
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Independent localStorage progress (never mutates main aws_cert_studio_v1 progress!)
  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return { passedMissions: {} };
      const p = JSON.parse(raw);
      return { passedMissions: (p && p.passedMissions) || {} };
    } catch (_) {
      return { passedMissions: {} };
    }
  }

  function saveMissionPassed(missionId, metrics) {
    try {
      const p = loadProgress();
      p.passedMissions[missionId] = {
        passedAt: new Date().toLocaleString("zh-TW", { hour12: false }),
        availability: metrics.availability,
        p95: metrics.p95Latency,
        cost: metrics.monthlyCost
      };
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
    } catch (_) {
      // ignore storage errors
    }
  }

  function pushLog(level, service, msg) {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    rt.logs.unshift({ ts, level, service, msg });
    if (rt.logs.length > 18) rt.logs.length = 18;
  }

  function initConfigFromState() {
    const api = dataApi();
    if (mode === "mission") {
      const m = api.MISSIONS.find(x => x.id === activeMissionId) || api.MISSIONS[0];
      activeMissionId = m.id;
      config = api.clone(m.initialConfig);
      chaos = Object.assign({ az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false }, m.autoChaos || {});
    } else {
      const t = api.TEMPLATES.find(x => x.id === activeTemplateId) || api.TEMPLATES[0];
      activeTemplateId = t.id;
      config = api.clone(t.config);
      chaos = { az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false };
    }
    resetRuntime();
  }

  function resetRuntime() {
    rt.tickCount = 0;
    rt.liveEc2 = Math.max(1, config.ec2Instances || 1);
    rt.liveSmGpu = Math.max(1, config.sagemakerInstances || 1);
    rt.sqsDepth = 0;
    rt.failoverActive = false;
    rt.history = [];
    rt.logs = [];
    rt.lastTrace = null;
    rt.validation = null;
    particles = [];
    pushLog("INFO", "System", mode === "mission" ? "已載入企業救火架構，即時監控引擎啟動。" : "已載入標準架構範本，可隨時切換元件與注入故障。");
    rt.lastMetrics = computeMetrics(false);
    for (let i = 0; i < 8; i++) {
      rt.history.push({
        avail: rt.lastMetrics.availability,
        p95: rt.lastMetrics.p95Latency,
        load: rt.lastMetrics.computeLoadPct,
        rps: rt.lastMetrics.effectiveRps
      });
    }
  }

  // =========================================================
  // Core Real-Time AWS Physics, Cost, IAM & Network Engine
  // =========================================================
  function computeMonthlyCost(cfg, effectiveRps) {
    const items = [];
    let total = 0;
    const add = (item, cost, note) => {
      if (cost <= 0 && !note) return;
      total += cost;
      items.push({ item, cost: Math.round(cost), note: note || "" });
    };

    add("Route 53 託管區域", 1, "DNS 路由");
    if (cfg.cloudfrontEnabled) add("Amazon CloudFront", 18, `快取卸載 ${cfg.cloudfrontCachePct}%`);
    if (cfg.wafEnabled) add("AWS WAF 防火牆", 15, "託管規則集");
    add("Application Load Balancer", cfg.albMultiAz ? 24 : 18, cfg.albMultiAz ? "跨雙 AZ" : "單 AZ");

    if (cfg.natGatewayEnabled) {
      const s3GbCost = cfg.workloadType === "s3-heavy" && !cfg.s3GatewayEndpoint
        ? Math.round(effectiveRps * 0.088)
        : Math.round(effectiveRps * 0.012);
      add("NAT Gateway (含流量處理費)", 34 + s3GbCost, s3GbCost > 80 ? "⚠️ 大量 S3 流量走 NAT 極昂貴！" : "每小時 + GB 處理費");
    }
    if (cfg.s3GatewayEndpoint) {
      add("S3 Gateway VPC Endpoint", 0, "完全免費 ($0) 走 AWS 私網");
    }
    if (cfg.privateLinkEnabled) {
      add("VPC PrivateLink (Bedrock/KMS)", 22, "Interface Endpoint 私網隔離");
    }

    if (cfg.computeMode === "ec2") {
      const instCnt = Math.max(1, rt.liveEc2 || cfg.ec2Instances);
      add(`Amazon EC2 (${instCnt} 台運行中)`, instCnt * 38, cfg.asgEnabled ? `ASG ${cfg.asgMin}–${cfg.asgMax} 台` : "固定台數");
    } else {
      const lCost = Math.max(8, Math.round(effectiveRps * 0.018));
      add("AWS Lambda (按請求計費)", lCost, `併發上限 ${cfg.lambdaConcurrency}`);
    }

    if (cfg.sqsEnabled) add("Amazon SQS 緩衝佇列", 4, "削峰解耦");
    if (cfg.elasticacheEnabled) add("ElastiCache Redis", 36, "快取卸載 55% 讀取");

    if (cfg.rdsEnabled) {
      const baseRds = cfg.rdsMultiAz ? 130 : 65;
      add(`Amazon RDS (${cfg.rdsMultiAz ? "Multi-AZ" : "單 AZ"})`, baseRds, cfg.rdsMultiAz ? "自動 Standby Failover" : "單點風險");
      if (cfg.rdsReadReplicas > 0) {
        add(`RDS Read Replica × ${cfg.rdsReadReplicas}`, cfg.rdsReadReplicas * 55, "讀取分流");
      }
    }
    if (cfg.dynamodbEnabled) {
      add("Amazon DynamoDB", cfg.dynamodbMode === "on-demand" ? 28 : 14, cfg.dynamodbMode === "on-demand" ? "On-Demand 自動擴展" : "低配額 Provisioned");
    }
    if (cfg.s3Enabled) add("Amazon S3 + KMS", 8, "11 個 9 耐用度");

    if (cfg.sagemakerEnabled) {
      const gpuCnt = Math.max(1, rt.liveSmGpu || cfg.sagemakerInstances);
      add(`SageMaker GPU Endpoint (${gpuCnt} 台)`, gpuCnt * 240, cfg.sagemakerAutoScale ? `自動擴展上限 ${cfg.sagemakerMaxInstances}` : "固定 GPU");
    }
    if (cfg.bedrockEnabled) {
      add("Amazon Bedrock API", 42, "Serverless 基礎模型");
      if (cfg.bedrockGuardrails) add("Bedrock Guardrails", 14, "PII / Prompt Injection 攔截");
    }

    return { total: Math.round(total), items };
  }

  function computeMetrics(doDynamicStep) {
    const cfg = config;
    const baseRps = cfg.rps;
    const effectiveRps = Math.round(baseRps * (chaos.trafficSpike ? 2.4 : 1.0));
    const attackRps = chaos.ddosAttack ? Math.round(baseRps * 0.75) : 0;

    // 1. Security & Compliance Audit
    const secViolations = [];
    if (cfg.rdsEnabled && cfg.rdsPublicSubnet) {
      secViolations.push("RDS 暴露於 Public Subnet（高危：應移入 Private Subnet）");
    }
    if (!cfg.sgStrictChain) {
      secViolations.push("Security Group 來源過寬（0.0.0.0/0 開放，應啟用三層最小化鏈）");
    }
    if (!cfg.enforceHttpsOnly) {
      secViolations.push("未強制 HTTPS 傳輸（缺少 aws:SecureTransport 加密規範）");
    }
    if (chaos.ddosAttack && !cfg.wafEnabled) {
      secViolations.push("正在遭受 DDoS / SQLi 攻擊且未啟用 AWS WAF 攔截");
    }
    if (cfg.workloadType === "genai-rag" && cfg.bedrockEnabled && !cfg.privateLinkEnabled) {
      secViolations.push("Bedrock / KMS 呼叫走公網 NAT，違反企業私網 PrivateLink 規範");
    }
    if (cfg.workloadType === "genai-rag" && cfg.bedrockEnabled && !cfg.bedrockGuardrails) {
      secViolations.push("未啟用 Bedrock Guardrails，偵測到敏感 PII / Prompt Injection 外洩風險");
    }

    // 2. Edge & Cache offload
    const wafBlockedRps = cfg.wafEnabled ? attackRps : 0;
    const unblockedAttackRps = cfg.wafEnabled ? 0 : attackRps;

    const cfEligibleRatio = cfg.workloadType === "web" ? 1.0 : cfg.workloadType === "ml-inference" ? 0.45 : 0.25;
    const cfHitRatio = cfg.cloudfrontEnabled ? (cfg.cloudfrontCachePct / 100) * cfEligibleRatio : 0;
    const originRps = Math.max(20, Math.round(effectiveRps * (1 - cfHitRatio)) + unblockedAttackRps);

    // 3. Hard failure checks (NACL, AZ outage, IAM 403, missing private route)
    let failNode = null;
    let errorCode = null;
    let errorReason = "";
    let availability = 99.98;
    let err403Pct = 0;
    let p95Latency = 42;
    let computeLoadPct = 28;
    let dbLoadPct = 22;
    let aiLoadPct = 0;

    // Health state per visual node: "ok" | "warn" | "fail" | "off"
    const nodeHealth = {
      edge: cfg.cloudfrontEnabled || cfg.wafEnabled ? "ok" : "warn",
      network: "ok",
      gateway: (cfg.natGatewayEnabled || cfg.s3GatewayEndpoint || cfg.privateLinkEnabled) ? "ok" : "warn",
      compute: "ok",
      queue: cfg.sqsEnabled ? "ok" : "off",
      cache: cfg.elasticacheEnabled ? "ok" : "off",
      database: (cfg.rdsEnabled || cfg.dynamodbEnabled) ? "ok" : "off",
      storage: cfg.s3Enabled ? "ok" : "off",
      ai: (cfg.sagemakerEnabled || cfg.bedrockEnabled) ? "ok" : "off"
    };

    if (chaos.ddosAttack && !cfg.wafEnabled) {
      nodeHealth.edge = "fail";
    }

    // NACL Ephemeral Port check
    if (!cfg.naclEphemeralOpen) {
      failNode = "network";
      errorCode = "504 Gateway Timeout";
      errorReason = "NACL Outbound 封鎖了 Ephemeral Port (1024–65535)，回應封包無法回傳給用戶";
      availability = 0;
      p95Latency = 3000;
      nodeHealth.network = "fail";
    }

    // AZ-1a Outage check on ALB & EC2
    if (!failNode && chaos.az1aDown) {
      if (!cfg.albMultiAz) {
        failNode = "network";
        errorCode = "503 Service Unavailable";
        errorReason = "AZ-1a 機房斷電且 ALB 僅部署單一可用區，入口全面失聯";
        availability = 0;
        p95Latency = 2800;
        nodeHealth.network = "fail";
      } else if (cfg.computeMode === "ec2" && !cfg.ec2MultiAz) {
        failNode = "compute";
        errorCode = "502 Bad Gateway";
        errorReason = "AZ-1a 機房斷電，所有 EC2 實例皆集中在 AZ-1a 導致無健康目標";
        availability = 0;
        p95Latency = 2600;
        nodeHealth.compute = "fail";
      }
    }

    // Compute capacity & Auto Scaling simulation
    if (!failNode) {
      if (cfg.computeMode === "ec2") {
        let activeEc2 = Math.max(1, rt.liveEc2);
        const survivingEc2 = chaos.az1aDown
          ? Math.max(1, Math.floor(activeEc2 / 2))
          : activeEc2;
        const sqsFactor = cfg.sqsEnabled ? 1.38 : 1.0;
        const capPerEc2 = 520 * sqsFactor;
        const rawCpu = (originRps / (survivingEc2 * capPerEc2)) * 82;
        computeLoadPct = Math.min(100, Math.round(rawCpu));

        // Dynamic Auto Scaling tick
        if (doDynamicStep && cfg.asgEnabled) {
          if (computeLoadPct > cfg.asgTargetCpu && rt.liveEc2 < cfg.asgMax && rt.tickCount % 2 === 0) {
            rt.liveEc2 += 1;
            pushLog("INFO", "AutoScaling", `CPU ${computeLoadPct}% > ${cfg.asgTargetCpu}% → 自動擴展 EC2 實例至 ${rt.liveEc2} 台`);
          } else if (computeLoadPct < Math.max(25, cfg.asgTargetCpu - 35) && rt.liveEc2 > cfg.asgMin && rt.tickCount % 4 === 0) {
            rt.liveEc2 -= 1;
            pushLog("INFO", "AutoScaling", `負載下降 (CPU ${computeLoadPct}%) → 自動縮容 EC2 至 ${rt.liveEc2} 台省費`);
          }
        } else if (!cfg.asgEnabled) {
          rt.liveEc2 = Math.max(1, cfg.ec2Instances);
        }

        if (rawCpu > 100) {
          const overload = Math.min(0.85, (rawCpu - 100) / 140);
          availability = Math.min(availability, +(100 * (1 - overload)).toFixed(2));
          p95Latency += Math.round((rawCpu - 85) * 14);
          failNode = "compute";
          errorCode = "502 Bad Gateway";
          errorReason = `EC2 運算過載 (CPU 100%，目前 ${survivingEc2} 台撐不住 ${originRps} RPS)`;
          nodeHealth.compute = "fail";
        } else if (rawCpu > 80) {
          p95Latency += Math.round((rawCpu - 65) * 2.6);
          nodeHealth.compute = "warn";
        }
      } else {
        // Lambda serverless compute
        const sqsFactor = cfg.sqsEnabled ? 1.45 : 1.0;
        const maxLambdaRps = cfg.lambdaConcurrency * 3.2 * sqsFactor;
        const ratio = originRps / Math.max(100, maxLambdaRps);
        computeLoadPct = Math.min(100, Math.round(ratio * 85));
        if (ratio > 1.0) {
          const drop = Math.min(0.75, (ratio - 1.0) * 0.85);
          availability = Math.min(availability, +(100 * (1 - drop)).toFixed(2));
          p95Latency += Math.round((ratio - 1.0) * 900);
          failNode = "compute";
          errorCode = "429 ThrottlingException";
          errorReason = `Lambda 併發配額 (${cfg.lambdaConcurrency}) 耗盡，觸發限流`;
          nodeHealth.compute = "fail";
        }
      }

      // SQS queue depth feedback
      if (cfg.sqsEnabled) {
        if (computeLoadPct > 78) rt.sqsDepth = Math.min(980, rt.sqsDepth + Math.round((computeLoadPct - 70) * 4));
        else rt.sqsDepth = Math.max(0, rt.sqsDepth - 35);
      } else {
        rt.sqsDepth = 0;
      }
    }

    // 4. Private Outbound + IAM Role Verification (S3 / KMS / Bedrock)
    if (!failNode && (cfg.workloadType === "s3-heavy" || cfg.workloadType === "genai-rag")) {
      const canReachS3 = cfg.s3GatewayEndpoint || cfg.natGatewayEnabled;
      if (!canReachS3) {
        failNode = "gateway";
        errorCode = "504 Gateway Timeout";
        errorReason = "Private Subnet 既無 S3 Gateway Endpoint 也無 NAT Gateway，無法連線至 S3";
        availability = 0;
        p95Latency = 2900;
        nodeHealth.gateway = "fail";
      } else if (!cfg.iamS3Read) {
        failNode = "storage";
        errorCode = "403 AccessDenied";
        errorReason = "運算節點 IAM Role 缺少 s3:GetObject 權限，讀取 S3 全面被拒";
        availability = 12.0;
        err403Pct = 88.0;
        nodeHealth.storage = "fail";
        nodeHealth.compute = "warn";
      } else if (!cfg.iamKmsDecrypt) {
        failNode = "storage";
        errorCode = "403 AccessDenied (KMS)";
        errorReason = "S3 / 知識庫已啟用 SSE-KMS 加密，但 IAM Role 缺少 kms:Decrypt 金鑰解密權限";
        availability = 15.0;
        err403Pct = 85.0;
        nodeHealth.storage = "fail";
        nodeHealth.compute = "warn";
      } else if (cfg.workloadType === "s3-heavy" && !cfg.s3GatewayEndpoint && cfg.natGatewayEnabled) {
        nodeHealth.gateway = "warn"; // Working, but burning expensive NAT data fees!
        p95Latency += 28;
      }
    }

    // 5. Data Tier (ElastiCache + RDS + DynamoDB)
    const cacheOffload = cfg.elasticacheEnabled ? 0.55 : 0;
    const dbRps = Math.round(originRps * (1 - cacheOffload));

    if (!failNode && cfg.rdsEnabled) {
      if (chaos.rdsPrimaryDown || chaos.az1aDown) {
        if (cfg.rdsMultiAz) {
          if (!rt.failoverActive && doDynamicStep) {
            rt.failoverActive = true;
            pushLog("WARN", "RDS", "偵測 AZ-1a 主節點中斷 → 已自動 Failover 至 AZ-1b Standby（服務零中斷）");
          }
          p95Latency += 14;
          nodeHealth.database = "warn";
        } else {
          failNode = "database";
          errorCode = "503 DB Connection Refused";
          errorReason = "RDS 主節點斷線且未啟用 Multi-AZ Standby，資料庫完全中斷";
          availability = 0;
          p95Latency = 2900;
          nodeHealth.database = "fail";
        }
      } else {
        rt.failoverActive = false;
      }

      if (!failNode) {
        const rdsCap = (1250 + cfg.rdsReadReplicas * 950) * (cfg.sqsEnabled ? 1.28 : 1.0);
        const rdsRatio = dbRps / rdsCap;
        dbLoadPct = Math.min(100, Math.round(rdsRatio * 82));
        if (rdsRatio > 1.05) {
          const drop = Math.min(0.7, (rdsRatio - 1.0) * 0.8);
          availability = Math.min(availability, +(100 * (1 - drop)).toFixed(2));
          p95Latency += Math.round((rdsRatio - 0.95) * 950);
          failNode = "database";
          errorCode = "502 / DB Pool Exhausted";
          errorReason = `RDS 連線與查詢過載 (${dbRps} RPS)，建議開啟 ElastiCache、Read Replica 或 SQS`;
          nodeHealth.database = "fail";
        } else if (rdsRatio > 0.82) {
          p95Latency += Math.round((rdsRatio - 0.7) * 160);
          if (nodeHealth.database === "ok") nodeHealth.database = "warn";
        }
      }
      if (cfg.rdsPublicSubnet && nodeHealth.database === "ok") nodeHealth.database = "warn";
    }

    if (!failNode && cfg.dynamodbEnabled) {
      if (!cfg.iamDynamoWrite) {
        failNode = "database";
        errorCode = "403 AccessDenied (DynamoDB)";
        errorReason = "IAM Role 缺少 dynamodb:PutItem / Query 權限";
        availability = 20;
        err403Pct = 80;
        nodeHealth.database = "fail";
      } else if (cfg.dynamodbMode === "provisioned-low" && dbRps > 750) {
        availability = Math.min(availability, 76.5);
        p95Latency += 380;
        failNode = "database";
        errorCode = "429 ProvisionedThroughputExceeded";
        errorReason = "DynamoDB 低配額 Provisioned 被打爆，建議改為 On-Demand";
        nodeHealth.database = "fail";
      }
    }

    // 6. AI / ML Tier (SageMaker & Bedrock)
    if (!failNode && cfg.sagemakerEnabled && cfg.workloadType === "ml-inference") {
      const smRps = Math.round(originRps * (cfg.elasticacheEnabled ? 0.52 : 1.0));
      const capPerGpu = cfg.sqsEnabled ? 660 : 460;
      const curGpu = Math.max(1, rt.liveSmGpu);
      const gpuRatio = smRps / (curGpu * capPerGpu);
      aiLoadPct = Math.min(100, Math.round(gpuRatio * 84));

      if (doDynamicStep && cfg.sagemakerAutoScale) {
        if (aiLoadPct > 72 && rt.liveSmGpu < cfg.sagemakerMaxInstances && rt.tickCount % 2 === 0) {
          rt.liveSmGpu += 1;
          pushLog("INFO", "SageMaker", `GPU 負載 ${aiLoadPct}% > 72% → Endpoint 自動擴展至 ${rt.liveSmGpu} 台 GPU`);
        } else if (aiLoadPct < 30 && rt.liveSmGpu > 1 && rt.tickCount % 4 === 0) {
          rt.liveSmGpu -= 1;
          pushLog("INFO", "SageMaker", `GPU 負載降低 → 自動縮容至 ${rt.liveSmGpu} 台以節省 GPU 費用`);
        }
      } else if (!cfg.sagemakerAutoScale) {
        rt.liveSmGpu = Math.max(1, cfg.sagemakerInstances);
      }

      if (gpuRatio > 1.0) {
        const drop = Math.min(0.68, (gpuRatio - 1.0) * 0.72);
        availability = Math.min(availability, +(100 * (1 - drop)).toFixed(2));
        p95Latency += Math.round((gpuRatio - 0.85) * 1450);
        failNode = "ai";
        errorCode = "504 Model Inference Timeout";
        errorReason = `SageMaker GPU Endpoint 嚴重排隊過載 (${curGpu} 台撐不住 ${smRps} RPS)`;
        nodeHealth.ai = "fail";
      } else {
        p95Latency += Math.round(55 + gpuRatio * 115);
        if (gpuRatio > 0.8) nodeHealth.ai = "warn";
      }
    }

    if (!failNode && cfg.bedrockEnabled && cfg.workloadType === "genai-rag") {
      const canReachBedrock = cfg.privateLinkEnabled || cfg.natGatewayEnabled;
      if (!canReachBedrock) {
        failNode = "gateway";
        errorCode = "504 Bedrock Timeout";
        errorReason = "Private Subnet 無 PrivateLink 或 NAT，無法呼叫 Amazon Bedrock";
        availability = 0;
        p95Latency = 2900;
        nodeHealth.gateway = "fail";
      } else if (!cfg.iamBedrockInvoke) {
        failNode = "ai";
        errorCode = "403 AccessDenied (Bedrock)";
        errorReason = "IAM Role 缺少 bedrock:InvokeModel 權限";
        availability = 10;
        err403Pct = 90;
        nodeHealth.ai = "fail";
      } else {
        p95Latency += cfg.privateLinkEnabled ? 95 : 145;
        if (!cfg.bedrockGuardrails || !cfg.privateLinkEnabled) {
          nodeHealth.ai = "warn";
        }
      }
    }

    // DDoS without WAF degrades availability even if compute barely survives
    if (!failNode && chaos.ddosAttack && !cfg.wafEnabled) {
      availability = Math.min(availability, 84.5);
      p95Latency += 290;
      failNode = "edge";
      errorCode = "DDoS / SQLi Flood";
      errorReason = "未啟用 AWS WAF，惡意流量直接衝擊入口導致正常請求延遲與失敗";
    }

    // Edge cache latency bonus
    if (cfg.cloudfrontEnabled && availability > 50) {
      p95Latency = Math.max(22, Math.round(p95Latency * (1 - cfHitRatio * 0.45)));
    }
    if (cfg.elasticacheEnabled && availability > 50) {
      p95Latency = Math.max(24, Math.round(p95Latency * 0.78));
    }

    // Natural subtle jitter when running
    if (doDynamicStep && availability > 0) {
      const jitter = Math.round((Math.random() - 0.5) * 8);
      p95Latency = Math.max(18, p95Latency + jitter);
    }

    // Periodic failure / status logs
    if (doDynamicStep && rt.tickCount % 3 === 0) {
      if (failNode) {
        pushLog("ERR", errorCode, errorReason);
      } else if (secViolations.length > 0 && rt.tickCount % 6 === 0) {
        pushLog("WARN", "SecurityHub", secViolations[0]);
      } else if (wafBlockedRps > 0 && rt.tickCount % 6 === 0) {
        pushLog("INFO", "WAF", `已於邊緣攔截 ${wafBlockedRps} RPS DDoS/SQLi 惡意流量，後端 0 影響`);
      }
    }

    const costInfo = computeMonthlyCost(cfg, effectiveRps);
    const overallLoad = cfg.workloadType === "ml-inference" ? Math.max(computeLoadPct, aiLoadPct) : Math.max(computeLoadPct, dbLoadPct);

    return {
      effectiveRps,
      originRps,
      attackRps,
      wafBlockedRps,
      cfHitRatioPct: Math.round(cfHitRatio * 100),
      availability: +Math.max(0, Math.min(99.99, availability)).toFixed(2),
      p95Latency: Math.max(18, Math.round(p95Latency)),
      err403Pct,
      computeLoadPct,
      dbLoadPct,
      aiLoadPct,
      overallLoad,
      failNode,
      errorCode,
      errorReason,
      secViolations,
      monthlyCost: costInfo.total,
      costBreakdown: costInfo.items,
      nodeHealth
    };
  }

  // Deterministic 1-Packet Hop-by-Hop Deep Trace
  function runSinglePacketTrace() {
    const m = computeMetrics(false);
    const cfg = config;
    const hops = [];

    // Hop 1: Route 53 + Edge
    if (chaos.ddosAttack && !cfg.wafEnabled) {
      hops.push({ hop: 1, comp: "Edge (CloudFront / WAF)", status: "WARN", ms: 48, detail: "未開啟 WAF，惡意封包與正常流量混雜進入源站" });
    } else if (cfg.wafEnabled && chaos.ddosAttack) {
      hops.push({ hop: 1, comp: "Edge (CloudFront + WAF)", status: "PASS", ms: 16, detail: `WAF 規則放行合法請求（同步於邊緣攔截 ${m.wafBlockedRps} RPS 攻擊）` });
    } else if (cfg.cloudfrontEnabled) {
      hops.push({ hop: 1, comp: "Edge (Route 53 → CloudFront)", status: "PASS", ms: 18, detail: `就近邊緣節點路由（靜態快取命中率 ${m.cfHitRatioPct}%）` });
    } else {
      hops.push({ hop: 1, comp: "Edge (Route 53 DNS)", status: "PASS", ms: 26, detail: "直連區域入口（未啟用 CloudFront 快取）" });
    }

    // Hop 2: IGW + NACL + ALB
    if (!cfg.naclEphemeralOpen) {
      hops.push({ hop: 2, comp: "VPC NACL (無狀態)", status: "FAIL", ms: 3000, detail: "504 Timeout — Outbound 封鎖 Ephemeral Port (1024–65535)，回程封包遭丟棄！" });
      rt.lastTrace = { ok: false, code: "504 Gateway Timeout", hops };
      pushLog("ERR", "PacketTrace", "單筆封包死於 Hop 2：NACL 封鎖 Ephemeral Port");
      return;
    }
    if (chaos.az1aDown && !cfg.albMultiAz) {
      hops.push({ hop: 2, comp: "ALB (單 AZ-1a)", status: "FAIL", ms: 2800, detail: "503 Service Unavailable — AZ-1a 機房斷電，單 AZ ALB 失聯！" });
      rt.lastTrace = { ok: false, code: "503 Service Unavailable", hops };
      pushLog("ERR", "PacketTrace", "單筆封包死於 Hop 2：AZ-1a 斷電導致單 AZ ALB 失效");
      return;
    }
    hops.push({ hop: 2, comp: "IGW → NACL → ALB", status: "PASS", ms: 12, detail: `${cfg.albMultiAz ? "跨 AZ-1a/1b 健康檢查通過" : "單 AZ 路由"}，${cfg.sgStrictChain ? "三層 SG 鏈驗證通過" : "⚠️ SG 過寬 (0.0.0.0/0)"}` });

    // Hop 3: Compute
    if (chaos.az1aDown && cfg.computeMode === "ec2" && !cfg.ec2MultiAz) {
      hops.push({ hop: 3, comp: "運算層 EC2 (僅 AZ-1a)", status: "FAIL", ms: 2600, detail: "502 Bad Gateway — AZ-1a 斷電且無 AZ-1b 實例接手！" });
      rt.lastTrace = { ok: false, code: "502 Bad Gateway", hops };
      return;
    }
    if (m.failNode === "compute") {
      hops.push({ hop: 3, comp: cfg.computeMode === "ec2" ? `EC2 (${rt.liveEc2} 台)` : "AWS Lambda", status: "FAIL", ms: 1450, detail: `${m.errorCode} — ${m.errorReason}` });
      rt.lastTrace = { ok: false, code: m.errorCode, hops };
      return;
    }
    hops.push({ hop: 3, comp: cfg.computeMode === "ec2" ? `EC2 / ASG (${rt.liveEc2} 台)` : "AWS Lambda", status: "PASS", ms: 24, detail: `運算負載 ${m.computeLoadPct}%${cfg.sqsEnabled ? "（SQS 佇列平滑緩衝中）" : ""}` });

    // Hop 4: Private Outbound & IAM
    if (cfg.workloadType === "s3-heavy" || cfg.workloadType === "genai-rag") {
      if (m.failNode === "gateway") {
        hops.push({ hop: 4, comp: "私網出站路由", status: "FAIL", ms: 2900, detail: `${m.errorCode} — ${m.errorReason}` });
        rt.lastTrace = { ok: false, code: m.errorCode, hops };
        return;
      }
      const routeLabel = cfg.s3GatewayEndpoint
        ? (cfg.privateLinkEnabled ? "S3 Gateway EP ($0) + PrivateLink 私網" : "S3 Gateway Endpoint ($0 走私網)")
        : "NAT Gateway（經公網計費）";
      hops.push({ hop: 4, comp: "私網路由 / IAM Role", status: m.err403Pct > 0 ? "FAIL" : "PASS", ms: cfg.s3GatewayEndpoint ? 6 : 28, detail: m.err403Pct > 0 ? `${m.errorCode} — ${m.errorReason}` : `${routeLabel}，IAM 最小權限放行` });
      if (m.err403Pct > 0) {
        rt.lastTrace = { ok: false, code: m.errorCode, hops };
        return;
      }
    }

    // Hop 5: Cache / Data / AI
    if (cfg.elasticacheEnabled) {
      hops.push({ hop: hops.length + 1, comp: "ElastiCache Redis", status: "PASS", ms: 3, detail: "記憶體快取命中 55% 讀取，大幅減輕後端負擔" });
    }
    if (m.failNode === "database" || m.failNode === "ai") {
      hops.push({ hop: hops.length + 1, comp: m.failNode === "ai" ? "AI 推論層" : "資料庫層", status: "FAIL", ms: 1650, detail: `${m.errorCode} — ${m.errorReason}` });
      rt.lastTrace = { ok: false, code: m.errorCode, hops };
      return;
    }
    const targetName = cfg.workloadType === "ml-inference"
      ? `SageMaker GPU (${rt.liveSmGpu} 台)`
      : cfg.workloadType === "genai-rag"
      ? `Bedrock${cfg.bedrockGuardrails ? " + Guardrails" : " (⚠️無護欄)"}`
      : cfg.rdsEnabled
      ? `RDS${cfg.rdsMultiAz ? " Multi-AZ" : ""}${rt.failoverActive ? " [已切換至 AZ-1b]" : ""}`
      : cfg.dynamodbEnabled ? "DynamoDB" : "Amazon S3";

    hops.push({ hop: hops.length + 1, comp: targetName, status: "PASS", ms: Math.max(12, m.p95Latency - 60), detail: `200 OK — 成功回傳回應（總 P95 延遲約 ${m.p95Latency} ms）` });
    rt.lastTrace = { ok: true, code: "200 OK", hops };
    pushLog("INFO", "PacketTrace", `單筆封包全程通過 (${hops.length} Hops，200 OK，P95 ${m.p95Latency}ms)`);
  }

  // Evaluate mission SLA goals
  function evaluateMissionGoals(mission, metrics) {
    const s = mission.sla;
    const checks = [
      {
        label: `系統可用率 ≥ ${s.minAvailability}%`,
        actual: `${metrics.availability}%`,
        ok: metrics.availability >= s.minAvailability
      },
      {
        label: `P95 延遲 ≤ ${s.maxP95Latency} ms`,
        actual: `${metrics.p95Latency} ms`,
        ok: metrics.p95Latency <= s.maxP95Latency
      },
      {
        label: `預估月帳單 ≤ $${s.maxMonthlyCost}`,
        actual: `$${metrics.monthlyCost}/月`,
        ok: metrics.monthlyCost <= s.maxMonthlyCost
      }
    ];
    if (s.max403Rate === 0) {
      checks.push({
        label: "IAM / KMS 權限零 403 錯誤",
        actual: metrics.err403Pct === 0 ? "0%" : `${metrics.err403Pct}% 失敗`,
        ok: metrics.err403Pct === 0
      });
    }
    if (s.requireNoAzOutageDrop) {
      checks.push({
        label: "承受 AZ-1a 機房斷電零中斷（Multi-AZ）",
        actual: chaos.az1aDown ? (metrics.availability >= s.minAvailability ? "AZ-1b 穩定撐住" : "發生中斷") : "壓測時將自動斷電 AZ-1a",
        ok: config.albMultiAz && (config.computeMode === "lambda" || config.ec2MultiAz) && (!config.rdsEnabled || config.rdsMultiAz)
      });
    }
    if (s.requireFreeS3Private) {
      checks.push({
        label: "S3 存取改走免費 S3 Gateway Endpoint",
        actual: config.s3GatewayEndpoint ? "已啟用 ($0)" : "尚未啟用",
        ok: !!config.s3GatewayEndpoint
      });
    }
    if (s.requirePrivateLink) {
      checks.push({
        label: "Bedrock / KMS 啟用 VPC PrivateLink 私網隔離",
        actual: config.privateLinkEnabled ? "已啟用" : "走公網",
        ok: !!config.privateLinkEnabled
      });
    }
    if (s.requireGuardrails) {
      checks.push({
        label: "啟用 Bedrock Guardrails 攔截 PII 與注入攻擊",
        actual: config.bedrockGuardrails ? "已啟用" : "未啟用",
        ok: !!config.bedrockGuardrails
      });
    }
    if (s.requireZeroSecViolations) {
      checks.push({
        label: "零資安合規破口（含攔截攻擊與加密）",
        actual: metrics.secViolations.length === 0 ? "0 違規" : `${metrics.secViolations.length} 項高危`,
        ok: metrics.secViolations.length === 0
      });
    }
    return { checks, allOk: checks.every(c => c.ok) };
  }

  // =========================================================
  // Interactive SVG Topology Diagram (Standard Architectural Slots)
  // =========================================================
  function healthStroke(st) {
    if (st === "fail") return "#ef4444";
    if (st === "warn") return "#f59e0b";
    if (st === "off") return "rgba(148,163,184,0.28)";
    return "#10b981";
  }

  function nodeStyleFor(id, health) {
    const sel = selectedNode === id;
    return {
      sel,
      stroke: sel ? "var(--neon-a, #ff9900)" : healthStroke(health),
      strokeW: sel ? 2.4 : (health === "off" ? 1.1 : 1.7),
      opacity: health === "off" ? 0.48 : 1.0,
      fill: sel
        ? "rgba(255, 153, 0, 0.14)"
        : health === "fail"
        ? "rgba(239, 68, 68, 0.14)"
        : health === "warn"
        ? "rgba(245, 158, 11, 0.11)"
        : "var(--bg-surface, #161e2d)",
      dotColor: health === "fail" ? "#ef4444" : health === "warn" ? "#f59e0b" : health === "off" ? "#64748b" : "#10b981",
      cls: `syssim-node ${sel ? "selected" : ""} health-${health}`
    };
  }

  function renderNodeBox(id, x, y, w, h, title, line1, line2, health, badgeText) {
    const st = nodeStyleFor(id, health);
    const badgeW = 50;
    const badgeX = x + w - badgeW - 8;
    const titleMaxW = badgeX - (x + 22) - 5;
    const bodyMaxW = w - 22;
    return `
      <g class="${st.cls}" data-node="${id}" style="cursor:pointer; opacity:${st.opacity};">
        <defs>
          <clipPath id="clip-title-${id}"><rect x="${x + 21}" y="${y + 6}" width="${titleMaxW}" height="24" /></clipPath>
          <clipPath id="clip-body-${id}"><rect x="${x + 11}" y="${y + 30}" width="${bodyMaxW}" height="${h - 34}" /></clipPath>
        </defs>
        <rect data-role="rect" x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${st.strokeW}" />
        <circle data-role="dot" cx="${x + 13}" cy="${y + 19}" r="4" fill="${st.dotColor}" />
        <text data-role="title" x="${x + 22}" y="${y + 22.5}" fill="var(--text-primary, #f1f5f9)" font-size="11.5" font-weight="700" clip-path="url(#clip-title-${id})">${escapeHtml(title)}</text>
        <rect x="${badgeX}" y="${y + 10}" width="${badgeW}" height="18" rx="9" fill="rgba(10,132,255,0.14)" stroke="rgba(10,132,255,0.40)" stroke-width="0.9" />
        <text data-role="badge-txt" x="${badgeX + badgeW / 2}" y="${y + 22}" fill="var(--sim-cyan, #38bdf8)" font-size="9.2" font-weight="700" text-anchor="middle">${escapeHtml(badgeText || "")}</text>
        <text data-role="l1" x="${x + 12}" y="${y + 45}" fill="var(--text-secondary, #a8b7cc)" font-size="10.5" clip-path="url(#clip-body-${id})">${escapeHtml(line1)}</text>
        <text data-role="l2" x="${x + 12}" y="${y + 62}" fill="var(--text-muted, #7688a3)" font-size="10" clip-path="url(#clip-body-${id})">${escapeHtml(line2)}</text>
      </g>
    `;
  }

  function buildTopologyModel(m) {
    const cfg = config;
    const h = m.nodeHealth;

    const compTitle = cfg.computeMode === "ec2" ? "EC2 + Auto Scaling" : "AWS Lambda";
    const compBadge = cfg.computeMode === "ec2" ? `${rt.liveEc2} 台` : `併發${cfg.lambdaConcurrency}`;
    const dbTitle = cfg.rdsEnabled && cfg.dynamodbEnabled ? "RDS + DynamoDB" : cfg.rdsEnabled ? "Amazon RDS" : cfg.dynamodbEnabled ? "DynamoDB" : "資料庫（未啟用）";
    const dbBadge = cfg.rdsEnabled ? (cfg.rdsMultiAz ? "Multi-AZ" : "單 AZ") : (cfg.dynamodbEnabled ? (cfg.dynamodbMode === "on-demand" ? "On-Dem" : "Prov") : "OFF");
    const aiTitle = cfg.sagemakerEnabled && cfg.bedrockEnabled ? "SM + Bedrock" : cfg.sagemakerEnabled ? "SageMaker GPU" : cfg.bedrockEnabled ? "Amazon Bedrock" : "AI / ML 層 (MLA)";
    const aiBadge = cfg.sagemakerEnabled ? `${rt.liveSmGpu} GPU` : (cfg.bedrockEnabled ? (cfg.bedrockGuardrails ? "護欄✓" : "無護欄") : "OFF");

    return {
      az1a: {
        fill: chaos.az1aDown ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.04)",
        stroke: chaos.az1aDown ? "#ef4444" : "rgba(16,185,129,0.32)",
        strokeW: chaos.az1aDown ? "2" : "1.1",
        txtFill: chaos.az1aDown ? "var(--sim-red, #f87171)" : "var(--sim-green, #34d399)",
        txt: chaos.az1aDown ? "🔥 AZ-1a 機房已斷電離線 (OUTAGE!)" : "Availability Zone 1a (Public + Private Subnet)"
      },
      users: {
        rps: `${m.effectiveRps.toLocaleString()} RPS`,
        subFill: chaos.ddosAttack ? "var(--sim-red, #f87171)" : "var(--text-muted, #94a3b8)",
        sub: chaos.ddosAttack ? `⚠️ +${m.attackRps} 攻擊流量` : (chaos.trafficSpike ? "🔥 雙11 2.4x 爆量中" : "穩定真實請求流")
      },
      paths: {
        "path-edge-net":   { stroke: m.failNode === "edge" ? "#ef4444" : "rgba(56,189,248,0.42)" },
        "path-net-comp":   { stroke: m.failNode === "network" ? "#ef4444" : "rgba(56,189,248,0.45)" },
        "path-comp-sqs":   { stroke: cfg.sqsEnabled ? "rgba(255,153,0,0.52)" : "rgba(148,163,184,0.18)", dash: cfg.sqsEnabled ? "" : "4 4" },
        "path-comp-cache": { stroke: cfg.elasticacheEnabled ? "rgba(6,182,212,0.55)" : "rgba(148,163,184,0.16)" },
        "path-comp-db":    { stroke: cfg.rdsEnabled || cfg.dynamodbEnabled ? "rgba(16,185,129,0.46)" : "rgba(148,163,184,0.16)" },
        "path-gw-s3":      { stroke: cfg.s3GatewayEndpoint ? "rgba(16,185,129,0.55)" : "rgba(245,158,11,0.45)" },
        "path-comp-ai":    { stroke: cfg.sagemakerEnabled || cfg.bedrockEnabled ? "rgba(168,85,247,0.55)" : "rgba(148,163,184,0.16)" }
      },
      nodes: {
        edge: {
          title: "Edge / CloudFront",
          l1: `${cfg.cloudfrontEnabled ? `CloudFront (${cfg.cloudfrontCachePct}%快取)` : "無快取直連"}`,
          l2: `${cfg.wafEnabled ? "WAF 🛡️ 已開啟" : (chaos.ddosAttack ? "⚠️ 遭 DDoS 攻擊!" : "WAF 未開啟")}`,
          health: h.edge,
          badge: cfg.wafEnabled ? "WAF ✓" : (cfg.cloudfrontEnabled ? "CDN" : "直連")
        },
        network: {
          title: "VPC / NACL / ALB",
          l1: `${cfg.albMultiAz ? "Multi-AZ ALB" : "單 AZ ALB"} • ${cfg.sgStrictChain ? "嚴格SG" : "⚠️SG過寬"}`,
          l2: cfg.naclEphemeralOpen ? "NACL Ephemeral ✓" : "❌ NACL 擋回程埠",
          health: h.network,
          badge: cfg.albMultiAz ? "2-AZ" : "1-AZ"
        },
        compute: {
          title: compTitle,
          l1: cfg.computeMode === "ec2"
            ? `${cfg.ec2MultiAz ? "跨 AZ-1a/1b" : "僅 AZ-1a"} • CPU ${m.computeLoadPct}%`
            : `無伺服器 • 負載 ${m.computeLoadPct}%`,
          l2: `IAM: ${cfg.iamS3Read && cfg.iamKmsDecrypt && cfg.iamBedrockInvoke ? "權限完整 ✓" : "⚠️ 缺少權限"}`,
          health: h.compute,
          badge: compBadge
        },
        gateway: {
          title: "NAT / Endpoints",
          l1: `${cfg.s3GatewayEndpoint ? "S3 GW EP ($0)" : (cfg.natGatewayEnabled ? "NAT Gateway" : "❌無出站路由")}`,
          l2: `${cfg.privateLinkEnabled ? "PrivateLink ✓" : (cfg.natGatewayEnabled ? "NAT 計費中" : "PrivateLink 關")}`,
          health: h.gateway,
          badge: cfg.s3GatewayEndpoint ? "$0 EP" : (cfg.natGatewayEnabled ? "NAT" : "無")
        },
        queue: {
          title: "Amazon SQS",
          l1: cfg.sqsEnabled ? `緩衝深度: ${rt.sqsDepth} 筆` : "點擊開啟削峰緩衝",
          l2: cfg.sqsEnabled ? "保護運算與 DB 不雪崩" : "OFF",
          health: h.queue,
          badge: cfg.sqsEnabled ? "ON" : "OFF"
        },
        cache: {
          title: "ElastiCache Redis",
          l1: cfg.elasticacheEnabled ? "Redis 卸載 55% 讀取" : "點擊開啟毫秒快取",
          l2: cfg.elasticacheEnabled ? "P95 延遲大幅降低" : "OFF",
          health: h.cache,
          badge: cfg.elasticacheEnabled ? "ON" : "OFF"
        },
        database: {
          title: dbTitle,
          l1: cfg.rdsEnabled
            ? `${cfg.rdsPublicSubnet ? "⚠️Public Subnet!" : "Private Subnet"} • ${cfg.rdsReadReplicas} 副本`
            : (cfg.dynamodbEnabled ? `NoSQL • ${cfg.dynamodbMode}` : "點擊啟用資料庫"),
          l2: rt.failoverActive ? "🔄 已 Failover 至 AZ-1b" : (cfg.rdsEnabled ? `DB 負載 ${m.dbLoadPct}%` : "低延遲鍵值查詢"),
          health: h.database,
          badge: dbBadge
        },
        storage: {
          title: "Amazon S3 + KMS",
          l1: `${cfg.enforceHttpsOnly ? "強制 HTTPS ✓" : "⚠️允許 HTTP"} • SSE-KMS`,
          l2: cfg.s3GatewayEndpoint ? "走免費私網 Endpoint" : "經 NAT / 公網",
          health: h.storage,
          badge: "11x9"
        },
        ai: {
          title: aiTitle,
          l1: cfg.sagemakerEnabled
            ? `GPU 負載 ${m.aiLoadPct}% • ${cfg.sagemakerAutoScale ? "自動擴展✓" : "固定台數"}`
            : (cfg.bedrockEnabled ? (cfg.bedrockGuardrails ? "Guardrails 保護中" : "⚠️未開 Guardrails") : "點擊啟用 MLA 服務"),
          l2: cfg.bedrockEnabled ? (cfg.privateLinkEnabled ? "PrivateLink 私網" : "⚠️走公網呼叫") : (cfg.sagemakerEnabled ? "即時推論 Endpoint" : "SageMaker / Bedrock"),
          health: h.ai,
          badge: aiBadge
        }
      }
    };
  }

  function renderTopologySvg(m) {
    const vm = buildTopologyModel(m);
    const n = vm.nodes;

    return `
      <div class="syssim-stage">
        <svg class="syssim-svg" id="syssim-svg" viewBox="0 0 ${SIM_VB_W} ${SIM_VB_H}" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="vpcGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="rgba(59,130,246,0.07)"/>
              <stop offset="100%" stop-color="rgba(6,182,212,0.04)"/>
            </linearGradient>
          </defs>

          <!-- VPC Outer Boundary -->
          <rect x="236" y="14" width="730" height="458" rx="14" fill="url(#vpcGrad)" stroke="rgba(59,130,246,0.34)" stroke-width="1.4" stroke-dasharray="6 4"/>
          <text x="250" y="34" fill="var(--sim-blue, #60a5fa)" font-size="11.5" font-weight="700">AWS Region (ap-northeast-1)  •  Production VPC (10.0.0.0/16)</text>

          <!-- AZ-1a and AZ-1b Indicators -->
          <rect id="syssim-az1a-rect" x="250" y="46" width="462" height="198" rx="10"
                fill="${vm.az1a.fill}" stroke="${vm.az1a.stroke}" stroke-width="${vm.az1a.strokeW}" stroke-dasharray="5 4"/>
          <text id="syssim-az1a-txt" x="262" y="64" fill="${vm.az1a.txtFill}" font-size="10.5" font-weight="700">${escapeHtml(vm.az1a.txt)}</text>

          <rect x="250" y="256" width="462" height="202" rx="10"
                fill="rgba(6,182,212,0.04)" stroke="rgba(6,182,212,0.30)" stroke-width="1.1" stroke-dasharray="5 4"/>
          <text x="262" y="274" fill="var(--sim-cyan, #38bdf8)" font-size="10.5" font-weight="700">
            Availability Zone 1b (高可用備援 Standby / Multi-AZ Subnet)
          </text>

          <!-- Managed AWS Services Cloud Zone (Right) -->
          <rect x="726" y="46" width="228" height="412" rx="10" fill="rgba(168,85,247,0.045)" stroke="rgba(168,85,247,0.30)" stroke-width="1.1" stroke-dasharray="4 4"/>
          <text x="738" y="64" fill="var(--sim-purple, #c084fc)" font-size="10.5" font-weight="700">託管資料與 AI 服務區</text>

          <!-- Traffic Flow Paths -->
          <g id="syssim-paths" fill="none" stroke-linecap="round">
            <path id="path-user-edge" d="M 112 148 L 112 198" stroke="rgba(56,189,248,0.45)" stroke-width="2" />
            <path id="path-edge-net" d="M 210 236 C 228 236, 236 134, 264 134" stroke="${vm.paths["path-edge-net"].stroke}" stroke-width="2" />
            <path id="path-net-comp" d="M 468 134 L 496 134" stroke="${vm.paths["path-net-comp"].stroke}" stroke-width="2" />
            <path id="path-comp-sqs" d="M 598 172 L 598 296" stroke="${vm.paths["path-comp-sqs"].stroke}" stroke-width="1.8" stroke-dasharray="${vm.paths["path-comp-sqs"].dash}" />
            <path id="path-comp-gw" d="M 496 154 C 476 206, 480 328, 468 328" stroke="rgba(148,163,184,0.36)" stroke-width="1.8" />
            <path id="path-comp-cache" d="M 700 116 C 718 116, 720 114, 738 114" stroke="${vm.paths["path-comp-cache"].stroke}" stroke-width="1.8" />
            <path id="path-comp-db" d="M 700 140 C 718 164, 720 208, 738 208" stroke="${vm.paths["path-comp-db"].stroke}" stroke-width="2" />
            <path id="path-gw-s3" d="M 468 354 C 556 414, 656 312, 738 302" stroke="${vm.paths["path-gw-s3"].stroke}" stroke-width="1.8" />
            <path id="path-comp-ai" d="M 700 158 C 716 266, 720 396, 738 396" stroke="${vm.paths["path-comp-ai"].stroke}" stroke-width="2" />
          </g>

          <!-- Users Source Box -->
          <g>
            <rect x="14" y="78" width="196" height="70" rx="10" fill="var(--bg-surface-2, #1d273b)" stroke="rgba(56,189,248,0.48)" stroke-width="1.4"/>
            <text x="112" y="103" fill="var(--text-primary, #f1f5f9)" font-size="12" font-weight="700" text-anchor="middle">🌐 全球使用者流量</text>
            <text id="syssim-user-rps" x="112" y="122" fill="var(--sim-cyan, #38bdf8)" font-size="13" font-weight="800" text-anchor="middle">${escapeHtml(vm.users.rps)}</text>
            <text id="syssim-user-sub" x="112" y="139" fill="${vm.users.subFill}" font-size="9.5" text-anchor="middle">${escapeHtml(vm.users.sub)}</text>
          </g>

          <!-- Standardized Architectural Service Slots (Click any node to configure!) -->
          ${renderNodeBox("edge", 14, 198, 196, 76, n.edge.title, n.edge.l1, n.edge.l2, n.edge.health, n.edge.badge)}
          ${renderNodeBox("network", 264, 96, 204, 76, n.network.title, n.network.l1, n.network.l2, n.network.health, n.network.badge)}
          ${renderNodeBox("compute", 496, 96, 204, 76, n.compute.title, n.compute.l1, n.compute.l2, n.compute.health, n.compute.badge)}
          ${renderNodeBox("gateway", 264, 296, 204, 76, n.gateway.title, n.gateway.l1, n.gateway.l2, n.gateway.health, n.gateway.badge)}
          ${renderNodeBox("queue", 496, 296, 204, 76, n.queue.title, n.queue.l1, n.queue.l2, n.queue.health, n.queue.badge)}

          ${renderNodeBox("cache", 738, 76, 204, 76, n.cache.title, n.cache.l1, n.cache.l2, n.cache.health, n.cache.badge)}
          ${renderNodeBox("database", 738, 170, 204, 76, n.database.title, n.database.l1, n.database.l2, n.database.health, n.database.badge)}
          ${renderNodeBox("storage", 738, 264, 204, 76, n.storage.title, n.storage.l1, n.storage.l2, n.storage.health, n.storage.badge)}
          ${renderNodeBox("ai", 738, 358, 204, 76, n.ai.title, n.ai.l1, n.ai.l2, n.ai.health, n.ai.badge)}
        </svg>
        <canvas class="syssim-canvas" id="syssim-particle-canvas" width="${SIM_VB_W}" height="${SIM_VB_H}" aria-hidden="true"></canvas>
      </div>
    `;
  }

  function ensureSvgCache() {
    if (!hostEl) return null;
    if (svgCache && svgCache.svg && hostEl.contains(svgCache.svg)) return svgCache;
    const svg = hostEl.querySelector("#syssim-svg");
    if (!svg) return null;

    const nodes = {};
    svg.querySelectorAll(".syssim-node").forEach(g => {
      nodes[g.dataset.node] = {
        g,
        rect: g.querySelector('[data-role="rect"]'),
        dot: g.querySelector('[data-role="dot"]'),
        title: g.querySelector('[data-role="title"]'),
        badgeTxt: g.querySelector('[data-role="badge-txt"]'),
        l1: g.querySelector('[data-role="l1"]'),
        l2: g.querySelector('[data-role="l2"]')
      };
    });

    const paths = {};
    Object.keys(SIM_PATHS).forEach(pid => {
      const el = svg.querySelector("#" + pid);
      if (el) paths[pid] = el;
    });

    const canvas = hostEl.querySelector("#syssim-particle-canvas");
    const ctx = canvas ? canvas.getContext("2d") : null;

    svgCache = {
      svg,
      nodes,
      paths,
      canvas,
      ctx,
      az1aRect: svg.querySelector("#syssim-az1a-rect"),
      az1aTxt: svg.querySelector("#syssim-az1a-txt"),
      userRps: svg.querySelector("#syssim-user-rps"),
      userSub: svg.querySelector("#syssim-user-sub")
    };
    return svgCache;
  }

  function setAttrIfChanged(el, attr, val) {
    if (!el) return;
    const s = String(val);
    if (el.getAttribute(attr) !== s) el.setAttribute(attr, s);
  }

  function setTextIfChanged(el, txt) {
    if (!el) return;
    if (el.textContent !== txt) el.textContent = txt;
  }

  function updateTopologySvgInPlace(m) {
    const c = ensureSvgCache();
    if (!c) return;
    const vm = buildTopologyModel(m);

    // AZ-1a indicator
    setAttrIfChanged(c.az1aRect, "fill", vm.az1a.fill);
    setAttrIfChanged(c.az1aRect, "stroke", vm.az1a.stroke);
    setAttrIfChanged(c.az1aRect, "stroke-width", vm.az1a.strokeW);
    setAttrIfChanged(c.az1aTxt, "fill", vm.az1a.txtFill);
    setTextIfChanged(c.az1aTxt, vm.az1a.txt);

    // Users box
    setTextIfChanged(c.userRps, vm.users.rps);
    setAttrIfChanged(c.userSub, "fill", vm.users.subFill);
    setTextIfChanged(c.userSub, vm.users.sub);

    // Dynamic path strokes
    Object.keys(vm.paths).forEach(pid => {
      const pEl = c.paths[pid];
      const spec = vm.paths[pid];
      if (!pEl) return;
      setAttrIfChanged(pEl, "stroke", spec.stroke);
      if (spec.dash !== undefined) setAttrIfChanged(pEl, "stroke-dasharray", spec.dash);
    });

    // 9 architectural nodes (preserves hover state & avoids full SVG tree tear-down)
    Object.keys(vm.nodes).forEach(id => {
      const ref = c.nodes[id];
      const data = vm.nodes[id];
      if (!ref) return;
      const st = nodeStyleFor(id, data.health);
      setAttrIfChanged(ref.g, "class", st.cls);
      const opStr = String(st.opacity);
      if (ref.g.style.opacity !== opStr) ref.g.style.opacity = opStr;
      setAttrIfChanged(ref.rect, "fill", st.fill);
      setAttrIfChanged(ref.rect, "stroke", st.stroke);
      setAttrIfChanged(ref.rect, "stroke-width", st.strokeW);
      setAttrIfChanged(ref.dot, "fill", st.dotColor);
      setTextIfChanged(ref.title, data.title);
      setTextIfChanged(ref.badgeTxt, data.badge);
      setTextIfChanged(ref.l1, data.l1);
      setTextIfChanged(ref.l2, data.l2);
    });
  }

  // =========================================================
  // Live Sparkline SVG Builder (CloudWatch Mini Charts)
  // =========================================================
  function renderSparkline(values, maxVal, color) {
    if (!values.length) return "";
    const w = 150, h = 34;
    const step = w / Math.max(1, values.length - 1);
    const pts = values.map((v, i) => {
      const x = (i * step).toFixed(1);
      const norm = Math.max(0, Math.min(1, v / Math.max(1, maxVal)));
      const y = (h - 3 - norm * (h - 6)).toFixed(1);
      return `${x},${y}`;
    }).join(" ");
    return `<svg viewBox="0 0 ${w} ${h}" class="syssim-spark"><polyline fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" points="${pts}" /></svg>`;
  }

  // =========================================================
  // Right Inspector Panel Renderer
  // =========================================================
  function renderNodeConfigForm() {
    const meta = dataApi().NODE_META[selectedNode];
    const cfg = config;
    let controls = "";

    const chk = (key, label, sub) => `
      <label class="syssim-toggle">
        <input type="checkbox" data-cfg-bool="${key}" ${cfg[key] ? "checked" : ""} />
        <div>
          <div class="syssim-toggle-title">${label}</div>
          ${sub ? `<div class="syssim-toggle-sub">${sub}</div>` : ""}
        </div>
      </label>
    `;

    const range = (key, label, min, max, step, unit) => `
      <div class="syssim-range">
        <div class="syssim-range-head">
          <span>${label}</span>
          <strong>${cfg[key]}${unit}</strong>
        </div>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${cfg[key]}" data-cfg-num="${key}" />
      </div>
    `;

    if (selectedNode === "edge") {
      controls = `
        ${chk("cloudfrontEnabled", "啟用 Amazon CloudFront 全球 CDN 快取", "邊緣節點直接回應熱門靜態/讀取請求（+$18/月）")}
        ${cfg.cloudfrontEnabled ? range("cloudfrontCachePct", "CloudFront 邊緣快取命中率", 20, 85, 5, "%") : ""}
        ${chk("wafEnabled", "啟用 AWS WAF 第 7 層防火牆", "於邊緣攔截 100% DDoS 與 SQL Injection 攻擊（+$15/月）")}
      `;
    } else if (selectedNode === "network") {
      controls = `
        ${chk("albMultiAz", "ALB 啟用跨 AZ-1a / AZ-1b 高可用", "單一可用區斷電時自動把入口導往健康 AZ（+$6/月）")}
        ${chk("sgStrictChain", "啟用嚴格三層 Security Group 鏈（ALB → App → DB）", "關閉時模擬危險的 0.0.0.0/0 寬鬆開放")}
        ${chk("naclEphemeralOpen", "NACL Outbound 放行 Ephemeral Port (1024–65535)", "關閉可親眼觀察無狀態 NACL 如何造成 504 Timeout！")}
        ${chk("enforceHttpsOnly", "強制 HTTPS 加密傳輸（aws:SecureTransport）", "拒絕不安全的明文 HTTP 連線")}
      `;
    } else if (selectedNode === "gateway") {
      controls = `
        ${chk("s3GatewayEndpoint", "啟用免費 S3 Gateway VPC Endpoint ($0)", "Private Subnet 存取 S3 走 AWS 私網且完全免費！")}
        ${chk("natGatewayEnabled", "啟用 NAT Gateway（按小時 + 每 GB 收費）", "若僅需存取 S3/PrivateLink，關閉 NAT 可大幅省錢")}
        ${chk("privateLinkEnabled", "啟用 VPC PrivateLink (Bedrock / KMS Interface EP)", "企業級私網隔離，AI 與金鑰流量 100% 不經公網（+$22/月）")}
      `;
    } else if (selectedNode === "compute") {
      controls = `
        <div class="syssim-seg mb-12">
          <button class="btn btn-sm ${cfg.computeMode === "ec2" ? "btn-primary" : "btn-secondary"}" data-cfg-set="computeMode:ec2">EC2 + ASG</button>
          <button class="btn btn-sm ${cfg.computeMode === "lambda" ? "btn-primary" : "btn-secondary"}" data-cfg-set="computeMode:lambda">AWS Lambda</button>
        </div>
        ${cfg.computeMode === "ec2" ? `
          ${chk("ec2MultiAz", "EC2 跨雙 AZ（AZ-1a + AZ-1b）分散部署", "確保單一機房斷電時仍有健康主機接手")}
          ${chk("asgEnabled", "啟用 Auto Scaling Group (自動擴縮)", "CPU 超過目標門檻自動加開主機，離峰自動縮容")}
          ${cfg.asgEnabled
            ? range("asgMin", "ASG 最少實例數 (Min)", 1, 6, 1, " 台") + range("asgMax", "ASG 最大實例數 (Max)", 2, 12, 1, " 台") + range("asgTargetCpu", "擴展目標 CPU 門檻", 50, 85, 5, "%")
            : range("ec2Instances", "固定 EC2 實例台數（每台 $38/月）", 1, 8, 1, " 台")
          }
        ` : `
          ${range("lambdaConcurrency", "Lambda 保留併發上限", 100, 1500, 100, " 併發")}
        `}
        <div class="syssim-subhead mt-12">🪪 掛載於運算節點的 IAM Role 權限</div>
        ${chk("iamS3Read", "允許 s3:GetObject（讀取 S3 物件）", "缺少時對 S3 讀取將立即噴 403 AccessDenied")}
        ${chk("iamKmsDecrypt", "允許 kms:Decrypt（解密 SSE-KMS 資料）", "存取加密 S3 / 知識庫必備")}
        ${chk("iamDynamoWrite", "允許 dynamodb:Query / PutItem", "存取 DynamoDB 資料表必備")}
        ${chk("iamBedrockInvoke", "允許 bedrock:InvokeModel（呼叫基礎模型）", "RAG 呼叫 Amazon Bedrock 必備")}
      `;
    } else if (selectedNode === "queue") {
      controls = `
        ${chk("sqsEnabled", "啟用 Amazon SQS 非同步緩衝佇列（+$4/月）", "瞬間爆量時吸收尖峰、保護運算層與資料庫不崩潰")}
      `;
    } else if (selectedNode === "cache") {
      controls = `
        ${chk("elasticacheEnabled", "啟用 Amazon ElastiCache Redis（+$36/月）", "記憶體快取直接分流 55% 資料庫查詢與重複 AI 推論")}
      `;
    } else if (selectedNode === "database") {
      controls = `
        ${chk("rdsEnabled", "啟用 Amazon RDS 關聯式資料庫", "核心結構化交易資料庫")}
        ${cfg.rdsEnabled ? `
          ${chk("rdsMultiAz", "開啟 RDS Multi-AZ 自動容錯備援（+$65/月）", "AZ-1a 主節點故障時自動 Failover 至 AZ-1b Standby")}
          ${chk("rdsPublicSubnet", "⚠️ 置於 Public Subnet（高危示範開關）", "正式環境務必取消勾選以移入 Private Subnet")}
          ${range("rdsReadReplicas", "RDS Read Replica 讀取副本數量（每台 $55/月）", 0, 3, 1, " 台")}
        ` : ""}
        <div class="syssim-subhead mt-12">⚡ Amazon DynamoDB (NoSQL)</div>
        ${chk("dynamodbEnabled", "啟用 Amazon DynamoDB", "高併發低延遲無伺服器 NoSQL")}
        ${cfg.dynamodbEnabled ? `
          <div class="syssim-seg">
            <button class="btn btn-sm ${cfg.dynamodbMode === "on-demand" ? "btn-primary" : "btn-secondary"}" data-cfg-set="dynamodbMode:on-demand">On-Demand 自動擴展</button>
            <button class="btn btn-sm ${cfg.dynamodbMode === "provisioned-low" ? "btn-primary" : "btn-secondary"}" data-cfg-set="dynamodbMode:provisioned-low">低配額 Provisioned</button>
          </div>
        ` : ""}
      `;
    } else if (selectedNode === "storage") {
      controls = `
        ${chk("s3Enabled", "啟用 Amazon S3 + SSE-KMS 加密儲存桶", "11 個 9 耐用度物件儲存")}
        ${chk("enforceHttpsOnly", "Bucket Policy 強制 HTTPS (Deny SecureTransport=false)", "合規必備加密傳輸")}
        ${chk("s3GatewayEndpoint", "關聯免費 S3 Gateway Endpoint ($0)", "不走 NAT Gateway，私網高速直連")}
      `;
    } else if (selectedNode === "ai") {
      controls = `
        ${chk("sagemakerEnabled", "啟用 SageMaker AI 即時推論 Endpoint（GPU）", "自訂深度學習模型推論（每台 GPU $240/月）")}
        ${cfg.sagemakerEnabled ? `
          ${chk("sagemakerAutoScale", "啟用 SageMaker Endpoint Auto Scaling", "GPU 負載 > 72% 自動擴展，避免 504 逾時與常駐浪費")}
          ${cfg.sagemakerAutoScale
            ? range("sagemakerMaxInstances", "GPU 自動擴展上限", 2, 8, 1, " 台")
            : range("sagemakerInstances", "固定 GPU 實例台數", 1, 6, 1, " 台")
          }
        ` : ""}
        <div class="syssim-subhead mt-12">🤖 Amazon Bedrock（生成式 AI）</div>
        ${chk("bedrockEnabled", "啟用 Amazon Bedrock Serverless 基礎模型", "免管 GPU 實例直接呼叫 LLM")}
        ${cfg.bedrockEnabled ? `
          ${chk("bedrockGuardrails", "啟用 Bedrock Guardrails 安全護欄（+$14/月）", "自動遮罩敏感 PII 個資並攔截 Prompt Injection")}
          ${chk("privateLinkEnabled", "啟用 PrivateLink 私網隔離呼叫 Bedrock", "不經過公網，滿足企業資安稽核")}
        ` : ""}
      `;
    }

    return `
      <div class="syssim-node-header">
        <span class="badge badge-blue">${escapeHtml(meta.category)}</span>
        <h4>${escapeHtml(meta.title)}</h4>
        <p class="small muted">${escapeHtml(meta.desc)}</p>
      </div>
      <div class="syssim-controls-stack">${controls}</div>
    `;
  }

  function renderMetricsInspector(m) {
    const availList = rt.history.map(x => x.avail);
    const latList = rt.history.map(x => x.p95);
    const loadList = rt.history.map(x => x.load);
    const rpsList = rt.history.map(x => x.rps);

    const logHtml = rt.logs.map(l => `
      <div class="syssim-log-row lvl-${l.level.toLowerCase()}">
        <span class="syssim-log-ts">${l.ts}</span>
        <span class="syssim-log-svc">[${escapeHtml(l.service)}]</span>
        <span>${escapeHtml(l.msg)}</span>
      </div>
    `).join("");

    const billRows = m.costBreakdown.map(b => `
      <div class="syssim-bill-row">
        <span>${escapeHtml(b.item)} <span class="muted small">${b.note ? `(${escapeHtml(b.note)})` : ""}</span></span>
        <strong>$${b.cost}</strong>
      </div>
    `).join("");

    return `
      <div class="syssim-kpi-grid">
        <div class="syssim-kpi ${m.availability < 99 ? "kpi-bad" : "kpi-ok"}">
          <div class="small muted">可用率 SLA</div>
          <div class="syssim-kpi-val">${m.availability}%</div>
          ${renderSparkline(availList, 100, m.availability < 99 ? "#ef4444" : "#10b981")}
        </div>
        <div class="syssim-kpi ${m.p95Latency > 250 ? "kpi-bad" : ""}">
          <div class="small muted">P95 延遲</div>
          <div class="syssim-kpi-val">${m.p95Latency} ms</div>
          ${renderSparkline(latList, Math.max(300, ...latList), m.p95Latency > 250 ? "#f59e0b" : "#38bdf8")}
        </div>
        <div class="syssim-kpi">
          <div class="small muted">運算／DB 負載</div>
          <div class="syssim-kpi-val">${m.overallLoad}%</div>
          ${renderSparkline(loadList, 100, m.overallLoad > 85 ? "#ef4444" : "#a855f7")}
        </div>
        <div class="syssim-kpi">
          <div class="small muted">預估月帳單</div>
          <div class="syssim-kpi-val" style="color:var(--accent);">$${m.monthlyCost}</div>
          ${renderSparkline(rpsList, Math.max(1000, ...rpsList), "#ff9900")}
        </div>
      </div>

      ${m.secViolations.length ? `
        <div class="syssim-alert-box mt-12">
          <div class="small" style="font-weight:700; color:#f87171;">⚠️ Security Hub 合規警示 (${m.secViolations.length})（點擊警示直達修復節點）</div>
          ${m.secViolations.map(v => `<button type="button" class="syssim-alert-jump" data-jump-sec="${escapeHtml(v)}">• ${escapeHtml(v)} →</button>`).join("")}
        </div>
      ` : `<div class="topic-box tip mt-12 small">✅ Security Hub：目前 0 項資安合規違規</div>`}

      <div class="syssim-subhead mt-12">💵 Cost Explorer 預估月費明細（總計 $${m.monthlyCost}/月）</div>
      <div class="syssim-bill-list">${billRows}</div>

      <div class="syssim-subhead mt-12">📜 CloudWatch / CloudTrail 即時事件日誌</div>
      <div class="syssim-log-box">${logHtml || '<div class="small muted">等待事件...</div>'}</div>
    `;
  }

  function renderSlaInspector(m) {
    if (mode !== "mission") {
      return `
        <div class="topic-box mb-12">
          <h4>🆓 自由建構沙盒模式</h4>
          <p class="small muted mt-12">目前為自由架構實驗模式，無通關限制。你可以切換上方 4 套標準架構範本、隨意點選畫布節點改參數、拉高流量滑桿或按「🔥 故障注入」觀察真實 AWS 行為與月費變化！</p>
          <button class="btn btn-primary btn-sm mt-12" id="btn-switch-to-mission">🚨 前往 12 大企業救火關卡</button>
        </div>
      `;
    }

    const mission = dataApi().MISSIONS.find(x => x.id === activeMissionId);
    const evalRes = evaluateMissionGoals(mission, m);
    const prog = loadProgress();
    const isPassed = !!prog.passedMissions[mission.id];
    const val = rt.validation;

    return `
      <div class="card-header" style="margin-bottom:8px;">
        <span class="badge ${mission.track === "SAA" ? "badge-blue" : "badge-purple"}">${mission.track} • ${mission.difficulty}</span>
        ${isPassed ? `<span class="badge badge-green">✅ 已通關徽章</span>` : `<span class="badge badge-accent">進行中</span>`}
      </div>
      <h4 style="margin-bottom:6px;">${escapeHtml(mission.title)}</h4>
      <p class="small" style="line-height:1.65; margin-bottom:10px;">${escapeHtml(mission.scenario)}</p>

      <details class="ref-guide-drawer mb-12">
        <summary class="ref-guide-summary">🛠️ 展開架構師排錯提示（建議先看監控與日誌自己推論）</summary>
        <div class="ref-guide-body small">${escapeHtml(mission.hint)}</div>
      </details>

      ${renderMissionGlossaryDrawer(mission)}

      <div class="syssim-subhead">🎯 即時 SLA 驗收條件</div>
      <div class="syssim-sla-list">
        ${evalRes.checks.map(c => `
          <div class="syssim-sla-row ${c.ok ? "ok" : "fail"}">
            <span>${c.ok ? "✅" : "❌"} ${escapeHtml(c.label)}</span>
            <strong>${escapeHtml(c.actual)}</strong>
          </div>
        `).join("")}
      </div>

      ${val && val.active ? `
        <div class="syssim-val-box mt-12">
          <div class="small" style="font-weight:700; color:var(--cyan);">🚀 持續壓力驗收中（${val.ticksPassed} / ${val.ticksRequired} 秒）...</div>
          <div class="progress-track mt-12" style="height:8px;">
            <div class="progress-fill green" style="width:${Math.round((val.ticksPassed / val.ticksRequired) * 100)}%"></div>
          </div>
        </div>
      ` : `
        <div class="btn-row mt-12">
          <button class="btn btn-primary btn-sm" id="btn-run-sla-verify" style="flex:1;">🚀 執行 6 秒持續壓測驗收</button>
          <button class="btn btn-secondary btn-sm" id="btn-reset-mission">↺ 重置關卡</button>
        </div>
      `}
      ${val && val.failedReason ? `<div class="syssim-alert-box mt-12 small">❌ 驗收未通過：${escapeHtml(val.failedReason)}</div>` : ""}
    `;
  }

  // =========================================================
  // Main Render & Dynamic Partial Refresh
  // =========================================================
  function render(container) {
    hostEl = container;
    svgCache = null;
    lastHudHtml = "";
    if (!config) initConfigFromState();

    const api = dataApi();
    const prog = loadProgress();
    const passedCount = Object.keys(prog.passedMissions).length;
    const totalMissions = api.MISSIONS.length;
    const filteredMissions = api.MISSIONS.filter(ms => missionFilter === "ALL" || ms.track === missionFilter);
    if (mode === "mission" && !filteredMissions.some(ms => ms.id === activeMissionId) && filteredMissions.length) {
      activeMissionId = filteredMissions[0].id;
      initConfigFromState();
    }
    const m = rt.lastMetrics || computeMetrics(false);

    container.innerHTML = `
      <div class="syssim-shell">
        <!-- Top Header & Independent Progress Strip -->
        <div class="card syssim-topcard mb-12">
          <div class="syssim-topbar-row">
            <div class="syssim-mode-tabs">
              <button class="btn btn-sm ${mode === "mission" ? "btn-primary" : "btn-secondary"}" id="syssim-mode-mission">🚨 企業救火關卡 (${passedCount}/${totalMissions})</button>
              <button class="btn btn-sm ${mode === "free" ? "btn-primary" : "btn-secondary"}" id="syssim-mode-free">🆓 自由架構沙盒</button>
            </div>

            ${mode === "mission" ? `
              <div class="syssim-filter-pills" role="group" aria-label="篩選關卡證照">
                <button class="syssim-pill-btn ${missionFilter === "ALL" ? "active" : ""}" data-mfilter="ALL">全部 (${totalMissions})</button>
                <button class="syssim-pill-btn ${missionFilter === "SAA" ? "active" : ""}" data-mfilter="SAA">SAA (${api.MISSIONS.filter(x => x.track === "SAA").length})</button>
                <button class="syssim-pill-btn ${missionFilter === "MLA" ? "active" : ""}" data-mfilter="MLA">MLA (${api.MISSIONS.filter(x => x.track === "MLA").length})</button>
              </div>
            ` : ""}

            <div class="syssim-picker-wrap">
              ${mode === "mission" ? `
                <select class="select" id="syssim-mission-select" aria-label="選擇企業救火關卡">
                  ${filteredMissions.map(ms => `
                    <option value="${ms.id}" ${ms.id === activeMissionId ? "selected" : ""}>
                      ${prog.passedMissions[ms.id] ? "✅ " : "🚨 "}[${ms.track}/${ms.difficulty}] ${escapeHtml(ms.title)}
                    </option>
                  `).join("")}
                </select>
              ` : `
                <select class="select" id="syssim-template-select" aria-label="套用標準架構範本">
                  ${api.TEMPLATES.map(tp => `
                    <option value="${tp.id}" ${tp.id === activeTemplateId ? "selected" : ""}>
                      📐 ${escapeHtml(tp.name)} (${tp.badge})
                    </option>
                  `).join("")}
                </select>
              `}
            </div>

            <div class="syssim-indep-badge" title="獨立系統架構師實戰進度，不會更動你原本的 SAA/MLA 完成度百分比">
              🏆 獨立架構徽章：<strong>${passedCount} / ${totalMissions}</strong>
            </div>
          </div>

          <!-- Runtime Controls & Chaos Injection Bar -->
          <div class="syssim-ctrl-bar">
            <div class="syssim-ctrl-group">
              <button class="btn btn-sm ${isRunning ? "btn-secondary" : "btn-primary"}" id="syssim-btn-play">${isRunning ? "⏸ 暫停引擎" : "▶ 啟動模擬"}</button>
              <button class="btn btn-sm btn-secondary" id="syssim-btn-trace">🔍 單筆封包逐跳追蹤</button>
            </div>

            <div class="syssim-rps-control">
              <span class="small muted">基礎流量</span>
              <input type="range" id="syssim-rps-slider" min="100" max="5000" step="100" value="${config.rps}" />
              <strong id="syssim-rps-val" style="min-width:80px; color:var(--cyan);">${config.rps} RPS</strong>
            </div>

            <div class="syssim-chaos-group">
              <span class="small muted" style="font-weight:700;">🔥 故障注入：</span>
              <button class="syssim-chaos-btn ${chaos.az1aDown ? "active" : ""}" data-chaos="az1aDown">💥 炸毀 AZ-1a</button>
              <button class="syssim-chaos-btn ${chaos.rdsPrimaryDown ? "active" : ""}" data-chaos="rdsPrimaryDown">🔌 RDS 主機斷線</button>
              <button class="syssim-chaos-btn ${chaos.ddosAttack ? "active" : ""}" data-chaos="ddosAttack">🛡️ DDoS/SQLi</button>
              <button class="syssim-chaos-btn ${chaos.trafficSpike ? "active" : ""}" data-chaos="trafficSpike">📈 雙11 2.4x爆量</button>
            </div>
          </div>
        </div>

        <!-- Main Workspace Grid: Interactive Topology Canvas (Left) + Inspector (Right) -->
        <div class="syssim-workspace">
          <div class="syssim-canvas-col">
            <!-- Live Status HUD Bar -->
            <div class="syssim-hud-strip" id="syssim-hud-strip">
              ${renderHudHtml(m)}
            </div>

            <!-- Interactive SVG Canvas -->
            <div class="card syssim-canvas-card">
              <div class="syssim-canvas-head">
                <span class="small muted">💡 點擊畫布中任意 AWS 服務節點，即可於右側即時調整設定、權限與備援；所有服務自動對齊標準架構位</span>
                <div class="syssim-legend">
                  <span><i style="background:#10b981;"></i>正常 200</span>
                  <span><i style="background:#38bdf8;"></i>快取命中</span>
                  <span><i style="background:#c084fc;"></i>WAF 攔截</span>
                  <span><i style="background:#ef4444;"></i>錯誤/逾時</span>
                </div>
              </div>
              <div class="syssim-mobile-hint">👆 手機版可左右滑動架構圖，點擊任一節點即可於下方調整參數</div>
              <div class="syssim-svg-wrap" id="syssim-svg-wrap">
                ${renderTopologySvg(m)}
              </div>
            </div>

            <!-- Step-by-step Single Packet Trace Output -->
            <div class="card syssim-trace-card mt-12" id="syssim-trace-panel" ${rt.lastTrace ? "" : "hidden"}>
              ${renderTraceHtml()}
            </div>
          </div>

          <!-- Right Inspector Panel -->
          <aside class="card syssim-inspector">
            <div class="syssim-insp-tabs">
              <button class="syssim-tab-btn ${inspectorTab === "config" ? "active" : ""}" data-itab="config">⚙️ 節點設定</button>
              <button class="syssim-tab-btn ${inspectorTab === "metrics" ? "active" : ""}" data-itab="metrics">📊 監控 & 帳單</button>
              <button class="syssim-tab-btn ${inspectorTab === "sla" ? "active" : ""}" data-itab="sla">🎯 ${mode === "mission" ? "SLA 驗收" : "範本說明"}</button>
            </div>
            <div class="syssim-insp-body" id="syssim-insp-body">
              ${renderInspectorBody(m)}
            </div>
          </aside>
        </div>
      </div>
    `;

    bindEvents();
    startEngine();
  }

  function renderHudHtml(m) {
    return `
      <div class="syssim-hud-pill ${m.availability < 99 ? "bad" : "ok"}">
        <span class="small muted">可用率</span>
        <strong>${m.availability}%</strong>
      </div>
      <div class="syssim-hud-pill ${m.p95Latency > 250 ? "warn" : ""}">
        <span class="small muted">P95 延遲</span>
        <strong>${m.p95Latency} ms</strong>
      </div>
      <div class="syssim-hud-pill">
        <span class="small muted">總流量</span>
        <strong>${m.effectiveRps.toLocaleString()} RPS</strong>
      </div>
      <div class="syssim-hud-pill">
        <span class="small muted">預估月費</span>
        <strong style="color:var(--accent);">$${m.monthlyCost}/月</strong>
      </div>
      <div class="syssim-hud-pill ${m.failNode ? "bad syssim-hud-jump" : (m.secViolations.length ? "warn syssim-hud-jump" : "ok")}" ${m.failNode ? `data-jump-node="${m.failNode}" title="點擊立即跳轉至異常節點設定"` : (m.secViolations.length ? `data-jump-sec="${escapeHtml(m.secViolations[0])}" title="點擊跳轉至資安警示節點"` : "")} style="flex:1; justify-content:flex-start;">
        <span>${m.failNode ? `🔴 ${escapeHtml(m.errorCode)}：${escapeHtml(m.errorReason)} <strong>[點此定位修復 →]</strong>` : (m.secViolations.length ? `🟠 合規警示 (${m.secViolations.length})：${escapeHtml(m.secViolations[0])} <strong>[點此定位 →]</strong>` : "🟢 系統運作健康，所有服務正常回應 200 OK")}</span>
      </div>
    `;
  }

  function inferNodeFromSecurityText(txt) {
    const s = String(txt || "").toLowerCase();
    if (s.includes("waf") || s.includes("ddos")) return "edge";
    if (s.includes("rds") || s.includes("public subnet")) return "database";
    if (s.includes("privatelink") || s.includes("nat")) return "gateway";
    if (s.includes("guardrails") || s.includes("bedrock")) return "ai";
    if (s.includes("security group") || s.includes("https") || s.includes("nacl")) return "network";
    return "network";
  }

  function jumpToNode(nodeId) {
    if (!nodeId || !dataApi().NODE_META[nodeId]) return;
    selectedNode = nodeId;
    inspectorTab = "config";
    if (hostEl) {
      hostEl.querySelectorAll(".syssim-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.itab === "config"));
      refreshInspectorOnly();
      updateTopologySvgInPlace(rt.lastMetrics || computeMetrics(false));
    }
  }

  function renderMissionGlossaryDrawer(mission) {
    const glossary = (window.AWS_PREP.GUIDED && window.AWS_PREP.GUIDED.glossary) || [];
    if (!glossary.length) return "";
    const hay = `${mission.title} ${mission.scenario} ${mission.hint}`.toLowerCase();
    const matched = glossary.filter(item => {
      const keys = [item.term.split("（")[0], ...(item.aliases || [])].filter(k => k && k.length >= 2);
      return keys.some(k => hay.includes(k.toLowerCase()));
    }).slice(0, 10);
    if (!matched.length) return "";
    return `
      <details class="ref-guide-drawer mb-12">
        <summary class="ref-guide-summary">📖 本關卡專有名詞白話解釋（自動偵測 ${matched.length} 個，不劇透答案）</summary>
        <div class="ref-guide-body">
          ${matched.map(g => `<div class="small" style="margin-bottom:6px;"><strong>${escapeHtml(g.term)}</strong>：${escapeHtml(g.plain)}</div>`).join("")}
        </div>
      </details>
    `;
  }

  function renderTraceHtml() {
    if (!rt.lastTrace) return "";
    const tr = rt.lastTrace;
    return `
      <div class="card-header" style="margin-bottom:8px;">
        <strong>🔍 單筆請求逐跳封包追蹤結果：<span style="color:${tr.ok ? "var(--green)" : "var(--red)"};">${escapeHtml(tr.code)}</span></strong>
        <button class="btn btn-secondary btn-sm" id="syssim-close-trace">關閉追蹤</button>
      </div>
      <div class="syssim-trace-hops">
        ${tr.hops.map(hp => `
          <div class="syssim-hop-row hop-${hp.status.toLowerCase()}">
            <span class="syssim-hop-num">Hop ${hp.hop}</span>
            <strong class="syssim-hop-comp">${escapeHtml(hp.comp)}</strong>
            <span class="badge ${hp.status === "PASS" ? "badge-green" : hp.status === "WARN" ? "badge-accent" : "badge-red"}">${hp.status}</span>
            <span class="small muted" style="min-width:58px;">+${hp.ms}ms</span>
            <span class="small" style="flex:1;">${escapeHtml(hp.detail)}</span>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderInspectorBody(m) {
    if (inspectorTab === "config") return renderNodeConfigForm();
    if (inspectorTab === "metrics") return renderMetricsInspector(m);
    return renderSlaInspector(m);
  }

  function refreshLivePanels() {
    if (!hostEl) return;
    const m = rt.lastMetrics || computeMetrics(false);
    const hud = hostEl.querySelector("#syssim-hud-strip");
    if (hud) {
      const nextHud = renderHudHtml(m);
      if (nextHud !== lastHudHtml) {
        hud.innerHTML = nextHud;
        lastHudHtml = nextHud;
      }
    }

    // Patch SVG attributes & text in-place (preserves hover states, pooled particles & zero DOM thrash)
    updateTopologySvgInPlace(m);

    // Update metrics/SLA inspector smoothly without disturbing sliders if user is on config tab
    if (inspectorTab !== "config") {
      const body = hostEl.querySelector("#syssim-insp-body");
      if (body) {
        body.innerHTML = renderInspectorBody(m);
        bindInspectorDynamicButtons();
      }
    }
  }

  function refreshInspectorOnly() {
    if (!hostEl) return;
    const m = rt.lastMetrics || computeMetrics(false);
    const body = hostEl.querySelector("#syssim-insp-body");
    if (body) {
      body.innerHTML = renderInspectorBody(m);
      bindInspectorDynamicButtons();
    }
  }

  // =========================================================
  // Event Binding (delegated on SVG wrap & HUD strip — bound once per render)
  // =========================================================
  function bindSvgNodeClicks() {
    if (!hostEl) return;
    const svgWrap = hostEl.querySelector("#syssim-svg-wrap");
    if (!svgWrap) return;
    ensureSvgCache();
    svgWrap.addEventListener("click", e => {
      const nodeEl = e.target.closest(".syssim-node");
      if (!nodeEl || !nodeEl.dataset.node) return;
      selectedNode = nodeEl.dataset.node;
      inspectorTab = "config";
      hostEl.querySelectorAll(".syssim-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.itab === "config"));
      refreshInspectorOnly();
      updateTopologySvgInPlace(rt.lastMetrics || computeMetrics(false));
    });
  }

  function bindHudJumpClicks() {
    if (!hostEl) return;
    const hud = hostEl.querySelector("#syssim-hud-strip");
    if (!hud) return;
    hud.addEventListener("click", e => {
      const nodeBtn = e.target.closest("[data-jump-node]");
      if (nodeBtn) {
        jumpToNode(nodeBtn.dataset.jumpNode);
        return;
      }
      const secBtn = e.target.closest("[data-jump-sec]");
      if (secBtn) {
        jumpToNode(inferNodeFromSecurityText(secBtn.dataset.jumpSec));
      }
    });
  }

  function bindInspectorDynamicButtons() {
    if (!hostEl) return;
    const body = hostEl.querySelector("#syssim-insp-body");
    if (!body) return;

    body.querySelectorAll("[data-jump-sec]").forEach(btn => {
      btn.addEventListener("click", () => jumpToNode(inferNodeFromSecurityText(btn.dataset.jumpSec)));
    });

    body.querySelectorAll("input[data-cfg-bool]").forEach(inp => {
      inp.addEventListener("change", () => {
        const key = inp.dataset.cfgBool;
        config[key] = inp.checked;
        if (key === "asgEnabled" && inp.checked) {
          rt.liveEc2 = Math.max(config.asgMin, rt.liveEc2);
        }
        rt.validation = null;
        rt.lastMetrics = computeMetrics(false);
        pushLog("INFO", "Config", `已${inp.checked ? "啟用" : "停用"} ${key}`);
        refreshInspectorOnly();
        refreshLivePanels();
      });
    });

    body.querySelectorAll("input[data-cfg-num]").forEach(inp => {
      inp.addEventListener("input", () => {
        const key = inp.dataset.cfgNum;
        config[key] = Number(inp.value);
        if (key === "ec2Instances") rt.liveEc2 = config.ec2Instances;
        if (key === "sagemakerInstances") rt.liveSmGpu = config.sagemakerInstances;
        const strong = inp.closest(".syssim-range")?.querySelector("strong");
        if (strong) strong.textContent = inp.value + strong.textContent.replace(/^[0-9]+/, "");
        rt.lastMetrics = computeMetrics(false);
        refreshLivePanels();
      });
    });

    body.querySelectorAll("button[data-cfg-set]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [k, v] = btn.dataset.cfgSet.split(":");
        config[k] = v;
        rt.validation = null;
        rt.lastMetrics = computeMetrics(false);
        refreshInspectorOnly();
        refreshLivePanels();
      });
    });

    const btnVerify = body.querySelector("#btn-run-sla-verify");
    if (btnVerify) {
      btnVerify.addEventListener("click", () => {
        const mission = dataApi().MISSIONS.find(x => x.id === activeMissionId);
        // Apply required mission chaos during verification!
        chaos = Object.assign({ az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false }, mission.autoChaos || {});
        isRunning = true;
        rt.validation = { active: true, ticksPassed: 0, ticksRequired: 6, failedReason: null };
        pushLog("INFO", "SLA驗收", `開始執行「${mission.title}」6 秒持續壓力驗收...`);
        render(hostEl);
      });
    }

    const btnResetM = body.querySelector("#btn-reset-mission");
    if (btnResetM) {
      btnResetM.addEventListener("click", () => {
        initConfigFromState();
        render(hostEl);
      });
    }

    const btnGoM = body.querySelector("#btn-switch-to-mission");
    if (btnGoM) {
      btnGoM.addEventListener("click", () => {
        mode = "mission";
        inspectorTab = "sla";
        initConfigFromState();
        render(hostEl);
      });
    }
  }

  function bindEvents() {
    if (!hostEl) return;
    bindSvgNodeClicks();
    bindHudJumpClicks();
    bindInspectorDynamicButtons();

    hostEl.querySelectorAll("[data-mfilter]").forEach(btn => {
      btn.addEventListener("click", () => {
        missionFilter = btn.dataset.mfilter;
        const list = dataApi().MISSIONS.filter(ms => missionFilter === "ALL" || ms.track === missionFilter);
        if (list.length && !list.some(ms => ms.id === activeMissionId)) {
          activeMissionId = list[0].id;
          initConfigFromState();
        }
        render(hostEl);
      });
    });

    hostEl.querySelector("#syssim-mode-mission")?.addEventListener("click", () => {
      if (mode === "mission") return;
      mode = "mission";
      inspectorTab = "sla";
      initConfigFromState();
      render(hostEl);
    });

    hostEl.querySelector("#syssim-mode-free")?.addEventListener("click", () => {
      if (mode === "free") return;
      mode = "free";
      inspectorTab = "config";
      initConfigFromState();
      render(hostEl);
    });

    hostEl.querySelector("#syssim-mission-select")?.addEventListener("change", e => {
      activeMissionId = e.target.value;
      inspectorTab = "sla";
      initConfigFromState();
      render(hostEl);
    });

    hostEl.querySelector("#syssim-template-select")?.addEventListener("change", e => {
      activeTemplateId = e.target.value;
      initConfigFromState();
      render(hostEl);
    });

    hostEl.querySelector("#syssim-btn-play")?.addEventListener("click", () => {
      isRunning = !isRunning;
      if (!isRunning && rt.validation && rt.validation.active) {
        rt.validation = { active: false, ticksPassed: 0, ticksRequired: 6, failedReason: "模擬引擎已暫停，請重新執行壓測驗收。" };
        refreshInspectorOnly();
      }
      const btn = hostEl.querySelector("#syssim-btn-play");
      if (btn) {
        btn.textContent = isRunning ? "⏸ 暫停引擎" : "▶ 啟動模擬";
        btn.className = `btn btn-sm ${isRunning ? "btn-secondary" : "btn-primary"}`;
      }
    });

    hostEl.querySelector("#syssim-btn-trace")?.addEventListener("click", () => {
      runSinglePacketTrace();
      const panel = hostEl.querySelector("#syssim-trace-panel");
      if (panel) {
        panel.hidden = false;
        panel.innerHTML = renderTraceHtml();
        panel.querySelector("#syssim-close-trace")?.addEventListener("click", () => {
          rt.lastTrace = null;
          panel.hidden = true;
        });
      }
      refreshLivePanels();
    });

    const closeTr = hostEl.querySelector("#syssim-close-trace");
    if (closeTr) {
      closeTr.addEventListener("click", () => {
        rt.lastTrace = null;
        const p = hostEl.querySelector("#syssim-trace-panel");
        if (p) p.hidden = true;
      });
    }

    const rpsSlider = hostEl.querySelector("#syssim-rps-slider");
    if (rpsSlider) {
      rpsSlider.addEventListener("input", () => {
        config.rps = Number(rpsSlider.value);
        const lbl = hostEl.querySelector("#syssim-rps-val");
        if (lbl) lbl.textContent = `${config.rps} RPS`;
        rt.lastMetrics = computeMetrics(false);
        refreshLivePanels();
      });
    }

    hostEl.querySelectorAll(".syssim-chaos-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.chaos;
        chaos[key] = !chaos[key];
        btn.classList.toggle("active", chaos[key]);
        pushLog(chaos[key] ? "WARN" : "INFO", "Chaos", `${chaos[key] ? "🔥 已注入故障" : "✅ 已解除故障"}：${btn.textContent.trim()}`);
        rt.lastMetrics = computeMetrics(false);
        refreshLivePanels();
      });
    });

    hostEl.querySelectorAll(".syssim-tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        inspectorTab = btn.dataset.itab;
        hostEl.querySelectorAll(".syssim-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.itab === inspectorTab));
        refreshInspectorOnly();
      });
    });
  }

  // =========================================================
  // Real-Time Tick Loop & Zero-DOM-Thrash Pooled Particle Animator
  // =========================================================
  function onTick() {
    if (!hostEl || !document.body.contains(hostEl)) {
      stopEngine();
      return;
    }
    if (!isRunning || document.hidden) return;

    rt.tickCount += 1;
    const m = computeMetrics(true);
    rt.lastMetrics = m;

    rt.history.push({ avail: m.availability, p95: m.p95Latency, load: m.overallLoad, rps: m.effectiveRps });
    if (rt.history.length > 26) rt.history.shift();

    // Handle active SLA validation test
    if (rt.validation && rt.validation.active && mode === "mission") {
      const mission = dataApi().MISSIONS.find(x => x.id === activeMissionId);
      const evalRes = evaluateMissionGoals(mission, m);
      if (evalRes.allOk) {
        rt.validation.ticksPassed += 1;
        if (rt.validation.ticksPassed >= rt.validation.ticksRequired) {
          rt.validation.active = false;
          saveMissionPassed(mission.id, m);
          pushLog("INFO", "SLA驗收", `🎉 恭喜通關「${mission.title}」！已解鎖獨立系統架構師徽章。`);
          if (window.AWS_PREP.App && window.AWS_PREP.App.toast) {
            window.AWS_PREP.App.toast(`🎉 壓測驗收成功！已獲得「${mission.title}」獨立徽章！`);
          }
          render(hostEl);
          return;
        }
      } else {
        const firstFail = evalRes.checks.find(c => !c.ok);
        rt.validation.active = false;
        rt.validation.failedReason = firstFail ? `${firstFail.label}（目前：${firstFail.actual}）` : "尚未達標";
        pushLog("ERR", "SLA驗收", `驗收失敗：${rt.validation.failedReason}`);
      }
    }

    refreshLivePanels();
  }

  function spawnParticles(m) {
    if (particles.length >= PARTICLE_POOL_SIZE) return;
    // Choose path sequence based on live traffic state
    const r = Math.random();
    if (chaos.ddosAttack && r < 0.25) {
      particles.push({
        route: config.wafEnabled ? ["path-user-edge"] : ["path-user-edge", "path-edge-net", "path-net-comp"],
        seg: 0,
        t: 0,
        speed: 1.5,
        color: config.wafEnabled ? "#c084fc" : "#ef4444"
      });
      return;
    }
    if (config.cloudfrontEnabled && r < 0.45) {
      particles.push({
        route: ["path-user-edge"],
        seg: 0,
        t: 0,
        speed: 1.8,
        color: "#38bdf8"
      });
      return;
    }

    const seq = ["path-user-edge", "path-edge-net"];
    if (m.failNode === "network") {
      particles.push({ route: seq, seg: 0, t: 0, speed: 1.35, color: "#ef4444" });
      return;
    }
    seq.push("path-net-comp");
    if (m.failNode === "compute") {
      particles.push({ route: seq, seg: 0, t: 0, speed: 1.35, color: "#ef4444" });
      return;
    }

    if (config.workloadType === "ml-inference" || config.workloadType === "genai-rag") {
      if (config.elasticacheEnabled && Math.random() < 0.35) {
        seq.push("path-comp-cache");
        particles.push({ route: seq, seg: 0, t: 0, speed: 1.45, color: "#38bdf8" });
      } else {
        seq.push("path-comp-ai");
        particles.push({ route: seq, seg: 0, t: 0, speed: 1.3, color: m.failNode ? "#ef4444" : "#10b981" });
      }
    } else if (config.workloadType === "s3-heavy") {
      seq.push("path-comp-gw", "path-gw-s3");
      particles.push({ route: seq, seg: 0, t: 0, speed: 1.35, color: m.failNode ? "#ef4444" : "#10b981" });
    } else {
      if (config.elasticacheEnabled && Math.random() < 0.42) {
        seq.push("path-comp-cache");
        particles.push({ route: seq, seg: 0, t: 0, speed: 1.5, color: "#38bdf8" });
      } else if (config.sqsEnabled && Math.random() < 0.3) {
        seq.push("path-comp-sqs");
        particles.push({ route: seq, seg: 0, t: 0, speed: 1.35, color: "#ff9900" });
      } else {
        seq.push("path-comp-db");
        particles.push({ route: seq, seg: 0, t: 0, speed: 1.35, color: m.failNode ? "#ef4444" : "#10b981" });
      }
    }
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function animateParticles(ts) {
    if (!hostEl || !document.body.contains(hostEl)) {
      stopEngine();
      return;
    }

    if (document.hidden) {
      lastRafTs = 0;
      rafId = requestAnimationFrame(animateParticles);
      return;
    }

    if (lastParticleDrawTs && (ts - lastParticleDrawTs) < PARTICLE_FRAME_MS) {
      rafId = requestAnimationFrame(animateParticles);
      return;
    }
    lastParticleDrawTs = ts;

    const dt = lastRafTs ? Math.min(0.08, (ts - lastRafTs) / 1000) : 0.033;
    lastRafTs = ts;

    const c = ensureSvgCache();
    if (c && c.ctx) {
      const ctx = c.ctx;
      ctx.clearRect(0, 0, SIM_VB_W, SIM_VB_H);
      const m = rt.lastMetrics || computeMetrics(false);

      // Subtle breathing alert ring for any failing node (painted on Canvas = 0 SVG repaints!)
      if (m && m.nodeHealth) {
        const pulse = 0.35 + 0.50 * (0.5 + 0.5 * Math.sin(ts * 0.0045));
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(3)})`;
        ctx.lineWidth = 3.2;
        const nh = m.nodeHealth;
        for (const id in SIM_NODE_RECTS) {
          if (nh[id] === "fail") {
            const r = SIM_NODE_RECTS[id];
            drawRoundedRectPath(ctx, r[0] - 1.5, r[1] - 1.5, r[2] + 3, r[3] + 3, 11);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (isRunning) {
        if (Math.random() < Math.min(0.50, 0.14 + m.effectiveRps / 7500)) {
          spawnParticles(m);
        }

        const alive = [];
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.t += dt * p.speed;
          if (p.t >= 1) {
            p.t = 0;
            p.seg += 1;
          }
          if (p.seg >= p.route.length) continue;
          const pt = evalPathPoint(p.route[p.seg], p.t);
          if (!pt) continue;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4.3, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.94;
          ctx.fill();
          alive.push(p);
        }
        ctx.globalAlpha = 1;
        particles = alive;
      }
    }

    rafId = requestAnimationFrame(animateParticles);
  }

  function startEngine() {
    stopEngine();
    tickTimer = setInterval(onTick, 900);
    lastRafTs = 0;
    lastParticleDrawTs = 0;
    rafId = requestAnimationFrame(animateParticles);
  }

  function stopEngine() {
    if (tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    svgCache = null;
  }

  function getLiveContext() {
    const api = dataApi();
    const prog = loadProgress();
    const m = rt.lastMetrics || (config ? computeMetrics(false) : null);
    const mission = mode === "mission" && api ? api.MISSIONS.find(x => x.id === activeMissionId) : null;
    return {
      mode,
      activeMission: mission ? { id: mission.id, title: mission.title, track: mission.track, difficulty: mission.difficulty } : null,
      passedCount: Object.keys(prog.passedMissions).length,
      totalMissions: api ? api.MISSIONS.length : 12,
      selectedNode,
      metrics: m,
      chaos: Object.assign({}, chaos)
    };
  }

  return {
    render,
    stopEngine,
    getLiveContext,
    jumpToNode
  };
})();
