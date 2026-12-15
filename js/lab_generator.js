window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.LabGenerator = (function () {
  const AI_KEY_STORAGE = "aws_cert_studio_ai_cfg_v1";

  function loadAiConfig() {
    try {
      const raw = localStorage.getItem(AI_KEY_STORAGE);
      if (!raw) return { apiKey: "", model: "gemini-2.5-flash" };
      return Object.assign({ apiKey: "", model: "gemini-2.5-flash" }, JSON.parse(raw));
    } catch (e) {
      return { apiKey: "", model: "gemini-2.5-flash" };
    }
  }

  function saveAiConfig(apiKey, model) {
    const cfg = {
      apiKey: String(apiKey || "").trim(),
      model: String(model || "gemini-2.5-flash").trim() || "gemini-2.5-flash"
    };
    try {
      localStorage.setItem(AI_KEY_STORAGE, JSON.stringify(cfg));
    } catch (e) {
      console.warn("Unable to save AI config:", e);
    }
    return cfg;
  }

  function clearAiConfig() {
    try {
      localStorage.removeItem(AI_KEY_STORAGE);
    } catch (e) {}
  }

  /* =========================================================
     RANDOM HELPERS
     ========================================================= */
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickDistinct(arr, n) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, Math.min(n, copy.length));
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function randHex(len) {
    const chars = "0123456789abcdef";
    let s = "";
    for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function randTicket() {
    return "INC-" + (1000 + Math.floor(Math.random() * 9000));
  }

  const COMPANIES = ["星辰電商", "台海金融", "極光生醫", "雲帆物流", "智匯製造", "未來保險", "新世代互動遊戲", "藍海數據科技"];
  const REGIONS = [
    { code: "ap-northeast-1", name: "東京 (ap-northeast-1)" },
    { code: "ap-southeast-1", name: "新加坡 (ap-southeast-1)" },
    { code: "us-east-1", name: "維吉尼亞 (us-east-1)" },
    { code: "eu-central-1", name: "法蘭克福 (eu-central-1)" },
    { code: "ap-northeast-2", name: "首爾 (ap-northeast-2)" }
  ];
  const ACCOUNTS = ["210987654321", "334455667788", "512345678901", "739182645012", "889900112233"];

  /* =========================================================
     1. PROCEDURAL IAM ROLL GENERATOR
     ========================================================= */
  function rollIam(track, difficulty) {
    const comp = pick(COMPANIES);
    const ticket = randTicket();
    const acct = pick(ACCOUNTS);
    const regPair = pickDistinct(REGIONS, 2);
    const mainReg = regPair[0];
    const otherReg = regPair[1];

    const saaTemplates = [
      {
        diff: "入門",
        build: () => {
          const buckets = pickDistinct(["fin-ledger-prod", "ecom-invoices-2026", "audit-reports-vault", "hr-payroll-archive", "order-receipts-tw"], 2);
          const targetB = buckets[0];
          const secretB = buckets[1];
          const allowPut = Math.random() < 0.45;
          const allowedActions = allowPut ? ["s3:GetObject", "s3:PutObject"] : ["s3:GetObject"];
          const actionText = allowPut ? "「讀取與上傳物件（`s3:GetObject`、`s3:PutObject`）」" : "「唯讀下載物件（`s3:GetObject`）」";
          return {
            title: `[${ticket}] ${comp} S3 最小權限緊急修補`,
            difficulty: "入門",
            scenario: `${comp} 的稽核系統回報：某個微服務 Role 被誤賦予了 \`s3:*\` 與 \`Resource: "*"\` 的過大權限。請立即修改 Policy，讓該 Role 只能對 \`${targetB}\` 內的檔案執行${actionText}，且絕對不可刪除檔案，也不可存取另一個機密 Bucket \`${secretB}\`！`,
            actionChips: ["s3:*", "s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:ListBucket"],
            resourceChips: ["*", `arn:aws:s3:::${targetB}/*`, `arn:aws:s3:::${targetB}`, `arn:aws:s3:::${secretB}/*`],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "OverPermissiveS3", Effect: "Allow", Action: "s3:*", Resource: "*" }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "ScopedS3Access", Effect: "Allow", Action: allowedActions, Resource: `arn:aws:s3:::${targetB}/*` }]
            }, null, 2),
            hint: `把 Action 改為 ${allowedActions.join("、")}，並把 Resource 精準限縮到 arn:aws:s3:::${targetB}/*（別忘了物件層級動作要加 /*）。`,
            tests: [
              { desc: `讀取目標檔案 ${targetB}/2026-q1.pdf 應該允許`, action: "s3:GetObject", resource: `arn:aws:s3:::${targetB}/2026-q1.pdf`, context: {}, expected: "Allow" },
              { desc: `上傳檔案到 ${targetB}/new.csv ${allowPut ? "應該允許" : "應該拒絕"}`, action: "s3:PutObject", resource: `arn:aws:s3:::${targetB}/new.csv`, context: {}, expected: allowPut ? "Allow" : "Deny" },
              { desc: `刪除目標檔案 ${targetB}/2026-q1.pdf 應該拒絕`, action: "s3:DeleteObject", resource: `arn:aws:s3:::${targetB}/2026-q1.pdf`, context: {}, expected: "Deny" },
              { desc: `跨桶偷讀機密 ${secretB}/secret.csv 應該拒絕`, action: "s3:GetObject", resource: `arn:aws:s3:::${secretB}/secret.csv`, context: {}, expected: "Deny" }
            ]
          };
        }
      },
      {
        diff: "中級",
        build: () => {
          const bucket = pick(["pii-kyc-docs", "med-records-vault", "payment-settlements", "customer-contracts-prod"]);
          return {
            title: `[${ticket}] ${comp} 強制 S3 全程 TLS/HTTPS 傳輸`,
            difficulty: "中級",
            scenario: `${comp} 正準備接受合規稽核，要求存放於 \`${bucket}\` 的所有檔案在允許內部程式讀取與寫入（\`s3:GetObject\`、\`s3:PutObject\`）的同時，**凡是未使用 HTTPS 加密連線（\`aws:SecureTransport\` 為 \`false\`）的請求一律強制拒絕**。請補上 Explicit Deny 規則！`,
            actionChips: ["s3:*", "s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
            resourceChips: [`arn:aws:s3:::${bucket}/*`, `arn:aws:s3:::${bucket}`, "*"],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "AllowReadWrite", Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject"], Resource: `arn:aws:s3:::${bucket}/*` }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "AllowReadWrite", Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject"], Resource: `arn:aws:s3:::${bucket}/*` },
                { Sid: "DenyInsecureTransport", Effect: "Deny", Action: "s3:*", Resource: `arn:aws:s3:::${bucket}/*`, Condition: { Bool: { "aws:SecureTransport": "false" } } }
              ]
            }, null, 2),
            hint: "保留原本 Allow 規則，新增第二條 Effect: \"Deny\"、Action: \"s3:*\"，並啟用 Condition：Bool -> aws:SecureTransport = \"false\"。",
            tests: [
              { desc: "使用 HTTPS (SecureTransport=true) 讀取應該允許", action: "s3:GetObject", resource: `arn:aws:s3:::${bucket}/doc.pdf`, context: { "aws:SecureTransport": "true" }, expected: "Allow" },
              { desc: "使用 HTTPS (SecureTransport=true) 上傳應該允許", action: "s3:PutObject", resource: `arn:aws:s3:::${bucket}/doc.pdf`, context: { "aws:SecureTransport": "true" }, expected: "Allow" },
              { desc: "使用明文 HTTP (SecureTransport=false) 讀取應該拒絕", action: "s3:GetObject", resource: `arn:aws:s3:::${bucket}/doc.pdf`, context: { "aws:SecureTransport": "false" }, expected: "Deny" },
              { desc: "使用明文 HTTP (SecureTransport=false) 上傳應該拒絕", action: "s3:PutObject", resource: `arn:aws:s3:::${bucket}/doc.pdf`, context: { "aws:SecureTransport": "false" }, expected: "Deny" }
            ]
          };
        }
      },
      {
        diff: "中級",
        build: () => {
          const bucket = pick(["dr-backups-prod", "finance-snapshots", "legal-archive-7yr", "core-config-store"]);
          return {
            title: `[${ticket}] ${comp} 強制 MFA 驗證防誤刪正式備份`,
            difficulty: "中級",
            scenario: `${comp} 的維運工程師平時可免 MFA 讀寫 \`${bucket}/*\`，但法遵要求只要執行 \`s3:DeleteObject\` 刪除動作，必須已通過兩階段驗證（\`aws:MultiFactorAuthPresent\` 為 \`true\`），否則一律拒絕！請補上安全護欄。`,
            actionChips: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:*"],
            resourceChips: [`arn:aws:s3:::${bucket}/*`, `arn:aws:s3:::${bucket}`, "*"],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "OpsFullObjectAccess", Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], Resource: `arn:aws:s3:::${bucket}/*` }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "OpsFullObjectAccess", Effect: "Allow", Action: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"], Resource: `arn:aws:s3:::${bucket}/*` },
                { Sid: "DenyDeleteWithoutMfa", Effect: "Deny", Action: ["s3:DeleteObject"], Resource: `arn:aws:s3:::${bucket}/*`, Condition: { Bool: { "aws:MultiFactorAuthPresent": "false" } } }
              ]
            }, null, 2),
            hint: "新增第二條 Statement：Effect 為 Deny、Action 為 s3:DeleteObject、Condition 設定 Bool -> aws:MultiFactorAuthPresent = \"false\"。",
            tests: [
              { desc: "未開 MFA 讀取備份檔案應該允許", action: "s3:GetObject", resource: `arn:aws:s3:::${bucket}/snap.tar.gz`, context: { "aws:MultiFactorAuthPresent": "false" }, expected: "Allow" },
              { desc: "已通過 MFA 刪除檔案應該允許", action: "s3:DeleteObject", resource: `arn:aws:s3:::${bucket}/snap.tar.gz`, context: { "aws:MultiFactorAuthPresent": "true" }, expected: "Allow" },
              { desc: "未通過 MFA 刪除檔案應該強制拒絕", action: "s3:DeleteObject", resource: `arn:aws:s3:::${bucket}/snap.tar.gz`, context: { "aws:MultiFactorAuthPresent": "false" }, expected: "Deny" }
            ]
          };
        }
      },
      {
        diff: "進階",
        build: () => {
          return {
            title: `[${ticket}] ${comp} 資料落地法規護欄（鎖定 ${mainReg.name}）`,
            difficulty: "進階",
            scenario: `${comp} 的法規要求所有 EC2 機器**只能在 ${mainReg.name} 啟動**，嚴禁任何開發者在其他 Region（如 ${otherReg.name}）建立 EC2 執行個體（\`ec2:RunInstances\`）。但仍需保留查詢各區狀態（\`ec2:DescribeInstances\`）的權限。請以 \`StringNotEquals\` + \`aws:RequestedRegion\` 完成護欄！`,
            actionChips: ["ec2:*", "ec2:RunInstances", "ec2:DescribeInstances", "ec2:TerminateInstances"],
            resourceChips: ["*", `arn:aws:ec2:${mainReg.code}:${acct}:instance/*`],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "AllowEc2Base", Effect: "Allow", Action: ["ec2:RunInstances", "ec2:DescribeInstances"], Resource: "*" }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "AllowEc2Base", Effect: "Allow", Action: ["ec2:RunInstances", "ec2:DescribeInstances"], Resource: "*" },
                { Sid: "DenyRunOutsideApprovedRegion", Effect: "Deny", Action: ["ec2:RunInstances"], Resource: "*", Condition: { StringNotEquals: { "aws:RequestedRegion": mainReg.code } } }
              ]
            }, null, 2),
            hint: `新增第二條 Effect: "Deny"、Action: ["ec2:RunInstances"]、Resource: "*"，Condition 設為 StringNotEquals -> aws:RequestedRegion = "${mainReg.code}"。`,
            tests: [
              { desc: `在合規區域 ${mainReg.code} 啟動 EC2 應該允許`, action: "ec2:RunInstances", resource: `arn:aws:ec2:${mainReg.code}:${acct}:instance/*`, context: { "aws:RequestedRegion": mainReg.code }, expected: "Allow" },
              { desc: `在非合規區域 ${otherReg.code} 啟動 EC2 應該拒絕`, action: "ec2:RunInstances", resource: `arn:aws:ec2:${otherReg.code}:${acct}:instance/*`, context: { "aws:RequestedRegion": otherReg.code }, expected: "Deny" },
              { desc: `查詢其他區域 ${otherReg.code} 的 EC2 清單應該允許`, action: "ec2:DescribeInstances", resource: "*", context: { "aws:RequestedRegion": otherReg.code }, expected: "Allow" }
            ]
          };
        }
      },
      {
        diff: "中級",
        build: () => {
          const tables = pickDistinct(["Orders", "Payments", "Shipments", "Inventory", "UserProfiles", "AuditLogs"], 2);
          const fnName = pick(["checkout-api", "order-sync-fn", "inventory-reader", "billing-worker"]);
          const tArn = `arn:aws:dynamodb:${mainReg.code}:${acct}:table/${tables[0]}`;
          const otherArn = `arn:aws:dynamodb:${mainReg.code}:${acct}:table/${tables[1]}`;
          const logArn = `arn:aws:logs:${mainReg.code}:${acct}:log-group:/aws/lambda/${fnName}:*`;
          return {
            title: `[${ticket}] ${comp} Lambda 跨服務最小權限（DynamoDB＋日誌）`,
            difficulty: "中級",
            scenario: `${comp} 的無伺服器函式 \`${fnName}\` 只需要讀取 DynamoDB \`${tables[0]}\` 資料表（\`dynamodb:GetItem\`、\`dynamodb:Query\`）並寫入自己的 CloudWatch Logs（\`logs:PutLogEvents\`）。請收斂目前過度寬鬆的權限，確保無法刪除資料表，也無法存取 \`${tables[1]}\`！`,
            actionChips: ["dynamodb:*", "dynamodb:GetItem", "dynamodb:Query", "dynamodb:DeleteTable", "logs:PutLogEvents", "logs:CreateLogStream"],
            resourceChips: ["*", tArn, otherArn, logArn],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "OverBroadDynamo", Effect: "Allow", Action: ["dynamodb:*"], Resource: "*" }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "ReadTargetTable", Effect: "Allow", Action: ["dynamodb:GetItem", "dynamodb:Query"], Resource: tArn },
                { Sid: "WriteLambdaLogs", Effect: "Allow", Action: ["logs:PutLogEvents"], Resource: logArn }
              ]
            }, null, 2),
            hint: `拆成兩條 Allow：第一條僅允許 dynamodb:GetItem 與 dynamodb:Query 存取 ${tables[0]}；第二條允許 logs:PutLogEvents 寫入 ${fnName} 的 Log Group ARN。`,
            tests: [
              { desc: `讀取 ${tables[0]} 單筆資料應該允許`, action: "dynamodb:GetItem", resource: tArn, context: {}, expected: "Allow" },
              { desc: `查詢 ${tables[0]} 清單應該允許`, action: "dynamodb:Query", resource: tArn, context: {}, expected: "Allow" },
              { desc: `寫入 ${fnName} CloudWatch 日誌應該允許`, action: "logs:PutLogEvents", resource: `arn:aws:logs:${mainReg.code}:${acct}:log-group:/aws/lambda/${fnName}:log-stream:01`, context: {}, expected: "Allow" },
              { desc: `刪除 ${tables[0]} 資料表應該拒絕`, action: "dynamodb:DeleteTable", resource: tArn, context: {}, expected: "Deny" },
              { desc: `跨表讀取 ${tables[1]} 應該拒絕`, action: "dynamodb:GetItem", resource: otherArn, context: {}, expected: "Deny" }
            ]
          };
        }
      }
    ];

    const mlaTemplates = [
      {
        diff: "入門",
        build: () => {
          const approved = pick([
            "amazon.nova-lite-v1:0",
            "amazon.nova-micro-v1:0",
            "anthropic.claude-3-5-haiku-20241022-v1:0"
          ]);
          const blocked = "anthropic.claude-opus-4-20250514-v1:0";
          const okArn = `arn:aws:bedrock:${mainReg.code}::foundation-model/${approved}`;
          const badArn = `arn:aws:bedrock:${mainReg.code}::foundation-model/${blocked}`;
          return {
            title: `[${ticket}] ${comp} Amazon Bedrock 核准模型成本鎖定`,
            difficulty: "入門",
            scenario: `${comp} 的 AI 應用團隊在 ${mainReg.code} 測試 GenAI 功能時費用暴衝。架構師規定此應用 Role **只能執行 \`bedrock:InvokeModel\`** 呼叫核准的低延遲模型 \`${approved}\`，禁止呼叫未核准高價模型 \`${blocked}\`，也禁止啟動昂貴的 \`bedrock:CreateModelCustomizationJob\`！`,
            actionChips: ["bedrock:*", "bedrock:InvokeModel", "bedrock:CreateModelCustomizationJob", "bedrock:ListFoundationModels"],
            resourceChips: ["*", okArn, badArn],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "AllowAllBedrock", Effect: "Allow", Action: "bedrock:*", Resource: "*" }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "AllowApprovedBedrockModel", Effect: "Allow", Action: ["bedrock:InvokeModel"], Resource: okArn }]
            }, null, 2),
            hint: `將 Action 收斂為 ["bedrock:InvokeModel"]，並將 Resource 精準鎖定為 ${okArn}。`,
            tests: [
              { desc: `呼叫核准模型 ${approved} 應該允許`, action: "bedrock:InvokeModel", resource: okArn, context: {}, expected: "Allow" },
              { desc: `呼叫高價未核准模型 ${blocked} 應該拒絕`, action: "bedrock:InvokeModel", resource: badArn, context: {}, expected: "Deny" },
              { desc: "私自啟動模型微調任務應該拒絕", action: "bedrock:CreateModelCustomizationJob", resource: okArn, context: {}, expected: "Deny" }
            ]
          };
        }
      },
      {
        diff: "中級",
        build: () => {
          const dsBucket = pick(["ml-raw-features", "cv-training-images", "nlp-corpus-prod"]);
          const outBucket = pick(["ml-artifacts-out", "trained-weights-prod", "sagemaker-models-tw"]);
          const keyArn = `arn:aws:kms:${mainReg.code}:${acct}:key/ml-cmk-${randHex(4)}`;
          return {
            title: `[${ticket}] ${comp} SageMaker 訓練 Role 除錯（誤寫 Deny ＋ 缺 KMS）`,
            difficulty: "中級",
            scenario: `${comp} 的 SageMaker 訓練任務啟動即報 \`AccessDenied\`！經查：(1) 有條誤寫的 Explicit Deny 把 \`s3:GetObject\` 也一起擋掉了；(2) 資料以 KMS 加密但 Role 缺少 \`kms:Decrypt\`。請修復 Policy，讓 Role 能讀 \`${dsBucket}/*\`、解密 KMS、寫入模型到 \`${outBucket}/*\`，但依然禁止刪除原始訓練集！`,
            actionChips: ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "kms:Decrypt", "kms:Encrypt"],
            resourceChips: [`arn:aws:s3:::${dsBucket}/*`, `arn:aws:s3:::${outBucket}/*`, keyArn, "*"],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "ReadTrainData", Effect: "Allow", Action: ["s3:GetObject"], Resource: `arn:aws:s3:::${dsBucket}/*` },
                { Sid: "BrokenDenyRule", Effect: "Deny", Action: ["s3:GetObject", "s3:DeleteObject"], Resource: `arn:aws:s3:::${dsBucket}/*` },
                { Sid: "WriteModelOut", Effect: "Allow", Action: ["s3:PutObject"], Resource: `arn:aws:s3:::${outBucket}/*` }
              ]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "ReadTrainData", Effect: "Allow", Action: ["s3:GetObject"], Resource: `arn:aws:s3:::${dsBucket}/*` },
                { Sid: "ProtectRawDataset", Effect: "Deny", Action: ["s3:DeleteObject"], Resource: `arn:aws:s3:::${dsBucket}/*` },
                { Sid: "WriteModelOut", Effect: "Allow", Action: ["s3:PutObject"], Resource: `arn:aws:s3:::${outBucket}/*` },
                { Sid: "AllowKmsDecrypt", Effect: "Allow", Action: ["kms:Decrypt"], Resource: keyArn }
              ]
            }, null, 2),
            hint: `從 BrokenDenyRule 移除 s3:GetObject（只保留 Deny s3:DeleteObject），再新增一條 Allow kms:Decrypt 指向 ${keyArn}。`,
            tests: [
              { desc: `讀取訓練集 ${dsBucket}/train.parquet 應該允許`, action: "s3:GetObject", resource: `arn:aws:s3:::${dsBucket}/train.parquet`, context: {}, expected: "Allow" },
              { desc: "使用 KMS 金鑰解密訓練資料應該允許", action: "kms:Decrypt", resource: keyArn, context: {}, expected: "Allow" },
              { desc: `輸出模型到 ${outBucket}/model.tar.gz 應該允許`, action: "s3:PutObject", resource: `arn:aws:s3:::${outBucket}/model.tar.gz`, context: {}, expected: "Allow" },
              { desc: `刪除原始訓練集 ${dsBucket}/train.parquet 應該拒絕`, action: "s3:DeleteObject", resource: `arn:aws:s3:::${dsBucket}/train.parquet`, context: {}, expected: "Deny" }
            ]
          };
        }
      },
      {
        diff: "進階",
        build: () => {
          const pkgGroup = pick(["prod-fraud-v2", "prod-churn-xgb", "prod-credit-score", "prod-defect-cv"]);
          const pkgArn = `arn:aws:sagemaker:${mainReg.code}:${acct}:model-package/${pkgGroup}/*`;
          const sampleArn = `arn:aws:sagemaker:${mainReg.code}:${acct}:model-package/${pkgGroup}/5`;
          return {
            title: `[${ticket}] ${comp} SageMaker Model Registry 防誤刪護欄`,
            difficulty: "進階",
            scenario: `${comp} 的 MLOps 團隊目前有 \`sagemaker:*\` 全權限。為避免工程師誤刪正式版模型套件群組 \`${pkgGroup}\`，請在不影響查詢（\`DescribeModelPackage\`）與核准更新（\`UpdateModelPackage\`）的前提下，補上 Explicit Deny 封鎖 \`sagemaker:DeleteModelPackage\`！`,
            actionChips: ["sagemaker:*", "sagemaker:DescribeModelPackage", "sagemaker:UpdateModelPackage", "sagemaker:DeleteModelPackage"],
            resourceChips: ["*", pkgArn],
            starterPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [{ Sid: "MLTeamSageMaker", Effect: "Allow", Action: "sagemaker:*", Resource: "*" }]
            }, null, 2),
            solutionPolicy: JSON.stringify({
              Version: "2012-10-17",
              Statement: [
                { Sid: "MLTeamSageMaker", Effect: "Allow", Action: "sagemaker:*", Resource: "*" },
                { Sid: "BlockDeleteProdModels", Effect: "Deny", Action: ["sagemaker:DeleteModelPackage"], Resource: pkgArn }
              ]
            }, null, 2),
            hint: `保留原 Allow，新增第二條 Effect: "Deny"、Action: ["sagemaker:DeleteModelPackage"]、Resource 設為 ${pkgArn}。`,
            tests: [
              { desc: `查詢正式模型 ${pkgGroup}/5 應該允許`, action: "sagemaker:DescribeModelPackage", resource: sampleArn, context: {}, expected: "Allow" },
              { desc: `審核更新正式模型 ${pkgGroup}/5 應該允許`, action: "sagemaker:UpdateModelPackage", resource: sampleArn, context: {}, expected: "Allow" },
              { desc: `嘗試刪除正式模型 ${pkgGroup}/5 應該強制拒絕`, action: "sagemaker:DeleteModelPackage", resource: sampleArn, context: {}, expected: "Deny" }
            ]
          };
        }
      }
    ];

    let pool = track === "MLA" ? mlaTemplates : saaTemplates;
    if (difficulty && difficulty !== "mixed") {
      const filtered = pool.filter(x => x.diff === difficulty);
      if (filtered.length) pool = filtered;
    }
    const chosen = pick(pool).build();
    return Object.assign(chosen, {
      id: "roll-iam-" + Date.now() + "-" + randHex(4),
      track,
      isRolled: true,
      source: "local"
    });
  }

  /* =========================================================
     2. PROCEDURAL VPC ROLL GENERATOR (Randomized Broken Faults!)
     ========================================================= */
  function rollVpc(track) {
    const comp = pick(COMPANIES);
    const ticket = randTicket();

    const saaScenarios = [
      () => {
        // Randomly break 1-3 components of internet-to-public
        const faultPresets = [
          { pubRouteTarget: "local-only", sgInbound443: true, naclInbound443: true, naclOutboundEphemeral: false },
          { pubRouteTarget: "igw", sgInbound443: false, naclInbound443: true, naclOutboundEphemeral: false },
          { pubRouteTarget: "igw", sgInbound443: true, naclInbound443: false, naclOutboundEphemeral: false },
          { pubRouteTarget: "local-only", sgInbound443: false, naclInbound443: false, naclOutboundEphemeral: true }
        ];
        return {
          title: `[${ticket}] ${comp} 官網 Public Web HTTPS 緊急斷線查修`,
          goal: `【故障工單 ${ticket}】${comp} 的促銷活動網頁剛部署到 Public Subnet，外部用戶連線 HTTPS (443) 全面逾時！請透過封包追蹤找出被改壞的路由表、Security Group 或無狀態 NACL 規則並全部修復。`,
          flowType: "internet-to-public",
          initialConfig: pick(faultPresets),
          solution: { pubRouteTarget: "igw", sgInbound443: true, naclInbound443: true, naclOutboundEphemeral: true },
          explanation: "Public Subnet 需同時具備：0.0.0.0/0 → IGW、NACL Inbound 443、SG Inbound 443，以及無狀態 NACL Outbound 臨時埠 1024–65535 回程放行。"
        };
      },
      () => {
        const faultPresets = [
          { privRouteTarget: "nat-gw", sgOutbound443: false },
          { privRouteTarget: "s3-interface-ep", sgOutbound443: true },
          { privRouteTarget: "local-only", sgOutbound443: false },
          { privRouteTarget: "nat-gw", sgOutbound443: true }
        ];
        return {
          title: `[${ticket}] ${comp} 帳單異常：消除 Private Subnet 存取 S3 網路費`,
          goal: `【帳單告警 ${ticket}】${comp} 的 Private Subnet 批次程式每天讀寫 30 TB S3 資料，要求「全程走 AWS 私網」且「網路資料處理費降為 $0」。請診斷並修正路由目標與 SG 出站規則！`,
          flowType: "private-to-s3",
          initialConfig: pick(faultPresets),
          solution: { privRouteTarget: "s3-gateway-ep", sgOutbound443: true },
          explanation: "S3 Gateway VPC Endpoint 直接透過 Route Table Prefix List 導流，$0 每小時費且 $0 資料處理費，同時 Private EC2 SG Outbound 須放行 TCP 443。"
        };
      },
      () => {
        const faultPresets = [
          { pubHasNatGw: false, pubRouteTarget: "igw", privRouteTarget: "local-only", sgOutbound443: true },
          { pubHasNatGw: true, pubRouteTarget: "igw", privRouteTarget: "igw", sgOutbound443: true },
          { pubHasNatGw: false, pubRouteTarget: "igw", privRouteTarget: "nat-gw", sgOutbound443: false }
        ];
        return {
          title: `[${ticket}] ${comp} 內網後端主機無法下載安全修補套件`,
          goal: `【維運工單 ${ticket}】${comp} 位於 Private Subnet 的核心 API 伺服器沒有 Public IP，但今晚必須連網下載作業系統安全修補（嚴禁讓外部主動連進該機器）。請修正跨子網出站架構。`,
          flowType: "private-to-internet",
          initialConfig: pick(faultPresets),
          solution: { pubHasNatGw: true, pubRouteTarget: "igw", privRouteTarget: "nat-gw", sgOutbound443: true },
          explanation: "Private Subnet 單向安全出網必須透過位於 Public Subnet（且具 IGW 路由）的 NAT Gateway，並在 Private Route Table 設定 0.0.0.0/0 → NAT Gateway。"
        };
      },
      () => {
        const faultPresets = [
          { albSource: "0.0.0.0/0", appSource: "0.0.0.0/0", rdsSource: "0.0.0.0/0" },
          { albSource: "app-sg", appSource: "rds-sg", rdsSource: "alb-sg" },
          { albSource: "0.0.0.0/0", appSource: "0.0.0.0/0", rdsSource: "alb-sg" }
        ];
        return {
          title: `[${ticket}] ${comp} 三層架構資安紅牌：修補 SG 最小暴露鏈`,
          goal: `【資安稽核 ${ticket}】滲透測試發現 ${comp} 的三層電商架構（ALB → App 8080 → RDS 3306）安全群組設定不當！請落實嚴格 SG Chaining：ALB 接公網、App 只接 ALB、RDS 只接 App。`,
          flowType: "three-tier-sg",
          initialConfig: pick(faultPresets),
          solution: { albSource: "0.0.0.0/0", appSource: "alb-sg", rdsSource: "app-sg" },
          explanation: "使用 Security Group ID 互相參照（alb-sg → app-sg → rds-sg），可在 Auto Scaling 動態換 IP 時仍維持最嚴格的三層零信任邊界。"
        };
      },
      () => {
        const vpcCount = pick([40, 50, 65, 80]);
        const faultPresets = [
          { vpcInterconnect: "peering", dxEncryption: "none" },
          { vpcInterconnect: "igw", dxEncryption: "none" },
          { vpcInterconnect: "peering", dxEncryption: "vpn-or-macsec" },
          { vpcInterconnect: "tgw", dxEncryption: "none" }
        ];
        return {
          title: `[${ticket}] ${comp} ${vpcCount} 個跨部門 VPC ＋ 地端專線加密重構`,
          goal: `【架構審查 ${ticket}】${comp} 需整合 ${vpcCount} 個跨部門 VPC 並經由 Direct Connect 專線連回地端資料中心，法規要求「低維運中心化路由」且「專線傳輸全程加密」。請找出設定缺失並修正！`,
          flowType: "enterprise-tgw",
          initialConfig: pick(faultPresets),
          solution: { vpcInterconnect: "tgw", dxEncryption: "vpn-or-macsec" },
          explanation: "數十個 VPC 互連應使用 AWS Transit Gateway（取代不具遞移性的 VPC Peering）；Direct Connect 實體專線預設不加密，必疊加 IPSec VPN 或 MACsec。"
        };
      }
    ];

    const mlaScenarios = [
      () => {
        const faultPresets = [
          { s3GatewayEp: false, ecrInterfaceEp: false, networkIsolation: false },
          { s3GatewayEp: true, ecrInterfaceEp: false, networkIsolation: false },
          { s3GatewayEp: false, ecrInterfaceEp: true, networkIsolation: false },
          { s3GatewayEp: true, ecrInterfaceEp: true, networkIsolation: false }
        ];
        return {
          title: `[${ticket}] ${comp} 金融機密深度學習訓練：零外網隔離除錯`,
          goal: `【MLSecOps 工單 ${ticket}】${comp} 在無公網的 Isolated Private Subnet 跑 SageMaker 深度學習訓練失敗或未通過隔離稽核。請完成 S3 資料讀取、ECR 私有映像拉取與容器徹底斷網設定！`,
          flowType: "sagemaker-private",
          initialConfig: pick(faultPresets),
          solution: { s3GatewayEp: true, ecrInterfaceEp: true, networkIsolation: true },
          explanation: "隔離網路下的 SageMaker 訓練需三件套：S3 Gateway Endpoint + ECR Interface Endpoints (api/dkr) + EnableNetworkIsolation。"
        };
      },
      () => {
        const faultPresets = [
          { bedrockInterfaceEp: false, kmsInterfaceEp: false, sgOutbound443: false },
          { bedrockInterfaceEp: true, kmsInterfaceEp: false, sgOutbound443: false },
          { bedrockInterfaceEp: false, kmsInterfaceEp: true, sgOutbound443: true },
          { bedrockInterfaceEp: true, kmsInterfaceEp: true, sgOutbound443: false }
        ];
        return {
          title: `[${ticket}] ${comp} 內部 RAG 應用私網呼叫 Bedrock + KMS 逾時查修`,
          goal: `【GenAI 網路工單 ${ticket}】${comp} 部署在無公網 Private Subnet 的企業客服 RAG 系統呼叫 Amazon Bedrock 與 AWS KMS 解密均發生 Timeout。請配置正確的 AWS PrivateLink 端點與安全群組！`,
          flowType: "bedrock-private",
          initialConfig: pick(faultPresets),
          solution: { bedrockInterfaceEp: true, kmsInterfaceEp: true, sgOutbound443: true },
          explanation: "無公網環境下呼叫 Bedrock 推論與 KMS，需同時啟用 bedrock-runtime Interface EP、kms Interface EP，並確保 App SG Outbound 放行 TCP 443。"
        };
      },
      () => {
        return {
          title: `[${ticket}] ${comp} ML 特徵管線私網 $0 存取 S3 資料湖`,
          goal: `【ML FinOps 工單 ${ticket}】${comp} 的私網資料前處理叢集每天從 S3 拉取 50 TB Parquet 特徵檔，NAT Gateway 費用暴增。請調整成私網零處理費架構！`,
          flowType: "private-to-s3",
          initialConfig: pick([{ privRouteTarget: "nat-gw", sgOutbound443: true }, { privRouteTarget: "s3-interface-ep", sgOutbound443: false }]),
          solution: { privRouteTarget: "s3-gateway-ep", sgOutbound443: true },
          explanation: "大規模 ML 訓練資料從私網讀取 S3 必配免費的 S3 Gateway VPC Endpoint，並放行 SG Outbound TCP 443。"
        };
      }
    ];

    const chosen = pick(track === "MLA" ? mlaScenarios : saaScenarios)();
    return Object.assign(chosen, {
      id: "roll-vpc-" + Date.now() + "-" + randHex(4),
      track,
      isRolled: true,
      source: "local"
    });
  }

  /* =========================================================
     3. PROCEDURAL ARCHITECTURE ROLL GENERATOR (Modular Multi-Tier!)
     ========================================================= */
  function makeLayer(tierTitle, reqText, correctOpt, distractors, why) {
    const allOpts = shuffle([correctOpt, ...distractors]);
    return {
      req: reqText,
      layer: {
        name: tierTitle,
        options: allOpts,
        answer: allOpts.indexOf(correctOpt),
        why
      }
    };
  }

  function rollArch(track) {
    const comp = pick(COMPANIES);
    const ticket = randTicket();

    if (track === "SAA") {
      const tier1 = pick([
        () => makeLayer("1. 邊緣接入與加速層", "全球用戶高速存取靜態圖片與前端頁面，且 S3 Bucket 不可對公網公開", "Amazon CloudFront + S3 (Origin Access Control)", ["直接開放 S3 Public Bucket Policy", "將靜態圖檔存在單一 AZ EC2 EBS"], "CloudFront 全球快取搭配 S3 OAC 可兼顧低延遲與私密防護。"),
        () => makeLayer("1. 邊緣接入與加速層", "全球玩家透過 UDP 協定連線多區域遊戲伺服器，並需要 2 個固定 Anycast IP 白名單", "AWS Global Accelerator + Network Load Balancer", ["Amazon CloudFront + S3", "單一 Region 的 Application Load Balancer"], "Global Accelerator 支援非 HTTP (TCP/UDP) 並提供 2 組全球靜態 Anycast IP。"),
        () => makeLayer("1. 邊緣接入與加速層", "面向數百萬外部 App 消費者提供 Google/Apple 社交登入與臨時 S3 上傳憑證", "Amazon Cognito (User Pools + Identity Pools)", ["為每位用戶建立獨立 IAM User", "AWS IAM Identity Center (AWS SSO)"], "Cognito 專為數百萬 B2C 外部用戶驗證與 STS 臨時憑證交換設計。")
      ])();

      const tier2 = pick([
        () => makeLayer("2. 解耦、串流或遷移層", "結帳訂單必須「嚴格依序且絕不重複扣款」送往後端處理", "Amazon SQS FIFO Queue", ["Amazon SQS Standard Queue", "EC2 本機檔案輪詢"], "SQS FIFO 提供嚴格先進先出與 5 分鐘訊息去重複（Exactly-Once）。"),
        () => makeLayer("2. 解耦、串流或遷移層", "免寫程式將每秒數萬筆 IoT JSON 串流近即時轉成 Parquet 存入 S3 資料湖", "Amazon Data Firehose（開啟轉 Parquet 寫入 S3）", ["Amazon SQS Standard 直接存進 EFS", "手動排程 EC2 scp 上傳"], "Amazon Data Firehose 原生支援無伺服器串流落地 S3 並自動轉欄式 Parquet。"),
        () => makeLayer("2. 解耦、串流或遷移層", "將地端 Oracle 資料庫以接近零停機方式異質遷移至 Aurora PostgreSQL", "AWS Schema Conversion Tool (SCT) + AWS DMS (Full Load + CDC)", ["直接建立 RDS Read Replica 跨引擎同步", "AWS DataSync 直接複製資料庫磁碟檔"], "異質資料庫遷移必先以 SCT 轉換 Schema，再由 DMS 開啟 CDC 持續同步。")
      ])();

      const tier3 = pick([
        () => makeLayer("3. 運算處理層", "後端批次轉檔任務單次耗時 45 分鐘且需自訂套件，但不想管理底層 EC2", "Amazon ECS on AWS Fargate", ["AWS Lambda Function", "Amazon API Gateway 同步執行"], "Lambda 單次執行上限僅 15 分鐘；Fargate 無 15 分鐘限制且免維運底層 EC2。"),
        () => makeLayer("3. 運算處理層", "具 Checkpointing 斷點續傳能力的夜間大規模影片轉碼，追求最低運算成本", "AWS Batch + EC2 Spot Instances", ["3 年期 Dedicated Hosts", "常駐 On-Demand 大型 EC2 叢集"], "具容錯與 Checkpointing 的批次作業配 EC2 Spot 最高可省 90%。"),
        () => makeLayer("3. 運算處理層", "秒級短任務事件驅動 API（耗時 < 3 秒），離峰完全零流量零費用", "AWS Lambda + Amazon API Gateway", ["24/7 常駐多台 c7g.8xlarge EC2", "Amazon EMR 常駐叢集"], "Lambda 按實際毫秒執行量計費，離峰零流量即零運算費用。")
      ])();

      const tier4 = pick([
        () => makeLayer("4. 資料庫與儲存分析層", "存取模式完全不可預測的數百 TB 研究影像，要求自動降本免檢索費", "Amazon S3 Intelligent-Tiering", ["S3 Glacier Deep Archive", "EBS gp3 Volume"], "S3 Intelligent-Tiering 專治存取模式不確定的工作負載，自動移層且無檢索費。"),
        () => makeLayer("4. 資料庫與儲存分析層", "反詐欺風控需在毫秒內遍歷帳戶與裝置間 4 跳以上複雜人際關聯", "Amazon Neptune (Graph Database)", ["Amazon Redshift", "Amazon S3 Glacier"], "Amazon Neptune 為全託管圖形資料庫，專治多跳關聯與詐欺網路分析。"),
        () => makeLayer("4. 資料庫與儲存分析層", "對 S3 中 TB 級 Parquet 資料湖直接下標準 SQL 即席查詢，按掃描量計費", "AWS Glue Data Catalog + Amazon Athena", ["Amazon ElastiCache for Memcached", "Amazon RDS Multi-AZ"], "Athena 結合 Glue Data Catalog 免建叢集直接對 S3 執行無伺服器 SQL。")
      ])();

      const bundle = [tier1, tier2, tier3, tier4];
      return {
        id: "roll-arch-" + Date.now() + "-" + randHex(4),
        track: "SAA",
        isRolled: true,
        source: "local",
        title: `[${ticket}] ${comp} 客製化雲端架構設計挑戰`,
        requirements: bundle.map(b => b.req),
        layers: bundle.map(b => b.layer)
      };
    }

    // MLA Modular Multi-Tier Generator
    const m1 = pick([
      () => makeLayer("1. 資料湖與特徵工程層", "將大量原始 CSV 轉為高壓縮欄式格式，並對資料科學家套用欄位級 PII 權限控管", "AWS Glue (轉 Parquet) + AWS Lake Formation", ["手動複製多份未壓縮 JSON Bucket", "單機 EC2 SQLite 分享檔案"], "Glue 轉 Parquet 大幅加速讀取並省費，Lake Formation 原生控管欄位級權限。"),
      () => makeLayer("1. 資料湖與特徵工程層", "確保離線訓練與線上低延遲推論使用完全一致的特徵定義，消除 Training-Serving Skew", "Amazon SageMaker Feature Store (Offline + Online)", ["把特徵寫死在前端 JavaScript", "訓練與線上各寫一套獨立 SQL"], "SageMaker Feature Store 統一儲存並同步離線訓練與毫秒線上特徵。"),
      () => makeLayer("1. 資料湖與特徵工程層", "多節點分散式 GPU 訓練 12 TB 影像出現嚴重 I/O 瓶頸，需亞毫秒共享高速 POSIX 讀取 S3", "Amazon FSx for Lustre（整合 S3）", ["維持預設 File Mode 下載單一 zip 檔", "Amazon DynamoDB 逐筆儲存高解析影像"], "FSx for Lustre 與 S3 無縫整合，提供數百 GB/s 平行吞吐解放 GPU 利用率。")
    ])();

    const m2 = pick([
      () => makeLayer("2. 模型選擇與建置層", "1 週內上線發票表格與表單 Key-Value 擷取，無標註資料也無深度學習團隊", "Amazon Textract（託管 AI 服務）", ["租用多台 p4d.24xlarge 從零訓練 OCR", "直接使用 Amazon Comprehend 讀掃描圖檔"], "有現成託管 AI 服務滿足需求時不重造輪子；Textract 專精表格與表單抽取。"),
      () => makeLayer("2. 模型選擇與建置層", "企業每日更新萬份 PDF 內部規章，需精準引用出處且不可為了更新知識反覆重訓模型", "RAG 架構（Bedrock Knowledge Bases + OpenSearch Serverless）", ["每天執行 Full Fine-Tuning 重訓 LLM", "把全部萬份 PDF 直接塞進單次 Prompt"], "RAG 將最新知識外掛於向量檢索，免重訓又能附帶原文出處降低幻覺。"),
      () => makeLayer("2. 模型選擇與建置層", "跨 5,000 項商品歷史時間序列聯合預測未來 30 天銷量（含新上架冷啟動商品）", "SageMaker 內建 DeepAR Forecasting", ["SageMaker K-Means", "SageMaker Random Cut Forest"], "DeepAR 跨大量相關時間序列訓練全域 RNN 機率模型，擅長季節性與冷啟動。")
    ])();

    const m3 = pick([
      () => makeLayer("3. 推論託管與降本最佳化層", "共享多 GPU 叢集託管 8 個異質大型 LLM，並讓熱門模型能獨立分配 GPU 與獨立擴縮", "SageMaker Inference Components", ["SageMaker Serverless Inference", "每個模型各獨佔一台常駐 p4d.24xlarge"], "Inference Components 專為大型多 GPU 模型共享實例與細粒度獨立擴縮設計。"),
      () => makeLayer("3. 推論託管與降本最佳化層", "線上處理 150 MB 大檔推論（耗時 3 分鐘、需 GPU），且離峰無流量時自動縮容至 0 台", "SageMaker Asynchronous Inference", ["SageMaker Real-Time Inference（預設同步）", "AWS Lambda"], "Asynchronous Inference 支援最高 1 GB Payload、1 小時逾時、GPU 與縮容至 0。"),
      () => makeLayer("3. 推論託管與降本最佳化層", "將 7B FP16 語言模型顯存砍半以上並顯著降低線上推論延遲（允許 <1% 精度容忍）", "模型量化（Quantization FP16→INT8/INT4）＋ AWS Inferentia2 (Inf2)", ["將模型權重升級為 FP64", "將 Batch Size 固定設為 1 不壓縮模型"], "量化直接大幅降低 VRAM 與延遲，搭配 Inf2 自研推論晶片進一步降本。")
    ])();

    const m4 = pick([
      () => makeLayer("4. MLOps 監控與安全治理層", "對公開 GenAI 客服統一遮罩個資 PII、過濾違規主題並防禦 Prompt Injection", "Amazon Bedrock Guardrails", ["只靠前端 JavaScript 關鍵字過濾", "僅在 System Prompt 加兩行提醒"], "Bedrock Guardrails 獨立於模型外提供 PII 遮罩、Denied Topics 與 Prompt Attack 防護。"),
      () => makeLayer("4. MLOps 監控與安全治理層", "無即時 Ground Truth 標籤下第一時間偵測線上特徵漂移，超標自動觸發再訓練", "SageMaker Model Monitor (Data Quality) → CloudWatch Alarm → EventBridge → Pipelines", ["只看 CloudWatch CPUUtilization", "等半年後人工開 Notebook 重跑"], "Data Quality Monitor 不需 Ground Truth 即可抓 Data Drift 並串接自動化閉環。"),
      () => makeLayer("4. MLOps 監控與安全治理層", "法規要求向被拒貸客戶解釋收入、信用分與負債比各自對該筆決策的貢獻權重", "Amazon SageMaker Clarify (SHAP Explainability)", ["Amazon SageMaker Debugger", "AWS X-Ray"], "SageMaker Clarify 透過 Kernel SHAP 提供單筆與全域特徵歸因可解釋性。")
    ])();

    const bundle = [m1, m2, m3, m4];
    return {
      id: "roll-arch-" + Date.now() + "-" + randHex(4),
      track: "MLA",
      isRolled: true,
      source: "local",
      title: `[${ticket}] ${comp} 端到端 ML / GenAI 架構挑戰`,
      requirements: bundle.map(b => b.req),
      layers: bundle.map(b => b.layer)
    };
  }

  /* =========================================================
     4. PROCEDURAL AWS CLI ROLL GENERATOR (Randomized Resources!)
     ========================================================= */
  function rollCli(track) {
    const comp = pick(COMPANIES);
    const ticket = randTicket();
    const reg = pick(REGIONS).code;
    const acct = pick(ACCOUNTS);
    const shortId = randHex(6);

    const saaTemplates = [
      () => {
        const bucket = `${pick(["audit", "fin", "backup", "med"])}-vault-${shortId}`;
        return {
          title: `[${ticket}] ${comp} 啟用 S3 Bucket 版本控制`,
          desc: `請為 ${comp} 的重要儲存桶 \`${bucket}\` 開啟 S3 Versioning（版本控制），防止檔案遭意外覆蓋或誤刪。`,
          solution: `aws s3api put-bucket-versioning --bucket ${bucket} --versioning-configuration Status=Enabled`,
          mustInclude: ["aws", "s3api", "put-bucket-versioning", bucket, "status=enabled"],
          tokenPool: ["aws", "s3api", "s3", "put-bucket-versioning", "put-bucket-policy", "--bucket", bucket, "--versioning-configuration", "Status=Enabled", "Status=Suspended"],
          hint: "變更 Bucket 進階設定請用底層的 aws s3api put-bucket-versioning，並帶入 --bucket 與 --versioning-configuration Status=Enabled。",
          mockOutput: `✔ HTTP 200 OK — 已為 ${bucket} 成功啟用 S3 Versioning (Status=Enabled)。`
        };
      },
      () => {
        const bucket = `${pick(["pii", "kyc", "ledger", "hr"])}-secure-${shortId}`;
        const file = pick(["payroll.csv", "customers.parquet", "audit-2026.pdf", "contracts.zip"]);
        return {
          title: `[${ticket}] ${comp} 使用 SSE-KMS 加密上傳機密檔案至 S3`,
          desc: `請將本機的 \`${file}\` 上傳至 \`s3://${bucket}/${file}\`，並強制指定伺服器端使用 **AWS KMS（\`aws:kms\`）** 加密。`,
          solution: `aws s3 cp ${file} s3://${bucket}/${file} --sse aws:kms`,
          mustInclude: ["aws", "s3", "cp", file, `s3://${bucket}`, "--sse", "aws:kms"],
          tokenPool: ["aws", "s3", "s3api", "cp", "mv", file, `s3://${bucket}/${file}`, "--sse", "aws:kms", "AES256"],
          hint: "上傳檔案用高階指令 aws s3 cp <本機檔> <s3路徑>，KMS 加密參數為 --sse aws:kms（不是 AES256）。",
          mockOutput: `upload: ./${file} to s3://${bucket}/${file}\n[ServerSideEncryption: aws:kms] ✔ 加密上傳完成！`
        };
      },
      () => {
        const vpcId = `vpc-0${randHex(7)}`;
        const rtbId = `rtb-0${randHex(7)}`;
        return {
          title: `[${ticket}] ${comp} 建立免費 S3 Gateway VPC Endpoint`,
          desc: `請在 \`${reg}\` 為 \`${vpcId}\` 建立 S3 Gateway VPC Endpoint，並自動寫入路由至 Private Route Table \`${rtbId}\`。`,
          solution: `aws ec2 create-vpc-endpoint --vpc-id ${vpcId} --service-name com.amazonaws.${reg}.s3 --route-table-ids ${rtbId}`,
          mustInclude: ["aws", "ec2", "create-vpc-endpoint", vpcId, `com.amazonaws.${reg}.s3`, "--route-table-ids", rtbId],
          tokenPool: ["aws", "ec2", "vpc", "create-vpc-endpoint", "--vpc-id", vpcId, "--service-name", `com.amazonaws.${reg}.s3`, "--route-table-ids", "--subnet-ids", rtbId],
          hint: "Gateway Endpoint 是透過改路由表導流，指令為 aws ec2 create-vpc-endpoint 並綁定 --route-table-ids（注意不是 --subnet-ids）。",
          mockOutput: `{\n  "VpcEndpoint": {\n    "VpcEndpointId": "vpce-0${randHex(7)}",\n    "VpcEndpointType": "Gateway",\n    "State": "available"\n  }\n}\n✔ S3 Gateway Endpoint 已綁定至 ${rtbId}！`
        };
      },
      () => {
        const roleName = pick(["CrossAccountAuditor", "ProdReadOnlyRole", "BillingOpsRole", "SecAuditRole"]);
        const sess = `ops-${shortId}`;
        const roleArn = `arn:aws:iam::${acct}:role/${roleName}`;
        return {
          title: `[${ticket}] ${comp} 使用 STS 跨帳號扮演臨時角色`,
          desc: `請透過 AWS STS 扮演跨帳號角色 \`${roleArn}\`，並將此次工作階段命名為 \`${sess}\` 以取得短期憑證。`,
          solution: `aws sts assume-role --role-arn ${roleArn} --role-session-name ${sess}`,
          mustInclude: ["aws", "sts", "assume-role", roleArn, "--role-session-name", sess],
          tokenPool: ["aws", "sts", "iam", "assume-role", "create-role", "--role-arn", roleArn, "--role-session-name", sess],
          hint: "核發臨時憑證請使用 aws sts assume-role，並提供 --role-arn 與 --role-session-name。",
          mockOutput: `{\n  "Credentials": {\n    "AccessKeyId": "ASIA${shortId.toUpperCase()}XYZ",\n    "Expiration": "2026-12-15T14:00:00+00:00"\n  }\n}\n✔ 已取得 ${roleName} 臨時安全憑證！`
        };
      },
      () => {
        const secId = `prod/${pick(["rds", "aurora", "redis", "payment"])}/${pick(["db-password", "api-token", "master-cred"])}-${shortId.slice(0, 3)}`;
        return {
          title: `[${ticket}] ${comp} 從 Secrets Manager 安全讀取輪換帳密`,
          desc: `請使用 AWS CLI 從 AWS Secrets Manager 讀取名稱為 \`${secId}\` 的最新輪換資料庫密碼。`,
          solution: `aws secretsmanager get-secret-value --secret-id ${secId}`,
          mustInclude: ["aws", "secretsmanager", "get-secret-value", "--secret-id", secId],
          tokenPool: ["aws", "secretsmanager", "ssm", "get-secret-value", "delete-secret", "--secret-id", "--name", secId],
          hint: "讀取 Secrets Manager 機密值指令為 aws secretsmanager get-secret-value --secret-id <名稱>。",
          mockOutput: `{\n  "Name": "${secId}",\n  "SecretString": "{\\"username\\":\\"app_svc\\",\\"password\\":\\"[ROTATED_SECRET]\\"}",\n  "VersionStages": ["AWSCURRENT"]\n}\n✔ 成功安全讀取輪換憑證！`
        };
      },
      () => {
        const tbl = `${pick(["Orders", "Events", "Sessions", "Telemetry"])}_${shortId.slice(0, 4)}`;
        const pk = pick(["orderId", "eventId", "sessionId", "deviceId"]);
        return {
          title: `[${ticket}] ${comp} 建立按需計費（On-Demand）DynamoDB 資料表`,
          desc: `請建立名為 \`${tbl}\` 的 DynamoDB 資料表，主鍵為 \`${pk}\` (字串 S)，並設為無須預估容量的 **按需計費（\`PAY_PER_REQUEST\`）**。`,
          solution: `aws dynamodb create-table --table-name ${tbl} --attribute-definitions AttributeName=${pk},AttributeType=S --key-schema AttributeName=${pk},KeyType=HASH --billing-mode PAY_PER_REQUEST`,
          mustInclude: ["aws", "dynamodb", "create-table", tbl, `attributename=${pk}`, "keytype=hash", "--billing-mode", "pay_per_request"],
          tokenPool: ["aws", "dynamodb", "create-table", "delete-table", "--table-name", tbl, "--attribute-definitions", `AttributeName=${pk},AttributeType=S`, "--key-schema", `AttributeName=${pk},KeyType=HASH`, "--billing-mode", "PAY_PER_REQUEST", "PROVISIONED"],
          hint: "On-Demand 按需模式關鍵參數是 --billing-mode PAY_PER_REQUEST（PROVISIONED 才需要預估 RCU/WCU）。",
          mockOutput: `{\n  "TableDescription": {\n    "TableName": "${tbl}",\n    "TableStatus": "CREATING",\n    "BillingModeSummary": { "BillingMode": "PAY_PER_REQUEST" }\n  }\n}\n✔ On-Demand 資料表已建立！`
        };
      }
    ];

    const mlaTemplates = [
      () => {
        const ep = `${pick(["fraud", "churn", "recommend", "credit"])}-ep-${shortId.slice(0, 4)}`;
        return {
          title: `[${ticket}] ${comp} 檢查 SageMaker 即時推論端點部署狀態`,
          desc: `請查詢名為 \`${ep}\` 的 SageMaker Endpoint 狀態、實例配置與流量權重，確認是否已進入 \`InService\`。`,
          solution: `aws sagemaker describe-endpoint --endpoint-name ${ep}`,
          mustInclude: ["aws", "sagemaker", "describe-endpoint", "--endpoint-name", ep],
          tokenPool: ["aws", "sagemaker", "describe-endpoint", "delete-endpoint", "list-endpoints", "--endpoint-name", ep],
          hint: "查詢單一端點詳細資訊請用 aws sagemaker describe-endpoint --endpoint-name <端點名>。",
          mockOutput: `{\n  "EndpointName": "${ep}",\n  "EndpointStatus": "InService",\n  "ProductionVariants": [{ "VariantName": "v2", "CurrentWeight": 1.0 }]\n}\n✔ 端點健康運作中！`
        };
      },
      () => {
        const grp = `${pick(["credit-risk", "fraud-xgb", "vision-qa", "churn-dl"])}`;
        const ver = 2 + Math.floor(Math.random() * 8);
        const arn = `arn:aws:sagemaker:${reg}:${acct}:model-package/${grp}/${ver}`;
        return {
          title: `[${ticket}] ${comp} 在 Model Registry 正式核准（Approve）新模型`,
          desc: `新模型 \`${arn}\` 通過 Shadow Testing 驗證，請透過 CLI 將其核准狀態更新為 **\`Approved\`** 以觸發自動化部署！`,
          solution: `aws sagemaker update-model-package --model-package-arn ${arn} --model-approval-status Approved`,
          mustInclude: ["aws", "sagemaker", "update-model-package", arn, "--model-approval-status", "approved"],
          tokenPool: ["aws", "sagemaker", "update-model-package", "delete-model-package", "--model-package-arn", arn, "--model-approval-status", "Approved", "Rejected"],
          hint: "更新模型套件審核狀態為 aws sagemaker update-model-package，搭配 --model-package-arn 與 --model-approval-status Approved。",
          mockOutput: `{\n  "ModelPackageArn": "${arn}"\n}\n✔ 模型已標記為 Approved，EventBridge 已觸發正式環境佈署！`
        };
      },
      () => {
        const pipe = `${pick(["retrain-fraud", "weekly-xgb", "cv-defect", "nlp-classifier"])}-pipeline-${shortId.slice(0, 3)}`;
        return {
          title: `[${ticket}] ${comp} 緊急觸發 SageMaker MLOps 再訓練管線`,
          desc: `Model Monitor 偵測到線上資料漂移！請立即以 CLI 啟動名為 \`${pipe}\` 的 SageMaker Pipeline 執行自動再訓練。`,
          solution: `aws sagemaker start-pipeline-execution --pipeline-name ${pipe}`,
          mustInclude: ["aws", "sagemaker", "start-pipeline-execution", "--pipeline-name", pipe],
          tokenPool: ["aws", "sagemaker", "start-pipeline-execution", "stop-pipeline-execution", "--pipeline-name", pipe],
          hint: "啟動管線執行請使用 aws sagemaker start-pipeline-execution --pipeline-name <管線名稱>。",
          mockOutput: `{\n  "PipelineExecutionArn": "arn:aws:sagemaker:${reg}:${acct}:pipeline/${pipe}/execution/${shortId}"\n}\n✔ MLOps 自動再訓練管線已啟動！`
        };
      },
      () => {
        const modelId = pick(["amazon.nova-lite-v1:0", "amazon.nova-micro-v1:0", "anthropic.claude-3-5-haiku-20241022-v1:0"]);
        const outFile = `reply-${shortId.slice(0, 3)}.json`;
        return {
          title: `[${ticket}] ${comp} 呼叫 Amazon Bedrock Runtime 執行即時推論`,
          desc: `請使用 **\`bedrock-runtime\`** 服務呼叫核准模型 \`${modelId}\`，並將回應結果寫入本機檔案 \`${outFile}\`。`,
          solution: `aws bedrock-runtime invoke-model --model-id ${modelId} --body '{"prompt":"test"}' ${outFile}`,
          mustInclude: ["aws", "bedrock-runtime", "invoke-model", "--model-id", modelId, outFile],
          tokenPool: ["aws", "bedrock-runtime", "bedrock", "invoke-model", "list-foundation-models", "--model-id", modelId, "--body", "'{\"prompt\":\"test\"}'", outFile],
          hint: "執行模型推論要用 aws bedrock-runtime invoke-model（不是控制平面的 aws bedrock！），並指定 --model-id、--body 與輸出檔名。",
          mockOutput: `{\n  "contentType": "application/json",\n  "status": 200\n}\n✔ Bedrock 模型回應已寫入 ${outFile}！`
        };
      },
      () => {
        const sched = `${pick(["fraud", "credit", "recsys"])}-dq-schedule-${shortId.slice(0, 3)}`;
        return {
          title: `[${ticket}] ${comp} 查詢 Model Monitor 資料漂移監控紀錄`,
          desc: `請查詢監控排程 \`${sched}\` 的歷史執行清單，確認近期是否發生 Data Drift 違規。`,
          solution: `aws sagemaker list-monitoring-executions --monitoring-schedule-name ${sched}`,
          mustInclude: ["aws", "sagemaker", "list-monitoring-executions", "--monitoring-schedule-name", sched],
          tokenPool: ["aws", "sagemaker", "list-monitoring-executions", "delete-monitoring-schedule", "--monitoring-schedule-name", sched],
          hint: "查詢監控排程執行紀錄請用 aws sagemaker list-monitoring-executions --monitoring-schedule-name <排程名>。",
          mockOutput: `{\n  "MonitoringExecutionSummaries": [\n    { "MonitoringScheduleName": "${sched}", "MonitoringExecutionStatus": "CompletedWithViolations" }\n  ]\n}\n✔ 已查出最新漂移報告！`
        };
      }
    ];

    const chosen = pick(track === "MLA" ? mlaTemplates : saaTemplates)();
    return Object.assign(chosen, {
      id: "roll-cli-" + Date.now() + "-" + randHex(4),
      track,
      isRolled: true,
      source: "local"
    });
  }

  function rollLocal(subTab, track, difficulty) {
    if (subTab === "iam") return rollIam(track, difficulty);
    if (subTab === "vpc") return rollVpc(track, difficulty);
    if (subTab === "arch") return rollArch(track, difficulty);
    return rollCli(track, difficulty);
  }

  /* =========================================================
     AI PROMPT BUILDER & JSON NORMALIZER (Works for Antigravity Bridge + Gemini API!)
     ========================================================= */
  function buildAiPrompt(subTab, track, difficulty) {
    const certName = track === "MLA"
      ? "AWS Certified Machine Learning Engineer – Associate (MLA-C02)"
      : "AWS Certified Solutions Architect – Associate (SAA-C03)";
    const diffLabel = difficulty && difficulty !== "mixed" ? difficulty : "中級～進階";

    const commonRules = `請以「繁體中文（台灣用語）」＋「正確英文 AWS 服務與參數名」為我出一題全新的 ${certName} 實戰故障排除題（難度：${diffLabel}）。
嚴格要求：
1. 只輸出「純合法 JSON 物件」，不要加多餘解說文字。
2. 絕對禁止在選項文字中出現洩漏答案的括號提示（例如不可寫「免費」「最佳」「最省錢」）。
3. 情境必須貼近真實企業生產環境故障或稽核需求，且與官方考試大綱完全一致。`;

    if (subTab === "iam") {
      return `${commonRules}
請嚴格遵循以下 IAM Policy 除錯題 JSON 格式（evaluateIamPolicy 支援 Effect: Allow/Deny、Action 字串或陣列、Resource 萬用字元 *、Condition Operator 限用 Bool / StringEquals / StringNotEquals / StringLike，Condition Key 限用 aws:SecureTransport / aws:RequestedRegion / aws:MultiFactorAuthPresent）：
{
  "title": "簡短任務標題（不含任務編號）",
  "difficulty": "入門 | 中級 | 進階",
  "scenario": "具體企業情境與需求說明",
  "actionChips": ["供點選的 4-6 個相關 Action，含干擾項"],
  "resourceChips": ["供點選的 2-4 個相關 ARN 與 *"],
  "starterPolicy": { "Version": "2012-10-17", "Statement": [ { "Sid": "...", "Effect": "Allow", "Action": "...", "Resource": "..." } ] },
  "solutionPolicy": { "Version": "2012-10-17", "Statement": [ ... ] },
  "hint": "引導思考但不直接給整段 JSON 的除錯提示",
  "tests": [
    { "desc": "測試描述", "action": "s3:GetObject", "resource": "arn:...", "context": {}, "expected": "Allow" },
    { "desc": "測試描述", "action": "...", "resource": "arn:...", "context": {}, "expected": "Deny" }
  ]
}
請確保 starterPolicy 至少有 1 筆 tests 會 FAIL，而 solutionPolicy 能讓所有 tests（3~5 筆）100% PASS。`;
    }

    if (subTab === "vpc") {
      return `${commonRules}
請嚴格遵循以下 VPC 封包追蹤題 JSON 格式，其中 flowType 必須從這 7 種支援引擎中任選一種（SAA 建議選 internet-to-public / private-to-s3 / private-to-internet / three-tier-sg / enterprise-tgw；MLA 建議選 sagemaker-private / bedrock-private / private-to-s3）：
- internet-to-public 的 config 鍵：pubRouteTarget ("local-only"|"igw"), sgInbound443 (bool), naclInbound443 (bool), naclOutboundEphemeral (bool)
- private-to-s3 的 config 鍵：privRouteTarget ("local-only"|"nat-gw"|"s3-interface-ep"|"s3-gateway-ep"), sgOutbound443 (bool)
- private-to-internet 的 config 鍵：pubHasNatGw (bool), pubRouteTarget ("igw"), privRouteTarget ("local-only"|"igw"|"nat-gw"), sgOutbound443 (bool)
- three-tier-sg 的 config 鍵：albSource ("0.0.0.0/0"|"app-sg"), appSource ("0.0.0.0/0"|"alb-sg"|"rds-sg"), rdsSource ("0.0.0.0/0"|"alb-sg"|"app-sg")
- enterprise-tgw 的 config 鍵：vpcInterconnect ("peering"|"tgw"|"igw"), dxEncryption ("none"|"vpn-or-macsec")
- sagemaker-private 的 config 鍵：s3GatewayEp (bool), ecrInterfaceEp (bool), networkIsolation (bool)
- bedrock-private 的 config 鍵：bedrockInterfaceEp (bool), kmsInterfaceEp (bool), sgOutbound443 (bool)

JSON 結構：
{
  "title": "故障情境標題（不含編號）",
  "goal": "企業真實網路故障症狀與合規目標",
  "flowType": "上述 7 種之一",
  "initialConfig": { "至少弄壞 1-2 個參數，讓初始狀態必定 FAIL" },
  "explanation": "修復後的架構原理詳解"
}`;
    }

    if (subTab === "arch") {
      return `${commonRules}
請嚴格遵循以下架構設計題 JSON 格式（3~4 層，每層 3 個中性選項、絕無答案提示）：
{
  "title": "架構設計標題（不含編號）",
  "requirements": ["業務需求 1", "業務需求 2", "業務需求 3", "業務需求 4"],
  "layers": [
    {
      "name": "1. 層級名稱",
      "options": ["選項 A", "選項 B", "選項 C"],
      "answer": 0,
      "why": "為何該選項最符合 Well-Architected 最佳實踐"
    }
  ]
}
請讓不同層的 answer 索引（0、1、2）均勻分散，不要全部都是 0。`;
    }

    return `${commonRules}
請嚴格遵循以下 AWS CLI 實戰題 JSON 格式：
{
  "title": "CLI 任務標題（不含編號）",
  "desc": "明確的企業維運任務描述（包含具體資源名稱、Region 或參數要求）",
  "solution": "完整正確的 aws ... 指令",
  "mustInclude": ["判斷正確必含的 4-6 個小寫關鍵片段"],
  "tokenPool": ["將 solution 拆成積木詞組，並混入 2-3 個真實易混淆干擾項"],
  "hint": "語法結構與常見陷阱提示",
  "mockOutput": "執行成功後的逼真 JSON 或終端機輸出"
}`;
  }

  function extractJsonBlock(rawText) {
    const text = String(rawText || "").trim();
    if (!text) throw new Error("請先貼上 AI 生成的 JSON 內容！");
    const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : text;
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
      throw new Error("找不到合法的 JSON 物件（請確認內容包含 { ... }）。");
    }
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
  }

  function parseAndNormalizeAiLab(subTab, track, rawText, sourceTag) {
    const obj = extractJsonBlock(rawText);
    const baseId = `roll-${subTab}-ai-${Date.now()}-${randHex(4)}`;
    const src = sourceTag || "ai-bridge";

    if (subTab === "iam") {
      if (!obj.title || !obj.scenario || !obj.starterPolicy || !obj.solutionPolicy || !Array.isArray(obj.tests) || obj.tests.length === 0) {
        throw new Error("IAM 題目缺少必要欄位（title / scenario / starterPolicy / solutionPolicy / tests）。");
      }
      const starterStr = typeof obj.starterPolicy === "string" ? obj.starterPolicy : JSON.stringify(obj.starterPolicy, null, 2);
      const solStr = typeof obj.solutionPolicy === "string" ? obj.solutionPolicy : JSON.stringify(obj.solutionPolicy, null, 2);
      JSON.parse(starterStr);
      JSON.parse(solStr);
      return {
        id: baseId,
        track,
        isRolled: true,
        source: src,
        title: String(obj.title),
        difficulty: obj.difficulty || "中級",
        scenario: String(obj.scenario),
        actionChips: Array.isArray(obj.actionChips) && obj.actionChips.length ? obj.actionChips.map(String) : ["s3:GetObject", "s3:PutObject", "s3:DeleteObject", "s3:*"],
        resourceChips: Array.isArray(obj.resourceChips) && obj.resourceChips.length ? obj.resourceChips.map(String) : ["*"],
        starterPolicy: starterStr,
        solutionPolicy: solStr,
        hint: String(obj.hint || "檢查 Effect（Allow / Deny）、Action 權限範圍、Resource ARN 與 Condition 條件。"),
        tests: obj.tests.map(t => ({
          desc: String(t.desc || "權限測試"),
          action: String(t.action || "s3:GetObject"),
          resource: String(t.resource || "*"),
          context: t.context && typeof t.context === "object" ? t.context : {},
          expected: String(t.expected).toLowerCase() === "allow" ? "Allow" : "Deny"
        }))
      };
    }

    if (subTab === "vpc") {
      const validFlows = ["internet-to-public", "private-to-s3", "private-to-internet", "three-tier-sg", "enterprise-tgw", "sagemaker-private", "bedrock-private"];
      if (!validFlows.includes(obj.flowType)) {
        throw new Error(`VPC flowType 無效（須為 ${validFlows.join(" / ")} 之一）。`);
      }
      if (!obj.title || !obj.goal || !obj.initialConfig || typeof obj.initialConfig !== "object") {
        throw new Error("VPC 題目缺少必要欄位（title / goal / initialConfig）。");
      }
      return {
        id: baseId,
        track,
        isRolled: true,
        source: src,
        title: String(obj.title),
        goal: String(obj.goal),
        flowType: obj.flowType,
        initialConfig: Object.assign({}, obj.initialConfig),
        explanation: String(obj.explanation || "請依照 AWS VPC 路由、防火牆與私有端點最佳實踐檢視各節點狀態。")
      };
    }

    if (subTab === "arch") {
      if (!obj.title || !Array.isArray(obj.requirements) || !Array.isArray(obj.layers) || obj.layers.length === 0) {
        throw new Error("架構題目缺少必要欄位（title / requirements / layers）。");
      }
      const normLayers = obj.layers.map((l, idx) => {
        if (!Array.isArray(l.options) || l.options.length < 2) {
          throw new Error(`第 ${idx + 1} 層缺少至少 2 個選項。`);
        }
        const ans = Number(l.answer);
        if (!Number.isInteger(ans) || ans < 0 || ans >= l.options.length) {
          throw new Error(`第 ${idx + 1} 層的 answer 索引超出範圍。`);
        }
        return {
          name: String(l.name || `第 ${idx + 1} 層`),
          options: l.options.map(String),
          answer: ans,
          why: String(l.why || "最符合 AWS Well-Architected 原則。")
        };
      });
      return {
        id: baseId,
        track,
        isRolled: true,
        source: src,
        title: String(obj.title),
        requirements: obj.requirements.map(String),
        layers: normLayers
      };
    }

    // cli
    if (!obj.title || !obj.desc || !obj.solution || !Array.isArray(obj.mustInclude) || obj.mustInclude.length === 0) {
      throw new Error("CLI 題目缺少必要欄位（title / desc / solution / mustInclude）。");
    }
    const pool = Array.isArray(obj.tokenPool) && obj.tokenPool.length
      ? obj.tokenPool.map(String)
      : String(obj.solution).trim().split(/\s+/);
    return {
      id: baseId,
      track,
      isRolled: true,
      source: src,
      title: String(obj.title),
      desc: String(obj.desc),
      solution: String(obj.solution),
      mustInclude: obj.mustInclude.map(String),
      tokenPool: pool,
      hint: String(obj.hint || "確認 aws <service> <action> 與必要旗標名稱。"),
      mockOutput: String(obj.mockOutput || "✔ 指令執行成功！")
    };
  }

  /* =========================================================
     DIRECT GEMINI API GENERATOR (Optional Free-Tier User API Key)
     ========================================================= */
  async function generateWithGemini(subTab, track, difficulty) {
    const cfg = loadAiConfig();
    if (!cfg.apiKey) {
      throw new Error("尚未設定免費 Gemini API Key。請先點開下方「⚙️ 設定免費 Gemini API Key」填入，或直接使用免費的「🎲 本地無限 Roll」／「🤖 複製指令連我出題」！");
    }
    const prompt = buildAiPrompt(subTab, track, difficulty);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.9
        }
      })
    });
    if (!resp.ok) {
      let detail = `HTTP ${resp.status}`;
      try {
        const errObj = await resp.json();
        if (errObj && errObj.error && errObj.error.message) detail = errObj.error.message;
      } catch (e) {}
      throw new Error(`Gemini API 呼叫失敗：${detail}`);
    }
    const data = await resp.json();
    const text =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts.map(p => p.text || "").join("\n");
    if (!text) throw new Error("Gemini API 未回傳有效內容，請再試一次。");
    return parseAndNormalizeAiLab(subTab, track, text, "gemini-api");
  }

  return {
    rollLocal,
    buildAiPrompt,
    parseAndNormalizeAiLab,
    generateWithGemini,
    loadAiConfig,
    saveAiConfig,
    clearAiConfig
  };
})();
