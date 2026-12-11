# 省略号新框样式

已修改指定「表情」工程的「无语 · 三个点」原标签，没有新增重复标签。

- 完整框参考 Speech_Emotes (16 x 16).png 第一格，保留浅底、深色细边框、浅色外缘与角落阴影；只去除参考图白色外背景。三个点保留原色、形状、位置和跳动。
- 共21帧16×16、每帧120ms，原帧和素材元数据未变。出现/消失的缩小过渡保持旧形状并使用新框配色，不声称这些过渡帧来自静态参考。
- 仅既有无语气泡的帧PNG改变，原场景、色板、其他图层、选中状态和程序不变。
- 编辑器自身导入、图层合成、PNG导出逐帧验证通过，PUT/GET均200，回读与候选一致。没有刷新前台或读取/覆盖浏览器草稿。

## 文件
- before.json / before-meta.json：最新原稿、SHA256与ETag。
- reference.png / source-sha256.txt：参考原图及校验值。
- comparison.png：左旧右新。
- all-frames.png：21帧检查图。
- pxl/all_frames.png：原生336×16序列图。
- 无语三个点-新框.gif：透明动画。
- verification.json / save-verification.json：逐帧与保存校验。
- api-readback.json：实际保存后API响应。
- recovery-extra-copy.json：在额外副本上恢复原frameData，完整等于原稿；未回滚真实工程。

## 恢复
若API当前ETag仍为 `"452c27e5ab49d3bea6f2fab14213ebe0b6a594c9f18df3831dcdb13483fc69ac"`，可按后台工程约定将before.json以该If-Match PUT至同一工程，再GET验证。版本有变化时先合并，只恢复气泡层对应21帧，不覆盖后续用户修改。

未操作用户当前前台页面；有草稿应先保存，再重新打开工程查看。
