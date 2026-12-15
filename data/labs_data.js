window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.LABS = {
  iamLabs: [
    {
      id: "lab-iam-1",
      track: "SAA",
      title: "最小權限原則（S3 報表存取修補）",
      difficulty: "入門",
      scenario: "資安稽核發現開發團隊的 IAM Policy 過於寬鬆，目前幾乎對全帳號所有 S3 儲存桶都擁有完整控制權，存在誤刪或跨桶外洩正式資料的風險。請依最小權限原則修補權限：僅允許讀取「prod-reports」儲存桶內的報表檔案，禁止任何刪除或修改行為，也不可存取其他儲存桶（例如「secret-hr」）。",
      opsSpec: "操作規格：(1) Action 僅限縮為 `s3:GetObject`；(2) Resource 精準指向物件層級 `arn:aws:s3:::prod-reports/*`（勿留 `*` 或誤寫為桶層級）。",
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
      title: "強制 S3 僅允許加密 HTTPS 傳輸",
      difficulty: "中級",
      scenario: "財務合規稽核要求「finance-vault」儲存桶仍須維持正常的檔案讀取與上傳作業，但凡是透過未加密的明文連線（HTTP）存取該儲存桶的請求，無論呼叫者本身擁有多少允許權限，都必須強制攔截拒絕！請補齊安全防護規則。",
      opsSpec: "操作規格：保留原有 Allow 規則，新增第二條 `Effect: \"Deny\"`、Action 為 `s3:*`、Resource 為 `arn:aws:s3:::finance-vault/*`，並套用 Condition `Bool` -> `aws:SecureTransport: \"false\"`。",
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
      id: "lab-iam-4",
      track: "SAA",
      title: "多帳號資料落地與區域限制護欄",
      difficulty: "進階",
      scenario: "公司法遵規定所有 EC2 運算執行個體只能在「東京區域（ap-northeast-1）」啟動，嚴禁任何工程師在歐美或其他區域（例如 us-west-2、eu-central-1）建立 EC2 主機，以避免跨國資料落地違規與帳單失控。請為這份 Policy 加上區域防護護欄。",
      opsSpec: "操作規格：保留原本啟動 EC2 的 Allow 規則，新增第二條 `Effect: \"Deny\"`、Action 為 `ec2:RunInstances`、Resource 為 `*`，Condition 使用 `StringNotEquals` 搭配 `aws:RequestedRegion: \"ap-northeast-1\"`。",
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
    },
    {
      id: "lab-iam-5",
      track: "SAA",
      title: "重要備份防誤刪（多因素驗證保護）",
      difficulty: "中級",
      scenario: "運維團隊平時不需額外驗證即可直接讀取「critical-backups」儲存桶內的備份檔案以利日常檢查；但資安規範要求只要涉及「刪除」該儲存桶內的備份檔案，操作者當下必須已通過兩階段驗證（MFA），否則一律強制拒絕！請在不影響日常讀取的前提下補上防禦。",
      opsSpec: "操作規格：保留原有 Allow 規則，新增第二條 `Effect: \"Deny\"`、Action 僅針對 `s3:DeleteObject`、Resource 為 `arn:aws:s3:::critical-backups/*`，Condition 使用 `Bool` -> `aws:MultiFactorAuthPresent: \"false\"`。",
      actionChips: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:*"],
      resourceChips: ["arn:aws:s3:::critical-backups/*", "arn:aws:s3:::critical-backups", "*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowBackupManagement",
            Effect: "Allow",
            Action: ["s3:GetObject", "s3:DeleteObject"],
            Resource: "arn:aws:s3:::critical-backups/*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowBackupManagement",
            Effect: "Allow",
            Action: ["s3:GetObject", "s3:DeleteObject"],
            Resource: "arn:aws:s3:::critical-backups/*"
          },
          {
            Sid: "DenyDeleteWithoutMFA",
            Effect: "Deny",
            Action: "s3:DeleteObject",
            Resource: "arn:aws:s3:::critical-backups/*",
            Condition: {
              Bool: {
                "aws:MultiFactorAuthPresent": "false"
              }
            }
          }
        ]
      }, null, 2),
      hint: "新增一條 `Effect: \"Deny\"`、只針對 `s3:DeleteObject`（不要誤擋 `s3:GetObject`！），Condition 設為 `Bool: { \"aws:MultiFactorAuthPresent\": \"false\" }`。",
      tests: [
        { desc: "未開 MFA 讀取備份檔應該允許", action: "s3:GetObject", resource: "arn:aws:s3:::critical-backups/db.sql", context: { "aws:MultiFactorAuthPresent": "false" }, expected: "Allow" },
        { desc: "已通過 MFA 刪除舊備份檔應該允許", action: "s3:DeleteObject", resource: "arn:aws:s3:::critical-backups/old.sql", context: { "aws:MultiFactorAuthPresent": "true" }, expected: "Allow" },
        { desc: "未通過 MFA 嘗試刪除備份檔應該強制拒絕", action: "s3:DeleteObject", resource: "arn:aws:s3:::critical-backups/db.sql", context: { "aws:MultiFactorAuthPresent": "false" }, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-6",
      track: "SAA",
      title: "Lambda 跨服務最小權限（訂單查詢與除錯日誌）",
      difficulty: "進階",
      scenario: "電商系統的訂單查詢無伺服器函式（位於東京區，帳號 111122223333，函式名稱 order-fn）目前被過度授權而能操作全帳號所有 DynamoDB 資料表，同時卻因為缺少日誌寫入權限導致維運人員看不到執行錯誤紀錄。請依最小權限原則重寫 Policy：僅允許讀取與查詢「Orders」資料表（嚴禁刪表或讀取「Users」資料表），並允許將執行日誌寫入該函式專屬的 CloudWatch 日誌群組。",
      opsSpec: "操作規格：(1) Statement 1 允許 `dynamodb:GetItem`、`dynamodb:Query`，Resource 為 `arn:aws:dynamodb:ap-northeast-1:111122223333:table/Orders`；(2) Statement 2 允許 `logs:PutLogEvents`，Resource 為 `arn:aws:logs:ap-northeast-1:111122223333:log-group:/aws/lambda/order-fn:*`。",
      actionChips: ["dynamodb:*", "dynamodb:GetItem", "dynamodb:Query", "dynamodb:DeleteTable", "logs:PutLogEvents"],
      resourceChips: [
        "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Orders",
        "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Users",
        "arn:aws:logs:ap-northeast-1:111122223333:log-group:/aws/lambda/order-fn:*",
        "*"
      ],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "TooBroadDynamo",
            Effect: "Allow",
            Action: "dynamodb:*",
            Resource: "*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "ReadOrdersOnly",
            Effect: "Allow",
            Action: ["dynamodb:GetItem", "dynamodb:Query"],
            Resource: "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Orders"
          },
          {
            Sid: "WriteLambdaLogs",
            Effect: "Allow",
            Action: "logs:PutLogEvents",
            Resource: "arn:aws:logs:ap-northeast-1:111122223333:log-group:/aws/lambda/order-fn:*"
          }
        ]
      }, null, 2),
      hint: "把第一條限縮為 `dynamodb:GetItem`、`dynamodb:Query` 且 Resource 指向 `table/Orders`；新增第二條允許 `logs:PutLogEvents` 指向該 Lambda 的 log-group ARN。",
      tests: [
        { desc: "查詢 Orders 表格資料應該允許", action: "dynamodb:Query", resource: "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Orders", context: {}, expected: "Allow" },
        { desc: "寫入 Lambda CloudWatch 日誌應該允許", action: "logs:PutLogEvents", resource: "arn:aws:logs:ap-northeast-1:111122223333:log-group:/aws/lambda/order-fn:log-stream:01", context: {}, expected: "Allow" },
        { desc: "刪除 Orders 表格應該拒絕", action: "dynamodb:DeleteTable", resource: "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Orders", context: {}, expected: "Deny" },
        { desc: "偷讀 Users 表格應該拒絕", action: "dynamodb:GetItem", resource: "arn:aws:dynamodb:ap-northeast-1:111122223333:table/Users", context: {}, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-3",
      track: "MLA",
      title: "修復 SageMaker 訓練工作存取被拒異常",
      difficulty: "中級",
      scenario: "資料科學團隊提交的 SageMaker 訓練任務在啟動階段不斷回報 `AccessDenied` 錯誤！已知訓練資料以 KMS 專屬金鑰（ml-key-01）加密後存放在「ml-datasets」儲存桶，訓練完成的模型需輸出至「ml-models」儲存桶，且公司規定訓練角色絕對不可刪除原始訓練集。請自行檢視下方既有 Policy 找出衝突與缺漏並完整修復。",
      opsSpec: "操作規格：(1) 將 `AccidentalDeny` 規則中的 `s3:GetObject` 移除（只保留拒絕 `s3:DeleteObject`）；(2) 新增一條 Allow 規則允許 `kms:Decrypt` 存取 `arn:aws:kms:ap-northeast-1:111122223333:key/ml-key-01`。",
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
      id: "lab-iam-7",
      track: "MLA",
      title: "限制 Amazon Bedrock 僅可呼叫核准模型（成本控管）",
      difficulty: "入門",
      scenario: "企業為避免開發環境誤用昂貴的旗艦基礎模型或私自執行高費率微調作業導致帳單爆表，要求將此應用程式 Role 的 Bedrock 權限嚴格收斂：僅允許在東京區呼叫推論已核准的「amazon.nova-lite-v1:0」模型，禁止呼叫其他未核准模型（如 claude-opus-4）或發起模型微調任務。",
      opsSpec: "操作規格：將 Action 限縮為 `bedrock:InvokeModel`，並將 Resource 精準指向 `arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.nova-lite-v1:0`。",
      actionChips: ["bedrock:*", "bedrock:InvokeModel", "bedrock:CreateModelCustomizationJob", "bedrock:ListFoundationModels"],
      resourceChips: [
        "*",
        "arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.nova-lite-v1:0",
        "arn:aws:bedrock:ap-northeast-1::foundation-model/anthropic.claude-opus-4"
      ],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "AllowAllBedrock",
            Effect: "Allow",
            Action: "bedrock:*",
            Resource: "*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "InvokeApprovedModelOnly",
            Effect: "Allow",
            Action: ["bedrock:InvokeModel"],
            Resource: "arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.nova-lite-v1:0"
          }
        ]
      }, null, 2),
      hint: "將 Action 限縮為 `bedrock:InvokeModel`，並將 Resource 精準指向 `amazon.nova-lite-v1:0` 的模型 ARN。",
      tests: [
        { desc: "呼叫核准模型 amazon.nova-lite-v1:0 應該允許", action: "bedrock:InvokeModel", resource: "arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.nova-lite-v1:0", context: {}, expected: "Allow" },
        { desc: "呼叫未核准高價模型 claude-opus-4 應該拒絕", action: "bedrock:InvokeModel", resource: "arn:aws:bedrock:ap-northeast-1::foundation-model/anthropic.claude-opus-4", context: {}, expected: "Deny" },
        { desc: "私自建立昂貴的 Fine-Tuning 任務應該拒絕", action: "bedrock:CreateModelCustomizationJob", resource: "arn:aws:bedrock:ap-northeast-1::foundation-model/amazon.nova-lite-v1:0", context: {}, expected: "Deny" }
      ]
    },
    {
      id: "lab-iam-8",
      track: "MLA",
      title: "保護 SageMaker Model Registry 生產模型防誤刪",
      difficulty: "進階",
      scenario: "ML 團隊目前具備廣泛的 SageMaker 操作權限，但風控稽核指出這可能讓人員誤刪已經註冊上線的「prod-risk」正式模型套件版本。請在不影響團隊日常查詢與審核更新模型狀態的前提下，補上一道絕對無法被繞過的刪除防護。",
      opsSpec: "操作規格：保留原本 Allow 規則，新增第二條 `Effect: \"Deny\"`、Action 為 `sagemaker:DeleteModelPackage`、Resource 指向 `arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/*`。",
      actionChips: ["sagemaker:*", "sagemaker:DescribeModelPackage", "sagemaker:UpdateModelPackage", "sagemaker:DeleteModelPackage"],
      resourceChips: ["*", "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/*"],
      starterPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "MLTeamFullSageMaker",
            Effect: "Allow",
            Action: "sagemaker:*",
            Resource: "*"
          }
        ]
      }, null, 2),
      solutionPolicy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "MLTeamFullSageMaker",
            Effect: "Allow",
            Action: "sagemaker:*",
            Resource: "*"
          },
          {
            Sid: "ProtectProdModelRegistry",
            Effect: "Deny",
            Action: ["sagemaker:DeleteModelPackage"],
            Resource: "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/*"
          }
        ]
      }, null, 2),
      hint: "保留原本 Allow，新增第二條 `Effect: \"Deny\"`、Action 為 `sagemaker:DeleteModelPackage`、Resource 指向 `model-package/prod-risk/*`。",
      tests: [
        { desc: "查詢正式模型 prod-risk/3 應該允許", action: "sagemaker:DescribeModelPackage", resource: "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/3", context: {}, expected: "Allow" },
        { desc: "審核更新正式模型 prod-risk/3 應該允許", action: "sagemaker:UpdateModelPackage", resource: "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/3", context: {}, expected: "Allow" },
        { desc: "嘗試刪除正式模型 prod-risk/3 應該強制拒絕", action: "sagemaker:DeleteModelPackage", resource: "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/prod-risk/3", context: {}, expected: "Deny" }
      ]
    }
  ],

  vpcLabs: [
    {
      id: "lab-vpc-1",
      track: "SAA",
      title: "修復 Public Web 伺服器連線逾時",
      goal: "外部使用者透過瀏覽器以 HTTPS (443) 連線至 Public Subnet 的 Web 伺服器卻持續 Timeout 無法載入頁面。請逐層診斷目前的網路配置並排除所有阻斷原因，讓來回流量完全暢通。",
      opsSpec: "操作規格：檢查 (1) Public Route Table 是否將 0.0.0.0/0 導向 Internet Gateway；(2) Security Group 與 NACL Inbound 443；(3) NACL 為無狀態防火牆，需確認 Outbound 臨時埠（1024–65535）是否放行。",
      flowType: "internet-to-public",
      initialConfig: {
        pubRouteTarget: "local-only",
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
      title: "Private Subnet 零成本私網存取 S3",
      goal: "部署在 Private Subnet 的財務系統需要將每日報表寫入 S3。公司資安與 FinOps 同時要求：「資料傳輸全程不可經過公開網際網路」且「不可產生任何額外每小時或每 GB 網路處理費」。請完成正確網路配置。",
      opsSpec: "操作規格：將 Private Route Table 存取 S3 路徑切換為免費的 `S3 Gateway VPC Endpoint`，並確認 Private EC2 的 Security Group Outbound 已放行 TCP 443。",
      flowType: "private-to-s3",
      initialConfig: {
        privRouteTarget: "nat-gw",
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
      title: "Private Subnet 安全下載外部系統更新",
      goal: "Private Subnet 的後端主機未配發 Public IP，但每月需要主動連線至網際網路上的官方套件庫下載安全更新；同時資安嚴禁任何外部主機主動連線進該子網。請配置正確的跨子網出站架構。",
      opsSpec: "操作規格：在 Public Subnet 部署 NAT Gateway（搭配原有 IGW 路由），並將 Private Subnet Route Table 的 0.0.0.0/0 指向 NAT Gateway。",
      flowType: "private-to-internet",
      initialConfig: {
        pubHasNatGw: false,
        pubRouteTarget: "igw",
        privRouteTarget: "local-only",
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
      id: "lab-vpc-5",
      track: "SAA",
      title: "三層 Web＋RDS 網路安全隔離設計",
      goal: "標準三層架構：外部訪客 → ALB（Public, 443）→ App EC2（Private, 8080）→ RDS MySQL（Private, 3306）。滲透測試指出後端應用程式與資料庫過度暴露；請重新規劃三層的入站來源規則，使每一層只接受緊鄰上一層的合法流量，並在 Auto Scaling 動態更換 IP 時仍維持有效防護。",
      opsSpec: "操作規格：套用 Security Group Chaining（群組互相參照）：ALB Inbound 允許 `0.0.0.0/0` → App Inbound 來源鎖定 `alb-sg` → RDS Inbound 來源鎖定 `app-sg`。",
      flowType: "three-tier-sg",
      initialConfig: {
        albSource: "0.0.0.0/0",
        appSource: "0.0.0.0/0",
        rdsSource: "0.0.0.0/0"
      },
      solution: {
        albSource: "0.0.0.0/0",
        appSource: "alb-sg",
        rdsSource: "app-sg"
      },
      explanation: "AWS Security Group 支援直接參照「另一個 Security Group ID」作為來源！ALB SG 開放 0.0.0.0/0 (443) → App SG 僅允許來源 `sg-alb` (8080) → RDS SG 僅允許來源 `sg-app` (3306)，就算 Auto Scaling 動態換 IP 也永遠精準安全！"
    },
    {
      id: "lab-vpc-6",
      track: "SAA",
      title: "企業 50 個 VPC 與地端專線合規互連",
      goal: "集團擁有 50 個跨部門 VPC 需要互相通訊，並同時透過既有 AWS Direct Connect 實體專線連回台北總部機房。架構委員會要求兩點：(1) 網路路由維護複雜度必須最低；(2) 通過專線的所有資料必須符合傳輸中端對端加密法規。請調整核心網路設定。",
      opsSpec: "操作規格：(1) 50 個 VPC 互連改採 `AWS Transit Gateway` 中心輻射拓樸；(2) 因 Direct Connect 預設不加密，需選擇疊加 IPSec VPN 或 MACsec 加密方案。",
      flowType: "enterprise-tgw",
      initialConfig: {
        vpcInterconnect: "peering",
        dxEncryption: "none"
      },
      solution: {
        vpcInterconnect: "tgw",
        dxEncryption: "vpn-or-macsec"
      },
      explanation: "50 個 VPC 若用 VPC Peering（不具遞移性）將產生 1,225 條連線難以管理，必選 AWS Transit Gateway (Hub-and-Spoke)；此外 Direct Connect 實體專線預設不加密，必須額外疊加 IPSec VPN 或 MACsec 才能符合傳輸加密法規！"
    },
    {
      id: "lab-vpc-4",
      track: "MLA",
      title: "零外網隔離環境的 SageMaker 深度學習訓練",
      goal: "金融業機密深度學習訓練要求 SageMaker 訓練容器部署在完全沒有網際網路出口（無 NAT、無 IGW）的隔離子網，嚴防模型權重或資料外洩；但訓練啟動時仍須讀取 S3 訓練資料並拉取私有 Docker 映像檔。請完成合規隔離配置。",
      opsSpec: "操作規格：同時勾選 (1) `S3 Gateway Endpoint`（讀資料／存模型）、(2) `ECR Interface Endpoints`（拉取私有容器映像）、(3) `EnableNetworkIsolation`（徹底阻斷容器外網）。",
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
    },
    {
      id: "lab-vpc-7",
      track: "MLA",
      title: "Private Subnet 應用私密呼叫生成式 AI 與金鑰服務",
      goal: "企業內部 RAG 應用程式部署在完全斷絕公網的 Private Subnet 中，運作時需要呼叫 Amazon Bedrock 執行 LLM 推論並向 AWS KMS 解密檢索密鑰。資安要求全程 API 流量留在 AWS 內部私網骨幹、絕不經網際網路。請完成網路連線配置。",
      opsSpec: "操作規格：同時啟用 `bedrock-runtime` Interface VPC Endpoint、`kms` Interface VPC Endpoint（PrivateLink），並確認應用程式 Security Group Outbound 已放行 TCP 443。",
      flowType: "bedrock-private",
      initialConfig: {
        bedrockInterfaceEp: false,
        kmsInterfaceEp: false,
        sgOutbound443: false
      },
      solution: {
        bedrockInterfaceEp: true,
        kmsInterfaceEp: true,
        sgOutbound443: true
      },
      explanation: "在無網際網路的 Private Subnet 呼叫 Bedrock 與 KMS，必須建立 `bedrock-runtime` Interface VPC Endpoint 與 `kms` Interface VPC Endpoint（AWS PrivateLink），並確保應用程式的 Security Group Outbound 放行 TCP 443。"
    }
  ],

  archLabs: [
    {
      id: "lab-arch-1",
      track: "SAA",
      title: "全球高併發電商訂單與解耦架構",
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
      title: "跨國影音轉檔（長任務 + 最低成本）",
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
      id: "lab-arch-5",
      track: "SAA",
      title: "無伺服器串流大數據湖與 SQL 分析管線（Task 3.5）",
      requirements: [
        "每秒收集數萬筆 IoT 感測器 JSON 事件，要求免管理 Shard 自動轉成 Apache Parquet 寫入 S3",
        "自動掃描 S3 資料湖建立統一的 Schema 資料目錄",
        "分析師偶爾用標準 SQL 查詢 S3 資料，要求無伺服器且按掃描量計費",
        "主管需透過無伺服器 BI 儀表板檢視每日趨勢圖"
      ],
      layers: [
        {
          name: "1. 無伺服器串流擷取與 Parquet 轉換層",
          options: ["Amazon SQS Standard", "Amazon Data Firehose", "自架 EC2 Kafka 叢集"],
          answer: 1,
          why: "Amazon Data Firehose 完全免管 Shard，原生支援近即時將 JSON 串流轉換為 Parquet 並寫入 S3。"
        },
        {
          name: "2. 資料湖目錄與 Schema 自動推斷層",
          options: ["AWS Glue Crawler + Glue Data Catalog", "Amazon RDS Read Replica", "Amazon ElastiCache"],
          answer: 0,
          why: "Glue Crawler 自動掃描 S3 分區並更新 Glue Data Catalog 供下游查詢引擎共用。"
        },
        {
          name: "3. 無伺服器互動式 SQL 查詢層",
          options: ["Amazon DynamoDB", "Amazon Neptune", "Amazon Athena"],
          answer: 2,
          why: "Amazon Athena 直接對 S3 Parquet 檔案執行無伺服器 SQL 查詢，免建常駐資料庫且按掃描 TB 計費。"
        },
        {
          name: "4. 商業智慧視覺化層",
          options: ["Amazon CloudWatch Logs", "Amazon QuickSight", "AWS CloudTrail"],
          answer: 1,
          why: "Amazon QuickSight 是 AWS 全託管無伺服器 BI 視覺化儀表板服務，原生整合 Athena 與 S3。"
        }
      ]
    },
    {
      id: "lab-arch-6",
      track: "SAA",
      title: "企業異質資料庫遷移與跨區災難復原（Pilot Light）",
      requirements: [
        "將地端 Oracle 資料庫遷移至 AWS Aurora PostgreSQL，要求近乎零停機",
        "核心資料庫需跨 Region 非同步複寫（RPO < 1 分鐘），備援區平時不開應用層以省運算費",
        "主 Region 發生區域級故障時，DNS 自動將流量切換至備援 Region",
        "資料庫密碼必須每 30 天自動輪換且維運負擔最低"
      ],
      layers: [
        {
          name: "1. 異質資料庫零停機遷移層",
          options: ["AWS SCT + AWS DMS (開啟 CDC)", "AWS Snowball Edge 離線複製", "S3 Multipart Upload"],
          answer: 0,
          why: "異質 DB（Oracle → PostgreSQL）須先用 AWS SCT 轉換 Schema，再用 DMS 開啟 CDC 持續同步實現近乎零停機切換。"
        },
        {
          name: "2. 跨 Region 資料庫複寫層（Pilot Light）",
          options: ["單區 RDS Multi-AZ", "Amazon Aurora Global Database", "EBS Snapshot 每日手動複製"],
          answer: 1,
          why: "Aurora Global Database 提供跨 Region 亞秒級複寫（RPO 極低），備援區平時不需啟動滿載應用層最省錢。"
        },
        {
          name: "3. 跨區域 DNS 自動容錯切換層",
          options: ["Application Load Balancer", "Route 53 Failover Routing + Health Check", "VPC Peering"],
          answer: 1,
          why: "Route 53 Health Check 偵測主 Region 異常時，自動透過 Failover Routing Policy 將全球流量切至備援 Region。"
        },
        {
          name: "4. 資料庫密碼自動輪換層",
          options: ["SSM Parameter Store Standard", "AWS Secrets Manager", "EC2 User Data 腳本"],
          answer: 1,
          why: "Secrets Manager 原生整合 Aurora/RDS 提供零維運的 30 天自動密碼輪換。"
        }
      ]
    },
    {
      id: "lab-arch-3",
      track: "MLA",
      title: "企業級 RAG 生成式 AI 知識問答系統",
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
      title: "自動化深度學習 MLOps 與漂移再訓練閉環",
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
    },
    {
      id: "lab-arch-7",
      track: "MLA",
      title: "大規模多節點深度學習訓練與推論降本架構",
      requirements: [
        "500 萬張高解析訓練圖片存在 S3，多台 GPU 節點需亞毫秒高速讀取避免 I/O 瓶頸",
        "70B 超大模型單張 GPU 裝不下（OOM），需搭配可中斷省費訓練機制",
        "訓練中若出現梯度消失或 Loss 變 NaN 需自動停機止血",
        "訓練完成的 Transformer 模型需以最低單位成本承載高併發線上推論"
      ],
      layers: [
        {
          name: "1. 極速多節點訓練儲存層",
          options: ["Amazon EFS Standard-IA", "Amazon FSx for Lustre（整合 S3）", "Amazon Glacier Instant Retrieval"],
          answer: 1,
          why: "FSx for Lustre 與 S3 無縫整合，提供數百 GB/s 吞吐與亞毫秒 POSIX 讀取，徹底消除大規模 GPU 訓練 I/O 瓶頸。"
        },
        {
          name: "2. 超大模型分散式訓練與降本層",
          options: ["純 Data Parallelism + On-Demand", "Model Parallelism (FSDP) + Managed Spot Training + Checkpointing", "AWS Lambda 平行運算"],
          answer: 1,
          why: "單卡裝不下必用 Model Parallelism / FSDP，搭配 Managed Spot + Checkpointing 可大幅壓低訓練費。"
        },
        {
          name: "3. 訓練張量異常自動止血層",
          options: ["Amazon SageMaker Debugger", "AWS CloudTrail", "Amazon Macie"],
          answer: 0,
          why: "SageMaker Debugger 內建梯度消失、Loss NaN 與過度擬合規則，異常時自動觸發停止訓練。"
        },
        {
          name: "4. 高併發低成本推論加速硬體層",
          options: ["EC2 T3 通用型實例", "AWS Inferentia2 (Inf2) + AWS Neuron SDK", "AWS Snowball Edge"],
          answer: 1,
          why: "Inf2 是 AWS 專為深度學習與 LLM 線上推論打造的降本高吞吐自研晶片。"
        }
      ]
    },
    {
      id: "lab-arch-8",
      track: "MLA",
      title: "金融合規可解釋 AI 審核與零風險上線管線",
      requirements: [
        "訓練模型之前先檢測原始房貸資料集是否存在年齡或郵遞區號族群偏見（CI / DPL）",
        "表格式授信違約資料（1,000 萬筆）需選用高效能演算法且開發速度最快",
        "新版本模型需用真實線上流量驗證延遲與輸出，但絕不可把結果回傳給真實客戶",
        "拒貸時必須向監管機關量化解釋收入、負債比等特徵對該筆預測的貢獻權重"
      ],
      layers: [
        {
          name: "1. 訓練前資料偏見稽核層",
          options: ["Amazon SageMaker Clarify (Pre-training Bias)", "Amazon Inspector", "AWS Glue DataBrew"],
          answer: 0,
          why: "SageMaker Clarify 在訓練前即可計算 CI、DPL 等統計偏見指標並產出合規報告。"
        },
        {
          name: "2. 表格式授信分類模型層",
          options: ["Amazon Rekognition", "SageMaker 內建 XGBoost 演算法", "Amazon Polly"],
          answer: 1,
          why: "表格型結構化金融風控分類任務中，SageMaker 內建 XGBoost 兼顧極致效能與高效能分散式訓練。"
        },
        {
          name: "3. 零客戶風險線上實流驗證層",
          options: ["All-at-once 覆蓋部署", "SageMaker Shadow Testing（影子測試）", "Production Variants 50/50 A/B 測試"],
          answer: 1,
          why: "Shadow Testing 背景複製流量給新模型評估效能，客戶仍只收到原版正式模型結果，零業務風險。"
        },
        {
          name: "4. 單筆預測特徵可解釋性層",
          options: ["AWS X-Ray", "Amazon SageMaker Clarify (SHAP Values)", "Amazon Comprehend"],
          answer: 1,
          why: "SageMaker Clarify 使用 Kernel SHAP 計算單筆與全域特徵歸因權重，直接滿足金融監管解釋需求。"
        }
      ]
    }
  ],

  cliLabs: [
    {
      id: "lab-cli-1",
      track: "SAA",
      title: "保護關鍵稽核儲存桶防誤蓋／誤刪",
      desc: "稽核團隊要求對名為 `corp-audit-logs` 的 S3 儲存桶啟用物件版本保留保護機制，避免檔案遭意外覆蓋或誤刪。請透過 AWS CLI 完成設定。",
      opsSpec: "操作規格：使用底層 API `aws s3api put-bucket-versioning`，指定 `--bucket corp-audit-logs` 與 `--versioning-configuration Status=Enabled`。",
      hint: "指令結構：`aws s3api put-bucket-versioning --bucket <名稱> --versioning-configuration Status=Enabled`",
      solution: "aws s3api put-bucket-versioning --bucket corp-audit-logs --versioning-configuration Status=Enabled",
      tokenPool: ["aws", "s3api", "s3", "put-bucket-versioning", "put-bucket-encryption", "--bucket", "corp-audit-logs", "--versioning-configuration", "Status=Enabled", "Status=Suspended"],
      mustInclude: ["aws", "s3api", "put-bucket-versioning", "corp-audit-logs", "status=enabled"],
      mockOutput: "✔ 成功對 Bucket [corp-audit-logs] 啟用 S3 Versioning！\n{\n  \"Status\": \"Enabled\",\n  \"MFADelete\": \"Disabled\"\n}"
    },
    {
      id: "lab-cli-2",
      track: "SAA",
      title: "加密上傳財務機密報表至 S3",
      desc: "請將本機目錄下的 `report.pdf` 上傳至 `s3://finance-vault/2026/report.pdf`，並依合規要求於上傳當下強制套用由 AWS KMS 託管的伺服器端加密。",
      opsSpec: "操作規格：使用高階指令 `aws s3 cp report.pdf s3://finance-vault/2026/report.pdf`，加上 KMS 加密旗標 `--sse aws:kms`。",
      hint: "使用 `aws s3 cp` 並加上 `--sse aws:kms` 參數。",
      solution: "aws s3 cp report.pdf s3://finance-vault/2026/report.pdf --sse aws:kms",
      tokenPool: ["aws", "s3", "s3api", "cp", "ls", "report.pdf", "s3://finance-vault/2026/report.pdf", "--sse", "aws:kms", "AES256"],
      mustInclude: ["aws", "s3", "cp", "report.pdf", "s3://finance-vault/2026/report.pdf", "--sse", "aws:kms"],
      mockOutput: "upload: ./report.pdf to s3://finance-vault/2026/report.pdf\n✔ ServerSideEncryption: aws:kms (已套用 KMS 金鑰加密並寫入 CloudTrail 紀錄)"
    },
    {
      id: "lab-cli-3",
      track: "SAA",
      title: "透過 CLI 建立私網 S3 免費通道",
      desc: "請在東京區（ap-northeast-1）的 VPC `vpc-0a1b2c3d` 中建立私網存取 S3 的免費 Gateway 端點，並使其自動寫入至路由表 `rtb-09876543`。",
      opsSpec: "操作規格：使用 `aws ec2 create-vpc-endpoint`，指定 `--vpc-id vpc-0a1b2c3d`、`--service-name com.amazonaws.ap-northeast-1.s3` 與 `--route-table-ids rtb-09876543`。",
      hint: "使用 `aws ec2 create-vpc-endpoint --vpc-id ... --service-name ... --route-table-ids ...`",
      solution: "aws ec2 create-vpc-endpoint --vpc-id vpc-0a1b2c3d --service-name com.amazonaws.ap-northeast-1.s3 --route-table-ids rtb-09876543",
      tokenPool: ["aws", "ec2", "vpc", "create-vpc-endpoint", "create-nat-gateway", "--vpc-id", "vpc-0a1b2c3d", "--service-name", "com.amazonaws.ap-northeast-1.s3", "--route-table-ids", "rtb-09876543", "--subnet-ids"],
      mustInclude: ["aws", "ec2", "create-vpc-endpoint", "vpc-0a1b2c3d", "com.amazonaws.ap-northeast-1.s3", "rtb-09876543"],
      mockOutput: "{\n  \"VpcEndpoint\": {\n    \"VpcEndpointId\": \"vpce-0f9e8d7c6b5a43210\",\n    \"VpcEndpointType\": \"Gateway\",\n    \"VpcId\": \"vpc-0a1b2c3d\",\n    \"ServiceName\": \"com.amazonaws.ap-northeast-1.s3\",\n    \"State\": \"available\",\n    \"RouteTableIds\": [\"rtb-09876543\"]\n  }\n}\n✔ 免費 S3 Gateway Endpoint 建立完成！流量已改走 AWS 私網骨幹。"
    },
    {
      id: "lab-cli-4",
      track: "SAA",
      title: "跨帳號臨時安全憑證切換",
      desc: "安全稽核人員需要臨時存取另一個 AWS 帳號的資源（不可使用長期 Access Key）。請透過 CLI 扮演目標角色 `arn:aws:iam::222233334444:role/AuditReadOnly`，並將本次稽核工作階段命名為 `audit-session`。",
      opsSpec: "操作規格：呼叫安全權杖服務 `aws sts assume-role`，帶入 `--role-arn arn:aws:iam::222233334444:role/AuditReadOnly` 與 `--role-session-name audit-session`。",
      hint: "指令：`aws sts assume-role --role-arn ... --role-session-name ...`",
      solution: "aws sts assume-role --role-arn arn:aws:iam::222233334444:role/AuditReadOnly --role-session-name audit-session",
      tokenPool: ["aws", "sts", "iam", "assume-role", "create-role", "--role-arn", "arn:aws:iam::222233334444:role/AuditReadOnly", "--role-session-name", "audit-session", "--user-name"],
      mustInclude: ["aws", "sts", "assume-role", "arn:aws:iam::222233334444:role/auditreadonly", "audit-session"],
      mockOutput: "{\n  \"Credentials\": {\n    \"AccessKeyId\": \"ASIAIOSFODNN7EXAMPLE\",\n    \"SecretAccessKey\": \"wJalrXUtnFEMI/K7MDENG/bPxRfiCYzEXAMPLEKEY\",\n    \"SessionToken\": \"IQoJb3JpZ2luX2VjE...\",\n    \"Expiration\": \"2026-12-15T12:00:00+00:00\"\n  }\n}\n✔ 成功取得 1 小時有效期的 STS 臨時憑證！"
    },
    {
      id: "lab-cli-9",
      track: "SAA",
      title: "動態讀取自動輪換的資料庫帳密",
      desc: "為避免將密碼寫死在程式碼中，EC2 應用程式啟動時會從 AWS Secrets Manager 動態讀取名稱為 `prod/rds/db-password` 的最新輪換資料庫憑證。請以 AWS CLI 模擬取得該密鑰值。",
      opsSpec: "操作規格：使用 `aws secretsmanager get-secret-value` 並指定 `--secret-id prod/rds/db-password`。",
      hint: "使用 `aws secretsmanager get-secret-value --secret-id <密鑰名稱>`",
      solution: "aws secretsmanager get-secret-value --secret-id prod/rds/db-password",
      tokenPool: ["aws", "secretsmanager", "ssm", "get-secret-value", "delete-secret", "--secret-id", "prod/rds/db-password", "--parameter-name"],
      mustInclude: ["aws", "secretsmanager", "get-secret-value", "--secret-id", "prod/rds/db-password"],
      mockOutput: "{\n  \"Name\": \"prod/rds/db-password\",\n  \"VersionId\": \"a1b2c3d4-5678-90ab-cdef\",\n  \"SecretString\": \"{\\\"username\\\":\\\"app_admin\\\",\\\"password\\\":\\\"[REDACTED_ROTATED_30D]\\\"}\"\n}\n✔ 成功安全讀取輪換中的資料庫憑證！"
    },
    {
      id: "lab-cli-10",
      track: "SAA",
      title: "建立突發流量無伺服器 DynamoDB 表格",
      desc: "電商團隊要為流量劇烈波動且無法預估容量的購物車功能建立名為 `ShoppingCart` 的 DynamoDB 資料表，要求採用無須預先佈建吞吐量的按需計費模式（簡化練習略過欄位定義）。請執行建立指令。",
      opsSpec: "操作規格：使用 `aws dynamodb create-table --table-name ShoppingCart`，並將計費模式旗標設為 `--billing-mode PAY_PER_REQUEST`。",
      hint: "使用 `aws dynamodb create-table --table-name ShoppingCart --billing-mode PAY_PER_REQUEST`",
      solution: "aws dynamodb create-table --table-name ShoppingCart --billing-mode PAY_PER_REQUEST",
      tokenPool: ["aws", "dynamodb", "rds", "create-table", "delete-table", "--table-name", "ShoppingCart", "--billing-mode", "PAY_PER_REQUEST", "PROVISIONED"],
      mustInclude: ["aws", "dynamodb", "create-table", "shoppingcart", "--billing-mode", "pay_per_request"],
      mockOutput: "{\n  \"TableDescription\": {\n    \"TableName\": \"ShoppingCart\",\n    \"TableStatus\": \"CREATING\",\n    \"BillingModeSummary\": { \"BillingMode\": \"PAY_PER_REQUEST\" }\n  }\n}\n✔ 成功建立按需計費（On-Demand）的無伺服器 DynamoDB 表格！"
    },
    {
      id: "lab-cli-5",
      track: "MLA",
      title: "檢查線上推論端點健康狀態",
      desc: "MLOps 管線剛剛佈署完成名為 `fraud-detector-prod` 的 SageMaker 即時推論端點。請透過 CLI 查詢該端點的目前佈署狀態、流量權重與實例運作情形。",
      opsSpec: "操作規格：使用 `aws sagemaker describe-endpoint --endpoint-name fraud-detector-prod`。",
      hint: "使用 `aws sagemaker describe-endpoint --endpoint-name <名稱>`",
      solution: "aws sagemaker describe-endpoint --endpoint-name fraud-detector-prod",
      tokenPool: ["aws", "sagemaker", "bedrock", "describe-endpoint", "delete-endpoint", "create-endpoint", "--endpoint-name", "fraud-detector-prod"],
      mustInclude: ["aws", "sagemaker", "describe-endpoint", "fraud-detector-prod"],
      mockOutput: "{\n  \"EndpointName\": \"fraud-detector-prod\",\n  \"EndpointStatus\": \"InService\",\n  \"ProductionVariants\": [\n    {\n      \"VariantName\": \"AllTraffic\",\n      \"CurrentInstanceCount\": 2,\n      \"CurrentWeight\": 1.0\n    }\n  ]\n}\n✔ 端點已上線（InService），2 台實例運行正常！"
    },
    {
      id: "lab-cli-6",
      track: "MLA",
      title: "簽核放行 Model Registry 新模型版本",
      desc: "風控團隊驗證新註冊模型 `arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3` 的指標已達標。請以 CLI 將該模型套件的審核狀態變更為核准放行，以觸發後續自動佈署流程。",
      opsSpec: "操作規格：使用 `aws sagemaker update-model-package`，帶入 `--model-package-arn ...` 與 `--model-approval-status Approved`。",
      hint: "使用 `aws sagemaker update-model-package --model-package-arn ... --model-approval-status Approved`",
      solution: "aws sagemaker update-model-package --model-package-arn arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3 --model-approval-status Approved",
      tokenPool: ["aws", "sagemaker", "update-model-package", "delete-model-package", "--model-package-arn", "arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3", "--model-approval-status", "Approved", "Rejected"],
      mustInclude: ["aws", "sagemaker", "update-model-package", "credit-risk/3", "approved"],
      mockOutput: "{\n  \"ModelPackageArn\": \"arn:aws:sagemaker:ap-northeast-1:111122223333:model-package/credit-risk/3\"\n}\n✔ 模型狀態已更新為 Approved！EventBridge 已自動觸發正式環境部署管線。"
    },
    {
      id: "lab-cli-7",
      track: "MLA",
      title: "盤點帳號可用的生成式基礎模型",
      desc: "建置企業 RAG 應用前，請先透過 AWS CLI 查詢目前帳號在 Amazon Bedrock 中所有可用的基礎模型目錄清單。",
      opsSpec: "操作規格：使用控制平面指令 `aws bedrock list-foundation-models`。",
      hint: "使用 `aws bedrock list-foundation-models`",
      solution: "aws bedrock list-foundation-models",
      tokenPool: ["aws", "bedrock", "sagemaker", "list-foundation-models", "invoke-model", "delete-custom-model"],
      mustInclude: ["aws", "bedrock", "list-foundation-models"],
      mockOutput: "{\n  \"modelSummaries\": [\n    {\"modelId\": \"anthropic.claude-sonnet-4\", \"providerName\": \"Anthropic\", \"inferenceTypesSupported\": [\"ON_DEMAND\"]},\n    {\"modelId\": \"amazon.nova-pro-v1:0\", \"providerName\": \"Amazon\", \"inferenceTypesSupported\": [\"ON_DEMAND\"]},\n    {\"modelId\": \"amazon.titan-embed-text-v2:0\", \"providerName\": \"Amazon\", \"outputModalities\": [\"EMBEDDING\"]}\n  ]\n}\n✔ 成功取得 Bedrock 基礎模型清單！"
    },
    {
      id: "lab-cli-8",
      track: "MLA",
      title: "手動觸發自動化再訓練管線",
      desc: "監控系統發出資料漂移警報！維運手冊要求立即透過 AWS CLI 啟動名為 `churn-retrain-pipeline` 的 SageMaker MLOps 管線，執行新一輪訓練與評估。",
      opsSpec: "操作規格：使用 `aws sagemaker start-pipeline-execution --pipeline-name churn-retrain-pipeline`。",
      hint: "使用 `aws sagemaker start-pipeline-execution --pipeline-name <名稱>`",
      solution: "aws sagemaker start-pipeline-execution --pipeline-name churn-retrain-pipeline",
      tokenPool: ["aws", "sagemaker", "codepipeline", "start-pipeline-execution", "stop-pipeline-execution", "--pipeline-name", "churn-retrain-pipeline"],
      mustInclude: ["aws", "sagemaker", "start-pipeline-execution", "churn-retrain-pipeline"],
      mockOutput: "{\n  \"PipelineExecutionArn\": \"arn:aws:sagemaker:ap-northeast-1:111122223333:pipeline/churn-retrain-pipeline/execution/abc123xyz\"\n}\n✔ SageMaker Pipeline 已啟動，正在依序執行：Preprocessing -> Training -> Evaluation -> ConditionStep！"
    },
    {
      id: "lab-cli-11",
      track: "MLA",
      title: "調閱線上模型漂移監控紀錄",
      desc: "線上推論端點 `fraud-detector-prod` 已開啟定期資料品質監控。請透過 CLI 調閱該端點最近的監控執行紀錄清單，確認是否已出現資料漂移違規。",
      opsSpec: "操作規格：使用 `aws sagemaker list-monitoring-executions --endpoint-name fraud-detector-prod`。",
      hint: "使用 `aws sagemaker list-monitoring-executions --endpoint-name fraud-detector-prod`",
      solution: "aws sagemaker list-monitoring-executions --endpoint-name fraud-detector-prod",
      tokenPool: ["aws", "sagemaker", "cloudwatch", "list-monitoring-executions", "delete-monitoring-schedule", "--endpoint-name", "fraud-detector-prod"],
      mustInclude: ["aws", "sagemaker", "list-monitoring-executions", "fraud-detector-prod"],
      mockOutput: "{\n  \"MonitoringExecutionSummaries\": [\n    {\"EndpointName\": \"fraud-detector-prod\", \"MonitoringExecutionStatus\": \"CompletedWithViolations\", \"FailureReason\": \"Data drift detected on feature: transaction_amount\"}\n  ]\n}\n✔ 成功查出異常：特徵 transaction_amount 出現資料漂移違規（CompletedWithViolations）！"
    },
    {
      id: "lab-cli-12",
      track: "MLA",
      title: "呼叫 Amazon Bedrock 執行模型即時推論",
      desc: "開發團隊想在終端機驗證基礎模型連線是否正常。請透過 AWS CLI 呼叫模型 `amazon.nova-pro-v1:0` 執行一次推論，並將回傳結果寫入本機檔案 `out.json`。",
      opsSpec: "操作規格：執行推論需呼叫資料平面 `aws bedrock-runtime invoke-model`（非 `bedrock`），搭配 `--model-id amazon.nova-pro-v1:0` 與輸出檔 `out.json`。",
      hint: "注意推論要呼叫 `bedrock-runtime`（不是 `bedrock`！）：`aws bedrock-runtime invoke-model --model-id amazon.nova-pro-v1:0 out.json`",
      solution: "aws bedrock-runtime invoke-model --model-id amazon.nova-pro-v1:0 out.json",
      tokenPool: ["aws", "bedrock-runtime", "bedrock", "invoke-model", "list-foundation-models", "--model-id", "amazon.nova-pro-v1:0", "out.json"],
      mustInclude: ["aws", "bedrock-runtime", "invoke-model", "--model-id", "amazon.nova-pro-v1:0", "out.json"],
      mockOutput: "{\n  \"contentType\": \"application/json\",\n  \"ResponseMetadata\": { \"HTTPStatusCode\": 200 }\n}\n✔ 成功呼叫 Bedrock Runtime 並將推論結果寫入 out.json！"
    }
  ]
};
