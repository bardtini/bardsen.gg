/* ============================================================================
   Bardsen 98 SE — Classic Windows 98 5-Mode Screensaver Engine
   Zero-dependency vanilla JS:
     1. 3D Pipes (OpenGL) — True WebGL1 Blinn-Phong 3D Pipes (sspipes.scr)
        with automatic Z-sorted Canvas 2D fallback
     2. Flying Windows    — Classic Win98 waving 4-pane flags (ssflywin.scr)
     3. Mystify Your Mind — Dual bouncing neon polygons with 14-step trails
     4. 3D Starfield      — Deep-space warp streaks
     5. Bardsen 98 Bounce — Responsive beveled Win98 window with corner sparks
   ============================================================================ */
(function () {
  "use strict";

  const MODES = [
    { id: "pipes", label: "3D Pipes (OpenGL)" },
    { id: "windows", label: "Flying Windows" },
    { id: "mystify", label: "Mystify Your Mind" },
    { id: "starfield", label: "3D Starfield" },
    { id: "bounce", label: "Bardsen 98 Bounce" },
  ];

  const IDLE_TIMEOUT_MS = 180000; // 3 minutes
  const IDLE_THROTTLE_MS = 250;
  const MOUSE_WAKE_GRACE_MS = 650;
  const MOUSE_WAKE_DELTA_PX = 14;
  const SWIPE_THRESHOLD_PX = 48;
  const DOUBLE_TAP_MS = 340;
  const HINT_FADE_DELAY_MS = 2400;

  const JOINT_STYLES = [
    { id: "mixed", label: "Mixed" },
    { id: "elbows", label: "Elbows" },
    { id: "balls", label: "Ball Joints" },
  ];

  // Authentic Windows 98 / NT 4.0 OpenGL 3D Pipes (sspipes.scr) vibrant solid glossy palette
  const PIPE_PALETTE = [
    { name: "Classic Red", rgb: [0.88, 0.14, 0.14], hex: ["#ff7a7a", "#e02424", "#5c0808"] },
    { name: "Cobalt Blue", rgb: [0.14, 0.38, 0.94], hex: ["#7ca8ff", "#2461f0", "#081c5c"] },
    { name: "Kelly Green", rgb: [0.12, 0.74, 0.24], hex: ["#7aff94", "#1fbd3d", "#074a14"] },
    { name: "Bright Yellow", rgb: [0.92, 0.80, 0.10], hex: ["#fff480", "#ebcc1a", "#665504"] },
    { name: "Aqua Cyan", rgb: [0.10, 0.78, 0.84], hex: ["#80f5ff", "#1ac7d6", "#054d54"] },
    { name: "Magenta", rgb: [0.78, 0.18, 0.84], hex: ["#f28aff", "#c72ed6", "#4f0a57"] },
    { name: "Bright Orange", rgb: [0.94, 0.44, 0.10], hex: ["#ffaa6e", "#f0701a", "#662804"] },
    { name: "Silver Chrome", rgb: [0.78, 0.82, 0.86], hex: ["#f0f5fa", "#c7d1db", "#4a525c"] },
    { name: "Teal", rgb: [0.06, 0.62, 0.66], hex: ["#6ee6ed", "#0f9ea8", "#033e42"] },
    { name: "Coral Pink", rgb: [0.92, 0.32, 0.56], hex: ["#ff94be", "#eb528f", "#611333"] },
  ];

  const CANDY_CANE_COLORS = [
    { rgb: [0.94, 0.10, 0.16], hex: ["#ffffff", "#ee2233", "#6e000a"] },
    { rgb: [0.94, 0.10, 0.16], hex: ["#ffffff", "#ee2233", "#6e000a"] },
    { rgb: [0.94, 0.10, 0.16], hex: ["#ffffff", "#ee2233", "#6e000a"] },
    { rgb: [0.08, 0.72, 0.36], hex: ["#ffffff", "#12b85c", "#044d24"] },
    { rgb: [0.14, 0.44, 0.96], hex: ["#ffffff", "#2470f5", "#08246b"] },
  ];

  // 6 cardinal lattice directions + right-handed orthonormal bases (by = dir, det = +1)
  const DIRS = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  const DIR_BASES = [
    { bx: [0, 0, 1], by: [1, 0, 0], bz: [0, 1, 0] },
    { bx: [0, 0, -1], by: [-1, 0, 0], bz: [0, 1, 0] },
    { bx: [1, 0, 0], by: [0, 1, 0], bz: [0, 0, 1] },
    { bx: [1, 0, 0], by: [0, -1, 0], bz: [0, 0, -1] },
    { bx: [1, 0, 0], by: [0, 0, 1], bz: [0, -1, 0] },
    { bx: [-1, 0, 0], by: [0, 0, -1], bz: [0, -1, 0] },
  ];

  // Authentic chunky Win98 sspipes.scr proportions & wide-angle perspective constants
  const R_PIPE = 0.31;
  const R_BEND = 0.50;
  const R_BALL_JOINT = 0.43;
  const R_END_CAP = 0.43;
  const PIPE_FOV_DEG = 64;
  const PIPE_NEAR = 0.4;
  const PIPE_FAR = 90.0;

  /* ==========================================================================
     1. Minimal Column-Major Mat4 & Vec3 Math
     ========================================================================== */
  function mat4Perspective(out, fovY, aspect, near, far) {
    const f = 1.0 / Math.tan(fovY * 0.5);
    const nf = 1.0 / (near - far);
    out[0] = f / aspect;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    out[4] = 0;
    out[5] = f;
    out[6] = 0;
    out[7] = 0;
    out[8] = 0;
    out[9] = 0;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[12] = 0;
    out[13] = 0;
    out[14] = 2 * far * near * nf;
    out[15] = 0;
    return out;
  }

  function mat4LookAt(out, eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len;
    zy /= len;
    zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len;
    xy /= len;
    xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx;
    out[1] = yx;
    out[2] = zx;
    out[3] = 0;
    out[4] = xy;
    out[5] = yy;
    out[6] = zy;
    out[7] = 0;
    out[8] = xz;
    out[9] = yz;
    out[10] = zz;
    out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4Multiply(out, a, b) {
    for (let col = 0; col < 4; col++) {
      const b0 = b[col * 4];
      const b1 = b[col * 4 + 1];
      const b2 = b[col * 4 + 2];
      const b3 = b[col * 4 + 3];
      out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function cross3(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  /* ==========================================================================
     2. Procedural Unit Meshes (0 KB Assets, Verified Outward CCW Winding)
        Each unit mesh stores:
          pos: Float32Array (3 * vertCount)
          norm: Float32Array (3 * vertCount)
          uv: Float32Array (2 * vertCount)
          idx: Uint16Array (idxCount)
          vertCount, idxCount
     ========================================================================== */
  function buildUnitCylinder(radius, slices) {
    const vertCount = (slices + 1) * 2;
    const idxCount = slices * 6;
    const pos = new Float32Array(vertCount * 3);
    const norm = new Float32Array(vertCount * 3);
    const uv = new Float32Array(vertCount * 2);
    const idx = new Uint16Array(idxCount);

    let vi = 0;
    for (let j = 0; j < 2; j++) {
      const y = j;
      for (let i = 0; i <= slices; i++) {
        const u = i / slices;
        const phi = u * Math.PI * 2;
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        pos[vi * 3] = radius * c;
        pos[vi * 3 + 1] = y;
        pos[vi * 3 + 2] = radius * s;
        norm[vi * 3] = c;
        norm[vi * 3 + 1] = 0;
        norm[vi * 3 + 2] = s;
        uv[vi * 2] = u;
        uv[vi * 2 + 1] = y;
        vi++;
      }
    }

    const row = slices + 1;
    let ii = 0;
    for (let i = 0; i < slices; i++) {
      const a = i;
      const b = i + 1;
      const c = row + i;
      const d = row + i + 1;
      idx[ii++] = a;
      idx[ii++] = c;
      idx[ii++] = b;
      idx[ii++] = b;
      idx[ii++] = c;
      idx[ii++] = d;
    }

    return { pos, norm, uv, idx, vertCount, idxCount };
  }

  // Canonical quarter-torus elbow: enters at (-0.5, 0, 0) along +X, exits at (0, 0.5, 0) along +Y
  function buildQuarterTorus(tubeR, bendR, radialSlices, bendSegs, maxAngle) {
    const angleSpan = maxAngle === undefined ? Math.PI * 0.5 : maxAngle;
    const vertCount = (bendSegs + 1) * (radialSlices + 1);
    const idxCount = bendSegs * radialSlices * 6;
    const pos = new Float32Array(vertCount * 3);
    const norm = new Float32Array(vertCount * 3);
    const uv = new Float32Array(vertCount * 2);
    const idx = new Uint16Array(idxCount);

    const arcTotal = bendR * angleSpan;
    let vi = 0;
    for (let s = 0; s <= bendSegs; s++) {
      const t = s / bendSegs;
      const theta = t * angleSpan;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      const cx = -bendR + bendR * st;
      const cy = bendR - bendR * ct;
      const vCoord = t * arcTotal;

      for (let i = 0; i <= radialSlices; i++) {
        const u = i / radialSlices;
        const phi = u * Math.PI * 2;
        const cp = Math.cos(phi);
        const sp = Math.sin(phi);
        const nx = cp * st;
        const ny = -cp * ct;
        const nz = sp;
        pos[vi * 3] = cx + tubeR * nx;
        pos[vi * 3 + 1] = cy + tubeR * ny;
        pos[vi * 3 + 2] = tubeR * nz;
        norm[vi * 3] = nx;
        norm[vi * 3 + 1] = ny;
        norm[vi * 3 + 2] = nz;
        uv[vi * 2] = u;
        uv[vi * 2 + 1] = vCoord;
        vi++;
      }
    }

    const row = radialSlices + 1;
    let ii = 0;
    for (let s = 0; s < bendSegs; s++) {
      for (let i = 0; i < radialSlices; i++) {
        const a = s * row + i;
        const b = (s + 1) * row + i;
        const c = s * row + (i + 1);
        const d = (s + 1) * row + (i + 1);
        idx[ii++] = a;
        idx[ii++] = b;
        idx[ii++] = c;
        idx[ii++] = b;
        idx[ii++] = d;
        idx[ii++] = c;
      }
    }

    return { pos, norm, uv, idx, vertCount, idxCount };
  }

  function buildUnitSphere(lonSlices, latStacks) {
    const vertCount = (latStacks + 1) * (lonSlices + 1);
    const idxCount = latStacks * lonSlices * 6;
    const pos = new Float32Array(vertCount * 3);
    const norm = new Float32Array(vertCount * 3);
    const uv = new Float32Array(vertCount * 2);
    const idx = new Uint16Array(idxCount);

    let vi = 0;
    for (let lat = 0; lat <= latStacks; lat++) {
      const v = lat / latStacks;
      const theta = v * Math.PI;
      const st = Math.sin(theta);
      const ct = Math.cos(theta);
      for (let lon = 0; lon <= lonSlices; lon++) {
        const u = lon / lonSlices;
        const phi = u * Math.PI * 2;
        const nx = st * Math.cos(phi);
        const ny = ct;
        const nz = st * Math.sin(phi);
        pos[vi * 3] = nx;
        pos[vi * 3 + 1] = ny;
        pos[vi * 3 + 2] = nz;
        norm[vi * 3] = nx;
        norm[vi * 3 + 1] = ny;
        norm[vi * 3 + 2] = nz;
        uv[vi * 2] = u;
        uv[vi * 2 + 1] = v;
        vi++;
      }
    }

    const row = lonSlices + 1;
    let ii = 0;
    for (let lat = 0; lat < latStacks; lat++) {
      for (let lon = 0; lon < lonSlices; lon++) {
        const a = lat * row + lon;
        const b = a + 1;
        const c = (lat + 1) * row + lon;
        const d = c + 1;
        idx[ii++] = a;
        idx[ii++] = b;
        idx[ii++] = c;
        idx[ii++] = b;
        idx[ii++] = d;
        idx[ii++] = c;
      }
    }

    return { pos, norm, uv, idx, vertCount, idxCount };
  }

  // Procedural Utah Teapot: lathe body + domed lid + finial knob + S-curved spout + D-curved handle
  function buildUtahTeapot() {
    const posArr = [];
    const normArr = [];
    const uvArr = [];
    const idxArr = [];

    function pushVert(px, py, pz, nx, ny, nz, u, v) {
      const id = posArr.length / 3;
      posArr.push(px, py, pz);
      normArr.push(nx, ny, nz);
      uvArr.push(u, v);
      return id;
    }

    function addLathe(profile, slices) {
      const baseVert = posArr.length / 3;
      const nRings = profile.length;
      const ringNormals = [];

      for (let k = 0; k < nRings; k++) {
        const prev = profile[Math.max(0, k - 1)];
        const next = profile[Math.min(nRings - 1, k + 1)];
        const dr = next[0] - prev[0];
        const dy = next[1] - prev[1];
        let nr = dy;
        let ny = -dr;
        const len = Math.hypot(nr, ny) || 1;
        nr /= len;
        ny /= len;
        if (k === 0) {
          nr = 0;
          ny = -1;
        } else if (k === nRings - 1) {
          nr = 0;
          ny = 1;
        }
        ringNormals.push([nr, ny]);
      }

      for (let k = 0; k < nRings; k++) {
        const r = profile[k][0];
        const y = profile[k][1];
        const nr = ringNormals[k][0];
        const ny = ringNormals[k][1];
        const v = k / (nRings - 1);
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          const phi = u * Math.PI * 2;
          const c = Math.cos(phi);
          const s = Math.sin(phi);
          pushVert(r * c, y, r * s, nr * c, ny, nr * s, u, v);
        }
      }

      const row = slices + 1;
      for (let k = 0; k < nRings - 1; k++) {
        for (let i = 0; i < slices; i++) {
          const a = baseVert + k * row + i;
          const b = baseVert + (k + 1) * row + i;
          const c = baseVert + k * row + (i + 1);
          const d = baseVert + (k + 1) * row + (i + 1);
          idxArr.push(a, b, c, b, d, c);
        }
      }
    }

    function addSweptTubeXY(pts, radii, slices, capEnd) {
      const baseVert = posArr.length / 3;
      const nPts = pts.length;
      for (let k = 0; k < nPts; k++) {
        const pPrev = pts[Math.max(0, k - 1)];
        const pNext = pts[Math.min(nPts - 1, k + 1)];
        let tx = pNext[0] - pPrev[0];
        let ty = pNext[1] - pPrev[1];
        const tLen = Math.hypot(tx, ty) || 1;
        tx /= tLen;
        ty /= tLen;
        // In-plane outward normal U = (ty, -tx, 0), binormal V = (0, 0, 1)
        const ux = ty;
        const uy = -tx;
        const rad = radii[k];
        const v = k / (nPts - 1);
        for (let i = 0; i <= slices; i++) {
          const u = i / slices;
          const phi = u * Math.PI * 2;
          const cp = Math.cos(phi);
          const sp = Math.sin(phi);
          const nx = cp * ux;
          const ny = cp * uy;
          const nz = sp;
          pushVert(
            pts[k][0] + rad * nx,
            pts[k][1] + rad * ny,
            rad * nz,
            nx,
            ny,
            nz,
            u,
            v
          );
        }
      }

      const row = slices + 1;
      for (let k = 0; k < nPts - 1; k++) {
        for (let i = 0; i < slices; i++) {
          const a = baseVert + k * row + i;
          const b = baseVert + (k + 1) * row + i;
          const c = baseVert + k * row + (i + 1);
          const d = baseVert + (k + 1) * row + (i + 1);
          idxArr.push(a, b, c, b, d, c);
        }
      }

      if (capEnd) {
        const last = pts[nPts - 1];
        const prev = pts[nPts - 2];
        let tx = last[0] - prev[0];
        let ty = last[1] - prev[1];
        const tLen = Math.hypot(tx, ty) || 1;
        tx /= tLen;
        ty /= tLen;
        const centerId = pushVert(last[0], last[1], 0, tx, ty, 0, 0.5, 1.0);
        const lastRing = baseVert + (nPts - 1) * row;
        for (let i = 0; i < slices; i++) {
          idxArr.push(centerId, lastRing + i + 1, lastRing + i);
        }
      }
    }

    // Iconic pear-bellied Utah Teapot lathe profile (body + collar + domed lid + finial knob)
    const bodyProfile = [
      [0.001, -0.38],
      [0.27, -0.38],
      [0.32, -0.34],
      [0.44, -0.22],
      [0.50, -0.04],
      [0.47, 0.12],
      [0.37, 0.24],
      [0.40, 0.29],
      [0.35, 0.31],
      [0.29, 0.29],
      [0.26, 0.35],
      [0.15, 0.40],
      [0.045, 0.42],
      [0.105, 0.48],
      [0.065, 0.53],
      [0.001, 0.55],
    ];
    addLathe(bodyProfile, 16);

    // Classic S-curved Spout (+X side)
    const spoutPts = [
      [0.36, -0.15],
      [0.51, -0.12],
      [0.62, -0.02],
      [0.68, 0.12],
      [0.74, 0.25],
      [0.82, 0.32],
      [0.87, 0.34],
    ];
    const spoutRad = [0.125, 0.105, 0.088, 0.075, 0.064, 0.056, 0.062];
    addSweptTubeXY(spoutPts, spoutRad, 10, true);

    // Classic curved ear Handle (-X side)
    const handlePts = [
      [-0.36, 0.20],
      [-0.53, 0.26],
      [-0.68, 0.20],
      [-0.74, 0.05],
      [-0.69, -0.11],
      [-0.57, -0.22],
      [-0.39, -0.22],
    ];
    const handleRad = [0.062, 0.060, 0.058, 0.056, 0.056, 0.058, 0.062];
    addSweptTubeXY(handlePts, handleRad, 10, false);

    return {
      pos: new Float32Array(posArr),
      norm: new Float32Array(normArr),
      uv: new Float32Array(uvArr),
      idx: new Uint16Array(idxArr),
      vertCount: posArr.length / 3,
      idxCount: idxArr.length,
    };
  }

  // Pre-build reusable unit meshes once at module load (0 KB network assets)
  const UNIT_CYLINDER = buildUnitCylinder(R_PIPE, 20);
  const UNIT_ELBOW = buildQuarterTorus(R_PIPE, R_BEND, 18, 10, Math.PI * 0.5);
  const UNIT_SPHERE = buildUnitSphere(18, 12);
  const UNIT_TEAPOT = buildUtahTeapot();

  /* ==========================================================================
     3. Shared 3D Pipes Lattice Simulation State
        Drives BOTH WebGL1 renderer and Z-sorted Canvas 2D fallback cleanly!
     ========================================================================== */
  function createPipeSimState() {
    return {
      gx: 20,
      gy: 12,
      gz: 14,
      grid: null,
      usedCells: 0,
      totalSegments: 0,
      maxSegments: 380,
      targetPipes: 7,
      completedPipes: 0,
      spawnCooldown: 0,
      pipes: [],
      phase: "build", // "build" | "pause" | "wipe"
      phaseTimer: 0,
      jointStyleIdx: 0, // 0 = mixed, 1 = elbows, 2 = balls
      candyMode: false, // Default OFF (authentic solid glossy pipes; toggle with X)
      orbitEnabled: false,
      forceTeapot: false,
      colorDeck: [],
      lastPaletteIdx: -1,
      camAzimuth: 0,
      camElevation: 0,
      camRoll: 0,
      camDist: 10.2,
      camBaseScale: 1.0,
    };
  }

  function cellToWorld(sim, x, y, z) {
    return [
      x - (sim.gx - 1) * 0.5,
      y - (sim.gy - 1) * 0.5,
      z - (sim.gz - 1) * 0.5,
    ];
  }

  function gridIndex(sim, x, y, z) {
    return x + y * sim.gx + z * sim.gx * sim.gy;
  }

  function inGrid(sim, x, y, z) {
    return (
      x >= 0 &&
      x < sim.gx &&
      y >= 0 &&
      y < sim.gy &&
      z >= 0 &&
      z < sim.gz
    );
  }

  function refillColorDeck(sim) {
    const deck = [];
    for (let i = 0; i < PIPE_PALETTE.length; i++) deck.push(i);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    if (deck.length > 1 && deck[deck.length - 1] === sim.lastPaletteIdx) {
      const swapIdx = Math.floor(Math.random() * (deck.length - 1));
      const tmp = deck[deck.length - 1];
      deck[deck.length - 1] = deck[swapIdx];
      deck[swapIdx] = tmp;
    }
    sim.colorDeck = deck;
  }

  function pickPipeAppearance(sim) {
    if (sim.candyMode) {
      const cc =
        CANDY_CANE_COLORS[
          Math.floor(Math.random() * CANDY_CANE_COLORS.length)
        ];
      return { rgb: cc.rgb, texMode: 1.0, hex: cc.hex, paletteIdx: -1 };
    }
    if (!sim.colorDeck || sim.colorDeck.length === 0) {
      refillColorDeck(sim);
    }
    const choice = sim.colorDeck.pop();
    sim.lastPaletteIdx = choice;
    const p = PIPE_PALETTE[choice];
    return { rgb: p.rgb, texMode: 0.0, hex: p.hex, paletteIdx: choice };
  }

  function pickTurnJoint(sim) {
    if (sim.forceTeapot) {
      sim.forceTeapot = false;
      return "teapot";
    }
    if (Math.random() < 1 / 45) {
      return "teapot";
    }
    const style = JOINT_STYLES[sim.jointStyleIdx].id;
    if (style === "elbows") return "elbow";
    if (style === "balls") return "ball";
    return Math.random() < 0.62 ? "elbow" : "ball";
  }

  function getFreeNeighbors(sim, pos) {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const nx = pos[0] + DIRS[i][0];
      const ny = pos[1] + DIRS[i][1];
      const nz = pos[2] + DIRS[i][2];
      if (inGrid(sim, nx, ny, nz) && !sim.grid[gridIndex(sim, nx, ny, nz)]) {
        out.push({ dir: i, pos: [nx, ny, nz] });
      }
    }
    return out;
  }

  function computeCameraDistance(sim, aspect) {
    const fovY = (PIPE_FOV_DEG * Math.PI) / 180;
    const tanHalfY = Math.tan(fovY * 0.5);
    const tanHalfX = tanHalfY * Math.max(0.35, aspect);
    const halfX = (sim.gx - 1) * 0.5;
    const halfY = (sim.gy - 1) * 0.5;
    const halfZ = (sim.gz - 1) * 0.5;

    // Wide-angle Win98 sspipes.scr edge-to-edge framing close to the front face
    const needY = (halfY / tanHalfY) * 0.78 + halfZ * 0.35;
    const needX = (halfX / tanHalfX) * 0.66 + halfZ * 0.35;

    // Exact maximum projection of the 3D lattice box along current camera ray (prevents near-plane clipping)
    const cosEl = Math.cos(sim.camElevation);
    const dx = Math.abs(Math.sin(sim.camAzimuth) * cosEl);
    const dy = Math.abs(Math.sin(sim.camElevation));
    const dz = Math.abs(Math.cos(sim.camAzimuth) * cosEl);
    const maxProj = dx * halfX + dy * halfY + dz * halfZ;
    const safeNearDist = maxProj + R_END_CAP + PIPE_NEAR + 0.32;

    return Math.max(halfZ + 3.2, safeNearDist, Math.max(needY, needX) * sim.camBaseScale);
  }

  function computeCameraBasis(sim) {
    const cosEl = Math.cos(sim.camElevation);
    const camPos = [
      Math.sin(sim.camAzimuth) * cosEl * sim.camDist,
      Math.sin(sim.camElevation) * sim.camDist,
      Math.cos(sim.camAzimuth) * cosEl * sim.camDist,
    ];
    const fLen = Math.hypot(camPos[0], camPos[1], camPos[2]) || 1;
    const forward = [-camPos[0] / fLen, -camPos[1] / fLen, -camPos[2] / fLen];
    const rightRaw = cross3(forward, [0, 1, 0]);
    const rLen = Math.hypot(rightRaw[0], rightRaw[1], rightRaw[2]) || 1;
    const right0 = [rightRaw[0] / rLen, rightRaw[1] / rLen, rightRaw[2] / rLen];
    const up0 = cross3(right0, forward);

    // Apply subtle camera roll around forward axis
    const cr = Math.cos(sim.camRoll);
    const sr = Math.sin(sim.camRoll);
    const right = [
      right0[0] * cr + up0[0] * sr,
      right0[1] * cr + up0[1] * sr,
      right0[2] * cr + up0[2] * sr,
    ];
    const up = [
      up0[0] * cr - right0[0] * sr,
      up0[1] * cr - right0[1] * sr,
      up0[2] * cr - right0[2] * sr,
    ];
    return { camPos, right, up, forward };
  }

  function initPipeCycleState(sim, cssW, cssH) {
    const portrait = cssH > cssW;
    sim.gx = portrait ? 11 : 20;
    sim.gy = portrait ? 17 : 12;
    sim.gz = portrait ? 12 : 14;
    const totalCells = sim.gx * sim.gy * sim.gz;
    sim.grid = new Uint8Array(totalCells);
    sim.usedCells = 0;
    sim.totalSegments = 0;
    sim.maxSegments = portrait ? 280 : 380;
    sim.targetPipes = portrait
      ? 6 + Math.floor(Math.random() * 2) // 6-7 colorful pipes on portrait
      : 6 + Math.floor(Math.random() * 3); // 6-8 colorful pipes on landscape
    sim.completedPipes = 0;
    sim.spawnCooldown = 0;
    sim.pipes = [];
    sim.phase = "build";
    sim.phaseTimer = 0;
    refillColorDeck(sim);

    // Authentic Win98 sspipes.scr almost straight-on wide-angle camera with gentle randomized angle
    sim.camAzimuth = (Math.random() * 2 - 1) * 0.26; // ±15° yaw
    sim.camElevation = (Math.random() * 2 - 1) * 0.18; // ±10° elevation
    sim.camRoll = (Math.random() * 2 - 1) * 0.08; // ±4.6° roll
    sim.camBaseScale = 0.96 + Math.random() * 0.08;
    sim.camDist = computeCameraDistance(sim, cssW / Math.max(1, cssH));
  }

  function pickPipeSpawnCell(sim) {
    const total = sim.gx * sim.gy * sim.gz;
    if (sim.usedCells >= total - 4) return null;
    for (let tries = 0; tries < 100; tries++) {
      const x = Math.floor(Math.random() * sim.gx);
      const y = Math.floor(Math.random() * sim.gy);
      const z = Math.floor(Math.random() * sim.gz);
      if (sim.grid[gridIndex(sim, x, y, z)]) continue;
      const pos = [x, y, z];
      const neighbors = getFreeNeighbors(sim, pos);
      if (neighbors.length === 0) continue;
      // Prefer open starting positions on early tries so pipes make long crisp runs
      if (tries < 45 && neighbors.length < 2) continue;
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      sim.grid[gridIndex(sim, x, y, z)] = 1;
      sim.grid[gridIndex(sim, pick.pos[0], pick.pos[1], pick.pos[2])] = 1;
      sim.usedCells += 2;
      return { pos, pick };
    }
    return null;
  }

  function isCycleComplete(sim, hitCap) {
    if (hitCap) return true;
    if (sim.totalSegments >= sim.maxSegments) return true;
    if (
      sim.completedPipes >= sim.targetPipes &&
      sim.totalSegments >= Math.round(sim.maxSegments * 0.65)
    ) {
      return true;
    }
    if (sim.completedPipes >= sim.targetPipes + 2) return true;
    return false;
  }

  /* ==========================================================================
     4. True WebGL1 OpenGL 3D Pipes Renderer (Batched 2-Draw-Call VBO)
     ========================================================================== */
  const FLOATS_PER_VERT = 12; // pos(3) + norm(3) + uv(2) + color(3) + texMode(1)
  const STRIDE_BYTES = FLOATS_PER_VERT * 4; // 48 bytes
  const MAX_STATIC_VERTS = 65000; // ~3.12 MB static VBO (fits cleanly in Uint16!)
  const MAX_STATIC_INDICES = 360000;
  const MAX_DYN_VERTS = 1600;
  const MAX_DYN_INDICES = 8400;

  const PIPE_VS_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;
    attribute vec3 aColor;
    attribute float aTexMode;

    uniform mat4 uProjMat;
    uniform mat4 uViewMat;

    varying vec3 vEyePos;
    varying vec3 vEyeNormal;
    varying vec2 vUV;
    varying vec3 vColor;
    varying float vTexMode;

    void main() {
      vec4 eyePos4 = uViewMat * vec4(aPos, 1.0);
      vEyePos = eyePos4.xyz;
      vEyeNormal = (uViewMat * vec4(aNorm, 0.0)).xyz;
      vUV = aUV;
      vColor = aColor;
      vTexMode = aTexMode;
      gl_Position = uProjMat * eyePos4;
    }
  `;

  const PIPE_FS_SRC = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
    #else
      precision mediump float;
    #endif

    uniform float uDepthNear;
    uniform float uDepthFar;
    uniform float uFade;

    varying vec3 vEyePos;
    varying vec3 vEyeNormal;
    varying vec2 vUV;
    varying vec3 vColor;
    varying float vTexMode;

    void main() {
      // Authentic Windows 98 OpenGL 1.1 fixed-function eye-space lighting
      vec3 N_eye = normalize(vEyeNormal);
      vec3 V_eye = normalize(-vEyePos);
      vec3 L_eye = normalize(vec3(-0.35, 0.58, 0.74));
      vec3 L_fill = normalize(vec3(0.45, -0.55, 0.35));

      vec3 baseCol = vColor;
      if (vTexMode > 0.5) {
        // Optional Candy Cane diagonal stripes (toggled via X key; OFF by default)
        float phase = fract(vUV.x * 2.0 + vUV.y * 1.45);
        float stripe = smoothstep(0.45, 0.50, phase) * (1.0 - smoothstep(0.95, 1.00, phase));
        baseCol = mix(vec3(0.97, 0.97, 0.99), vColor, stripe);
      }

      float diff = max(dot(N_eye, L_eye), 0.0);
      float fill = max(dot(N_eye, L_fill), 0.0);
      vec3 H_eye = normalize(L_eye + V_eye);
      float spec = pow(max(dot(N_eye, H_eye), 0.0), 38.0) * 0.92;

      vec3 color = baseCol * (0.22 + diff * 0.80 + fill * 0.12) + vec3(1.0) * spec;

      // Subtle depth cue (0.76..1.0) so distant pipes stay crisp and vibrant (zero muddy fog)
      float depthT = clamp((-vEyePos.z - uDepthNear) / max(uDepthFar - uDepthNear, 0.001), 0.0, 1.0);
      color *= mix(1.0, 0.76, depthT) * uFade;

      gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
    }
  `;

  function createWebGLPipesEngine(glCanvas, sim) {
    let gl = null;
    let program = null;
    let loc = {};
    let staticVBO = null;
    let staticIBO = null;
    let dynVBO = null;
    let dynIBO = null;
    let staticVertCount = 0;
    let staticIdxCount = 0;
    let dynVertCount = 0;
    let dynIdxCount = 0;
    let contextLost = false;
    let ready = false;

    // Reusable scratch buffers for zero-GC bufferSubData uploads
    const scratchVerts = new Float32Array(1200 * FLOATS_PER_VERT);
    const scratchIdx = new Uint16Array(6000);
    const dynVertsData = new Float32Array(MAX_DYN_VERTS * FLOATS_PER_VERT);
    const dynIdxData = new Uint16Array(MAX_DYN_INDICES);

    const projMat = new Float32Array(16);
    const viewMat = new Float32Array(16);

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function initGL() {
      ready = false;
      if (!glCanvas) return false;
      try {
        gl = glCanvas.getContext("webgl", {
          antialias: true,
          alpha: false,
          depth: true,
          powerPreference: "high-performance",
        });
      } catch (_) {
        gl = null;
      }
      if (!gl || gl.isContextLost()) {
        gl = null;
        return false;
      }

      const vs = compileShader(gl.VERTEX_SHADER, PIPE_VS_SRC);
      const fs = compileShader(gl.FRAGMENT_SHADER, PIPE_FS_SRC);
      if (!vs || !fs) return false;

      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        program = null;
        return false;
      }

      loc = {
        aPos: gl.getAttribLocation(program, "aPos"),
        aNorm: gl.getAttribLocation(program, "aNorm"),
        aUV: gl.getAttribLocation(program, "aUV"),
        aColor: gl.getAttribLocation(program, "aColor"),
        aTexMode: gl.getAttribLocation(program, "aTexMode"),
        uProjMat: gl.getUniformLocation(program, "uProjMat"),
        uViewMat: gl.getUniformLocation(program, "uViewMat"),
        uDepthNear: gl.getUniformLocation(program, "uDepthNear"),
        uDepthFar: gl.getUniformLocation(program, "uDepthFar"),
        uFade: gl.getUniformLocation(program, "uFade"),
      };

      // Pre-allocate Static VBO (~3.12 MB) & IBO (~720 KB)
      staticVBO = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, staticVBO);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        MAX_STATIC_VERTS * STRIDE_BYTES,
        gl.STATIC_DRAW
      );

      staticIBO = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, staticIBO);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        MAX_STATIC_INDICES * 2,
        gl.STATIC_DRAW
      );

      // Pre-allocate Dynamic VBO & IBO for the actively growing pipe head
      dynVBO = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, dynVBO);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        MAX_DYN_VERTS * STRIDE_BYTES,
        gl.DYNAMIC_DRAW
      );

      dynIBO = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dynIBO);
      gl.bufferData(
        gl.ELEMENT_ARRAY_BUFFER,
        MAX_DYN_INDICES * 2,
        gl.DYNAMIC_DRAW
      );

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.frontFace(gl.CCW);
      gl.clearColor(0.0, 0.0, 0.0, 1.0);

      staticVertCount = 0;
      staticIdxCount = 0;
      dynVertCount = 0;
      dynIdxCount = 0;
      contextLost = false;
      ready = true;
      return true;
    }

    function bindAttribs(vbo, ibo) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      if (loc.aPos !== -1) {
        gl.enableVertexAttribArray(loc.aPos);
        gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, STRIDE_BYTES, 0);
      }
      if (loc.aNorm !== -1) {
        gl.enableVertexAttribArray(loc.aNorm);
        gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, STRIDE_BYTES, 12);
      }
      if (loc.aUV !== -1) {
        gl.enableVertexAttribArray(loc.aUV);
        gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, STRIDE_BYTES, 24);
      }
      if (loc.aColor !== -1) {
        gl.enableVertexAttribArray(loc.aColor);
        gl.vertexAttribPointer(loc.aColor, 3, gl.FLOAT, false, STRIDE_BYTES, 32);
      }
      if (loc.aTexMode !== -1) {
        gl.enableVertexAttribArray(loc.aTexMode);
        gl.vertexAttribPointer(loc.aTexMode, 1, gl.FLOAT, false, STRIDE_BYTES, 44);
      }
    }

    // Transform a unit mesh with orthonormal basis (bx, by, bz), scale (sx, sy, sz), origin, color, texMode
    function writeTransformedMesh(
      targetVerts,
      vertOffset,
      targetIdx,
      idxOffset,
      baseVertIndex,
      mesh,
      origin,
      bx,
      by,
      bz,
      sx,
      sy,
      sz,
      rgb,
      texMode,
      uvOffsetV,
      uvScaleV
    ) {
      const pos = mesh.pos;
      const norm = mesh.norm;
      const uv = mesh.uv;
      const mIdx = mesh.idx;
      const vCount = mesh.vertCount;
      const iCount = mesh.idxCount;
      const ox = origin[0];
      const oy = origin[1];
      const oz = origin[2];
      const r = rgb[0];
      const g = rgb[1];
      const b = rgb[2];
      const vScale = uvScaleV === undefined ? 1.0 : uvScaleV;
      const vOff = uvOffsetV || 0.0;

      let outV = vertOffset * FLOATS_PER_VERT;
      for (let i = 0; i < vCount; i++) {
        const px = pos[i * 3] * sx;
        const py = pos[i * 3 + 1] * sy;
        const pz = pos[i * 3 + 2] * sz;

        targetVerts[outV++] = ox + bx[0] * px + by[0] * py + bz[0] * pz;
        targetVerts[outV++] = oy + bx[1] * px + by[1] * py + bz[1] * pz;
        targetVerts[outV++] = oz + bx[2] * px + by[2] * py + bz[2] * pz;

        const nx = norm[i * 3];
        const ny = norm[i * 3 + 1];
        const nz = norm[i * 3 + 2];
        targetVerts[outV++] = bx[0] * nx + by[0] * ny + bz[0] * nz;
        targetVerts[outV++] = bx[1] * nx + by[1] * ny + bz[1] * nz;
        targetVerts[outV++] = bx[2] * nx + by[2] * ny + bz[2] * nz;

        targetVerts[outV++] = uv[i * 2];
        targetVerts[outV++] = uv[i * 2 + 1] * vScale + vOff;

        targetVerts[outV++] = r;
        targetVerts[outV++] = g;
        targetVerts[outV++] = b;
        targetVerts[outV++] = texMode;
      }

      for (let i = 0; i < iCount; i++) {
        targetIdx[idxOffset + i] = mIdx[i] + baseVertIndex;
      }
    }

    function commitStaticMesh(
      mesh,
      origin,
      bx,
      by,
      bz,
      sx,
      sy,
      sz,
      rgb,
      texMode,
      uvOffsetV,
      uvScaleV
    ) {
      if (!ready || contextLost) return false;
      if (
        staticVertCount + mesh.vertCount > MAX_STATIC_VERTS ||
        staticIdxCount + mesh.idxCount > MAX_STATIC_INDICES
      ) {
        return false;
      }

      writeTransformedMesh(
        scratchVerts,
        0,
        scratchIdx,
        0,
        staticVertCount,
        mesh,
        origin,
        bx,
        by,
        bz,
        sx,
        sy,
        sz,
        rgb,
        texMode,
        uvOffsetV,
        uvScaleV
      );

      gl.bindBuffer(gl.ARRAY_BUFFER, staticVBO);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        staticVertCount * STRIDE_BYTES,
        scratchVerts.subarray(0, mesh.vertCount * FLOATS_PER_VERT)
      );

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, staticIBO);
      gl.bufferSubData(
        gl.ELEMENT_ARRAY_BUFFER,
        staticIdxCount * 2,
        scratchIdx.subarray(0, mesh.idxCount)
      );

      staticVertCount += mesh.vertCount;
      staticIdxCount += mesh.idxCount;
      return true;
    }

    function pushDynamicMesh(
      mesh,
      origin,
      bx,
      by,
      bz,
      sx,
      sy,
      sz,
      rgb,
      texMode,
      uvOffsetV,
      uvScaleV
    ) {
      if (
        dynVertCount + mesh.vertCount > MAX_DYN_VERTS ||
        dynIdxCount + mesh.idxCount > MAX_DYN_INDICES
      ) {
        return;
      }
      writeTransformedMesh(
        dynVertsData,
        dynVertCount,
        dynIdxData,
        dynIdxCount,
        dynVertCount,
        mesh,
        origin,
        bx,
        by,
        bz,
        sx,
        sy,
        sz,
        rgb,
        texMode,
        uvOffsetV,
        uvScaleV
      );
      dynVertCount += mesh.vertCount;
      dynIdxCount += mesh.idxCount;
    }

    function commitCylinder(origin, dirIdx, len, pipe, uvStart) {
      const b = DIR_BASES[dirIdx];
      return commitStaticMesh(
        UNIT_CYLINDER,
        origin,
        b.bx,
        b.by,
        b.bz,
        1.0,
        len,
        1.0,
        pipe.rgb,
        pipe.texMode,
        uvStart,
        len
      );
    }

    function commitSphere(center, radius, pipe) {
      return commitStaticMesh(
        UNIT_SPHERE,
        center,
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        radius,
        radius,
        radius,
        pipe.rgb,
        pipe.texMode === 1.0 ? 0.0 : pipe.texMode,
        0,
        1
      );
    }

    function commitElbow(cellCenter, dirInIdx, dirOutIdx, pipe, uvStart) {
      const bx = DIRS[dirInIdx];
      const by = DIRS[dirOutIdx];
      const bz = cross3(bx, by);
      return commitStaticMesh(
        UNIT_ELBOW,
        cellCenter,
        bx,
        by,
        bz,
        1.0,
        1.0,
        1.0,
        pipe.rgb,
        pipe.texMode,
        uvStart,
        1.0
      );
    }

    function commitTeapot(cellCenter, pipe) {
      // Authentic Win98 sspipes.scr Easter egg: same solid glossy color & material as its pipe
      const yaw = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() * 2 - 1) * 0.55;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const scale = 0.95;
      return commitStaticMesh(
        UNIT_TEAPOT,
        cellCenter,
        [cy, 0, -sy],
        [0, 1, 0],
        [sy, 0, cy],
        scale,
        scale,
        scale,
        pipe.rgb,
        0.0,
        0,
        1
      );
    }

    function pushDynamicElbow(cellCenter, dirInIdx, dirOutIdx, frac, pipe, uvStart) {
      const clamped = Math.max(0.03, Math.min(1.0, frac));
      const angleSpan = clamped * Math.PI * 0.5;
      const radialSlices = 18;
      const bendSegs = Math.max(2, Math.ceil(clamped * 10));
      const vCount = (bendSegs + 1) * (radialSlices + 1);
      const iCount = bendSegs * radialSlices * 6;
      if (
        dynVertCount + vCount > MAX_DYN_VERTS ||
        dynIdxCount + iCount > MAX_DYN_INDICES
      ) {
        return;
      }

      const bx = DIRS[dirInIdx];
      const by = DIRS[dirOutIdx];
      const bz = cross3(bx, by);
      const ox = cellCenter[0];
      const oy = cellCenter[1];
      const oz = cellCenter[2];
      const r = pipe.rgb[0];
      const g = pipe.rgb[1];
      const b = pipe.rgb[2];
      const texMode = pipe.texMode;
      const baseVert = dynVertCount;
      const arcTotal = R_BEND * angleSpan;

      let outV = dynVertCount * FLOATS_PER_VERT;
      for (let s = 0; s <= bendSegs; s++) {
        const tf = s / bendSegs;
        const theta = tf * angleSpan;
        const st = Math.sin(theta);
        const ct = Math.cos(theta);
        const cx = -R_BEND + R_BEND * st;
        const cy = R_BEND - R_BEND * ct;
        const vCoord = uvStart + tf * arcTotal;

        for (let i = 0; i <= radialSlices; i++) {
          const u = i / radialSlices;
          const phi = u * Math.PI * 2;
          const cp = Math.cos(phi);
          const sp = Math.sin(phi);
          const lnx = cp * st;
          const lny = -cp * ct;
          const lnz = sp;
          const lpx = cx + R_PIPE * lnx;
          const lpy = cy + R_PIPE * lny;
          const lpz = R_PIPE * lnz;

          dynVertsData[outV++] = ox + bx[0] * lpx + by[0] * lpy + bz[0] * lpz;
          dynVertsData[outV++] = oy + bx[1] * lpx + by[1] * lpy + bz[1] * lpz;
          dynVertsData[outV++] = oz + bx[2] * lpx + by[2] * lpy + bz[2] * lpz;

          dynVertsData[outV++] = bx[0] * lnx + by[0] * lny + bz[0] * lnz;
          dynVertsData[outV++] = bx[1] * lnx + by[1] * lny + bz[1] * lnz;
          dynVertsData[outV++] = bx[2] * lnx + by[2] * lny + bz[2] * lnz;

          dynVertsData[outV++] = u;
          dynVertsData[outV++] = vCoord;

          dynVertsData[outV++] = r;
          dynVertsData[outV++] = g;
          dynVertsData[outV++] = b;
          dynVertsData[outV++] = texMode;
        }
      }

      const row = radialSlices + 1;
      let outI = dynIdxCount;
      for (let s = 0; s < bendSegs; s++) {
        for (let i = 0; i < radialSlices; i++) {
          const a = baseVert + s * row + i;
          const bv = baseVert + (s + 1) * row + i;
          const c = baseVert + s * row + (i + 1);
          const d = baseVert + (s + 1) * row + (i + 1);
          dynIdxData[outI++] = a;
          dynIdxData[outI++] = bv;
          dynIdxData[outI++] = c;
          dynIdxData[outI++] = bv;
          dynIdxData[outI++] = d;
          dynIdxData[outI++] = c;
        }
      }

      dynVertCount += vCount;
      dynIdxCount += iCount;
    }

    function spawnPipe() {
      const spawn = pickPipeSpawnCell(sim);
      if (!spawn) return null;
      const { pos, pick } = spawn;

      const app = pickPipeAppearance(sim);
      const pipe = {
        cell: pos,
        nextCell: pick.pos,
        dirIn: pick.dir,
        dirOut: pick.dir,
        kind: "start", // "start" | "straight" | "elbow" | "ball" | "teapot" | "end"
        t: 0,
        midCommitted: false,
        speed: 16.0 + Math.random() * 1.0, // snappy ~16.5 cells/sec Win98 sspipes.scr rhythm
        segments: 0,
        maxPipeSegments: 45 + Math.floor(Math.random() * 31), // 45-75 segments per pipe
        rgb: app.rgb,
        texMode: app.texMode,
        hex: app.hex,
        paletteIdx: app.paletteIdx,
        uvDist: 0,
      };

      const worldCenter = cellToWorld(sim, pos[0], pos[1], pos[2]);
      if (!commitSphere(worldCenter, R_END_CAP, pipe)) {
        return null;
      }
      sim.pipes.push(pipe);
      return pipe;
    }

    function commitMidJoint(pipe) {
      const worldP = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
      const dIn = DIRS[pipe.dirIn];
      const eIn = [
        worldP[0] - dIn[0] * 0.5,
        worldP[1] - dIn[1] * 0.5,
        worldP[2] - dIn[2] * 0.5,
      ];
      let ok = commitCylinder(eIn, pipe.dirIn, 0.5, pipe, pipe.uvDist);
      pipe.uvDist += 0.5;
      if (ok) {
        ok =
          pipe.kind === "teapot"
            ? commitTeapot(worldP, pipe)
            : commitSphere(worldP, R_BALL_JOINT, pipe);
      }
      pipe.midCommitted = true;
      return ok;
    }

    function advancePipeStep(pipe) {
      const worldP = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
      const dIn = DIRS[pipe.dirIn];
      const eIn = [
        worldP[0] - dIn[0] * 0.5,
        worldP[1] - dIn[1] * 0.5,
        worldP[2] - dIn[2] * 0.5,
      ];

      let ok = true;
      if (pipe.kind === "start") {
        ok = commitCylinder(worldP, pipe.dirOut, 0.5, pipe, pipe.uvDist);
        pipe.uvDist += 0.5;
        pipe.segments++;
        sim.totalSegments++;
      } else if (pipe.kind === "straight") {
        ok = commitCylinder(eIn, pipe.dirIn, 1.0, pipe, pipe.uvDist);
        pipe.uvDist += 1.0;
        pipe.segments++;
        sim.totalSegments++;
      } else if (pipe.kind === "elbow") {
        ok = commitElbow(worldP, pipe.dirIn, pipe.dirOut, pipe, pipe.uvDist);
        pipe.uvDist += R_BEND * Math.PI * 0.5;
        pipe.segments++;
        sim.totalSegments++;
      } else if (pipe.kind === "ball" || pipe.kind === "teapot") {
        if (!pipe.midCommitted) {
          ok = commitMidJoint(pipe);
        }
        if (ok) {
          ok = commitCylinder(worldP, pipe.dirOut, 0.5, pipe, pipe.uvDist);
          pipe.uvDist += 0.5;
        }
        pipe.segments++;
        sim.totalSegments++;
      } else if (pipe.kind === "end") {
        ok = commitCylinder(eIn, pipe.dirIn, 0.5, pipe, pipe.uvDist);
        pipe.uvDist += 0.5;
        if (ok) {
          ok = commitSphere(worldP, R_END_CAP, pipe);
        }
        pipe.segments++;
        sim.totalSegments++;
        return { done: true, vboFull: !ok };
      }

      if (!ok) {
        return { done: true, vboFull: true };
      }

      // Move into nextCell and decide its action
      pipe.cell = pipe.nextCell;
      pipe.dirIn = pipe.dirOut;
      pipe.midCommitted = false;

      const neighbors = getFreeNeighbors(sim, pipe.cell);
      if (
        !neighbors.length ||
        pipe.segments >= pipe.maxPipeSegments ||
        sim.totalSegments >= sim.maxSegments
      ) {
        pipe.kind = "end";
        pipe.nextCell = null;
        return { done: false, vboFull: false };
      }

      const straight = neighbors.find((n) => n.dir === pipe.dirIn);
      let pick;
      if (sim.forceTeapot && neighbors.some((n) => n.dir !== pipe.dirIn)) {
        const turns = neighbors.filter((n) => n.dir !== pipe.dirIn);
        pick = turns[Math.floor(Math.random() * turns.length)];
      } else if (straight && Math.random() < 0.56) {
        pick = straight;
      } else {
        pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      }

      pipe.dirOut = pick.dir;
      pipe.nextCell = pick.pos;
      sim.grid[gridIndex(sim, pick.pos[0], pick.pos[1], pick.pos[2])] = 1;
      sim.usedCells++;

      if (pipe.dirOut === pipe.dirIn) {
        pipe.kind = "straight";
      } else {
        pipe.kind = pickTurnJoint(sim);
      }

      return { done: false, vboFull: false };
    }

    function resetSculpture(cssW, cssH) {
      initPipeCycleState(sim, cssW, cssH);
      staticVertCount = 0;
      staticIdxCount = 0;
      dynVertCount = 0;
      dynIdxCount = 0;
      // Classic Win98 Multiple Pipes mode: ONE fast pipe at a time layering in the same 3D space
      spawnPipe();
    }

    function updateAndDraw(dt, cssW, cssH) {
      if (!ready || contextLost) return false;

      if (sim.orbitEnabled) {
        sim.camAzimuth += 0.24 * dt;
      }

      const aspect = cssW / Math.max(1, cssH);
      sim.camDist = computeCameraDistance(sim, aspect);

      if (sim.phase === "build") {
        let hitVboCap = false;

        if (sim.pipes.length === 0) {
          if (isCycleComplete(sim, false)) {
            sim.phase = "pause";
            sim.phaseTimer = 1.5;
          } else {
            sim.spawnCooldown -= dt;
            if (sim.spawnCooldown <= 0) {
              if (!spawnPipe()) {
                sim.phase = "pause";
                sim.phaseTimer = 1.5;
              }
            }
          }
        } else {
          for (let i = sim.pipes.length - 1; i >= 0; i--) {
            const pipe = sim.pipes[i];
            const stepDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
            pipe.t += (pipe.speed * dt) / stepDur;

            if (
              (pipe.kind === "ball" || pipe.kind === "teapot") &&
              !pipe.midCommitted &&
              pipe.t >= 0.5
            ) {
              if (!commitMidJoint(pipe)) {
                hitVboCap = true;
                break;
              }
            }

            let safety = 0;
            let pipeDone = false;
            while (pipe.t >= 1.0 && safety < 6) {
              safety++;
              const curDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
              const excessDist = (pipe.t - 1.0) * curDur;
              const res = advancePipeStep(pipe);
              if (res.vboFull) {
                hitVboCap = true;
                break;
              }
              if (res.done) {
                sim.pipes.splice(i, 1);
                sim.completedPipes++;
                sim.spawnCooldown = 0.08;
                pipeDone = true;
                break;
              }
              const nextDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
              pipe.t = excessDist / nextDur;
            }
            if (hitVboCap) break;

            if (
              !pipeDone &&
              (pipe.kind === "ball" || pipe.kind === "teapot") &&
              !pipe.midCommitted &&
              pipe.t >= 0.5
            ) {
              if (!commitMidJoint(pipe)) {
                hitVboCap = true;
                break;
              }
            }
          }

          if (hitVboCap || (sim.pipes.length === 0 && isCycleComplete(sim, false))) {
            sim.pipes = [];
            sim.phase = "pause";
            sim.phaseTimer = 1.5; // Admire the packed pipe jungle for 1.5s
          }
        }
      } else if (sim.phase === "pause") {
        sim.phaseTimer -= dt;
        if (sim.phaseTimer <= 0) {
          sim.phase = "wipe";
          sim.phaseTimer = 0;
        }
      } else if (sim.phase === "wipe") {
        sim.phaseTimer += dt / 0.45; // Crisp 0.45s fade cleanly to pure #000000
        if (sim.phaseTimer >= 1.0) {
          resetSculpture(cssW, cssH);
        }
      }

      // Build Dynamic VBO for the currently growing pipe head
      dynVertCount = 0;
      dynIdxCount = 0;
      if (sim.phase === "build") {
        for (let i = 0; i < sim.pipes.length; i++) {
          const pipe = sim.pipes[i];
          const t = Math.max(0.02, Math.min(1.0, pipe.t));
          const worldP = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
          const dIn = DIRS[pipe.dirIn];
          const eIn = [
            worldP[0] - dIn[0] * 0.5,
            worldP[1] - dIn[1] * 0.5,
            worldP[2] - dIn[2] * 0.5,
          ];

          if (pipe.kind === "start") {
            const b = DIR_BASES[pipe.dirOut];
            const len = 0.5 * t;
            pushDynamicMesh(
              UNIT_CYLINDER,
              worldP,
              b.bx,
              b.by,
              b.bz,
              1.0,
              len,
              1.0,
              pipe.rgb,
              pipe.texMode,
              pipe.uvDist,
              len
            );
          } else if (pipe.kind === "straight") {
            const b = DIR_BASES[pipe.dirIn];
            pushDynamicMesh(
              UNIT_CYLINDER,
              eIn,
              b.bx,
              b.by,
              b.bz,
              1.0,
              t,
              1.0,
              pipe.rgb,
              pipe.texMode,
              pipe.uvDist,
              t
            );
          } else if (pipe.kind === "elbow") {
            pushDynamicElbow(worldP, pipe.dirIn, pipe.dirOut, t, pipe, pipe.uvDist);
          } else if (pipe.kind === "ball" || pipe.kind === "teapot") {
            if (!pipe.midCommitted) {
              const b = DIR_BASES[pipe.dirIn];
              const len = Math.max(0.02, Math.min(0.5, t));
              pushDynamicMesh(
                UNIT_CYLINDER,
                eIn,
                b.bx,
                b.by,
                b.bz,
                1.0,
                len,
                1.0,
                pipe.rgb,
                pipe.texMode,
                pipe.uvDist,
                len
              );
            } else {
              const b = DIR_BASES[pipe.dirOut];
              const len = Math.max(0.02, t - 0.5);
              pushDynamicMesh(
                UNIT_CYLINDER,
                worldP,
                b.bx,
                b.by,
                b.bz,
                1.0,
                len,
                1.0,
                pipe.rgb,
                pipe.texMode,
                pipe.uvDist,
                len
              );
            }
          } else if (pipe.kind === "end") {
            const b = DIR_BASES[pipe.dirIn];
            const len = 0.5 * t;
            pushDynamicMesh(
              UNIT_CYLINDER,
              eIn,
              b.bx,
              b.by,
              b.bz,
              1.0,
              len,
              1.0,
              pipe.rgb,
              pipe.texMode,
              pipe.uvDist,
              len
            );
          }
        }
      }

      if (dynVertCount > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, dynVBO);
        gl.bufferSubData(
          gl.ARRAY_BUFFER,
          0,
          dynVertsData.subarray(0, dynVertCount * FLOATS_PER_VERT)
        );
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dynIBO);
        gl.bufferSubData(
          gl.ELEMENT_ARRAY_BUFFER,
          0,
          dynIdxData.subarray(0, dynIdxCount)
        );
      }

      // Compute wide-angle straight-on camera matrices (with subtle yaw, pitch, roll)
      const cam = computeCameraBasis(sim);
      mat4Perspective(projMat, (PIPE_FOV_DEG * Math.PI) / 180, aspect, PIPE_NEAR, PIPE_FAR);
      mat4LookAt(viewMat, cam.camPos, [0, 0, 0], cam.up);

      // Clear to pure OLED #000000
      gl.disable(gl.SCISSOR_TEST);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.clearColor(0.0, 0.0, 0.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const halfZ = (sim.gz - 1) * 0.5;
      const fade =
        sim.phase === "wipe"
          ? Math.max(0.0, 1.0 - Math.min(1.0, sim.phaseTimer))
          : 1.0;

      gl.useProgram(program);
      gl.uniformMatrix4fv(loc.uProjMat, false, projMat);
      gl.uniformMatrix4fv(loc.uViewMat, false, viewMat);
      gl.uniform1f(loc.uDepthNear, Math.max(0.5, sim.camDist - halfZ));
      gl.uniform1f(loc.uDepthFar, sim.camDist + halfZ);
      gl.uniform1f(loc.uFade, fade);

      // Draw Call 1: Entire static pipe sculpture
      if (staticIdxCount > 0) {
        bindAttribs(staticVBO, staticIBO);
        gl.drawElements(gl.TRIANGLES, staticIdxCount, gl.UNSIGNED_SHORT, 0);
      }

      // Draw Call 2: Actively growing pipe head
      if (dynIdxCount > 0) {
        bindAttribs(dynVBO, dynIBO);
        gl.drawElements(gl.TRIANGLES, dynIdxCount, gl.UNSIGNED_SHORT, 0);
      }

      return true;
    }

    function handleContextLost() {
      contextLost = true;
      ready = false;
    }

    function handleContextRestored(cssW, cssH) {
      if (initGL()) {
        resetSculpture(cssW, cssH);
        return true;
      }
      return false;
    }

    return {
      initGL,
      isReady: () => ready && !contextLost,
      resetSculpture,
      updateAndDraw,
      handleContextLost,
      handleContextRestored,
    };
  }

  /* ==========================================================================
     5. Z-Sorted Canvas 2D 3D Pipes Fallback (used automatically if !gl)
     ========================================================================== */
  function createCanvas2DPipesEngine(sim) {
    let items = []; // committed 3D primitives sorted back-to-front each frame

    function projectPoint(wx, wy, wz, cssW, cssH, camPos, right, up, forward) {
      const rx = wx - camPos[0];
      const ry = wy - camPos[1];
      const rz = wz - camPos[2];
      const cz = rx * forward[0] + ry * forward[1] + rz * forward[2];
      if (cz <= PIPE_NEAR) return null;
      const cx = rx * right[0] + ry * right[1] + rz * right[2];
      const cy = rx * up[0] + ry * up[1] + rz * up[2];
      const focal = cssH / (2 * Math.tan((PIPE_FOV_DEG * Math.PI) / 360));
      const scale = focal / cz;
      return {
        x: cssW * 0.5 + cx * scale,
        y: cssH * 0.5 - cy * scale,
        z: cz,
        r: Math.max(2, R_PIPE * scale),
        scale,
      };
    }

    function spawnPipe() {
      const spawn = pickPipeSpawnCell(sim);
      if (!spawn) return null;
      const { pos, pick } = spawn;

      const app = pickPipeAppearance(sim);
      const pipe = {
        cell: pos,
        nextCell: pick.pos,
        dirIn: pick.dir,
        dirOut: pick.dir,
        kind: "start",
        t: 0,
        midCommitted: false,
        speed: 16.0 + Math.random() * 1.0,
        segments: 0,
        maxPipeSegments: 45 + Math.floor(Math.random() * 31),
        rgb: app.rgb,
        texMode: app.texMode,
        hex: app.hex,
        paletteIdx: app.paletteIdx,
      };
      items.push({
        type: "sphere",
        p: cellToWorld(sim, pos[0], pos[1], pos[2]),
        rad: R_END_CAP,
        hex: pipe.hex,
      });
      sim.pipes.push(pipe);
      return pipe;
    }

    function commitMidJoint2D(pipe) {
      const wp = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
      const dIn = DIRS[pipe.dirIn];
      const eIn = [wp[0] - dIn[0] * 0.5, wp[1] - dIn[1] * 0.5, wp[2] - dIn[2] * 0.5];
      items.push({ type: "tube", a: eIn, b: wp, hex: pipe.hex, candy: pipe.texMode === 1.0 });
      if (pipe.kind === "teapot") {
        // Exact same solid glossy color as its pipe (authentic Win98 Easter egg)
        items.push({ type: "teapot", p: wp, rad: 0.50, hex: pipe.hex });
      } else {
        items.push({ type: "sphere", p: wp, rad: R_BALL_JOINT, hex: pipe.hex });
      }
      pipe.midCommitted = true;
    }

    function resetSculpture(cssW, cssH) {
      initPipeCycleState(sim, cssW, cssH);
      items = [];
      spawnPipe();
    }

    function drawSphere2D(ctx, pt, radFactor, hex, isTeapot) {
      const r = Math.max(3, pt.r * radFactor);
      const g = ctx.createRadialGradient(
        pt.x - r * 0.34,
        pt.y - r * 0.38,
        r * 0.06,
        pt.x,
        pt.y,
        r
      );
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.26, hex[0]);
      g.addColorStop(0.68, hex[1]);
      g.addColorStop(1, hex[2]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();

      if (isTeapot) {
        // Spout, handle & lid knob silhouette in exact pipe color for 2D fallback teapot
        ctx.strokeStyle = hex[0];
        ctx.lineWidth = Math.max(2, r * 0.30);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pt.x + r * 0.72, pt.y + r * 0.12);
        ctx.quadraticCurveTo(pt.x + r * 1.48, pt.y - r * 0.16, pt.x + r * 1.58, pt.y - r * 0.64);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pt.x - r * 0.96, pt.y, r * 0.50, Math.PI * 0.45, Math.PI * 1.55);
        ctx.stroke();

        ctx.fillStyle = hex[0];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - r * 1.04, r * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(pt.x - r * 0.06, pt.y - r * 1.08, r * 0.10, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawTube2D(ctx, p1, p2, hex, isCandy) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.4) return;
      let nx = -dy / len;
      let ny = dx / len;
      // Align highlight normal consistently with top-left eye-space GL_LIGHT0
      if (nx * -0.35 + ny * -0.58 < 0) {
        nx = -nx;
        ny = -ny;
      }
      const r = (p1.r + p2.r) * 0.5;
      const g = ctx.createLinearGradient(
        p1.x - nx * r,
        p1.y - ny * r,
        p1.x + nx * r,
        p1.y + ny * r
      );
      g.addColorStop(0, hex[2]);
      g.addColorStop(0.28, hex[1]);
      g.addColorStop(0.56, hex[0]);
      g.addColorStop(0.72, "#ffffff");
      g.addColorStop(0.86, hex[0]);
      g.addColorStop(1, hex[1]);
      ctx.strokeStyle = g;
      ctx.lineWidth = r * 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      if (isCandy) {
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.82)";
        ctx.lineWidth = r * 1.5;
        ctx.setLineDash([Math.max(4, r * 0.9), Math.max(4, r * 0.9)]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    function updateAndDraw(ctx, dt, cssW, cssH) {
      if (sim.orbitEnabled) sim.camAzimuth += 0.24 * dt;
      const aspect = cssW / Math.max(1, cssH);
      sim.camDist = computeCameraDistance(sim, aspect);

      if (sim.phase === "build") {
        if (sim.pipes.length === 0) {
          if (isCycleComplete(sim, false)) {
            sim.phase = "pause";
            sim.phaseTimer = 1.5;
          } else {
            sim.spawnCooldown -= dt;
            if (sim.spawnCooldown <= 0) {
              if (!spawnPipe()) {
                sim.phase = "pause";
                sim.phaseTimer = 1.5;
              }
            }
          }
        } else {
          for (let i = sim.pipes.length - 1; i >= 0; i--) {
            const pipe = sim.pipes[i];
            const stepDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
            pipe.t += (pipe.speed * dt) / stepDur;

            if (
              (pipe.kind === "ball" || pipe.kind === "teapot") &&
              !pipe.midCommitted &&
              pipe.t >= 0.5
            ) {
              commitMidJoint2D(pipe);
            }

            let safety = 0;
            let pipeDone = false;
            while (pipe.t >= 1.0 && safety < 6) {
              safety++;
              const curDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
              const excessDist = (pipe.t - 1.0) * curDur;
              const wp = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
              const dIn = DIRS[pipe.dirIn];
              const dOut = DIRS[pipe.dirOut];
              const eIn = [wp[0] - dIn[0] * 0.5, wp[1] - dIn[1] * 0.5, wp[2] - dIn[2] * 0.5];
              const eOut = [wp[0] + dOut[0] * 0.5, wp[1] + dOut[1] * 0.5, wp[2] + dOut[2] * 0.5];

              if (pipe.kind === "start") {
                items.push({ type: "tube", a: wp, b: eOut, hex: pipe.hex, candy: pipe.texMode === 1.0 });
              } else if (pipe.kind === "straight") {
                items.push({ type: "tube", a: eIn, b: eOut, hex: pipe.hex, candy: pipe.texMode === 1.0 });
              } else if (pipe.kind === "end") {
                items.push({ type: "tube", a: eIn, b: wp, hex: pipe.hex, candy: pipe.texMode === 1.0 });
                items.push({ type: "sphere", p: wp, rad: R_END_CAP, hex: pipe.hex });
                pipe.segments++;
                sim.totalSegments++;
                sim.pipes.splice(i, 1);
                sim.completedPipes++;
                sim.spawnCooldown = 0.08;
                pipeDone = true;
                break;
              } else if (pipe.kind === "ball" || pipe.kind === "teapot") {
                if (!pipe.midCommitted) {
                  commitMidJoint2D(pipe);
                }
                items.push({ type: "tube", a: wp, b: eOut, hex: pipe.hex, candy: pipe.texMode === 1.0 });
              } else {
                // Smooth 90° elbow corner
                items.push({ type: "tube", a: eIn, b: wp, hex: pipe.hex, candy: pipe.texMode === 1.0 });
                items.push({ type: "sphere", p: wp, rad: R_PIPE * 1.02, hex: pipe.hex });
                items.push({ type: "tube", a: wp, b: eOut, hex: pipe.hex, candy: pipe.texMode === 1.0 });
              }
              pipe.segments++;
              sim.totalSegments++;

              pipe.cell = pipe.nextCell;
              pipe.dirIn = pipe.dirOut;
              pipe.midCommitted = false;
              const neighbors = getFreeNeighbors(sim, pipe.cell);
              if (
                !neighbors.length ||
                pipe.segments >= pipe.maxPipeSegments ||
                sim.totalSegments >= sim.maxSegments
              ) {
                pipe.kind = "end";
                pipe.nextCell = null;
              } else {
                const straight = neighbors.find((n) => n.dir === pipe.dirIn);
                let pick;
                if (sim.forceTeapot && neighbors.some((n) => n.dir !== pipe.dirIn)) {
                  const turns = neighbors.filter((n) => n.dir !== pipe.dirIn);
                  pick = turns[Math.floor(Math.random() * turns.length)];
                } else if (straight && Math.random() < 0.56) {
                  pick = straight;
                } else {
                  pick = neighbors[Math.floor(Math.random() * neighbors.length)];
                }
                pipe.dirOut = pick.dir;
                pipe.nextCell = pick.pos;
                sim.grid[gridIndex(sim, pick.pos[0], pick.pos[1], pick.pos[2])] = 1;
                sim.usedCells++;
                pipe.kind = pipe.dirOut === pipe.dirIn ? "straight" : pickTurnJoint(sim);
              }
              const nextDur = pipe.kind === "start" || pipe.kind === "end" ? 0.5 : 1.0;
              pipe.t = excessDist / nextDur;
            }

            if (
              !pipeDone &&
              (pipe.kind === "ball" || pipe.kind === "teapot") &&
              !pipe.midCommitted &&
              pipe.t >= 0.5
            ) {
              commitMidJoint2D(pipe);
            }
          }

          if (sim.pipes.length === 0 && isCycleComplete(sim, false)) {
            sim.phase = "pause";
            sim.phaseTimer = 1.5;
          }
        }
      } else if (sim.phase === "pause") {
        sim.phaseTimer -= dt;
        if (sim.phaseTimer <= 0) {
          sim.phase = "wipe";
          sim.phaseTimer = 0;
        }
      } else if (sim.phase === "wipe") {
        sim.phaseTimer += dt / 0.45; // Crisp 0.45s fade cleanly to pure #000000
        if (sim.phaseTimer >= 1.0) {
          resetSculpture(cssW, cssH);
        }
      }

      // Pure #000000 OLED clear
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, cssW, cssH);

      // Shared straight-on wide-angle camera basis (yaw, elevation, roll)
      const { camPos, right, up, forward } = computeCameraBasis(sim);

      // Collect committed + active dynamic segments and Z-sort back-to-front
      const drawList = [];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (it.type === "tube") {
          const p1 = projectPoint(it.a[0], it.a[1], it.a[2], cssW, cssH, camPos, right, up, forward);
          const p2 = projectPoint(it.b[0], it.b[1], it.b[2], cssW, cssH, camPos, right, up, forward);
          if (p1 && p2) {
            drawList.push({ type: "tube", p1, p2, z: (p1.z + p2.z) * 0.5, hex: it.hex, candy: it.candy });
          }
        } else {
          const pt = projectPoint(it.p[0], it.p[1], it.p[2], cssW, cssH, camPos, right, up, forward);
          if (pt) {
            drawList.push({
              type: it.type,
              pt,
              z: pt.z,
              radFactor: it.rad / R_PIPE,
              hex: it.hex,
            });
          }
        }
      }

      if (sim.phase === "build") {
        for (let i = 0; i < sim.pipes.length; i++) {
          const pipe = sim.pipes[i];
          const t = Math.max(0.02, Math.min(1.0, pipe.t));
          const wp = cellToWorld(sim, pipe.cell[0], pipe.cell[1], pipe.cell[2]);
          const dIn = DIRS[pipe.dirIn];
          const dOut = DIRS[pipe.dirOut];
          const eIn = [wp[0] - dIn[0] * 0.5, wp[1] - dIn[1] * 0.5, wp[2] - dIn[2] * 0.5];
          const segsToDraw = [];

          if (pipe.kind === "start") {
            const len = 0.5 * t;
            segsToDraw.push([wp, [wp[0] + dOut[0] * len, wp[1] + dOut[1] * len, wp[2] + dOut[2] * len]]);
          } else if (pipe.kind === "straight") {
            segsToDraw.push([eIn, [eIn[0] + dIn[0] * t, eIn[1] + dIn[1] * t, eIn[2] + dIn[2] * t]]);
          } else if (pipe.kind === "end") {
            const len = 0.5 * t;
            segsToDraw.push([eIn, [eIn[0] + dIn[0] * len, eIn[1] + dIn[1] * len, eIn[2] + dIn[2] * len]]);
          } else if (pipe.kind === "ball" || pipe.kind === "teapot") {
            if (!pipe.midCommitted) {
              const len1 = Math.min(0.5, t);
              segsToDraw.push([eIn, [eIn[0] + dIn[0] * len1, eIn[1] + dIn[1] * len1, eIn[2] + dIn[2] * len1]]);
            } else {
              const len2 = Math.max(0.02, t - 0.5);
              segsToDraw.push([wp, [wp[0] + dOut[0] * len2, wp[1] + dOut[1] * len2, wp[2] + dOut[2] * len2]]);
            }
          } else {
            // Elbow cell: first half grows eIn -> wp, second half grows wp -> eOut
            const len1 = Math.min(0.5, t);
            segsToDraw.push([eIn, [eIn[0] + dIn[0] * len1, eIn[1] + dIn[1] * len1, eIn[2] + dIn[2] * len1]]);
            if (t > 0.5) {
              const len2 = t - 0.5;
              segsToDraw.push([wp, [wp[0] + dOut[0] * len2, wp[1] + dOut[1] * len2, wp[2] + dOut[2] * len2]]);
            }
          }

          for (let s = 0; s < segsToDraw.length; s++) {
            const p1 = projectPoint(
              segsToDraw[s][0][0],
              segsToDraw[s][0][1],
              segsToDraw[s][0][2],
              cssW,
              cssH,
              camPos,
              right,
              up,
              forward
            );
            const p2 = projectPoint(
              segsToDraw[s][1][0],
              segsToDraw[s][1][1],
              segsToDraw[s][1][2],
              cssW,
              cssH,
              camPos,
              right,
              up,
              forward
            );
            if (p1 && p2) {
              drawList.push({
                type: "tube",
                p1,
                p2,
                z: (p1.z + p2.z) * 0.5,
                hex: pipe.hex,
                candy: pipe.texMode === 1.0,
              });
            }
          }
        }
      }

      drawList.sort((a, b) => b.z - a.z);
      for (let i = 0; i < drawList.length; i++) {
        const d = drawList[i];
        if (d.type === "tube") {
          drawTube2D(ctx, d.p1, d.p2, d.hex, d.candy);
        } else {
          drawSphere2D(ctx, d.pt, d.radFactor, d.hex, d.type === "teapot");
        }
      }

      // Crisp 0.45s fade cleanly to pure #000000
      if (sim.phase === "wipe") {
        const p = Math.min(1.0, Math.max(0.0, sim.phaseTimer));
        ctx.fillStyle = p >= 0.98 ? "#000000" : `rgba(0, 0, 0, ${p.toFixed(3)})`;
        ctx.fillRect(0, 0, cssW, cssH);
      }
    }

    return { resetSculpture, updateAndDraw };
  }

  /* ==========================================================================
     6. Upgraded Canvas 2D Modes 2–5 (Pure #000000 OLED Clears, dt & dpr Scaled)
     ========================================================================== */
  function drawWin98Flag(ctx, cx, cy, size, wavePhase, alpha) {
    const s = Math.max(2, size);
    const pane = s * 0.44;
    const gap = Math.max(1, s * 0.085);
    const wave = s * (0.11 + Math.sin(wavePhase) * 0.045);
    const trail = Math.max(1.4, s * 0.14);

    if (alpha !== undefined && alpha < 0.99) ctx.globalAlpha = alpha;

    // Iconic Flying Windows trailing pixel-square tail
    const squares = [
      { ox: -0.96, oy: -0.68, c: "#00a4ef", sz: 0.85 },
      { ox: -0.74, oy: -0.44, c: "#ff2a1a", sz: 1.0 },
      { ox: -1.12, oy: -0.18, c: "#22dd33", sz: 0.72 },
      { ox: -0.88, oy: 0.24, c: "#22dd33", sz: 0.95 },
      { ox: -0.66, oy: 0.56, c: "#ffdd00", sz: 1.0 },
      { ox: -1.04, oy: 0.42, c: "#1a88ff", sz: 0.75 },
    ];
    for (let i = 0; i < squares.length; i++) {
      const sq = squares[i];
      const ts = trail * sq.sz;
      ctx.fillStyle = sq.c;
      ctx.fillRect(
        cx + sq.ox * s,
        cy + sq.oy * pane + Math.sin(wavePhase + i) * s * 0.02,
        ts,
        ts
      );
    }

    // Top-left pane (Red)
    ctx.fillStyle = "#ff2a1a";
    ctx.beginPath();
    ctx.moveTo(cx - pane - gap * 0.5, cy - pane - gap * 0.5 + wave);
    ctx.lineTo(cx - gap * 0.5, cy - pane - gap * 0.5);
    ctx.lineTo(cx - gap * 0.5, cy - gap * 0.5);
    ctx.lineTo(cx - pane - gap * 0.5, cy - gap * 0.5 + wave);
    ctx.closePath();
    ctx.fill();

    // Top-right pane (Green)
    ctx.fillStyle = "#22dd33";
    ctx.beginPath();
    ctx.moveTo(cx + gap * 0.5, cy - pane - gap * 0.5);
    ctx.lineTo(cx + pane + gap * 0.5, cy - pane - gap * 0.5 - wave);
    ctx.lineTo(cx + pane + gap * 0.5, cy - gap * 0.5 - wave);
    ctx.lineTo(cx + gap * 0.5, cy - gap * 0.5);
    ctx.closePath();
    ctx.fill();

    // Bottom-left pane (Blue)
    ctx.fillStyle = "#1a88ff";
    ctx.beginPath();
    ctx.moveTo(cx - pane - gap * 0.5, cy + gap * 0.5 + wave);
    ctx.lineTo(cx - gap * 0.5, cy + gap * 0.5);
    ctx.lineTo(cx - gap * 0.5, cy + pane + gap * 0.5);
    ctx.lineTo(cx - pane - gap * 0.5, cy + pane + gap * 0.5 + wave);
    ctx.closePath();
    ctx.fill();

    // Bottom-right pane (Yellow)
    ctx.fillStyle = "#ffdd00";
    ctx.beginPath();
    ctx.moveTo(cx + gap * 0.5, cy + gap * 0.5);
    ctx.lineTo(cx + pane + gap * 0.5, cy + gap * 0.5 - wave);
    ctx.lineTo(cx + pane + gap * 0.5, cy + pane + gap * 0.5 - wave);
    ctx.lineTo(cx + gap * 0.5, cy + pane + gap * 0.5);
    ctx.closePath();
    ctx.fill();

    if (alpha !== undefined && alpha < 0.99) ctx.globalAlpha = 1;
  }

  // Mode 2 state: Flying Windows
  const winFlags = Array.from({ length: 48 }, () => ({
    x: (Math.random() - 0.5) * 1450,
    y: (Math.random() - 0.5) * 950,
    z: Math.random() * 1160 + 40,
    speed: 260 + Math.random() * 210, // units/sec
    phase: Math.random() * Math.PI * 2,
  }));

  function drawFlyingWindows(ctx, dt, elapsed, w, h) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const scaleBase = Math.min(w, h) * 0.54;

    winFlags.sort((a, b) => b.z - a.z);
    for (let i = 0; i < winFlags.length; i++) {
      const f = winFlags[i];
      f.z -= f.speed * dt;
      if (f.z <= 26) {
        f.x = (Math.random() - 0.5) * 1450;
        f.y = (Math.random() - 0.5) * 950;
        f.z = 1200;
        f.phase = Math.random() * Math.PI * 2;
      }
      const k = scaleBase / f.z;
      const sx = cx + f.x * k;
      const sy = cy + f.y * k;
      const depthNorm = 1 - f.z / 1200;
      const sz = Math.max(3, depthNorm * Math.min(64, Math.max(40, Math.min(w, h) * 0.075)));
      if (sx > -90 && sx < w + 90 && sy > -90 && sy < h + 90) {
        const alpha = Math.min(1, (1200 - f.z) / 240);
        drawWin98Flag(ctx, sx, sy, sz, elapsed * 3.8 + f.phase, alpha);
      }
    }
  }

  // Mode 3 state: Mystify Your Mind
  const MYSTIFY_TRAIL_LEN = 14;
  const MYSTIFY_SNAP_INTERVAL = 1 / 36; // consistent trail spacing across 60-360 Hz
  let mystifyPolys = null;
  let mystifySnapAccum = 0;

  function initMystify(w, h) {
    const speedScale = Math.max(0.65, Math.min(1.15, Math.min(w, h) / 800));
    function makePoly(hue) {
      return {
        hue,
        trail: [],
        pts: Array.from({ length: 4 }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() < 0.5 ? -1 : 1) * (155 + Math.random() * 155) * speedScale,
          vy: (Math.random() < 0.5 ? -1 : 1) * (155 + Math.random() * 155) * speedScale,
        })),
      };
    }
    mystifyPolys = [makePoly(185), makePoly(315)];
    mystifySnapAccum = 0;
  }

  function drawMystify(ctx, dt, w, h) {
    if (!mystifyPolys) initMystify(w, h);

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    mystifySnapAccum += dt;
    const takeSnap = mystifySnapAccum >= MYSTIFY_SNAP_INTERVAL;
    if (takeSnap) {
      mystifySnapAccum %= MYSTIFY_SNAP_INTERVAL;
    }

    for (let pi = 0; pi < mystifyPolys.length; pi++) {
      const poly = mystifyPolys[pi];
      poly.hue = (poly.hue + 26 * dt) % 360;

      for (let k = 0; k < poly.pts.length; k++) {
        const p = poly.pts[k];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x <= 0 || p.x >= w) {
          p.vx = -p.vx;
          p.x = Math.max(0, Math.min(w, p.x));
        }
        if (p.y <= 0 || p.y >= h) {
          p.vy = -p.vy;
          p.y = Math.max(0, Math.min(h, p.y));
        }
      }

      if (takeSnap || poly.trail.length === 0) {
        poly.trail.push({
          hue: poly.hue,
          pts: poly.pts.map((p) => [p.x, p.y]),
        });
        if (poly.trail.length > MYSTIFY_TRAIL_LEN) poly.trail.shift();
      }

      for (let ti = 0; ti < poly.trail.length; ti++) {
        const snap = poly.trail[ti];
        const ratio = (ti + 1) / poly.trail.length;
        const alpha = ratio * ratio * 0.94;
        ctx.strokeStyle = `hsla(${snap.hue.toFixed(1)}, 100%, 60%, ${alpha.toFixed(3)})`;
        ctx.lineWidth = ti === poly.trail.length - 1 ? 2.2 : 1.15 + ratio * 0.5;
        ctx.beginPath();
        for (let i = 0; i < snap.pts.length; i++) {
          const px = snap.pts[i][0];
          const py = snap.pts[i][1];
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  // Mode 4 state: 3D Starfield (pure #000000 clears, refresh-rate-identical warp streaks)
  const STAR_TINTS = ["#ffffff", "#ffffff", "#b8ecff", "#d4f4ff", "#ffeaa8"];
  const STAR_SPEED = 540; // Z units/sec
  const STAR_STREAK_Z = 28; // fixed Z-span trail -> identical streaks at 60-360 Hz
  const stars = Array.from({ length: 280 }, () => {
    const z = Math.random() * 1160 + 40;
    return {
      x: (Math.random() - 0.5) * 1900,
      y: (Math.random() - 0.5) * 1300,
      z,
      spawnZ: z,
      pz: z,
      tint: STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)],
    };
  });

  function drawStarfield(ctx, dt, w, h) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const focal = Math.min(w, h) * 0.56;
    ctx.lineCap = "round";

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.z -= STAR_SPEED * dt;
      if (s.z <= 12) {
        s.x = (Math.random() - 0.5) * 1900;
        s.y = (Math.random() - 0.5) * 1300;
        s.z = 1200;
        s.spawnZ = 1200;
      }
      s.pz = Math.min(s.spawnZ, s.z + STAR_STREAK_Z);

      const k1 = focal / s.pz;
      const k2 = focal / s.z;
      const x1 = cx + s.x * k1;
      const y1 = cy + s.y * k1;
      const x2 = cx + s.x * k2;
      const y2 = cy + s.y * k2;

      if (
        (x1 < -40 && x2 < -40) ||
        (x1 > w + 40 && x2 > w + 40) ||
        (y1 < -40 && y2 < -40) ||
        (y1 > h + 40 && y2 > h + 40)
      ) {
        continue;
      }

      const depth = 1 - s.z / 1200;
      ctx.globalAlpha = Math.min(1, 0.18 + depth * 0.95);
      ctx.strokeStyle = s.tint;
      ctx.lineWidth = Math.max(1, depth * 3.1);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Mode 5 state: Bardsen 98 Bounce (in-memory cornerHits only — ZERO localStorage!)
  const BOUNCE_COLORS = [
    "#00ffff",
    "#ffff00",
    "#00ff66",
    "#ff66ff",
    "#ff5566",
    "#ffffff",
  ];
  let cornerHits = 0;
  let bounceState = {
    initialized: false,
    x: 120,
    y: 90,
    vx: 185,
    vy: 145,
    colorIdx: 0,
    sparks: [],
  };

  function spawnCornerSparks(sx, sy) {
    for (let i = 0; i < 30; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 260;
      bounceState.sparks.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.65 + Math.random() * 0.45,
        maxLife: 1.0,
        color: BOUNCE_COLORS[Math.floor(Math.random() * BOUNCE_COLORS.length)],
        size: 2 + Math.random() * 3,
      });
    }
  }

  function drawBounce(ctx, dt, elapsed, w, h) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, w, h);

    // Responsive sizing: Math.min(216, Math.round(w * 0.44)) on mobile/narrow viewports
    const bw = Math.max(120, Math.min(216, Math.round(w * 0.44)));
    const sc = bw / 216;
    const bh = Math.round(78 * sc);

    if (!bounceState.initialized) {
      bounceState.x = Math.max(12, Math.min(w - bw - 12, w * 0.25));
      bounceState.y = Math.max(12, Math.min(h - bh - 12, h * 0.28));
      const speedScale = Math.max(0.75, Math.min(1.0, w / 640));
      bounceState.vx = 190 * speedScale;
      bounceState.vy = 148 * speedScale;
      bounceState.initialized = true;
    }

    bounceState.x += bounceState.vx * dt;
    bounceState.y += bounceState.vy * dt;

    let hitX = false;
    let hitY = false;
    const maxX = Math.max(0, w - bw);
    const maxY = Math.max(0, h - bh);

    if (bounceState.x <= 0) {
      bounceState.x = 0;
      bounceState.vx = Math.abs(bounceState.vx);
      hitX = true;
    } else if (bounceState.x >= maxX) {
      bounceState.x = maxX;
      bounceState.vx = -Math.abs(bounceState.vx);
      hitX = true;
    }

    if (bounceState.y <= 0) {
      bounceState.y = 0;
      bounceState.vy = Math.abs(bounceState.vy);
      hitY = true;
    } else if (bounceState.y >= maxY) {
      bounceState.y = maxY;
      bounceState.vy = -Math.abs(bounceState.vy);
      hitY = true;
    }

    if (hitX || hitY) {
      bounceState.colorIdx = (bounceState.colorIdx + 1) % BOUNCE_COLORS.length;
      const nearX = bounceState.x <= 5 || bounceState.x >= maxX - 5;
      const nearY = bounceState.y <= 5 || bounceState.y >= maxY - 5;
      if ((hitX && hitY) || (hitX && nearY) || (hitY && nearX)) {
        cornerHits++;
        const cornerX = bounceState.x <= maxX * 0.5 ? 2 : w - 2;
        const cornerY = bounceState.y <= maxY * 0.5 ? 2 : h - 2;
        spawnCornerSparks(cornerX, cornerY);
        if (window.BardsenSFX && typeof window.BardsenSFX.holo === "function") {
          window.BardsenSFX.holo();
        }
      }
    }

    // Update & render corner-hit sparks
    for (let i = bounceState.sparks.length - 1; i >= 0; i--) {
      const sp = bounceState.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 240 * dt;
      sp.life -= dt;
      if (sp.life <= 0) {
        bounceState.sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      ctx.fillStyle = sp.color;
      ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
    }
    ctx.globalAlpha = 1;

    // Draw authentic mini Win98 beveled window
    const bx = Math.round(bounceState.x);
    const by = Math.round(bounceState.y);

    // Classic silver face
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(bx, by, bw, bh);

    // 3D Win98 outer bevels (light top/left, dark bottom/right)
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bx, by, bw, 2);
    ctx.fillRect(bx, by, 2, bh);
    ctx.fillStyle = "#808080";
    ctx.fillRect(bx + 1, by + bh - 2, bw - 1, 1);
    ctx.fillRect(bx + bw - 2, by + 1, 1, bh - 1);
    ctx.fillStyle = "#404040";
    ctx.fillRect(bx, by + bh - 1, bw, 1);
    ctx.fillRect(bx + bw - 1, by, 1, bh);

    // Active Win98 navy-to-teal gradient title bar
    const tbH = Math.round(20 * sc);
    const tbGrad = ctx.createLinearGradient(bx + 3, by + 3, bx + bw - 3, by + 3);
    tbGrad.addColorStop(0, "#000080");
    tbGrad.addColorStop(1, "#1084d0");
    ctx.fillStyle = tbGrad;
    ctx.fillRect(bx + 3, by + 3, bw - 6, tbH);

    // Tiny beveled title bar close button [x]
    const btnSz = Math.max(10, Math.round(13 * sc));
    const btnX = bx + bw - 5 - btnSz;
    const btnY = by + 3 + Math.round((tbH - btnSz) * 0.5);
    ctx.fillStyle = "#c0c0c0";
    ctx.fillRect(btnX, btnY, btnSz, btnSz);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(btnX, btnY, btnSz, 1);
    ctx.fillRect(btnX, btnY, 1, btnSz);
    ctx.fillStyle = "#000000";
    ctx.fillRect(btnX, btnY + btnSz - 1, btnSz, 1);
    ctx.fillRect(btnX + btnSz - 1, btnY, 1, btnSz);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = Math.max(1, 1.2 * sc);
    ctx.beginPath();
    ctx.moveTo(btnX + 3 * sc, btnY + 3 * sc);
    ctx.lineTo(btnX + btnSz - 3 * sc, btnY + btnSz - 3 * sc);
    ctx.moveTo(btnX + btnSz - 3 * sc, btnY + 3 * sc);
    ctx.lineTo(btnX + 3 * sc, btnY + btnSz - 3 * sc);
    ctx.stroke();

    // Title text
    ctx.fillStyle = "#ffffff";
    ctx.font = `bold ${Math.max(9, Math.round(11.5 * sc))}px Tahoma, sans-serif`;
    ctx.fillText("Bardsen 98 SE", bx + Math.round(8 * sc), by + Math.round(16.5 * sc));

    // Mini waving 4-pane Win98 flag icon
    drawWin98Flag(
      ctx,
      bx + Math.round(31 * sc),
      by + Math.round(49 * sc),
      Math.round(21 * sc),
      elapsed * 3.0,
      1
    );

    // Main brand & in-memory corner hit counter
    ctx.fillStyle = "#000000";
    ctx.font = `bold ${Math.max(12, Math.round(16.5 * sc))}px Consolas, monospace`;
    ctx.fillText("BARDSEN.GG", bx + Math.round(55 * sc), by + Math.round(47 * sc));

    ctx.fillStyle = "#404040";
    ctx.font = `${Math.max(9, Math.round(11 * sc))}px Tahoma, sans-serif`;
    ctx.fillText(
      `Corner hits: ${cornerHits}`,
      bx + Math.round(57 * sc),
      by + Math.round(65 * sc)
    );

    // Subtle neon accent outline shifting on every bounce
    ctx.strokeStyle = BOUNCE_COLORS[bounceState.colorIdx];
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
  }

  /* ==========================================================================
     7. Screensaver Controller, DOM Contract, Idle Timer, UX & Global API
     ========================================================================== */
  const reducedMotionMQ =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");

  // Always defaults to "pipes" on every page load/refresh (ZERO localStorage!)
  let currentMode = "pipes";
  let active = false;
  let rafId = null;
  let lastFrameTime = 0;
  let elapsedTime = 0;
  let activatedAt = 0;
  let lastMouse = null;
  let lastTouchTime = 0;
  let hintTimer = null;
  let idleTimer = null;
  let lastIdleReset = 0;
  let activeDrawMode = null;
  let cssW = window.innerWidth || 1280;
  let cssH = window.innerHeight || 720;
  let lastOrientationPortrait = cssH > cssW;

  // Touch state for swipe & double-tap wake
  let touchStart = null;
  let lastTap = { time: 0, x: 0, y: 0 };

  // DOM references (bound cleanly on init / lazily if needed)
  let overlay = null;
  let glCanvas = null;
  let canvas2d = null;
  let ctx2d = null;
  let hud = null;
  let hintEl = null;
  let prevBtn = null;
  let nextBtn = null;
  let wakeBtn = null;
  let listenersBound = false;

  const pipeSim = createPipeSimState();
  let glPipes = null;
  let glInitAttempted = false;
  const fallbackPipes = createCanvas2DPipesEngine(pipeSim);
  let useWebGLForPipes = false;

  function ensureGLReady() {
    if (glInitAttempted) return useWebGLForPipes;
    glInitAttempted = true;
    if (!glCanvas) {
      useWebGLForPipes = false;
      return false;
    }
    glCanvas.hidden = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    glCanvas.width = Math.max(1, Math.round((window.innerWidth || 1280) * dpr));
    glCanvas.height = Math.max(1, Math.round((window.innerHeight || 720) * dpr));

    glPipes = createWebGLPipesEngine(glCanvas, pipeSim);
    useWebGLForPipes = glPipes.initGL();

    glCanvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (glPipes) glPipes.handleContextLost();
      useWebGLForPipes = false;
      if (active && currentMode === "pipes") {
        syncActiveCanvas();
        fallbackPipes.resetSculpture(cssW, cssH);
        updateHint("WebGL lost — 2D fallback");
      }
    });

    glCanvas.addEventListener("webglcontextrestored", () => {
      if (glPipes && glPipes.handleContextRestored(cssW, cssH)) {
        useWebGLForPipes = true;
        if (active && currentMode === "pipes") {
          syncActiveCanvas();
          updateHint();
        }
      }
    });

    return useWebGLForPipes;
  }

  function resolveDom() {
    overlay = overlay || document.getElementById("screensaver-overlay");
    glCanvas = glCanvas || document.getElementById("screensaver-gl-canvas");
    canvas2d = canvas2d || document.getElementById("screensaver-canvas");
    hud = hud || document.getElementById("screensaver-hud");
    hintEl = hintEl || document.getElementById("screensaver-hint");
    prevBtn = prevBtn || document.getElementById("ss-prev-btn");
    nextBtn = nextBtn || document.getElementById("ss-next-btn");
    wakeBtn = wakeBtn || document.getElementById("ss-wake-btn");

    if (canvas2d && !ctx2d) {
      ctx2d = canvas2d.getContext("2d", { alpha: false });
    }
    if (overlay) {
      overlay.style.touchAction = "none";
    }
    if (glCanvas) glCanvas.style.touchAction = "none";
    if (canvas2d) canvas2d.style.touchAction = "none";

    if (overlay && !listenersBound) {
      bindOverlayListeners();
      listenersBound = true;
    }
  }

  function isInsideHud(target) {
    return Boolean(hud && target && hud.contains(target));
  }

  function isTouchViewport() {
    return (
      window.innerWidth < 700 ||
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
    );
  }

  function revealHud() {
    const target = hud || hintEl;
    if (!target) return;
    target.style.opacity = "1";
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      if (active) {
        target.style.opacity = "0";
      }
    }, HINT_FADE_DELAY_MS);
  }

  function updateHint(flashMessage) {
    resolveDom();
    if (!hintEl) return;
    const idx = MODES.findIndex((m) => m.id === currentMode);
    const meta = MODES[idx] || MODES[0];
    const modeTitle =
      currentMode === "pipes" && !useWebGLForPipes
        ? "3D PIPES (2D FALLBACK)"
        : meta.label.toUpperCase();

    if (flashMessage) {
      hintEl.textContent = `[${idx + 1}/${MODES.length}] ${modeTitle} · ${flashMessage}`;
    } else if (isTouchViewport()) {
      hintEl.textContent = `[${idx + 1}/${MODES.length}] ${modeTitle} · Swipe · Double-tap to wake`;
    } else if (currentMode === "pipes") {
      hintEl.textContent = `[${idx + 1}/${MODES.length}] ${modeTitle} · Space/1-5 Mode · T Teapot · J Joint · X Candy · C Orbit · Esc Wake`;
    } else {
      hintEl.textContent = `[${idx + 1}/${MODES.length}] ${modeTitle} · Space or 1-5 to switch · Move mouse or Esc to wake`;
    }
    revealHud();
  }

  function syncActiveCanvas() {
    if (currentMode === "pipes") {
      ensureGLReady();
    }
    const showGL = currentMode === "pipes" && useWebGLForPipes && glCanvas;
    if (glCanvas) glCanvas.hidden = !showGL;
    if (canvas2d) canvas2d.hidden = Boolean(showGL);
  }

  function resizeCanvases(forceResetPipes) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssW = Math.max(1, window.innerWidth);
    cssH = Math.max(1, window.innerHeight);
    const pixW = Math.round(cssW * dpr);
    const pixH = Math.round(cssH * dpr);

    if (glCanvas) {
      if (glCanvas.width !== pixW || glCanvas.height !== pixH) {
        glCanvas.width = pixW;
        glCanvas.height = pixH;
      }
    }
    if (canvas2d) {
      if (canvas2d.width !== pixW || canvas2d.height !== pixH) {
        canvas2d.width = pixW;
        canvas2d.height = pixH;
      }
      if (ctx2d) {
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    const nowPortrait = cssH > cssW;
    if (currentMode === "pipes" && (forceResetPipes || nowPortrait !== lastOrientationPortrait)) {
      if (useWebGLForPipes && glPipes && glPipes.isReady()) {
        glPipes.resetSculpture(cssW, cssH);
      } else {
        fallbackPipes.resetSculpture(cssW, cssH);
      }
    }
    if (currentMode === "mystify" && mystifyPolys) {
      for (let i = 0; i < mystifyPolys.length; i++) {
        const pts = mystifyPolys[i].pts;
        for (let k = 0; k < pts.length; k++) {
          pts[k].x = Math.max(0, Math.min(cssW, pts[k].x));
          pts[k].y = Math.max(0, Math.min(cssH, pts[k].y));
        }
      }
    }
    lastOrientationPortrait = nowPortrait;
  }

  function onResize() {
    if (!active) return;
    resizeCanvases(false);
  }

  function frame(now) {
    if (!active) return;
    if (document.hidden) {
      rafId = null;
      return;
    }

    const dt = lastFrameTime
      ? Math.min(0.05, Math.max(0.0005, (now - lastFrameTime) / 1000))
      : 1 / 60;
    lastFrameTime = now;
    elapsedTime += dt;

    if (activeDrawMode !== currentMode) {
      activeDrawMode = currentMode;
      syncActiveCanvas();
      resizeCanvases(currentMode === "pipes");
      if (currentMode === "mystify") {
        initMystify(cssW, cssH);
      } else if (currentMode === "bounce") {
        bounceState.initialized = false;
        bounceState.sparks = [];
      }
      if (ctx2d && (!useWebGLForPipes || currentMode !== "pipes")) {
        ctx2d.fillStyle = "#000000";
        ctx2d.fillRect(0, 0, cssW, cssH);
      }
    }

    if (currentMode === "pipes") {
      if (useWebGLForPipes && glPipes && glPipes.isReady()) {
        const ok = glPipes.updateAndDraw(dt, cssW, cssH);
        if (!ok) {
          useWebGLForPipes = false;
          syncActiveCanvas();
          fallbackPipes.resetSculpture(cssW, cssH);
        }
      } else if (ctx2d) {
        fallbackPipes.updateAndDraw(ctx2d, dt, cssW, cssH);
      }
    } else if (ctx2d) {
      if (currentMode === "windows") {
        drawFlyingWindows(ctx2d, dt, elapsedTime, cssW, cssH);
      } else if (currentMode === "mystify") {
        drawMystify(ctx2d, dt, cssW, cssH);
      } else if (currentMode === "starfield") {
        drawStarfield(ctx2d, dt, cssW, cssH);
      } else {
        drawBounce(ctx2d, dt, elapsedTime, cssW, cssH);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function canAutoStart() {
    if (document.visibilityState !== "visible") return false;
    if (active) return false;
    const bsod = document.getElementById("bsod-overlay");
    if (bsod && !bsod.hidden) return false;
    const boot = document.getElementById("boot-overlay");
    if (boot && !boot.hidden) return false;
    return true;
  }

  function scheduleIdleTimer(force) {
    const now = performance.now();
    if (!force && idleTimer !== null && now - lastIdleReset < IDLE_THROTTLE_MS) {
      return;
    }
    lastIdleReset = now;
    clearTimeout(idleTimer);
    idleTimer = null;

    if (reducedMotionMQ && reducedMotionMQ.matches) return;

    idleTimer = setTimeout(() => {
      idleTimer = null;
      if (canAutoStart()) {
        start();
      }
    }, IDLE_TIMEOUT_MS);
  }

  function resetIdleTimer() {
    scheduleIdleTimer(false);
  }

  function isActive() {
    return Boolean(active && overlay && !overlay.hidden);
  }

  function start(modeId) {
    resolveDom();
    if (!overlay) return;

    if (modeId && MODES.some((m) => m.id === modeId)) {
      currentMode = modeId;
    }

    if (window.BardsenUI && typeof window.BardsenUI.closeAllPopups === "function") {
      window.BardsenUI.closeAllPopups();
    }

    clearTimeout(idleTimer);
    idleTimer = null;

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    active = true;
    overlay.hidden = false;
    activatedAt = performance.now();
    lastFrameTime = 0;
    lastMouse = null;
    activeDrawMode = null;

    syncActiveCanvas();
    resizeCanvases(true);
    updateHint();

    window.removeEventListener("resize", onResize);
    window.addEventListener("resize", onResize);
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    if (!active && (!overlay || overlay.hidden)) return;
    active = false;
    if (
      overlay &&
      document.activeElement &&
      overlay.contains(document.activeElement) &&
      typeof document.activeElement.blur === "function"
    ) {
      document.activeElement.blur();
    }
    if (overlay) overlay.hidden = true;
    if (glCanvas) glCanvas.hidden = true;
    if (canvas2d) canvas2d.hidden = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    clearTimeout(hintTimer);
    hintTimer = null;
    window.removeEventListener("resize", onResize);
    touchStart = null;
    lastTap.time = 0;
    scheduleIdleTimer(true);
  }

  function setMode(modeId) {
    if (!MODES.some((m) => m.id === modeId)) return;
    currentMode = modeId;
    if (active) {
      activeDrawMode = null;
      syncActiveCanvas();
      updateHint();
    }
  }

  function cycleMode(dir) {
    const step = dir < 0 ? -1 : 1;
    const idx = MODES.findIndex((m) => m.id === currentMode);
    const nextIdx = (idx + step + MODES.length) % MODES.length;
    setMode(MODES[nextIdx].id);
  }

  function bindOverlayListeners() {
    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        cycleMode(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        cycleMode(1);
      });
    }
    if (wakeBtn) {
      wakeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        stop();
      });
    }
    if (hud) {
      hud.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        revealHud();
      });
      hud.addEventListener("mouseenter", revealHud);
    }

    // Desktop mousemove wake (> 14px after 650ms grace, ignored over HUD or right after touch)
    overlay.addEventListener("mousemove", (e) => {
      if (!active) return;
      const now = performance.now();
      if (now - lastTouchTime < 800) return;
      if (now - activatedAt < MOUSE_WAKE_GRACE_MS) return;
      if (isInsideHud(e.target)) {
        revealHud();
        return;
      }
      if (!lastMouse) {
        lastMouse = { x: e.clientX, y: e.clientY };
        return;
      }
      if (
        Math.hypot(e.clientX - lastMouse.x, e.clientY - lastMouse.y) >
        MOUSE_WAKE_DELTA_PX
      ) {
        stop();
      }
    });

    // Desktop mousedown outside #screensaver-hud wakes cleanly
    overlay.addEventListener("mousedown", (e) => {
      if (!active) return;
      const now = performance.now();
      if (now - lastTouchTime < 800) return;
      if (isInsideHud(e.target)) return;
      stop();
    });

    // Mobile touch handling: horizontal swipe (> 48px) cycles mode, double-tap wakes
    overlay.addEventListener(
      "touchstart",
      (e) => {
        if (!active) return;
        lastTouchTime = performance.now();
        if (isInsideHud(e.target)) {
          revealHud();
          return;
        }
        if (e.touches.length !== 1) {
          touchStart = null;
          return;
        }
        const t = e.touches[0];
        touchStart = { x: t.clientX, y: t.clientY, time: performance.now() };
      },
      { passive: true }
    );

    overlay.addEventListener(
      "touchmove",
      (e) => {
        if (!active) return;
        if (!isInsideHud(e.target)) {
          e.preventDefault();
        }
      },
      { passive: false }
    );

    overlay.addEventListener(
      "touchend",
      (e) => {
        if (!active) return;
        lastTouchTime = performance.now();
        if (isInsideHud(e.target) || !touchStart) {
          touchStart = null;
          return;
        }
        const t = e.changedTouches[0];
        if (!t) {
          touchStart = null;
          return;
        }
        const now = performance.now();
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        const elapsed = now - touchStart.time;
        touchStart = null;

        if (
          Math.abs(dx) > SWIPE_THRESHOLD_PX &&
          Math.abs(dx) > Math.abs(dy) * 1.15
        ) {
          lastTap.time = 0;
          cycleMode(dx < 0 ? 1 : -1);
          return;
        }

        if (Math.hypot(dx, dy) < 24 && elapsed < 350) {
          if (
            now - lastTap.time < DOUBLE_TAP_MS &&
            Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 56
          ) {
            lastTap.time = 0;
            stop();
          } else {
            lastTap = { time: now, x: t.clientX, y: t.clientY };
            revealHud();
          }
        }
      },
      { passive: true }
    );
  }

  // Global keyboard handler (capture phase so Escape wakes cleanly without leaking to desktop)
  document.addEventListener(
    "keydown",
    (e) => {
      if (!isActive()) return;
      const bsod = document.getElementById("bsod-overlay");
      if (bsod && !bsod.hidden) return;

      // Ignore standalone modifier presses so Shift+T / Shift+J / Shift+C / Shift+X work cleanly
      if (
        e.key === "Shift" ||
        e.key === "Control" ||
        e.key === "Alt" ||
        e.key === "Meta"
      ) {
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();

      if (e.key === " " || e.code === "Space") {
        cycleMode(1);
      } else if (/^[1-5]$/.test(e.key)) {
        const target = MODES[parseInt(e.key, 10) - 1];
        if (target) setMode(target.id);
      } else if (e.key === "t" || e.key === "T") {
        pipeSim.forceTeapot = true;
        if (currentMode === "pipes") {
          updateHint("Utah Teapot queued for next turn!");
        }
      } else if (e.key === "j" || e.key === "J") {
        pipeSim.jointStyleIdx = (pipeSim.jointStyleIdx + 1) % JOINT_STYLES.length;
        if (currentMode === "pipes") {
          updateHint(`Joints: ${JOINT_STYLES[pipeSim.jointStyleIdx].label}`);
        }
      } else if (e.key === "x" || e.key === "X") {
        pipeSim.candyMode = !pipeSim.candyMode;
        if (currentMode === "pipes") {
          updateHint(`Candy Cane: ${pipeSim.candyMode ? "ON (next pipe)" : "OFF (solid glossy)"}`);
        }
      } else if (e.key === "c" || e.key === "C") {
        pipeSim.orbitEnabled = !pipeSim.orbitEnabled;
        if (currentMode === "pipes") {
          updateHint(`Camera Orbit: ${pipeSim.orbitEnabled ? "ON" : "OFF"}`);
        }
      } else {
        stop();
      }
    },
    true
  );

  // Pause cleanly when tab is hidden, resume smoothly when visible again
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (active && !rafId) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(frame);
    } else if (!active) {
      scheduleIdleTimer(true);
    }
  });

  // Throttled user-activity listeners for idle timer
  ["mousemove", "mousedown", "keydown", "touchstart", "wheel"].forEach((ev) => {
    document.addEventListener(ev, resetIdleTimer, { passive: true });
  });

  if (reducedMotionMQ && typeof reducedMotionMQ.addEventListener === "function") {
    reducedMotionMQ.addEventListener("change", () => scheduleIdleTimer(true));
  }

  // Expose exact global API synchronously
  window.BardsenScreensaver = {
    MODES,
    start,
    stop,
    setMode,
    cycleMode,
    isActive,
    resetIdleTimer,
  };

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => {
        resolveDom();
        scheduleIdleTimer(true);
      },
      { once: true }
    );
  } else {
    resolveDom();
    scheduleIdleTimer(true);
  }
})();
