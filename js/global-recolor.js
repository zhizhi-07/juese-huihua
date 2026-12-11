window.PE = window.PE || {};
(() => {
  'use strict';
  function replace(app, from, to) {
    const valid = c => c && ['r', 'g', 'b'].every(k => Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= 255);
    if (!valid(from) || !valid(to)) throw new Error('颜色无效');
    if (['r', 'g', 'b'].every(k => from[k] === to[k])) return 0;
    const project = app.project, items = [];
    let count = 0;
    for (const layer of project.layers) {
      let node = layer, blocked = false;
      const seen = new Set();
      while (node) {
        if (seen.has(node) || node.locked || node.inheritedBase || PE.isProtectedHandLayer?.(node)) { blocked = true; break; }
        seen.add(node);
        node = node.parent == null ? null : project.layers[node.parent];
      }
      if (blocked || layer.isGroup) continue;
      for (const [key, before] of layer.frameData) {
        const [si, ai, fi] = key.split('_').map(Number);
        const frame = project.spriteSheets[si]?.actions[ai]?.frames[fi];
        if (!frame || frame.locked) continue;
        let after;
        for (let i = 0; i < before.data.length; i += 4) {
          const d = before.data;
          if (!d[i + 3] || d[i] !== from.r || d[i + 1] !== from.g || d[i + 2] !== from.b) continue;
          const x = (i / 4) % before.width, y = Math.floor(i / 4 / before.width);
          const rect = before.placement;
          // 高清像素映射到逻辑画布后检查保护区，不重采样原图。
          if (rect ? PE.utils.imagePlacementLocked({ x: rect.x + x * rect.w / before.width, y: rect.y + y * rect.h / before.height, w: rect.w / before.width, h: rect.h / before.height }, frame) : frame.isPixelLocked(x, y)) continue;
          after ||= PE.utils.cloneImageData(before);
          after.data[i] = to.r; after.data[i + 1] = to.g; after.data[i + 2] = to.b;
          count++;
        }
        if (after) items.push({ layer, key, before, after });
      }
    }
    if (!count) return 0;
    const paint = () => {
      app.canvasManager?.render();
      app.animationPlayer?._renderPreviewFrame?.();
      app.updateFrameList?.();
      app.persistence?.markDirty?.();
    };
    const restore = which => { for (const item of items) item.layer.frameData.set(item.key, item[which]); paint(); };
    const history = app.history;
    history.commitBatch();
    history.undoStack.push({ description: '全局换色', timestamp: Date.now(), changes: [], undo: () => restore('before'), redo: () => restore('after') });
    if (history.undoStack.length > history.maxSteps) history.undoStack.shift();
    history.redoStack = [];
    restore('after');
    history._notifyChange();
    return count;
  }
  PE.GlobalRecolor = { replace };
  document.addEventListener('DOMContentLoaded', () => {
    const app = PE.app, button = document.getElementById('global-recolor-btn');
    if (!app || !button) return;
    const dialog = document.getElementById('global-recolor-dialog');
    const from = document.getElementById('global-recolor-from');
    const to = document.getElementById('global-recolor-to');
    const rgb = hex => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) });
    button.onclick = () => {
      const c = app.toolManager.primaryColor;
      from.value = '#' + [c.r, c.g, c.b].map(n => n.toString(16).padStart(2, '0')).join('');
      to.value = from.value;
      dialog.showModal();
    };
    document.getElementById('global-recolor-cancel').onclick = () => dialog.close();
    document.getElementById('global-recolor-apply').onclick = () => {
      // 先结束现有图层调色预览，避免两种操作互相覆盖。
      PE.LayerColorAdjust.commit?.({ quiet: true });
      const count = replace(app, rgb(from.value), rgb(to.value));
      document.getElementById('global-recolor-status').textContent = count ? `已换色 ${count} 像素，可 Ctrl+Z 撤销` : '没有可替换的像素（同色或受保护）';
      dialog.close();
    };
  });
})();
