window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.CONSOLE_MISSIONS = (function () {
  function baseAccountState() {
    return {
      region: "ap-northeast-1",
      s3Buckets: [
        {
          name: "corp-static-assets",
          region: "ap-northeast-1",
          blockPublicAccess: true,
          versioning: false,
          encryption: "SSE-S3",
          httpsOnlyPolicy: false,
          oacEnabled: false,
          lifecycleRules: []
        },
        {
          name: "ml-training-corpus",
          region: "ap-northeast-1",
          blockPublicAccess: true,
          versioning: true,
          encryption: "SSE-KMS",
          httpsOnlyPolicy: true,
          oacEnabled: false,
          lifecycleRules: []
        }
      ],
      vpcs: [
        { id: "vpc-0a1b2c3d", name: "prod-main-vpc", cidr: "10.0.0.0/16", region: "ap-northeast-1" }
      ],
      subnets: [
        { id: "subnet-pub-1a", name: "public-subnet-1a", vpcId: "vpc-0a1b2c3d", az: "ap-northeast-1a", cidr: "10.0.1.0/24", type: "Public" },
        { id: "subnet-pub-1c", name: "public-subnet-1c", vpcId: "vpc-0a1b2c3d", az: "ap-northeast-1c", cidr: "10.0.2.0/24", type: "Public" },
        { id: "subnet-priv-1a", name: "private-subnet-1a", vpcId: "vpc-0a1b2c3d", az: "ap-northeast-1a", cidr: "10.0.11.0/24", type: "Private" },
        { id: "subnet-priv-1c", name: "private-subnet-1c", vpcId: "vpc-0a1b2c3d", az: "ap-northeast-1c", cidr: "10.0.12.0/24", type: "Private" }
      ],
      routeTables: [
        {
          id: "rtb-public",
          name: "rtb-public-main",
          vpcId: "vpc-0a1b2c3d",
          subnetType: "Public",
          routes: [
            { dest: "10.0.0.0/16", target: "local" },
            { dest: "0.0.0.0/0", target: "igw-main" }
          ]
        },
        {
          id: "rtb-private",
          name: "rtb-private-app",
          vpcId: "vpc-0a1b2c3d",
          subnetType: "Private",
          routes: [
            { dest: "10.0.0.0/16", target: "local" }
          ]
        }
      ],
      natGateways: [],
      vpcEndpoints: [],
      securityGroups: [
        {
          id: "sg-alb",
          name: "alb-sg",
          desc: "Public Application Load Balancer SG",
          inbound: [{ proto: "TCP", port: "443", source: "0.0.0.0/0" }],
          outbound: [{ proto: "ALL", port: "All", dest: "0.0.0.0/0" }]
        },
        {
          id: "sg-app",
          name: "app-sg",
          desc: "Private Application Tier SG",
          inbound: [{ proto: "TCP", port: "8080", source: "alb-sg" }],
          outbound: [{ proto: "TCP", port: "443", dest: "0.0.0.0/0" }]
        },
        {
          id: "sg-rds",
          name: "rds-sg",
          desc: "Private RDS MySQL SG",
          inbound: [{ proto: "TCP", port: "3306", source: "app-sg" }],
          outbound: [{ proto: "ALL", port: "All", dest: "0.0.0.0/0" }]
        }
      ],
      nacls: [
        {
          id: "acl-public",
          name: "nacl-public-main",
          subnetType: "Public",
          inbound: [
            { ruleNo: 100, proto: "TCP", port: "443", cidr: "0.0.0.0/0", action: "ALLOW" }
          ],
          outbound: [
            { ruleNo: 100, proto: "TCP", port: "1024-65535", cidr: "0.0.0.0/0", action: "ALLOW" }
          ]
        }
      ],
      iamRoles: [
        {
          name: "ExistingReadOnlyRole",
          trustedEntity: "EC2",
          policies: ["AmazonS3ReadOnlyAccess"],
          createdAt: "2026-11-02"
        }
      ],
      iamUsers: [
        { name: "admin-ops", mfaEnabled: false, group: "Operations" },
        { name: "dev-intern", mfaEnabled: false, group: "Developers" }
      ],
      ec2Instances: [
        { id: "i-0a91f40b", name: "web-app-1a", type: "t3.medium", purchasing: "On-Demand", subnetId: "subnet-priv-1a", sgName: "app-sg", iamRole: "", state: "running" }
      ],
      loadBalancers: [],
      asgs: [],
      sqsQueues: [],
      dynamoTables: [],
      cloudfrontDists: [],
      sagemakerJobs: [],
      sagemakerModels: [
        { group: "credit-risk-models", version: 3, auc: 0.914, status: "PendingManualApproval", updatedBy: "mlops-pipeline" },
        { group: "fraud-xgb-models", version: 5, auc: 0.942, status: "Approved", updatedBy: "risk-lead" }
      ],
      sagemakerEndpoints: [],
      bedrockKbs: [],
      bedrockGuardrails: []
    };
  }

  function cloneState(overrideFn) {
    const st = JSON.parse(JSON.stringify(baseAccountState()));
    if (typeof overrideFn === "function") overrideFn(st);
    return st;
  }

  const missions = [
    {
      id: "con-saa-1",
      track: "SAA",
      difficulty: "入門",
      title: "建立合規加密 S3 儲存桶與 7 年自動歸檔規則",
      defaultService: "home",
      scenario: "財務稽核部門要求在東京區（ap-northeast-1）建立一個全新的專屬稽核檔案儲存桶（名稱自訂，須包含 `audit` 字樣）。合規規範包含四點：(1) 全面封鎖公開存取；(2) 開啟物件版本保留防誤刪；(3) 預設加密採用 AWS KMS 託管金鑰；(4) 設定自動生命週期規則：物件上傳 30 天後轉移至最低成本的深度冷歸檔，滿 2555 天（7 年）自動過期刪除。請直接在擬真 AWS 控制台完成操作！",
      opsSpec: "操作步驟：頂部切換為 `ap-northeast-1` → 搜尋並進入 **S3** → 點橘色 **Create bucket**（命名含 `audit`、保留 Block all public access、啟用 Versioning、選 `SSE-KMS`）→ 點進剛建好的 Bucket → 切到 **Management** 分頁 → 點 **Create lifecycle rule**（30 天轉 `Glacier Deep Archive`、2555 天過期刪除）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const b = st.s3Buckets.find(x => x.name.toLowerCase().includes("audit"));
        const checks = [
          {
            label: "在東京區 (ap-northeast-1) 建立名稱含 audit 的新 S3 Bucket",
            pass: Boolean(b && b.region === "ap-northeast-1"),
            detail: b ? (b.region === "ap-northeast-1" ? `已建立 ${b.name} (${b.region})` : `Bucket ${b.name} 建在 ${b.region}，請切回東京區 ap-northeast-1 重建！`) : "尚未找到名稱包含 audit 的 S3 Bucket。"
          },
          {
            label: "封鎖所有公開存取 (Block all public access)",
            pass: Boolean(b && b.blockPublicAccess),
            detail: b && b.blockPublicAccess ? "Block all public access 已開啟。" : "請確認該 Bucket 已開啟封鎖公開存取。"
          },
          {
            label: "啟用 Bucket Versioning 與 SSE-KMS 預設加密",
            pass: Boolean(b && b.versioning && b.encryption === "SSE-KMS"),
            detail: b ? `目前 Versioning=${b.versioning ? "Enabled" : "Disabled"}、加密=${b.encryption}` : "請先建立目標 Bucket。"
          },
          {
            label: "設定 Lifecycle Rule（30 天轉 Glacier Deep Archive，2555 天自動刪除）",
            pass: Boolean(b && b.lifecycleRules.some(r => Number(r.transitionDays) === 30 && r.storageClass === "Glacier Deep Archive" && Number(r.expireDays) === 2555)),
            detail: b && b.lifecycleRules.length ? `目前共有 ${b.lifecycleRules.length} 條生命週期規則（需含 30 天 Glacier Deep Archive + 2555 天過期）。` : "尚未在 Management 分頁建立 Lifecycle Rule。"
          }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-2",
      track: "SAA",
      difficulty: "中級",
      title: "緊急搶修 Public Web 逾時＋三層安全群組隔離",
      defaultService: "vpc",
      scenario: "公司電商網站昨晚異動防火牆與路由後同時爆發兩大問題：(1) 外部訪客連 Public Web 全面逾時（路由與無狀態子網防火牆均異常）；(2) 滲透測試發現 `app-sg` 與 `rds-sg` 對過大網段開放，未落實『ALB 接公網 → App 只接 ALB → RDS 只接 App』的三層最小暴露隔離。請進入 VPC 控制台逐項排查修復！",
      opsSpec: "操作步驟：進入 **VPC** → (1) **Route tables** 選 `rtb-public-main` 編輯路由補上 `0.0.0.0/0 -> igw-main`；(2) **Network ACLs** 選 `nacl-public-main` 補上 Outbound Rule #100 放行 `1024-65535`；(3) **Security groups** 修改 `app-sg`（Inbound 8080 來源僅留 `alb-sg`）與 `rds-sg`（Inbound 3306 來源僅留 `app-sg`）。",
      createInitialState: () => cloneState(st => {
        st.routeTables[0].routes = [{ dest: "10.0.0.0/16", target: "local" }];
        st.nacls[0].outbound = [];
        st.securityGroups[1].inbound = [{ proto: "TCP", port: "8080", source: "0.0.0.0/0" }];
        st.securityGroups[2].inbound = [{ proto: "TCP", port: "3306", source: "10.0.0.0/16" }];
      }),
      evaluate: (st) => {
        const pubRt = st.routeTables.find(r => r.id === "rtb-public");
        const pubNacl = st.nacls.find(n => n.id === "acl-public");
        const appSg = st.securityGroups.find(s => s.name === "app-sg");
        const rdsSg = st.securityGroups.find(s => s.name === "rds-sg");

        const hasIgw = pubRt && pubRt.routes.some(r => r.dest === "0.0.0.0/0" && r.target === "igw-main");
        const hasEphOut = pubNacl && pubNacl.outbound.some(r => r.action === "ALLOW" && (r.port === "1024-65535" || r.port === "All"));
        const appClean = appSg && appSg.inbound.length > 0 && appSg.inbound.every(r => r.source === "alb-sg" && r.port === "8080");
        const rdsClean = rdsSg && rdsSg.inbound.length > 0 && rdsSg.inbound.every(r => r.source === "app-sg" && r.port === "3306");

        const checks = [
          { label: "Public Route Table 具備 0.0.0.0/0 → igw-main 路由", pass: Boolean(hasIgw), detail: hasIgw ? "Public 預設對外路由已修復。" : "rtb-public-main 缺少指向 igw-main 的 0.0.0.0/0 路由。" },
          { label: "Public NACL Outbound 放行臨時連接埠 (1024-65535)", pass: Boolean(hasEphOut), detail: hasEphOut ? "無狀態 NACL 回程臨時埠已放行。" : "nacl-public-main 出站未放行 1024-65535，回應封包會被丟棄！" },
          { label: "app-sg Inbound (8080) 僅允許來源 alb-sg（不可開 0.0.0.0/0）", pass: Boolean(appClean), detail: appClean ? "app-sg 已落實最小暴露隔離。" : "請到 Security groups 移除 app-sg 的 0.0.0.0/0 並只允許 alb-sg (8080)。" },
          { label: "rds-sg Inbound (3306) 僅允許來源 app-sg（不可開整個 VPC）", pass: Boolean(rdsClean), detail: rdsClean ? "rds-sg 僅接受來自 app-sg 的 3306 查詢。" : "請修改 rds-sg Inbound (3306) 來源為 app-sg，移除過寬網段。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-3",
      track: "SAA",
      difficulty: "中級",
      title: "Private Subnet 零費用私網連 S3 ＋ 單向安全下載更新",
      defaultService: "vpc",
      scenario: "Private Subnet 的後端應用主機需要同時達成兩項目標：(1) 大量讀寫 Amazon S3 檔案時，流量全程不經過網際網路且網路處理費必須為 $0；(2) 主機本身無 Public IP 且不可被外網主動連入，但須能單向連網下載作業系統安全修補。請在 VPC 控制台建立所需元件並正確修改 Private 路由表！",
      opsSpec: "操作步驟：進入 **VPC** → (1) **Endpoints** 建立 `Gateway` 類型的 S3 Endpoint 並關聯至 `rtb-private-app`；(2) **NAT gateways** 在任一 `Public` Subnet（如 `public-subnet-1a`）建立 NAT Gateway；(3) **Route tables** 選 `rtb-private-app` 新增 `0.0.0.0/0` 指向剛建好的 NAT Gateway。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const s3GwEp = st.vpcEndpoints.find(e => e.service.includes(".s3") && e.type === "Gateway" && e.routeTableId === "rtb-private");
        const natInPub = st.natGateways.find(n => {
          const sub = st.subnets.find(s => s.id === n.subnetId);
          return sub && sub.type === "Public";
        });
        const privRt = st.routeTables.find(r => r.id === "rtb-private");
        const hasNatRoute = privRt && natInPub && privRt.routes.some(r => r.dest === "0.0.0.0/0" && r.target === natInPub.id);
        const hasS3Route = privRt && s3GwEp && privRt.routes.some(r => r.dest === "pl-s3" && r.target === s3GwEp.id);

        const checks = [
          { label: "建立免費 S3 Gateway VPC Endpoint 並寫入 Private Route Table", pass: Boolean(s3GwEp && hasS3Route), detail: s3GwEp ? `已建立 ${s3GwEp.id} (Gateway) 並關聯 rtb-private-app。` : "請至 Endpoints 建立 Type=Gateway 的 S3 端點並綁定 rtb-private-app。" },
          { label: "在 Public Subnet 建立 NAT Gateway（不可建在 Private Subnet！）", pass: Boolean(natInPub), detail: natInPub ? `已於 Public Subnet 建立 ${natInPub.id}。` : "請至 NAT gateways 並選擇 Public Subnet（public-subnet-1a/1c）建立。" },
          { label: "Private Route Table 新增 0.0.0.0/0 指向該 NAT Gateway", pass: Boolean(hasNatRoute), detail: hasNatRoute ? "rtb-private-app 預設出站路由已正確指向 NAT Gateway。" : "請至 Route tables 編輯 rtb-private-app，新增 0.0.0.0/0 指向 NAT Gateway。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-4",
      track: "SAA",
      difficulty: "中級",
      title: "現代化安全維運（免 SSH 登入）與全球私密靜態網站加速",
      defaultService: "home",
      scenario: "資安與前端團隊提出兩項現代化改造：(1) 為 EC2 建立專用 IAM Role 以啟用免跳板機、免開 SSH 22 的現代化安全連線管理，並將維運帳號 `admin-ops` 啟用 MFA 兩階段驗證；(2) 將現有私密儲存桶 `corp-static-assets` 透過全球內容分發網路加速，要求強制 HTTPS 轉導且嚴禁將 S3 Bucket 設為公開存取！",
      opsSpec: "操作步驟：(1) 進入 **IAM** → **Roles** → **Create role**（Trusted entity 選 `EC2`，附加 `AmazonSSMManagedInstanceCore`）；到 **Users** 為 `admin-ops` 啟用 MFA；(2) 進入 **CloudFront** → **Create distribution**（Origin 選 `corp-static-assets`，Origin access 選 `Origin Access Control (OAC)`，Viewer protocol 選 `Redirect HTTP to HTTPS`）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const ssmRole = st.iamRoles.find(r => r.trustedEntity === "EC2" && r.policies.includes("AmazonSSMManagedInstanceCore") && !r.policies.includes("AdministratorAccess"));
        const adminU = st.iamUsers.find(u => u.name === "admin-ops");
        const cf = st.cloudfrontDists.find(d => d.originBucket === "corp-static-assets" && d.originAccess === "OAC" && d.viewerProtocol === "Redirect HTTP to HTTPS");
        const bucket = st.s3Buckets.find(b => b.name === "corp-static-assets");

        const checks = [
          { label: "建立 EC2 IAM Role 並附加最小權限 SSM 連線管理政策（勿給 Admin）", pass: Boolean(ssmRole), detail: ssmRole ? `已建立 Role：${ssmRole.name}` : "請到 IAM → Roles 建立 Trusted Entity=EC2、含 AmazonSSMManagedInstanceCore 的 Role。" },
          { label: "為維運帳號 admin-ops 啟用 MFA 兩階段驗證", pass: Boolean(adminU && adminU.mfaEnabled), detail: adminU && adminU.mfaEnabled ? "admin-ops 已啟用 MFA。" : "請到 IAM → Users 為 admin-ops 啟用 MFA。" },
          { label: "建立 CloudFront Distribution（綁定 corp-static-assets、啟用 OAC、強制 HTTPS）", pass: Boolean(cf), detail: cf ? `已建立 CloudFront (${cf.domain}) 並啟用 OAC + 強制 HTTPS。` : "請到 CloudFront 建立指向 corp-static-assets、使用 OAC 且 Redirect HTTP to HTTPS 的發佈。" },
          { label: "維持 corp-static-assets 儲存桶封鎖公開存取", pass: Boolean(bucket && bucket.blockPublicAccess), detail: bucket && bucket.blockPublicAccess ? "S3 維持私密不公開。" : "不可將 corp-static-assets 改為公開存取！" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-5",
      track: "SAA",
      difficulty: "進階",
      title: "高併發電商結帳解耦佇列＋按需無伺服器訂單資料庫",
      defaultService: "home",
      scenario: "雙 11 購物節流量將暴衝 50 倍且完全無法預估讀寫容量。架構師要求：(1) 建立訂單解耦佇列，確保結帳訊息「嚴格先進先出」且「自動防重複扣款」；(2) 建立名為 `Orders` 的無伺服器 NoSQL 訂單資料表（主鍵 `orderId`），免預估容量按次付費並開啟時間點復原（PITR）防誤刪；(3) 同時建立跨 2 個 AZ 的對外 Application Load Balancer 承載網頁流量。",
      opsSpec: "操作步驟：(1) **SQS** → **Create queue**（選 `FIFO`、名稱以 `.fifo` 結尾、勾選 Content-based deduplication）；(2) **DynamoDB** → **Create table**（名稱 `Orders`、Partition key `orderId`、模式選 `On-demand (PAY_PER_REQUEST)`、勾選 PITR）；(3) **EC2** → **Load Balancers** 建立跨 2 個 Public AZ 的 Internet-facing `ALB`。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const q = st.sqsQueues.find(x => x.type === "FIFO" && x.name.endsWith(".fifo") && x.dedup);
        const tbl = st.dynamoTables.find(x => x.name === "Orders" && x.pk === "orderId" && x.billingMode === "PAY_PER_REQUEST" && x.pitr);
        const alb = st.loadBalancers.find(x => x.type === "ALB" && x.scheme === "Internet-facing" && x.subnets.length >= 2);

        const checks = [
          { label: "建立 SQS FIFO 佇列（.fifo 結尾）並啟用內容去重複", pass: Boolean(q), detail: q ? `已建立 ${q.name} (FIFO + Dedup)。` : "請到 SQS 建立 Type=FIFO 且開啟 Content-based deduplication 的佇列。" },
          { label: "建立 Orders DynamoDB 表格（On-Demand 計費＋開啟 PITR）", pass: Boolean(tbl), detail: tbl ? "Orders 表格已啟用 PAY_PER_REQUEST 與 PITR。" : "請到 DynamoDB 建立名為 Orders、主鍵 orderId、On-demand 與 PITR 的表格。" },
          { label: "建立跨 2 個 AZ 的 Internet-facing ALB", pass: Boolean(alb), detail: alb ? `已建立 ALB：${alb.name}（涵蓋 ${alb.subnets.length} 個 AZ）。` : "請到 EC2 → Load Balancers 建立跨 2 個 Public Subnet 的 Internet-facing ALB。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-mla-1",
      track: "MLA",
      difficulty: "進階",
      title: "金融機密零外網深度學習訓練環境建置",
      defaultService: "vpc",
      scenario: "銀行風控 AI 團隊要在完全隔離的 Private Subnet（無外網）執行大規模影像深度學習訓練。資安與 FinOps 要求：(1) 配置私網讀取 S3 訓練集（$0 流量處理費）與私網拉取私有 Docker 映像檔通道；(2) 建立 SageMaker 訓練工作，必須開啟「容器完全斷網隔離」、「多節點梯度傳輸加密」、「Spot 省費訓練＋斷點續跑」並使用高速串流或 Lustre 消除下載等待。",
      opsSpec: "操作步驟：(1) **VPC → Endpoints** 建立 `S3 Gateway Endpoint`（綁 `rtb-private-app`）與 `ECR Interface Endpoint`（`ecr.dkr` 綁 Private Subnet）；(2) **SageMaker → Training jobs → Create training job**（輸入模式選 `FastFile` 或 `FSx for Lustre`，勾選 `Managed Spot + Checkpointing`、`Network Isolation` 與 `Encrypt Inter-Container Traffic`）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const s3Ep = st.vpcEndpoints.find(e => e.service.includes(".s3") && e.type === "Gateway");
        const ecrEp = st.vpcEndpoints.find(e => e.service.includes("ecr") && e.type === "Interface");
        const job = st.sagemakerJobs.find(j => j.networkIsolation && j.interContainerEncryption && j.spotCheckpointing && (j.inputMode === "FastFile" || j.inputMode === "FSx for Lustre"));

        const checks = [
          { label: "在 VPC 建立 S3 Gateway Endpoint 讀取訓練資料", pass: Boolean(s3Ep), detail: s3Ep ? `已建立 ${s3Ep.id}` : "請到 VPC → Endpoints 建立 S3 Gateway Endpoint。" },
          { label: "在 VPC 建立 ECR Interface Endpoint 拉取私有容器映像", pass: Boolean(ecrEp), detail: ecrEp ? `已建立 ${ecrEp.id}` : "請到 VPC → Endpoints 建立 ECR Interface Endpoint。" },
          { label: "建立合規 SageMaker Training Job（斷網隔離＋節點加密＋Spot 斷點＋高速讀取）", pass: Boolean(job), detail: job ? `訓練任務 ${job.name} 全數合規！` : "請到 SageMaker → Training jobs 建立符合全部 4 項設定的訓練任務。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-mla-2",
      track: "MLA",
      difficulty: "中級",
      title: "打造企業級安全 RAG 知識問答與 AI 安全護欄",
      defaultService: "bedrock",
      scenario: "保險集團要推出對外智能客服，規定：(1) AI 必須能查詢每天更新在 `ml-training-corpus` 儲存桶中的最新保單條款並附上原文出處，不可反覆重訓模型；(2) 必須建立統一的 AI 安全護欄，自動遮罩客戶輸入的身分證與信用卡（PII）、封鎖違規理財投資建議主題、防禦 Prompt Injection 攻擊並啟用回答事實查核（Contextual Grounding）。請直接在 Amazon Bedrock 控制台完成建置！",
      opsSpec: "操作步驟：進入 **Amazon Bedrock** → (1) **Knowledge Bases** 建立新知識庫（資料來源選 `ml-training-corpus`、向量資料庫選 `OpenSearch Serverless`）；(2) **Guardrails** 建立新護欄（同時勾選 `PII 敏感資訊遮罩`、`Denied Topics`、`Prompt Attack 防禦` 與 `Contextual Grounding`）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const kb = st.bedrockKbs.find(k => k.bucket === "ml-training-corpus" && k.vectorStore === "OpenSearch Serverless");
        const gr = st.bedrockGuardrails.find(g => g.piiFilter && g.deniedTopics && g.promptAttack && g.groundingCheck);

        const checks = [
          { label: "建立 Bedrock Knowledge Base（連結 ml-training-corpus ＋ OpenSearch Serverless）", pass: Boolean(kb), detail: kb ? `已建立知識庫：${kb.name}` : "請到 Bedrock → Knowledge Bases 建立連結 S3 與 OpenSearch Serverless 的知識庫。" },
          { label: "建立完整 Bedrock Guardrail（PII＋禁止主題＋Prompt 攻擊＋幻覺查核）", pass: Boolean(gr), detail: gr ? `已建立安全護欄：${gr.name}` : "請到 Bedrock → Guardrails 建立並勾選全部 4 項防護機制。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-mla-3",
      track: "MLA",
      difficulty: "中級",
      title: "MLOps 模型簽核放行＋大型影像非同步推論端點上線",
      defaultService: "sagemaker",
      scenario: "醫療影像分析模型 `credit-risk-models` v3 已通過離線與影子測試（AUC 0.914），現在需要：(1) 在模型註冊表正式將 v3 簽核核准放行；(2) 建立線上推論端點處理 300 MB 大型影像（耗時 3 分鐘、需 GPU 加速、夜間無流量時自動縮容至 0 台省錢），同時必須啟用線上輸入輸出資料擷取以便後續監控資料漂移！",
      opsSpec: "操作步驟：進入 **SageMaker AI** → (1) **Model Registry** 將 `credit-risk-models` v3 狀態更新為 `Approved`；(2) **Endpoints → Create endpoint** 選擇 `Asynchronous Inference`、GPU 實例（如 `ml.g5.xlarge`）、最小實例數設為 `0`、並勾選 `Enable Data Capture`。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const mdl = st.sagemakerModels.find(m => m.group === "credit-risk-models" && m.version === 3);
        const ep = st.sagemakerEndpoints.find(e => e.type === "Asynchronous" && Number(e.minInstances) === 0 && e.dataCapture && e.instanceType.startsWith("ml.g5"));

        const checks = [
          { label: "在 Model Registry 將 credit-risk-models v3 核准（Approved）", pass: Boolean(mdl && mdl.status === "Approved"), detail: mdl ? `目前狀態：${mdl.status}` : "找不到模型版本。" },
          { label: "建立 Asynchronous Inference 端點（GPU 實例、Min=0 縮容省錢、開啟 Data Capture）", pass: Boolean(ep), detail: ep ? `已建立端點 ${ep.name} (Async / ${ep.instanceType} / Min=0 / DataCapture=ON)` : "請到 SageMaker → Endpoints 建立 Asynchronous、GPU (ml.g5)、Min=0 且開啟 Data Capture 的端點。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-6",
      track: "SAA",
      difficulty: "中級",
      title: "高彈性無狀態 Web 叢集：Auto Scaling ＋ Spot 批次省費主機",
      defaultService: "ec2",
      scenario: "影音轉檔與網站平台需要兼顧高可用與極致降本：(1) 建立對外跨 2 個 AZ 的 Application Load Balancer 承載前端流量；(2) 建立 Auto Scaling Group 確保平常至少 2 台跨 AZ 運作、尖峰可自動擴展至至少 6 台；(3) 另針對可容忍中斷的離線轉檔工作，啟動 1 台具備 S3 唯讀權限角色的低成本可中斷型計算實例。",
      opsSpec: "操作步驟：進入 **EC2** → (1) **Load Balancers** 建立跨 2 個 Public AZ 的 Internet-facing `ALB`；(2) **Auto Scaling Groups** 建立 `Min >= 2`、`Max >= 6` 的彈性群組；(3) **Instances → Launch instance** 選擇購買模式 `Spot Instance`，並掛載 `ExistingReadOnlyRole`（或自行建好的 S3 唯讀 Role）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const alb = st.loadBalancers.find(x => x.type === "ALB" && x.scheme === "Internet-facing" && x.subnets.length >= 2);
        const asg = st.asgs.find(x => Number(x.min) >= 2 && Number(x.max) >= 6);
        const spot = st.ec2Instances.find(x => x.purchasing === "Spot Instance" && Boolean(x.iamRole));
        const checks = [
          { label: "建立跨 2 個 AZ 的 Internet-facing ALB", pass: Boolean(alb), detail: alb ? `已建立 ALB：${alb.name}` : "請到 EC2 → Load Balancers 建立跨 2 個 Public Subnet 的 Internet-facing ALB。" },
          { label: "建立 Auto Scaling Group（Min >= 2、Max >= 6）", pass: Boolean(asg), detail: asg ? `已建立 ASG：${asg.name} (${asg.min}–${asg.max} 台)` : "請到 EC2 → Auto Scaling Groups 建立 Min>=2、Max>=6 的群組。" },
          { label: "啟動 1 台 Spot Instance 並掛載 IAM Role（免硬編碼金鑰）", pass: Boolean(spot), detail: spot ? `已啟動 Spot 主機：${spot.name} (Role: ${spot.iamRole})` : "請到 EC2 → Instances 啟動 Purchasing=Spot Instance 且有指定 IAM Role 的主機。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-saa-7",
      track: "SAA",
      difficulty: "進階",
      title: "零信任 IAM 稽核整改：全體 MFA ＋ Lambda 最小權限角色",
      defaultService: "iam",
      scenario: "資安合規稽核列出兩項必須立刻完成的整改項目：(1) 公司所有既有的 IAM 人類操作帳號（`admin-ops` 與 `dev-intern`）皆必須開啟多因素驗證（MFA）；(2) 為新的無伺服器查詢函式建立專用執行角色，僅授予「寫入執行日誌」與「唯讀查詢 NoSQL 資料表」的最小權限，嚴禁附加任何管理員或 S3 全權限政策！",
      opsSpec: "操作步驟：進入 **IAM** → (1) **Users** 依序為 `admin-ops` 與 `dev-intern` 點擊啟用 MFA；(2) **Roles → Create role**，Trusted entity 選 `Lambda`，僅勾選 `AWSLambdaBasicExecutionRole` 與 `AmazonDynamoDBReadOnlyAccess`（不可勾 `AdministratorAccess` 或 `AmazonS3FullAccess`）。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const allMfa = st.iamUsers.length > 0 && st.iamUsers.every(u => u.mfaEnabled);
        const lambdaRole = st.iamRoles.find(r =>
          r.trustedEntity === "Lambda" &&
          r.policies.includes("AWSLambdaBasicExecutionRole") &&
          r.policies.includes("AmazonDynamoDBReadOnlyAccess") &&
          !r.policies.includes("AdministratorAccess") &&
          !r.policies.includes("AmazonS3FullAccess")
        );
        const checks = [
          { label: "為所有 IAM 使用者（admin-ops、dev-intern）啟用 MFA", pass: Boolean(allMfa), detail: allMfa ? "全體 IAM 使用者皆已啟用 MFA。" : "請到 IAM → Users 確認 admin-ops 與 dev-intern 兩者皆開啟 MFA。" },
          { label: "建立 Lambda 專用最小權限 Role（日誌＋DynamoDB 唯讀，無過大權限）", pass: Boolean(lambdaRole), detail: lambdaRole ? `已建立合規 Lambda Role：${lambdaRole.name}` : "請到 IAM → Roles 建立 Trusted Entity=Lambda、含 AWSLambdaBasicExecutionRole 與 AmazonDynamoDBReadOnlyAccess（不含 Admin/FullAccess）的 Role。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-mla-4",
      track: "MLA",
      difficulty: "中級",
      title: "高吞吐低成本深度學習線上推論（Inferentia2 ＋ 資料擷取）",
      defaultService: "sagemaker",
      scenario: "線上搜尋排序 Transformer 模型每秒需處理數千筆低延遲即時推論，團隊希望大幅壓低推論硬體成本並防止未來線上特徵分布偏移。請在 SageMaker AI 控制台完成：(1) 確認模型註冊表中的 `credit-risk-models` v3 已核准放行；(2) 部署高可用即時推論端點（至少 2 台實例），選用 AWS 自研推論降本晶片並開啟線上輸入輸出資料擷取。",
      opsSpec: "操作步驟：進入 **SageMaker AI** → (1) **Model Registry** 將 `credit-risk-models` v3 簽核為 `Approved`；(2) **Endpoints → Create endpoint** 選 `Real-Time Inference`、實例選 `ml.inf2.xlarge (Inferentia2)`、最小實例設 `2` 以上並勾選 `Enable Data Capture`。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const mdl = st.sagemakerModels.find(m => m.group === "credit-risk-models" && m.version === 3);
        const ep = st.sagemakerEndpoints.find(e => e.type === "Real-Time" && e.instanceType === "ml.inf2.xlarge" && Number(e.minInstances) >= 2 && e.dataCapture);
        const checks = [
          { label: "核准 Model Registry 中的 credit-risk-models v3 (Approved)", pass: Boolean(mdl && mdl.status === "Approved"), detail: mdl ? `目前狀態：${mdl.status}` : "找不到模型版本。" },
          { label: "建立 Real-Time Inferentia2 (ml.inf2.xlarge) 高可用端點（Min >= 2＋Data Capture）", pass: Boolean(ep), detail: ep ? `已建立推論端點：${ep.name} (ml.inf2.xlarge / Min=${ep.minInstances})` : "請到 SageMaker → Endpoints 建立 Real-Time、ml.inf2.xlarge、Min>=2 且開啟 Data Capture 的端點。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-mla-5",
      track: "MLA",
      difficulty: "進階",
      title: "全棧金融私網 RAG 系統建置（VPC 端點 ＋ IAM ＋ Bedrock）",
      defaultService: "home",
      scenario: "財富管理部門要將企業內部法規問答 AI 推上正式環境，資安長開出 3 項跨服務上線條件：(1) 私網讀寫 S3 語料庫須透過免費私網通道（$0 流量處理費）；(2) 為應用程式建立專屬 Lambda 角色，僅給予日誌與 Bedrock 唯讀呼叫權限；(3) 在 Bedrock 建立連結 `ml-training-corpus` 的知識庫，並加上涵蓋 PII、禁止主題、注入攻擊與事實查核的完整安全護欄！",
      opsSpec: "操作步驟：(1) **VPC → Endpoints** 建立 `S3 Gateway Endpoint` 關聯 `rtb-private-app`；(2) **IAM → Roles** 建立 Trusted Entity=`Lambda`、附加 `AWSLambdaBasicExecutionRole` 與 `AmazonBedrockReadOnly` 的角色；(3) **Amazon Bedrock** 建立 `Knowledge Base`（`ml-training-corpus` + `OpenSearch Serverless`）與全勾選 4 項防護的 `Guardrail`。",
      createInitialState: () => cloneState(),
      evaluate: (st) => {
        const s3Ep = st.vpcEndpoints.find(e => e.service.includes(".s3") && e.type === "Gateway" && e.routeTableId === "rtb-private");
        const brRole = st.iamRoles.find(r => r.trustedEntity === "Lambda" && r.policies.includes("AmazonBedrockReadOnly") && r.policies.includes("AWSLambdaBasicExecutionRole") && !r.policies.includes("AdministratorAccess"));
        const kb = st.bedrockKbs.find(k => k.bucket === "ml-training-corpus" && k.vectorStore === "OpenSearch Serverless");
        const gr = st.bedrockGuardrails.find(g => g.piiFilter && g.deniedTopics && g.promptAttack && g.groundingCheck);
        const checks = [
          { label: "在 VPC 建立 S3 Gateway Endpoint 綁定 rtb-private-app", pass: Boolean(s3Ep), detail: s3Ep ? `已建立 ${s3Ep.id}` : "請到 VPC → Endpoints 建立 Gateway 類型的 S3 Endpoint 綁定 rtb-private-app。" },
          { label: "建立 Lambda 專用 Bedrock 最小權限 Role（無 Admin）", pass: Boolean(brRole), detail: brRole ? `已建立 Role：${brRole.name}` : "請到 IAM → Roles 建立 Lambda Role，附加 AWSLambdaBasicExecutionRole 與 AmazonBedrockReadOnly。" },
          { label: "建立 Bedrock Knowledge Base 與 4 合 1 完整 Guardrail", pass: Boolean(kb && gr), detail: kb && gr ? `已就緒：${kb.name} ＋ ${gr.name}` : "請到 Amazon Bedrock 同時完成 Knowledge Base 與全 4 項防護的 Guardrail。" }
        ];
        return { pass: checks.every(c => c.pass), checks };
      }
    },
    {
      id: "con-free",
      track: "BOTH",
      difficulty: "自由沙盒",
      title: "🆓 自由探索 AWS 控制台（無工單限制，隨意建立任何資源）",
      defaultService: "home",
      scenario: "這裡是你的專屬免費虛擬 AWS 帳號（帳號 1111-2222-3333）。你可以自由搜尋並切換 9 大服務控制台（S3、VPC、IAM、EC2/ALB、SQS、DynamoDB、CloudFront、SageMaker、Bedrock），隨意建立資源、修改防火牆、切 Region、練手感——完全免費、絕無雲端帳單！",
      opsSpec: "提示：點擊上方深藍導覽列的搜尋框，輸入 s3 / vpc / iam / ec2 / sqs / dynamo / cloudfront / sagemaker / bedrock 即可秒速跳轉對應服務控制台。",
      createInitialState: () => cloneState(),
      evaluate: () => ({ pass: true, checks: [{ label: "自由探索模式（所有建立的虛擬資源僅存記憶體，重新整理可隨時重置）", pass: true, detail: "盡情探索 AWS Management Console 操作流程！" }] })
    }
  ];

  return { missions, cloneState };
})();
