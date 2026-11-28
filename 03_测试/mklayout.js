const P = require('./_paths.js');
// 布局探针：桌面 / 窄屏两种宽度下测真实几何，验证侧栏与自适应
const fs = require('fs');
const html = fs.readFileSync(P.out('wb_seedonly.html'), 'utf8');

const probe = `
<script>window.__errs=[];window.onerror=function(m,s,l){window.__errs.push(m+' @'+l);return false;};</script>
<script>
var out=[];
function T(n,c,x){ out.push((c?'ok   ':'FAIL ')+n+(x!==undefined?' → '+x:'')); }
function box(el){ return el.getBoundingClientRect(); }
function cs(el,p){ return getComputedStyle(el)[p]; }
function tracks(el){ return (cs(el,'gridTemplateColumns')||'').split(' ').filter(Boolean).length; }
function finish(){ var d=document.createElement('div'); d.id='PROBE_RESULT'; d.textContent=out.join('\\n'); document.body.appendChild(d); }

setTimeout(function(){
  function done(){
    T('页面无横向溢出（真正自适应）', document.documentElement.scrollWidth<=window.innerWidth+1,
      document.documentElement.scrollWidth+' vs '+window.innerWidth);
    out.push('ERRORS['+window.__errs.length+']: '+(window.__errs.join(' ;; ')||'none'));
    finish();
  }
  try{
    var side=document.getElementById('side'), view=document.getElementById('view');
    var bd=document.getElementById('backdrop'), mb=document.getElementById('menuBtn');
    out.push('视口='+window.innerWidth+'x'+window.innerHeight);
    out.push('side left='+Math.round(box(side).left)+' right='+Math.round(box(side).right)+' w='+Math.round(box(side).width)+' position='+cs(side,'position'));
    out.push('view left='+Math.round(box(view).left)+' w='+Math.round(box(view).width));
    var g4=document.querySelector('.g4');
    out.push('g4 列数='+(g4?tracks(g4):'无')+'  页面滚动宽='+document.documentElement.scrollWidth);

    if(window.innerWidth>900){
      T('桌面：侧栏在屏内且宽度正常', Math.round(box(side).left)>=0 && Math.round(box(side).width)>=150);
      T('桌面：侧栏不是 fixed（不会盖住正文）', cs(side,'position')!=='fixed', cs(side,'position'));
      T('桌面：正文从侧栏右侧开始，不被遮挡', Math.round(box(view).left)>=Math.round(box(side).right)-1,
        'view.left='+Math.round(box(view).left)+' side.right='+Math.round(box(side).right));
      T('桌面：KPI 是两列以上（自适应没被压成一列）', !!g4 && tracks(g4)>=2, g4?tracks(g4):'无');
      out.push('调试 app.class(前)='+document.getElementById('app').className+' onclick='+(typeof mb.onclick));
      side.style.transition='none';                 /* headless 虚拟时间不推进 CSS 过渡，这里关掉过渡直接量终态 */
      mb.click();
      out.push('调试 app.class(后)='+document.getElementById('app').className+' computed marginLeft='+cs(side,'marginLeft'));
      setTimeout(function(){                                  /* 等 180ms 过渡走完再量 */
        out.push('调试 过渡后 marginLeft='+cs(side,'marginLeft')+' side.right='+Math.round(box(side).right));
        T('桌面：点 ☰ 收起侧栏', Math.round(box(side).right)<=0, 'side.right='+Math.round(box(side).right));
        T('桌面：收起后正文占满', Math.round(box(view).left)<=2, 'view.left='+Math.round(box(view).left));
        mb.click();
        setTimeout(function(){
          T('桌面：再点 ☰ 恢复', Math.round(box(side).left)>=0 && Math.round(box(view).left)>=Math.round(box(side).right)-1);
          done();
        }, 320);
      }, 320);
    } else {
      T('窄屏：默认不显示侧栏（不挤正文）', Math.round(box(side).right)<=0, 'side.right='+Math.round(box(side).right));
      T('窄屏：正文从最左开始', Math.round(box(view).left)<=2, 'view.left='+Math.round(box(view).left));
      T('窄屏：内容单列自适应', !g4 || tracks(g4)===1, g4?tracks(g4):'无');
      T('窄屏：遮罩默认隐藏', cs(bd,'display')==='none', cs(bd,'display'));
      mb.click();
      T('窄屏：点 ☰ 打开抽屉', Math.round(box(side).left)>=0 && cs(bd,'display')!=='none', 'side.left='+Math.round(box(side).left));
      bd.click();
      T('窄屏：点遮罩关闭抽屉', Math.round(box(side).right)<=0 && cs(bd,'display')==='none');
      mb.click();
      document.querySelector('[data-go="projects"]').click();
      T('窄屏：选中菜单后自动关抽屉', Math.round(box(side).right)<=0 && cs(bd,'display')==='none');
      T('窄屏：切换后正文仍在最左', Math.round(box(view).left)<=2);
      done();
    }
  }catch(e){ out.push('THROW: '+e.message); done(); }
},400);
</script>`;

fs.writeFileSync(P.out('wb_layout.html'), html.replace('</body>', probe + '\n</body>'));
console.log('layout probe written');
