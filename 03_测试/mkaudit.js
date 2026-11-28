const P = require('./_paths.js');
// 生成审计探针页：把主要下拉、筛选、表单、按钮都点一遍
const fs = require('fs');
const html = fs.readFileSync(P.out('wb_seedonly.html'), 'utf8');

const probe = `
<script>window.__errs=[];window.onerror=function(m,s,l){window.__errs.push(m+' @'+l);return false;};</script>
<script>
var out=[];
function T(name,cond,extra){ out.push((cond?'ok   ':'FAIL ')+name+(extra!==undefined?' → '+extra:'')); }
function q(s){ return document.querySelector(s); }
function qa(s){ return [].slice.call(document.querySelectorAll(s)); }
function rows(){ return qa('#view table.t tbody tr').length; }
function nav(id){ var el=q('[data-go="'+id+'"]'); if(!el){ out.push('FAIL 导航缺失 '+id); return false; } el.click(); return true; }
function setSel(sel,v){ var el=q(sel); if(!el){ out.push('FAIL 找不到 '+sel); return null; } el.value=v; el.dispatchEvent(new Event('change',{bubbles:true})); return el; }
function html(){ return document.getElementById('view').innerHTML; }
function finish(){ var d=document.createElement('div'); d.id='PROBE_RESULT'; d.textContent=out.join('\\n'); document.body.appendChild(d); }

try{
  /* ---------- 1 项目台账 ---------- */
  nav('projects');
  T('项目台账默认 3 行', rows()===3, rows());
  T('项目行含阶段/状态/对接人', html().indexOf('王咨询')>=0 && html().indexOf('S3')>=0 && html().indexOf('进行中')>=0);
  var deptOpts=qa('[data-change="fDept"] option').filter(function(o){return o.value;});
  var sum=0, per=[];
  deptOpts.forEach(function(o){ setSel('[data-change="fDept"]',o.value); sum+=rows(); per.push(o.textContent+':'+rows()); });
  T('科室筛选生效（各单项之和=3）', sum===3, per.join(' / '));
  setSel('[data-change="fDept"]','');
  setSel('[data-change="fStage"]','S3');
  T('阶段筛选=S3 只剩 1 行', rows()===1, rows());
  setSel('[data-change="fStage"]','');
  setSel('[data-change="fStatus"]','未启动');
  T('状态筛选=未启动 只剩 1 行', rows()===1, rows());
  setSel('[data-change="fStatus"]','');

  /* ---------- 2 新建项目 / 阶段推进 ---------- */
  q('[data-act="newProject"]').click();
  T('新建项目弹窗打开', !!document.getElementById('p_name'));
  document.getElementById('p_name').value='探针项目';
  document.getElementById('p_code').value='FDE-099';
  var pdep=document.getElementById('p_dept'); pdep.value=pdep.options[1]?pdep.options[1].value:'';
  document.getElementById('pSave').click();
  T('项目保存后进入详情', html().indexOf('探针项目')>=0);
  T('新项目显示未进入阶段', html().indexOf('还没有进入阶段')>=0);
  q('[data-act="advanceStage"]').click();
  T('点进入 S1 后显示阶段流程', html().indexOf('S1 发现需求')>=0 && html().indexOf('flow-i on')>=0);
  q('[data-act="advanceStage"]').click();
  T('推进阶段弹出确认', document.getElementById('modal').innerHTML.indexOf('推进到')>=0);
  document.getElementById('cfmOk').click();
  T('确认后进入 S2', html().indexOf('S2 确认方案')>=0 && html().indexOf('当前阶段：S2')>=0);

  /* ---------- 3 记一条 / 待办 ---------- */
  var qf=q('.top [data-act="quickFollow"]'); qf.click();
  T('记一条弹窗打开', !!document.getElementById('f_title'));
  var fp=document.getElementById('f_proj'); fp.value=fp.options[0].value;
  document.getElementById('f_title').value='探针记录';
  document.getElementById('f_type').value='调研';
  document.getElementById('f_content').value='探针内容';
  document.getElementById('f_next').value='探针下一步';
  document.getElementById('f_nextOwner').value='探针甲';
  document.getElementById('f_nextDue').value='2026-12-31';
  document.getElementById('fSave').click();
  nav('follow');
  T('记录保存后出现在时间线', html().indexOf('探针记录')>=0);
  T('记录显示类型与记录人', html().indexOf('调研')>=0 && html().indexOf('李四')>=0);
  setSel('[data-change="fType"]','调研');
  T('按类型筛选=调研有结果', qa('.tl-i').length>=1, qa('.tl-i').length);
  setSel('[data-change="fType"]','');
  nav('todo');
  T('下一步进入待办', html().indexOf('探针下一步')>=0);
  setSel('[data-change="todoBy"]','due');
  T('待办按截止时间排序', html().indexOf('按截止时间排')>=0);
  setSel('[data-change="todoBy"]','project');

  /* ---------- 4 项目详情时间线 ---------- */
  nav('projects');
  var pc=qa('#view table.t tbody tr').filter(function(r){ return r.innerHTML.indexOf('探针项目')>=0; })[0];
  pc.click();
  T('项目详情含项目信息/跟进记录/下一步', html().indexOf('项目信息')>=0 && html().indexOf('跟进记录')>=0 && html().indexOf('下一步')>=0);
  T('项目详情时间线含探针记录', html().indexOf('探针记录')>=0);

  /* ---------- 5 科室设置 ---------- */
  nav('settings');
  T('设置页有科室表', html().indexOf('整形外科')>=0 && html().indexOf('客服咨询部')>=0);
  T('设置页有 FDE 五步流程', html().indexOf('FDE 五步工作流')>=0 && html().indexOf('S5 上线推广')>=0);
  q('[data-act="newDept"]').click();
  T('新建科室弹窗', !!document.getElementById('d_name'));
  document.getElementById('d_name').value='探针科室';
  document.getElementById('dSave').click();
  T('科室保存后出现在列表', html().indexOf('探针科室')>=0);
  var so=document.getElementById('st_owner'); so.value='探针甲'; q('[data-act="saveSettings"]').click();
  T('我的信息保存后侧栏显示', document.getElementById('sideFoot').innerHTML.indexOf('探针甲')>=0);

  /* ---------- 6 数据与备份 ---------- */
  nav('data');
  T('备份/恢复按钮存在', !!q('[data-act="exportAll"]') && !!q('[data-act="importPick"]'));
  T('Excel/CSV 导出按钮存在', !!q('[data-act="exportXlsx"]') && !!q('[data-act="exportProjectsCsv"]') && !!q('[data-act="exportFollowCsv"]'));
  q('[data-act="snapNow"]').click();
  T('快照生成并可恢复', html().indexOf('恢复到此快照')>=0);
  T('数据体检显示统计', html().indexOf('数据体检')>=0 && html().indexOf('跟进记录')>=0);

  /* ---------- 7 工作汇报 ---------- */
  nav('reports');
  T('工作汇报列表打开', html().indexOf('工作汇报')>=0);
  q('[data-act="newReport"]').click();
  T('周报弹窗字段齐全', !!document.getElementById('rp_summary') && !!document.getElementById('rp_issues') && !!document.getElementById('rp_next'));
  T('本周总结已自动预填', (document.getElementById('rp_summary').value||'').length>0);
  document.getElementById('rp_to').value='院领导';
  document.getElementById('rp_reporter').value='探针甲';
  document.getElementById('rp_summary').value='· 完成探针工作';
  document.getElementById('rp_issues').value='· 暂无问题';
  document.getElementById('rp_next').value='· 继续推进';
  document.getElementById('rp_need').value='需要科室配合';
  document.getElementById('rpSave').click();
  T('保存后进入报告视图', html().indexOf('FDE 工作汇报')>=0);
  T('报告含一、本周工作概览', html().indexOf('一、本周工作概览')>=0);
  T('报告含二、本周工作记录', html().indexOf('二、本周工作记录')>=0);
  T('报告含三、项目进展', html().indexOf('三、项目进展')>=0);
  T('报告含问题与风险', html().indexOf('四、问题与风险')>=0);
  T('报告含下周计划', html().indexOf('五、下周计划')>=0);
  T('报告含签字栏', html().indexOf('签字')>=0);
  T('报告页有导出 Word/打印', !!q('[data-act="exportReportDocx"]') && !!q('[data-act="printPage"]'));
  nav('reports');
  T('报告出现在历史列表', html().indexOf('院领导')>=0 && html().indexOf('探针甲')>=0);
  var open=q('[data-act="openReport"]'); open.click();
  T('可重新打开报告', html().indexOf('一、本周工作概览')>=0);
  nav('reports');
  q('[data-act="delReport"]').click();
  T('删除报告有确认框', document.getElementById('modal').innerHTML.indexOf('删除汇报')>=0);
  document.getElementById('cfmOk').click();
  T('删除报告生效', html().indexOf('还没有汇报')>=0);

  /* ---------- 8 搜索 ---------- */
  setTimeout(function(){
    var qi=document.getElementById('q'); qi.value='客服'; qi.dispatchEvent(new Event('input',{bubbles:true}));
    setTimeout(function(){
      T('搜索"客服"跳到项目并过滤', html().indexOf('客服咨询高频问题助手')>=0 && rows()===1, 'rows='+rows());
      qi.value=''; qi.dispatchEvent(new Event('input',{bubbles:true}));
      setTimeout(function(){
        T('清空搜索恢复', rows()>=3, rows());
        out.push('ERRORS['+window.__errs.length+']: '+(window.__errs.join(' ;; ')||'none'));
        finish();
      },450);
    },500);
  },150);
}catch(e){
  out.push('THROW: '+e.message+' | '+(e.stack||'').split('\\n')[1]);
  out.push('ERRORS['+window.__errs.length+']: '+(window.__errs.join(' ;; ')||'none'));
  finish();
}
</script>`;

fs.writeFileSync(P.out('wb_audit.html'), html.replace('</body>', probe + '\n</body>'));
console.log('audit page written');
