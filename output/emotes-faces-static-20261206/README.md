# 十九种人物情绪单帧检查稿（含受 128 上限未入库 5 张）

按用户要求转向**纯人物脸部情绪表情**，设计了 24 个鲜活的人物情绪脸。受限于 `server.js` 单工程 `spriteSheets.length <= 128` 校验上限（保存前已占 109 项），本次将其中最核心的 **19 个**安全追加写入当前工程 `scene-1a780be8-8eaf-458c-a512-e461907c5db0`（总表数达 `128/128` 上限）；其余 **5 个**保存在本目录供检视，待确认删除之前非人物物件标签、新建第二工程或调整服务端上限后再决定处理。

## 已写入工程清单（19 个，索引 109..127）
- 喜悦 / 撒娇 / 戏谑：`求饶`、`憋哭`、`撒娇`、`憨笑`、`狂喜`、`滑稽`
- 疑惑 / 心虚 / 疲惫：`怀疑`、`疑惑`、`心虚`、`无奈`、`打哈欠`
- 慌张 / 崩溃 / 傲娇 / 反差：`慌张`、`惊恐`、`崩溃`、`傲娇`、`装傻`、`忍笑`、`惊呆`、`阴险`

## 受 128 上限暂未入库清单（5 个，仅本地 PNG）
- `叹气`、`忍痛`、`不屑`、`迷茫`、`沉默`（位于 `受上限暂未入库PNG/`，亦可见 [二十四种人物情绪全览含5张待入库.png](file:///c:/Users/Administrator/Desktop/角色绘画/output/emotes-faces-static-20261206/二十四种人物情绪全览含5张待入库.png)）

## 保留与未修改项
- 完整保留原工程全部 109 个既有表及其全部图层和像素，未擅自删除此前已保存标签。
- 未修改任何编辑器或服务端程序文件（未放开 `server.js` 的 128 上限）；未强制刷新前台。

## 交付与校验
- [十九种人物情绪单帧合览.png](file:///c:/Users/Administrator/Desktop/角色绘画/output/emotes-faces-static-20261206/十九种人物情绪单帧合览.png)：已入库 19 种放大检查总览图。
- [二十四种人物情绪全览含5张待入库.png](file:///c:/Users/Administrator/Desktop/角色绘画/output/emotes-faces-static-20261206/二十四种人物情绪全览含5张待入库.png)：全套 24 种人物情绪全览图。
- `单帧PNG/` 与 `十九种人物情绪单帧稿.zip`：已入库 19 张原生 `16×16` 透明合成 PNG，ZIP 解压逐文件 SHA256 校验通过。
- `before.json` / `meta.json`：原稿备份，原 ETag `"289512f06e298fbb4698dad63dd51052bac7f8e17d9e3ef4bd5ef01ecee33d5f"`。
- `verification.json`：通过真实编辑器 `js/core.js` / `canvas.js` / `export.js` / `animation.js` 导入、合成、单帧 PNG 与图集导出逐像素校验，19 图两两不同，所有像素严格落在 `#fdf5f1` 白底内。
- `save-headers.txt` / `api-readback.json`：`PUT` 返回 HTTP 200，API 回读深度等于 `candidate.json`（新 ETag / SHA256：`c06ba07d33a89118c94bbaa550d0b9e6db393b81d29b4092273a023a801be10d`，`spriteSheets.length === 128`）。
- `recovery-extra-copy.json`：移除新增 19 表 38 层并还原选中状态后，深度等价于 `before.json`。
