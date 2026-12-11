# 只用这一张房屋结构表拼出的房间

## 先看结果
Godot 打开本包的 `project.godot`，运行 `HouseOnlyRoom.tscn`。
场景只有两个 TileMapLayer 和 Camera2D，没有整张房间贴图或Sprite冒充拼装。
- `Wood_ONLY_HouseStructure_PNG`：147格木框，TileSet唯一来源为 `HouseStructure.png`。
- `Wall_ExistingMaterial`：72格现有墙面，使用独立墙纸纹理 `WallTiles.png`，不提供任何木结构。

## 这次补了什么
上一版80×96表实际只能直接匹配147个木框位置中的34个，缺34种图块，不能声称只用那张表就已拼成。
本版保留原部件不动，也保留原部件内部的透明空格；在外侧34个空白8px格补入缺块。整张仍是80×96，8×8切片、零边距、零间隔。
新增块直接取自用户手改木框，没有缩放、镜像、重画阴影或改变手改稿。

## 如何使用
- `HouseStructure.png` 是完整原生结构表；`HouseStructure.tres` 是配套TileSet。
- `木框用格对照.csv` 列出房间每一格对应结构表的列A–J、行1–12。可直接打开现成场景查看，不必猜图块用途。
- 整套PNG、TileSet和场景放在同一文件夹；资源引用使用相对路径。
- Tile Size和Texture Region Size均为8×8；Margins和Separation均为0；过滤Nearest。
- 要放进已有游戏，只复制PNG、`.tres`、`.tscn`到同一目录；不要覆盖已有的project.godot。
- 没有设置碰撞、导航、地形自动连接；这次证明的是手工TileMapLayer实际拼装。

## 可检查证据
`proof-layout.json`：147个木框位置对应的结构表格坐标；`added-cells.json`：34个补块位置。
Godot4.7.2实际创建单源木框TileSet，逐格读取单元的atlas_coords，用HouseStructure.png重建，与用户手改木框的全部可见像素一致；缺块数为0。独立拼装器也验证219个实例与目标成图逐像素一致。没有GPU截图验收。
API中木框实例同样只引用「房屋结构 · 80×96模板原位重画」，墙面实例只引用原墙面素材，不再引用另一个木框拼块库。

## 备份与恢复
本次原始响应、SHA256、ETag在工作记录目录的before.json、before-meta.json；diff.json列出改动，readback.json、save-verification.json为保存回读。
恢复必须先GET：仅当前ETag仍等于save-verification.json的afterETag时，才用它作为If-Match按约定PUT before.json，并GET核对；有新编辑时先合并。额外副本已验证可恢复，最终成品未回滚。
