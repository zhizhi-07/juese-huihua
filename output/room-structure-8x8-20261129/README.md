# 房屋结构完整交付 · 8×8

## 已绘制
- `Structure_8x8.png`：80×96，10列×12行。粗横梁、竖柱、外角/内转角、T接头、十字接头、明暗柱、柱脚、双层横梁、左右分别绘制的错层端头，以及踢脚线。
- `Structure_template_redrawn.png`：80×96，按照原 Structure.png 部件位置与外形重新处理的透明框架对照稿；同样改为阶梯暗缝收口。
- `Skirting_8x8.png`：32×32，4列×4行。16种横竖、转角、交叉与收尾的细踢脚线，主图集左下区域也包含同一套。
- 所有文件均为原生像素，不要用放大预览作为游戏贴图。透明处没有墙纸和不透明底色；没有将其他家具、地板重画进结构贴图。

## Godot 使用
把 `Structure_8x8.png` 与 `Structure_8x8.tres` 放在同一文件夹，将 `.tres` 指定给 TileMapLayer 的 Tile Set。
- Tile Size = 8×8；Texture Region Size = 8×8。
- Margins = 0，Separation = 0，纹理过滤 Nearest。
- 主体转角/接头按2×2格选择；延长时用同一组的横向直段（连接编号10）或竖向直段（编号5）。踢脚线的转角是单格。
- `atlas-map.json` 和 `tile-index.csv` 列出各组左上角的图集格坐标；编号按上1、右2、下4、左8相加。
- 上部8×8格区域为主体连接件；左下4×4格为踢脚线。最右两列底部为参考图的左右非镜像端头。
- 资源已经创建116个非空8px瓦片。未设置碰撞、导航、自动地形规则；这是手工拼装用的贴图与 TileSet。
- `project.godot` 和 `RoomStructureDemo.tscn` 是独立演示工程，不要覆盖你原工程的 project.godot。可单独打开该演示工程查看两层 TileMapLayer。

## 保存与验证
目标：`scene-284b6a89-1371-49ab-a14c-b264a80c0e7c`。
追加三个可编辑素材；原墙面、图层、画布、选择位置等不变。没有刷新用户前台或修改编辑器程序。
验证记录：
- `seam-verification.txt`：主体与踢脚线共256组连接边缘；另核对左右端头与参考检查稿像素一致，透明度只有0/255。
- `browser-verification.json`：隔离浏览器实际导入，三份图层合成与对应PNG逐像素相同，素材可选择，测试没有PUT。
- `godot-build.log`、`godot-smoke.log`：Godot 4.7.2 导入、创建并重载8px TileSet、打包并运行示例。未做GPU截图验收。
- `save-verification.json`：真实API保存与回读、原始/保存后SHA256和ETag。

## 备份与恢复
`before.json` 为本次原始API响应，`before-meta.json` 保存原SHA256和ETag，`readback.json` 为本次保存后回读，`diff.json` 列出追加项。
恢复只可在当前API版本仍与 `save-verification.json` 的 afterETag 一致时进行：使用该 afterETag 作为 If-Match，按工程读写约定 PUT `before.json`，再 GET 比对。若版本变化，先合并后续改动画稿，不能盲目覆盖。
`restored-test-copy.json` 是额外副本上的恢复验证结果，与原始工程数据一致；最终成品没有回滚。
前台如有未保存画稿，先保留画稿，不要直接刷新。
