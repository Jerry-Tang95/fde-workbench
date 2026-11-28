const P = require('./_paths.js');
// FDE 工作台 · 逻辑与渲染冒烟测试（Node + DOM/localStorage 桩）
const fs = require('fs');
const vm = require('vm');
const path = P.APP;
const html = fs.readFileSync(path, 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('FAIL 未找到 <script>'); process.exit(1); }
fs.writeFileSync(P.out('wb_extracted.js'), m[1]);

function el(id) {
  const e = {
    id: id, _html: '', textContent: '', value: '', checked: false, className: '',
    style: {}, dataset: {}, scrollTop: 0, files: null,
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    querySelectorAll(){ return []; }, querySelector(){ return null; },
    appendChild(){}, remove(){}, focus(){}, click(){}, setAttribute(){}, getAttribute(){ return null; }
  };
  Object.defineProperty(e, 'innerHTML', { get(){ return this._html; }, set(v){ this._html = String(v); } });
  return e;
}
const els = {};
const documentStub = {
  getElementById(id){ return els[id] || (els[id] = el(id)); },
  createElement(tag){ return el('new_' + tag); },
  querySelectorAll(){ return []; },
  addEventListener(){},
  body: { appendChild(){} }
};
const store = {};
const localStorageStub = {
  get length(){ return Object.keys(store).length; },
  key(i){ return Object.keys(store)[i]; },
  getItem(k){ return k in store ? store[k] : null; },
  setItem(k, v){ store[k] = String(v); },
  removeItem(k){ delete store[k]; }
};
const sandbox = {
  document: documentStub, localStorage: localStorageStub,
  window: { print(){}, addEventListener(){}, innerWidth: 1440 },
  console: console, setTimeout: setTimeout, clearTimeout: clearTimeout,
  location: { reload(){} }, module: { exports: {} }, Date: Date, Math: Math, JSON: JSON,
  Blob: function(){}, URL: { createObjectURL(){ return ''; }, revokeObjectURL(){} },
  navigator: { onLine: true }, isNaN: isNaN, Number: Number, String: String, Object: Object, Array: Array,
  TextEncoder: TextEncoder, Uint8Array: Uint8Array, Uint32Array: Uint32Array, DataView: DataView, Buffer: Buffer
};
sandbox.globalThis = sandbox;
let api;
try {
  vm.createContext(sandbox);
  vm.runInContext(m[1], sandbox, { filename: 'workbench.js' });
  api = sandbox.module.exports;
} catch (e) {
  console.error('FAIL 脚本执行异常: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'));
  process.exit(1);
}

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  → ' + extra : '')); }
}
function section(t){ console.log('\n[' + t + ']'); }

// ---------- 1 种子 ----------
section('种子数据');
api.bootData();
ok('科室 10 个（医院预置）', api.DB.count('depts') === 10, api.DB.count('depts'));
ok('科室名称包含整形外科 / 客服咨询部 / 医务合规科',
  ['整形外科','客服咨询部','医务合规科'].every(n => api.DB.all('depts').some(d => d.name === n)));

// ---------- 2 项目 / 阶段 ----------
section('项目 / 五步阶段');
const dept = api.DB.all('depts').filter(d => d.name === '客服咨询部')[0];
const dept2 = api.DB.all('depts').filter(d => d.name === '护理部')[0];
let p = api.DB.put('projects', { code: 'FDE-001', name: '客服咨询高频问题助手', deptId: dept.id,
  contact: '王咨询', priority: 'P0', stage: 'S1', status: '进行中', goal: '准备时间从 8 分钟降到 3 分钟', planEnd: '2026-09-01' });
ok('项目写入', api.DB.count('projects') === 1);
ok('下一阶段 S1→S2', api.nextStage('S1') === 'S2');
ok('S5 之后无下一阶段', api.nextStage('S5') === null);
ok('项目派生：无记录时 overdue=true（计划已过）', api.projDerived(p).overdue === true, JSON.stringify(api.projDerived(p)));
api.ACT.advanceStage({ id: p.id });
p = api.DB.get('projects', p.id);
ok('advanceStage 未确认时不直接改（需 confirm）', p.stage === 'S1', p.stage);

// ---------- 3 日期 ----------
section('日期计算');
ok('周一计算：2026-10-08（周四）→ 2026-10-05',
  api.mondayOf('2026-10-08') === '2026-10-05', api.mondayOf('2026-10-08'));
ok('addDays 跨月正确', api.addDays('2026-10-31', 1) === '2026-11-01', api.addDays('2026-10-31', 1));

// ---------- 4 跟进 / 待办 ----------
section('跟进记录 / 待办派生');
api.DB.put('followups', { projectId: p.id, date: '2026-10-04', type: '调研', by: '李四', title: '与客服部访谈',
  content: '日均 80 条咨询', quote: '同样的问题一天回答几十遍', next: '整理 30 条高频问题', nextOwner: '王咨询', nextDue: '2026-10-01', nextSt: 'open' });
api.DB.put('followups', { projectId: p.id, date: '2026-10-05', type: '进展', by: '李四', title: '提示词 v0.2', next: '试用三天', nextDue: '2026-12-31', nextSt: 'open' });
api.DB.put('followups', { projectId: p.id, date: '2026-10-05', type: '交付', by: '李四', title: '已完成清单', next: '归档', nextDue: '2026-10-06', nextSt: 'done' });
ok('跟进 3 条', api.DB.count('followups') === 3);
const todos = api.allTodos();
ok('待办只统计未完成的 next（2 条）', todos.length === 2, todos.length);
ok('逾期待办被识别（1 条）', todos.filter(t => t.late).length === 1, todos.filter(t => t.late).length);
ok('待办按截止时间升序', todos[0].due <= todos[1].due, todos.map(t => t.due).join(','));
const d = api.projDerived(p);
ok('项目派生：跟进数 / 未完成待办 / 逾期',
  d.follows === 3 && d.open === 2 && d.overdue === true,
  JSON.stringify({ f: d.follows, o: d.open, late: d.overdue }));

// ---------- 5 渲染冒烟 ----------
section('全部视图渲染（含数据）');
const saved = [];
['dash', 'projects', 'follow', 'todo', 'reports', 'settings', 'data', 'help'].forEach(v => {
  try {
    const h = api.RENDER[v]();
    ok('RENDER.' + v + ' 输出非空 HTML', typeof h === 'string' && h.length > 50, (h || '').length);
    saved.push([v, h]);
  } catch (e) { ok('RENDER.' + v + ' 不抛异常', false, e.message); }
});
api.STATE.pid = p.id;
try {
  const h = api.RENDER.proj();
  ok('RENDER.proj（项目详情）', h.indexOf('客服咨询高频问题助手') >= 0 && h.indexOf('S1 发现需求') >= 0, h.length);
} catch (e) { ok('RENDER.proj 不抛异常', false, e.message); }
const dashHtml = saved.filter(x => x[0] === 'dash')[0][1];
ok('驾驶舱显示项目进展与最近记录', dashHtml.indexOf('项目进展') >= 0 && dashHtml.indexOf('最近记录') >= 0);
const helpHtml = saved.filter(x => x[0] === 'help')[0][1];
ok('使用说明包含五步流程', ['发现需求','确认方案','搭建测试','试点运行','上线推广'].every(x => helpHtml.indexOf(x) >= 0));
ok('使用说明包含医院隐私/合规提醒', helpHtml.indexOf('患者隐私') >= 0 && helpHtml.indexOf('医疗合规') >= 0);

// ---------- 6 备份 / 恢复 ----------
section('备份 / 恢复 / 合并');
const pack = api.packAll();
ok('备份包含版本与时间', pack.app === 'FDE-WB' && pack.v === 1 && !!pack.at);
ok('备份含全部集合', ['depts', 'projects', 'followups'].every(c => pack.data[c] && pack.data[c].length > 0),
  Object.keys(pack.data).join(','));
const before = { p: api.DB.count('projects'), f: api.DB.count('followups'), d: api.DB.count('depts') };
['depts', 'projects', 'followups', 'reports'].forEach(c => api.DB.clear(c));
ok('清空后为 0', api.DB.count('projects') === 0 && api.DB.count('depts') === 0);
const r = api.applyPack(pack, 'replace');
ok('覆盖恢复条数一致', api.DB.count('projects') === before.p && api.DB.count('followups') === before.f && api.DB.count('depts') === before.d,
  JSON.stringify(r));
const remote = JSON.parse(JSON.stringify(pack));
const rp = remote.data.projects[0];
rp.d.name = '远端新名字'; rp._t = Date.now() + 10000; rp.d.goal = '远端目标';
api.applyPack(remote, 'merge');
let merged = api.DB.get('projects', rp.id);
ok('合并导入：远端较新则覆盖', merged.name === '远端新名字', merged.name);
ok('合并导入：不删除本地其它记录', api.DB.count('followups') === before.f, api.DB.count('followups'));
const old = JSON.parse(JSON.stringify(pack));
old.data.projects[0].d.name = '很旧的名字'; old.data.projects[0]._t = 1;
api.applyPack(old, 'merge');
ok('合并导入：本地较新则保留', api.DB.get('projects', rp.id).name === '远端新名字', api.DB.get('projects', rp.id).name);
let rejected = false;
try { api.applyPack({ foo: 1 }, 'replace'); } catch (e) { rejected = true; }
ok('非本工作台备份被拒绝', rejected);
let rejected2 = false;
try { api.applyPack({ app: 'OTHER', data: {} }, 'replace'); } catch (e) { rejected2 = true; }
ok('其它应用备份被拒绝', rejected2);

// ---------- 7 数据体检 ----------
section('数据体检 / 孤儿');
api.DB.put('followups', { projectId: 'ghost', date: '2026-10-01', title: '孤儿记录' });
const o = api.orphans();
ok('识别孤儿跟进记录', o.followups === 1, JSON.stringify(o));
api.ACT.cleanOrphans();
ok('清理孤儿后为 0', api.orphans().followups === 0);
const u = api.usage();
ok('占用统计为正数', u.chars > 0 && u.recs > 0, JSON.stringify(u));

// ---------- 8 CSV / XLSX ----------
section('CSV / Excel 导出');
const c = api.csv([{ a: 'x,y', b: '「引号」' }], ['a', 'b']);
ok('CSV 带 BOM', c.charCodeAt(0) === 0xFEFF);
ok('CSV 转义逗号', c.indexOf('"x,y"') > 0);
ok('CSV 含表头', c.indexOf('"a","b"') > 0);
const sheets = api.workbookSheets();
ok('工作表数量 = 5', sheets.length === 5, sheets.map(s => s.name).join(','));
ok('含项目台账 / 跟进记录 / 待办 / 汇报记录',
  ['项目台账', '跟进记录', '待办', '汇报记录'].every(n => sheets.some(s => s.name === n)));
ok('每个工作表都有表头', sheets.every(s => s.rows.length >= 1 && s.rows[0].length >= 2));
const projSheet = sheets.filter(s => s.name === '项目台账')[0];
ok('项目台账行数 = 项目数+1', projSheet.rows.length === api.DB.count('projects') + 1, projSheet.rows.length);
const bytes = api.buildXlsx(sheets);
ok('生成非空字节', bytes && bytes.length > 2000, bytes && bytes.length);
ok('是合法 zip（PK\\x03\\x04）', bytes[0] === 0x50 && bytes[1] === 0x4B);
fs.writeFileSync(P.out('export_test.xlsx'), Buffer.from(bytes));
ok('已写出 export_test.xlsx 供 openpyxl 校验', fs.existsSync(P.out('export_test.xlsx')));
ok('XML 转义 & < > "', api.xesc('a&b<c>d"e') === 'a&amp;b&lt;c&gt;d&quot;e', api.xesc('a&b<c>d"e'));
ok('剥离 XML 非法控制字符', api.xesc('a\u0001b') === 'ab', JSON.stringify(api.xesc('a\u0001b')));

// ---------- 9 汇报 ----------
section('工作汇报');
const rep = api.DB.put('reports', { kind: '周报', date: '2026-10-05', periodStart: '2026-09-29', periodEnd: '2026-10-05',
  toWhom: '院领导', reporter: '李四', summary: '· 10-04 与客服部访谈', issues: '· 价格政策容易过期',
  next: '· 整理 30 条高频问题', need: '需要信息科确认数据导出方式',
  items: [{ date: '2026-10-04', project: 'FDE-001 客服咨询高频问题助手', type: '调研', title: '与客服部访谈', by: '李四' }],
  projectRows: [{ project: 'FDE-001 客服咨询高频问题助手', dept: '客服咨询部', stage: 'S1 发现需求', status: '进行中' }] });
const blocks = api.reportModel(rep);
ok('报告块 ≥ 15 段', blocks.length >= 15, blocks.length);
ok('首段是 FDE 工作汇报', blocks[0].t === 'h1' && blocks[0].text === 'FDE 工作汇报', blocks[0].text);
ok('含概况 / 记录 / 项目进展 / 问题 / 下周计划 / 需要支持 / 结论',
  ['一、本周工作概览','二、本周工作记录','三、项目进展','四、问题与风险','五、下周计划','六、需要支持'].every(k => blocks.some(b => b.t === 'h2' && b.text.indexOf(k) >= 0)));
ok('含签名栏', blocks[blocks.length - 1].t === 'sig');
const htmlR = api.renderReportHtml(blocks);
ok('HTML 报告含表格与签字', htmlR.indexOf('<table') > 0 && htmlR.indexOf('签字') > 0);
ok('HTML 报告转义安全', api.renderReportHtml([{ t: 'p', text: '<script>x</script>' }]).indexOf('&lt;script&gt;') > 0);
const docx = api.buildDocx(blocks);
ok('docx 非空且是 zip', docx && docx[0] === 0x50 && docx[1] === 0x4B && docx.length > 3000, docx && docx.length);
fs.writeFileSync(P.out('report_test.docx'), Buffer.from(docx));
ok('报告已进 JSON 备份', JSON.stringify(api.packAll()).indexOf('"reports"') > 0);
const dsh2 = api.workbookSheets().filter(s => s.name === '汇报记录')[0];
ok('Excel 汇报记录表有数据行', dsh2.rows.length >= 2 && dsh2.rows[0].indexOf('汇报对象') > 0, dsh2.rows.length);

// ---------- 10 设置 ----------
section('设置 / 使用说明');
ok('默认角色是 FDE', api.Settings.get().role === 'FDE', api.Settings.get().role);
ok('render() 内调用 bindView（下拉绑定回归）', /box\.innerHTML[\s\S]{0,240}?bindView\(box\)/.test(html), '未找到 bindView(box)');
ok('页面标题含 FDE 工作台', /<title>[^<]*FDE 工作台/.test(html));

console.log('\n================================');
console.log('通过 ' + pass + ' 项，失败 ' + fail + ' 项');
process.exit(fail ? 1 : 0);
