# 按用户手改稿同步的房屋结构

主文件是 `HouseStructure.png`：80×96，8×8切片，零边距、零间隔。对应编辑器里「房屋结构 · 80×96模板原位重画」。

## 已补进结构表
右下原空白区域 x48..79 / y48..95 内，直接放入用户手改稿的：
- 内转角、向上接柱段；
- 简单踢脚线长短横段；
- 暗柱、亮柱续接；
- 右端收口；
- 与转角同相位的横向延长段。

所有部件均为原像素裁片，没有拉伸、镜像或另画截面。`house-parts.json` 列出各部件的8px格坐标、选择范围和源裁片位置。与转角连接时使用“匹配转角相位横向续接”，可按2×2格选取。

`HouseStructure_Complete.png` 是同步后的另一张完整拼接表；`Skirting_FromUser.png` 是同一组手改裁片的32×48独立表。原有大框与柱子没有重画；用户手改的木框层和现有墙面层在API中保持字节不变。

## Godot
把所需PNG与同名 `.tres` 放在同一目录，将该TileSet指定给TileMapLayer。Tile Size、Texture Region Size均为8×8，Margins和Separation均为0，过滤使用Nearest。
- `HouseStructure.tres` 对应主80×96房屋结构表。
- `HouseStructure_Complete.tres`、`Skirting_FromUser.tres` 对应另两张表。
- `UserFrame_Tiles.png` / `UserRoom_8x8.tres` / `UserRoom.tscn` 是与用户手改成图完全一致的逐块房间；219个8px物件、62张去重图块，分现有墙面与木框两层。
- `UserRoomComposite.png` 是成图；`UserWood.png`、`UserWall.png` 为本次读取的用户源图。
- `project.godot` 只用于独立示例，不要覆盖你的游戏配置。

Godot4.7.2已实际导入三张素材表、创建TileSet并运行两层TileMapLayer示例；按场景单元重建的可见像素与用户手改成图一致。未设置碰撞或自动地形，未做GPU截图验收。

## 保存和恢复
已保存到原链接工程，选择页设为上述80×96房屋结构表。没有刷新用户前台。
`before.json` / `before-meta.json` 保存本次原始API响应、SHA256与ETag；`diff.json` 列出改动；`readback.json` 和 `save-verification.json` 是保存后回读。
恢复须先GET当前版本：仅当当前ETag仍等于save-verification.json的afterETag时，才以该ETag作为If-Match按约定PUT before.json，再GET检查。有后续编辑时必须先合并。额外副本的逆向恢复验证已通过，成品没有回滚。
