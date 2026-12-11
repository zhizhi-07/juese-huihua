# Emoji 灵感二十四种新增表情单帧检查稿

从 Emoji 体系抽取高频有趣灵感，在工程 `scene-1a780be8-8eaf-458c-a512-e461907c5db0` 追加 24 个单帧静态表情标签，供检查后再决定后续动画。每个均为原生 `16×16` 透明 PNG、仅 1 帧（`duration=0`、`useFrameDurations=false`、`loop=false`），保持「气泡」「表情」两层结构，描边与深色五官统一使用 `#2f3b3d`，其余配色取自当前工程与 Otterisk 96 色卡。

## 新增清单（共 24 个）
- 经典情绪与趣味人脸：`笑哭`（😂）、`墨镜`（😎）、`思考`（🤔）、`口罩`（😷）、`偷看`（👀）、`白眼`（🙄）、`天使`（😇）、`恶魔`（😈）、`爆粗`（🤬）、`发烧`（🤒）、`哼`（😤）
- 角色符号与氛围：`幽灵`（👻）、`外星人`（👽）、`骷髅`（💀）、`加油`（💪）、`皇冠`（👑）、`下雨`（🌧️）、`炸弹`（💣）
- 食物与生活日常：`干杯`（🍺）、`咖啡`（☕）、`吃瓜`（🍉）、`鸡腿`（🍗）、`礼物`（🎁）、`哼歌`（🎵）

## 保留与未修改项
- 完整保留原工程全部 55 个既有表（`[0]` 场景画布及 `[1..54]` 所有原有/用户自绘及前批已保存表情）及其全部图层和像素，未做任何修改。
- 未修改任何编辑器程序文件；未强制刷新前台或覆盖浏览器未保存草稿。

## 交付与校验
- [Emoji二十四种单帧合览.png](file:///c:/Users/Administrator/Desktop/角色绘画/output/emotes-emoji-static-20261206/Emoji二十四种单帧合览.png)：6×4 放大检查总览图。
- `单帧PNG/`：24 张原生 `16×16` 透明合成 PNG。
- `表情层PNG/`：24 张独立表情层 `16×16` 透明 PNG。
- `Emoji二十四种表情单帧稿.zip`：24 张原生单帧 PNG 压缩包，已解压逐文件 SHA256 校验通过（`zip-readback/`）。
- `before.json` / `meta.json`：保存前原稿备份，原 ETag `"411ef159bda1023481f68fcbab21030197ea41816df90b93d3ef2e1bb8d300fa"`，原 SHA256 `411ef159bda1023481f68fcbab21030197ea41816df90b93d3ef2e1bb8d300fa`。
- `verification.json`：通过真实编辑器 `js/core.js` / `canvas.js` / `export.js` / `animation.js` 导入、合成、单帧 PNG 与图集导出逐像素检验；24 图哈希两两不同；所有表情像素均落在气泡内部 `#fdf5f1` 白底内。
- `save-headers.txt` / `api-readback.json`：`PUT` 返回 HTTP 200，API 回读完整 JSON 与 `candidate.json` 深度一致（新 ETag / SHA256：`ea53ac9fbe060c4dea68488f80a33b76ceabe65d65fad0d2c4639b17dc35f5f0`，工程总表数 79）。
- `recovery-extra-copy.json`：额外副本剥离本次新增 24 表 48 层并还原选中位置后，深度等价于 `before.json`。

## 恢复
若在当前 ETag 未再变更前需回退，可用 `ea53ac9fbe060c4dea68488f80a33b76ceabe65d65fad0d2c4639b17dc35f5f0` 作为 `If-Match` 将 `before.json` `PUT` 回工程并回读；若期间前台已有新保存稿，须合并后仅移除本次新增索引（`55..78`），不得直接覆盖用户新修改。
