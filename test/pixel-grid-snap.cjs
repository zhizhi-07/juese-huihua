const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

global.window = global;
global.ImageData = class ImageData {
  constructor(w, h) {
    this.width = w;
    this.height = h;
    this.data = new Uint8ClampedArray(w * h * 4);
  }
};

vm.runInThisContext(
  fs.readFileSync(path.join(__dirname, '../js/pixel-grid-snap.js'), 'utf8'),
  { filename: 'pixel-grid-snap.js' }
);

// Helper: create a 16x16 synthetic pixel art sprite with 1px black outlines and colorful interior
function makeSprite16() {
  const img = new ImageData(16, 16);
  const palette = [
    [0, 0, 0, 0],
    [40, 44, 52, 255],
    [220, 72, 68, 255],
    [76, 175, 118, 255],
    [245, 240, 225, 255],
    [72, 130, 210, 255],
  ];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      let idx = 0;
      if (x >= 2 && x <= 13 && y >= 2 && y <= 13) {
        if (x === 2 || x === 13 || y === 2 || y === 13) idx = 1;
        else if (y <= 5) idx = (x % 2 === 0) ? 2 : 4;
        else if (y === 6) idx = 3;
        else if (x === 7 || x === 8) idx = 5;
        else idx = 4;
      }
      img.data.set(palette[idx], (y * 16 + x) * 4);
    }
  }
  return img;
}

// Helper: upscale by arbitrary float scale + offset, with optional realistic 1px screenshot/compression blur
function upscale(src, scale, offX = 0, offY = 0, blur = false) {
  const w = Math.round(src.width * scale + offX);
  const h = Math.round(src.height * scale + offY);
  const raw = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fx = (x - offX) / scale;
      const fy = (y - offY) / scale;
      if (fx < 0 || fy < 0 || fx >= src.width || fy >= src.height) continue;
      const sx = Math.min(src.width - 1, Math.floor(fx));
      const sy = Math.min(src.height - 1, Math.floor(fy));
      const si = (sy * src.width + sx) * 4;
      raw.data.set(src.data.subarray(si, si + 4), (y * w + x) * 4);
    }
  }
  if (!blur) return raw;
  // Apply mild 3x3 Gaussian-like screenshot blur ([1,2,1]/4 separable)
  const out = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const di = (y * w + x) * 4;
      for (let c = 0; c < 4; c++) {
        let sum = 0, wt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const yy = Math.max(0, Math.min(h - 1, y + dy));
          const wy = dy === 0 ? 4 : 1;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = Math.max(0, Math.min(w - 1, x + dx));
            const k = wy * (dx === 0 ? 4 : 1);
            sum += raw.data[(yy * w + xx) * 4 + c] * k;
            wt += k;
          }
        }
        out.data[di + c] = Math.round(sum / wt);
      }
    }
  }
  return out;
}

const sprite = makeSprite16();

// Test 1: Exact 5x integer upscale -> 100% exact pixel recovery
{
  const up = upscale(sprite, 5, 0, 0, false);
  const grid = PE.detectPixelGrid(up);
  assert(Math.abs(grid.cellW - 5) <= 0.1, `Expected cellW ~5, got ${grid.cellW}`);
  assert(Math.abs(grid.cellH - 5) <= 0.1, `Expected cellH ~5, got ${grid.cellH}`);
  const snapped = PE.snapPixelGrid(up, grid, { mode: 'medoid', cleanupDelta: 0 });
  assert.equal(snapped.imageData.width, 16);
  assert.equal(snapped.imageData.height, 16);
  assert.deepEqual(snapped.imageData.data, sprite.data, '5x crisp upscale must recover 100% identical pixels');
}

// Test 2: Non-integer 3.7x upscale with sub-pixel offset + bilinear blur
{
  const up = upscale(sprite, 3.7, 1.4, 2.1, true);
  const grid = PE.detectPixelGrid(up);
  assert(Math.abs(grid.cellW - 3.7) <= 0.15, `Expected cellW ~3.7, got ${grid.cellW}`);
  assert(grid.confidence >= 0.5, `Expected high confidence, got ${grid.confidence}`);
  const snapped = PE.snapPixelGrid(up, grid, { mode: 'medoid', cleanupDelta: 14 });
  assert(snapped.imageData.width >= 15 && snapped.imageData.width <= 17, `Expected ~16 width, got ${snapped.imageData.width}`);
  assert(snapped.imageData.height >= 15 && snapped.imageData.height <= 17, `Expected ~16 height, got ${snapped.imageData.height}`);
}

// Test 3: Mode / Center / Elastic options all produce valid ImageData without crashing
{
  const up = upscale(sprite, 4, 0, 0, true);
  const grid = PE.detectPixelGrid(up);
  for (const mode of ['medoid', 'mode', 'center']) {
    const res = PE.snapPixelGrid(up, grid, { mode, elastic: true, cleanupDelta: 12 });
    assert.equal(res.imageData.width, 16);
    assert.equal(res.imageData.height, 16);
  }
}

console.log('PASS: pixel-grid-snap detection, non-integer blurred recovery, and all sampling modes.');
