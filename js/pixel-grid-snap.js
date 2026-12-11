/* Pure-JS Pixel Grid Detection & True-Pixel Snapping (inspired by xprite-pixelate & pixel-snapper). */
(function(root){
  root.PE = root.PE || {};

  function computeGradientProfiles(data, w, h) {
    const gx = new Float64Array(Math.max(0, w - 1));
    const gy = new Float64Array(Math.max(0, h - 1));
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      for (let x = 0; x < w - 1; x++) {
        const i = row + x * 4, j = i + 4;
        const a1 = data[i + 3], a2 = data[j + 3];
        if (a1 < 16 && a2 < 16) continue;
        // Perceptual weighted L1 gradient, capped per pixel so single extreme lines don't dominate
        const d = (Math.abs(data[i] - data[j]) * 0.30 +
                   Math.abs(data[i + 1] - data[j + 1]) * 0.59 +
                   Math.abs(data[i + 2] - data[j + 2]) * 0.11 +
                   Math.abs(a1 - a2) * 0.5);
        gx[x] += Math.min(d, 96);
      }
    }
    for (let y = 0; y < h - 1; y++) {
      const row1 = y * w * 4, row2 = (y + 1) * w * 4;
      for (let x = 0; x < w; x++) {
        const i = row1 + x * 4, j = row2 + x * 4;
        const a1 = data[i + 3], a2 = data[j + 3];
        if (a1 < 16 && a2 < 16) continue;
        const d = (Math.abs(data[i] - data[j]) * 0.30 +
                   Math.abs(data[i + 1] - data[j + 1]) * 0.59 +
                   Math.abs(data[i + 2] - data[j + 2]) * 0.11 +
                   Math.abs(a1 - a2) * 0.5);
        gy[y] += Math.min(d, 96);
      }
    }
    // Normalize by length
    if (h > 0) for (let x = 0; x < gx.length; x++) gx[x] /= h;
    if (w > 0) for (let y = 0; y < gy.length; y++) gy[y] /= w;
    return { gx, gy };
  }

  // Interpolate 1D gradient profile g[i] where g[i] represents the boundary between pixel i and pixel i+1,
  // located at coordinate (i + 1). So coordinate c maps to index (c - 1).
  function sampleProfile(g, coord) {
    const idx = coord - 1;
    if (idx < 0 || idx > g.length - 1) return 0;
    const i0 = Math.floor(idx);
    const i1 = Math.min(g.length - 1, i0 + 1);
    const t = idx - i0;
    return g[i0] * (1 - t) + g[i1] * t;
  }

  // Score a candidate (pitch, phase) using excess boundary gradient energy:
  //   score = (gradient energy within ±halfBand of grid lines / total gradient energy)
  //         - (count of boundary pixels / total pixels)
  // Harmonics (2p, 3p, 5p, 10p) naturally lose (m-1)/m of all edges;
  // sub-harmonics (p/2) double boundary pixel fraction without gaining edge energy.
  function scorePitchPhase(g, totalE, pitch, phase) {
    if (totalE <= 0 || pitch < 1.5) return -Infinity;
    const n = g.length;
    const halfBand = Math.min(0.65, pitch * 0.24);
    let bE = 0, bN = 0;
    for (let i = 0; i < n; i++) {
      const c = i + 1;
      const r = (((c - phase) % pitch) + pitch) % pitch;
      const dist = r <= pitch - r ? r : pitch - r;
      if (dist <= halfBand) { bE += g[i]; bN++; }
    }
    if (bN === 0 || bN === n) return -Infinity;
    return (bE / totalE) - (bN / n);
  }

  function detectAxisGrid(g, len, minPitch, maxPitch) {
    const clampedMin = Math.max(1.8, minPitch || 2.0);
    const clampedMax = Math.min(len / 4, maxPitch || Math.min(64, len / 6));
    if (clampedMax < clampedMin) {
      return { pitch: 1, offset: 0, score: 0, confidence: 0, peaks: [] };
    }
    let totalE = 0;
    for (let i = 0; i < g.length; i++) totalE += g[i];
    const avgG = totalE / Math.max(1, g.length);
    if (avgG < 0.15) return { pitch: 1, offset: 0, score: 0, confidence: 0, peaks: [] };

    // Coarse search
    let best = { pitch: 1, offset: 0, score: -Infinity };
    const candidates = [];
    for (let p = clampedMin; p <= clampedMax; p += (p < 8 ? 0.05 : p < 20 ? 0.15 : 0.35)) {
      const phaseSteps = Math.max(12, Math.min(36, Math.round(p * 6)));
      let localBestScore = -Infinity, localBestPhi = 0;
      for (let s = 0; s < phaseSteps; s++) {
        const phi = (s / phaseSteps) * p;
        const sc = scorePitchPhase(g, totalE, p, phi);
        if (sc > localBestScore) { localBestScore = sc; localBestPhi = phi; }
      }
      candidates.push({ pitch: p, offset: localBestPhi, score: localBestScore });
      if (localBestScore > best.score) best = { pitch: p, offset: localBestPhi, score: localBestScore };
    }

    // Refine top local peaks
    candidates.sort((a, b) => b.score - a.score);
    const topPeaks = [];
    for (const c of candidates) {
      if (topPeaks.every(t => Math.abs(t.pitch - c.pitch) > Math.max(0.4, c.pitch * 0.12))) {
        topPeaks.push(c);
        if (topPeaks.length >= 6) break;
      }
    }

    let refinedBest = best;
    for (const peak of topPeaks) {
      let curP = peak.pitch, curPhi = peak.offset, curScore = peak.score;
      for (const stepP of [0.02, 0.005]) {
        const span = stepP * 5;
        let nextP = curP, nextPhi = curPhi, nextScore = curScore;
        for (let dp = -span; dp <= span + 1e-9; dp += stepP) {
          const p = curP + dp;
          if (p < clampedMin || p > clampedMax) continue;
          const phiStep = Math.max(0.02, stepP * 2);
          for (let dphi = -0.35; dphi <= 0.35 + 1e-9; dphi += phiStep) {
            const phi = ((curPhi + dphi) % p + p) % p;
            const sc = scorePitchPhase(g, totalE, p, phi);
            if (sc > nextScore) { nextScore = sc; nextP = p; nextPhi = phi; }
          }
        }
        curP = nextP; curPhi = nextPhi; curScore = nextScore;
      }
      peak.pitch = curP; peak.offset = curPhi; peak.score = curScore;
      if (curScore > refinedBest.score) refinedBest = { pitch: curP, offset: curPhi, score: curScore };
    }

    // Confidence: typical strong pixel-art grid has excess score 0.20..0.55
    const confidence = Math.max(0, Math.min(1, refinedBest.score / 0.32));
    return {
      pitch: Math.round(refinedBest.pitch * 100) / 100,
      offset: Math.round(refinedBest.offset * 100) / 100,
      score: refinedBest.score,
      confidence,
      peaks: topPeaks.slice(0, 4).map(p => ({ pitch: Math.round(p.pitch * 100) / 100, score: Math.round(p.score * 1000) / 1000 }))
    };
  }

  PE.detectPixelGrid = function(imageData, options = {}) {
    const w = imageData.width, h = imageData.height;
    const { gx, gy } = computeGradientProfiles(imageData.data, w, h);
    let totalEx = 0, totalEy = 0;
    for (let i = 0; i < gx.length; i++) totalEx += gx[i];
    for (let i = 0; i < gy.length; i++) totalEy += gy[i];
    const ax = detectAxisGrid(gx, w, options.minPitch || 2.0, options.maxPitch);
    const ay = detectAxisGrid(gy, h, options.minPitch || 2.0, options.maxPitch);

    // When preferSquare !== false, do joint 2D square-grid voting over candidate pitches
    // from both axes so X and Y agree on a single square cell size (no accidental stretch).
    let cellW = ax.pitch, cellH = ay.pitch, offsetX = ax.offset, offsetY = ay.offset;
    if (options.preferSquare !== false && cellW >= 1.5 && cellH >= 1.5) {
      const candSet = [];
      const addCand = p => {
        if (p >= 1.8 && candSet.every(v => Math.abs(v - p) > 0.04)) candSet.push(p);
      };
      addCand(ax.pitch);
      addCand(ay.pitch);
      addCand((ax.pitch + ay.pitch) * 0.5);
      for (const pk of ax.peaks || []) addCand(pk.pitch);
      for (const pk of ay.peaks || []) addCand(pk.pitch);

      const bestPhase = (g, totalE, p) => {
        const steps = Math.max(24, Math.min(64, Math.round(p * 10)));
        let bPhi = 0, bSc = -Infinity;
        for (let s = 0; s < steps; s++) {
          const phi = (s / steps) * p;
          const sc = scorePitchPhase(g, totalE, p, phi);
          if (sc > bSc) { bSc = sc; bPhi = phi; }
        }
        return { phi: bPhi, score: bSc };
      };

      let bestJoint = { p: ax.pitch, ox: ax.offset, oy: ay.offset, score: -Infinity };
      for (const baseP of candSet) {
        // Local refinement around each candidate pitch
        for (let dp = -0.12; dp <= 0.12 + 1e-9; dp += 0.03) {
          const p = Math.round((baseP + dp) * 100) / 100;
          if (p < 1.8) continue;
          const rx = bestPhase(gx, totalEx, p);
          const ry = bestPhase(gy, totalEy, p);
          const joint = rx.score + ry.score;
          if (joint > bestJoint.score) {
            bestJoint = { p, ox: rx.phi, oy: ry.phi, score: joint };
          }
        }
      }
      cellW = bestJoint.p;
      cellH = bestJoint.p;
      offsetX = Math.round(bestJoint.ox * 100) / 100;
      offsetY = Math.round(bestJoint.oy * 100) / 100;
    }

    const xCuts = buildCuts(w, cellW, offsetX);
    const yCuts = buildCuts(h, cellH, offsetY);
    return {
      cellW, cellH, offsetX, offsetY,
      cols: xCuts.length - 1,
      rows: yCuts.length - 1,
      xCuts, yCuts,
      ax, ay,
      confidence: Math.round(((ax.confidence + ay.confidence) / 2) * 100) / 100
    };
  };

  function buildCuts(len, pitch, offset) {
    const cuts = [];
    const safePitch = Math.max(1, pitch);
    const normOffset = ((offset % safePitch) + safePitch) % safePitch;
    // Start at first cut <= 0 or at normOffset
    let pos = normOffset;
    if (pos >= safePitch * 0.45) {
      cuts.push(0);
    }
    while (pos <= len - safePitch * 0.45) {
      cuts.push(pos);
      pos += safePitch;
    }
    if (cuts.length === 0 || len - cuts[cuts.length - 1] >= safePitch * 0.45) {
      cuts.push(len);
    } else {
      cuts[cuts.length - 1] = len;
    }
    return cuts;
  }

  // DP Grid Walker (inspired by spritefusion-pixel-snapper & xprite-pixelate):
  // Walks across 0..len choosing cut positions that align with gradient peaks while keeping step sizes near pitch.
  // Absorbs phase jumps across empty gaps in multi-prop AI sprite sheets without drifting out of phase!
  function dpWalkCuts(g, len, pitch) {
    const edge = new Float64Array(len + 1);
    let meanE = 0;
    for (let i = 0; i < g.length; i++) { edge[i + 1] = g[i]; meanE += g[i]; }
    meanE /= Math.max(1, g.length);
    const minStep = Math.max(1, Math.floor(pitch * 0.72));
    const maxStep = Math.max(minStep + 1, Math.ceil(pitch * 1.28));
    const lambda = (meanE * 0.65) / Math.max(1, pitch * 0.25);

    const dp = new Float64Array(len + 1).fill(-1e18);
    const prev = new Int32Array(len + 1).fill(-1);
    for (let x = 0; x <= Math.min(len, maxStep); x++) dp[x] = edge[x];

    for (let x = minStep; x <= len; x++) {
      let bestVal = dp[x], bestPrev = prev[x];
      const lo = Math.max(0, x - maxStep), hi = x - minStep;
      for (let p = lo; p <= hi; p++) {
        const d = x - p;
        const val = dp[p] + edge[x] - lambda * (d - pitch) * (d - pitch);
        if (val > bestVal) { bestVal = val; bestPrev = p; }
      }
      dp[x] = bestVal; prev[x] = bestPrev;
    }

    let endX = len, bestEnd = -1e18;
    for (let x = Math.max(0, len - maxStep); x <= len; x++) {
      if (dp[x] > bestEnd) { bestEnd = dp[x]; endX = x; }
    }
    const cuts = [];
    for (let x = endX; x >= 0; x = prev[x]) {
      cuts.push(x);
      if (prev[x] < 0) break;
    }
    cuts.reverse();
    if (cuts[0] > 0) cuts.unshift(0);
    if (cuts[cuts.length - 1] < len) cuts.push(len);
    return cuts;
  }

  // Extract a single crisp pixel per grid cell
  PE.snapPixelGrid = function(imageData, grid, options = {}) {
    const w = imageData.width, h = imageData.height, d = imageData.data;
    const cellW = Math.max(1, Number(grid.cellW) || 1);
    const cellH = Math.max(1, Number(grid.cellH) || cellW);
    const offsetX = Number(grid.offsetX) || 0;
    const offsetY = Number(grid.offsetY) || 0;
    const mode = options.mode || 'medoid'; // 'medoid' | 'mode' | 'center'
    const elastic = !!options.elastic;
    const cleanupDelta = Number.isFinite(options.cleanupDelta) ? options.cleanupDelta : 0;

    let xCuts = buildCuts(w, cellW, offsetX);
    let yCuts = buildCuts(h, cellH, offsetY);
    if (elastic && cellW >= 2.2 && cellH >= 2.2) {
      const { gx, gy } = computeGradientProfiles(d, w, h);
      xCuts = dpWalkCuts(gx, w, cellW);
      yCuts = dpWalkCuts(gy, h, cellH);
    }

    const outW = Math.max(1, xCuts.length - 1);
    const outH = Math.max(1, yCuts.length - 1);
    const out = new ImageData(outW, outH);

    for (let ry = 0; ry < outH; ry++) {
      const y0 = yCuts[ry], y1 = yCuts[ry + 1];
      const ch = y1 - y0;
      // Inset by 20% to avoid blurry bilinear/JPEG border bleed between cells
      const insetY = ch >= 3 ? ch * 0.22 : 0;
      const sy0 = Math.max(0, Math.floor(y0 + insetY));
      const sy1 = Math.min(h - 1, Math.max(sy0, Math.ceil(y1 - insetY) - 1));

      for (let rx = 0; rx < outW; rx++) {
        const x0 = xCuts[rx], x1 = xCuts[rx + 1];
        const cw = x1 - x0;
        const insetX = cw >= 3 ? cw * 0.22 : 0;
        const sx0 = Math.max(0, Math.floor(x0 + insetX));
        const sx1 = Math.min(w - 1, Math.max(sx0, Math.ceil(x1 - insetX) - 1));

        const outIdx = (ry * outW + rx) * 4;
        if (mode === 'center') {
          const cx = Math.max(0, Math.min(w - 1, Math.floor((x0 + x1) * 0.5)));
          const cy = Math.max(0, Math.min(h - 1, Math.floor((y0 + y1) * 0.5)));
          const idx = (cy * w + cx) * 4;
          if (d[idx + 3] < 128) continue;
          out.data.set([d[idx], d[idx + 1], d[idx + 2], 255], outIdx);
          continue;
        }

        const samples = [];
        let opaqueCount = 0, totalCount = 0;
        const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5;
        for (let sy = sy0; sy <= sy1; sy++) {
          for (let sx = sx0; sx <= sx1; sx++) {
            totalCount++;
            const idx = (sy * w + sx) * 4;
            if (d[idx + 3] < 128) continue;
            opaqueCount++;
            // Center-biased weight
            const dx = (sx + 0.5 - cx) / Math.max(1, cw * 0.5);
            const dy = (sy + 0.5 - cy) / Math.max(1, ch * 0.5);
            const weight = Math.max(0.2, 1.2 - 0.5 * (dx * dx + dy * dy));
            samples.push([d[idx], d[idx + 1], d[idx + 2], weight]);
          }
        }
        if (!opaqueCount || opaqueCount < totalCount * 0.45) continue;

        let chosen;
        if (mode === 'mode') {
          // Majority color cluster (quantized to 16-step buckets, then pick medoid of winning bucket)
          const buckets = new Map();
          for (const s of samples) {
            const k = ((s[0] >> 4) << 8) | ((s[1] >> 4) << 4) | (s[2] >> 4);
            let b = buckets.get(k);
            if (!b) { b = { weight: 0, items: [] }; buckets.set(k, b); }
            b.weight += s[3];
            b.items.push(s);
          }
          let bestB = null;
          for (const b of buckets.values()) if (!bestB || b.weight > bestB.weight) bestB = b;
          chosen = pickMedoid(bestB.items);
        } else {
          // 'medoid': compute weighted median per channel, then pick the actual sample closest to it
          chosen = pickMedoid(samples);
        }
        out.data.set([chosen[0], chosen[1], chosen[2], 255], outIdx);
      }
    }

    if (cleanupDelta > 0) {
      mergeNearColors(out, cleanupDelta);
    }
    return { imageData: out, xCuts, yCuts, cellW, cellH, offsetX, offsetY };
  };

  function pickMedoid(samples) {
    if (samples.length === 1) return samples[0];
    // Weighted median per channel
    const med = [0, 1, 2].map(ch => {
      const arr = samples.map(s => [s[ch], s[3]]).sort((a, b) => a[0] - b[0]);
      let totalW = 0;
      for (const a of arr) totalW += a[1];
      let acc = 0;
      for (const a of arr) {
        acc += a[1];
        if (acc >= totalW * 0.5) return a[0];
      }
      return arr[arr.length - 1][0];
    });
    // Pick actual sample closest to median (avoids creating artificial blended colors)
    let best = samples[0], bestDist = Infinity;
    for (const s of samples) {
      const dist = (s[0] - med[0]) ** 2 + (s[1] - med[1]) ** 2 + (s[2] - med[2]) ** 2;
      if (dist < bestDist) { bestDist = dist; best = s; }
    }
    return best;
  }

  function mergeNearColors(imageData, delta) {
    const d = imageData.data, hist = new Map();
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      hist.set(k, (hist.get(k) || 0) + 1);
    }
    const sorted = [...hist.entries()].sort((a, b) => b[1] - a[1]);
    const centers = [], mapped = new Map();
    const maxDist2 = delta * delta;
    for (const [k] of sorted) {
      const rgb = [k >>> 16, (k >>> 8) & 255, k & 255];
      let found = null, best = maxDist2;
      for (const c of centers) {
        const dist2 = (rgb[0] - c[0]) ** 2 + (rgb[1] - c[1]) ** 2 + (rgb[2] - c[2]) ** 2;
        if (dist2 <= best) { best = dist2; found = c; }
      }
      if (!found) { found = rgb; centers.push(rgb); }
      mapped.set(k, found);
    }
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const c = mapped.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      if (c) d.set(c, i);
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
