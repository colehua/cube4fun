// =========================================================================
// ⛏️ CUBECRAFT 3D — REAL-TIME FIRST-PERSON 3D VOXEL SANDBOX (PACK K)
// Pure zero-dependency WebGL 3D Minecraft-style voxel engine:
// - Procedural 16x16 pixel-art texture atlas (12 distinct voxel block types)
// - 36x18x36 braided hills, sandy lake, oak trees, starter cabin & Diamond Ore
// - Amanatides & Woo 3D DDA voxel raycasting + 3D selection wireframe
// - Creative Mode (unlimited blocks + Fly) & Survival Mode (3D Cube Zombies!)
// - Wandering 3D Cube Sheep, drifting blocky clouds, Day/Night toggle
// - Pointer Lock + Drag-to-Look + WASD/Arrows + Mobile Virtual Joystick & Buttons
// - Save / Load World persistence + Cube4Fun Coin rewards for mining Diamond Ore!
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    const H_API = Extra && Extra.helpers;

    const SX = 36, SY = 18, SZ = 36;
    const SAVE_KEY = 'cube_cubecraft_world_v1';
    const BEST_KEY = 'cube_cubecraft_best';

    // Block types (0 = Air)
    // atlas indices: 0=grassTop, 1=grassSide, 2=dirt, 3=stone, 4=woodSide, 5=woodTop,
    //                6=leaves, 7=planks, 8=sand, 9=water, 10=brick, 11=glass, 12=glow, 13=diamond
    const BLOCKS = [
        null,
        { id: 1,  name: 'Grass',        icon: '🟩', top: 0,  side: 1,  bot: 2,  transparent: false, color: '#4ade80' },
        { id: 2,  name: 'Dirt',         icon: '🟫', top: 2,  side: 2,  bot: 2,  transparent: false, color: '#a16207' },
        { id: 3,  name: 'Stone',        icon: '🪨', top: 3,  side: 3,  bot: 3,  transparent: false, color: '#94a3b8' },
        { id: 4,  name: 'Oak Log',      icon: '🪵', top: 5,  side: 4,  bot: 5,  transparent: false, color: '#92400e' },
        { id: 5,  name: 'Leaves',       icon: '🌿', top: 6,  side: 6,  bot: 6,  transparent: false, color: '#22c55e' },
        { id: 6,  name: 'Planks',       icon: '🧱', top: 7,  side: 7,  bot: 7,  transparent: false, color: '#d97706' },
        { id: 7,  name: 'Sand',         icon: '🟨', top: 8,  side: 8,  bot: 8,  transparent: false, color: '#fde047' },
        { id: 8,  name: 'Water',        icon: '🟦', top: 9,  side: 9,  bot: 9,  transparent: true,  color: '#38bdf8' },
        { id: 9,  name: 'Bricks',       icon: '🟥', top: 10, side: 10, bot: 10, transparent: false, color: '#dc2626' },
        { id: 10, name: 'Glass',        icon: '🪟', top: 11, side: 11, bot: 11, transparent: true,  color: '#bae6fd' },
        { id: 11, name: 'Glowstone',    icon: '💡', top: 12, side: 12, bot: 12, transparent: false, color: '#facc15', emissive: true },
        { id: 12, name: 'Diamond Cube', icon: '💎', top: 13, side: 13, bot: 13, transparent: false, color: '#22d3ee', emissive: true }
    ];

    const HOTBAR_IDS = [1, 3, 6, 4, 9, 10, 11, 7, 12];
    const ATLAS_TILES = 14;

    // -------------------------------------------------------------------------
    // 1. PROCEDURAL 16x16 MINECRAFT-STYLE PIXEL ART TEXTURE ATLAS
    // -------------------------------------------------------------------------
    function buildTextureAtlasCanvas() {
        const c = document.createElement('canvas');
        c.width = ATLAS_TILES * 16;
        c.height = 16;
        const g = c.getContext('2d');

        function noise(x, y, seed) {
            const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
            return n - Math.floor(n);
        }

        function fillTile(tileIdx, fn) {
            const ox = tileIdx * 16;
            for (let y = 0; y < 16; y++) {
                for (let x = 0; x < 16; x++) {
                    g.fillStyle = fn(x, y, noise(x, y, tileIdx + 1));
                    g.fillRect(ox + x, y, 1, 1);
                }
            }
        }

        // 0: Grass Top
        fillTile(0, (x, y, n) => n < 0.25 ? '#2ea843' : (n < 0.65 ? '#48c759' : '#6be068'));
        // 1: Grass Side (green fringe over dirt)
        fillTile(1, (x, y, n) => {
            const edge = 3 + ((x * 5 + 3) % 3);
            if (y < edge) return n < 0.4 ? '#35b44b' : '#58d663';
            return n < 0.28 ? '#6d4426' : (n < 0.72 ? '#875734' : '#9c6740');
        });
        // 2: Dirt
        fillTile(2, (x, y, n) => n < 0.25 ? '#664023' : (n < 0.72 ? '#855634' : '#9e6b43'));
        // 3: Stone / Cobble
        fillTile(3, (x, y, n) => {
            if (y % 5 === 0 || (x + Math.floor(y / 5) * 4) % 7 === 0) return '#5c6675';
            return n < 0.3 ? '#778394' : (n < 0.75 ? '#8f9bad' : '#aab6c7');
        });
        // 4: Oak Wood Side
        fillTile(4, (x, y, n) => (x % 4 === 0) ? '#543318' : (n < 0.45 ? '#714724' : '#85562e'));
        // 5: Oak Wood Top (rings)
        fillTile(5, (x, y) => {
            const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
            if (d > 6.4) return '#59371b';
            return Math.floor(d) % 2 === 0 ? '#c79a61' : '#a87c47';
        });
        // 6: Oak Leaves
        fillTile(6, (x, y, n) => n < 0.24 ? '#156129' : (n < 0.62 ? '#228b3b' : '#3ec458'));
        // 7: Wood Planks
        fillTile(7, (x, y, n) => {
            if (y % 4 === 0) return '#7d5227';
            if ((x + Math.floor(y / 4) * 7) % 12 === 0) return '#8d5d2d';
            return n < 0.4 ? '#be894b' : '#d29c5c';
        });
        // 8: Sand
        fillTile(8, (x, y, n) => n < 0.25 ? '#d9bf77' : (n < 0.75 ? '#eed68d' : '#faeaab'));
        // 9: Water
        fillTile(9, (x, y, n) => ((x + y * 2) % 7 === 0) ? '#7dd3fc' : (n < 0.5 ? '#0284c7' : '#0ea5e9'));
        // 10: Brick
        fillTile(10, (x, y, n) => {
            if (y % 4 === 0) return '#cbd5e1';
            const off = Math.floor(y / 4) % 2 === 0 ? 0 : 4;
            if ((x + off) % 8 === 0) return '#cbd5e1';
            return n < 0.4 ? '#9f3329' : '#c04438';
        });
        // 11: Glass
        fillTile(11, (x, y) => {
            if (x === 0 || y === 0 || x === 15 || y === 15) return '#e0f2fe';
            if ((x + y === 7 || x + y === 8 || x + y === 22) && x > 2 && x < 13) return '#ffffff';
            return '#7dd3fc';
        });
        // 12: Glowstone
        fillTile(12, (x, y, n) => {
            if (x === 0 || y === 0 || x === 15 || y === 15) return '#b45309';
            return n < 0.28 ? '#f59e0b' : (n < 0.68 ? '#fde047' : '#fef9c3');
        });
        // 13: Diamond / Rubik's Cube Ore!
        fillTile(13, (x, y, n) => {
            const gem = (x >= 3 && x <= 5 && y >= 3 && y <= 5) || (x >= 10 && x <= 12 && y >= 4 && y <= 6) ||
                        (x >= 5 && x <= 8 && y >= 9 && y <= 12) || (x >= 11 && x <= 13 && y >= 11 && y <= 13);
            if (gem) return (x + y) % 2 === 0 ? '#22d3ee' : '#a5f3fc';
            return n < 0.35 ? '#64748b' : '#8593a6';
        });
        return c;
    }

    // -------------------------------------------------------------------------
    // 2. COMPACT 4x4 MATRIX MATH (COLUMN-MAJOR FOR WEBGL)
    // -------------------------------------------------------------------------
    function mat4Perspective(fovRad, aspect, near, far) {
        const f = 1.0 / Math.tan(fovRad / 2);
        const nf = 1 / (near - far);
        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, -1,
            0, 0, 2 * far * near * nf, 0
        ]);
    }

    function mat4ViewFPS(px, py, pz, yaw, pitch) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        // Orthonormal right-handed basis matching lookDir = (-sy*cp, sp, -cy*cp)
        const rx = cy, ry = 0, rz = -sy;
        const ux = sy * sp, uy = cp, uz = cy * sp;
        const bx = sy * cp, by = -sp, bz = cy * cp;
        return new Float32Array([
            rx, ux, bx, 0,
            ry, uy, by, 0,
            rz, uz, bz, 0,
            -(rx * px + ry * py + rz * pz),
            -(ux * px + uy * py + uz * pz),
            -(bx * px + by * py + bz * pz),
            1
        ]);
    }

    // -------------------------------------------------------------------------
    // 3. VOXEL WORLD DATA + PROCEDURAL TERRAIN GENERATOR
    // -------------------------------------------------------------------------
    function createWorldData(seedVal) {
        const vox = new Uint8Array(SX * SY * SZ);
        const idx = (x, y, z) => (y * SZ + z) * SX + x;
        const inB = (x, y, z) => x >= 0 && x < SX && y >= 0 && y < SY && z >= 0 && z < SZ;
        const get = (x, y, z) => inB(x, y, z) ? vox[idx(x, y, z)] : 0;
        const set = (x, y, z, id) => { if (inB(x, y, z)) vox[idx(x, y, z)] = id; };

        const seed = seedVal || Math.floor(Math.random() * 9999);
        const WATER_Y = 4;

        for (let z = 0; z < SZ; z++) {
            for (let x = 0; x < SX; x++) {
                const hRaw = 5.4
                    + Math.sin((x + seed * 0.3) * 0.19) * 2.2
                    + Math.cos((z + seed * 0.7) * 0.21) * 2.0
                    + Math.sin((x + z) * 0.11 + seed) * 1.4;
                // Carve a scenic central pond near (22, 17)
                const pondDist = Math.hypot(x - 22, z - 17);
                let h = Math.round(hRaw - (pondDist < 6.5 ? (6.5 - pondDist) * 0.65 : 0));
                h = Math.max(2, Math.min(11, h));

                // Flatten starter courtyard around (12, 18) for a clean cabin + spawn!
                if (x >= 9 && x <= 15 && z >= 15 && z <= 21) h = 6;

                for (let y = 0; y <= h; y++) {
                    if (y === 0) set(x, y, z, 3); // solid stone bedrock
                    else if (y < h - 2) {
                        const oreHash = Math.sin(x * 19.1 + y * 47.3 + z * 83.7 + seed) * 43758.5;
                        const r = oreHash - Math.floor(oreHash);
                        set(x, y, z, r < 0.08 ? 12 : 3);
                    } else if (y < h) {
                        set(x, y, z, h <= WATER_Y + 1 ? 7 : 2);
                    } else {
                        set(x, y, z, h <= WATER_Y + 1 ? 7 : 1);
                    }
                }
                if (h < WATER_Y) {
                    for (let y = h + 1; y <= WATER_Y; y++) set(x, y, z, 8);
                }
            }
        }

        // Build a cute Starter CubeCraft Cabin at (10..14, y=7..9, 15..18) with open front & glowstone!
        for (let x = 10; x <= 14; x++) {
            for (let z = 15; z <= 18; z++) {
                set(x, 6, z, 6); // plank floor
                const edge = x === 10 || x === 14 || z === 15 || z === 18;
                const door = x === 12 && z === 18;
                if (edge && !door) {
                    set(x, 7, z, (x === 10 || x === 14) && (z === 15 || z === 18) ? 4 : 6);
                    set(x, 8, z, (z === 15 && (x === 11 || x === 13)) || (x === 14 && z === 16) ? 10 : 6);
                }
                set(x, 9, z, 9); // brick roof
            }
        }
        set(12, 9, 16, 11); // glowing roof lantern
        // Exposed glittering Diamond Cube Ore monument across the pond as an exciting visual landmark!
        for (let y = 5; y <= 9; y++) {
            set(26, y, 16, y === 9 ? 11 : 12);
            set(27, y, 16, 3);
            set(26, y, 17, y === 7 ? 12 : 3);
        }

        // Plant 14 blocky Oak Trees on grassy hills away from cabin & pond
        const treeSpots = [
            [6, 8], [16, 8], [26, 8], [30, 12], [6, 16], [5, 25], [14, 28],
            [23, 27], [30, 24], [30, 30], [18, 10], [8, 30], [27, 6], [10, 6]
        ];
        for (const [tx, tz] of treeSpots) {
            let gy = SY - 2;
            while (gy > 2 && get(tx, gy, tz) === 0) gy--;
            if (get(tx, gy, tz) !== 1) continue;
            const th = 4 + ((tx + tz) % 2);
            for (let y = 1; y <= th; y++) set(tx, gy + y, tz, 4);
            for (let lx = -2; lx <= 2; lx++) {
                for (let lz = -2; lz <= 2; lz++) {
                    for (let ly = th - 1; ly <= th + 1; ly++) {
                        if (Math.abs(lx) + Math.abs(lz) + Math.max(0, ly - th) <= 3 && !(lx === 0 && lz === 0 && ly < th)) {
                            if (get(tx + lx, gy + ly, tz + lz) === 0) set(tx + lx, gy + ly, tz + lz, 5);
                        }
                    }
                }
            }
        }

        return { vox, get, set, inB, seed };
    }

    // -------------------------------------------------------------------------
    // 4. EXACT 3D DDA VOXEL RAYCASTER (AMANATIDES & WOO)
    // -------------------------------------------------------------------------
    function raycastVoxel(world, ox, oy, oz, dx, dy, dz, maxDist) {
        let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
        const stepX = dx >= 0 ? 1 : -1;
        const stepY = dy >= 0 ? 1 : -1;
        const stepZ = dz >= 0 ? 1 : -1;
        const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
        const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
        const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;
        let tMaxX = dx !== 0 ? ((dx > 0 ? x + 1 - ox : ox - x) * tDeltaX) : 1e9;
        let tMaxY = dy !== 0 ? ((dy > 0 ? y + 1 - oy : oy - y) * tDeltaY) : 1e9;
        let tMaxZ = dz !== 0 ? ((dz > 0 ? z + 1 - oz : oz - z) * tDeltaZ) : 1e9;

        let prev = { x, y, z };
        let dist = 0;
        for (let i = 0; i < 42 && dist <= maxDist; i++) {
            const id = world.get(x, y, z);
            if (id !== 0 && id !== 8) {
                return { hit: { x, y, z, id }, prev };
            }
            prev = { x, y, z };
            if (tMaxX < tMaxY && tMaxX < tMaxZ) {
                dist = tMaxX; tMaxX += tDeltaX; x += stepX;
            } else if (tMaxY < tMaxZ) {
                dist = tMaxY; tMaxY += tDeltaY; y += stepY;
            } else {
                dist = tMaxZ; tMaxZ += tDeltaZ; z += stepZ;
            }
        }
        return null;
    }

    // -------------------------------------------------------------------------
    // 5. HIDDEN-FACE-CULLED 3D MESH BUILDER
    // -------------------------------------------------------------------------
    const FACES = [
        // Top (+Y)
        { dir: [0, 1, 0],  light: 1.00, tex: 'top',  v: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
        // Bottom (-Y)
        { dir: [0, -1, 0], light: 0.54, tex: 'bot',  v: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
        // Front (+Z)
        { dir: [0, 0, 1],  light: 0.90, tex: 'side', v: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
        // Back (-Z)
        { dir: [0, 0, -1], light: 0.72, tex: 'side', v: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
        // Right (+X)
        { dir: [1, 0, 0],  light: 0.82, tex: 'side', v: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
        // Left (-X)
        { dir: [-1, 0, 0], light: 0.76, tex: 'side', v: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] }
    ];
    const QUAD_UV = [[0, 1], [1, 1], [1, 0], [0, 0]];
    const QUAD_IDX = [0, 1, 2, 0, 2, 3];

    function buildWorldMesh(world) {
        const verts = [];
        for (let y = 0; y < SY; y++) {
            for (let z = 0; z < SZ; z++) {
                for (let x = 0; x < SX; x++) {
                    const id = world.get(x, y, z);
                    if (id === 0) continue;
                    const def = BLOCKS[id];
                    if (!def) continue;
                    for (let fi = 0; fi < 6; fi++) {
                        const f = FACES[fi];
                        const nx = x + f.dir[0], ny = y + f.dir[1], nz = z + f.dir[2];
                        const nid = world.get(nx, ny, nz);
                        if (nid !== 0) {
                            const ndef = BLOCKS[nid];
                            if (ndef && (!ndef.transparent || nid === id)) continue;
                        }
                        const tile = def[f.tex];
                        const u0 = (tile + 0.015) / ATLAS_TILES;
                        const u1 = (tile + 0.985) / ATLAS_TILES;
                        const light = def.emissive ? 1.18 : f.light;
                        for (let qi = 0; qi < 6; qi++) {
                            const vi = QUAD_IDX[qi];
                            const p = f.v[vi];
                            const uv = QUAD_UV[vi];
                            const u = uv[0] === 0 ? u0 : u1;
                            const v = uv[1] === 0 ? 0.015 : 0.985;
                            const yy = (id === 8 && p[1] === 1) ? y + 0.86 : y + p[1];
                            verts.push(x + p[0], yy, z + p[2], u, v, light);
                        }
                    }
                }
            }
        }
        return new Float32Array(verts);
    }

    // Export core helper for automated Node testing
    global.CubeCraftCore = { SX, SY, SZ, BLOCKS, createWorldData, buildWorldMesh, raycastVoxel };

    // -------------------------------------------------------------------------
    // 6. MAIN CUBECRAFT 3D GAME RUNTIME
    // -------------------------------------------------------------------------
    function initCubeCraftGame() {
        const glCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft') : null;
        const hudCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft-hud') : null;
        if (!glCanvas || !hudCanvas || !Extra || !H_API) return;

        const gl = glCanvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true })
            || glCanvas.getContext('experimental-webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
        const hctx = hudCanvas.getContext('2d');
        const W = hudCanvas.width, H = hudCanvas.height;

        // WebGL Shader Setup
        function compileShader(type, src) {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            return s;
        }
        function makeProgram(vsSrc, fsSrc) {
            const p = gl.createProgram();
            gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vsSrc));
            gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fsSrc));
            gl.linkProgram(p);
            return p;
        }

        let worldProg = null, colorProg = null, worldBuf = null, dynBuf = null, atlasTex = null;
        let worldVertCount = 0;

        if (gl) {
            worldProg = makeProgram(
                `attribute vec3 aPos; attribute vec2 aUv; attribute float aLight;
                 uniform mat4 uProj; uniform mat4 uView;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() {
                   vec4 mv = uView * vec4(aPos, 1.0);
                   vDist = length(mv.xyz);
                   vUv = aUv; vLight = aLight;
                   gl_Position = uProj * mv;
                 }`,
                `precision mediump float;
                 uniform sampler2D uAtlas; uniform vec3 uFog; uniform float uSkyLight;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() {
                   vec4 tex = texture2D(uAtlas, vUv);
                   float shade = min(1.2, vLight * (vLight > 1.1 ? 1.0 : uSkyLight));
                   vec3 col = tex.rgb * shade;
                   float fogF = smoothstep(18.0, 39.0, vDist);
                   col = mix(col, uFog, fogF);
                   gl_FragColor = vec4(col, 1.0);
                 }`
            );
            colorProg = makeProgram(
                `attribute vec3 aPos; attribute vec3 aCol;
                 uniform mat4 uProj; uniform mat4 uView;
                 varying vec3 vCol;
                 void main() { vCol = aCol; gl_Position = uProj * uView * vec4(aPos, 1.0); }`,
                `precision mediump float; varying vec3 vCol;
                 void main() { gl_FragColor = vec4(vCol, 1.0); }`
            );
            worldBuf = gl.createBuffer();
            dynBuf = gl.createBuffer();
            atlasTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, atlasTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildTextureAtlasCanvas());
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.enable(gl.DEPTH_TEST);
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.BACK);
        }

        // Game state
        let active = false;
        let paused = false;
        let mode = 'creative'; // 'creative' | 'survival'
        let isNight = false;
        let flyMode = false;
        let selectedSlot = 0;
        let blocksMined = 0;
        let blocksPlaced = 0;
        let diamondsFound = 0;
        let hearts = 5;
        let hurtCd = 0;
        let handSwing = 0;
        let elapsed = 0;
        let lastSpaceTap = 0;
        let meshDirty = true;

        let world = createWorldData(2026);
        let player = { x: 12.5, y: 7.1, z: 22.4, vx: 0, vy: 0, vz: 0, yaw: -0.42, pitch: -0.14, grounded: false };
        let targetHit = null;
        let mobs = [];
        const popups = [];
        const breakParts = [];
        const keys = Object.create(null);

        // Touch / Mouse Drag Controls
        let lookDrag = { active: false, id: null, lx: 0, ly: 0, moved: false };
        let moveJoy = { active: false, id: null, sx: 0, sy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };

        // Procedural Minecraft-style Web Audio SFX
        let localAc = null;
        function playCraftSfx(kind) {
            try {
                if (typeof global.soundEnabled !== 'undefined' && !global.soundEnabled) return;
                const ac = (typeof global.getAudioContext === 'function' ? global.getAudioContext() : null) || localAc || (localAc = new (global.AudioContext || global.webkitAudioContext)());
                if (!ac) return;
                if (ac.state === 'suspended') ac.resume().catch(() => {});
                const t = ac.currentTime;
                const osc = ac.createOscillator();
                const g = ac.createGain();
                if (kind === 'mine') {
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(190, t);
                    osc.frequency.exponentialRampToValueAtTime(72, t + 0.09);
                    g.gain.setValueAtTime(0.09, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
                } else if (kind === 'place') {
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(240, t);
                    osc.frequency.exponentialRampToValueAtTime(380, t + 0.08);
                    g.gain.setValueAtTime(0.11, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
                } else if (kind === 'diamond') {
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(880, t);
                    osc.frequency.exponentialRampToValueAtTime(1320, t + 0.18);
                    g.gain.setValueAtTime(0.11, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
                } else if (kind === 'jump') {
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(210, t);
                    osc.frequency.exponentialRampToValueAtTime(340, t + 0.1);
                    g.gain.setValueAtTime(0.06, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
                } else {
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(150, t);
                    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
                    g.gain.setValueAtTime(0.11, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                }
                osc.connect(g); g.connect(ac.destination);
                osc.start(t); osc.stop(t + 0.24);
            } catch (_) {}
        }

        function findGroundY(x, z) {
            const ix = Math.max(1, Math.min(SX - 2, Math.floor(x)));
            const iz = Math.max(1, Math.min(SZ - 2, Math.floor(z)));
            for (let y = SY - 2; y >= 1; y--) {
                const id = world.get(ix, y, iz);
                if (id !== 0 && id !== 8) return y + 1;
            }
            return 7;
        }

        function spawnMobs() {
            mobs = [];
            // 5 cute blocky 🐑 Cube Sheep wandering the hills
            const sheepPts = [[17, 22], [19, 12], [9, 25], [27, 23], [22, 10]];
            for (const [sx, sz] of sheepPts) {
                mobs.push({
                    type: 'sheep',
                    x: sx + 0.5, y: findGroundY(sx, sz), z: sz + 0.5,
                    yaw: Math.random() * Math.PI * 2,
                    hp: 2, timer: 1 + Math.random() * 2, hurt: 0
                });
            }
            if (mode === 'survival') {
                const zPts = [[28, 18], [6, 12], [25, 29], [8, 28]];
                for (const [zx, zz] of zPts) {
                    mobs.push({
                        type: 'zombie',
                        x: zx + 0.5, y: findGroundY(zx, zz), z: zz + 0.5,
                        yaw: 0, hp: 3, timer: 0, hurt: 0
                    });
                }
            }
        }

        function uploadMeshIfDirty() {
            if (!meshDirty || !gl) return;
            meshDirty = false;
            const data = buildWorldMesh(world);
            worldVertCount = data.length / 6;
            gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        }

        function announceStatus(msg) {
            const live = document.getElementById('cubecraft-live-status');
            if (live) live.textContent = msg;
            const st = document.getElementById('cubecraft-status');
            if (st) st.textContent = msg;
        }

        function syncHUD() {
            const totalScore = blocksMined + blocksPlaced + diamondsFound * 10;
            H_API.setElText('cubecraft-score', totalScore);
            H_API.setElText('cubecraft-stat2', BLOCKS[HOTBAR_IDS[selectedSlot]].name);
            H_API.setElText('cubecraft-stat3', mode === 'creative' ? (flyMode ? 'FLY 🕊️' : 'CREATIVE') : `❤️ ${hearts}/5`);
            H_API.saveBestScore(BEST_KEY, totalScore, 'cubecraft-best');

            // Sync toolbar ARIA pressed states (modern-web-guidance: toolbar)
            const setPressed = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.setAttribute('aria-pressed', val ? 'true' : 'false');
            };
            setPressed('btn-cc-creative', mode === 'creative');
            setPressed('btn-cc-survival', mode === 'survival');
            setPressed('btn-cc-fly', flyMode);
            setPressed('btn-cc-night', isNight);

            document.querySelectorAll('.cc-hotbar-slot').forEach((btn, idx) => {
                btn.setAttribute('aria-pressed', idx === selectedSlot ? 'true' : 'false');
            });
        }

        function saveWorldToStorage() {
            try {
                // Run-length encode the 23,328-byte voxel array compactly
                const out = [];
                let cur = world.vox[0], cnt = 1;
                for (let i = 1; i < world.vox.length; i++) {
                    if (world.vox[i] === cur && cnt < 255) cnt++;
                    else { out.push(cur, cnt); cur = world.vox[i]; cnt = 1; }
                }
                out.push(cur, cnt);
                localStorage.setItem(SAVE_KEY, JSON.stringify({
                    rle: out,
                    p: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch },
                    mined: blocksMined,
                    placed: blocksPlaced,
                    diamonds: diamondsFound
                }));
                announceStatus('💾 CubeCraft 3D world saved to this device!');
                if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
            } catch (_) {
                announceStatus('⚠️ Could not save world (storage full).');
            }
        }

        function tryLoadSavedWorld() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                if (!raw) return false;
                const data = JSON.parse(raw);
                if (!data || !Array.isArray(data.rle)) return false;
                let wi = 0;
                for (let i = 0; i < data.rle.length; i += 2) {
                    const val = data.rle[i], cnt = data.rle[i + 1];
                    for (let k = 0; k < cnt && wi < world.vox.length; k++) world.vox[wi++] = val;
                }
                if (data.p) {
                    player.x = data.p.x; player.y = data.p.y; player.z = data.p.z;
                    player.yaw = data.p.yaw || 0.48; player.pitch = data.p.pitch || -0.14;
                }
                blocksMined = data.mined || 0;
                blocksPlaced = data.placed || 0;
                diamondsFound = data.diamonds || 0;
                meshDirty = true;
                return true;
            } catch (_) {
                return false;
            }
        }

        function generateFreshWorld() {
            world = createWorldData(Math.floor(Math.random() * 99999));
            player = { x: 12.5, y: 7.1, z: 22.4, vx: 0, vy: 0, vz: 0, yaw: -0.42, pitch: -0.14, grounded: false };
            hearts = 5;
            meshDirty = true;
            spawnMobs();
            try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
            announceStatus('🌍 Generated a brand-new 3D CubeCraft world with hills, cabin, lake & Diamond Ore!');
            syncHUD();
        }

        function lookDir() {
            const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            return { x: -sy * cp, y: sp, z: -cy * cp };
        }

        function addPopup(text, color) {
            popups.push({ x: W / 2 + (Math.random() - 0.5) * 70, y: H / 2 - 36, text, color: color || '#fde047', life: 0.95 });
        }

        function spawnBreakParticles(color) {
            for (let i = 0; i < 12; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 70 + Math.random() * 140;
                breakParts.push({
                    x: W / 2, y: H / 2,
                    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                    s: 4 + Math.random() * 5,
                    color: color || '#cbd5e1',
                    life: 0.45
                });
            }
        }

        function mineAction() {
            if (!active || paused) return;
            handSwing = 1.0;

            // Check if striking a 3D Zombie mob directly in front!
            const dir = lookDir();
            const ex = player.x, ey = player.y + 1.52, ez = player.z;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (m.type !== 'zombie') continue;
                const mx = m.x - ex, my = (m.y + 0.9) - ey, mz = m.z - ez;
                const dist = Math.hypot(mx, my, mz);
                if (dist < 4.2) {
                    const dot = (mx * dir.x + my * dir.y + mz * dir.z) / Math.max(0.01, dist);
                    if (dot > 0.86) {
                        m.hp--;
                        m.hurt = 0.25;
                        m.x += dir.x * 0.8; m.z += dir.z * 0.8;
                        playCraftSfx('mine');
                        spawnBreakParticles('#4ade80');
                        if (m.hp <= 0) {
                            mobs.splice(i, 1);
                            H_API.safeCoins(10, 'Cube Zombie Defeated!', 'cubecraft', false);
                            playCraftSfx('diamond');
                            addPopup('⚔️ ZOMBIE DEFEATED! +10 💰', '#4ade80');
                        } else {
                            addPopup('💥 HIT ZOMBIE!', '#fb923c');
                        }
                        return;
                    }
                }
            }

            if (!targetHit) return;
            const { x, y, z, id } = targetHit.hit;
            if (y === 0) {
                addPopup('🪨 Bedrock cannot break!', '#94a3b8');
                return;
            }
            const def = BLOCKS[id];
            world.set(x, y, z, 0);
            meshDirty = true;
            blocksMined++;
            spawnBreakParticles(def ? def.color : '#cbd5e1');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');

            if (id === 12) {
                diamondsFound++;
                playCraftSfx('diamond');
                H_API.safeCoins(5, 'Diamond Cube Mined!', 'cubecraft', true);
                addPopup('💎 +5 💰 DIAMOND CUBE!', '#22d3ee');
            } else {
                playCraftSfx('mine');
                if (blocksMined % 5 === 0) {
                    H_API.safeCoins(1, 'CubeCraft Mining!', 'cubecraft', true);
                    addPopup('⛏️ +1 💰', '#fde047');
                }
            }
            syncHUD();
        }

        function placeAction() {
            if (!active || paused || !targetHit) return;
            handSwing = 1.0;
            const { x, y, z } = targetHit.prev;
            if (!world.inB(x, y, z) || y >= SY - 1) return;
            // Prevent suffocating inside player's own 3D AABB
            const overlapX = Math.abs((x + 0.5) - player.x) < 0.78;
            const overlapZ = Math.abs((z + 0.5) - player.z) < 0.78;
            const overlapY = (y + 1 > player.y + 0.05) && (y < player.y + 1.72);
            if (overlapX && overlapZ && overlapY) return;

            const placeId = HOTBAR_IDS[selectedSlot];
            world.set(x, y, z, placeId);
            meshDirty = true;
            blocksPlaced++;
            playCraftSfx('place');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
            syncHUD();
        }

        function isSolidAt(x, y, z) {
            const id = world.get(Math.floor(x), Math.floor(y), Math.floor(z));
            return id !== 0 && id !== 8;
        }

        function playerCollides(px, py, pz) {
            const r = 0.28;
            const ys = [py + 0.05, py + 0.85, py + 1.62];
            for (const yy of ys) {
                if (isSolidAt(px - r, yy, pz - r) || isSolidAt(px + r, yy, pz - r) ||
                    isSolidAt(px - r, yy, pz + r) || isSolidAt(px + r, yy, pz + r)) {
                    return true;
                }
            }
            return false;
        }

        function updateMobs(dt) {
            for (const m of mobs) {
                if (m.hurt > 0) m.hurt = Math.max(0, m.hurt - dt);
                m.timer -= dt;
                if (m.type === 'sheep') {
                    if (m.timer <= 0) {
                        m.timer = 2 + Math.random() * 3;
                        m.yaw += (Math.random() - 0.5) * 2.2;
                    }
                    const nx = m.x + Math.sin(m.yaw) * 0.9 * dt;
                    const nz = m.z + Math.cos(m.yaw) * 0.9 * dt;
                    if (nx > 2 && nx < SX - 2 && nz > 2 && nz < SZ - 2) {
                        const ny = findGroundY(nx, nz);
                        if (Math.abs(ny - m.y) <= 1.2 && world.get(Math.floor(nx), ny - 1, Math.floor(nz)) !== 8) {
                            m.x = nx; m.z = nz; m.y = ny;
                        } else {
                            m.yaw += Math.PI * 0.7;
                        }
                    }
                } else if (m.type === 'zombie' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z;
                    const d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 18) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * 2.2 * dt;
                        const nz = m.z + (dz / d) * 2.2 * dt;
                        const ny = findGroundY(nx, nz);
                        if (Math.abs(ny - m.y) <= 1.4) { m.x = nx; m.z = nz; m.y = ny; }
                    }
                    if (d < 1.1 && Math.abs(player.y - m.y) < 1.5 && hurtCd <= 0 && mode === 'survival') {
                        hurtCd = 1.1;
                        hearts--;
                        playCraftSfx('hurt');
                        addPopup('💔 OUCH! ZOMBIE HIT!', '#fb7185');
                        if (hearts <= 0) {
                            hearts = 5;
                            player.x = 12.5; player.y = 7.1; player.z = 21.6;
                            addPopup('🏠 RESPAWNED AT CABIN!', '#38bdf8');
                        }
                        syncHUD();
                    }
                }
            }
        }

        function update(dt) {
            elapsed += dt;
            if (handSwing > 0) handSwing = Math.max(0, handSwing - dt * 5.5);
            if (hurtCd > 0) hurtCd = Math.max(0, hurtCd - dt);
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].life -= dt;
                popups[i].y -= 36 * dt;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            for (let i = breakParts.length - 1; i >= 0; i--) {
                const p = breakParts[i];
                p.life -= dt;
                p.vy += 320 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.life <= 0) breakParts.splice(i, 1);
            }

            if (!active) {
                // Live scenic 3D orbit flyover preview before pressing START!
                const a = elapsed * 0.24;
                player.x = 18 + Math.cos(a) * 11;
                player.z = 18 + Math.sin(a) * 11;
                player.y = 11.4 + Math.sin(a * 2) * 0.6;
                player.yaw = Math.atan2(-(18 - player.x), -(18 - player.z));
                player.pitch = -0.34;
                updateMobs(dt);
                return;
            }
            if (paused) return;

            // Arrow keys look OR WASD move (classic FPS + accessibility!)
            let fwd = 0, str = 0;
            if (keys.KeyW || keys.ArrowUp) fwd += 1;
            if (keys.KeyS || keys.ArrowDown) fwd -= 1;
            if (keys.KeyD || keys.ArrowRight) str += 1;
            if (keys.KeyA || keys.ArrowLeft) str -= 1;
            if (moveJoy.active) {
                fwd = -moveJoy.dy;
                str = moveJoy.dx;
            }

            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            const moveSpd = flyMode ? 8.2 : 5.4;
            let mx = (-sy * fwd + cy * str);
            let mz = (-cy * fwd - sy * str);
            const mLen = Math.hypot(mx, mz);
            if (mLen > 0.01) { mx = (mx / mLen) * moveSpd; mz = (mz / mLen) * moveSpd; }

            const inWater = world.get(Math.floor(player.x), Math.floor(player.y + 0.4), Math.floor(player.z)) === 8;

            if (flyMode) {
                let fy = 0;
                if (keys.Space) fy += 6.5;
                if (keys.ShiftLeft || keys.ShiftRight || keys.KeyC) fy -= 6.5;
                player.vy = fy;
            } else if (inWater) {
                player.vy = Math.max(-2.2, player.vy - 8 * dt);
                if (keys.Space) player.vy = 3.8;
                mx *= 0.65; mz *= 0.65;
            } else {
                player.vy -= 21.5 * dt;
                if (keys.Space && player.grounded) {
                    player.vy = 7.9;
                    player.grounded = false;
                    playCraftSfx('jump');
                }
            }

            // Axis-separated 3D AABB collision + smooth auto-step
            const nx = Math.max(1.2, Math.min(SX - 1.2, player.x + mx * dt));
            if (!playerCollides(nx, player.y, player.z)) player.x = nx;
            const nz = Math.max(1.2, Math.min(SZ - 1.2, player.z + mz * dt));
            if (!playerCollides(player.x, player.y, nz)) player.z = nz;

            const ny = Math.max(1.0, Math.min(SY + 5, player.y + player.vy * dt));
            if (!playerCollides(player.x, ny, player.z)) {
                player.y = ny;
                player.grounded = false;
            } else {
                if (player.vy < 0) player.grounded = true;
                player.vy = 0;
            }

            // Raycast center crosshair for exact 3D block targeting
            const d = lookDir();
            targetHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, d.x, d.y, d.z, 6.5);
            updateMobs(dt);
        }

        // Helper to push a colored 3D box (for clouds, sun, sheep, zombies)
        function pushBox(arr, x, y, z, sx, sy, sz, col) {
            const x0 = x, x1 = x + sx, y0 = y, y1 = y + sy, z0 = z, z1 = z + sz;
            const faces = [
                { v: [[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]], s: 1.0 },
                { v: [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]], s: 0.6 },
                { v: [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], s: 0.9 },
                { v: [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]], s: 0.75 },
                { v: [[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]], s: 0.82 },
                { v: [[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]], s: 0.78 }
            ];
            for (const f of faces) {
                for (const qi of QUAD_IDX) {
                    const p = f.v[qi];
                    arr.push(p[0], p[1], p[2], col[0] * f.s, col[1] * f.s, col[2] * f.s);
                }
            }
        }

        function render3D() {
            if (!gl) return;
            uploadMeshIfDirty();

            const sky = isNight ? [0.04, 0.07, 0.16] : [0.47, 0.76, 0.98];
            const skyLight = isNight ? 0.44 : 1.0;
            gl.viewport(0, 0, glCanvas.width, glCanvas.height);
            gl.clearColor(sky[0], sky[1], sky[2], 1.0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const proj = mat4Perspective(68 * Math.PI / 180, glCanvas.width / glCanvas.height, 0.12, 85.0);
            const view = mat4ViewFPS(player.x, player.y + 1.52, player.z, player.yaw, player.pitch);

            // 1. Draw Textured 3D Voxel World
            gl.useProgram(worldProg);
            gl.uniformMatrix4fv(gl.getUniformLocation(worldProg, 'uProj'), false, proj);
            gl.uniformMatrix4fv(gl.getUniformLocation(worldProg, 'uView'), false, view);
            gl.uniform3fv(gl.getUniformLocation(worldProg, 'uFog'), new Float32Array(sky));
            gl.uniform1f(gl.getUniformLocation(worldProg, 'uSkyLight'), skyLight);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, atlasTex);
            gl.uniform1i(gl.getUniformLocation(worldProg, 'uAtlas'), 0);

            gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf);
            const aPos = gl.getAttribLocation(worldProg, 'aPos');
            const aUv = gl.getAttribLocation(worldProg, 'aUv');
            const aLight = gl.getAttribLocation(worldProg, 'aLight');
            gl.enableVertexAttribArray(aPos);
            gl.enableVertexAttribArray(aUv);
            gl.enableVertexAttribArray(aLight);
            gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
            gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 24, 12);
            gl.vertexAttribPointer(aLight, 1, gl.FLOAT, false, 24, 20);
            gl.drawArrays(gl.TRIANGLES, 0, worldVertCount);

            // 2. Draw Drifting Blocky Clouds, Glowing Sun/Moon & 3D Mobs (Sheep + Zombies!)
            const dynVerts = [];
            // Blocky Sun or Moon
            pushBox(dynVerts, 32, 23, -8, 4.5, 4.5, 4.5, isNight ? [0.92, 0.96, 1.0] : [1.0, 0.96, 0.55]);
            // Drifting blocky clouds
            const cloudCol = isNight ? [0.22, 0.27, 0.42] : [0.97, 0.98, 1.0];
            for (let c = 0; c < 6; c++) {
                const cx = ((c * 9 + elapsed * 0.45) % 44) - 4;
                const cz = 4 + (c * 7) % 30;
                pushBox(dynVerts, cx, 16.5 + (c % 2), cz, 5.2, 0.9, 3.2, cloudCol);
            }
            // 3D Blocky Mobs
            for (const m of mobs) {
                const bob = Math.abs(Math.sin(elapsed * 5 + m.x)) * 0.08;
                if (m.type === 'sheep') {
                    pushBox(dynVerts, m.x - 0.36, m.y + 0.35 + bob, m.z - 0.45, 0.72, 0.62, 0.9, [0.96, 0.97, 0.98]);
                    pushBox(dynVerts, m.x - 0.22, m.y + 0.55 + bob, m.z + 0.38, 0.44, 0.42, 0.42, [0.25, 0.24, 0.28]);
                    pushBox(dynVerts, m.x - 0.3, m.y, m.z - 0.32, 0.16, 0.36, 0.16, [0.32, 0.26, 0.24]);
                    pushBox(dynVerts, m.x + 0.14, m.y, m.z - 0.32, 0.16, 0.36, 0.16, [0.32, 0.26, 0.24]);
                    pushBox(dynVerts, m.x - 0.3, m.y, m.z + 0.18, 0.16, 0.36, 0.16, [0.32, 0.26, 0.24]);
                    pushBox(dynVerts, m.x + 0.14, m.y, m.z + 0.18, 0.16, 0.36, 0.16, [0.32, 0.26, 0.24]);
                } else {
                    const skin = m.hurt > 0 ? [1.0, 0.35, 0.35] : [0.25, 0.78, 0.35];
                    pushBox(dynVerts, m.x - 0.26, m.y + 1.28 + bob, m.z - 0.26, 0.52, 0.52, 0.52, skin); // head
                    pushBox(dynVerts, m.x - 0.30, m.y + 0.56 + bob, m.z - 0.18, 0.60, 0.72, 0.36, [0.12, 0.52, 0.85]); // shirt
                    pushBox(dynVerts, m.x - 0.26, m.y, m.z - 0.14, 0.22, 0.58, 0.28, [0.25, 0.22, 0.55]); // leg L
                    pushBox(dynVerts, m.x + 0.04, m.y, m.z - 0.14, 0.22, 0.58, 0.28, [0.25, 0.22, 0.55]); // leg R
                }
            }

            gl.useProgram(colorProg);
            gl.uniformMatrix4fv(gl.getUniformLocation(colorProg, 'uProj'), false, proj);
            gl.uniformMatrix4fv(gl.getUniformLocation(colorProg, 'uView'), false, view);
            const cPos = gl.getAttribLocation(colorProg, 'aPos');
            const cCol = gl.getAttribLocation(colorProg, 'aCol');
            gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dynVerts), gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(cPos);
            gl.enableVertexAttribArray(cCol);
            gl.vertexAttribPointer(cPos, 3, gl.FLOAT, false, 24, 0);
            gl.vertexAttribPointer(cCol, 3, gl.FLOAT, false, 24, 12);
            gl.drawArrays(gl.TRIANGLES, 0, dynVerts.length / 6);

            // 3. Draw Crisp 3D Selection Wireframe Cube around Targeted Voxel!
            if (active && targetHit) {
                const b = targetHit.hit;
                const e = 0.008;
                const x0 = b.x - e, x1 = b.x + 1 + e, y0 = b.y - e, y1 = b.y + 1 + e, z0 = b.z - e, z1 = b.z + 1 + e;
                const edges = [
                    [x0,y0,z0,x1,y0,z0],[x1,y0,z0,x1,y0,z1],[x1,y0,z1,x0,y0,z1],[x0,y0,z1,x0,y0,z0],
                    [x0,y1,z0,x1,y1,z0],[x1,y1,z0,x1,y1,z1],[x1,y1,z1,x0,y1,z1],[x0,y1,z1,x0,y1,z0],
                    [x0,y0,z0,x0,y1,z0],[x1,y0,z0,x1,y1,z0],[x1,y0,z1,x1,y1,z1],[x0,y0,z1,x0,y1,z1]
                ];
                const wire = [];
                for (const ln of edges) wire.push(ln[0], ln[1], ln[2], 1, 1, 1, ln[3], ln[4], ln[5], 1, 1, 1);
                gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(wire), gl.DYNAMIC_DRAW);
                gl.drawArrays(gl.LINES, 0, wire.length / 6);
            }
        }

        function renderHUD() {
            hctx.clearRect(0, 0, W, H);

            if (!gl) {
                H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D', 'WebGL is unavailable in this browser.', '#f59e0b');
                return;
            }

            if (!active) {
                H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D', 'Explore, Mine Diamond Cubes & Build in 3D! Tap or press START!', '#4ade80');
                return;
            }

            // Center Crosshair
            hctx.save();
            hctx.strokeStyle = targetHit ? '#fde047' : 'rgba(255,255,255,0.9)';
            hctx.lineWidth = 2.5;
            hctx.beginPath();
            hctx.moveTo(W / 2 - 9, H / 2); hctx.lineTo(W / 2 + 9, H / 2);
            hctx.moveTo(W / 2, H / 2 - 9); hctx.lineTo(W / 2, H / 2 + 9);
            hctx.stroke();
            hctx.restore();

            // Target Block Callout Pill above crosshair
            if (targetHit) {
                const def = BLOCKS[targetHit.hit.id];
                if (def) {
                    hctx.save();
                    hctx.font = '800 12px Outfit, sans-serif';
                    const txt = `${def.icon} ${def.name}  •  L-Click Mine / R-Click Place`;
                    const tw = hctx.measureText(txt).width + 20;
                    hctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                    hctx.beginPath();
                    hctx.roundRect(W / 2 - tw / 2, 12, tw, 24, 12);
                    hctx.fill();
                    hctx.fillStyle = '#f8fafc';
                    hctx.textAlign = 'center';
                    hctx.textBaseline = 'middle';
                    hctx.fillText(txt, W / 2, 24);
                    hctx.restore();
                }
            }

            // Iconic First-Person Held Block in Bottom-Right Hand (swings on Mine/Place!)
            const held = BLOCKS[HOTBAR_IDS[selectedSlot]];
            if (held) {
                const swingY = Math.sin(handSwing * Math.PI) * 28;
                const swingRot = -0.18 - Math.sin(handSwing * Math.PI) * 0.45;
                hctx.save();
                hctx.translate(W - 86, H - 56 + swingY);
                hctx.rotate(swingRot);
                hctx.fillStyle = held.color;
                hctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
                hctx.lineWidth = 3;
                hctx.beginPath();
                hctx.roundRect(-26, -26, 52, 52, 8);
                hctx.fill();
                hctx.stroke();
                hctx.fillStyle = 'rgba(255,255,255,0.24)';
                hctx.fillRect(-22, -22, 44, 18);
                hctx.font = '24px sans-serif';
                hctx.textAlign = 'center';
                hctx.textBaseline = 'middle';
                hctx.fillText(held.icon, 0, 2);
                hctx.restore();
            }

            // Break Particles & Popups
            for (const p of breakParts) {
                hctx.save();
                hctx.globalAlpha = Math.max(0, p.life / 0.45);
                hctx.fillStyle = p.color;
                hctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
                hctx.restore();
            }
            for (const pop of popups) {
                hctx.save();
                hctx.globalAlpha = Math.max(0, pop.life / 0.95);
                hctx.font = '900 18px DynaPuff, Outfit, sans-serif';
                hctx.textAlign = 'center';
                hctx.lineWidth = 4;
                hctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                hctx.strokeText(pop.text, pop.x, pop.y);
                hctx.fillStyle = pop.color;
                hctx.fillText(pop.text, pop.x, pop.y);
                hctx.restore();
            }

            // Touch Virtual Move Joystick Visual
            if (moveJoy.active) {
                hctx.save();
                hctx.strokeStyle = 'rgba(255,255,255,0.55)';
                hctx.fillStyle = 'rgba(15,23,42,0.35)';
                hctx.lineWidth = 2.5;
                hctx.beginPath();
                hctx.arc(moveJoy.sx, moveJoy.sy, 44, 0, Math.PI * 2);
                hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#38bdf8';
                hctx.beginPath();
                hctx.arc(moveJoy.cx, moveJoy.cy, 18, 0, Math.PI * 2);
                hctx.fill();
                hctx.restore();
            }

            if (paused) {
                H_API.drawOverlay(hctx, W, H, '⏸️ PAUSED', 'Press P or Pause to keep building in CubeCraft 3D!', '#38bdf8');
            }
        }

        function start() {
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('cubecraft');
            Extra.pauseAll('cubecraft');
            active = true;
            paused = false;
            const loaded = tryLoadSavedWorld();
            if (!loaded) {
                player = { x: 12.5, y: 7.1, z: 22.4, vx: 0, vy: 0, vz: 0, yaw: -0.42, pitch: -0.14, grounded: false };
            }
            spawnMobs();
            meshDirty = true;
            syncHUD();
            announceStatus('⛏️ CubeCraft 3D live! Drag (or click for Mouse Look) • WASD to walk • L-Click Mine • R-Click / E Place • F Fly!');
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            if (paused && document.pointerLockElement === glCanvas && document.exitPointerLock) {
                document.exitPointerLock();
            }
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }

        function stop() {
            active = false;
            paused = false;
            moveJoy.active = false;
            lookDrag.active = false;
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) {
                document.exitPointerLock();
            }
        }

        // Toolbar Actions wired to window.CubeCraftActions
        global.CubeCraftActions = {
            setMode(m) {
                mode = (m === 'survival') ? 'survival' : 'creative';
                if (mode === 'survival') { flyMode = false; hearts = 5; }
                spawnMobs();
                syncHUD();
                announceStatus(mode === 'survival' ? '⚔️ Survival Mode: 3D Cube Zombies roam the hills! Punch them for +10 💰!' : '🎨 Creative Mode: Peaceful 3D building + Fly Mode!');
            },
            toggleFly() {
                if (mode === 'survival') {
                    announceStatus('🕊️ Switch to Creative Mode to enable Fly Mode!');
                    return;
                }
                flyMode = !flyMode;
                player.vy = 0;
                syncHUD();
                announceStatus(flyMode ? '🕊️ Fly Mode ON — Space rises, Shift/C lowers!' : '🥾 Fly Mode OFF — Gravity restored!');
            },
            toggleNight() {
                isNight = !isNight;
                syncHUD();
                announceStatus(isNight ? '🌙 Night Sky ON — Glowstone & Diamond Cubes shine!' : '☀️ Daytime Sky ON!');
            },
            selectSlot(i) {
                selectedSlot = Math.max(0, Math.min(HOTBAR_IDS.length - 1, i));
                syncHUD();
            },
            mine: mineAction,
            place: placeAction,
            jump() {
                if (!active || paused) return;
                if (flyMode) { player.y = Math.min(SY + 4, player.y + 1.2); }
                else if (player.grounded) { player.vy = 7.9; player.grounded = false; playCraftSfx('jump'); }
            },
            save: saveWorldToStorage,
            newWorld: generateFreshWorld
        };

        // Accessible roving-tabindex fallback for role="toolbar" ONLY when native focusgroup is missing (modern-web-guidance: toolbar)
        if (!('focusGroup' in HTMLElement.prototype)) {
            ['cubecraft-toolbar', 'cubecraft-hotbar'].forEach(barId => {
                const bar = document.getElementById(barId);
                if (!bar) return;
                const items = Array.from(bar.querySelectorAll('button'));
                items.forEach((b, i) => (b.tabIndex = i ? -1 : 0));
                bar.addEventListener('focusin', ({ target }) => {
                    if (items.includes(target)) items.forEach(b => (b.tabIndex = b === target ? 0 : -1));
                });
                bar.addEventListener('keydown', (e) => {
                    const idx = items.indexOf(document.activeElement);
                    if (idx < 0) return;
                    const rtl = getComputedStyle(bar).direction === 'rtl';
                    let next = -1;
                    if (e.key === 'ArrowRight') next = (idx + (rtl ? -1 : 1) + items.length) % items.length;
                    else if (e.key === 'ArrowLeft') next = (idx + (rtl ? 1 : -1) + items.length) % items.length;
                    else if (e.key === 'Home') next = 0;
                    else if (e.key === 'End') next = items.length - 1;
                    if (next >= 0) {
                        e.preventDefault();
                        items[next].focus();
                    }
                });
            });
        }

        // Keyboard Input
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('cubecraft') || H_API.isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
            if (e.code === 'KeyF' && !e.repeat) { global.CubeCraftActions.toggleFly(); return; }
            if (e.code === 'KeyE' && !e.repeat) { placeAction(); return; }
            if (e.code === 'KeyQ' && !e.repeat) { mineAction(); return; }
            if (e.code === 'Space' && !e.repeat && mode === 'creative') {
                const now = performance.now();
                if (now - lastSpaceTap < 280) global.CubeCraftActions.toggleFly();
                lastSpaceTap = now;
            }
            if (e.code.startsWith('Digit')) {
                const n = parseInt(e.code.slice(5), 10) - 1;
                if (n >= 0 && n < HOTBAR_IDS.length) global.CubeCraftActions.selectSlot(n);
            }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // Mouse Wheel Hotbar cycling
        glCanvas.addEventListener('wheel', (e) => {
            if (!active) return;
            e.preventDefault();
            selectedSlot = (selectedSlot + (e.deltaY > 0 ? 1 : -1) + HOTBAR_IDS.length) % HOTBAR_IDS.length;
            syncHUD();
        }, { passive: false });

        // Prevent context menu on right-click so Right-Click Places blocks smoothly!
        glCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Mouse Pointer-Lock Look + Drag-to-Look + Mobile Left-Stick / Right-Look!
        glCanvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(glCanvas, e);

            if (e.pointerType === 'touch') {
                // Left 38% of screen = Virtual Move Stick; Right 62% = 360° Look Drag!
                if (pt.x < W * 0.38 && !moveJoy.active) {
                    moveJoy = { active: true, id: e.pointerId, sx: pt.x, sy: pt.y, cx: pt.x, cy: pt.y, dx: 0, dy: 0 };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                    return;
                }
                lookDrag = { active: true, id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: false };
                try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }

            // Desktop mouse: Right click places immediately; Left click drags to look OR mines on crisp click!
            if (e.button === 2) {
                placeAction();
                return;
            }
            if (document.pointerLockElement === glCanvas) {
                mineAction();
                return;
            }
            lookDrag = { active: true, id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: false };
            try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
        });

        window.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (document.pointerLockElement === glCanvas) {
                player.yaw -= e.movementX * 0.0032;
                player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - e.movementY * 0.0032));
                return;
            }
            if (moveJoy.active && e.pointerId === moveJoy.id) {
                const pt = H_API.getCanvasPoint(glCanvas, e);
                const dx = pt.x - moveJoy.sx, dy = pt.y - moveJoy.sy;
                const d = Math.hypot(dx, dy);
                if (d > 6) {
                    const cl = Math.min(d, 44);
                    moveJoy.cx = moveJoy.sx + (dx / d) * cl;
                    moveJoy.cy = moveJoy.sy + (dy / d) * cl;
                    moveJoy.dx = dx / d; moveJoy.dy = dy / d;
                }
                return;
            }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                const dx = e.clientX - lookDrag.lx, dy = e.clientY - lookDrag.ly;
                if (Math.abs(dx) + Math.abs(dy) > 3) lookDrag.moved = true;
                lookDrag.lx = e.clientX; lookDrag.ly = e.clientY;
                player.yaw -= dx * 0.0052;
                player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - dy * 0.0052));
            }
        });

        const endPtr = (e) => {
            if (moveJoy.active && e.pointerId === moveJoy.id) {
                moveJoy.active = false; moveJoy.dx = 0; moveJoy.dy = 0;
            }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                const wasClick = !lookDrag.moved;
                lookDrag.active = false;
                if (wasClick && active && !paused) mineAction();
            }
        };
        window.addEventListener('pointerup', endPtr);
        window.addEventListener('pointercancel', endPtr);

        // Double-click desktop canvas toggles Pointer Lock for full FPS Minecraft look!
        glCanvas.addEventListener('dblclick', () => {
            if (active && !paused && glCanvas.requestPointerLock) {
                try { glCanvas.requestPointerLock(); } catch (_) {}
            }
        });

        // Main 60fps loop
        let lastTs = performance.now();
        function loop(ts) {
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            if (H_API.isPanelActive('cubecraft')) {
                update(dt);
                render3D();
                renderHUD();
            }
            requestAnimationFrame(loop);
        }

        // Boot scenic preview
        H_API.setElText('cubecraft-best', H_API.readBestScore(BEST_KEY));
        spawnMobs();
        syncHUD();
        requestAnimationFrame(loop);

        H_API.registerGame('cubecraft', {
            start,
            stop,
            togglePause,
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => { render3D(); renderHUD(); },
            reloadBest: () => H_API.setElText('cubecraft-best', H_API.readBestScore(BEST_KEY)),
            getDebugState: () => ({
                active, paused, mode, flyMode, isNight,
                hasWebGL: !!gl,
                worldVertCount,
                blocksMined, blocksPlaced, diamondsFound, hearts,
                selectedBlock: BLOCKS[HOTBAR_IDS[selectedSlot]].name,
                mobCount: mobs.length,
                targetHit,
                player: { x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)), z: Number(player.z.toFixed(2)) }
            })
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCubeCraftGame);
        else initCubeCraftGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
