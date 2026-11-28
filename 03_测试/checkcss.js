const P = require('./_paths.js');
/* CSS 结构自检：
   1) 大括号是否平衡
   2) 是否有规则/声明掉在 @media 外面（写法错误）
   3) 统计 @media 块数量
   注意：这里只检查结构，不改样式。 */
const fs = require('fs');
const h = fs.readFileSync(P.APP, 'utf8');
const css = (h.match(/<style>([\s\S]*?)<\/style>/) || [,''])[1].replace(/\/\*[\s\S]*?\*\//g, '');

let buf = '', depth = 0, mediaDepth = 0, top = [], problems = [], mediaBlocks = 0;
for (let i = 0; i < css.length; i++) {
  const c = css[i];
  if (c === '{') {
    const head = buf.trim().replace(/\s+/g, ' ');
    if (/^@media\b/.test(head)) { mediaBlocks++; mediaDepth++; }
    else if (mediaDepth === 0) { top.push(head); }
    depth++; buf = '';
  } else if (c === '}') {
    if (depth === 0) problems.push('多余的 } 在位置 ' + i);
    depth--;
    buf = '';
    // 简化的媒体块退出：用 @media 数量做上限判断，实际结构由大括号平衡兜底
    if (mediaDepth > 0 && depth < mediaDepth) mediaDepth = Math.max(0, mediaDepth - 1);
  } else if (c === ';') {
    if (depth === 0 && buf.trim()) problems.push('顶层裸声明: ' + buf.trim());
    buf = '';
  } else {
    buf += c;
  }
}
if (depth !== 0) problems.push('大括号不平衡：depth=' + depth);
console.log('大括号平衡:', depth === 0 ? 'OK' : '不平衡');
console.log('顶层基础规则数:', top.length);
console.log('@media 数量:', mediaBlocks);
if (problems.length) { console.log('结构问题:\n' + problems.join('\n')); process.exit(1); }
console.log('结构检查: OK');
