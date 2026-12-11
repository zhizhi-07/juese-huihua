# 严格Otterisk96：撤回不限色，局部护结构

## 当前约束与结论
用户明确不接受96色板以外的颜色。上一轮「柔和不限色」不符合要求，已从运行程序撤掉；其历史输出只保留审计，不能当成本次结果。

本次氛围模式最终RGB全部从原Otterisk96表中取值，不混合RGB，不生成过渡色，不抖动。220×220真实JPG网格还原结果用了73种色，原尺寸结果用了85种色；逐像素检查全部属于既定96色板，越界色为0。并不要求每张图恰好用满96种。

## 修复逻辑与范围
- `js/pixel-import.js` 的旧cozy ID改为严格96色「护结构」：先给每个源色准备4个色板候选，用源图相邻像素的OKLAB差异给标签一致性加约束，在96个离散色号中迭代选择。相近源像素减少不必要的异色跳变，强源边缘约束很弱。
- 精确色板色作为锁定锚点，不改变；明显单像素强调色不因为使用量少而删掉。alpha/透明像素/坐标/尺寸不改。不做全图按频率删色，不统一所有暗色，不模糊空间像素。
- 这是允许局部上下文影响选色的结构保护，不再承诺该模式逐色独立；「直接匹配」和绘画最近色推荐仍保持原来的独立96色映射。
- UI改为「Otterisk 96 氛围（严格限色·护结构）」「96色氛围（护结构）」，状态明确严格限色。直接匹配模式仍保留。`index.html` 只改导入脚本缓存版本。
- 测试：新增palette-strict、palette-strict-real、palette-strict-browser；palette-detail原有“上下文无关”断言只适用于直接匹配，结构模式由新测试覆盖。上一轮三个palette-smooth测试入口转发到严格测试，不继续保留与用户要求冲突的不限色断言；旧测试完整备份。
- 没有工程API写入，没有改用户原JPG、绘画推荐源码、当前素体或其他画稿，没有强制刷新用户前台。

## 真实原图与可量化验证
源：`C:/Users/Administrator/Desktop/unnamed (2).jpg`，1024×1024，SHA256前后相同。

使用同一原色输入比较旧独立严格匹配与新严格结构匹配。网格设置不变：4.65×4.65，偏移0.49/0.59，medoid取色、清理0，输出220×220。

统计横/纵相邻像素中“原色RGB距离在(0,4]、转换后距离≥16”的边界数，作为近似色被明显放大的局部指标，不是全图主观评分或细节数量：

| 输入与ROI | 旧严格 | 新严格 |
| --- | ---: | ---: |
| 同网格屋顶 x123,y10,w68,h38 | 105 | 11 |
| 原尺寸屋顶 x568,y39,w343,h200 | 3026 | 1384 |

已打开检查 `grid-shop-comparison.png`、`full-comparison.png`，对照原色/旧严格/新严格，局部杂斑减少。没有将这些数值解释成“所有杂斑已消失”或“无损转换”。严格色板仍会损失部分细微色阶，剩余跳变不为0。

### 功能与文件验证
- 新严格测试对上一轮不限色版本运行退出1，真实失败是出现色板外RGB，见rejected-mode-test.txt。
- `node test/palette-strict.cjs` 退出0：每个可见RGB都在96表内，JPG式近似色棋盘稳定为1色，96精确锚点/alpha保留，明显单像素强调色与透明像素保留，主动8色有效。
- `node test/palette-strict-real.cjs` 退出0：真实JPG原尺寸与相同网格取样，会员检查、杂斑指标改善、尺寸/alpha、源只读通过。
- `node test/palette-strict-browser.cjs` 退出0：隔离静态服务拒绝写入，无头Edge实际上传用户JPG；预览73色、所有RGB属于96表；原色路径逐字节不变，直接匹配仍只用96色，主动8色有效；真实放入图层逐像素等于预览，无页面异常或真实工程写入。
- palette-detail、palette-recommend、image-import、pixel-grid-snap、palette-detail-browser、palette-recommend-browser、旧palette-smooth入口及旧浏览器入口回归全部退出0。
- `node --check js/pixel-import.js` 退出0。副本构建、源码未变守卫安装、最终候选SHA一致；直接匹配实现与绘画推荐源码未变。
- 输出 `strict-grid.png` 与 `strict-full.png` 另做PNG重新解码检查，所有像素RGB仍属于96色板，详见export-membership.txt。

已有依赖通过NODE_PATH使用 `C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`，未安装依赖。浏览器TEMP/TMP/PALETTE_TEST_OUTPUT指向 `D:/CodexTemp/palette-strict-20261207`。

## 工件与日志
- `strict-grid.png`：真实原图网格还原后的严格96色成图，220×220；`strict-full.png`：原尺寸严格96色测试成图。均是额外文件，不覆盖原JPG或工程。
- `grid-shop-comparison.png`、`shop-comparison.png`、`full-comparison.png`：并列对照，标题底色不属于被检查的成图内容；色板会员检查针对上述两份独立成图。
- `actual-import-dialog.png`：真实隔离页面截图，已实际打开检查。
- `real-image-metrics.json`、`real-image-test.txt`、`candidate-test.txt`、`rejected-mode-test.txt`、各regression日志：真实命令输出。
- `manifest.json`、`original-sha256.txt`：本次原始/最终文件与只读输入SHA256；`before/`为原文件，`candidate/`为最终副本；各diff仅对本次备份。
- `service-readback.txt`：8765提供的实际JS与本地最终文件逐字节一致，HTTP200。

## 恢复（仅故障排查）
在工作区执行 `node output/palette-strict-20261207/restore.cjs`，先校验备份与当前文件SHA，之后有其他改动会拒绝覆盖；已在D盘额外副本验证，正式文件保持严格版。

**注意：本次操作前的备份包含被用户否决的不限色模式，恢复会回到那个状态。正常使用请保留当前严格版本，不要执行恢复。** 新增测试及审计输出保留供检查。

## 使用
先保存草稿，再自行刷新。从原JPG重新导入，选择「96色氛围（护结构）」，颜色数「不额外减色」。旧已转换素材不会自动变好，不把后台程序修改说成用户草稿已更新。
