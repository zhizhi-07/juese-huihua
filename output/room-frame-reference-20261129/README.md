# 原图房间框架＋工程现有墙面

## 结果
- 原生180×180，框架位置对应用户640×640参考图；展示预览为整数倍放大，不是游戏贴图。
- 实际用219个独立8×8物件拼接：147个木结构块、72个墙面块；共61张去重瓦片。没有用整张成图冒充逐格拼装。
- 现有墙纸从原工程「墙纸 · 奶油竖纹」层的32×28有效区域取原像素重复，不拉伸，不改原素材。
- 墙底踢脚线修正为7px同高截面（亮面4px、暗面2px、下沿1px）。转角上返竖段额外高出横段顶面3px，横段不再比转角矮；5px上方细压条与7px墙底踢脚线分开使用。
- 旧通用图集中只有3张瓦片与本次实际像素落点完全相同，其余58张是本次补齐的相位、端头或墙面裁片。不是未经修改只用旧套件就拼成。
- 原图家具挡住的墙底线不能直接观察：这些区段按用户指出的同高截面连续补齐。`frame-layout.json` 中 inferred 字段列出这些区段；不将隐藏像素说成已经从原图验证。

## 文件
- `ReferenceRoomWithWall.png`：框架与当前墙面合成，透明地面区域。
- `ReferenceRoomFrame.png`、`ReferenceWallOnly.png`：独立木框与墙面层。
- `ReferenceFrame_Tiles.png`：80×96，按8×8切片，无边距、无间隔，61个有效图块。
- `ReferenceRoom_8x8.tres`、`ReferenceRoom.tscn`：Godot TileSet和真实两层TileMapLayer拼装；把PNG和资源放在同一目录。
- `Skirting_Corrected.png`：修正后的64×64踢脚线图集，切片仍为8×8，接头按2×2格组合；`Skirting_7px_8x8.tres` 为配套TileSet。
- `Structure_Corrected.png`：已同步修正踢脚线区域的80×96通用结构图。
- `project.godot` 是独立演示工程配置，不要覆盖已有游戏工程的 project.godot。

## 验证与范围
除单独列出的上返修正外，可见框架指定区域4130像素与参考原生坐标一致；家具遮挡的踢脚线采用上述延伸规则。
隔离拼装器实际渲染219个物件、导出PNG，与合成目标逐像素一致。Godot实际创建两层TileMapLayer，按其单元引用重建，所有可见像素一致；踢脚线7px高度、上返竖段以及128组连接边缘检查通过。未做GPU截图验收。
未加入家具、地板、碰撞或自动地形设置；没有刷新用户前台。

## 工程保存、差异、恢复
保存到原工程 `scene-284b6a89-1371-49ab-a14c-b264a80c0e7c`：修正两份原踢脚线相关素材，追加逐块拼接库与分层成图，并写入实际sceneAssembly。
`before.json` 与 `before-meta.json` 为本次修改前API响应、SHA256、ETag；`diff.json` 是修改清单；`readback.json`、`save-verification.json` 为保存后真实回读和验证。额外副本逆向恢复结果为 `restored-test-copy.json`。
恢复前先GET当前工程。只有当前ETag仍等于 save-verification.json 的 afterETag 时，才以该ETag作为If-Match按工程约定PUT before.json，然后GET核对；有后续更改时先合并，不覆盖。最终结果没有回滚。
