window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.SYS_SIM_DATA = (function () {
  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Canonical baseline architecture state (all toggles cleanly mapped to fixed architectural slots)
  const BASE_CONFIG = {
    workloadType: "web", // "web" | "s3-heavy" | "ml-inference" | "genai-rag"
    rps: 600,
    // Edge tier
    route53HealthCheck: true,
    cloudfrontEnabled: false,
    cloudfrontCachePct: 65,
    wafEnabled: false,
    // Network & VPC tier
    naclEphemeralOpen: true,
    albMultiAz: true,
    natGatewayEnabled: true,
    s3GatewayEndpoint: false,
    privateLinkEnabled: false,
    sgStrictChain: true, // true = ALB->App->DB strict SG chain; false = 0.0.0.0/0 exposed
    // Compute tier
    computeMode: "ec2", // "ec2" | "lambda"
    ec2MultiAz: true,
    ec2Instances: 2,
    asgEnabled: false,
    asgMin: 2,
    asgMax: 8,
    asgTargetCpu: 70,
    lambdaConcurrency: 400,
    sqsEnabled: false,
    // IAM Role attached to compute
    iamS3Read: true,
    iamDynamoWrite: true,
    iamKmsDecrypt: true,
    iamBedrockInvoke: true,
    enforceHttpsOnly: true,
    // Data tier
    elasticacheEnabled: false,
    rdsEnabled: true,
    rdsPublicSubnet: false,
    rdsMultiAz: false,
    rdsReadReplicas: 0,
    dynamodbEnabled: false,
    dynamodbMode: "on-demand", // "on-demand" | "provisioned-low"
    s3Enabled: true,
    // AI / ML tier (MLA-C02)
    sagemakerEnabled: false,
    sagemakerInstances: 1,
    sagemakerAutoScale: false,
    sagemakerMaxInstances: 6,
    bedrockEnabled: false,
    bedrockGuardrails: false
  };

  function makeConfig(overrides) {
    return Object.assign(clone(BASE_CONFIG), overrides || {});
  }

  // 4 Free-Sandbox Architecture Templates
  const TEMPLATES = [
    {
      id: "blank",
      name: "基礎單層起步 VPC",
      badge: "自由組裝",
      desc: "最精簡的單 AZ EC2 + 單 AZ RDS 基礎架構，適合從零一步步點選開啟服務並測試爆量或機房故障。",
      config: makeConfig({
        workloadType: "web",
        rps: 400,
        albMultiAz: false,
        ec2MultiAz: false,
        ec2Instances: 1,
        asgEnabled: false,
        rdsMultiAz: false
      })
    },
    {
      id: "three-tier",
      name: "標準三層高可用電商（SAA）",
      badge: "SAA 黃金範本",
      desc: "CloudFront + WAF + 跨 AZ ALB/ASG + ElastiCache Redis + Multi-AZ RDS + Read Replica + 免費 S3 Gateway Endpoint。",
      config: makeConfig({
        workloadType: "web",
        rps: 2400,
        cloudfrontEnabled: true,
        cloudfrontCachePct: 70,
        wafEnabled: true,
        albMultiAz: true,
        natGatewayEnabled: true,
        s3GatewayEndpoint: true,
        sgStrictChain: true,
        ec2MultiAz: true,
        ec2Instances: 3,
        asgEnabled: true,
        asgMin: 2,
        asgMax: 8,
        sqsEnabled: true,
        elasticacheEnabled: true,
        rdsEnabled: true,
        rdsMultiAz: true,
        rdsReadReplicas: 1
      })
    },
    {
      id: "serverless",
      name: "無伺服器事件驅動 API（SAA）",
      badge: "Serverless",
      desc: "CloudFront + WAF + Lambda 高併發運算 + SQS 削峰佇列 + DynamoDB On-Demand + S3，免管理主機且極致省錢。",
      config: makeConfig({
        workloadType: "web",
        rps: 1800,
        cloudfrontEnabled: true,
        cloudfrontCachePct: 60,
        wafEnabled: true,
        natGatewayEnabled: false,
        s3GatewayEndpoint: true,
        computeMode: "lambda",
        lambdaConcurrency: 1000,
        sqsEnabled: true,
        rdsEnabled: false,
        dynamodbEnabled: true,
        dynamodbMode: "on-demand",
        s3Enabled: true
      })
    },
    {
      id: "ml-rag",
      name: "企業 AI 推論與私網 RAG（MLA）",
      badge: "MLA 黃金範本",
      desc: "WAF + PrivateLink 隔離 + SageMaker Auto-Scaling GPU Endpoint + Amazon Bedrock Guardrails + KMS 加密。",
      config: makeConfig({
        workloadType: "genai-rag",
        rps: 1200,
        cloudfrontEnabled: true,
        cloudfrontCachePct: 45,
        wafEnabled: true,
        natGatewayEnabled: false,
        s3GatewayEndpoint: true,
        privateLinkEnabled: true,
        ec2MultiAz: true,
        ec2Instances: 2,
        asgEnabled: true,
        sqsEnabled: true,
        elasticacheEnabled: true,
        rdsEnabled: false,
        dynamodbEnabled: true,
        dynamodbMode: "on-demand",
        s3Enabled: true,
        sagemakerEnabled: true,
        sagemakerInstances: 2,
        sagemakerAutoScale: true,
        sagemakerMaxInstances: 6,
        bedrockEnabled: true,
        bedrockGuardrails: true
      })
    }
  ];

  // 6 Enterprise Disaster & Architecture Rescue Missions (Strictly Anti-Spoiler!)
  const MISSIONS = [
    {
      id: "sys-saa-1",
      track: "SAA",
      difficulty: "入門",
      title: "關卡 1：電商雙 11 爆量搶購（502 崩潰救援）",
      scenario: "電商平台即將迎來雙 11 搶購尖峰，目前瞬時湧入 3,600 RPS 請求，網站正狂噴 502 Bad Gateway 且回應延遲飆破 1.5 秒。管理層要求在不超出每月 $460 預算前提下，透過快取分流、彈性擴展或佇列緩衝，讓系統穩定撐過爆量壓測。",
      hint: "架構師提示：(1) 開啟 CloudFront 邊緣快取可先擋掉 65% 靜態與商品頁讀取；(2) 開啟 ElastiCache Redis 減輕 RDS 讀取壓力，並為 EC2 開啟 Auto Scaling（跨雙 AZ）或搭配 SQS 削峰；(3) 留意預算上限 $460，避免開過多不必要的常駐實例。",
      initialConfig: makeConfig({
        workloadType: "web",
        rps: 3600,
        cloudfrontEnabled: false,
        wafEnabled: false,
        albMultiAz: true,
        ec2MultiAz: false,
        ec2Instances: 1,
        asgEnabled: false,
        asgMin: 1,
        asgMax: 6,
        sqsEnabled: false,
        elasticacheEnabled: false,
        rdsEnabled: true,
        rdsMultiAz: false,
        rdsReadReplicas: 0
      }),
      autoChaos: { trafficSpike: false, az1aDown: false, rdsPrimaryDown: false, ddosAttack: false },
      sla: {
        minAvailability: 99.0,
        maxP95Latency: 180,
        maxMonthlyCost: 460,
        max403Rate: 0.5,
        requireZeroSecViolations: false,
        requireNoAzOutageDrop: false,
        requireFreeS3Private: false,
        requirePrivateLink: false,
        requireGuardrails: false
      }
    },
    {
      id: "sys-saa-2",
      track: "SAA",
      difficulty: "中級",
      title: "關卡 2：AZ-1a 機房斷電高可用演習",
      scenario: "金融服務即將進行年度災難復原演習，演練期間系統將強制切斷整個 AZ-1a 可用區的電力與網路連線。目前系統在 AZ-1a 斷線瞬間就會全面中斷（可用率跌至 0%）。請在每月 $480 預算內改造架構，確保即使 AZ-1a 整個機房失聯，全站仍維持 ≥ 99.5% 可用率且零資料中斷。",
      hint: "架構師提示：高可用（Multi-AZ）不能有任何單點故障！檢查這 3 處：(1) ALB 啟用跨 AZ 路由；(2) EC2 / ASG 啟用跨 AZ 部署（至少 2 台分散於 AZ-1a 與 AZ-1b）；(3) RDS 開啟 Multi-AZ 自動 Failover，當 AZ-1a 主節點斷線時會自動切到 AZ-1b Standby。",
      initialConfig: makeConfig({
        workloadType: "web",
        rps: 1400,
        cloudfrontEnabled: true,
        cloudfrontCachePct: 50,
        albMultiAz: false,
        ec2MultiAz: false,
        ec2Instances: 2,
        asgEnabled: false,
        rdsEnabled: true,
        rdsMultiAz: false,
        rdsReadReplicas: 0,
        elasticacheEnabled: false
      }),
      autoChaos: { az1aDown: true, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false },
      sla: {
        minAvailability: 99.5,
        maxP95Latency: 220,
        maxMonthlyCost: 480,
        max403Rate: 0.5,
        requireZeroSecViolations: false,
        requireNoAzOutageDrop: true,
        requireFreeS3Private: false,
        requirePrivateLink: false,
        requireGuardrails: false
      }
    },
    {
      id: "sys-saa-3",
      track: "SAA",
      difficulty: "中級",
      title: "關卡 3：天價 NAT 帳單＋跨服務 403 排錯",
      scenario: "資料處理後端每秒需從私有物件儲存讀取大量報表（2,200 RPS）。營運團隊發現兩大異常：(1) 應用程式不斷噴出 403 AccessDenied 錯誤導致服務完全不可用；(2) 每月網路流量處理費竟飆破 $300 以上！請找出權限缺口並優化私網存取路徑，將月費壓低至 $240 以內且完全消除 403 錯誤。",
      hint: "架構師提示：(1) 點選「運算層 EC2」檢查掛載的 IAM Role，補回缺少的 s3:GetObject 與 kms:Decrypt 權限；(2) 點選「網路閘道 NAT / Endpoint」，啟用免費的 S3 Gateway Endpoint 並關閉不需要的昂貴 NAT Gateway（若只存取 S3 即可省下每小時與每 GB 資料處理費！）。",
      initialConfig: makeConfig({
        workloadType: "s3-heavy",
        rps: 2200,
        cloudfrontEnabled: false,
        albMultiAz: true,
        natGatewayEnabled: true,
        s3GatewayEndpoint: false,
        ec2MultiAz: true,
        ec2Instances: 2,
        asgEnabled: true,
        iamS3Read: false,
        iamKmsDecrypt: false,
        rdsEnabled: false,
        s3Enabled: true
      }),
      autoChaos: { az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false },
      sla: {
        minAvailability: 99.5,
        maxP95Latency: 160,
        maxMonthlyCost: 240,
        max403Rate: 0.0,
        requireZeroSecViolations: false,
        requireNoAzOutageDrop: false,
        requireFreeS3Private: true,
        requirePrivateLink: false,
        requireGuardrails: false
      }
    },
    {
      id: "sys-saa-4",
      track: "SAA",
      difficulty: "進階",
      title: "關卡 4：DDoS ＋ SQLi 惡意攻擊防禦戰",
      scenario: "資安監控中心拉響紅色警報：外部殭屍網路正對網站發動大量 HTTP 洪水（DDoS）與 SQL Injection 攻擊，同時弱點掃描發現關聯式資料庫暴露於公有網段且防火牆來源過於寬鬆（0.0.0.0/0），並允許明文 HTTP 傳輸。請立即封堵所有資安破口、攔截 100% 惡意攻擊，並維持正常用戶 ≥ 99% 可用率。",
      hint: "架構師提示：依「縱深防禦（Defense in Depth）」逐層收緊：(1) 邊緣層開啟 AWS WAF（可搭 CloudFront 吸收流量）；(2) 網路層開啟嚴格三層 Security Group 鏈（ALB → App → DB）並強制 HTTPS 加密傳輸；(3) 資料層將 RDS 移回 Private Subnet，徹底隔絕公網直連。",
      initialConfig: makeConfig({
        workloadType: "web",
        rps: 1800,
        cloudfrontEnabled: false,
        wafEnabled: false,
        albMultiAz: true,
        sgStrictChain: false,
        enforceHttpsOnly: false,
        ec2MultiAz: true,
        ec2Instances: 2,
        asgEnabled: true,
        rdsEnabled: true,
        rdsPublicSubnet: true,
        rdsMultiAz: true
      }),
      autoChaos: { ddosAttack: true, az1aDown: false, rdsPrimaryDown: false, trafficSpike: false },
      sla: {
        minAvailability: 99.0,
        maxP95Latency: 200,
        maxMonthlyCost: 520,
        max403Rate: 0.5,
        requireZeroSecViolations: true,
        requireNoAzOutageDrop: false,
        requireFreeS3Private: false,
        requirePrivateLink: false,
        requireGuardrails: false
      }
    },
    {
      id: "sys-mla-1",
      track: "MLA",
      difficulty: "中級",
      title: "關卡 5：AI 推論 API 爆量延遲救援（MLA）",
      scenario: "影像辨識與推薦模型上線後，尖峰期每秒湧入 1,800 筆推論請求。目前單台 GPU 推論實例已嚴重過載，P95 延遲飆破 1,800ms 且大量請求逾時（504）。然而 GPU 機器昂貴，主管設下每月總費用上限 $960。請善用彈性擴展、快取重複推論結果或非同步緩衝，同時達標低延遲與預算控制。",
      hint: "架構師提示：每台常駐 GPU 都很貴（$240/台），直接開 5 台會爆預算！最佳解法：(1) 開啟 ElastiCache Redis 或 CloudFront 快取重複特徵的熱門推論結果；(2) 啟用 SageMaker Endpoint Auto Scaling（搭配 SQS 緩衝尖峰），讓系統自動動態擴充到剛好夠用的 GPU 台數即可壓低延遲又省錢。",
      initialConfig: makeConfig({
        workloadType: "ml-inference",
        rps: 1800,
        cloudfrontEnabled: false,
        albMultiAz: true,
        ec2MultiAz: true,
        ec2Instances: 2,
        asgEnabled: true,
        sqsEnabled: false,
        elasticacheEnabled: false,
        rdsEnabled: false,
        s3Enabled: true,
        s3GatewayEndpoint: true,
        sagemakerEnabled: true,
        sagemakerInstances: 1,
        sagemakerAutoScale: false,
        sagemakerMaxInstances: 5,
        bedrockEnabled: false
      }),
      autoChaos: { az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false },
      sla: {
        minAvailability: 99.0,
        maxP95Latency: 260,
        maxMonthlyCost: 960,
        max403Rate: 0.5,
        requireZeroSecViolations: false,
        requireNoAzOutageDrop: false,
        requireFreeS3Private: false,
        requirePrivateLink: false,
        requireGuardrails: false
      }
    },
    {
      id: "sys-mla-2",
      track: "MLA",
      difficulty: "進階",
      title: "關卡 6：企業私網 RAG 知識庫資安合規（MLA）",
      scenario: "法務稽核部門抽查企業內部生成式 AI（RAG）問答系統，開出三項重大缺失：(1) 應用程式呼叫基礎模型與金鑰服務竟然走公網 NAT，未達成私網隔離；(2) 模型回應未過濾使用者輸入的身分證字號（PII）與惡意 Prompt Injection；(3) 應用程式因缺權限無法解密知識庫或呼叫模型。請全面修復合規缺失並維持 ≥ 99.5% 可用率。",
      hint: "架構師提示：(1) 網路層開啟 VPC PrivateLink（Interface Endpoint）＋ 免費 S3 Gateway Endpoint，確保 Bedrock / KMS / S3 流量 100% 不經公網；(2) 運算層 IAM Role 補齊 bedrock:InvokeModel 與 kms:Decrypt；(3) AI 層點選 Amazon Bedrock 開啟 Guardrails 攔截 PII 與注入攻擊。",
      initialConfig: makeConfig({
        workloadType: "genai-rag",
        rps: 900,
        cloudfrontEnabled: false,
        wafEnabled: true,
        albMultiAz: true,
        natGatewayEnabled: true,
        s3GatewayEndpoint: false,
        privateLinkEnabled: false,
        sgStrictChain: true,
        ec2MultiAz: true,
        ec2Instances: 2,
        asgEnabled: true,
        iamS3Read: true,
        iamKmsDecrypt: false,
        iamBedrockInvoke: false,
        rdsEnabled: false,
        dynamodbEnabled: true,
        dynamodbMode: "on-demand",
        s3Enabled: true,
        sagemakerEnabled: false,
        bedrockEnabled: true,
        bedrockGuardrails: false
      }),
      autoChaos: { az1aDown: false, rdsPrimaryDown: false, ddosAttack: false, trafficSpike: false },
      sla: {
        minAvailability: 99.5,
        maxP95Latency: 280,
        maxMonthlyCost: 500,
        max403Rate: 0.0,
        requireZeroSecViolations: true,
        requireNoAzOutageDrop: false,
        requireFreeS3Private: true,
        requirePrivateLink: true,
        requireGuardrails: true
      }
    }
  ];

  // Standardized architectural node metadata for click-to-inspect & quick-toggle catalog
  const NODE_META = {
    edge: {
      id: "edge",
      title: "Edge 邊緣層（Route 53 / CloudFront / WAF）",
      short: "CloudFront / WAF",
      category: "邊緣加速與防禦",
      desc: "負責全球 DNS 路由、邊緣節點快取（直接擋掉 50–80% 讀取流量）與第 7 層 WAF 防火牆（阻擋 DDoS / SQLi / XSS）。"
    },
    network: {
      id: "network",
      title: "VPC 網路與安全層（IGW / NACL / ALB / SG）",
      short: "ALB / NACL / SG",
      category: "入口流量與防火牆",
      desc: "管理網際網路閘道、無狀態 NACL（含 Ephemeral Port 回程埠）、跨 AZ 負載平衡器 ALB 與有狀態三層 Security Group 鏈。"
    },
    gateway: {
      id: "gateway",
      title: "私網出站層（NAT / S3 Endpoint / PrivateLink）",
      short: "NAT / Endpoints",
      category: "私網存取與省錢關鍵",
      desc: "決定 Private Subnet 如何連到 S3、KMS 與 Bedrock。NAT Gateway 按小時＋每 GB 收費；S3 Gateway Endpoint 完全免費 ($0) 且走 AWS 私網。"
    },
    compute: {
      id: "compute",
      title: "運算與權限層（EC2+ASG / Lambda / IAM Role）",
      short: "EC2 / ASG / Lambda",
      category: "核心運算與 IAM",
      desc: "實際執行應用程式的運算層。可切換 EC2 Auto Scaling（跨 AZ 自動增減主機）或 Serverless Lambda，並掛載最小權限 IAM Role。"
    },
    queue: {
      id: "queue",
      title: "非同步削峰層（Amazon SQS）",
      short: "Amazon SQS",
      category: "解耦與尖峰緩衝",
      desc: "當瞬間流量暴衝時，先將寫入與重度任務排進佇列緩衝，讓後端運算與資料庫依消化速度平滑處理，避免 502 雪崩。"
    },
    cache: {
      id: "cache",
      title: "記憶體快取層（ElastiCache Redis）",
      short: "ElastiCache Redis",
      category: "毫秒級讀取加速",
      desc: "把熱門查詢結果放在微秒級記憶體中，大幅降低 RDS 資料庫 CPU 負載與重複 AI 推論延遲。"
    },
    database: {
      id: "database",
      title: "資料庫層（RDS Multi-AZ / DynamoDB）",
      short: "RDS / DynamoDB",
      category: "結構化與 NoSQL 儲存",
      desc: "RDS Multi-AZ 在主機房斷電時自動 Failover 至另一可用區 Standby；Read Replica 可分攤讀取；DynamoDB On-Demand 自動因應爆量。"
    },
    storage: {
      id: "storage",
      title: "物件儲存層（Amazon S3 + KMS）",
      short: "Amazon S3",
      category: "資料湖與靜態資源",
      desc: "11 個 9 耐用度的雲端大倉庫，存放靜態檔案、報表與 ML 訓練資料，存取時受 IAM Role、KMS 金鑰與 HTTPS 強制規範保護。"
    },
    ai: {
      id: "ai",
      title: "AI / ML 服務層（SageMaker AI / Bedrock）",
      short: "SageMaker / Bedrock",
      category: "MLA 深度學習與生成式 AI",
      desc: "SageMaker Endpoint 提供自訂模型 GPU 推論與 Auto Scaling；Amazon Bedrock 提供託管基礎模型，搭配 Guardrails 攔截 PII 與 Prompt Injection。"
    }
  };

  return {
    BASE_CONFIG,
    makeConfig,
    clone,
    TEMPLATES,
    MISSIONS,
    NODE_META
  };
})();
