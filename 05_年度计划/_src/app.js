/* ============================================================
   2027 年度工作计划 · 交互脚本
   Vanilla JS · no dependencies
   ============================================================ */

(function(){
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  if (location.search.indexOf('static') >= 0) document.documentElement.classList.add('static-mode');

  const SCENES = $$('.scene');
  const TOTAL = SCENES.length - 1;
  let cur = 0;
  let animating = false;
  let stageScale = 1;

  /* ---------- stage fit ---------- */
  const stage = $('#stage');
  function fitStage(){
    stageScale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  /* ---------- particle background ---------- */
  (function particles(){
    const canvas = $('#fx');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let pts = [];
    const mouse = {x: -9999, y: -9999};
    function resize(){
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor(W * H / 22000));
      pts = Array.from({length: count}, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - .5) * .18,
        vy: (Math.random() - .5) * .18,
        r: Math.random() * 1.4 + .4,
        hue: Math.random() > .55 ? '103,232,249' : (Math.random() > .5 ? '183,156,255' : '122,167,255')
      }));
    }
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
    resize();
    function frame(){
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++){
        const p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20;
        if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 130 && d > 0){ p.x += dx / d * .35; p.y += dy / d * .35; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue},${.22 + p.r * .12})`;
        ctx.fill();
      }
      for (let i = 0; i < pts.length; i++){
        for (let j = i + 1; j < pts.length; j++){
          const a = pts[i], b = pts[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 120){
            ctx.beginPath();
            ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(126,163,255,${(1 - d / 120) * .055})`;
            ctx.lineWidth = .6; ctx.stroke();
          }
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------- cover title split ---------- */
  (function splitTitle(){
    const el = $('#coverTitle');
    if (!el) return;
    const text = el.textContent.trim();
    el.textContent = '';
    Array.from(text).forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'char';
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.animationDelay = `${.38 + i * .055}s`;
      el.appendChild(s);
    });
  })();

  /* ---------- reveal delays ---------- */
  $$('[data-reveal]').forEach(el => el.style.setProperty('--d', el.dataset.delay || 0));

  /* ---------- cover orbit parallax ---------- */
  const orbit = $('#coverOrbit');
  document.addEventListener('mousemove', e => {
    if (!orbit) return;
    const x = e.clientX / window.innerWidth - .5;
    const y = e.clientY / window.innerHeight - .5;
    orbit.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 5}deg) translateZ(0)`;
  });

  /* ---------- HUD ---------- */
  const chapterNo = $('#chapterNo');
  const chapterName = $('#chapterName');
  const progress = $('#progress');
  const btnNext = $('#btnNext');
  SCENES.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `跳到第 ${i} 章：${s.dataset.name}`);
    b.addEventListener('click', () => goTo(i));
    progress.appendChild(b);
  });
  function updateHUD(){
    chapterNo.textContent = String(cur).padStart(2, '0') + ' / ' + String(TOTAL).padStart(2, '0');
    chapterName.textContent = SCENES[cur].dataset.name;
    $$('#progress button').forEach((b, i) => b.classList.toggle('active', i === cur));
    btnNext.innerHTML = cur === TOTAL ? '<span>回到封面</span><svg><use href="#i-arrow"/></svg>' : '<span>下一页</span><svg><use href="#i-arrow"/></svg>';
    updateNotes();
  }

  /* ---------- scene navigation ---------- */
  function goTo(i, source, warpEl){
    i = Math.max(0, Math.min(TOTAL, i));
    if (i === cur || animating) return;
    animating = true;

    if (source === 'map' && warpEl){
      const r = warpEl.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const warp = $('#warp');
      warp.style.left = ((r.left + r.width / 2 - sr.left) / stageScale) + 'px';
      warp.style.top = ((r.top + r.height / 2 - sr.top) / stageScale) + 'px';
      warp.classList.remove('run');
      void warp.offsetWidth;
      warp.classList.add('run');
    }

    const old = SCENES[cur];
    const next = SCENES[i];
    const dir = i > cur ? 1 : -1;
    old.classList.remove('is-active');
    old.classList.add(dir > 0 ? 'exit-left' : 'exit-right');
    setTimeout(() => old.classList.remove('exit-left', 'exit-right'), 720);

    next.classList.remove('exit-left', 'exit-right');
    next.classList.add('is-active');
    cur = i;
    updateHUD();
    animateCounters(next);
    if (i === 6) updateCalc();
    if (i === 4) setBattle(currentBattle);
    if (i === 7) setRisk(currentRisk);
    try { history.replaceState(null, '', '#s=' + i); } catch(e){}
    setTimeout(() => { animating = false; }, 640);
  }
  function next(){ if (cur === TOTAL) goTo(0); else goTo(cur + 1); }
  function prev(){ if (cur > 0) goTo(cur - 1); }
  btnNext.addEventListener('click', next);

  /* ---------- counters ---------- */
  function animateCounters(scene){
    if (document.documentElement.classList.contains('static-mode')){
      $$('[data-count]', scene).forEach(el => { el.textContent = el.dataset.count; });
      return;
    }
    $$('[data-count]', scene).forEach(el => {
      if (el.dataset.done === '1') return;
      const target = parseInt(el.dataset.count, 10) || 0;
      const start = performance.now();
      const dur = 1300;
      function tick(now){
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(target * eased).toString();
        if (p < 1) requestAnimationFrame(tick); else { el.textContent = target; el.dataset.done = '1'; }
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- image assets ---------- */
  const IMG = {
    leadMain: '{{IMG_LEAD_MAIN}}',
    leadMapping: '{{IMG_LEAD_MAPPING}}',
    fdeDash: '{{IMG_FDE_DASH}}'
  };

  /* ---------- detail data ---------- */
  const DETAILS = {
    lead: {
      kicker: 'PROJECT 01 · 微信线索采集',
      title: '线索吸附助手',
      sub: 'DESKTOP · WINDOWS 10 / 11 · 绿色免安装',
      body: `
        <p>贴在微信右侧的桌面小工具。用户在微信里正常打开目标会话，吸附窗自动读出<strong>媒介、号码、微信、项目、备注</strong>五个字段；人工核对后一键查重、进入 CRM 建档页并填表。</p>
        <div class="d-metrics"><span>5 字段识别</span><span>≈80% 线索录入时间节省</span><span>缺字段标黄</span><span>只读 UIA · 零注入</span></div>
        <h3>关键设计</h3>
        <ul>
          <li><b>只读，不注入：</b>基于 Windows UI Automation 读取界面文本，不 Hook 微信进程、不读本地数据库。</li>
          <li><b>不猜：</b>缺字段明确标黄，由人补齐；项目走词表 +「项目：xxx」标签优先，冷门项目可“记住映射”。</li>
          <li><b>最后一步由人：</b>程序只把 CRM 表单填好，保存按钮永远由人按下。</li>
        </ul>
        <h3>实机界面</h3>
        <div class="img-row">
          <div><img src="${IMG.leadMain}" alt="线索吸附助手实机界面"><div class="img-cap">吸附窗：五字段自动填好，缺字段标黄。</div></div>
          <div><img src="${IMG.leadMapping}" alt="记住映射界面"><div class="img-cap">记住映射：群名、建档类型、项目名一次配置。</div></div>
        </div>
        <h3>2027 计划</h3>
        <p>从单科室工具走向多科室复用：字段模板化、异常诊断报告、与 GD-CRM 深度打通，并补齐使用培训与 SOP。</p>
      `
    },
    workbench: {
      kicker: 'PROJECT 02 · FDE 记录工作台',
      title: 'FDE 工作台',
      sub: 'SINGLE FILE · OFFLINE · 144 TESTS',
      body: `
        <p>单文件、零依赖、离线可用的 FDE 个人记录工作台。主链路：<strong>科室 → 项目 → 跟进记录 → 待办 → 周报</strong>。打开就能记，周报自动汇总。</p>
        <div class="d-metrics"><span>4 个数据集合</span><span>144 项自动化测试</span><span>localStorage 本地存储</span><span>JSON 备份 / 恢复</span></div>
        <h3>为什么这样设计</h3>
        <ul>
          <li><b>记录门槛低：</b>一条记录只写一件事，标题一句话说清，其他都能空着。</li>
          <li><b>项目颗粒小：</b>一个项目对应一个科室里的一个具体 AI 场景，能验收、能收尾。</li>
          <li><b>周报自动出：</b>从跟进记录直接汇总本周工作、项目进展、问题与下一步。</li>
        </ul>
        <h3>实机界面</h3>
        <img src="${IMG.fdeDash}" alt="FDE 工作台首页截图">
        <div class="img-cap">工作台首页：项目进展、最近记录、需要盯的下一步。</div>
        <h3>2027 计划</h3>
        <p>战役三的核心：从个人单机版升级为团队版，补多人协作、权限、审计和科室需求池。</p>
      `
    },
    crm: {
      kicker: 'PROJECT 03 · 数据运营',
      title: 'GD-CRM 三方营销日报',
      sub: 'PYTHON · 内网 · 每日 08:00',
      body: `
        <p>把内网 GD-CRM 里「媒介类型 = 三方营销」的明细行每天自动捞出来，算成一份能和 CRM 当面对账的 HTML 趋势报告，并自动接六阶分析生成 Pro 融合版。</p>
        <div class="d-metrics"><span>8 步流水线</span><span>19 条测试用例</span><span>六阶分析</span><span>假成功识别</span></div>
        <h3>它解决的不是“出报表”</h3>
        <ul>
          <li><b>口径唯一：</b>合计只取 CRM 区间报表，绝不叠加本地存档、绝不逐日相加当合计。</li>
          <li><b>假成功识别：</b>没有累计行 = 分析崩了；此时宁可报失败，也不沿用旧报告。</li>
          <li><b>分析升级：</b>描述、对比、趋势、异常、因果、预测六阶分析，作为对核心结论的复检与升级。</li>
        </ul>
        <h3>2027 计划</h3>
        <p>从日报扩到周报 / 月报，从三方营销扩到多渠道，增加异常预警和渠道质量看板，让数据从“看数”走到“看原因”。</p>
      `
    },
    wechat: {
      kicker: 'PROJECT 04 · 微信生态',
      title: '微信 AI 助手',
      sub: 'PYTHON · LOCAL · HUMAN IN THE LOOP',
      body: `
        <p>PC 微信 4.x 的消息监控 + AI 自动回复工具。基于 pywinauto UI 自动化，无 hook、无协议逆向，本地运行，数据不出本机。</p>
        <div class="d-metrics"><span>3 种角色</span><span>本地运行</span><span>人工审核</span><span>敏感词转草稿</span></div>
        <h3>三种角色，同一个微信号</h3>
        <ul>
          <li><b>白名单客户：</b>规则话术优先直发，未命中走 LLM 生成直发。</li>
          <li><b>群消息监控：</b>关键词命中 → 控制台提醒，可配关键词自动回复。</li>
          <li><b>AI 分身：</b>其余私聊由 LLM 生成草稿 → 本地控制台人工审核后发送。</li>
        </ul>
        <h3>安全兜底</h3>
        <p>转人工关键词自动挂起、敏感词转草稿、工作时段 / 频控 / 每日上限、会话去重防重复回复。</p>
        <h3>2027 计划</h3>
        <p>从“AI 分身”走向“客服辅助”：只做草稿和建议，人工审核后发送；先在单一科室试点，再复制。</p>
      `
    },
    content: {
      kicker: 'PROJECT 05 · AIGC 流程',
      title: 'AI 内容生产流水线',
      sub: '6 DEPTS · 4 SCENARIOS · SEMI-AUTOMATED',
      body: `
        <p>梳理销售、教育、摄影、设计、运营、客服 6 类部门的高频动作，按「频次 × 耗时 × 规则化程度」排序，选定图文种草、短视频脚本、私域话术、客户咨询四类场景切入。</p>
        <div class="d-metrics"><span>6 类部门</span><span>4 类场景</span><span>+50% 内容产出效率</span><span>-50% 单条内容成本</span></div>
        <h3>半自动化流水线</h3>
        <ul>
          <li>选题 → 生成 → 素材 → 人工审核 → 复盘。</li>
          <li>沉淀提示词模板库、审核 SOP、素材复用库。</li>
          <li>AI 只出初稿，品牌口径与合规表述由人把关。</li>
        </ul>
        <h3>2027 计划</h3>
        <p>从图文 / 脚本扩到术后宣教、培训材料、科室科普；把审核 SOP 前置，形成可复用的内容资产库。</p>
      `
    },
    rag: {
      kicker: 'PROJECT 06 · 知识工程',
      title: 'RAG 知识库 / 心屿',
      sub: 'RAG · AGENT · SAFETY FIRST',
      body: `
        <p>业务侧 LLM / RAG 应用：项目知识库问答、咨询话术辅助生成、客诉初判与工单分类，覆盖多类高频咨询场景，并与 ERP、企微 / 飞书消息通道打通。</p>
        <div class="d-metrics"><span>引用可溯源</span><span>-30%+ 平均应答耗时</span><span>心屿 61 项测试</span><span>安全分级</span></div>
        <h3>为什么先做知识库</h3>
        <ul>
          <li><b>知识是底座：</b>没有可检索、可溯源的知识，Agent 只会“编”。</li>
          <li><b>安全是边界：</b>心屿项目把自伤、自杀、家暴、未成年人、医疗请求等做成独立规则安全层。</li>
          <li><b>可复用的是结构：</b>知识库结构、提示词骨架、测试用例，可以迁移到客服、培训、内容等场景。</li>
        </ul>
        <h3>2027 计划</h3>
        <p>建成院内项目知识库 v1（项目 / FAQ / 话术 / 培训），每条可溯源、敏感信息脱敏；在客服与培训场景先试点。</p>
      `
    }
  };

  const drawer = $('#drawer');
  const drawerBackdrop = $('#drawerBackdrop');
  const drawerBody = $('#drawerBody');
  const drawerKicker = $('#drawerKicker');
  function openDrawer(key){
    const d = DETAILS[key];
    if (!d) return;
    drawerKicker.textContent = d.kicker;
    drawerBody.innerHTML = `<h2>${d.title}</h2><div class="d-sub">${d.sub}</div>${d.body}`;
    drawerBody.scrollTop = 0;
    drawer.classList.add('open');
    drawerBackdrop.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer(){
    drawer.classList.remove('open');
    drawerBackdrop.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }
  document.addEventListener('click', e => {
    const card = e.target.closest('[data-detail]');
    if (card) openDrawer(card.dataset.detail);
  });
  $('#drawerClose').addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', closeDrawer);

  /* ---------- battles ---------- */
  const BATTLES = [
    {
      no: '01', en: 'LEAD → DEAL', name: '线索到成交', tag: '渠道增长链',
      desc: '让每一条微信线索，都能被完整接住、及时跟进、看得见结果。',
      goal: 'GOAL · 渠道增长',
      flow: ['微信群', '线索吸附', 'CRM 草稿', '三方日报', '经营分析'],
      assets: ['线索吸附助手', 'GD-CRM 三方营销日报'],
      actions: [
        '线索吸附 2.0：多科室字段模板、号码 / 微信校验、诊断报告一键转发。',
        'GD-CRM 日报升级：周报 / 月报、多渠道对比、异常预警，Pro 六阶分析常态化。',
        '线索质量看板：来源 → 建档 → 到院 → 成交，按渠道拆新老客。'
      ],
      signals: ['线索漏录率下降', '日报人工耗时趋近 0', '渠道异常 24h 内可见']
    },
    {
      no: '02', en: 'KNOWLEDGE → SERVICE', name: '知识到服务', tag: '服务效率链',
      desc: '把科室里的知识、话术和经验，变成随时可调用、可审核、可复用的服务能力。',
      goal: 'GOAL · 服务提效',
      flow: ['知识库', '问答 / 话术', '人工审核', '内容生产', '培训复用'],
      assets: ['RAG 知识库 / 心屿', '微信 AI 助手', 'AI 内容生产流水线'],
      actions: [
        '知识库 v1：项目知识、FAQ、咨询话术，每条可溯源，敏感信息脱敏。',
        '微信 AI 助手：从“AI 分身”走向“客服辅助”，敏感词 / 转人工 / 人工发送。',
        '内容流水线：从图文脚本扩到术后宣教、培训材料、科室科普，审核 SOP 前置。'
      ],
      signals: ['平均应答时长下降', '内容一次通过率提升', '合规事故为 0']
    },
    {
      no: '03', en: 'RECORD → ORGANIZATION', name: '记录到组织', tag: '组织能力链',
      desc: '让每个科室的需求有入口、每个项目有台账、每次复盘能变成下一次的模板。',
      goal: 'GOAL · 组织复制',
      flow: ['科室需求', '项目台账', '跟进记录', '周报', '复盘资产'],
      assets: ['FDE 工作台', 'FDE 方法论 / SOP'],
      actions: [
        'FDE 工作台团队版：多人协作、权限、审计、科室需求池。',
        '双周需求评审 + 月度复盘：每个项目单一可验证目标、明确责任人。',
        'SOP 与培训认证：场景立项表、验收模板、案例集，复制到新科室。'
      ],
      signals: ['项目全过程可追溯', '周报自动生成', '新科室复制周期缩短']
    }
  ];
  let currentBattle = 0;
  const battleTabs = $('#battleTabs');
  const battlePanel = $('#battlePanel');
  battleTabs.innerHTML = BATTLES.map((b, i) => `
    <button class="battle-tab${i === 0 ? ' active' : ''}" role="tab" aria-selected="${i === 0}" data-battle="${i}">
      <div class="bt-top"><span class="bt-no">${b.no}</span><span class="bt-en">${b.en}</span></div>
      <h3>${b.name}</h3>
      <p>${b.tag}</p>
      <div class="bt-state">${i === 0 ? '当前讲解' : '点击切换'}</div>
    </button>
  `).join('');
  function renderBattle(i){
    const b = BATTLES[i];
    return `
      <div class="bp-head">
        <div><h3>${b.no} · ${b.name}</h3><p>${b.desc}</p></div>
        <span class="bp-goal">${b.goal}</span>
      </div>
      <div class="flow">${b.flow.map((f, idx) => `${idx ? '<span class="flow-arrow">→</span>' : ''}<span class="flow-node">${f}</span>`).join('')}</div>
      <div class="bp-grid">
        <div class="bp-block">
          <h4>2027 动作</h4>
          <div class="bp-list">${b.actions.map((a, idx) => `<div class="bp-item"><i>0${idx + 1}</i><span>${a}</span></div>`).join('')}</div>
        </div>
        <div>
          <div class="bp-block">
            <h4>已有资产</h4>
            <div class="bp-assets">${b.assets.map(a => `<span class="asset-chip">${a}</span>`).join('')}</div>
          </div>
          <div class="bp-block" style="margin-top:18px">
            <h4>验收信号</h4>
            <div class="signal-list">${b.signals.map(s => `<div class="signal">${s}</div>`).join('')}</div>
          </div>
        </div>
      </div>
      <div class="bp-evidence"><span>验收证据</span><i>工具日志</i><i>验收报告</i><i>复盘记录</i></div>
    `;
  }
  function setBattle(i){
    currentBattle = i;
    $$('.battle-tab', battleTabs).forEach((b, idx) => {
      b.classList.toggle('active', idx === i);
      b.setAttribute('aria-selected', idx === i ? 'true' : 'false');
      const st = $('.bt-state', b);
      if (st) st.textContent = idx === i ? '当前讲解' : '点击切换';
    });
    battlePanel.innerHTML = renderBattle(i);
  }
  battleTabs.addEventListener('click', e => {
    const b = e.target.closest('[data-battle]');
    if (b) setBattle(parseInt(b.dataset.battle, 10));
  });

  /* ---------- roadmap ---------- */
  const RM_ROWS = [
    {
      name: '平台与机制', en: 'PLATFORM', cells: [
        { chips: ['需求池 & 项目台账统一', '工作台团队版立项'], detail: '交付：需求池模板、项目台账字段、团队版 PRD。验收：所有新项目都有唯一台账编号。' },
        { chips: ['团队版 MVP（多人 / 权限）', '双周评审开始运行'], detail: '交付：MVP 上线、双周评审机制。验收：至少 2 个科室在同一台账协作。' },
        { chips: ['培训认证第 1 期', 'SOP 1.0 发布'], detail: '交付：培训课件、认证名单、SOP 1.0。验收：首批联络人能独立跑完一个场景。' },
        { chips: ['SOP 2.0 & 案例集', '2028 规划'], detail: '交付：案例集、SOP 2.0、2028 规划。验收：新科室可按 SOP 在 2 周内启动。' }
      ]
    },
    {
      name: '场景与工具', en: 'SCENARIO', cells: [
        { chips: ['线索吸附 2.0 需求定版', 'GD-CRM 周报方案', '知识库盘点'], detail: '交付：需求文档、周报方案、知识库盘点表。验收：需求评审通过，数据源与口径确认。' },
        { chips: ['2 个样板场景验收', 'RAG 知识库 v1', '微信助手试点'], detail: '交付：样板场景验收报告、知识库 v1、试点记录。验收：真实用户连续使用 2 周，指标有基线。' },
        { chips: ['线索吸附多科室', 'GD-CRM 渠道看板', '内容流水线扩展'], detail: '交付：多科室配置包、渠道看板、内容场景包。验收：新科室可自助配置，不依赖开发。' },
        { chips: ['场景组合复盘', '高价值场景复制', '资产复用清单'], detail: '交付：复盘报告、复制清单、资产复用台账。验收：至少 1 组场景组合形成可复制包。' }
      ]
    },
    {
      name: '基座与合规', en: 'FOUNDATION', cells: [
        { chips: ['数据 / 账号盘点', '合规双清单', '备份与权限基线'], detail: '交付：数据资产清单、禁用 / 合规表述清单、备份与权限检查表。验收：高风险项全部有负责人。' },
        { chips: ['知识库脱敏抽检', '日志与审计'], detail: '交付：脱敏抽检记录、审计日志方案。验收：抽检覆盖率 100%，问题闭环。' },
        { chips: ['安全基线复查', '模型 / 供应商评估'], detail: '交付：安全基线复查报告、模型与供应商评估表。验收：不达标的工具退出试点。' },
        { chips: ['年度合规复盘', '风险登记更新'], detail: '交付：年度合规复盘、风险登记更新。验收：零重大合规事故，问题全部归档。' }
      ]
    }
  ];
  const roadmap = $('#roadmap');
  const rmDetail = $('#rmDetail');
  function buildRoadmap(){
    let html = '<div class="rm-corner">WORKSTREAM</div>';
    const quarters = [
      ['Q1', '打地基'], ['Q2', '跑样板'], ['Q3', '扩规模'], ['Q4', '固化成资产']
    ];
    quarters.forEach((q, i) => { html += `<div class="rm-q q${i + 1}"><b>${q[0]}</b><span>${q[1]}</span></div>`; });
    RM_ROWS.forEach((row, ri) => {
      html += `<div class="rm-row-label"><b>${row.name}</b><span>${row.en}</span></div>`;
      row.cells.forEach((cell, ci) => {
        html += `<button class="rm-cell" data-rm="${ri}-${ci}"><span class="cell-no">${String(ci + 1).padStart(2, '0')}</span>${cell.chips.map((c, i) => `<span class="chip${i === 0 ? ' hot' : ''}">${c}</span>`).join('')}</button>`;
      });
    });
    roadmap.innerHTML = html;
  }
  buildRoadmap();
  roadmap.addEventListener('click', e => {
    const cell = e.target.closest('[data-rm]');
    if (!cell) return;
    const [ri, ci] = cell.dataset.rm.split('-').map(Number);
    $$('.rm-cell', roadmap).forEach(c => c.classList.remove('active'));
    cell.classList.add('active');
    const q = ['Q1', 'Q2', 'Q3', 'Q4'][ci];
    const row = RM_ROWS[ri];
    rmDetail.innerHTML = `<span class="rm-tag">${q} · ${row.name}</span><span>${row.cells[ci].detail}</span>`;
  });

  /* ---------- metrics calculator ---------- */
  const sDept = $('#sDept'), sScene = $('#sScene'), sHour = $('#sHour');
  const vDept = $('#vDept'), vScene = $('#vScene'), vHour = $('#vHour');
  const savedHours = $('#savedHours'), savedDays = $('#savedDays'), gaugeFg = $('#gaugeFg'), gaugePct = $('#gaugePct');
  const MAX_HOURS = 12 * 4 * 8 * 40;
  function updateCalc(){
    const d = parseInt(sDept.value, 10), s = parseInt(sScene.value, 10), h = parseInt(sHour.value, 10);
    const hours = d * s * h * 40;
    const days = Math.round(hours / 8);
    const pct = Math.min(100, Math.max(1, Math.round(hours / MAX_HOURS * 100)));
    vDept.textContent = d; vScene.textContent = s; vHour.textContent = h + 'h';
    savedHours.textContent = hours.toLocaleString('zh-CN');
    savedDays.textContent = days.toLocaleString('zh-CN');
    gaugePct.textContent = pct + '%';
    gaugeFg.style.strokeDashoffset = (351.86 * (1 - pct / 100)).toFixed(1);
  }
  [sDept, sScene, sHour].forEach(el => el.addEventListener('input', updateCalc));
  updateCalc();

  document.addEventListener('click', e => {
    const m = e.target.closest('.metric');
    if (m) m.classList.toggle('flipped');
  });

  /* ---------- risk matrix ---------- */
  const RISKS = [
    { name: '患者隐私', prob: 72, impact: 88, level: 'high', tag: '高影响', signal: '有人把患者手机号、病历号或面部照片贴进公网模型。', response: '输入脱敏 + 院内工具白名单 + 每月抽检；发现即停用、复盘、补培训。' },
    { name: '医疗表述', prob: 58, impact: 92, level: 'high', tag: '高影响', signal: '出现「根治」「包好」「7 天见效」等承诺性表述。', response: '禁用词清单 + 医生 / 医务合规复核 + 对抗性测试 100% 拦截，未过不上线。' },
    { name: '需求失真', prob: 84, impact: 56, level: 'mid', tag: '中影响', signal: '一上来就要「替代整个科室」，目标无法验收。', response: '单一可验证任务 + 场景立项表 + Gate 评审；宁可小场景成功，不要大场景烂尾。' },
    { name: '工具依赖', prob: 46, impact: 54, level: 'mid', tag: '中影响', signal: '只有一个人会跑，换人就停摆。', response: 'SOP + 双人备份 + 文档化 + 交接清单；关键脚本纳入版本管理。' },
    { name: '数据口径', prob: 76, impact: 48, level: 'mid', tag: '中影响', signal: '同一个指标出现两个版本，汇报时对不上。', response: '指标字典 + 单一数据源 + 每月对账；差异只解释、不修补。' },
    { name: '人员变动', prob: 42, impact: 64, level: 'mid', tag: '中影响', signal: '关键人调岗或离职，项目停摆、知识断层。', response: '资产库 + 交接清单 + 培训认证；每个项目至少两人能接手。' }
  ];
  const riskMatrix = $('#riskMatrix');
  const riskDetail = $('#riskDetail');
  let currentRisk = 0;
  RISKS.forEach((r, i) => {
    const d = document.createElement('button');
    d.className = 'risk-dot' + (r.level === 'mid' ? ' mid' : '');
    d.type = 'button';
    d.style.left = r.prob + '%';
    d.style.top = (100 - r.impact) + '%';
    d.dataset.risk = i;
    d.textContent = String(i + 1);
    d.setAttribute('aria-label', r.name);
    riskMatrix.appendChild(d);
  });
  function setRisk(i){
    currentRisk = i;
    const r = RISKS[i];
    $$('.risk-dot', riskMatrix).forEach((d, idx) => d.classList.toggle('active', idx === i));
    riskDetail.innerHTML = `<h3>${r.name}<span class="rd-tag">${r.tag}</span></h3><p><b>早期信号：</b>${r.signal}</p><p><b>应对：</b>${r.response}</p>`;
  }
  riskMatrix.addEventListener('click', e => {
    const d = e.target.closest('[data-risk]');
    if (d) setRisk(parseInt(d.dataset.risk, 10));
  });
  setRisk(0);

  /* ---------- map overlay ---------- */
  const MAP = [
    { s: 0, x: 50, y: 8, label: '封面', sub: '2027 主题' },
    { s: 1, x: 21, y: 23, label: '2026 资产', sub: '六项已跑通' },
    { s: 2, x: 79, y: 23, label: '2027 判断', sub: '三个判断' },
    { s: 3, x: 50, y: 37, label: '战略地图', sub: '一核四线' },
    { s: 4, x: 17, y: 54, label: '三大战役', sub: '三条业务链' },
    { s: 5, x: 83, y: 54, label: '作战节奏', sub: '四个季度' },
    { s: 6, x: 29, y: 75, label: '度量体系', sub: '四层指标' },
    { s: 7, x: 71, y: 75, label: '风险合规', sub: '三道防线' },
    { s: 8, x: 50, y: 91, label: '收尾', sub: '承诺与演示' }
  ];
  const MAP_LINKS = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 8], [1, 4], [2, 5], [4, 5]];
  const mapOverlay = $('#mapOverlay');
  const mapCanvas = $('#mapCanvas');
  const mapLines = $('#mapLines');
  function buildMap(){
    MAP_LINKS.forEach(([a, b]) => {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', MAP[a].x * 16); l.setAttribute('y1', MAP[a].y * 7.6);
      l.setAttribute('x2', MAP[b].x * 16); l.setAttribute('y2', MAP[b].y * 7.6);
      mapLines.appendChild(l);
    });
    MAP.forEach((n, i) => {
      const b = document.createElement('button');
      b.className = 'map-node';
      b.type = 'button';
      b.style.left = n.x + '%';
      b.style.top = n.y + '%';
      b.dataset.mapScene = n.s;
      b.innerHTML = `<div class="mn-no">${String(n.s).padStart(2, '0')} / 08</div><b>${n.label}</b><small>${n.sub}</small>`;
      b.addEventListener('click', () => {
        closeMap();
        setTimeout(() => goTo(n.s, 'map', b), 60);
      });
      mapCanvas.appendChild(b);
    });
  }
  buildMap();
  function openMap(){
    $$('.map-node', mapCanvas).forEach(n => n.classList.toggle('current', parseInt(n.dataset.mapScene, 10) === cur));
    mapOverlay.classList.add('open');
    mapOverlay.setAttribute('aria-hidden', 'false');
  }
  function closeMap(){
    mapOverlay.classList.remove('open');
    mapOverlay.setAttribute('aria-hidden', 'true');
  }
  $('#btnMap').addEventListener('click', openMap);
  $('#mapClose').addEventListener('click', closeMap);
  mapOverlay.addEventListener('click', e => { if (e.target === mapOverlay || e.target === mapCanvas) closeMap(); });

  /* ---------- notes ---------- */
  const NOTES = {
    0: { time: '建议 0:30', text: '各位领导、同事，我是唐君亮。今天用 8 分钟汇报 2027 年工作计划。主题只有一句：把 AI 变成日常。\n先说明依据：我的岗位职责、过去一年在用的工具，以及 GitHub 上已经开源的六个项目。' },
    1: { time: '建议 1:30', text: '先看底座。过去一年我没有停在“讲 AI”，而是把它做成了六件能用的东西：线索吸附助手、FDE 工作台、GD-CRM 日报、微信 AI 助手、内容流水线、RAG 知识库。\n其中有几个数字：线索录入时间节省约 80%，内容产出效率 +50%，单条成本 -50%。这些不是目标，是已经跑出来的结果。' },
    2: { time: '建议 1:00', text: '2027 年我有三个判断：单点工具会见顶、经验不沉淀会流失、上线不等于使用。\n所以主线是：用 FDE 方法，把 AI 做成医院的一套日常生产力系统。这里借用 FDE 价值公式：模型能力 × 场景匹配 × 系统稳定 × 组织采用 × 资产沉淀，任何一项为零，项目都落不了地。' },
    3: { time: '建议 1:00', text: '作战地图是一核四线。内核是 FDE 飞轮：现场诊断、场景立项、小步试点、量化验收、资产复制。\n四条线：AI 应用与流程自动化是主引擎；数据运营与三方渠道做增长；IT 运维与系统建设做基座；FDE 机制与团队负责复制。' },
    4: { time: '建议 2:00', text: '三大战役，把六个资产串成三条业务链。\n第一条线索到成交：线索吸附 + GD-CRM 日报，让线索接得住、跟得上、看得清。\n第二条知识到服务：RAG 知识库 + 微信 AI 助手 + 内容流水线，让服务更快、内容更稳。\n第三条记录到组织：FDE 工作台团队版 + 机制，让每个项目可追溯、可复盘、可复制。' },
    5: { time: '建议 1:30', text: '节奏比数量重要。Q1 打地基：盘点、合规、需求池、团队版立项。Q2 跑样板：两个可验收场景 + 知识库 v1 + 微信助手试点。Q3 扩规模：多科室复制、渠道看板、内容扩展。Q4 固化成资产：SOP 2.0、案例集、2028 规划。\n三个 Gate 很清楚：Q2 末两个样板、Q3 末一套 SOP、Q4 末一份规划。' },
    6: { time: '建议 1:00', text: '度量只测能改变行为的东西。四层指标：业务结果、使用深度、交付效率、风险底线。\n所有目标值先空着，Q1 做基线测量后再锁定。这个试算器只是讨论工具：科室数、场景数、每周节省工时，三个参数一调，年度可释放工时就能现场算。注意，它是示例，不是承诺。' },
    7: { time: '建议 1:00', text: '医院场景，先想清楚什么不能做。六个风险：患者隐私、医疗表述、需求失真、工具依赖、数据口径、人员变动。\n三道防线：输入脱敏、过程复核、输出留痕。四不：不自动发送、不自动保存、不读患者原始数据、不替代医生判断。\n资源上需要业务联络人、合规复核和试点授权。' },
    8: { time: '建议 0:30', text: '最后三个承诺：每个季度至少交付一个可验收场景；每个场景留下 SOP、模板和培训记录；所有 AI 输出可追溯、可复核、可停止。\n2027，让 AI 从演示走进日常。谢谢大家。' }
  };
  const notesPanel = $('#notesPanel');
  const notesBody = $('#notesBody');
  const notesScene = $('#notesScene');
  const notesTime = $('#notesTime');
  function updateNotes(){
    const n = NOTES[cur];
    if (!n) return;
    notesScene.textContent = SCENES[cur].dataset.name;
    notesBody.textContent = n.text;
    notesTime.textContent = n.time;
  }
  function toggleNotes(){
    notesPanel.classList.toggle('open');
    notesPanel.setAttribute('aria-hidden', notesPanel.classList.contains('open') ? 'false' : 'true');
  }
  $('#btnNotes').addEventListener('click', toggleNotes);
  $('#notesClose').addEventListener('click', toggleNotes);
  updateNotes();

  /* ---------- fullscreen ---------- */
  function toggleFull(){
    if (!document.fullscreenElement){
      document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen && document.exitFullscreen().catch(() => {});
    }
  }
  $('#btnFull').addEventListener('click', toggleFull);

  /* ---------- keyboard ---------- */
  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown'){
      e.preventDefault(); next();
    } else if (e.key === ' '){
      if (tag === 'button' || tag === 'a') return;
      e.preventDefault(); next();
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp'){
      e.preventDefault(); prev();
    } else if (e.key === 'Home'){ e.preventDefault(); goTo(0); }
    else if (e.key === 'End'){ e.preventDefault(); goTo(TOTAL); }
    else if (e.key.toLowerCase() === 'm'){ e.preventDefault(); mapOverlay.classList.contains('open') ? closeMap() : openMap(); }
    else if (e.key.toLowerCase() === 'n'){ e.preventDefault(); toggleNotes(); }
    else if (e.key.toLowerCase() === 'f'){ e.preventDefault(); toggleFull(); }
    else if (e.key === 'Escape'){ closeMap(); closeDrawer(); if (notesPanel.classList.contains('open')) toggleNotes(); }
  });

  /* ---------- init ---------- */
  setBattle(0);
  $$('[data-reveal]').forEach(el => { el.style.opacity = ''; });
  (function initFromHash(){
    const m = location.hash.match(/s=(\d+)/);
    if (!m) return;
    const i = Math.max(0, Math.min(TOTAL, parseInt(m[1], 10)));
    if (i === 0) return;
    SCENES[0].classList.remove('is-active');
    SCENES[i].classList.add('is-active');
    cur = i;
    updateHUD();
    animateCounters(SCENES[i]);
  })();
  updateHUD();
  if (document.documentElement.classList.contains('static-mode')){
    $$('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
  }
})();
