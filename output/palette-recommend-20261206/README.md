# 绘画颜色：最近色板色推荐

## 功能与位置
在右侧「颜色」面板，明暗/鲜艳/色相滑条下面显示「Otterisk 96 · 最接近的色板色」及色块、HEX。

- 原生颜色选择器、HEX输入、三条微调滑条、当前画面色板、吸管选色都会更新推荐。
- 只推荐，不自动修改当前画笔。点推荐按钮才使用色板色，保留画笔alpha，不改已画像素。
- 原色已是色板色时显示「已在色板中」，无需重复应用。
- 推荐复用当前逐色适配算法（OKLAB视觉色差及中性色保护），没有另造色板，没有聚类/精简操作。

## 修改范围
- 新增 `js/palette-recommend.js`、`css/palette-recommend.css`。
- `index.html` 只增加组件的脚本、样式加载入口和版本。
- 新增 `test/palette-recommend.cjs`、`test/palette-recommend-browser.cjs`。
- `js/pixel-import.js`、`js/layer-color-adjust.js`、`js/tools.js` 的原始SHA已记录，未修改这些已有逻辑。
- 没有工程API写入，没有刷新用户前台或覆盖草稿。旧任务交接只追加本任务记录。

## 验证记录
1. 修改前运行浏览器回归：退出1，真实原因是推荐组件数量为0，复现缺项（baseline-browser.txt）。
2. `node --check js/palette-recommend.js`：退出0。
3. `node test/palette-recommend.cjs`：退出0。96个合法色号推荐自身、512个任意RGB均推荐色板成员、源对象与alpha不变、绿色仍推荐绿色、非法RGB被拒绝。
4. `node test/palette-recommend-browser.cjs`：退出0。隔离静态服务拒绝全部写入；无头Edge真实输入选色/HEX/三滑条、点击画面色板、真实吸管工具取色，均同步推荐。先确认画笔没有自动变色，再点击应用；验证RGB属于色板、alpha128保留、旧像素逐字节不变；用真实铅笔工具处理器落笔，新像素等于推荐RGBA，并撤销回原始像素。1440px与1000px布局已截图并实际打开检查，无页面异常。
5. `node test/layer-hue-adjust.cjs`、`node test/palette-detail.cjs`：均退出0，原调色与上次色板细节保护回归通过。
6. `node output/palette-recommend-20261206/restore.cjs D:/CodexTemp/palette-recommend-20261206/restore-verification`：在额外副本恢复index并核对原SHA；最终修改版保留。
7. Node原生HTTP读取本地8765服务的推荐JS、CSS均返回200，内容与本地文件一致；无需重启服务。现有旧页面须用户先保存草稿，再自行刷新加载。

Node依赖环境：`NODE_PATH=C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`。浏览器的TEMP/TMP/PALETTE_TEST_OUTPUT使用 `D:/CodexTemp/palette-recommend-20261206`，未安装新依赖。系统此前报告C盘可用空间0，本次没有清理用户文件。

## 工件与恢复
- `before/index.html` 原始备份；`original-sha256.txt`、`manifest.json` 保存原始及最终SHA256。
- `index.diff` 是仅对本次备份的差异；`candidate/` 保存最终运行文件副本。
- `baseline-browser.txt`、`unit-test.txt`、`browser-test.txt`、`layer-hue-adjust.txt`、`palette-detail.txt`、`restore-verification.txt` 为真实日志。
- `green-recommendation.png`、`compact-recommendation.png` 为实际隔离浏览器截图，不是用户工程。
- 恢复：在工作区执行 `node output/palette-recommend-20261206/restore.cjs`。只在当前index与本次最终SHA一致时恢复原index；之后有人改过则拒绝覆盖。新组件源码和测试保留但不再由页面加载。该恢复已在额外副本验证。

未在用户当前未保存页面热注入或强刷，因此该旧页面尚不会自动显示新功能。功能固定推荐当前约定的Otterisk96，不是自动替换画面颜色。

归档备注：第一次候选逐字节比较因生成器使用LF、原文件使用CRLF而停止，未覆盖源码；修正生成器保留CRLF后比较、备份恢复和最终SHA校验通过。`service-readback.txt`保存8765实际响应与本地两组件逐字节相等的HTTP200/SHA证据。
