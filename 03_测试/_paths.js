/* 交接包统一路径解析：所有测试脚本都从这里取路径，换电脑不用改代码。
   默认认为 03_测试 的上一级就是包根目录；也可以用环境变量 FDE_ROOT 覆盖。 */
const path = require('path');
const fs = require('fs');
const ROOT = process.env.FDE_ROOT || path.resolve(__dirname, '..');
const OUT  = path.join(__dirname, '_out');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
module.exports = {
  ROOT: ROOT,
  APP:  path.join(ROOT, '01_产品', 'FDE工作台.html'),
  OUT:  OUT,
  out:  function (name) { return path.join(OUT, name); }
};
