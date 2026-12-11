# 高兴：抬落三次后结束

按用户要求，原「抬落循环」改为「抬落三次结束」，当前选中此动作。

- 直接复用原抬起/落下两种姿态，顺序为抬→落、抬→落、抬→落，每格200ms，总1200ms，停在最后落下姿态；不额外加消失，不改变嘴型或用户手改厚度。
- 原「出场」动作保持不变，其他八种表情和图层保持不变；气泡/表情仍两层。
- 完整素材图集160×16，包含出场及三次抬落对应画面；无空格。

## 播放停止支持（最小程序变更）
原播放器仅有全局无限循环，实际复现：动作设置loop=false仍会播完后返回0。本次给动作加入可选loop=false支持：
- js/animation.js：显式loop=false的动作播完停止；结束后再点播放从头开始；未设置的旧动作仍沿用原全局循环行为。
- js/export.js：工程导出/导入保留可选布尔loop字段，不改未设置该字段的动作。
- 没有新加控件。当前动作已在工程内存为loop=false。

## 实测与工件
- before.json / meta.json：最新原始项目、ETag、SHA256。
- code-before/、code-before-sha256.json：两份程序原始备份与SHA256。
- animation.js.diff / export.js.diff、code-after-sha256.json：本次程序差异与最终SHA256。
- original-playback-repro.json：原版忽略loop=false、播完回到第0帧的实际复现。
- player-regression.json：有限动作结束停住、再次播放重启、旧动作无限循环与全局关循环的回归。
- verification.json：真实编辑器导入/合成/PNG/图集、AnimationPlayer六次tick后停止于最后落下帧、loop=false工程往返保留、单播GIF无NETSCAPE循环扩展等验证。
- 高兴-动作图集.png、抬落三次结束-预览.gif：实际导出与单次预览。
- api-readback.json、save-headers.txt：PUT200，回读完整等于候选；服务端两份JS已回读并与测试文件逐字节一致。
- recovery-extra-copy.json：额外副本还原高兴表/两层/选中状态后完整等于原项目，没有回滚最终产物。

## 恢复
项目：当前版本仍等于save-headers.txt中ETag时，用该If-Match PUT before.json后回读；已有后续改动先合并，不能覆盖新稿。
程序：先核对当前文件等于code-after-sha256.json，再按本次.diff从code-before备份恢复；如后续有其他修改须先合并，不盲目覆盖。

没有强制刷新前台，没有覆盖浏览器草稿。已打开页面仍持有旧播放器代码，需重新打开页面加载这次有限播放规则；未实点用户当前前台播放按钮，已用相同真实播放器类验证。
