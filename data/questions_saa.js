window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.QUESTIONS_SAA = [
  // ==================== DOMAIN 1: Secure Architectures ====================
  {
    id: "SAA-Q01",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家金融公司在 Private Subnet 中部署了一組 EC2 實例，負責將每日交易報表上傳至 Amazon S3。資安團隊要求所有流量不得經過公開網際網路，且希望以「最低網路傳輸成本」實作。架構師應該採用哪種方案？",
    options: [
      "在 Public Subnet 部署 NAT Gateway，並將 Private Subnet 的 Route Table 預設路由指向 NAT Gateway。",
      "在 VPC 建立 S3 Gateway VPC Endpoint，並將其關聯至 Private Subnet 的 Route Table。",
      "為 EC2 實例分配 Elastic IP，並透過 Security Group 僅允許 S3 公開 IP 網段的出站流量。",
      "建立 S3 Interface VPC Endpoint (AWS PrivateLink)，並關閉 S3 Bucket 的公開存取。"
    ],
    answers: [1],
    keywords: ["Private Subnet", "S3", "不得經過公網", "最低成本"],
    summary: "S3 Gateway VPC Endpoint 完全免費（無每小時費與資料處理費），且流量全程走 AWS 內部骨幹網路，是 Private Subnet 連 S3 的標準最佳實踐。",
    rationales: [
      "NAT Gateway 需收取每小時費用與每 GB 資料處理費，且流量仍需經過 Internet Gateway 進出公網端點。",
      "正確！Gateway Endpoint 專為 S3 與 DynamoDB 設計，完全免費且不經過公網。",
      "Private Subnet 本身不應配置公網 IP 直接走 Internet，違反資安隔離要求。",
      "Interface Endpoint 雖可走私網，但需收取每小時 ENI 費用與每 GB 資料處理費，不符合『最低成本』條件。"
    ]
  },
  {
    id: "SAA-Q02",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "某個部署在 EC2 上的 Web 應用程式需要連線到 Amazon RDS for PostgreSQL 資料庫。資安合規要求資料庫密碼必須每 30 天自動輪換一次，且開發與維運團隊希望以「最低維運負擔」達成此需求。應該選擇哪項服務？",
    options: [
      "將密碼以 SecureString 存放在 AWS Systems Manager Parameter Store，並啟用預設自動輪換功能。",
      "將密碼存放在 AWS Secrets Manager，並啟用與 RDS 原生整合的自動輪換（Automatic Rotation）。",
      "將密碼加密後存放在 Amazon S3，並搭配 AWS KMS 每年自動輪換金鑰。",
      "在 EC2 Launch Template 的 User Data 中寫入腳本，每月透過 cron 更改 RDS 密碼。"
    ],
    answers: [1],
    keywords: ["RDS 密碼", "每 30 天自動輪換", "最低維運負擔"],
    summary: "AWS Secrets Manager 原生內建與 RDS / Aurora / Redshift 整合的自動密碼輪換機制，不需自行撰寫輪換邏輯。",
    rationales: [
      "SSM Parameter Store 沒有『原生自動輪換』功能（需自行撰寫 Lambda + EventBridge 實作），維運負擔較高。",
      "正確！Secrets Manager 內建自動輪換範本，可直接安全輪換 RDS 憑證。",
      "KMS 金鑰輪換僅輪換加密金鑰本身，並不會更改資料庫的登入密碼。",
      "自行在 EC2 寫 cron 腳本維護風險高、容易發生憑證不同步，且維運負擔大。"
    ]
  },
  {
    id: "SAA-Q03",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家企業在 AWS Organizations 中管理 25 個 AWS 帳號。資安長要求除了安全審計團隊所在的帳號外，所有開發與測試帳號內的任何使用者（包含該帳號的 Administrator 與 Root 使用者）都不得在 `us-east-1` 與 `ap-northeast-1` 以外的 Region 建立資源。最佳實作方式為何？",
    options: [
      "在每個開發與測試帳號的 IAM 中建立 Deny Policy 並套用到所有 IAM Group。",
      "建立 AWS Organizations Service Control Policy (SCP) 搭配 `aws:RequestedRegion` 條件拒絕其他 Region，並將 SCP 套用到開發與測試帳號所屬的 OU。",
      "啟用 AWS Config 規則偵測非核准 Region 的資源，並透過 SNS 寄信通知管理員手動刪除。",
      "為每個開發帳號的 IAM Role 設定 Permission Boundary 限制 Region。"
    ],
    answers: [1],
    keywords: ["AWS Organizations", "多帳號", "包含 Root 使用者皆受限", "預防性控制"],
    summary: "Organizations SCP 可對整個 OU 內的所有成員帳號（包含成員帳號的 Root 與 Admin）強制設定權限護欄（Preventive Guardrail）。",
    rationales: [
      "IAM Policy 無法限制成員帳號的 Root 使用者，且逐帳號維護違反集中管理原則。",
      "正確！SCP 套用在 OU 上能集中、預防性地限制包含 Root 在內的所有身分，且不影響安全審計 OU。",
      "AWS Config 屬於偵測性（Detective）而非預防性控制，資源仍會被建立出來。",
      "Permission Boundary 不影響 Root 使用者，且需要逐一掛載在各個 IAM 實體上。"
    ]
  },
  {
    id: "SAA-Q04",
    domainId: "saa-d1",
    difficulty: "難",
    multiSelect: false,
    stem: "安全團隊在分析 ALB 存取日誌時，發現來自特定三個惡意 IP 位址的機器人正在持續發動 SQL Injection 與異常高頻請求，拖垮後端 EC2 伺服器。架構師應採用哪個方案快速且精準地阻擋這些攻擊？",
    options: [
      "在 EC2 的 Security Group 中新增針對這三個惡意 IP 的 Deny 入站規則。",
      "將 AWS WAF 關聯至 ALB，啟用 AWS Managed Rules (SQLi 防護) 與 Rate-based / IP Set 封鎖規則。",
      "將 ALB 換成 NLB，並啟用 AWS Shield Standard。",
      "在 Amazon GuardDuty 中加入這三個 IP 到威脅清單，讓 GuardDuty 自動封鎖連線。"
    ],
    answers: [1],
    keywords: ["ALB", "SQL Injection", "惡意 IP", "高頻請求"],
    summary: "AWS WAF 運作在 Layer 7，可直接掛載於 ALB，同時提供 SQLi 檢測、IP 封鎖與 Rate-based 限流。",
    rationales: [
      "Security Group 僅支援 Allow 規則，不支援 Deny 規則！",
      "正確！AWS WAF 是防禦 L7 SQL Injection 與 Rate-based 惡意流量的標準解。",
      "NLB 與 Shield Standard 運作在 L3/L4，無法檢視並阻擋 L7 的 SQL Injection。",
      "GuardDuty 是『偵測』服務，本身不會主動阻斷線上網路封包。"
    ]
  },
  {
    id: "SAA-Q05",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家醫療新創公司將大量病患掃描表單與報告存放在數十個 Amazon S3 Bucket 中。稽核團隊擔心有工程師不小心上傳了未遮罩的身分證字號與病歷個資（PII），希望建立一套「自動化、最低維運負擔」的機制來持續掃描 S3 並於發現敏感資料時發出警報。應選用哪項服務？",
    options: [
      "Amazon Inspector",
      "Amazon Macie 搭配 Amazon EventBridge 與 Amazon SNS",
      "AWS CloudTrail Insights",
      "AWS Trusted Advisor"
    ],
    answers: [1],
    keywords: ["S3", "敏感個資 PII", "自動掃描與告警"],
    summary: "Amazon Macie 專門使用機器學習掃描並分類 S3 中的敏感資料（PII），發現異常時透過 EventBridge 發送告警。",
    rationales: [
      "Amazon Inspector 是掃描 EC2、ECR 容器與 Lambda 的軟體 CVE 漏洞，不負責掃描 S3 內的個資。",
      "正確！Macie + EventBridge + SNS 是 AWS 偵測 S3 PII 外洩的標準架構。",
      "CloudTrail Insights 偵測的是帳號異常 API 呼叫量，不是檔案內容中的個資。",
      "Trusted Advisor 檢查的是 S3 Bucket 是否公開（設定層級），不會掃描檔案裡面的 PII 內容。"
    ]
  },
  {
    id: "SAA-Q06",
    domainId: "saa-d1",
    difficulty: "難",
    multiSelect: true,
    stem: "一家企業要求所有存取核心財務 S3 Bucket 的傳輸都必須使用 HTTPS（TLS）加密，且存放在 S3 內的物件必須使用客戶自管金鑰加密並能在 CloudTrail 中審計每一次金鑰解密紀錄。請選出「兩項」最符合需求的設定（複選 2 項）：",
    options: [
      "在 S3 Bucket Policy 加入明確 Deny 規則，搭配條件 `\"Bool\": {\"aws:SecureTransport\": \"false\"}`。",
      "在 S3 Bucket 預設加密啟用 SSE-S3。",
      "在 S3 Bucket 預設加密啟用 SSE-KMS，並指定客戶自管 KMS Key (CMK)。",
      "在 S3 Bucket Policy 中設定 `aws:SecureTransport: true` 為 Allow 即可阻擋 HTTP。",
      "改用 S3 Presigned URL 並將過期時間設為 7 天。"
    ],
    answers: [0, 2],
    keywords: ["強制 HTTPS", "客戶自管金鑰", "CloudTrail 審計解密紀錄", "選兩項"],
    summary: "強制 HTTPS 必須用 Explicit Deny + `aws:SecureTransport: false`；需要金鑰權限控制與 CloudTrail 解密審計必須用 SSE-KMS (CMK)。",
    rationales: [
      "正確！只有 Explicit Deny 才能確保即使 IAM User 擁有 s3:* 權限，只要不用 HTTPS 一律被拒。",
      "SSE-S3 由 AWS 全管金鑰，無法透過 KMS 在 CloudTrail 中個別審計金鑰權限與解密呼叫。",
      "正確！SSE-KMS 搭配 CMK 同時滿足客戶自管金鑰生命週期與 CloudTrail 金鑰使用稽核。",
      "只寫 Allow 不寫 Deny 時，若 IAM Policy 另行允許了 s3:GetObject，HTTP 請求依然會通過！",
      "Presigned URL 無法強制禁止 HTTP 或提供 KMS 審計。"
    ]
  },

  // ==================== DOMAIN 2: Resilient Architectures ====================
  {
    id: "SAA-Q07",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "某電商平台的訂單系統使用 Amazon RDS for MySQL。每逢大促銷與月底報表產出時，大量分析查詢會把資料庫 CPU 衝到 98%，導致前台顧客下單嚴重延遲。架構師該如何以最小程式碼改動解決讀取瓶頸？",
    options: [
      "開啟 RDS Multi-AZ 部署，並將報表查詢指向備援（Standby）實例。",
      "建立一個或多個 RDS Read Replica，並將報表分析查詢的連線端點指向 Read Replica。",
      "將 RDS 的 EBS 磁碟類型從 gp3 改為 st1。",
      "停用 RDS 自動備份功能以節省 I/O。"
    ],
    answers: [1],
    keywords: ["RDS", "大量報表讀取查詢", "CPU 98%", "分流讀取壓力"],
    summary: "RDS Read Replica 專用於水平分流讀取流量；RDS Multi-AZ 的 Standby 實例不接受外部讀取請求。",
    rationales: [
      "常見陷阱！RDS Multi-AZ 僅用於高可用自動容錯移轉，Standby 實例無法用來分擔讀取查詢。",
      "正確！Read Replica 透過非同步複寫獨立承載報表讀取流量，不影響主庫下單寫入。",
      "RDS 不支援 st1，且 st1 是低速 HDD，會讓效能更差。",
      "停用備份無法解決讀取 CPU 過載，還會帶來嚴重資料遺失風險。"
    ]
  },
  {
    id: "SAA-Q08",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一個金融轉帳系統收到交易請求後，必須確保同一帳號的扣款與入帳事件「嚴格依照發生順序處理」，且絕對不可發生「重複處理（重複扣款）」。系統希望採用無伺服器佇列進行解耦，應選擇哪項設定？",
    options: [
      "Amazon SQS Standard Queue 搭配 Long Polling。",
      "Amazon SQS FIFO Queue 搭配 MessageGroupId 與 MessageDeduplicationId。",
      "Amazon SNS Standard Topic 直接觸發 AWS Lambda。",
      "Amazon EventBridge 搭配 S3 緩衝。"
    ],
    answers: [1],
    keywords: ["嚴格順序", "不可重複處理", "解耦佇列"],
    summary: "SQS FIFO（First-In-First-Out）提供嚴格順序保證與 5 分鐘內的恰好一次（Exactly-once）去重處理。",
    rationales: [
      "SQS Standard 僅提供最佳努力排序與至少一次（At-least-once）投遞，可能亂序或重複。",
      "正確！SQS FIFO 透過 MessageGroupId 確保同群組嚴格有序，透過 MessageDeduplicationId 避免重複處理。",
      "SNS Standard 不保證順序也不保證不重複，且無法做緩衝削峰。",
      "EventBridge 沒有嚴格全域順序保證，不適合金融扣款排序佇列。"
    ]
  },
  {
    id: "SAA-Q09",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "某網站部署在 Auto Scaling Group 內的 EC2 上，前方掛載 Application Load Balancer (ALB)。當系統因應流量下降而自動縮減（Scale-in）EC2 時，許多正在購物的用戶會被突然登出且購物車清空。架構師應如何改進此架構？",
    options: [
      "在 ALB 上開啟 Sticky Sessions（黏性工作階段），並將 Cookie 效期延長至 24 小時。",
      "改用 Network Load Balancer (NLB) 取代 ALB。",
      "將應用程式改為無狀態（Stateless），把 Session 與購物車資料集中存放在 Amazon ElastiCache (Redis) 或 Amazon DynamoDB。",
      "將 Auto Scaling Group 的最小實例數調高並停用縮容策略。"
    ],
    answers: [2],
    keywords: ["Auto Scaling 縮容", "用戶被登出", "購物車清空", "無狀態化"],
    summary: "當 EC2 被終止時，存在本機記憶體/磁碟的 Session 會一起消失；將 Session 抽離至外部共用儲存（ElastiCache / DynamoDB）才是雲端高可用正解。",
    rationales: [
      "Sticky Sessions 只會把用戶固定導到同一台 EC2，一旦該 EC2 被縮容終止或故障，Session 依然會遺失！",
      "NLB 無法解決 EC2 本機儲存 Session 隨實例終止而消失的問題。",
      "正確！將狀態抽離到外部高可用快取/NoSQL 資料庫，讓 Web 層完全 Stateless。",
      "停用縮容會浪費大量費用，且遇到單台 EC2 硬體故障仍會遺失 Session。"
    ]
  },
  {
    id: "SAA-Q10",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "某線上影音平台每當有使用者上傳新影片至 S3 後，需要同時觸發三個獨立下游工作：(1) 轉檔成多種解析度、(2) 產生縮圖、(3) 內容合規審核。三個服務處理速度差異極大，且即使其中一個服務暫時維修也不得遺失任何待處理影片通知。最佳架構為何？",
    options: [
      "設定 S3 Event Notification 直接將同一前綴事件分別發送到三個不同的 AWS Lambda。",
      "設定 S3 Event Notification 發送到一個 Amazon SNS Topic，由該 Topic 扇出（Fan-out）推送至三個各自的 Amazon SQS Queue，各下游服務獨立消費自己的 Queue。",
      "設定 S3 Event Notification 寫入一個 SQS Queue，由三個下游服務共用同一個 Queue 輪流讀取。",
      "由三個下游服務每分鐘輪詢（Poll）一次 S3 ListObjects API 檢查新檔案。"
    ],
    answers: [1],
    keywords: ["一對多觸發", "處理速度不同", "維修時不遺失訊息"],
    summary: "SNS + 多個 SQS 的 Fan-out 模式可讓單一事件複製給多個獨立消費者，並由各自 SQS 保留訊息直到服務恢復。",
    rationales: [
      "S3 無法對完全相同的前綴設定多個重疊規則直接送不同目標，且 Lambda 缺少佇列緩衝，下游維修時重試完就會遺失。",
      "正確！SNS 負責一對多複製，各個 SQS 負責緩衝與獨立重試，完美解耦。",
      "單一 SQS 佇列的訊息被其中一個服務讀走刪除後，另外兩個服務就讀不到了！",
      "頻繁 ListObjects 效率差、延遲高且浪費 API 費用。"
    ]
  },
  {
    id: "SAA-Q11",
    domainId: "saa-d2",
    difficulty: "難",
    multiSelect: false,
    stem: "一家跨國企業的核心交易系統部署在 `ap-northeast-1`。管理層要求建立跨 Region 災難復原（DR）架構：災難發生時 RPO（資料遺失容忍）必須低於 5 分鐘，RTO（復原時間）需在 15 分鐘內完成，同時希望「盡可能控制平時備援區的運算成本」。哪一種 DR 策略最合適？",
    options: [
      "Backup and Restore：每天將資料庫備份至另一個 Region 的 S3，災難時重建環境。",
      "Pilot Light：在備援 Region 持續非同步複寫核心資料庫（如 Aurora Global Database），應用層 EC2/ECS 保持關閉，災難時透過 IaC/Auto Scaling 快速啟動。",
      "Multi-Site Active-Active：兩個 Region 皆以 100% 完整容量同時對外服務。",
      "僅在同一個 Region 開啟 Multi-AZ 即可滿足跨 Region DR。"
    ],
    answers: [1],
    keywords: ["跨 Region DR", "RPO < 5 分鐘", "RTO < 15 分鐘", "控制平時運算成本"],
    summary: "Pilot Light 僅保持核心資料層即時同步（達成極低 RPO），平時不開應用層運算實例（省錢），災難時快速拉起應用層滿足分鐘級 RTO。",
    rationales: [
      "Backup and Restore 的 RPO 與 RTO 通常為數小時，無法達成 5 分鐘 RPO 與 15 分鐘 RTO。",
      "正確！Pilot Light 在資料近乎即時同步與節省平時運算成本間取得最佳平衡。",
      "Active-Active 雖可達到近乎零 RTO/RPO，但雙倍滿載營運成本最高，不符合題目成本控制要求。",
      "單一 Region 的 Multi-AZ 無法抵禦整個 Region 等級的災難。"
    ]
  },
  {
    id: "SAA-Q12",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一家 B2B 物流系統提供 TCP-based 的追蹤 API 給數百家合作廠商。合作廠商的企業防火牆要求「必須提供固定不變的靜態 IP 位址」以便加入白名單，同時後端必須具備跨 AZ 高可用與超低延遲。架構師應在前端部署哪項服務？",
    options: [
      "Application Load Balancer (ALB)",
      "Network Load Balancer (NLB) 搭配每個 AZ 綁定 Elastic IP",
      "Amazon CloudFront",
      "Amazon API Gateway REST API"
    ],
    answers: [1],
    keywords: ["TCP", "固定靜態 IP", "防火牆白名單", "超低延遲"],
    summary: "NLB 運作在 Layer 4（原生支援 TCP/UDP），提供超低延遲且可直接綁定固定 Elastic IP 供客戶加入白名單。",
    rationales: [
      "ALB 僅支援 HTTP/HTTPS (L7)，且沒有原生靜態 IP（需另搭 Global Accelerator 才能取得靜態 IP）。",
      "正確！NLB 同時滿足 TCP 協定、超低延遲、跨 AZ 高可用與固定靜態 Elastic IP。",
      "CloudFront 僅支援 HTTP/HTTPS，不支援純 TCP 追蹤協定。",
      "API Gateway 僅支援 HTTP/REST/WebSocket，無單一固定靜態 IP。"
    ]
  },

  // ==================== DOMAIN 3: High-Performing Architectures ====================
  {
    id: "SAA-Q13",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "某內容管理系統（CMS）由跨 3 個 Availability Zone 的多台 Linux EC2 實例組成，所有 EC2 需要同時以標準 POSIX 檔案系統掛載並讀寫同一份媒體與設定目錄，容量需能自動擴展。應該選擇哪種儲存服務？",
    options: [
      "Amazon EBS 啟用 Multi-Attach",
      "Amazon EFS (Elastic File System)",
      "Amazon FSx for Windows File Server",
      "EC2 Instance Store"
    ],
    answers: [1],
    keywords: ["跨多 AZ", "多台 Linux EC2 同時讀寫", "POSIX 檔案系統", "自動擴展"],
    summary: "Amazon EFS 是完全託管的跨 AZ NFS/POSIX 共享檔案系統，可同時掛載給數千台 Linux EC2 並自動伸縮容量。",
    rationales: [
      "EBS Multi-Attach 僅支援單一 AZ 內的 io1/io2 磁碟，且需要額外的叢集檔案系統管理鎖定。",
      "正確！EFS 專為 Linux 跨 AZ 共享檔案系統設計，無須預先配置容量。",
      "FSx for Windows 是針對 Windows SMB 與 Active Directory 生態設計，非 Linux POSIX 首選。",
      "Instance Store 是單機臨時本地硬碟，無法共享且停機資料會遺失。"
    ]
  },
  {
    id: "SAA-Q14",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一款全球熱門的手機遊戲使用 Amazon DynamoDB 儲存玩家裝備與關卡設定資料（讀取佔 95%、寫入佔 5%）。隨著玩家暴增，團隊希望將 DynamoDB 讀取延遲從個位數毫秒進一步壓縮到「微秒級（Microseconds）」，同時盡量不要重寫現有的 DynamoDB SDK 呼叫邏輯。應採用哪種方案？",
    options: [
      "在 DynamoDB 前方部署 Amazon DynamoDB Accelerator (DAX) 叢集。",
      "將所有資料遷移到 Amazon RDS for MySQL 並開啟多台 Read Replica。",
      "在 DynamoDB 上開啟 Global Tables。",
      "改用 Amazon S3 搭配 CloudFront 取代 DynamoDB。"
    ],
    answers: [0],
    keywords: ["DynamoDB", "讀取密集 95%", "微秒級延遲", "不重寫 SDK 邏輯"],
    summary: "DAX 是專為 DynamoDB 打造的記憶體內快取，API 與 DynamoDB 完全相容，可將讀取延遲降至微秒級。",
    rationales: [
      "正確！DAX 只需改連線端點即可無縫接入，大幅提升讀取效能並降低 RCU 消耗。",
      "遷移至關聯式資料庫需大幅重寫資料模型與查詢邏輯，且延遲仍在毫秒級。",
      "Global Tables 解決的是跨區域多主複寫與就近讀取，單區延遲仍是毫秒而非微秒級。",
      "S3 非結構化物件儲存不適合高頻動態查詢的遊戲裝備資料庫。"
    ]
  },
  {
    id: "SAA-Q15",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "某數據團隊需要每天處理上傳到 S3 的大型科學模擬檔案，單一轉檔工作約需「45 分鐘」且需使用自訂的 Python + C++ 函式庫，團隊希望「無須管理任何底層 EC2 伺服器」。以下哪個運算方案最適合？",
    options: [
      "將程式打包成 AWS Lambda Function，由 S3 Event 直接觸發執行。",
      "將程式打包成容器映像檔，使用 Amazon ECS on AWS Fargate（或 AWS Batch on Fargate）執行。",
      "建立自管 EC2 Auto Scaling Group，手動維護 OS 與 Python 環境。",
      "改用 Amazon API Gateway 同步執行。"
    ],
    answers: [1],
    keywords: ["執行 45 分鐘", "自訂環境", "無須管理底層 EC2"],
    summary: "AWS Lambda 單次執行時間上限僅為 15 分鐘！超過 15 分鐘且要求無伺服器管理時，應使用 ECS on Fargate 或 AWS Batch on Fargate。",
    rationales: [
      "經典陷阱！AWS Lambda 單次最長只能執行 15 分鐘，45 分鐘的任務一定會 Timeout 失敗。",
      "正確！Fargate 是無伺服器容器運算，無 15 分鐘限制，也不需維護底層 EC2。",
      "自管 EC2 違反『無須管理底層伺服器』的要求。",
      "API Gateway 單次整合逾時上限為 29 秒，完全不適用。"
    ]
  },
  {
    id: "SAA-Q16",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一家國際新聞媒體的總部在美國，S3 Bucket 設在 `us-east-1`。世界各地的記者經常需要從亞洲、歐洲與南美洲上傳數 GB 的高畫質新聞影片到該 S3 Bucket，但普遍反映跨洲上傳速度緩慢且容易中斷。架構師應採取哪兩項組合加速上傳？（選擇最完整的單一選項）",
    options: [
      "啟用 S3 Transfer Acceleration，並在客戶端改用 S3 Multipart Upload 分段上傳。",
      "在每個洲建立一個 S3 Bucket，再用 S3 Lifecycle 移回 us-east-1。",
      "在 S3 前方加掛 Application Load Balancer。",
      "將 S3 儲存層級從 Standard 改為 Glacier Instant Retrieval。"
    ],
    answers: [0],
    keywords: ["全球跨洲上傳", "數 GB 大檔案", "S3 加速上傳"],
    summary: "S3 Transfer Acceleration 讓記者就近連上最近的 CloudFront Edge 節點再走 AWS 專線回源；Multipart Upload 則能平行分段上傳大檔並支援斷點續傳。",
    rationales: [
      "正確！兩者搭配是全球跨區大檔上傳 S3 的黃金標準。",
      "S3 Lifecycle 無法跨 Bucket 搬移資料（跨區複寫需用 CRR，會增加多份儲存與複雜度）。",
      "ALB 無法直接作為 S3 物件上傳的端點代理。",
      "改變儲存層級不會加速網路跨洲上傳速度。"
    ]
  },
  {
    id: "SAA-Q17",
    domainId: "saa-d3",
    difficulty: "難",
    multiSelect: false,
    stem: "一家基因研究機構使用 EC2 叢集執行高效能運算（HPC）與深度學習前處理，數百台運算節點需要以「數百 GB/s 吞吐與亞毫秒延遲」直接對存在 S3 的數十 TB 資料集進行共享 POSIX 檔案存取，運算結束後再將結果寫回 S3。應選用哪個儲存服務？",
    options: [
      "Amazon EFS (Standard-IA)",
      "Amazon FSx for Lustre（與 S3 資料儲存庫整合）",
      "Amazon EBS gp3",
      "AWS Storage Gateway File Gateway"
    ],
    answers: [1],
    keywords: ["HPC / 深度學習", "數百 GB/s 吞吐", "亞毫秒延遲", "與 S3 整合"],
    summary: "Amazon FSx for Lustre 專為 HPC、機器學習與大規模媒體處理打造，提供亞毫秒延遲與極高吞吐，並原生與 S3 無縫同步。",
    rationales: [
      "EFS 的吞吐與延遲表現遠不如 Lustre，並非 HPC/ML 大規模高速訓練首選。",
      "正確！FSx for Lustre 是 AWS 考試中看到『HPC / ML + 亞毫秒 + S3 整合』的標準答案。",
      "EBS gp3 無法跨數百台節點同時共享 POSIX 檔案系統。",
      "Storage Gateway 是給地端資料中心延伸上雲使用的。"
    ]
  },
  {
    id: "SAA-Q18",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一家線上博弈／電競平台需要建置「即時全球玩家積分排行榜（Leaderboard）」，每秒有數萬次分數更新與前 100 名排行查詢，且系統需具備自動故障轉移與持久化備份。應選用哪項服務？",
    options: [
      "Amazon ElastiCache for Memcached",
      "Amazon ElastiCache for Redis (Valkey) 搭配 Sorted Sets 與 Multi-AZ",
      "Amazon Redshift",
      "Amazon Athena"
    ],
    answers: [1],
    keywords: ["即時排行榜", "高併發更新查詢", "自動故障轉移與持久化"],
    summary: "Redis（Valkey）原生支援 Sorted Sets（ZADD / ZREVRANGE）專治即時排行榜，且支援 Multi-AZ 自動故障轉移與快照持久化。",
    rationales: [
      "Memcached 不支援 Sorted Sets 資料結構，也不支援持久化與 Multi-AZ 複寫。",
      "正確！ElastiCache Redis (Valkey) 完美契合即時排行榜與高可用需求。",
      "Redshift 是 OLAP 資料倉儲，不適合每秒數萬次的低延遲即時點狀更新。",
      "Athena 是對 S3 執行無伺服器 SQL 查詢，延遲為秒級，不適合即時高頻排行榜。"
    ]
  },

  // ==================== DOMAIN 4: Cost-Optimized Architectures ====================
  {
    id: "SAA-Q19",
    domainId: "saa-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "一家新創公司在 Amazon S3 上保存了數百 TB 的研究影像資料。由於專案需求變化極大，部分檔案可能這週被頻繁讀取、下個月完全無人問津，之後又突然被大量存取，團隊「完全無法預測存取模式」。該如何以最低維運負擔最佳化 S3 儲存成本？",
    options: [
      "設定 S3 Lifecycle Policy，所有檔案 30 天後一律移至 S3 Standard-IA。",
      "將物件遷移至 S3 Intelligent-Tiering 儲存層級。",
      "將物件全數放入 S3 Glacier Flexible Retrieval。",
      "寫一個 Lambda 函式每週分析 S3 Access Logs 並手動切換儲存層級。"
    ],
    answers: [1],
    keywords: ["存取模式完全無法預測", "最低維運負擔", "S3 成本最佳化"],
    summary: "看到『存取模式不可預測／頻繁變化』，標準答案就是 S3 Intelligent-Tiering，自動切換層級且免檢索費。",
    rationales: [
      "若 30 天後檔案又突然頻繁存取，放在 Standard-IA 會產生高昂的檢索費（Retrieval Fee）。",
      "正確！S3 Intelligent-Tiering 專治存取模式不確定的工作負載，自動移層且無檢索費。",
      "Glacier Flexible Retrieval 無法即時讀取且取回需等待數分鐘至數小時，並有檢索費。",
      "自行開發維護 Lambda 維運負擔過高，沒有必要重造輪子。"
    ]
  },
  {
    id: "SAA-Q20",
    domainId: "saa-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "一家媒體公司每晚需要對數千部影片進行轉碼。轉碼程式已經具備狀態檢查點（Checkpointing）機制，即使伺服器被中斷也能從中斷處無縫接續，且只要在隔天早上 8 點前完成即可。哪種 EC2 購買選項最具成本效益？",
    options: [
      "On-Demand Instances",
      "Dedicated Hosts",
      "EC2 Spot Instances（搭配 AWS Batch 或 Auto Scaling 混合實例策略）",
      "3 年期 All Upfront Convertible Reserved Instances"
    ],
    answers: [2],
    keywords: ["批次轉檔", "具備 Checkpointing 可容忍中斷", "最具成本效益"],
    summary: "工作負載具備容錯與 Checkpointing、可容忍 2 分鐘中斷通知時，EC2 Spot Instances 最高可省下 90% 費用。",
    rationales: [
      "On-Demand 價格最貴，完全沒有利用到工作負載可中斷的特性。",
      "Dedicated Hosts 是為了滿足 BYOL 軟體授權合規或實體隔離，成本最高。",
      "正確！Spot Instances 專為無狀態、容錯、可中斷的批次計算設計，省費幅度最大。",
      "夜間才跑的批次任務不需要買 24/7 全天候的 3 年期 Reserved Instances。"
    ]
  },
  {
    id: "SAA-Q21",
    domainId: "saa-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "某公司有一個穩定的核心微服務，全年 24/7 運行在 EC2 上。團隊計畫在未來 1 年內逐步將部分 EC2 實例從 Intel 換成 AWS Graviton (ARM)，並將其中一半服務遷移至 AWS Fargate。在保有未來架構切換彈性的前提下，應選哪種折扣方案？",
    options: [
      "EC2 Instance Savings Plans（1 年期）",
      "Compute Savings Plans（1 年期）",
      "Standard Reserved Instances（1 年期）",
      "Scheduled Reserved Instances"
    ],
    answers: [1],
    keywords: ["24/7 穩定運行", "未來要換機型/Graviton", "遷移至 Fargate", "最高彈性折扣"],
    summary: "Compute Savings Plans 折扣自動跨 EC2 實例家族、Region、OS，而且同時涵蓋 AWS Fargate 與 AWS Lambda，彈性最高！",
    rationales: [
      "EC2 Instance Savings Plans 會綁定特定 Region 與 EC2 實例家族（且不涵蓋 Fargate）。",
      "正確！Compute Savings Plans 同時支援跨 EC2 家族（Intel→Graviton）與遷移至 Fargate。",
      "Standard RI 綁定實例家族與 Region，無法套用到 Fargate。",
      "不適用於 24/7 持續運行的服務。"
    ]
  },
  {
    id: "SAA-Q22",
    domainId: "saa-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "某圖片分享 App 會在使用者上傳原始照片後，自動生成 3 種尺寸的縮圖。這些縮圖 30 天後極少被存取，但需要讀取時仍須「毫秒級」取得；而且若縮圖遺失，系統隨時可以從原始照片重新生成。為了將縮圖的儲存成本壓到最低，應存放在哪個 S3 層級？",
    options: [
      "S3 Standard",
      "S3 Standard-IA",
      "S3 One Zone-IA",
      "S3 Glacier Deep Archive"
    ],
    answers: [2],
    keywords: ["不常存取", "毫秒級取得", "可隨時重新生成", "最低成本"],
    summary: "看到『不常存取 + 毫秒讀取 + 可重新產生的非關鍵資料』，就是 S3 One Zone-IA 的標準考題（比 Standard-IA 再省約 20%）。",
    rationales: [
      "S3 Standard 儲存單價最高，不適合 30 天後極少讀取的資料。",
      "Standard-IA 跨多 AZ 保存，但縮圖可重建，沒必要多花跨 AZ 備援的費用。",
      "正確！S3 One Zone-IA 存在單一 AZ，保留毫秒讀取速度並大幅省費，專為可重建資料設計。",
      "Glacier Deep Archive 取回需要 12 小時，不符合毫秒級取得需求。"
    ]
  },
  {
    id: "SAA-Q23",
    domainId: "saa-d4",
    difficulty: "難",
    multiSelect: false,
    stem: "某企業的法規部門規定所有交易稽核檔案必須保存 7 年。檔案在頭 30 天內會偶爾被即時查閱，第 31 天到 7 年期間幾乎不會存取，且若遇到政府稽核，可接受 12 小時內取回。滿 7 年後必須自動刪除以節省費用。最佳自動化方案為何？",
    options: [
      "建立 S3 Lifecycle Policy：30 天後轉移至 S3 Glacier Deep Archive，2555 天（7 年）後自動過期刪除。",
      "建立 S3 Lifecycle Policy：30 天後轉移至 S3 Standard-IA，並由維運人員 7 年後手動刪除。",
      "啟用 S3 Intelligent-Tiering，但關閉所有 Archive 層級。",
      "將檔案寫入 EBS sc1 磁碟並定期建立 EBS Snapshot。"
    ],
    answers: [0],
    keywords: ["保存 7 年", "可接受 12 小時取回", "自動刪除", "最低成本"],
    summary: "S3 Glacier Deep Archive 是雲端成本最低的儲存層級（取回 12 小時），搭配 S3 Lifecycle Expiration 自動刪除最省心省錢。",
    rationales: [
      "正確！30 天內放 Standard 即時讀，30 天後自動轉 Glacier Deep Archive 享最低單價，滿 7 年自動刪除。",
      "Standard-IA 單價遠高於 Glacier Deep Archive，且手動刪除不具自動化。",
      "關閉 Archive 層級無法享受到 Deep Archive 的極致低價。",
      "EBS 儲存長期歸檔檔案的成本遠高於 S3 Glacier Deep Archive。"
    ]
  },
  {
    id: "SAA-Q24",
    domainId: "saa-d4",
    difficulty: "難",
    multiSelect: true,
    stem: "一家公司的帳單團隊發現上個月 AWS 網路資料傳輸費（Data Transfer Cost）異常暴增。經調查發現：(1) 應用程式在 Private Subnet 的 EC2 透過 NAT Gateway 下載了 80 TB 的 S3 資料；(2) 全球使用者直接從 S3 公開連結重複下載大量高解析圖片。請選出「兩項」最有效降低傳輸費用的做法（複選 2 項）：",
    options: [
      "建立 S3 Gateway VPC Endpoint，並將其關聯至 Private Subnet 的 Route Table。",
      "在 S3 前方部署 Amazon CloudFront，利用邊緣快取吸收全球圖片重複下載並享較低出口費率。",
      "將所有 NAT Gateway 升級為更大頻寬的 NAT Instance。",
      "將 S3 Bucket 開啟 S3 Versioning。",
      "將所有 EC2 移動到同一個 Public Subnet。"
    ],
    answers: [0, 1],
    keywords: ["NAT Gateway 費用暴增", "S3 全球重複下載", "降低資料傳輸費", "選兩項"],
    summary: "NAT Gateway 每 GB 收取 $0.045 處理費，改 S3 Gateway Endpoint 直接歸零；S3 前掛 CloudFront 可利用邊緣快取且 CloudFront 出口流量費率更低（並享免費層級）。",
    rationales: [
      "正確！80 TB 走 NAT Gateway 會產生超過 $3,600 美元處理費，換成 S3 Gateway Endpoint 費用為 $0。",
      "正確！CloudFront 快取熱門圖片減少回源，且對外網出口費率低於直接從 S3 下載。",
      "改用 NAT Instance 仍無法消除跨 AZ 或維運成本，且不如免費的 Gateway Endpoint。",
      "開啟 Versioning 會保留舊版本檔案，反而增加儲存費用，與傳輸費無關。",
      "將後端 EC2 暴露在 Public Subnet 嚴重違反資安原則。"
    ]
  },

  // ==================== FULL EXAM GUIDE COVERAGE EXPANSION (Tasks 1.1–4.4) ====================
  {
    id: "SAA-Q25",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家新創公司正在開發行動 App，預計服務 500 萬名外部消費者。用戶需支援使用 Google 與 Apple 帳號登入，登入後 App 需取得臨時且最小權限的 AWS 憑證，以便將用戶頭像直接上傳至專屬的 S3 路徑（`s3://app-avatars/<user-id>/`）。架構師應採用哪個 AWS 服務組合？",
    options: [
      "為每位註冊用戶自動建立一組 IAM User 與 Access Key 並儲存在手機 App 中。",
      "使用 AWS IAM Identity Center (AWS SSO) 管理 500 萬名消費者帳號。",
      "使用 Amazon Cognito User Pools 處理社交登入驗證，搭配 Cognito Identity Pools 換取臨時 STS AWS 憑證存取 S3。",
      "將 S3 Bucket 設為公開寫入（Public Write），改由前端 App 控制檔名前綴。"
    ],
    answers: [2],
    keywords: ["500 萬外部消費者", "Google/Apple 登入", "臨時憑證直傳 S3"],
    summary: "面向數百萬外部消費者（B2C）的身份驗證與 AWS 臨時憑證交換，標準答案是 Amazon Cognito（User Pools 管登入 + Identity Pools 換 STS 憑證）；IAM Identity Center 是給企業內部員工用的。",
    rationales: [
      "IAM User 單帳號預設上限僅 5,000 個，且絕對不可把長期 Access Key 寫進消費端手機 App。",
      "IAM Identity Center 專用於管理企業內部員工跨 AWS 帳號存取，不適合數百萬 B2C 外部用戶。",
      "正確！Cognito User Pools 整合 Google/Apple OIDC 登入，Identity Pools 依據 IAM Role 與 Policy 變數動態核發臨時 STS 憑證直傳 S3。",
      "將 S3 Bucket 設為公開寫入會導致嚴重資安外洩與惡意濫用帳單風險。"
    ]
  },
  {
    id: "SAA-Q26",
    domainId: "saa-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "某金融企業的資安稽核指出，維運人員目前必須透過 Public Subnet 的 Bastion Host（跳板機）並開放 Security Group 的 SSH (TCP 22) 才能登入 Private Subnet 的 EC2 進行除錯，不僅難以管理 SSH 金鑰對，也缺少完整的終端操作稽核紀錄。如何徹底淘汰跳板機與 SSH 22 並集中記錄所有指令日誌？",
    options: [
      "將所有 Private Subnet 的 EC2 移至 Public Subnet 並只放行公司固定 IP 的 TCP 22。",
      "為 EC2 掛載具備 `AmazonSSMManagedInstanceCore` 權限的 IAM Role，改用 AWS Systems Manager Session Manager 連線並將工作階段日誌寫入 CloudWatch Logs / S3。",
      "改用 AWS Direct Connect 取代 Bastion Host，並繼續使用共享的 `.pem` 私鑰登入。",
      "在 EC2 上安裝 AWS WAF 來保護 TCP 22 連線。"
    ],
    answers: [1],
    keywords: ["淘汰 Bastion Host", "不開 SSH 22", "不管理 .pem 私鑰", "完整指令稽核日誌"],
    summary: "AWS Systems Manager (SSM) Session Manager 透過 IAM 授權與 SSM Agent 主動外連（無須 Inbound 22、免跳板機、免 SSH 金鑰），並可原生記錄每一條終端機操作日誌至 S3 或 CloudWatch Logs。",
    rationales: [
      "將後端主機搬到公網並開放 22 埠反而大幅擴大攻擊面，且仍未解決金鑰管理與指令稽核問題。",
      "正確！SSM Session Manager 是 AWS 現代化取代跳板機的標準安全方案（Task 1.2 核心考點）。",
      "Direct Connect 只提供實體專線連線，無法取代 SSH 金鑰管理與工作階段指令審計。",
      "AWS WAF 是 Layer 7 HTTP/HTTPS 防火牆，不能部署在 EC2 上過濾 SSH TCP 22。"
    ]
  },
  {
    id: "SAA-Q27",
    domainId: "saa-d2",
    difficulty: "難",
    multiSelect: false,
    stem: "一家物流公司計畫將地端機房中 4 TB 的「Oracle 資料庫」異質遷移至雲端的「Amazon Aurora PostgreSQL」。業務要求遷移期間系統停機時間必須極短（接近零停機），且在正式切換前，地端 Oracle 持續寫入的新訂單也要同步更新到 Aurora。架構師應採用哪套遷移流程？",
    options: [
      "將 Oracle 資料匯出成 CSV 檔案上傳至 S3，停機週末兩天再整批匯入 Aurora。",
      "直接使用 Amazon RDS Read Replica 將地端 Oracle 同步到 Aurora PostgreSQL。",
      "先用 AWS Schema Conversion Tool (SCT) 轉換資料庫結構與預存程序，再用 AWS Database Migration Service (DMS) 執行全量載入＋持續變更資料擷取（Full Load + CDC）。",
      "使用 AWS DataSync 將 Oracle 的原始磁碟檔直接同步到 Aurora。"
    ],
    answers: [2],
    keywords: ["Oracle 轉 Aurora PostgreSQL（異質遷移）", "接近零停機", "持續同步新寫入"],
    summary: "不同資料庫引擎之間的異質遷移（Heterogeneous Migration）必須先用 AWS SCT 轉換 Schema，再搭配 AWS DMS 開啟 Full Load + CDC（Change Data Capture）達成接近零停機遷移。",
    rationales: [
      "停機兩天整批匯入 CSV 違反『接近零停機』與持續同步新訂單的需求。",
      "RDS Read Replica 僅支援相同資料庫引擎，無法把地端 Oracle 直接建立成 Aurora PostgreSQL Read Replica。",
      "正確！AWS SCT 處理跨引擎結構轉換，AWS DMS 的 Full Load + CDC 讓來源庫在線持續同步直到切換瞬間。",
      "AWS DataSync 是針對檔案系統（NFS/SMB/EFS/FSx）與 S3 的高速檔案搬移工具，不能轉換關聯式資料庫引擎。"
    ]
  },
  {
    id: "SAA-Q28",
    domainId: "saa-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一家跨國遊戲公司營運即時多人對戰遊戲，伺服器部署在東京、法蘭克福與維吉尼亞三個 AWS Region 的 Network Load Balancer 後方，並透過「UDP 協定」傳輸即時座標封包。此外，部分合作網咖的企業防火牆要求只允許「2 個固定不變的靜態 IP 位址」作為白名單。架構師應在前端部署哪項服務？",
    options: [
      "Amazon CloudFront",
      "AWS Global Accelerator",
      "Amazon Route 53 Latency-Based Routing（直接回傳各區 NLB DNS）",
      "AWS Site-to-Site VPN"
    ],
    answers: [1],
    keywords: ["全球 UDP 非 HTTP 流量", "2 個固定靜態 Anycast IP", "多區域快速故障轉移"],
    summary: "CloudFront 僅支援 HTTP/HTTPS 且無固定 2 組 IP；AWS Global Accelerator 提供 2 個全球靜態 Anycast IP，支援 TCP 與 UDP，透過 AWS 全球骨幹大幅降延遲並具備秒級健康檢查切換。",
    rationales: [
      "CloudFront 專用於 HTTP/HTTPS 快取加速，不支援 UDP 遊戲即時封包，也無法提供 2 個固定 Anycast IP。",
      "正確！看到『非 HTTP（TCP/UDP）＋ 固定靜態 IP 白名單 ＋ 全球低延遲與快速切換』，標準答案就是 AWS Global Accelerator。",
      "Route 53 僅靠 DNS 解析，會受限於用戶端 DNS TTL 快取延遲，且 NLB 跨三區沒有單一組 2 個固定靜態 IP。",
      "Site-to-Site VPN 用於企業私網加密隧道，不適合面向全球大量一般玩家的公開對戰接入。"
    ]
  },
  {
    id: "SAA-Q29",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "某反詐欺風控系統需要即時分析「帳戶、信用卡、收貨地址、裝置指紋、轉帳對象」之間錯綜複雜的多層人際關聯（例如在毫秒內找出某新註冊帳號 4 跳以內是否曾與黑名單集團共用裝置或地址）。團隊希望使用全託管資料庫，避免在關聯式資料庫寫複雜且極慢的多層 Self-JOIN。應選擇哪種專用資料庫（Purpose-Built Database）？",
    options: [
      "Amazon Redshift",
      "Amazon DynamoDB",
      "Amazon Neptune",
      "Amazon DocumentDB"
    ],
    answers: [2],
    keywords: ["多層人際與詐欺關聯", "毫秒級多跳遍歷", "避免多層 JOIN", "Graph Database"],
    summary: "Amazon Neptune 是全託管圖形資料庫（Graph Database，支援 Gremlin / openCypher / SPARQL），專為社交網路、詐欺偵測與知識圖譜的極速多跳關聯查詢而生。",
    rationales: [
      "Redshift 是欄式 OLAP 分析倉儲，適合大規模聚合報表，不適合毫秒級高併發多跳關聯圖遍歷。",
      "DynamoDB 是 Key-Value NoSQL 資料庫，不適合動態任意深度的多跳圖形關聯查詢。",
      "正確！Amazon Neptune 專治高度互連的資料模型（Fraud Detection / Social Graph / Knowledge Graph）。",
      "DocumentDB 是相容 MongoDB 的 JSON 文件資料庫，同樣不擅長深層多跳圖形遍歷。"
    ]
  },
  {
    id: "SAA-Q30",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一家大型製造集團在單一 AWS Region 內擁有 60 個跨事業部的 VPC 需要互相通訊，並且同時連接台北總部資料中心的 AWS Direct Connect 實體專線。資安合規要求：(1) 網路拓樸維護成本最低；(2) 所有經過 Direct Connect 專線傳輸的資料必須全程加密。架構師應如何設計？",
    options: [
      "在 60 個 VPC 之間兩兩建立 VPC Peering，並直接使用 Direct Connect 預設連線（因專線已內建端對端加密）。",
      "部署 AWS Transit Gateway 作為所有 60 個 VPC 與 Direct Connect Gateway 的中心樞紐，並在 Direct Connect 專線上疊加 Site-to-Site IPSec VPN（或啟用 MACsec）確保傳輸加密。",
      "為每個 VPC 建立一條獨立的 NAT Gateway 透過網際網路互相連線。",
      "使用 AWS PrivateLink 將 60 個 VPC 兩兩建立雙向全連接。"
    ],
    answers: [1],
    keywords: ["60 個 VPC 互連", "最低路由維護負擔", "Direct Connect 專線全程加密"],
    summary: "數十個 VPC 互連必選 AWS Transit Gateway（取代不具遞移性的 VPC Peering）；且考試必考細節是「Direct Connect 實體專線預設不加密」，必須疊加 Site-to-Site IPSec VPN 或 MACsec！",
    rationales: [
      "雙重錯誤！60 個 VPC 兩兩 Peering 需建立 1,770 條連線；且 Direct Connect 預設「沒有」加密！",
      "正確！Transit Gateway 解決中心輻射路由管理，DX 上疊加 IPSec VPN 或 MACsec 滿足傳輸加密法規。",
      "NAT Gateway 僅供出站連網，無法作為私有 VPC 雙向互通骨幹，且費用極高。",
      "PrivateLink 適用於單向暴露特定服務端點給消費端，不適合 60 個 VPC 的全網狀對等互連。"
    ]
  },
  {
    id: "SAA-Q31",
    domainId: "saa-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "某 IoT 智慧工廠每秒產生數萬筆機台感測 JSON 紀錄。數據工程團隊希望完全無伺服器化（Serverless）地將這些即時串流資料自動轉換成壓縮的「Apache Parquet」格式落地至 Amazon S3 資料湖，並讓分析師直接用標準 SQL 即席查詢 S3 歷史紀錄（僅依掃描資料量付費）。哪套 AWS 服務組合維運負擔最低？",
    options: [
      "自建 EC2 Kafka 叢集接收資料 → 寫入 EBS → 每天複製到 Amazon RDS MySQL 供分析師查詢。",
      "Amazon Data Firehose（開啟即時 JSON 轉 Parquet 寫入 S3）→ AWS Glue Data Catalog 自動維護 Schema → Amazon Athena 直接以 SQL 查詢 S3。",
      "Amazon SQS FIFO 收集感測器資料 → 存進 Amazon EFS → 用 AWS Lambda 跑 SQL 查詢。",
      "AWS Direct Connect 直接將感測器寫入 Amazon S3 Glacier Deep Archive 並用 Athena 查詢。"
    ],
    answers: [1],
    keywords: ["Serverless 串流落地 S3", "自動轉 Apache Parquet", "標準 SQL 即席查詢 S3"],
    summary: "Amazon Data Firehose（原 Kinesis Data Firehose）支援免寫程式近即時將 JSON 串流轉換為欄式 Apache Parquet 存進 S3；結合 AWS Glue Data Catalog 與 Amazon Athena 即可達成最低維運與最低查詢成本的 Serverless 資料湖。",
    rationales: [
      "自建 Kafka 與 RDS 維運負擔極重，且完全違背 Serverless 與依掃描量付費的要求。",
      "正確！Data Firehose（轉 Parquet）＋ S3 ＋ Glue Catalog ＋ Athena 是 SAA-C03 Task 3.5 最經典的 Serverless 分析管線。",
      "SQS FIFO 吞吐與設計定位並非高頻 IoT 數據湖落地，EFS 與 Lambda 也不提供標準 SQL 資料湖引擎。",
      "Amazon Athena 無法直接查詢處於 Glacier Deep Archive 冷凍層級中的物件。"
    ]
  },
  {
    id: "SAA-Q32",
    domainId: "saa-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "一家快速成長的 SaaS 公司營運團隊發現雲端帳單持續上升，想要建立系統化的 FinOps 成本治理：(1) 找出長期閒置或 CPU/記憶體規格過剩（Over-provisioned）的 EC2、EBS 與 Lambda 並取得機器學習精準調降建議；(2) 當月預測花費即將超過預算 $5,000 時自動發送 SNS 警報。應啟用哪兩項 AWS 原生工具？",
    options: [
      "AWS CloudTrail 與 AWS Config",
      "AWS Compute Optimizer 與 AWS Budgets",
      "AWS Artifact 與 AWS Shield",
      "AWS Inspector 與 AWS Macie"
    ],
    answers: [1],
    keywords: ["找出過剩規格並提供縮容建議", "預測花費超標自動警報", "FinOps 成本治理"],
    summary: "AWS Compute Optimizer 運用機器學習分析歷史工作負載指標提供 Rightsizing 規格調整建議；AWS Budgets 則用於設定實際或「預測（Forecasted）」花費門檻並自動觸發警報或動作。",
    rationales: [
      "CloudTrail 記錄 API 操作日誌，AWS Config 追蹤資源組態合規，兩者都不負責 Rightsizing 與預算超標預警。",
      "正確！Compute Optimizer 負責 ML 規格最佳化建議，AWS Budgets 負責實際與預測成本超標自動通知。",
      "Artifact 用於下載 AWS 合規報告，Shield 用於 DDoS 防護，與成本治理無關。",
      "Inspector 掃描系統漏洞，Macie 偵測 S3 敏感 PII 個資，皆屬資安工具。"
    ]
  }
];
