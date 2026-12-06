// =========================================================================
// ⛏️ CUBECRAFT 3D — INFINITE-WORLD 3D VOXEL SANDBOX & CRAFTING (PACK K v2)
// Pure zero-dependency WebGL 3D Minecraft-style engine (Offline & Mobile-Ready):
// - TRUE INFINITE chunked 3D world (16x28x16 chunks streaming infinitely X/Z)
// - 4 Biomes: Oak Forest, Emerald Plains, Golden Desert (Cacti), Alpine Snow
// - Rock-solid Minecraft Jump physics (foot probe + coyote + buffer + JUMP btn)
// - Exact Minecraft Controls: WASD, Space Jump/Swim/2x-Fly, Shift Sneak (edge-safe),
//   Ctrl/2x-W Sprint + FOV boost, Hold L-Click Progressive Mining, R-Click Place/Use,
//   E Crafting & Inventory Dialog, 1-9 / Wheel Hotbar, Pointer Lock + Drag + Touch
// - Authentic Harvest Tool Tiers: Bare Hand -> Wood Pick (Stone/Coal) -> Stone Pick
//   (Iron) -> Iron Pick (Diamond +5 coins!) -> Diamond Pick (Obsidian +10 coins!)
// - 17 Crafting Recipes with 3x3 Minecraft Grid preview + 1-Tap Craft
// - Sparse RLE/Edit Save & Load so infinite worlds save in < 5 KB!
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    const H_API = Extra && Extra.helpers;

    const CS = 16;   // Chunk width/depth (16x16 like Minecraft!)
    const CH = 28;   // Chunk height
    const VIEW_RAD = 2; // 5x5 active chunks = 80x80 visible blocks streaming infinitely!
    const WATER_Y = 7;
    const SAVE_KEY = 'cube_cubecraft_inf_v2';
    const BEST_KEY = 'cube_cubecraft_best';
    const ATLAS_TILES = 20;

    // -------------------------------------------------------------------------
    // 1. BLOCKS & ITEMS REGISTRY (HARVEST TIERS, DROPS, BREAK TIMES, TOOLS)
    // -------------------------------------------------------------------------
    // Harvest tiers: 0=Hand, 1=Wood Pick, 2=Stone Pick, 3=Iron Pick, 4=Diamond Pick
    const BLOCKS = [
        null,
        { id: 1,  item: 'b_2',     name: 'Grass',          icon: '🟩', top: 0,  side: 1,  bot: 2,  minTier: 0, toolType: 'none', breakTime: 0.45, color: '#4ade80' },
        { id: 2,  item: 'b_2',     name: 'Dirt',           icon: '🟫', top: 2,  side: 2,  bot: 2,  minTier: 0, toolType: 'none', breakTime: 0.40, color: '#a16207' },
        { id: 3,  item: 'b_14',    name: 'Stone',          icon: '🪨', top: 3,  side: 3,  bot: 3,  minTier: 1, toolType: 'pick', breakTime: 1.25, color: '#94a3b8' },
        { id: 4,  item: 'b_4',     name: 'Oak Log',        icon: '🪵', top: 5,  side: 4,  bot: 5,  minTier: 0, toolType: 'axe',  breakTime: 0.85, color: '#92400e' },
        { id: 5,  item: 'b_5',     name: 'Oak Leaves',     icon: '🌿', top: 6,  side: 6,  bot: 6,  minTier: 0, toolType: 'none', breakTime: 0.22, color: '#22c55e', appleDrop: 0.30 },
        { id: 6,  item: 'b_6',     name: 'Oak Planks',     icon: '🧱', top: 7,  side: 7,  bot: 7,  minTier: 0, toolType: 'axe',  breakTime: 0.70, color: '#d97706' },
        { id: 7,  item: 'b_7',     name: 'Sand',           icon: '🟨', top: 8,  side: 8,  bot: 8,  minTier: 0, toolType: 'none', breakTime: 0.38, color: '#fde047' },
        { id: 8,  item: null,      name: 'Water',          icon: '🟦', top: 9,  side: 9,  bot: 9,  minTier: 9, toolType: 'none', breakTime: 99,   color: '#38bdf8', transparent: true },
        { id: 9,  item: 'b_9',     name: 'Bricks',         icon: '🟥', top: 10, side: 10, bot: 10, minTier: 1, toolType: 'pick', breakTime: 1.15, color: '#dc2626' },
        { id: 10, item: 'b_10',    name: 'Glass',          icon: '🪟', top: 11, side: 11, bot: 11, minTier: 0, toolType: 'none', breakTime: 0.30, color: '#bae6fd', transparent: true },
        { id: 11, item: 'b_11',    name: 'Glowstone',      icon: '💡', top: 12, side: 12, bot: 12, minTier: 0, toolType: 'none', breakTime: 0.45, color: '#facc15', emissive: true },
        { id: 12, item: 'diamond', name: 'Diamond Ore',    icon: '💎', top: 13, side: 13, bot: 13, minTier: 3, toolType: 'pick', breakTime: 2.00, color: '#22d3ee', emissive: true, coinBonus: 5 },
        { id: 13, item: 'coal',    name: 'Coal Ore',       icon: '⚫', top: 14, side: 14, bot: 14, minTier: 1, toolType: 'pick', breakTime: 1.35, color: '#475569' },
        { id: 14, item: 'b_14',    name: 'Cobblestone',    icon: '🧱', top: 15, side: 15, bot: 15, minTier: 1, toolType: 'pick', breakTime: 1.10, color: '#64748b' },
        { id: 15, item: 'iron',    name: 'Iron Ore',       icon: '⚙️', top: 16, side: 16, bot: 16, minTier: 2, toolType: 'pick', breakTime: 1.70, color: '#fdba74', coinBonus: 2 },
        { id: 16, item: 'b_16',    name: 'Obsidian',       icon: '🟣', top: 17, side: 17, bot: 17, minTier: 4, toolType: 'pick', breakTime: 2.50, color: '#a855f7', emissive: true, coinBonus: 10 },
        { id: 17, item: 'b_17',    name: 'Crafting Table', icon: '🧰', top: 18, side: 18, bot: 7,  minTier: 0, toolType: 'axe',  breakTime: 0.70, color: '#c2410c' },
        { id: 18, item: 'b_18',    name: 'Snow Block',     icon: '❄️', top: 19, side: 19, bot: 19, minTier: 0, toolType: 'none', breakTime: 0.35, color: '#f1f5f9' },
        { id: 19, item: 'b_19',    name: 'Cactus',         icon: '🌵', top: 6,  side: 6,  bot: 6,  minTier: 0, toolType: 'none', breakTime: 0.40, color: '#16a34a' },
        { id: 20, item: 'b_20',    name: 'Cube Trophy',    icon: '🧊', top: 13, side: 12, bot: 17, minTier: 0, toolType: 'pick', breakTime: 0.55, color: '#38bdf8', emissive: true }
    ];

    const TIER_NAMES = ['Any Hand', 'Wood Pickaxe', 'Stone Pickaxe', 'Iron Pickaxe', 'Diamond Pickaxe'];

    const ITEMS = {
        b_1:  { name: 'Grass',          icon: '🟩', blockId: 1,  color: '#4ade80' },
        b_2:  { name: 'Dirt',           icon: '🟫', blockId: 2,  color: '#a16207' },
        b_3:  { name: 'Stone',          icon: '🪨', blockId: 3,  color: '#94a3b8' },
        b_4:  { name: 'Oak Log',        icon: '🪵', blockId: 4,  color: '#92400e' },
        b_5:  { name: 'Leaves',         icon: '🌿', blockId: 5,  color: '#22c55e' },
        b_6:  { name: 'Oak Planks',     icon: '🪵', blockId: 6,  color: '#d97706' },
        b_7:  { name: 'Sand',           icon: '🟨', blockId: 7,  color: '#fde047' },
        b_9:  { name: 'Bricks',         icon: '🟥', blockId: 9,  color: '#dc2626' },
        b_10: { name: 'Glass',          icon: '🪟', blockId: 10, color: '#bae6fd' },
        b_11: { name: 'Glowstone',      icon: '💡', blockId: 11, color: '#facc15' },
        b_14: { name: 'Cobblestone',    icon: '🪨', blockId: 14, color: '#64748b' },
        b_16: { name: 'Obsidian',       icon: '🟣', blockId: 16, color: '#a855f7' },
        b_17: { name: 'Crafting Table', icon: '🧰', blockId: 17, color: '#c2410c' },
        b_18: { name: 'Snow',           icon: '❄️', blockId: 18, color: '#f1f5f9' },
        b_19: { name: 'Cactus',         icon: '🌵', blockId: 19, color: '#16a34a' },
        b_20: { name: 'Cube Trophy',    icon: '🧊', blockId: 20, color: '#38bdf8' },
        stick:        { name: 'Stick',           icon: '🥢', color: '#a16207' },
        coal:         { name: 'Coal',            icon: '⚫', color: '#334155' },
        iron:         { name: 'Iron Ingot',      icon: '⚙️', color: '#e2e8f0' },
        diamond:      { name: 'Diamond',         icon: '💎', color: '#22d3ee' },
        apple:        { name: 'Apple (+2 ❤️)',    icon: '🍎', food: 2, color: '#ef4444' },
        wood_pick:    { name: 'Wood Pickaxe',    icon: '⛏️', toolType: 'pick', tier: 1, speed: 2.3, dmg: 2, color: '#b45309' },
        stone_pick:   { name: 'Stone Pickaxe',   icon: '⛏️', toolType: 'pick', tier: 2, speed: 3.5, dmg: 2, color: '#64748b' },
        iron_pick:    { name: 'Iron Pickaxe',    icon: '⛏️', toolType: 'pick', tier: 3, speed: 5.2, dmg: 3, color: '#cbd5e1' },
        diamond_pick: { name: 'Diamond Pickaxe', icon: '⛏️', toolType: 'pick', tier: 4, speed: 7.5, dmg: 4, color: '#22d3ee' },
        wood_axe:     { name: 'Wood Axe',        icon: '🪓', toolType: 'axe',  tier: 1, speed: 3.0, dmg: 3, color: '#b45309' },
        iron_axe:     { name: 'Iron Axe',        icon: '🪓', toolType: 'axe',  tier: 3, speed: 5.5, dmg: 4, color: '#cbd5e1' },
        wood_sword:   { name: 'Wood Sword',      icon: '🗡️', toolType: 'sword', tier: 1, speed: 1.3, dmg: 3, color: '#b45309' },
        stone_sword:  { name: 'Stone Sword',     icon: '🗡️', toolType: 'sword', tier: 2, speed: 1.3, dmg: 4, color: '#64748b' },
        iron_sword:   { name: 'Iron Sword',      icon: '⚔️', toolType: 'sword', tier: 3, speed: 1.4, dmg: 6, color: '#e2e8f0' },
        diamond_sword:{ name: 'Diamond Sword',   icon: '⚔️', toolType: 'sword', tier: 4, speed: 1.5, dmg: 9, color: '#22d3ee' }
    };

    // 17 Authentic Minecraft Recipes (with classic 3x3 grid visuals!)
    const RECIPES = [
        { id: 'planks',      out: 'b_6',           qty: 4, cost: { b_4: 1 },                grid: ['🪵','','','','','','','',''], tip: 'Basic wood building block' },
        { id: 'sticks',      out: 'stick',         qty: 4, cost: { b_6: 2 },                grid: ['','🧱','','','🧱','','','',''], tip: 'Used for Pickaxes, Axes & Swords' },
        { id: 'table',       out: 'b_17',          qty: 1, cost: { b_6: 4 },                grid: ['🧱','🧱','','🧱','🧱','','','',''], tip: 'Right-click to open Crafting!' },
        { id: 'wood_pick',   out: 'wood_pick',     qty: 1, cost: { b_6: 3, stick: 2 },      grid: ['🧱','🧱','🧱','','🥢','','','🥢',''], tip: 'Tier 1: Unlocks Stone & Coal Ore!' },
        { id: 'wood_axe',    out: 'wood_axe',      qty: 1, cost: { b_6: 3, stick: 2 },      grid: ['🧱','🧱','','🧱','🥢','','','🥢',''], tip: 'Chops Trees & Planks 3x faster!' },
        { id: 'wood_sword',  out: 'wood_sword',    qty: 1, cost: { b_6: 2, stick: 1 },      grid: ['','🧱','','','🧱','','','🥢',''], tip: '3 DMG vs Zombies' },
        { id: 'stone_pick',  out: 'stone_pick',    qty: 1, cost: { b_14: 3, stick: 2 },     grid: ['🪨','🪨','🪨','','🥢','','','🥢',''], tip: 'Tier 2: Unlocks Iron Ore!' },
        { id: 'stone_sword', out: 'stone_sword',   qty: 1, cost: { b_14: 2, stick: 1 },     grid: ['','🪨','','','🪨','','','🥢',''], tip: '4 DMG vs Zombies' },
        { id: 'iron_pick',   out: 'iron_pick',     qty: 1, cost: { iron: 3, stick: 2 },     grid: ['⚙️','⚙️','⚙️','','🥢','','','🥢',''], tip: 'Tier 3: Unlocks Diamond Ore!' },
        { id: 'iron_axe',    out: 'iron_axe',      qty: 1, cost: { iron: 3, stick: 2 },     grid: ['⚙️','⚙️','','⚙️','🥢','','','🥢',''], tip: 'Chops wood 5.5x faster!' },
        { id: 'iron_sword',  out: 'iron_sword',    qty: 1, cost: { iron: 2, stick: 1 },     grid: ['','⚙️','','','⚙️','','','🥢',''], tip: '6 DMG vs Zombies' },
        { id: 'dia_pick',    out: 'diamond_pick',  qty: 1, cost: { diamond: 3, stick: 2 },  grid: ['💎','💎','💎','','🥢','','','🥢',''], tip: 'Tier 4: Unlocks Obsidian + Ultra Speed!' },
        { id: 'dia_sword',   out: 'diamond_sword', qty: 1, cost: { diamond: 2, stick: 1 },  grid: ['','💎','','','💎','','','🥢',''], tip: '9 DMG — 1-shots Zombies!' },
        { id: 'glass',       out: 'b_10',          qty: 4, cost: { b_7: 2, coal: 1 },       grid: ['🟨','🟨','','','⚫','','','',''], tip: 'Smelt Sand + Coal into Glass!' },
        { id: 'glow',        out: 'b_11',          qty: 4, cost: { coal: 2, b_7: 2 },       grid: ['','⚫','','🟨','🟨','','','⚫',''], tip: 'Bright glowing night lantern block!' },
        { id: 'bricks',      out: 'b_9',           qty: 4, cost: { b_14: 4, coal: 1 },      grid: ['🪨','🪨','','🪨','🪨','','','⚫',''], tip: 'Classic red builder bricks!' },
        { id: 'trophy',      out: 'b_20',          qty: 1, cost: { diamond: 1, b_11: 2 },   grid: ['','💡','','','💎','','','💡',''], tip: 'Legendary glowing CubeCraft Trophy!' }
    ];

    const CREATIVE_HOTBAR = ['diamond_pick', 'b_1', 'b_6', 'b_14', 'b_9', 'b_10', 'b_11', 'b_17', 'b_20'];

    // -------------------------------------------------------------------------
    // 2. PROCEDURAL 16x16 PIXEL-ART ATLAS (20 TILES)
    // -------------------------------------------------------------------------
    function buildTextureAtlasCanvas() {
        const c = document.createElement('canvas');
        c.width = ATLAS_TILES * 16;
        c.height = 16;
        const g = c.getContext('2d');
        const n2 = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
        const fill = (idx, fn) => {
            const ox = idx * 16;
            for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
                g.fillStyle = fn(x, y, n2(x, y, idx + 1));
                g.fillRect(ox + x, y, 1, 1);
            }
        };
        // 0 Grass top, 1 Grass side, 2 Dirt, 3 Stone
        fill(0, (x, y, n) => n < 0.25 ? '#2ea843' : (n < 0.65 ? '#48c759' : '#6be068'));
        fill(1, (x, y, n) => y < 3 + ((x * 5 + 3) % 3) ? (n < 0.4 ? '#35b44b' : '#58d663') : (n < 0.28 ? '#6d4426' : (n < 0.72 ? '#875734' : '#9c6740')));
        fill(2, (x, y, n) => n < 0.25 ? '#664023' : (n < 0.72 ? '#855634' : '#9e6b43'));
        fill(3, (x, y, n) => n < 0.28 ? '#6b7280' : (n < 0.74 ? '#86909e' : '#9ca3af'));
        // 4 Wood side, 5 Wood top, 6 Leaves, 7 Planks
        fill(4, (x, y, n) => x % 4 === 0 ? '#543318' : (n < 0.45 ? '#714724' : '#85562e'));
        fill(5, (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.4 ? '#59371b' : (Math.floor(d) % 2 === 0 ? '#c79a61' : '#a87c47'); });
        fill(6, (x, y, n) => n < 0.24 ? '#156129' : (n < 0.62 ? '#228b3b' : '#3ec458'));
        fill(7, (x, y, n) => (y % 4 === 0 || (x + Math.floor(y / 4) * 7) % 12 === 0) ? '#7d5227' : (n < 0.4 ? '#be894b' : '#d29c5c'));
        // 8 Sand, 9 Water, 10 Brick, 11 Glass, 12 Glowstone
        fill(8, (x, y, n) => n < 0.25 ? '#d9bf77' : (n < 0.75 ? '#eed68d' : '#faeaab'));
        fill(9, (x, y, n) => (x + y * 2) % 7 === 0 ? '#7dd3fc' : (n < 0.5 ? '#0284c7' : '#0ea5e9'));
        fill(10, (x, y, n) => (y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0) ? '#cbd5e1' : (n < 0.4 ? '#9f3329' : '#c04438'));
        fill(11, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? '#e0f2fe' : ((x + y === 7 || x + y === 8 || x + y === 22) && x > 2 && x < 13 ? '#ffffff' : '#7dd3fc'));
        fill(12, (x, y, n) => (x === 0 || y === 0 || x === 15 || y === 15) ? '#b45309' : (n < 0.28 ? '#f59e0b' : (n < 0.68 ? '#fde047' : '#fef9c3')));
        // 13 Diamond Ore, 14 Coal Ore, 15 Cobble, 16 Iron Ore
        const oreSpot = (x, y) => (x >= 3 && x <= 5 && y >= 3 && y <= 5) || (x >= 10 && x <= 12 && y >= 4 && y <= 6) || (x >= 5 && x <= 8 && y >= 9 && y <= 12) || (x >= 11 && x <= 13 && y >= 11 && y <= 13);
        fill(13, (x, y, n) => oreSpot(x, y) ? ((x + y) % 2 === 0 ? '#22d3ee' : '#a5f3fc') : (n < 0.35 ? '#64748b' : '#8593a6'));
        fill(14, (x, y, n) => oreSpot(x, y) ? ((x + y) % 2 === 0 ? '#0f172a' : '#1e293b') : (n < 0.35 ? '#64748b' : '#8593a6'));
        fill(15, (x, y, n) => (y % 5 === 0 || (x + Math.floor(y / 5) * 4) % 7 === 0) ? '#475569' : (n < 0.3 ? '#6b7280' : (n < 0.72 ? '#848e9c' : '#a3acb8')));
        fill(16, (x, y, n) => oreSpot(x, y) ? ((x + y) % 2 === 0 ? '#ea580c' : '#fed7aa') : (n < 0.35 ? '#64748b' : '#8593a6'));
        // 17 Obsidian, 18 Crafting Table, 19 Snow
        fill(17, (x, y, n) => n < 0.16 ? '#7e22ce' : (n < 0.42 ? '#3b0764' : '#1e1033'));
        fill(18, (x, y) => {
            if (x === 0 || y === 0 || x === 15 || y === 15) return '#5c3416';
            if (x === 5 || x === 10 || y === 5 || y === 10) return '#3b1f0c';
            return ((x + y) % 2 === 0) ? '#d99b52' : '#c4863d';
        });
        fill(19, (x, y, n) => n < 0.2 ? '#dbeafe' : (n < 0.65 ? '#f1f5f9' : '#ffffff'));
        return c;
    }

    // -------------------------------------------------------------------------
    // 3. DETERMINISTIC INFINITE 2D NOISE & CHUNK STREAMER
    // -------------------------------------------------------------------------
    function hash2(ix, iz, seed) {
        let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function smoothNoise(x, z, seed) {
        const ix = Math.floor(x), iz = Math.floor(z);
        const fx = x - ix, fz = z - iz;
        const ux = fx * fx * (3 - 2 * fx);
        const uz = fz * fz * (3 - 2 * fz);
        const a = hash2(ix, iz, seed);
        const b = hash2(ix + 1, iz, seed);
        const c = hash2(ix, iz + 1, seed);
        const d = hash2(ix + 1, iz + 1, seed);
        return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }

    function fbm(x, z, seed) {
        return smoothNoise(x * 0.045, z * 0.045, seed) * 0.62
             + smoothNoise(x * 0.11, z * 0.11, seed + 17) * 0.28
             + smoothNoise(x * 0.24, z * 0.24, seed + 53) * 0.10;
    }

    function getBiomeAt(wx, wz, seed) {
        if (Math.abs(wx) < 12 && Math.abs(wz) < 12) return 'forest'; // Guaranteed lush starter biome!
        const temp = smoothNoise(wx * 0.018 + 31, wz * 0.018 - 19, seed + 101);
        const moist = smoothNoise(wx * 0.018 - 11, wz * 0.018 + 47, seed + 209);
        if (temp > 0.66 && moist < 0.48) return 'desert';
        if (temp < 0.34) return 'snow';
        if (moist > 0.52) return 'forest';
        return 'plains';
    }

    function createInfiniteWorld(seedVal) {
        const seed = seedVal || 2026;
        const chunks = new Map();
        const edits = new Map(); // Sparse player edits: "x,y,z" -> blockId

        const cKey = (cx, cz) => cx + ',' + cz;
        const eKey = (x, y, z) => x + ',' + y + ',' + z;
        const floorDiv = (v, n) => Math.floor(v / n);
        const mod = (v, n) => ((v % n) + n) % n;

        function generateChunk(cx, cz) {
            const vox = new Uint8Array(CS * CH * CS);
            const lIdx = (lx, y, lz) => (y * CS + lz) * CS + lx;
            const setL = (lx, y, lz, id) => {
                if (lx >= 0 && lx < CS && y >= 0 && y < CH && lz >= 0 && lz < CS) vox[lIdx(lx, y, lz)] = id;
            };
            const getL = (lx, y, lz) => (lx >= 0 && lx < CS && y >= 0 && y < CH && lz >= 0 && lz < CS) ? vox[lIdx(lx, y, lz)] : 0;

            const baseX = cx * CS;
            const baseZ = cz * CS;

            for (let lz = 0; lz < CS; lz++) {
                for (let lx = 0; lx < CS; lx++) {
                    const wx = baseX + lx;
                    const wz = baseZ + lz;
                    const biome = getBiomeAt(wx, wz, seed);
                    const n = fbm(wx, wz, seed);
                    let h = Math.round(5 + n * (biome === 'snow' ? 14 : (biome === 'desert' ? 7 : 9)));
                    h = Math.max(4, Math.min(CH - 6, h));

                    // Gentle flat starter clearing around cabin, starter tree & ore showcase
                    if (wx >= -4 && wx <= 14 && wz >= -5 && wz <= 9) h = 9;

                    for (let y = 0; y <= h; y++) {
                        if (y === 0) setL(lx, y, lz, 3); // indestructible bedrock layer
                        else if (y < h - 2) {
                            const r = hash2(wx * 3 + y * 13, wz * 5 - y * 7, seed + 77);
                            if (y <= 3 && r < 0.045) setL(lx, y, lz, 16);      // Obsidian near bedrock
                            else if (y <= 7 && r < 0.085) setL(lx, y, lz, 12); // Diamond Cube Ore!
                            else if (y <= 11 && r < 0.145) setL(lx, y, lz, 15);// Iron Ore
                            else if (r < 0.22) setL(lx, y, lz, 13);            // Coal Ore
                            else setL(lx, y, lz, 3);                           // Stone
                        } else if (y < h) {
                            setL(lx, y, lz, biome === 'desert' || h <= WATER_Y + 1 ? 7 : (biome === 'snow' && h > 13 ? 3 : 2));
                        } else {
                            if (biome === 'desert' || h <= WATER_Y + 1) setL(lx, y, lz, 7);
                            else if (biome === 'snow' && h >= 11) setL(lx, y, lz, 18);
                            else setL(lx, y, lz, 1);
                        }
                    }
                    if (h < WATER_Y) {
                        for (let y = h + 1; y <= WATER_Y; y++) setL(lx, y, lz, 8);
                    }

                    // Trees & Cacti (keep away from chunk border 2px so canopies stay seamless inside chunk!)
                    if (lx >= 2 && lx <= CS - 3 && lz >= 2 && lz <= CS - 3 && h > WATER_Y + 1) {
                        const nearSpawn = wx >= -5 && wx <= 14 && wz >= -5 && wz <= 10;
                        const tr = hash2(wx, wz, seed + 555);
                        if (!nearSpawn && biome === 'desert' && tr < 0.015) {
                            const ch = 2 + Math.floor(tr * 150) % 2;
                            for (let ty = 1; ty <= ch; ty++) setL(lx, h + ty, lz, 19);
                        } else if (!nearSpawn && (biome === 'forest' ? tr < 0.032 : (biome === 'plains' ? tr < 0.008 : tr < 0.012)) && getL(lx, h, lz) === 1) {
                            const th = 4 + (Math.abs(wx + wz) % 2);
                            for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, 4);
                            for (let dx = -2; dx <= 2; dx++) {
                                for (let dz = -2; dz <= 2; dz++) {
                                    for (let dy = th - 1; dy <= th + 1; dy++) {
                                        if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - th) <= 3 && !(dx === 0 && dz === 0 && dy < th)) {
                                            if (getL(lx + dx, h + dy, lz + dz) === 0) setL(lx + dx, h + dy, lz + dz, 5);
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Starter Chunk (0, 0): Cozy Cabin with Crafting Table + Visible Ore Cliff for Immediate Fun!
            if (cx === 0 && cz === 0) {
                for (let x = 2; x <= 6; x++) {
                    for (let z = 1; z <= 4; z++) {
                        setL(x, 9, z, 6);
                        const edge = x === 2 || x === 6 || z === 1 || z === 4;
                        const door = x === 4 && z === 4;
                        if (edge && !door) {
                            setL(x, 10, z, (x === 2 || x === 6) && (z === 1 || z === 4) ? 4 : 6);
                            setL(x, 11, z, (z === 1 && (x === 3 || x === 5)) || (x === 6 && z === 2) ? 10 : 6);
                        }
                        setL(x, 12, z, 9);
                    }
                }
                setL(4, 12, 2, 11); // Glowstone skylight
                setL(3, 10, 2, 17); // Built-in Crafting Table inside cabin!
                setL(1, 10, 4, 17); // Outdoor Crafting Table right by the front door!
                // Handy Oak Tree right beside cabin for Survival wood start
                for (let y = 10; y <= 13; y++) setL(9, y, 3, 4);
                for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 13; dy <= 14; dy++) {
                    if (!(dx === 0 && dz === 0 && dy === 13)) setL(9 + dx, dy, 3 + dz, 5);
                }
                // Exposed Starter Ore Vein Ridge sitting flush on y=9 (enough to progress every pickaxe tier!)
                // Row z=4: Stone x3 + Coal x3
                setL(11, 10, 4, 3);  setL(12, 10, 4, 3);  setL(13, 10, 4, 3);
                setL(11, 11, 4, 13); setL(12, 11, 4, 13); setL(13, 11, 4, 13);
                // Row z=5: Iron Ore x3 + Diamond Cube Ore x3 + Obsidian x2
                setL(11, 10, 5, 15); setL(12, 10, 5, 15); setL(13, 10, 5, 15);
                setL(11, 11, 5, 12); setL(12, 11, 5, 12); setL(13, 11, 5, 12);
                setL(11, 10, 6, 16); setL(12, 10, 6, 16);
            }

            // Re-apply any saved player edits in this chunk
            for (const [k, val] of edits.entries()) {
                const parts = k.split(',');
                const ex = parseInt(parts[0], 10), ey = parseInt(parts[1], 10), ez = parseInt(parts[2], 10);
                if (floorDiv(ex, CS) === cx && floorDiv(ez, CS) === cz) {
                    setL(mod(ex, CS), ey, mod(ez, CS), val);
                }
            }

            const chunk = { cx, cz, vox, vbo: null, vertCount: 0, dirty: true };
            chunks.set(cKey(cx, cz), chunk);
            // Keep water/glass chunk boundaries seamless when streaming new chunks
            const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const [dx, dz] of dirs) {
                const nb = chunks.get(cKey(cx + dx, cz + dz));
                if (nb && nb.vbo) nb.dirty = true;
            }
            return chunk;
        }

        function getChunk(cx, cz, createIfMissing) {
            const k = cKey(cx, cz);
            let ch = chunks.get(k);
            if (!ch && createIfMissing) ch = generateChunk(cx, cz);
            return ch || null;
        }

        function get(wx, wy, wz) {
            if (wy < 0 || wy >= CH) return 0;
            const cx = floorDiv(wx, CS), cz = floorDiv(wz, CS);
            const ch = chunks.get(cKey(cx, cz));
            if (!ch) return 0;
            return ch.vox[(wy * CS + mod(wz, CS)) * CS + mod(wx, CS)];
        }

        function set(wx, wy, wz, id) {
            if (wy <= 0 || wy >= CH) return false;
            const cx = floorDiv(wx, CS), cz = floorDiv(wz, CS);
            const ch = getChunk(cx, cz, true);
            const lx = mod(wx, CS), lz = mod(wz, CS);
            ch.vox[(wy * CS + lz) * CS + lx] = id;
            ch.dirty = true;
            edits.set(eKey(wx, wy, wz), id);
            // Mark neighbor chunks dirty when editing on a chunk boundary
            if (lx === 0) { const n = getChunk(cx - 1, cz, false); if (n) n.dirty = true; }
            if (lx === CS - 1) { const n = getChunk(cx + 1, cz, false); if (n) n.dirty = true; }
            if (lz === 0) { const n = getChunk(cx, cz - 1, false); if (n) n.dirty = true; }
            if (lz === CS - 1) { const n = getChunk(cx, cz + 1, false); if (n) n.dirty = true; }
            return true;
        }

        function ensureAround(px, pz, gl, maxNewPerFrame = 3) {
            const pcx = floorDiv(Math.floor(px), CS);
            const pcz = floorDiv(Math.floor(pz), CS);
            let built = 0;
            outer: for (let r = 0; r <= VIEW_RAD; r++) {
                for (let dz = -r; dz <= r; dz++) {
                    for (let dx = -r; dx <= r; dx++) {
                        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                        const cx = pcx + dx, cz = pcz + dz;
                        if (!chunks.has(cKey(cx, cz))) {
                            generateChunk(cx, cz);
                            built++;
                            if (built >= maxNewPerFrame) break outer;
                        }
                    }
                }
            }
            // Unload far chunks beyond radius + 2 so infinite exploration uses constant RAM!
            for (const [k, ch] of chunks.entries()) {
                if (Math.abs(ch.cx - pcx) > VIEW_RAD + 2 || Math.abs(ch.cz - pcz) > VIEW_RAD + 2) {
                    if (gl && ch.vbo) gl.deleteBuffer(ch.vbo);
                    chunks.delete(k);
                }
            }
        }

        function groundHeight(wx, wz) {
            const ix = Math.floor(wx), iz = Math.floor(wz);
            getChunk(floorDiv(ix, CS), floorDiv(iz, CS), true);
            for (let y = CH - 2; y >= 1; y--) {
                const id = get(ix, y, iz);
                if (id !== 0 && id !== 8) return y + 1;
            }
            return 10;
        }

        return { seed, chunks, edits, get, set, getChunk, ensureAround, groundHeight, getBiomeAt: (x, z) => getBiomeAt(x, z, seed) };
    }

    // -------------------------------------------------------------------------
    // 4. PER-CHUNK FACE-CULLED MESH BUILDER & 3D DDA RAYCASTER
    // -------------------------------------------------------------------------
    const FACES = [
        { dir: [0, 1, 0],  light: 1.00, tex: 'top',  v: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
        { dir: [0, -1, 0], light: 0.54, tex: 'bot',  v: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
        { dir: [0, 0, 1],  light: 0.90, tex: 'side', v: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
        { dir: [0, 0, -1], light: 0.72, tex: 'side', v: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
        { dir: [1, 0, 0],  light: 0.82, tex: 'side', v: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
        { dir: [-1, 0, 0], light: 0.76, tex: 'side', v: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] }
    ];
    const QUAD_UV = [[0, 1], [1, 1], [1, 0], [0, 0]];
    const QUAD_IDX = [0, 1, 2, 0, 2, 3];

    function buildChunkMesh(world, ch) {
        const verts = [];
        const bx = ch.cx * CS, bz = ch.cz * CS;
        for (let y = 0; y < CH; y++) {
            for (let lz = 0; lz < CS; lz++) {
                for (let lx = 0; lx < CS; lx++) {
                    const id = ch.vox[(y * CS + lz) * CS + lx];
                    if (id === 0) continue;
                    const def = BLOCKS[id];
                    if (!def) continue;
                    const wx = bx + lx, wz = bz + lz;
                    for (let fi = 0; fi < 6; fi++) {
                        const f = FACES[fi];
                        const nid = world.get(wx + f.dir[0], y + f.dir[1], wz + f.dir[2]);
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
                            const yy = (id === 8 && p[1] === 1) ? y + 0.86 : y + p[1];
                            verts.push(wx + p[0], yy, wz + p[2], uv[0] === 0 ? u0 : u1, uv[1] === 0 ? 0.015 : 0.985, light);
                        }
                    }
                }
            }
        }
        return new Float32Array(verts);
    }

    function raycastVoxel(world, ox, oy, oz, dx, dy, dz, maxDist) {
        let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
        const stepX = dx >= 0 ? 1 : -1, stepY = dy >= 0 ? 1 : -1, stepZ = dz >= 0 ? 1 : -1;
        const tDX = dx !== 0 ? Math.abs(1 / dx) : 1e9;
        const tDY = dy !== 0 ? Math.abs(1 / dy) : 1e9;
        const tDZ = dz !== 0 ? Math.abs(1 / dz) : 1e9;
        let tMX = dx !== 0 ? ((dx > 0 ? x + 1 - ox : ox - x) * tDX) : 1e9;
        let tMY = dy !== 0 ? ((dy > 0 ? y + 1 - oy : oy - y) * tDY) : 1e9;
        let tMZ = dz !== 0 ? ((dz > 0 ? z + 1 - oz : oz - z) * tDZ) : 1e9;
        let prev = { x, y, z }, dist = 0;
        for (let i = 0; i < 44 && dist <= maxDist; i++) {
            const id = world.get(x, y, z);
            if (id !== 0 && id !== 8) return { hit: { x, y, z, id }, prev };
            prev = { x, y, z };
            if (tMX < tMY && tMX < tMZ) { dist = tMX; tMX += tDX; x += stepX; }
            else if (tMY < tMZ) { dist = tMY; tMY += tDY; y += stepY; }
            else { dist = tMZ; tMZ += tDZ; z += stepZ; }
        }
        return null;
    }

    function mat4Perspective(fovRad, aspect, near, far) {
        const f = 1.0 / Math.tan(fovRad / 2), nf = 1 / (near - far);
        return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }

    function mat4ViewFPS(px, py, pz, yaw, pitch) {
        const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        const rx = cy, ry = 0, rz = -sy;
        const ux = sy * sp, uy = cp, uz = cy * sp;
        const bx = sy * cp, by = -sp, bz = cy * cp;
        return new Float32Array([
            rx, ux, bx, 0, ry, uy, by, 0, rz, uz, bz, 0,
            -(rx * px + ry * py + rz * pz),
            -(ux * px + uy * py + uz * pz),
            -(bx * px + by * py + bz * pz), 1
        ]);
    }

    // Export Core for Node automated tests!
    global.CubeCraftCore = { CS, CH, BLOCKS, ITEMS, RECIPES, TIER_NAMES, createInfiniteWorld, buildChunkMesh, raycastVoxel };

    // -------------------------------------------------------------------------
    // 5. MAIN CUBECRAFT 3D INTERACTIVE RUNTIME
    // -------------------------------------------------------------------------
    function initCubeCraftGame() {
        const glCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft') : null;
        const hudCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft-hud') : null;
        if (!glCanvas || !hudCanvas || !Extra || !H_API) return;

        const gl = glCanvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true })
            || glCanvas.getContext('experimental-webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
        const hctx = hudCanvas.getContext('2d');
        const W = hudCanvas.width, H = hudCanvas.height;

        let worldProg = null, colorProg = null, dynBuf = null, atlasTex = null;
        if (gl) {
            const makeS = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
            const makeP = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, makeS(gl.VERTEX_SHADER, vs)); gl.attachShader(p, makeS(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; };
            worldProg = makeP(
                `attribute vec3 aPos; attribute vec2 aUv; attribute float aLight;
                 uniform mat4 uProj; uniform mat4 uView;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() { vec4 mv = uView * vec4(aPos, 1.0); vDist = length(mv.xyz); vUv = aUv; vLight = aLight; gl_Position = uProj * mv; }`,
                `precision mediump float; uniform sampler2D uAtlas; uniform vec3 uFog; uniform float uSkyLight;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() {
                   vec4 tex = texture2D(uAtlas, vUv);
                   float shade = min(1.22, vLight * (vLight > 1.1 ? 1.0 : uSkyLight));
                   vec3 col = mix(tex.rgb * shade, uFog, smoothstep(24.0, 46.0, vDist));
                   gl_FragColor = vec4(col, 1.0);
                 }`
            );
            colorProg = makeP(
                `attribute vec3 aPos; attribute vec3 aCol; uniform mat4 uProj; uniform mat4 uView; varying vec3 vCol;
                 void main() { vCol = aCol; gl_Position = uProj * uView * vec4(aPos, 1.0); }`,
                `precision mediump float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }`
            );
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

        // Player & Game State
        let active = false, paused = false;
        let mode = 'survival'; // Default Survival so mining drops, tool tiers & crafting shine right away (Creative 1 click away!)
        let isNight = false, flyMode = false;
        let selectedSlot = 0;
        let blocksMined = 0, blocksPlaced = 0, diamondsFound = 0, craftedCount = 0;
        let hearts = 5, hurtCd = 0, handSwing = 0, elapsed = 0;
        let lastSpaceTap = 0, lastWTap = 0, sprinting = false, fovCur = 68;

        // Rock-solid Jump state (fixes every grounded-flicker bug!)
        let coyoteTimer = 0;
        let jumpBufferTimer = 0;
        let jumpBtnHeld = false;
        let mineBtnHeld = false;

        // Progressive Mining State (like real Minecraft!)
        let miningTargetKey = '';
        let miningProgress = 0; // 0..1

        // Survival Inventory & 9-Slot Hotbar
        let inv = Object.create(null);
        let survivalHotbar = new Array(9).fill(null);

        function resetSurvivalInventory() {
            inv = Object.create(null);
            survivalHotbar = new Array(9).fill(null);
            // Start with 2 crisp Apples so Survival feels welcoming!
            addItem('apple', 2);
        }

        function addItem(itemKey, count = 1) {
            if (!itemKey || !ITEMS[itemKey] || count <= 0) return;
            inv[itemKey] = (inv[itemKey] || 0) + count;
            if (!survivalHotbar.includes(itemKey)) {
                const empty = survivalHotbar.indexOf(null);
                if (empty >= 0) survivalHotbar[empty] = itemKey;
            }
        }

        function consumeItem(itemKey, count = 1) {
            if (mode === 'creative') return true;
            if ((inv[itemKey] || 0) < count) return false;
            inv[itemKey] -= count;
            if (inv[itemKey] <= 0) {
                delete inv[itemKey];
                const idx = survivalHotbar.indexOf(itemKey);
                if (idx >= 0) survivalHotbar[idx] = null;
            }
            return true;
        }

        function activeHotbarList() {
            return mode === 'creative' ? CREATIVE_HOTBAR : survivalHotbar;
        }

        function getHeldItemKey() {
            return activeHotbarList()[selectedSlot] || null;
        }

        function getHeldToolInfo() {
            const k = getHeldItemKey();
            const it = k ? ITEMS[k] : null;
            if (mode === 'creative') return { toolType: 'pick', tier: 4, speed: 99, dmg: 9 };
            if (!it || !it.toolType) return { toolType: 'hand', tier: 0, speed: 1.0, dmg: 1 };
            return { toolType: it.toolType, tier: it.tier || 0, speed: it.speed || 1.0, dmg: it.dmg || 1 };
        }

        let world = createInfiniteWorld(2026);
        let player = { x: 4.5, y: 10.01, z: 7.4, vx: 0, vy: 0, vz: 0, yaw: 0.12, pitch: -0.14, grounded: true };
        let targetHit = null;
        let mobs = [];
        const popups = [];
        const breakParts = [];
        const keys = Object.create(null);
        let lookDrag = { active: false, id: null, lx: 0, ly: 0, moved: false };
        let moveJoy = { active: false, id: null, sx: 0, sy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };

        // Web Audio SFX
        let localAc = null;
        function playCraftSfx(kind) {
            try {
                if (typeof global.soundEnabled !== 'undefined' && !global.soundEnabled) return;
                const ac = (typeof global.getAudioContext === 'function' ? global.getAudioContext() : null) || localAc || (localAc = new (global.AudioContext || global.webkitAudioContext)());
                if (!ac) return;
                if (ac.state === 'suspended') ac.resume().catch(() => {});
                const t = ac.currentTime, osc = ac.createOscillator(), g = ac.createGain();
                if (kind === 'hit') { osc.type = 'triangle'; osc.frequency.setValueAtTime(160, t); osc.frequency.exponentialRampToValueAtTime(90, t + 0.05); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
                else if (kind === 'mine') { osc.type = 'square'; osc.frequency.setValueAtTime(210, t); osc.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.10); }
                else if (kind === 'place') { osc.type = 'triangle'; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(390, t + 0.08); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); }
                else if (kind === 'craft') { osc.type = 'triangle'; osc.frequency.setValueAtTime(523, t); osc.frequency.exponentialRampToValueAtTime(1046, t + 0.16); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); }
                else if (kind === 'diamond') { osc.type = 'sine'; osc.frequency.setValueAtTime(880, t); osc.frequency.exponentialRampToValueAtTime(1320, t + 0.2); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); }
                else if (kind === 'jump') { osc.type = 'sine'; osc.frequency.setValueAtTime(220, t); osc.frequency.exponentialRampToValueAtTime(380, t + 0.09); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.10); }
                else { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(52, t + 0.18); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.20); }
                osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t + 0.24);
            } catch (_) {}
        }

        function spawnMobsAround(px, pz) {
            mobs = [];
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + 0.4;
                const d = 9 + (i % 3) * 5;
                const mx = px + Math.cos(a) * d, mz = pz + Math.sin(a) * d;
                mobs.push({ type: i % 3 === 0 ? 'pig' : 'sheep', x: mx, y: world.groundHeight(mx, mz), z: mz, yaw: a, hp: 2, timer: 1.5, hurt: 0 });
            }
            if (mode === 'survival') {
                for (let i = 0; i < 4; i++) {
                    const a = i * 1.6 + 0.8;
                    const mx = px + Math.cos(a) * 18, mz = pz + Math.sin(a) * 18;
                    mobs.push({ type: 'zombie', x: mx, y: world.groundHeight(mx, mz), z: mz, yaw: 0, hp: 5, timer: 0, hurt: 0 });
                }
            }
        }

        function announceStatus(msg) {
            const live = document.getElementById('cubecraft-live-status');
            if (live) live.textContent = msg;
            const st = document.getElementById('cubecraft-status');
            if (st) st.textContent = msg;
        }

        function addPopup(text, color) {
            popups.push({ x: W / 2 + (Math.random() - 0.5) * 80, y: H / 2 - 42, text, color: color || '#fde047', life: 1.1 });
        }

        function spawnBreakParticles(color, count = 10) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140;
                breakParts.push({ x: W / 2, y: H / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, s: 4 + Math.random() * 5, color: color || '#cbd5e1', life: 0.42 });
            }
        }

        function syncHotbarDOM() {
            const list = activeHotbarList();
            document.querySelectorAll('.cc-hotbar-slot').forEach((btn, idx) => {
                const k = list[idx];
                const it = k ? ITEMS[k] : null;
                btn.setAttribute('aria-pressed', idx === selectedSlot ? 'true' : 'false');
                if (it) {
                    const cnt = mode === 'creative' ? '∞' : (inv[k] || 0);
                    const badge = it.toolType ? '' : ` ×${cnt}`;
                    btn.textContent = `${idx + 1} ${it.icon} ${it.name.split(' ')[0]}${badge}`;
                    btn.title = `${idx + 1}: ${it.name}${mode === 'survival' && !it.toolType ? ' (' + cnt + ')' : ''}`;
                } else {
                    btn.textContent = `${idx + 1} · Empty`;
                    btn.title = `Slot ${idx + 1} (Empty — Mine blocks or press E to Craft!)`;
                }
            });
        }

        function syncHUD() {
            const totalScore = blocksMined + blocksPlaced + craftedCount * 5 + diamondsFound * 10;
            const heldK = getHeldItemKey();
            const heldName = heldK && ITEMS[heldK] ? ITEMS[heldK].name : 'Bare Hand';
            H_API.setElText('cubecraft-score', totalScore);
            H_API.setElText('cubecraft-stat2', heldName);
            H_API.setElText('cubecraft-stat3', mode === 'creative' ? (flyMode ? 'FLY 🕊️' : 'CREATIVE') : `❤️ ${hearts}/5`);
            H_API.saveBestScore(BEST_KEY, totalScore, 'cubecraft-best');

            const setP = (id, val) => { const el = document.getElementById(id); if (el) el.setAttribute('aria-pressed', val ? 'true' : 'false'); };
            setP('btn-cc-creative', mode === 'creative');
            setP('btn-cc-survival', mode === 'survival');
            setP('btn-cc-fly', flyMode);
            setP('btn-cc-night', isNight);
            syncHotbarDOM();
        }

        // ---------------------------------------------------------------------
        // 6. MINECRAFT CRAFTING DIALOG (NATIVE <dialog closedby="any">)
        // ---------------------------------------------------------------------
        function canCraftRecipe(r) {
            if (mode === 'creative') return true;
            for (const [k, need] of Object.entries(r.cost)) {
                if ((inv[k] || 0) < need) return false;
            }
            return true;
        }

        function craftRecipe(recipeId) {
            const r = RECIPES.find(x => x.id === recipeId);
            if (!r || !canCraftRecipe(r)) return false;
            if (mode === 'survival') {
                for (const [k, need] of Object.entries(r.cost)) consumeItem(k, need);
            }
            addItem(r.out, r.qty);
            craftedCount++;
            // Auto-select newly crafted tools or items in hotbar!
            const idx = survivalHotbar.indexOf(r.out);
            if (idx >= 0 && mode === 'survival') selectedSlot = idx;
            playCraftSfx('craft');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
            const outIt = ITEMS[r.out];
            announceStatus(`⚒️ Crafted ${outIt.icon} ${outIt.name}${r.qty > 1 ? ' ×' + r.qty : ''}!`);
            addPopup(`⚒️ +${r.qty} ${outIt.icon} ${outIt.name}!`, '#4ade80');
            syncHUD();
            renderCraftDialog();
            return true;
        }

        function renderCraftDialog() {
            const dlg = document.getElementById('cubecraft-craft-dialog');
            if (!dlg) return;
            const invBox = dlg.querySelector('#cc-craft-inv');
            const recBox = dlg.querySelector('#cc-craft-recipes');
            if (invBox) {
                const entries = Object.entries(inv).filter(([, c]) => c > 0);
                if (mode === 'creative') {
                    invBox.innerHTML = '<span class="cc-inv-pill">🎨 Creative Mode: Infinite Materials &amp; All Recipes Unlocked!</span>';
                } else if (entries.length === 0) {
                    invBox.innerHTML = '<span class="cc-inv-pill">🪵 Punch a Tree first to collect Oak Logs, then craft Planks, Sticks &amp; a Wood Pickaxe!</span>';
                } else {
                    invBox.innerHTML = entries.map(([k, c]) => {
                        const it = ITEMS[k];
                        const activeCls = getHeldItemKey() === k ? ' active' : '';
                        return `<button type="button" class="cc-inv-pill${activeCls}" data-equip="${k}">${it.icon} ${it.name} <strong>×${c}</strong></button>`;
                    }).join('');
                    invBox.querySelectorAll('[data-equip]').forEach(b => {
                        b.addEventListener('click', () => {
                            const k = b.getAttribute('data-equip');
                            let slot = survivalHotbar.indexOf(k);
                            if (slot < 0) { survivalHotbar[selectedSlot] = k; slot = selectedSlot; }
                            selectedSlot = slot;
                            syncHUD();
                            renderCraftDialog();
                        });
                    });
                }
            }
            if (recBox) {
                recBox.innerHTML = RECIPES.map(r => {
                    const ok = canCraftRecipe(r);
                    const outIt = ITEMS[r.out];
                    const costHtml = Object.entries(r.cost).map(([ck, need]) => {
                        const have = mode === 'creative' ? need : (inv[ck] || 0);
                        const cls = have >= need ? 'ok' : 'low';
                        return `<span class="cc-cost ${cls}">${ITEMS[ck].icon} ${ITEMS[ck].name} ${have}/${need}</span>`;
                    }).join(' ');
                    const gridHtml = r.grid.map(cell => `<span class="cc-gcell">${cell}</span>`).join('');
                    return `
                        <div class="cc-rec-card ${ok ? 'can' : ''}">
                            <div class="cc-g3">${gridHtml}</div>
                            <div class="cc-rec-info">
                                <div class="cc-rec-name">${outIt.icon} ${outIt.name}${r.qty > 1 ? ' ×' + r.qty : ''}</div>
                                <div class="cc-rec-tip">${r.tip}</div>
                                <div class="cc-rec-costs">${costHtml}</div>
                            </div>
                            <button type="button" class="cc-craft-btn" data-craft="${r.id}" ${ok ? '' : 'aria-disabled="true"'}>⚒️ Craft</button>
                        </div>
                    `;
                }).join('');
                recBox.querySelectorAll('[data-craft]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        if (btn.getAttribute('aria-disabled') === 'true') return;
                        craftRecipe(btn.getAttribute('data-craft'));
                    });
                });
            }
        }

        function openCraftDialog() {
            const dlg = document.getElementById('cubecraft-craft-dialog');
            if (!dlg) return;
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) {
                document.exitPointerLock();
            }
            mineBtnHeld = false;
            jumpBtnHeld = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            renderCraftDialog();
            if (!dlg.open) dlg.showModal();
        }

        // Feature-detected Safari light-dismiss fallback for Craft Dialog (modern-web-guidance: dialog)
        const craftDlgEl = document.getElementById('cubecraft-craft-dialog');
        if (craftDlgEl) {
            craftDlgEl.addEventListener('close', () => { craftDlgEl.returnValue = ''; });
            if (!('closedBy' in HTMLDialogElement.prototype)) {
                const outside = (e) => {
                    const r = craftDlgEl.getBoundingClientRect();
                    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
                };
                let downOut = false;
                craftDlgEl.addEventListener('pointerdown', (e) => { downOut = outside(e); });
                craftDlgEl.addEventListener('pointerup', (e) => { if (downOut && outside(e)) craftDlgEl.close(); });
            }
        }

        // ---------------------------------------------------------------------
        // 7. SPARSE INFINITE WORLD SAVE / LOAD
        // ---------------------------------------------------------------------
        function saveWorldToStorage() {
            try {
                const editArr = Array.from(world.edits.entries()).slice(-4000);
                localStorage.setItem(SAVE_KEY, JSON.stringify({
                    seed: world.seed,
                    edits: editArr,
                    p: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch },
                    inv,
                    hotbar: survivalHotbar,
                    mode,
                    mined: blocksMined,
                    placed: blocksPlaced,
                    diamonds: diamondsFound,
                    crafted: craftedCount
                }));
                announceStatus(`💾 Infinite CubeCraft world saved (${editArr.length} edited blocks + inventory)!`);
                if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
            } catch (_) {
                announceStatus('⚠️ Could not save world.');
            }
        }

        function tryLoadSavedWorld() {
            try {
                const raw = localStorage.getItem(SAVE_KEY);
                if (!raw) return false;
                const d = JSON.parse(raw);
                if (!d || typeof d.seed !== 'number') return false;
                world = createInfiniteWorld(d.seed);
                if (Array.isArray(d.edits)) {
                    for (const [k, v] of d.edits) world.edits.set(k, v);
                }
                if (d.p) {
                    player.x = d.p.x; player.y = d.p.y; player.z = d.p.z;
                    player.yaw = d.p.yaw || 0.12; player.pitch = d.p.pitch || -0.14;
                }
                if (d.inv && typeof d.inv === 'object') inv = Object.assign(Object.create(null), d.inv);
                if (Array.isArray(d.hotbar) && d.hotbar.length === 9) survivalHotbar = d.hotbar.slice();
                if (d.mode === 'creative' || d.mode === 'survival') mode = d.mode;
                blocksMined = d.mined || 0; blocksPlaced = d.placed || 0;
                diamondsFound = d.diamonds || 0; craftedCount = d.crafted || 0;
                world.ensureAround(player.x, player.z, gl, 25);
                return true;
            } catch (_) { return false; }
        }

        function generateFreshWorld() {
            for (const ch of world.chunks.values()) if (gl && ch.vbo) gl.deleteBuffer(ch.vbo);
            world = createInfiniteWorld(Math.floor(Math.random() * 99999));
            world.ensureAround(4.5, 7.4, gl, 25);
            player = { x: 4.5, y: world.groundHeight(4.5, 7.4) + 0.01, z: 7.4, vx: 0, vy: 0, vz: 0, yaw: 0.12, pitch: -0.14, grounded: true };
            hearts = 5;
            resetSurvivalInventory();
            spawnMobsAround(player.x, player.z);
            try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
            announceStatus('🌍 Generated a brand-new Infinite CubeCraft 3D world! Punch trees -> press E to Craft!');
            syncHUD();
        }

        // ---------------------------------------------------------------------
        // 8. MINING (TOOL TIERS + PROGRESSIVE CRACKING), PLACING & COMBAT
        // ---------------------------------------------------------------------
        function lookDir() {
            const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            return { x: -sy * cp, y: sp, z: -cy * cp };
        }

        function attackMobIfTargeted() {
            const dir = lookDir();
            const ex = player.x, ey = player.y + 1.52, ez = player.z;
            const tool = getHeldToolInfo();
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                const mx = m.x - ex, my = (m.y + 0.85) - ey, mz = m.z - ez;
                const dist = Math.hypot(mx, my, mz);
                if (dist < 4.2) {
                    const dot = (mx * dir.x + my * dir.y + mz * dir.z) / Math.max(0.01, dist);
                    if (dot > 0.86) {
                        handSwing = 1.0;
                        m.hp -= tool.dmg;
                        m.hurt = 0.25;
                        m.x += dir.x * 0.9; m.z += dir.z * 0.9;
                        playCraftSfx('mine');
                        spawnBreakParticles(m.type === 'zombie' ? '#4ade80' : '#f8fafc', 10);
                        if (m.hp <= 0) {
                            mobs.splice(i, 1);
                            if (m.type === 'zombie') {
                                H_API.safeCoins(10, 'Cube Zombie Defeated!', 'cubecraft', false);
                                addItem('iron', 1);
                                playCraftSfx('diamond');
                                addPopup('⚔️ ZOMBIE DEFEATED! +10 💰 +1 ⚙️', '#4ade80');
                            } else {
                                addItem('apple', 1);
                                addPopup('🍎 +1 Apple', '#fb7185');
                            }
                            syncHUD();
                        } else {
                            addPopup(`💥 -${tool.dmg} HP`, '#fb923c');
                        }
                        return true;
                    }
                }
            }
            return false;
        }

        function finishBreakingBlock(hit) {
            const { x, y, z, id } = hit;
            if (y === 0) { addPopup('🪨 Bedrock cannot break!', '#94a3b8'); return; }
            const def = BLOCKS[id];
            const tool = getHeldToolInfo();
            const canHarvest = mode === 'creative' || tool.tier >= def.minTier;

            world.set(x, y, z, 0);
            blocksMined++;
            spawnBreakParticles(def.color, 14);
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');

            if (!canHarvest) {
                playCraftSfx('mine');
                const req = TIER_NAMES[def.minTier] || 'a better Pickaxe';
                addPopup(`⚠️ Need ${req} to harvest ${def.name}!`, '#fb7185');
                announceStatus(`⚠️ ${def.name} broke without dropping! Craft a ${req} (press E) to harvest it!`);
            } else {
                // Drop real item into inventory!
                if (def.appleDrop && Math.random() < def.appleDrop) {
                    addItem('apple', 1);
                    addPopup('🍎 Found an Apple!', '#fb7185');
                } else if (def.item) {
                    addItem(def.item, 1);
                    const dropIt = ITEMS[def.item];
                    if (def.coinBonus) {
                        if (id === 12) diamondsFound++;
                        playCraftSfx('diamond');
                        H_API.safeCoins(def.coinBonus, `${def.name} Harvested!`, 'cubecraft', true);
                        addPopup(`${dropIt.icon} +1 ${dropIt.name}  •  +${def.coinBonus} 💰!`, '#22d3ee');
                    } else {
                        playCraftSfx('mine');
                        addPopup(`+1 ${dropIt.icon} ${dropIt.name}`, '#f8fafc');
                    }
                } else {
                    playCraftSfx('mine');
                }
            }
            miningProgress = 0;
            miningTargetKey = '';
            syncHUD();
        }

        function stepProgressiveMining(dt) {
            if (!targetHit) { miningProgress = 0; miningTargetKey = ''; return; }
            const hit = targetHit.hit;
            if (hit.y === 0) { miningProgress = 0; return; }
            const key = `${hit.x},${hit.y},${hit.z}`;
            if (key !== miningTargetKey) { miningTargetKey = key; miningProgress = 0; }
            const def = BLOCKS[hit.id];
            const tool = getHeldToolInfo();
            let mult = 1.0;
            if (mode === 'creative') mult = 99;
            else if (def.toolType === tool.toolType && tool.tier >= def.minTier) mult = tool.speed;
            else if (def.minTier > tool.tier) mult = 0.42; // Wrong tool mines noticeably slower (authentic Minecraft!)

            const dur = Math.max(0.06, def.breakTime / mult);
            miningProgress += dt / dur;
            handSwing = Math.max(handSwing, 0.35 + 0.55 * Math.abs(Math.sin(elapsed * 16)));
            if (Math.random() < dt * 10) {
                playCraftSfx('hit');
                spawnBreakParticles(def.color, 2);
            }
            if (miningProgress >= 1.0) {
                finishBreakingBlock(hit);
            }
        }

        function singleTapMine() {
            if (!active || paused) return;
            if (attackMobIfTargeted()) return;
            if (!targetHit) return;
            handSwing = 1.0;
            if (mode === 'creative') {
                finishBreakingBlock(targetHit.hit);
            } else {
                // Single tap gives a chunky 35% mine hit so tapping repeatedly OR holding both feel awesome!
                stepProgressiveMining(0.32);
            }
        }

        function placeOrUseAction() {
            if (!active || paused) return;
            // 1. Right-clicking a Crafting Table opens Crafting!
            if (targetHit && targetHit.hit.id === 17) {
                openCraftDialog();
                return;
            }
            // 2. Eating an Apple restores +2 Hearts in Survival!
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            if (heldIt && heldIt.food && mode === 'survival' && hearts < 5) {
                if (consumeItem(heldK, 1)) {
                    hearts = Math.min(5, hearts + heldIt.food);
                    playCraftSfx('craft');
                    addPopup('🍎 ATE APPLE! +2 ❤️', '#4ade80');
                    syncHUD();
                }
                return;
            }
            // 3. Place Block!
            if (!targetHit || !heldIt || !heldIt.blockId) {
                if (heldIt && !heldIt.blockId) addPopup(`${heldIt.icon} ${heldIt.name} is a tool — select a block to place!`, '#94a3b8');
                return;
            }
            const { x, y, z } = targetHit.prev;
            if (y <= 0 || y >= CH - 1) return;
            // Prevent placing inside player's own 3D AABB
            if (Math.abs((x + 0.5) - player.x) < 0.76 && Math.abs((z + 0.5) - player.z) < 0.76 &&
                (y + 1 > player.y + 0.04) && (y < player.y + 1.72)) {
                return;
            }
            if (!consumeItem(heldK, 1)) return;
            handSwing = 1.0;
            world.set(x, y, z, heldIt.blockId);
            blocksPlaced++;
            playCraftSfx('place');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
            syncHUD();
        }

        // ---------------------------------------------------------------------
        // 9. ROCK-SOLID MINECRAFT PHYSICS (FIXED JUMPING + SNEAK + SPRINT + SWIM)
        // ---------------------------------------------------------------------
        function isSolidAt(x, y, z) {
            const id = world.get(Math.floor(x), Math.floor(y), Math.floor(z));
            return id !== 0 && id !== 8;
        }

        function isSolidUnder(px, footY, pz) {
            const r = 0.26;
            return isSolidAt(px - r, footY, pz - r) || isSolidAt(px + r, footY, pz - r)
                || isSolidAt(px - r, footY, pz + r) || isSolidAt(px + r, footY, pz + r);
        }

        function playerCollides(px, py, pz) {
            const r = 0.27;
            const ys = [py + 0.001, py + 0.85, py + 1.62];
            for (const yy of ys) {
                if (isSolidAt(px - r, yy, pz - r) || isSolidAt(px + r, yy, pz - r)
                    || isSolidAt(px - r, yy, pz + r) || isSolidAt(px + r, yy, pz + r)) return true;
            }
            return false;
        }

        function requestJump() {
            if (!active || paused) return;
            jumpBufferTimer = 0.16;
        }

        function updateMobs(dt) {
            for (const m of mobs) {
                if (m.hurt > 0) m.hurt = Math.max(0, m.hurt - dt);
                m.timer -= dt;
                // Respawn far mobs near player as they explore the infinite world!
                if (Math.hypot(m.x - player.x, m.z - player.z) > 36) {
                    const a = Math.random() * Math.PI * 2;
                    m.x = player.x + Math.cos(a) * 18;
                    m.z = player.z + Math.sin(a) * 18;
                    m.y = world.groundHeight(m.x, m.z);
                }
                if (m.type === 'sheep' || m.type === 'pig') {
                    if (m.timer <= 0) { m.timer = 2 + Math.random() * 3; m.yaw += (Math.random() - 0.5) * 2.2; }
                    const nx = m.x + Math.sin(m.yaw) * 0.9 * dt, nz = m.z + Math.cos(m.yaw) * 0.9 * dt;
                    const ny = world.groundHeight(nx, nz);
                    if (Math.abs(ny - m.y) <= 1.2 && world.get(Math.floor(nx), ny - 1, Math.floor(nz)) !== 8) {
                        m.x = nx; m.z = nz; m.y = ny;
                    } else m.yaw += Math.PI * 0.7;
                } else if (m.type === 'zombie' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 20) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * 2.1 * dt, nz = m.z + (dz / d) * 2.1 * dt;
                        const ny = world.groundHeight(nx, nz);
                        if (Math.abs(ny - m.y) <= 1.4) { m.x = nx; m.z = nz; m.y = ny; }
                    }
                    if (d < 1.05 && Math.abs(player.y - m.y) < 1.5 && hurtCd <= 0 && mode === 'survival') {
                        hurtCd = 1.1; hearts--;
                        playCraftSfx('hurt');
                        addPopup('💔 ZOMBIE HIT! -1 ❤️', '#fb7185');
                        if (hearts <= 0) {
                            hearts = 5;
                            player.x = 4.5; player.y = world.groundHeight(4.5, 7.4) + 0.01; player.z = 7.4;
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
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 34 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
            for (let i = breakParts.length - 1; i >= 0; i--) {
                const p = breakParts[i]; p.life -= dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                if (p.life <= 0) breakParts.splice(i, 1);
            }

            // Stream infinite chunks around player continuously!
            world.ensureAround(player.x, player.z, gl, 2);

            if (!active) {
                const a = elapsed * 0.22;
                player.x = 5 + Math.cos(a) * 12;
                player.z = 4 + Math.sin(a) * 12;
                player.y = 15.2 + Math.sin(a * 2) * 0.6;
                player.yaw = Math.atan2(-(5 - player.x), -(4 - player.z));
                player.pitch = -0.36;
                updateMobs(dt);
                return;
            }
            if (paused) return;
            if (craftDlgEl && craftDlgEl.open) return;

            let fwd = 0, str = 0;
            if (keys.KeyW || keys.ArrowUp) fwd += 1;
            if (keys.KeyS || keys.ArrowDown) fwd -= 1;
            if (keys.KeyD || keys.ArrowRight) str += 1;
            if (keys.KeyA || keys.ArrowLeft) str -= 1;
            if (moveJoy.active) { fwd = -moveJoy.dy; str = moveJoy.dx; }

            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode);
            const wantSprint = Boolean(fwd > 0.2 && !sneaking && (keys.ControlLeft || keys.ControlRight || sprinting));
            if (fwd <= 0.1) sprinting = false;
            const targetFov = wantSprint ? 76 : (sneaking ? 65 : 68);
            fovCur += (targetFov - fovCur) * Math.min(1, dt * 10);

            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            let moveSpd = flyMode ? 9.5 : (sneaking ? 2.4 : (wantSprint ? 7.4 : 5.2));
            let mx = (-sy * fwd + cy * str), mz = (-cy * fwd - sy * str);
            const mLen = Math.hypot(mx, mz);
            if (mLen > 0.01) { mx = (mx / mLen) * moveSpd; mz = (mz / mLen) * moveSpd; }

            const inWater = world.get(Math.floor(player.x), Math.floor(player.y + 0.4), Math.floor(player.z)) === 8;

            // Grounded check + Coyote Time + Jump Buffer (100% reliable Minecraft jumping!)
            const onFloorNow = !flyMode && isSolidUnder(player.x, player.y - 0.07, player.z) && player.vy <= 0.1;
            player.grounded = onFloorNow;
            if (onFloorNow) coyoteTimer = 0.13;
            else coyoteTimer = Math.max(0, coyoteTimer - dt);

            const holdingJump = Boolean(keys.Space || jumpBtnHeld);
            if (holdingJump && !flyMode) jumpBufferTimer = 0.12;
            else jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

            if (flyMode) {
                let fy = 0;
                if (holdingJump) fy += 7.5;
                if (keys.ShiftLeft || keys.ShiftRight || keys.KeyC) fy -= 7.5;
                player.vy = fy;
            } else if (inWater) {
                player.vy = Math.max(-2.4, player.vy - 9 * dt);
                if (holdingJump) player.vy = 4.4;
                mx *= 0.65; mz *= 0.65;
            } else {
                if (jumpBufferTimer > 0 && coyoteTimer > 0) {
                    player.vy = 8.45; // Effortlessly clears 1.5 blocks!
                    player.grounded = false;
                    coyoteTimer = 0;
                    jumpBufferTimer = 0;
                    playCraftSfx('jump');
                    if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
                }
                player.vy = Math.max(-26, player.vy - 22.5 * dt);
            }

            // Horizontal movement with Minecraft Shift-Sneak edge-safety!
            const nx = player.x + mx * dt;
            if (!playerCollides(nx, player.y, player.z)) {
                if (!sneaking || !player.grounded || isSolidUnder(nx, player.y - 0.12, player.z)) player.x = nx;
            }
            const nz = player.z + mz * dt;
            if (!playerCollides(player.x, player.y, nz)) {
                if (!sneaking || !player.grounded || isSolidUnder(player.x, player.y - 0.12, nz)) player.z = nz;
            }

            // Vertical movement with tunnel-proof substeps & zero-jitter floor-top snap!
            const totalDy = player.vy * dt;
            const steps = Math.max(1, Math.ceil(Math.abs(totalDy) / 0.35));
            const stepDy = totalDy / steps;
            for (let s = 0; s < steps; s++) {
                const ny = Math.max(1.001, Math.min(CH + 8, player.y + stepDy));
                if (!playerCollides(player.x, ny, player.z)) {
                    player.y = ny;
                } else {
                    if (player.vy < 0) {
                        player.y = Math.floor(ny + 0.001) + 1.001;
                        player.grounded = true;
                        coyoteTimer = 0.13;
                    }
                    player.vy = 0;
                    break;
                }
            }

            // Raycast & Progressive Mining!
            const d = lookDir();
            targetHit = raycastVoxel(world, player.x, player.y + (sneaking ? 1.32 : 1.52), player.z, d.x, d.y, d.z, 6.2);
            if (mineBtnHeld) {
                stepProgressiveMining(dt);
            } else {
                miningProgress = 0;
            }

            updateMobs(dt);
        }

        // ---------------------------------------------------------------------
        // 10. WEBGL 3D RENDERING (INFINITE CHUNKS + CLOUDS + MOBS + WIREFRAME)
        // ---------------------------------------------------------------------
        function pushBox(arr, x, y, z, sx, sy, sz, col) {
            const x0 = x, x1 = x + sx, y0 = y, y1 = y + sy, z0 = z, z1 = z + sz;
            const fcs = [
                { v: [[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]], s: 1.0 },
                { v: [[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]], s: 0.6 },
                { v: [[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], s: 0.9 },
                { v: [[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]], s: 0.75 },
                { v: [[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]], s: 0.82 },
                { v: [[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]], s: 0.78 }
            ];
            for (const f of fcs) for (const qi of QUAD_IDX) {
                const p = f.v[qi];
                arr.push(p[0], p[1], p[2], col[0] * f.s, col[1] * f.s, col[2] * f.s);
            }
        }

        function render3D() {
            if (!gl) return;
            const sky = isNight ? [0.04, 0.07, 0.16] : [0.47, 0.76, 0.98];
            const skyLight = isNight ? 0.44 : 1.0;
            gl.viewport(0, 0, glCanvas.width, glCanvas.height);
            gl.clearColor(sky[0], sky[1], sky[2], 1.0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const proj = mat4Perspective(fovCur * Math.PI / 180, glCanvas.width / glCanvas.height, 0.12, 95.0);
            const view = mat4ViewFPS(player.x, player.y + (sneaking ? 1.32 : 1.52), player.z, player.yaw, player.pitch);

            gl.useProgram(worldProg);
            gl.uniformMatrix4fv(gl.getUniformLocation(worldProg, 'uProj'), false, proj);
            gl.uniformMatrix4fv(gl.getUniformLocation(worldProg, 'uView'), false, view);
            gl.uniform3fv(gl.getUniformLocation(worldProg, 'uFog'), new Float32Array(sky));
            gl.uniform1f(gl.getUniformLocation(worldProg, 'uSkyLight'), skyLight);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, atlasTex);
            gl.uniform1i(gl.getUniformLocation(worldProg, 'uAtlas'), 0);

            const aPos = gl.getAttribLocation(worldProg, 'aPos');
            const aUv = gl.getAttribLocation(worldProg, 'aUv');
            const aLight = gl.getAttribLocation(worldProg, 'aLight');
            gl.enableVertexAttribArray(aPos);
            gl.enableVertexAttribArray(aUv);
            gl.enableVertexAttribArray(aLight);

            // Upload dirty chunks & draw every active chunk in our infinite world!
            let uploaded = 0;
            for (const ch of world.chunks.values()) {
                if (ch.dirty && uploaded < 4) {
                    const data = buildChunkMesh(world, ch);
                    if (!ch.vbo) ch.vbo = gl.createBuffer();
                    gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
                    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
                    ch.vertCount = data.length / 6;
                    ch.dirty = false;
                    uploaded++;
                }
                if (ch.vbo && ch.vertCount > 0) {
                    gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
                    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
                    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 24, 12);
                    gl.vertexAttribPointer(aLight, 1, gl.FLOAT, false, 24, 20);
                    gl.drawArrays(gl.TRIANGLES, 0, ch.vertCount);
                }
            }

            // Dynamic Clouds, Sun/Moon & 3D Mobs centered around infinite player coords!
            const dynVerts = [];
            pushBox(dynVerts, player.x + 28, 30, player.z - 28, 5, 5, 5, isNight ? [0.92, 0.96, 1.0] : [1.0, 0.96, 0.55]);
            const cCol = isNight ? [0.22, 0.27, 0.42] : [0.97, 0.98, 1.0];
            for (let c = 0; c < 7; c++) {
                const cx = player.x - 32 + (((c * 13 + elapsed * 0.5) % 64) + 64) % 64;
                const cz = player.z - 32 + ((c * 11) % 64);
                pushBox(dynVerts, cx, 24 + (c % 2), cz, 6.0, 0.9, 3.6, cCol);
            }
            for (const m of mobs) {
                const bob = Math.abs(Math.sin(elapsed * 5 + m.x)) * 0.08;
                if (m.type === 'sheep' || m.type === 'pig') {
                    const bodyC = m.type === 'pig' ? [0.96, 0.66, 0.72] : [0.96, 0.97, 0.98];
                    const headC = m.type === 'pig' ? [0.98, 0.72, 0.78] : [0.25, 0.24, 0.28];
                    pushBox(dynVerts, m.x - 0.36, m.y + 0.35 + bob, m.z - 0.45, 0.72, 0.62, 0.9, bodyC);
                    pushBox(dynVerts, m.x - 0.22, m.y + 0.55 + bob, m.z + 0.38, 0.44, 0.42, 0.42, headC);
                    pushBox(dynVerts, m.x - 0.3, m.y, m.z - 0.32, 0.16, 0.36, 0.16, headC);
                    pushBox(dynVerts, m.x + 0.14, m.y, m.z - 0.32, 0.16, 0.36, 0.16, headC);
                    pushBox(dynVerts, m.x - 0.3, m.y, m.z + 0.18, 0.16, 0.36, 0.16, headC);
                    pushBox(dynVerts, m.x + 0.14, m.y, m.z + 0.18, 0.16, 0.36, 0.16, headC);
                } else {
                    const skin = m.hurt > 0 ? [1.0, 0.35, 0.35] : [0.25, 0.78, 0.35];
                    pushBox(dynVerts, m.x - 0.26, m.y + 1.28 + bob, m.z - 0.26, 0.52, 0.52, 0.52, skin);
                    pushBox(dynVerts, m.x - 0.30, m.y + 0.56 + bob, m.z - 0.18, 0.60, 0.72, 0.36, [0.12, 0.52, 0.85]);
                    pushBox(dynVerts, m.x - 0.26, m.y, m.z - 0.14, 0.22, 0.58, 0.28, [0.25, 0.22, 0.55]);
                    pushBox(dynVerts, m.x + 0.04, m.y, m.z - 0.14, 0.22, 0.58, 0.28, [0.25, 0.22, 0.55]);
                }
            }

            gl.useProgram(colorProg);
            gl.uniformMatrix4fv(gl.getUniformLocation(colorProg, 'uProj'), false, proj);
            gl.uniformMatrix4fv(gl.getUniformLocation(colorProg, 'uView'), false, view);
            const cPos = gl.getAttribLocation(colorProg, 'aPos');
            const cColA = gl.getAttribLocation(colorProg, 'aCol');
            gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dynVerts), gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(cPos);
            gl.enableVertexAttribArray(cColA);
            gl.vertexAttribPointer(cPos, 3, gl.FLOAT, false, 24, 0);
            gl.vertexAttribPointer(cColA, 3, gl.FLOAT, false, 24, 12);
            gl.drawArrays(gl.TRIANGLES, 0, dynVerts.length / 6);

            // 3D Selection Wireframe
            if (active && targetHit) {
                const b = targetHit.hit, e = 0.008;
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
            if (!gl) { H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D', 'WebGL is unavailable in this browser.', '#f59e0b'); return; }
            if (!active) { H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D INFINITE', 'Infinite 3D World • Mine, Craft Pickaxes & Build! Tap or press START!', '#4ade80'); return; }

            // Top-Left Coordinates & Biome Badge (Infinite World Proof!)
            const biome = world.getBiomeAt(Math.floor(player.x), Math.floor(player.z));
            const bLabels = { forest: '🌲 Forest', plains: '🌿 Plains', desert: '🏜️ Desert', snow: '🏔️ Alpine Snow' };
            const coordTxt = `X:${Math.floor(player.x)} Y:${Math.floor(player.y)} Z:${Math.floor(player.z)}  •  ${bLabels[biome]}  •  ∞`;
            hctx.save();
            hctx.font = '800 11.5px Outfit, monospace';
            const coordW = Math.ceil(hctx.measureText(coordTxt).width) + 20;
            hctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
            hctx.beginPath(); hctx.roundRect(10, 10, coordW, 24, 10); hctx.fill();
            hctx.fillStyle = '#e2e8f0';
            hctx.textBaseline = 'middle';
            hctx.fillText(coordTxt, 20, 22);
            hctx.restore();

            // Center Crosshair
            hctx.save();
            hctx.strokeStyle = targetHit ? '#fde047' : 'rgba(255,255,255,0.92)';
            hctx.lineWidth = 2.5;
            hctx.beginPath();
            hctx.moveTo(W / 2 - 9, H / 2); hctx.lineTo(W / 2 + 9, H / 2);
            hctx.moveTo(W / 2, H / 2 - 9); hctx.lineTo(W / 2, H / 2 + 9);
            hctx.stroke();
            hctx.restore();

            // Mining Progress Bar right under Crosshair!
            if (miningProgress > 0.02) {
                hctx.save();
                hctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
                hctx.beginPath(); hctx.roundRect(W / 2 - 42, H / 2 + 16, 84, 9, 4); hctx.fill();
                hctx.fillStyle = '#4ade80';
                hctx.beginPath(); hctx.roundRect(W / 2 - 40, H / 2 + 18, 80 * Math.min(1, miningProgress), 5, 3); hctx.fill();
                hctx.restore();
            }

            // Target Block + Required Tool Callout
            if (targetHit) {
                const def = BLOCKS[targetHit.hit.id];
                const tool = getHeldToolInfo();
                if (def) {
                    const needWarning = mode === 'survival' && def.minTier > tool.tier;
                    const txt = needWarning
                        ? `${def.icon} ${def.name}  •  🔒 Needs ${TIER_NAMES[def.minTier]}!`
                        : `${def.icon} ${def.name}${def.id === 17 ? '  •  R-Click Craft!' : '  •  Hold L-Click Mine'}`;
                    hctx.save();
                    hctx.font = '800 12px Outfit, sans-serif';
                    const tw = hctx.measureText(txt).width + 20;
                    hctx.fillStyle = needWarning ? 'rgba(127, 29, 29, 0.86)' : 'rgba(2, 6, 23, 0.72)';
                    hctx.beginPath(); hctx.roundRect(W / 2 - tw / 2, 40, tw, 24, 12); hctx.fill();
                    hctx.fillStyle = needWarning ? '#fecaca' : '#f8fafc';
                    hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                    hctx.fillText(txt, W / 2, 52);
                    hctx.restore();
                }
            }

            // Held Tool or Block in Bottom-Right Hand
            const heldK = getHeldItemKey();
            const held = heldK ? ITEMS[heldK] : { icon: '✋', color: '#f5c29b', name: 'Hand' };
            const swingY = Math.sin(handSwing * Math.PI) * 28;
            const swingRot = -0.18 - Math.sin(handSwing * Math.PI) * 0.52;
            hctx.save();
            hctx.translate(W - 78, H - 52 + swingY);
            hctx.rotate(swingRot);
            hctx.fillStyle = held.color || '#64748b';
            hctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
            hctx.lineWidth = 3;
            hctx.beginPath(); hctx.roundRect(-24, -24, 48, 48, 10); hctx.fill(); hctx.stroke();
            hctx.font = '24px sans-serif';
            hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
            hctx.fillText(held.icon, 0, 2);
            hctx.restore();

            for (const p of breakParts) {
                hctx.save(); hctx.globalAlpha = Math.max(0, p.life / 0.42);
                hctx.fillStyle = p.color; hctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); hctx.restore();
            }
            for (const pop of popups) {
                hctx.save(); hctx.globalAlpha = Math.max(0, pop.life / 1.1);
                hctx.font = '900 17px DynaPuff, Outfit, sans-serif'; hctx.textAlign = 'center';
                hctx.lineWidth = 4; hctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                hctx.strokeText(pop.text, pop.x, pop.y); hctx.fillStyle = pop.color; hctx.fillText(pop.text, pop.x, pop.y); hctx.restore();
            }
            if (moveJoy.active) {
                hctx.save();
                hctx.strokeStyle = 'rgba(255,255,255,0.55)'; hctx.fillStyle = 'rgba(15,23,42,0.35)'; hctx.lineWidth = 2.5;
                hctx.beginPath(); hctx.arc(moveJoy.sx, moveJoy.sy, 44, 0, Math.PI * 2); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#38bdf8'; hctx.beginPath(); hctx.arc(moveJoy.cx, moveJoy.cy, 18, 0, Math.PI * 2); hctx.fill();
                hctx.restore();
            }
            if (paused) H_API.drawOverlay(hctx, W, H, '⏸️ PAUSED', 'Press P or Pause to keep exploring CubeCraft 3D!', '#38bdf8');
        }

        function start() {
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('cubecraft');
            Extra.pauseAll('cubecraft');
            active = true; paused = false;
            const loaded = tryLoadSavedWorld();
            if (!loaded) {
                world.ensureAround(4.5, 7.4, gl, 25);
                player = { x: 4.5, y: world.groundHeight(4.5, 7.4) + 0.01, z: 7.4, vx: 0, vy: 0, vz: 0, yaw: 0.12, pitch: -0.14, grounded: true };
                resetSurvivalInventory();
            }
            spawnMobsAround(player.x, player.z);
            syncHUD();
            announceStatus('⛏️ Infinite CubeCraft 3D! WASD move • Space/JUMP button to jump • Hold L-Click Mine • R-Click Place • E Craft Tools!');
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            mineBtnHeld = false; jumpBtnHeld = false;
            if (paused && document.pointerLockElement === glCanvas && document.exitPointerLock) document.exitPointerLock();
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }

        function stop() {
            active = false; paused = false; mineBtnHeld = false; jumpBtnHeld = false;
            moveJoy.active = false; lookDrag.active = false;
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) document.exitPointerLock();
        }

        global.CubeCraftActions = {
            setMode(m) {
                mode = (m === 'creative') ? 'creative' : 'survival';
                if (mode === 'survival') { flyMode = false; hearts = 5; }
                spawnMobsAround(player.x, player.z);
                syncHUD();
                announceStatus(mode === 'survival'
                    ? '⚔️ Survival Mode: Mine wood -> press E to craft Wood/Stone/Iron/Diamond Pickaxes!'
                    : '🎨 Creative Mode: Infinite blocks, instant mining & Fly Mode (F or 2× Space)!');
            },
            toggleFly() {
                if (mode === 'survival') { announceStatus('🕊️ Switch to Creative Mode to enable Fly Mode!'); return; }
                flyMode = !flyMode; player.vy = 0; syncHUD();
                announceStatus(flyMode ? '🕊️ Fly Mode ON — Hold JUMP/Space to rise, Shift to descend!' : '🥾 Fly Mode OFF!');
            },
            toggleNight() { isNight = !isNight; syncHUD(); announceStatus(isNight ? '🌙 Night Sky ON!' : '☀️ Daytime Sky ON!'); },
            selectSlot(i) { selectedSlot = Math.max(0, Math.min(8, i)); syncHUD(); },
            mine: singleTapMine,
            setMineHold(on) { mineBtnHeld = Boolean(on); if (on) attackMobIfTargeted(); },
            place: placeOrUseAction,
            jump: requestJump,
            setJumpHold(on) { jumpBtnHeld = Boolean(on); if (on) requestJump(); },
            openCraft: openCraftDialog,
            craftRecipe,
            save: saveWorldToStorage,
            newWorld: generateFreshWorld
        };

        // Accessible roving-tabindex fallback for role="toolbar" ONLY when focusgroup unsupported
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
                    if (next >= 0) { e.preventDefault(); items[next].focus(); }
                });
            });
        }

        // Exact Minecraft Keyboard Controls!
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('cubecraft') || H_API.isTypingTarget(e)) return;
            if (craftDlgEl && craftDlgEl.open) {
                if (e.code === 'KeyE') { e.preventDefault(); craftDlgEl.close(); }
                return;
            }
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
            if (e.code === 'KeyE' && !e.repeat) { openCraftDialog(); return; }
            if (e.code === 'KeyF' && !e.repeat) { global.CubeCraftActions.toggleFly(); return; }
            if (e.code === 'KeyT' && !e.repeat) { global.CubeCraftActions.toggleNight(); return; }
            if (e.code === 'KeyR' && !e.repeat) { placeOrUseAction(); return; }
            if (e.code === 'KeyQ' && !e.repeat) { singleTapMine(); return; }
            if (e.code === 'KeyW' && !e.repeat) {
                const now = performance.now();
                if (now - lastWTap < 280) sprinting = true;
                lastWTap = now;
            }
            if (e.code === 'Space' && !e.repeat) {
                requestJump();
                if (mode === 'creative') {
                    const now = performance.now();
                    if (now - lastSpaceTap < 280) global.CubeCraftActions.toggleFly();
                    lastSpaceTap = now;
                }
            }
            if (e.code.startsWith('Digit')) {
                const n = parseInt(e.code.slice(5), 10) - 1;
                if (n >= 0 && n < 9) global.CubeCraftActions.selectSlot(n);
            }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        glCanvas.addEventListener('wheel', (e) => {
            if (!active) return;
            e.preventDefault();
            selectedSlot = (selectedSlot + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
            syncHUD();
        }, { passive: false });
        glCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

        glCanvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(glCanvas, e);
            if (e.pointerType === 'touch') {
                if (pt.x < W * 0.38 && !moveJoy.active) {
                    moveJoy = { active: true, id: e.pointerId, sx: pt.x, sy: pt.y, cx: pt.x, cy: pt.y, dx: 0, dy: 0 };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                    return;
                }
                lookDrag = { active: true, id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: false };
                try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                return;
            }
            if (e.button === 2) { placeOrUseAction(); return; }
            if (document.pointerLockElement === glCanvas) {
                if (!attackMobIfTargeted()) mineBtnHeld = true;
                return;
            }
            // Start drag-look OR hold-to-mine if pointer stays still
            lookDrag = { active: true, id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: false };
            if (!attackMobIfTargeted()) mineBtnHeld = true;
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
                const dx = pt.x - moveJoy.sx, dy = pt.y - moveJoy.sy, d = Math.hypot(dx, dy);
                if (d > 6) {
                    const cl = Math.min(d, 44);
                    moveJoy.cx = moveJoy.sx + (dx / d) * cl; moveJoy.cy = moveJoy.sy + (dy / d) * cl;
                    moveJoy.dx = dx / d; moveJoy.dy = dy / d;
                }
                return;
            }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                const dx = e.clientX - lookDrag.lx, dy = e.clientY - lookDrag.ly;
                if (Math.abs(dx) + Math.abs(dy) > 4) { lookDrag.moved = true; mineBtnHeld = false; }
                lookDrag.lx = e.clientX; lookDrag.ly = e.clientY;
                player.yaw -= dx * 0.0052;
                player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - dy * 0.0052));
            }
        });

        const endPtr = (e) => {
            if (moveJoy.active && e.pointerId === moveJoy.id) { moveJoy.active = false; moveJoy.dx = 0; moveJoy.dy = 0; }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                lookDrag.active = false;
                mineBtnHeld = false;
            } else if (e.button === 0) {
                mineBtnHeld = false;
            }
        };
        window.addEventListener('pointerup', endPtr);
        window.addEventListener('pointercancel', endPtr);

        glCanvas.addEventListener('dblclick', () => {
            if (active && !paused && glCanvas.requestPointerLock) {
                try { glCanvas.requestPointerLock(); } catch (_) {}
            }
        });

        // Main loop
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
        world.ensureAround(4.5, 7.4, gl, 25);
        resetSurvivalInventory();
        spawnMobsAround(4.5, 7.4);
        H_API.setElText('cubecraft-best', H_API.readBestScore(BEST_KEY));
        syncHUD();
        requestAnimationFrame(loop);

        H_API.registerGame('cubecraft', {
            start, stop, togglePause,
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => { world.ensureAround(player.x, player.z, gl, 25); render3D(); renderHUD(); },
            reloadBest: () => H_API.setElText('cubecraft-best', H_API.readBestScore(BEST_KEY)),
            _testMove(x, y, z, yaw, pitch) {
                if (typeof x === 'number') player.x = x;
                if (typeof y === 'number') player.y = y;
                if (typeof z === 'number') player.z = z;
                if (typeof yaw === 'number') player.yaw = yaw;
                if (typeof pitch === 'number') player.pitch = pitch;
                player.vy = 0;
                world.ensureAround(player.x, player.z, gl, 25);
                if (typeof y !== 'number') player.y = world.groundHeight(player.x, player.z) + 0.001;
                const d = lookDir();
                targetHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, d.x, d.y, d.z, 6.2);
                render3D(); renderHUD();
            },
            getDebugState: () => ({
                active, paused, mode, flyMode, isNight, hasWebGL: !!gl,
                loadedChunks: world.chunks.size,
                biome: world.getBiomeAt(Math.floor(player.x), Math.floor(player.z)),
                blocksMined, blocksPlaced, diamondsFound, craftedCount, hearts,
                heldItem: getHeldItemKey(),
                inv: Object.assign({}, inv),
                hotbar: activeHotbarList().slice(),
                targetHit,
                player: { x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)), z: Number(player.z.toFixed(2)), vy: Number(player.vy.toFixed(2)), grounded: player.grounded }
            })
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCubeCraftGame);
        else initCubeCraftGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
