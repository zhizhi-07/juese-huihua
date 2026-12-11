验证：node test/global-recolor.cjs 通过；两个修改的 JS 语法检查通过。
UI 自动化未执行成功：环境缺少 playwright 模块（MODULE_NOT_FOUND），没有安装新依赖或刷新用户页面。
实现：颜色面板全局换色按钮，原颜色默认当前画笔颜色；目标颜色独立选择。当前工程全部动作/帧/隐藏图层及高清图片精确 RGB 替换，保留 alpha/位置，锁定层/组/区域及继承底稿不变；整批撤销重做。
未写入任何工程 JSON。
恢复：对照 before/index.html、before/layer-color-adjust.js 合并恢复本次修改，并移除 js/global-recolor.js 与 test/global-recolor.cjs；若后续已修改代码，不要直接覆盖。
