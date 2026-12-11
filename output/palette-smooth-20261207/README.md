# 修复氛围转换中的杂斑与色阶断裂

## 本次实际修改
- `js/pixel-import.js`：原 `otterisk-96-cozy` 改为连续柔和氛围，不再将每个像素硬替换为最近的单个96色色号。按OKLAB色差对色板颜色连续插值，保留65%源RGB与35%色板影响；相近原色不会再跨过硬分界突然跳成明显不同的颜色。
- 保留原有96个色板精确色号、alpha、尺寸与像素位置；没有全局聚类、稀有色删除、固定暗色、空间模糊或调整网格算法。显式选择8/16等颜色数时，才额外减色。
- **柔和氛围不保证输出只用96色。** 下拉框、按钮与状态明确标注「柔和保层次·不限96色」，避免把平滑过渡伪装成严格限色。
- `otterisk-96` 仍是原来的严格96色匹配，界面明确标注「严格限色」。严格模式仍有量化边界，不声称它能同时保留任意细微色阶。
- 绘画颜色推荐仍用严格96色映射，未改推荐源码。原色导入路径不变。
- `index.html` 仅更新导入脚本缓存版本为 `palette-smooth-20261207-1`。
- 用户原JPG只读，没有工程API写入，没有强制刷新前台或覆盖草稿。

## 用用户真实原图验证
输入：`C:/Users/Administrator/Desktop/unnamed (2).jpg`，1024×1024。原文件SHA256保存在manifest及original-sha256中，处理后复核未变。

### 固定见证样本
原色 `[141,104,96]` 和 `[138,103,97]` 的RGB距离仅3.32。
- 修改前输出 `[156,117,106]` / `[120,90,85]`，差49.66；旧版测试退出1。
- 修复后输出 `[142,106,97]` / `[137,103,97]`，差5.83；测试退出0。

### 真实屋顶近似色边界
指标：检查横/纵相邻像素，原图RGB欧氏距离在(0,4]之间、转换后却≥16，计为一次「近似色被放大的突变边」。这不是全图主观质量评分，不把这些计数等同于素材细节数量。

| 同一输入 | 旧模式 | 修复模式 |
| --- | ---: | ---: |
| 原分辨率屋顶ROI（x568,y39,w343,h200） | 3026 | 0 |
| 同一网格取色后的屋顶ROI（x123,y10,w68,h38） | 105 | 0 |

全图网格由原算法检测：4.65×4.65，偏移0.49/0.59，输出220×220；取色medoid，噪点清理0。先固定原色取样，再分别执行旧版和新版色彩转换，因此没有用改网格、缩图或模糊来替代修复。

已实际打开检查 `shop-comparison.png`、`grid-shop-comparison.png`、`full-comparison.png`：原色/旧版/修复版并列，店面木色、墙面和砖路的杂斑明显减少，保持原图层次。`smooth-full.png` 是原尺寸柔和转换结果；`smooth-grid.png` 是220×220网格还原后的柔和转换结果，均为额外交付，不覆盖原图或工程。

## 真实命令与结果
| 命令 | 退出状态 | 记录 |
| --- | --- | --- |
| `node test/palette-smooth.cjs output/palette-smooth-20261207/before/pixel-import.js` | 1（预期复现失败） | baseline-test.txt |
| `node output/palette-smooth-20261207/build.cjs` | 0 | 在副本构建，不改运行源码 |
| `node test/palette-smooth.cjs output/palette-smooth-20261207/candidate/pixel-import.js` | 0 | candidate-test.txt，精确96锚点、透明度、邻色连续性 |
| `node test/palette-smooth-real.cjs` | 0 | real-image-test.txt、real-image-metrics.json，用户原图与同网格输入 |
| `node output/palette-smooth-20261207/build.cjs --install` | 0 | 检查当前源码仍等于原备份后复制候选安装 |
| `node --check js/pixel-import.js` | 0 | 语法通过 |
| `node test/palette-smooth-browser.cjs` | 0 | browser-test.txt，真实上传用户JPG、实际导入图层与预览逐字节相同 |
| `node test/palette-smooth.cjs` | 0 | palette-smooth-regression.txt |
| `node test/palette-detail.cjs` | 0 | palette-detail-regression.txt |
| `node test/palette-recommend.cjs` | 0 | palette-recommend-regression.txt |
| `node test/image-import.cjs` | 0 | image-import-regression.txt |
| `node test/pixel-grid-snap.cjs` | 0 | pixel-grid-snap-regression.txt |
| `node test/palette-detail-browser.cjs` | 0 | palette-detail-browser-regression.txt |
| `node test/palette-recommend-browser.cjs` | 0 | palette-recommend-browser-regression.txt |
| `node output/palette-smooth-20261207/restore.cjs D:/CodexTemp/palette-smooth-20261207/restore-verification` | 0 | 额外副本恢复，不恢复正式修改版；restore-verification.txt |

浏览器验证使用只读静态隔离服务（非GET一律405，API不连接真实后端）＋无头Edge。测试确认原色逐字节不变、柔和模式不限96色（该图14260种RGB）、严格模式仍均为96色板成员、主动8色仍有效、实际放入图层与预览一致、无页面异常。`actual-import-dialog.png` 是真实隔离页面截图，已打开检查。

已有依赖：`NODE_PATH=C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`。TEMP/TMP/PALETTE_TEST_OUTPUT均指向 `D:/CodexTemp/palette-smooth-20261207`，未安装依赖或清理用户文件。日志及最终图片已复制回本目录。

## 备份、差异与恢复
- `before/`：本次原运行文件；`candidate/`：最终验证候选。
- `manifest.json` 与 `original-sha256.txt`：修改前后及只读输入SHA256。
- `pixel-import.diff`、`index.diff`：只针对本次原备份，不混入用户此前改动。
- `service-readback.txt`：本地8765服务实际脚本HTTP200，响应字节与本地最终脚本一致。
- 恢复运行文件：在工作区执行 `node output/palette-smooth-20261207/restore.cjs`。脚本先核对备份、当前修改版SHA256，之后有人改动会拒绝覆盖；已在额外副本验证。新增测试和输出保留供检查。

## 使用与边界
先保存草稿，再自行刷新页面；重新从原JPG导入，选择「柔和氛围（保层次）」，颜色数「不额外减色」。已被旧转换损坏的素材不会自动恢复，需要从原图重新导入。

本次修复的是氛围模式放大微小色差的问题，不承诺所有图都能无损转换。严格96色与保留任意连续色阶不能同时保证，因此两模式明确分开，不偷偷放宽严格模式。
