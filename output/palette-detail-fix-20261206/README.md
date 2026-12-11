# Otterisk 96 色板细节保护修复

## 已修改
- `js/pixel-import.js`：每个源色独立匹配色板；移除预聚类、强制统一暗色、抬亮与默认稀有色精简。色板内原有96色逐像素不变。旧 `otterisk-96-cozy` ID 兼容新逻辑。
- 只有主动选择8/12/16/24/32/64色时才额外减色；原色、alpha、尺寸、位置逻辑未更改。网格的独立“噪点清理”设置仍按用户选择执行，本次截图设置“关闭”不变。
- 界面改名为“逐色适配”“不额外减色”；`index.html` 更新脚本版本。
- 新测试：`test/palette-detail.cjs`、`test/palette-detail-browser.cjs`。
- 没有写入任何工程，没有刷新用户前台、覆盖草稿或修改旧任务内容（交接本只追加本任务记录）。

## 真实验证
| 命令/输入 | 退出状态 | 结果 |
| --- | --- | --- |
| `node test/palette-detail.cjs output/palette-detail-fix-20261206/before/pixel-import.js --observe` | 0 | 旧治愈模式把包含96个合法色号的固定测试图变为14色；旧标准/治愈模式分别有71/42个样本受背景频率影响。 |
| `node test/palette-detail.cjs output/palette-detail-fix-20261206/before/pixel-import.js` | 1（预期失败） | 原版未满足背景无关及96色原样保留断言，见 baseline-regression.txt。 |
| `node output/palette-detail-fix-20261206/build.cjs` | 0 | 在副本构建，核对当前源码仍与备份一致后写入；现有其他改动保留。 |
| `node --check js/pixel-import.js` | 0 | 语法通过。 |
| `node test/palette-detail.cjs` | 0 | 两模式全部96色保留，暗色/单像素强调色/透明度保留，200个样本映射不随背景改变，显式8色有效。 |
| `node test/image-import.cjs` | 0 | 原色、透明、缩放、放置、移动、撤销、保存PNG及色板回归通过。 |
| `node test/pixel-grid-snap.cjs` | 0 | 网格检测与采样回归通过。 |
| `node test/palette-detail-browser.cjs` 第一次 | 1 | 测试未展开“更多选项”，按钮不可见；已修正测试操作，并非程序拒绝或色板失败。 |
| `node test/palette-detail-browser.cjs` 修正后 | 0 | 隔离静态服务＋无头Edge：真实上传96色PNG，点击适配；网格、普通缩放、标准/旧模式、原色、主动8色及实际放入图层均通过，无页面异常。静态服务拒绝写入，不访问真实工程API。 |
| `node output/palette-detail-fix-20261206/restore.cjs D:/CodexTemp/palette-detail-fix-20261206/restore-verification` | 0 | 在额外副本恢复两文件，SHA256等于原始备份；最终修改版仍保留。 |

Node测试依赖使用已有目录：`C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`（通过 NODE_PATH）。浏览器验证的 TEMP/TMP 和 PALETTE_TEST_OUTPUT 指向 `D:/CodexTemp/palette-detail-fix-20261206`。

初次查找依赖失败后尝试 `npm install --prefix output/palette-detail-fix-20261206/runtime --no-audit --no-fund playwright @napi-rs/canvas`，退出1，真实原因是 ENOSPC；后续找到已有依赖并完成测试，未继续安装。系统报告C盘可用空间为0；本次失败安装的局部文件仍在runtime，未清理用户其他文件。两次删除该临时目录的请求被执行环境策略阻止，未绕过。

本地服务实际脚本回读：PowerShell Invoke-WebRequest先返回502；改用Node原生HTTP读取同一地址得到200且包含新逻辑。服务已能提供新脚本，无需重启；现有已打开的页面仍需用户先保存草稿、再自行刷新后才加载新代码。

## 证据与恢复
- `before/`：本次修改前完整文件；`original-sha256.txt`、`manifest.json`：修改前后SHA256。
- `pixel-import.diff`、`index.diff`：仅对比本次备份，不混入此前用户修改。
- `baseline.json`、`baseline-regression.txt`、`fixed-regression.txt`：固定样本原版/新版日志。
- `browser-test.txt`、`browser-first-attempt.txt`、`image-import.txt`、`pixel-grid.txt`、`restore-verification.txt`：实际测试输出。
- `fixed-dialog.png`：隔离浏览器实际截图，已打开检查；不是用户原图的修复效果图。
- 恢复运行时两文件：在工作区执行 `node output/palette-detail-fix-20261206/restore.cjs`。脚本先校验备份与当前修改版SHA256；若之后文件又改动，会拒绝覆盖。恢复脚本已在D盘额外副本验证，不会擅自删除新增测试和记录。

## 边界
严格限制为96色时，不同原色仍可能匹配到同一个色号，不能保证任意原图细节完全不损失；本次去除的是色板匹配之外的额外合并。未获得用户截图中的原始房间图片，因此没有声称该图已逐处视觉验收。没有自动复原已丢失细节的旧素材，需要从原图重新导入。
