const fs = require('fs');
const path = require('path');
const png = require('../../scripts/png.cjs');

const baseDir = __dirname;
const ext = png.decode(fs.readFileSync(path.join(baseDir, 'snapped/exterior-full.png')));
const intImg = png.decode(fs.readFileSync(path.join(baseDir, 'snapped/interior-full.png')));

const hexAt = (img, x, y) => {
  const i = (y * img.width + x) * 4;
  if (img.data[i + 3] < 128) return 'transparent';
  return ((img.data[i] << 16) | (img.data[i + 1] << 8) | img.data[i + 2]).toString(16).padStart(6, '0');
};

function cropRect(img, x0, y0, x1, y1) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = ((y0 + y) * img.width + (x0 + x)) * 4;
      const di = (y * w + x) * 4;
      data[di] = img.data[si]; data[di + 1] = img.data[si + 1]; data[di + 2] = img.data[si + 2]; data[di + 3] = img.data[si + 3];
    }
  }
  return { width: w, height: h, data };
}

function borderFloodClear(img, bgSet, seeds = null) {
  const { width: w, height: h, data: d } = img;
  const visited = new Uint8Array(w * h);
  const q = new Int32Array(w * h);
  let head = 0, tail = 0;
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const hcol = hexAt(img, x, y);
    if (hcol === 'transparent' || bgSet.has(hcol)) {
      visited[idx] = 1;
      q[tail++] = idx;
    }
  };
  if (seeds) {
    for (const [x, y] of seeds) push(x, y);
  } else {
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  }
  while (head < tail) {
    const idx = q[head++];
    const x = idx % w, y = (idx / w) | 0;
    d[idx * 4] = 0; d[idx * 4 + 1] = 0; d[idx * 4 + 2] = 0; d[idx * 4 + 3] = 0;
    push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
  }
  return img;
}

function trimTransparent(img, pad = 2) {
  let minX = img.width, minY = img.height, maxX = -1, maxY = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (img.data[(y * img.width + x) * 4 + 3] >= 128) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return img;
  const cw = maxX - minX + 1 + pad * 2, ch = maxY - minY + 1 + pad * 2;
  const out = new Uint8ClampedArray(cw * ch * 4);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const si = (y * img.width + x) * 4;
      const di = ((y - minY + pad) * cw + (x - minX + pad)) * 4;
      out[di] = img.data[si]; out[di + 1] = img.data[si + 1]; out[di + 2] = img.data[si + 2]; out[di + 3] = img.data[si + 3];
    }
  }
  return { width: cw, height: ch, data: out };
}

function upscalePreview(img, scale = 4) {
  const ow = img.width * scale, oh = img.height * scale;
  const out = new Uint8ClampedArray(ow * oh * 4);
  for (let y = 0; y < oh; y++) {
    const sy = (y / scale) | 0;
    for (let x = 0; x < ow; x++) {
      const sx = (x / scale) | 0;
      const si = (sy * img.width + sx) * 4;
      const di = (y * ow + x) * 4;
      if (img.data[si + 3] < 128) {
        const chk = (((x >> 3) + (y >> 3)) & 1) ? 44 : 54;
        out[di] = chk; out[di + 1] = chk + 4; out[di + 2] = chk + 6; out[di + 3] = 255;
      } else {
        out[di] = img.data[si]; out[di + 1] = img.data[si + 1]; out[di + 2] = img.data[si + 2]; out[di + 3] = 255;
      }
    }
  }
  return { width: ow, height: oh, data: out };
}

// 1. Extract isolated Convenience Store Building (roof + walls + door + vending machine + potted plant)
const bld = cropRect(ext, 61, 23, 166, 132);
// Clear outer dark bg, grass, dirt, concrete slab, stepping stones ONLY from border flood-fill
// First clear left/right/top outer dark #2f3b3d outside the roof/wall edges (y < 121)
const extBg = new Set(['8ac290', '68a88e', 'e0ac6c', 'bdb395', 'a3987a', 'd6d0b0', '999991', '7b7d77', 'b5b2ac', '8a7b63', '6e5f4d', 'c9adab', 'b89184', '9c756a', 'ccad9b']);
// Also clear outer #2f3b3d ONLY in top-left/top-right sky above grass (y < 52)
for (let y = 0; y < 52; y++) {
  for (let x = 0; x < bld.width; x++) {
    if (x < 2 || x >= bld.width - 2 || y < 2) {
      if (hexAt(bld, x, y) === '2f3b3d') {
        const i = (y * bld.width + x) * 4;
        bld.data[i + 3] = 0;
      }
    }
  }
}
borderFloodClear(bld, extBg);
// Clean bottom rows below the building base (y >= 98 in crop) on the left of the vending machine (x < 68)
for (let y = 98; y < bld.height; y++) {
  for (let x = 0; x < 68; x++) {
    const i = (y * bld.width + x) * 4;
    bld.data[i] = 0; bld.data[i + 1] = 0; bld.data[i + 2] = 0; bld.data[i + 3] = 0;
  }
}
// Clean stray grass pixels on the far bottom-right past the potted plant (x >= 101, y >= 95)
for (let y = 95; y < bld.height; y++) {
  for (let x = 101; x < bld.width; x++) {
    const i = (y * bld.width + x) * 4;
    bld.data[i] = 0; bld.data[i + 1] = 0; bld.data[i + 2] = 0; bld.data[i + 3] = 0;
  }
}
// Re-run border flood clear to clean any newly exposed slab pixels between vending machine and potted plant
borderFloodClear(bld, extBg);
const buildingClean = trimTransparent(bld, 2);

const finalDir = path.join(baseDir, 'final');
const propsDir = path.join(finalDir, 'props');
fs.mkdirSync(propsDir, { recursive: true });
fs.writeFileSync(path.join(finalDir, 'building.png'), png.encode(buildingClean.width, buildingClean.height, buildingClean.data));
const bPrev = upscalePreview(buildingClean, 4);
fs.writeFileSync(path.join(finalDir, 'building-preview4x.png'), png.encode(bPrev.width, bPrev.height, bPrev.data));
console.log('Building extracted:', buildingClean.width + 'x' + buildingClean.height);

// 2. Extract all 11 interior furniture pieces
// Only flood-clear actual room floor (ba9273) & wallpaper (d6d0b0/d1ae8a/bdb395) so wood furniture frames (9e7565/9c756a/80575b) stay 100% intact!
const intBg = new Set(['ba9273', 'd6d0b0', 'd1ae8a', 'bdb395']);
const propSpecs = [
  { id: '01', name: '收银台', box: [27, 52, 61, 83], bg: intBg },
  { id: '02', name: '甜点保温柜', box: [62, 49, 91, 83], bg: intBg },
  { id: '03', name: '三门冷饮柜', box: [102, 31, 155, 74], bg: intBg },
  { id: '04', name: '中央零食货架', box: [70, 80, 111, 125], bg: intBg },
  { id: '05', name: '左侧壁挂货架', box: [27, 82, 41, 114], bg: intBg },
  { id: '06', name: '冰淇淋冰柜', box: [135, 81, 155, 114], bg: intBg },
  { id: '07', name: '杂志报刊架', box: [111, 118, 138, 137], bg: intBg },
  { id: '08', name: '垃圾桶', box: [43, 123, 56, 137], bg: intBg },
  { id: '09', name: '圆叶盆栽', box: [27, 114, 43, 137], bg: intBg },
  { id: '10', name: '高叶盆栽', box: [140, 114, 155, 137], bg: new Set([...intBg, '839ea6', '99bab5', 'bed4c8', '6c8091', '566178']) },
  { id: '11', name: '入门地垫', box: [69, 138, 97, 154], bg: new Set([...intBg, '2f3b3d']) }
];

const extractedProps = [];
for (const spec of propSpecs) {
  const [x0, y0, x1, y1] = spec.box;
  const sub = cropRect(intImg, x0, y0, x1, y1);
  // Special handling for 11-入门地垫: keep red mat pixels and border dots immediately adjacent to red
  if (spec.id === '11') {
    for (let y = 0; y < sub.height; y++) {
      for (let x = 0; x < sub.width; x++) {
        const h = hexAt(sub, x, y);
        if (h !== 'cc6764' && h !== 'b04a58' && h !== 'e38674' && h !== '8f3648') {
          const i = (y * sub.width + x) * 4;
          sub.data[i] = 0; sub.data[i + 1] = 0; sub.data[i + 2] = 0; sub.data[i + 3] = 0;
        }
      }
    }
  } else {
    borderFloodClear(sub, spec.bg);
  }
  const clean = trimTransparent(sub, 1);
  const fileName = `${spec.id}-${spec.name}.png`;
  fs.writeFileSync(path.join(propsDir, fileName), png.encode(clean.width, clean.height, clean.data));
  extractedProps.push({ ...spec, fileName, img: clean });
  console.log(`Prop ${spec.id} ${spec.name}: ${clean.width}x${clean.height}`);
}

// 3. Pack neatly into a 2-row arranged Furniture Sprite Sheet (transparent bg, 6px spacing)
const rows = [
  extractedProps.slice(0, 4),  // Row 1: 收银台, 甜点保温柜, 三门冷饮柜, 中央零食货架
  extractedProps.slice(4)      // Row 2: 左侧壁挂货架, 冰淇淋冰柜, 杂志报刊架, 垃圾桶, 圆叶盆栽, 高叶盆栽, 入门地垫
];
const gap = 6, pad = 6;
const rowWidths = rows.map(r => r.reduce((s, p) => s + p.img.width, 0) + gap * (r.length - 1));
const rowHeights = rows.map(r => Math.max(...r.map(p => p.img.height)));
const sheetW = Math.max(...rowWidths) + pad * 2;
const sheetH = rowHeights.reduce((s, h) => s + h, 0) + gap * (rows.length - 1) + pad * 2;
const sheetData = new Uint8ClampedArray(sheetW * sheetH * 4);

let curY = pad;
rows.forEach((row, ri) => {
  let curX = pad;
  const rh = rowHeights[ri];
  for (const p of row) {
    const oy = curY + (rh - p.img.height); // bottom-align along each row for clean baseline!
    for (let y = 0; y < p.img.height; y++) {
      for (let x = 0; x < p.img.width; x++) {
        const si = (y * p.img.width + x) * 4;
        if (p.img.data[si + 3] < 128) continue;
        const di = ((oy + y) * sheetW + (curX + x)) * 4;
        sheetData[di] = p.img.data[si];
        sheetData[di + 1] = p.img.data[si + 1];
        sheetData[di + 2] = p.img.data[si + 2];
        sheetData[di + 3] = p.img.data[si + 3];
      }
    }
    curX += p.img.width + gap;
  }
  curY += rh + gap;
});

fs.writeFileSync(path.join(finalDir, 'furniture-sheet.png'), png.encode(sheetW, sheetH, sheetData));
const fPrev = upscalePreview({ width: sheetW, height: sheetH, data: sheetData }, 4);
fs.writeFileSync(path.join(finalDir, 'furniture-sheet-preview4x.png'), png.encode(fPrev.width, fPrev.height, fPrev.data));
console.log('Furniture sheet packed:', sheetW + 'x' + sheetH);
