window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.KNOWLEDGE_SAA = {
  certCode: "SAA-C03",
  certName: "AWS Certified Solutions Architect – Associate",
  passingScore: 720,
  examMinutes: 130,
  questionCountOfficial: 65,
  domains: [
    { id: "saa-d1", code: "Domain 1", name: "設計安全架構 (Design Secure Architectures)", weight: 30 },
    { id: "saa-d2", code: "Domain 2", name: "設計韌性架構 (Design Resilient Architectures)", weight: 26 },
    { id: "saa-d3", code: "Domain 3", name: "設計高效能架構 (Design High-Performing Architectures)", weight: 24 },
    { id: "saa-d4", code: "Domain 4", name: "設計成本最佳化架構 (Design Cost-Optimized Architectures)", weight: 20 }
  ],
  topics: [
    {
      id: "saa-t1",
      domainId: "saa-d1",
      title: "IAM 權限評估邏輯、Role 與 STS 臨時憑證",
      services: ["IAM", "AWS STS", "IAM Identity Center", "AWS Organizations", "SCP"],
      core: "IAM 預設隱式拒絕（Implicit Deny），且任何位置的 Explicit Deny 永遠優先。放行條件必須滿足：無 Explicit Deny，通過 Organizations SCP / Permissions Boundary / Session Policy 的權限上限交集，並且由 Identity-based Policy 或（同帳號內的）Resource-based Policy 明確 Allow。EC2、Lambda 等 AWS 服務存取其他資源必須使用 IAM Role（背後透過 STS 核發短期臨時憑證），絕不硬編碼 Access Key。",
      specs: [
        "跨帳號存取：透過 AssumeRole 取得 STS 臨時憑證，或使用資源型政策（如 S3 Bucket Policy）。",
        "SCP（Service Control Policy）：設定組織/OU 內帳號的「最大權限上限」，本身不會直接授予權限，且不影響管理帳號（Management Account）。",
        "IAM Identity Center（原 AWS SSO）：集中管理多帳號單一登入與外部 IdP（如 Okta、AD）整合。"
      ],
      traps: [
        "題目出現『顯式拒絕（Explicit Deny）』時，無論其他 Policy 怎麼 Allow，最終一律是 Deny。",
        "Permission Boundary 與 SCP 一樣只定義『上限』，不能單獨賦予權限，仍需搭配 Identity Policy。",
        "看到『跨帳號存取 S3』：若要保留原本呼叫者權限同時操作兩邊資源，優先用 S3 Bucket Policy；若需切換身分則用 IAM Role。"
      ],
      takeaway: "看到 EC2/Lambda 存金鑰 → 改 IAM Role；看到多帳號統一控管/禁開特定 Region → Organizations + SCP。"
    },
    {
      id: "saa-t2",
      domainId: "saa-d1",
      title: "VPC 網路安全：Security Group、NACL、NAT 與 VPC Endpoints",
      services: ["VPC", "Security Group", "Network ACL", "NAT Gateway", "VPC Endpoint"],
      core: "Security Group（SG）是作用在 ENI/實例層級的「有狀態（Stateful）」防火牆，僅支援 Allow 規則；Network ACL（NACL）是作用在 Subnet 層級的「無狀態（Stateless）」防火牆，支援 Allow 與 Deny，按編號由小到大比對。",
      specs: [
        "NAT Gateway 必須部署在 Public Subnet（搭配 Elastic IP），Private Subnet 的 Route Table 設 0.0.0.0/0 指向 NAT Gateway 才能連網下載更新。",
        "Gateway Endpoint（完全免費！）：僅支援 S3 與 DynamoDB，透過修改 Route Table 導流。",
        "Interface Endpoint（AWS PrivateLink，收費）：在 Subnet 建立 ENI，支援絕大多數 AWS 服務（SQS、SNS、KMS、Secrets Manager、SageMaker 等）以及私有 SaaS 服務。"
      ],
      traps: [
        "題目要求『封鎖特定惡意 IP』→ Security Group 做不到 Deny，必須選 NACL（或在 HTTP 層用 AWS WAF）。",
        "題目要求『Private Subnet 存取 S3 且流量不走公網、成本最低』→ 必選 Gateway VPC Endpoint（而非 NAT Gateway 或 Interface Endpoint）。",
        "NACL 為無狀態，開啟 Inbound 80/443 時，Outbound 必須放行臨時連接埠（Ephemeral Ports: 1024–65535）。"
      ],
      takeaway: "封鎖單一 IP 用 NACL/WAF；私網免費連 S3/DynamoDB 用 Gateway Endpoint；其他服務私網連線用 Interface Endpoint。"
    },
    {
      id: "saa-t3",
      domainId: "saa-d1",
      title: "資料加密、金鑰與機密管理（KMS / Secrets Manager / Parameter Store）",
      services: ["AWS KMS", "Secrets Manager", "SSM Parameter Store", "S3 Encryption", "ACM"],
      core: "靜態加密（Encryption at Rest）核心是 AWS KMS（支援信封加密 Envelope Encryption）；傳輸中加密（In Transit）靠 TLS/HTTPS 與 ACM 憑證；資料庫密碼自動輪換首選 Secrets Manager。",
      specs: [
        "S3 伺服器端加密：SSE-S3（預設、AWS 全管）、SSE-KMS（可審計 CloudTrail、可設金鑰權限與客製輪換）、SSE-C（客戶自行保管金鑰，每次請求附上）。",
        "Secrets Manager：專為資料庫帳密/API Key 設計，原生整合 RDS/Aurora/Redshift 自動輪換（Auto Rotation），需付費。",
        "SSM Parameter Store：免費提供標準參數與 SecureString（結合 KMS 加密），但沒有內建自動輪換功能（需自己寫 Lambda）。",
        "強制 S3 僅允許 HTTPS 傳輸：在 Bucket Policy 加上 Condition `aws:SecureTransport: false` 搭配 `Effect: Deny`。"
      ],
      traps: [
        "看到『最小維運負擔 + 自動輪換 RDS 密碼』→ 必選 Secrets Manager，不要選 Parameter Store。",
        "看到『最低成本存放少數不需自動輪換的設定/密鑰』→ 選 SSM Parameter Store (Standard)。",
        "需要符合 FIPS 140-2 Level 3 專屬硬體安全模組（單一租戶掌控金鑰）→ 選 AWS CloudHSM，而非一般 KMS。"
      ],
      takeaway: "自動輪換密碼＝Secrets Manager；免費放設定＝Parameter Store；審計金鑰使用紀錄＝SSE-KMS；獨佔硬體 HSM＝CloudHSM。"
    },
    {
      id: "saa-t4",
      domainId: "saa-d1",
      title: "邊緣防護、威脅偵測與合規稽核",
      services: ["AWS WAF", "AWS Shield", "GuardDuty", "Macie", "CloudTrail", "AWS Config", "Inspector"],
      core: "分層防禦（Defense in Depth）：邊緣擋攻擊用 WAF + Shield；帳號威脅偵測用 GuardDuty；掃描 S3 個資用 Macie；稽核誰做了什麼 API 呼叫用 CloudTrail；追蹤資源組態合規與自動修復用 AWS Config。",
      specs: [
        "AWS WAF（Layer 7）：防禦 SQL Injection、XSS、Rate-based IP 限流、地理封鎖（Geo-blocking），可掛在 CloudFront、ALB、API Gateway、AppSync。",
        "AWS Shield Standard（免費）：自動防禦常見 L3/L4 DDoS；Shield Advanced（付費）：24/7 SRT 支援與 DDoS 費用保護。",
        "Amazon GuardDuty：無代理程式（Agentless），自動分析 CloudTrail、VPC Flow Logs、DNS Logs 偵測異常（如挖礦、憑證外洩）。",
        "Amazon Macie：使用 ML 自動發現並分類 S3 Bucket 中的 PII（個資、信用卡號）。",
        "Amazon Inspector：持續掃描 EC2、ECR 容器映像檔與 Lambda 的軟體弱點（CVE）。"
      ],
      traps: [
        "不要混淆 CloudTrail（記錄 API 呼叫『誰在何時做了什麼』）與 AWS Config（記錄資源組態『何時被改成不合規狀態』並可觸發自動修復）。",
        "掃描 S3 敏感個資 → Macie；掃描 EC2/容器 CVE 漏洞 → Inspector；偵測異常惡意行為 → GuardDuty。"
      ],
      takeaway: "擋 SQLi/XSS＝WAF；找 S3 個資＝Macie；找漏洞＝Inspector；找入侵異常＝GuardDuty；查 API 紀錄＝CloudTrail；查組態合規＝Config。"
    },
    {
      id: "saa-t5",
      domainId: "saa-d2",
      title: "高可用性、負載平衡與彈性擴展（ELB & Auto Scaling）",
      services: ["ALB", "NLB", "GWLB", "Auto Scaling Group", "Route 53"],
      core: "高可用（HA）的核心原則是「跨多可用區（Multi-AZ）部署」與「無狀態應用層（Stateless）」。Session 狀態應抽離至 ElastiCache（Redis）或 DynamoDB，避免綁死單一 EC2。",
      specs: [
        "ALB（Application Load Balancer，L7）：支援 HTTP/HTTPS/gRPC、Path-based（/api vs /img）與 Host-based 路由、可掛 WAF。",
        "NLB（Network Load Balancer，L4）：支援 TCP/UDP/TLS、超低延遲、百萬級 RPS、提供靜態 IP（Elastic IP）且保留用戶端來源 IP。",
        "Route 53 路由策略：Weighted（比例分流/藍綠測試）、Latency（最低延遲 Region）、Failover（主備容錯移轉）、Geolocation（依國家法規限制）、Geoproximity。",
        "Auto Scaling 策略：Target Tracking（目標追蹤，如維持 CPU 60%，最簡單首選）、Step Scaling、Scheduled Scaling、Predictive Scaling（用 ML 預測週期性高峰提前擴展）。"
      ],
      traps: [
        "題目要求『提供固定靜態 IP 給客戶端加入防火牆白名單』→ 選 NLB 或 AWS Global Accelerator（ALB 沒有原生靜態 IP）。",
        "題目提到『無狀態化 Web 層，避免 Auto Scaling 縮容時使用者被登出』→ 把 Session 移到 ElastiCache 或 DynamoDB，而非僅開 Sticky Sessions。"
      ],
      takeaway: "HTTP 路徑分流＝ALB；靜態 IP/超低延遲 TCP＝NLB；跨 Region 加速＋靜態 Anycast IP＝Global Accelerator；Session 抽離＝ElastiCache/DynamoDB。"
    },
    {
      id: "saa-t6",
      domainId: "saa-d2",
      title: "解耦與事件驅動架構（SQS / SNS / EventBridge / Step Functions）",
      services: ["Amazon SQS", "Amazon SNS", "Amazon EventBridge", "AWS Step Functions"],
      core: "解耦（Decoupling）能吸收突發流量尖峰（Spike）並防止單點故障擴散，是 SAA-C03 最高頻考點之一。",
      specs: [
        "SQS Standard：近乎無限吞吐、至少一次投遞（At-least-once）、最佳努力排序；SQS FIFO：嚴格順序（First-In-First-Out）＋恰好一次處理（Exactly-once），上限 300 TPS（批次可達 3,000 TPS，高吞吐模式更高）。",
        "SQS Visibility Timeout：訊息被消費者取出後暫時隱藏的時間，若處理失敗超時會重回佇列；重複失敗超過 MaxReceiveCount 移入 DLQ（Dead-Letter Queue）。",
        "SNS（Pub/Sub）：一對多推播（Fan-out），常見模式為 `SNS -> 多個 SQS` 讓不同下游服務各自獨立消費同一筆訂單事件。",
        "EventBridge：支援內容過濾規則（Event Pattern）、整合第三方 SaaS、排程（Cron）與事件重播（Archive & Replay）。"
      ],
      traps: [
        "看到『避免重複扣款、嚴格照訂單順序處理』→ 必選 SQS FIFO。",
        "看到『一個事件同時通知 3 個以上微服務，每個服務處理速度不同且不可漏訊』→ SNS + SQS Fan-out 模式。",
        "看到『協調多個 Lambda 步驟、需要人工審核或失敗重試狀態機』→ Step Functions。"
      ],
      takeaway: "削峰填谷＋點對點＝SQS；嚴格順序不重複＝SQS FIFO；一對多扇出＝SNS + SQS；跨服務規則路由/排程＝EventBridge。"
    },
    {
      id: "saa-t7",
      domainId: "saa-d2",
      title: "資料庫高可用、備份與災難復原（DR 策略）",
      services: ["Amazon RDS", "Amazon Aurora", "DynamoDB Global Tables", "AWS Backup", "S3 CRR"],
      core: "區分 Multi-AZ（高可用容錯，同步複寫，不提供讀取分流）與 Read Replica（效能讀取擴展，非同步複寫，可跨 Region）。災難復原（DR）依 RTO（復原時間）與 RPO（資料遺失容忍）從低成本到高可用分四級。",
      specs: [
        "DR 四大策略（成本與速度由低到高）：Backup & Restore（最省、RTO/RPO 數小時）→ Pilot Light（僅核心 DB 持續複寫，應用層關機）→ Warm Standby（縮小規模的完整環境持續運行）→ Multi-Site Active-Active（近乎零 RTO/RPO，最貴）。",
        "Aurora 儲存層自動跨 3 個 AZ 保留 6 份副本（可容忍 2 份副本遺失仍可寫、3 份仍可讀）；Aurora Global Database 跨 Region 複寫延遲 < 1 秒。",
        "DynamoDB Global Tables：原生跨 Region 多主（Active-Active）讀寫，自動同步。",
        "S3 Cross-Region Replication (CRR)：需先在來源與目的 Bucket 皆開啟 Versioning。"
      ],
      traps: [
        "題目要『減輕主資料庫的報表讀取壓力』→ 選 Read Replica（或 ElastiCache），不要選 Multi-AZ！",
        "題目要『主資料庫故障時自動容錯移轉、零資料遺失』→ 選 RDS Multi-AZ。",
        "AWS Backup 可集中統一排程管理 EBS、RDS、DynamoDB、EFS、FSx 的跨帳號/跨 Region 備份與防竄改 Vault Lock。"
      ],
      takeaway: "Multi-AZ 管容錯（同步）；Read Replica 管讀擴展（非同步）；RTO/RPO 極嚴苛跨區＝Aurora Global / DynamoDB Global Tables。"
    },
    {
      id: "saa-t8",
      domainId: "saa-d3",
      title: "高效能儲存選型（EBS / EFS / FSx / S3 / Storage Gateway）",
      services: ["Amazon EBS", "Amazon EFS", "Amazon FSx", "Amazon S3", "Storage Gateway"],
      core: "依據存取模式選擇儲存：單機區塊儲存用 EBS；Linux 多機共享 POSIX 用 EFS；Windows SMB/AD 共享用 FSx for Windows；HPC/深度學習極速檔案系統用 FSx for Lustre；無限擴展物件儲存用 S3。",
      specs: [
        "EBS 類型：gp3（通用性價比首選，可獨立調整 IOPS 與吞吐）、io2 Block Express（極高 IOPS/低延遲關鍵資料庫）、st1（吞吐最佳化 HDD，大數據循序讀寫，不可當開機碟）、sc1（冷 HDD）。",
        "EBS 綁定單一 AZ（但快照存於 S3 跨 AZ）；EFS 支援跨多 AZ 同時掛載數千台 Linux EC2/Lambda/ECS。",
        "S3 效能技巧：大型檔案（>100MB 建議、>5GB 必用）使用 Multipart Upload；全球上傳加速用 S3 Transfer Acceleration（走 CloudFront 邊緣節點）；讀取高頻靜態內容前掛 CloudFront。"
      ],
      traps: [
        "看到『多台 Linux EC2 跨 AZ 同時讀寫同一份檔案』→ 選 EFS（不要選 EBS Multi-Attach，因 EBS Multi-Attach 僅限單 AZ 且需特殊叢集檔案系統）。",
        "看到『地端 Windows 檔案伺服器遷移，保留 SMB 與 Active Directory 權限』→ FSx for Windows File Server。",
        "看到『地端資料中心需低延遲快取常用檔案，冷資料放雲端 S3』→ Storage Gateway (File Gateway / Volume Gateway Cached Mode)。"
      ],
      takeaway: "單機磁碟＝EBS；Linux 多機共享＝EFS；Windows 共享＝FSx Windows；HPC/ML 高速讀 S3＝FSx Lustre；地端混合雲延伸＝Storage Gateway。"
    },
    {
      id: "saa-t9",
      domainId: "saa-d3",
      title: "運算、無伺服器與快取加速（Lambda / ECS / EKS / ElastiCache / CloudFront）",
      services: ["AWS Lambda", "Amazon ECS / Fargate", "Amazon EKS", "ElastiCache", "DAX", "CloudFront"],
      core: "追求最低維運與按量計費時優先 Serverless（Lambda / Fargate / Aurora Serverless v2）；遇到資料庫重複讀取瓶頸用快取（ElastiCache / DAX）；全球靜態與動態內容加速用 CloudFront。",
      specs: [
        "AWS Lambda 限制：單次最長執行 15 分鐘、記憶體 128MB–10GB（CPU 隨記憶體等比例增加）、/tmp 臨時空間最高 10GB；超過 15 分鐘的任務改用 ECS Fargate / AWS Batch / Step Functions。",
        "ECS on Fargate：無伺服器容器，不需管理底層 EC2；若題目強調已使用 Kubernetes 生態系則選 EKS。",
        "ElastiCache Redis vs Memcached：Redis 支援資料結構（Sorted Sets 排行榜）、持久化、Multi-AZ 自動容錯、Pub/Sub；Memcached 支援多執行緒且結構極簡。",
        "DynamoDB Accelerator (DAX)：DynamoDB 專屬微秒級快取，API 完全相容無須改寫邏輯（僅適合讀取密集，不適合強一致性讀取）。"
      ],
      traps: [
        "任務執行需 45 分鐘且想最低維運 → 不要選 Lambda（15 分鐘上限！），改選 ECS Fargate 或 AWS Batch。",
        "需要『遊戲即時排行榜』或『快取具備高可用與持久化』→ ElastiCache for Redis（Valkey）。",
        "DynamoDB 讀取延遲從毫秒壓到微秒且最小改動程式碼 → DAX。"
      ],
      takeaway: "短任務（<15m）＝Lambda；長任務無伺服器容器＝Fargate；批次大量計算＝AWS Batch；DynamoDB 專屬快取＝DAX。"
    },
    {
      id: "saa-t10",
      domainId: "saa-d4",
      title: "成本最佳化：EC2 計費模式、S3 生命週期與傳輸費節省",
      services: ["EC2 Spot", "Savings Plans", "Reserved Instances", "S3 Intelligent-Tiering", "S3 Lifecycle", "Compute Optimizer"],
      core: "SAA-C03 成本題（20%）常考「運算計費模式選擇」、「S3 儲存層級自動轉移」以及「減少跨 AZ / NAT Gateway / 公網出口資料傳輸費」。",
      specs: [
        "EC2 計費選擇：On-Demand（短期不可中斷、突發）；Savings Plans（承諾 1/3 年每小時消費額，Compute Savings Plans 最彈性，可跨機型/Region/Fargate/Lambda）；Spot Instances（最高省 90%，可被提前 2 分鐘通知中斷，適合無狀態/批次/容錯計算）。",
        "S3 儲存層級：Standard → Standard-IA（>=30天，檢索收費）→ One Zone-IA（單 AZ，省 20%，適合可重建縮圖）→ Glacier Instant Retrieval（毫秒取回）→ Glacier Flexible Retrieval（分鐘~小時）→ Glacier Deep Archive（最便宜，12 小時取回）。",
        "S3 Intelligent-Tiering：存取模式『不可預測或會變化』時自動在頻繁/不頻繁/歸檔層級間搬移，無檢索費。"
      ],
      traps: [
        "看到『存取模式無法預測』→ 必選 S3 Intelligent-Tiering！",
        "看到『30 天後很少讀、90 天後歸檔保存 7 年、可等數小時取回且最省錢』→ S3 Lifecycle Policy（轉 Standard-IA → Glacier Deep Archive）。",
        "看到『每晚跑 2 小時批次影片轉檔，支援 checkpoint 中斷續跑，成本最低』→ EC2 Spot Instances（或 AWS Batch + Spot）。",
        "看到『大量 EC2 透過 NAT Gateway 存取 S3 導致網路帳單暴增』→ 改用 S3 Gateway Endpoint（免費，零資料處理費！）。"
      ],
      takeaway: "可中斷最省＝Spot；穩定長期有彈性＝Compute Savings Plans；存取規律不明＝S3 Intelligent-Tiering；避 NAT 流量費＝Gateway Endpoint。"
    },
    {
      id: "saa-t11",
      domainId: "saa-d1",
      title: "[Task 1.1 & 1.2] 應用程式身分驗證、免開 SSH 連線與跨帳號共享",
      services: ["Amazon Cognito", "SSM Session Manager", "AWS RAM", "AWS Directory Service"],
      core: "除了 IAM 管理公司內部人員，面對數百萬 App 終端用戶應使用 Amazon Cognito；維運人員連進 Private Subnet 的 EC2 不再需要架 Bastion Host 或開 SSH 22 埠，改用 Systems Manager Session Manager 更安全且可稽核。",
      specs: [
        "Cognito User Pools（認證 Authentication）：負責註冊登入、社群帳號（Google/Apple）整合並核發 JWT；Cognito Identity Pools（授權 Authorization）：將已登入或訪客轉換為短期 AWS STS 憑證，直接存取 S3 / DynamoDB。",
        "AWS Systems Manager (SSM) Session Manager：透過 IAM Role 與 SSM Agent 從瀏覽器或 CLI 連線 Private EC2，完全免開 Inbound 22/3389 埠、免管理 SSH Key，所有操作指令可記進 S3 / CloudWatch Logs。",
        "AWS RAM (Resource Access Manager)：安全將 Subnet、Transit Gateway、Route 53 Resolver Rules 等網路資源跨 AWS Organizations 帳號共享，避免重複建置。"
      ],
      traps: [
        "看到『要讓數十萬手機 App 用戶用 Google/Facebook 登入並直接上傳照片到自己的 S3 資料夾』→ Cognito User Pools + Identity Pools（絕不是替每位 App 用戶建 IAM User！）。",
        "看到『關閉所有 SSH 22 埠與 Bastion Host，仍能安全登入 Private EC2 並稽核所有輸入指令』→ SSM Session Manager。"
      ],
      takeaway: "App 終端用戶登入＝Cognito；免開 SSH 22 埠安全連 EC2＝SSM Session Manager；多帳號共享子網路/TGW＝AWS RAM。"
    },
    {
      id: "saa-t12",
      domainId: "saa-d2",
      title: "[Task 2.1 & 2.2] 雲端遷移、離線搬遷與全球路由加速",
      services: ["AWS DMS", "AWS DataSync", "Snow Family", "Global Accelerator", "Route 53"],
      core: "企業將地端資料中心搬上 AWS 時，必須依「資料量大小、網路頻寬、是否要求零停機、是否異質資料庫轉換」選對搬遷工具；全球用戶連線加速則須區分 CloudFront 與 Global Accelerator。",
      specs: [
        "AWS DMS (Database Migration Service)：支援同質（MySQL→MySQL）與異質（Oracle→PostgreSQL，需先用 AWS SCT 轉換 Schema）遷移，開啟 CDC（Change Data Capture）可在遷移期間持續同步變更，達成近乎零停機切換！",
        "AWS DataSync：透過高速專有協定排程同步地端 NFS/SMB/HDFS 與 AWS S3/EFS/FSx，自動保留檔案權限與 Metadata。",
        "AWS Snowball Edge：當網路頻寬不足、傳數十 TB～PB 需要數週以上時，直接寄送加密實體硬碟盒離線搬遷。",
        "CloudFront（快取 HTTP/HTTPS 內容在邊緣節點）vs. Global Accelerator（提供 2 個固定 Anycast 靜態 IP，走 AWS 全球骨幹專線加速 TCP/UDP 與非快取動態應用，毫秒級跨 Region 容錯切換）。"
      ],
      traps: [
        "看到『Oracle 資料庫遷移至 Amazon Aurora PostgreSQL 且近乎零停機』→ AWS SCT（轉 Schema）+ AWS DMS（開啟 CDC 持續同步）。",
        "看到『全球多人連線即時遊戲（UDP 協定）需要低延遲與固定靜態 IP，不需內容快取』→ AWS Global Accelerator（CloudFront 不支援 UDP！）。"
      ],
      takeaway: "異質 DB 零停機遷移＝SCT + DMS (CDC)；線上高速搬檔＝DataSync；頻寬太慢搬數十 TB＝Snowball；全球 UDP/固定 IP 加速＝Global Accelerator。"
    },
    {
      id: "saa-t13",
      domainId: "saa-d3",
      title: "[Task 3.3] AWS 專用資料庫全家桶完整選型指南",
      services: ["RDS / Aurora", "DynamoDB", "Redshift", "OpenSearch", "Neptune", "DocumentDB", "Timestream"],
      core: "AWS 強調 Purpose-Built Databases（依資料模型挑最對的專用資料庫），SAA-C03 非常喜歡把 4 種不同資料庫放一起考你該選哪個。",
      specs: [
        "Amazon DynamoDB（鍵值／文件 NoSQL）：個位數毫秒、無限水平擴展；設計核心是 Partition Key（均勻分散避免 Hot Partition）＋ Sort Key；支援 GSI（全球次要索引，可隨時新增）與 LSI（本地次要索引，僅建立時可設）。",
        "Amazon Redshift（OLAP 資料倉儲）：PB 級關聯式大數據複雜 SQL 聚合與 BI 報表（Redshift Spectrum 可直接查 S3 資料）。",
        "Amazon OpenSearch Service：全文檢索（Full-text Search）、日誌即時搜尋分析與向量搜尋。",
        "Amazon Neptune（圖資料庫）：社群好友推薦、詐欺關聯網絡、知識圖譜等多層複雜關聯查詢。",
        "Amazon DocumentDB（相容 MongoDB 文件資料庫）、Amazon Timestream（IoT 感測器時間序列資料）。"
      ],
      traps: [
        "看到『海量網站搜尋欄模糊比對、日誌關鍵字搜尋』→ OpenSearch Service（不要硬用 RDS LIKE 查詢！）。",
        "看到『偵測洗錢共犯網絡、三度空間好友推薦』→ Amazon Neptune 圖資料庫。",
        "看到『即時高併發購物車／Session，每秒數十萬次 Key-Value 讀寫』→ DynamoDB（不是 Redshift！）。"
      ],
      takeaway: "交易關聯＝RDS/Aurora；高併發 Key-Value＝DynamoDB；BI 倉儲分析＝Redshift；全文檢索＝OpenSearch；關係網圖＝Neptune；時序感測＝Timestream。"
    },
    {
      id: "saa-t14",
      domainId: "saa-d3",
      title: "[Task 3.4] 企業級網路架構：Peering、Transit Gateway、VPN、Direct Connect 與 Placement Groups",
      services: ["VPC Peering", "Transit Gateway", "Site-to-Site VPN", "Direct Connect", "Placement Groups"],
      core: "當公司成長到數十個 VPC 並需要與地端機房安全高速互連時，網路拓樸設計決定了效能、可維護性與穩定度。",
      specs: [
        "VPC Peering：點對點直連（CIDR 不可重疊），**不具遞移性（Non-transitive）**（A 連 B、B 連 C 不代表 A 可連 C），適合少數幾個 VPC。",
        "AWS Transit Gateway (TGW)：中心輻射型（Hub-and-Spoke）雲端路由器，輕鬆串連數十～數千個 VPC、VPN 與 Direct Connect，大幅簡化網狀拓樸管理！",
        "Site-to-Site VPN（走公網 IPSec 加密，數分鐘建好、便宜但延遲與頻寬受公網影響）vs. AWS Direct Connect (DX)（實體專線直連 AWS，頻寬穩定高達 100Gbps、低延遲，但建置需數週且預設不加密，需額外疊加 IPSec VPN 或 MACsec 加密！）。",
        "EC2 Placement Groups：Cluster（同機架最低延遲最高吞吐，給 HPC/ML）、Spread（分散不同底層硬體，最多每 AZ 7 台，給關鍵高可用節點）、Partition（分區隔離，給 HDFS/Kafka/Cassandra 大數據分散式叢集）。"
      ],
      traps: [
        "看到『連接 50 個 VPC 與地端資料中心，要求最低維運與集中路由管理』→ AWS Transit Gateway（不要選 VPC Peering 網狀連接！）。",
        "看到『已拉 Direct Connect 專線，法規要求專線上的流量也必須全程端到端加密』→ Direct Connect + Site-to-Site VPN over Public VIF（或 MACsec）。",
        "看到『兩週內就要緊急連通地端與 AWS 機房』→ Site-to-Site VPN（Direct Connect 專線拉線需要數週至數月來不及！）。"
      ],
      takeaway: "少數 VPC＝Peering（無遞移）；數十個 VPC＋地端＝Transit Gateway；急用便宜加密＝VPN；穩定大頻寬專線＝Direct Connect（要加密需疊 VPN/MACsec）。"
    },
    {
      id: "saa-t15",
      domainId: "saa-d3",
      title: "[Task 3.5] 高效能資料擷取、串流分析與無伺服器資料湖管線",
      services: ["Kinesis Data Streams", "Amazon Data Firehose", "Amazon MSK", "AWS Glue", "Amazon Athena", "QuickSight"],
      core: "官方 Task 3.5 專門考「大量即時事件如何穩定收進雲端、轉換格式（如 JSON 轉 Parquet）並進行無伺服器分析與視覺化」。",
      specs: [
        "Kinesis Data Streams：即時串流緩衝（需管 Shard 或用 On-Demand 模式），支援多消費者重複讀取、保留 1–365 天，適合自訂即時分析程式。",
        "Amazon Data Firehose（原 Kinesis Data Firehose）：全託管無伺服器『近即時』串流投遞，可自動批次轉換 JSON→Parquet、壓縮並直接寫入 S3 / Redshift / OpenSearch，完全免管 Shard！",
        "AWS Glue：無伺服器 ETL（Spark）＋ Glue Data Catalog（統一資料目錄）＋ Glue Crawler（自動掃描 S3 推斷 Schema）。",
        "Amazon Athena：無伺服器互動式 SQL 引擎，直接對 S3 檔案執行查詢，按『掃描的資料量（每 TB $5）』計費！搭配 Parquet 欄式壓縮＋依日期分區（Partitioning）可大幅降本提速。",
        "Amazon QuickSight：無伺服器商業智慧（BI）儀表板，直接視覺化 Athena / Redshift / S3 數據。"
      ],
      traps: [
        "看到『最低維運將串流 JSON 日誌自動轉成 Parquet 存入 S3，不需即時自訂消費邏輯』→ Amazon Data Firehose（不要選要管 Shard 的 Kinesis Data Streams！）。",
        "看到『降低 Amazon Athena 查詢費用並加速十倍』→ 將 CSV/JSON 轉成 Apache Parquet 壓縮格式並做 S3 分區（如 year=/month=/day=）。"
      ],
      takeaway: "免管 Shard 自動寫 S3/轉 Parquet＝Data Firehose；多消費者即時串流＝Kinesis Data Streams；無伺服器 ETL＝Glue；直接 SQL 查 S3＝Athena。"
    },
    {
      id: "saa-t16",
      domainId: "saa-d4",
      title: "[Task 4.3 & 4.4] 資料庫與網路成本最佳化、帳單監控與治理",
      services: ["Aurora Serverless v2", "DynamoDB On-Demand", "AWS Budgets", "Cost Explorer", "Compute Optimizer", "Trusted Advisor"],
      core: "Domain 4 不只考 EC2 Spot 與 S3 層級，還涵蓋「資料庫計費選型」、「減少跨 AZ / NAT 網路費」以及「多帳號預算警報與資源減肥建議」。",
      specs: [
        "資料庫降本：間歇性或難以預測的關聯式流量選 Aurora Serverless v2（秒級自動伸縮 ACU）；不可預測突發的 NoSQL 流量選 DynamoDB On-Demand（穩定可預測大量讀寫改 Provisioned + Auto Scaling + Reserved Capacity 更省）。",
        "網路降本三招：① 同 AZ 內通訊免費、跨 AZ 通訊收費（高流量批次叢集可考慮放同 AZ）；② Private Subnet 存 S3/DynamoDB 用免費 Gateway Endpoint 避開 NAT Gateway 每 GB 處理費；③ S3 前掛 CloudFront 減少回源與出口費。",
        "帳單治理工具：AWS Budgets（設定預算上限，超標或預測超標時自動透過 SNS 告警或觸發動作）、Cost Explorer（視覺化歷史花費與預測未來 12 個月趨勢）、AWS Compute Optimizer（用 ML 分析 CloudWatch 指標，找出過度配置的 EC2/EBS/Lambda/ECS 幫你減肥）、Cost Allocation Tags（用標籤拆分各部門成本）。"
      ],
      traps: [
        "看到『當月花費快要超過 $5,000 美元時自動發 Email 告警』→ AWS Budgets（不是 Cost Explorer！）。",
        "看到『分析過去 14 天 CPU/記憶體使用率，自動建議把過度配置的 m5.2xlarge 降級成 m5.large』→ AWS Compute Optimizer。"
      ],
      takeaway: "預算超標告警＝AWS Budgets；歷史花費趨勢圖＝Cost Explorer；自動建議機型降規省錢＝Compute Optimizer；波動關聯 DB＝Aurora Serverless v2。"
    }
  ],
  comparisons: [
    {
      id: "saa-c1",
      title: "Amazon S3 儲存層級（Storage Classes）速查表",
      headers: ["儲存層級", "最小保存天數", "取回延遲", "AZ 備援", "最典型考題場景"],
      rows: [
        ["S3 Standard", "無", "毫秒", ">= 3 AZ", "頻繁存取的網站素材、即時分析熱資料"],
        ["S3 Intelligent-Tiering", "無（收少許監控費）", "毫秒", ">= 3 AZ", "存取模式未知或隨時間劇烈變化的資料"],
        ["S3 Standard-IA", "30 天", "毫秒", ">= 3 AZ", "不常存取但需要時必須立即取回（如災難備份）"],
        ["S3 One Zone-IA", "30 天", "毫秒", "單一 AZ", "不常存取且『可重新產生』的非關鍵資料（如圖片縮圖）"],
        ["S3 Glacier Instant Retrieval", "90 天", "毫秒", ">= 3 AZ", "每季存取一次但要求毫秒級立即讀取（如醫療影像、新聞存檔）"],
        ["S3 Glacier Flexible Retrieval", "90 天", "1 分鐘 ~ 12 小時", ">= 3 AZ", "年度稽核歸檔，可等待數分鐘至數小時"],
        ["S3 Glacier Deep Archive", "180 天", "12 ~ 48 小時", ">= 3 AZ", "法規要求保存 7–10 年、最低儲存成本"]
      ]
    },
    {
      id: "saa-c2",
      title: "Security Group vs. Network ACL (NACL)",
      headers: ["比較維度", "Security Group (SG)", "Network ACL (NACL)"],
      rows: [
        ["作用層級", "實例 / ENI 層級", "Subnet（子網路）層級"],
        ["狀態特性", "有狀態（Stateful）：放行入站自動放行回程", "無狀態（Stateless）：入站與出站必須分別設定規則"],
        ["規則類型", "僅支援 Allow 規則（無法明確 Deny）", "同時支援 Allow 與 Deny 規則"],
        ["評估順序", "評估所有套用的規則後取聯集", "依規則編號由小到大，命中第一條即停止"],
        ["典型考題關鍵字", "允許 ALB 連到 Web EC2（可參照另一個 SG ID）", "明確封鎖特定惡意 IP 網段、別忘記放行出站 1024–65535"]
      ]
    },
    {
      id: "saa-c3",
      title: "SQS vs. SNS vs. EventBridge vs. Kinesis Data Streams",
      headers: ["服務", "通訊模式", "保留/重播", "排序能力", "最典型考題場景"],
      rows: [
        ["Amazon SQS", "點對點佇列（Pull 拉取）", "最多 14 天（消費後刪除）", "FIFO 支援嚴格順序", "解耦前後端、削峰填谷、背景非同步工作佇列"],
        ["Amazon SNS", "Pub/Sub 推播（Push）", "不保留訊息", "SNS FIFO 支援", "一對多 Fan-out 廣播通知（Email/SMS/Lambda/多個 SQS）"],
        ["Amazon EventBridge", "事件匯流排（規則路由）", "支援 Archive & Replay", "無嚴格全域順序", "依 JSON 內容過濾路由、串接第三方 SaaS、Cron 排程"],
        ["Kinesis Data Streams", "即時串流（多消費者可重複讀）", "1 天 ~ 365 天", "單一 Shard 內依 Partition Key 有序", "即時串流分析、點擊流、IoT 感測器大量連續資料"]
      ]
    },
    {
      id: "saa-c4",
      title: "Gateway VPC Endpoint vs. Interface VPC Endpoint",
      headers: ["比較項目", "Gateway Endpoint", "Interface Endpoint (PrivateLink)"],
      rows: [
        ["支援服務", "僅限 Amazon S3 與 DynamoDB", "幾乎所有其他 AWS 服務（SQS/KMS/Secrets Manager/SageMaker 等）"],
        ["運作方式", "在 Route Table 加入前綴清單路由條目", "在指定 Subnet 建立帶私有 IP 的 ENI"],
        ["費用", "完全免費（無每小時費、無流量費）", "收取每小時 ENI 費用 ＋ 每 GB 資料處理費"],
        ["跨地端存取（VPN/DX）", "不可直接從地端透過 VPN/DX 使用", "可從地端透過 VPN / Direct Connect 存取"]
      ]
    },
    {
      id: "saa-c5",
      title: "AWS 資料庫全家桶速查對照表（Task 3.3 核心）",
      headers: ["資料庫服務", "資料類型", "核心優勢", "最典型考題場景"],
      rows: [
        ["Amazon RDS / Aurora", "關聯式 (SQL)", "ACID 交易、Multi-AZ 容錯、Read Replica 讀擴展", "ERP、金融帳務、電商訂單系統"],
        ["Amazon DynamoDB", "NoSQL (Key-Value/文件)", "個位數毫秒、無限擴展、Serverless、Global Tables", "購物車、遊戲狀態、高併發 Session 與 IoT 寫入"],
        ["Amazon Redshift", "OLAP 資料倉儲", "PB 級欄式儲存、複雜 SQL 大數據聚合", "企業 BI 報表、跨年歷史營運分析"],
        ["Amazon ElastiCache (Redis)", "記憶體內快取", "亞毫秒延遲、Sorted Sets、Pub/Sub", "即時排行榜、減輕資料庫重複讀取、存放 Session"],
        ["Amazon OpenSearch", "搜尋引擎", "全文檢索、模糊查詢、日誌即時視覺化", "電商商品搜尋欄、集中化系統日誌查詢"],
        ["Amazon Neptune", "圖資料庫 (Graph)", "毫秒遍歷數十億節點關聯關係", "社群好友推薦、洗錢詐欺關聯網絡、知識圖譜"]
      ]
    },
    {
      id: "saa-c6",
      title: "混合雲與多 VPC 互連方案對照（Task 3.4 核心）",
      headers: ["方案", "架構型態", "建置時間", "傳輸加密", "最典型考題場景"],
      rows: [
        ["VPC Peering", "1 對 1 點對點（無遞移性）", "數分鐘", "AWS 骨幹私網", "2–5 個 VPC 之間簡單私網互通（CIDR 不可重疊）"],
        ["AWS Transit Gateway", "中心輻射 Hub-and-Spoke", "數分鐘", "AWS 骨幹私網", "連接數十～數千個 VPC 與地端 VPN/DX 的企業樞紐"],
        ["Site-to-Site VPN", "走公網 IPSec 通道", "數分鐘", "預設 IPSec 加密", "快速便宜連通地端、或作為 Direct Connect 備援線路"],
        ["AWS Direct Connect (DX)", "實體專屬光纖線路", "數週～數月", "預設不加密（需疊 VPN/MACsec）", "要求極低延遲、穩定大頻寬（10–100Gbps）與大流量省費"]
      ]
    },
    {
      id: "saa-c7",
      title: "Kinesis Data Streams vs. Data Firehose vs. Athena vs. Glue（Task 3.5）",
      headers: ["服務", "角色定位", "是否需管 Shard/伺服器", "最典型考題場景"],
      rows: [
        ["Kinesis Data Streams", "即時串流緩衝與多消費者處理", "需管理 Shard（或用 On-Demand）", "毫秒～秒級即時詐欺計算、多組消費者重複回放資料"],
        ["Amazon Data Firehose", "近即時無伺服器串流投遞＋格式轉換", "全託管免管理", "免維運把串流 JSON 自動轉成 Parquet 存入 S3 / Redshift"],
        ["AWS Glue", "無伺服器 Spark ETL ＋ Data Catalog", "全託管免管理", "定期對 S3 資料湖做清理、轉換與自動掃描 Schema"],
        ["Amazon Athena", "無伺服器互動式 SQL 查詢引擎", "全託管按掃描 TB 計費", "直接用標準 SQL 分析 S3 Parquet 檔案免搬進資料庫"]
      ]
    }
  ],
  flashcards: [
    { id: "saa-f1", domainId: "saa-d1", q: "Private Subnet 的 EC2 需要存取 S3，要求流量不走公網且成本最低，應選哪個服務？", a: "S3 Gateway VPC Endpoint。\n原因：完全免費（無每小時費與流量處理費），透過 Route Table 將 S3 流量導向 AWS 骨幹網路，比 NAT Gateway 與 Interface Endpoint 更省錢且安全。" },
    { id: "saa-f2", domainId: "saa-d1", q: "IAM 政策評估中，如果某個 Policy 允許 s3:*，另一個 SCP 或 Resource Policy 明確 Deny s3:DeleteObject，結果是什麼？", a: "拒絕（Explicit Deny 永遠優先）。\n口訣：Explicit Deny > Explicit Allow > Implicit Deny。" },
    { id: "saa-f3", domainId: "saa-d1", q: "需要自動定期輪換 RDS 資料庫密碼且維運負擔最低，選 Secrets Manager 還是 SSM Parameter Store？", a: "AWS Secrets Manager。\n雖然 Parameter Store (Standard) 免費，但只有 Secrets Manager 原生內建與 RDS / Aurora / Redshift 整合的自動密碼輪換功能。" },
    { id: "saa-f4", domainId: "saa-d1", q: "公司想自動掃描所有 S3 Bucket 中是否誤存客戶信用卡號或身分證字號（PII），應使用哪個服務？", a: "Amazon Macie。\nMacie 利用機器學習自動探索並分類 S3 中的敏感個資，並可透過 EventBridge 觸發告警。" },
    { id: "saa-f5", domainId: "saa-d1", q: "要封鎖特定單一惡意 IP 存取 VPC 內的 Web 伺服器，Security Group 可以做到嗎？", a: "不行！Security Group 只支援 Allow 規則。\n必須在 Subnet 層級使用 Network ACL (NACL) 設定 Deny 規則，或在 HTTP/HTTPS 應用層使用 AWS WAF 封鎖。" },
    { id: "saa-f6", domainId: "saa-d2", q: "RDS Multi-AZ 與 RDS Read Replica 的核心差異是什麼？", a: "• Multi-AZ：同步複寫、用於『高可用性與自動容錯移轉』，備援機不接受讀取流量。\n• Read Replica：非同步複寫、用於『分擔讀取效能壓力』，可跨 Region 部署。" },
    { id: "saa-f7", domainId: "saa-d2", q: "一筆訂單建立後，需要同時觸發『寄送確認信』、『扣減庫存』、『寫入分析系統』三個獨立微服務且不能漏訊，最佳架構是什麼？", a: "SNS + SQS Fan-out（扇出）模式。\n訂單服務發布訊息到一個 SNS Topic，再由 SNS 推送給 3 個各自的 SQS Queue，三個下游服務各自獨立消費、互不影響。" },
    { id: "saa-f8", domainId: "saa-d2", q: "何時該用 ALB，何時該用 NLB？", a: "• ALB (L7)：HTTP/HTTPS、依 URL Path/Host 路由、整合 WAF/Cognito。\n• NLB (L4)：TCP/UDP、超低延遲、百萬級 RPS、需要『固定靜態 Elastic IP』供客戶端白名單使用。" },
    { id: "saa-f9", domainId: "saa-d2", q: "四種災難復原（DR）策略中，哪一種最省錢但 RTO/RPO 最長？哪一種「僅資料庫保持即時同步、應用層關機」？", a: "• 最省錢：Backup and Restore。\n• 僅核心資料同步、運算層關機（需災難時才啟動）：Pilot Light。\n• 縮小版完整環境持續運作：Warm Standby。\n• 雙活最低 RTO/RPO：Multi-Site Active-Active。" },
    { id: "saa-f10", domainId: "saa-d3", q: "AWS Lambda 單次執行的最大時間上限是多少？若資料處理需要 40 分鐘應改用什麼？", a: "Lambda 單次執行上限為 15 分鐘。\n超過 15 分鐘的無伺服器任務應改用 Amazon ECS on AWS Fargate 或 AWS Batch（或拆分為 Step Functions 多步驟）。" },
    { id: "saa-f11", domainId: "saa-d3", q: "多台跨 AZ 的 Linux EC2 需要同時讀寫共享同一份設定與上傳檔案，應選 EBS、EFS 還是 S3？", a: "Amazon EFS。\nEFS 提供跨多 AZ、可同時掛載給數千台 Linux 實例的標準 NFS/POSIX 共享檔案系統（EBS 綁定單一 AZ，S3 是物件儲存非 POSIX 檔案系統）。" },
    { id: "saa-f12", domainId: "saa-d3", q: "DynamoDB 讀取延遲希望從個位數毫秒降至微秒級，且不想大幅改寫應用程式碼，應使用什麼？", a: "Amazon DynamoDB Accelerator (DAX)。\nDAX 是專為 DynamoDB 打造的記憶體內快取，API 與 DynamoDB 相容（注意：不適用於需要強一致性讀取的查詢）。" },
    { id: "saa-f13", domainId: "saa-d4", q: "S3 裡的資料存取頻率完全無法預測，有時熱有時冷，如何用最低維運成本省下儲存費？", a: "S3 Intelligent-Tiering。\n它會自動監控物件存取模式並在頻繁/不頻繁/歸檔層間自動移動，且沒有資料檢索費（Retrieval Fee）。" },
    { id: "saa-f14", domainId: "saa-d4", q: "EC2 執行的批次影片轉檔工作可容忍中斷、支援從檢查點續跑，哪種計費模式最省錢？", a: "EC2 Spot Instances（最高可比 On-Demand 節省 90% 費用）。AWS 回收前會提前 2 分鐘發出中斷通知。" },
    { id: "saa-f15", domainId: "saa-d4", q: "圖片縮圖可隨時由原圖重新生成，少有人讀取但需毫秒級取得，應放在哪個 S3 層級最省錢？", a: "S3 One Zone-IA。\n因資料可重新產生（非不可替代），放在單一 AZ 可比 Standard-IA 再節省約 20% 儲存費，同時保有毫秒級取回速度。" },
    { id: "saa-f16", domainId: "saa-d1", q: "想徹底關閉 EC2 的 SSH 22 埠與 Bastion Host，讓維運工程師仍可安全登入 Private Subnet EC2 並稽核所有指令，應使用哪個服務？", a: "AWS Systems Manager (SSM) Session Manager。\n透過 IAM Role 與 SSM Agent 連線，不需公開 IP、不需管理 SSH 金鑰，所有操作紀錄可自動寫入 S3 / CloudWatch。" },
    { id: "saa-f17", domainId: "saa-d1", q: "手機 App 有 50 萬名一般消費者，要支援 Google/Apple 登入並讓他們安全存取自己的 S3 檔案，該建 50 萬個 IAM User 嗎？", a: "絕對不要！應使用 Amazon Cognito。\nUser Pools 負責終端用戶註冊登入，Identity Pools 負責換發短期 AWS STS 憑證供 App 存取 S3/DynamoDB。" },
    { id: "saa-f18", domainId: "saa-d2", q: "要把地端 Oracle 資料庫遷移至 AWS Aurora PostgreSQL，且切換過程幾乎不能停機，應使用哪兩個工具組合？", a: "AWS SCT（Schema Conversion Tool，先轉換異質資料庫結構）＋ AWS DMS（Database Migration Service，開啟 CDC 持續同步變更）。" },
    { id: "saa-f19", domainId: "saa-d3", q: "公司有 40 個 VPC 需要互相通訊並統一連回地端資料中心，該用 VPC Peering 還是 Transit Gateway？為什麼？", a: "AWS Transit Gateway。\n因為 VPC Peering 不具遞移性（Non-transitive），40 個 VPC 兩兩互連會產生數百條複雜連線；Transit Gateway 採中心輻射（Hub-and-Spoke）集中管理路由。" },
    { id: "saa-f20", domainId: "saa-d3", q: "希望以最低維運負擔把大量串流 JSON 日誌自動轉成 Apache Parquet 寫入 S3，再用無伺服器 SQL 分析，最佳組合是什麼？", a: "Amazon Data Firehose（免管 Shard 自動轉 Parquet 存 S3）＋ AWS Glue Data Catalog ＋ Amazon Athena（直接 SQL 查 S3，搭 Parquet 分區最省錢）。" },
    { id: "saa-f21", domainId: "saa-d3", q: "已拉好 AWS Direct Connect 實體專線，但法規要求專線上的流量也必須全程加密，Direct Connect 預設有加密嗎？怎麼解決？", a: "Direct Connect 預設不加密！\n解決方式是在 Direct Connect 上疊加 Site-to-Site IPSec VPN（透過 Public VIF），或於 10G/100G 專線啟用 MACsec 加密。" },
    { id: "saa-f22", domainId: "saa-d4", q: "AWS Budgets、Cost Explorer 與 Compute Optimizer 三者各自的核心用途是什麼？", a: "• AWS Budgets：設定花費上限並於超標／預測超標時發告警。\n• Cost Explorer：視覺化歷史花費與未來 12 個月預測。\n• Compute Optimizer：用 ML 分析使用率，自動建議把過度配置的 EC2/EBS/Lambda 降規省錢。" }
  ]
};
