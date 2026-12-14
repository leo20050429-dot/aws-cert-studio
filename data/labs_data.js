window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.LABS = {
  iamLabs: [
    {
      id: "lab-iam-1",
      track: "SAA",
      title: "任務 1：最小權限原則（S3 唯讀修補）",
      difficulty: "入門",
      scenario: "資安掃描發現開發團隊的 IAM Policy 竟然給了 `s3:*` 與 `Resource: \"*\"`，存在誤刪正式資料的巨大風險。請修改下方 Policy，使其「只允許讀取（s3:GetObject）」`arn:aws:s3:::prod-reports/*` 內的物件，並且不允許刪除或存取其他 Bucket。",
      actionChips: ["s3:*", "s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"],
      resourceChips: ["*", "arn:aws:s3:::prod-reports/*", "arn:aws:s3:::prod-reports", "arn:aws:s3:::secret-hr/*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "TooPermissive",
            Effect: "Allow",
            Action: "s3:*",
            Resource: "*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "ReadOnlyProdReports",
            Effect: "Allow",
            Action: ["s3:GetObject"],
            Resource: "arn:aws:s3:::prod-reports/*"
          }
        ]
      }, null, 2),
      hint: "將 Action 限縮為 `\"s3:GetObject\"`，並把 Resource 改成 `\"arn:aws:s3:::prod-reports/*\"`。",
      tests: [
        { desc: "讀取 prod-reports/2026-q4.pdf 應該允許", action: "s3:GetObject", resource: "arn:aws:s3:::prod-reports/2026-q4.pdf", context: { "aws:SecureTransport": "true" }, expected: "Allow" },
        { desc: "刪除 prod-reports/2026-q4.pdf 應該拒絕", action: "s3:DeleteObject", resource: "arn:aws:s3:::prod-reports/2026-q4.pdf", context: { "aws:SecureTransport": "true" }, expected: "Deny" },
        { desc: "讀取其他 Bucket (secret-hr/salary.csv) 應該拒絕", action: "s3:GetObject", resource: "arn:aws:s3:::secret-hr/salary.csv", context: { "aws:SecureTransport": "true" }, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-2",
      track: "SAA",
      title: "任務 2：強制 S3 僅允許 HTTPS 傳輸（Explicit Deny）",
      difficulty: "中級",
      scenario: "稽核要求 `arn:aws:s3:::finance-vault/*` 必須允許正常 HTTPS 讀取與上傳，但只要請求不是透過 HTTPS（即 `aws:SecureTransport` 為 `\"false\"`），不論身分權限有多大一律強制拒絕！請新增第二條 Statement 完成防禦。",
      actionChips: ["s3:*", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      resourceChips: ["arn:aws:s3:::finance-vault/*", "arn:aws:s3:::finance-vault", "*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowFinanceOps",
            Effect: "Allow",
            Action: ["s3:GetObject", "s3:PutObject"],
            Resource: "arn:aws:s3:::finance-vault/*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowFinanceOps",
            Effect: "Allow",
            Action: ["s3:GetObject", "s3:PutObject"],
            Resource: "arn:aws:s3:::finance-vault/*"
          },
          {
            Sid: "DenyInsecureTransport",
            Effect: "Deny",
            Action: "s3:*",
            Resource: "arn:aws:s3:::finance-vault/*",
            Condition: {
              Bool: {
                "aws:SecureTransport": "false"
              }
            }
          }
        ]
      }, null, 2),
      hint: "新增一條 `Effect: \"Deny\"`、`Action: \"s3:*\"`，並加上 `Condition: { \"Bool\": { \"aws:SecureTransport\": \"false\" } }`。",
      tests: [
        { desc: "透過 HTTPS 讀取 finance-vault/ledger.csv 應該允許", action: "s3:GetObject", resource: "arn:aws:s3:::finance-vault/ledger.csv", context: { "aws:SecureTransport": "true" }, expected: "Allow" },
        { desc: "透過 HTTP (不安全) 讀取 finance-vault/ledger.csv 應該被強制拒絕", action: "s3:GetObject", resource: "arn:aws:s3:::finance-vault/ledger.csv", context: { "aws:SecureTransport": "false" }, expected: "Deny" },
        { desc: "透過 HTTP (不安全) 上傳檔案也應該被強制拒絕", action: "s3:PutObject", resource: "arn:aws:s3:::finance-vault/new.csv", context: { "aws:SecureTransport": "false" }, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-3",
      track: "MLA",
      title: "任務 3：修復 SageMaker 訓練 Role 的 Explicit Deny 與 KMS 權限",
      difficulty: "中級",
      scenario: "你的 SageMaker 訓練工作一直報 `AccessDenied`！原因有二：(1) 有人多加了一條針對 `s3:GetObject` 的誤寫 Deny；(2) 訓練資料以 KMS 加密，但 Role 缺少 `kms:Decrypt` 權限。請修復 Policy，使訓練 Role 能讀取 `ml-datasets/*`、寫入模型到 `ml-models/*`、解密 KMS 金鑰，但依然不能刪除原始訓練資料。",
      actionChips: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "kms:Decrypt", "kms:Encrypt", "kms:GenerateDataKey"],
      resourceChips: ["arn:aws:s3:::ml-datasets/*", "arn:aws:s3:::ml-models/*", "arn:aws:kms:ap-northeast-1:111122223333:key/ml-key-01", "*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "DatasetAccess",
            Effect: "Allow",
            Action: ["s3:GetObject"],
            Resource: "arn:aws:s3:::ml-datasets/*"
          },
          {
            Sid: "AccidentalDeny",
            Effect: "Deny",
            Action: ["s3:GetObject", "s3:DeleteObject"],
            Resource: "arn:aws:s3:::ml-datasets/*"
          },
          {
            Sid: "ModelOutput",
            Effect: "Allow",
            Action: ["s3:PutObject"],
            Resource: "arn:aws:s3:::ml-models/*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "DatasetAccess",
            Effect: "Allow",
            Action: ["s3:GetObject"],
            Resource: "arn:aws:s3:::ml-datasets/*"
          },
          {
            Sid: "ProtectDatasetFromDelete",
            Effect: "Deny",
            Action: ["s3:DeleteObject"],
            Resource: "arn:aws:s3:::ml-datasets/*"
          },
          {
            Sid: "ModelOutput",
            Effect: "Allow",
            Action: ["s3:PutObject"],
            Resource: "arn:aws:s3:::ml-models/*"
          },
          {
            Sid: "AllowKmsDecrypt",
            Effect: "Allow",
            Action: ["kms:Decrypt"],
            Resource: "arn:aws:kms:ap-northeast-1:111122223333:key/ml-key-01"
          }
        ]
      }, null, 2),
      hint: "把 `AccidentalDeny` 裡的 `s3:GetObject` 移除（保留 `s3:DeleteObject` 的 Deny），並新增一條允許 `kms:Decrypt` 存取 `arn:aws:kms:ap-northeast-1:111122223333:key/ml-key-01` 的規則。",
      tests: [
        { desc: "讀取訓練資料 ml-datasets/train.parquet 應該允許", action: "s3:GetObject", resource: "arn:aws:s3:::ml-datasets/train.parquet", context: {}, expected: "Allow" },
        { desc: "使用 KMS 金鑰解密應該允許", action: "kms:Decrypt", resource: "arn:aws:kms:ap-northeast-1:111122223333:key/ml-key-01", context: {}, expected: "Allow" },
        { desc: "將訓練完成模型寫入 ml-models/model.tar.gz 應該允許", action: "s3:PutObject", resource: "arn:aws:s3:::ml-models/model.tar.gz", context: {}, expected: "Allow" },
        { desc: "刪除原始訓練資料 ml-datasets/train.parquet 應該拒絕", action: "s3:DeleteObject", resource: "arn:aws:s3:::ml-datasets/train.parquet", context: {}, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-4",
      track: "SAA",
      title: "任務 4：撰寫多帳號區域限制護欄（Region Guardrail）",
      difficulty: "進階",
      scenario: "公司規定所有 EC2 實例只能在東京區（`ap-northeast-1`）啟動，禁止在任何其他 Region（例如 `us-west-2`）建立 EC2 以免帳單失控與資料落地違規。請使用 `StringNotEquals` 搭配 `aws:RequestedRegion` 條件完成保護。",
      actionChips: ["ec2:RunInstances", "ec2:TerminateInstances", "ec2:DescribeInstances", "ec2:*"],
      resourceChips: ["*", "arn:aws:ec2:ap-northeast-1:111122223333:instance/*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowEC2",
            Effect: "Allow",
            Action: "ec2:RunInstances",
            Resource: "*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowEC2",
            Effect: "Allow",
            Action: "ec2:RunInstances",
            Resource: "*"
          },
          {
            Sid: "DenyNonTokyoRegion",
            Effect: "Deny",
            Action: "ec2:RunInstances",
            Resource: "*",
            Condition: {
              StringNotEquals: {
                "aws:RequestedRegion": "ap-northeast-1"
              }
            }
          }
        ]
      }, null, 2),
      hint: "加上一條 `Effect: \"Deny\"`，搭配 `Condition: { \"StringNotEquals\": { \"aws:RequestedRegion\": \"ap-northeast-1\" } }`。",
      tests: [
        { desc: "在 ap-northeast-1 啟動 EC2 應該允許", action: "ec2:RunInstances", resource: "arn:aws:ec2:ap-northeast-1:111122223333:instance/*", context: { "aws:RequestedRegion": "ap-northeast-1" }, expected: "Allow" },
        { desc: "在 us-west-2 啟動 EC2 應該被拒絕", action: "ec2:RunInstances", resource: "arn:aws:ec2:us-west-2:111122223333:instance/*", context: { "aws:RequestedRegion": "us-west-2" }, expected: "Deny" },
        { desc: "在 eu-central-1 啟動 EC2 應該被拒絕", action: "ec2:RunInstances", resource: "arn:aws:ec2:eu-central-1:111122223333:instance/*", context: { "aws:RequestedRegion": "eu-central-1" }, expected: "Deny" }
      ]
    }
  ],

  vpcLabs: [
    {
      id: "lab-vpc-1",
      track: "SAA",
      title: "情境 1：修復 Public Web 伺服器斷線（NACL 無狀態陷阱）",
      goal: "用戶從公網透過 HTTPS (443) 連線至 Public Subnet 的 Web EC2 卻一直 Timeout。請檢查 Route Table、Security Group 與 NACL（特別注意 NACL 是無狀態的！）並修正，讓來回封包全部通暢。",
      flowType: "internet-to-public",
      initialConfig: {
        pubRouteTarget: "local-only", // options: local-only, igw
        sgInbound443: true,
        naclInbound443: true,
        naclOutboundEphemeral: false
      },
      solution: {
        pubRouteTarget: "igw",
        sgInbound443: true,
        naclInbound443: true,
        naclOutboundEphemeral: true
      },
      explanation: "Public Subnet 必須在 Route Table 將 0.0.0.0/0 指向 Internet Gateway (IGW)；且因為 NACL 是無狀態（Stateless），除了入站放行 443，出站也必須放行臨時連接埠（Ephemeral Ports 1024–65535）回應封包才能回到用戶端！"
    },
    {
      id: "lab-vpc-2",
      track: "SAA",
      title: "情境 2：Private Subnet 零成本私網存取 S3",
      goal: "Private Subnet 的財務應用程式需要將報表寫入 S3，要求「全程不走公開網際網路」且「網路處理費用為 $0」。請選擇正確的路由目標與安全群組出站規則。",
      flowType: "private-to-s3",
      initialConfig: {
        privRouteTarget: "nat-gw", // options: local-only, nat-gw, s3-gateway-ep, s3-interface-ep
        sgOutbound443: false
      },
      solution: {
        privRouteTarget: "s3-gateway-ep",
        sgOutbound443: true
      },
      explanation: "S3 Gateway VPC Endpoint 透過修改 Private Route Table 導流，完全免費（$0 每小時費、$0 資料處理費）且流量不經公網；同時 EC2 的 Security Group Outbound 必須放行 HTTPS (443) 給 S3 Prefix List。"
    },
    {
      id: "lab-vpc-3",
      track: "SAA",
      title: "情境 3：Private Subnet 安全下載 OS 安全更新",
      goal: "Private Subnet 的後端 EC2 沒有 Public IP，但需要主動連到外部軟體庫下載安全更新（不可讓外部主動連進來）。請配置正確的跨子網路由架構。",
      flowType: "private-to-internet",
      initialConfig: {
        pubHasNatGw: false,
        pubRouteTarget: "igw",
        privRouteTarget: "local-only", // options: local-only, igw, nat-gw
        sgOutbound443: true
      },
      solution: {
        pubHasNatGw: true,
        pubRouteTarget: "igw",
        privRouteTarget: "nat-gw",
        sgOutbound443: true
      },
      explanation: "標準三層架構：NAT Gateway 必須建在擁有 IGW 路由的 Public Subnet，而 Private Subnet 的 Route Table 將 0.0.0.0/0 指向 NAT Gateway（絕不是直接指向 IGW！），即可讓私網機器單向連網下載更新。"
    },
    {
      id: "lab-vpc-4",
      track: "MLA",
      title: "情境 4：隔離網路中的 SageMaker 訓練容器（Zero Internet）",
      goal: "金融業機密深度學習訓練要求 SageMaker 訓練實例部署在完全隔離的 Private Subnet（無 NAT、無 IGW），但必須能安全拉取 S3 訓練資料與私有 ECR Docker 映像檔。請完成正確的私有連線設定。",
      flowType: "sagemaker-private",
      initialConfig: {
        s3GatewayEp: false,
        ecrInterfaceEp: false,
        networkIsolation: false
      },
      solution: {
        s3GatewayEp: true,
        ecrInterfaceEp: true,
        networkIsolation: true
      },
      explanation: "高機密 SageMaker 訓練需配置：(1) S3 Gateway Endpoint 讀取訓練資料與存模型、(2) ECR Interface Endpoint (ecr.api + ecr.dkr) 拉取私有訓練容器映像、(3) 開啟 Network Isolation 防止任何外部外洩連線。"
    }
  ],

  archLabs: [
    {
      id: "lab-arch-1",
      track: "SAA",
      title: "架構設計 1：全球高併發電商訂單與解耦架構",
      requirements: [
        "全球使用者低延遲瀏覽商品圖片與靜態資產",
        "結帳訂單必須「嚴格依序且不可重複扣款」送到後端處理",
        "後端處理程式執行時間約 20 秒，希望無伺服器自動擴展",
        "資料庫需跨多 AZ 自動容錯並能承載高頻讀取"
      ],
      layers: [
        {
          name: "1. 邊緣加速與靜態內容層",
          options: ["Amazon CloudFront + S3 (OAC)", "直接開放 S3 Bucket Public URL", "單一 AZ EC2 Nginx"],
          answer: 0,
          why: "CloudFront 結合 S3 Origin Access Control (OAC) 可全球邊緣快取加速並鎖死 S3 不對外公開。"
        },
        {
          name: "2. 訂單解耦與防重複佇列層",
          options: ["Amazon SQS Standard", "Amazon SQS FIFO", "Amazon SNS Standard"],
          answer: 1,
          why: "金融結帳要求『嚴格順序＋恰好一次（防重複扣款）』，必須選 SQS FIFO。"
        },
        {
          name: "3. 無伺服器運算處理層",
          options: ["AWS Lambda", "EC2 Dedicated Host", "Amazon EMR"],
          answer: 0,
          why: "20 秒短任務遠低於 Lambda 15 分鐘上限，按呼叫計費且自動水平擴展。"
        },
        {
          name: "4. 核心資料庫層",
          options: ["單一 AZ RDS MySQL", "Amazon Aurora（Multi-AZ + Read Replica）", "Amazon S3 Glacier"],
          answer: 1,
          why: "Aurora 自動跨 3 AZ 儲存 6 份副本並可秒級擴展 Read Replica 分攤讀取。"
        }
      ]
    },
    {
      id: "lab-arch-2",
      track: "SAA",
      title: "架構設計 2：跨國影音轉檔（長任務 + 最低成本）",
      requirements: [
        "全球創作者快速上傳數 GB 原始影片到 us-east-1",
        "影片轉檔單次耗時 45 分鐘、具備 Checkpointing 可容忍中斷、要求最低運算費",
        "轉檔完成後產生的預覽縮圖（可隨時重建）30 天後極少讀取但需毫秒載入",
        "需自動通知 3 個獨立下游服務（寄信、推播、審核）"
      ],
      layers: [
        {
          name: "1. 全球大檔上傳層",
          options: ["S3 Transfer Acceleration + Multipart Upload", "API Gateway 直接上傳", "FTP over EC2"],
          answer: 0,
          why: "S3 Transfer Acceleration 走邊緣專線加速，Multipart Upload 支援大檔平行上傳與斷點續傳。"
        },
        {
          name: "2. 45 分鐘容錯批次轉檔層",
          options: ["AWS Lambda", "AWS Batch + EC2 Spot Instances", "EC2 On-Demand Dedicated"],
          answer: 1,
          why: "45 分鐘超過 Lambda 15 分鐘上限；具備 Checkpointing 可中斷時用 AWS Batch + Spot 最省錢（省達 90%）。"
        },
        {
          name: "3. 預覽縮圖低成本儲存層",
          options: ["S3 Standard", "S3 One Zone-IA", "S3 Glacier Deep Archive"],
          answer: 1,
          why: "可重建、不常讀但要毫秒取回 → S3 One Zone-IA 最省錢。"
        },
        {
          name: "4. 一對多下游事件通知層",
          options: ["單一 SQS Queue 給三個服務搶讀", "SNS Topic + 3 個獨立 SQS Queue (Fan-out)", "EC2 Cron 每小時輪詢"],
          answer: 1,
          why: "SNS + 多個 SQS Fan-out 確保三個服務都獨立收到通知且互不干擾。"
        }
      ]
    },
    {
      id: "lab-arch-3",
      track: "MLA",
      title: "架構設計 3：企業級 RAG 生成式 AI 知識問答系統",
      requirements: [
        "每日更新上千份內部 PDF 規章，AI 回答必須附上出處引用、零模型重訓",
        "零基礎設施維運呼叫先進基礎模型（如 Claude / Nova）",
        "自動遮罩員工誤輸入的身分證字號並防禦 Prompt Injection",
        "所有內部查詢與知識庫流量須符合合規稽核"
      ],
      layers: [
        {
          name: "1. 知識文件存放與向量檢索層",
          options: ["Amazon DynamoDB + DAX", "Bedrock Knowledge Bases + S3 + OpenSearch Serverless", "SageMaker Continued Pretraining"],
          answer: 1,
          why: "Bedrock Knowledge Bases 原生自動切分 PDF、向量化並支援來源引用（Citations），無須每日重訓模型。"
        },
        {
          name: "2. 基礎模型推論層",
          options: ["AWS Lambda 載入自訂 70B 模型", "EC2 P5 自管 GPU 叢集", "Amazon Bedrock Serverless API"],
          answer: 2,
          why: "Amazon Bedrock 全託管免管 GPU 實例，按 Token 計費且支援多家旗艦基礎模型。"
        },
        {
          name: "3. AI 安全護欄與個資遮罩層",
          options: ["Amazon Bedrock Guardrails", "Network ACL (NACL)", "AWS Shield Standard"],
          answer: 0,
          why: "Bedrock Guardrails 內建 PII 遮罩、Denied Topics、Prompt Attack 防禦與 Contextual Grounding 幻覺檢查。"
        },
        {
          name: "4. API 呼叫與模型安全稽核層",
          options: ["Amazon CloudWatch Metrics", "CloudTrail + Bedrock Model Invocation Logging", "AWS Trusted Advisor"],
          answer: 1,
          why: "CloudTrail 追蹤管理 API，Bedrock Invocation Logging 將推論紀錄安全寫入 S3 / CloudWatch 供合規審計。"
        }
      ]
    },
    {
      id: "lab-arch-4",
      track: "MLA",
      title: "架構設計 4：自動化深度學習 MLOps 與漂移再訓練閉環",
      requirements: [
        "消除離線訓練與線上推論的特徵不一致問題（Training-Serving Skew）",
        "大型醫療影像推論（400 MB、耗時 4 分鐘、夜間縮至 0 台省錢）",
        "上線後無須等待真實標籤，第一時間偵測輸入資料分佈偏移",
        "偵測漂移後自動觸發管線重訓並等待風控主管核准再部署"
      ],
      layers: [
        {
          name: "1. 統一特徵管理層",
          options: ["Amazon Athena + S3", "SageMaker Feature Store (Offline + Online)", "AWS DataSync"],
          answer: 1,
          why: "Feature Store 讓訓練與即時推論共享完全一致的特徵定義，根治 Training-Serving Skew。"
        },
        {
          name: "2. 大型影像推論端點層",
          options: ["SageMaker Serverless Inference", "SageMaker Real-Time Inference", "SageMaker Asynchronous Inference"],
          answer: 2,
          why: "Async Inference 支援 1GB Payload、1 小時超時、GPU 加速且無流量可自動縮容至 0。"
        },
        {
          name: "3. 無標籤輸入漂移監控層",
          options: ["SageMaker Model Monitor (Data Quality + Data Capture)", "SageMaker Model Quality Monitor", "Amazon GuardDuty"],
          answer: 0,
          why: "Data Quality Monitor 比對即時輸入特徵與 Baseline，不需 Ground Truth 標籤即可抓 Data Drift。"
        },
        {
          name: "4. 自動再訓練與人工簽核部署層",
          options: ["Amazon EventBridge → AWS Lambda 直接重訓", "CloudWatch Alarm → EventBridge → SageMaker Pipelines → Model Registry", "SageMaker Batch Transform 排程"],
          answer: 1,
          why: "透過事件驅動啟動 SageMaker Pipeline 重訓，並經由 Model Registry 人工核准（Approved）安全上線。"
        }
      ]
    }
  ],

  cliLabs: [
    {
      id: "lab-cli-1",
      track: "SAA",
      title: "CLI 1：為 S3 Bucket 開啟版本控制（Versioning）",
      desc: "保護關鍵稽核資料免於意外覆蓋或刪除的第一步是啟用 S3 Versioning。請組裝或輸入正確的 AWS CLI 指令，為名為 `corp-audit-logs` 的 Bucket 開啟 Versioning。",
      hint: "指令結構：`aws s3api put-bucket-versioning --bucket <名稱> --versioning-configuration Status=Enabled`",
      solution: "aws s3api put-bucket-versioning --bucket corp-audit-logs --versioning-configuration Status=Enabled",
      tokenPool: ["aws", "s3api", "s3", "put-bucket-versioning", "put-bucket-encryption", "--bucket", "corp-audit-logs", "--versioning-configuration", "Status=Enabled", "Status=Suspended"],
      mustInclude: ["aws", "s3api", "put-bucket-versioning", "corp-audit-logs", "status=enabled"],
      mockOutput: "✔ 成功對 Bucket [corp-audit-logs] 啟用 S3 Versioning！\n{\n  \"Status\": \"Enabled\",\n  \"MFADelete\": \"Disabled\"\n}"
    },
    {
      id: "lab-cli-2",
      track: "SAA",
      title: "CLI 2：以伺服器端 KMS 加密上傳檔案至 S3",
      desc: "將本機的 `report.pdf` 上傳到 `s3://finance-vault/2026/report.pdf`，並強制指定使用 `aws:kms` 伺服器端加密（SSE-KMS）。",
      hint: "使用 `aws s3 cp` 並加上 `--sse aws:kms` 參數。",
      solution: "aws s3 cp report.pdf s3://finance-vault/2026/report.pdf --sse aws:kms",
      tokenPool: ["aws", "s3", "s3api", "cp", "ls", "report.pdf", "s3://finance-vault/2026/report.pdf", "--sse", "aws:kms", "AES256"],
      mustInclude: ["aws", "s3", "cp", "report.pdf", "s3://finance-vault/2026/report.pdf", "--sse", "aws:kms"],
      mockOutput: "upload: ./report.pdf to s3://finance-vault/2026/report.pdf\n✔ ServerSideEncryption: aws:kms (已套用 KMS 金鑰加密並寫入 CloudTrail 紀錄)"
    },
    {
      id: "lab-cli-3",
      track: "SAA",
      title: "CLI 3：建立 S3 Gateway VPC Endpoint",
      desc: "請用 AWS CLI 在 VPC `vpc-0a1b2c3d` 中建立指向東京區 S3 (`com.amazonaws.ap-northeast-1.s3`) 的 Gateway VPC Endpoint，並綁定至路由表 `rtb-09876543`。",
      hint: "使用 `aws ec2 create-vpc-endpoint --vpc-id ... --service-name ... --route-table-ids ...`",
      solution: "aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d --service-name com.amazonaws.ap-northeast-1.s3 --route-table-ids rtb-09876543",
      tokenPool: ["aws", "ec2", "vpc", "create-vpc-endpoint", "create-nat-gateway", "--vpc-id", "vpc-0a1b2c3d", "--service-name", "com.amazonaws.ap-northeast-1.s3", "--route-table-ids", "rtb-09876543", "--subnet-ids"],
      mustInclude: ["aws", "ec2", "create-vpc-endpoint", "vpc-0a1b2c3d", "com.amazonaws.ap-northeast-1.s3", "rtb-09876543"],
      mockOutput: "{\n  \"VpcEndpoint\": {\n    \"VpcEndpointId\": \"vpce-0f9e8d7c6b5a43210\",\n    \"VpcEndpointType\": \"Gateway\",\n    \"VpcId\": \"vpc-0a1b2c3d\",\n    \"ServiceName\": \"com.amazonaws.ap-northeast-1.s3\",\n    \"State\": \"available\",\n    \"RouteTableIds\": [\"rtb-09876543\"]\n  }\n}\n✔ 免費 S3 Gateway Endpoint 建立完成！流量已改走 AWS 私網骨幹。"
    },
    {
      id: "lab-cli-4",
      track: "SAA",
      title: "CLI 4：使用 STS AssumeRole 取得跨帳號臨時憑證",
      desc: "安全存取跨帳號資源應使用 STS 臨時憑證而非長期 Access Key。請組裝或輸入指令扮演角色 `arn:aws:iam::222233334444:role/AuditReadOnly`，Session 名稱設為 `audit-session`。",
      hint: "指令：`aws sts assume-role --role-arn ... --role-session-name ...`",
      solution: "aws sts assume-role --role-arn arn:aws:iam::222233334444:role/AuditReadOnly --role-session-name audit-session",
      tokenPool: ["aws", "sts", "iam", "assume-role", "create-role", "--role-arn", "arn:aws:iam::222233334444:role/AuditReadOnly", "--role-session-name", "audit-session", "--user-name"],
      mustInclude: ["aws", "sts", "assume-role", "arn:aws:iam::222233334444:role/auditreadonly", "audit-session"],
      mockOutput: "{\n  \"Credentials\": {\n    \"AccessKeyId\": \"ASIAIOSFODNN7EXAMPLE\",\n    \"SecretAccessKey\": \"wJalrXUtnFEMI/K7MDENG/bPxRfiCYzEXAMPLEKEY\",\n    \"SessionToken\": \"IQoJb3JpZ2luX2VjE...\",\n    \"Expiration\": \"2026-12-14T16:55:00+00:00\"\n  }\n}\n✔ 成功取得 1 小時有效期的 STS 臨時憑證！"
    },
    {
      id: "lab-cli-5",
      track: "MLA",
      title: "CLI 5：查詢 SageMaker 線上推論端點狀態",
      desc: "你剛透過 MLOps 管線部署了深度學習推論端點 `fraud-detector-prod`。請組裝或輸入指令檢查該 Endpoint 的詳細狀態與實例健康狀況。",
      hint: "使用 `aws sagemaker describe-endpoint --endpoint-name <名稱>`",
      solution: "aws sagemaker describe-endpoint --endpoint-name fraud-detector-prod",
      tokenPool: ["aws", "sagemaker", "bedrock", "describe-endpoint", "delete-endpoint", "create-endpoint", "--endpoint-name", "fraud-detector-prod"],
      mustInclude: ["aws", "sagemaker", "describe-endpoint", "fraud-detector-prod"],
      mockOutput: "{\n  \"EndpointName\": \"fraud-detector-prod\",\n  \"EndpointStatus\": \"InService\",\n  \"ProductionVariants\": [\n    {\n      \"VariantName\": \"AllTraffic\",\n      \"CurrentInstanceCount\": 2,\n      \"CurrentWeight\": 1.0\n    }\n  ]\n}\n✔ 端點已上線（InService），2 台實例運行正常！"
    },
    {
      id: "lab-cli-6",
      track: "MLA",
      title: "CLI 6：審核並核准 SageMaker Model Registry 模型版本",
      desc: "風控團隊驗證完新模型 `arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3` 的 AUC 達標，請組裝或輸入指令將其狀態更新為 `Approved` 以觸發 EventBridge 自動部署。",
      hint: "使用 `aws sagemaker update-model-package --model-package-arn ... --model-approval-status Approved`",
      solution: "aws sagemaker update-model-package --model-package-arn arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3 --model-approval-status Approved",
      tokenPool: ["aws", "sagemaker", "update-model-package", "delete-model-package", "--model-package-arn", "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3", "--model-approval-status", "Approved", "Rejected"],
      mustInclude: ["aws", "sagemaker", "update-model-package", "credit-risk/3", "approved"],
      mockOutput: "{\n  \"ModelPackageArn\": \"arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3\"\n}\n✔ 模型狀態已更新為 Approved！EventBridge 已自動觸發正式環境部署管線。"
    },
    {
      id: "lab-cli-7",
      track: "MLA",
      title: "CLI 7：列出 Amazon Bedrock 可用的基礎模型",
      desc: "開發 RAG 應用前，請先透過 AWS CLI 查詢目前帳號在 Amazon Bedrock 中可用的基礎模型清單（Foundation Models）。",
      hint: "使用 `aws bedrock list-foundation-models`",
      solution: "aws bedrock list-foundation-models",
      tokenPool: ["aws", "bedrock", "sagemaker", "list-foundation-models", "invoke-model", "delete-custom-model"],
      mustInclude: ["aws", "bedrock", "list-foundation-models"],
      mockOutput: "{\n  \"modelSummaries\": [\n    {\"modelId\": \"anthropic.claude-sonnet-4\", \"providerName\": \"Anthropic\", \"inferenceTypesSupported\": [\"ON_DEMAND\"]},\n    {\"modelId\": \"amazon.nova-pro-v1:0\", \"providerName\": \"Amazon\", \"inferenceTypesSupported\": [\"ON_DEMAND\"]},\n    {\"modelId\": \"amazon.titan-embed-text-v2:0\", \"providerName\": \"Amazon\", \"outputModalities\": [\"EMBEDDING\"]}\n  ]\n}\n✔ 成功取得 Bedrock 基礎模型清單！"
    },
    {
      id: "lab-cli-8",
      track: "MLA",
      title: "CLI 8：啟動 SageMaker Pipeline 自動化再訓練工作流",
      desc: "資料漂移警報觸發後，請手動演練使用 AWS CLI 啟動名為 `churn-retrain-pipeline` 的 SageMaker Pipeline 執行作業。",
      hint: "使用 `aws sagemaker start-pipeline-execution --pipeline-name <名稱>`",
      solution: "aws sagemaker start-pipeline-execution --pipeline-name churn-retrain-pipeline",
      tokenPool: ["aws", "sagemaker", "codepipeline", "start-pipeline-execution", "stop-pipeline-execution", "--pipeline-name", "churn-retrain-pipeline"],
      mustInclude: ["aws", "sagemaker", "start-pipeline-execution", "churn-retrain-pipeline"],
      mockOutput: "{\n  \"PipelineExecutionArn\": \"arn:aws:sagemaker:ap-northeast-1:111122223333:pipeline/churn-retrain-pipeline/execution/abc123xyz\"\n}\n✔ SageMaker Pipeline 已啟動，正在依序執行：Preprocessing -> Training -> Evaluation -> ConditionStep！"
    }
  ]
};
