# 无语 · 三个点｜逐帧复刻

- 目标工程：scene-1a780be8-8eaf-458c-a512-e461907c5db0（表情）。
- 新增素材标签：无语 · 三个点。独立可编辑图层：无语气泡。
- 从 WCGMOM.gif 的0—20帧复制省略号段，共21帧、每帧120ms、总时长2520ms。原始放大4倍的像素还原为16×16画布，保持出现/三点跳动/消失的原位置，不包含人物和后半段其他表情。
- 原始四色保留，气泡内部仍为原图米色，仅把外部背景透明化。未改工程原有色板、场景画布、原图层或编辑器代码。

## 验证与产物
- before.json、before-meta.json：原始API响应、ETag与SHA256。
- extraction.json、ellipsis.px.js：逐帧来源、像素网格和色值。
- pxl/ellipsis_all_frames.png：原生336×16横向序列。
- 无语三个点.gif：透明背景动画。
- all-frames-verified.png：编辑器实际合成的21帧检查图。
- verification.json：21帧导入、合成、PNG导出的逐像素核对。
- save-response.json、api-readback.json、save-verification.json：PUT/GET均200、API回读与候选完全一致。
- recovery-extra-copy.json：额外副本移除本次新增内容、还原选中项后，与原稿完全一致；没有回滚真实工程。
- 处理过程脚本：extract.cjs（提取），prepare.cjs（构建与校验），save.cjs（ETag保存）。没有刷新用户前台、没有访问或覆盖浏览器草稿。

## 恢复方法
仅当当前API ETag仍为保存后的 `"cedd4c33b56f2252e57572fa1e41416d632e045ac0c371e5d93bc0d56412d0dc"` 时，按后台工程读写约定，用该ETag作为If-Match将before.json PUT至同一工程，再GET校验。若版本已变，先合并，仅移除本次新增标签与图层，不覆盖用户后续修改。最终修改产物已保留。

## 未做
没有刷新或操作用户前台，所以当前已打开页面可能还未显示新增标签。用户应先保存已有草稿，再重新打开工程。未添加其他表情。
