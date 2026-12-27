window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.GUIDED = {
  glossary: [
    { term: "Region（區域）", aliases: ["Region", "ap-northeast-1", "us-east-1"], track: "SAA", plain: "AWS 在世界各地蓋的大型資料中心園區，例如「東京區 (ap-northeast-1)」、「美東區 (us-east-1)」。選離使用者越近的區域，連線越快。" },
    { term: "AZ (Availability Zone，可用區)", aliases: ["Multi-AZ", "AZ"], track: "SAA", plain: "同一個 Region 裡，彼此相距數十公里、獨立供電與獨立網路的不同棟機房大樓。把網站同時放 2 個 AZ（Multi-AZ），就算一棟停電網站也不會掛。" },
    { term: "EC2", aliases: ["EC2"], track: "SAA", plain: "雲端上租來的虛擬電腦（伺服器）。就像在 AWS 租一台 Windows 或 Linux 主機，用幾分鐘算幾分鐘錢。" },
    { term: "S3 (Simple Storage Service)", aliases: ["S3", "Bucket"], track: "SAA", plain: "容量無限大的雲端大倉庫（物件儲存），專門放圖片、影片、備份檔、訓練資料集與靜態網頁，耐用度高達 11 個 9。" },
    { term: "IAM", aliases: ["IAM", "Policy"], track: "SAA", plain: "AWS 的門禁卡管理系統。決定「誰（Principal）」可以對「哪個資源（Resource）」做「什麼動作（Action）」。" },
    { term: "IAM Role & STS", aliases: ["IAM Role", "STS", "AssumeRole"], track: "SAA", plain: "發給 EC2 或 Lambda 配戴的「臨時識別證」，背後由 STS（安全憑證服務）自動定期換發短期通行證，不用把帳號密碼寫死在程式碼裡。" },
    { term: "ARN (Amazon Resource Name)", aliases: ["ARN"], track: "SAA", plain: "每個 AWS 資源獨一無二的「門牌地址」（例如 `arn:aws:s3:::shop-photos/*`），寫 IAM 權限規則時用來精準指定對象。" },
    { term: "Explicit Deny / Implicit Deny & MFA", aliases: ["Explicit Deny", "Implicit Deny", "MFA", "Guardrail", "護欄"], track: "SAA", plain: "IAM 權限衝突黃金鐵律：Explicit Deny（明確拒絕）最大 ＞ Explicit Allow（明確允許）＞ Implicit Deny（沒寫一律預設拒絕）。MFA 是兩階段驗證（密碼＋手機動態碼）；Guardrail 是防違規的強制護欄。" },
    { term: "VPC (Virtual Private Cloud)", aliases: ["VPC"], track: "SAA", plain: "你在 AWS 裡圈出來的一塊「專屬私人社區網路」。外人沒經過你的同意進不來。" },
    { term: "Subnet（子網路）& Route Table（路由表）", aliases: ["Subnet", "Route Table", "路由表"], track: "SAA", plain: "Public Subnet 像「臨馬路的一樓店面」，Private Subnet 像「地下金庫」。Route Table 是社區指路牌，決定流量要導向大門（IGW）還是內網。" },
    { term: "Port 443 / HTTPS", aliases: ["443", "HTTPS", "TLS"], track: "SAA", plain: "加密網頁連線專用的門口編號（443 號門）。沒加密的 HTTP 是 80 號門；現在企業幾乎一律要求走安全的 HTTPS (443)。" },
    { term: "Security Group (SG) & SG Chaining", aliases: ["Security Group", "SG", "Chaining"], track: "SAA", plain: "裝在每台伺服器門口的「有狀態智慧門鎖」：放客人進門後回程自動放行。SG Chaining 則是三層架構中直接把「上一層的 SG ID」當來源白名單（alb-sg → app-sg → rds-sg），自動擴縮換 IP 也依然精準防護。" },
    { term: "NACL & Ephemeral Ports（臨時連接埠）", aliases: ["NACL", "Ephemeral", "臨時連接埠", "無狀態"], track: "SAA", plain: "NACL 是站在 Subnet 社區大門的「無狀態嚴格警衛」，可設 Allow/Deny 且進出分開檢查。伺服器回傳資料時會隨機使用 1024–65535 臨時連接埠，NACL 出站必須放行才收得到回應。" },
    { term: "NAT Gateway & IGW（Internet Gateway）", aliases: ["NAT Gateway", "Internet Gateway", "IGW", "Bastion"], track: "SAA", plain: "IGW 是讓 Public Subnet 雙向進出網際網路的大門；NAT Gateway 建在 Public Subnet，讓沒有公開 IP 的 Private Subnet 機器「單向出門下載更新」但擋住外人主動連入。Bastion Host 是傳統跳板機。" },
    { term: "PrivateLink（Interface Endpoint）vs. Gateway Endpoint", aliases: ["PrivateLink", "Interface Endpoint", "Gateway Endpoint", "Interface VPC Endpoint", "Gateway VPC Endpoint", "Interface EP"], track: "SAA", plain: "兩者都能讓私網不經公網連 AWS 服務：Gateway Endpoint（改路由表）僅支援 S3 與 DynamoDB，完全免費 ($0)；Interface Endpoint（基於 PrivateLink 在子網建私網網卡 ENI）支援 Bedrock、ECR、KMS 等服務，按小時與流量計費。" },
    { term: "Transit Gateway vs. VPC Peering（遞移性）", aliases: ["Transit Gateway", "VPC Peering", "遞移"], track: "SAA", plain: "VPC Peering 是兩點直連且「不具遞移性」（A 連 B、B 連 C 不代表 A 能連 C），數十個 VPC 兩兩直連管理會爆炸；Transit Gateway 是中心輻射樞紐（Hub-and-Spoke），集中串連數十上百個 VPC 與地端專線。" },
    { term: "AWS Direct Connect & IPSec VPN / MACsec", aliases: ["Direct Connect", "MACsec", "IPSec", "VPN"], track: "SAA", plain: "Direct Connect 是企業機房拉到 AWS 的實體專屬光纖（低延遲、穩頻寬），但「預設不加密」！法規要求加密時，必須在專線上疊加 Site-to-Site IPSec VPN 或 Layer 2 MACsec。" },
    { term: "ALB (Application Load Balancer) & NLB", aliases: ["ALB", "NLB", "Load Balancer"], track: "SAA", plain: "大樓一樓的「迎賓櫃檯」：ALB 專管 HTTP/HTTPS 網頁分流（Layer 7）；NLB 專管極低延遲 TCP/UDP 流量（Layer 4）並支援靜態 IP。" },
    { term: "CloudFront & OAC (Origin Access Control)", aliases: ["CloudFront", "OAC"], track: "SAA", plain: "CloudFront 是全球邊緣快取加速網路（CDN）；OAC 則是鎖死 S3 倉庫只允許 CloudFront 進出、禁止外人繞過直接連 S3 的門禁機制。" },
    { term: "AWS Global Accelerator & Anycast IP", aliases: ["Global Accelerator", "Anycast"], track: "SAA", plain: "提供 2 組全球固定不變的靜態 Anycast IP，走 AWS 全球骨幹專線加速 TCP 與 UDP 流量（如即時遊戲或防火牆白名單需求），不像 CloudFront 只支援 HTTP/HTTPS。" },
    { term: "Session（工作階段）& Sticky Sessions（黏性工作階段）", aliases: ["Session", "Sticky"], track: "SAA", plain: "Session 是網站記住「你已登入、購物車裝了什麼」的暫存狀態。Sticky Sessions 讓 ALB 把同一位訪客固定黏在同一台 EC2 上，一旦該機器關機購物車就消失！解法是把 Session 外移到 ElastiCache 或 DynamoDB。" },
    { term: "ElastiCache & DynamoDB（On-Demand vs. Provisioned）", aliases: ["ElastiCache", "DynamoDB", "PAY_PER_REQUEST", "On-Demand", "DAX"], track: "SAA", plain: "ElastiCache 是超快的記憶體快取（如 Redis）；DynamoDB 是全託管無伺服器 NoSQL 資料庫，On-Demand（PAY_PER_REQUEST）免預估容量按次付費，DAX 則是它的微秒級快取。" },
    { term: "Auto Scaling", aliases: ["Auto Scaling"], track: "SAA", plain: "自動加開或關閉收銀台的機制：流量暴增時自動多開幾台主機，離峰沒人時自動縮容幫你省錢。" },
    { term: "SQS（Standard vs. FIFO）& SNS Fan-out（扇出）", aliases: ["SQS", "FIFO", "SNS", "Fan-out"], track: "SAA", plain: "SQS 是排隊抽號碼牌佇列：Standard 吞吐高但不保嚴格順序；FIFO 保證「嚴格依序且絕不重複處理」（適合金融扣款）。SNS 搭多個獨立 SQS 稱為 Fan-out（扇出），一則通知同時分派給多個下游服務。" },
    { term: "Lambda（無伺服器函數）& ECS Fargate", aliases: ["Lambda", "Fargate"], track: "SAA", plain: "兩者都免管底層 EC2。Lambda 像隨叫隨到的跑腿員（單次執行上限僅 15 分鐘）；超過 15 分鐘的長任務應改用無伺服器容器 ECS on Fargate。" },
    { term: "AWS Batch & EC2 Spot Instances", aliases: ["AWS Batch", "Spot"], track: "SAA", plain: "AWS Batch 自動排程大規模批次運算；Spot Instances 是 AWS 閒置算力拍賣機，最高省 90%，但可能提前 2 分鐘通知回收，最適合具備 Checkpointing 的容錯任務。" },
    { term: "RDS / Aurora（Multi-AZ vs. Read Replica）", aliases: ["RDS", "Aurora", "Read Replica"], track: "SAA", plain: "AWS 代管的關聯式資料庫。Multi-AZ 是故障容錯備援（備援機不接查詢）；Read Replica 是唯讀副本（專門分攤報表查詢壓力）。Aurora 跨 3 AZ 存 6 份副本效能更高。" },
    { term: "Amazon Neptune（圖形資料庫）", aliases: ["Neptune"], track: "SAA", plain: "全託管「圖形資料庫（Graph Database）」，專門儲存並毫秒級查詢人際關係、反詐欺關聯網路、推薦圖譜這類多層錯綜複雜的連結。" },
    { term: "S3 儲存層級（One Zone-IA / Intelligent-Tiering / Glacier）", aliases: ["One Zone-IA", "Intelligent-Tiering", "Glacier", "Versioning"], track: "SAA", plain: "One Zone-IA 放「可重建、不常讀但需毫秒載入」省錢檔案；Intelligent-Tiering 自動移層專治「存取模式無法預測」；Glacier 放長期冷歸檔；Versioning 保留歷史版本防誤蓋誤刪。" },
    { term: "S3 Transfer Acceleration & Multipart Upload", aliases: ["Transfer Acceleration", "Multipart Upload"], track: "SAA", plain: "Transfer Acceleration 讓跨國用戶就近連上最近的 CloudFront 邊緣節點走 AWS 專線加速上傳；Multipart Upload 把數 GB 大檔切成多段平行上傳並支援斷點續傳。" },
    { term: "Shard（分片）", aliases: ["Shard"], track: "SAA", plain: "串流資料通道的「平行車道」單位。像 Kinesis Data Streams 需要自己預估並管理開幾條 Shard 承載每秒吞吐量；而全託管的 Amazon Data Firehose 完全免管 Shard、自動伸縮。" },
    { term: "Apache Parquet（欄式壓縮儲存格式）", aliases: ["Parquet"], track: "SAA", plain: "把橫列資料改按「直欄（Columnar）」壓縮儲存的大數據檔案格式。分析查詢只用到 100 欄裡的 3 欄時，引擎只掃那 3 欄即可，速度暴增且 Athena 掃描費大幅省下數倍。" },
    { term: "Schema（資料結構綱要）& Data Lake（資料湖）", aliases: ["Schema", "資料湖", "Data Lake"], track: "SAA", plain: "Data Lake（資料湖）是把各種原始檔案（JSON/CSV/日誌）統一先放進 S3 大池子；Schema 則是這批資料的「欄位說明書」（定義有哪些欄位名稱與資料型態）。" },
    { term: "Amazon Data Firehose", aliases: ["Data Firehose", "Firehose"], track: "SAA", plain: "完全無伺服器、免管理 Shard 的即時串流輸送帶，能接收每秒數萬筆感測器或日誌事件，免寫程式近即時轉成 Parquet 壓縮落地存進 S3。" },
    { term: "AWS Glue Crawler & Glue Data Catalog", aliases: ["Glue Crawler", "Data Catalog", "Glue"], track: "SAA", plain: "Glue Crawler 像自動書目掃描器，會定期掃描 S3 資料湖自動推斷欄位結構（Schema）與分區，並寫進統一的「Glue Data Catalog」資料目錄供 Athena 等查詢引擎直接查。" },
    { term: "Amazon Athena", aliases: ["Athena"], track: "SAA", plain: "免架設任何常駐資料庫，直接對存放在 S3 裡的 Parquet/CSV/JSON 檔案下標準 SQL 查詢的無伺服器分析引擎，只依實際掃描資料量（TB）計費。" },
    { term: "BI（商業智慧）& Amazon QuickSight", aliases: ["QuickSight", "BI"], track: "SAA", plain: "BI（Business Intelligence，商業智慧）是把龐大資料轉成主管一眼看懂的視覺化圖表與趨勢儀表板；Amazon QuickSight 是 AWS 全託管無伺服器 BI 儀表板服務。" },
    { term: "Apache Kafka", aliases: ["Kafka"], track: "SAA", plain: "常見的開源分散式即時事件串流系統，功能強大，但若在 EC2 上自行架設與維運（叢集擴縮、補丁、故障修復）人力負擔極重。" },
    { term: "異質資料庫遷移（Heterogeneous）& AWS SCT / DMS / CDC", aliases: ["異質", "SCT", "DMS", "CDC"], track: "SAA", plain: "不同資料庫引擎搬家（如 Oracle 轉 PostgreSQL）叫異質遷移：須先用 AWS SCT（結構轉換工具）轉語法，再用 AWS DMS 開啟 CDC（變更資料擷取，持續同步來源庫新寫入）達成近乎零停機切換。" },
    { term: "Pilot Light（引火燈災難復原）& RPO / RTO", aliases: ["Pilot Light", "RPO", "RTO"], track: "SAA", plain: "RPO 是「最多可容忍遺失幾分鐘資料」，RTO 是「故障後多久要恢復服務」。Pilot Light 讓備援區平時只保持核心資料庫即時同步（像瓦斯爐小小引火燈），災難發生再快速啟動應用層機器，兼顧低 RPO 與省費。" },
    { term: "Aurora Global Database & Route 53 Failover", aliases: ["Global Database", "Route 53", "Failover"], track: "SAA", plain: "Aurora Global Database 提供跨 Region 亞秒級資料庫複寫；Route 53 是 AWS 的 DNS 網域導航系統，搭配 Health Check 與 Failover Routing 可在主區故障時自動將流量切往備援區。" },
    { term: "AWS Secrets Manager & SSM Session / Parameter Store", aliases: ["Secrets Manager", "Parameter Store", "Session Manager"], track: "SAA", plain: "Secrets Manager 專管資料庫帳密並支援每 30 天自動輪換；SSM Parameter Store 適合放一般組態設定；SSM Session Manager 則可免開 SSH 22、免跳板機安全連線進 EC2。" },
    { term: "AWS CloudTrail & CloudWatch", aliases: ["CloudTrail", "CloudWatch"], track: "SAA", plain: "CloudTrail 像「監視器稽核紀錄」，專門記下誰在何時呼叫了哪個 AWS API；CloudWatch 則是「系統監控儀表板、警報與應用程式日誌庫」。" },
    { term: "AWS KMS（金鑰管理服務）& SSE-KMS", aliases: ["KMS", "SSE-KMS", "aws:kms"], track: "SAA", plain: "AWS 託管的加密金鑰保險箱。當檔案以 SSE-KMS 加密儲存時，應用程式除了 S3 讀取權限，還必須額外有 `kms:Decrypt` 解密權限才讀得到內容。" },
    { term: "Amazon Cognito", aliases: ["Cognito"], track: "SAA", plain: "面向數百萬外部消費者（B2C）的身份驗證服務：User Pools 管註冊與 Google/Apple 社交登入，Identity Pools 負責換發臨時 STS 憑證直存 S3/DynamoDB。" },
    { term: "Amazon FSx for Lustre & POSIX", aliases: ["FSx for Lustre", "Lustre", "POSIX", "EFS"], track: "SAA", plain: "POSIX 是 Linux 標準共用檔案系統介面；FSx for Lustre 是專為高效能運算（HPC）與多節點 GPU 深度學習打造的亞毫秒超高速平行檔案系統，原生無縫串連 S3。" },
    { term: "AWS EventBridge", aliases: ["EventBridge"], track: "SAA", plain: "AWS 的無伺服器「事件中樞神經」：用來把各種系統事件（如 CloudWatch 警報、Model Registry 核准通知）自動路由並觸發後續自動化流程（如 Pipeline 或 Lambda）。" },
    { term: "Checkpointing（檢查點／斷點續跑）", aliases: ["Checkpointing", "檢查點"], track: "SAA", plain: "像打電動的存檔點：長時間運算每隔幾分鐘自動存檔，就算 Spot 伺服器被回收中斷，換台機器也能從存檔點接著跑，不用重來。" },
    { term: "AWS Graviton", aliases: ["Graviton"], track: "SAA", plain: "AWS 自主研發的 ARM 架構省電高性價比處理器，通常比同級傳統 Intel/AMD EC2 更省錢高效。" },
    { term: "WORM (Write Once, Read Many)", aliases: ["WORM", "Object Lock"], track: "SAA", plain: "「寫入一次、禁止修改刪除」的防竄改機制（對應 S3 Object Lock），常用於滿足金融或法規長期保存稽核。" },
    { term: "JSON", aliases: ["JSON"], track: "SAA", plain: "用大括號 `{}` 與鍵值對 `\"key\": \"value\"` 寫成的標準文字格式，AWS 的 IAM 權限規則與 API 回應幾乎都用 JSON。" },
    { term: "Overfitting（過擬合）", aliases: ["Overfitting", "過擬合", "過度擬合"], track: "MLA", plain: "模型像「只會死背考古題的學生」：練習題考 99 分，一上考場換新題就只剩 60 分。解法是 Dropout、正則化、資料增強與早停。" },
    { term: "Data Leakage（資料洩漏）", aliases: ["Data Leakage", "資料洩漏"], track: "MLA", plain: "訓練時不小心讓模型偷看到測試集的統計資訊（例如先全體標準化再切分資料），導致考前模擬分數虛高、上線大崩壞。" },
    { term: "Stratified Split（分層抽樣）& SMOTE", aliases: ["Stratified", "SMOTE"], track: "MLA", plain: "Stratified Split 在切分訓練/測試集時維持相同正負樣本比例；SMOTE 透過合成相似樣本擴增極稀少的正樣本（且只能在訓練集上執行）。" },
    { term: "Precision vs. Recall", aliases: ["Precision", "Recall"], track: "MLA", plain: "Precision（精確率）= 抓出來的裡面有多少是真的（怕誤報）；Recall（召回率）= 所有真的裡面抓出多少（怕漏抓，如癌症篩檢）。" },
    { term: "SageMaker Clarify（偏見 CI / DPL 與 SHAP）", aliases: ["Clarify", "SHAP", "CI / DPL", "Pre-training Bias"], track: "MLA", plain: "訓練前可量化原始資料是否存在年齡/郵遞區號等族群偏見（CI、DPL 指標）；部署後透過 SHAP 值清楚算出每個特徵為單筆預測（如拒貸）貢獻了多少正負權重。" },
    { term: "CUDA OOM & Model Parallelism（FSDP）vs. Data Parallelism", aliases: ["OOM", "FSDP", "Model Parallelism", "Data Parallelism"], track: "MLA", plain: "CUDA OOM 是單張 GPU 顯存塞爆了！單卡放得下模型用 Data Parallelism（每張卡複製模型平分資料）；70B 超大模型單卡裝不下必用 Model Parallelism / FSDP 把權重切開分給多張 GPU 一起扛。" },
    { term: "SageMaker Debugger（梯度消失與 Loss NaN）", aliases: ["Debugger", "NaN", "梯度消失"], track: "MLA", plain: "監控深度學習訓練張量的救火工具：一旦抓到梯度消失（模型完全學不動）或 Loss 變 NaN（數值爆炸出錯），立刻自動停機止血省 GPU 錢。" },
    { term: "SageMaker Feature Store & Training-Serving Skew", aliases: ["Feature Store", "Training-Serving Skew"], track: "MLA", plain: "Training-Serving Skew 指離線訓練與線上推論算特徵的邏輯不一致導致預測走鐘；Feature Store 同時提供離線與線上統一特徵庫根治此問題。" },
    { term: "SageMaker Pipelines & Model Registry", aliases: ["Pipelines", "Model Registry", "ModelPackage", "ConditionStep"], track: "MLA", plain: "Pipelines 把資料處理、訓練、條件評估串成自動化 MLOps 流水線；Model Registry 則是模型版本庫與人工簽核台，標記 Approved 後即可自動觸發部署。" },
    { term: "SageMaker Model Monitor & Data Capture", aliases: ["Model Monitor", "Data Capture", "Model Quality", "Data Quality"], track: "MLA", plain: "Data Capture 錄下線上推論的輸入與輸出存到 S3；Model Monitor 的 Data Quality 比對輸入分佈抓 Data Drift（免真實標籤），Model Quality 則在拿到真實標籤後監控準度退化。" },
    { term: "Shadow Testing（影子測試）vs. A/B Testing", aliases: ["Shadow Testing", "影子測試", "A/B"], track: "MLA", plain: "Shadow Testing 把線上真實流量背景複製一份給新模型評估延遲與輸出，但絕不把新模型結果回傳給客戶（零業務風險）；A/B Testing 則會實際分一部分真實用戶體驗新模型。" },
    { term: "ECR（容器映像倉庫）& Network Isolation", aliases: ["ECR", "Network Isolation", "EnableNetworkIsolation"], track: "MLA", plain: "ECR 是存放私有 Docker 映像檔的倉庫；SageMaker 開啟 Network Isolation 會徹底切斷訓練容器對外連線（連 pip install 都不能用），須先把套件預先打包進私有 ECR 映像檔。" },
    { term: "RAG（檢索增強生成）& Bedrock Knowledge Bases", aliases: ["RAG", "Knowledge Bases", "OpenSearch"], track: "MLA", plain: "讓大型語言模型「開卷考」：Bedrock Knowledge Bases 自動把 S3 企業文件向量化存入 OpenSearch Serverless，回答前先查書再整理，免重訓又能附帶原文出處降低幻覺。" },
    { term: "Fine-Tuning & LoRA & Continued Pretraining", aliases: ["Fine-Tuning", "LoRA", "Continued Pretraining"], track: "MLA", plain: "Fine-Tuning 是把通用 AI 送去特訓班調整權重以固定語氣/格式；LoRA 只微調極少外掛參數最省顯存；Continued Pretraining 用海量無標註文獻重訓，成本最高。" },
    { term: "PII & Prompt Injection & Bedrock Guardrails", aliases: ["PII", "Prompt Injection", "Guardrails", "Invocation Logging"], track: "MLA", plain: "PII 是身分證/信用卡等個人機密；Prompt Injection 是惡意文字誘騙 AI 破戒。Bedrock Guardrails 統一遮罩 PII、擋違規主題與攻擊；Invocation Logging 記錄所有推論供稽核。" },
    { term: "Payload & Cold Start（冷啟動）", aliases: ["Payload", "Cold Start", "Asynchronous Inference", "Serverless Inference", "Batch Transform"], track: "MLA", plain: "Payload 是單次推論傳送的檔案大小；Cold Start 是縮容到 0 台後重新喚醒的延遲。大檔(>25MB)/長耗時(>60s)/GPU/縮至 0 選 Async Inference；離線整批跑選 Batch Transform。" },
    { term: "Ground Truth（真實標籤）& Data Drift（資料漂移）", aliases: ["Ground Truth", "Data Drift", "漂移"], track: "MLA", plain: "Ground Truth 是事後確認的真實答案（如客戶是否真的違約）；Data Drift 是線上輸入特徵分佈偏離訓練基準線（Baseline），免真實標籤即可偵測。" },
    { term: "SageMaker Inference Components", aliases: ["Inference Components"], track: "MLA", plain: "讓多個不同架構的大型 GPU 模型（如多個 LLM）共享同一組多 GPU 實例叢集，同時可獨立分配 GPU 資源與獨立擴縮，大幅提升 GPU 利用率。" },
    { term: "Quantization（模型量化）& Knowledge Distillation（蒸餾）", aliases: ["Quantization", "量化", "Distillation", "FP16", "INT8"], track: "MLA", plain: "壓縮大型模型降低推論顯存與延遲的技巧：Quantization 把權重精度從 FP16 降至 INT8/INT4 顯存直接砍半以上；Distillation 讓輕量小模型模仿大模型輸出。" },
    { term: "AWS Lake Formation（欄位級權限治理）", aliases: ["Lake Formation"], track: "MLA", plain: "S3 資料湖的精細權限治理中心，可在不複製多份檔案的前提下，針對不同團隊設定欄位級（Column-level）個資遮蔽權限。" },
    { term: "LLM 評測指標（ROUGE / BLEU / BERTScore / LLM-as-a-Judge）", aliases: ["ROUGE", "BLEU", "BERTScore", "LLM-as-a-Judge"], track: "MLA", plain: "ROUGE 衡量文本摘要覆蓋率（Recall）、BLEU 衡量機器翻譯精確率、BERTScore 衡量語意相似度；複雜的幻覺忠實度與語氣則用 Bedrock Model Evaluation 的「LLM-as-a-Judge」評分。" },
    { term: "託管 AI 服務（Textract / Comprehend / Rekognition / Polly）", aliases: ["Textract", "Comprehend", "Rekognition", "Polly"], track: "MLA", plain: "免自訓模型、開箱即用的託管 AI 服務：Textract 擷取掃描 PDF/發票的表格與表單鍵值；Comprehend 做文字 NLP 分析；Rekognition 做圖片/影片人臉物體辨識；Polly 做文字轉語音。" },
    { term: "SageMaker 內建演算法（XGBoost / DeepAR / Random Cut Forest）", aliases: ["XGBoost", "DeepAR", "Random Cut Forest"], track: "MLA", plain: "XGBoost 專精結構化表格分類/回歸；DeepAR 專精跨大量相關時間序列的銷量預測（含新品冷啟動）；Random Cut Forest 專精無監督異常點偵測。" },
    { term: "SageMaker AI", aliases: ["SageMaker"], track: "MLA", plain: "AWS 的一站式機器學習與深度學習工廠：從資料清理、GPU 訓練、調參數、上線部署到監控漂移全包。" },
    { term: "Amazon Bedrock", aliases: ["Bedrock"], track: "MLA", plain: "免管任何 GPU 伺服器，直接透過 Serverless API 呼叫各大旗艦基礎模型（如 Claude、Nova）並內建 RAG 與安全護欄的服務。" },
    { term: "AWS Inferentia2 (Inf2) / Trainium & Neuron SDK", aliases: ["Inferentia", "Inf2", "Trainium", "Neuron"], track: "MLA", plain: "AWS 自研深度學習降本晶片：Trainium (Trn1/Trn2) 專攻訓練降本；Inferentia2 (Inf2) 專攻高併發線上推論降本，兩者皆透過 AWS Neuron SDK 編譯加速。" },
    { term: "P95 Latency（第 95 百分位延遲）", aliases: ["P95", "Latency", "延遲"], track: "SAA", plain: "把 100 筆請求的反應時間從快到慢排序，第 95 筆的耗時就是 P95。相比「平均值」更能揪出少數嚴重卡頓的長尾請求（例如平均 40ms 但 P95 高達 1,500ms）。" },
    { term: "SLA（服務等級協議）與可用率（99.9%）", aliases: ["SLA", "Availability", "可用率"], track: "SAA", plain: "系統對客戶承諾的正常運作時間比例。99.9%（三個 9）代表一年最多只能停機約 8.7 小時；99.99%（四個 9）一年只能停機 52 分鐘，通常需跨多 AZ 才做得到。" },
    { term: "Failover（自動故障轉移）", aliases: ["Failover", "故障轉移", "Standby"], track: "SAA", plain: "當主機房（AZ-1a）的主資料庫或伺服器無預警當機時，系統自動把流量與連線無縫切換到另一棟機房（AZ-1b）的備援 Standby 節點，使用者幾乎感覺不到中斷。" },
    { term: "Chaos Injection（混沌故障注入）", aliases: ["Chaos", "Chaos Injection", "故障注入", "FIS"], track: "SAA", plain: "在正式災難發生前，主動對系統注入「機房斷電、資料庫斷線、流量暴衝」等真實故障來驗證容錯能力（AWS 對應服務為 AWS Fault Injection Service, FIS）。" },
    { term: "Throttling（限流 / 429 節流）", aliases: ["Throttling", "429", "限流", "Rate Limit"], track: "SAA", plain: "當請求速率超過後端配額（如 DynamoDB Provisioned WCU/RCU 或 Lambda 併發上限）時，AWS 會主動拒絕多餘請求並回傳 429 ThrottlingException 以保護系統不被打死。" },
    { term: "Ephemeral Port（短暫回程埠 1024–65535）", aliases: ["Ephemeral", "Ephemeral Port", "回程埠"], track: "SAA", plain: "用戶端連線到網站 443 埠時，自己電腦會隨機開一個 1024–65535 的短暫埠收回應。因 NACL 是無狀態（Stateless），Outbound 必須放行 1024–65535 否則回應封包會被擋死。" }
  ],

  SAA: [
    {
      id: "guide-saa-1",
      stepNum: 1,
      level: "Level 0 零基礎起步",
      title: "雲端是什麼？用「蓋百貨公司」秒懂 AWS 6 大積木",
      duration: "5 分鐘",
      story: "想像你要開一家全台灣最大的網路書店，自己買實體電腦放家裡太貴又怕停電。AWS 就像一個「超級租賃百貨園區」：你要電腦、倉庫、資料庫、門禁卡，全部按分鐘租就好，不用自己買硬體！",
      metaphors: [
        { icon: "🌏", name: "Region（區域）& AZ（可用區）", desc: "Region = 不同國家的機房園區（如東京區 ap-northeast-1）；AZ = 同園區裡分開供電的不同棟機房大樓，同時把網站放在 2 個 AZ（Multi-AZ）就不怕單棟停電！" },
        { icon: "💻", name: "EC2（雲端虛擬電腦）", desc: "在雲端租來的 Linux / Windows 主機，可以自由安裝程式來跑你的網站或後端服務。" },
        { icon: "📦", name: "S3（雲端大倉庫）", desc: "容量無限大的物件儲存空間，放商品圖片、影片、備份檔最便宜安全（耐用度達 11 個 9）。" },
        { icon: "🗄️", name: "RDS（託管關聯式資料庫）", desc: "AWS 幫你顧好備份與系統更新的關聯式資料庫（如 MySQL / PostgreSQL），用來存會員資料與訂單。" },
        { icon: "🪪", name: "IAM（門禁權限系統）", desc: "門禁卡管理室，精細控制「誰」可以對「哪個 AWS 資源」做「什麼動作」。" },
        { icon: "🏘️", name: "VPC（私人社區網路）", desc: "你在 AWS 雲端圍起來的專屬私人網路，把重要伺服器與資料庫保護在裡面。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：幫新創電商挑出正確的 AWS 積木",
        instruction: "請閱讀需求並憑觀念選出最合適的 AWS 服務或架構設計（選項不含提示，按驗證後顯示解析）：",
        items: [
          {
            prompt: "1. 網站有 50 萬張商品圖片與宣傳影片需要長期存放",
            options: ["Amazon RDS", "Amazon S3", "Amazon EC2", "AWS IAM"],
            answer: 1,
            explain: "圖片、影片等非結構化檔案最適合放在容量無限大、耐用度達 11 個 9 的 Amazon S3！"
          },
          {
            prompt: "2. 需要租用一台 Linux 虛擬主機，完整安裝自訂作業系統套件與後端程式",
            options: ["Amazon S3", "Amazon VPC", "Amazon EC2", "Amazon RDS"],
            answer: 2,
            explain: "需要租用完整作業系統與運算主機時，核心服務就是 Amazon EC2。"
          },
          {
            prompt: "3. 老闆想限制實習生「只能檢視報表，不能刪除任何公司雲端資源」",
            options: ["AWS IAM", "Amazon VPC", "Amazon EC2", "Amazon S3"],
            answer: 0,
            explain: "管理帳號權限與細粒度存取控制，全部由 AWS IAM 負責。"
          },
          {
            prompt: "4. 網站要避免單一機房大樓停電就整個中斷服務，應採用哪種部署方式？",
            options: [
              "將所有運算與資料庫集中部署在單一 Availability Zone",
              "將伺服器分散部署在同一個 Region 的多個 Availability Zone",
              "將 EC2 升級為單台最高規格實例",
              "將所有檔案改存到單台 EC2 本機硬碟"
            ],
            answer: 1,
            explain: "跨多可用區（Multi-AZ）部署可確保單一機房停電或硬體故障時，其他可用區仍能持續提供服務。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：將網站同時部署在東京區（ap-northeast-1）的 2 個不同 AZ，最主要目的是什麼？",
        options: [
          "降低一半的 EC2 運算費用",
          "提升高可用性與容錯能力，避免單一機房故障造成服務中斷",
          "讓不同國家的使用者存取速度自動變快",
          "取代 IAM 權限控管機制"
        ],
        answer: 1,
        explain: "答對了！跨 Multi-AZ 的核心目的就是消除單點故障，確保單一機房出事時服務不中斷。"
      },
      nextTip: "你已經掌握雲端最核心的 6 塊積木了！下一關我們直接動手修改你的第一張「IAM 門禁卡」規則。"
    },
    {
      id: "guide-saa-2",
      stepNum: 2,
      level: "Level 0 零基礎起步",
      title: "親手發放第一張門禁卡：搞懂 IAM 最小權限原則",
      duration: "6 分鐘",
      story: "在真實公司裡，新手最容易犯的錯就是把萬能權限（s3:*）隨便發給每個人，或把帳號金鑰（Access Key）寫死在程式碼裡！AWS 安全第一課叫「最小權限原則（Least Privilege）」——只給完成工作剛剛好的權限。",
      metaphors: [
        { icon: "🚦", name: "Effect（允許或拒絕）", desc: "只有兩種：Allow（放行）或 Deny（禁止）。記得鐵律：只要碰到任何一條明確禁止（Explicit Deny），其他所有 Allow 全部作廢！" },
        { icon: "🎬", name: "Action（能做的動作）", desc: "指定能呼叫哪些 AWS 動作，例如 s3:GetObject（讀取檔案）、s3:PutObject（上傳）、s3:DeleteObject（刪除）；星號 s3:* 代表全部動作。" },
        { icon: "🎯", name: "Resource & ARN（門牌地址）", desc: "ARN 是每個 AWS 資源的專屬門牌（例如 arn:aws:s3:::shop-photos/* 代表該資料夾內的所有檔案；只寫 * 代表整個公司所有資源）。" },
        { icon: "🪪", name: "IAM Role（伺服器識別證）& STS", desc: "EC2 程式要讀 S3 時，絕不把 IAM User 的長期 Access Key 或最高權限的 Root Account 憑證寫在程式裡，也不該對所有人（Principal: \"*\"）公開！正解是掛載 IAM Role，由 STS（安全憑證服務）自動定時核發短期臨時通行證。" }
      ],
      practice: {
        type: "mini-iam",
        title: "🛠️ 馬上動手做：配置符合最小權限的 IAM Policy",
        instruction: "請調整下方 3 個純 AWS 欄位設定，使實習生「只能讀取 `shop-photos/*` 內的商品圖片」，且無法刪除檔案、也無法存取 `hr-salary/*`：",
        targetBucket: "arn:aws:s3:::shop-photos/*",
        fields: [
          {
            id: "effect",
            label: "1. Effect",
            options: ["Allow", "Deny"],
            initial: "Allow",
            answer: "Allow"
          },
          {
            id: "action",
            label: "2. Action",
            options: ["s3:*", "s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
            values: ["s3:*", "s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
            initial: "s3:*",
            answer: "s3:GetObject"
          },
          {
            id: "resource",
            label: "3. Resource",
            options: ["*", "arn:aws:s3:::hr-salary/*", "arn:aws:s3:::shop-photos/*", "arn:aws:s3:::shop-photos"],
            values: ["*", "arn:aws:s3:::hr-salary/*", "arn:aws:s3:::shop-photos/*", "arn:aws:s3:::shop-photos"],
            initial: "*",
            answer: "arn:aws:s3:::shop-photos/*"
          }
        ]
      },
      quiz: {
        question: "過關確認題：一台 EC2 網頁伺服器需要從 S3 讀取商品圖片，最符合 AWS 安全最佳實踐的授權方式為何？",
        options: [
          "建立 IAM User 並將 Access Key 寫入 EC2 的環境變數設定檔",
          "將 S3 Bucket Policy 開放給所有存取對象（Principal: \"*\"）唯讀",
          "建立具備 S3 讀取權限的 IAM Role 並附加（Attach）至該 EC2 實例",
          "使用 AWS Root Account 最高管理員憑證進行 API 驗證"
        ],
        answer: 2,
        explain: "完全正確！掛載 IAM Role 後，AWS 會透過 STS 自動提供短期臨時憑證，完全無須手動管理或硬編碼長期金鑰。"
      },
      nextTip: "做得超棒！你已經看懂 IAM JSON 的結構了（之後去「實作沙盒 → IAM 除錯器」就能直接手寫 JSON）。下一關我們來蓋私人社區網路 VPC！"
    },
    {
      id: "guide-saa-3",
      stepNum: 3,
      level: "Level 0 → 1 網路入門",
      title: "蓋一座私人社區（VPC）：分清楚公開區、私密區與兩層防火牆",
      duration: "7 分鐘",
      story: "把 AWS 的 VPC 當成「一棟有圍牆的社區大樓」就秒懂了：馬路進來的客人只能走到一樓店面（Public Subnet），絕不能讓陌生人直接闖進地下金庫（Private Subnet 放資料庫）。",
      metaphors: [
        { icon: "🚪", name: "Internet Gateway (IGW) 與路由表", desc: "IGW 是社區連通外部網際網路的大門。Route Table（路由表，就像社區指路牌）把所有外網流量（0.0.0.0/0）指向 IGW，這個區域才能對外連線。" },
        { icon: "🏪", name: "Public vs. Private Subnet（一樓店面 vs. 地下金庫）", desc: "Public Subnet 放需要面對外部訪客的入口（如迎賓分流器 ALB、NAT Gateway）；Private Subnet 放資料庫（RDS）與核心程式，不配公開 IP，外網無法直連。" },
        { icon: "🔐", name: "Security Group (門鎖) vs. NACL (社區警衛)", desc: "SG 裝在伺服器門口：有狀態（放客人進來，回程自動放行）、僅支援 Allow。NACL 站在子網路大門：同時支援 Allow 與黑名單 Deny，但因為無狀態（Stateless），進門放行 HTTPS 443 後，出站也必須放行回程用的「臨時連接埠（Ephemeral Ports 1024–65535）」，否則網頁回應會被擋掉！" },
        { icon: "🚇", name: "NAT Gateway vs. VPC Endpoint（私網直達通道）", desc: "NAT Gateway 讓私網機器單向連外網下載更新（但會收每小時與每 GB 流量費）；若只是要私網存取 S3 或 DynamoDB，使用 Gateway VPC Endpoint 可走 AWS 內部骨幹直連、全程不經公網且完全免費（Interface Endpoint 則是給其他 AWS 服務用的付費私網通道）。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：社區網路架構與安全實戰判斷",
        instruction: "請依剛學到的 VPC 觀念獨立判斷，選出正確元件（不提供任何括號提示）：",
        items: [
          {
            prompt: "1. 存放所有客戶個資與交易紀錄的 RDS 資料庫，應該部署在下列哪個位置？",
            options: ["Public Subnet", "Private Subnet", "Internet Gateway", "Amazon CloudFront"],
            answer: 1,
            explain: "資料庫必須部署在 Private Subnet，不配置公開 IP，只允許內部應用程式透過 Security Group 連線。"
          },
          {
            prompt: "2. 負責承接網際網路訪客 HTTPS 流量的對外 Application Load Balancer (ALB)，應部署在哪裡？",
            options: ["Private Subnet", "S3 Gateway Endpoint", "Public Subnet", "AWS Direct Connect"],
            answer: 2,
            explain: "對外服務（Internet-facing）的 ALB 必須部署在具備 Internet Gateway 路由的 Public Subnet。"
          },
          {
            prompt: "3. 安全團隊要明確「封鎖（Deny）」來自特定惡意 IP 網段的子網路流量，應使用哪項機制？",
            options: ["Security Group", "Network ACL (NACL)", "NAT Gateway", "Internet Gateway"],
            answer: 1,
            explain: "Security Group 只支援 Allow 規則無法 Deny；明確封鎖特定 IP 必須在 Subnet 層用 NACL（或 L7 用 AWS WAF）。"
          },
          {
            prompt: "4. Private Subnet 裡的程式要存取 Amazon S3，要求「全程不經過公網」且「網路費用最低（$0）」，應配置哪項元件？",
            options: [
              "NAT Gateway",
              "Internet Gateway",
              "S3 Interface VPC Endpoint",
              "S3 Gateway VPC Endpoint"
            ],
            answer: 3,
            explain: "S3 Gateway VPC Endpoint 透過 Route Table 走 AWS 骨幹私網直連 S3，無每小時費與流量費；NAT Gateway 與 Interface Endpoint 皆會產生費用。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：管理員在 Public Subnet 的 NACL 入站（Inbound）放行了 TCP 443，但外部用戶仍無法收到網頁回應，最可能遺漏哪項設定？",
        options: [
          "未在 NACL 出站（Outbound）放行臨時連接埠（Ephemeral Ports 1024–65535）",
          "未將資料庫移至 Public Subnet",
          "未在 Security Group 設定 Deny 規則",
          "未替 EC2 建立 NAT Gateway"
        ],
        answer: 0,
        explain: "答對了！NACL 是無狀態（Stateless）防火牆，除了入站放行 443，出站也必須放行 1024–65535 讓回應封包回傳給用戶端。"
      },
      nextTip: "你剛搞懂了 AWS 最核心的 VPC 網路觀念！待會可去「實作沙盒 → VPC 封包追蹤實驗室」親自驗證封包路徑。"
    },
    {
      id: "guide-saa-4",
      stepNum: 4,
      level: "Level 1 核心實戰",
      title: "S3 省錢大作戰：幫不同檔案挑對「儲藏室」",
      duration: "6 分鐘",
      story: "把所有檔案都放進最貴的 S3 Standard 就像把十年前的舊發票擺在公司黃金地段辦公桌上！學會區分 S3 各儲存層級、Lifecycle 自動搬移規則以及加密安全，就能穩拿 S3 高頻考題。",
      metaphors: [
        { icon: "🖥️", name: "S3 Standard（常用熱資料）", desc: "高頻率存取的熱資料（網站素材、即時分析），毫秒讀取、跨多 AZ 備援。" },
        { icon: "🤖", name: "S3 Intelligent-Tiering（智慧自動調層）", desc: "存取頻率未知或忽高忽低的資料，系統自動在熱/冷/歸檔層間搬移省錢，且不收檢索費。" },
        { icon: "📦", name: "S3 Standard-IA / One Zone-IA（不常存取）", desc: "30 天以上很少看但需要時必須毫秒取回；若資料壞了可隨時重建（像圖片縮圖），用 One Zone-IA（單 AZ）比 Standard-IA 再省 20%。" },
        { icon: "🏦", name: "S3 Glacier 系列（長期歸檔金庫）", desc: "Instant Retrieval（毫秒讀）、Flexible Retrieval（等幾分鐘~數小時）、Deep Archive（全 AWS 最便宜、等 12–48 小時取回、適合法規保存 7–10 年）。" },
        { icon: "♻️", name: "S3 Lifecycle 與常見進階功能", desc: "Lifecycle Policy 會自動依天數轉移儲存層級（Transition）與到期刪除（Expiration）；其他容易混淆的功能：Transfer Acceleration 管全球加速上傳、Cross-Region Replication (CRR) 管跨區自動複寫、Object Lock 管防竄改（WORM：寫入一次後禁止修改刪除）。" },
        { icon: "🔒", name: "S3 傳輸加密（HTTPS）vs. 靜態加密（SSE）vs. 版本控制", desc: "① 強制 HTTPS（傳輸中加密）：在 S3 倉庫大門公告（Bucket Policy）用條件 aws:SecureTransport（true=HTTPS, false=HTTP），必須寫 Effect: Deny 擋掉 false（只寫 Allow 擋不住已有 IAM 權限的 HTTP 請求！）。② SSE-S3 / SSE-KMS 是「存進硬碟後的靜態加密」，不會阻擋 HTTP 連線。③ Versioning（保留歷史版本）與 MFA Delete（刪除須輸驗證碼）是防誤刪，與強制 HTTPS 無關。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：幫公司 4 種檔案挑選最合適的 S3 設定",
        instruction: "依業務需求挑出最適合的 S3 儲存層級或功能：",
        items: [
          {
            prompt: "1. 研究團隊的檔案存取頻率完全無法預測，有時每天被大量讀取、有時數月無人存取",
            options: ["S3 Standard-IA", "S3 Glacier Instant Retrieval", "S3 Intelligent-Tiering", "S3 One Zone-IA"],
            answer: 2,
            explain: "存取模式不確定或會劇烈變化時，S3 Intelligent-Tiering 會自動調層且無檢索費。"
          },
          {
            prompt: "2. 網站自動生成的商品縮圖（若遺失可由原圖重新生成），30 天後極少存取但需要時必須毫秒載入",
            options: ["S3 Standard", "S3 One Zone-IA", "S3 Glacier Deep Archive", "S3 Glacier Flexible Retrieval"],
            answer: 1,
            explain: "不常存取＋毫秒讀取＋可重新產生的非關鍵資料，選 S3 One Zone-IA 成本最低。"
          },
          {
            prompt: "3. 財務稽核檔案依法規需保存 7 年，幾乎不會存取，偶爾查帳可等待 12 小時取回，要求最低儲存成本",
            options: ["S3 Standard-IA", "S3 Glacier Instant Retrieval", "S3 Intelligent-Tiering", "S3 Glacier Deep Archive"],
            answer: 3,
            explain: "多年法規歸檔、可接受 12 小時取回且追求最低成本 → S3 Glacier Deep Archive。"
          },
          {
            prompt: "4. 希望檔案滿 30 天自動轉移至冷儲存、滿 7 年自動刪除，應啟用哪項 S3 功能？",
            options: ["S3 Transfer Acceleration", "S3 Cross-Region Replication", "S3 Lifecycle Policy", "S3 Object Lock"],
            answer: 2,
            explain: "S3 Lifecycle Policy 專責設定自動轉移儲存層級（Transition）與到期刪除（Expiration）。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：合規要求 S3 Bucket 僅允許透過加密的 HTTPS 傳輸資料、拒絕任何 HTTP 連線，應在 Bucket Policy 加入什麼設定？",
        options: [
          "設定 Effect: Allow 並搭配條件 aws:SecureTransport 為 true",
          "設定 Effect: Deny 並搭配條件 aws:SecureTransport 為 false",
          "將 Bucket 預設加密改為 SSE-S3 即可自動阻擋 HTTP",
          "開啟 S3 Versioning 與 MFA Delete"
        ],
        answer: 1,
        explain: "必須用 Explicit Deny 搭配 `aws:SecureTransport: false`！只寫 Allow 無法阻止擁有 IAM Allow 的使用者改用 HTTP 連線。"
      },
      nextTip: "S3 核心你已經全部通關了！下一關來學怎麼讓網站遇到雙 11 流量暴增也不會當機。"
    },
    {
      id: "guide-saa-5",
      stepNum: 5,
      level: "Level 1 架構升級",
      title: "網站爆紅不當機：負載平衡、排隊解耦與無狀態化",
      duration: "7 分鐘",
      story: "想像一家爆紅拉麵店：如果只有 1 個店員同時收錢、煮麵、洗碗，來 50 個客人店就癱瘓了！雲端高可用架構的精髓就是「分流＋排隊解耦＋把登入狀態外移＋分擔資料庫查詢」。",
      metaphors: [
        { icon: "💁", name: "ALB（迎賓分流）+ Auto Scaling（自動增減機）", desc: "ALB 把 HTTP/HTTPS 訪客平均分派給多台 EC2（若需處理 TCP/UDP 或固定 IP 則用 NLB）；Auto Scaling 依流量自動加開或縮減 EC2。" },
        { icon: "🛒", name: "Session（登入狀態）& 為什麼 Sticky Sessions 救不了縮容", desc: "Session 是網站記住「你已登入、購物車裝了什麼」的暫存資料。若存在 EC2 本機並開 Sticky Sessions（讓 ALB 把同個用戶固定黏在同一台 EC2），一旦 Auto Scaling 縮容關掉那台機器，用戶就會立刻被登出！正解是把 Session 抽離到外部共用的 ElastiCache（記憶體快取）或 DynamoDB（NoSQL 資料庫），讓網站變無狀態（Stateless）。" },
        { icon: "🗄️", name: "RDS Multi-AZ（容錯）vs. Read Replica（分擔查詢）", desc: "Multi-AZ 像備用發電機：主資料庫壞了才自動接手，平常「不接受」任何讀取查詢；如果報表查詢太多把資料庫操爆，必須開 Read Replica（唯讀副本）來分擔查詢流量！" },
        { icon: "🎟️", name: "SQS（排隊佇列）& SNS + SQS Fan-out（一對多扇出）", desc: "SQS 吸收突發流量讓前後端解耦；要求「嚴格照順序且絕不重複處理」要選 SQS FIFO。若一筆事件要同時通知多個不同速度的下游服務且不可漏訊，用 SNS 廣播扇出（Fan-out）推送給各服務專屬的 SQS 佇列。" },
        { icon: "⏱️", name: "AWS Lambda（上限 15 分鐘）vs. ECS on Fargate", desc: "兩者都是無伺服器（免管底層 EC2），但 Lambda 單次執行最長只有 15 分鐘（API Gateway 整合上限 29 秒）；像 45 分鐘轉檔這種長任務，必須改用無伺服器容器 ECS on Fargate 或 AWS Batch！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：搶救雙 11 崩潰電商的 4 個緊急危機",
        instruction: "你是值班架構師，請針對 4 個線上情境挑出正確 AWS 解決方案：",
        items: [
          {
            prompt: "1. Auto Scaling 縮減 EC2 實例後，正在購物的用戶突然被登出且購物車清空",
            options: [
              "在 ALB 開啟 Sticky Sessions",
              "將 Session 狀態抽離至 Amazon ElastiCache (Redis) 或 DynamoDB",
              "將 ALB 更換為 Network Load Balancer",
              "替 EC2 加大 EBS 磁碟容量"
            ],
            answer: 1,
            explain: "Sticky Sessions 只是把用戶固定黏在單一 EC2，當該 EC2 被縮容終止時本機 Session 依然會消失；把狀態外移至 ElastiCache/DynamoDB 才是無狀態化正解。"
          },
          {
            prompt: "2. 財務部月底跑大量分析報表查詢，把主 RDS MySQL 資料庫 CPU 衝到 99% 影響前台下單",
            options: [
              "開啟 RDS Multi-AZ 並把報表指向備援機",
              "建立 RDS Read Replica 並將報表查詢指向 Read Replica",
              "將 RDS 網路移至 Public Subnet",
              "關閉 RDS 自動備份功能"
            ],
            answer: 1,
            explain: "RDS Multi-AZ 備援機不接受讀取流量！分擔讀取壓力必須使用 Read Replica。"
          },
          {
            prompt: "3. 金融扣款系統必須嚴格依照交易順序處理，且絕對不可因重試發生重複扣款",
            options: [
              "Amazon SQS Standard",
              "Amazon SNS Standard",
              "Amazon SQS FIFO",
              "Amazon EventBridge"
            ],
            answer: 2,
            explain: "SQS FIFO 提供嚴格先進先出排序與 5 分鐘內的恰好一次（Exactly-once）去重處理。"
          },
          {
            prompt: "4. 一段影片轉檔程式單次需執行 45 分鐘，且團隊希望無須管理底層 EC2 伺服器",
            options: [
              "AWS Lambda",
              "Amazon API Gateway",
              "Amazon ECS on AWS Fargate",
              "Amazon CloudFront Functions"
            ],
            answer: 2,
            explain: "AWS Lambda 單次上限為 15 分鐘，45 分鐘的無伺服器容器任務應選 ECS on Fargate（或 AWS Batch on Fargate）。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：單一影片上傳事件需同時觸發「轉檔」、「產生縮圖」、「內容審核」三個獨立微服務，且任一下游暫時維修時不得遺失通知，最佳架構為何？",
        options: [
          "將事件寫入單一 SQS Queue，由三個服務共用輪流拉取",
          "由 SNS Topic 扇出（Fan-out）推送至三個各自的 SQS Queue，各服務獨立消費",
          "由三個服務每分鐘定期呼叫 S3 ListObjects 檢查新檔案",
          "在 EC2 上用 crontab 定時同步目錄"
        ],
        answer: 1,
        explain: "滿分！SNS 負責一對多複製訊息，各下游服務擁有獨立 SQS 佇列緩衝，維修恢復後繼續消費不漏單。"
      },
      nextTip: "你已經學會 SAA-C03 最核心的高可用與解耦架構！最後一關來學「運算計費最佳化」就正式畢業進攻模擬考！"
    },
    {
      id: "guide-saa-6",
      stepNum: 6,
      level: "Level 1 → 準備上考場",
      title: "精打細算大師：EC2 計費省錢法與傳輸降本",
      duration: "5 分鐘",
      story: "AWS 架構師考試最後一塊拼圖（佔 20%）就是「幫公司挑對計費與傳輸架構」。熟記四種計費模式與減少流量費的技巧，成本題就能穩拿滿分！",
      metaphors: [
        { icon: "🎫", name: "On-Demand（隨開隨停原價）& Dedicated Hosts（獨佔實體機）", desc: "On-Demand 適合短期不可中斷或突發測試；Dedicated Hosts 是整台實體伺服器包下來（通常為了符合特殊軟體授權或法規隔離，最貴）。" },
        { icon: "💳", name: "Compute Savings Plans vs. Reserved Instances (RI)", desc: "承諾 1 或 3 年穩定用量換大折扣。Standard RI 與 EC2 Instance Savings Plans 會綁定特定機型；只有 Compute Savings Plans 最彈性，未來想從 Intel 換成 AWS Graviton（AWS 自研省電 ARM 晶片）或遷移到 Fargate/Lambda 都能繼續打折！" },
        { icon: "⚡", name: "EC2 Spot Instances & Checkpointing（斷點存檔）", desc: "Spot 是 AWS 閒置算力特價出清（最高省 90%），回收前會提前 2 分鐘通知。只要程式具備 Checkpointing（像打電動定時存檔，中斷可接續跑），拿來跑夜間轉檔或批次運算最省錢！" },
        { icon: "🌍", name: "Amazon CloudFront（全球邊緣快取）與省傳輸費", desc: "CloudFront 把熱門圖片快取在離全球用戶最近的邊緣節點，大幅減少回到原本 S3 倉庫抓取（減少回源）並降低對外傳輸費；私網存取 S3 則別忘了第 3 關學的免費 S3 Gateway VPC Endpoint！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 結業實作：幫 CFO 最佳化 3 項雲端成本",
        instruction: "請為以下 3 個情境挑出最具成本效益的 AWS 方案：",
        items: [
          {
            prompt: "1. 每晚執行的大量影片轉檔批次任務，具備 Checkpointing 斷點續跑能力，只要隔天早上完成即可",
            options: ["EC2 On-Demand Instances", "EC2 Dedicated Hosts", "EC2 Spot Instances", "3 年期 All Upfront Reserved Instances"],
            answer: 2,
            explain: "可中斷且具 Checkpointing 的夜間批次任務，使用 EC2 Spot Instances 最高可省下 90% 費用。"
          },
          {
            prompt: "2. 24/7 穩定運行的核心服務，明年計畫逐步將部分 Intel EC2 改為 ARM Graviton 並遷移一半至 AWS Fargate",
            options: [
              "Standard Reserved Instances",
              "EC2 Instance Savings Plans",
              "Compute Savings Plans",
              "EC2 Spot Instances"
            ],
            answer: 2,
            explain: "Compute Savings Plans 不綁定單一 EC2 機型或 CPU 架構，且自動涵蓋遷移後的 AWS Fargate！"
          },
          {
            prompt: "3. 全球使用者每天重複直接從 S3 下載同一批高畫質海報，導致 S3 出口資料傳輸帳單暴增",
            options: [
              "開啟 S3 Versioning",
              "在 S3 前方部署 Amazon CloudFront",
              "建立 NAT Gateway",
              "將 S3 轉換為 S3 One Zone-IA"
            ],
            answer: 1,
            explain: "CloudFront 在全球邊緣節點快取熱門檔案，減少回源並大幅降低對外網路傳輸費。"
          }
        ]
      },
      quiz: {
        question: "結業確認題：一家公司的 Private Subnet EC2 透過 NAT Gateway 每月存取 80 TB 的 S3 資料導致網路帳單暴增，最直接有效的省錢改法是？",
        options: [
          "建立 S3 Gateway VPC Endpoint 並關聯至 Private Subnet 的 Route Table",
          "將所有 EC2 移動到 Public Subnet 並配置 Elastic IP",
          "將 NAT Gateway 更換成多台 NAT Instance",
          "關閉 S3 伺服器端加密以減少封包大小"
        ],
        answer: 0,
        explain: "太棒了！改走 S3 Gateway VPC Endpoint 後，原本 NAT Gateway 每 GB 的資料處理費直接歸零且更安全！"
      },
      nextTip: "🎉 恭喜完成 SAA-C03 零基礎實戰營全部 6 關！你現在可以自信地進攻「實作沙盒」、「閃卡對照表」與「模擬考」囉！"
    }
  ],

  MLA: [
    {
      id: "guide-mla-1",
      stepNum: 1,
      level: "Level 0 ML 入門",
      title: "資料準備防雷課：別讓 AI「偷看答案」與選對評分標準",
      duration: "6 分鐘",
      story: "訓練 AI 模型就像教學生準備大考：如果把測試集的統計資訊混進訓練集，考前分數全是假的！另外，在極端不平衡資料（如盜刷佔 0.2%）中，只看 Accuracy（整體答對率）會完全誤判模型好壞。",
      metaphors: [
        { icon: "✂️", name: "防止 Data Leakage（資料洩漏）", desc: "一定要先用 Stratified Split（分層抽樣：維持訓練集與測試集的正負比例一致）切分資料，接著標準化（StandardScaler）與 SMOTE（針對稀少正樣本合成新樣本）一律只能在訓練集上 fit（計算標準），再 transform 套用到測試集！" },
        { icon: "🏪", name: "SageMaker Feature Store（統一特徵倉庫）", desc: "如果資料科學家用 Python 算訓練特徵、工程師上線用 Java 重寫，很容易產生細微落差（Training-Serving Skew）。Feature Store 同時供應 Offline Store（訓練）與 Online Store（即時推論），徹底消除落差。" },
        { icon: "🎯", name: "分類指標：Precision / Recall / PR-AUC", desc: "怕誤報（False Positive）看 Precision；怕漏抓（False Negative，如癌症篩檢或盜刷）看 Recall；極端不平衡分類看 PR-AUC 或 F1（注意：RMSE 與 R-Squared 是預測數值的回歸指標，不適用於分類）。" },
        { icon: "🌊", name: "SageMaker Fast File Mode（串流讀大檔）", desc: "當 S3 訓練資料高達數 TB 時，傳統 File Mode 要先把整包下載到本地磁碟（EBS）常耗時數小時甚至爆空間；Fast File Mode 直接把 S3 串流進訓練容器，秒速開訓！" },
        { icon: "⚖️", name: "SageMaker Clarify（偏見檢查與可解釋性）", desc: "在訓練模型之前就能檢查原始資料集的族群偏見（CI 類別不平衡度 / DPL 正向結果落差），訓練後也能算出 SHAP 值（量化每個欄位對單筆預測的加分/扣分權重）。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：ML 資料準備與評估指標實戰",
        instruction: "請憑觀念選出每個 ML 工程情境的正確解法：",
        items: [
          {
            prompt: "1. 防止資料洩漏（Data Leakage），切分資料與 StandardScaler 標準化的正確順序是？",
            options: [
              "先對全體資料集做 StandardScaler fit，再切分 Train 與 Test",
              "先切分 Train 與 Test，再只對 Train 做 fit 並 transform 至 Test",
              "僅對 Test 資料集做 StandardScaler fit",
              "先對全體資料做 SMOTE 再切分"
            ],
            answer: 1,
            explain: "永遠先切分資料集，所有統計 fit 與過採樣都只能在 Train Set 上執行，否則測試集資訊會外洩。"
          },
          {
            prompt: "2. 信用卡盜刷樣本僅佔全部交易 0.2%，需要衡量模型在不平衡資料下的真實偵測力，應優先看哪項指標？",
            options: ["Accuracy", "RMSE", "PR-AUC 與 Recall", "R-Squared"],
            answer: 2,
            explain: "極端不平衡分類中全猜正常交易就有 99.8% Accuracy；應看 PR-AUC、Recall 與 F1-Score（RMSE/R² 是回歸指標）。"
          },
          {
            prompt: "3. 離線訓練用 Python 計算特徵、線上推論用 Java 重寫造成特徵落差（Training-Serving Skew），最佳 AWS 服務是？",
            options: ["AWS DataSync", "Amazon Athena", "SageMaker Feature Store", "Amazon Glacier"],
            answer: 2,
            explain: "SageMaker Feature Store 透過統一的特徵群組同時供應 Offline 與 Online Store，根治特徵偏移。"
          },
          {
            prompt: "4. S3 上有 4 TB 訓練影像，預設 File Mode 下載太久且撐爆訓練機 EBS，應改用哪種輸入模式？",
            options: ["AWS Lambda /tmp", "SageMaker Fast File Mode", "Amazon DynamoDB", "Amazon EFS Standard-IA"],
            answer: 1,
            explain: "Fast File Mode 直接從 S3 串流讀取資料進訓練容器，不需等待數小時下載整包資料。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：銀行要在「開始訓練模型之前」量化原始資料集是否存在族群偏見（CI / DPL 指標），應使用哪個工具？",
        options: [
          "Amazon SageMaker Model Monitor",
          "Amazon SageMaker Debugger",
          "Amazon SageMaker Clarify",
          "AWS CloudTrail"
        ],
        answer: 2,
        explain: "答對了！SageMaker Clarify 同時負責訓練前資料偏見檢測（Pre-training Bias）與訓練後 SHAP 可解釋性。"
      },
      nextTip: "資料關卡過關！下一關進入深度學習訓練除錯與多 GPU 分散式策略。"
    },
    {
      id: "guide-mla-2",
      stepNum: 2,
      level: "Level 1 深度學習實戰",
      title: "深度學習訓練救火隊：過擬合、CUDA OOM 與省 GPU 調參",
      duration: "6 分鐘",
      story: "訓練深度學習最常遇到三大瓶頸：(1) 過擬合（只會死背訓練集）；(2) 超大模型撐爆單張顯示卡記憶體（CUDA OOM）；(3) 自動調參（HPO）燒掉過多 GPU 預算。學會對症下藥是 MLA-C02 核心能力。",
      metaphors: [
        { icon: "📚", name: "Overfitting（過擬合）的四帖解藥", desc: "症狀是 Training Loss（訓練誤差）極低但 Validation Loss（驗證誤差）反升。解藥：Dropout（訓練時隨機關閉部分神經元防死背）、L2 Weight Decay（限制權重不過大）、Data Augmentation（翻轉/裁切圖片擴增樣本）與 Early Stopping（驗證誤差變差就提早停）。" },
        { icon: "🤝", name: "Data Parallelism（資料並行）", desc: "單張 GPU 裝得下整個模型，只是資料太大 → 每張 GPU 複製一份完整模型，把資料切成小批（mini-batch）分頭平行訓練再同步結果。" },
        { icon: "🏋️", name: "Model Parallelism（模型並行）", desc: "遇到 70B 超大語言模型、單張 GPU 顯存塞不下直接報 CUDA OOM 時 → 用張量／管線並行或 FSDP（全分片資料並行），把龐大模型的權重與不同層切開分給多張 GPU 一起扛！" },
        { icon: "⏱️", name: "HPO 超參數調優：Hyperband + Spot Training", desc: "HPO 幫你自動測試各種學習率與超參數（Grid Search 會暴力跑完每種組合極度燒錢）；改用 Hyperband 策略可自動提早砍掉表現差的試驗，再搭 Managed Spot Training（含斷點存檔）最省 GPU 費！" },
        { icon: "🩺", name: "SageMaker Debugger（訓練異常即時止血）", desc: "監控訓練過程中的內部數值：一旦出現梯度消失（Vanishing Gradients，模型完全學不動）或 Loss 變成 NaN（數值爆炸出錯），就會自動發出警報並直接停止訓練省錢！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：深度學習訓練異常排錯",
        instruction: "請依訓練現象挑出正確處置方案：",
        items: [
          {
            prompt: "1. PyTorch 訓練集準確率 99.5%，但驗證集卡在 73% 且 Validation Loss 持續攀升",
            options: [
              "增加神經網路層數並移除正規化",
              "加入 Dropout、L2 Weight Decay、資料增強與 Early Stopping",
              "將學習率調高 100 倍",
              "將驗證集資料併入訓練集一起訓練"
            ],
            answer: 1,
            explain: "訓練表現極佳而驗證誤差反升是典型 Overfitting，需透過正則化、資料增強與早停提升泛化能力。"
          },
          {
            prompt: "2. 微調 70B 參數大型語言模型時，單張 GPU 立即發生 CUDA Out of Memory (OOM)",
            options: [
              "將 Batch Size 調大 4 倍",
              "僅使用純 Data Parallelism",
              "採用 Model Parallelism（張量／管線並行或 FSDP）",
              "改用 SageMaker Serverless Inference 訓練"
            ],
            answer: 2,
            explain: "單顆 GPU 顯存裝不下模型權重時，必須使用 Model Parallelism 拆分模型（純 Data Parallelism 與調大 Batch Size 皆無法解決）。"
          },
          {
            prompt: "3. 使用 SageMaker HPO 搜索深度學習超參數，希望自動提早中止表現差的訓練以節省 GPU 成本",
            options: [
              "Grid Search",
              "Hyperband 策略搭配 Managed Spot Training",
              "關閉 Early Stopping 跑滿全部 Epoch",
              "改用 Batch Transform"
            ],
            answer: 1,
            explain: "Hyperband 透過動態早停機制砍掉低效試驗，搭配 Managed Spot Training 是深度學習調參最具成本效益的組合。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：希望在深度學習訓練過程中，自動偵測梯度消失（Vanishing Gradients）或 Loss 變為 NaN 並立即停止訓練止血，應啟用哪項工具？",
        options: [
          "Amazon SageMaker Debugger",
          "Amazon SageMaker Ground Truth",
          "Amazon SageMaker Feature Store",
          "Amazon Athena"
        ],
        answer: 0,
        explain: "完全正確！SageMaker Debugger 內建張量監控規則，偵測梯度異常或過擬合時可自動停止訓練任務。"
      },
      nextTip: "深度學習訓練除錯已掌握！下一關來練 2026 MLA-C02 最重要的生成式 AI（RAG / Bedrock / Guardrails）。"
    },
    {
      id: "guide-mla-3",
      stepNum: 3,
      level: "Level 1 生成式 AI 實戰",
      title: "打造企業 LLM 應用：秒懂 Prompt、RAG、Fine-Tuning 與護欄",
      duration: "5 分鐘",
      story: "把大型語言模型（LLM / 基礎模型 FM）導入企業時，關鍵在於依照「資料更新頻率、是否需要來源引用、是否要改變回覆格式與成本限制」選對客製化策略。",
      metaphors: [
        { icon: "💬", name: "Prompt Engineering（提示詞設計）", desc: "零訓練成本、透過明確指令與 Few-shot（在提問裡先給 AI 看 2–3 個問答示範）快速引導輸出。" },
        { icon: "📖", name: "RAG / Bedrock Knowledge Bases（開卷查書）", desc: "把公司每日更新的 PDF 存進 S3 並轉成向量資料庫，回答前先查書再整理，免重新訓練模型、大幅降低幻覺，還能附上文件出處（Citations）！" },
        { icon: "🎓", name: "Fine-Tuning / LoRA（微調特訓）vs. Continued Pretraining", desc: "Fine-Tuning（含省資源的 LoRA 外掛微調）適合固定回覆格式或品牌語氣；Continued Pretraining 則是拿大量無標註專業文獻重訓，成本最高、不適合每日更新的規章。" },
        { icon: "🛡️", name: "Amazon Bedrock Guardrails（AI 安全護欄）", desc: "統一過濾層：自動遮罩用戶輸入的 PII（身分證/信用卡等個資）、封鎖違規主題（Denied Topics）、阻擋 Prompt Injection（惡意文字誘騙 AI 破戒）並檢查回答有沒有瞎掰（Grounding）。" },
        { icon: "☁️", name: "Amazon Bedrock vs. SageMaker JumpStart", desc: "Bedrock 是免管底層 GPU 的全託管 Serverless API，按用量直接呼叫 Claude / Nova 等基礎模型；若團隊要部署開源模型（如 Llama）到自己完全掌控的專屬 GPU 端點與自訂容器，則選 SageMaker JumpStart。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：企業 GenAI 架構選型",
        instruction: "請針對以下 3 個企業 AI 需求挑選最適合的方案：",
        items: [
          {
            prompt: "1. 內部 HR 問答機器人需依據「每天更新的差旅報銷規章」作答，且必須附上文件段落出處、成本最低",
            options: [
              "每日執行 Continued Pretraining",
              "每日執行全參數 Fine-Tuning",
              "RAG（Amazon Bedrock Knowledge Bases）",
              "SageMaker Batch Transform"
            ],
            answer: 2,
            explain: "頻繁更新的事實型知識＋出處引用＋低成本，首選 RAG（Bedrock Knowledge Bases）。"
          },
          {
            prompt: "2. 開發團隊希望免管理任何底層 GPU 實例，直接透過統一 Serverless API 呼叫多款先進基礎模型",
            options: [
              "Amazon EC2 P5 自建叢集",
              "Amazon Bedrock",
              "Amazon EMR",
              "AWS Batch"
            ],
            answer: 1,
            explain: "Amazon Bedrock 提供全託管 Serverless 基礎模型 API，完全無須管理底層 GPU。"
          },
          {
            prompt: "3. 對外客服機器人需自動遮罩用戶輸入的身分證字號並防禦 Prompt Injection 攻擊",
            options: [
              "Network ACL",
              "Amazon S3 Lifecycle",
              "Amazon Bedrock Guardrails",
              "Amazon Macie"
            ],
            answer: 2,
            explain: "Bedrock Guardrails 專為 GenAI 線上互動設計，即時過濾與遮罩 PII、有害主題與 Prompt Attack。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：團隊需要部署開源大型語言模型（如 Llama）並完全掌控專屬 GPU 端點與自訂容器參數，應選用哪項服務？",
        options: [
          "Amazon SageMaker JumpStart",
          "Amazon S3 Intelligent-Tiering",
          "AWS Glue DataBrew",
          "Amazon Route 53"
        ],
        answer: 0,
        explain: "答對了！免管 GPU 用 Bedrock；需自管專屬實例與開源模型部署選 SageMaker JumpStart。"
      },
      nextTip: "超讚！最後一關來學 SageMaker 四大推論端點選型與線上漂移監控。"
    },
    {
      id: "guide-mla-4",
      stepNum: 4,
      level: "Level 1 → 準備上考場",
      title: "模型上線不漏氣：SageMaker 四大推論端點與自動漂移監控",
      duration: "6 分鐘",
      story: "部署階段最常考的是「依 Payload（單次傳送檔案大小）、處理時間、GPU 需求與流量型態挑對推論端點」，以及「如何在拿到真實答案前後監控模型有沒有變笨」。",
      metaphors: [
        { icon: "⚡", name: "Real-Time Inference（即時端點）", desc: "持續低延遲 API，單次 Payload <= 25 MB，一般同步處理 <= 60 秒（串流回應 Streaming 最長 8 分鐘），支援 GPU，但至少須常駐 1 台機器。" },
        { icon: "🔔", name: "Serverless Inference（無伺服器端點）", desc: "間歇突發流量、Payload <= 4 MB、<= 60 秒、沒流量自動縮到 0 台省錢，但「不支援 GPU」且喚醒時會有幾秒冷啟動（Cold Start）。" },
        { icon: "📦", name: "Asynchronous Inference（非同步端點）", desc: "專收大型檔案（Payload 最高 1 GB）、單次可跑長達 1 小時、支援 GPU，而且排隊佇列清空時可自動縮容至 0 台省錢！" },
        { icon: "🌙", name: "Batch Transform（離線批次預測）", desc: "直接對 S3 裡一整批資料做離線預測，跑完結果寫回 S3 就自動停機，完全不留常駐端點。" },
        { icon: "🕵️", name: "Shadow Testing（影子測試）與 Model Monitor（漂移監控）", desc: "Shadow Testing 會複製線上真實流量送給新模型背景測試，但絕不把新模型結果回傳給用戶（零業務風險，不像 A/B Testing 會實際分流給用戶看）。上線後若還拿不到真實結果（Ground Truth），用 Data Quality Monitor 比對輸入分佈與訓練基準線（Baseline）就能抓資料漂移（Data Drift）；拿到真實結果後才用 Model Quality Monitor 驗準度。" },
        { icon: "⚙️", name: "AWS 自研 AI 晶片：Trainium vs. Inferentia2", desc: "AWS Trainium (Trn1/Trn2) 專攻深度學習「訓練」降本；AWS Inferentia2 (Inf2) 搭配 AWS Neuron SDK（專屬加速編譯工具）專攻深度學習與 LLM「線上推論」降本與高吞吐！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 結業實作：模型部署與監控決策",
        instruction: "請為 4 個上線情境挑出正確的 SageMaker 功能：",
        items: [
          {
            prompt: "1. 醫師上傳 400 MB 醫療影像進行 GPU 推論（單次耗時 3 分鐘），夜間無流量時希望自動縮容至 0 台",
            options: [
              "SageMaker Real-Time Inference",
              "SageMaker Serverless Inference",
              "SageMaker Asynchronous Inference",
              "SageMaker Batch Transform"
            ],
            answer: 2,
            explain: "400 MB Payload (>25 MB) ＋ 3 分鐘耗時 (>60s) ＋ 需要 GPU ＋ 自動縮至 0 → 只有 Asynchronous Inference 全部符合！"
          },
          {
            prompt: "2. 每天凌晨 2 點對 S3 裡 500 萬筆會員資料離線計算隔天流失預測名單",
            options: [
              "SageMaker Real-Time Inference",
              "SageMaker Batch Transform",
              "SageMaker Serverless Inference",
              "Amazon API Gateway"
            ],
            answer: 1,
            explain: "離線批次預測不需常駐即時端點，Batch Transform 跑完即關機最具成本效益。"
          },
          {
            prompt: "3. 想用真實線上流量評估新模型 v2 的延遲與輸出，但絕不可將 v2 預測結果回傳給真實用戶",
            options: [
              "All-at-once 部署",
              "Production Variants A/B Testing",
              "Shadow Testing",
              "Batch Transform"
            ],
            answer: 2,
            explain: "Shadow Testing 背景複製線上流量給 Shadow Variant 測試，使用者仍只收到原版正式模型結果，零業務風險。"
          },
          {
            prompt: "4. 放款模型需 6 個月後才有真實違約標籤（Ground Truth），希望現在就能即時偵測輸入客群分佈偏移",
            options: [
              "SageMaker Model Quality Monitoring",
              "SageMaker Data Quality Monitoring (Data Drift)",
              "CloudWatch CPUUtilization Alarm",
              "Amazon GuardDuty"
            ],
            answer: 1,
            explain: "Data Quality Monitoring 比對 Data Capture 收集的輸入特徵與訓練集 Baseline，不需 Ground Truth 即可偵測漂移！"
          }
        ]
      },
      quiz: {
        question: "結業確認題：團隊想大幅降低大型 Transformer 模型的「線上推論」成本並提高吞吐，應優先評估哪種 AWS 自研加速實例？",
        options: [
          "AWS Trainium (Trn1 / Trn2)",
          "AWS Inferentia2 (Inf2) 搭配 AWS Neuron SDK",
          "EC2 T3 通用型實例",
          "Amazon EFS"
        ],
        answer: 1,
        explain: "太棒了！AWS Trainium 主打訓練降本；AWS Inferentia2 (Inf2) 搭配 Neuron SDK 專攻深度學習與 LLM 線上推論降本！"
      },
      nextTip: "🎉 恭喜完成 MLA-C02 零基礎實戰營全部 4 關！現在可以進攻「實作沙盒」與「模擬考」檢驗實力囉！"
    }
  ]
};
