window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.GUIDED = {
  glossary: [
    { term: "Region（區域）", track: "SAA", plain: "AWS 在世界各地蓋的大型資料中心園區，例如「東京區 (ap-northeast-1)」、「美東區 (us-east-1)」。選離使用者越近的區域，連線越快。" },
    { term: "AZ (Availability Zone，可用區)", track: "SAA", plain: "同一個 Region 裡，彼此相距數十公里、獨立供電與獨立網路的不同棟機房大樓。把網站同時放 2 個 AZ，就算一棟停電網站也不會掛。" },
    { term: "EC2", track: "SAA", plain: "雲端上租來的虛擬電腦（伺服器）。就像在 AWS 租一台 Windows 或 Linux 主機，用幾分鐘算幾分鐘錢。" },
    { term: "S3 (Simple Storage Service)", track: "SAA", plain: "容量無限大的雲端大倉庫（物件儲存），專門放圖片、影片、備份檔、訓練資料集與靜態網頁，耐用度高達 11 個 9。" },
    { term: "IAM", track: "SAA", plain: "AWS 的門禁卡管理系統。決定「誰（User / Role）」可以對「哪個資源（Resource）」做「什麼動作（Action）」。" },
    { term: "IAM Role（角色）", track: "SAA", plain: "發給 EC2 伺服器或 Lambda 程式配戴的「臨時識別證」，會自動定時換發，安全又不用把帳號密碼寫死在程式碼裡。" },
    { term: "VPC (Virtual Private Cloud)", track: "SAA", plain: "你在 AWS 裡圈出來的一塊「專屬私人社區網路」。外人沒經過你的同意進不來。" },
    { term: "Subnet（子網路）", track: "SAA", plain: "社區裡的區域劃分：Public Subnet 像「臨馬路的一樓店面」（可對外聯絡）；Private Subnet 像「地下金庫」（只放重要資料庫與核心程式，不讓外人直連）。" },
    { term: "Port 443 / HTTPS", track: "SAA", plain: "加密網頁連線專用的門口編號（443 號門）。沒加密的 HTTP 是 80 號門；現在企業幾乎一律要求走安全的 HTTPS (443)。" },
    { term: "Security Group (SG)", track: "SAA", plain: "裝在每台伺服器門口的「智慧門鎖」：只能設定「允許誰進來」，而且只要放客人進門，送客人出門會自動放行（有狀態 Stateful）。" },
    { term: "NACL (Network ACL)", track: "SAA", plain: "站在整個 Subnet 社區大門的「嚴格警衛」：可以設允許也可以設「黑名單拒絕 (Deny)」，而且進門跟出門都要分開檢查（無狀態 Stateless）。" },
    { term: "ALB (Application Load Balancer)", track: "SAA", plain: "大樓一樓的「迎賓櫃檯」，把同時湧進來的大量網頁訪客平均分派給後面多台伺服器，避免單一台電腦累死當機。" },
    { term: "Auto Scaling", track: "SAA", plain: "自動加開或關閉收銀台的機制：雙 11 流量暴增時自動多開幾台 EC2，半夜沒人時自動關機幫你省錢。" },
    { term: "SQS（訊息佇列）", track: "SAA", plain: "餐廳門口的「抽號碼牌排隊區」。客人點單先放進佇列排隊，廚房照自己速度慢慢消化，人再多也不會漏單當機。" },
    { term: "Lambda（無伺服器函數）", track: "SAA", plain: "隨叫隨到的「計次跑腿外送員」。不用租整台電腦，有事件發生才跑一下（單次最長 15 分鐘），沒人呼叫時費用是 $0。" },
    { term: "RDS / Aurora", track: "SAA", plain: "AWS 幫你全權顧好備份、更新與高可用的「關聯式資料庫」（如 MySQL / PostgreSQL），不用自己當資料庫管理員。" },
    { term: "JSON", track: "SAA", plain: "用大括號 `{}` 與鍵值對 `\"key\": \"value\"` 寫成的標準文字格式，AWS 的 IAM 權限規則與 API 回應幾乎都用 JSON。" },
    { term: "Overfitting（過擬合）", track: "MLA", plain: "模型像「只會死背考古題的學生」：練習題考 99 分，一上考場換新題就只剩 60 分。解法是 Dropout、正則化與早停。" },
    { term: "Data Leakage（資料洩漏）", track: "MLA", plain: "訓練時不小心讓模型偷看到測試集的統計資訊（例如先全體標準化再切分資料），導致考前模擬分數虛高、上線大崩壞。" },
    { term: "Precision vs. Recall", track: "MLA", plain: "Precision（精確率）= 抓出來的裡面有多少是真的（怕誤報）；Recall（召回率）= 所有真的裡面抓出多少（怕漏抓，如癌症篩檢）。" },
    { term: "CUDA OOM", track: "MLA", plain: "GPU 顯示卡記憶體被塞爆了！模型太大單張卡裝不下時，要改用 Model Parallelism（把模型切開分給多張 GPU 一起扛）。" },
    { term: "RAG（檢索增強生成）", track: "MLA", plain: "讓大型語言模型「開卷考」：回答問題前先去公司最新資料庫查資料再整理回答，省錢、減少胡說八道，還能附出處。" },
    { term: "Fine-Tuning（微調）", track: "MLA", plain: "把通用 AI 送去「特訓班」重新調整內部權重，讓它學會固定的回覆格式、語氣或特定專業任務。" },
    { term: "SageMaker AI", track: "MLA", plain: "AWS 的一站式機器學習與深度學習工廠：從資料清理、GPU 訓練、調參數、上線部署到監控漂移全包。" },
    { term: "Amazon Bedrock", track: "MLA", plain: "免管任何 GPU 伺服器，直接透過 API 呼叫各大旗艦基礎模型（如 Claude、Nova）並內建 RAG 與安全護欄的服務。" }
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
        { icon: "🌏", name: "Region & AZ", desc: "Region = 不同國家的園區（如東京區）；AZ = 同園區裡分開供電的不同棟大樓，同時放兩棟大樓就不怕停電！" },
        { icon: "💻", name: "EC2", desc: "租來的雲端虛擬電腦，用來跑你的網站程式。" },
        { icon: "📦", name: "S3", desc: "容量無限大的雲端倉庫，放商品圖片、影片、備份檔最便宜安全。" },
        { icon: "🗄️", name: "RDS", desc: "AWS 幫你顧好的關聯式資料庫，存會員資料與訂單。" },
        { icon: "🪪", name: "IAM", desc: "門禁卡管理室，決定誰可以進哪個房間、做什麼動作。" },
        { icon: "🏘️", name: "VPC", desc: "你在雲端圍起來的私人社區網路，把重要伺服器保護在裡面。" }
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
              "啟用 S3 Versioning"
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
      story: "在真實公司裡，新手最容易犯的錯就是把萬能權限（s3:*）隨便發給每個人或把金鑰寫死在程式碼裡！AWS 安全第一課叫「最小權限原則（Least Privilege）」——只給完成工作剛剛好的權限。",
      metaphors: [
        { icon: "🚦", name: "Effect（結果）", desc: "只有兩種：Allow（放行）或 Deny（禁止）。記得鐵律：只要碰到任何一條 Explicit Deny，其他 Allow 全部作廢！" },
        { icon: "🎬", name: "Action（動作）", desc: "能做什麼 API 動作？例如 s3:GetObject（讀取）、s3:PutObject（上傳）、s3:DeleteObject（刪除）；s3:* 代表全部動作。" },
        { icon: "🎯", name: "Resource（對象）", desc: "這張門禁卡作用在哪個資源 ARN？例如指定 arn:aws:s3:::shop-photos/*，而非全部資源 *。" },
        { icon: "🪪", name: "IAM Role（伺服器專用證）", desc: "EC2 程式要讀 S3 時，絕不把帳密寫在程式碼裡，而是掛載一張會透過 STS 自動換發憑證的 IAM Role！" }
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
          "將 S3 Bucket Policy 開放給所有 Principal（\"*\"）唯讀",
          "建立具備 S3 讀取權限的 IAM Role 並附加（Attach）至該 EC2 實例",
          "使用 AWS Root Account 憑證進行 API 驗證"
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
        { icon: "🚪", name: "Internet Gateway (IGW)", desc: "社區連通外部網際網路的正門。Public Subnet 的 Route Table 會把 0.0.0.0/0 指向 IGW。" },
        { icon: "🏪", name: "Public vs. Private Subnet", desc: "Public Subnet 放對外入口（ALB、NAT Gateway）；Private Subnet 放資料庫（RDS）與核心程式，不配公開 IP。" },
        { icon: "🔐", name: "Security Group vs. NACL", desc: "SG 作用在實例、有狀態（Stateful）、僅支援 Allow；NACL 作用在 Subnet、無狀態（Stateless）、同時支援 Allow 與 Deny，進出都要各自放行！" },
        { icon: "🚇", name: "NAT Gateway vs. VPC Endpoint", desc: "NAT Gateway 讓私網主動連外網（收每小時與流量費）；S3/DynamoDB Gateway Endpoint 走 AWS 內部骨幹直連，完全免費且不經公網！" }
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
      duration: "5 分鐘",
      story: "把所有檔案都放進最貴的 S3 Standard 就像把十年前的舊發票擺在公司黃金地段辦公桌上！學會區分 S3 各儲存層級與 Lifecycle 自動搬移規則，就能穩拿成本最佳化考題。",
      metaphors: [
        { icon: "🖥️", name: "S3 Standard", desc: "高頻率存取的熱資料（網站素材、即時分析），毫秒讀取、跨多 AZ。" },
        { icon: "🤖", name: "S3 Intelligent-Tiering", desc: "存取模式未知或頻繁變化的資料，自動在熱/冷/歸檔層間切換，無檢索費。" },
        { icon: "📦", name: "S3 Standard-IA / One Zone-IA", desc: "30 天以上極少存取但需毫秒取回；若資料可隨時重建（如縮圖），用 One Zone-IA（單 AZ）比 Standard-IA 再省 20%。" },
        { icon: "🏦", name: "S3 Glacier 系列", desc: "Instant Retrieval（毫秒讀）、Flexible Retrieval（分鐘~小時）、Deep Archive（最便宜、12–48 小時取回、適合保存 7–10 年）。" },
        { icon: "♻️", name: "S3 Lifecycle 與常見進階功能", desc: "Lifecycle Policy 自動依天數轉移儲存層級（Transition）與到期刪除（Expiration）；另外 Transfer Acceleration 管全球加速上傳、CRR 管跨區複寫、Object Lock 管防竄改（WORM）。" },
        { icon: "🔒", name: "S3 傳輸加密（HTTPS）vs. 靜態加密（SSE）vs. 版本控制", desc: "① 強制 HTTPS（傳輸中加密）：在 S3 倉庫大門公告（Bucket Policy）用條件 aws:SecureTransport（true=HTTPS, false=HTTP），必須寫 Effect: Deny 擋掉 false（只寫 Allow 擋不住已有 IAM 權限的 HTTP 請求！）。② SSE-S3 / SSE-KMS 是「存進硬碟後的靜態加密」，不會阻擋 HTTP 連線。③ Versioning 與 MFA Delete 是「防誤刪／保留舊版」，也與強制 HTTPS 無關。" }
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
      title: "網站爆紅不當機：負載平衡、排隊解耦與快取加速",
      duration: "6 分鐘",
      story: "想像一家爆紅拉麵店：如果只有 1 個店員同時收錢、煮麵、洗碗，來 50 個客人店就癱瘓了！雲端高可用架構的精髓就是「分流＋排隊解耦＋狀態抽離＋讀取分擔」。",
      metaphors: [
        { icon: "💁", name: "ALB + Auto Scaling", desc: "ALB 分配 HTTP/HTTPS 請求給後端多台 EC2；Auto Scaling 依流量自動增減伺服器數量。" },
        { icon: "🎟️", name: "SQS Standard vs. SQS FIFO", desc: "SQS 緩衝尖峰流量讓前後端解耦；要求嚴格順序且不可重複處理（Exactly-once）時必須選 SQS FIFO。" },
        { icon: "📢", name: "SNS + SQS Fan-out", desc: "單一事件需同時通知多個獨立下游服務、且各服務消費速度不同時，用 SNS 扇出推送給各自的 SQS 佇列。" },
        { icon: "⚡", name: "ElastiCache / RDS Read Replica", desc: "Web 層 Session 抽離至 ElastiCache/DynamoDB 達成無狀態化（Sticky Sessions 在縮容關機時仍會掉 Session！）；大量報表讀取用 RDS Read Replica 分流（Multi-AZ 備援機不接讀取）。" },
        { icon: "⏱️", name: "AWS Lambda vs. ECS on Fargate", desc: "兩者都是無伺服器（免管底層 EC2），但 Lambda 單次執行上限僅 15 分鐘（API Gateway 整合上限 29 秒）；超過 15 分鐘的長任務必須改用 ECS on Fargate 或 AWS Batch！" }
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
            explain: "Sticky Sessions 在 EC2 被縮容終止時依然會遺失本機 Session；將狀態外移至 ElastiCache/DynamoDB 才是無狀態化正解。"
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
      title: "精打細算大師：EC2 計費省錢法與正式衝刺銜接",
      duration: "5 分鐘",
      story: "AWS 架構師考試最後一塊拼圖（佔 20%）就是「幫公司挑對計費與傳輸架構」。熟記 On-Demand、Compute Savings Plans、Spot Instances 與 CloudFront 的適用場景，成本題就能穩拿滿分！",
      metaphors: [
        { icon: "🎫", name: "On-Demand", desc: "短期不可中斷、突發不確定的工作負載，按秒/小時原價計費。" },
        { icon: "💳", name: "Compute Savings Plans", desc: "承諾 1 或 3 年穩定消費額，彈性最高：自動跨 EC2 機型/CPU 架構（Intel↔Graviton）/Region，並涵蓋 Fargate 與 Lambda。" },
        { icon: "⚡", name: "EC2 Spot Instances", desc: "閒置算力最高省 90%，AWS 回收前提前 2 分鐘通知，適合具備 Checkpointing、可容忍中斷的批次與容錯計算。" },
        { icon: "🌍", name: "Amazon CloudFront", desc: "全球邊緣節點快取靜態與動態內容，減少回源讀取 S3 並享有較低的對外流量費率。" }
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
      story: "訓練 AI 模型就像教學生準備大考：如果把測試集的統計資訊混進訓練集，考前分數全是假的！另外，在極端不平衡資料（如盜刷佔 0.2%）中，只看 Accuracy 會完全誤判模型好壞。",
      metaphors: [
        { icon: "✂️", name: "防止 Data Leakage", desc: "一定要先做 Stratified Split 切分 Train / Test，接著標準化（Scaler）與 SMOTE 只能在 Train Set 上 fit！" },
        { icon: "🏪", name: "SageMaker Feature Store", desc: "同時提供 Offline Store（訓練用）與 Online Store（即時推論用），徹底消除 Training-Serving Skew。" },
        { icon: "🎯", name: "Precision / Recall / PR-AUC", desc: "怕誤報（False Positive）看 Precision；怕漏抓（False Negative，如癌症篩檢）看 Recall；極端不平衡看 PR-AUC 或 F1。" },
        { icon: "🌊", name: "Fast File Mode", desc: "訓練數 TB 的 S3 資料集時直接串流讀取，免預先下載整包檔案、啟動快且省 EBS 空間。" },
        { icon: "⚖️", name: "SageMaker Clarify（偏見與可解釋性）", desc: "在訓練模型之前即可檢查原始資料集的族群偏見（CI / DPL 指標），訓練後也能用 SHAP 值解釋每個特徵對預測的貢獻度。" }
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
      story: "訓練深度學習最常遇到三大瓶頸：(1) 過擬合（Overfitting）；(2) 超大模型撐爆單卡顯存（CUDA OOM）；(3) 超參數調優（HPO）燒掉過多 GPU 預算。學會對症下藥是 MLA-C02 核心能力。",
      metaphors: [
        { icon: "📚", name: "Overfitting 解藥", desc: "Training Loss 極低但 Validation Loss 上升 → 用 Dropout、L1/L2 Weight Decay、Data Augmentation 與 Early Stopping。" },
        { icon: "🤝", name: "Data Parallelism", desc: "單顆 GPU 裝得下整個模型，但資料量龐大 → 每顆 GPU 複製一份模型，切分不同 mini-batch 平行訓練。" },
        { icon: "🏋️", name: "Model Parallelism", desc: "大型深度學習模型單顆 GPU 顯存塞不下（CUDA OOM）→ 將模型層或張量切分到多顆 GPU（Pipeline / Tensor / FSDP）。" },
        { icon: "⏱️", name: "Hyperband + Spot Training", desc: "HPO 選 Hyperband 自動早停表現差的試驗，搭配 Managed Spot Training + Checkpointing 省下大筆 GPU 費用。" },
        { icon: "🩺", name: "SageMaker Debugger（訓練異常監測）", desc: "即時監控深度學習訓練張量與資源瓶頸，一旦偵測梯度消失（Vanishing Gradients）、Loss 變 NaN 或過擬合即可自動停止訓練止血。" }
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
      story: "讓基礎模型（FM / LLM）應用在企業場景時，關鍵在於依照「資料更新頻率、是否需要來源引用、是否要改變回覆格式與成本限制」選對客製化策略。",
      metaphors: [
        { icon: "💬", name: "Prompt Engineering", desc: "零訓練成本、透過指令與 Few-shot 範例快速引導模型行為。" },
        { icon: "📖", name: "RAG / Bedrock Knowledge Bases", desc: "連接外部向量資料庫檢索最新企業文件，零重訓、降低幻覺並提供來源引用（Citations）。" },
        { icon: "🎓", name: "Fine-Tuning / LoRA", desc: "使用標註範例調整模型權重，適合固定特定輸出格式、品牌語氣或專門任務。" },
        { icon: "🛡️", name: "Amazon Bedrock Guardrails", desc: "統一安全護欄：遮罩 PII 個資、設定 Denied Topics、阻擋 Prompt Injection 與檢查 RAG Grounding。" },
        { icon: "☁️", name: "Amazon Bedrock vs. SageMaker JumpStart", desc: "Bedrock 是免管底層 GPU 的全託管 Serverless FM API；若需部署開源模型（如 Llama）到自己掌控的專屬 GPU 端點與客製容器，則選 SageMaker JumpStart。" }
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
      story: "部署階段最常考的是「依 Payload 大小、處理時間、GPU 需求與流量型態挑對推論端點」，以及「如何在拿到真實標籤前後監控模型退化」。",
      metaphors: [
        { icon: "⚡", name: "Real-Time Inference", desc: "持續低延遲 API，Payload <= 25 MB，一般同步 <= 60 秒（Streaming 最長 8 分鐘），支援 GPU，至少常駐 1 台。" },
        { icon: "🔔", name: "Serverless Inference", desc: "間歇突發流量、Payload <= 4 MB、<= 60 秒、無流量自動縮至 0，但「不支援 GPU」且有冷啟動。" },
        { icon: "📦", name: "Asynchronous Inference", desc: "大型 Payload 最高 1 GB、單次最長 1 小時、支援 GPU、佇列清空時可自動縮容至 0 台！" },
        { icon: "🌙", name: "Batch Transform", desc: "針對 S3 整批資料做離線預測，跑完即自動停機不留常駐端點。" },
        { icon: "🕵️", name: "Shadow Testing 與 Model Monitor", desc: "Shadow Testing 複製真實線上流量給新模型測試但不回傳結果給用戶（零風險）；Model Monitor 的 Data Quality Monitor 不需真實標籤即可抓 Data Drift，Model Quality Monitor 則需比對 Ground Truth。" },
        { icon: "⚙️", name: "AWS 自研晶片：Trainium vs. Inferentia2", desc: "AWS Trainium (Trn1/Trn2) 專攻深度學習「訓練」降本；AWS Inferentia2 (Inf2) 搭配 AWS Neuron SDK 專攻深度學習與 LLM「線上推論」降本與高吞吐！" }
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
