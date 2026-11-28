/* 工作台一键验证：Node 断言 + 浏览器探针（功能 / 弹窗 / 响应式布局）
   用法：node 03_测试/run_all.js
   只依赖 Node.js 和本机已安装的 Chrome 或 Edge（可用 CHROME_PATH 指定）。 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const P = require('./_paths.js');

function findChrome() {
  const cands = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ].filter(Boolean);
  for (const c of cands) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
  return null;
}
function run(cmd, args) {
  return execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
}
function tally(file) {
  const t = fs.readFileSync(file, 'utf8');
  return { ok: (t.match(/^ok /gm) || []).length, fail: (t.match(/^FAIL /gm) || []).length, thr: (t.match(/^THROW/gm) || []).length };
}

const node = process.execPath;
const chrome = findChrome();
const summary = [];
let allPass = true;

console.log('包根目录：' + P.ROOT);
console.log('产品文件：' + (fs.existsSync(P.APP) ? '存在' : '缺失') + '  ' + P.APP);
console.log('Node    ：' + node);
console.log('浏览器  ：' + (chrome || '未找到（浏览器探针会跳过，设置 CHROME_PATH 可指定）'));
console.log('输出目录：' + P.OUT + '\n');

/* 1 Node 断言 */
console.log('=== 1. Node 断言（逻辑 / 渲染 / 备份 / Excel / Word / 报告） ===');
try {
  const out = run(node, [path.join(__dirname, 'test_workbench.js')]);
  const m = out.match(/通过 (\d+) 项，失败 (\d+) 项/);
  const fails = out.split('\n').filter(function (l) { return l.indexOf('FAIL') === 0; });
  if (m) { summary.push(['Node 断言', +m[1], +m[2], 0]); if (+m[2]) allPass = false; }
  console.log('  ' + (m ? m[0] : '未取到汇总'));
  fails.forEach(function (l) { console.log('  ' + l); });
} catch (e) {
  allPass = false;
  const detail = String(e.stdout || '') + String(e.stderr || '');
  console.log('  FAIL 执行失败：' + (detail.split('\n').filter(Boolean).slice(-4).join(' | ') || e.message));
  summary.push(['Node 断言', 0, 0, 1]);
}

/* 2 生成测试页 */
console.log('\n=== 2. 生成测试页（带示例数据） ===');
['mkintegration.js', 'mkaudit.js', 'mkmobal.js', 'mklayout.js'].forEach(function (f) {
  try { console.log('  ' + f + ' → ' + run(node, [path.join(__dirname, f)]).trim()); }
  catch (e) { allPass = false; console.log('  FAIL ' + f + '：' + String(e.stderr || e.message).split('\n').filter(Boolean).slice(-2).join(' | ')); }
});

/* 3 浏览器探针 */
if (chrome) {
  console.log('\n=== 3. 浏览器探针（真实点击 + 真实几何） ===');
  [
    { name: '功能审计', page: 'wb_audit.html', dom: 'dom_audit.txt', size: '1500,1200', budget: 18000 },
    { name: '弹窗防丢数据', page: 'wb_modal.html', dom: 'dom_modal.txt', size: '1500,1200', budget: 9000 },
    { name: '响应式@桌面1440', page: 'wb_layout.html', dom: 'dom_layout_desktop.txt', size: '1440,1000', budget: 7000 },
    { name: '响应式@窄屏800', page: 'wb_layout.html', dom: 'dom_layout_narrow.txt', size: '800,900', budget: 7000 }
  ].forEach(function (pr, i) {
    const page = P.out(pr.page);
    if (!fs.existsSync(page)) { console.log('  FAIL 缺少测试页 ' + pr.page); allPass = false; return; }
    const profile = path.join(P.OUT, '_chrome_' + i);
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
    try {
      const dom = run(chrome, ['--headless=new', '--disable-gpu', '--no-first-run',
        '--user-data-dir=' + profile, '--window-size=' + pr.size,
        '--virtual-time-budget=' + pr.budget, '--dump-dom', pathToFileURL(page).href]);
      fs.writeFileSync(P.out('dom_' + i + '.html'), dom, 'utf8');
      const res = run(node, [path.join(__dirname, 'readany.js'), P.out('dom_' + i + '.html')]);
      fs.writeFileSync(P.out(pr.dom), res, 'utf8');
      const c = tally(P.out(pr.dom));
      summary.push([pr.name, c.ok, c.fail, c.thr]);
      if (c.fail || c.thr) allPass = false;
      console.log('  ' + (c.fail || c.thr ? 'FAIL' : 'ok  ') + ' ' + pr.name + '：通过 ' + c.ok + '，失败 ' + (c.fail + c.thr));
      res.split('\n').filter(function (l) { return l.indexOf('FAIL') === 0 || l.indexOf('THROW') === 0; })
        .forEach(function (l) { console.log('        ' + l); });
    } catch (e) {
      allPass = false;
      console.log('  FAIL ' + pr.name + '：' + String(e.stderr || e.message).split('\n').filter(Boolean).slice(-2).join(' | '));
      summary.push([pr.name, 0, 0, 1]);
    }
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  });
} else {
  console.log('\n=== 3. 浏览器探针：跳过（未找到 Chrome/Edge） ===');
}

/* 4 Office 产物 */
const xlsx = P.out('export_test.xlsx'), docx = P.out('report_test.docx');
if (fs.existsSync(xlsx) || fs.existsSync(docx)) {
  console.log('\n=== 4. Office 产物（可选，需 python + openpyxl / python-docx） ===');
  if (fs.existsSync(xlsx)) console.log('  python 03_测试/check_office.py xlsx 03_测试/_out/export_test.xlsx');
  if (fs.existsSync(docx)) console.log('  python 03_测试/check_office.py docx 03_测试/_out/report_test.docx');
}

/* 汇总 */
console.log('\n================ 汇总 ================');
let ok = 0, bad = 0;
summary.forEach(function (s) {
  ok += s[1]; bad += s[2] + s[3];
  console.log('  ' + String(s[0]).padEnd(20) + ' 通过 ' + String(s[1]).padStart(3) + '  失败 ' + (s[2] + s[3]));
});
console.log('  ' + '合计'.padEnd(20) + ' 通过 ' + String(ok).padStart(3) + '  失败 ' + bad);
console.log(allPass && !bad ? '\n结论：全部通过' : '\n结论：有失败项');
process.exit(allPass && !bad ? 0 : 1);
