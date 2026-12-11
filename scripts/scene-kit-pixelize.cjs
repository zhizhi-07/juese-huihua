#!/usr/bin/env node
/**
 * Reusable Scene Kit Pixelizer & Local Editor Importer
 * Reuses the workspace's exact js/pixel-grid-snap.js + Otterisk 96 palette mapping.
 *
 * Usage:
 *   node scripts/scene-kit-pixelize.cjs pixelize <input.png> <outDir> [--name base] [--cell N] [--elastic] [--bg-tol 28] [--split] [--max-colors 32]
 *   node scripts/scene-kit-pixelize.cjs save-project <projectId> <projectName> <outDir> <building.png> <furnitureSheet.png> [propsDir]
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const png = require('./png.cjs');

function loadImageAsPngBuffer(inputPath) {
  const buf = fs.readFileSync(inputPath);
  if (buf.length >= 4 && buf.readUInt32BE(0) === 0x89504e47) return buf;
  const tmpPng = inputPath + '.converted.png';
  const ps = `Add-Type -AssemblyName System.Drawing; $b=[System.Drawing.Bitmap]::FromFile('${inputPath.replace(/'/g, "''")}'); $b.Save('${tmpPng.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose()`;
  execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'pipe' });
  const out = fs.readFileSync(tmpPng);
  try { fs.unlinkSync(tmpPng); } catch {}
  return out;
}

// Load workspace's exact pixel-grid-snap.js and Otterisk 96 palette mapper from js/pixel-import.js
function loadPE() {
  class ImageDataPolyfill {
    constructor(w, h) {
      this.width = w;
      this.height = h;
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  }
  const sandbox = {
    window: null,
    globalThis: null,
    ImageData: ImageDataPolyfill,
    Uint8Array, Uint8ClampedArray, Int32Array, Float64Array, Map, Set, Math, Number, Array, Object, parseInt, isFinite
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  const root = path.resolve(__dirname, '..');
  const snapSrc = fs.readFileSync(path.join(root, 'js', 'pixel-grid-snap.js'), 'utf8');
  vm.runInContext(snapSrc, sandbox, { filename: 'pixel-grid-snap.js' });

  // Extract pure-JS Otterisk96 & pruneRareColors functions from js/pixel-import.js (before DOM code)
  const importSrc = fs.readFileSync(path.join(root, 'js', 'pixel-import.js'), 'utf8');
  const cutIdx = importSrc.indexOf('PE.quantizeImage=');
  const pureImportSrc = cutIdx > 0 ? importSrc.slice(0, cutIdx) : importSrc.split('\n').slice(0, 170).join('\n');
  vm.runInContext(pureImportSrc, sandbox, { filename: 'pixel-import-pure.js' });

  return { PE: sandbox.PE, ImageData: ImageDataPolyfill };
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

// Strict chroma-key green screen removal (border flood-fill + safe despill)
// Preserves Otterisk muted olive/sage plants (#6d8740, #8ac290) while cleanly keying bright neon green (#00FF00)
function removeChromaGreen(img, minGreenDom = 42, minG = 140) {
  const { width: w, height: h, data: d } = img;
  const isChromaGreen = (r, g, b, a) => {
    if (a < 128) return true;
    return g >= minG && (g - Math.max(r, b)) >= minGreenDom;
  };
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const i = idx * 4;
    if (isChromaGreen(d[i], d[i + 1], d[i + 2], d[i + 3])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) { tryPush(x, 0); tryPush(x, h - 1); }
  for (let y = 0; y < h; y++) { tryPush(0, y); tryPush(w - 1, y); }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w, y = (idx / w) | 0;
    d[idx * 4] = 0; d[idx * 4 + 1] = 0; d[idx * 4 + 2] = 0; d[idx * 4 + 3] = 0;
    tryPush(x + 1, y); tryPush(x - 1, y); tryPush(x, y + 1); tryPush(x, y - 1);
  }
  // 1px outer fringe despill: if an opaque pixel borders transparency and still has strong green spill, clear or clamp it
  const copy = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x, i = idx * 4;
      if (copy[i + 3] < 128) continue;
      const touchesTrans =
        (x > 0 && copy[(idx - 1) * 4 + 3] < 128) ||
        (x < w - 1 && copy[(idx + 1) * 4 + 3] < 128) ||
        (y > 0 && copy[(idx - w) * 4 + 3] < 128) ||
        (y < h - 1 && copy[(idx + w) * 4 + 3] < 128);
      if (!touchesTrans) continue;
      const r = copy[i], g = copy[i + 1], b = copy[i + 2];
      if (g >= 120 && (g - Math.max(r, b)) >= 32) {
        d[i] = 0; d[i + 1] = 0; d[i + 2] = 0; d[i + 3] = 0;
      }
    }
  }
  return img;
}

// Flood-fill remove background starting from all image borders
function removeBorderBackground(img, tol = 32) {
  const { width: w, height: h, data: d } = img;
  // Sample corners & border midpoints to find dominant background RGB
  const sampleCoords = [
    [0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1],
    [w >> 1, 0], [w >> 1, h - 1], [0, h >> 1], [w - 1, h >> 1],
    [2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]
  ].filter(([x, y]) => x >= 0 && y >= 0 && x < w && y < h);

  const buckets = [];
  for (const [x, y] of sampleCoords) {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 128) continue;
    const rgb = [d[i], d[i + 1], d[i + 2]];
    const hit = buckets.find(b => colorDist(b.rgb[0], b.rgb[1], b.rgb[2], rgb[0], rgb[1], rgb[2]) <= 18);
    if (hit) hit.count++;
    else buckets.push({ rgb, count: 1 });
  }
  if (!buckets.length) return img;
  buckets.sort((a, b) => b.count - a.count);
  const bg = buckets[0].rgb;

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0, tail = 0;

  const tryPush = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    const i = idx * 4;
    if (d[i + 3] < 128 || colorDist(d[i], d[i + 1], d[i + 2], bg[0], bg[1], bg[2]) <= tol) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) { tryPush(x, 0); tryPush(x, h - 1); }
  for (let y = 0; y < h; y++) { tryPush(0, y); tryPush(w - 1, y); }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w, y = (idx / w) | 0;
    d[idx * 4 + 3] = 0;
    d[idx * 4] = 0; d[idx * 4 + 1] = 0; d[idx * 4 + 2] = 0;
    tryPush(x + 1, y); tryPush(x - 1, y); tryPush(x, y + 1); tryPush(x, y - 1);
  }
  return img;
}

function cropBox(img, x0, y0, x1, y1, pad = 1) {
  const cw = x1 - x0 + 1 + pad * 2;
  const ch = y1 - y0 + 1 + pad * 2;
  const out = new Uint8ClampedArray(cw * ch * 4);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const si = (y * img.width + x) * 4;
      const di = ((y - y0 + pad) * cw + (x - x0 + pad)) * 4;
      out[di] = img.data[si];
      out[di + 1] = img.data[si + 1];
      out[di + 2] = img.data[si + 2];
      out[di + 3] = img.data[si + 3];
    }
  }
  return { width: cw, height: ch, data: out };
}

function trimTransparent(img, pad = 1) {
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
  return cropBox(img, minX, minY, maxX, maxY, pad);
}

// Split furniture sheet into individual connected components (8-connected with optional 1px bridge merge)
function splitComponents(img, minPixels = 20, mergeGap = 1) {
  const { width: w, height: h, data: d } = img;
  const seen = new Uint8Array(w * h);
  const comps = [];
  const queue = new Int32Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (seen[start] || d[start * 4 + 3] < 128) continue;
      let head = 0, tail = 0;
      seen[start] = 1;
      queue[tail++] = start;
      let minX = x, maxX = x, minY = y, maxY = y, count = 0;
      const pixels = [];
      while (head < tail) {
        const idx = queue[head++];
        const cx = idx % w, cy = (idx / w) | 0;
        pixels.push(idx);
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        for (let dy = -mergeGap; dy <= mergeGap; dy++) {
          for (let dx = -mergeGap; dx <= mergeGap; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const ni = ny * w + nx;
            if (!seen[ni] && d[ni * 4 + 3] >= 128) {
              seen[ni] = 1;
              queue[tail++] = ni;
            }
          }
        }
      }
      if (count >= minPixels) {
        comps.push({ minX, maxX, minY, maxY, count, pixels });
      }
    }
  }
  // Sort top-to-bottom (row bands), then left-to-right
  comps.sort((a, b) => {
    const rowDiff = Math.floor(a.minY / 16) - Math.floor(b.minY / 16);
    return rowDiff !== 0 ? rowDiff : a.minX - b.minX;
  });
  return comps.map(c => {
    const cw = c.maxX - c.minX + 1 + 2;
    const ch = c.maxY - c.minY + 1 + 2;
    const out = new Uint8ClampedArray(cw * ch * 4);
    for (const idx of c.pixels) {
      const x = idx % w, y = (idx / w) | 0;
      const si = idx * 4;
      const di = ((y - c.minY + 1) * cw + (x - c.minX + 1)) * 4;
      out[di] = d[si]; out[di + 1] = d[si + 1]; out[di + 2] = d[si + 2]; out[di + 3] = d[si + 3];
    }
    return { width: cw, height: ch, data: out, count: c.count, box: [c.minX, c.minY, c.maxX, c.maxY] };
  });
}

function upscaleNearest(img, scale = 4) {
  const ow = img.width * scale, oh = img.height * scale;
  const out = new Uint8ClampedArray(ow * oh * 4);
  for (let y = 0; y < oh; y++) {
    const sy = (y / scale) | 0;
    for (let x = 0; x < ow; x++) {
      const sx = (x / scale) | 0;
      const si = (sy * img.width + sx) * 4;
      const di = (y * ow + x) * 4;
      if (img.data[si + 3] < 128) {
        // Subtle dark checkerboard background for transparent preview readability
        const chk = (((x >> 3) + (y >> 3)) & 1) ? 46 : 56;
        out[di] = chk; out[di + 1] = chk + 4; out[di + 2] = chk + 6; out[di + 3] = 255;
      } else {
        out[di] = img.data[si]; out[di + 1] = img.data[si + 1]; out[di + 2] = img.data[si + 2]; out[di + 3] = 255;
      }
    }
  }
  return { width: ow, height: oh, data: out };
}

function parseArgs(argv) {
  const pos = [], flags = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; }
      else flags[key] = true;
    } else pos.push(argv[i]);
  }
  return { pos, flags };
}

function cmdPixelize(pos, flags) {
  const [inputPath, outDir] = pos;
  if (!inputPath || !outDir) throw new Error('Usage: pixelize <input.png> <outDir> [options]');
  fs.mkdirSync(outDir, { recursive: true });

  const { PE } = loadPE();
  const raw = png.decode(loadImageAsPngBuffer(inputPath));
  const imgData = { width: raw.width, height: raw.height, data: new Uint8ClampedArray(raw.data) };

  const grid = flags.cell
    ? { cellW: Number(flags.cell), cellH: Number(flags.cell), offsetX: 0, offsetY: 0, confidence: 1 }
    : PE.detectPixelGrid(imgData, { minPitch: Number(flags['min-pitch'] || 3), maxPitch: Number(flags['max-pitch'] || 40), preferSquare: true });

  const snappedRes = PE.snapPixelGrid(imgData, grid, {
    mode: flags.mode || 'medoid',
    elastic: flags.elastic !== 'false',
    cleanupDelta: Number(flags['cleanup-delta'] || 10)
  });

  let pixelImg = snappedRes.imageData;
  if (flags['keep-bg'] !== true) {
    // Auto-detect native transparent PNG vs chroma green screen vs solid flat background
    const { width: pw, height: ph, data: pd } = pixelImg;
    const corners = [[0, 0], [pw - 1, 0], [0, ph - 1], [pw - 1, ph - 1]];
    let transCorners = 0, greenCorners = 0;
    for (const [cx, cy] of corners) {
      const ci = (cy * pw + cx) * 4;
      if (pd[ci + 3] < 128) transCorners++;
      else if (pd[ci + 1] >= 140 && (pd[ci + 1] - Math.max(pd[ci], pd[ci + 2])) >= 42) greenCorners++;
    }
    if (transCorners >= 3) {
      // Already native transparent PNG from GPT — preserve transparency directly!
    } else if (flags['chroma-green'] || greenCorners >= 3) {
      removeChromaGreen(pixelImg, Number(flags['green-dom'] || 42), Number(flags['green-min'] || 140));
    } else {
      removeBorderBackground(pixelImg, Number(flags['bg-tol'] || 34));
    }
  }
  PE.adaptOtterisk96(pixelImg);
  if (flags['max-colors'] && Number(flags['max-colors']) > 0 && typeof PE.pruneRareColors === 'function') {
    PE.pruneRareColors(pixelImg, Number(flags['max-colors']));
  }

  const baseName = flags.name || path.basename(inputPath, path.extname(inputPath));
  const trimmed = trimTransparent(pixelImg, 2);

  const outPng = path.join(outDir, `${baseName}.png`);
  const previewPng = path.join(outDir, `${baseName}-preview4x.png`);
  fs.writeFileSync(outPng, png.encode(trimmed.width, trimmed.height, trimmed.data));
  const prev = upscaleNearest(trimmed, trimmed.width > 160 ? 2 : 4);
  fs.writeFileSync(previewPng, png.encode(prev.width, prev.height, prev.data));

  const report = {
    input: inputPath,
    inputSize: [raw.width, raw.height],
    detectedGrid: { cellW: grid.cellW, cellH: grid.cellH, offsetX: grid.offsetX, offsetY: grid.offsetY, confidence: grid.confidence },
    outputSize: [trimmed.width, trimmed.height],
    outPng,
    previewPng,
    props: []
  };

  if (flags.split) {
    const propsDir = path.join(outDir, `${baseName}-props`);
    fs.mkdirSync(propsDir, { recursive: true });
    const comps = splitComponents(trimmed, Number(flags['min-pixels'] || 24), Number(flags['merge-gap'] || 1));
    comps.forEach((c, idx) => {
      const pName = `prop-${String(idx + 1).padStart(2, '0')}.png`;
      const pPath = path.join(propsDir, pName);
      fs.writeFileSync(pPath, png.encode(c.width, c.height, c.data));
      report.props.push({ index: idx + 1, file: pPath, size: [c.width, c.height], pixels: c.count });
    });
  }

  fs.writeFileSync(path.join(outDir, `${baseName}-report.json`), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

async function cmdSaveProject(pos, flags) {
  const [projectId, projectName, outDir, buildingPng, furniturePng, propsDir] = pos;
  if (!projectId || !projectName || !outDir || !buildingPng || !furniturePng) {
    throw new Error('Usage: save-project <projectId> <projectName> <outDir> <building.png> <furnitureSheet.png> [propsDir]');
  }
  const server = flags.server || 'http://127.0.0.1:8765';
  const toDataURL = p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
  const readSize = p => { const d = png.decode(fs.readFileSync(p)); return { width: d.width, height: d.height }; };

  const spriteSheets = [];
  const layers = [];

  const addSheet = (sheetName, actionName, pngPath, notes) => {
    const si = spriteSheets.length;
    const { width, height } = readSize(pngPath);
    const dataURL = toDataURL(pngPath);
    spriteSheets.push({
      name: sheetName,
      frameWidth: width,
      frameHeight: height,
      columns: 1,
      rows: 1,
      spacingX: 0,
      spacingY: 0,
      offsetX: 0,
      offsetY: 0,
      fps: 8,
      imageDataURL: dataURL,
      actions: [{
        name: actionName,
        direction: '',
        frames: [{
          sheetIndex: si,
          sourceX: 0,
          sourceY: 0,
          width,
          height,
          locked: false,
          lockedRegions: [],
          status: 'completed',
          duration: 0,
          notes
        }]
      }]
    });
    layers.push({
      sheetIndex: si,
      parent: null,
      name: actionName,
      visible: true,
      locked: false,
      opacity: 1,
      frameData: {
        [`${si}_0_0`]: { width, height, dataURL }
      }
    });
  };

  addSheet('门面建筑', '门面建筑', buildingPng, 'AI生图去背 + 真像素网格还原 + Otterisk96色板');
  addSheet('家具总表', '家具总表', furniturePng, '室内家具拆件排布 + 真像素网格还原 + Otterisk96色板');

  if (propsDir && fs.existsSync(propsDir)) {
    const files = fs.readdirSync(propsDir).filter(f => f.endsWith('.png')).sort();
    files.forEach((f, idx) => {
      const label = path.basename(f, '.png') || `家具单件-${String(idx + 1).padStart(2, '0')}`;
      addSheet(label, label, path.join(propsDir, f), '自动拆件单品，Otterisk96色板，可直接微调');
    });
  }

  const project = {
    version: 2,
    name: projectName,
    category: 'building',
    spriteSheets,
    layers,
    currentSheetIndex: 0,
    currentActionIndex: 0,
    currentFrameIndex: 0,
    currentLayerIndex: 0
  };

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'candidate-project.json'), JSON.stringify(project));

  const ifMatch = flags['if-match'] || 'none';
  const res = await fetch(`${server}/api/project?id=${encodeURIComponent(projectId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Pixel-Editor': '1',
      'If-Match': ifMatch
    },
    body: JSON.stringify(project)
  });
  const bodyText = await res.text();
  if (!res.ok) throw new Error(`PUT failed: HTTP ${res.status} ${bodyText}`);

  const rbRes = await fetch(`${server}/api/project?id=${encodeURIComponent(projectId)}`);
  const rb = await rbRes.json();
  fs.writeFileSync(path.join(outDir, 'readback-project.json'), JSON.stringify(rb));

  const verify = {
    projectId,
    saveStatus: res.status,
    sheetCount: rb.spriteSheets.length,
    layerCount: rb.layers.length,
    buildingSize: [rb.spriteSheets[0].frameWidth, rb.spriteSheets[0].frameHeight],
    furnitureSheetSize: [rb.spriteSheets[1].frameWidth, rb.spriteSheets[1].frameHeight],
    buildingPixelsMatch: rb.spriteSheets[0].imageDataURL === spriteSheets[0].imageDataURL,
    furniturePixelsMatch: rb.spriteSheets[1].imageDataURL === spriteSheets[1].imageDataURL
  };
  fs.writeFileSync(path.join(outDir, 'verification.json'), JSON.stringify(verify, null, 2));
  console.log(JSON.stringify(verify, null, 2));
}

async function cmdScaleCheck(pos, flags) {
  const [targetPng, outPng] = pos;
  if (!targetPng || !outPng) throw new Error('Usage: scale-check <target.png> <out-preview4x.png>');
  const server = flags.server || 'http://127.0.0.1:8765';
  const baseId = flags['base-id'] || 'base-outlined-1794365455561';
  const target = png.decode(fs.readFileSync(targetPng));
  const p = await fetch(`${server}/api/project?id=${encodeURIComponent(baseId)}`).then(r => r.json());
  // Composite frame 0 of base character (front idle)
  const f0 = p.spriteSheets[0].actions[0].frames[0];
  const cw = f0.width, ch = f0.height;
  const charData = new Uint8ClampedArray(cw * ch * 4);
  for (const L of p.layers) {
    if (L.sheetIndex !== 0 || !L.visible) continue;
    const fd = L.frameData['0_0_0'];
    if (!fd || !fd.dataURL) continue;
    const im = png.decode(Buffer.from(fd.dataURL.replace(/^data:image\/png;base64,/, ''), 'base64'));
    for (let i = 0; i < im.data.length; i += 4) {
      if (im.data[i + 3] >= 128) {
        charData[i] = im.data[i]; charData[i + 1] = im.data[i + 1]; charData[i + 2] = im.data[i + 2]; charData[i + 3] = 255;
      }
    }
  }
  const charTrim = trimTransparent({ width: cw, height: ch, data: charData }, 0);
  // Place character side-by-side (left margin) AND bottom-center overlay so both door height & standing scale are obvious
  const gap = 8;
  const outW = charTrim.width + gap + target.width;
  const outH = Math.max(charTrim.height, target.height);
  const comp = new Uint8ClampedArray(outW * outH * 4);
  const blit = (src, ox, oy) => {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const si = (y * src.width + x) * 4;
        if (src.data[si + 3] < 128) continue;
        const dx = ox + x, dy = oy + y;
        if (dx < 0 || dy < 0 || dx >= outW || dy >= outH) continue;
        const di = (dy * outW + dx) * 4;
        comp[di] = src.data[si]; comp[di + 1] = src.data[si + 1]; comp[di + 2] = src.data[si + 2]; comp[di + 3] = 255;
      }
    }
  };
  blit(target, charTrim.width + gap, outH - target.height);
  blit(charTrim, 0, outH - charTrim.height);
  blit(charTrim, charTrim.width + gap + Math.floor((target.width - charTrim.width) / 2), outH - charTrim.height);

  const prev = upscaleNearest({ width: outW, height: outH, data: comp }, 4);
  fs.mkdirSync(path.dirname(outPng), { recursive: true });
  fs.writeFileSync(outPng, png.encode(prev.width, prev.height, prev.data));
  console.log(JSON.stringify({ charSize: [charTrim.width, charTrim.height], targetSize: [target.width, target.height], outPng }, null, 2));
}

(async () => {
  const { pos, flags } = parseArgs(process.argv.slice(2));
  const cmd = pos.shift();
  if (cmd === 'pixelize') cmdPixelize(pos, flags);
  else if (cmd === 'save-project') await cmdSaveProject(pos, flags);
  else if (cmd === 'scale-check') await cmdScaleCheck(pos, flags);
  else throw new Error('Unknown command: ' + cmd);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
