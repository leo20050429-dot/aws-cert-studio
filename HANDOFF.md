# AWS Cert Studio — 跨裝置 Antigravity 對話交接檔 (`HANDOFF.md`)

> **給另一台電腦的 Antigravity 代理**：請先完整閱讀本文件。這是使用者在另一台電腦上歷經 16 次版本迭代所建立的專案上下文、開發鐵律、檔案地圖與近期任務狀態。請嚴格遵守下方的「核心開發鐵律」以延續先前的對話默契，避免重蹈已修正的舊問題。

---

## 1. 專案基本資訊

- **專案名稱**：**AWS Cert Studio**（零成本、零依賴、純靜態前端 AWS 雙證照全方位備考與實作平台）
- **目標證照**：
  - **AWS Certified Solutions Architect – Associate (`SAA-C03`)**（官方 4 Domains / 14 Tasks，100% 覆蓋）
  - **AWS Certified Machine Learning Engineer – Associate (`MLA-C02`)**（官方 4 Domains / 12 Tasks，100% 覆蓋）
- **線上正式版（GitHub Pages）**：https://leo20050429-dot.github.io/aws-cert-studio/
- **GitHub Repository**：https://github.com/leo20050429-dot/aws-cert-studio （分支：`main`，自動部署工作流：`.github/workflows/deploy-pages.yml`）
- **目前線上版本**：**`v29`**（`index.html` 靜態資源版本參數 `?v=29`）
- **Demo 展示影片（TAICA 期末報告）**：https://youtu.be/MPZ8lfFLgPs （片長 2:58，公開）

---

## 2. 使用者背景與核心開發鐵律（必讀！）

使用者是**零雲端基礎、零預算**的學生，偏好**「學中做、做中學」**的紮實訓練（**不是速成班**）。過去 16 版迭代中，使用者親自實測並確立了以下不可違反的產品準則：

1. **語言與術語規範**
   - 一律使用**繁體中文（台灣用語）**搭配**正確英文 AWS 服務名稱、API Action、參數名**。
2. **純靜態零費用架構（Zero-Cost SPA）**
   - 維持原生 **HTML5 / CSS3 / Vanilla ES6 JavaScript**（無需建置工具、無需後端伺服器、免綁信用卡、可直接由 GitHub Pages 或離線開啟）。
3. **100% 官方考綱完整度（絕非速成）**
   - SAA-C03（16 知識單元 / 7 比較矩陣 / 22 閃卡 / 32 模考題 / 20 固定實作）與 MLA-C02（12 知識單元 / 6 比較矩陣 / 20 閃卡 / 28 模考題 / 15 固定實作）均完整涵蓋官方考綱，不可刪減。
4. **絕對無劇透（Anti-Spoiler）原則 — 極重要！**
   - **禁止選項洩密**：所有選擇題與下拉選單絕不可在括號內加上洩漏答案的提示（例如禁止寫「免費」「最佳」「最省錢」「推薦」）。
   - **雙層敘述分離**：任務主敘述（`scenario` / `goal` / `desc`）必須像真實 AWS 考題，**只描述商業、資安或故障需求與目標資源名稱**，絕不直接寫出要用的 Action、Condition Key 或 CLI 旗標；詳細技術操作清單一律收合於預設關閉的 **`🛠️ 展開操作規格對照`**（`opsSpec`）抽屜中。
   - **防預先破梗**：IAM 自動化測試案例在執行驗證前隱藏底層 Action / Resource 語法；VPC 拓撲 SVG 在按下「執行封包追蹤驗證」前維持中性藍色（不提前亮綠／紅），改選任何選項時立即清除舊燈號。
   - **高混淆防猜題**：VPC 與 IAM 下拉選單一律維持 **5～6 個等長、逼真的 AWS 干擾選項**，杜絕靠字數長短或二選一猜題。
5. **零生詞門檻原則（全站白話辭典）**
   - 嚴禁在題目、選項或關卡中突然出現未解釋過的技術名詞（先前曾補齊 `Sticky Session`、`Shard`、`Apache Parquet`、`Schema`、`Data Firehose`、`Pilot Light`、`CDC`、`FSDP`、`Clarify` 等）。
   - 全站白話辭典目前共 **77 詞**（位於 `data/guided_lessons.js`）。新增任何新題目或功能時，若出現新專有名詞，務必同步補進辭典，確保「每題自動偵測名詞抽屜」與頂部 **`📖 名詞速查`** 都能即時查到。
6. **輸入友善與響應式防跑版**
   - IAM 實作預設提供「視覺積木編輯器」並與下方 JSON 雙向同步；CLI 實作提供含干擾項的詞彙積木與鍵盤 `↑`/`↓` 歷史指令。
   - CSS Grid 容器務必保留 `min-width: 0`（如 `.iam-cond-grid`、`.vpc-controls-grid`），防止超長 AWS 參數名（如 `aws:MultiFactorAuthPresent`）撐爆破版或截斷選項文字。
7. **非破壞性測試鐵律（保護使用者進度！）**
   - 在瀏覽器 QA 測試本網站時，**絕對不可**直接點擊完成按鈕污染使用者原本的 `localStorage` 學習進度；任何測試必須先備份狀態並在結束後完整還原（或於無痕／隔離狀態執行）。
8. **上線快取更新紀律**
   - 每次修改 CSS / JS 並推上 GitHub 前，務必遞增 `index.html` 中所有 `<link>` 與 `<script>` 的 `?v=16` 版本查詢參數（下一版為 `?v=17`），確保 GitHub Pages 使用者端立刻載入最新版。

---

## 3. 程式碼檔案地圖

```text
aws-cert-studio/
├── index.html                  # 主入口、側邊欄、頂部進度條、名詞速查 Modal、同步 Modal（目前資產 ?v=16）
├── css/
│   └── styles.css              # 全站深／淺色主題、響應式 Grid、IAM/VPC 沙盒與擬真 AWS Console 樣式
├── data/
│   ├── guided_lessons.js       # 10 關零基礎「學中做實戰營」（6 SAA + 4 MLA）＋ 全站 77 詞白話辭典
│   ├── knowledge_saa.js        # SAA-C03 官方 14 Tasks：16 單元知識、7 比較矩陣、22 閃卡
│   ├── knowledge_mla.js        # MLA-C02 官方 12 Tasks：12 單元知識、6 比較矩陣、20 閃卡
│   ├── questions_saa.js        # SAA-C03 模擬考 32 題（已去劇透）
│   ├── questions_mla.js        # MLA-C02 模擬考 28 題（已去劇透）
│   ├── labs_data.js            # 4 大實作沙盒共 35 題固定題（20 SAA + 15 MLA），含純考場敘述與 opsSpec
│   └── console_missions.js     # 擬真 AWS Management Console 8 道企業實戰工單（5 SAA + 3 MLA）
├── js/
│   ├── store.js                # 進度管理、加權完成度計算、上次學習足跡、BigInt 23 字超短同步碼 (AWS2-...)
│   ├── cloud_sync.js           # #sync= 一鍵連結同步 ＋ 選配個人 GitHub Private Gist 自動同步
│   ├── app.js                  # 路由、儀表板渲染、全局續學條、頂部 77 詞「名詞速查」搜尋彈窗
│   ├── guided.js               # 學中做實戰營互動引擎（生活比喻 → 動手配對 → 過關題）
│   ├── knowledge.js            # 知識單元、比較矩陣、間隔重複閃卡引擎
│   ├── exam.js                 # 模擬考（練習／ESL 計時、100–1000 比例計分、中斷續考、錯題本）
│   ├── labs.js                 # 4 大沙盒引擎（IAM 規則評估器、VPC 封包追蹤 SVG、架構積木、CLI 終端機）＋ 每題自動名詞抽屜
│   ├── lab_generator.js        # 3 合 1「無限 Roll + AI 出題」模組（離線參數化 Roll / 免 Key AI 橋接 JSON 匯入 / 本機 Gemini 2.5 Flash 直連）
│   └── console_sim.js          # 9 大服務「擬真 AWS Management Console」狀態機（S3, VPC, IAM, EC2/ALB/ASG, SQS, DynamoDB, CloudFront, SageMaker AI, Bedrock）
└── .github/workflows/
    └── deploy-pages.yml        # 推送 main 自動部署至 GitHub Pages
```

---

## 4. 版本迭代演進摘要（v1 → v16）

- **v1 – v9**：建置雙證照架構、儀表板進度追蹤與續學功能、10 關「學中做實戰營」、IAM 視覺積木與 CLI 詞彙拼裝器、BigInt Bitmask + Base36 進度壓縮（從 3,815 字壓縮至約 23 字短碼 `AWS2-...`，縮減 99.4%）。
- **v10**：全面補齊 SAA-C03（14 Tasks）與 MLA-C02（12 Tasks）100% 官方考綱，實作沙盒擴充至 35 題，修復實作清單編號跳號（`1→2→4→3`）。
- **v11**：4 大沙盒底部全面加入 3 合 1 **`🎲 隨機抽題實戰（Roll 無限情境）`**（離線 Roll ＋ 免 Key AI 橋接 JSON 匯入 ＋ 本機選配 `gemini-2.5-flash` 直連）。
- **v12**：修正 IAM Condition Key（如 `aws:MultiFactorAuthPresent`）長字串溢出右欄，補上 `.iam-cond-grid` 與 `min-width: 0`。
- **v13**：全面推行「無劇透雙層架構」——35 題固定實作與 Roll/AI 出題提示詞改為純商業考場敘述，具體技術參數收合進 `🛠️ 展開操作規格對照`，並隱藏 IAM 測試案例執行前的底層 Action/Resource。
- **v14**：所有 VPC 下拉擴充至 5 個等長高混淆選項（IAM Condition 擴充至 6 個），修正選項文字截斷（`.vpc-controls-grid`），並移除驗證前 SVG 提前亮綠/紅的破梗設計。
- **v15**：白話辭典從 37 詞擴充至 **77 詞**，新增「每題自動偵測專有名詞抽屜」與頂部常駐 **`📖 名詞速查`** 搜尋視窗。
- **v16**：打造完整獨立頁籤 **`🖥️ 擬真 AWS Management Console`**（深藍頂部列、服務即時搜尋、Region 切換器、9 大核心服務互動面板、跨元件狀態連動如 VPC Endpoint 自動寫入 Private Route Table、8 道企業工單稽核 ＋ 自由探索沙盒）。
- **v17**：升級介面視覺質感——新增低調「邊緣微霓虹光暈」（支援 SAA 琥珀橘×電青 / MLA 幻紫×電青雙色呼應及淺色模式適配）、液態滑動選單指示條（Hover 追蹤光板＋點擊彈性滑動霓虹光條＋雙證照膠囊滑塊）與流暢分頁過場動畫。
- **v18**：新增旗艦分頁 **`⚡ AWS 系統即時模擬器`**（`data/sys_sim_scenarios.js`、`js/sys_sim.js`）——整合互動 SVG 標準架構拓撲畫布、60fps 即時封包粒子流動、4 種一鍵混沌故障注入（炸毀 AZ-1a / RDS 斷線 / DDoS-SQLi / 雙11爆量）、動態 ASG/GPU 自動擴縮、即時 CloudWatch 迷你走勢圖與月費計算機、單筆封包逐跳追蹤、4 套標準範本與 6 大企業救火關卡（採獨立進度鍵 `aws_cert_studio_sys_sim_v1` 不更動原完成度百分比）；全站白話辭典擴充至 **83 詞**。
- **v19**：全面升級多裝置 **RWD（Responsive Web Design）響應式版型系統**（桌機 / 平板 `<=1024px` / 手機 `<=760px` / 小螢幕手機 `<=480px`）——修正手機 Topbar 撐寬、進度條與表單跑版、IAM/VPC/控制台與即時模擬器全自動折疊單欄、硬體加速滑出側邊欄＋霧面遮罩與 `Esc` 關閉、長字串防破版與 iOS 安全區適配。
- **v20**：大幅擴充並打磨實戰案例與新增浮動學習小助手——(1) **AWS 系統即時模擬器**由 6 關倍增至 **12 道企業救火案例（8 SAA ＋ 4 MLA）**與 **5 套範本**，新增證照篩選膠囊、點紅燈／警示直達異常節點修復、以及每關自動白話名詞抽屜；(2) **擬真 AWS 控制台**由 8 關擴充至 **12 道企業工單（7 SAA ＋ 5 MLA ＋ 自由沙盒）**；(3) 新增全站右下角浮動 **「🤖 AWS 學習小助手」**（`js/assistant.js`），支援 4 大分頁（即時畫面情境情報、6 大分類服務選型速查、結合 83 詞白話辭典＋即時系統診斷的離線問答、以及個人弱點診斷雷達），全程零費用、無劇透且支援 RWD 手機版。
- **v21**：全面升級為 **Apple 簡約霧面玻璃設計語言 ＋ 桌機懸浮滑出式抽屜工具列**——桌機版工具列平常收合為 62px 懸浮圓角玻璃圖示列，滑鼠移入絲滑展開為 268px 霧面玻璃抽屜（零版面抖動，並附 `📌` 釘選鍵與精簡雙證照快速鈕）；全站配色、字體層次、霧面 Topbar、膠囊按鈕與細膩邊緣微光同步調校至 Apple 簡約實用美學（深色曜石黑 `#08090D` × 淺色 `#F5F5F7`），手機／平板保留完整 RWD 抽屜。
- **v22**：修復小助手抬頭 4 顆分頁鈕點擊監聽與手機觸控區優化。
- **v23**：將小助手重製為 **2× Retina HTML5 Canvas 即時演算「液態極光呼吸光球（Liquid Aurora Orb）」**（4 層流動極光光帶＋玻璃高光＋透明外暈自然收束，徹底根除 iOS WebKit CSS blur 方形漏框 Bug）。
- **v24（GA 上市打磨版）**：通過全站上市標準審核並修復全部 10 項檢出項目——清除 `labs.js` 兩關 MLA VPC SVG 殘留之未驗證破梗色、修正 `sys_sim.js` 與 `labs.js` 於 Apple 淺色模式的 SVG 字色對比、儀表板自動隱藏重複的頂部續學條並新增兩大旗艦模擬器入口卡、補齊 `resumeLastProgress()` 對 `console`/`syssim` 的支援、更新全站舊文案數字（83 詞 / 12 關）、新增內嵌 SVG Favicon 與 Open Graph 分享 Meta、全站即時數據改為 `tabular-nums` 等寬防抖與異常節點紅光脈衝提示。
- **v25（全站高幀率互動與 Hover 順暢度優化）**：針對滑鼠於選項間高速滑動與複雜模擬器互動之卡頓瓶頸進行全面渲染管線重構——(1) 移除全螢幕 `neonEdgeBreath` 60fps 呼吸動畫與常駐 `backdrop-filter` GPU 模糊回讀，改以高質感半透明漸層與髮絲邊框維持 Apple 視覺美學；(2) 移除大型容器 `.card` 的 hover 陰影重繪，並將模考選項、實作清單、架構積木、控制台服務磚與模擬器開關改為零延遲即時高亮（消除滑動殘影重繪）；(3) 側邊欄新增固定高度 `.track-slot` 消除展開時 `nav-menu` 垂直位移（0px）、快取選單座標並移除 hover 排版位移；(4) `sys_sim.js` 重構為原地 SVG 屬性修補（事件委派、不再每 0.9 秒重建整張 SVG）、純數學貝茲路徑計算，並將封包粒子與紅燈警示環移至獨立 GPU 圖層的 2D `<canvas>` 疊層，徹底消除 SVG 每幀排版與重繪；(5) `assistant.js` 極光光球改為 20fps＋滑鼠互動讓渡節流與背景分頁自動休眠，`app.js` 分頁動畫結束即釋放暫存合成圖層。
- **v26（雙雲端工作區空間轉移 Transfer ＋ 全站天空氛圍與白天黑夜切換鈕）**：(1) 全面升級 `toast()` 支援 `key` 原地覆寫更新、相同訊息去重與最多 2 則上限，徹底根除快速連按導致右側提示框多次堆疊；(2) 打造「雲端工作區 1（`SAA-C03` 電光藍×琥珀橘）⇄ 雲端工作區 2（`MLA-C02` 幻紫×電青）」空間轉移引擎 `switchWorkspaceTrack()`——含二段式純 GPU 方向性空間滑移、色光掃過特效與單一實體 Dynamic-Island 轉移指示膠囊；(3) 頂部列新增太陽／雲朵 ⇄ 月亮／星空互動滑動膠囊「白天黑夜切換鈕」（與側邊欄按鈕雙向同步，附日出／夜幕微光轉場），並將全站升級為零重繪固定式「晴空雲海（白天）／深藍極光星空（黑夜）」天空視覺風格（雲端 1 與雲端 2 各自擁有專屬天空色調）。
- **v27（AWS CLI 零基礎互動式引導系統 ＋ 分步語法槽位拼裝器）**：徹底解決新手進入 CLI 沙盒即面對空白終端機與散亂英文指令的門檻——(1) 頂部新增預設展開（可收合記憶）之「🎓 30 秒看懂萬用四段公式＋3 關互動點擊熱身」（依序體驗 `aws s3 ls`、`aws sts get-caller-identity`、`aws ec2 describe-instances --region ap-northeast-1` 模擬輸出與白話口訣）；(2) 比照 IAM 視覺積木，CLI 預設啟用「🧭 新手引導分步拼裝模式」（可一鍵切換至「⌨️ 自由終端機挑戰」），自動將 12 題內建與所有隨機／AI Roll 指令解析為彩色四段槽位藍圖（前綴／服務／動作／--參數／數值），每一步僅呈現該語法位置之候選積木與無劇透白話作用提示，且支援點擊已填格子原地單獨替換；(3) 執行錯誤時保留指令並以紅框標示出錯槽位與分段落診斷提示；通關或點擊「📖 帶入範例並逐段拆解學習」時自動展開「🔍 本題指令逐段白話拆解」卡片。
- **v28（全站 "Unslopping" 產品級設計工藝打磨）**：參考頂尖現代儀表板設計準則進行全站視覺精緻化重構（完整保留天空日夜風格、雙雲端轉移與 `v25` 高幀率效能）——(1) 全面以一致線寬（`1.85px`）內嵌向量 SVG 圖示與彩色圓角方塊（Squircle）取代側邊欄、頂部列與儀表板的散亂系統 Emoji；(2) 側邊欄重構為固定高度分組架構（總覽／學習路徑樹狀導覽＋右對齊等寬進度計數／互動實驗室彩色 Squircle 徽章與即時圓點＋外框化折疊釘選鈕，展開零垂直位移）；(3) 頂部列升級為可點擊切換雲端 1⇄2 之麵包屑標題列（`雲端 1 · SAA-C03 › 總覽儀表板`）與統一 `30px` 高度膠囊指標；(4) 儀表板導入「總覽卡＋靜態點陣進度視覺圖（Dot-Matrix）」、外層托盤→內嵌純色卡片→髮絲分隔底欄（Nested Surface Trays）、微分類標籤與樹狀連線 4 步驟通關路線；(5) 全站分頁切換列 `.tabs` 升級為凹槽式立體分段膠囊（Segmented Pill Tabs）。
- **v29（系統即時模擬器 SVG 拓撲節點防文字重疊修復）**：修正 `sys_sim.js` 節點標題（`Edge / CloudFront`、`EC2 + Auto Scaling`、`ElastiCache Redis`、`Amazon S3 + KMS`、`SM + Bedrock` 等）與右側狀態徽章重疊破版問題——將畫布 viewBox 與粒子 Canvas 同步擴展為 `980 × 486`、各節點卡片加寬至 `196–204px` × 加高至 `76px`、精調標題與右側膠囊安全間距並加上獨立 SVG `<clipPath>` 裁切防護。

---

## 5. Side Quest 狀態（TAICA 期末專案報告）

> 註：簡報與字幕檔屬於個人課程繳交物，未提交至公開的 GitHub Repo，仍存於原本電腦的 `docs/` 資料夾中。

- **課程與報告人**：`TAICA_生成式AI：文字與圖像生成的原理與實務` ｜ 楊立安 ｜ `B1243023`
- **已完成產出（位於原電腦 `docs/`）**：
  - `TAICA_期末專案報告_AWS_Cert_Studio_B1243023.pdf` & `.pptx`（12 頁，採用 `futuristic-tech-editorial-ppt-skill` 純白網格＋電光藍高對比編輯風，首頁與第 12 頁皆已嵌入可點擊的 `https://youtu.be/MPZ8lfFLgPs` 超連結）
  - `YouTube_Demo_3分鐘錄影分鏡稿.md`（輕鬆慢速 4 段版）
  - `YouTube_Demo_繁體中文字幕.srt`（依實際錄製原檔 2:58 語音逐字聽寫對齊的 23 段繁體中文字幕）
- **若需在新電腦繼續修改簡報**：請記得從原電腦拷貝 `docs/` 與全域 PPT Skills（原電腦位於 `C:\Users\CSIE\.gemini\config\skills\`，來源為 `Awesome-PPT-Design-Skills-main`）。

---

## 6. 在新電腦接續工作的標準步驟

1. **同步專案程式碼**：
   ```bash
   git clone https://github.com/leo20050429-dot/aws-cert-studio.git
   # 或已有專案時執行：
   git pull origin main
   ```
2. **在新電腦開啟 Antigravity 並將此資料夾設為 Workspace**。
3. **在新對話開頭輸入以下指令即可 100% 銜接上下文**：
   > 「請先閱讀 `@HANDOFF.md` 了解這個專案的架構、v16 進度與所有開發鐵律，接下來我們要繼續做：……」
4. **同步網站上的個人學習進度**：
   - 在原電腦瀏覽器的網站右上角點 **`☁️ 多裝置同步`** 複製 23 字短碼（或點開即同步連結）貼到新電腦瀏覽器即可秒還原學習紀錄。
