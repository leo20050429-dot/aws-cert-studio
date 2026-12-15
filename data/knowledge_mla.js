window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.KNOWLEDGE_MLA = {
  certCode: "MLA-C02",
  certName: "AWS Certified Machine Learning Engineer – Associate",
  passingScore: 720,
  examMinutes: 130,
  questionCountOfficial: 65,
  domains: [
    { id: "mla-d1", code: "Domain 1", name: "ML 與 AI 資料準備 (Data Preparation for ML and AI)", weight: 28 },
    { id: "mla-d2", code: "Domain 2", name: "ML 模型與基礎模型開發 (ML Model & FM Development)", weight: 24 },
    { id: "mla-d3", code: "Domain 3", name: "ML 與 AI 工作流部署與編排 (Deployment & Orchestration)", weight: 24 },
    { id: "mla-d4", code: "Domain 4", name: "維運、監控與安全 (Operating, Monitoring & Securing)", weight: 24 }
  ],
  topics: [
    {
      id: "mla-t1",
      domainId: "mla-d1",
      title: "ML 資料管線、儲存格式與特徵工程（Glue / EMR / Data Wrangler / Feature Store）",
      services: ["AWS Glue", "Amazon EMR", "SageMaker Data Wrangler", "SageMaker Feature Store", "SageMaker Ground Truth"],
      core: "Domain 1 佔比最高（28%）！重點在於依資料量與團隊技能選擇對的 ETL 工具、將 CSV/JSON 轉為高效格式（Parquet / RecordIO-Protobuf），以及用 Feature Store 消除訓練與推論間的特徵偏移（Training-Serving Skew）。",
      specs: [
        "SageMaker Data Wrangler：視覺化低程式碼介面，快速做缺失值填補、One-Hot Encoding、離群值處理與資料品質報告（適合探索與中小型資料）。",
        "AWS Glue（無伺服器 Spark）vs. Amazon EMR（自管/高度客製化 Spark 叢集）：大量 PB 級轉換且想低維運選 Glue；需特定 Spark 參數調校或 Spot 長時間重度運算選 EMR。",
        "SageMaker Feature Store：提供 Offline Store（存 S3，供批次訓練與時間點查詢 Time-Travel）與 Online Store（低延遲，供即時推論查特徵）。",
        "SageMaker Ground Truth：資料標註服務，支援主動學習（Active Learning）自動標註高信心樣本以省下人工標註費。"
      ],
      traps: [
        "看到『訓練與線上即時推論的特徵計算邏輯不一致（Training-Serving Skew）』→ 必選 SageMaker Feature Store（同時啟用 Online + Offline Store）。",
        "看到『加速 SageMaker 大型資料集訓練、避免下載整個 S3 到本機磁碟造成等待與磁碟爆滿』→ 使用 Fast File Mode 或 Pipe Mode（將資料直接串流進訓練容器）。",
        "將原始文字/JSON 轉成 Apache Parquet（欄式壓縮）或 RecordIO-Protobuf，可顯著減少 S3 儲存費與 I/O 時間。"
      ],
      takeaway: "低程式碼前處理＝Data Wrangler；無伺服器大量 ETL＝Glue；統一線上/離線特徵＝Feature Store；省標註費＝Ground Truth 主動學習。"
    },
    {
      id: "mla-t2",
      domainId: "mla-d1",
      title: "資料品質、缺失值、類別不平衡與資料洩漏防護",
      services: ["SageMaker Clarify", "AWS Glue Data Quality", "SMOTE", "Stratified Split"],
      core: "模型好壞高度取決於資料前處理。MLA-C02 常考實務情境：類別嚴重不平衡（如詐欺偵測 0.5% 正樣本）、資料洩漏（Data Leakage）與訓練前偏差檢測。",
      specs: [
        "防止 Data Leakage：標準化（StandardScaler / MinMaxScaler）、填補缺失值（Mean/Median）與 SMOTE 過採樣，一律「只能在 Train Set 上 fit」，再 transform 到 Validation/Test Set！",
        "處理類別不平衡（Imbalanced Data）：使用分層抽樣（Stratified K-Fold）、調整 Class Weights（如 XGBoost 的 `scale_pos_weight`）、SMOTE 合成少數類，且評估指標改用 PR-AUC / F1 / Recall（不要只看 Accuracy！）。",
        "SageMaker Clarify（Pre-training Bias）：在訓練前即可計算類別不平衡指標（CI）與標籤分佈差異（DPL），避免模型學到偏見。"
      ],
      traps: [
        "題目說『在切分訓練集和測試集之前先做全體正規化或 SMOTE，結果測試分數超高但上線慘跌』→ 這是典型 Data Leakage，正解是先切分再只對訓練集 fit。",
        "詐欺偵測正樣本佔 0.1%，模型全部猜負樣本 Accuracy 就有 99.9% → Accuracy 完全失效，應看 PR-AUC 或 Recall/F1。"
      ],
      takeaway: "先 Split 再 fit（防洩漏）；極端不平衡看 PR-AUC / F1（不看 Accuracy）；訓練前偏見檢查＝SageMaker Clarify。"
    },
    {
      id: "mla-t3",
      domainId: "mla-d2",
      title: "深度學習分散式訓練、超參數調優與除錯（SageMaker Training）",
      services: ["SageMaker Distributed Training", "SageMaker HPO", "SageMaker Debugger", "Managed Spot Training"],
      core: "深度學習模型龐大或資料量極大時，必須懂得區分 Data Parallelism 與 Model Parallelism，並善用 SageMaker Debugger 抓梯度消失/爆炸與過擬合。",
      specs: [
        "Data Parallelism（資料並行）：模型放得進單顆 GPU，但訓練資料太大 → 每顆 GPU 複製一份完整模型，切分不同 mini-batch 資料平行訓練並同步梯度。",
        "Model Parallelism（模型並行）：大型深度學習模型（如百億參數 LLM）單顆 GPU 顯存塞不下 → 將模型不同層（Pipeline）或張量（Tensor）切分到多顆 GPU。",
        "SageMaker Hyperparameter Tuning (HPO)：支援 Bayesian Optimization（貝氏最佳化，根據歷史結果智慧搜尋，最省資源）、Random Search（易平行化）與 Hyperband（自動提前終止表現差的訓練，極適合深度學習省 GPU 費！）。",
        "防過擬合（Overfitting，訓練誤差極低但驗證誤差上升）：L1/L2 Regularization（Weight Decay）、Dropout、Early Stopping、Data Augmentation、減少模型複雜度。"
      ],
      traps: [
        "看到『模型參數量太大導致單張 GPU 發生 CUDA Out of Memory (OOM)』→ 選 Model Parallelism（或降低 Batch Size / 開啟 Gradient Checkpointing / 混合精度 FP16/BF16）。",
        "看到『深度學習訓練成本高，希望自動提早砍掉表現不佳的超參數組合』→ HPO + Hyperband 策略，並搭配 Managed Spot Training（搭配 S3 Checkpoint 最多省 70–90%）。",
        "看到『訓練過程出現梯度消失（Vanishing Gradients）或損失值變 NaN，希望自動偵測並停止訓練』→ SageMaker Debugger（內建 Rules）。"
      ],
      takeaway: "資料太大＝Data Parallelism；模型塞不下 GPU＝Model Parallelism；早停省調參費＝Hyperband；抓梯度異常＝SageMaker Debugger。"
    },
    {
      id: "mla-t4",
      domainId: "mla-d2",
      title: "基礎模型（FM / LLM）客製化策略與 Amazon Bedrock",
      services: ["Amazon Bedrock", "Bedrock Knowledge Bases", "Bedrock Guardrails", "SageMaker JumpStart", "LoRA / PEFT"],
      core: "MLA-C02 核心新增重點！必須能依『資料時效性、領域知識深度、成本與延遲』正確選擇 Prompt Engineering、RAG、Fine-Tuning（含 LoRA/PEFT）或 Continued Pretraining。",
      specs: [
        "客製化成本由低到高：Prompt Engineering（最快最省，零訓練）→ RAG（掛載外部向量資料庫如 OpenSearch Serverless / Aurora pgvector，適合即時更新的企業知識、減少幻覺、可追溯來源）→ Fine-Tuning / LoRA（調整輸出風格、格式、特定任務指令遵循，使用標註問答對）→ Continued Pretraining（大量無標註專業領域文本，如醫療/金融文獻）。",
        "Amazon Bedrock（全託管 Serverless FM API）vs. SageMaker JumpStart（部署開源模型如 Llama/Mistral 到專屬 GPU 端點，完全掌控底層實例與私有權重）。",
        "Bedrock Guardrails：過濾仇恨/有害內容、遮罩 PII、阻擋 Prompt Injection，並透過 Contextual Grounding 檢查減緩 RAG 幻覺。"
      ],
      traps: [
        "題目要求『讓 LLM 回答每天更新的公司內部規章，且要附上引用來源、成本最低』→ 必選 RAG（Bedrock Knowledge Bases），不要選 Fine-Tuning！",
        "題目要求『模型要固定以特定 JSON 格式與品牌語氣回覆，不涉及頻繁變動事實』→ 先試 Few-shot Prompting，不足再做 Fine-Tuning（PEFT/LoRA）。",
        "看到『零基礎設施管理直接呼叫 Claude / Nova / Titan 模型』→ Amazon Bedrock；看到『需要修改模型底層架構或自管開源權重容器』→ SageMaker JumpStart。"
      ],
      takeaway: "即時企業知識＝RAG；改語氣/任務格式＝Fine-Tuning (LoRA)；防幻覺與個資外洩＝Bedrock Guardrails；免管 GPU＝Bedrock。"
    },
    {
      id: "mla-t5",
      domainId: "mla-d3",
      title: "SageMaker 推論部署選項與 AI 加速晶片選型",
      services: ["Real-Time Inference", "Serverless Inference", "Async Inference", "Batch Transform", "Inferentia / Trainium"],
      core: "依照流量型態、Payload 大小、延遲要求與 GPU 需求，在 4 種推論端點與多模型端點（MME / Multi-Container）中做出最省錢且符合 SLA 的選擇。",
      specs: [
        "Real-Time Inference：持續高流量、毫秒級低延遲，Payload <= 25 MB，一般同步處理時間 <= 60 秒（Response Streaming 最長可達 8 分鐘）。",
        "Serverless Inference：間歇性、難以預測且常有閒置期（零流量時不收費），可接受冷啟動（Cold Start），不支援 GPU。",
        "Asynchronous Inference（非同步推論）：大型 Payload（最高 1 GB，如影片/高解析醫療影像/大文件）、單次推論長達 1 小時，可自動縮至 0 台實例省錢！",
        "Batch Transform：離線批次預測大量資料（存於 S3），不需常駐端點，跑完自動關機。",
        "Multi-Model Endpoints (MME)：數百到數千個相似框架的小模型共享同一組端點容器記憶體，大幅降低部署成本。",
        "AWS 自研晶片：AWS Trainium (Trn1/Trn2) 專攻深度學習訓練降本；AWS Inferentia (Inf2) 專攻深度學習/LLM 推論降本與高吞吐（搭配 AWS Neuron SDK）。"
      ],
      traps: [
        "看到『半夜完全沒流量，白天偶爾幾次請求，可接受幾秒冷啟動，不需 GPU』→ Serverless Inference。",
        "看到『使用者上傳 500MB 影像檔，推論需時 5 分鐘，無流量時自動縮到 0』→ Asynchronous Inference。",
        "看到『每晚 2 點對 S3 裡 1,000 萬筆客戶資料跑流失預測』→ Batch Transform。",
        "看到『要部署 500 個分店各自的預測模型且成本最低』→ Multi-Model Endpoint (MME)。"
      ],
      takeaway: "即時低延遲＝Real-time；偶爾呼叫免 GPU＝Serverless；大檔長耗時＝Async；離線大批次＝Batch Transform；多模型共容器＝MME。"
    },
    {
      id: "mla-t6",
      domainId: "mla-d3",
      title: "MLOps、自動化管線與安全部署策略（SageMaker Pipelines & Registry）",
      services: ["SageMaker Pipelines", "Model Registry", "Inference Recommender", "Shadow Testing", "Blue/Green"],
      core: "MLOps 讓『資料處理 → 訓練 → 評估 → 註冊 → 審核 → 部署』全面自動化與可重現，並確保新模型上線不會衝擊線上使用者。",
      specs: [
        "SageMaker Pipelines：CI/CD 工作流引擎，內建 ConditionStep（例如只有驗證集 F1 > 0.85 才註冊模型）。",
        "SageMaker Model Registry：集中管理模型版本（Model Package Group）、記錄評估指標、管理審核狀態（Pending / Approved / Rejected），核准後透過 EventBridge 自動觸發部署。",
        "部署驗證策略：Production Variants（A/B 測試，實際把部分比例流量導給新模型）、Shadow Testing（影子測試，複製線上流量給新模型比較延遲與輸出，但不把新模型結果回傳給使用者，零風險！）、Blue/Green Deployment（Linear/Canary 漸進切換＋CloudWatch Alarm 自動回滾）。",
        "SageMaker Inference Recommender：自動對模型做壓力測試，找出性價比最佳的實例類型（如 ml.g5 vs ml.inf2）與容器參數。"
      ],
      traps: [
        "看到『想用真實線上流量測試新模型效能，但絕不能影響實際使用者的回應結果』→ 必選 Shadow Testing（不要選 A/B Testing）。",
        "看到『模型達標後需經法務/主管人工核准才能自動部署到 Production』→ SageMaker Model Registry（審核狀態變更觸發 EventBridge + CodePipeline/Step Functions）。"
      ],
      takeaway: "自動化訓練流程＝Pipelines；版本與人工核准＝Model Registry；零風險實測＝Shadow Testing；挑最佳推論機型＝Inference Recommender。"
    },
    {
      id: "mla-t7",
      domainId: "mla-d4",
      title: "模型監控、資料漂移與可解釋性（Model Monitor & Clarify）",
      services: ["SageMaker Model Monitor", "SageMaker Clarify", "CloudWatch", "EventBridge"],
      core: "模型上線後會因真實世界分佈改變而退化（Model Decay），Domain 4 核心就是建立自動化監控與再訓練（Retraining）閉環。",
      specs: [
        "Data Drift（資料漂移 / Data Quality Monitor）：線上輸入特徵統計分佈偏離訓練基準線（Baseline），不需要 Ground Truth 標籤就能偵測！",
        "Concept Drift（概念漂移 / Model Quality Monitor）：輸入與真實目標之間的關係改變（如消費者行為突變），需要將線上預測結果與後續收集到的 Ground Truth 標籤比對才能偵測。",
        "SageMaker Clarify（Bias Drift & Feature Attribution Drift）：監控線上預測是否出現群體偏見，以及各特徵重要性（SHAP 值）是否發生偏移。",
        "自動再訓練閉環：Model Monitor 偵測漂移 → 發出 CloudWatch Alarm → 觸發 EventBridge Rule → 啟動 SageMaker Pipeline 重新訓練。"
      ],
      traps: [
        "題目強調『無法立即取得真實標籤（Ground Truth），但希望第一時間偵測輸入特徵異常』→ 使用 Model Monitor 的 Data Quality Monitoring（Data Capture + Baseline）。",
        "看到『金融授信模型須向監管單位解釋每筆核貸/拒貸中各特徵的貢獻度』→ SageMaker Clarify（SHAP Values）。"
      ],
      takeaway: "無標籤抓輸入異常＝Data Quality Monitor；有標籤抓準度衰退＝Model Quality Monitor；解釋特徵權重/抓偏見＝Clarify (SHAP)。"
    },
    {
      id: "mla-t8",
      domainId: "mla-d4",
      title: "ML 環境安全、網路隔離與合規最佳實踐",
      services: ["VPC Mode", "Network Isolation", "KMS", "IAM Least Privilege", "CloudTrail"],
      core: "在金融與醫療情境下，訓練與推論資料絕不可流出公網，也不可讓容器連到外部未授權網路。",
      specs: [
        "Network Isolation（`EnableNetworkIsolation=True`）：徹底禁止訓練/推論容器進行任何對外網路連線（連內部呼叫都不行），防止模型演算法或資料外洩。",
        "VPC Mode + VPC Endpoints：將 SageMaker Studio / Training / Endpoint 放進 Private Subnet，並配置 S3 Gateway Endpoint 與 SageMaker/ECR/STS/CloudWatch Interface Endpoints。",
        "Inter-container Traffic Encryption（`EncryptInterContainerTraffic=True`）：分散式訓練時加密節點之間交換的梯度與資料（注意：會略微增加訓練延遲）。",
        "靜態加密：透過 KMS CMK 加密訓練實例 EBS Volume（`VolumeKmsKeyId`）與輸出到 S3 的模型產物（`OutputKmsKeyId`）。"
      ],
      traps: [
        "啟用 Network Isolation 後，容器無法在執行期間透過 `pip install` 下載套件或呼叫其他 AWS API → 所有依賴必須預先打包進私有 ECR Docker Image。",
        "看到『多節點分散式深度學習訓練，法規要求節點間梯度傳輸必須加密』→ 啟用 `EncryptInterContainerTraffic`。"
      ],
      takeaway: "防資料外洩斷網＝Network Isolation；多節點訓練加密＝Inter-container Encryption；私網拉資料與映像＝S3/ECR VPC Endpoints。"
    },
    {
      id: "mla-t9",
      domainId: "mla-d1",
      title: "[Task 1.1] ML 資料收集、串流匯入與高效儲存格式選型",
      services: ["Kinesis Data Streams", "Amazon Data Firehose", "Amazon S3", "AWS DMS", "Glue Data Catalog", "Apache Parquet"],
      core: "官方 Task 1.1 聚焦在「資料還沒進 SageMaker 之前，如何從關聯資料庫、地端機房、即時點擊流安全匯入 S3 資料湖並轉為高效訓練格式」。",
      specs: [
        "即時串流匯入：免管理直接把串流資料轉成 Parquet 存入 S3 用 Amazon Data Firehose；需即時事件特徵計算或 Kafka 生態用 Kinesis Data Streams / Amazon MSK。",
        "資料庫與地端資料匯入：從關聯式 DB 持續擷取資料至 S3 用 AWS DMS（CDC）；地端 NAS/檔案大量同步上 S3/EFS/FSx 用 AWS DataSync。",
        "ML 儲存格式選型：表格型資料首選 Apache Parquet（欄式壓縮，讀取特定欄位極快且大幅減少 S3 與 Athena/Glue 成本）；SageMaker 內建演算法高速串流訓練首選 RecordIO-Protobuf；LLM 微調資料集常用 JSONL（每行一筆問答對）。",
        "AWS Lake Formation：統一管理資料湖的細粒度（資料表／欄位／列層級）存取權限，避免多組 ML 團隊互相看到未授權敏感欄位。"
      ],
      traps: [
        "看到『從 S3 讀取數百 GB CSV 訓練表格式模型，I/O 慢且儲存費高』→ 先用 AWS Glue 轉成 Apache Parquet 格式並壓縮（Snappy）。",
        "看到『多組資料科學家共用同一個 S3 資料湖，要求限制 A 團隊看不到客戶姓名與身分證欄位』→ AWS Lake Formation（欄位級權限控管）。"
      ],
      takeaway: "串流免管轉存 S3＝Data Firehose；表格式訓練最佳檔＝Parquet；LLM 微調檔＝JSONL；資料湖欄位級權限＝Lake Formation。"
    },
    {
      id: "mla-t10",
      domainId: "mla-d2",
      title: "[Task 2.1] 建模方法選型：託管 AI 服務 vs. 內建演算法 vs. 自訓深度學習 vs. FM",
      services: ["Rekognition", "Textract", "Comprehend", "Transcribe", "Personalize", "SageMaker Built-in", "Autopilot"],
      core: "官方 Task 2.1 強調「能用開箱即用的 AWS 託管 AI 服務就絕不重造輪子」，且要清楚傳統 ML 演算法（如 XGBoost / DeepAR）與深度學習／基礎模型的適用邊界。",
      specs: [
        "AWS 託管 AI 服務（零訓練、最短開發時間、最低維運）：Amazon Textract（擷取掃描 PDF/發票表格文字）、Rekognition（影像物件/人臉/內容審核）、Comprehend（NLP 情緒/實體/PII 偵測）、Transcribe（語音轉文字）、Translate（翻譯）、Polly（文字轉語音）、Personalize（電商即時個人化推薦）。",
        "SageMaker 內建高頻演算法：XGBoost（表格型分類/回歸王者）、DeepAR（大量相關時間序列需求預測）、Random Cut Forest (RCF，非監督式異常偵測）、K-Means（分群）、BlazingText（高速文字分類/Word2Vec）。",
        "SageMaker Autopilot（AutoML）：給定表格資料自動嘗試多種演算法、特徵工程與超參數，並產出可解釋的 Notebook 供工程師客製修改。"
      ],
      traps: [
        "看到『開發時間只有 1 週，需從掃描發票 PDF 中自動抽出金額與表格欄位，團隊無 ML 經驗』→ 直接用 Amazon Textract（不要自建深度學習 OCR 模型！）。",
        "看到『偵測電商數千個商品的季節性銷量預測（時間序列）』→ SageMaker DeepAR。",
        "看到『偵測 IoT 感測器數值突然飆高的無標註異常點』→ Random Cut Forest (RCF)。"
      ],
      takeaway: "掃描表單＝Textract；影像＝Rekognition；情緒/個資文字＝Comprehend；語音轉字＝Transcribe；表格王者＝XGBoost；時序＝DeepAR；無標註異常＝RCF。"
    },
    {
      id: "mla-t11",
      domainId: "mla-d2",
      title: "[Task 2.3] 傳統 ML 與生成式 AI / LLM 完整模型評估體系",
      services: ["Confusion Matrix", "PR-AUC / ROC-AUC", "ROUGE / BLEU", "BERTScore", "Bedrock Model Evaluation"],
      core: "MLA-C02 新考綱 Task 2.3 除了傳統混淆矩陣與回歸誤差，還重點納入「如何客觀量化評估 LLM / RAG 生成品質（幻覺、摘要、翻譯與 Grounding）」。",
      specs: [
        "傳統分類指標：Precision（降低誤報 FP）、Recall（降低漏抓 FN）、F1-Score、PR-AUC（極端不平衡首選）、ROC-AUC（相對平衡分類）；回歸指標：RMSE（重罰大離群誤差）、MAE（對離群值穩健）、R²（解釋變異比例）。",
        "生成式 AI / NLP 自動化指標：ROUGE（評估文章『摘要』重疊度，重視 Recall）、BLEU（評估『機器翻譯』精準度，重視 Precision）、BERTScore（用嵌入向量比較『語意相似度』，比純字面比對更準）、Perplexity（困惑度，越低代表語言模型預測下個字越有信心）。",
        "Amazon Bedrock Model Evaluation：支援自動指標評估、LLM-as-a-Judge（用更強的評審模型依準確度、忠實度 Faithfulness、有害度自動打分）與人工評估工作流（Human Evaluation）評估 RAG 與 FM 回答品質。"
      ],
      traps: [
        "看到『評估新聞自動摘要模型品質』→ ROUGE；看到『評估多國語言機器翻譯品質』→ BLEU；看到『兩句話用字不同但意思相同要測語意相似度』→ BERTScore。",
        "看到『系統化比較三個基礎模型在企業 RAG 任務上的忠實度（Faithfulness）與無幻覺表現』→ Amazon Bedrock Model Evaluation（LLM-as-a-Judge / Contextual Grounding）。"
      ],
      takeaway: "摘要＝ROUGE；翻譯＝BLEU；語意相似＝BERTScore；RAG 防幻覺全面評測＝Bedrock Model Evaluation (LLM-as-a-Judge)。"
    },
    {
      id: "mla-t12",
      domainId: "mla-d3",
      title: "[Task 3.2 & 4.2] ML 基礎設施即程式碼（IaC）、推論自動擴展與模型壓縮降本",
      services: ["CloudFormation / CDK", "Endpoint Auto Scaling", "Inference Components", "Quantization", "FSx for Lustre"],
      core: "將 ML 系統產品化需要透過 IaC 自動佈建可重現的環境，並運用推論自動擴展、動態 GPU 資源切分與模型壓縮技術（量化／剪枝／蒸餾）大幅壓低延遲與雲端帳單。",
      specs: [
        "IaC 佈建（AWS CloudFormation / AWS CDK / SageMaker Projects）：用程式碼版本控管 VPC、IAM Role、S3、SageMaker Pipelines 與 Endpoint，確保 Dev / Staging / Prod 環境一致且可稽核。",
        "Endpoint Auto Scaling：針對 `SageMakerVariantInvocationsPerInstance`（每台實例每秒請求數）設定 Target Tracking 擴展策略，並搭配合理 Scale-in / Scale-out Cooldown 避免震盪。",
        "SageMaker Inference Components：在同一台昂貴的 GPU 實例（如 ml.g5.12xlarge）上精細切分不同比例的 GPU/記憶體同時承載多個基礎模型（LLM）並各自獨立擴展，大幅提升 GPU 利用率！",
        "模型壓縮降本三招：Quantization（量化，如 FP32/FP16 → INT8/FP8，大幅減小模型顯存並加速推論）、Pruning（剪枝，移除接近 0 的冗餘權重）、Knowledge Distillation（知識蒸餾，用大模型教出小而快的學生模型）。",
        "高速訓練儲存：數百萬張小圖或極高速 GPU 訓練避免 S3 瓶頸時，將 S3 掛載至 Amazon FSx for Lustre 提供亞毫秒 POSIX 高吞吐讀取。"
      ],
      traps: [
        "看到『單台多卡 GPU 實例想同時部署 4 個不同框架的 LLM 且各自獨立按流量擴展 GPU 資源』→ SageMaker Inference Components（超越傳統單一框架限制的 MME！）。",
        "看到『大型 LLM 推論延遲太高、顯存占用過大，允許極微幅準度下降換取 2 倍速度與更小 GPU 機型』→ Quantization（量化，如 FP16→INT8）或 Knowledge Distillation（蒸餾）。"
      ],
      takeaway: "環境可重現＝CloudFormation/CDK；多 LLM 共卡獨立伸縮＝Inference Components；壓低模型顯存提速＝Quantization/Distillation；極速讀訓練集＝FSx for Lustre。"
    }
  ],
  comparisons: [
    {
      id: "mla-c1",
      title: "SageMaker 四大推論部署方式完整對照",
      headers: ["部署方式", "Payload 上限", "處理時間上限", "支援 GPU", "縮容至 0", "最適用考題場景"],
      rows: [
        ["Real-Time Inference", "25 MB", "60 秒", "支援", "否（至少 1 台）", "穩定低延遲 API、即時推薦、線上聊天/LLM"],
        ["Serverless Inference", "4 MB", "60 秒", "不支援", "是（自動縮 0）", "間歇突發流量、可接受冷啟動、輕量 CPU 模型"],
        ["Asynchronous Inference", "1 GB", "1 小時", "支援", "是（自動縮 0）", "大型檔案（影像/音訊/長文件）、長耗時推論、間歇流量"],
        ["Batch Transform", "無單筆限制（整批 S3）", "數天", "支援", "跑完即停機", "離線整批預測（如每日凌晨算隔天推薦名單）"]
      ]
    },
    {
      id: "mla-c2",
      title: "基礎模型（FM / LLM）四種客製化方法對照",
      headers: ["方法", "成本與耗時", "是否改動模型權重", "適用情境", "對應 AWS 工具"],
      rows: [
        ["Prompt Engineering", "最低 / 數分鐘", "否", "零樣本/少樣本引導、調整回覆邏輯", "Amazon Bedrock Playground"],
        ["RAG（檢索增強生成）", "低~中 / 數小時", "否", "需引用最新企業私有文件、降低幻覺、需來源引用", "Bedrock Knowledge Bases + OpenSearch Serverless"],
        ["Fine-Tuning (含 LoRA/PEFT)", "中~高 / 數小時~天", "是（部分或全部）", "固定輸出風格/格式、特定分類或指令遵循（有標註資料）", "Bedrock Custom Models / SageMaker JumpStart"],
        ["Continued Pretraining", "最高 / 數天~週", "是（大量權重）", "讓模型學會大量無標註專業領域術語（醫療/法律/生技）", "Bedrock Continued Pretraining / SageMaker HyperPod"]
      ]
    },
    {
      id: "mla-c3",
      title: "分類與回歸評估指標（Exam 高頻）",
      headers: ["指標", "類型", "重點意義", "典型考題情境"],
      rows: [
        ["Precision（精確率）", "分類", "預測為正之中，真正是正的比例（壓低 False Positive）", "垃圾郵件過濾（寧可漏抓，不要把重要信丟垃圾桶）"],
        ["Recall（召回率）", "分類", "所有真正是正之中，成功抓出的比例（壓低 False Negative）", "癌症篩檢、嚴重詐欺偵測（絕不能漏抓病患或盜刷）"],
        ["F1-Score / PR-AUC", "分類", "Precision 與 Recall 的平衡；PR-AUC 專治極端不平衡", "正樣本僅佔 0.5% 的極端不平衡資料集"],
        ["ROC-AUC", "分類", "跨所有門檻值衡量整體區分正負樣本能力", "類別相對平衡時的二元分類模型比較"],
        ["RMSE vs. MAE", "回歸", "RMSE 對大型離群誤差懲罰更重；MAE 對離群值較穩健", "預測房價/營收：若大誤差代價極高選 RMSE，有雜訊離群點選 MAE"]
      ]
    },
    {
      id: "mla-c4",
      title: "AWS 深度學習與 AI 硬體實例選型",
      headers: ["實例家族", "核心用途", "代表特色"],
      rows: [
        ["P5 / P4d（NVIDIA H100 / A100）", "大規模深度學習與基礎模型訓練", "極致 GPU 算力與 EFA 高速網路，支援分散式訓練"],
        ["G5 / G6（NVIDIA A10G / L4）", "中小型深度學習微調與多模態/LLM 推論", "推論與輕量訓練性價比極佳"],
        ["Trn1 / Trn2（AWS Trainium）", "深度學習與 GenAI 模型訓練降本", "AWS 自研訓練晶片，比同級 GPU 最高省 50% 訓練成本"],
        ["Inf2（AWS Inferentia2）", "深度學習與 LLM 推論降本與高吞吐", "AWS 自研推論晶片，搭配 AWS Neuron SDK 大幅降低每次推論成本"]
      ]
    },
    {
      id: "mla-c5",
      title: "AWS 託管 AI 服務 vs. 內建演算法 vs. 基礎模型速查表（Task 2.1）",
      headers: ["需求場景", "最省時省力首選（別重造輪子！）", "何時改用 SageMaker 自訓 / FM"],
      rows: [
        ["掃描 PDF / 發票表格文字擷取", "Amazon Textract", "極特殊手寫古老字體需自訓客製 OCR"],
        ["影像物件偵測、人臉、不當內容審核", "Amazon Rekognition", "醫療 CT 腫瘤或工業瑕疵需自訓 PyTorch CV 模型"],
        ["文字情緒、關鍵字、PII 敏感個資偵測", "Amazon Comprehend", "需複雜推理、摘要與多輪對話時改用 Amazon Bedrock"],
        ["語音轉文字 / 文字轉語音 / 翻譯", "Transcribe / Polly / Translate", "特定罕見方言需自訂聲學模型"],
        ["表格型結構化預測（流失/違約/價格）", "SageMaker XGBoost / Autopilot", "千萬級複雜交互特徵可嘗試深度表格網路"],
        ["大量相關商品時間序列銷量預測", "SageMaker DeepAR", "極端複雜外部因子融合可自訓 Transformer 時序模型"]
      ]
    },
    {
      id: "mla-c6",
      title: "生成式 AI / LLM 評估指標完整對照（Task 2.3 新增重點）",
      headers: ["評估指標 / 工具", "主要用途", "核心特色與考場關鍵字"],
      rows: [
        ["ROUGE (ROUGE-1/2/L)", "文字摘要品質評估", "比對生成摘要與標準摘要的字詞/子序列重疊率（偏 Recall）"],
        ["BLEU", "機器翻譯品質評估", "比對翻譯句與參考譯文的 n-gram 精準度（偏 Precision）"],
        ["BERTScore", "語意相似度評估", "使用預訓練語言模型 Embedding 比較「語意」，即使換同義詞也能準確評分"],
        ["Perplexity（困惑度）", "語言模型流暢度與預測信心", "數值越低越好，衡量模型對真實測試文本的預測不確定性"],
        ["LLM-as-a-Judge / Bedrock Model Evaluation", "RAG 與複雜對話綜合評分", "自動評估忠實度（Faithfulness）、正確性、安全性與 Contextual Grounding"]
      ]
    }
  ],
  flashcards: [
    { id: "mla-f1", domainId: "mla-d1", q: "訓練環境與線上推論環境的特徵轉換邏輯出現落差（Training-Serving Skew），AWS 最佳解是什麼？", a: "Amazon SageMaker Feature Store。\n透過統一的特徵群組同時寫入 Offline Store（供訓練用）與 Online Store（供低延遲即時推論用），徹底消除落差。" },
    { id: "mla-f2", domainId: "mla-d1", q: "為什麼不能在切分 Train / Test 資料集之前就先做 StandardScaler 或 SMOTE？", a: "會造成 Data Leakage（資料洩漏）！\n測試集的統計資訊會外洩到訓練過程中，導致驗證分數虛高但上線表現大崩壞。正確順序是：先切分，再只用 Train Set 進行 fit。" },
    { id: "mla-f3", domainId: "mla-d1", q: "使用 SageMaker 訓練數 TB 的 S3 資料集時，如何避免花費數小時下載資料且撐爆本機磁碟？", a: "啟用 Fast File Mode（或 Pipe Mode）。\n直接將 S3 資料串流進訓練容器，訓練工作幾乎可以立即啟動且不需大量本地 EBS 空間。" },
    { id: "mla-f4", domainId: "mla-d2", q: "深度學習模型參數量過大導致單張 GPU 記憶體不足（CUDA OOM），該用 Data Parallelism 還是 Model Parallelism？", a: "Model Parallelism（模型並行）。\nData Parallelism 要求單顆 GPU 裝得下整個模型；Model Parallelism 才會把模型切分（Pipeline/Tensor）到多顆 GPU 上。" },
    { id: "mla-f5", domainId: "mla-d2", q: "企業想用 LLM 回答每日更新的內部知識庫並附上文件出處、同時成本最低，該選 RAG 還是 Fine-Tuning？", a: "RAG（檢索增強生成，例如 Amazon Bedrock Knowledge Bases）。\nRAG 不需要每天重新訓練模型，能即時反映最新資料、降低幻覺並提供來源引用。" },
    { id: "mla-f6", domainId: "mla-d2", q: "深度學習超參數調優（HPO）想節省大量 GPU 費用，應選哪種搜尋策略自動早停表現差的實驗？", a: "Hyperband 策略（搭配 SageMaker Managed Spot Training 與 Checkpointing 省更多）。" },
    { id: "mla-f7", domainId: "mla-d2", q: "信用卡盜刷樣本只佔全部交易的 0.2%，應該看 Accuracy 還是 PR-AUC / Recall？", a: "PR-AUC（或 Recall / F1-Score）。\n極端不平衡資料下，全猜正常交易的 Accuracy 就有 99.8%，完全沒有參考價值。" },
    { id: "mla-f8", domainId: "mla-d3", q: "使用者上傳 300MB 的高解析醫療影像進行推論，單次處理需 3 分鐘，半夜沒流量想縮到 0 台省錢，選哪種 SageMaker 端點？", a: "SageMaker Asynchronous Inference（非同步推論）。\n支援最大 1GB Payload、最長 1 小時處理時間、支援 GPU 且無流量時可自動縮容至 0。" },
    { id: "mla-f9", domainId: "mla-d3", q: "想用真實線上流量驗證新版本模型，但絕不能把新模型結果暴露給使用者，應採用哪種部署測試？", a: "Shadow Testing（影子測試）。\nSageMaker 會複製一份線上請求背景送到 Shadow Variant 比較延遲與輸出，使用者仍只收到原本 Production Variant 的結果。" },
    { id: "mla-f10", domainId: "mla-d3", q: "團隊想大幅降低大型深度學習模型的線上推論成本，除了 G5 GPU 外，AWS 哪個自研實例家族是首選？", a: "Inf2（AWS Inferentia2），搭配 AWS Neuron SDK 編譯模型，可提供極高吞吐與更低的單位推論成本。" },
    { id: "mla-f11", domainId: "mla-d4", q: "上線後無法馬上拿到真實標籤（Ground Truth），要怎麼提早發現模型可能已經退化？", a: "使用 SageMaker Model Monitor 的 Data Quality Monitoring（監測 Data Drift）。\n它比對即時輸入特徵與訓練集 Baseline 的統計分佈，不需要 Ground Truth 就能發警報。" },
    { id: "mla-f12", domainId: "mla-d4", q: "監管機關要求解釋 AI 核貸模型中「收入、負債比、信用年資」分別對決策貢獻了多少，該用什麼工具？", a: "Amazon SageMaker Clarify（計算 SHAP 特徵歸因值 Feature Attribution）。" },
    { id: "mla-f13", domainId: "mla-d4", q: "法規要求 SageMaker 訓練容器絕對不能連接網際網路或外部 API，應開啟哪個設定？有什麼副作用？", a: "開啟 Network Isolation（EnableNetworkIsolation = True）。\n副作用：容器執行期間無法上網 `pip install` 套件或呼叫 AWS API，所有套件需預先打包進私有 ECR 映像檔。" },
    { id: "mla-f14", domainId: "mla-d4", q: "多節點分散式深度學習訓練時，如何加密節點之間互相傳遞的梯度參數？", a: "在訓練工作組態中啟用 Inter-container Traffic Encryption（EncryptInterContainerTraffic = True）。" },
    { id: "mla-f15", domainId: "mla-d1", q: "表格式大型訓練資料存於 S3，應存成 CSV 還是 Apache Parquet？若要限制 A 團隊看不到 PII 欄位用哪個服務？", a: "存成 Apache Parquet（欄式壓縮，I/O 極快且大幅省儲存與查詢費）。\n資料湖欄位級（Column-level）權限控管使用 AWS Lake Formation。" },
    { id: "mla-f16", domainId: "mla-d2", q: "團隊沒有 ML 經驗且只有 1 週時間，要從掃描發票 PDF 自動擷取表格與金額，應該自己訓深度學習還是用哪個服務？", a: "直接使用全託管 AI 服務 Amazon Textract（絕不重造輪子！）。" },
    { id: "mla-f17", domainId: "mla-d2", q: "評估 LLM 生成品質時，ROUGE、BLEU 與 BERTScore 分別最適合用在什麼場景？", a: "• ROUGE：評估『文字摘要』重疊度。\n• BLEU：評估『機器翻譯』精準度。\n• BERTScore：透過 Embedding 評估『語意相似度』（換同義詞也能得分）。" },
    { id: "mla-f18", domainId: "mla-d3", q: "想在同一台多卡 GPU 實例上同時部署多個不同框架的 LLM，並為每個模型獨立分配 GPU 與自動擴展，應使用什麼功能？", a: "SageMaker Inference Components。\n比傳統 Multi-Model Endpoints 更適合大型基礎模型，支援細粒度 GPU 切分與各自獨立伸縮。" },
    { id: "mla-f19", domainId: "mla-d3", q: "大型語言模型線上推論顯存不足且延遲偏高，允許極微幅準度變化換取 2 倍推論速度與降本，三種主流模型壓縮技術是什麼？", a: "• Quantization（量化，如 FP16→INT8/FP8，最常用）\n• Pruning（剪枝，移除冗餘低權重連線）\n• Knowledge Distillation（知識蒸餾，用大模型教出輕量小模型）" },
    { id: "mla-f20", domainId: "mla-d3", q: "數百萬張高解析度訓練圖片導致多節點 GPU 訓練時 S3 讀取變成瓶頸，應掛載哪個 AWS 儲存服務？", a: "Amazon FSx for Lustre（與 S3 資料儲存庫無縫整合，提供亞毫秒延遲與數百 GB/s POSIX 高吞吐）。" }
  ]
};
