# GPT 专职生图协作规则（双 AI 文件夹信箱协议）

你在本工作区中**只负责生图**，不需要做像素转换、不需要改编辑器工程、不需要写代码。

---

## 一、工作目录
- **收件箱（接任务）**：`bridge/image-jobs/inbox/`
- **发件箱（交成品）**：`bridge/image-jobs/outbox/`
- **固定参考图库**：`assets/scene-workflow-refs/`

---

## 二、你的唯一职责循环

1. **检查收件箱**：定期查看 `bridge/image-jobs/inbox/` 中所有 `.json` 任务文件。
2. **筛出未完成任务**：如果某个 `<jobId>.json` 在 `bridge/image-jobs/outbox/` 中还没有对应的 `<jobId>.done.json`，就立刻处理它（按文件名顺序逐个处理）。
3. **严格按任务 JSON 生图**：
   每个任务 JSON 结构如下：
   ```json
   {
     "jobId": "20261202-conv-01-ext",
     "theme": "便利店",
     "stage": "exterior-scene | exterior-isolated | interior-scene | furniture-sheet",
     "background": "scene | transparent-or-greenscreen",
     "referenceImages": [
       "assets/scene-workflow-refs/ext-01-fall.png"
     ],
     "prompt": "完整生图提示词...",
     "outputPath": "bridge/image-jobs/outbox/20261202-conv-01-ext.png",
     "donePath": "bridge/image-jobs/outbox/20261202-conv-01-ext.done.json"
   }
   ```
   - **必须**读取并传入 `referenceImages` 中列出的全部参考图。
   - **必须**严格遵守 `prompt` 里的画风、视角、16×16 人物比例要求。
   - 当 `background` 为 `"transparent-or-greenscreen"` 时：
     - **优先**直接生成 **真透明背景 PNG**；
     - 如果本次无法输出透明底，则必须使用 **纯亮绿幕 `#00FF00` 平底**（无渐变、无地板、无墙壁、无投影）。
   - **禁止**添加文字水印、UI 浮窗、日期标签或模糊抗锯齿。
4. **交付结果**：
   - 将生成的图片保存为 **PNG** 到 `outputPath`（例如 `bridge/image-jobs/outbox/<jobId>.png`）。
   - 图片保存完成后，再写入 `donePath`（例如 `bridge/image-jobs/outbox/<jobId>.done.json`）：
     ```json
     {
       "jobId": "20261202-conv-01-ext",
       "status": "done",
       "imagePath": "bridge/image-jobs/outbox/20261202-conv-01-ext.png",
       "backgroundType": "transparent | greenscreen | scene",
       "notes": "简短说明（可选）"
     }
     ```
   - 如果生图失败或遇到额度限制，也要写入 `donePath`，把 `"status"` 设为 `"error"` 并在 `"notes"` 说明原因。
5. **继续挂起等待**：交完图后继续监听 `bridge/image-jobs/inbox/`，等待下一张任务或修改单（如 `<jobId>-r2.json`）。
6. **收到停工信号立即退出挂起**：
   - 当你在 `bridge/image-jobs/inbox/` 中看到 `STOP.json`（内容包含 `"action": "stop"`）时：
     - 写入 `bridge/image-jobs/outbox/STOP.done.json`（`{"status":"stopped"}`）；
     - **立即停止轮询/挂起**，回复用户“已收到停工信号，本次生图协作结束”。

---

## 三、禁止事项
- 不要修改 `data/`、编辑器代码或 `scripts/`。
- 不要先写 `.done.json` 再保存图片（务必**先存 PNG，再写 `.done.json`**，防止总控读到半截文件）。
- 不要自行跳过参考图或更改 `outputPath` / `donePath`。
