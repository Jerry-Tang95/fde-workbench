const P = require('./_paths.js');
// 弹窗防丢数据探针：点空白、✕、Esc、草稿保存与恢复
const fs = require('fs');
const html = fs.readFileSync(P.out('wb_seedonly.html'), 'utf8');

const probe = `
<script>window.__errs=[];window.onerror=function(m,s,l){window.__errs.push(m+' @'+l);return false;};</script>
<script>
var out=[];
function T(n,c,x){ out.push((c?'ok   ':'FAIL ')+n+(x!==undefined?' → '+x:'')); }
function q(s){ return document.querySelector(s); }
function qa(s){ return [].slice.call(document.querySelectorAll(s)); }
function maskOn(){ return document.getElementById('mask').classList.contains('on'); }
function val(id){ var e=document.getElementById(id); return e?e.value:null; }
function type(id,v){ var e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); }
function go(id){ var e=q('[data-go="'+id+'"]'); if(!e){ out.push('FAIL 导航缺失 '+id); return false; } e.click(); return true; }
function hit(sel,label){ var e=q(sel); if(!e){ out.push('FAIL 找不到 '+label+'（'+sel+'）'); return false; } e.click(); return true; }
function clickMask(){ document.getElementById('mask').dispatchEvent(new MouseEvent('click',{bubbles:true})); }
function clickX(){ q('#modal .modal-x').click(); }
function esc(){ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); }
function finish(){ var d=document.createElement('div'); d.id='PROBE_RESULT'; d.textContent=out.join('\\n'); document.body.appendChild(d); }

try{
  /* A 打开新建项目，填个名字 */
  go('projects');
  hit('[data-act="newProject"]','新建项目按钮');
  T('新建项目弹窗打开', !!document.getElementById('p_name'));
  type('p_name','草稿测试项目');

  /* B 点空白处：不能关，也不能丢内容 */
  clickMask();
  T('点空白处不关闭弹窗', maskOn() && !!document.getElementById('p_name'));
  T('点空白处内容还在', val('p_name')==='草稿测试项目', val('p_name'));

  /* C 等草稿落盘（350ms 去抖） */
  setTimeout(function(){
    var raw=localStorage.getItem('fdewb:draft_project');
    T('已自动存草稿到本机', !!raw && raw.indexOf('草稿测试项目')>=0);

    /* D 模拟"关掉再打开"：清掉弹窗 DOM（等价于重新打开页面） */
    var mm=document.getElementById('modal');
    mm.innerHTML=''; delete mm.dataset.draft; delete mm.dataset.draftSnap;
    hit('[data-act="newProject"]','重新打开新建项目');
    T('重新打开自动恢复未保存内容', val('p_name')==='草稿测试项目', val('p_name'));
    T('并给出"已恢复"提示', document.getElementById('modal').innerHTML.indexOf('已恢复你上次没保存的内容')>=0);

    /* E 再改一下，让它变成"有改动" */
    type('p_name','草稿测试项目X');

    /* F Esc 关闭 → 先问一句 */
    esc();
    T('Esc 关闭前弹出放弃确认', !!document.getElementById('askCloseBar'));
    document.getElementById('askNo').click();
    T('选"继续填写"后弹窗与内容都还在', maskOn() && val('p_name')==='草稿测试项目X' && !document.getElementById('askCloseBar'));

    /* G ✕ 关闭 → 放弃并关闭 */
    clickX();
    T('点 ✕ 也先确认', !!document.getElementById('askCloseBar'));
    document.getElementById('askYes').click();
    T('选"放弃并关闭"后弹窗关闭', !maskOn());
    T('放弃后草稿被清掉', !localStorage.getItem('fdewb:draft_project'));

    /* H 再打开：不该出现旧草稿 */
    hit('[data-act="newProject"]','再次打开新建项目');
    T('重新打开不再出现旧草稿', val('p_name')!=='草稿测试项目X', val('p_name'));

    /* I 正常保存：能建出来，并且草稿清空 */
    type('p_name','探针项目二');
    type('p_code','FDE-077');
    var ds=document.getElementById('p_dept'); if(ds&&ds.options.length>1) ds.value=ds.options[1].value;
    document.getElementById('pSave').click();
    T('保存成功并进入详情', document.getElementById('view').innerHTML.indexOf('探针项目二')>=0);
    T('保存后草稿清空', !localStorage.getItem('fdewb:draft_project'));

    /* J 非表单弹窗（确认框）点空白仍然关闭 = 取消 */
    hit('[data-act="delProject"]','删除项目按钮');
    T('删除确认框已打开', maskOn() && document.getElementById('modal').innerHTML.indexOf('删除项目')>=0);
    clickMask();
    T('确认框点空白=取消（不受表单保护影响）', !maskOn());

    /* K 跟进弹窗同样受保护 */
    q('.top [data-act="quickFollow"]').click();
    T('跟进弹窗打开', !!document.getElementById('f_title'));
    type('f_title','跟进草稿标题');
    clickMask();
    T('跟进弹窗点空白不关闭且内容还在', maskOn() && val('f_title')==='跟进草稿标题');
    clickX();
    T('跟进弹窗关闭前确认', !!document.getElementById('askCloseBar'));
    document.getElementById('askYes').click();
    T('跟进弹窗已关闭', !maskOn());

    out.push('ERRORS['+window.__errs.length+']: '+(window.__errs.join(' ;; ')||'none'));
    finish();
  }, 500);
}catch(e){
  out.push('THROW: '+e.message);
  out.push('ERRORS['+window.__errs.length+']: '+(window.__errs.join(' ;; ')||'none'));
  finish();
}
</script>`;

fs.writeFileSync(P.out('wb_modal.html'), html.replace('</body>', probe + '\n</body>'));
console.log('modal probe written');

