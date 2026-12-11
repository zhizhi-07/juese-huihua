# 建筑 / 场景画布尺寸
入口：场景工程左栏「调整画布尺寸」，当前素材全部帧，宽高1～1024。左上角锚定；扩展透明，不拉伸图案；缩小时提示裁切右方/下方。含隐藏层和高清原图，支持一次撤销/重做。不改其他素材和人物。
本次不写实际工程JSON，也未刷新用户前台。保存仍使用原本ETag保存流程。
验证：原版备份隔离加载证实无入口；新增功能真实Edge隔离测试通过，API被测试路由完全拦截。覆盖参数校验、像素/透明度、高清裁切、全部帧、其他素材保护、裁切取消、撤销/重做、时长、模拟ETag保存与重开、人物隐藏/拒绝。场景素材原有单测及全局换色回归通过；JS语法检查通过。
命令：node test/scene-resize-browser.cjs --before；node test/scene-resize-browser.cjs；node test/scene-materials.cjs（NODE_PATH指向本机runtime依赖）；node test/global-recolor.cjs。均退出0。
差异：changes.diff；原始哈希：original-sha256.txt；备份：before/。
恢复：对照changes.diff，将before/index.html、before/studio.js、before/scene-materials.js分别合并回index.html、js/studio.js、js/scene-materials.js，并移除新增test/scene-resize-browser.cjs。不要覆盖之后的源码改动。额外副本recovery-check已验证恢复后SHA256与原备份完全一致，正式修改保留。
尚未验证：用户实际项目的所有素材组合；没有替用户改变任何画布。
