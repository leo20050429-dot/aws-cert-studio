window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.Assistant = (function () {
  let isOpen = false;
  let activeTab = "context"; // "context" | "cheat" | "chat" | "radar"
  let activeCheatCat = "network";
  let orbRafId = null;
  let orbStartTs = 0;
  let chatHistory = [
    {
      role: "bot",
      html: "👋 嗨！我是你的 <strong>AWS 學習小助手</strong>（100% 離線可用、零費用）。<br/>點下方快捷問題或直接輸入任何 AWS 術語、HTTP 錯誤碼（如 <code>504</code>、<code>403</code>、<code>429</code>）或架構比較，我會立刻給你重點整理！"
    }
  ];

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Curated High-Frequency AWS Decision Matrices (Zero-Spoiler Exam Reference)
  const CHEAT_SHEETS = {
    network: {
      label: "🌐 網路 / VPC",
      items: [
        { q: "Private Subnet 存取 S3 / DynamoDB 要 $0 且走私網", a: "Gateway VPC Endpoint（完全免費，寫入 Route Table）" },
        { q: "Private Subnet 呼叫 Bedrock / KMS / ECR 不走公網", a: "Interface VPC Endpoint（AWS PrivateLink，走 ENI 私網 IP）" },
        { q: "Private Subnet 單向連外下載套件更新（不可被外網連入）", a: "NAT Gateway（務必建在 Public Subnet，Private RT 指向它）" },
        { q: "50 個以上 VPC 互連＋接回地端機房", a: "AWS Transit Gateway（中心輻射 Hub-and-Spoke，避免網狀 Peering）" },
        { q: "專線連線地端＋法規強制傳輸層加密", a: "Direct Connect 疊加 IPSec Site-to-Site VPN 或 MACsec" },
        { q: "SG vs. NACL 關鍵差別", a: "SG 作用於實例、有狀態（自動放行回程）、只有 Allow；NACL 作用於子網、無狀態（Outbound 須開 Ephemeral 1024–65535）、支援 Explicit Deny" }
      ]
    },
    storage: {
      label: "📦 儲存與快取",
      items: [
        { q: "海量靜態檔 / 圖片 / 資料湖 / 11 個 9 耐用度", a: "Amazon S3（7 年冷備份用 Glacier Deep Archive）" },
        { q: "不公開 S3 卻要透過全球 CDN 加速並強制 HTTPS", a: "CloudFront + OAC (Origin Access Control) + Redirect HTTP to HTTPS" },
        { q: "多台 Linux EC2 同時掛載共享檔案系統 (POSIX/NFS)", a: "Amazon EFS（跨 AZ 自動擴容）；Windows 共享選 FSx for Windows" },
        { q: "單台 EC2 高 IOPS 塊狀硬碟", a: "Amazon EBS（gp3 性價比高、io2 極致 IOPS，限單一 AZ）" },
        { q: "毫秒級讀取快取 / Session 共享 / 減輕 DB 壓力", a: "Amazon ElastiCache (Redis / Valkey)；DynamoDB 專屬微秒快取選 DAX" }
      ]
    },
    database: {
      label: "🗄️ 資料庫",
      items: [
        { q: "關聯式資料庫高可用、主機房斷電自動切換", a: "RDS Multi-AZ（同步複寫至另一 AZ Standby，自動 Failover，不可讀 Standby）" },
        { q: "關聯式資料庫讀取查詢太多、報表分流", a: "RDS Read Replica（非同步複寫，可跨區，專門分攤 Read 壓力）" },
        { q: "免預估流量、瞬間暴衝 50 倍的鍵值 NoSQL", a: "DynamoDB On-Demand (PAY_PER_REQUEST) + PITR 時間點復原" },
        { q: "直接對 S3 Parquet 跑無伺服器 SQL（按掃描量計費）", a: "Amazon Athena（搭配 Glue Data Catalog 與 Parquet 欄式壓縮最省錢）" },
        { q: "社交人脈、防詐欺多層關聯查詢", a: "Amazon Neptune（全託管圖形資料庫）" }
      ]
    },
    compute: {
      label: "⚙️ 運算與解耦",
      items: [
        { q: "流量波動大、須跨 AZ 高可用 Web 層", a: "Multi-AZ ALB + Auto Scaling Group（按 CPU / 請求數自動擴縮）" },
        { q: "可容忍中斷的批次轉檔／ML 訓練，最高省 90%", a: "EC2 Spot Instances（或 SageMaker Managed Spot + Checkpointing）" },
        { q: "事件驅動、免管主機、單次執行 15 分鐘內", a: "AWS Lambda（超過併發會 429，前端加 SQS 削峰保護）" },
        { q: "嚴格順序＋防重複扣款的訂單解耦佇列", a: "Amazon SQS FIFO（.fifo 結尾＋Content-based deduplication）" },
        { q: "一則訊息同時廣播推播給多個下游系統 (Fan-out)", a: "Amazon SNS Topic → 訂閱多個獨立 SQS 佇列" }
      ]
    },
    security: {
      label: "🛡️ 資安 / IAM",
      items: [
        { q: "IAM 權限判定黃金法則", a: "Explicit Deny 永遠最高優先 ＞ Explicit Allow ＞ Implicit Deny（預設全拒）" },
        { q: "S3 Resource 寫 bucket vs bucket/*", a: "ListBucket 等「桶子層」動作要寫 arn:aws:s3:::bucket；Get/Put/DeleteObject 等「物件層」要寫 arn:aws:s3:::bucket/*" },
        { q: "強制 S3 只走 HTTPS、拒絕明文 HTTP", a: "Bucket Policy 寫 Effect: Deny + Bool { aws:SecureTransport: false }" },
        { q: "EC2 免開 SSH 22 埠、免跳板機安全維運", a: "IAM Role 附加 AmazonSSMManagedInstanceCore，改用 Systems Manager Session Manager" },
        { q: "阻擋 DDoS (L7) / SQLi / XSS 惡意網頁攻擊", a: "AWS WAF（掛於 CloudFront 或 ALB）；L3/L4 大規模 DDoS 用 AWS Shield" }
      ]
    },
    mla: {
      label: "🤖 MLA 深度學習",
      items: [
        { q: "超大檔 (>25MB)、耗時 >60s、GPU、夜間縮至 0 台", a: "SageMaker Asynchronous Inference（非同步推論）" },
        { q: "離線整批預測不需常駐端點", a: "SageMaker Batch Transform" },
        { q: "高併發 Transformer 線上推論降本", a: "AWS Inferentia2 (Inf2) + Neuron SDK（訓練降本選 Trainium）" },
        { q: "超大 LLM 單張 GPU 顯存 CUDA OOM", a: "Model Parallelism / FSDP（切分權重跨卡）；單卡放得下才用 Data Parallelism" },
        { q: "免重訓讓 AI 查企業最新文件並附出處", a: "Amazon Bedrock Knowledge Bases (RAG) + OpenSearch Serverless" },
        { q: "遮罩 PII 個資、擋 Prompt Injection 與幻覺", a: "Amazon Bedrock Guardrails（含 Contextual Grounding 查核）" }
      ]
    }
  };

  // Curated Deep Q&A Knowledge Base for Instant Chat
  const QA_KB = [
    {
      keys: ["504", "timeout", "逾時", "nacl", "ephemeral"],
      title: "🔍 504 Gateway Timeout 常見 3 大排查方向",
      body: "1. <strong>無狀態 NACL</strong>：確認 Outbound 是否放行 <code>1024–65535</code> (Ephemeral Port)，封鎖會導致封包進得來出不去。<br/>2. <strong>Private Subnet 缺出站路由</strong>：存取 S3 需有 <code>S3 Gateway Endpoint</code> 或 <code>NAT Gateway</code>；存取 Bedrock/KMS 需有 <code>PrivateLink</code> 或 NAT。<br/>3. <strong>後端過載逾時</strong>：例如單台 SageMaker GPU 排隊過久，建議開 Auto Scaling 或快取分流。"
    },
    {
      keys: ["403", "accessdenied", "權限", "deny", "iam", "kms"],
      title: "🪪 403 AccessDenied 權限排錯心法",
      body: "AWS 驗權順序永遠是：<strong>Explicit Deny ＞ Allow ＞ Implicit Deny</strong>。<br/>• 讀寫 S3 失敗：檢查 IAM Role 是否有 <code>s3:GetObject</code>，且 Resource 物件層務必加 <code>/*</code>。<br/>• 啟用 SSE-KMS 卻 403：除了 S3 權限，還必須有 <code>kms:Decrypt</code>！<br/>• 呼叫 Bedrock / DynamoDB：確認具備 <code>bedrock:InvokeModel</code> 或 <code>dynamodb:PutItem/Query</code>。"
    },
    {
      keys: ["502", "503", "過載", "雪崩", "bad gateway", "unavailable", "當機"],
      title: "🔥 502 / 503 過載與單點斷線救援策略",
      body: "• <strong>CPU/DB 過載導致 502</strong>：先在邊緣用 <code>CloudFront</code> 擋掉靜態流量，中間用 <code>ElastiCache Redis</code> 分擔查詢，搭配 <code>Auto Scaling</code> 與 <code>SQS</code> 削峰緩衝。<br/>• <strong>機房或 DB 斷線導致 503</strong>：檢查是否每個層級（ALB、EC2/ASG、RDS）都啟用了 <strong>Multi-AZ</strong>，避免任何單點故障。"
    },
    {
      keys: ["429", "throttl", "限流", "lambda", "dynamodb", "搶票"],
      title: "⚡ 429 Throttling 限流解方",
      body: "• <strong>Lambda 429</strong>：調高併發上限，並在前端加掛 <code>Amazon SQS</code> 把瞬間突發請求平滑排隊。<br/>• <strong>DynamoDB 429</strong>：將固定低配額 Provisioned 切換為 <code>On-Demand (PAY_PER_REQUEST)</code> 即可自動吸收瞬間爆量。"
    },
    {
      keys: ["nat", "endpoint", "gateway", "privatelink", "帳單", "省錢", "費用", "finops"],
      title: "💵 NAT Gateway vs. VPC Endpoint 省錢關鍵",
      body: "• <strong>NAT Gateway</strong>：按小時計費（約 $32/月）＋ <strong>每 GB 資料處理費</strong>，大量存取 S3 會讓帳單爆炸！<br/>• <strong>S3 / DynamoDB Gateway Endpoint</strong>：<strong>完全免費 ($0)</strong> 且全程走 AWS 骨幹私網。<br/>• <strong>Interface Endpoint (PrivateLink)</strong>：用於 Bedrock / KMS / ECR 等其他服務的企業私網隔離。"
    },
    {
      keys: ["multi-az", "replica", "failover", "rds", "備援", "副本"],
      title: "🗄️ RDS Multi-AZ vs. Read Replica 經典必考題",
      body: "• <strong>Multi-AZ</strong> = <strong>高可用 / 容災（HA/DR）</strong>：同步複寫到另一 AZ 的 Standby，主機斷線自動 Failover（約 60 秒內），<strong>不能</strong>拿來分攤讀取！<br/>• <strong>Read Replica</strong> = <strong>讀取效能擴展</strong>：非同步複寫，專門分攤報表與大量查詢壓力。"
    },
    {
      keys: ["/*", "resource", "arn", "斜線", "米字號", "bucket"],
      title: "📌 IAM S3 Resource 有無 /* 的差別",
      body: "• <code>arn:aws:s3:::my-bucket</code>（無 <code>/*</code>）：代表<strong>儲存桶本身</strong>，給 <code>s3:ListBucket</code> 用。<br/>• <code>arn:aws:s3:::my-bucket/*</code>（有 <code>/*</code>）：代表<strong>裡面的所有檔案物件</strong>，給 <code>s3:GetObject</code>、<code>s3:PutObject</code>、<code>s3:DeleteObject</code> 用。"
    },
    {
      keys: ["sg", "security group", "安全群組", "三層", "防火牆"],
      title: "🛡️ Security Group vs. NACL 速記口訣",
      body: "• <strong>Security Group</strong>：保護單台主機/服務、<strong>有狀態</strong>（進得來就回得去）、只寫 Allow；三層隔離要指「來源 SG ID」（<code>alb-sg → app-sg → rds-sg</code>），絕不亂開 <code>0.0.0.0/0</code>。<br/>• <strong>NACL</strong>：保護整個子網、<strong>無狀態</strong>（進跟出都要開，回程須開 <code>1024–65535</code>）、可寫 Explicit Deny 封鎖惡意 IP。"
    },
    {
      keys: ["sqs", "sns", "fifo", "firehose", "kinesis", "佇列"],
      title: "📨 SQS / SNS / Firehose 選型秒分",
      body: "• <strong>SQS Standard</strong>：高吞吐緩衝削峰；<strong>SQS FIFO</strong>：嚴格先進先出＋防重複扣款（名稱須 <code>.fifo</code>）。<br/>• <strong>SNS</strong>：推播廣播（1 對多 Fan-out 送到多個 SQS）。<br/>• <strong>Data Firehose</strong>：免管 Shard，自動將串流 JSON 轉成 <code>Apache Parquet</code> 寫入 S3 資料湖。"
    },
    {
      keys: ["bedrock", "sagemaker", "rag", "guardrail", "pii", "llm", "genai"],
      title: "🤖 Amazon Bedrock vs. SageMaker AI 怎麼選？",
      body: "• <strong>Amazon Bedrock</strong>：免管 GPU 伺服器，用 API 快速串接基礎模型、建 <code>Knowledge Bases (RAG)</code> 與 <code>Guardrails</code>（遮罩 PII、擋 Prompt Injection、查核幻覺）。<br/>• <strong>SageMaker AI</strong>：需深度自訂訓練、管 GPU 叢集（FSDP / Spot Checkpointing）、Model Registry 簽核、Async/Inferentia2 推論與 Model Monitor 漂移偵測。"
    },
    {
      keys: ["考試", "及格", "分數", "時間", "esl", "題數", "報名"],
      title: "📝 SAA-C03 / MLA-C02 正式考試規則",
      body: "• <strong>題數與時間</strong>：65 題（其中 15 題為不計分測試題），標準 130 分鐘；非英語母語者考前可申請 <strong>ESL +30 分鐘（共 160 分鐘）</strong>！<br/>• <strong>及格門檻</strong>：比例計分 100–1000 分，<strong>720 分及格</strong>。<br/>• <strong>省錢彩蛋</strong>：先考過 SAA-C03 後，AWS 認證帳號會發放一張 <strong>50% 半價考試折扣券</strong>，剛好拿來折抵 MLA-C02！"
    },
    {
      keys: ["同步", "手機", "多裝置", "跨裝置", "進度", "備份"],
      title: "☁️ 跨裝置同步學習進度說明",
      body: "點畫面右上角「<strong>☁️ 開啟多裝置同步</strong>」即可取得約 23 字的 <code>AWS2-...</code> 超短同步碼或「點開即同步」連結，傳到 LINE 在手機點開立刻還原全部刷題進度！也可選配個人 GitHub 私人 Gist 全自動雲端同步。"
    }
  ];

  function getActiveView() {
    if (window.AWS_PREP.App && typeof window.AWS_PREP.App.getCurrentView === "function") {
      return window.AWS_PREP.App.getCurrentView();
    }
    const activeNav = document.querySelector(".nav-item.active");
    return (activeNav && activeNav.dataset.view) || "dashboard";
  }

  function renderContextTab() {
    const view = getActiveView();
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const track = st.activeTrack || "SAA";
    const ready = store.computeReadiness(track);
    const mistakeCnt = store.getMistakeCountForTrack(track);

    if (view === "syssim" && window.AWS_PREP.SysSimView && window.AWS_PREP.SysSimView.getLiveContext) {
      const ctx = window.AWS_PREP.SysSimView.getLiveContext();
      const m = ctx.metrics;
      const topCost = m && m.costBreakdown && m.costBreakdown.length
        ? [...m.costBreakdown].sort((a, b) => b.cost - a.cost)[0]
        : null;
      return `
        <div class="asst-ctx-card">
          <div class="asst-ctx-badge">⚡ 正在檢視：AWS 系統即時模擬器</div>
          <h4>${ctx.activeMission ? escapeHtml(ctx.activeMission.title) : "自由架構沙盒模式"}</h4>
          ${m ? `
            <div class="asst-mini-metrics">
              <span>可用率 <strong>${m.availability}%</strong></span>
              <span>P95 <strong>${m.p95Latency}ms</strong></span>
              <span>月費 <strong>$${m.monthlyCost}</strong></span>
            </div>
            ${m.failNode ? `
              <div class="asst-diag-warn">
                <strong>🔴 偵測到系統異常（${escapeHtml(m.errorCode)}）</strong>
                <div class="small">${escapeHtml(m.errorReason)}</div>
                <button class="btn btn-primary btn-sm mt-8" data-asst-jump-node="${m.failNode}">🎯 幫我選取異常節點去檢查</button>
              </div>
            ` : `
              <div class="asst-diag-ok">
                <strong>🟢 目前流量暢通無硬性錯誤！</strong>
                <div class="small">${m.secViolations.length ? `仍有 ${m.secViolations.length} 項 Security Hub 合規警示待收斂。` : "可以切到「🎯 SLA 驗收」點 6 秒壓測挑戰通關！"}</div>
              </div>
            `}
            ${topCost ? `<div class="small muted mt-8">💵 目前最燒錢項目：<strong>${escapeHtml(topCost.item)}</strong>（$${topCost.cost}/月）${topCost.note ? `— ${escapeHtml(topCost.note)}` : ""}</div>` : ""}
          ` : ""}
        </div>
        <div class="asst-tip-list mt-10">
          <div class="asst-tip-item"><strong>排錯第一步</strong>：卡關不知封包死在哪？點上方「<code>🔍 單筆封包逐跳追蹤</code>」一眼抓出紅燈 Hop！</div>
          <div class="asst-tip-item"><strong>預算爆表時</strong>：優先檢視「NAT Gateway 是否在搬大量 S3 資料」或「能否靠 CloudFront + Redis 減少常駐主機/GPU 台數」。</div>
        </div>
      `;
    }

    const viewGuides = {
      dashboard: {
        badge: "📊 正在檢視：總覽儀表板",
        title: `${track === "SAA" ? "SAA-C03 雲端架構師" : "MLA-C02 深度學習"} 學習雷達`,
        tips: [
          `目前整體完成度 <strong>${ready.percent}%</strong>（學中做 ${ready.guidedDone}/${ready.guidedTotal}、實作 ${ready.labDone}/${ready.labTotal}）。`,
          ready.guidedDone < ready.guidedTotal
            ? "新手建議先通關「🌱 學中做實戰營」，用生活比喻建立直覺後再去刷沙盒會快非常多！"
            : "學中做已完成！建議交替挑戰「🧪 實作沙盒」、「🖥️ 擬真控制台 (12 關)」與「⚡ 系統即時模擬器 (12 關)」。",
          mistakeCnt > 0
            ? `錯題本目前累積 <strong>${mistakeCnt} 題</strong>，考前把錯題歸零最有效率！`
            : "目前錯題本乾淨無積欠，可以開一場模擬考檢驗各領域弱點。"
        ],
        actions: [
          { label: "⚡ 挑戰 12 關系統模擬器", view: "syssim" },
          { label: "🖥️ 練習 12 關擬真控制台", view: "console" }
        ]
      },
      guided: {
        badge: "🌱 正在檢視：學中做實戰營",
        title: "零基礎 3 步驟高效學習法",
        tips: [
          "<strong>Step 1 看生活比喻</strong>：先抓出這個 AWS 服務「解決什麼問題」，不用死背英文。",
          "<strong>Step 2 動手配對</strong>：依真實需求挑出正確積木，錯了看解析反而記得最牢。",
          "<strong>遇到不懂的名詞</strong>：隨時點這裡的「💬 即時問答」或右上角「📖 名詞速查」（全站共 83 詞）。"
        ],
        actions: [{ label: "📖 打開 83 詞白話速查", action: "glossary" }]
      },
      knowledge: {
        badge: "📚 正在檢視：考試知識準備",
        title: `${track === "SAA" ? "SAA-C03 官方 4 大領域權重" : "MLA-C02 官方 4 大領域權重"}`,
        tips: track === "SAA"
          ? [
              "<strong>Domain 1 安全架構 (30%)</strong> 佔比最高：IAM 最小權限、KMS、VPC 隔離、OAC、WAF 必熟。",
              "<strong>Domain 2 韌性架構 (26%)</strong>：Multi-AZ、ASG、SQS/SNS 解耦、Pilot Light / Warm Standby 容災。",
              "<strong>Domain 3 高效能 (24%) ＋ Domain 4 省成本 (20%)</strong>：快取、無伺服器、Gateway EP、S3 生命週期。"
            ]
          : [
              "<strong>Domain 1 資料準備 (28%)</strong>：Glue / Firehose / Parquet、Feature Store、缺失值與類別不平衡處理。",
              "<strong>Domain 2 模型開發 (26%)</strong>：內建演算法、FSDP/Data Parallelism、Spot Checkpointing、Clarify 偏見。",
              "<strong>Domain 3 部署編排 (22%) ＋ Domain 4 監控治理 (24%)</strong>：Async/Inf2、Pipelines、Data Drift、Bedrock Guardrails。"
            ],
        actions: [{ label: "🧭 看「關鍵字→選型」速查", tab: "cheat" }]
      },
      flashcards: {
        badge: "🃏 正在檢視：記憶閃卡與對照表",
        title: "間隔重複記憶技巧",
        tips: [
          "每張卡片翻開後誠實標記「忘記／模糊／精熟」，系統會優先把不熟的拉出來複習。",
          "善用「服務對照表」分頁：AWS 考題最愛考<strong>兩個長很像的服務差在哪</strong>（例如 Multi-AZ vs Read Replica、SQS vs Kinesis）。"
        ],
        actions: [{ label: "🧭 打開服務選型速查", tab: "cheat" }]
      },
      exam: {
        badge: "📝 正在檢視：模擬考與錯題本",
        title: "考場實戰解題 3 心法（絕不劇透答案）",
        tips: [
          "<strong>先抓限制條件</strong>：看到「最低營運負擔 (least operational overhead)」優先找 Serverless / 全託管服務。",
          "<strong>注意成本關鍵字</strong>：看到「最具成本效益 (most cost-effective)」檢查 S3 生命週期、Gateway Endpoint ($0)、Spot、On-Demand。",
          "<strong>善用 ESL +30 分鐘</strong>：本頁內建「模擬考 ESL (160 分鐘)」計時模式，幫你提前適應真實考場節奏。"
        ],
        actions: [{ label: "🧭 開啟選型速查（複習用）", tab: "cheat" }]
      },
      labs: {
        badge: "🧪 正在檢視：4 大實作練習沙盒",
        title: "沙盒實作快速備忘錄",
        tips: [
          "<strong>IAM 沙盒</strong>：<code>Explicit Deny</code> 壓過一切；S3 物件操作別忘記 Resource 尾端的 <code>/*</code>。",
          "<strong>VPC 沙盒</strong>：留意 NACL 是<strong>無狀態</strong>的（出站要開 Ephemeral Port）；Private 連 S3 最省錢是 Gateway Endpoint。",
          "<strong>無限 Roll 實戰</strong>：每個沙盒最下方都可以按「🎲 隨機抽題實戰」，支援免 Key 複製指令請 AI 出題！"
        ],
        actions: [{ label: "💬 直接問語法或指令", tab: "chat" }]
      },
      console: {
        badge: "🖥️ 正在檢視：擬真 AWS 控制台（12 道工單）",
        title: "擬真控制台操作提醒",
        tips: [
          "<strong>先檢查右上角 Region</strong>！真實 AWS 最常踩的坑就是把 Bucket 或資源建在錯的區域（如東京區是 <code>ap-northeast-1</code>）。",
          "<strong>善用頂部深藍搜尋框</strong>：輸入 <code>s3 / vpc / iam / ec2 / sqs / dynamo / cloudfront / sagemaker / bedrock</code> 即可秒切服務。",
          "<strong>跨元件連動</strong>：在 VPC 建 S3 Gateway Endpoint 綁定 Private Route Table 時，系統會像真實 AWS 自動寫入 <code>pl-s3</code> 路由！"
        ],
        actions: [{ label: "⚡ 切換到系統即時模擬器", view: "syssim" }]
      }
    };

    const g = viewGuides[view] || viewGuides.dashboard;
    return `
      <div class="asst-ctx-card">
        <div class="asst-ctx-badge">${g.badge}</div>
        <h4>${g.title}</h4>
        <div class="asst-tip-list mt-8">
          ${g.tips.map(t => `<div class="asst-tip-item">• ${t}</div>`).join("")}
        </div>
        ${g.actions && g.actions.length ? `
          <div class="btn-row mt-12">
            ${g.actions.map(a => `
              <button class="btn btn-secondary btn-sm"
                ${a.view ? `data-asst-nav="${a.view}"` : ""}
                ${a.tab ? `data-asst-tab="${a.tab}"` : ""}
                ${a.action ? `data-asst-act="${a.action}"` : ""}>
                ${a.label}
              </button>
            `).join("")}
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderCheatTab() {
    const cats = Object.keys(CHEAT_SHEETS);
    const cur = CHEAT_SHEETS[activeCheatCat] || CHEAT_SHEETS.network;
    return `
      <div class="asst-cheat-pills">
        ${cats.map(k => `
          <button class="asst-pill ${k === activeCheatCat ? "active" : ""}" data-cheat-cat="${k}">${CHEAT_SHEETS[k].label}</button>
        `).join("")}
      </div>
      <div class="asst-cheat-list mt-10">
        ${cur.items.map(it => `
          <div class="asst-cheat-card">
            <div class="asst-cheat-q">❓ ${escapeHtml(it.q)}</div>
            <div class="asst-cheat-a">👉 ${escapeHtml(it.a)}</div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function answerQuery(rawQ) {
    const q = String(rawQ || "").trim();
    const ql = q.toLowerCase();
    if (!q) return "請輸入想查詢的 AWS 服務、名詞或錯誤碼（例如：<code>504</code>、<code>NAT</code>、<code>Multi-AZ</code>、<code>FSDP</code>、<code>我現在該練什麼</code>）。";

    // 1. Personal progress / recommendation query
    if (ql.includes("弱點") || ql.includes("進度") || ql.includes("該練") || ql.includes("下一步") || ql.includes("建議")) {
      const st = window.AWS_PREP.Store.getState();
      const tr = st.activeTrack || "SAA";
      const r = window.AWS_PREP.Store.computeReadiness(tr);
      const mis = window.AWS_PREP.Store.getMistakeCountForTrack(tr);
      let advice = `你目前的 <strong>${tr === "SAA" ? "SAA-C03" : "MLA-C02"}</strong> 完成度為 <strong>${r.percent}%</strong>：<br/>`;
      advice += `• 學中做：${r.guidedDone}/${r.guidedTotal} ｜ 知識：${r.topicsDone}/${r.topicsTotal} ｜ 閃卡：${r.cardsMastered}/${r.cardsTotal} ｜ 題庫：${r.questionsSolved}/${r.questionsTotal} ｜ 實作：${r.labDone}/${r.labTotal}<br/>`;
      if (mis > 0) advice += `🎯 <strong>最推薦下一步</strong>：先清空錯題本的 <strong>${mis} 題</strong>，再挑戰實作沙盒或系統即時模擬器！`;
      else if (r.guidedDone < r.guidedTotal) advice += `🎯 <strong>最推薦下一步</strong>：把剩下的「🌱 學中做實戰營」關卡走完，建立紮實地基！`;
      else if (r.labDone < r.labTotal) advice += `🎯 <strong>最推薦下一步</strong>：繼續推進「🧪 實作練習沙盒」或挑戰「⚡ 12 關 AWS 系統即時模擬器」！`;
      else advice += `🎯 <strong>最推薦下一步</strong>：開啟「📝 模擬考 ESL (160 分鐘)」進行全真計時測驗，目標穩拿 720+ 分！`;
      return advice;
    }

    // 2. Live System Simulator diagnostic query
    if ((ql.includes("模擬器") || ql.includes("哪裡壞") || ql.includes("為什麼錯") || ql.includes("現在系統")) && window.AWS_PREP.SysSimView && window.AWS_PREP.SysSimView.getLiveContext) {
      const ctx = window.AWS_PREP.SysSimView.getLiveContext();
      if (ctx && ctx.metrics) {
        const m = ctx.metrics;
        if (m.failNode) {
          return `⚡ <strong>系統即時模擬器診斷</strong>：<br/>目前出現 <code>${escapeHtml(m.errorCode)}</code>，異常落在 <strong>${escapeHtml(ctx.selectedNode || m.failNode)} / ${escapeHtml(m.failNode)}</strong> 區域。<br/>原因：${escapeHtml(m.errorReason)}<br/>預估月費：<strong>$${m.monthlyCost}/月</strong>。建議切到「💡 目前頁面情報」可直接定位該節點！`;
        }
        return `⚡ <strong>系統即時模擬器診斷</strong>：目前可用率 <strong>${m.availability}%</strong>、P95 <strong>${m.p95Latency}ms</strong>、月費 <strong>$${m.monthlyCost}/月</strong>、資安警示 <strong>${m.secViolations.length} 項</strong>。${m.secViolations.length ? "<br/>首項警示：" + escapeHtml(m.secViolations[0]) : "系統健康，可以執行 6 秒壓測驗收！"}`;
      }
    }

    // 3. Score against Curated QA_KB
    const kbHits = QA_KB.map(item => {
      let score = 0;
      item.keys.forEach(k => {
        if (ql.includes(k)) score += k.length >= 3 ? 4 : 2;
      });
      return { item, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

    // 4. Score against 83-term Plain-Chinese Glossary
    const glossary = (window.AWS_PREP.GUIDED && window.AWS_PREP.GUIDED.glossary) || [];
    const glsHits = glossary.map(item => {
      const hay = (item.term + " " + (item.aliases || []).join(" ") + " " + item.plain).toLowerCase();
      let score = 0;
      if (item.term.toLowerCase().includes(ql)) score += 6;
      if ((item.aliases || []).some(a => a.toLowerCase() === ql || ql.includes(a.toLowerCase()))) score += 5;
      if (hay.includes(ql)) score += 2;
      return { item, score };
    }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

    const blocks = [];
    if (kbHits.length) {
      blocks.push(`<div><strong>${kbHits[0].item.title}</strong><div class="mt-4">${kbHits[0].item.body}</div></div>`);
    }
    if (glsHits.length) {
      const topG = glsHits.slice(0, kbHits.length ? 2 : 3);
      blocks.push(`<div><strong>📖 相關白話辭典（${topG.length} 筆）</strong>${topG.map(x => `<div class="mt-4">• <strong>${escapeHtml(x.item.term)}</strong>：${escapeHtml(x.item.plain)}</div>`).join("")}</div>`);
    }

    if (blocks.length) {
      return blocks.join('<hr class="asst-hr" />');
    }
    return `找不到「<strong>${escapeHtml(q)}</strong>」的精準比對 😅<br/>你可以試試縮短關鍵字（例如 <code>S3</code>、<code>NAT</code>、<code>504</code>、<code>403</code>、<code>Multi-AZ</code>、<code>FSDP</code>、<code>RAG</code>、<code>考試</code>），或切到上方「🧭 服務選型速查」瀏覽分類對照！`;
  }

  function renderChatTab() {
    const quickChips = [
      "NAT 和 Gateway Endpoint 差在哪？",
      "504 Timeout 怎麼排錯？",
      "IAM Resource 有無 /* 差別？",
      "Multi-AZ vs Read Replica？",
      "我現在該練什麼？"
    ];
    return `
      <div class="asst-chat-log" id="asst-chat-log">
        ${chatHistory.map(m => `
          <div class="asst-msg asst-msg-${m.role}">
            ${m.role === "user" ? escapeHtml(m.text) : m.html}
          </div>
        `).join("")}
      </div>
      <div class="asst-quick-chips">
        ${quickChips.map(c => `<button type="button" class="asst-chip" data-asst-q="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
      </div>
      <form class="asst-chat-form" id="asst-chat-form">
        <input type="text" class="input" id="asst-chat-input" placeholder="輸入 AWS 問題、術語或錯誤碼..." autocomplete="off" />
        <button type="submit" class="btn btn-primary btn-sm">發送</button>
      </form>
    `;
  }

  function renderRadarTab() {
    const store = window.AWS_PREP.Store;
    const st = store.getState();
    const tr = st.activeTrack || "SAA";
    const r = store.computeReadiness(tr);
    const mis = store.getMistakeCountForTrack(tr);
    const conAll = (window.AWS_PREP.CONSOLE_MISSIONS && window.AWS_PREP.CONSOLE_MISSIONS.missions || []).filter(m => m.id !== "con-free");
    const conDone = conAll.filter(m => st.completedConsole && st.completedConsole[m.id]).length;
    const sysCtx = window.AWS_PREP.SysSimView && window.AWS_PREP.SysSimView.getLiveContext ? window.AWS_PREP.SysSimView.getLiveContext() : { passedCount: 0, totalMissions: 12 };

    const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
    const rows = [
      { label: "🌱 學中做實戰營", done: r.guidedDone, total: r.guidedTotal, view: "guided" },
      { label: "📚 核心知識單元", done: r.topicsDone, total: r.topicsTotal, view: "knowledge" },
      { label: "🃏 記憶閃卡精熟", done: r.cardsMastered, total: r.cardsTotal, view: "flashcards" },
      { label: "📝 模擬題庫答對", done: r.questionsSolved, total: r.questionsTotal, view: "exam" },
      { label: "🧪 4 大實作沙盒", done: r.labDone, total: r.labTotal, view: "labs" },
      { label: "🖥️ 擬真控制台工單", done: conDone, total: conAll.length, view: "console" },
      { label: "⚡ 系統模擬器獨立徽章", done: sysCtx.passedCount, total: sysCtx.totalMissions, view: "syssim" }
    ];

    return `
      <div class="asst-ctx-card">
        <div class="asst-ctx-badge">📊 ${tr === "SAA" ? "SAA-C03" : "MLA-C02"} 個人備考診斷</div>
        <div class="small muted mt-4">目前整體完成度 <strong>${r.percent}%</strong> ｜ 錯題本 <strong>${mis} 題</strong> ｜ 連續學習 <strong>${st.streak || 1} 天</strong></div>
      </div>
      <div class="asst-radar-list mt-10">
        ${rows.map(row => `
          <button type="button" class="asst-radar-row" data-asst-nav="${row.view}">
            <div class="asst-radar-top">
              <span>${row.label}</span>
              <strong>${row.done} / ${row.total} (${pct(row.done, row.total)}%)</strong>
            </div>
            <div class="progress-track" style="height:6px; margin-top:5px;">
              <div class="progress-fill ${pct(row.done, row.total) >= 70 ? "green" : ""}" style="width:${pct(row.done, row.total)}%"></div>
            </div>
          </button>
        `).join("")}
      </div>
    `;
  }

  function renderBody() {
    const body = document.getElementById("asst-body");
    if (!body) return;
    if (activeTab === "context") body.innerHTML = renderContextTab();
    else if (activeTab === "cheat") body.innerHTML = renderCheatTab();
    else if (activeTab === "chat") body.innerHTML = renderChatTab();
    else body.innerHTML = renderRadarTab();

    bindBodyEvents();
    if (activeTab === "chat") {
      const log = document.getElementById("asst-chat-log");
      if (log) log.scrollTop = log.scrollHeight;
    }
  }

  function submitChat(questionText) {
    const q = String(questionText || "").trim();
    if (!q) return;
    chatHistory.push({ role: "user", text: q });
    chatHistory.push({ role: "bot", html: answerQuery(q) });
    if (chatHistory.length > 24) chatHistory = chatHistory.slice(-24);
    renderBody();
  }

  function bindBodyEvents() {
    const body = document.getElementById("asst-body");
    if (!body) return;

    body.querySelectorAll("[data-asst-nav]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (window.AWS_PREP.App && window.AWS_PREP.App.navigate) {
          window.AWS_PREP.App.navigate(btn.dataset.asstNav);
          renderBody();
        }
      });
    });

    body.querySelectorAll("[data-asst-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        setTab(btn.dataset.asstTab);
      });
    });

    body.querySelectorAll("[data-asst-act]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (btn.dataset.asstAct === "glossary") {
          document.getElementById("btn-topbar-glossary")?.click();
          close();
        }
      });
    });

    body.querySelectorAll("[data-asst-jump-node]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (window.AWS_PREP.SysSimView && window.AWS_PREP.SysSimView.jumpToNode) {
          window.AWS_PREP.SysSimView.jumpToNode(btn.dataset.asstJumpNode);
          if (window.innerWidth <= 760) close();
        }
      });
    });

    body.querySelectorAll("[data-cheat-cat]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeCheatCat = btn.dataset.cheatCat;
        renderBody();
      });
    });

    body.querySelectorAll("[data-asst-q]").forEach(btn => {
      btn.addEventListener("click", () => submitChat(btn.dataset.asstQ));
    });

    const form = document.getElementById("asst-chat-form");
    if (form) {
      form.addEventListener("submit", e => {
        e.preventDefault();
        const inp = document.getElementById("asst-chat-input");
        if (!inp) return;
        const val = inp.value;
        inp.value = "";
        submitChat(val);
      });
    }
  }

  function setTab(tab) {
    activeTab = tab;
    document.querySelectorAll(".asst-tab").forEach(b => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderBody();
  }

  function open(tab) {
    if (tab) activeTab = tab;
    isOpen = true;
    const drawer = document.getElementById("assistant-drawer");
    const backdrop = document.getElementById("assistant-backdrop");
    const fab = document.getElementById("assistant-fab");
    if (drawer) drawer.hidden = false;
    if (backdrop) backdrop.hidden = false;
    if (fab) {
      fab.classList.add("open");
      fab.setAttribute("aria-expanded", "true");
    }
    document.querySelectorAll(".asst-tab").forEach(b => {
      const active = b.dataset.tab === activeTab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderBody();
  }

  function close() {
    isOpen = false;
    const drawer = document.getElementById("assistant-drawer");
    const backdrop = document.getElementById("assistant-backdrop");
    const fab = document.getElementById("assistant-fab");
    if (drawer) drawer.hidden = true;
    if (backdrop) backdrop.hidden = true;
    if (fab) {
      fab.classList.remove("open");
      fab.setAttribute("aria-expanded", "false");
    }
  }

  function toggle() {
    if (isOpen) close();
    else open();
  }

  function onViewChanged() {
    if (isOpen && (activeTab === "context" || activeTab === "radar")) {
      renderBody();
    }
  }

  const ORB_LOBES_MLA = [
    { ax: 0.42, ay: 0.36, fx: 0.85, fy: 1.15, ph: 0.0, rad: 0.88, c0: "rgba(198, 92, 255, 0.92)", c1: "rgba(140, 48, 224, 0)" },
    { ax: 0.38, ay: 0.44, fx: -1.05, fy: 0.78, ph: 2.1, rad: 0.82, c0: "rgba(72, 220, 255, 0.88)", c1: "rgba(32, 160, 255, 0)" },
    { ax: 0.34, ay: 0.32, fx: 1.35, fy: -0.92, ph: 4.0, rad: 0.72, c0: "rgba(255, 105, 198, 0.78)", c1: "rgba(255, 70, 160, 0)" },
    { ax: 0.18, ay: 0.18, fx: -0.75, fy: -1.1, ph: 1.2, rad: 0.52, c0: "rgba(245, 248, 255, 0.86)", c1: "rgba(200, 235, 255, 0)" }
  ];

  const ORB_LOBES_SAA = [
    { ax: 0.42, ay: 0.36, fx: 0.85, fy: 1.15, ph: 0.0, rad: 0.90, c0: "rgba(14, 148, 255, 0.95)", c1: "rgba(10, 90, 240, 0)" },
    { ax: 0.38, ay: 0.44, fx: -1.05, fy: 0.78, ph: 2.1, rad: 0.84, c0: "rgba(64, 240, 255, 0.88)", c1: "rgba(20, 180, 245, 0)" },
    { ax: 0.35, ay: 0.34, fx: 1.25, fy: -0.88, ph: 4.2, rad: 0.74, c0: "rgba(168, 92, 255, 0.76)", c1: "rgba(120, 50, 230, 0)" },
    { ax: 0.18, ay: 0.18, fx: -0.72, fy: -1.08, ph: 1.4, rad: 0.50, c0: "rgba(240, 250, 255, 0.88)", c1: "rgba(170, 235, 255, 0)" }
  ];

  function startOrbAnimation() {
    const canvas = document.getElementById("assistant-orb-canvas");
    if (!canvas || orbRafId) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cssSize = 76;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = cssSize / 2; // 38
    const cy = cssSize / 2; // 38
    const IDLE_FRAME_MS = 50;   // ~20fps calm ambient breathing
    const ACTIVE_FRAME_MS = 140; // yield GPU compositor while user is actively sweeping pointer
    let lastDrawTs = 0;
    let lastInteractTs = 0;

    if (!reducedMotion) {
      window.addEventListener("pointermove", () => {
        lastInteractTs = performance.now();
      }, { passive: true });
    }

    function drawFrame(ts) {
      orbRafId = 0;
      if (document.hidden) return;
      const interval = (ts - lastInteractTs < 220) ? ACTIVE_FRAME_MS : IDLE_FRAME_MS;
      if (!reducedMotion && lastDrawTs && (ts - lastDrawTs) < interval) {
        orbRafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDrawTs = ts;

      if (!orbStartTs) orbStartTs = ts;
      const t = reducedMotion ? 0.6 : (ts - orbStartTs) / 1000;
      const isMla = (document.body.dataset.track || "SAA") === "MLA";
      const isLight = document.body.classList.contains("theme-light");

      ctx.clearRect(0, 0, cssSize, cssSize);

      // Smooth 4.0s organic breathing wave (0..1)
      const speed = isOpen ? 1.55 : 1.0;
      const breath = 0.5 + 0.5 * Math.sin(t * speed * ((Math.PI * 2) / 4.0));
      const baseR = 23.0;
      const R = baseR + breath * 1.9 + (isOpen ? 0.8 : 0);

      // 1. Ambient outer breathing halo — fades to alpha 0 strictly at r = 36.5 (< 38 edge, ZERO square clip!)
      const haloR = Math.min(36.5, R + 9.5 + breath * 3.0);
      const halo = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, haloR);
      if (isMla) {
        halo.addColorStop(0, `rgba(191, 90, 242, ${(0.36 + breath * 0.22).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(100, 210, 255, ${(0.16 + breath * 0.10).toFixed(3)})`);
        halo.addColorStop(1, "rgba(100, 210, 255, 0)");
      } else {
        halo.addColorStop(0, `rgba(10, 132, 255, ${(0.38 + breath * 0.22).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(88, 224, 255, ${(0.17 + breath * 0.11).toFixed(3)})`);
        halo.addColorStop(1, "rgba(88, 224, 255, 0)");
      }
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Soft ground drop shadow in Light Mode for crisp floating jewel feel
      if (isLight) {
        const sh = ctx.createRadialGradient(cx, cy + 4, R * 0.4, cx, cy + 4, R + 8);
        sh.addColorStop(0, "rgba(10, 50, 130, 0.22)");
        sh.addColorStop(1, "rgba(10, 50, 130, 0)");
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, R + 8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Mathematically perfect circular sphere clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      // Deep sapphire / obsidian glass interior base
      const bg = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R * 1.15);
      if (isMla) {
        bg.addColorStop(0, "#24133e");
        bg.addColorStop(0.65, "#0e0b20");
        bg.addColorStop(1, "#05060e");
      } else {
        bg.addColorStop(0, "#12294d");
        bg.addColorStop(0.65, "#081226");
        bg.addColorStop(1, "#040711");
      }
      ctx.fillStyle = bg;
      ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

      // 3. Layered flowing liquid-aurora energy lobes (screen/lighter additive blend)
      ctx.globalCompositeOperation = "lighter";
      const lobes = isMla ? ORB_LOBES_MLA : ORB_LOBES_SAA;

      for (let i = 0; i < lobes.length; i++) {
        const lb = lobes[i];
        const lx = cx + Math.cos(t * lb.fx * speed + lb.ph) * (R * lb.ax);
        const ly = cy + Math.sin(t * lb.fy * speed + lb.ph * 0.7) * (R * lb.ay);
        const lr = R * (lb.rad + breath * 0.08);
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
        g.addColorStop(0, lb.c0);
        g.addColorStop(1, lb.c1);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Crisp inner glass depth + top-left crescent reflection + subtle bottom caustic rim
      ctx.globalCompositeOperation = "source-over";

      // Inner dark vignette for jewel volume
      const vig = ctx.createRadialGradient(cx, cy, R * 0.52, cx, cy, R);
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(0.84, "rgba(4, 10, 28, 0.18)");
      vig.addColorStop(1, "rgba(2, 6, 20, 0.52)");
      ctx.fillStyle = vig;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Curved glass specular crescent (top-left)
      const spec = ctx.createRadialGradient(cx - R * 0.34, cy - R * 0.36, 0.5, cx - R * 0.28, cy - R * 0.30, R * 0.62);
      spec.addColorStop(0, "rgba(255, 255, 255, 0.78)");
      spec.addColorStop(0.32, "rgba(255, 255, 255, 0.22)");
      spec.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = spec;
      ctx.beginPath();
      ctx.arc(cx - R * 0.26, cy - R * 0.28, R * 0.62, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 5. Razor-sharp glass outer rim highlight
      const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rim.addColorStop(0, "rgba(255, 255, 255, 0.68)");
      rim.addColorStop(0.45, isMla ? "rgba(191, 90, 242, 0.42)" : "rgba(100, 210, 255, 0.45)");
      rim.addColorStop(1, "rgba(255, 255, 255, 0.22)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = isOpen ? 1.5 : 1.05;
      ctx.beginPath();
      ctx.arc(cx, cy, R - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      if (!reducedMotion) {
        orbRafId = requestAnimationFrame(drawFrame);
      }
    }

    if (!reducedMotion) {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          if (orbRafId) {
            cancelAnimationFrame(orbRafId);
            orbRafId = 0;
          }
        } else if (!orbRafId) {
          lastDrawTs = 0;
          orbRafId = requestAnimationFrame(drawFrame);
        }
      });
    }

    orbRafId = requestAnimationFrame(drawFrame);
  }

  function mount() {
    if (document.getElementById("assistant-fab")) return;

    const wrap = document.createElement("div");
    wrap.className = "assistant-root";
    wrap.innerHTML = `
      <div class="assistant-backdrop" id="assistant-backdrop" hidden aria-hidden="true"></div>

      <button type="button" class="assistant-orb" id="assistant-fab" aria-label="開啟 AWS 學習小助手" aria-expanded="false" title="點擊開啟 AWS 學習小助手">
        <canvas class="orb-canvas" id="assistant-orb-canvas" width="152" height="152" aria-hidden="true"></canvas>
        <span class="orb-tooltip" aria-hidden="true">AWS 小助手</span>
      </button>

      <section class="assistant-drawer" id="assistant-drawer" role="dialog" aria-label="AWS 學習小助手" hidden>
        <header class="asst-header">
          <div class="asst-title-group">
            <svg class="asst-mini-orb-svg" viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
              <defs>
                <radialGradient id="miniOrbBg" cx="35%" cy="30%" r="75%">
                  <stop offset="0%" stop-color="#64d2ff"/>
                  <stop offset="48%" stop-color="#0a84ff"/>
                  <stop offset="82%" stop-color="#7c3aed"/>
                  <stop offset="100%" stop-color="#091124"/>
                </radialGradient>
                <radialGradient id="miniOrbSpec" cx="32%" cy="26%" r="48%">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
                  <stop offset="50%" stop-color="#ffffff" stop-opacity="0.18"/>
                  <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
                </radialGradient>
              </defs>
              <circle cx="18" cy="18" r="16" fill="url(#miniOrbBg)"/>
              <circle cx="15" cy="14" r="10" fill="url(#miniOrbSpec)"/>
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
            </svg>
            <div>
              <div class="asst-title">AWS 學習小助手</div>
              <div class="asst-sub">情境感知指引 • 83 詞白話庫 • 離線零費用</div>
            </div>
          </div>
          <button type="button" class="modal-close asst-close-btn" id="asst-close-btn" aria-label="關閉小助手">&times;</button>
        </header>

        <nav class="asst-tabs" role="tablist">
          <button type="button" class="asst-tab active" role="tab" aria-selected="true" data-tab="context">💡 目前頁面</button>
          <button type="button" class="asst-tab" role="tab" aria-selected="false" data-tab="cheat">🧭 選型速查</button>
          <button type="button" class="asst-tab" role="tab" aria-selected="false" data-tab="chat">💬 即時問答</button>
          <button type="button" class="asst-tab" role="tab" aria-selected="false" data-tab="radar">📊 診斷</button>
        </nav>

        <div class="asst-body" id="asst-body"></div>
      </section>
    `;
    document.body.appendChild(wrap);

    startOrbAnimation();

    document.getElementById("assistant-fab").addEventListener("click", toggle);
    document.getElementById("asst-close-btn").addEventListener("click", close);
    document.getElementById("assistant-backdrop").addEventListener("click", close);
    wrap.querySelectorAll(".asst-tab").forEach(btn => {
      btn.addEventListener("click", () => setTab(btn.dataset.tab));
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && isOpen) close();
    });
  }

  document.addEventListener("DOMContentLoaded", mount);

  return {
    open,
    close,
    toggle,
    onViewChanged
  };
})();
