const P = require('./_paths.js');
// 生成"带数据的"工作台副本 + 浏览器探针，用于 headless 集成测试
const fs = require('fs'), vm = require('vm');
const APP = P.APP;
const html = fs.readFileSync(APP, 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// --- 用最小桩跑起来，生成数据 ---
function el(id){ const e={id:id,_html:'',textContent:'',value:'',checked:false,className:'',style:{},dataset:{},scrollTop:0,
  classList:{add(){},remove(){},toggle(){},contains(){return false}},querySelectorAll(){return[]},querySelector(){return null},
  appendChild(){},remove(){},focus(){},click(){}};
  Object.defineProperty(e,'innerHTML',{get(){return this._html},set(v){this._html=String(v)}}); return e; }
const els={};
const store={};
const sb={ document:{getElementById(id){return els[id]||(els[id]=el(id))},createElement(t){return el(t)},querySelectorAll(){return[]},addEventListener(){},body:{appendChild(){}}},
  localStorage:{get length(){return Object.keys(store).length},key(i){return Object.keys(store)[i]},getItem(k){return k in store?store[k]:null},
    setItem(k,v){store[k]=String(v)},removeItem(k){delete store[k]}},
  window:{print(){},addEventListener(){},innerWidth:1440}, console:console, setTimeout:setTimeout, clearTimeout:clearTimeout,
  location:{reload(){}}, module:{exports:{}}, Blob:function(){}, URL:{createObjectURL(){return''},revokeObjectURL(){}},
  navigator:{onLine:true}, Date:Date, Math:Math, JSON:JSON, isNaN:isNaN, Number:Number, String:String, Object:Object, Array:Array,
  TextEncoder:TextEncoder, Uint8Array:Uint8Array, Uint32Array:Uint32Array, DataView:DataView, Buffer:Buffer };
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(code, sb, {filename:'app.js'});
const api = sb.module.exports;
api.bootData();
api.Settings.patch({owner:'李四', role:'FDE'});
const D = n => { const m = api.DB.all('depts').filter(d => d.name.indexOf(n) >= 0)[0]; return m ? m.id : ''; };
const today = api.today();
const day = n => api.addDays(today, n);
const me = '李四';
const A = api.DB.put('projects', {code:'FDE-001', name:'客服咨询高频问题助手', deptId:D('客服'), contact:'王咨询', priority:'P0',
  stage:'S3', status:'进行中', planStart:day(-8), planEnd:day(12), goal:'把常见咨询的回复准备时间从 8 分钟降到 3 分钟',
  metric:'准备时间 ≤3 分钟；一次通过率 ≥80%', note:'先覆盖术前准备、术后注意事项、价格政策三类高频问题。'});
const B = api.DB.put('projects', {code:'FDE-002', name:'术后护理随访提醒', deptId:D('护理'), contact:'李护士长', priority:'P1',
  stage:'S2', status:'进行中', planStart:day(-6), planEnd:day(20), goal:'术后 7 天随访不漏人', metric:'随访完成率 ≥95%'});
const C = api.DB.put('projects', {code:'FDE-003', name:'科室周报自动汇总', deptId:D('运营'), contact:'王运营', priority:'P2',
  stage:'S1', status:'未启动', planStart:today, planEnd:day(30), goal:'每周一自动生成各科室运营周报', metric:'汇总时间从 2 小时降到 20 分钟'});
[
  [A.id,'调研',day(-8),'王咨询','与客服咨询部访谈：咨询每天都卡在哪','每天约 80 条咨询，重复问题集中在术前准备、术后注意事项和价格政策。','「同样的问题一天要回答几十遍。」','整理 30 条高频问题清单',day(-6)],
  [A.id,'交付',day(-5),'李四','高频问题清单 v1 整理完成','共 32 条，按术前/术后/价格/流程分类。','','确认清单是否完整',day(-3)],
  [A.id,'问题',day(-3),'王咨询','价格政策经常变，知识库容易过期','活动价格每月调整，直接写进提示词容易答错。','','确认价格政策以哪个系统为准',day(2)],
  [A.id,'进展',day(-2),'李四','提示词 v0.2 完成，进入小范围试用','先覆盖术前准备和术后注意事项两类。','','收集 3 天试用反馈',day(3)],
  [B.id,'调研',day(-6),'李护士长','与护理部确认随访节点','术后 1 天、3 天、7 天各一次。','「忙起来就忘了，尤其是周五手术的客人。」','画出随访节点和责任人',day(-4)],
  [B.id,'决策',day(-4),'李护士长','先做提醒清单，不自动发消息','患者沟通仍由护士完成，AI 只生成每日清单。','','等信息科确认数据导出方式',day(2)],
  [C.id,'需求',day(-2),'王运营','运营部提出周报汇总需求','各科室数据分散在 Excel 和系统里。','','先看一版现有周报模板',day(5)]
].forEach(f => api.DB.put('followups', {projectId:f[0],type:f[1],date:f[2],by:f[3],title:f[4],content:f[5],quote:f[6],
  next:f[7],nextOwner:f[3],nextDue:f[8],nextSt:'open'}));

// --- 把 store 转成浏览器可执行的 seed 脚本 ---
let seed = 'try{\n';
seed += 'var _ks=[];for(var _i=0;_i<localStorage.length;_i++){var _k=localStorage.key(_i);if(_k&&_k.indexOf("fdewb")===0)_ks.push(_k);}_ks.forEach(function(k){localStorage.removeItem(k);});\n';
Object.keys(store).forEach(k => {
  if (k.indexOf('fdewb:snap_') === 0) return;
  seed += 'localStorage.setItem(' + JSON.stringify(k) + ',' + JSON.stringify(store[k]) + ');\n';
});
seed += '}catch(e){document.title="SEEDFAIL:"+e.message}\n';

const probe = `
<script>
window.onerror=function(m,s,l){document.title='JSERROR: '+m+' @'+l;return false;};
</script>
<script>${seed}</script>`;

const probeEnd = `
<script>
window.__errs=[];
window.onerror=function(m,s,l){ window.__errs.push(m+' @line'+l); return false; };
var out=[];
function nav(id){
  var el=document.querySelector('[data-go="'+id+'"]');
  if(!el){ out.push(id+':NAV_MISSING'); return ''; }
  document.getElementById('view').innerHTML='';
  el.click();
  return document.getElementById('view').innerHTML;
}
try{
  var ids=['dash','projects','follow','todo','reports','settings','data','help'];
  var content={dash:'项目进展',projects:'对接人',follow:'条记录',todo:'未完成下一步',reports:'工作汇报',
    settings:'FDE 五步工作流',data:'导出全量备份',help:'患者隐私'};
  ids.forEach(function(id){
    var v=nav(id);
    out.push(id+':'+(v.length>300 && v.indexOf(content[id])>=0 ?'ok':'FAIL('+v.length+')'));
  });
  nav('projects');
  out.push('cards:'+document.querySelectorAll('[data-act="goProj"]').length);
  var row=document.querySelector('#view table.t tbody tr');
  if(row){ row.click();
    var pv=document.getElementById('view').innerHTML;
    out.push('projDetail:'+((pv.indexOf('项目信息')>=0&&pv.indexOf('跟进记录')>=0&&pv.indexOf('下一步')>=0)?'ok':'FAIL('+pv.length+')'));
    out.push('detailHasName:'+(pv.indexOf('客服咨询高频问题助手')>=0||pv.indexOf('术后护理随访提醒')>=0?'ok':'FAIL'));
    out.push('detailHasStage:'+(pv.indexOf('S3 搭建测试')>=0||pv.indexOf('S2 确认方案')>=0?'ok':'FAIL'));
  } else out.push('projDetail:NO_ROW');
  nav('projects');
  var np=document.querySelector('[data-act="newProject"]');
  if(np){ np.click();
    out.push('projModal:'+((document.getElementById('modal').innerHTML.indexOf('p_name')>=0)?'ok':'FAIL'));
    document.getElementById('modal').innerHTML='';document.getElementById('mask').classList.remove('on');
  } else out.push('projModal:NO_BUTTON');
  var qf=document.querySelector('.top [data-act="quickFollow"]');
  if(qf){ qf.click();
    var mo=document.getElementById('modal').innerHTML;
    out.push('followModal:'+((mo.indexOf('f_proj')>=0&&mo.indexOf('f_next')>=0)?'ok':'FAIL('+mo.length+')'));
    document.getElementById('modal').innerHTML='';document.getElementById('mask').classList.remove('on');
  } else out.push('followModal:NO_BUTTON');
  var gp=document.querySelector('[data-act="goProj"]');
  out.push('goProjButtons:'+(gp?'yes':'no'));
  nav('projects');
  var row2=document.querySelector('#view table.t tbody tr');
  if(row2) row2.click();
  var adv=document.querySelector('[data-act="advanceStage"]');
  if(adv){ adv.click();
    var mv2=document.getElementById('modal').innerHTML;
    out.push('advanceConfirm:'+((mv2.indexOf('推进到')>=0)?'ok':'FAIL'));
    var ok2=document.getElementById('cfmOk');
    if(ok2){ ok2.click();
      var after=document.getElementById('view').innerHTML;
      out.push('afterAdvance:'+((after.indexOf('推进到')>=0||after.indexOf('pill s')>=0)?'ok':'FAIL'));
    } else out.push('afterAdvance:NO_CONFIRM_BTN');
  } else out.push('advanceConfirm:NO_BUTTON');
}catch(e){out.push('THROW:'+e.message);}
out.push('ERRORS['+window.__errs.length+']:'+(window.__errs.join(' ;; ')||'none'));
document.title='PROBE '+out.join(' | ');
</script>`;

let outHtml = html.replace('<body>', '<body>\n' + probe).replace('</body>', probeEnd + '\n</body>');
fs.writeFileSync(P.out('wb_seeded.html'), outHtml);
fs.writeFileSync(P.out('wb_seedonly.html'), html.replace('<body>', '<body>\n' + probe));
console.log('seeded html written, bytes', outHtml.length, 'store keys', Object.keys(store).length);
