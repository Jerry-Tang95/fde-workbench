const P = require('./_paths.js');
﻿const fs=require('fs');
const f=process.argv[2]||P.out('dom_audit.html');
const h=fs.readFileSync(f,'utf8');
const m=h.match(/<div id="PROBE_RESULT">([\s\S]*?)<\/div>/);
if(!m){ console.log('NO PROBE RESULT in '+f+' | title: '+(h.match(/<title>([\s\S]*?)<\/title>/)||[])[1]); process.exit(1); }
console.log(m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"'));
