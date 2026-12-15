window.AWS_PREP = window.AWS_PREP || {};

window.AWS_PREP.ConsoleSimView = (function () {
  const SERVICES = [
    { id: "home", name: "Console Home", cat: "總覽", icon: "🏠", kw: "home console overview 總覽" },
    { id: "s3", name: "Amazon S3", cat: "Storage", icon: "🪣", kw: "s3 bucket storage lifecycle versioning kms 儲存桶" },
    { id: "vpc", name: "Amazon VPC", cat: "Networking", icon: "🌐", kw: "vpc subnet route table nat gateway endpoint sg security group nacl 網路 防火牆 路由" },
    { id: "iam", name: "AWS IAM", cat: "Security", icon: "🔐", kw: "iam role user mfa policy ssm 權限 角色" },
    { id: "ec2", name: "Amazon EC2", cat: "Compute", icon: "💻", kw: "ec2 instance alb nlb load balancer asg auto scaling spot 主機 負載平衡" },
    { id: "sqs", name: "Amazon SQS", cat: "App Integration", icon: "📨", kw: "sqs queue fifo standard deduplication 佇列" },
    { id: "dynamodb", name: "Amazon DynamoDB", cat: "Database", icon: "⚡", kw: "dynamodb nosql table on-demand pay_per_request pitr 資料庫" },
    { id: "cloudfront", name: "Amazon CloudFront", cat: "Networking & Edge", icon: "🌍", kw: "cloudfront cdn oac distribution https 邊緣快取" },
    { id: "sagemaker", name: "Amazon SageMaker AI", cat: "Machine Learning", icon: "🧠", kw: "sagemaker training job model registry endpoint async spot isolation 深度學習" },
    { id: "bedrock", name: "Amazon Bedrock", cat: "Generative AI", icon: "✨", kw: "bedrock rag knowledge base guardrail pii prompt 生成式 ai" }
  ];

  const REGIONS = [
    { code: "ap-northeast-1", label: "Asia Pacific (Tokyo) ap-northeast-1" },
    { code: "us-east-1", label: "US East (N. Virginia) us-east-1" },
    { code: "ap-southeast-1", label: "Asia Pacific (Singapore) ap-southeast-1" },
    { code: "eu-central-1", label: "Europe (Frankfurt) eu-central-1" }
  ];

  const IAM_MANAGED_POLICIES = [
    "AmazonSSMManagedInstanceCore",
    "AmazonS3ReadOnlyAccess",
    "AmazonS3FullAccess",
    "AmazonDynamoDBReadOnlyAccess",
    "AWSLambdaBasicExecutionRole",
    "AmazonBedrockReadOnly",
    "AdministratorAccess"
  ];

  let activeMissionId = null;
  let lastTrack = null;
  let accountState = null;
  let activeService = "home";
  let subPage = "";
  let selectedItem = null; // bucket name, rtb id, sg id, nacl id
  let detailTab = "properties"; // for S3 bucket tabs
  let showWizard = false;
  let servicesMenuOpen = false;
  let searchQuery = "";
  let lastAudit = null;

  function escapeHtml(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineCode(str) {
    return escapeHtml(str).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function randId(prefix) {
    return prefix + "-" + Math.random().toString(16).slice(2, 10);
  }

  function getTrackMissions(track) {
    const all = (window.AWS_PREP.CONSOLE_MISSIONS && window.AWS_PREP.CONSOLE_MISSIONS.missions) || [];
    return all.filter(m => m.track === track || m.track === "BOTH");
  }

  function loadMission(mission) {
    activeMissionId = mission.id;
    accountState = mission.createInitialState();
    activeService = mission.defaultService || "home";
    subPage = defaultSubPage(activeService);
    selectedItem = null;
    showWizard = false;
    servicesMenuOpen = false;
    searchQuery = "";
    lastAudit = null;
  }

  function defaultSubPage(svc) {
    if (svc === "s3") return "buckets";
    if (svc === "vpc") return "route-tables";
    if (svc === "iam") return "roles";
    if (svc === "ec2") return "instances";
    if (svc === "sagemaker") return "training-jobs";
    if (svc === "bedrock") return "knowledge-bases";
    return "main";
  }

  function switchService(svcId, customSub) {
    activeService = svcId;
    subPage = customSub || defaultSubPage(svcId);
    selectedItem = null;
    showWizard = false;
    servicesMenuOpen = false;
    searchQuery = "";
  }

  function render(container) {
    const store = window.AWS_PREP.Store;
    const track = store.getState().activeTrack;
    const list = getTrackMissions(track);
    const completedConsole = store.getState().completedConsole || {};

    if (lastTrack !== track || !activeMissionId || !list.some(m => m.id === activeMissionId)) {
      lastTrack = track;
      loadMission(list[0]);
    }
    const mission = list.find(m => m.id === activeMissionId) || list[0];
    if (!accountState) loadMission(mission);

    const trackMissionsOnly = list.filter(m => m.track !== "BOTH");
    const doneCnt = trackMissionsOnly.filter(m => completedConsole[m.id]).length;

    container.innerHTML = `
      <!-- Mission Header Bar -->
      <div class="card card-compact mb-16">
        <div class="card-header" style="margin-bottom:10px;">
          <div class="btn-row" style="gap:10px; align-items:center;">
            <span class="badge badge-accent">🖥️ 擬真 AWS Management Console</span>
            <select class="select" id="con-mission-select" style="min-width:260px; max-width:460px;">
              ${list.map((m, idx) => `
                <option value="${m.id}" ${m.id === mission.id ? "selected" : ""}>
                  ${m.track === "BOTH" ? m.title : `${completedConsole[m.id] ? "✅ " : ""}工單 ${idx + 1}（${m.difficulty}）：${m.title}`}
                </option>
              `).join("")}
            </select>
          </div>
          <div class="btn-row" style="gap:8px;">
            <span class="badge badge-green">控制台工單 ${doneCnt} / ${trackMissionsOnly.length}</span>
            ${mission.track !== "BOTH" ? `<button class="btn btn-primary btn-sm" id="btn-con-audit">✅ 驗證我的控制台設定</button>` : ""}
            <button class="btn btn-secondary btn-sm" id="btn-con-reset">↺ 重置虛擬 AWS 環境</button>
          </div>
        </div>

        <p class="muted" style="margin-bottom:10px;">${formatInlineCode(mission.scenario)}</p>

        <details class="ops-spec-drawer">
          <summary class="ops-spec-summary">🛠️ 展開控制台操作指引（卡關再點，建議先像在真 AWS 裡自己搜尋服務並設定）</summary>
          <div class="ops-spec-body">${formatInlineCode(mission.opsSpec)}</div>
        </details>

        ${lastAudit ? `
          <div class="con-audit-box mt-12">
            <div class="btn-row" style="justify-content:space-between; margin-bottom:8px;">
              <strong>${lastAudit.pass ? "🎉 控制台資源稽核全數通過！" : "⚠️ 尚有未達標的控制台設定，請檢視紅燈項目繼續操作："}</strong>
              <span class="badge ${lastAudit.pass ? "badge-green" : "badge-red"}">${lastAudit.checks.filter(c => c.pass).length} / ${lastAudit.checks.length} PASS</span>
            </div>
            ${lastAudit.checks.map(c => `
              <div class="hop-item ${c.pass ? "ok" : "blocked"}" style="margin-bottom:6px;">
                <span>${c.pass ? "✅" : "❌"}</span>
                <div>
                  <strong>${escapeHtml(c.label)}</strong>
                  <div class="small muted">${escapeHtml(c.detail)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        ` : ""}
      </div>

      <!-- Authentic AWS Management Console Window -->
      <div class="aws-console-frame">
        <!-- AWS Dark Navy Top Nav Bar -->
        <div class="aws-con-topbar">
          <div class="aws-con-left">
            <button class="aws-con-logo-btn" id="aws-btn-home" title="AWS Console Home">
              <span class="aws-wordmark">aws</span>
            </button>
            <div class="aws-services-wrap">
              <button class="aws-con-nav-btn" id="aws-btn-services">⊞ Services ▾</button>
              ${servicesMenuOpen ? renderServicesDropdown() : ""}
            </div>
            <div class="aws-search-wrap">
              <input type="text" class="aws-con-search" id="aws-service-search" value="${escapeHtml(searchQuery)}" placeholder="🔍 Search for services (e.g. s3, vpc, iam, ec2, sqs, bedrock...)" autocomplete="off" />
              ${searchQuery.trim() ? renderSearchDropdown(searchQuery) : ""}
            </div>
          </div>

          <div class="aws-con-right">
            <select class="aws-con-region" id="aws-region-select" title="AWS Region">
              ${REGIONS.map(r => `<option value="${r.code}" ${accountState.region === r.code ? "selected" : ""}>${escapeHtml(r.label)}</option>`).join("")}
            </select>
            <span class="aws-con-acct" title="Simulated Free AWS Account">aws-student @ 1111-2222-3333</span>
          </div>
        </div>

        <!-- Console Body: Service Sidebar + Main Workspace -->
        <div class="aws-con-body">
          ${renderServiceSidebar()}
          <div class="aws-con-main" id="aws-con-main">
            ${renderServiceWorkspace()}
          </div>
        </div>
      </div>
    `;

    bindEvents(container, mission, list);
  }

  function renderServicesDropdown() {
    return `
      <div class="aws-dropdown-menu">
        <div class="aws-dd-title">All AWS Simulated Services (點擊切換)</div>
        <div class="aws-dd-grid">
          ${SERVICES.map(s => `
            <button class="aws-dd-item ${activeService === s.id ? "active" : ""}" data-jump-svc="${s.id}">
              <span>${s.icon}</span>
              <div>
                <div class="aws-dd-name">${escapeHtml(s.name)}</div>
                <div class="aws-dd-cat">${escapeHtml(s.cat)}</div>
              </div>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderSearchDropdown(q) {
    const low = q.trim().toLowerCase();
    const hits = SERVICES.filter(s => (s.name + " " + s.kw + " " + s.cat).toLowerCase().includes(low));
    return `
      <div class="aws-search-results">
        ${hits.length ? hits.map(s => `
          <button class="aws-search-hit" data-jump-svc="${s.id}">
            <span>${s.icon}</span>
            <strong>${escapeHtml(s.name)}</strong>
            <span class="aws-dd-cat">${escapeHtml(s.cat)}</span>
          </button>
        `).join("") : `<div class="aws-search-empty">找不到符合「${escapeHtml(q)}」的服務（支援 S3 / VPC / IAM / EC2 / SQS / DynamoDB / CloudFront / SageMaker / Bedrock）</div>`}
      </div>
    `;
  }

  function renderServiceSidebar() {
    const navMap = {
      home: [
        { id: "main", label: "Console Home" }
      ],
      s3: [
        { id: "buckets", label: "Buckets" }
      ],
      vpc: [
        { id: "vpcs", label: "Your VPCs" },
        { id: "subnets", label: "Subnets" },
        { id: "route-tables", label: "Route tables" },
        { id: "nat-gateways", label: "NAT gateways" },
        { id: "endpoints", label: "Endpoints" },
        { id: "security-groups", label: "Security groups" },
        { id: "nacls", label: "Network ACLs" }
      ],
      iam: [
        { id: "roles", label: "Roles" },
        { id: "users", label: "Users" }
      ],
      ec2: [
        { id: "instances", label: "Instances" },
        { id: "load-balancers", label: "Load Balancers" },
        { id: "asgs", label: "Auto Scaling Groups" }
      ],
      sqs: [{ id: "main", label: "Queues" }],
      dynamodb: [{ id: "main", label: "Tables" }],
      cloudfront: [{ id: "main", label: "Distributions" }],
      sagemaker: [
        { id: "training-jobs", label: "Training jobs" },
        { id: "model-registry", label: "Model Registry" },
        { id: "endpoints", label: "Endpoints" }
      ],
      bedrock: [
        { id: "knowledge-bases", label: "Knowledge Bases" },
        { id: "guardrails", label: "Guardrails" }
      ]
    };
    const svcObj = SERVICES.find(s => s.id === activeService) || SERVICES[0];
    const items = navMap[activeService] || [];

    return `
      <div class="aws-con-sidebar">
        <div class="aws-con-svc-header">${svcObj.icon} ${escapeHtml(svcObj.name)}</div>
        ${items.map(it => `
          <button class="aws-con-subitem ${subPage === it.id ? "active" : ""}" data-subpage="${it.id}">
            ${escapeHtml(it.label)}
          </button>
        `).join("")}
        <div class="aws-con-quick-divider">快速切換服務</div>
        ${SERVICES.filter(s => s.id !== "home").map(s => `
          <button class="aws-con-subitem aws-quick-svc ${activeService === s.id ? "active" : ""}" data-jump-svc="${s.id}">
            ${s.icon} ${escapeHtml(s.name.replace("Amazon ", "").replace("AWS ", ""))}
          </button>
        `).join("")}
      </div>
    `;
  }

  function renderServiceWorkspace() {
    if (activeService === "home") return renderHome();
    if (activeService === "s3") return renderS3();
    if (activeService === "vpc") return renderVpc();
    if (activeService === "iam") return renderIam();
    if (activeService === "ec2") return renderEc2();
    if (activeService === "sqs") return renderSqs();
    if (activeService === "dynamodb") return renderDynamoDb();
    if (activeService === "cloudfront") return renderCloudFront();
    if (activeService === "sagemaker") return renderSageMaker();
    if (activeService === "bedrock") return renderBedrock();
    return renderHome();
  }

  /* ==================== CONSOLE HOME ==================== */
  function renderHome() {
    const st = accountState;
    return `
      <div class="aws-ws-header">
        <div>
          <div class="aws-breadcrumb">AWS Management Console &rsaquo; Console Home</div>
          <h3>Console Home — 模擬虛擬帳號 (${escapeHtml(st.region)})</h3>
        </div>
      </div>
      <div class="aws-home-grid">
        <div class="aws-panel">
          <div class="aws-panel-head">最近使用與核心服務（點擊進入真實操作介面）</div>
          <div class="aws-service-tiles">
            ${SERVICES.filter(s => s.id !== "home").map(s => `
              <button class="aws-service-tile" data-jump-svc="${s.id}">
                <span class="aws-tile-icon">${s.icon}</span>
                <div>
                  <div class="aws-tile-name">${escapeHtml(s.name)}</div>
                  <div class="aws-tile-cat">${escapeHtml(s.cat)}</div>
                </div>
              </button>
            `).join("")}
          </div>
        </div>
        <div class="aws-panel">
          <div class="aws-panel-head">目前虛擬帳號資源總覽</div>
          <div class="aws-res-summary">
            <div class="aws-res-pill" data-jump-svc="s3"><span>🪣 S3 Buckets</span><strong>${st.s3Buckets.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="vpc"><span>🌐 VPC Endpoints / NAT</span><strong>${st.vpcEndpoints.length} / ${st.natGateways.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="iam"><span>🔐 IAM Roles / Users</span><strong>${st.iamRoles.length} / ${st.iamUsers.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="ec2"><span>💻 EC2 / ALB / ASG</span><strong>${st.ec2Instances.length} / ${st.loadBalancers.length} / ${st.asgs.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="sqs"><span>📨 SQS Queues</span><strong>${st.sqsQueues.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="dynamodb"><span>⚡ DynamoDB Tables</span><strong>${st.dynamoTables.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="cloudfront"><span>🌍 CloudFront Dists</span><strong>${st.cloudfrontDists.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="sagemaker"><span>🧠 SageMaker Jobs / EPs</span><strong>${st.sagemakerJobs.length} / ${st.sagemakerEndpoints.length}</strong></div>
            <div class="aws-res-pill" data-jump-svc="bedrock"><span>✨ Bedrock KBs / Guardrails</span><strong>${st.bedrockKbs.length} / ${st.bedrockGuardrails.length}</strong></div>
          </div>
        </div>
      </div>
    `;
  }

  /* ==================== AMAZON S3 CONSOLE ==================== */
  function renderS3() {
    const st = accountState;
    if (showWizard && !selectedItem) {
      return `
        <div class="aws-ws-header">
          <div>
            <div class="aws-breadcrumb">Amazon S3 &rsaquo; Buckets &rsaquo; Create bucket</div>
            <h3>Create bucket</h3>
          </div>
        </div>
        <form id="form-s3-create" class="aws-wizard-form">
          <div class="aws-panel">
            <div class="aws-panel-head">General configuration</div>
            <div class="aws-field">
              <label>AWS Region（跟隨頂部 Region 切換器）</label>
              <input class="input" value="${escapeHtml(st.region)}" disabled />
            </div>
            <div class="aws-field">
              <label>Bucket name（須為小寫英數與連字號，例如 corp-audit-2026）</label>
              <input class="input" id="s3-new-name" placeholder="corp-audit-archive-2026" required />
            </div>
          </div>
          <div class="aws-panel">
            <div class="aws-panel-head">Block Public Access settings for this bucket</div>
            <label class="aws-check-row"><input type="checkbox" id="s3-new-bpa" checked /> <strong>Block all public access</strong>（封鎖所有公開存取，強烈建議保持勾選）</label>
          </div>
          <div class="aws-panel">
            <div class="aws-panel-head">Bucket Versioning &amp; Default Encryption</div>
            <div class="aws-field-grid">
              <div class="aws-field">
                <label>Bucket Versioning</label>
                <select class="select" id="s3-new-ver">
                  <option value="false">Disable（停用）</option>
                  <option value="true">Enable（啟用版本保留）</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Default Encryption</label>
                <select class="select" id="s3-new-enc">
                  <option value="SSE-S3">Amazon S3 managed keys (SSE-S3)</option>
                  <option value="SSE-KMS">AWS Key Management Service key (SSE-KMS)</option>
                </select>
              </div>
            </div>
          </div>
          <div class="btn-row">
            <button type="submit" class="aws-btn-orange">Create bucket</button>
            <button type="button" class="btn btn-secondary btn-sm" data-cancel-wizard="1">Cancel</button>
          </div>
        </form>
      `;
    }

    if (selectedItem) {
      const b = st.s3Buckets.find(x => x.name === selectedItem);
      if (!b) { selectedItem = null; return renderS3(); }
      return `
        <div class="aws-ws-header">
          <div>
            <div class="aws-breadcrumb"><a href="#" data-s3-back="1">Buckets</a> &rsaquo; ${escapeHtml(b.name)}</div>
            <h3>🪣 ${escapeHtml(b.name)} <span class="badge badge-blue">${escapeHtml(b.region)}</span></h3>
          </div>
          <button class="btn btn-secondary btn-sm" data-s3-back="1">← 返回 Buckets 清單</button>
        </div>

        <div class="aws-tabs">
          <button class="aws-tab ${detailTab === "properties" ? "active" : ""}" data-s3-tab="properties">Properties</button>
          <button class="aws-tab ${detailTab === "permissions" ? "active" : ""}" data-s3-tab="permissions">Permissions</button>
          <button class="aws-tab ${detailTab === "management" ? "active" : ""}" data-s3-tab="management">Management (${b.lifecycleRules.length})</button>
        </div>

        ${detailTab === "properties" ? `
          <div class="aws-panel">
            <div class="aws-panel-head">Bucket Versioning &amp; Default Encryption</div>
            <div class="aws-field-grid">
              <div class="aws-field">
                <label>Bucket Versioning</label>
                <select class="select" id="s3-edit-ver">
                  <option value="false" ${!b.versioning ? "selected" : ""}>Suspended / Disabled</option>
                  <option value="true" ${b.versioning ? "selected" : ""}>Enabled</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Default Encryption</label>
                <select class="select" id="s3-edit-enc">
                  <option value="SSE-S3" ${b.encryption === "SSE-S3" ? "selected" : ""}>SSE-S3</option>
                  <option value="SSE-KMS" ${b.encryption === "SSE-KMS" ? "selected" : ""}>SSE-KMS</option>
                </select>
              </div>
            </div>
            <button class="aws-btn-orange mt-12" id="btn-s3-save-props">Save changes</button>
          </div>
        ` : detailTab === "permissions" ? `
          <div class="aws-panel">
            <div class="aws-panel-head">Block public access (bucket settings)</div>
            <label class="aws-check-row"><input type="checkbox" id="s3-edit-bpa" ${b.blockPublicAccess ? "checked" : ""} /> Block all public access</label>
            <button class="aws-btn-orange mt-12" id="btn-s3-save-perms">Save changes</button>
          </div>
        ` : `
          <div class="aws-panel">
            <div class="aws-panel-head">
              <span>Lifecycle rules (${b.lifecycleRules.length})</span>
              <button class="aws-btn-orange btn-sm" id="btn-s3-toggle-lc">${showWizard ? "收合表單" : "Create lifecycle rule"}</button>
            </div>
            ${showWizard ? `
              <form id="form-s3-lc" class="aws-inline-form">
                <div class="aws-field-grid">
                  <div class="aws-field">
                    <label>Lifecycle rule name</label>
                    <input class="input" id="lc-name" placeholder="archive-7yr-rule" required />
                  </div>
                  <div class="aws-field">
                    <label>Transition days（幾天後轉換儲存層級）</label>
                    <input type="number" class="input" id="lc-trans-days" value="30" min="0" required />
                  </div>
                  <div class="aws-field">
                    <label>Target Storage Class</label>
                    <select class="select" id="lc-class">
                      <option value="Standard-IA">S3 Standard-IA</option>
                      <option value="One Zone-IA">S3 One Zone-IA</option>
                      <option value="Glacier Instant Retrieval">S3 Glacier Instant Retrieval</option>
                      <option value="Glacier Flexible Retrieval">S3 Glacier Flexible Retrieval</option>
                      <option value="Glacier Deep Archive">S3 Glacier Deep Archive</option>
                    </select>
                  </div>
                  <div class="aws-field">
                    <label>Expire current versions after (days)</label>
                    <input type="number" class="input" id="lc-exp-days" value="2555" min="1" required />
                  </div>
                </div>
                <button type="submit" class="aws-btn-orange mt-12">Create rule</button>
              </form>
            ` : ""}
            <table class="aws-table">
              <thead><tr><th>Rule name</th><th>Transition</th><th>Expiration</th><th>Status</th></tr></thead>
              <tbody>
                ${b.lifecycleRules.length ? b.lifecycleRules.map(r => `
                  <tr>
                    <td><strong>${escapeHtml(r.name)}</strong></td>
                    <td>${r.transitionDays} 天後 → ${escapeHtml(r.storageClass)}</td>
                    <td>${r.expireDays} 天後自動刪除</td>
                    <td><span class="badge badge-green">Enabled</span></td>
                  </tr>
                `).join("") : `<tr><td colspan="4" class="muted">尚無 Lifecycle 規則，請點右上角「Create lifecycle rule」。</td></tr>`}
              </tbody>
            </table>
          </div>
        `}
      `;
    }

    return `
      <div class="aws-ws-header">
        <div>
          <div class="aws-breadcrumb">Amazon S3 &rsaquo; Buckets</div>
          <h3>General purpose buckets (${st.s3Buckets.length})</h3>
        </div>
        <button class="aws-btn-orange" data-open-wizard="1">Create bucket</button>
      </div>
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Name（點擊進入設定）</th><th>AWS Region</th><th>Access</th><th>Versioning</th><th>Encryption</th><th>Lifecycle</th></tr></thead>
          <tbody>
            ${st.s3Buckets.map(b => `
              <tr>
                <td><button class="aws-link-btn" data-open-bucket="${escapeHtml(b.name)}">🪣 ${escapeHtml(b.name)}</button></td>
                <td>${escapeHtml(b.region)}</td>
                <td><span class="badge ${b.blockPublicAccess ? "badge-green" : "badge-red"}">${b.blockPublicAccess ? "Not public" : "Public"}</span></td>
                <td>${b.versioning ? "Enabled" : "Disabled"}</td>
                <td><code>${escapeHtml(b.encryption)}</code></td>
                <td>${b.lifecycleRules.length} rules</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== AMAZON VPC CONSOLE ==================== */
  function renderVpc() {
    const st = accountState;
    if (subPage === "vpcs") {
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">VPC &rsaquo; Your VPCs</div><h3>Your VPCs (${st.vpcs.length})</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>VPC ID</th><th>IPv4 CIDR</th><th>State</th></tr></thead>
            <tbody>${st.vpcs.map(v => `<tr><td><strong>${escapeHtml(v.name)}</strong></td><td><code>${v.id}</code></td><td><code>${v.cidr}</code></td><td><span class="badge badge-green">Available</span></td></tr>`).join("")}</tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "subnets") {
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">VPC &rsaquo; Subnets</div><h3>Subnets (${st.subnets.length})</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>Subnet ID</th><th>Type</th><th>AZ</th><th>CIDR</th></tr></thead>
            <tbody>${st.subnets.map(s => `<tr><td><strong>${escapeHtml(s.name)}</strong></td><td><code>${s.id}</code></td><td><span class="badge ${s.type === "Public" ? "badge-blue" : "badge-purple"}">${s.type}</span></td><td>${s.az}</td><td><code>${s.cidr}</code></td></tr>`).join("")}</tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "route-tables") {
      const rt = st.routeTables.find(r => r.id === selectedItem) || st.routeTables[0];
      selectedItem = rt.id;
      const targetOptions = [
        { val: "igw-main", label: "igw-main (Internet Gateway)" },
        ...st.natGateways.map(n => ({ val: n.id, label: `${n.id} (NAT Gateway: ${n.name})` })),
        ...st.vpcEndpoints.filter(e => e.type === "Gateway").map(e => ({ val: e.id, label: `${e.id} (Gateway Endpoint: ${e.service})` }))
      ];
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">VPC &rsaquo; Route tables</div><h3>Route tables (${st.routeTables.length})</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Select</th><th>Name</th><th>Route table ID</th><th>Subnet Type</th><th>Routes</th></tr></thead>
            <tbody>
              ${st.routeTables.map(r => `
                <tr class="${r.id === rt.id ? "aws-row-selected" : ""}">
                  <td><button class="btn btn-sm ${r.id === rt.id ? "btn-primary" : "btn-secondary"}" data-select-item="${r.id}">${r.id === rt.id ? "已選取" : "選取"}</button></td>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td><code>${r.id}</code></td>
                  <td><span class="badge ${r.subnetType === "Public" ? "badge-blue" : "badge-purple"}">${r.subnetType}</span></td>
                  <td>${r.routes.length} 條</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="aws-panel">
          <div class="aws-panel-head">Routes — ${escapeHtml(rt.name)} (<code>${rt.id}</code>)</div>
          <table class="aws-table mb-12">
            <thead><tr><th>Destination</th><th>Target</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${rt.routes.map((r, idx) => `
                <tr>
                  <td><code>${escapeHtml(r.dest)}</code></td>
                  <td><code>${escapeHtml(r.target)}</code></td>
                  <td><span class="badge badge-green">Active</span></td>
                  <td>${r.target === "local" ? `<span class="small muted">預設不可刪</span>` : `<button class="btn btn-danger btn-sm" data-del-route="${idx}">Remove</button>`}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
          <form id="form-vpc-add-route" class="aws-inline-form">
            <div class="aws-field-grid">
              <div class="aws-field">
                <label>Destination</label>
                <select class="select" id="rt-dest">
                  <option value="0.0.0.0/0">0.0.0.0/0（預設對外路由）</option>
                  <option value="pl-s3">pl-s3（S3 Prefix List）</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Target</label>
                <select class="select" id="rt-target">
                  ${targetOptions.map(o => `<option value="${escapeHtml(o.val)}">${escapeHtml(o.label)}</option>`).join("")}
                </select>
              </div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Add route &amp; Save changes</button>
          </form>
        </div>
      `;
    }

    if (subPage === "nat-gateways") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">VPC &rsaquo; NAT gateways</div><h3>NAT gateways (${st.natGateways.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create NAT gateway"}</button>
        </div>
        ${showWizard ? `
          <form id="form-vpc-nat" class="aws-panel aws-inline-form">
            <div class="aws-panel-head">Create NAT gateway</div>
            <div class="aws-field-grid">
              <div class="aws-field"><label>Name</label><input class="input" id="nat-name" value="nat-prod-1a" required /></div>
              <div class="aws-field">
                <label>Subnet（注意：NAT Gateway 須選正確的子網類型！）</label>
                <select class="select" id="nat-subnet">
                  ${st.subnets.map(s => `<option value="${s.id}">${escapeHtml(s.name)} (${s.type} / ${s.az})</option>`).join("")}
                </select>
              </div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Allocate Elastic IP &amp; Create NAT gateway</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>NAT gateway ID</th><th>Subnet</th><th>Elastic IP</th><th>State</th></tr></thead>
            <tbody>
              ${st.natGateways.length ? st.natGateways.map(n => {
                const sub = st.subnets.find(s => s.id === n.subnetId);
                return `<tr><td><strong>${escapeHtml(n.name)}</strong></td><td><code>${n.id}</code></td><td>${sub ? escapeHtml(sub.name) + " (" + sub.type + ")" : n.subnetId}</td><td><code>${n.eip}</code></td><td><span class="badge badge-green">Available</span></td></tr>`;
              }).join("") : `<tr><td colspan="5" class="muted">目前尚未建立任何 NAT Gateway。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "endpoints") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">VPC &rsaquo; Endpoints</div><h3>VPC Endpoints (${st.vpcEndpoints.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create endpoint"}</button>
        </div>
        ${showWizard ? `
          <form id="form-vpc-ep" class="aws-panel aws-inline-form">
            <div class="aws-panel-head">Create VPC endpoint</div>
            <div class="aws-field-grid">
              <div class="aws-field"><label>Name tag</label><input class="input" id="ep-name" value="vpce-private-01" required /></div>
              <div class="aws-field">
                <label>Service Name</label>
                <select class="select" id="ep-service">
                  <option value="com.amazonaws.${st.region}.s3">com.amazonaws.${st.region}.s3 (Amazon S3)</option>
                  <option value="com.amazonaws.${st.region}.ecr.dkr">com.amazonaws.${st.region}.ecr.dkr (Amazon ECR)</option>
                  <option value="com.amazonaws.${st.region}.bedrock-runtime">com.amazonaws.${st.region}.bedrock-runtime (Bedrock)</option>
                  <option value="com.amazonaws.${st.region}.kms">com.amazonaws.${st.region}.kms (AWS KMS)</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Endpoint Type</label>
                <select class="select" id="ep-type">
                  <option value="Gateway">Gateway（改 Route Table，S3/DynamoDB 專用）</option>
                  <option value="Interface">Interface（PrivateLink ENI）</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Associate Route Table（Gateway 時生效）</label>
                <select class="select" id="ep-rtb">
                  ${st.routeTables.map(r => `<option value="${r.id}" ${r.id === "rtb-private" ? "selected" : ""}>${escapeHtml(r.name)} (${r.subnetType})</option>`).join("")}
                </select>
              </div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Create endpoint</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>Endpoint ID</th><th>Service</th><th>Type</th><th>Route Table</th></tr></thead>
            <tbody>
              ${st.vpcEndpoints.length ? st.vpcEndpoints.map(e => `
                <tr><td><strong>${escapeHtml(e.name)}</strong></td><td><code>${e.id}</code></td><td><code>${escapeHtml(e.service)}</code></td><td><span class="badge badge-blue">${e.type}</span></td><td><code>${e.type === "Gateway" ? e.routeTableId : "Private Subnets ENI"}</code></td></tr>
              `).join("") : `<tr><td colspan="5" class="muted">目前尚未建立任何 VPC Endpoint。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "security-groups") {
      const sg = st.securityGroups.find(s => s.id === selectedItem) || st.securityGroups[0];
      selectedItem = sg.id;
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">VPC &rsaquo; Security groups</div><h3>Security groups (${st.securityGroups.length})</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Select</th><th>Group Name</th><th>Group ID</th><th>Description</th><th>Inbound</th></tr></thead>
            <tbody>
              ${st.securityGroups.map(s => `
                <tr class="${s.id === sg.id ? "aws-row-selected" : ""}">
                  <td><button class="btn btn-sm ${s.id === sg.id ? "btn-primary" : "btn-secondary"}" data-select-item="${s.id}">${s.id === sg.id ? "已選取" : "選取"}</button></td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td><code>${s.id}</code></td>
                  <td class="small muted">${escapeHtml(s.desc)}</td>
                  <td>${s.inbound.length} 條</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div class="aws-panel">
          <div class="aws-panel-head">Inbound rules — ${escapeHtml(sg.name)} (<code>${sg.id}</code>)</div>
          <table class="aws-table mb-12">
            <thead><tr><th>Protocol</th><th>Port range</th><th>Source</th><th>Action</th></tr></thead>
            <tbody>
              ${sg.inbound.length ? sg.inbound.map((r, idx) => `
                <tr><td>${r.proto}</td><td><code>${escapeHtml(r.port)}</code></td><td><code>${escapeHtml(r.source)}</code></td><td><button class="btn btn-danger btn-sm" data-del-sg-in="${idx}">Delete</button></td></tr>
              `).join("") : `<tr><td colspan="4" class="muted">目前無入站規則（預設全部拒絕）。</td></tr>`}
            </tbody>
          </table>
          <form id="form-sg-add-in" class="aws-inline-form">
            <div class="aws-field-grid">
              <div class="aws-field">
                <label>Type / Port</label>
                <select class="select" id="sg-in-port">
                  <option value="443">HTTPS (TCP 443)</option>
                  <option value="8080">Custom TCP (8080)</option>
                  <option value="3306">MySQL / Aurora (3306)</option>
                  <option value="22">SSH (TCP 22)</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Source（CIDR 或 Security Group ID）</label>
                <select class="select" id="sg-in-src">
                  <option value="0.0.0.0/0">0.0.0.0/0（公網來源）</option>
                  <option value="10.0.0.0/16">10.0.0.0/16（整個 VPC）</option>
                  <option value="alb-sg">alb-sg（ALB 安全群組）</option>
                  <option value="app-sg">app-sg（App 安全群組）</option>
                  <option value="rds-sg">rds-sg（RDS 安全群組）</option>
                </select>
              </div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Add inbound rule &amp; Save</button>
          </form>
        </div>
      `;
    }

    // nacls
    const acl = st.nacls[0];
    return `
      <div class="aws-ws-header"><div><div class="aws-breadcrumb">VPC &rsaquo; Network ACLs</div><h3>Network ACLs — ${escapeHtml(acl.name)} (Stateless)</h3></div></div>
      <div class="aws-panel">
        <div class="aws-panel-head">Inbound rules (Rule # 由小到大評估)</div>
        <table class="aws-table mb-12">
          <thead><tr><th>Rule #</th><th>Port range</th><th>Source</th><th>Allow/Deny</th></tr></thead>
          <tbody>${acl.inbound.map(r => `<tr><td>${r.ruleNo}</td><td><code>${r.port}</code></td><td><code>${r.cidr}</code></td><td><span class="badge badge-green">${r.action}</span></td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="aws-panel">
        <div class="aws-panel-head">Outbound rules</div>
        <table class="aws-table mb-12">
          <thead><tr><th>Rule #</th><th>Port range</th><th>Destination</th><th>Allow/Deny</th><th>Action</th></tr></thead>
          <tbody>
            ${acl.outbound.length ? acl.outbound.map((r, idx) => `
              <tr><td>${r.ruleNo}</td><td><code>${r.port}</code></td><td><code>${r.cidr}</code></td><td><span class="badge ${r.action === "ALLOW" ? "badge-green" : "badge-red"}">${r.action}</span></td><td><button class="btn btn-danger btn-sm" data-del-nacl-out="${idx}">Remove</button></td></tr>
            `).join("") : `<tr><td colspan="5" class="muted">目前無任何 ALLOW 出站規則（全部命中預設 * DENY！）。</td></tr>`}
          </tbody>
        </table>
        <form id="form-nacl-add-out" class="aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field"><label>Rule #</label><input type="number" class="input" id="nacl-rule-no" value="100" /></div>
            <div class="aws-field">
              <label>Port range</label>
              <select class="select" id="nacl-port">
                <option value="1024-65535">Custom TCP (1024-65535 Ephemeral)</option>
                <option value="443">HTTPS (443)</option>
                <option value="80">HTTP (80)</option>
              </select>
            </div>
            <div class="aws-field">
              <label>Allow / Deny</label>
              <select class="select" id="nacl-action">
                <option value="ALLOW">ALLOW</option>
                <option value="DENY">DENY</option>
              </select>
            </div>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Add outbound rule &amp; Save</button>
        </form>
      </div>
    `;
  }

  /* ==================== AWS IAM CONSOLE ==================== */
  function renderIam() {
    const st = accountState;
    if (subPage === "users") {
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">IAM &rsaquo; Users</div><h3>Users (${st.iamUsers.length})</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>User name</th><th>Group</th><th>MFA Status</th><th>Action</th></tr></thead>
            <tbody>
              ${st.iamUsers.map((u, idx) => `
                <tr>
                  <td><strong>${escapeHtml(u.name)}</strong></td>
                  <td>${escapeHtml(u.group)}</td>
                  <td><span class="badge ${u.mfaEnabled ? "badge-green" : "badge-red"}">${u.mfaEnabled ? "MFA Enabled" : "No MFA"}</span></td>
                  <td><button class="btn btn-sm ${u.mfaEnabled ? "btn-secondary" : "btn-primary"}" data-toggle-mfa="${idx}">${u.mfaEnabled ? "Remove MFA" : "Assign MFA device"}</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">IAM &rsaquo; Roles</div><h3>Roles (${st.iamRoles.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create role"}</button>
      </div>
      ${showWizard ? `
        <form id="form-iam-role" class="aws-panel aws-inline-form">
          <div class="aws-panel-head">Create IAM Role Wizard</div>
          <div class="aws-field-grid">
            <div class="aws-field"><label>Role name</label><input class="input" id="iam-role-name" placeholder="EC2-SSM-SecureRole" required /></div>
            <div class="aws-field">
              <label>Trusted entity (誰要扮演此角色？)</label>
              <select class="select" id="iam-role-trust">
                <option value="EC2">AWS Service: EC2</option>
                <option value="Lambda">AWS Service: Lambda</option>
                <option value="SageMaker">AWS Service: SageMaker</option>
                <option value="AWS Account">Another AWS Account</option>
              </select>
            </div>
          </div>
          <div class="aws-field mt-12">
            <label>Attach permissions policies（依最小權限勾選所需政策）：</label>
            <div class="aws-policy-checks">
              ${IAM_MANAGED_POLICIES.map(p => `<label class="aws-check-row"><input type="checkbox" name="iam-pol" value="${p}" /> <code>${p}</code></label>`).join("")}
            </div>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Create role</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Role name</th><th>Trusted entity</th><th>Attached policies</th></tr></thead>
          <tbody>
            ${st.iamRoles.map(r => `
              <tr><td><strong>${escapeHtml(r.name)}</strong></td><td>${escapeHtml(r.trustedEntity)}</td><td>${r.policies.map(p => `<span class="badge badge-blue" style="margin-right:4px;">${escapeHtml(p)}</span>`).join("")}</td></tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== AMAZON EC2 & ALB CONSOLE ==================== */
  function renderEc2() {
    const st = accountState;
    if (subPage === "load-balancers") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">EC2 &rsaquo; Load Balancers</div><h3>Load Balancers (${st.loadBalancers.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create load balancer"}</button>
        </div>
        ${showWizard ? `
          <form id="form-ec2-alb" class="aws-panel aws-inline-form">
            <div class="aws-panel-head">Create Load Balancer</div>
            <div class="aws-field-grid">
              <div class="aws-field"><label>Load balancer name</label><input class="input" id="alb-name" value="prod-web-alb" required /></div>
              <div class="aws-field">
                <label>Load balancer type</label>
                <select class="select" id="alb-type"><option value="ALB">Application Load Balancer (HTTP/HTTPS)</option><option value="NLB">Network Load Balancer (TCP/UDP)</option></select>
              </div>
              <div class="aws-field">
                <label>Scheme</label>
                <select class="select" id="alb-scheme"><option value="Internet-facing">Internet-facing</option><option value="Internal">Internal</option></select>
              </div>
            </div>
            <div class="aws-field mt-12">
              <label>Network mapping（至少選擇 2 個 AZ 的子網確保高可用）：</label>
              <div class="aws-policy-checks">
                ${st.subnets.map(s => `<label class="aws-check-row"><input type="checkbox" name="alb-sub" value="${s.id}" ${s.type === "Public" ? "checked" : ""} /> ${escapeHtml(s.name)} (${s.type} / ${s.az})</label>`).join("")}
              </div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Create load balancer</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>Type</th><th>Scheme</th><th>Subnets (AZs)</th><th>State</th></tr></thead>
            <tbody>
              ${st.loadBalancers.length ? st.loadBalancers.map(lb => `
                <tr><td><strong>${escapeHtml(lb.name)}</strong></td><td>${lb.type}</td><td>${lb.scheme}</td><td>${lb.subnets.length} Subnets</td><td><span class="badge badge-green">Active</span></td></tr>
              `).join("") : `<tr><td colspan="5" class="muted">目前尚未建立 Load Balancer。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "asgs") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">EC2 &rsaquo; Auto Scaling Groups</div><h3>Auto Scaling Groups (${st.asgs.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create Auto Scaling group"}</button>
        </div>
        ${showWizard ? `
          <form id="form-ec2-asg" class="aws-panel aws-inline-form">
            <div class="aws-field-grid">
              <div class="aws-field"><label>ASG Name</label><input class="input" id="asg-name" value="prod-app-asg" required /></div>
              <div class="aws-field"><label>Min capacity</label><input type="number" class="input" id="asg-min" value="2" min="1" /></div>
              <div class="aws-field"><label>Desired</label><input type="number" class="input" id="asg-des" value="2" min="1" /></div>
              <div class="aws-field"><label>Max capacity</label><input type="number" class="input" id="asg-max" value="8" min="1" /></div>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Create Auto Scaling group</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>Min / Desired / Max</th><th>Status</th></tr></thead>
            <tbody>
              ${st.asgs.length ? st.asgs.map(a => `<tr><td><strong>${escapeHtml(a.name)}</strong></td><td>${a.min} / ${a.desired} / ${a.max}</td><td><span class="badge badge-green">Active</span></td></tr>`).join("") : `<tr><td colspan="3" class="muted">目前尚無 Auto Scaling Group。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">EC2 &rsaquo; Instances</div><h3>Instances (${st.ec2Instances.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Launch instance"}</button>
      </div>
      ${showWizard ? `
        <form id="form-ec2-launch" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field"><label>Name</label><input class="input" id="ec2-name" value="app-worker-02" required /></div>
            <div class="aws-field">
              <label>Instance type</label>
              <select class="select" id="ec2-type"><option value="t3.medium">t3.medium</option><option value="c7g.large">c7g.large (Graviton)</option><option value="g5.xlarge">g5.xlarge (GPU)</option></select>
            </div>
            <div class="aws-field">
              <label>Purchasing option</label>
              <select class="select" id="ec2-purch"><option value="On-Demand">On-Demand</option><option value="Spot Instance">Spot Instance</option></select>
            </div>
            <div class="aws-field">
              <label>IAM Instance Profile</label>
              <select class="select" id="ec2-role"><option value="">None</option>${st.iamRoles.map(r => `<option value="${escapeHtml(r.name)}">${escapeHtml(r.name)}</option>`).join("")}</select>
            </div>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Launch instance</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Name</th><th>Instance ID</th><th>Type</th><th>Purchasing</th><th>IAM Role</th><th>State</th></tr></thead>
          <tbody>
            ${st.ec2Instances.map(i => `<tr><td><strong>${escapeHtml(i.name)}</strong></td><td><code>${i.id}</code></td><td>${i.type}</td><td>${i.purchasing}</td><td>${escapeHtml(i.iamRole || "—")}</td><td><span class="badge badge-green">${i.state}</span></td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== SQS / DYNAMODB / CLOUDFRONT ==================== */
  function renderSqs() {
    const st = accountState;
    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">Amazon SQS &rsaquo; Queues</div><h3>Queues (${st.sqsQueues.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create queue"}</button>
      </div>
      ${showWizard ? `
        <form id="form-sqs-create" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field">
              <label>Type</label>
              <select class="select" id="sqs-type"><option value="Standard">Standard</option><option value="FIFO">FIFO (First-In-First-Out)</option></select>
            </div>
            <div class="aws-field"><label>Queue Name（FIFO 須以 .fifo 結尾）</label><input class="input" id="sqs-name" placeholder="checkout-orders.fifo" required /></div>
          </div>
          <label class="aws-check-row mt-12"><input type="checkbox" id="sqs-dedup" /> Content-based deduplication（開啟 5 分鐘內容去重複）</label>
          <button type="submit" class="aws-btn-orange mt-12">Create queue</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Name</th><th>Type</th><th>Content-based Deduplication</th></tr></thead>
          <tbody>
            ${st.sqsQueues.length ? st.sqsQueues.map(q => `<tr><td><strong>${escapeHtml(q.name)}</strong></td><td><span class="badge badge-blue">${q.type}</span></td><td>${q.dedup ? "Enabled" : "Disabled"}</td></tr>`).join("") : `<tr><td colspan="3" class="muted">目前尚無 SQS Queue。</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDynamoDb() {
    const st = accountState;
    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">Amazon DynamoDB &rsaquo; Tables</div><h3>Tables (${st.dynamoTables.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create table"}</button>
      </div>
      ${showWizard ? `
        <form id="form-ddb-create" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field"><label>Table name</label><input class="input" id="ddb-name" placeholder="Orders" required /></div>
            <div class="aws-field"><label>Partition key (String)</label><input class="input" id="ddb-pk" placeholder="orderId" required /></div>
            <div class="aws-field">
              <label>Capacity mode</label>
              <select class="select" id="ddb-mode">
                <option value="PROVISIONED">Provisioned（預先配置 RCU/WCU）</option>
                <option value="PAY_PER_REQUEST">On-demand (PAY_PER_REQUEST)</option>
              </select>
            </div>
          </div>
          <label class="aws-check-row mt-12"><input type="checkbox" id="ddb-pitr" /> Turn on Point-in-time recovery (PITR 連續備份)</label>
          <button type="submit" class="aws-btn-orange mt-12">Create table</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Table name</th><th>Partition key</th><th>Billing mode</th><th>PITR</th></tr></thead>
          <tbody>
            ${st.dynamoTables.length ? st.dynamoTables.map(t => `<tr><td><strong>${escapeHtml(t.name)}</strong></td><td><code>${escapeHtml(t.pk)}</code></td><td><code>${t.billingMode}</code></td><td>${t.pitr ? "Enabled" : "Disabled"}</td></tr>`).join("") : `<tr><td colspan="4" class="muted">目前尚無 DynamoDB 資料表。</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCloudFront() {
    const st = accountState;
    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">CloudFront &rsaquo; Distributions</div><h3>Distributions (${st.cloudfrontDists.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create distribution"}</button>
      </div>
      ${showWizard ? `
        <form id="form-cf-create" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field">
              <label>Origin domain (S3 Bucket)</label>
              <select class="select" id="cf-origin">
                ${st.s3Buckets.map(b => `<option value="${escapeHtml(b.name)}">${escapeHtml(b.name)}.s3.${b.region}.amazonaws.com</option>`).join("")}
              </select>
            </div>
            <div class="aws-field">
              <label>Origin access</label>
              <select class="select" id="cf-access">
                <option value="Public">Public (Bucket must allow public access)</option>
                <option value="OAC">Origin Access Control (OAC)</option>
              </select>
            </div>
            <div class="aws-field">
              <label>Viewer protocol policy</label>
              <select class="select" id="cf-proto">
                <option value="HTTP and HTTPS">HTTP and HTTPS</option>
                <option value="Redirect HTTP to HTTPS">Redirect HTTP to HTTPS</option>
              </select>
            </div>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Create distribution</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Distribution Domain</th><th>Origin S3</th><th>Origin Access</th><th>Viewer Protocol</th></tr></thead>
          <tbody>
            ${st.cloudfrontDists.length ? st.cloudfrontDists.map(d => `<tr><td><code>${escapeHtml(d.domain)}</code></td><td>${escapeHtml(d.originBucket)}</td><td><span class="badge ${d.originAccess === "OAC" ? "badge-green" : "badge-red"}">${d.originAccess}</span></td><td>${escapeHtml(d.viewerProtocol)}</td></tr>`).join("") : `<tr><td colspan="4" class="muted">目前尚無 CloudFront Distribution。</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== AMAZON SAGEMAKER AI CONSOLE ==================== */
  function renderSageMaker() {
    const st = accountState;
    if (subPage === "model-registry") {
      return `
        <div class="aws-ws-header"><div><div class="aws-breadcrumb">SageMaker AI &rsaquo; Model Registry</div><h3>Model Package Groups</h3></div></div>
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Model Group</th><th>Version</th><th>Validation AUC</th><th>Approval Status</th><th>Action</th></tr></thead>
            <tbody>
              ${st.sagemakerModels.map((m, idx) => `
                <tr>
                  <td><strong>${escapeHtml(m.group)}</strong></td>
                  <td>v${m.version}</td>
                  <td><code>${m.auc}</code></td>
                  <td><span class="badge ${m.status === "Approved" ? "badge-green" : m.status === "Rejected" ? "badge-red" : "badge-accent"}">${m.status}</span></td>
                  <td>
                    <button class="btn btn-success btn-sm" data-sm-approve="${idx}">Approve</button>
                    <button class="btn btn-danger btn-sm" data-sm-reject="${idx}">Reject</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (subPage === "endpoints") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">SageMaker AI &rsaquo; Inference &rsaquo; Endpoints</div><h3>Endpoints (${st.sagemakerEndpoints.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create endpoint"}</button>
        </div>
        ${showWizard ? `
          <form id="form-sm-ep" class="aws-panel aws-inline-form">
            <div class="aws-field-grid">
              <div class="aws-field"><label>Endpoint name</label><input class="input" id="sm-ep-name" value="med-imaging-async-ep" required /></div>
              <div class="aws-field">
                <label>Inference type</label>
                <select class="select" id="sm-ep-type">
                  <option value="Real-Time">Real-Time Inference</option>
                  <option value="Serverless">Serverless Inference (CPU only)</option>
                  <option value="Asynchronous">Asynchronous Inference</option>
                  <option value="Inference Components">Inference Components</option>
                </select>
              </div>
              <div class="aws-field">
                <label>Instance type</label>
                <select class="select" id="sm-ep-inst">
                  <option value="ml.m5.large">ml.m5.large (CPU)</option>
                  <option value="ml.g5.xlarge">ml.g5.xlarge (GPU)</option>
                  <option value="ml.inf2.xlarge">ml.inf2.xlarge (Inferentia2)</option>
                </select>
              </div>
              <div class="aws-field"><label>Auto Scaling Min Instances</label><input type="number" class="input" id="sm-ep-min" value="0" min="0" max="10" /></div>
            </div>
            <label class="aws-check-row mt-12"><input type="checkbox" id="sm-ep-cap" /> Enable Data Capture（錄製線上輸入輸出供 Model Monitor 監控）</label>
            <button type="submit" class="aws-btn-orange mt-12">Create endpoint</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>Type</th><th>Instance</th><th>Min Inst</th><th>Data Capture</th><th>Status</th></tr></thead>
            <tbody>
              ${st.sagemakerEndpoints.length ? st.sagemakerEndpoints.map(e => `
                <tr><td><strong>${escapeHtml(e.name)}</strong></td><td>${e.type}</td><td><code>${e.instanceType}</code></td><td>${e.minInstances}</td><td>${e.dataCapture ? "Enabled" : "Disabled"}</td><td><span class="badge badge-green">InService</span></td></tr>
              `).join("") : `<tr><td colspan="6" class="muted">目前尚未部署 SageMaker Endpoint。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    // training-jobs
    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">SageMaker AI &rsaquo; Training &rsaquo; Training jobs</div><h3>Training jobs (${st.sagemakerJobs.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create training job"}</button>
      </div>
      ${showWizard ? `
        <form id="form-sm-job" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field"><label>Job name</label><input class="input" id="sm-job-name" value="bank-cv-train-01" required /></div>
            <div class="aws-field">
              <label>Input mode（資料讀取模式）</label>
              <select class="select" id="sm-job-input">
                <option value="File">File Mode（下載整包至 EBS）</option>
                <option value="FastFile">FastFile Mode（S3 串流）</option>
                <option value="FSx for Lustre">FSx for Lustre（高速 POSIX）</option>
              </select>
            </div>
          </div>
          <div class="aws-policy-checks mt-12">
            <label class="aws-check-row"><input type="checkbox" id="sm-job-spot" /> Enable Managed Spot Training + S3 Checkpointing</label>
            <label class="aws-check-row"><input type="checkbox" id="sm-job-iso" /> Enable Network Isolation（容器完全斷網隔離）</label>
            <label class="aws-check-row"><input type="checkbox" id="sm-job-enc" /> Encrypt Inter-Container Traffic（多節點梯度傳輸加密）</label>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Create training job</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Job name</th><th>Input Mode</th><th>Spot + Ckpt</th><th>Isolation</th><th>Inter-Node Enc</th></tr></thead>
          <tbody>
            ${st.sagemakerJobs.length ? st.sagemakerJobs.map(j => `
              <tr><td><strong>${escapeHtml(j.name)}</strong></td><td>${j.inputMode}</td><td>${j.spotCheckpointing ? "ON" : "OFF"}</td><td>${j.networkIsolation ? "ON" : "OFF"}</td><td>${j.interContainerEncryption ? "ON" : "OFF"}</td></tr>
            `).join("") : `<tr><td colspan="5" class="muted">目前尚無訓練任務。</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== AMAZON BEDROCK CONSOLE ==================== */
  function renderBedrock() {
    const st = accountState;
    if (subPage === "guardrails") {
      return `
        <div class="aws-ws-header">
          <div><div class="aws-breadcrumb">Amazon Bedrock &rsaquo; Safeguards &rsaquo; Guardrails</div><h3>Guardrails (${st.bedrockGuardrails.length})</h3></div>
          <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create guardrail"}</button>
        </div>
        ${showWizard ? `
          <form id="form-br-gr" class="aws-panel aws-inline-form">
            <div class="aws-field"><label>Guardrail name</label><input class="input" id="br-gr-name" value="insure-cs-guardrail" required /></div>
            <div class="aws-policy-checks mt-12">
              <label class="aws-check-row"><input type="checkbox" id="br-gr-pii" /> Sensitive information filters (PII 身分證/卡號遮罩)</label>
              <label class="aws-check-row"><input type="checkbox" id="br-gr-denied" /> Denied topics（禁止違規理財投資建議）</label>
              <label class="aws-check-row"><input type="checkbox" id="br-gr-prompt" /> Prompt attack filter（防禦 Prompt Injection 越獄）</label>
              <label class="aws-check-row"><input type="checkbox" id="br-gr-ground" /> Contextual grounding check（回答事實查核防幻覺）</label>
            </div>
            <button type="submit" class="aws-btn-orange mt-12">Create guardrail</button>
          </form>
        ` : ""}
        <div class="aws-panel">
          <table class="aws-table">
            <thead><tr><th>Name</th><th>PII</th><th>Denied Topics</th><th>Prompt Attack</th><th>Grounding</th></tr></thead>
            <tbody>
              ${st.bedrockGuardrails.length ? st.bedrockGuardrails.map(g => `
                <tr><td><strong>${escapeHtml(g.name)}</strong></td><td>${g.piiFilter ? "✅" : "—"}</td><td>${g.deniedTopics ? "✅" : "—"}</td><td>${g.promptAttack ? "✅" : "—"}</td><td>${g.groundingCheck ? "✅" : "—"}</td></tr>
              `).join("") : `<tr><td colspan="5" class="muted">目前尚未建立 Guardrail。</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    }

    return `
      <div class="aws-ws-header">
        <div><div class="aws-breadcrumb">Amazon Bedrock &rsaquo; Builder tools &rsaquo; Knowledge Bases</div><h3>Knowledge Bases (${st.bedrockKbs.length})</h3></div>
        <button class="aws-btn-orange" data-open-wizard="1">${showWizard ? "收合表單" : "Create Knowledge Base"}</button>
      </div>
      ${showWizard ? `
        <form id="form-br-kb" class="aws-panel aws-inline-form">
          <div class="aws-field-grid">
            <div class="aws-field"><label>Knowledge Base name</label><input class="input" id="br-kb-name" value="policy-rag-kb" required /></div>
            <div class="aws-field">
              <label>S3 Data Source</label>
              <select class="select" id="br-kb-bucket">${st.s3Buckets.map(b => `<option value="${escapeHtml(b.name)}">s3://${escapeHtml(b.name)}</option>`).join("")}</select>
            </div>
            <div class="aws-field">
              <label>Vector Store</label>
              <select class="select" id="br-kb-vec">
                <option value="OpenSearch Serverless">Amazon OpenSearch Serverless</option>
                <option value="Aurora pgvector">Amazon Aurora PostgreSQL (pgvector)</option>
              </select>
            </div>
          </div>
          <button type="submit" class="aws-btn-orange mt-12">Create Knowledge Base</button>
        </form>
      ` : ""}
      <div class="aws-panel">
        <table class="aws-table">
          <thead><tr><th>Name</th><th>S3 Data Source</th><th>Vector Store</th><th>Status</th></tr></thead>
          <tbody>
            ${st.bedrockKbs.length ? st.bedrockKbs.map(k => `<tr><td><strong>${escapeHtml(k.name)}</strong></td><td><code>s3://${escapeHtml(k.bucket)}</code></td><td>${escapeHtml(k.vectorStore)}</td><td><span class="badge badge-green">Available</span></td></tr>`).join("") : `<tr><td colspan="4" class="muted">目前尚未建立 Knowledge Base。</td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ==================== EVENT BINDINGS ==================== */
  function bindEvents(container, mission, list) {
    const store = window.AWS_PREP.Store;
    const toast = window.AWS_PREP.App.toast;

    container.querySelector("#con-mission-select").addEventListener("change", e => {
      const target = list.find(m => m.id === e.target.value);
      if (target) loadMission(target);
      render(container);
    });

    const auditBtn = container.querySelector("#btn-con-audit");
    if (auditBtn) {
      auditBtn.addEventListener("click", () => {
        lastAudit = mission.evaluate(accountState);
        if (lastAudit.pass) {
          store.markConsoleComplete(mission.id);
          toast("🎉 擬真控制台工單全數稽核通過！太強了！");
          window.AWS_PREP.App.refreshTopbar();
        } else {
          toast("還有部分設定未達標，請依紅色項目到對應 AWS 服務繼續修正！");
        }
        render(container);
      });
    }

    container.querySelector("#btn-con-reset").addEventListener("click", () => {
      loadMission(mission);
      toast("已將虛擬 AWS 帳號重置回初始狀態。");
      render(container);
    });

    container.querySelector("#aws-btn-home").addEventListener("click", () => {
      switchService("home");
      render(container);
    });

    container.querySelector("#aws-btn-services").addEventListener("click", () => {
      servicesMenuOpen = !servicesMenuOpen;
      render(container);
    });

    const searchEl = container.querySelector("#aws-service-search");
    searchEl.addEventListener("input", () => {
      searchQuery = searchEl.value;
      servicesMenuOpen = false;
      render(container);
      const next = container.querySelector("#aws-service-search");
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });

    container.querySelector("#aws-region-select").addEventListener("change", e => {
      accountState.region = e.target.value;
      toast(`已切換 AWS 控制台區域為 ${accountState.region}`);
      render(container);
    });

    container.querySelectorAll("[data-jump-svc]").forEach(btn => {
      btn.addEventListener("click", () => {
        switchService(btn.dataset.jumpSvc);
        render(container);
      });
    });

    container.querySelectorAll("[data-subpage]").forEach(btn => {
      btn.addEventListener("click", () => {
        subPage = btn.dataset.subpage;
        selectedItem = null;
        showWizard = false;
        render(container);
      });
    });

    container.querySelectorAll("[data-open-wizard]").forEach(btn => {
      btn.addEventListener("click", () => {
        showWizard = !showWizard;
        render(container);
      });
    });

    container.querySelectorAll("[data-cancel-wizard]").forEach(btn => {
      btn.addEventListener("click", () => {
        showWizard = false;
        render(container);
      });
    });

    container.querySelectorAll("[data-select-item]").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedItem = btn.dataset.selectItem;
        render(container);
      });
    });

    // S3 Events
    container.querySelectorAll("[data-open-bucket]").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedItem = btn.dataset.openBucket;
        detailTab = "properties";
        showWizard = false;
        render(container);
      });
    });
    container.querySelectorAll("[data-s3-back]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.preventDefault();
        selectedItem = null;
        showWizard = false;
        render(container);
      });
    });
    container.querySelectorAll("[data-s3-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        detailTab = btn.dataset.s3Tab;
        showWizard = false;
        render(container);
      });
    });

    const fS3 = container.querySelector("#form-s3-create");
    if (fS3) {
      fS3.addEventListener("submit", e => {
        e.preventDefault();
        const name = container.querySelector("#s3-new-name").value.trim().toLowerCase();
        if (!name || accountState.s3Buckets.some(b => b.name === name)) {
          toast("Bucket 名稱不可空白或與現有重複！");
          return;
        }
        accountState.s3Buckets.unshift({
          name,
          region: accountState.region,
          blockPublicAccess: container.querySelector("#s3-new-bpa").checked,
          versioning: container.querySelector("#s3-new-ver").value === "true",
          encryption: container.querySelector("#s3-new-enc").value,
          httpsOnlyPolicy: false,
          oacEnabled: false,
          lifecycleRules: []
        });
        showWizard = false;
        toast(`✅ 已成功建立 S3 Bucket：${name} (${accountState.region})`);
        render(container);
      });
    }

    const s3SaveProps = container.querySelector("#btn-s3-save-props");
    if (s3SaveProps) {
      s3SaveProps.addEventListener("click", () => {
        const b = accountState.s3Buckets.find(x => x.name === selectedItem);
        if (!b) return;
        b.versioning = container.querySelector("#s3-edit-ver").value === "true";
        b.encryption = container.querySelector("#s3-edit-enc").value;
        toast("✅ 已儲存 S3 Bucket Properties！");
        render(container);
      });
    }

    const s3SavePerms = container.querySelector("#btn-s3-save-perms");
    if (s3SavePerms) {
      s3SavePerms.addEventListener("click", () => {
        const b = accountState.s3Buckets.find(x => x.name === selectedItem);
        if (!b) return;
        b.blockPublicAccess = container.querySelector("#s3-edit-bpa").checked;
        toast("✅ 已更新 Block Public Access 設定！");
        render(container);
      });
    }

    const s3ToggleLc = container.querySelector("#btn-s3-toggle-lc");
    if (s3ToggleLc) {
      s3ToggleLc.addEventListener("click", () => {
        showWizard = !showWizard;
        render(container);
      });
    }

    const fS3Lc = container.querySelector("#form-s3-lc");
    if (fS3Lc) {
      fS3Lc.addEventListener("submit", e => {
        e.preventDefault();
        const b = accountState.s3Buckets.find(x => x.name === selectedItem);
        if (!b) return;
        b.lifecycleRules.push({
          name: container.querySelector("#lc-name").value.trim(),
          transitionDays: Number(container.querySelector("#lc-trans-days").value),
          storageClass: container.querySelector("#lc-class").value,
          expireDays: Number(container.querySelector("#lc-exp-days").value)
        });
        showWizard = false;
        toast("✅ 已建立 S3 Lifecycle Rule！");
        render(container);
      });
    }

    // VPC Events
    container.querySelectorAll("[data-del-route]").forEach(btn => {
      btn.addEventListener("click", () => {
        const rt = accountState.routeTables.find(r => r.id === selectedItem);
        if (!rt) return;
        rt.routes.splice(Number(btn.dataset.delRoute), 1);
        render(container);
      });
    });

    const fAddRt = container.querySelector("#form-vpc-add-route");
    if (fAddRt) {
      fAddRt.addEventListener("submit", e => {
        e.preventDefault();
        const rt = accountState.routeTables.find(r => r.id === selectedItem);
        if (!rt) return;
        const dest = container.querySelector("#rt-dest").value;
        const target = container.querySelector("#rt-target").value;
        rt.routes = rt.routes.filter(r => r.dest !== dest);
        rt.routes.push({ dest, target });
        toast(`✅ 已寫入路由：${dest} → ${target}`);
        render(container);
      });
    }

    const fNat = container.querySelector("#form-vpc-nat");
    if (fNat) {
      fNat.addEventListener("submit", e => {
        e.preventDefault();
        const nat = {
          id: randId("nat"),
          name: container.querySelector("#nat-name").value.trim(),
          subnetId: container.querySelector("#nat-subnet").value,
          eip: `52.192.${Math.floor(10 + Math.random() * 200)}.${Math.floor(10 + Math.random() * 200)}`
        };
        accountState.natGateways.push(nat);
        showWizard = false;
        toast(`✅ 已建立 NAT Gateway：${nat.id}`);
        render(container);
      });
    }

    const fEp = container.querySelector("#form-vpc-ep");
    if (fEp) {
      fEp.addEventListener("submit", e => {
        e.preventDefault();
        const ep = {
          id: randId("vpce"),
          name: container.querySelector("#ep-name").value.trim(),
          service: container.querySelector("#ep-service").value,
          type: container.querySelector("#ep-type").value,
          routeTableId: container.querySelector("#ep-rtb").value
        };
        accountState.vpcEndpoints.push(ep);
        if (ep.type === "Gateway" && ep.service.includes(".s3")) {
          const rt = accountState.routeTables.find(r => r.id === ep.routeTableId);
          if (rt) {
            rt.routes = rt.routes.filter(r => r.dest !== "pl-s3");
            rt.routes.push({ dest: "pl-s3", target: ep.id });
          }
        }
        showWizard = false;
        toast(`✅ 已建立 VPC Endpoint：${ep.id} (${ep.type})`);
        render(container);
      });
    }

    container.querySelectorAll("[data-del-sg-in]").forEach(btn => {
      btn.addEventListener("click", () => {
        const sg = accountState.securityGroups.find(s => s.id === selectedItem);
        if (!sg) return;
        sg.inbound.splice(Number(btn.dataset.delSgIn), 1);
        render(container);
      });
    });

    const fSgIn = container.querySelector("#form-sg-add-in");
    if (fSgIn) {
      fSgIn.addEventListener("submit", e => {
        e.preventDefault();
        const sg = accountState.securityGroups.find(s => s.id === selectedItem);
        if (!sg) return;
        sg.inbound.push({
          proto: "TCP",
          port: container.querySelector("#sg-in-port").value,
          source: container.querySelector("#sg-in-src").value
        });
        toast(`✅ 已新增 ${sg.name} Inbound 規則！`);
        render(container);
      });
    }

    container.querySelectorAll("[data-del-nacl-out]").forEach(btn => {
      btn.addEventListener("click", () => {
        accountState.nacls[0].outbound.splice(Number(btn.dataset.delNaclOut), 1);
        render(container);
      });
    });

    const fNaclOut = container.querySelector("#form-nacl-add-out");
    if (fNaclOut) {
      fNaclOut.addEventListener("submit", e => {
        e.preventDefault();
        accountState.nacls[0].outbound.push({
          ruleNo: Number(container.querySelector("#nacl-rule-no").value) || 100,
          proto: "TCP",
          port: container.querySelector("#nacl-port").value,
          cidr: "0.0.0.0/0",
          action: container.querySelector("#nacl-action").value
        });
        toast("✅ 已更新 Network ACL Outbound 規則！");
        render(container);
      });
    }

    // IAM Events
    const fIamRole = container.querySelector("#form-iam-role");
    if (fIamRole) {
      fIamRole.addEventListener("submit", e => {
        e.preventDefault();
        const pols = Array.from(container.querySelectorAll('input[name="iam-pol"]:checked')).map(c => c.value);
        if (!pols.length) {
          toast("請至少勾選 1 項權限政策！");
          return;
        }
        accountState.iamRoles.unshift({
          name: container.querySelector("#iam-role-name").value.trim(),
          trustedEntity: container.querySelector("#iam-role-trust").value,
          policies: pols
        });
        showWizard = false;
        toast("✅ 已建立 IAM Role！");
        render(container);
      });
    }

    container.querySelectorAll("[data-toggle-mfa]").forEach(btn => {
      btn.addEventListener("click", () => {
        const u = accountState.iamUsers[Number(btn.dataset.toggleMfa)];
        if (!u) return;
        u.mfaEnabled = !u.mfaEnabled;
        toast(`✅ ${u.name} MFA 狀態已更新為：${u.mfaEnabled ? "Enabled" : "Disabled"}`);
        render(container);
      });
    });

    // EC2 Events
    const fEc2 = container.querySelector("#form-ec2-launch");
    if (fEc2) {
      fEc2.addEventListener("submit", e => {
        e.preventDefault();
        accountState.ec2Instances.unshift({
          id: randId("i"),
          name: container.querySelector("#ec2-name").value.trim(),
          type: container.querySelector("#ec2-type").value,
          purchasing: container.querySelector("#ec2-purch").value,
          iamRole: container.querySelector("#ec2-role").value,
          state: "running"
        });
        showWizard = false;
        toast("✅ 已啟動虛擬 EC2 Instance！");
        render(container);
      });
    }

    const fAlb = container.querySelector("#form-ec2-alb");
    if (fAlb) {
      fAlb.addEventListener("submit", e => {
        e.preventDefault();
        const subs = Array.from(container.querySelectorAll('input[name="alb-sub"]:checked')).map(c => c.value);
        if (subs.length < 2) {
          toast("高可用 Load Balancer 至少須選擇 2 個 AZ 的子網！");
          return;
        }
        accountState.loadBalancers.unshift({
          name: container.querySelector("#alb-name").value.trim(),
          type: container.querySelector("#alb-type").value,
          scheme: container.querySelector("#alb-scheme").value,
          subnets: subs
        });
        showWizard = false;
        toast("✅ 已建立 Load Balancer！");
        render(container);
      });
    }

    const fAsg = container.querySelector("#form-ec2-asg");
    if (fAsg) {
      fAsg.addEventListener("submit", e => {
        e.preventDefault();
        accountState.asgs.unshift({
          name: container.querySelector("#asg-name").value.trim(),
          min: Number(container.querySelector("#asg-min").value),
          desired: Number(container.querySelector("#asg-des").value),
          max: Number(container.querySelector("#asg-max").value)
        });
        showWizard = false;
        toast("✅ 已建立 Auto Scaling Group！");
        render(container);
      });
    }

    // SQS / DynamoDB / CloudFront Events
    const fSqs = container.querySelector("#form-sqs-create");
    if (fSqs) {
      fSqs.addEventListener("submit", e => {
        e.preventDefault();
        const type = container.querySelector("#sqs-type").value;
        const name = container.querySelector("#sqs-name").value.trim();
        if (type === "FIFO" && !name.endsWith(".fifo")) {
          toast("AWS 規則：FIFO Queue 名稱必須以 .fifo 結尾！");
          return;
        }
        accountState.sqsQueues.unshift({
          name,
          type,
          dedup: container.querySelector("#sqs-dedup").checked
        });
        showWizard = false;
        toast(`✅ 已建立 SQS Queue：${name}`);
        render(container);
      });
    }

    const fDdb = container.querySelector("#form-ddb-create");
    if (fDdb) {
      fDdb.addEventListener("submit", e => {
        e.preventDefault();
        accountState.dynamoTables.unshift({
          name: container.querySelector("#ddb-name").value.trim(),
          pk: container.querySelector("#ddb-pk").value.trim(),
          billingMode: container.querySelector("#ddb-mode").value,
          pitr: container.querySelector("#ddb-pitr").checked
        });
        showWizard = false;
        toast("✅ 已建立 DynamoDB 資料表！");
        render(container);
      });
    }

    const fCf = container.querySelector("#form-cf-create");
    if (fCf) {
      fCf.addEventListener("submit", e => {
        e.preventDefault();
        accountState.cloudfrontDists.unshift({
          domain: `d${Math.random().toString(36).slice(2, 10)}.cloudfront.net`,
          originBucket: container.querySelector("#cf-origin").value,
          originAccess: container.querySelector("#cf-access").value,
          viewerProtocol: container.querySelector("#cf-proto").value
        });
        showWizard = false;
        toast("✅ 已建立 CloudFront Distribution！");
        render(container);
      });
    }

    // SageMaker Events
    const fSmJob = container.querySelector("#form-sm-job");
    if (fSmJob) {
      fSmJob.addEventListener("submit", e => {
        e.preventDefault();
        accountState.sagemakerJobs.unshift({
          name: container.querySelector("#sm-job-name").value.trim(),
          inputMode: container.querySelector("#sm-job-input").value,
          spotCheckpointing: container.querySelector("#sm-job-spot").checked,
          networkIsolation: container.querySelector("#sm-job-iso").checked,
          interContainerEncryption: container.querySelector("#sm-job-enc").checked
        });
        showWizard = false;
        toast("✅ 已提交 SageMaker Training Job！");
        render(container);
      });
    }

    container.querySelectorAll("[data-sm-approve]").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = accountState.sagemakerModels[Number(btn.dataset.smApprove)];
        if (m) m.status = "Approved";
        toast(`✅ 已將 ${m.group} v${m.version} 簽核為 Approved！`);
        render(container);
      });
    });
    container.querySelectorAll("[data-sm-reject]").forEach(btn => {
      btn.addEventListener("click", () => {
        const m = accountState.sagemakerModels[Number(btn.dataset.smReject)];
        if (m) m.status = "Rejected";
        toast(`已將 ${m.group} v${m.version} 標記為 Rejected。`);
        render(container);
      });
    });

    const fSmEp = container.querySelector("#form-sm-ep");
    if (fSmEp) {
      fSmEp.addEventListener("submit", e => {
        e.preventDefault();
        accountState.sagemakerEndpoints.unshift({
          name: container.querySelector("#sm-ep-name").value.trim(),
          type: container.querySelector("#sm-ep-type").value,
          instanceType: container.querySelector("#sm-ep-inst").value,
          minInstances: Number(container.querySelector("#sm-ep-min").value),
          dataCapture: container.querySelector("#sm-ep-cap").checked
        });
        showWizard = false;
        toast("✅ 已建立 SageMaker Endpoint！");
        render(container);
      });
    }

    // Bedrock Events
    const fBrKb = container.querySelector("#form-br-kb");
    if (fBrKb) {
      fBrKb.addEventListener("submit", e => {
        e.preventDefault();
        accountState.bedrockKbs.unshift({
          name: container.querySelector("#br-kb-name").value.trim(),
          bucket: container.querySelector("#br-kb-bucket").value,
          vectorStore: container.querySelector("#br-kb-vec").value
        });
        showWizard = false;
        toast("✅ 已建立 Bedrock Knowledge Base！");
        render(container);
      });
    }

    const fBrGr = container.querySelector("#form-br-gr");
    if (fBrGr) {
      fBrGr.addEventListener("submit", e => {
        e.preventDefault();
        accountState.bedrockGuardrails.unshift({
          name: container.querySelector("#br-gr-name").value.trim(),
          piiFilter: container.querySelector("#br-gr-pii").checked,
          deniedTopics: container.querySelector("#br-gr-denied").checked,
          promptAttack: container.querySelector("#br-gr-prompt").checked,
          groundingCheck: container.querySelector("#br-gr-ground").checked
        });
        showWizard = false;
        toast("✅ 已建立 Bedrock Guardrail！");
        render(container);
      });
    }
  }

  return { render };
})();
