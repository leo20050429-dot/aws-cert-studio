window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.QUESTIONS_MLA = [
  // ==================== DOMAIN 1: Data Preparation for ML & AI (28%) ====================
  {
    id: "MLA-Q01",
    domainId: "mla-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家電商公司的推薦系統在離線訓練（Offline Training）表現優異，但部署到線上即時推論（Online Inference）後準確率大幅下滑。調查後發現，資料科學家用 Python Pandas 計算離線特徵，而後端工程師用 Java 重寫了一套即時特徵邏輯，導致兩邊特徵定義出現細微落差（Training-Serving Skew）。應採用哪項 AWS 服務根治此問題？",
    options: [
      "Amazon SageMaker Feature Store（同時啟用 Offline Store 與 Online Store）",
      "Amazon S3 Versioning 搭配 AWS Glue Crawler",
      "Amazon Athena 搭配 Amazon QuickSight",
      "AWS DataSync"
    ],
    answers: [0],
    keywords: ["Training-Serving Skew", "離線訓練與線上即時特徵不一致"],
    summary: "SageMaker Feature Store 透過統一的特徵群組定義，同時供應 Offline Store（S3，訓練用）與 Online Store（毫秒查詢，推論用），徹底消除特徵偏移。",
    rationales: [
      "正確！Feature Store 是解決 Training-Serving Skew 與跨團隊特徵重用的標準 AWS 服務。",
      "S3 與 Glue Crawler 僅能處理離線資料目錄，無法提供毫秒級線上推論特徵查詢。",
      "Athena 查詢延遲為秒級，不適合線上即時推論，QuickSight 為 BI 視覺化工具。",
      "DataSync 用於地端與雲端檔案搬遷，與特徵管理無關。"
    ]
  },
  {
    id: "MLA-Q02",
    domainId: "mla-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一位 ML 工程師在建置信用卡盜刷偵測模型（正樣本僅佔 0.3%）時，先對整個資料集進行了 StandardScaler 標準化與 SMOTE 過採樣，接著才將資料切分成 80% 訓練集與 20% 測試集。結果測試集 F1 高達 0.99，但上線後幾乎抓不到真實盜刷。最根本的原因與修正方式為何？",
    options: [
      "發生了資料洩漏（Data Leakage）；應先使用 Stratified Split 切分訓練與測試集，接著「僅在訓練集」上執行 StandardScaler fit 與 SMOTE。",
      "發生了梯度爆炸；應改用 MinMaxScaler 並把切分比例改為 50/50。",
      "SMOTE 不適用於分類問題；應改用 K-Means 分群取代。",
      "應在測試集上再跑一次 SMOTE 讓正負樣本維持 1:1。"
    ],
    answers: [0],
    keywords: ["全體資料先標準化與 SMOTE 再切分", "測試集超高但上線崩壞", "Data Leakage"],
    summary: "在切分前做正規化與 SMOTE 會讓測試集資訊滲入訓練集（甚至讓 SMOTE 合成出跨訓練/測試的相似點），造成嚴重的 Data Leakage。",
    rationales: [
      "正確！永遠先做分層切分（Stratified Split），Scaler 的 fit 與 SMOTE 只能套用在訓練集，驗證/測試集保持真實分佈。",
      "這不是梯度爆炸問題，換成 MinMaxScaler 若仍在切分前 fit 依然會洩漏。",
      "SMOTE 正是為了處理分類不平衡設計的，只是使用順序錯誤。",
      "絕對不可對測試集做 SMOTE，否則測試集會失去代表真實世界分佈的意義。"
    ]
  },
  {
    id: "MLA-Q03",
    domainId: "mla-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "某深度學習電腦視覺團隊要使用 Amazon SageMaker 訓練影像辨識模型，S3 上存放了高達 4 TB 的訓練圖片。目前使用預設的 File Mode 每次啟動訓練都要花 2 小時先把 4 TB 全部下載到訓練實例的 EBS 磁碟，且常導致磁碟空間不足失敗。最有效的解決方案是什麼？",
    options: [
      "將 EBS 磁碟加大到 10 TB 並改用更高的網路頻寬實例。",
      "改用 SageMaker Fast File Mode（或 Pipe Mode），讓訓練容器直接從 S3 串流讀取資料。",
      "將所有 4 TB 圖片先載入到 AWS Lambda 的 /tmp 資料夾前處理。",
      "將圖片存入 Amazon DynamoDB 再由訓練腳本逐筆讀取。"
    ],
    answers: [1],
    keywords: ["4 TB 大型 S3 資料集", "下載耗時 2 小時", "EBS 磁碟不足", "SageMaker 訓練"],
    summary: "SageMaker Fast File Mode（與 Pipe Mode）可直接將 S3 物件以 POSIX 介面串流進訓練容器，不需預先下載整份資料集，啟動幾乎零等待且大幅省 EBS 空間。",
    rationales: [
      "加大 EBS 仍需漫長下載等待，且大幅增加磁碟與閒置 GPU 的等待成本。",
      "正確！Fast File Mode 結合了 File Mode 的程式碼相容性與串流讀取的高速啟動優勢。",
      "Lambda /tmp 上限僅 10 GB，無法處理 4 TB 資料。",
      "DynamoDB 單筆項目上限僅 400 KB，不適合存放大量影像檔。"
    ]
  },
  {
    id: "MLA-Q04",
    domainId: "mla-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "一家自駕車新創公司收集了 50 萬張街景圖片需要標註行人、紅綠燈與車輛邊界框（Bounding Boxes）。預算有限，希望盡量降低人工標註費用同時維持高標註品質。應採用哪項 AWS 功能？",
    options: [
      "Amazon SageMaker Ground Truth 並啟用自動化資料標註（Automated Data Labeling / Active Learning）。",
      "Amazon Rekognition Custom Labels 直接免標註訓練。",
      "將 50 萬張圖片全部交給 Amazon Mechanical Turk 人工逐一標註 5 次。",
      "使用 AWS Glue DataBrew 自動產生邊界框。"
    ],
    answers: [0],
    keywords: ["50 萬張影像標註", "降低人工標註成本", "主動學習"],
    summary: "SageMaker Ground Truth 的 Automated Data Labeling 會用主動學習訓練內部輔助模型，高信心樣本自動標註、低信心樣本才派給人工，最高可省 70% 標註費。",
    rationales: [
      "正確！主動學習（Active Learning）是 Ground Truth 大幅降低標註成本的核心特色。",
      "Rekognition Custom Labels 仍需要已標註的訓練圖片，無法零標註憑空學新類別。",
      "50 萬張全部人工標註 5 次成本極高，違反預算有限的前提。",
      "Glue DataBrew 是針對表格型資料做清理，無法進行影像物件偵測邊界框標註。"
    ]
  },
  {
    id: "MLA-Q05",
    domainId: "mla-d1",
    difficulty: "難",
    multiSelect: false,
    stem: "資料科學家準備訓練一個房貸審核分類模型。為了避免模型對特定年齡層或郵遞區號產生隱性歧視，合規部門要求在「開始訓練模型之前」就先量化原始訓練資料集的類別不平衡（CI）與標籤分佈差異（DPL）並產出稽核報告。應使用哪個工具？",
    options: [
      "Amazon SageMaker Model Monitor",
      "Amazon SageMaker Clarify（Pre-training Bias Report）",
      "Amazon SageMaker Debugger",
      "AWS CloudTrail"
    ],
    answers: [1],
    keywords: ["訓練前", "隱性歧視/偏見", "CI 與 DPL 指標", "稽核報告"],
    summary: "SageMaker Clarify 同時提供訓練前資料偏見檢測（Pre-training Bias: CI, DPL 等）與訓練後模型偏見與 SHAP 可解釋性分析。",
    rationales: [
      "Model Monitor 主要用於模型『部署上線後』監測資料與品質漂移。",
      "正確！SageMaker Clarify 是 AWS 專責偏見偵測（Bias Detection）與特徵可解釋性的核心工具。",
      "Debugger 用於監控深度學習訓練期間的張量、損失函數與梯度異常。",
      "CloudTrail 記錄的是 AWS API 存取日誌，與資料偏見無關。"
    ]
  },

  // ==================== DOMAIN 2: ML Model & FM Development (24%) ====================
  {
    id: "MLA-Q06",
    domainId: "mla-d2",
    difficulty: "難",
    multiSelect: false,
    stem: "研究團隊正在 Amazon SageMaker 上微調一個 700 億參數（70B）的大型深度學習語言模型，但在單顆 GPU 上啟動訓練時立即發生 `CUDA Out of Memory (OOM)` 錯誤（單顆 GPU 顯存完全裝不下整個模型權重）。團隊決定使用多顆 GPU 進行分散式訓練，應優先採用哪種並行策略？",
    options: [
      "純 Data Parallelism（資料並行），在每顆 GPU 複製一份完整模型。",
      "Model Parallelism（模型並行，如 Tensor / Pipeline Parallelism 或 FSDP），將模型權重與層切分到多顆 GPU。",
      "將 Batch Size 調大 4 倍以加速收斂。",
      "改用 Amazon SageMaker Serverless Inference 進行訓練。"
    ],
    answers: [1],
    keywords: ["70B 大型模型", "單顆 GPU 發生 CUDA OOM", "分散式深度學習"],
    summary: "當模型本身太大、單顆 GPU 顯存塞不下時，必須使用 Model Parallelism（張量/管線並行或 FSDP）將模型拆分跨多顆 GPU。",
    rationales: [
      "Data Parallelism 要求每張 GPU 都能裝下完整模型，因此單卡裝不下時只用純 Data Parallelism 仍會 OOM。",
      "正確！Model Parallelism 專治單卡顯存裝不下大型深度學習模型的問題（亦可搭配 BF16/FP16 混合精度與 Gradient Checkpointing）。",
      "調大 Batch Size 會吃掉更多 GPU 顯存，只會讓 OOM 更嚴重！",
      "Serverless Inference 是推論端點，不能用來訓練模型。"
    ]
  },
  {
    id: "MLA-Q07",
    domainId: "mla-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一家企業希望打造內部 HR 問答機器人，讓員工可以查詢「每天都會更新的差旅報銷與請假規定」，同時要求回答必須附上「原始公司規章段落引用」以減少幻覺，且希望開發與維運成本最低。哪種基礎模型（FM）客製化方案最合適？",
    options: [
      "每天對基礎模型執行一次 Continued Pretraining。",
      "使用 Amazon Bedrock Knowledge Bases 建置 RAG（檢索增強生成）架構，將規章文件存入 S3 並自動同步至向量資料庫。",
      "收集 10 萬組問答對，每天對 Llama 模型做全參數 Fine-Tuning。",
      "將所有 500 頁公司規章全文每次都塞進單一 Prompt 中。"
    ],
    answers: [1],
    keywords: ["每天更新企業知識", "附上來源引用", "減少幻覺", "成本最低"],
    summary: "RAG（Amazon Bedrock Knowledge Bases）無須重訓模型權重，文件更新只要重新向量化索引即可生效，且天然支援來源引用（Citations）與低成本。",
    rationales: [
      "Continued Pretraining 成本最高、耗時數天，極不適合每日變動的事實型知識。",
      "正確！RAG 是企業動態知識問答＋可追溯引用的黃金標準。",
      "Fine-Tuning 擅長改變格式/風格，不適合頻繁更新的事實查詢且每日重訓成本極高。",
      "每次塞入 500 頁會產生極高 Token 費用、超高延遲且可能超出 Context Window。"
    ]
  },
  {
    id: "MLA-Q08",
    domainId: "mla-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "工程師正在訓練一個深度神經網路（PyTorch）進行影像分類。觀察訓練曲線發現：Training Loss 持續下降趨近於 0（準確率 99.5%），但 Validation Loss 從第 12 個 Epoch 開始持續上升（準確率停在 74%）。以下哪組措施最能有效解決這個問題？",
    options: [
      "這屬於欠擬合（Underfitting）；應增加網路層數並移除所有正規化。",
      "這屬於過擬合（Overfitting）；應加入 Dropout、L2 Weight Decay、資料增強（Data Augmentation）並搭配 Early Stopping。",
      "這屬於梯度消失；應把學習率調高 100 倍。",
      "應移除驗證集，把驗證資料也全部拿來訓練。"
    ],
    answers: [1],
    keywords: ["Training Loss 趨近 0", "Validation Loss 上升", "泛化能力差"],
    summary: "訓練表現極佳但驗證誤差反升是典型 Overfitting（High Variance）；解法包含 Dropout、L1/L2 Regularization、Data Augmentation 與 Early Stopping。",
    rationales: [
      "判斷相反！欠擬合的症狀是訓練集與驗證集誤差『都很高』。",
      "正確！這四項皆是深度學習抑制過擬合、提升泛化能力的經典手段。",
      "學習率調高 100 倍會導致 Loss 震盪發散甚至 NaN，無法解決過擬合。",
      "移除驗證集只是自欺欺人，完全無法評估模型真實泛化能力。"
    ]
  },
  {
    id: "MLA-Q09",
    domainId: "mla-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "團隊要為大型深度學習模型執行 Amazon SageMaker Automatic Model Tuning (HPO)，需搜索 Learning Rate、Batch Size 與 Dropout 等超參數。由於單次訓練需使用昂貴的 GPU 實例，團隊希望在「最小化 GPU 費用」的前提下，自動提早中止表現明顯落後的訓練試驗。應選擇哪種 HPO 策略？",
    options: [
      "Grid Search（網格搜尋）",
      "Hyperband 策略（並搭配 Managed Spot Training 與 Checkpointing）",
      "手動逐一開啟 Notebook 調整",
      "停用所有 Early Stopping 確保每個組合都跑滿 200 Epoch"
    ],
    answers: [1],
    keywords: ["深度學習 HPO", "最小化 GPU 費用", "自動提早中止表現差的試驗"],
    summary: "Hyperband 透過多臂老虎機機制動態分配資源並自動早停（Early Stopping）表現差的試驗，搭配 Managed Spot Training 是深度學習調參最省錢的組合。",
    rationales: [
      "Grid Search 會暴力跑完所有排列組合，在深度學習高維空間極度浪費 GPU 成本。",
      "正確！Hyperband 專為迭代式深度學習設計，搭配 Spot Training 可大幅壓低訓練費。",
      "手動調整效率低且無法系統性探索超參數空間。",
      "跑滿所有差組合會白燒大量 GPU 費用。"
    ]
  },
  {
    id: "MLA-Q10",
    domainId: "mla-d2",
    difficulty: "難",
    multiSelect: true,
    stem: "一家銀行開發了「醫療癌症早期篩檢輔助 AI」與「行銷電子報精準投放 AI」兩個二元分類模型。醫療模型最不能接受「把真實癌症病患誤判為健康（False Negative）」；行銷模型預算有限，最不能接受「寄給大量沒興趣的客戶造成客訴（False Positive）」。兩個模型應分別最優先最佳化哪兩個指標？（複選 2 項）",
    options: [
      "醫療篩檢模型：優先提高 Recall（召回率 / Sensitivity）。",
      "醫療篩檢模型：優先提高 Precision（精確率）。",
      "行銷投放模型：優先提高 Precision（精確率）。",
      "行銷投放模型：優先提高 Recall（召回率）。",
      "兩個模型一律只看 Accuracy（準確率）。"
    ],
    answers: [0, 2],
    keywords: ["不能漏抓 FN -> Recall", "不能誤報 FP -> Precision", "選兩項"],
    summary: "降低漏抓（False Negative）看 Recall；降低誤報（False Positive）看 Precision。",
    rationales: [
      "正確！Recall = TP / (TP + FN)，提高 Recall 能把漏診（FN）壓到最低。",
      "只衝高 Precision 會讓模型變得極端保守，導致漏掉大量真實病患。",
      "正確！Precision = TP / (TP + FP)，提高 Precision 可確保寄出的信件大多真的有興趣，減少誤寄客訴（FP）。",
      "衝高 Recall 會把名單上所有人都寄一遍，反而造成大量誤寄客訴。",
      "在類別不平衡與誤判代價不對稱的場景下，Accuracy 具有強烈誤導性。"
    ]
  },

  // ==================== DOMAIN 3: Deployment & Orchestration (24%) ====================
  {
    id: "MLA-Q11",
    domainId: "mla-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一家放射科診所開發了深度學習 CT 影像腫瘤偵測模型。醫師上傳的單一壓縮影像檔大小約 250 MB～600 MB，單次 GPU 推論耗時約 3 分鐘。診所夜間與週末完全沒有流量，希望在無請求時「自動縮容至 0 台 GPU 實例以節省成本」。應選擇哪種 SageMaker 推論選項？",
    options: [
      "SageMaker Real-Time Inference",
      "SageMaker Serverless Inference",
      "SageMaker Asynchronous Inference（非同步推論）",
      "SageMaker Batch Transform"
    ],
    answers: [2],
    keywords: ["250–600 MB 大 Payload", "推論需 3 分鐘", "需要 GPU", "無流量縮容至 0"],
    summary: "SageMaker Asynchronous Inference 支援高達 1 GB Payload、最長 1 小時處理時間、支援 GPU 且可在佇列清空時縮容至 0 台實例！",
    rationales: [
      "Real-Time 上限僅 25 MB / 60 秒，且無法縮容至 0 台實例。",
      "Serverless Inference 上限僅 4 MB / 60 秒，而且「不支援 GPU」。",
      "正確！完全命中大檔案、長耗時、GPU 支援與縮容至 0 的所有條件。",
      "Batch Transform 適合離線整批跑 S3 資料，不適合醫師隨傳隨算的事件型推論 API。"
    ]
  },
  {
    id: "MLA-Q12",
    domainId: "mla-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "某 SaaS 平台需要為 400 家中小企業客戶各自維護一個專屬的 XGBoost 銷量預測模型（每個模型約 20 MB，均使用相同 XGBoost 容器）。若為每家客戶各開一台常駐 Real-Time Endpoint 費用太高，團隊希望大幅降本並仍提供即時推論。最佳部署方式為何？",
    options: [
      "建立 400 個獨立的 SageMaker Real-Time Endpoint。",
      "使用 SageMaker Multi-Model Endpoints (MME)，讓 400 個模型存於 S3 並按需動態載入至共享端點容器。",
      "改用 SageMaker Batch Transform 每秒跑一次。",
      "把 400 個模型合併成單一巨大的深度學習模型。"
    ],
    answers: [1],
    keywords: ["400 個相似小模型", "共享端點降低成本", "即時推論"],
    summary: "Multi-Model Endpoints (MME) 專為數百至數千個同架構小模型設計，透過共享實例與動態載入/卸載記憶體大幅省費。",
    rationales: [
      "開 400 台獨立端點會造成極高的閒置運算浪費。",
      "正確！MME 是多租戶大量相似模型部署的標準降本方案。",
      "Batch Transform 每次啟動都需配置機器，無法做到即時秒級推論。",
      "將各客戶隔離資料強行合併會有資料混雜與準度下降風險。"
    ]
  },
  {
    id: "MLA-Q13",
    domainId: "mla-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "MLOps 團隊剛訓練好一個全新的大型推薦模型 v2，想在正式切換前用「真實線上流量」驗證 v2 的延遲、錯誤率與預測分佈，但產品經理嚴格要求「測試期間絕對不能讓任何真實用戶看到 v2 的預測結果，必須零業務風險」。應採用哪種 SageMaker 部署策略？",
    options: [
      "Production Variants A/B Testing（將 10% 流量分給 v2）。",
      "Shadow Testing（影子測試），將線上流量複製一份背景送給 Shadow Variant 評估。",
      "All-at-once 一次性覆蓋更新。",
      "僅在離線驗證集上跑測試，不接線上流量。"
    ],
    answers: [1],
    keywords: ["真實線上流量驗證", "絕不回傳給真實用戶", "零業務風險"],
    summary: "Shadow Testing 會把線上請求非同步複製一份給新模型（Shadow Variant）紀錄延遲與輸出，而使用者只收到原版 Production Variant 的結果。",
    rationales: [
      "A/B Testing 會實際把 v2 的結果回傳給 10% 的用戶，不符合『絕不能讓用戶看到』的要求。",
      "正確！Shadow Testing 兼顧真實流量壓測與零使用者風險。",
      "All-at-once 風險最高，一旦新模型異常會立即衝擊 100% 用戶。",
      "離線驗證集無法模擬真實線上並發延遲與即時特徵分佈。"
    ]
  },
  {
    id: "MLA-Q14",
    domainId: "mla-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "一家 AI 公司正在 AWS 上部署高併發的 Transformer 深度學習推論服務。團隊目前使用 GPU 實例，但推論費用佔據 75% 雲端帳單。架構師想在維持高吞吐與低延遲的前提下大幅壓低單位推論成本，應優先評估哪種 AWS 自研加速硬體與工具組合？",
    options: [
      "AWS Inferentia2 (Inf2 實例) 搭配 AWS Neuron SDK",
      "AWS Trainium (Trn1 實例) 搭配 Amazon EMR",
      "通用型 EC2 t3.micro 實例",
      "AWS Snowball Edge"
    ],
    answers: [0],
    keywords: ["Transformer 推論", "高併發", "大幅降低推論成本", "AWS 自研晶片"],
    summary: "AWS Inferentia / Inf2 是專為深度學習與 LLM 推論設計的自研晶片，透過 AWS Neuron SDK 編譯可大幅提升性價比。",
    rationales: [
      "正確！Inf2 + Neuron SDK 是 AWS 深度學習推論降本增效的招牌組合（Trainium 則是專攻訓練）。",
      "Trainium (Trn1) 主打『訓練』降本，而非線上高併發推論首選。",
      "t3.micro 無硬體加速，跑 Transformer 延遲極高且吞吐不足。",
      "Snowball Edge 是邊緣離線傳輸裝置，不適用於雲端高併發 API 推論。"
    ]
  },
  {
    id: "MLA-Q15",
    domainId: "mla-d3",
    difficulty: "難",
    multiSelect: false,
    stem: "金融機構建立自動化 MLOps 流程，要求每週自動用新資料訓練模型，但只有當新模型的驗證集 AUC >= 0.88 時才註冊新版本，並且必須等「風控主管在系統上人工點選核准（Approved）」後，才自動觸發部署到正式環境。哪套 AWS 服務組合最原生且維運最低？",
    options: [
      "SageMaker Pipelines（含 ConditionStep）→ 註冊至 SageMaker Model Registry（PendingManualApproval）→ 核准狀態變更透過 EventBridge 觸發部署管線。",
      "用 EC2 crontab 跑 Python 腳本，達標後寄 Email 請主管 SSH 進伺服器手動複製模型檔。",
      "只用 AWS Lambda 串起資料清理、GPU 訓練與正式部署。",
      "手動在 SageMaker Notebook 裡執行所有步驟並手動替換 Endpoint。"
    ],
    answers: [0],
    keywords: ["自動化訓練", "AUC >= 0.88 條件判斷", "人工審核後自動部署", "MLOps"],
    summary: "SageMaker Pipelines + ConditionStep + Model Registry + EventBridge 是 AWS 企業級 MLOps 人工簽核部署的標準範式。",
    rationales: [
      "正確！Pipelines 管流程與條件閘門，Model Registry 管版本與審核狀態，EventBridge 監聽 Approved 事件自動部署。",
      "SSH 手動操作既不安全、不可稽核，也完全不具備 MLOps 自動化能力。",
      "Lambda 無法執行 GPU 深度學習訓練且有 15 分鐘限制。",
      "純手動流程容易出錯且無法達成每週自動化。"
    ]
  },

  // ==================== DOMAIN 4: Operating, Monitoring & Securing (24%) ====================
  {
    id: "MLA-Q16",
    domainId: "mla-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "某信貸違約預測模型部署在 SageMaker Real-Time Endpoint 上。由於借款人是否違約需要「6 個月後」才能拿到真實標籤（Ground Truth），風控團隊希望在拿不到標籤的情況下，第一時間就發現線上進件客群的年齡、收入分佈是否已嚴重偏離訓練集，並自動發送警報。應啟用哪項功能？",
    options: [
      "開啟 Endpoint 的 Data Capture，並設定 SageMaker Model Monitor 的 Data Quality Monitoring（對比訓練集 Baseline）。",
      "僅啟用 SageMaker Model Quality Monitoring（忽略 Ground Truth）。",
      "只監控 CloudWatch 的 CPUUtilization 指標。",
      "開啟 Amazon GuardDuty。"
    ],
    answers: [0],
    keywords: ["6 個月後才有 Ground Truth", "第一時間偵測輸入特徵分佈偏移", "Data Drift"],
    summary: "Data Quality Monitoring（偵測 Data Drift）只需對比 Data Capture 收集的線上輸入特徵與訓練 Baseline，完全不需要 Ground Truth 標籤！",
    rationales: [
      "正確！Data Capture + Data Quality Monitor 可在沒有真實標籤時即時偵測特徵漂移並觸發 CloudWatch Alarm。",
      "Model Quality Monitoring 計算準確率/AUC 漂移，『必須』要有 Ground Truth 標籤才能運作。",
      "CPU 使用率正常不代表資料分佈沒有漂移（模型可能算得很快但全猜錯）。",
      "GuardDuty 是資安威脅偵測服務，不負責監控 ML 特徵分佈。"
    ]
  },
  {
    id: "MLA-Q17",
    domainId: "mla-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "一家銀行部署了房貸核准 AI 模型。金管會合規要求：每當系統拒絕一位客戶的申請時，銀行必須能清楚解釋「收入、負債比、信用分數、在職年資」各自對該筆預測結果的正面或負面貢獻權重。應整合哪項 AWS 服務？",
    options: [
      "Amazon SageMaker Clarify（Explainability / SHAP Values）",
      "Amazon SageMaker Debugger",
      "Amazon Comprehend",
      "AWS X-Ray"
    ],
    answers: [0],
    keywords: ["解釋個別預測結果", "各特徵貢獻權重", "模型可解釋性"],
    summary: "SageMaker Clarify 透過模型無關的 Kernel SHAP 演算法，提供全域與單筆預測的特徵歸因（Feature Attribution）解釋。",
    rationales: [
      "正確！看到『特徵重要性 / 解釋為什麼拒貸 / SHAP』必選 SageMaker Clarify。",
      "Debugger 用於抓訓練期間的梯度與資源瓶頸，不提供業務決策可解釋性。",
      "Comprehend 是自然語言處理（NLP）託管服務。",
      "X-Ray 用於微服務分散式鏈路追蹤，與 ML 可解釋性無關。"
    ]
  },
  {
    id: "MLA-Q18",
    domainId: "mla-d4",
    difficulty: "難",
    multiSelect: false,
    stem: "一家國防與醫療承包商在 SageMaker 上訓練高度機密的深度學習模型。資安規定：(1) 訓練容器絕對不能連接任何外部網際網路；(2) 多節點分散式訓練時，節點之間交換的梯度與資料必須加密。工程師啟用了 `EnableNetworkIsolation=True` 後，訓練工作卻在啟動階段執行 `pip install transformers` 時失敗。原因與正確解法為何？",
    options: [
      "啟用 Network Isolation 會徹底禁止容器對外連線；應先將所有相依套件打包進私有 Amazon ECR Docker 映像檔，並同時開啟 `EncryptInterContainerTraffic=True`。",
      "關閉 Network Isolation 並把訓練實例放到 Public Subnet。",
      "將 `pip install` 改由 AWS Lambda 遠端注入訓練容器。",
      "只要開啟 KMS 加密 EBS 即可同時加密節點間網路流量並允許 `pip install`。"
    ],
    answers: [0],
    keywords: ["Network Isolation", "pip install 失敗", "多節點梯度加密"],
    summary: "開啟 Network Isolation 後容器完全斷網（無法連 PyPI 或外部 API），必須預先打包所有套件進私有 ECR Image；多節點間加密則靠 `EncryptInterContainerTraffic=True`。",
    rationales: [
      "正確！私有 ECR 預打包依賴＋Network Isolation＋Inter-container Encryption 是高機密深度學習訓練的標準合規配置。",
      "關閉隔離並放公網直接違反最核心的資安規定。",
      "Lambda 無法遠端注入套件進已隔離的 SageMaker 訓練容器。",
      "EBS KMS 加密只保護磁碟靜態資料，不會加密跨節點網路傳輸。"
    ]
  },
  {
    id: "MLA-Q19",
    domainId: "mla-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "一家保險公司使用 Amazon Bedrock 打造面向大眾的線上客服聊天機器人。法規與資安團隊擔心：(1) 使用者可能輸入身分證字號或信用卡號導致個資被記進日誌；(2) 惡意用戶透過 Prompt Injection 誘騙 AI 說出違規投資建議或仇恨言論。如何以最低開發成本統一防護？",
    options: [
      "在 Amazon Bedrock 中設定並掛載 Amazon Bedrock Guardrails（啟用敏感資訊 PII 遮罩、Denied Topics 與 Prompt Attack 過濾）。",
      "要求客服人員在背景即時人工審查每一則聊天回覆後再送出。",
      "微調模型加入 50 條系統提示詞，不再做任何外部防護。",
      "僅在前端網頁用 JavaScript 過濾關鍵字。"
    ],
    answers: [0],
    keywords: ["Amazon Bedrock", "遮罩 PII 個資", "阻擋 Prompt Injection", "違規主題過濾"],
    summary: "Amazon Bedrock Guardrails 提供統一、獨立於模型之外的安全護欄，支援 PII 遮罩、禁止主題（Denied Topics）、有害內容過濾、Prompt Attack 防護與 Contextual Grounding。",
    rationales: [
      "正確！Bedrock Guardrails 專為 GenAI 應用安全治理設計，開箱即用且不依賴特定單一模型。",
      "人工逐則審核完全無法做到即時聊天體驗且人力成本極高。",
      "單靠 System Prompt 或微調無法保證防禦越獄與 Prompt Injection。",
      "僅靠前端 JS 過濾極易被繞過（攻擊者可直接打 API）。"
    ]
  },
  {
    id: "MLA-Q20",
    domainId: "mla-d4",
    difficulty: "難",
    multiSelect: false,
    stem: "MLOps 團隊發現每當 SageMaker Model Monitor 偵測到線上模型品質（Model Quality）跌破門檻時，都得靠工程師隔天早上看信件才手動啟動重新訓練，導致模型退化持續超過 16 小時。如何建立「全自動再訓練閉環（Automated Retraining Loop）」？",
    options: [
      "將 Model Monitor 的違規指標設定為 CloudWatch Alarm → 觸發 Amazon EventBridge Rule → 自動啟動 SageMaker Pipeline（執行新資料訓練、評估與註冊）。",
      "將 SageMaker Endpoint 的實例規格加大一倍。",
      "每天固定重啟 SageMaker Endpoint 實例。",
      "將 Model Monitor 的監控排程從每小時改為每月一次。"
    ],
    answers: [0],
    keywords: ["Model Monitor 偵測退化", "全自動再訓練閉環"],
    summary: "Model Monitor 會將指標寫入 CloudWatch；透過 `CloudWatch Alarm -> EventBridge -> SageMaker Pipeline` 是 AWS 官方標準的自動再訓練事件驅動架構。",
    rationales: [
      "正確！這套無伺服器事件驅動閉環能在模型退化當下數分鐘內自動啟動再訓練流程。",
      "加大實例規格只能增加算力，無法修正模型因概念漂移導致的準度下降。",
      "重啟端點不會改變模型權重，準度依然低落。",
      "降低監控頻率反而會更晚發現問題。"
    ]
  },

  // ==================== FULL MLA-C02 EXAM GUIDE COVERAGE EXPANSION ====================
  {
    id: "MLA-Q21",
    domainId: "mla-d1",
    difficulty: "中",
    multiSelect: false,
    stem: "ML 資料工程團隊每天會收到數百 GB 的原始 CSV 交易檔存入 S3 資料湖，導致後續 SageMaker 訓練與 Athena 探索查詢的 I/O 耗時且掃描費用居高不下。同時，法遵要求「資料科學家只能讀取去識別化後的欄位，不能看到身份證字號與電話欄位」。如何以最低維運負擔同時解決效能與欄位級權限控管？",
    options: [
      "將 CSV 全部轉存為未壓縮 JSON 檔，並為每位資料科學家手動複製一份刪除敏感欄位的獨立 S3 Bucket。",
      "使用 AWS Glue ETL（或 Glue Crawler）將資料轉為欄式壓縮格式 Apache Parquet，並透過 AWS Lake Formation 設定欄位級（Column-level）存取控制。",
      "把所有 CSV 匯入單台 EC2 上的 SQLite 資料庫再分派給團隊。",
      "僅在 S3 Bucket Policy 中禁止 `s3:ListBucket` 即可隱藏敏感欄位。"
    ],
    answers: [1],
    keywords: ["CSV 轉欄式格式加速訓練與省費", "S3 資料湖欄位級 PII 權限控管"],
    summary: "Apache Parquet 是欄式壓縮儲存格式，可大幅縮減 S3 掃描量並加速 ML 訓練讀取；AWS Lake Formation 則提供資料湖表級、欄位級與資料列級的精細治理，無須複製多份資料。",
    rationales: [
      "JSON 比 CSV 體積更大且非欄式，手動複製多份 Bucket 會造成資料同步災難與倍增儲存費。",
      "正確！Glue 轉 Parquet 解決效能與掃描費，Lake Formation 原生提供 Column-level 欄位權限控管（Task 1.1 核心）。",
      "單台 EC2 SQLite 無法承載每天數百 GB 企業級 ML 資料湖與多人協作。",
      "S3 Bucket Policy 僅控管物件層級，無法針對檔案內部的特定欄位做權限遮蔽。"
    ]
  },
  {
    id: "MLA-Q22",
    domainId: "mla-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一家會計事務所希望在「1 週內」上線自動化系統，從客戶掃描上傳的各國 PDF 發票與紙本表單中，精準擷取出「表格欄位（品項、數量、單價）與勾選框（Key-Value Pairs）」並存入資料庫。團隊目前「沒有任何深度學習工程師，也沒有標註好的訓練資料集」。最符合 AWS 最佳實踐的方案為何？",
    options: [
      "租用多台 p4d.24xlarge GPU 機器，從零訓練自訂的 Vision Transformer OCR 模型。",
      "直接使用全託管 AI 服務 Amazon Textract（搭配 Tables 與 Forms API）解析掃描文件結構化欄位。",
      "使用 Amazon Rekognition 偵測影像中的人臉與物體標籤。",
      "使用 Amazon Comprehend 直接讀取掃描 PDF 影像檔。"
    ],
    answers: [1],
    keywords: ["1 週內上線", "無 ML 團隊與標註資料", "PDF 發票表格與表單鍵值對擷取"],
    summary: "MLA-C02 Task 2.1 首要原則：有現成託管 AI 服務能滿足需求時，絕不花時間與成本重造輪子！文件表格與表單結構化抽取的專屬託管服務是 Amazon Textract。",
    rationales: [
      "在無標註資料、無 ML 團隊且僅 1 週工期下從零訓練 GPU 模型既昂貴又不可能按期交付。",
      "正確！Amazon Textract 超越傳統 OCR，原生支援表單 Key-Value、複雜表格與發票/收據（AnalyzeExpense）解析。",
      "Rekognition 專攻圖片與影片中的物體、人臉與內容審核，無法解析發票複雜表格與表單鍵值對。",
      "Comprehend 處理的是純文字 NLP 分析，不能直接對掃描圖片/PDF 做視覺表格結構擷取（須先經 Textract 轉文字）。"
    ]
  },
  {
    id: "MLA-Q23",
    domainId: "mla-d2",
    difficulty: "中",
    multiSelect: false,
    stem: "一家大型連鎖超市擁有 5,000 項商品過去 3 年的每日銷售時間序列，想同時預測所有商品未來 30 天的銷量（包含剛上架、幾乎沒有歷史紀錄的新商品），並希望能利用商品間的季節與促銷關聯性提升準度。若使用 Amazon SageMaker 內建演算法，哪一種最合適？",
    options: [
      "SageMaker Random Cut Forest (RCF)",
      "SageMaker DeepAR Forecasting",
      "SageMaker K-Means",
      "SageMaker Linear Learner"
    ],
    answers: [1],
    keywords: ["5,000 條相關時間序列預測", "新商品冷啟動預測", "SageMaker 內建演算法"],
    summary: "SageMaker DeepAR 採用 RNN 深度學習架構，跨數百至數千條相關時間序列共同訓練單一全域模型，能學到共享季節規律並對歷史極短的新品做機率分佈預測。",
    rationales: [
      "Random Cut Forest (RCF) 是無監督異常偵測演算法（偵測資料流中的突發異常點），並非時間序列銷量預測。",
      "正確！DeepAR 是 SageMaker 處理大量相關時間序列預測與冷啟動商品的招牌內建演算法。",
      "K-Means 是無監督分群（Clustering）演算法，用於客戶分群而非時序預測。",
      "Linear Learner 僅處理一般線性回歸或分類，不擅長捕捉跨數千條時間序列的複雜遞歸與季節動態。"
    ]
  },
  {
    id: "MLA-Q24",
    domainId: "mla-d2",
    difficulty: "難",
    multiSelect: false,
    stem: "某 GenAI 團隊在 Amazon Bedrock 上比較三個不同的大型語言模型（LLM），準備用於「企業長篇法規文件自動摘要」任務。除了需要快速以自動化指標衡量「模型生成的摘要是否涵蓋參考摘要中的關鍵字句（Recall）」外，還想進一步評估摘要的「忠實度（是否產生幻覺）與語氣專業度」。團隊應採用哪種評估組合？",
    options: [
      "只看訓練集的 RMSE 與 R-Squared 即可完整評估摘要品質。",
      "以 ROUGE（如 ROUGE-1 / ROUGE-L）衡量摘要與參考答案的重疊召回率，並搭配 Amazon Bedrock Model Evaluation 的 LLM-as-a-Judge（模型作為裁判）與人工評估檢驗忠實度與語氣。",
      "只用混淆矩陣的 ROC-AUC 衡量生成式長文摘要的幻覺程度。",
      "使用 K-Means 計算摘要段落的 Silhouette Score。"
    ],
    answers: [1],
    keywords: ["LLM 長文摘要評估", "涵蓋關鍵字句 (Recall)", "忠實度幻覺與語氣評估"],
    summary: "生成式摘要的標準 n-gram 指標是 ROUGE（偏重 Recall；翻譯才偏重 BLEU），但 n-gram 指標看不出語意幻覺與語氣，必須結合 Bedrock Model Evaluation 的 LLM-as-a-Judge（或 BERTScore / 人工評估）才能全面把關。",
    rationales: [
      "RMSE 與 R-Squared 是數值回歸指標，完全無法用於自然語言生成摘要評估。",
      "正確！ROUGE 對應文本摘要覆蓋率，Bedrock Model Evaluation（LLM-as-a-Judge + 人工評測）精準補強幻覺忠實度與語氣評估（MLA-C02 Task 2.3 重點）。",
      "ROC-AUC 用於二元分類機率排序，不適用於開放式文字摘要生成。",
      "Silhouette Score 是分群緊密度指標，與文本摘要品質無關。"
    ]
  },
  {
    id: "MLA-Q25",
    domainId: "mla-d3",
    difficulty: "難",
    multiSelect: false,
    stem: "一家 AI 平台需要在 SageMaker 上部署 8 個「不同架構且各自需要 1 顆以上 GPU 加速」的大型語言模型與視覺模型（例如 Llama、Mistral、Stable Diffusion），且希望這些模型可以共享同一組多 GPU 實例叢集來提高 GPU 利用率，同時允許某個熱門模型獨立分配更多 GPU 與獨立擴縮副本數。應選用哪種 SageMaker 託管功能？",
    options: [
      "SageMaker Serverless Inference",
      "SageMaker Inference Components",
      "SageMaker Batch Transform",
      "為每個模型各買一台獨立的 ml.p4d.24xlarge 常駐 Endpoint（即使使用率僅 15%）"
    ],
    answers: [1],
    keywords: ["多個不同架構大型 GPU 模型", "共享多 GPU 叢集提升利用率", "各模型獨立分配資源與獨立擴縮"],
    summary: "SageMaker Inference Components 專為大型基礎模型／多架構 GPU 模型設計，可將多個模型封裝為獨立元件，細粒度指定各自所需的 CPU/GPU/記憶體，共享底層 Endpoint 實例並獨立 Auto Scaling！",
    rationales: [
      "SageMaker Serverless Inference 目前僅支援 CPU，不支援 GPU 大型基礎模型部署。",
      "正確！Inference Components 解決了傳統 Multi-Model Endpoints 不適合多 GPU 大型異質模型的痛點，大幅提升 GPU 利用率並降低成本。",
      "Batch Transform 僅用於離線批次推論，不提供即時線上端點託管。",
      "每個模型獨立常駐整台 8×A100 的 p4d.24xlarge 會造成高達 85% 的昂貴 GPU 算力浪費。"
    ]
  },
  {
    id: "MLA-Q26",
    domainId: "mla-d3",
    difficulty: "中",
    multiSelect: false,
    stem: "深度學習團隊正在 SageMaker 上使用 4 台多 GPU 實例（分散式訓練）訓練電腦視覺模型，資料集為存放於 S3 的 300 萬張高解析醫療影像（共 12 TB）。團隊發現每次訓練開始前光是下載檔案就要等 2 小時，且訓練過程中 GPU 使用率長期低於 35%（明顯發生 I/O 資料餵入瓶頸）。若預算允許，哪種資料輸入模式能提供最高吞吐與最低延遲？",
    options: [
      "維持預設的 File Mode，並把所有圖片壓縮成單一 12 TB 的 `.zip` 檔。",
      "將 S3 資料集連結至 Amazon FSx for Lustre 並設為 SageMaker 訓練的資料輸入來源（高效能平行 POSIX 檔案系統）。",
      "改用 Amazon EFS Standard-IA 掛載給所有 GPU 節點。",
      "將 300 萬張圖片全部塞進 Amazon DynamoDB 表格中逐筆讀取。"
    ],
    answers: [1],
    keywords: ["300 萬張影像 12 TB", "多 GPU 分散式訓練", "GPU 閒置 I/O 瓶頸", "最高吞吐"],
    summary: "面對數百萬小檔與多節點 GPU 分散式訓練的嚴重 I/O 瓶頸，Amazon FSx for Lustre 與 S3 無縫整合，提供亞毫秒延遲與數百 GB/s 平行吞吐，可徹底解放 GPU 利用率（若追求免額外檔案系統成本則可評估 Fast File Mode）。",
    rationales: [
      "File Mode 必須先把 12 TB 完整下載到各節點 EBS 磁碟才能開訓，且單一巨大 zip 更難以平行隨機讀取。",
      "正確！FSx for Lustre 是 AWS 針對多節點大規模深度學習訓練消除小檔 I/O 瓶頸的終極高速方案。",
      "EFS Standard-IA 的延遲與單執行緒吞吐遠不及 Lustre，且 IA 層級對反覆 Epoch 讀取會產生額外存取費。",
      "DynamoDB 單筆項目上限僅 400 KB，完全不適合存放高解析度醫療影像資料集。"
    ]
  },
  {
    id: "MLA-Q27",
    domainId: "mla-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "某團隊微調了一個 70 億參數（7B）的 FP16 開源語言模型，但在線上壓測時發現推論延遲過高，且必須用到昂貴的高顯存 GPU 實例才載得進記憶體。業務允許模型準確率有極微幅（<1%）的容忍空間，但要求「將 GPU 記憶體占用砍半以上並顯著降低推論延遲與成本」。ML 工程師應優先採用哪種模型最佳化技術？",
    options: [
      "將模型權重從 FP16 升級為 FP64 雙倍精度浮點數。",
      "對模型執行量化（Quantization，如 FP16 轉 INT8 / INT4）或知識蒸餾（Knowledge Distillation）至更輕量的學生模型。",
      "把批次大小（Batch Size）設為 1 並關閉所有快取機制。",
      "將學習率（Learning Rate）調大 10 倍後重新部署原架構。"
    ],
    answers: [1],
    keywords: ["7B FP16 模型顯存過大", "降低推論延遲與 GPU 成本", "微幅精度容忍"],
    summary: "量化（Quantization，如 FP16 → INT8/INT4）直接將權重位元寬度減半或減至四分之一，大幅節省 GPU VRAM 並加速矩陣運算；知識蒸餾（Knowledge Distillation）與剪枝（Pruning）亦是常見的模型壓縮降本手段。",
    rationales: [
      "升到 FP64 會讓記憶體占用暴增 4 倍且推論速度變得更慢。",
      "正確！Quantization（量化）與 Knowledge Distillation（蒸餾）是 MLA-C02 最佳化推論延遲與硬體成本的核心技術。",
      "調整 Batch Size 為 1 無法減少 7B 參數本身的 GPU 顯存佔用。",
      "學習率是訓練階段的超參數，不會縮減模型參數量或降低推論顯存需求。"
    ]
  },
  {
    id: "MLA-Q28",
    domainId: "mla-d4",
    difficulty: "中",
    multiSelect: false,
    stem: "某企業的 SageMaker 線上推論端點在白天尖峰時流量是深夜離峰的 10 倍；同時，資料科學團隊經常在下班後忘記關閉 SageMaker Studio 裡的 GPU JupyterLab 執行個體，導致每月產生大量無謂帳單。架構師應結合哪兩項自動化治理機制？",
    options: [
      "以最大尖峰規格 24 小時固定部署 Endpoint，並每晚派值班工程師手動登入控制台關機。",
      "為 Endpoint 設定 Target Tracking Auto Scaling（以 `SageMakerVariantInvocationsPerInstance` 為指標動態擴縮），並透過 SageMaker Studio Lifecycle Configuration 自動偵測閒置關機（Auto-Shutdown）。",
      "把所有線上推論全部改成 SageMaker Batch Transform，並全面禁止資料科學家使用任何 GPU。",
      "改用 Amazon S3 Glacier 存放推論端點程式碼。"
    ],
    answers: [1],
    keywords: ["日夜流量相差 10 倍", "忘記關閉 Studio GPU 實例", "自動化成本治理"],
    summary: "SageMaker Endpoint 透過 Application Auto Scaling 監控 `SageMakerVariantInvocationsPerInstance` 自動彈性擴縮；SageMaker Studio 則搭配 Lifecycle Configuration（或 Idle Shutdown 擴充功能）自動關閉閒置的 Kernel/Space 避免浪費。",
    rationales: [
      "24 小時按最大尖峰配置會造成深夜 90% 算力浪費，且人工每日關機不可靠也不符合自動化最佳實踐。",
      "正確！Endpoint Auto Scaling 解決線上推論潮汐流量，Studio Idle Auto-Shutdown 解決開發環境忘記關機的浪費（MLA-C02 Task 4.2 經典考題）。",
      "Batch Transform 無法提供即時線上 API，全面禁止 GPU 則會直接癱瘓深度學習研發。",
      "S3 Glacier 是冷資料歸檔儲存，無法解決 GPU 運算執行個體閒置計費問題。"
    ]
  }
];
