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
        instruction: "請為下面 4 個真實需求，各自挑選最適合的 AWS 服務，選完按「驗證實作」：",
        items: [
          {
            prompt: "1. 網站有 50 萬張商品圖片與宣傳影片需要長期存放",
            options: ["Amazon S3（雲端大倉庫）", "Amazon RDS（關聯資料庫）", "IAM（門禁系統）"],
            answer: 0,
            explain: "圖片、影片等檔案最適合放在容量無限大、耐用度極高的 Amazon S3！"
          },
          {
            prompt: "2. 要租一台 Linux 雲端主機來執行自訂的網站後端程式",
            options: ["Amazon S3", "Amazon EC2（虛擬電腦）", "VPC（私人網路）"],
            answer: 1,
            explain: "需要租用完整作業系統與運算主機時，核心服務就是 Amazon EC2。"
          },
          {
            prompt: "3. 老闆想限制實習生「只能看報表，不能刪除任何公司資源」",
            options: ["AWS IAM（權限門禁卡）", "Amazon EC2", "Amazon RDS"],
            answer: 0,
            explain: "管理帳號權限與誰能做什麼動作，全部都靠 AWS IAM。"
          },
          {
            prompt: "4. 網站害怕單一機房停電導致整個平台掛掉，應該怎麼部署？",
            options: ["全部塞進同一台電腦", "分散部署在同一個 Region 的多個 AZ（不同棟大樓）", "完全不用備援"],
            answer: 1,
            explain: "跨多可用區（Multi-AZ）佈署是 AWS 高可用架構的第一條黃金法則！"
          }
        ]
      },
      quiz: {
        question: "過關確認題：如果把網站同時部署在東京區（ap-northeast-1）的 2 個不同 AZ，主要是為了達成什麼目的？",
        options: [
          "省下一半的伺服器費用",
          "高可用性（容錯）：其中一棟機房大樓停電或故障時，另一棟仍能正常提供服務",
          "讓圖片自動變高畫質"
        ],
        answer: 1,
        explain: "答對了！跨 Multi-AZ 的核心目的就是消除單點故障，讓單一機房出事時服務依然不中斷。"
      },
      nextTip: "你已經掌握雲端最核心的 6 塊積木了！下一關我們直接動手修改你的第一張「IAM 門禁卡」規則。"
    },
    {
      id: "guide-saa-2",
      stepNum: 2,
      level: "Level 0 零基礎起步",
      title: "親手發放第一張門禁卡：搞懂 IAM 最小權限原則",
      duration: "6 分鐘",
      story: "在真實公司裡，新手最容易犯的錯就是把管理員萬能鑰匙（s3:*）隨便發給每個人或寫死在程式碼裡！AWS 安全第一課叫「最小權限原則（Least Privilege）」——只給完成工作剛剛好的權限。",
      metaphors: [
        { icon: "🚦", name: "Effect（結果）", desc: "只有兩種：`Allow`（放行）或 `Deny`（禁止）。記得鐵律：只要碰到任何一條 Deny，其他 Allow 全部作廢！" },
        { icon: "🎬", name: "Action（動作）", desc: "能做什麼事？例如 `s3:GetObject`（讀取檔案）、`s3:DeleteObject`（刪除檔案）。寫 `s3:*` 代表全部都可以（非常危險！）。" },
        { icon: "🎯", name: "Resource（對象）", desc: "這張門禁卡對哪個櫃子有效？例如只限 `arn:aws:s3:::shop-photos/*` 這個資料夾。" },
        { icon: "🪪", name: "IAM Role（伺服器專用證）", desc: "EC2 程式要讀 S3 時，絕對不能把帳密寫在程式碼裡，要直接幫 EC2 掛一張會自動換發的 IAM Role！" }
      ],
      practice: {
        type: "mini-iam",
        title: "🛠️ 馬上動手做：把危險的萬能門禁卡改成「安全唯讀」",
        instruction: "下方的規則設定得太寬鬆了（允許刪除檔案、也允許看全部資料夾）。請用下拉選單修正 3 個欄位，讓實習生「只能讀取 `shop-photos/*` 的圖片，不能刪除、也不能偷看 `hr-salary/*`」：",
        targetBucket: "arn:aws:s3:::shop-photos/*",
        fields: [
          {
            id: "effect",
            label: "1. Effect（允許或拒絕）",
            options: ["Allow", "Deny"],
            initial: "Allow",
            answer: "Allow"
          },
          {
            id: "action",
            label: "2. Action（允許做什麼動作？）",
            options: ["s3:*（全部權限，含刪除）", "s3:GetObject（僅讀取檔案）", "s3:DeleteObject（僅刪除檔案）"],
            values: ["s3:*", "s3:GetObject", "s3:DeleteObject"],
            initial: "s3:*",
            answer: "s3:GetObject"
          },
          {
            id: "resource",
            label: "3. Resource（限定哪個 S3 資源？）",
            options: ["*（公司全部 Bucket）", "arn:aws:s3:::shop-photos/*（僅商品圖片區）", "arn:aws:s3:::hr-salary/*（薪資區）"],
            values: ["*", "arn:aws:s3:::shop-photos/*", "arn:aws:s3:::hr-salary/*"],
            initial: "*",
            answer: "arn:aws:s3:::shop-photos/*"
          }
        ]
      },
      quiz: {
        question: "過關確認題：一台 EC2 網頁伺服器需要從 S3 讀取商品圖片，最安全的授權做法是什麼？",
        options: [
          "把管理員的 Access Key 直接寫在 Python 程式碼裡面",
          "建立一個具備 S3 讀取權限的 IAM Role，並將該 Role 掛載到 EC2 上",
          "把 S3 Bucket 設成全世界任何人都能修改"
        ],
        answer: 1,
        explain: "完全正確！掛載 IAM Role 後，AWS 會透過 STS 自動提供短期臨時憑證，完全不用把金鑰寫在程式裡。"
      },
      nextTip: "做得超棒！你已經看懂 IAM JSON 的結構了（等一下去「實作沙盒 → IAM 除錯器」就能直接手寫 JSON）。下一關我們來蓋私人社區網路 VPC！"
    },
    {
      id: "guide-saa-3",
      stepNum: 3,
      level: "Level 0 → 1 網路入門",
      title: "蓋一座私人社區（VPC）：分清楚公開區、私密區與兩層防火牆",
      duration: "7 分鐘",
      story: "不要被網路名詞嚇到！把 AWS 的 VPC 當成「一棟有圍牆的高級社區大樓」就秒懂了：馬路進來的客人只能走到一樓店面（Public Subnet），絕對不能讓陌生人直接闖進地下金庫（Private Subnet 放資料庫）。",
      metaphors: [
        { icon: "🚪", name: "Internet Gateway (IGW)", desc: "社區連通外面大馬路的「正門」。只有把路指向 IGW 的區域，外面的訪客才進得來。" },
        { icon: "🏪", name: "Public Subnet（一樓店面）", desc: "放對外接待的網站入口（如 ALB、NAT Gateway），外面的客人可以連進來。" },
        { icon: "🏦", name: "Private Subnet（地下金庫）", desc: "放資料庫（RDS）與核心程式！沒有對外公開 IP，駭客從網路上根本連不到。" },
        { icon: "🔐", name: "Security Group vs. NACL", desc: "SG 是「房間門鎖」（只能設允許，客人進來回程自動開門）；NACL 是「社區警衛」（可以設黑名單拒絕 IP，但進門出門都要分別放行！）。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：幫社區大樓做安全配置",
        instruction: "請依照「保護核心資料、只讓該對外的元件對外」的原則，幫下面 4 個元件選對位置與防火牆：",
        items: [
          {
            prompt: "1. 存放所有客戶個資與交易紀錄的 RDS 資料庫，應該放在哪裡？",
            options: ["Public Subnet（讓全世界都能連）", "Private Subnet（隔離在內網金庫）"],
            answer: 1,
            explain: "資料庫絕對要放在 Private Subnet，只允許內部應用程式連線，杜絕外網直接攻擊！"
          },
          {
            prompt: "2. 負責幫外面訪客分流網頁流量的迎賓櫃檯（ALB），應該放在哪裡？",
            options: ["Public Subnet（需要面對網際網路訪客）", "沒有 IGW 的完全封閉內網"],
            answer: 0,
            explain: "對外公開網站的 ALB 必須放在具備 Internet Gateway 路由的 Public Subnet。"
          },
          {
            prompt: "3. 發現有一個惡意駭客 IP 一直攻擊你的子網路，想明確「封鎖（Deny）」這個 IP，應該找誰？",
            options: ["Security Group（它只能寫 Allow，不能寫 Deny）", "Network ACL (NACL) 或 AWS WAF"],
            answer: 1,
            explain: "重要考點！Security Group 不支援 Deny 規則，封鎖特定 IP 必須用 NACL 或應用層的 AWS WAF。"
          },
          {
            prompt: "4. Private Subnet 裡的程式要存取 S3 倉庫，想「全程不走公網」又「完全免費 ($0)」，該裝什麼？",
            options: ["NAT Gateway（要收每小時與流量費）", "S3 Gateway VPC Endpoint（完全免費走私網！）"],
            answer: 1,
            explain: "S3 與 DynamoDB 的 Gateway Endpoint 完全免費且不走公網，是 SAA-C03 超級必考題！"
          }
        ]
      },
      quiz: {
        question: "過關確認題：管理員在 NACL 入站（Inbound）放行了 HTTPS 443，但網頁還是連不上，最可能漏設了什麼？",
        options: [
          "忘記在 NACL 出站（Outbound）放行回程用的臨時連接埠（Ephemeral Ports 1024–65535）",
          "忘記把資料庫移到 Public Subnet",
          "因為 NACL 是有狀態的，不需要設出站"
        ],
        answer: 0,
        explain: "太強了！NACL 是「無狀態（Stateless）」的警衛，只放進門、忘記放出門（1024–65535）封包就會被擋在裡面！"
      },
      nextTip: "你剛搞懂了 AWS 最讓新手頭痛的 VPC 核心！待會可以去「實作沙盒 → VPC 封包追蹤實驗室」親自按開關看封包通關。"
    },
    {
      id: "guide-saa-4",
      stepNum: 4,
      level: "Level 1 核心實戰",
      title: "S3 省錢大作戰：幫不同檔案挑對「儲藏室」",
      duration: "5 分鐘",
      story: "把所有檔案都放在最貴的 S3 Standard 就像把十年前的舊發票擺在公司黃金地段的辦公桌上——超浪費錢！學會 S3 不同儲存層級，你不只幫公司省下 80% 儲存費，還能輕鬆拿下 SAA 成本考題。",
      metaphors: [
        { icon: "🖥️", name: "S3 Standard（辦公桌面）", desc: "隨手要拿的熱門檔案（網站圖片、熱資料），最快但單價最高。" },
        { icon: "🤖", name: "S3 Intelligent-Tiering（智慧管家）", desc: "「不知道什麼時候會看、頻率忽高忽低」的檔案，交給管家自動搬移省錢，免檢索費！" },
        { icon: "📦", name: "S3 One Zone-IA（單人便宜儲藏室）", desc: "很少看、需要時要毫秒拿到，而且「壞了可以重新產生」（像圖片縮圖）——放單一 AZ 更省！" },
        { icon: "🏦", name: "Glacier Deep Archive（銀行地下金庫）", desc: "法規規定保存 7–10 年、幾乎不看、要看可以等 12 小時——全 AWS 最便宜的儲存！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：幫公司 4 種檔案挑選最省錢的 S3 層級",
        instruction: "依情境選出最適合且最省錢的儲存層級：",
        items: [
          {
            prompt: "1. 研究團隊的檔案存取頻率「完全無法預測」，有時每天看、有時半年不看",
            options: ["S3 Intelligent-Tiering", "S3 Glacier Deep Archive", "S3 One Zone-IA"],
            answer: 0,
            explain: "考題關鍵字『存取模式無法預測』→ 秒選 S3 Intelligent-Tiering！"
          },
          {
            prompt: "2. 系統自動產生的圖片縮圖（若遺失可由原圖重新生成），30 天後很少看但需要毫秒載入",
            options: ["S3 Standard", "S3 One Zone-IA", "S3 Glacier Flexible Retrieval"],
            answer: 1,
            explain: "可重新產生的非關鍵冷資料＋毫秒讀取 → S3 One Zone-IA 最省錢。"
          },
          {
            prompt: "3. 財務部依法規必須保存 7 年的歷史帳本，遇到查帳可等 12 小時取回，要求最低成本",
            options: ["S3 Standard-IA", "S3 Glacier Deep Archive", "S3 Standard"],
            answer: 1,
            explain: "保存多年＋可等 12 小時取回＋極致省錢 → S3 Glacier Deep Archive。"
          },
          {
            prompt: "4. 怎麼自動把檔案在「30 天後搬去冷儲存、7 年後自動刪除」，不用人工手動搬？",
            options: ["設定 S3 Lifecycle Policy（生命週期規則）", "每天鬧鐘叫工程師手動剪下貼上", "開啟 S3 Transfer Acceleration"],
            answer: 0,
            explain: "S3 Lifecycle Policy 可以全自動定時轉移儲存層級並在到期時刪除！"
          }
        ]
      },
      quiz: {
        question: "過關確認題：如果客戶要求 S3 裡所有檔案都必須「強制使用加密的 HTTPS 傳輸，拒絕不安全的 HTTP」，要在 S3 Bucket Policy 寫什麼？",
        options: [
          "加入一條 Effect: Deny，搭配條件 aws:SecureTransport 為 false",
          "把儲存層級改成 Glacier",
          "只要開啟 Versioning 就會強制 HTTPS"
        ],
        answer: 0,
        explain: "標準必考設定！用明確 Deny 擋掉 `aws:SecureTransport: false`，就能確保所有不安全的 HTTP 連線通通被拒。"
      },
      nextTip: "S3 核心你已經全部通關了！下一關來學怎麼讓網站遇到雙 11 流量暴增也不會當機。"
    },
    {
      id: "guide-saa-5",
      stepNum: 5,
      level: "Level 1 架構升級",
      title: "網站爆紅不當機：負載平衡、排隊解耦與快取加速",
      duration: "6 分鐘",
      story: "想像一家爆紅拉麵店：如果只有 1 個店員同時收錢、煮麵、洗碗，只要來 50 個客人店就癱瘓了！雲端高可用架構的精髓就是「分工＋排隊＋快取」，讓每個環節都能獨立撐住突發流量。",
      metaphors: [
        { icon: "💁", name: "ALB + Auto Scaling", desc: "迎賓櫃檯（ALB）把客人分流給多位店員（EC2），人變多就自動叫支援（Auto Scaling）。" },
        { icon: "🎟️", name: "SQS（抽號碼牌佇列）", desc: "把點餐與煮麵「解耦」：訂單先排進 SQS，就算瞬間湧進一萬筆也不會沖垮後端！嚴格順序防重複扣款就用 SQS FIFO。" },
        { icon: "📢", name: "SNS + 多個 SQS（大聲公廣播）", desc: "一筆訂單同時通知「寄信、扣庫存、記帳」三個部門各自排隊處理（Fan-out 扇出模式）。" },
        { icon: "⚡", name: "ElastiCache / Read Replica", desc: "熱賣資訊放記憶體快取（ElastiCache），大量報表查詢分流到唯讀副本（Read Replica），別把主資料庫累垮！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：搶救雙 11 崩潰電商的 4 個緊急危機",
        instruction: "你是值班架構師，請針對 4 個線上故障挑出正確救援方案：",
        items: [
          {
            prompt: "1. 危機 A：促銷結束流量下降，Auto Scaling 關掉幾台 EC2 後，顧客全部突然被登出、購物車清空！",
            options: ["把登入 Session 移到外部共用的 ElastiCache (Redis) 或 DynamoDB", "從此永久關閉 Auto Scaling 縮容"],
            answer: 0,
            explain: "把 Web 伺服器變成『無狀態（Stateless）』，狀態存在外部共享快取/DB，伺服器怎麼增減都不會登出！"
          },
          {
            prompt: "2. 危機 B：財務部月底跑大量分析報表查詢，把主 RDS 資料庫 CPU 衝到 99% 影響顧客下單！",
            options: ["開啟 RDS Multi-AZ 讓報表去讀備援機", "建立 RDS Read Replica，把報表查詢指過去"],
            answer: 1,
            explain: "避開經典陷阱！Multi-AZ 備援機不接讀取流量，分擔讀取壓力必須用 Read Replica！"
          },
          {
            prompt: "3. 危機 C：刷卡系統必須嚴格照順序處理，而且絕對不能因為重試造成重複扣款！",
            options: ["Amazon SQS FIFO（嚴格順序＋恰好一次去重）", "Amazon SQS Standard"],
            answer: 0,
            explain: "看到『嚴格順序＋不可重複處理』就是 SQS FIFO 的標準場景。"
          },
          {
            prompt: "4. 危機 D：一段資料轉檔工作需要執行 45 分鐘，且不想管理底層 EC2 伺服器，該用誰？",
            options: ["AWS Lambda（上限 15 分鐘）", "Amazon ECS on AWS Fargate（無伺服器容器，無 15 分鐘上限）"],
            answer: 1,
            explain: "超愛考的數字！Lambda 單次最多只能跑 15 分鐘，超過就改用 ECS Fargate 或 AWS Batch。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：如果想要一個事件（例如影片上傳）同時觸發「轉檔」、「產生縮圖」、「安全審核」三個獨立微服務，而且其中一個服務維修時不能漏掉通知，最佳組合是？",
        options: [
          "SNS Topic 扇出（Fan-out）推送給 3 個各自的 SQS Queue",
          "3 個微服務共用同一個 SQS Queue 搶訊息",
          "把影片存在 EC2 本機硬碟"
        ],
        answer: 0,
        explain: "滿分！SNS 負責一對多複製訊息，每個下游服務擁有自己的 SQS 佇列緩衝，維修恢復後繼續消費不漏單。"
      },
      nextTip: "你已經學會 SAA-C03 最核心的高可用與解耦架構！最後一關來學「怎麼選最省錢的運算方案」就正式畢業進攻模擬考！"
    },
    {
      id: "guide-saa-6",
      stepNum: 6,
      level: "Level 1 → 準備上考場",
      title: "精打細算大師：EC2 計費省錢法與正式衝刺銜接",
      duration: "5 分鐘",
      story: "AWS 架構師考試最後一塊拼圖（佔 20%）就是「用對計費模式幫老闆省錢」。只要記住這 3 種買法（原價單買、買年票打折、搶超便宜可中斷晚鳥票），成本題幾乎全部秒殺！",
      metaphors: [
        { icon: "🎫", name: "On-Demand（隨開隨停原價）", desc: "短期測試、不可中斷的突發流量，用多少算多少但單價最高。" },
        { icon: "💳", name: "Compute Savings Plans（最彈性年票）", desc: "穩定 24/7 跑 1～3 年，承諾固定消費換最高 66% 折扣，還支援跨 EC2 機型、換 Graviton 或遷移至 Fargate/Lambda！" },
        { icon: "⚡", name: "EC2 Spot Instances（最高省 90%）", desc: "AWS 閒置算力特價出清！但系統可能提前 2 分鐘通知回收，非常適合「可中斷、有 Checkpointing」的影片轉檔與批次計算。" },
        { icon: "🌍", name: "CloudFront（全球邊緣快取）", desc: "把熱門圖片快取在離全球用戶最近的邊緣節點，不只載入變快，對外傳輸費還比直接從 S3 下載更便宜！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 結業實作：幫 CFO 省下 70% 雲端帳單",
        instruction: "請替以下 3 個工作負載挑選最具成本效益的方案：",
        items: [
          {
            prompt: "1. 每晚執行的大量影片轉檔任務，程式支援 Checkpointing 中斷續跑，只要隔天早上跑完即可",
            options: ["EC2 Spot Instances（最高省 90%）", "Dedicated Hosts", "On-Demand"],
            answer: 0,
            explain: "批次＋可容忍中斷＋支援 Checkpointing → Spot Instances 是成本最佳解！"
          },
          {
            prompt: "2. 24/7 穩定運行的核心網站，但明年計畫從 Intel EC2 逐步遷移到 ARM Graviton 與 Fargate",
            options: ["Compute Savings Plans（跨機型與 Fargate 皆享折扣）", "Standard Reserved Instance（綁定單一機型）"],
            answer: 0,
            explain: "Compute Savings Plans 彈性最高，未來換 CPU 架構或轉移到 Fargate 依然持續享折扣！"
          },
          {
            prompt: "3. 全球使用者每天重複從 S3 下載同一批高畫質海報，導致 S3 出口流量帳單暴增",
            options: ["在 S3 前方加掛 Amazon CloudFront 做邊緣快取", "把 EC2 規格加大一倍"],
            answer: 0,
            explain: "CloudFront 快取命中就不用回源抓 S3，大幅降低出口費並讓全球載入飛快。"
          }
        ]
      },
      quiz: {
        question: "結業確認題：恭喜完成零基礎 6 關！接下來想在這個網站穩紮穩打準備 SAA-C03，最推薦的下一步是什麼？",
        options: [
          "先去「實作沙盒」親手破完 IAM / VPC / 架構 / CLI 任務，再開啟「模擬考練習模式（每次 5–10 題）」邊看詳解邊刷題",
          "完全不做題直接去考場碰運氣",
          "把 1000 頁英文白皮書從第一頁死背到最後一頁"
        ],
        answer: 0,
        explain: "太棒了！你已經具備所有基礎直覺，現在點進「🧪 實作練習沙盒」和「📝 模擬考（練習模式）」就會發現全部都看得懂了！"
      },
      nextTip: "🎉 恭喜完成 SAA-C03 零基礎實戰營全部 6 關！你現在可以自信地進攻「實作沙盒」、「閃卡對照表」與「模擬考」囉！"
    }
  ],

  MLA: [
    {
      id: "guide-mla-1",
      stepNum: 1,
      level: "Level 0 ML 入門",
      title: "資料準備防雷課：別讓 AI「作弊偷看答案」與選對評分標準",
      duration: "6 分鐘",
      story: "訓練 AI 模型就像教學生準備大考：如果你把模擬考題（測試集）混進平常練習（訓練集），學生考前拿 99 分全是假的！另外，如果 1000 筆交易只有 1 筆盜刷，全猜「沒盜刷」也有 99.9% 正確率——所以一定要會看對的指標。",
      metaphors: [
        { icon: "✂️", name: "先切分再前處理（防 Data Leakage）", desc: "一定要先把資料切成 Train / Validation / Test，接著「只能用 Train」去算平均值/標準化或做 SMOTE，絕不能全體一起算！" },
        { icon: "🏪", name: "SageMaker Feature Store", desc: "確保『訓練時算的特徵』跟『上線即時推論算的特徵』完全一模一樣，避免 Training-Serving Skew。" },
        { icon: "🎯", name: "Precision（怕誤報）vs. Recall（怕漏抓）", desc: "垃圾信過濾怕把重要信誤殺 → 看 Precision；癌症篩檢／盜刷偵測絕對不能漏抓 → 看 Recall 或 PR-AUC！" },
        { icon: "🌊", name: "Fast File Mode", desc: "訓練資料有好幾個 TB 存在 S3 時，直接串流讀取免等待下載、不撐爆硬碟！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：當一回稱職的 ML 資料守門員",
        instruction: "請針對 4 個常見資料情境挑出正確做法：",
        items: [
          {
            prompt: "1. 為了防止資料洩漏（Data Leakage），切分資料集與 StandardScaler 標準化的正確順序是？",
            options: ["先全體資料標準化，再切分 Train / Test", "先切分 Train / Test，再只對 Train 執行 fit 並 transform 到 Test"],
            answer: 1,
            explain: "永遠先切分！測試集必須模擬完全沒看過的未來真實資料。"
          },
          {
            prompt: "2. 信用卡盜刷佔全體交易不到 0.2%，模型全部猜『正常』Accuracy 就有 99.8%，該改看哪個指標？",
            options: ["繼續只看 Accuracy", "改看 PR-AUC、Recall 與 F1-Score"],
            answer: 1,
            explain: "極端不平衡資料下 Accuracy 毫無意義，應看 PR-AUC / Recall / F1。"
          },
          {
            prompt: "3. 訓練時用 Python 算特徵、上線用 Java 重寫導致模型準度大跌，AWS 哪個服務專門根治這問題？",
            options: ["SageMaker Feature Store（統一 Offline + Online 特徵）", "Amazon Glacier"],
            answer: 0,
            explain: "Feature Store 就是為了徹底解決 Training-Serving Skew 而生的！"
          },
          {
            prompt: "4. S3 上有 4 TB 訓練圖片，每次訓練光下載就要等 2 小時還爆磁碟，該開哪個模式？",
            options: ["SageMaker Fast File Mode（直接串流 S3 資料）", "把圖片塞進 DynamoDB"],
            answer: 0,
            explain: "Fast File Mode 免下載整包資料即可秒速開訓！"
          }
        ]
      },
      quiz: {
        question: "過關確認題：銀行想在「還沒開始訓練模型前」，就先檢查原始資料集有沒有對特定年齡或性別產生偏見，應使用哪個工具？",
        options: [
          "Amazon SageMaker Clarify（Pre-training Bias Report）",
          "AWS CloudTrail",
          "Amazon Route 53"
        ],
        answer: 0,
        explain: "沒錯！SageMaker Clarify 同時負責訓練前偏見檢查與訓練後 SHAP 可解釋性。"
      },
      nextTip: "資料關卡過關！下一關我們直接進入你最有興趣的「深度學習訓練除錯與多 GPU 分散式策略」。"
    },
    {
      id: "guide-mla-2",
      stepNum: 2,
      level: "Level 1 深度學習實戰",
      title: "深度學習訓練救火隊：過擬合、CUDA OOM 與省 GPU 調參",
      duration: "6 分鐘",
      story: "跑深度學習最常遇到三大慘案：(1) 模型只會死背訓練集；(2) 模型太大單張 GPU 顯存爆炸（CUDA OOM）；(3) 調超參數把 GPU 帳單燒穿！這關讓你一次學會三個標準解法。",
      metaphors: [
        { icon: "📚", name: "Overfitting（死背症）", desc: "Training Loss 很低但 Validation Loss 反而上升 → 解藥是 Dropout、L2 Weight Decay、Data Augmentation 與 Early Stopping。" },
        { icon: "🤝", name: "Data Parallelism（分工讀資料）", desc: "單張 GPU 裝得下模型，但資料太多 → 每張卡放同一份模型，分頭跑不同資料批次再同步梯度。" },
        { icon: "🏋️", name: "Model Parallelism（合力扛大模型）", desc: "70B 超大模型單張 GPU 根本塞不下（CUDA OOM）→ 把模型切開分層／分張量放到多張 GPU 一起扛！" },
        { icon: "⏱️", name: "Hyperband + Managed Spot", desc: "調參時自動提前砍掉表現差的組合（Hyperband），搭配可續跑的 Spot GPU 最高省 70–90% 訓練費！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：搶救 3 個深度學習訓練災難",
        instruction: "觀察訓練報錯或曲線異常，挑出正確處置方式：",
        items: [
          {
            prompt: "1. PyTorch 訓練集準確率 99.5%，但驗證集卡在 73% 且 Validation Loss 持續飆升",
            options: ["這是過擬合 → 加入 Dropout、L2 正則化、資料增強與 Early Stopping", "這是欠擬合 → 把模型層數再加深一倍"],
            answer: 0,
            explain: "訓練好、驗證差就是典型 Overfitting，必須透過正則化與早停提升泛化能力！"
          },
          {
            prompt: "2. 微調 70B 大型語言模型時，單張 GPU 直接報錯 `CUDA Out of Memory (OOM)`",
            options: ["把 Batch Size 調大 4 倍", "改用 Model Parallelism（張量/管線並行或 FSDP）把模型切分跨多顆 GPU"],
            answer: 1,
            explain: "模型本身塞不下單卡顯存時，必須用 Model Parallelism（調大 Batch Size 只會爆更慘！）。"
          },
          {
            prompt: "3. 用 SageMaker 調超參數太燒 GPU 預算，想自動早停表現差的超參數試驗",
            options: ["選擇 Hyperband 策略並開啟 Managed Spot Training + Checkpointing", "用 Grid Search 把所有組合跑滿 200 Epoch"],
            answer: 0,
            explain: "Hyperband 專治深度學習調參省費，搭配 Spot Training 省上加省！"
          }
        ]
      },
      quiz: {
        question: "過關確認題：希望在深度學習訓練過程中，一旦發生「梯度消失（Vanishing Gradients）」或 Loss 變 NaN 就自動偵測並停機止血，該啟用什麼工具？",
        options: [
          "Amazon SageMaker Debugger",
          "Amazon Athena",
          "AWS Snowball"
        ],
        answer: 0,
        explain: "完全正確！SageMaker Debugger 內建多種深度學習規則，即時監控張量異常並自動停止浪費錢的訓練。"
      },
      nextTip: "深度學習核心除錯已掌握！下一關來看 2026 MLA-C02 最熱門的新重點：生成式 AI（RAG / Bedrock / Guardrails）。"
    },
    {
      id: "guide-mla-3",
      stepNum: 3,
      level: "Level 1 生成式 AI 實戰",
      title: "打造企業 LLM 應用：秒懂 Prompt、RAG、Fine-Tuning 與護欄",
      duration: "5 分鐘",
      story: "很多新手以為讓 AI 懂公司內部資料就一定要花大錢重新訓練模型——其實大錯特錯！在 AWS MLA-C02 考試裡，懂得依成本與需求挑對「口頭交代 / 開卷查書 / 送特訓班」是超高頻得分關鍵。",
      metaphors: [
        { icon: "💬", name: "Prompt Engineering（口頭交代）", desc: "最省最快，給幾個範例（Few-shot）就能引導輸出，完全不動權重。" },
        { icon: "📖", name: "RAG / Bedrock Knowledge Bases（開卷考）", desc: "公司規章「每天更新」且要「附出處引用」？把 PDF 放 S3 向量化，讓 AI 先查再答，零重訓又大幅減少幻覺！" },
        { icon: "🎓", name: "Fine-Tuning / LoRA（送特訓班）", desc: "想固定特定品牌語氣、特殊 JSON 輸出格式（資料不常變）才用標註範例做微調。" },
        { icon: "🛡️", name: "Amazon Bedrock Guardrails（安檢門）", desc: "自動把員工誤打的身分證字號遮罩、擋掉惡意 Prompt Injection 與違規投資建議！" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 馬上動手做：幫企業挑選最划算的 GenAI 方案",
        instruction: "請選出最符合成本效益與需求的設計：",
        items: [
          {
            prompt: "1. 打造內部人資機器人，要回答『每天更新的請假與報銷規章』並附上文件出處、成本最低",
            options: ["RAG（Amazon Bedrock Knowledge Bases）", "每天花大錢重跑一次全參數 Fine-Tuning"],
            answer: 0,
            explain: "動態事實知識＋來源引用＋低成本 → 必選 RAG！"
          },
          {
            prompt: "2. 希望免管理任何 GPU 伺服器，直接透過 API 呼叫 Claude / Nova 等先進基礎模型",
            options: ["Amazon Bedrock（全託管 Serverless API）", "自己買 8 張 H100 從零預訓練"],
            answer: 0,
            explain: "Amazon Bedrock 免管底層 GPU，按 Token 用量計費最省心。"
          },
          {
            prompt: "3. 客服機器人要防止顧客輸入信用卡號外洩，並阻擋惡意越獄（Prompt Injection）",
            options: ["掛載 Amazon Bedrock Guardrails", "只寫一行提示詞祈禱 AI 聽話"],
            answer: 0,
            explain: "Bedrock Guardrails 原生提供 PII 遮罩、Denied Topics 與 Prompt Attack 防護。"
          }
        ]
      },
      quiz: {
        question: "過關確認題：如果團隊需要把開源模型（例如 Llama）部署到完全由自己掌控 GPU 實例與私有容器環境的專屬端點，應優先選哪個服務？",
        options: [
          "Amazon SageMaker JumpStart",
          "Amazon S3 Glacier",
          "AWS Budgets"
        ],
        answer: 0,
        explain: "答對了！全託管免管實例選 Bedrock；需要掌控底層 GPU 與開源模型容器選 SageMaker JumpStart。"
      },
      nextTip: "超讚！最後一關來學怎麼把練好的深度學習模型省錢送上線，並且讓它在退化時自動重訓！"
    },
    {
      id: "guide-mla-4",
      stepNum: 4,
      level: "Level 1 → 準備上考場",
      title: "模型上線不漏氣：SageMaker 四大推論端點與自動漂移監控",
      duration: "6 分鐘",
      story: "模型練好不是結束，送上線才真正考驗工程功力！選錯推論端點會讓 GPU 整夜空轉白燒錢，沒開監控會讓模型悄悄變笨好幾個月都沒人發現。",
      metaphors: [
        { icon: "⚡", name: "Real-Time Inference", desc: "24 小時待命的急診櫃檯（<=25MB、<=60秒、支援 GPU），適合穩定低延遲 API。" },
        { icon: "🔔", name: "Serverless Inference", desc: "按鈴才開門的無人商店（<=4MB、沒流量不收費，但「不支援 GPU」且有冷啟動）。" },
        { icon: "📦", name: "Asynchronous Inference", desc: "大型包裹窗口（最大 1GB、最長跑 1 小時、支援 GPU、沒單可自動縮到 0 台省錢！）。" },
        { icon: "🌙", name: "Batch Transform", desc: "半夜整批算完 S3 上千萬筆資料就關機，完全不留常駐端點。" }
      ],
      practice: {
        type: "matching",
        title: "🛠️ 結業實作：幫 4 種 AI 服務挑對推論與監控架構",
        instruction: "依場景挑出最省錢又穩定的部署方式：",
        items: [
          {
            prompt: "1. 醫師上傳 400 MB 醫療影像進行 GPU 推論（需 3 分鐘），夜間無流量希望縮至 0 台省錢",
            options: ["SageMaker Asynchronous Inference", "SageMaker Serverless Inference"],
            answer: 0,
            explain: "大檔案(>25MB)＋長耗時(>60s)＋需要 GPU＋縮容至 0 → 唯一解就是 Asynchronous Inference！"
          },
          {
            prompt: "2. 每天凌晨 2 點對 S3 裡 500 萬筆會員資料離線計算隔天流失風險名單",
            options: ["SageMaker Real-Time Endpoint", "SageMaker Batch Transform"],
            answer: 1,
            explain: "離線整批預測不需常駐 API，用 Batch Transform 跑完即關機最省錢！"
          },
          {
            prompt: "3. 想用真實線上流量測試新模型 v2 的速度，但絕不能讓真實用戶看到 v2 的結果",
            options: ["Shadow Testing（影子測試）", "直接一次性覆蓋上線"],
            answer: 0,
            explain: "Shadow Testing 背景複製流量給新模型評估，對線上用戶零風險！"
          },
          {
            prompt: "4. 核貸模型要 6 個月後才知道有沒有違約（沒有 Ground Truth），想提早發現輸入客群變了",
            options: ["SageMaker Model Monitor — Data Quality Monitoring（監測 Data Drift）", "只看 CPU 使用率"],
            answer: 0,
            explain: "Data Quality Monitor 比對輸入特徵分佈與 Baseline，不需要真實標籤就能抓異常！"
          }
        ]
      },
      quiz: {
        question: "結業確認題：想進一步把大型深度學習模型的線上推論成本壓低並提升吞吐量，AWS 專為「推論」設計的自研晶片實例是哪一個？",
        options: [
          "Inf2（AWS Inferentia2）搭配 AWS Neuron SDK",
          "t3.micro 通用型實例",
          "Amazon EFS"
        ],
        answer: 0,
        explain: "太棒了！口訣：Trainium (Trn) 管訓練降本，Inferentia (Inf2) 管推論降本！"
      },
      nextTip: "🎉 恭喜完成 MLA-C02 零基礎實戰營全部 4 關！現在可以進攻「實作沙盒」的 SageMaker / Bedrock CLI 實戰與模擬考題庫囉！"
    }
  ]
};
