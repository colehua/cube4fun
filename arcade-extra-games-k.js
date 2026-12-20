// =========================================================================
// ⛏️ CUBECRAFT 3D v3 — PURE MINECRAFT-GRADE INFINITE 3D VOXEL SANDBOX
// Pure zero-dependency WebGL 3D engine (Offline & iOS/Android Portable):
// - Wild Natural Infinite World: Rolling grassy hills, Oak trees, water
//   lakes, 4 biomes (Forest, Plains, Desert, Alpine Snow) — build your own house!
// - SUPER DEEP Underground (CH = 64): Dig 35-48 blocks straight down through
//   Stone, Caves, Coal, Iron, Diamond & Obsidian until distinct unbreakable Bedrock!
// - Empty Starting Inventory: Start with nothing; mine blocks to collect them!
// - NO Instant Mining: Authentic progressive timed mining in Survival & Creative!
// - TNT Blocks: Craftable & searchable, Right-Click to ignite with 3D pulsing
//   fuse, spherical craters (Bedrock-proof!), drops, and chain-reaction blasts!
// - 7 Hearts + Night-Only Zombies + 4 Difficulties (Peaceful/Easy/Normal/Hard)!
// - Creative Block Search: Search ANY block or tool by name/keyword (IME-safe)!
// - Dynamic Big Screen WebGL Resize + Fixed Jump Physics & Holdable JUMP Button!
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    const H_API = Extra && Extra.helpers;

    const CS = 16;          // 16x16 Minecraft chunk width/depth
    const CH = 176;         // Sky-high 176-block vertical world so colossal Haunted Castles pierce the clouds to the very ceiling!
    const VIEW_RAD = 2;     // 5x5 active chunks = 80x80 streaming infinitely!
    const WATER_Y = 64;     // Sea level (gives 60-80 blocks of deep Stone + Deepslate mining down to Bedrock!)
    const CLOUD_Y = 160;    // Decorative cloud layer height (colossal Haunted Castle spires pierce right through!)
    const STRONGHOLD = { x: 40, y: 18, z: 40 }; // Deep underground Overworld Stronghold with End Portal Room!
    const ANCIENT_CITY = { x: -40, y: 14, z: -40 }; // Deep Dark underground Ancient City — home of THE WARDEN!
    const OCEAN_BAY = { x: 76, z: -16, r: 34 }; // Guaranteed scenic Deep Ocean Bay near spawn — home of the KRAKEN!
    const OVERWORLD_BIOMES = ['forest', 'plains', 'desert', 'snow', 'cherry', 'jungle', 'badlands', 'taiga', 'swamp', 'mushroom', 'ocean'];
    const FLAMMABLE_BLOCKS = new Set([4, 5, 6, 17, 26, 29, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 127, 132, 149]);
    const MAX_HEARTS = 10;  // Authentic Minecraft 10 Hearts (20 HP with crisp half-hearts!)
    const MAX_HUNGER = 10;  // Authentic Minecraft 10 Hunger Drumsticks!
    const DAY_CYCLE_SEC = 180;
    const SAVE_KEY = 'cube_cubecraft_inf_v4';
    const SAVE_WORLDS_KEY = 'cube_cubecraft_worlds_v1';
    const DIFF_KEY = 'cube_cubecraft_diff_v3';
    const BEST_KEY = 'cube_cubecraft_best';
    const ATLAS_COLS = 16;  // 16x16 2D power-of-two texture atlas (256x256 px, mobile WebGL safe!)
    const ATLAS_ROWS = 16;
    const ATLAS_TILES = 185; // 0..184 unique handcrafted 16x16 Minecraft-authentic pixel-art tiles!
    const MAX_GOD_ORE_PER_WORLD = 10; // Super-duper rare rainbow God Ore: strictly ONLY 10 in one world!
    const BABY_GROW_SECONDS = 600; // 🍼 Babies (Mech + Animals) take 10 REAL minutes to grow up!
    const BREED_COOLDOWN_MS = 86400000; // 📅 After breeding a baby, the next baby is 1 REAL day later!
    const RAINBOW_SWORD_MECH_SHOTS = 10; // 🌈⚔️ Rainbow Sword kills any Titan Mech in exactly 10 hits!

    // -------------------------------------------------------------------------
    // 1. DIFFICULTIES, BLOCKS, ITEMS & CRAFTING RECIPES
    // -------------------------------------------------------------------------
    // Gentle Minecraft-authentic half-heart damage (0.5 ❤️ on Easy/Normal, 1.0 ❤️ on Hard)!
    const DIFFICULTIES = {
        peaceful: { id: 'peaceful', label: 'Peaceful', icon: '🕊️', maxZombies: 0, speed: 0,    dmg: 0,   cd: 2.0,  hp: 0, regenSec: 3.5 },
        easy:     { id: 'easy',     label: 'Easy',     icon: '🙂', maxZombies: 2, speed: 1.55, dmg: 0.5, cd: 1.8,  hp: 4, regenSec: 0   },
        normal:   { id: 'normal',   label: 'Normal',   icon: '⚔️', maxZombies: 4, speed: 2.15, dmg: 0.5, cd: 1.4,  hp: 6, regenSec: 0   },
        hard:     { id: 'hard',     label: 'Hard',     icon: '💀', maxZombies: 7, speed: 2.75, dmg: 1.0, cd: 1.1,  hp: 9, regenSec: 0   }
    };

    // Harvest tiers: 0=Hand, 1=Wood Pick, 2=Stone Pick, 3=Iron Pick, 4=Diamond Pick, 99=Unbreakable
    // Break times give clear Easy (0.35-0.75s), Medium (1.35-1.85s), Hard (3.8-7.8s), and Ultra Hard (14s) feel!
    const BLOCKS = [
        null,
        { id: 1,  item: 'b_1',     name: 'Grass Block',    icon: '🟩', top: 0,  side: 1,  bot: 2,  minTier: 0,  toolType: 'none', breakTime: 0.75, hardness: 'Easy',       color: '#4ade80', tags: 'nature hill ground lawn green' },
        { id: 2,  item: 'b_2',     name: 'Dirt',           icon: '🟫', top: 2,  side: 2,  bot: 2,  minTier: 0,  toolType: 'none', breakTime: 0.65, hardness: 'Easy',       color: '#a16207', tags: 'soil earth mud ground' },
        { id: 3,  item: 'b_14',    name: 'Stone',          icon: '🪨', top: 3,  side: 3,  bot: 3,  minTier: 1,  toolType: 'pick', breakTime: 4.20, hardness: 'Hard',       color: '#94a3b8', tags: 'rock cave mining grey' },
        { id: 4,  item: 'b_4',     name: 'Oak Log',        icon: '🪵', top: 5,  side: 4,  bot: 5,  minTier: 0,  toolType: 'axe',  breakTime: 1.85, hardness: 'Medium',     color: '#92400e', tags: 'wood tree trunk timber lumber' },
        { id: 5,  item: 'b_5',     name: 'Oak Leaves',     icon: '🌿', top: 6,  side: 6,  bot: 6,  minTier: 0,  toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#22c55e', appleDrop: 0.25, tags: 'tree foliage bush plant' },
        { id: 6,  item: 'b_6',     name: 'Oak Planks',     icon: '🧱', top: 7,  side: 7,  bot: 7,  minTier: 0,  toolType: 'axe',  breakTime: 1.35, hardness: 'Medium',     color: '#d97706', tags: 'wood house build wall floor' },
        { id: 7,  item: 'b_7',     name: 'Sand',           icon: '🟨', top: 8,  side: 8,  bot: 8,  minTier: 0,  toolType: 'none', breakTime: 0.60, hardness: 'Easy',       color: '#fde047', tags: 'desert beach yellow tnt glass' },
        { id: 8,  item: 'b_8',     name: 'Water',          icon: '🟦', top: 9,  side: 9,  bot: 9,  minTier: 99, toolType: 'none', breakTime: 999,  hardness: 'Liquid',     color: '#38bdf8', transparent: true, tags: 'liquid lake river ocean swim' },
        { id: 9,  item: 'b_9',     name: 'Bricks',         icon: '🟥', top: 10, side: 10, bot: 10, minTier: 1,  toolType: 'pick', breakTime: 4.20, hardness: 'Hard',       color: '#dc2626', tags: 'red house castle wall build' },
        { id: 10, item: 'b_10',    name: 'Glass',          icon: '🪟', top: 11, side: 11, bot: 11, minTier: 0,  toolType: 'none', breakTime: 0.40, hardness: 'Super Easy', color: '#bae6fd', transparent: true, tags: 'window clear house see through' },
        { id: 11, item: 'b_11',    name: 'Glowstone',      icon: '💡', top: 12, side: 12, bot: 12, minTier: 0,  toolType: 'none', breakTime: 0.85, hardness: 'Easy',       color: '#facc15', emissive: true, tags: 'light lamp torch bright night glow' },
        { id: 12, item: 'diamond', name: 'Diamond Ore',    icon: '💎', top: 13, side: 13, bot: 13, minTier: 3,  toolType: 'pick', breakTime: 7.80, hardness: 'Very Hard',  color: '#22d3ee', emissive: true, coinBonus: 5, xp: 12, tags: 'gem blue rare deep mine ore' },
        { id: 13, item: 'coal',    name: 'Coal Ore',       icon: '⚫', top: 14, side: 14, bot: 14, minTier: 1,  toolType: 'pick', breakTime: 4.40, hardness: 'Hard',       color: '#475569', xp: 2, tags: 'fuel dark ore mine tnt' },
        { id: 14, item: 'b_14',    name: 'Cobblestone',    icon: '🪨', top: 15, side: 15, bot: 15, minTier: 1,  toolType: 'pick', breakTime: 3.80, hardness: 'Hard',       color: '#64748b', tags: 'stone rock castle house build' },
        { id: 15, item: 'iron',    name: 'Iron Ore',       icon: '⚙️', top: 16, side: 16, bot: 16, minTier: 2,  toolType: 'pick', breakTime: 5.80, hardness: 'Hard',       color: '#fdba74', coinBonus: 2, xp: 4, tags: 'metal ore deep mine ingot' },
        { id: 16, item: 'b_16',    name: 'Obsidian',       icon: '🟣', top: 17, side: 17, bot: 17, minTier: 4,  toolType: 'pick', breakTime: 14.0, hardness: 'Ultra Hard', color: '#a855f7', emissive: true, coinBonus: 10, xp: 15, tags: 'purple portal strong deep dark' },
        { id: 17, item: 'b_17',    name: 'Crafting Table', icon: '🧰', top: 18, side: 25, bot: 7,  minTier: 0,  toolType: 'axe',  breakTime: 1.40, hardness: 'Medium',     color: '#c2410c', tags: 'workbench craft recipes house' },
        { id: 18, item: 'b_18',    name: 'Snow Block',     icon: '❄️', top: 19, side: 19, bot: 19, minTier: 0,  toolType: 'none', breakTime: 0.45, hardness: 'Super Easy', color: '#f1f5f9', tags: 'ice winter white mountain alpine' },
        { id: 19, item: 'b_19',    name: 'Cactus',         icon: '🌵', top: 24, side: 23, bot: 24, minTier: 0,  toolType: 'none', breakTime: 0.55, hardness: 'Easy • Prickly!', color: '#16a34a', prickly: true, tags: 'desert plant spike green hurt' },
        { id: 20, item: 'b_20',    name: 'Cube Trophy',    icon: '🧊', top: 26, side: 26, bot: 26, minTier: 0,  toolType: 'pick', breakTime: 1.10, hardness: 'Medium',     color: '#38bdf8', emissive: true, xp: 8, tags: 'legendary glow rubik trophy' },
        { id: 21, item: 'b_21',    name: 'Bedrock',        icon: '⬛', top: 20, side: 20, bot: 20, minTier: 99, toolType: 'none', breakTime: 999,  hardness: 'Unbreakable', color: '#1e293b', indestructible: true, tags: 'unbreakable bottom deep dark floor' },
        { id: 22, item: 'b_22',    name: 'TNT',            icon: '🧨', top: 22, side: 21, bot: 22, minTier: 0,  toolType: 'none', breakTime: 0.45, hardness: 'Super Easy', color: '#ef4444', explosive: true, tags: 'bomb explode dynamite boom blast' },
        { id: 23, item: 'gold',    name: 'Gold Ore',       icon: '🪙', top: 27, side: 27, bot: 27, minTier: 2,  toolType: 'pick', breakTime: 5.50, hardness: 'Hard',       color: '#facc15', emissive: true, coinBonus: 4, xp: 6, tags: 'gold yellow ore deep mine shiny' },
        { id: 24, item: 'emerald', name: 'Emerald Ore',    icon: '💚', top: 28, side: 28, bot: 28, minTier: 3,  toolType: 'pick', breakTime: 7.20, hardness: 'Very Hard',  color: '#10b981', emissive: true, coinBonus: 8, xp: 14, tags: 'emerald green gem rare deep mountain ore' },
        { id: 25, item: 'b_25',    name: 'Lava',           icon: '🌋', top: 29, side: 29, bot: 29, minTier: 99, toolType: 'none', breakTime: 999,  hardness: 'Molten Lava', color: '#f97316', transparent: true, emissive: true, lava: true, tags: 'lava fire hot magma liquid deep cave' },
        { id: 26, item: 'b_26',    name: 'Birch Log',      icon: '🪵', top: 5,  side: 30, bot: 5,  minTier: 0,  toolType: 'axe',  breakTime: 1.75, hardness: 'Medium',     color: '#e2e8f0', tags: 'birch white wood tree log forest' },
        { id: 27, item: 'b_27',    name: 'Red Bed',        icon: '🛏️', top: 31, side: 32, bot: 7,  minTier: 0,  toolType: 'axe',  breakTime: 0.70, hardness: 'Easy',       color: '#dc2626', tags: 'bed sleep night spawn home heal house' },
        { id: 28, item: 'b_28',    name: 'Furnace',        icon: '🔥', top: 15, side: 33, bot: 15, minTier: 1,  toolType: 'pick', breakTime: 2.80, hardness: 'Medium',     color: '#fb923c', emissive: true, tags: 'furnace smelt cook oven steak stone house' },
        { id: 29, item: 'b_29',    name: 'Oak Chest',      icon: '📦', top: 7,  side: 34, bot: 7,  minTier: 0,  toolType: 'axe',  breakTime: 1.45, hardness: 'Medium',     color: '#b45309', tags: 'chest storage box loot house' },
        { id: 30, item: 'b_30',    name: 'Torch',          icon: '🔥', top: 35, side: 35, bot: 35, minTier: 0,  toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#333333', emissive: true, transparent: true, tags: 'torch light bright cave night minecraft-style placeable on walls ceilings' },
        { id: 31, item: 'b_31',    name: 'Stone Bricks',   icon: '🏰', top: 36, side: 36, bot: 36, minTier: 1,  toolType: 'pick', breakTime: 3.60, hardness: 'Hard',       color: '#94a3b8', tags: 'stone bricks castle fortress house build' },
        { id: 32, item: 'b_32',    name: 'Warp Portal',    icon: '🌀', top: 37, side: 37, bot: 37, minTier: 3,  toolType: 'pick', breakTime: 3.20, hardness: 'Magic',      color: '#c084fc', emissive: true, tags: 'portal nether warp teleport magic purple' },
        // --- ALL 16 MINECRAFT WOOL BLOCKS (IDs 33..48 — REAL BLOCKS, NEVER TOOLS!) ---
        { id: 33, item: 'wool',    name: 'White Wool',      icon: '⬜', top: 38, side: 38, bot: 38, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#f3f4f6', tags: 'wool white sheep cloth bed soft carpet block' },
        { id: 34, item: 'b_34',    name: 'Orange Wool',     icon: '🟧', top: 39, side: 39, bot: 39, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#f97316', tags: 'wool orange cloth soft block' },
        { id: 35, item: 'b_35',    name: 'Magenta Wool',    icon: '🟪', top: 40, side: 40, bot: 40, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#c026d3', tags: 'wool magenta pink purple cloth block' },
        { id: 36, item: 'b_36',    name: 'Light Blue Wool', icon: '🟦', top: 41, side: 41, bot: 41, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#38bdf8', tags: 'wool light blue sky cyan cloth block' },
        { id: 37, item: 'b_37',    name: 'Yellow Wool',     icon: '🟨', top: 42, side: 42, bot: 42, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#facc15', tags: 'wool yellow gold cloth block' },
        { id: 38, item: 'b_38',    name: 'Lime Wool',       icon: '🟩', top: 43, side: 43, bot: 43, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#84cc16', tags: 'wool lime bright green cloth block' },
        { id: 39, item: 'b_39',    name: 'Pink Wool',       icon: '🩷', top: 44, side: 44, bot: 44, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#f472b6', tags: 'wool pink cloth block' },
        { id: 40, item: 'b_40',    name: 'Gray Wool',       icon: '⬛', top: 45, side: 45, bot: 45, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#4b5563', tags: 'wool gray grey dark cloth block' },
        { id: 41, item: 'b_41',    name: 'Light Gray Wool', icon: '⬜', top: 46, side: 46, bot: 46, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#9ca3af', tags: 'wool light gray silver cloth block' },
        { id: 42, item: 'b_42',    name: 'Cyan Wool',       icon: '🩵', top: 47, side: 47, bot: 47, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#0891b2', tags: 'wool cyan teal cloth block' },
        { id: 43, item: 'b_43',    name: 'Purple Wool',     icon: '🟪', top: 48, side: 48, bot: 48, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#7e22ce', tags: 'wool purple violet cloth block' },
        { id: 44, item: 'b_44',    name: 'Blue Wool',       icon: '🟦', top: 49, side: 49, bot: 49, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#2563eb', tags: 'wool blue navy cloth block' },
        { id: 45, item: 'b_45',    name: 'Brown Wool',      icon: '🟫', top: 50, side: 50, bot: 50, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#78350f', tags: 'wool brown cloth block' },
        { id: 46, item: 'b_46',    name: 'Green Wool',      icon: '🟩', top: 51, side: 51, bot: 51, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#15803d', tags: 'wool green forest cloth block' },
        { id: 47, item: 'b_47',    name: 'Red Wool',        icon: '🟥', top: 52, side: 52, bot: 52, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#dc2626', tags: 'wool red crimson cloth block' },
        { id: 48, item: 'b_48',    name: 'Black Wool',      icon: '⬛', top: 53, side: 53, bot: 53, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#18181b', tags: 'wool black dark cloth block' },
        // --- ALL MINECRAFT WOOD FAMILIES (IDs 49..68) ---
        { id: 49, item: 'b_49',    name: 'Birch Planks',    icon: '🪵', top: 54, side: 54, bot: 54, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#e5d3a1', tags: 'birch wood planks light house build' },
        { id: 50, item: 'b_50',    name: 'Birch Leaves',    icon: '🌿', top: 55, side: 55, bot: 55, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#65a30d', tags: 'birch leaves tree green foliage' },
        { id: 51, item: 'b_51',    name: 'Spruce Log',      icon: '🪵', top: 57, side: 56, bot: 57, minTier: 0, toolType: 'axe',  breakTime: 1.85, hardness: 'Medium', color: '#4b2e19', tags: 'spruce pine dark wood log tree' },
        { id: 52, item: 'b_52',    name: 'Spruce Planks',   icon: '🪵', top: 58, side: 58, bot: 58, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#784b26', tags: 'spruce wood planks cabin build' },
        { id: 53, item: 'b_53',    name: 'Spruce Leaves',   icon: '🌲', top: 59, side: 59, bot: 59, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#1e5235', tags: 'spruce pine leaves tree dark green' },
        { id: 54, item: 'b_54',    name: 'Jungle Log',      icon: '🪵', top: 61, side: 60, bot: 61, minTier: 0, toolType: 'axe',  breakTime: 1.85, hardness: 'Medium', color: '#6b532f', tags: 'jungle mossy wood log tree' },
        { id: 55, item: 'b_55',    name: 'Jungle Planks',   icon: '🪵', top: 62, side: 62, bot: 62, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#b47b54', tags: 'jungle wood planks house build' },
        { id: 56, item: 'b_56',    name: 'Jungle Leaves',   icon: '🌴', top: 63, side: 63, bot: 63, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#3f9b20', tags: 'jungle leaves tropical tree green' },
        { id: 57, item: 'b_57',    name: 'Acacia Log',      icon: '🪵', top: 65, side: 64, bot: 65, minTier: 0, toolType: 'axe',  breakTime: 1.85, hardness: 'Medium', color: '#6b6761', tags: 'acacia savanna wood log tree' },
        { id: 58, item: 'b_58',    name: 'Acacia Planks',   icon: '🟧', top: 66, side: 66, bot: 66, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#ba6337', tags: 'acacia orange wood planks house' },
        { id: 59, item: 'b_59',    name: 'Acacia Leaves',   icon: '🌿', top: 67, side: 67, bot: 67, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#5c8a2c', tags: 'acacia savanna leaves tree' },
        { id: 60, item: 'b_60',    name: 'Dark Oak Log',    icon: '🪵', top: 69, side: 68, bot: 69, minTier: 0, toolType: 'axe',  breakTime: 1.85, hardness: 'Medium', color: '#3b2614', tags: 'dark oak wood log tree' },
        { id: 61, item: 'b_61',    name: 'Dark Oak Planks', icon: '🟫', top: 70, side: 70, bot: 70, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#4a2e16', tags: 'dark oak wood planks mansion build' },
        { id: 62, item: 'b_62',    name: 'Dark Oak Leaves', icon: '🌳', top: 71, side: 71, bot: 71, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#1b4d1e', tags: 'dark oak leaves tree' },
        { id: 63, item: 'b_63',    name: 'Cherry Log',      icon: '🌸', top: 73, side: 72, bot: 73, minTier: 0, toolType: 'axe',  breakTime: 1.85, hardness: 'Medium', color: '#4a2530', tags: 'cherry blossom pink wood log tree' },
        { id: 64, item: 'b_64',    name: 'Cherry Planks',   icon: '🩷', top: 74, side: 74, bot: 74, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#f3b7c4', tags: 'cherry pink wood planks house cute' },
        { id: 65, item: 'b_65',    name: 'Cherry Leaves',   icon: '🌸', top: 75, side: 75, bot: 75, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#f9a8d4', tags: 'cherry blossom pink leaves flower tree' },
        { id: 66, item: 'b_66',    name: 'Mangrove Planks', icon: '🟥', top: 76, side: 76, bot: 76, minTier: 0, toolType: 'axe',  breakTime: 1.35, hardness: 'Medium', color: '#7f3530', tags: 'mangrove red wood planks build' },
        { id: 67, item: 'b_67',    name: 'Bamboo Block',    icon: '🎋', top: 78, side: 77, bot: 78, minTier: 0, toolType: 'axe',  breakTime: 1.25, hardness: 'Medium', color: '#84a92c', tags: 'bamboo green wood log block' },
        { id: 68, item: 'b_68',    name: 'Bamboo Planks',   icon: '🟨', top: 79, side: 79, bot: 79, minTier: 0, toolType: 'axe',  breakTime: 1.25, hardness: 'Medium', color: '#d4be59', tags: 'bamboo yellow wood planks house' },
        // --- NATURAL TERRAIN, STONES, DEEPSLATE & MASONRY (IDs 69..94) ---
        { id: 69, item: 'b_69',    name: 'Gravel',          icon: '🪨', top: 80, side: 80, bot: 80, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#85817e', tags: 'gravel flint stone cave road' },
        { id: 70, item: 'b_70',    name: 'Clay',            icon: '🔘', top: 81, side: 81, bot: 81, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#9ea4b0', tags: 'clay river mud brick' },
        { id: 71, item: 'b_71',    name: 'Coarse Dirt',     icon: '🟫', top: 82, side: 82, bot: 82, minTier: 0, toolType: 'none', breakTime: 0.65, hardness: 'Easy', color: '#7c5032', tags: 'coarse dirt soil path ground' },
        { id: 72, item: 'b_72',    name: 'Podzol',          icon: '🍂', top: 83, side: 84, bot: 2,  minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#6b4721', tags: 'podzol forest taiga dirt autumn' },
        { id: 73, item: 'b_73',    name: 'Mycelium',        icon: '🍄', top: 85, side: 86, bot: 2,  minTier: 0, toolType: 'none', breakTime: 0.75, hardness: 'Easy', color: '#7c6a78', tags: 'mycelium mushroom island purple dirt' },
        { id: 74, item: 'b_74',    name: 'Mud',             icon: '🟫', top: 87, side: 87, bot: 87, minTier: 0, toolType: 'none', breakTime: 0.65, hardness: 'Easy', color: '#3b373d', tags: 'mud swamp dark dirt' },
        { id: 75, item: 'b_75',    name: 'Mud Bricks',      icon: '🧱', top: 88, side: 88, bot: 88, minTier: 1, toolType: 'pick', breakTime: 2.60, hardness: 'Medium', color: '#8c6d56', tags: 'mud bricks brown wall build' },
        { id: 76, item: 'b_76',    name: 'Moss Block',      icon: '🟩', top: 89, side: 89, bot: 89, minTier: 0, toolType: 'none', breakTime: 0.45, hardness: 'Super Easy', color: '#5c7c29', tags: 'moss lush cave green grass' },
        { id: 77, item: 'b_77',    name: 'Ice',             icon: '🧊', top: 90, side: 90, bot: 90, minTier: 0, toolType: 'pick', breakTime: 0.55, hardness: 'Easy', color: '#93c5fd', transparent: true, tags: 'ice cold frozen snow slippery' },
        { id: 78, item: 'b_78',    name: 'Packed Ice',      icon: '🧊', top: 91, side: 91, bot: 91, minTier: 0, toolType: 'pick', breakTime: 0.85, hardness: 'Easy', color: '#7dd3fc', tags: 'packed ice cold frozen slippery' },
        { id: 79, item: 'b_79',    name: 'Blue Ice',        icon: '💎', top: 92, side: 92, bot: 92, minTier: 1, toolType: 'pick', breakTime: 2.20, hardness: 'Medium', color: '#3b82f6', tags: 'blue ice cold highway fast boat' },
        { id: 80, item: 'b_80',    name: 'Smooth Stone',    icon: '⬜', top: 93, side: 93, bot: 93, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#a3a8b0', tags: 'smooth stone slab clean grey build' },
        { id: 81, item: 'b_81',    name: 'Mossy Cobblestone', icon: '🪨', top: 94, side: 94, bot: 94, minTier: 1, toolType: 'pick', breakTime: 3.80, hardness: 'Hard', color: '#5b7260', tags: 'mossy cobblestone dungeon ruins castle' },
        { id: 82, item: 'b_82',    name: 'Mossy Stone Bricks', icon: '🏰', top: 95, side: 95, bot: 95, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#647d69', tags: 'mossy stone bricks stronghold ruins' },
        { id: 83, item: 'b_83',    name: 'Cracked Stone Bricks', icon: '🏰', top: 96, side: 96, bot: 96, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#7c8796', tags: 'cracked stone bricks stronghold castle' },
        { id: 84, item: 'b_84',    name: 'Chiseled Stone Bricks', icon: '🗿', top: 97, side: 97, bot: 97, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#8792a1', tags: 'chiseled stone bricks temple castle' },
        { id: 85, item: 'b_85',    name: 'Granite',         icon: '🪨', top: 98, side: 98, bot: 98, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#9c6b58', tags: 'granite rock cave reddish stone' },
        { id: 86, item: 'b_86',    name: 'Polished Granite', icon: '🟥', top: 99, side: 99, bot: 99, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#a8705c', tags: 'polished granite tile floor build' },
        { id: 87, item: 'b_87',    name: 'Diorite',         icon: '⬜', top: 100, side: 100, bot: 100, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#d4d4d8', tags: 'diorite white speckled stone cave' },
        { id: 88, item: 'b_88',    name: 'Polished Diorite', icon: '⬜', top: 101, side: 101, bot: 101, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#e4e4e7', tags: 'polished diorite marble white tile' },
        { id: 89, item: 'b_89',    name: 'Andesite',        icon: '🪨', top: 102, side: 102, bot: 102, minTier: 1, toolType: 'pick', breakTime: 3.60, hardness: 'Hard', color: '#868a8e', tags: 'andesite grey stone cave' },
        { id: 90, item: 'b_90',    name: 'Polished Andesite', icon: '⬜', top: 103, side: 103, bot: 103, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#92969b', tags: 'polished andesite grey tile build' },
        { id: 91, item: 'b_91',    name: 'Deepslate',       icon: '⬛', top: 104, side: 104, bot: 104, minTier: 1, toolType: 'pick', breakTime: 5.00, hardness: 'Hard', color: '#474a52', tags: 'deepslate deep dark stone cave' },
        { id: 92, item: 'b_92',    name: 'Cobbled Deepslate', icon: '⬛', top: 105, side: 105, bot: 105, minTier: 1, toolType: 'pick', breakTime: 5.00, hardness: 'Hard', color: '#41444c', tags: 'cobbled deepslate dark cobble' },
        { id: 93, item: 'b_93',    name: 'Deepslate Bricks', icon: '🏰', top: 106, side: 106, bot: 106, minTier: 1, toolType: 'pick', breakTime: 4.80, hardness: 'Hard', color: '#3b3e46', tags: 'deepslate bricks dark castle build' },
        { id: 94, item: 'b_94',    name: 'Tuff',            icon: '🪨', top: 107, side: 107, bot: 107, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#6b6d66', tags: 'tuff trial chamber stone cave' },
        // --- DESERT, ORES & MINERAL BLOCKS (IDs 95..115) ---
        { id: 95,  item: 'b_95',   name: 'Sandstone',       icon: '🟨', top: 109, side: 108, bot: 109, minTier: 1, toolType: 'pick', breakTime: 2.20, hardness: 'Medium', color: '#e5d39b', tags: 'sandstone desert temple pyramid yellow' },
        { id: 96,  item: 'b_96',   name: 'Chiseled Sandstone', icon: '🗿', top: 109, side: 110, bot: 109, minTier: 1, toolType: 'pick', breakTime: 2.20, hardness: 'Medium', color: '#dfd094', tags: 'chiseled sandstone creeper temple desert' },
        { id: 97,  item: 'b_97',   name: 'Red Sand',        icon: '🟧', top: 111, side: 111, bot: 111, minTier: 0, toolType: 'none', breakTime: 0.60, hardness: 'Easy', color: '#c25e2c', tags: 'red sand badlands mesa desert' },
        { id: 98,  item: 'b_98',   name: 'Red Sandstone',   icon: '🟧', top: 112, side: 112, bot: 112, minTier: 1, toolType: 'pick', breakTime: 2.20, hardness: 'Medium', color: '#b55427', tags: 'red sandstone badlands mesa temple' },
        { id: 99,  item: 'iron',   name: 'Copper Ore',      icon: '🟠', top: 113, side: 113, bot: 113, minTier: 1, toolType: 'pick', breakTime: 4.80, hardness: 'Hard', color: '#c87148', xp: 3, tags: 'copper orange green ore mine' },
        { id: 100, item: 'coal',   name: 'Redstone Ore',    icon: '🔴', top: 114, side: 114, bot: 114, minTier: 2, toolType: 'pick', breakTime: 5.50, hardness: 'Hard', color: '#dc2626', emissive: true, xp: 6, tags: 'redstone red ore deep mine power' },
        { id: 101, item: 'diamond', name: 'Lapis Lazuli Ore', icon: '🔵', top: 115, side: 115, bot: 115, minTier: 2, toolType: 'pick', breakTime: 5.50, hardness: 'Hard', color: '#2563eb', xp: 6, tags: 'lapis blue ore deep enchant mine' },
        { id: 102, item: 'b_114',  name: 'Nether Quartz Ore', icon: '⚪', top: 116, side: 116, bot: 116, minTier: 1, toolType: 'pick', breakTime: 4.50, hardness: 'Hard', color: '#a84a45', xp: 5, tags: 'nether quartz white ore' },
        { id: 103, item: 'b_113',  name: 'Ancient Debris',  icon: '🟤', top: 117, side: 117, bot: 117, minTier: 4, toolType: 'pick', breakTime: 12.0, hardness: 'Ultra Hard', color: '#6b4b41', coinBonus: 12, xp: 18, tags: 'ancient debris netherite rare ore' },
        { id: 104, item: 'b_104',  name: 'Block of Coal',   icon: '⬛', top: 118, side: 118, bot: 118, minTier: 1, toolType: 'pick', breakTime: 4.20, hardness: 'Hard', color: '#1a1c20', tags: 'coal block dark black fuel' },
        { id: 105, item: 'b_105',  name: 'Block of Iron',   icon: '⬜', top: 119, side: 119, bot: 119, minTier: 2, toolType: 'pick', breakTime: 4.80, hardness: 'Hard', color: '#e2e8f0', tags: 'iron metal silver shiny block' },
        { id: 106, item: 'b_106',  name: 'Block of Copper', icon: '🟧', top: 120, side: 120, bot: 120, minTier: 1, toolType: 'pick', breakTime: 4.50, hardness: 'Hard', color: '#c86a42', tags: 'copper metal orange shiny block' },
        { id: 107, item: 'b_107',  name: 'Oxidized Copper', icon: '🩵', top: 121, side: 121, bot: 121, minTier: 1, toolType: 'pick', breakTime: 4.50, hardness: 'Hard', color: '#4ea892', tags: 'oxidized copper green teal patina block' },
        { id: 108, item: 'b_108',  name: 'Block of Gold',   icon: '🟨', top: 122, side: 122, bot: 122, minTier: 2, toolType: 'pick', breakTime: 4.80, hardness: 'Hard', color: '#facc15', emissive: true, tags: 'gold yellow treasure shiny block' },
        { id: 109, item: 'b_109',  name: 'Block of Redstone', icon: '🟥', top: 123, side: 123, bot: 123, minTier: 1, toolType: 'pick', breakTime: 4.60, hardness: 'Hard', color: '#dc2626', emissive: true, tags: 'redstone power red glow block' },
        { id: 110, item: 'b_110',  name: 'Block of Lapis Lazuli', icon: '🟦', top: 124, side: 124, bot: 124, minTier: 2, toolType: 'pick', breakTime: 4.60, hardness: 'Hard', color: '#1d4ed8', tags: 'lapis lazuli deep blue gem block' },
        { id: 111, item: 'b_111',  name: 'Block of Diamond', icon: '💎', top: 125, side: 125, bot: 125, minTier: 3, toolType: 'pick', breakTime: 6.20, hardness: 'Very Hard', color: '#22d3ee', emissive: true, tags: 'diamond cyan blue treasure shiny block' },
        { id: 112, item: 'b_112',  name: 'Block of Emerald', icon: '💚', top: 126, side: 126, bot: 126, minTier: 3, toolType: 'pick', breakTime: 6.20, hardness: 'Very Hard', color: '#10b981', emissive: true, tags: 'emerald green gem villager shiny block' },
        { id: 113, item: 'b_113',  name: 'Block of Netherite', icon: '⬛', top: 127, side: 127, bot: 127, minTier: 4, toolType: 'pick', breakTime: 12.0, hardness: 'Ultra Hard', color: '#3f383c', tags: 'netherite dark metal strongest block' },
        { id: 114, item: 'b_114',  name: 'Block of Quartz', icon: '⬜', top: 128, side: 128, bot: 128, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#f3efe6', tags: 'quartz white modern mansion build' },
        { id: 115, item: 'b_115',  name: 'Block of Amethyst', icon: '🟣', top: 129, side: 129, bot: 129, minTier: 1, toolType: 'pick', breakTime: 2.40, hardness: 'Medium', color: '#a855f7', emissive: true, tags: 'amethyst crystal geode purple gem' },
        // --- NETHER, END, OCEAN & ICONIC DECOR/UTILITY BLOCKS (IDs 116..152) ---
        { id: 116, item: 'b_116',  name: 'Netherrack',      icon: '🟥', top: 130, side: 130, bot: 130, minTier: 1, toolType: 'pick', breakTime: 1.20, hardness: 'Easy', color: '#782626', tags: 'netherrack nether red hell rock' },
        { id: 117, item: 'b_117',  name: 'Soul Sand',       icon: '🟫', top: 131, side: 131, bot: 131, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#544033', tags: 'soul sand nether spooky faces brown' },
        { id: 118, item: 'b_118',  name: 'Nether Bricks',   icon: '🧱', top: 132, side: 132, bot: 132, minTier: 1, toolType: 'pick', breakTime: 3.80, hardness: 'Hard', color: '#3b1920', tags: 'nether bricks fortress dark red castle' },
        { id: 119, item: 'b_119',  name: 'Magma Block',     icon: '🌋', top: 133, side: 133, bot: 133, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#ea580c', emissive: true, tags: 'magma lava hot nether glow fire' },
        { id: 120, item: 'b_120',  name: 'Crying Obsidian', icon: '🟣', top: 134, side: 134, bot: 134, minTier: 4, toolType: 'pick', breakTime: 14.0, hardness: 'Ultra Hard', color: '#7e22ce', emissive: true, tags: 'crying obsidian purple glow nether portal' },
        { id: 121, item: 'b_121',  name: 'Crimson Planks',  icon: '🟥', top: 135, side: 135, bot: 135, minTier: 0, toolType: 'axe',  breakTime: 1.40, hardness: 'Medium', color: '#7f2f4d', tags: 'crimson nether red wood planks' },
        { id: 122, item: 'b_122',  name: 'Warped Planks',   icon: '🩵', top: 136, side: 136, bot: 136, minTier: 0, toolType: 'axe',  breakTime: 1.40, hardness: 'Medium', color: '#2b7a78', tags: 'warped nether cyan teal wood planks' },
        { id: 123, item: 'b_123',  name: 'End Stone',       icon: '🟨', top: 137, side: 137, bot: 137, minTier: 1, toolType: 'pick', breakTime: 4.50, hardness: 'Hard', color: '#e6e4a8', tags: 'end stone dragon dimension pale yellow' },
        { id: 124, item: 'b_124',  name: 'Purpur Block',    icon: '🟪', top: 138, side: 138, bot: 138, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#b480b4', tags: 'purpur end city purple tile build' },
        { id: 125, item: 'b_125',  name: 'Prismarine',      icon: '🩵', top: 139, side: 139, bot: 139, minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#589c8f', tags: 'prismarine ocean monument teal stone' },
        { id: 126, item: 'b_126',  name: 'Sea Lantern',     icon: '💡', top: 140, side: 140, bot: 140, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#bae6fd', emissive: true, tags: 'sea lantern ocean bright light lamp glow' },
        { id: 127, item: 'b_127',  name: 'Bookshelf',       icon: '📚', top: 7,   side: 141, bot: 7,   minTier: 0, toolType: 'axe',  breakTime: 1.40, hardness: 'Medium', color: '#a16207', tags: 'bookshelf books library enchant house decor' },
        { id: 128, item: 'b_128',  name: 'Pumpkin',         icon: '🎃', top: 142, side: 143, bot: 142, minTier: 0, toolType: 'axe',  breakTime: 1.10, hardness: 'Easy', color: '#ea580c', tags: 'pumpkin farm orange harvest' },
        { id: 129, item: 'b_129',  name: 'Carved Pumpkin',  icon: '🎃', top: 142, side: 144, bot: 142, minTier: 0, toolType: 'axe',  breakTime: 1.10, hardness: 'Easy', color: '#d97706', tags: 'carved pumpkin halloween face golem' },
        { id: 130, item: 'b_130',  name: "Jack o'Lantern",  icon: '🎃', top: 142, side: 145, bot: 142, minTier: 0, toolType: 'axe',  breakTime: 1.10, hardness: 'Easy', color: '#f59e0b', emissive: true, tags: 'jack lantern pumpkin halloween glow light' },
        { id: 131, item: 'b_131',  name: 'Melon',           icon: '🍉', top: 147, side: 146, bot: 147, minTier: 0, toolType: 'axe',  breakTime: 1.10, hardness: 'Easy', color: '#65a30d', tags: 'melon watermelon green fruit farm' },
        { id: 132, item: 'b_132',  name: 'Hay Bale',        icon: '🌾', top: 149, side: 148, bot: 149, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#ca8a04', tags: 'hay bale wheat straw farm yellow barn' },
        { id: 133, item: 'b_133',  name: 'Sponge',          icon: '🧽', top: 150, side: 150, bot: 150, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#eab308', tags: 'sponge yellow ocean water absorb' },
        { id: 134, item: 'b_134',  name: 'Slime Block',     icon: '🟩', top: 151, side: 151, bot: 151, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#4ade80', transparent: true, tags: 'slime bouncy green jelly block' },
        { id: 135, item: 'b_135',  name: 'Honey Block',     icon: '🍯', top: 152, side: 152, bot: 152, minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#f59e0b', transparent: true, tags: 'honey bee sticky amber block' },
        { id: 136, item: 'b_136',  name: 'Honeycomb Block', icon: '🐝', top: 153, side: 153, bot: 153, minTier: 0, toolType: 'none', breakTime: 0.80, hardness: 'Easy', color: '#facc15', tags: 'honeycomb bee hexagon yellow hive' },
        { id: 137, item: 'b_137',  name: 'Bone Block',      icon: '🦴', top: 154, side: 154, bot: 154, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#ece9d8', tags: 'bone fossil skeleton white block' },
        { id: 138, item: 'b_138',  name: 'Terracotta',      icon: '🟧', top: 155, side: 155, bot: 155, minTier: 1, toolType: 'pick', breakTime: 2.40, hardness: 'Medium', color: '#9c5b43', tags: 'terracotta clay mesa badlands orange' },
        { id: 139, item: 'b_139',  name: 'White Concrete',  icon: '⬜', top: 156, side: 156, bot: 156, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#e5e7eb', tags: 'white concrete modern smooth wall' },
        { id: 140, item: 'b_140',  name: 'Red Concrete',    icon: '🟥', top: 157, side: 157, bot: 157, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#b91c1c', tags: 'red concrete modern smooth wall' },
        { id: 141, item: 'b_141',  name: 'Blue Concrete',   icon: '🟦', top: 158, side: 158, bot: 158, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#1d4ed8', tags: 'blue concrete modern smooth wall' },
        { id: 142, item: 'b_142',  name: 'Yellow Concrete', icon: '🟨', top: 159, side: 159, bot: 159, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#eab308', tags: 'yellow concrete modern smooth wall' },
        { id: 143, item: 'b_143',  name: 'Lime Concrete',   icon: '🟩', top: 160, side: 160, bot: 160, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#65a30d', tags: 'lime green concrete modern smooth wall' },
        { id: 144, item: 'b_144',  name: 'Black Concrete',  icon: '⬛', top: 161, side: 161, bot: 161, minTier: 1, toolType: 'pick', breakTime: 2.80, hardness: 'Medium', color: '#111827', tags: 'black concrete modern smooth wall' },
        { id: 145, item: 'b_145',  name: 'Note Block',      icon: '🎵', top: 162, side: 162, bot: 162, minTier: 0, toolType: 'axe',  breakTime: 1.10, hardness: 'Easy', color: '#7c3a25', tags: 'note block music sound redstone' },
        { id: 146, item: 'b_146',  name: 'Jukebox',         icon: '💿', top: 163, side: 162, bot: 162, minTier: 0, toolType: 'axe',  breakTime: 1.80, hardness: 'Medium', color: '#6b3020', tags: 'jukebox music disc diamond' },
        { id: 147, item: 'b_147',  name: 'Enchanting Table', icon: '📖', top: 164, side: 165, bot: 17,  minTier: 3, toolType: 'pick', breakTime: 6.00, hardness: 'Very Hard', color: '#7e22ce', emissive: true, tags: 'enchanting table magic book diamond obsidian' },
        { id: 148, item: 'b_148',  name: 'Beacon',          icon: '✨', top: 166, side: 166, bot: 17,  minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#38bdf8', emissive: true, tags: 'beacon light beam nether star glow' },
        { id: 149, item: 'b_149',  name: 'Barrel',          icon: '🛢️', top: 7,   side: 167, bot: 7,   minTier: 0, toolType: 'axe',  breakTime: 1.50, hardness: 'Medium', color: '#85572c', tags: 'barrel storage wood fish chest' },
        { id: 150, item: 'b_150',  name: 'Sculk',           icon: '🌌', top: 168, side: 168, bot: 168, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Easy', color: '#0f2e3a', emissive: true, tags: 'sculk deep dark warden cyan glow' },
        { id: 151, item: 'b_151',  name: 'Target Block',    icon: '🎯', top: 169, side: 169, bot: 169, minTier: 0, toolType: 'none', breakTime: 0.80, hardness: 'Easy', color: '#ef4444', tags: 'target bullseye bow arrow redstone' },
        { id: 152, item: 'b_152',  name: 'Observer',        icon: '👁️', top: 15,  side: 170, bot: 15,  minTier: 1, toolType: 'pick', breakTime: 3.40, hardness: 'Hard', color: '#52525b', tags: 'observer face redstone machine stone' },
        // --- DIMENSIONS & PORTAL BLOCKS (IDs 153..156) ---
        { id: 153, item: 'b_153',  name: 'Nether Portal',   icon: '🟣', top: 171, side: 171, bot: 171, minTier: 0, toolType: 'none', breakTime: 0.65, hardness: 'Portal', color: '#a855f7', transparent: true, emissive: true, nonSolid: true, tags: 'nether portal purple obsidian dimension hell warp' },
        { id: 154, item: 'b_154',  name: 'End Portal Frame', icon: '🟩', top: 172, side: 172, bot: 137, minTier: 99, toolType: 'none', breakTime: 999, hardness: 'Stronghold', color: '#14b8a6', indestructible: true, tags: 'end portal frame stronghold eye ender dragon' },
        { id: 155, item: 'b_155',  name: 'End Portal Frame (Eye)', icon: '👁️', top: 173, side: 172, bot: 137, minTier: 99, toolType: 'none', breakTime: 999, hardness: 'Stronghold', color: '#10b981', emissive: true, indestructible: true, tags: 'end portal frame eye ender lit stronghold dragon' },
        { id: 156, item: 'b_156',  name: 'End Portal',      icon: '🌌', top: 174, side: 174, bot: 174, minTier: 99, toolType: 'none', breakTime: 999, hardness: 'Void Portal', color: '#0f172a', transparent: true, emissive: true, nonSolid: true, indestructible: true, tags: 'end portal void dragon dimension stronghold warp' },
        // --- PISTONS & MOB SPAWNER (IDs 157..161) ---
        { id: 157, item: 'b_157',  name: 'Piston',          icon: '🔩', top: 175, side: 176, bot: 15,  minTier: 0, toolType: 'pick', breakTime: 1.40, hardness: 'Medium', color: '#a8a29e', piston: true, tags: 'piston push redstone machine mechanical lift' },
        { id: 158, item: 'b_158',  name: 'Sticky Piston',   icon: '🟢', top: 177, side: 176, bot: 15,  minTier: 0, toolType: 'pick', breakTime: 1.40, hardness: 'Medium', color: '#4ade80', piston: true, sticky: true, tags: 'sticky piston slime push pull redstone machine' },
        { id: 159, item: 'b_159',  name: 'Piston Head',     icon: '🪵', top: 175, side: 178, bot: 175, minTier: 0, toolType: 'pick', breakTime: 0.80, hardness: 'Machine', color: '#d6a461', pistonHead: true, tags: 'piston head extended rod machine' },
        { id: 160, item: 'b_160',  name: 'Sticky Piston Head', icon: '🟩', top: 177, side: 179, bot: 175, minTier: 0, toolType: 'pick', breakTime: 0.80, hardness: 'Machine', color: '#84cc16', pistonHead: true, sticky: true, tags: 'sticky piston head slime extended rod machine' },
        { id: 161, item: 'b_161',  name: 'Mob Spawner',     icon: '⛓️', top: 180, side: 180, bot: 180, minTier: 1, toolType: 'pick', breakTime: 4.80, hardness: 'Hard', color: '#1e293b', emissive: true, spawner: true, xp: 18, tags: 'mob spawner cage dungeon blaze skeleton enderman piglin farm' },
        { id: 162, item: 'b_162',  name: 'Wither Skeleton Skull', icon: '💀', top: 181, side: 181, bot: 181, minTier: 0, toolType: 'none', breakTime: 0.70, hardness: 'Boss Relic', color: '#27272a', tags: 'wither skeleton skull head boss summon soul sand nether' },
        { id: 163, item: 'god_ore', name: 'God Ore',              icon: '🌈', top: 182, side: 182, bot: 182, minTier: 0, toolType: 'pick', breakTime: 2.20, hardness: 'Mythic Rare (10/World)', color: '#ec4899', emissive: true, coinBonus: 25, xp: 40, godOnly: true, tags: 'god ore rainbow rare breed titan mech baby prism mythic' },
        { id: 164, item: 'b_164',  name: 'Wheat Crop',       icon: '🌾', top: 183, side: 183, bot: 2,   minTier: 0, toolType: 'none', breakTime: 0.35, hardness: 'Super Easy', color: '#eab308', tags: 'wheat crop farm plant golden breed cow sheep hay' },
        { id: 165, item: 'b_27',  name: 'Red Bed Foot',     icon: '🛏️', top: 184, side: 32,  bot: 7,   minTier: 0, toolType: 'axe',  breakTime: 0.70, hardness: 'Easy',       color: '#dc2626', tags: 'bed foot sleep night spawn home house pair' },
        { id: 166, item: 'b_166', name: 'Oak Door',         icon: '🚪', top: 7,   side: 7,   bot: 7,   minTier: 0, toolType: 'axe',  breakTime: 1.00, hardness: 'Easy', color: '#55332a', door: true, tags: 'door oak door open close house entrance haunted knock' },
        { id: 167, item: 'b_166', name: 'Open Oak Doorway', icon: '🚪', top: 7,   side: 7,   bot: 7,   minTier: 0, toolType: 'axe',  breakTime: 1.00, hardness: 'Easy', color: '#55332a', door: true, transparent: true, tags: 'door open doorway gap house entrance haunted knock' }
    ];

    const TIER_NAMES = ['Any Hand', 'Wood Pickaxe', 'Stone Pickaxe', 'Iron Pickaxe', 'Diamond Pickaxe'];

    const ITEMS = {
        b_1:  { name: 'Grass Block',    icon: '🟩', blockId: 1,  color: '#4ade80', tags: 'nature hill ground lawn green block' },
        b_2:  { name: 'Dirt',           icon: '🟫', blockId: 2,  color: '#a16207', tags: 'soil earth mud ground block' },
        b_3:  { name: 'Stone',          icon: '🪨', blockId: 3,  color: '#94a3b8', tags: 'rock cave grey block' },
        b_4:  { name: 'Oak Log',        icon: '🪵', blockId: 4,  color: '#92400e', tags: 'wood tree trunk timber block' },
        b_5:  { name: 'Oak Leaves',     icon: '🌿', blockId: 5,  color: '#22c55e', tags: 'tree bush green block' },
        b_6:  { name: 'Oak Planks',     icon: '🪵', blockId: 6,  color: '#d97706', tags: 'wood house wall build block' },
        b_7:  { name: 'Sand',           icon: '🟨', blockId: 7,  color: '#fde047', tags: 'desert beach yellow block' },
        b_8:  { name: 'Water Block',    icon: '🟦', blockId: 8,  color: '#38bdf8', tags: 'liquid lake river ocean pool block' },
        b_9:  { name: 'Bricks',         icon: '🟥', blockId: 9,  color: '#dc2626', tags: 'red castle wall house block' },
        b_10: { name: 'Glass',          icon: '🪟', blockId: 10, color: '#bae6fd', tags: 'window clear transparent house block' },
        b_11: { name: 'Glowstone',      icon: '💡', blockId: 11, color: '#facc15', tags: 'light lamp bright night torch block' },
        b_12: { name: 'Diamond Ore',    icon: '💎', blockId: 12, color: '#22d3ee', tags: 'gem blue rare ore block' },
        b_13: { name: 'Coal Ore',       icon: '⚫', blockId: 13, color: '#475569', tags: 'fuel ore dark block' },
        b_14: { name: 'Cobblestone',    icon: '🪨', blockId: 14, color: '#64748b', tags: 'stone rock castle house block' },
        b_15: { name: 'Iron Ore',       icon: '⚙️', blockId: 15, color: '#fdba74', tags: 'metal ore block' },
        b_16: { name: 'Obsidian',       icon: '🟣', blockId: 16, color: '#a855f7', tags: 'purple dark portal strong block' },
        b_17: { name: 'Crafting Table', icon: '🧰', blockId: 17, color: '#c2410c', tags: 'workbench craft house block' },
        b_18: { name: 'Snow Block',     icon: '❄️', blockId: 18, color: '#f1f5f9', tags: 'ice winter white mountain block' },
        b_19: { name: 'Cactus',         icon: '🌵', blockId: 19, color: '#16a34a', tags: 'desert green spike block' },
        b_20: { name: 'Cube Trophy',    icon: '🧊', blockId: 20, color: '#38bdf8', tags: 'legendary glow rubik trophy block' },
        b_21: { name: 'Bedrock',        icon: '⬛', blockId: 21, color: '#1e293b', tags: 'unbreakable deep bottom dark floor block' },
        b_22: { name: 'TNT',            icon: '🧨', blockId: 22, color: '#ef4444', tags: 'bomb explode dynamite boom blast block' },
        b_23: { name: 'Gold Ore',       icon: '🪙', blockId: 23, color: '#facc15', tags: 'gold yellow ore deep mine block' },
        b_24: { name: 'Emerald Ore',    icon: '💚', blockId: 24, color: '#10b981', tags: 'emerald green gem rare ore block' },
        b_25: { name: 'Lava Block',     icon: '🌋', blockId: 25, color: '#f97316', tags: 'lava fire magma liquid cave block' },
        b_26: { name: 'Birch Log',      icon: '🪵', blockId: 26, color: '#e2e8f0', tags: 'birch white wood tree log block' },
        b_27: { name: 'Red Bed',        icon: '🛏️', blockId: 27, color: '#dc2626', tags: 'bed sleep night spawn home house block' },
        b_28: { name: 'Furnace',        icon: '🔥', blockId: 28, color: '#fb923c', tags: 'furnace smelt oven cook house block' },
        b_29: { name: 'Oak Chest',      icon: '📦', blockId: 29, color: '#b45309', tags: 'chest storage box loot house block' },
        b_30: { name: 'Torch Lantern',  icon: '🔦', blockId: 30, color: '#fde047', tags: 'torch light lantern cave bright block' },
        b_31: { name: 'Stone Bricks',   icon: '🏰', blockId: 31, color: '#94a3b8', tags: 'stone bricks castle fortress build block' },
        b_32: { name: 'Warp Portal',    icon: '🌀', blockId: 32, color: '#c084fc', tags: 'portal nether warp teleport magic block' },
        stick:        { name: 'Stick',           icon: '🥢', color: '#a16207', tags: 'wood craft handle item' },
        wool:         { name: 'White Wool',      icon: '⬜', blockId: 33, color: '#f3f4f6', tags: 'sheep wool white bed soft block minecraft' },
        coal:         { name: 'Coal',            icon: '⚫', color: '#334155', tags: 'fuel ore tnt torch item' },
        iron:         { name: 'Iron Ingot',      icon: '⚙️', color: '#e2e8f0', tags: 'metal ore ingot armor item' },
        gold:         { name: 'Gold Ingot',      icon: '🪙', color: '#facc15', tags: 'gold ingot shiny apple item' },
        emerald:      { name: 'Emerald',         icon: '💚', color: '#10b981', tags: 'emerald gem green rare item' },
        diamond:      { name: 'Diamond',         icon: '💎', color: '#22d3ee', tags: 'gem blue rare armor item' },
        raw_meat:     { name: 'Raw Beef',        icon: '🥩', food: 1.5, hunger: 3, tameWolf: true, color: '#ef4444', tags: 'meat beef cow food raw cook eat tame wolf' },
        steak:        { name: 'Cooked Steak',    icon: '🍖', food: 4.0, hunger: 6, tameWolf: true, color: '#b45309', tags: 'steak beef cooked food heal hunger eat tame wolf' },
        raw_porkchop: { name: 'Raw Porkchop',    icon: '🥓', food: 1.5, hunger: 3, tameWolf: true, color: '#fb7185', tags: 'porkchop pig meat food raw cook eat tame wolf' },
        cooked_porkchop: { name: 'Cooked Porkchop', icon: '🍖', food: 4.0, hunger: 6, tameWolf: true, color: '#c2410c', tags: 'porkchop pig cooked meat food heal hunger eat' },
        raw_mutton:   { name: 'Raw Mutton',      icon: '🍖', food: 1.5, hunger: 2, tameWolf: true, color: '#f43f5e', tags: 'mutton sheep meat food raw cook eat tame wolf' },
        cooked_mutton:{ name: 'Cooked Mutton',   icon: '🍖', food: 3.5, hunger: 5, tameWolf: true, color: '#9a3412', tags: 'mutton sheep cooked meat food heal hunger eat' },
        raw_chicken:  { name: 'Raw Chicken',     icon: '🍗', food: 1.0, hunger: 2, tameWolf: true, color: '#fda4af', tags: 'chicken poultry meat food raw cook eat tame wolf' },
        cooked_chicken:{ name: 'Cooked Chicken', icon: '🍗', food: 3.5, hunger: 5, tameWolf: true, color: '#d97706', tags: 'chicken cooked meat food heal hunger eat' },
        apple:        { name: 'Apple (+2 ❤️)',    icon: '🍎', food: 2.0, hunger: 3, tameWolf: true, color: '#ef4444', tags: 'food heal health hunger eat fruit' },
        golden_apple: { name: 'Golden Apple',    icon: '🍏', food: 10,  hunger: 10, color: '#facc15', tags: 'golden apple super heal full food eat magic' },
        rainbow_apple:{ name: 'Rainbow Apple',   icon: '🌈🍎', food: 10, hunger: 10, curesHorror: true, color: '#ec4899', tags: 'rainbow apple cure horror infected haunted castle chest magic heal' },
        bread:        { name: 'Bread',           icon: '🍞', food: 2.5, hunger: 5, color: '#d97706', tags: 'bread wheat food eat hunger heal' },
        melon_slice:  { name: 'Melon Slice',     icon: '🍉', food: 1.5, hunger: 2, color: '#ef4444', tags: 'melon fruit food eat hunger' },
        bow:          { name: 'Hunter Bow',      icon: '🏹', toolType: 'bow', tier: 2, speed: 1.0, dmg: 6, color: '#b45309', tags: 'bow shoot arrow ranged weapon' },
        arrow:        { name: 'Arrows',          icon: '➶', color: '#cbd5e1', tags: 'arrow ammo bow shoot' },
        iron_armor:   { name: 'Iron Armor',      icon: '🛡️', armor: 5, armorSlot: 'chestplate', armorTier: 'iron', color: '#cbd5e1', tags: 'armor shield defense iron equip wear' },
        diamond_armor:{ name: 'Diamond Armor',   icon: '🦺', armor: 8, armorSlot: 'chestplate', armorTier: 'diamond', color: '#22d3ee', tags: 'armor shield defense diamond equip wear strong' },
        gold_helmet:       { name: 'Gold Helmet',       icon: '👑', armor: 1, armorSlot: 'helmet',     armorTier: 'gold',      color: '#facc15', tags: 'armor gold helmet piglin calm wear equip' },
        gold_chestplate:   { name: 'Gold Chestplate',   icon: '🟡', armor: 3, armorSlot: 'chestplate', armorTier: 'gold',      color: '#eab308', tags: 'armor gold chestplate piglin calm wear equip' },
        gold_leggings:     { name: 'Gold Leggings',     icon: '🟨', armor: 2, armorSlot: 'leggings',   armorTier: 'gold',      color: '#ca8a04', tags: 'armor gold leggings piglin calm wear equip' },
        gold_boots:        { name: 'Gold Boots',        icon: '🥾', armor: 1, armorSlot: 'boots',      armorTier: 'gold',      color: '#f59e0b', tags: 'armor gold boots piglin calm wear equip' },
        iron_helmet:       { name: 'Iron Helmet',       icon: '🪖', armor: 2, armorSlot: 'helmet',     armorTier: 'iron',      color: '#e2e8f0', tags: 'armor iron helmet defense wear equip' },
        iron_chestplate:   { name: 'Iron Chestplate',   icon: '🛡️', armor: 4, armorSlot: 'chestplate', armorTier: 'iron',      color: '#cbd5e1', tags: 'armor iron chestplate defense wear equip' },
        iron_leggings:     { name: 'Iron Leggings',     icon: '👖', armor: 3, armorSlot: 'leggings',   armorTier: 'iron',      color: '#94a3b8', tags: 'armor iron leggings defense wear equip' },
        iron_boots:        { name: 'Iron Boots',        icon: '🥾', armor: 2, armorSlot: 'boots',      armorTier: 'iron',      color: '#cbd5e1', tags: 'armor iron boots defense wear equip' },
        diamond_helmet:    { name: 'Diamond Helmet',    icon: '💎', armor: 3, armorSlot: 'helmet',     armorTier: 'diamond',   color: '#22d3ee', tags: 'armor diamond helmet defense wear equip' },
        diamond_chestplate:{ name: 'Diamond Chestplate',icon: '🦺', armor: 5, armorSlot: 'chestplate', armorTier: 'diamond',   color: '#06b6d4', tags: 'armor diamond chestplate defense wear equip' },
        diamond_leggings:  { name: 'Diamond Leggings',  icon: '👖', armor: 4, armorSlot: 'leggings',   armorTier: 'diamond',   color: '#0891b2', tags: 'armor diamond leggings defense wear equip' },
        diamond_boots:     { name: 'Diamond Boots',     icon: '🥾', armor: 3, armorSlot: 'boots',      armorTier: 'diamond',   color: '#38bdf8', tags: 'armor diamond boots defense wear equip' },
        netherite_helmet:    { name: 'Netherite Helmet',    icon: '🖤', armor: 4, armorSlot: 'helmet',     armorTier: 'netherite', color: '#475569', tags: 'armor netherite helmet strongest wear equip' },
        netherite_chestplate:{ name: 'Netherite Chestplate',icon: '🛡️', armor: 6, armorSlot: 'chestplate', armorTier: 'netherite', color: '#334155', tags: 'armor netherite chestplate strongest wear equip' },
        netherite_leggings:  { name: 'Netherite Leggings',  icon: '👖', armor: 5, armorSlot: 'leggings',   armorTier: 'netherite', color: '#1e293b', tags: 'armor netherite leggings strongest wear equip' },
        netherite_boots:     { name: 'Netherite Boots',     icon: '🥾', armor: 4, armorSlot: 'boots',      armorTier: 'netherite', color: '#3f383c', tags: 'armor netherite boots strongest wear equip' },
        wood_pick:    { name: 'Wood Pickaxe',    icon: '⛏️', toolType: 'pick', tier: 1, speed: 2.0, dmg: 2, color: '#b45309', tags: 'tool mine stone coal' },
        stone_pick:   { name: 'Stone Pickaxe',   icon: '⛏️', toolType: 'pick', tier: 2, speed: 3.1, dmg: 2, color: '#64748b', tags: 'tool mine iron gold stone' },
        iron_pick:    { name: 'Iron Pickaxe',    icon: '⛏️', toolType: 'pick', tier: 3, speed: 4.6, dmg: 3, color: '#cbd5e1', tags: 'tool mine diamond emerald iron' },
        diamond_pick: { name: 'Diamond Pickaxe', icon: '⛏️', toolType: 'pick', tier: 4, speed: 6.2, dmg: 4, color: '#22d3ee', tags: 'tool mine obsidian fast' },
        wood_axe:     { name: 'Wood Axe',        icon: '🪓', toolType: 'axe',  tier: 1, speed: 2.8, dmg: 3, color: '#b45309', tags: 'tool chop tree wood' },
        iron_axe:     { name: 'Iron Axe',        icon: '🪓', toolType: 'axe',  tier: 3, speed: 5.0, dmg: 4, color: '#cbd5e1', tags: 'tool chop tree wood fast' },
        wood_sword:   { name: 'Wood Sword',      icon: '🗡️', toolType: 'sword', tier: 1, speed: 1.2, dmg: 3, color: '#b45309', tags: 'weapon fight zombie creeper' },
        stone_sword:  { name: 'Stone Sword',     icon: '🗡️', toolType: 'sword', tier: 2, speed: 1.2, dmg: 4, color: '#64748b', tags: 'weapon fight zombie creeper' },
        iron_sword:   { name: 'Iron Sword',      icon: '⚔️', toolType: 'sword', tier: 3, speed: 1.3, dmg: 6, color: '#e2e8f0', tags: 'weapon fight zombie creeper' },
        diamond_sword:{ name: 'Diamond Sword',   icon: '⚔️', toolType: 'sword', tier: 4, speed: 1.4, dmg: 9, color: '#22d3ee', tags: 'weapon fight zombie creeper strong' },
        rainbow_sword:{ name: 'Rainbow Sword',   icon: '🌈', toolType: 'sword', tier: 5, speed: 1.6, dmg: 15000, color: '#ec4899', rainbowSword: true, tags: 'rainbow sword treasure buried chest unique mech killer weapon mythic' },
        wheat:        { name: 'Wheat',           icon: '🌾', breedAnimal: true, color: '#eab308', tags: 'wheat breed cow sheep pig chicken farm love hearts baby hay' },
        b_164:        { name: 'Wheat Crop',      icon: '🌾', blockId: 164, breedAnimal: true, color: '#eab308', tags: 'wheat crop block farm plant golden breed cow sheep hay' },
        b_165:        { name: 'Red Bed Foot',    icon: '🛏️', blockId: 165, color: '#dc2626', tags: 'bed foot sleep pair block' },
        flint_steel:  { name: 'Flint & Steel',   icon: '🔥', toolType: 'flint', tier: 1, speed: 1.0, dmg: 2, color: '#f97316', tags: 'flint steel fire lighter light nether portal tnt ignite tool' },
        ender_pearl:  { name: 'Ender Pearl',     icon: '🟣', throwable: 'ender_pearl', color: '#10b981', tags: 'ender pearl teleport throw warp end item' },
        eye_ender:    { name: 'Eye of Ender',    icon: '👁️', throwable: 'eye_ender', color: '#22c55e', tags: 'eye ender stronghold end portal locate throw find dragon item' },
        bone:         { name: 'Bone',            icon: '🦴', tameWolf: true, color: '#f8fafc', tags: 'bone skeleton tame wolf dog pet item' },
        spider_potion: { name: 'Spider Potion',   icon: '🟣', food: 1.0, hunger: 1, curesHorror: true, color: '#8b5cf6', tags: 'potion transform horror spider normal spider cure ride eat' },
        gunpowder:    { name: 'Gunpowder',       icon: '💥', color: '#64748b', tags: 'gunpowder creeper tnt bomb craft item' },
        blaze_rod:    { name: 'Blaze Rod',       icon: '🔥', color: '#f59e0b', tags: 'blaze rod nether fire eye ender craft item' },
        nether_star:  { name: 'Nether Star',     icon: '⭐', color: '#fef08a', tags: 'nether star wither boss drop beacon craft item' },
        god_ore:      { name: 'God Ore',         icon: '🌈', breedMech: true, godOnly: true, blockId: 163, color: '#ec4899', tags: 'god ore rainbow rare breed titan mech baby crystal prism line summon' },
        // --- MOB SPAWN EGGS + GOD MODE ULTRA TITAN MECH SPAWN EGG ---
        egg_pig:             { name: 'Pig Spawn Egg',             icon: '🥚', spawnMob: 'pig',             color: '#f472b6', tags: 'spawn egg pig animal mob' },
        egg_cow:             { name: 'Cow Spawn Egg',             icon: '🥚', spawnMob: 'cow',             color: '#92400e', tags: 'spawn egg cow animal mob' },
        egg_sheep:           { name: 'Sheep Spawn Egg',           icon: '🥚', spawnMob: 'sheep',           color: '#f1f5f9', tags: 'spawn egg sheep animal mob fluffy' },
        egg_chicken:         { name: 'Chicken Spawn Egg',         icon: '🥚', spawnMob: 'chicken',         color: '#fde047', tags: 'spawn egg chicken animal mob' },
        egg_wolf:            { name: 'Wolf Spawn Egg',            icon: '🥚', spawnMob: 'wolf',            color: '#cbd5e1', tags: 'spawn egg wolf dog pet mob' },
        egg_zombie:          { name: 'Zombie Spawn Egg',          icon: '🥚', spawnMob: 'zombie',          color: '#22c55e', tags: 'spawn egg zombie monster hostile mob' },
        egg_skeleton:        { name: 'Skeleton Spawn Egg',        icon: '🥚', spawnMob: 'skeleton',        color: '#e2e8f0', tags: 'spawn egg skeleton bone arrow mob' },
        egg_creeper:         { name: 'Creeper Spawn Egg',         icon: '🥚', spawnMob: 'creeper',         color: '#16a34a', tags: 'spawn egg creeper boom monster mob' },
        egg_wither_skeleton: { name: 'Wither Skeleton Spawn Egg', icon: '🥚', spawnMob: 'wither_skeleton', color: '#3f3f46', tags: 'spawn egg wither skeleton skull nether mob' },
        egg_piglin:          { name: 'Piglin Spawn Egg',          icon: '🥚', spawnMob: 'piglin',          color: '#f59e0b', tags: 'spawn egg piglin nether gold mob' },
        egg_blaze:           { name: 'Blaze Spawn Egg',           icon: '🥚', spawnMob: 'blaze',           color: '#f97316', tags: 'spawn egg blaze nether fire mob' },
        egg_enderman:        { name: 'Enderman Spawn Egg',        icon: '🥚', spawnMob: 'enderman',        color: '#7e22ce', tags: 'spawn egg enderman end pearl mob' },
        egg_warden:          { name: 'Warden Spawn Egg',          icon: '🥚', spawnMob: 'warden',          color: '#0e7490', tags: 'spawn egg warden ancient city boss mob' },
        egg_wither:          { name: 'Wither Spawn Egg',          icon: '🥚', spawnMob: 'wither',          color: '#581c87', tags: 'spawn egg wither boss nether star mob' },
        egg_dragon:          { name: 'Ender Dragon Spawn Egg',    icon: '🥚', spawnMob: 'dragon',          color: '#a855f7', tags: 'spawn egg ender dragon boss end mob' },
        egg_titan_mech:      { name: 'Ultra Titan Mech Spawn Egg',icon: '🤖', spawnMob: 'titan_mech',      color: '#22d3ee', godOnly: true, tags: 'spawn egg ultra titan mech bot god mode fly big robot' },
        egg_villager:        { name: 'Villager Spawn Egg',        icon: '🥚', spawnMob: 'villager',        color: '#92400e', tags: 'spawn egg villager village trade emerald friend mob' },
        egg_ghost:           { name: 'Ghost Spawn Egg',           icon: '👻', spawnMob: 'ghost',           color: '#c084fc', tags: 'spawn egg ghost haunted scary spooky mob' },
        egg_chicken_jockey:  { name: 'Chicken Jockey Spawn Egg',  icon: '🐔', spawnMob: 'chicken_jockey',  color: '#4ade80', tags: 'spawn egg chicken jockey baby zombie rides chicken scary fast mob' },
        egg_godzilla:        { name: 'Godzilla Spawn Egg',        icon: '🦖', spawnMob: 'godzilla',        color: '#22d3ee', godOnly: true, tags: 'spawn egg godzilla kaiju titan atomic laser mouth beam god mode boss monster' },
        egg_kraken:          { name: 'Kraken Spawn Egg',          icon: '🦑', spawnMob: 'kraken',          color: '#be123c', tags: 'spawn egg kraken ocean sea monster tentacle wrap squid boss water' },
        egg_spider:          { name: 'Spider Spawn Egg',          icon: '🕷️', spawnMob: 'spider',          color: '#334155', tags: 'spawn egg spider normal ride mount pet mob' }
    };

    // Register every expanded Minecraft block (IDs 34..164) in ITEMS so ALL blocks are searchable & placeable!
    for (let bid = 34; bid < BLOCKS.length; bid++) {
        const b = BLOCKS[bid];
        if (!b) continue;
        const key = 'b_' + bid;
        if (!ITEMS[key]) {
            const extra = bid === 163 ? { breedMech: true, godOnly: true } : (bid === 164 ? { breedAnimal: true } : {});
            ITEMS[key] = Object.assign({ name: b.name, icon: b.icon, blockId: bid, color: b.color, tags: `${b.tags || ''} minecraft block` }, extra);
        }
    }

    // 30 Authentic Minecraft+ Recipes (Tools, Armor, Bow, Bed, Furnace, Chest, Torches, Portal & TNT!)
    const RECIPES = [
        { id: 'planks',      out: 'b_6',           qty: 4, cost: { b_4: 1 },                grid: ['🪵','','','','','','','',''], tip: 'Basic wood building block for your house' },
        { id: 'birch_planks',out: 'b_6',           qty: 4, cost: { b_26: 1 },               grid: ['🪵','','','','','','','',''], tip: 'Turn Birch Logs into 4 Oak Planks!' },
        { id: 'sticks',      out: 'stick',         qty: 4, cost: { b_6: 2 },                grid: ['','🧱','','','🧱','','','',''], tip: 'Used for Pickaxes, Axes, Swords & Torches' },
        { id: 'table',       out: 'b_17',          qty: 1, cost: { b_6: 4 },                grid: ['🧱','🧱','','🧱','🧱','','','',''], tip: 'Tap placed Crafting Table to craft!' },
        { id: 'torch',       out: 'b_30',          qty: 4, cost: { coal: 1, stick: 1 },     grid: ['','⚫','','','🥢','','','',''], tip: 'Glowing Torch Lanterns for dark caves!' },
        { id: 'furnace',     out: 'b_28',          qty: 1, cost: { b_14: 6 },               grid: ['🪨','🪨','🪨','🪨','','🪨','🪨','🪨','🪨'], tip: 'Place & tap to cook Steak & smelt blocks!' },
        { id: 'chest',       out: 'b_29',          qty: 1, cost: { b_6: 6 },                grid: ['🧱','🧱','🧱','🧱','','🧱','🧱','🧱','🧱'], tip: 'Classic wooden storage chest for bases!' },
        { id: 'bed',         out: 'b_27',          qty: 1, cost: { wool: 2, b_6: 3 },       grid: ['','','','⬜','⬜','⬜','🧱','🧱','🧱'], tip: 'Tap at Night to SLEEP to Sunrise & set Home!' },
        { id: 'oak_door',    out: 'b_166',         qty: 1, cost: { b_6: 3 },                grid: ['🧱','🧱','','🧱','🧱','','🧱','🧱',''], tip: 'Place 2 🚪 Oak Doors stacked for a doorway! Tap to OPEN/CLOSE. In Haunted Mode... someone may KNOCK!' },
        { id: 'spider_potion', out: 'spider_potion', qty: 1, cost: { bone: 1, apple: 1 },   grid: ['','🦴','','','🍎','','','🟣',''], tip: 'Drink to transform Horror Spiders into normal rideable Spiders in ANY mode!' },
        { id: 'wood_pick',   out: 'wood_pick',     qty: 1, cost: { b_6: 3, stick: 2 },      grid: ['🧱','🧱','🧱','','🥢','','','🥢',''], tip: 'Tier 1: Harvests Stone & Coal Ore!' },
        { id: 'wood_axe',    out: 'wood_axe',      qty: 1, cost: { b_6: 3, stick: 2 },      grid: ['🧱','🧱','','🧱','🥢','','','🥢',''], tip: 'Chops Trees & Planks 2.8x faster!' },
        { id: 'wood_sword',  out: 'wood_sword',    qty: 1, cost: { b_6: 2, stick: 1 },      grid: ['','🧱','','','🧱','','','🥢',''], tip: '3 DMG vs Zombies, Creepers & Skeletons' },
        { id: 'stone_pick',  out: 'stone_pick',    qty: 1, cost: { b_14: 3, stick: 2 },     grid: ['🪨','🪨','🪨','','🥢','','','🥢',''], tip: 'Tier 2: Harvests Iron & Gold Ore!' },
        { id: 'stone_sword', out: 'stone_sword',   qty: 1, cost: { b_14: 2, stick: 1 },     grid: ['','🪨','','','🪨','','','🥢',''], tip: '4 DMG vs Night Hostiles' },
        { id: 'iron_pick',   out: 'iron_pick',     qty: 1, cost: { iron: 3, stick: 2 },     grid: ['⚙️','⚙️','⚙️','','🥢','','','🥢',''], tip: 'Tier 3: Harvests Diamond & Emerald Ore!' },
        { id: 'iron_axe',    out: 'iron_axe',      qty: 1, cost: { iron: 3, stick: 2 },     grid: ['⚙️','⚙️','','⚙️','🥢','','','🥢',''], tip: 'Chops wood 5x faster!' },
        { id: 'iron_sword',  out: 'iron_sword',    qty: 1, cost: { iron: 2, stick: 1 },     grid: ['','⚙️','','','⚙️','','','🥢',''], tip: '6 DMG vs Night Hostiles' },
        { id: 'iron_armor',  out: 'iron_armor',    qty: 1, cost: { iron: 5 },               grid: ['⚙️','','⚙️','⚙️','⚙️','⚙️','⚙️','⚙️','⚙️'], tip: 'Equips 🛡️ Iron Armor (-40% ALL damage!)' },
        { id: 'dia_pick',    out: 'diamond_pick',  qty: 1, cost: { diamond: 3, stick: 2 },  grid: ['💎','💎','💎','','🥢','','','🥢',''], tip: 'Tier 4: Harvests deep Obsidian!' },
        { id: 'dia_sword',   out: 'diamond_sword', qty: 1, cost: { diamond: 2, stick: 1 },  grid: ['','💎','','','💎','','','🥢',''], tip: '9 DMG — crushes Creepers & Skeletons!' },
        { id: 'dia_armor',   out: 'diamond_armor', qty: 1, cost: { diamond: 5 },            grid: ['💎','','💎','💎','💎','💎','💎','💎','💎'], tip: 'Equips 🦺 Diamond Armor (-60% ALL damage!)' },
        { id: 'bow',         out: 'bow',           qty: 1, cost: { stick: 3, wool: 2 },     grid: ['','🥢','⬜','🥢','','⬜','','🥢','⬜'], tip: 'Tap/Right-Click to shoot 3D Arrows!' },
        { id: 'arrows',      out: 'arrow',         qty: 8, cost: { iron: 1, stick: 2 },     grid: ['','⚙️','','','🥢','','','🥢',''], tip: '8 sharp arrows for your Hunter Bow!' },
        { id: 'cook_steak',  out: 'steak',         qty: 2, cost: { raw_meat: 2, coal: 1 },  grid: ['','🥩','','','⚫','','','🥩',''], tip: 'Smelt Beef: heals +4 ❤️ & +6 🍗 Hunger!' },
        { id: 'cook_pork',   out: 'cooked_porkchop', qty: 2, cost: { raw_porkchop: 2, coal: 1 }, grid: ['','🥓','','','⚫','','','🥓',''], tip: 'Cook Porkchop: heals +4 ❤️ & +6 🍗 Hunger!' },
        { id: 'cook_mutton', out: 'cooked_mutton', qty: 2, cost: { raw_mutton: 2, coal: 1 }, grid: ['','🍖','','','⚫','','','🍖',''], tip: 'Cook Mutton: heals +3.5 ❤️ & +5 🍗 Hunger!' },
        { id: 'cook_chicken',out: 'cooked_chicken',qty: 2, cost: { raw_chicken: 2, coal: 1 }, grid: ['','🍗','','','⚫','','','🍗',''], tip: 'Roast Chicken: heals +3.5 ❤️ & +5 🍗 Hunger!' },
        { id: 'gold_apple',  out: 'golden_apple',  qty: 1, cost: { apple: 1, gold: 2 },     grid: ['','🪙','','🪙','🍎','🪙','','🪙',''], tip: 'Super Food: FULL 10/10 ❤️ & 10/10 🍗!' },
        { id: 'bookshelf',   out: 'b_127',         qty: 1, cost: { b_6: 6, wool: 1 },       grid: ['🧱','🧱','🧱','⬜','⬜','⬜','🧱','🧱','🧱'], tip: 'Classic Minecraft Bookshelf for houses!' },
        { id: 'iron_block',  out: 'b_105',         qty: 1, cost: { iron: 4 },               grid: ['⚙️','⚙️','','⚙️','⚙️','','','',''], tip: 'Gleaming solid Block of Iron!' },
        { id: 'gold_block',  out: 'b_108',         qty: 1, cost: { gold: 4 },               grid: ['🪙','🪙','','🪙','🪙','','','',''], tip: 'Gleaming solid Block of Gold!' },
        { id: 'diamond_blk', out: 'b_111',         qty: 1, cost: { diamond: 4 },            grid: ['💎','💎','','💎','💎','','','',''], tip: 'Gleaming solid Block of Diamond!' },
        { id: 'emerald_blk', out: 'b_112',         qty: 1, cost: { emerald: 4 },            grid: ['💚','💚','','💚','💚','','','',''], tip: 'Gleaming solid Block of Emerald!' },
        { id: 'stone_bricks',out: 'b_31',          qty: 4, cost: { b_14: 4 },               grid: ['🪨','🪨','','🪨','🪨','','','',''], tip: 'Sleek medieval Stone Bricks for castles!' },
        { id: 'tnt',         out: 'b_22',          qty: 2, cost: { coal: 2, b_7: 2 },       grid: ['⚫','🟨','⚫','🟨','⚫','🟨','','',''], tip: 'Light with Flint & Steel or tap for BOOM!' },
        { id: 'tnt_gunpowder', out: 'b_22',        qty: 2, cost: { gunpowder: 2, b_7: 2 },  grid: ['💥','🟨','💥','🟨','💥','🟨','','',''], tip: 'Classic Creeper Gunpowder + Sand makes TNT!' },
        { id: 'flint_steel', out: 'flint_steel',   qty: 1, cost: { iron: 1, coal: 1 },      grid: ['⚙️','','','','⚫','','','',''], tip: 'Light Obsidian Nether Portals & ignite TNT!' },
        { id: 'flint_gravel', out: 'flint_steel',  qty: 1, cost: { iron: 1, b_69: 1 },      grid: ['⚙️','','','','🪨','','','',''], tip: 'Iron + Gravel makes Flint & Steel!' },
        { id: 'ender_pearl', out: 'ender_pearl',   qty: 2, cost: { diamond: 1, b_16: 1 },   grid: ['','🟣','','🟣','💎','🟣','','🟣',''], tip: 'Throw to teleport wherever it lands!' },
        { id: 'eye_ender',   out: 'eye_ender',     qty: 2, cost: { ender_pearl: 1, gold: 1 }, grid: ['','','','🟣','🪙','','','',''], tip: 'Finds the Stronghold & lights the End Portal!' },
        { id: 'eye_ender_blaze', out: 'eye_ender', qty: 2, cost: { ender_pearl: 1, blaze_rod: 1 }, grid: ['','','','🟣','🔥','','','',''], tip: 'Authentic Ender Pearl + Blaze Rod recipe!' },
        { id: 'piston',      out: 'b_157',         qty: 1, cost: { b_6: 3, b_14: 4, iron: 1 }, grid: ['🧱','🧱','🧱','🪨','⚙️','🪨','🪨','','🪨'], tip: 'Tap placed Piston to PUSH up to 12 blocks!' },
        { id: 'sticky_piston', out: 'b_158',       qty: 1, cost: { b_157: 1, b_5: 2 },      grid: ['','🌿','','','🔩','','','🌿',''], tip: 'Sticky Piston PUSHES and PULLS blocks back!' },
        { id: 'mob_spawner', out: 'b_161',         qty: 1, cost: { iron: 6, coal: 2 },      grid: ['⚙️','⚙️','⚙️','⚙️','⚫','⚙️','⚙️','⚫','⚙️'], tip: 'Spawns mobs nearby! Tap to choose which mob!' },
        { id: 'gold_helm',   out: 'gold_helmet',   qty: 1, cost: { gold: 4 },               grid: ['🪙','🪙','🪙','🪙','','🪙','','',''], tip: 'Wear Gold Helmet — Nether Piglins stay friendly!' },
        { id: 'gold_chest',  out: 'gold_chestplate', qty: 1, cost: { gold: 6 },             grid: ['🪙','','🪙','🪙','🪙','🪙','🪙','🪙','🪙'], tip: 'Wear Gold Chestplate (+3 🛡️ & calms Piglins!)' },
        { id: 'gold_legs',   out: 'gold_leggings', qty: 1, cost: { gold: 5 },               grid: ['🪙','🪙','🪙','🪙','','🪙','🪙','','🪙'], tip: 'Wear Gold Leggings (+2 🛡️ & calms Piglins!)' },
        { id: 'gold_boots',  out: 'gold_boots',    qty: 1, cost: { gold: 3 },               grid: ['','','','🪙','','🪙','🪙','','🪙'], tip: 'Wear Gold Boots (+1 🛡️ & calms Piglins!)' },
        { id: 'iron_helm',   out: 'iron_helmet',   qty: 1, cost: { iron: 4 },               grid: ['⚙️','⚙️','⚙️','⚙️','','⚙️','','',''], tip: 'Wear Iron Helmet (+2 🛡️ defense!)' },
        { id: 'iron_legs',   out: 'iron_leggings', qty: 1, cost: { iron: 5 },               grid: ['⚙️','⚙️','⚙️','⚙️','','⚙️','⚙️','','⚙️'], tip: 'Wear Iron Leggings (+3 🛡️ defense!)' },
        { id: 'iron_boots',  out: 'iron_boots',    qty: 1, cost: { iron: 3 },               grid: ['','','','⚙️','','⚙️','⚙️','','⚙️'], tip: 'Wear Iron Boots (+2 🛡️ defense!)' },
        { id: 'dia_helm',    out: 'diamond_helmet',qty: 1, cost: { diamond: 4 },            grid: ['💎','💎','💎','💎','','💎','','',''], tip: 'Wear Diamond Helmet (+3 🛡️ defense!)' },
        { id: 'dia_legs',    out: 'diamond_leggings', qty: 1, cost: { diamond: 5 },         grid: ['💎','💎','💎','💎','','💎','💎','','💎'], tip: 'Wear Diamond Leggings (+4 🛡️ defense!)' },
        { id: 'dia_boots',   out: 'diamond_boots', qty: 1, cost: { diamond: 3 },            grid: ['','','','💎','','💎','💎','','💎'], tip: 'Wear Diamond Boots (+3 🛡️ defense!)' },
        { id: 'neth_helm',   out: 'netherite_helmet', qty: 1, cost: { b_113: 2, diamond: 2 }, grid: ['⬛','💎','⬛','⬛','','⬛','','',''], tip: 'Ultra-Strong Netherite Helmet (+4 🛡️!)' },
        { id: 'neth_chest',  out: 'netherite_chestplate', qty: 1, cost: { b_113: 3, diamond: 3 }, grid: ['⬛','','⬛','💎','⬛','💎','⬛','💎','⬛'], tip: 'Ultra-Strong Netherite Chestplate (+6 🛡️!)' },
        { id: 'neth_legs',   out: 'netherite_leggings', qty: 1, cost: { b_113: 2, diamond: 3 }, grid: ['⬛','💎','⬛','💎','','💎','⬛','','⬛'], tip: 'Ultra-Strong Netherite Leggings (+5 🛡️!)' },
        { id: 'neth_boots',  out: 'netherite_boots', qty: 1, cost: { b_113: 2, diamond: 1 }, grid: ['','','','⬛','','⬛','💎','','💎'], tip: 'Ultra-Strong Netherite Boots (+4 🛡️!)' },
        { id: 'bone_block',  out: 'b_137',         qty: 1, cost: { bone: 3 },               grid: ['🦴','🦴','🦴','','','','','',''], tip: 'Craft Bone Blocks from Skeleton bones!' },
        { id: 'wheat_hay',   out: 'wheat',         qty: 3, cost: { b_132: 1 },            grid: ['🌾','🌾','🌾','','','','','',''], tip: 'Hay Bale unravels into 3 Wheat — feed Wheat to Cows & Sheep to breed babies (no hitting!)' },
        { id: 'glass',       out: 'b_10',          qty: 4, cost: { b_7: 2, coal: 1 },       grid: ['🟨','🟨','','','⚫','','','',''], tip: 'Clear glass windows for your house!' },
        { id: 'glow',        out: 'b_11',          qty: 4, cost: { coal: 2, b_7: 2 },       grid: ['','⚫','','🟨','🟨','','','⚫',''], tip: 'Bright glowing night lantern block!' },
        { id: 'bricks',      out: 'b_9',           qty: 4, cost: { b_14: 4, coal: 1 },      grid: ['🪨','🪨','','🪨','🪨','','','⚫',''], tip: 'Classic red house bricks!' },
        { id: 'portal',      out: 'b_32',          qty: 1, cost: { b_16: 4, diamond: 1 },   grid: ['🟣','🟣','🟣','🟣','💎','🟣','🟣','🟣','🟣'], tip: 'Magic Warp Portal — tap to teleport biomes!' },
        { id: 'beacon',      out: 'b_148',         qty: 1, cost: { nether_star: 1, b_10: 5, b_16: 3 }, grid: ['🪟','🪟','🪟','🪟','⭐','🪟','🟣','🟣','🟣'], tip: 'Craft a Legendary Beacon from the Wither Nether Star!' },
        { id: 'trophy',      out: 'b_20',          qty: 1, cost: { diamond: 1, b_11: 2 },   grid: ['','💡','','','💎','','','💡',''], tip: 'Legendary glowing CubeCraft Trophy!' }
    ];

    const CREATIVE_DEFAULT_HOTBAR = ['b_1', 'b_6', 'b_16', 'wool', 'b_22', 'flint_steel', 'ender_pearl', 'eye_ender', 'diamond_pick'];
    // Cleanly group Creative Catalog: ALL 156 Blocks first (ordered by blockId 1..156, incl. all 16 Wools!), then Foods, then Tools/Weapons/Armor, then Crafting Items!
    const CREATIVE_CATALOG_KEYS = (() => {
        const keys = Object.keys(ITEMS);
        const blocks = keys.filter(k => ITEMS[k].blockId).sort((a, b) => ITEMS[a].blockId - ITEMS[b].blockId);
        const foods = keys.filter(k => !ITEMS[k].blockId && ITEMS[k].food);
        const tools = keys.filter(k => !ITEMS[k].blockId && !ITEMS[k].food && (ITEMS[k].toolType || ITEMS[k].armor));
        const mats = keys.filter(k => !ITEMS[k].blockId && !ITEMS[k].food && !ITEMS[k].toolType && !ITEMS[k].armor);
        return [...blocks, ...foods, ...tools, ...mats];
    })();

    function searchCreativeItems(query) {
        const q = String(query || '').trim().toLowerCase();
        if (!q) return CREATIVE_CATALOG_KEYS.slice();
        const terms = q.split(/\s+/);
        const matched = CREATIVE_CATALOG_KEYS.filter(k => {
            const it = ITEMS[k];
            const hay = `${it.name} ${it.tags || ''} ${k}`.toLowerCase();
            return terms.every(t => hay.includes(t));
        });
        // 🏆 Rank by name quality so "bed" finds the Red Bed (whole-word match) BEFORE Bedrock (substring):
        // exact name > name prefix > whole word in name > word prefix > substring anywhere. Catalog order breaks ties.
        const scoreOf = (k) => {
            const name = ITEMS[k].name.toLowerCase();
            const words = name.split(/[^a-z0-9]+/).filter(Boolean);
            if (name === q) return 0;
            if (words.includes(q)) return 1; // whole word in name wins ("bed" -> Red Bed)
            if (name.startsWith(q)) return 2; // ...before prefix-only matches ("bed" -> Bedrock)
            if (words.some(w => w.startsWith(q))) return 3;
            if (name.includes(q)) return 4;
            return 5;
        };
        return matched.map((k, i) => [scoreOf(k), i, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(e => e[2]);
    }

    // -------------------------------------------------------------------------
    // 2. PROCEDURAL 16x16 PIXEL-ART ATLAS (27 UNIQUE TILES — EVERY BLOCK DISTINCT!)
    // -------------------------------------------------------------------------
    function getAtlasPixelColor(idx, x, y) {
        const n2 = (px, py, s) => { const v = Math.sin(px * 127.1 + py * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
        const n = n2(x, y, idx + 1);
        switch (idx) {
            case 0: // Grass Top: lush blades + bright clover & tiny sunlit yellow buds
                if ((x === 3 && y === 4) || (x === 11 && y === 12)) return '#fef08a';
                if ((x + y * 2) % 6 === 0) return '#229a3b';
                return n < 0.22 ? '#29a343' : (n < 0.68 ? '#4ad05d' : '#74e870');
            case 1: { // Grass Side: scalloped overhanging turf over pebble soil
                const edge = 3 + ((x * 5 + 2) % 3);
                if (y < edge) return (y === edge - 1) ? '#228b3b' : (n < 0.45 ? '#3ec452' : '#65e066');
                if ((x === 4 && y === 9) || (x === 12 && y === 13)) return '#a88362';
                return n < 0.28 ? '#683f22' : (n < 0.74 ? '#845431' : '#9c683f');
            }
            case 2: // Dirt: warm sienna soil with distinct tan pebbles & dark root flecks
                if ((x === 3 && y === 3) || (x === 10 && y === 6) || (x === 6 && y === 12) || (x === 13 && y === 10)) return '#c4a484';
                if ((x === 4 && y === 4) || (x === 11 && y === 7) || (x === 7 && y === 13)) return '#4d2d16';
                return n < 0.26 ? '#6b4123' : (n < 0.72 ? '#875633' : '#9e6b43');
            case 3: // Stone: cool chiseled sedimentary rock layers
                if (y % 4 === 0 && (x % 5 !== 0)) return '#647080';
                if (y % 4 === 1 && (x % 6 === 2)) return '#b8c1cc';
                return n < 0.28 ? '#707b8a' : (n < 0.72 ? '#8d98a7' : '#a6b0bd');
            case 4: // Oak Log Side: deep vertical grooved walnut bark with knots
                if ((x === 5 && y >= 6 && y <= 8) || (x === 11 && y >= 10 && y <= 12)) return '#3d220e';
                if (x % 4 === 0) return '#4b2c13';
                if (x % 4 === 2) return '#8f5e32';
                return n < 0.45 ? '#6e4522' : '#7e5028';
            case 5: { // Oak Log Top: concentric light/dark tree rings inside bark rim
                const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                if (d > 6.3) return '#523015';
                return Math.floor(d) % 2 === 0 ? '#d4a76a' : '#a87a44';
            }
            case 6: { // Oak Leaves: clustered foliage puffs with deep dark twig gaps
                const hole = ((x % 5 === 0) && (y % 5 === 2)) || ((x % 5 === 3) && (y % 5 === 0));
                if (hole) return '#0b3b18';
                if ((x + y) % 4 === 0) return '#4ade80';
                return n < 0.28 ? '#156b2c' : (n < 0.7 ? '#22963e' : '#34bd52');
            }
            case 7: { // Oak Planks: bright golden honey-oak horizontal boards + nail dots
                if (y % 4 === 0) return '#7c4d20';
                const joint = (x + Math.floor(y / 4) * 7) % 12 === 0;
                if (joint) return '#7c4d20';
                if ((y % 4 === 2) && ((x + Math.floor(y / 4) * 7) % 12 === 1 || (x + Math.floor(y / 4) * 7) % 12 === 11)) return '#5c3614';
                return (y % 4 === 1) ? '#e0ad68' : (n < 0.45 ? '#c68d49' : '#d69e58');
            }
            case 8: { // Sand: creamy warm gold with diagonal wind-blown dune ripples!
                const wave = Math.sin((x * 0.65) + (y * 0.9));
                if (wave > 0.65) return '#fef3c7';
                if (wave < -0.55) return '#d6b669';
                return n < 0.3 ? '#e5c97b' : '#f5de96';
            }
            case 9: { // Water: vivid ocean turquoise with white-cyan wave crests!
                const crest = ((x + Math.floor(Math.sin(y * 0.8) * 2)) + y * 2) % 8 === 0;
                if (crest) return '#bae6fd';
                return (y % 4 === 0) ? '#0284c7' : (n < 0.5 ? '#0ea5e9' : '#38bdf8');
            }
            case 10: { // Bricks: staggered terracotta crimson clay with bright mortar & top sheen
                const row = Math.floor(y / 4);
                if (y % 4 === 0 || (x + (row % 2) * 4) % 8 === 0) return '#e2e8f0';
                if (y % 4 === 1) return '#dc5245';
                return n < 0.4 ? '#9e2e24' : '#be3d31';
            }
            case 11: // Glass: crisp pale-cyan beveled frame with sharp diagonal shine streaks
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#f0f9ff';
                if (x === 1 || y === 1 || x === 14 || y === 14) return '#93c5fd';
                if ((x + y === 6 || x + y === 7 || x + y === 21) && x > 2 && x < 13) return '#ffffff';
                return '#bae6fd';
            case 12: { // Glowstone: warm amber-bronze honeycomb crystal lantern
                const web = ((x * 2 + y) % 6 === 0) || ((x - y * 2 + 32) % 7 === 0);
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#92400e';
                if (web) return '#d97706';
                return n < 0.3 ? '#facc15' : (n < 0.72 ? '#fef08a' : '#ffffff');
            }
            case 13: { // Diamond Ore: unique faceted diamond-shaped cyan crystal lozenges!
                const d1 = Math.abs(x - 4) + Math.abs(y - 4) <= 2;
                const d2 = Math.abs(x - 11) + Math.abs(y - 6) <= 2;
                const d3 = Math.abs(x - 6) + Math.abs(y - 12) <= 2;
                const d4 = Math.abs(x - 12) + Math.abs(y - 12) <= 1;
                if (d1 || d2 || d3 || d4) {
                    if ((x === 4 && y === 3) || (x === 11 && y === 5) || (x === 6 && y === 11)) return '#ffffff';
                    return (x + y) % 2 === 0 ? '#06b6d4' : '#67e8f9';
                }
                return n < 0.35 ? '#5b6778' : '#7c899c';
            }
            case 14: { // Coal Ore: unique diagonal chunky jet-black anthracite seams!
                const seam1 = Math.abs((x - 2) - (y - 3)) <= 1 && x >= 2 && x <= 7 && y >= 2 && y <= 8;
                const seam2 = Math.abs((x - 9) - (y - 9)) <= 1 && x >= 8 && x <= 14 && y >= 8 && y <= 14;
                const lump3 = x >= 10 && x <= 13 && y >= 2 && y <= 4;
                if (seam1 || seam2 || lump3) return (x + y) % 3 === 0 ? '#334155' : '#090d16';
                return n < 0.35 ? '#647080' : '#8591a2';
            }
            case 15: { // Cobblestone: bold rounded multi-tone river cobbles with dark crevices
                const bx = (x + (Math.floor(y / 5) % 2) * 3) % 6;
                const by = y % 5;
                if (bx === 0 || by === 0 || (bx === 1 && by === 1)) return '#334155';
                const stoneIdx = (Math.floor((x + (Math.floor(y / 5) % 2) * 3) / 6) * 7 + Math.floor(y / 5) * 3) % 4;
                if (by === 1) return '#cbd5e1';
                return ['#64748b', '#94a3b8', '#788496', '#adb8c7'][stoneIdx];
            }
            case 16: { // Iron Ore: unique horizontal metallic rusty-champagne iron streaks!
                const vein1 = (y === 3 || y === 4) && x >= 2 && x <= 8;
                const vein2 = (y === 8 || y === 9) && x >= 7 && x <= 14;
                const vein3 = (y === 12 || y === 13) && x >= 2 && x <= 7;
                if (vein1 || vein2 || vein3) return (y % 2 === 0) ? '#fed7aa' : '#d97706';
                return n < 0.35 ? '#666d78' : '#89909c';
            }
            case 17: { // Obsidian: pitch volcanic glass with glowing diagonal purple/magenta crystal streaks!
                const streak = ((x + y) === 8 || (x + y) === 19 || (x === y + 4 && x > 6)) && (x % 2 === 0 || y % 2 === 0);
                if (streak) return '#c084fc';
                if (n < 0.14) return '#6b21a8';
                return n < 0.45 ? '#261042' : '#120821';
            }
            case 18: // Crafting Table Top: bold oak-framed 3x3 crafting grid with corner rivets
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#4a2810';
                if ((x === 1 || x === 14) && (y === 1 || y === 14)) return '#cbd5e1'; // metal rivets!
                if (x === 5 || x === 10 || y === 5 || y === 10) return '#3b1d0a';
                return ((Math.floor(x / 5) + Math.floor(y / 5)) % 2 === 0) ? '#e5aa5e' : '#c9883c';
            case 19: { // Snow Block: frosty white with delicate pale-blue 5-pixel snowflake stars!
                const sf1 = (Math.abs(x - 4) + Math.abs(y - 5)) <= 1;
                const sf2 = (Math.abs(x - 11) + Math.abs(y - 11)) <= 1;
                if (sf1 || sf2) return '#93c5fd';
                return n < 0.22 ? '#e0f2fe' : '#ffffff';
            }
            case 20: { // Bedrock: ultra-distinct chaotic pitch-black & stark pale-silver fractures
                const bx = Math.floor(x / 2), by = Math.floor(y / 2);
                const cell = n2(bx, by, 91);
                const crack = ((x * 3 + y * 5) % 7 === 0) || ((x + by * 3) % 9 === 0);
                if (crack || cell < 0.32) return '#090b10';
                if (cell < 0.56) return '#1f2430';
                if (cell < 0.80) return '#424a59';
                return '#a6b0bf';
            }
            case 21: { // TNT Side: Crimson dynamite sticks + crisp white band spelling "TNT"!
                const tntMask = ['111010010111', '010011010010', '010010110010', '010010010010'];
                if (y >= 5 && y <= 10) {
                    if (y === 5 || y === 10) return '#e2e8f0';
                    const lx = x - 2, ly = y - 6;
                    if (lx >= 0 && lx < 12 && ly >= 0 && ly < 4 && tntMask[ly][lx] === '1') return '#0f172a';
                    return '#ffffff';
                }
                if (x % 4 === 0) return '#7f1d1d';
                return n < 0.35 ? '#b91c1c' : (n < 0.75 ? '#dc2626' : '#ef4444');
            }
            case 22: // TNT Top: bundled red dynamite ends with burning central wick!
                if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return (x === 7 && y === 7) ? '#fef08a' : '#111827';
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#7f1d1d';
                return ((x % 4 === 0) || (y % 4 === 0)) ? '#991b1b' : '#dc2626';
            case 23: // Cactus Side: ribbed emerald cactus with bright yellow thorn spikes!
                if ((x % 4 === 2) && (y % 4 === 1)) return '#fef08a';
                if (x % 4 === 0) return '#0f5132';
                return n < 0.4 ? '#15803d' : '#22c55e';
            case 24: { // Cactus Top: concentric radial green cactus rosette crown!
                const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                if (d < 1.8) return '#bef264';
                if (x === 7 || x === 8 || y === 7 || y === 8) return '#0f5132';
                if (d > 6.2) return '#14532d';
                return Math.floor(d) % 2 === 0 ? '#22c55e' : '#16a34a';
            }
            case 25: { // Crafting Table Side: oak apron with hanging pixel-art iron saw & hammer!
                if (y < 3) return '#6b3a17';
                if (x === 0 || x === 15 || y === 15) return '#4a2810';
                // Iron saw on left (x=3..6, y=5..12)
                if (x >= 3 && x <= 6 && y >= 5 && y <= 6) return '#7c2d12'; // handle
                if (x >= 4 && x <= 5 && y >= 7 && y <= 12) return (y % 2 === 0) ? '#e2e8f0' : '#94a3b8';
                // Hammer on right (x=9..13, y=5..12)
                if (x >= 9 && x <= 13 && y >= 5 && y <= 7) return '#cbd5e1'; // hammer head
                if (x === 11 && y >= 8 && y <= 13) return '#78350f'; // hammer handle
                return y % 4 === 0 ? '#7c4d20' : '#c68d49';
            }
            case 26: { // Cube Trophy: gleaming iconic 3x3 Rubik's Cube mosaic in gold/black frame!
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#facc15'; // golden trophy border!
                if (x === 1 || y === 1 || x === 14 || y === 14 || x === 5 || x === 6 || x === 10 || x === 11 || y === 5 || y === 6 || y === 10 || y === 11) return '#0f172a';
                const gx = x < 5 ? 0 : (x < 10 ? 1 : 2);
                const gy = y < 5 ? 0 : (y < 10 ? 1 : 2);
                const palette = [
                    ['#ef4444', '#facc15', '#3b82f6'],
                    ['#22c55e', '#ffffff', '#f97316'],
                    ['#3b82f6', '#ef4444', '#22c55e']
                ];
                return palette[gy][gx];
            }
            case 27: { // Gold Ore: gleaming golden nuggets in cool deep stone!
                const g1 = x >= 2 && x <= 5 && y >= 3 && y <= 6;
                const g2 = x >= 9 && x <= 13 && y >= 5 && y <= 8;
                const g3 = x >= 4 && x <= 8 && y >= 11 && y <= 13;
                if (g1 || g2 || g3) {
                    if ((x === 3 && y === 4) || (x === 10 && y === 6) || (x === 5 && y === 12)) return '#fef9c3';
                    return (x + y) % 2 === 0 ? '#facc15' : '#ca8a04';
                }
                return n < 0.35 ? '#5f6b7a' : '#808c9d';
            }
            case 28: { // Emerald Ore: vivid octagonal emerald crystal gems!
                const e1 = Math.abs(x - 4) <= 1 && Math.abs(y - 5) <= 2;
                const e2 = Math.abs(x - 11) <= 1 && Math.abs(y - 4) <= 2;
                const e3 = Math.abs(x - 8) <= 2 && Math.abs(y - 11) <= 1;
                if (e1 || e2 || e3) {
                    if ((x === 4 && y === 4) || (x === 11 && y === 3) || (x === 7 && y === 11)) return '#bbf7d0';
                    return (x + y) % 2 === 0 ? '#10b981' : '#34d399';
                }
                return n < 0.35 ? '#586475' : '#7a8799';
            }
            case 29: { // Molten Lava: swirling incandescent yellow-orange-crimson magma!
                const sw = Math.sin(x * 0.7 + y * 0.5) + Math.cos(y * 0.8 - x * 0.4);
                if (sw > 1.0) return '#fef08a';
                if (sw > 0.2) return '#fb923c';
                if (sw > -0.6) return '#ea580c';
                return '#991b1b';
            }
            case 30: { // Birch Log Side: crisp white birch bark with authentic dark horizontal knots!
                const knot = (y === 3 && x >= 2 && x <= 6) || (y === 7 && x >= 9 && x <= 14) || (y === 11 && x >= 3 && x <= 8) || (y === 14 && x >= 10 && x <= 13);
                if (knot) return (x % 2 === 0) ? '#1e293b' : '#475569';
                if (y % 5 === 0 && n < 0.35) return '#cbd5e1';
                return n < 0.25 ? '#e2e8f0' : '#f8fafc';
            }
            case 31: { // Red Bed Top: white fluffy pillow at top + quilted crimson Minecraft blanket!
                if (x === 0 || x === 15 || y === 0 || y === 15) return '#7c2d12';
                if (y <= 5) return (y === 5) ? '#cbd5e1' : ((x + y) % 4 === 0 ? '#e2e8f0' : '#ffffff');
                if (y === 6) return '#f8fafc'; // turned-down sheet trim
                return ((x + y) % 4 === 0) ? '#b91c1c' : '#dc2626';
            }
            case 32: { // Red Bed Side: oak frame legs with draped red wool quilt!
                if (y >= 11) return (x <= 2 || x >= 13) ? '#78350f' : '#1e293b';
                if (y >= 8) return '#b47b3d';
                if (x <= 4) return '#f8fafc';
                return (y % 2 === 0) ? '#dc2626' : '#b91c1c';
            }
            case 33: { // Furnace Front: chiseled stone oven with warm glowing fire hearth!
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#475569';
                if (x >= 3 && x <= 12 && y >= 3 && y <= 5) return '#1e293b'; // upper grate slot
                if (x >= 3 && x <= 12 && y >= 9 && y <= 13) {
                    if (y >= 11 && x >= 5 && x <= 10) return (x + y) % 2 === 0 ? '#fef08a' : '#f97316'; // glowing fire!
                    if (y >= 10 && x >= 4 && x <= 11) return '#dc2626';
                    return '#0f172a';
                }
                return (y % 4 === 0) ? '#64748b' : (n < 0.4 ? '#808b99' : '#94a3b8');
            }
            case 34: { // Oak Chest Front: Minecraft-style plank SQUARES with dark iron bands & shiny golden clasp!
                if (x === 0 || y === 0 || x === 15 || y === 15 || y === 5) return '#451a03';
                if (x >= 6 && x <= 9 && y >= 4 && y <= 8) return (y === 6) ? '#fef08a' : '#eab308'; // golden lock!
                if (x % 4 === 0 || y % 4 === 0) return '#7c4214'; // little square plank seams
                if ((x % 4 === 2 && y % 4 === 2)) return '#e8b06a'; // stud highlights
                return (y % 3 === 0) ? '#92400e' : '#c2782e';
            }
            case 35: { // Minecraft-style Torch: dark charred oak base (#333333), wooden stick shaft & blazing glowing flame tip!
                if (y >= 2 && y <= 6 && x >= 5 && x <= 10) {
                    const df = Math.hypot(x - 7.5, y - 4.3);
                    if (df < 1.5) return '#ffffff';
                    if (df < 2.4) return '#fef08a';
                    if (df < 3.2) return '#fb923c';
                    return '#dc2626';
                }
                if (x >= 6 && x <= 9 && y >= 7 && y <= 15) {
                    if (y >= 13) return (x === 6 || x === 9) ? '#262626' : '#333333'; // dark charred Minecraft torch base
                    if (x === 6 || x === 9) return '#52341b';
                    return (y % 2 === 0) ? '#7c4e29' : '#6b4222';
                }
                return '#1e1b18';
            }
            case 36: { // Stone Bricks: crisp beveled castle masonry with clean mortar joints!
                const r = Math.floor(y / 4);
                const off = (r % 2) * 4;
                if (y % 4 === 0 || (x + off) % 8 === 0) return '#334155';
                if (y % 4 === 1) return '#cbd5e1';
                return n < 0.35 ? '#758294' : '#94a3b8';
            }
            case 37: { // Warp Portal: swirling neon violet & magenta interdimensional vortex!
                const dx = x - 7.5, dy = y - 7.5;
                const ang = Math.atan2(dy, dx), dist = Math.hypot(dx, dy);
                if (x === 0 || y === 0 || x === 15 || y === 15) return '#1e0b38';
                const swirl = Math.sin(dist * 1.1 - ang * 3.0);
                if (dist < 2.2) return '#f5d0fe';
                if (swirl > 0.45) return '#e879f9';
                if (swirl > -0.25) return '#a855f7';
                return '#581c87';
            }
            default: {
                // Authentic 16x16 Minecraft-style pixel textures for tiles 38..170
                const shadeHex = (hex, mult) => {
                    const num = parseInt(hex.slice(1), 16);
                    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * mult)));
                    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * mult)));
                    const b = Math.max(0, Math.min(255, Math.round((num & 255) * mult)));
                    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
                };
                // 38..53: All 16 Minecraft Wool blocks (authentic soft cross-hatched woven wool pixel grain!)
                if (idx >= 38 && idx <= 53) {
                    const woolBase = [
                        '#e9ecec', '#f07613', '#bd44b3', '#3aafd9',
                        '#f8c627', '#70b919', '#ed8dac', '#3e4447',
                        '#8e8e86', '#158991', '#792aac', '#35399d',
                        '#724728', '#546d1b', '#a12722', '#141519'
                    ][idx - 38];
                    const weave = ((x + y) % 2 === 0 ? 1.05 : 0.94) * (n < 0.28 ? 0.88 : (n > 0.76 ? 1.09 : 1.0));
                    const stitch = ((x % 4 === 1 && y % 4 === 2) || (x % 4 === 3 && y % 4 === 0)) ? 0.85 : 1.0;
                    return shadeHex(woolBase, weave * stitch);
                }
                // Helper patterns matching Minecraft's exact 16x16 wood/stone/ore/mineral art style
                const plankTex = (base) => {
                    if (y % 4 === 0) return shadeHex(base, 0.62);
                    const joint = (x + Math.floor(y / 4) * 6) % 12 === 0;
                    if (joint) return shadeHex(base, 0.62);
                    return shadeHex(base, (y % 4 === 1) ? 1.12 : (n < 0.45 ? 0.92 : 1.02));
                };
                const logSideTex = (bark, groove) => {
                    if (x % 4 === 0 || (x % 4 === 3 && n < 0.35)) return groove;
                    if (x % 4 === 2 && n > 0.5) return shadeHex(bark, 1.14);
                    return shadeHex(bark, n < 0.4 ? 0.88 : 1.02);
                };
                const logTopTex = (bark, heart) => {
                    const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                    if (d > 6.3) return bark;
                    return Math.floor(d) % 2 === 0 ? shadeHex(heart, 1.08) : shadeHex(heart, 0.85);
                };
                const leafTex = (base, dark, bright) => {
                    const hole = ((x % 5 === 1) && (y % 5 === 2)) || ((x % 5 === 4) && (y % 5 === 0));
                    if (hole) return dark;
                    if ((x + y) % 4 === 0 && n > 0.45) return bright;
                    return n < 0.32 ? shadeHex(base, 0.84) : (n < 0.72 ? base : shadeHex(base, 1.12));
                };
                const mineralBlockTex = (base, hi, lo) => {
                    if (x === 0 || y === 0 || x === 15 || y === 15) return lo;
                    if (x === 1 || y === 1) return hi;
                    if (x === 14 || y === 14) return shadeHex(base, 0.78);
                    if ((x + y === 7 || x + y === 8) && x >= 3 && x <= 7) return hi;
                    if ((x === 3 || x === 12 || y === 3 || y === 12) && x >= 3 && x <= 12 && y >= 3 && y <= 12) return shadeHex(base, 0.88);
                    return shadeHex(base, n < 0.3 ? 0.94 : (n > 0.7 ? 1.08 : 1.0));
                };
                const polishedTex = (base) => {
                    if (x === 0 || y === 0 || x === 15 || y === 15) return shadeHex(base, 0.75);
                    if (x === 1 || y === 1) return shadeHex(base, 1.14);
                    if (x === 14 || y === 14) return shadeHex(base, 0.86);
                    return shadeHex(base, n < 0.3 ? 0.95 : (n > 0.7 ? 1.05 : 1.0));
                };
                const oreTex = (rock, gem1, gem2, hi) => {
                    const g = (x >= 2 && x <= 5 && y >= 2 && y <= 5) || (x >= 9 && x <= 13 && y >= 5 && y <= 8) || (x >= 4 && x <= 8 && y >= 10 && y <= 13) || (x >= 11 && x <= 13 && y >= 11 && y <= 13);
                    if (g && (n > 0.25 || (x + y) % 2 === 0)) {
                        if ((x === 3 && y === 3) || (x === 10 && y === 6) || (x === 5 && y === 11)) return hi;
                        return (x + y) % 2 === 0 ? gem1 : gem2;
                    }
                    return shadeHex(rock, n < 0.35 ? 0.86 : (n > 0.72 ? 1.08 : 1.0));
                };
                switch (idx) {
                    // 54..79: All Minecraft Wood Families
                    case 54: return plankTex('#d5c48c'); // Birch Planks
                    case 55: return leafTex('#5b8a32', '#264415', '#88b948'); // Birch Leaves
                    case 56: return logSideTex('#3b2513', '#23150a'); // Spruce Log Side
                    case 57: return logTopTex('#3b2513', '#7a5230'); // Spruce Log Top
                    case 58: return plankTex('#725230'); // Spruce Planks
                    case 59: return leafTex('#2e5c3e', '#143020', '#4d825d'); // Spruce Leaves
                    case 60: return logSideTex('#57441f', '#383016'); // Jungle Log Side
                    case 61: return logTopTex('#57441f', '#a6754f'); // Jungle Log Top
                    case 62: return plankTex('#a87651'); // Jungle Planks
                    case 63: return leafTex('#3e961f', '#17480b', '#6ad13a'); // Jungle Leaves
                    case 64: return logSideTex('#676157', '#46413b'); // Acacia Log Side
                    case 65: return logTopTex('#676157', '#ba6337'); // Acacia Log Top
                    case 66: return plankTex('#b85d32'); // Acacia Planks
                    case 67: return leafTex('#638a28', '#2c4212', '#8db83e'); // Acacia Leaves
                    case 68: return logSideTex('#3c2916', '#211509'); // Dark Oak Log Side
                    case 69: return logTopTex('#3c2916', '#4d321a'); // Dark Oak Log Top
                    case 70: return plankTex('#472c15'); // Dark Oak Planks
                    case 71: return leafTex('#23541c', '#0e290c', '#3d7c30'); // Dark Oak Leaves
                    case 72: return logSideTex('#3d222b', '#221017'); // Cherry Log Side
                    case 73: return logTopTex('#3d222b', '#e2a3b3'); // Cherry Log Top
                    case 74: return plankTex('#e5b0bd'); // Cherry Planks
                    case 75: return leafTex('#f49cc0', '#c45b88', '#ffd4e7'); // Cherry Blossom Leaves!
                    case 76: return plankTex('#7c3430'); // Mangrove Planks
                    case 77: return (y === 4 || y === 12) ? '#556e18' : logSideTex('#7c9c24', '#5c7818'); // Bamboo Block Side
                    case 78: return logTopTex('#64821a', '#d7c260'); // Bamboo Block Top
                    case 79: return plankTex('#cdb652'); // Bamboo Planks
                    // 80..107: Natural Terrain, Stones, Deepslate & Masonry
                    case 80: return ['#6d6967', '#86827f', '#9c9794', '#585452', '#b0aba7'][Math.floor(n * 5)]; // Gravel
                    case 81: return shadeHex('#9fa5b1', n < 0.3 ? 0.92 : (n > 0.72 ? 1.06 : 1.0)); // Clay
                    case 82: return ((x * 3 + y * 5) % 7 === 0) ? '#64686d' : shadeHex('#785234', n < 0.3 ? 0.84 : 1.06); // Coarse Dirt
                    case 83: return ((x + y * 2) % 5 === 0) ? '#8f5922' : shadeHex('#5a3d1c', n < 0.35 ? 0.85 : 1.12); // Podzol Top
                    case 84: { const e = 3 + ((x * 3) % 3); return y < e ? (n < 0.5 ? '#6d471d' : '#8a5924') : shadeHex('#855532', n < 0.35 ? 0.85 : 1.05); } // Podzol Side
                    case 85: return ((x * 2 + y * 3) % 7 === 0) ? '#a292a0' : shadeHex('#736370', n < 0.35 ? 0.88 : 1.1); // Mycelium Top
                    case 86: { const e = 3 + ((x * 5) % 3); return y < e ? (n < 0.5 ? '#756473' : '#948392') : shadeHex('#855532', n < 0.35 ? 0.85 : 1.05); } // Mycelium Side
                    case 87: return shadeHex('#3c383e', n < 0.3 ? 0.86 : (n > 0.72 ? 1.12 : 1.0)); // Mud
                    case 88: { const r = Math.floor(y / 4); return (y % 4 === 0 || (x + (r % 2) * 4) % 8 === 0) ? '#594538' : shadeHex('#8d6e58', n < 0.4 ? 0.92 : 1.06); } // Mud Bricks
                    case 89: return ((x + y) % 3 === 0 && n > 0.5) ? '#7ea332' : shadeHex('#597626', n < 0.3 ? 0.84 : 1.1); // Moss Block
                    case 90: return (x + y === 6 || x + y === 19 || x === 0 || y === 0) ? '#e0f2fe' : shadeHex('#93c5fd', n < 0.4 ? 0.94 : 1.04); // Ice
                    case 91: return (x + y === 8 || x + y === 20) ? '#dbeafe' : shadeHex('#85b3f8', n < 0.35 ? 0.92 : 1.06); // Packed Ice
                    case 92: return (x + y === 7 || x + y === 21) ? '#bae6fd' : shadeHex('#5c90f5', n < 0.35 ? 0.9 : 1.08); // Blue Ice
                    case 93: return (y === 0 || y === 15 || x === 0 || x === 15) ? '#787e87' : shadeHex('#a3a8b0', n < 0.3 ? 0.96 : 1.03); // Smooth Stone
                    case 94: { // Mossy Cobblestone
                        const bx = (x + (Math.floor(y / 5) % 2) * 3) % 6, by = y % 5;
                        if ((bx === 0 || by === 0) && ((x + y) % 3 !== 0)) return '#4d7c2b';
                        if (bx === 0 || by === 0) return '#334155';
                        return n < 0.25 ? '#5b8a34' : (n < 0.65 ? '#7c8796' : '#94a3b8');
                    }
                    case 95: { // Mossy Stone Bricks
                        const r = Math.floor(y / 4), off = (r % 2) * 4;
                        if (y % 4 === 0 || (x + off) % 8 === 0) return ((x + y) % 2 === 0) ? '#4f7a2c' : '#334155';
                        if (n < 0.22) return '#628f39';
                        return shadeHex('#8d98a7', n < 0.5 ? 0.92 : 1.05);
                    }
                    case 96: { // Cracked Stone Bricks
                        const r = Math.floor(y / 4), off = (r % 2) * 4;
                        const crack = (Math.abs(x - y) === 3 && x >= 3 && x <= 11) || (x + y === 16 && x >= 6 && x <= 12);
                        if (crack || y % 4 === 0 || (x + off) % 8 === 0) return '#273140';
                        return shadeHex('#8a95a4', n < 0.4 ? 0.9 : 1.06);
                    }
                    case 97: { // Chiseled Stone Bricks (concentric square carved frame!)
                        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                        if (Math.floor(d) === 7 || Math.floor(d) === 4 || Math.floor(d) === 2) return '#334155';
                        if (Math.floor(d) === 6 || Math.floor(d) === 3) return '#cbd5e1';
                        return '#8a95a4';
                    }
                    case 98: return ['#9c6b58', '#7d5041', '#b88a78', '#684439', '#d1b2a5'][Math.floor(n * 5)]; // Granite
                    case 99: return polishedTex('#9f6d5a'); // Polished Granite
                    case 100: return ['#e5e7eb', '#d1d5db', '#9ca3af', '#6b7280', '#f3f4f6'][Math.floor(n * 5)]; // Diorite
                    case 101: return polishedTex('#d8d8dc'); // Polished Diorite
                    case 102: return ['#75797d', '#8a8e92', '#9ea2a6', '#64686c'][Math.floor(n * 4)]; // Andesite
                    case 103: return polishedTex('#8b8f94'); // Polished Andesite
                    case 104: return (y % 3 === 0) ? '#363940' : shadeHex('#4f535c', n < 0.35 ? 0.88 : 1.08); // Deepslate
                    case 105: { const bx = (x + (Math.floor(y / 5) % 2) * 3) % 6, by = y % 5; return (bx === 0 || by === 0) ? '#23262d' : shadeHex('#484c56', n < 0.4 ? 0.88 : 1.08); } // Cobbled Deepslate
                    case 106: { const r = Math.floor(y / 4); return (y % 4 === 0 || (x + (r % 2) * 4) % 8 === 0) ? '#1f2228' : shadeHex('#42464f', n < 0.4 ? 0.9 : 1.08); } // Deepslate Bricks
                    case 107: return ['#585b54', '#6d7068', '#80837a', '#494c46'][Math.floor(n * 4)]; // Tuff
                    // 108..126: Desert, Ores & Mineral Blocks
                    case 108: return y < 3 ? '#f3e5b2' : (y === 3 ? '#c7b071' : shadeHex('#dfd095', n < 0.35 ? 0.92 : 1.04)); // Sandstone Side
                    case 109: return shadeHex('#e7d8a1', n < 0.3 ? 0.93 : 1.04); // Sandstone Top
                    case 110: { // Chiseled Sandstone with Creeper face glyph!
                        if (y <= 1 || y >= 14) return '#c4ad6e';
                        const face = (y >= 5 && y <= 6 && ((x >= 5 && x <= 6) || (x >= 9 && x <= 10))) || (y >= 7 && y <= 9 && x >= 7 && x <= 8) || (y >= 8 && y <= 10 && (x === 6 || x === 9));
                        return face ? '#9a844a' : shadeHex('#e2d298', n < 0.3 ? 0.95 : 1.03);
                    }
                    case 111: return shadeHex('#be5d2b', n < 0.3 ? 0.9 : (n > 0.7 ? 1.1 : 1.0)); // Red Sand
                    case 112: return y < 3 ? '#d4703c' : (y === 3 ? '#8f3f19' : shadeHex('#b55427', n < 0.35 ? 0.92 : 1.04)); // Red Sandstone
                    case 113: return oreTex('#7c8591', '#d97742', '#4fa88f', '#fed7aa'); // Copper Ore (orange + turquoise flecks!)
                    case 114: return oreTex('#757e8a', '#dc2626', '#ef4444', '#fca5a5'); // Redstone Ore
                    case 115: return oreTex('#757e8a', '#1d4ed8', '#3b82f6', '#93c5fd'); // Lapis Lazuli Ore
                    case 116: return oreTex('#782626', '#e7e2d5', '#f5f2ea', '#ffffff'); // Nether Quartz Ore
                    case 117: return (y === 0 || y === 15) ? '#442e27' : (y % 4 === 0 ? '#8a695b' : shadeHex('#5e433a', n < 0.4 ? 0.88 : 1.08)); // Ancient Debris
                    case 118: return mineralBlockTex('#1d1f24', '#383c45', '#0a0b0d'); // Block of Coal
                    case 119: return mineralBlockTex('#d8dee6', '#ffffff', '#94a3b8'); // Block of Iron
                    case 120: return mineralBlockTex('#c86b44', '#f09c76', '#8a4224'); // Block of Copper
                    case 121: return mineralBlockTex('#52a38e', '#86d6c0', '#2e6b5c'); // Oxidized Copper
                    case 122: return mineralBlockTex('#f5c524', '#fef08a', '#b47b09'); // Block of Gold
                    case 123: return mineralBlockTex('#d92121', '#fca5a5', '#7f1d1d'); // Block of Redstone
                    case 124: return mineralBlockTex('#1e48b8', '#60a5fa', '#142970'); // Block of Lapis Lazuli
                    case 125: return mineralBlockTex('#38d8e6', '#ccfbf1', '#0e7490'); // Block of Diamond
                    case 126: return mineralBlockTex('#18c26b', '#bbf7d0', '#065f46'); // Block of Emerald
                    // 127..143: Nether, End, Ocean & Decor
                    case 127: return mineralBlockTex('#423a3f', '#6b6068', '#1e191c'); // Block of Netherite
                    case 128: return polishedTex('#ede9df'); // Block of Quartz
                    case 129: { // Block of Amethyst (faceted violet crystal shards!)
                        const shard = ((x + y) % 5 === 0) || ((x - y + 16) % 6 === 0);
                        return shard ? '#e9d5ff' : (n < 0.35 ? '#7e22ce' : '#a855f7');
                    }
                    case 130: return ['#6b2222', '#822b2b', '#521818', '#963a3a'][Math.floor(n * 4)]; // Netherrack
                    case 131: { // Soul Sand (spooky dark faces in brown sand!)
                        const soul = (x >= 3 && x <= 5 && y >= 3 && y <= 5) || (x >= 10 && x <= 12 && y >= 8 && y <= 11);
                        return soul ? '#261a14' : shadeHex('#594335', n < 0.35 ? 0.88 : 1.08);
                    }
                    case 132: { const r = Math.floor(y / 4); return (y % 4 === 0 || (x + (r % 2) * 4) % 8 === 0) ? '#1f0c11' : shadeHex('#3e1b22', n < 0.4 ? 0.88 : 1.1); } // Nether Bricks
                    case 133: { // Magma Block: glowing lava veins through charred volcanic crust!
                        const vein = ((x * 2 + y * 3) % 7 === 0) || ((x - y * 2 + 32) % 8 === 0);
                        return vein ? (n > 0.4 ? '#fef08a' : '#f97316') : (n < 0.4 ? '#2b120e' : '#571e14');
                    }
                    case 134: { // Crying Obsidian (glowing violet tears!)
                        const tear = ((x === 4 && y >= 3 && y <= 9) || (x === 11 && y >= 6 && y <= 13) || (x === 7 && y >= 2 && y <= 5));
                        if (tear) return y % 2 === 0 ? '#e879f9' : '#a855f7';
                        return n < 0.45 ? '#1c0b33' : '#10061f';
                    }
                    case 135: return plankTex('#7b314d'); // Crimson Planks
                    case 136: return plankTex('#297875'); // Warped Planks
                    case 137: return ['#dfdda1', '#e8e6b4', '#cbc888', '#f0eeca'][Math.floor(n * 4)]; // End Stone
                    case 138: { // Purpur Block (2x2 lavender tiled squares!)
                        if (x === 0 || y === 0 || x === 8 || y === 8) return '#7d507d';
                        if (x === 1 || y === 1 || x === 9 || y === 9) return '#d4a5d4';
                        return shadeHex('#aa76aa', n < 0.4 ? 0.94 : 1.05);
                    }
                    case 139: return ((x + y * 2) % 5 === 0) ? '#3c6e68' : ['#4f8c82', '#65a89d', '#7bc2b2', '#3e7871'][Math.floor(n * 4)]; // Prismarine
                    case 140: { // Sea Lantern (bright glowing cyan-white core + teal frame)
                        if (x === 0 || y === 0 || x === 15 || y === 15) return '#5c9c92';
                        if (x <= 2 || y <= 2 || x >= 13 || y >= 13) return '#99d8d0';
                        const d = Math.hypot(x - 7.5, y - 7.5);
                        return d < 3.5 ? '#ffffff' : '#d6f5f2';
                    }
                    case 141: { // Bookshelf Side (oak shelves packed with colorful Minecraft books!)
                        if (y <= 1 || y === 7 || y === 8 || y >= 14) return plankTex('#c68d49');
                        const bookColors = ['#dc2626', '#2563eb', '#16a34a', '#ca8a04', '#9333ea', '#e2e8f0', '#b45309'];
                        if (x % 3 === 0) return '#27170d';
                        return bookColors[(Math.floor(x / 3) + (y > 8 ? 3 : 0)) % bookColors.length];
                    }
                    case 142: { // Pumpkin Top (radial orange ribs + dark green stem!)
                        if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return '#4d6b24';
                        const ang = Math.atan2(y - 7.5, x - 7.5);
                        return Math.sin(ang * 8) > 0.35 ? '#c2540a' : '#ea7a1c';
                    }
                    case 143: return (x % 4 === 0) ? '#b84b0a' : shadeHex('#e07318', n < 0.35 ? 0.92 : 1.06); // Pumpkin Side
                    // 144..170: Crops, Concrete & Iconic Minecraft Utility Blocks
                    case 144: { // Carved Pumpkin Front!
                        const eye = (y >= 4 && y <= 6 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)));
                        const nose = (y >= 7 && y <= 8 && x >= 7 && x <= 8);
                        const mouth = (y >= 10 && y <= 12 && x >= 3 && x <= 12 && !((y === 10 && (x === 5 || x === 10)) || (y === 12 && (x === 7 || x === 8))));
                        if (eye || nose || mouth) return '#1a0b02';
                        return (x % 4 === 0) ? '#b84b0a' : '#e07318';
                    }
                    case 145: { // Jack o'Lantern (glowing yellow carved pumpkin!)
                        const eye = (y >= 4 && y <= 6 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)));
                        const nose = (y >= 7 && y <= 8 && x >= 7 && x <= 8);
                        const mouth = (y >= 10 && y <= 12 && x >= 3 && x <= 12 && !((y === 10 && (x === 5 || x === 10)) || (y === 12 && (x === 7 || x === 8))));
                        if (eye || nose || mouth) return (y % 2 === 0) ? '#fef08a' : '#fde047';
                        return (x % 4 === 0) ? '#b84b0a' : '#e87c1e';
                    }
                    case 146: return (x % 4 === 0) ? '#2e6b1b' : (x % 4 === 2 ? '#8bc232' : '#5e9624'); // Melon Side
                    case 147: { const d = Math.hypot(x - 7.5, y - 7.5); return d < 2 ? '#8f7e34' : ((x + y) % 3 === 0 ? '#397820' : '#7cb52c'); } // Melon Top
                    case 148: return (y === 4 || y === 5 || y === 11 || y === 12) ? '#b91c1c' : ((x % 2 === 0) ? '#d9a726' : '#b88614'); // Hay Bale Side (red twine!)
                    case 149: return ((x + y) % 2 === 0) ? '#d9a726' : '#a87a10'; // Hay Bale Top
                    case 150: { // Sponge (golden yellow with dark porous holes!)
                        const hole = ((x % 4 === 1 && y % 4 === 1) || (x % 5 === 3 && y % 5 === 3));
                        return hole ? '#8c7212' : shadeHex('#d4c236', n < 0.35 ? 0.9 : 1.08);
                    }
                    case 151: return (x >= 3 && x <= 12 && y >= 3 && y <= 12) ? (n < 0.3 ? '#4ade80' : '#6ee777') : '#86efac'; // Slime Block
                    case 152: return (x >= 3 && x <= 12 && y >= 3 && y <= 12) ? (n < 0.3 ? '#d97706' : '#f59e0b') : '#fcd34d'; // Honey Block
                    case 153: return ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) ? '#b45309' : '#f59e0b'; // Honeycomb Block
                    case 154: return (x % 3 === 0) ? '#d4d0be' : shadeHex('#ebe8d8', n < 0.4 ? 0.95 : 1.03); // Bone Block
                    case 155: return shadeHex('#9a5c44', n < 0.35 ? 0.94 : 1.04); // Terracotta
                    case 156: return shadeHex('#cfd5d6', n < 0.3 ? 0.98 : 1.02); // White Concrete
                    case 157: return shadeHex('#8e2121', n < 0.3 ? 0.96 : 1.03); // Red Concrete
                    case 158: return shadeHex('#2c2e8f', n < 0.3 ? 0.96 : 1.03); // Blue Concrete
                    case 159: return shadeHex('#f0af15', n < 0.3 ? 0.96 : 1.03); // Yellow Concrete
                    case 160: return shadeHex('#5ea818', n < 0.3 ? 0.96 : 1.03); // Lime Concrete
                    case 161: return shadeHex('#0d0e12', n < 0.3 ? 0.85 : 1.15); // Black Concrete
                    case 162: return (x === 0 || y === 0 || x === 15 || y === 15) ? '#3b1c12' : (((x === 7 || x === 8) && y >= 5 && y <= 10) ? '#22100a' : shadeHex('#6b3624', n < 0.4 ? 0.92 : 1.06)); // Note Block
                    case 163: return (y >= 6 && y <= 9 && x >= 4 && x <= 11) ? '#0f172a' : (x === 0 || y === 0 || x === 15 || y === 15 ? '#3b1c12' : '#733b28'); // Jukebox Top (disc slot!)
                    case 164: { // Enchanting Table Top (crimson carpet + cyan diamond corners on obsidian!)
                        if (x <= 1 || y <= 1 || x >= 14 || y >= 14) return '#180c29';
                        if ((x <= 3 || x >= 12) && (y <= 3 || y >= 12)) return '#22d3ee';
                        return (x + y) % 3 === 0 ? '#991b1b' : '#dc2626';
                    }
                    case 165: return y < 4 ? '#dc2626' : (y === 4 ? '#facc15' : (n < 0.2 ? '#7e22ce' : '#180c29')); // Enchanting Table Side
                    case 166: { // Beacon (glass shell + gleaming cyan Nether Star core + obsidian base!)
                        if (y >= 13) return '#180c29';
                        if (x === 0 || y === 0 || x === 15) return '#e0f2fe';
                        if (x >= 4 && x <= 11 && y >= 3 && y <= 10) return (Math.hypot(x - 7.5, y - 6.5) < 2.2) ? '#ffffff' : '#67e8f9';
                        return '#bae6fd';
                    }
                    case 167: return (y === 3 || y === 12) ? '#334155' : ((x % 4 === 0) ? '#573619' : '#8a5a2d'); // Barrel Side (iron hoops!)
                    case 168: return ((x * 3 + y * 5) % 11 === 0) ? '#22d3ee' : (((x + y) % 5 === 0) ? '#0d4f5c' : '#081b24'); // Sculk (deep dark + glowing cyan!)
                    case 169: { // Target Block (crisp red & white concentric bullseye!)
                        const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
                        if (d < 1.5 || (d >= 3.2 && d < 5.0) || d >= 6.5) return '#dc2626';
                        return '#f8fafc';
                    }
                    case 170: { // Observer Front (classic angry stone robot face!)
                        if (x === 0 || y === 0 || x === 15 || y === 15) return '#27272a';
                        const eye = (y >= 4 && y <= 6 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)));
                        const mouth = (y >= 10 && y <= 12 && x >= 5 && x <= 10);
                        if (eye) return (x === 4 || x === 11) ? '#dc2626' : '#09090b';
                        if (mouth) return '#09090b';
                        return shadeHex('#62656d', n < 0.4 ? 0.9 : 1.06);
                    }
                    case 171: { // Nether Portal: glowing swirling amethyst-magenta vortex!
                        const dx = x - 7.5, dy = y - 7.5;
                        const ang = Math.atan2(dy, dx);
                        const dist = Math.hypot(dx, dy);
                        const swirl = Math.sin(dist * 1.15 - ang * 2.0);
                        if (swirl > 0.65) return '#f5d0fe';
                        if (swirl > 0.15) return '#c026d3';
                        if (swirl > -0.35) return '#7e22ce';
                        return '#4c1d95';
                    }
                    case 172: { // End Portal Frame (Empty): carved teal temple frame on pale End Stone
                        if (x <= 1 || y <= 1 || x >= 14 || y >= 14) return (x + y) % 2 === 0 ? '#e6e4a8' : '#d2cf8f';
                        if (x >= 5 && x <= 10 && y >= 5 && y <= 10) return (x === 5 || y === 5 || x === 10 || y === 10) ? '#0f4c45' : '#0b1e24';
                        return ((x + y) % 3 === 0) ? '#2dd4bf' : '#14b8a6';
                    }
                    case 173: { // End Portal Frame (Eye of Ender inserted!): glowing emerald Eye core!
                        if (x <= 1 || y <= 1 || x >= 14 || y >= 14) return (x + y) % 2 === 0 ? '#e6e4a8' : '#d2cf8f';
                        if (x >= 5 && x <= 10 && y >= 5 && y <= 10) {
                            if (x === 7 && (y >= 6 && y <= 9)) return '#052e16'; // vertical ender pupil!
                            if (x === 6 && y === 6) return '#ffffff';
                            return (Math.hypot(x - 7.5, y - 7.5) < 2.2) ? '#4ade80' : '#10b981';
                        }
                        return ((x + y) % 3 === 0) ? '#2dd4bf' : '#0d9488';
                    }
                    case 174: { // End Portal: deep starry cosmic void portal!
                        const star = ((x * 7 + y * 13) % 19 === 0);
                        const nebula = ((x * 3 + y * 5) % 11 === 0);
                        if (star) return '#67e8f9';
                        if (nebula) return '#115e59';
                        return ((x + y) % 4 === 0) ? '#090d1f' : '#020617';
                    }
                    case 175: { // Piston Top (Oak wooden pusher plate with steel center square!)
                        if (x === 0 || y === 0 || x === 15 || y === 15) return '#6b421f';
                        if (x >= 6 && x <= 9 && y >= 6 && y <= 9) return (x === 7 && y === 7) ? '#e2e8f0' : '#64748b';
                        if (y % 4 === 0) return '#855326';
                        return n < 0.45 ? '#c68d49' : '#d8a25e';
                    }
                    case 176: { // Piston Side Housing (oak top rim + iron clamp + cobblestone body!)
                        if (y <= 3) return (y === 3) ? '#573619' : (x % 4 === 0 ? '#9c6b34' : '#d69e58');
                        if (y === 4 || y === 5 || y === 13) return (x % 3 === 0) ? '#cbd5e1' : '#64748b';
                        if ((x === 3 || x === 12) && y > 5 && y < 13) return '#475569';
                        return n < 0.35 ? '#57606f' : '#808b99';
                    }
                    case 177: { // Sticky Piston Top (Oak pusher plate coated with bright green slime!)
                        if (x === 0 || y === 0 || x === 15 || y === 15) return '#6b421f';
                        const slime = (Math.hypot(x - 7.5, y - 7.5) < 5.6) || ((x + y * 3) % 5 === 0 && x > 1 && x < 14 && y > 1 && y < 14);
                        if (slime) return (x >= 6 && x <= 8 && y >= 5 && y <= 7) ? '#bbf7d0' : (n < 0.5 ? '#4ade80' : '#22c55e');
                        return n < 0.45 ? '#c68d49' : '#d8a25e';
                    }
                    case 178: { // Extended Piston Rod Side (wood pusher head + steel mechanical shaft!)
                        if (y <= 3) return (y === 3) ? '#573619' : (n < 0.5 ? '#c68d49' : '#e0ad68');
                        if (x >= 6 && x <= 9) return (x === 7) ? '#cbd5e1' : '#64748b';
                        return '#1e293b';
                    }
                    case 179: { // Extended Sticky Piston Rod Side (slime-tipped pusher + steel shaft!)
                        if (y <= 2) return (n < 0.5 ? '#4ade80' : '#22c55e');
                        if (y === 3) return '#855326';
                        if (x >= 6 && x <= 9) return (x === 7) ? '#e2e8f0' : '#64748b';
                        return '#14261d';
                    }
                    case 180: { // Mob Spawner Cage (dark forged iron lattice bars + glowing mob fire inside!)
                        const bar = (x === 0 || x === 15 || y === 0 || y === 15 || x === 5 || x === 10 || y === 5 || y === 10);
                        if (bar) return ((x + y) % 3 === 0) ? '#475569' : '#1e293b';
                        const distC = Math.hypot(x - 7.5, y - 7.5);
                        if (distC < 2.6) return '#fde047';
                        if (distC < 4.5) return '#f97316';
                        return '#0b1220';
                    }
                    case 181: { // Wither Skeleton Skull: charred obsidian-ash skull with hollow sunken eyes & dark grin!
                        if (x === 0 || y === 0 || x === 15 || y === 15) return '#18181b';
                        const eye = (y >= 6 && y <= 8 && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)));
                        const nose = (y === 9 && (x === 7 || x === 8));
                        const teeth = (y >= 11 && y <= 13 && x >= 4 && x <= 11);
                        if (eye || nose) return '#050507';
                        if (teeth) return ((x + y) % 2 === 0) ? '#09090b' : '#42424a';
                        return n < 0.35 ? '#26262c' : (n < 0.72 ? '#34343c' : '#454550');
                    }
                    case 182: { // 🌈 GOD ORE: Ultra-rare Rainbow Prism Crystals embedded in dark cosmic obsidian-slate!
                        const gems = [
                            [4, 4, 2, '#ff2a5f', '#ffd6e0'],   // Ruby Red crystal
                            [11, 3, 2, '#ff8a00', '#ffe8cc'],  // Solar Orange crystal
                            [7, 7, 2, '#ffe600', '#ffffff'],   // Radiant Gold-Yellow center prism
                            [3, 11, 2, '#22ff66', '#d8ffe4'],  // Neon Emerald crystal
                            [12, 9, 2, '#00f0ff', '#d6fbff'],  // Hyper Cyan crystal
                            [8, 13, 2, '#3b82f6', '#dbeafe'],  // Cobalt Blue crystal
                            [13, 13, 1, '#c026d3', '#fae8ff']  // Cosmic Violet crystal
                        ];
                        for (const [gx, gy, gr, mainC, hiC] of gems) {
                            const md = Math.abs(x - gx) + Math.abs(y - gy);
                            if (md <= gr) {
                                if (x === gx && y === gy) return hiC;
                                if (md === 1 && (x + y) % 2 === 0) return '#ffffff';
                                return mainC;
                            }
                        }
                        if ((x + y) % 7 === 0 && n > 0.55) return '#e879f9'; // subtle cosmic shimmer vein
                        if ((x * 3 + y) % 9 === 0 && n > 0.65) return '#38bdf8';
                        return n < 0.38 ? '#111322' : (n < 0.75 ? '#1c1f35' : '#2a2e4d');
                    }
                    case 183: { // 🌾 WHEAT CROP: golden wheat stalks sprouting from rich farm soil!
                        if (y >= 13) return n < 0.45 ? '#6b4123' : '#875633'; // soil row at bottom
                        const stalk = (x % 3 === 1);
                        if (stalk && y >= 3) return (y === 3 && (x % 2 === 0)) ? '#fde047' : '#eab308'; // wheat heads!
                        if (!stalk && y >= 5 && n < 0.5) return '#ca8a04'; // leaf shadows
                        return n < 0.4 ? '#a16207' : (n < 0.75 ? '#854d0e' : '#713f12'); // tilled farm earth
                    }
                    case 184: { // 🛏️ Red Bed FOOT Top: quilted crimson blanket (no pillow) + oak footboard!
                        if (x === 0 || x === 15 || y === 0 || y === 15) return '#7c2d12';
                        if (y >= 13) return (x % 4 === 0) ? '#5b3413' : '#78350f'; // oak footboard with studs
                        if (y === 12) return '#f8fafc'; // sheet trim
                        return ((x + y) % 4 === 0) ? '#b91c1c' : '#dc2626'; // crimson quilt to the footboard
                    }
                    default: return '#ff00ff';
                }
            }
        }
    }

    function buildTextureAtlasCanvas() {
        const c = document.createElement('canvas');
        c.width = ATLAS_COLS * 16;
        c.height = ATLAS_ROWS * 16;
        const g = c.getContext('2d');
        for (let idx = 0; idx < ATLAS_TILES; idx++) {
            const ox = (idx % ATLAS_COLS) * 16;
            const oy = Math.floor(idx / ATLAS_COLS) * 16;
            for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
                // 🪟 Glass tile (11): leave the center fully transparent so you can see through glass (frame + shine streaks stay opaque)
                if (idx === 11 && x >= 2 && x <= 13 && y >= 2 && y <= 13 && !(x + y === 6 || x + y === 7 || x + y === 21)) continue;
                // 🔥 Minecraft-style Torch tile (35): alpha-cutout around the torch stick & flame tip
                if (idx === 35 && !((x >= 6 && x <= 9 && y >= 7 && y <= 15) || (x >= 5 && x <= 10 && y >= 2 && y <= 6 && Math.hypot(x - 7.5, y - 4.3) < 3.3))) continue;
                g.fillStyle = getAtlasPixelColor(idx, x, y);
                g.fillRect(ox + x, oy + y, 1, 1);
            }
        }
        return c;
    }

    // -------------------------------------------------------------------------
    // 3. DETERMINISTIC INFINITE NOISE, SUPER-DEEP TERRAIN & CHUNK STREAMER
    // -------------------------------------------------------------------------
    function hash2(ix, iz, seed) {
        let h = (ix * 374761393 + iz * 668265263 + seed * 1442695041) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function hash3(ix, iy, iz, seed) {
        let h = (ix * 374761393 + iy * 1274126177 + iz * 668265263 + seed * 1442695041) | 0;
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

    function smoothNoise3(x, y, z, seed) {
        const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
        const fx = x - ix, fy = y - iy, fz = z - iz;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
        const n000 = hash3(ix, iy, iz, seed),     n100 = hash3(ix + 1, iy, iz, seed);
        const n010 = hash3(ix, iy + 1, iz, seed), n110 = hash3(ix + 1, iy + 1, iz, seed);
        const n001 = hash3(ix, iy, iz + 1, seed), n101 = hash3(ix + 1, iy, iz + 1, seed);
        const n011 = hash3(ix, iy + 1, iz + 1, seed), n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
        const nx00 = n000 + (n100 - n000) * ux, nx10 = n010 + (n110 - n010) * ux;
        const nx01 = n001 + (n101 - n001) * ux, nx11 = n011 + (n111 - n011) * ux;
        const nxy0 = nx00 + (nx10 - nx00) * uy, nxy1 = nx01 + (nx11 - nx01) * uy;
        return nxy0 + (nxy1 - nxy0) * uz;
    }

    function fbm(x, z, seed) {
        return smoothNoise(x * 0.038, z * 0.038, seed) * 0.58
             + smoothNoise(x * 0.095, z * 0.095, seed + 17) * 0.30
             + smoothNoise(x * 0.21, z * 0.21, seed + 53) * 0.12;
    }

    function getBiomeAt(wx, wz, seed) {
        // Guaranteed scenic rolling green hills & trees around spawn — build your own house!
        if (Math.abs(wx) < 22 && Math.abs(wz) < 22) return 'forest';
        // Guaranteed nearby Deep Ocean Bay (organic wavy shoreline) so Krakens & ocean swimming are always discoverable!
        const bayWobble = (smoothNoise(wx * 0.06, wz * 0.06, seed + 419) - 0.5) * 10;
        if (Math.hypot(wx - OCEAN_BAY.x, wz - OCEAN_BAY.z) < (OCEAN_BAY.r + bayWobble)) return 'ocean';
        const sea = smoothNoise(wx * 0.011 + 55, wz * 0.011 - 63, seed + 419);
        if (sea < 0.27 && Math.hypot(wx, wz) > 36) return 'ocean'; // Deep Open Ocean Seas!
        const temp = smoothNoise(wx * 0.014 + 31, wz * 0.014 - 19, seed + 101);
        const moist = smoothNoise(wx * 0.014 - 11, wz * 0.014 + 47, seed + 209);
        const exotic = smoothNoise(wx * 0.017 + 73, wz * 0.017 + 59, seed + 317);
        if (exotic > 0.80 && moist > 0.56) return 'mushroom'; // Rare Mycelium Mushroom Island!
        if (temp > 0.72 && moist < 0.36) return 'badlands';   // Red Sand & Terracotta Mesa!
        if (temp > 0.62 && moist < 0.48) return 'desert';     // Golden Sand & Cacti Desert!
        if (temp > 0.58 && moist >= 0.58) return 'jungle';    // Towering Jungle & Melons!
        if (temp < 0.30) return 'snow';                       // Alpine Snow Peaks!
        if (temp < 0.42 && moist >= 0.44) return 'taiga';     // Podzol & Spruce Pine Taiga!
        if (moist > 0.66 && temp <= 0.58) return 'swamp';     // Mud, Moss & Dark Oak Swamp!
        if (exotic > 0.58 && temp >= 0.42 && temp <= 0.62) return 'cherry'; // Pink Cherry Blossom Grove!
        if (moist > 0.48) return 'forest';                    // Oak & Birch Forest!
        return 'plains';                                      // Rolling Grassy Plains!
    }

    function createInfiniteWorld(seedVal, dim = 'overworld') {
        const seed = (typeof seedVal === 'number' && !Number.isNaN(seedVal)) ? seedVal : 2026;
        const dimension = (dim === 'nether' || dim === 'end') ? dim : 'overworld';
        const chunks = new Map();
        const edits = new Map();
        const chunkEdits = new Map(); // Per-chunk index of edits so chunk streaming stays O(1) even with 40k+ edits!
        const origEditsSet = edits.set.bind(edits);
        const origEditsDel = edits.delete.bind(edits);
        const origEditsClear = edits.clear.bind(edits);
        edits.set = (k, val) => {
            origEditsSet(k, val);
            const p = String(k).split(',');
            if (p.length === 3) {
                const ex = parseInt(p[0], 10), ey = parseInt(p[1], 10), ez = parseInt(p[2], 10);
                if (ey >= 0 && ey < CH) {
                    const ck = floorDiv(ex, CS) + ',' + floorDiv(ez, CS);
                    let ce = chunkEdits.get(ck);
                    if (!ce) { ce = new Map(); chunkEdits.set(ck, ce); }
                    ce.set(k, (ey * CS + (((ez % CS) + CS) % CS)) * CS + (((ex % CS) + CS) % CS));
                }
            }
            return edits;
        };
        edits.delete = (k) => {
            const ok = origEditsDel(k);
            if (ok) {
                const p = String(k).split(',');
                if (p.length === 3) {
                    const ck = floorDiv(parseInt(p[0], 10), CS) + ',' + floorDiv(parseInt(p[2], 10), CS);
                    const ce = chunkEdits.get(ck);
                    if (ce) ce.delete(k);
                }
            }
            return ok;
        };
        edits.clear = () => { origEditsClear(); chunkEdits.clear(); };
        const fluidLevels = new Map(); // eKey -> 0 (source) or 1..7 (flowing)
        const fluidQueue = new Set();  // active fluid cells "x,y,z"

        // 🌈 SUPER-DUPER RARE GOD ORE: Strictly ONLY 10 blocks in the ENTIRE Overworld!
        let godOreEnabled = false;
        const craters = []; // Lightweight spherical/ellipsoidal nuke craters (prevents world.edits bloat!)
        const godOreSpots = [];
        if (dimension === 'overworld') {
            const usedSpots = new Set();
            for (let i = 0; i < MAX_GOD_ORE_PER_WORLD; i++) {
                const ang = ((i / MAX_GOD_ORE_PER_WORLD) * Math.PI * 2) + (hash2(i * 17, 31, seed + 888) - 0.5) * 0.45;
                // 3 rare surface/hill outcrops (20..52 blocks away) + 7 deep underground crystals (24..88 blocks away)
                const isSurface = i < 3;
                const rad = isSurface
                    ? (20 + Math.floor(hash2(i * 23, 7, seed + 889) * 32))
                    : (24 + Math.floor(hash2(i * 29, 13, seed + 890) * 64));
                let gx = Math.round(Math.cos(ang) * rad);
                let gz = Math.round(Math.sin(ang) * rad);
                while (usedSpots.has(`${gx},${gz}`) || (Math.abs(gx) < 8 && Math.abs(gz) < 8)) { gx += 3; gz += 2; }
                usedSpots.add(`${gx},${gz}`);
                const hN = fbm(gx, gz, seed);
                const estSurf = Math.max(WATER_Y + 1, Math.min(CH - 10, Math.round(WATER_Y + 1 + hN * 14)));
                const gy = isSurface
                    ? estSurf
                    : (14 + Math.floor(hash3(gx, i * 11, gz, seed + 891) * 38));
                godOreSpots.push({ x: gx, y: Math.max(4, Math.min(CH - 4, gy)), z: gz, mined: false });
            }
        }

        // 🌈📦 ONE buried Rainbow Sword chest per Overworld (seeded random underground spot, only one ever!)
        const rainbowChestSpot = (dimension === 'overworld') ? (() => {
            const ang = hash2(91, 47, seed + 4242) * Math.PI * 2;
            const rad = 30 + Math.floor(hash2(57, 19, seed + 4243) * 46); // 30..75 blocks away!
            const cx = Math.round(Math.cos(ang) * rad);
            const cz = Math.round(Math.sin(ang) * rad);
            const cy = 12 + Math.floor(hash3(cx, 7, cz, seed + 4244) * 17); // y 12..28 deep underground!
            return { x: cx, y: cy, z: cz, opened: false };
        })() : null;

        // 🏘️ VILLAGES: 2 seeded surface villages per Overworld (flattened ground, houses, paths & lanterns!)
        const villages = (dimension === 'overworld') ? [0, 1].map((vi) => {
            let ang = (vi * 2.4) + 0.8 + hash2(vi * 31, 7, seed + 777) * 1.2;
            const rad = 52 + vi * 38 + Math.floor(hash2(vi * 17, 41, seed + 778) * 22); // 52..130 blocks away!
            let vx = Math.round(Math.cos(ang) * rad);
            let vz = Math.round(Math.sin(ang) * rad);
            // Keep villages strictly out of the Deep Ocean Bay so they sit on dry scenic land!
            if (Math.hypot(vx - OCEAN_BAY.x, vz - OCEAN_BAY.z) < OCEAN_BAY.r + 18) {
                ang += Math.PI * 0.72;
                vx = Math.round(Math.cos(ang) * rad);
                vz = Math.round(Math.sin(ang) * rad);
            }
            const hN = fbm(vx, vz, seed);
            const vy = Math.max(WATER_Y + 2, Math.min(CH - 14, Math.round(WATER_Y + 1 + hN * 14)));
            return { id: vi, x: vx, y: vy, z: vz };
        }) : [];

        // 🌊 OCEAN ZONES: guaranteed Deep Ocean Bay + open sea regions where powerful Krakens hunt!
        const oceanZones = (dimension === 'overworld') ? [
            { id: 0, x: OCEAN_BAY.x, z: OCEAN_BAY.z, r: OCEAN_BAY.r }
        ] : [];

        // 🏰👻 HAUNTED CASTLES: gothic dark-brick fortresses with 4 corner towers, eerie Jack o'Lanterns, slime drips & throne room in Haunted Mode!
        let hauntedCastlesEnabled = false;
        const hauntedCastles = [];

        // 👣🤖 WILD MECH FOOTPRINT TRAIL: giant deep footprints marching from near player all the way to the distant Wild 2nd Mech!
        let wildMechTrail = [];

        function stampWildTrailInChunk(ch, fp) {
            if (!ch || !fp || dimension !== 'overworld') return 0;
            const baseX = ch.cx * CS, baseZ = ch.cz * CS;
            const hw = 3.2, hl = 4.8, depth = 3;
            const maxR = 7;
            if (baseX + CS - 1 < fp.x - maxR || baseX > fp.x + maxR || baseZ + CS - 1 < fp.z - maxR || baseZ > fp.z + maxR) return 0;
            const cosY = Math.cos(fp.yaw), sinY = Math.sin(fp.yaw);
            const fcx = Math.floor(fp.x), fcz = Math.floor(fp.z);
            const vox = ch.vox;
            let carved = 0;
            const xS = Math.max(baseX, fcx - maxR), xE = Math.min(baseX + CS - 1, fcx + maxR);
            const zS = Math.max(baseZ, fcz - maxR), zE = Math.min(baseZ + CS - 1, fcz + maxR);
            for (let wz = zS; wz <= zE; wz++) {
                const clz = wz - baseZ;
                for (let wx = xS; wx <= xE; wx++) {
                    const clx = wx - baseX;
                    const rx = (wx + 0.5) - fp.x, rz = (wz + 0.5) - fp.z;
                    const lx = rx * cosY - rz * sinY;
                    const lz = rx * sinY + rz * cosY;
                    if (Math.abs(lx) > hw || Math.abs(lz) > hl) continue;
                    // Find natural surface column height (skip air/water/trees to stamp cleanly into terrain!)
                    let topY = -1;
                    let hasWaterTop = false;
                    for (let y = CH - 3; y >= 0; y--) {
                        const bid = vox[(y * CS + clz) * CS + clx];
                        if (bid === 0) continue;
                        if (bid === 8) { hasWaterTop = true; continue; }
                        if (bid === 4 || bid === 5 || bid === 26 || bid === 50 || bid === 51 || bid === 53 || bid === 54 || bid === 56 || bid === 60 || bid === 62 || bid === 63 || bid === 65) {
                            // Clear overhanging tree foliage/trunk right above the giant footprint so trail is never hidden!
                            vox[(y * CS + clz) * CS + clx] = 0;
                            continue;
                        }
                        topY = y;
                        break;
                    }
                    if (topY < 0) continue;
                    const isBorder = Math.abs(lx) > hw * 0.72 || Math.abs(lz) > hl * 0.76;
                    const isToeArrow = lz > hl * 0.45 && Math.abs(lx) < 1.15;
                    if (hasWaterTop) {
                        // Across lakes/oceans, leave crushed Cobbled Deepslate + glowing purple Amethyst stepping outline at water surface so trail stays followable!
                        const rimY = Math.min(CH - 2, WATER_Y);
                        if (isBorder) {
                            vox[(rimY * CS + clz) * CS + clx] = (Math.abs(lz) > hl * 0.76 && Math.abs(lx) < 1.3) ? 115 : 92;
                            carved++;
                        }
                        continue;
                    }
                    if (topY <= 3) {
                        // Across a deep nuke crater down to Bedrock, imprint a visible crushed stone + glowing purple Amethyst boot outline right above Bedrock!
                        const markY = Math.min(CH - 2, topY + 1);
                        if (isBorder || isToeArrow) {
                            vox[(markY * CS + clz) * CS + clx] = isToeArrow ? 115 : 92;
                            carved++;
                        }
                        continue;
                    }
                    const colDepth = isBorder ? Math.max(1, depth - 1) : depth;
                    for (let d = 0; d < colDepth; d++) {
                        const by = topY - d;
                        if (by <= 2) break;
                        const idx = (by * CS + clz) * CS + clx;
                        const id = vox[idx];
                        if (id === 0 || id === 8 || id === 21 || id === 153 || id === 154 || id === 155 || id === 156 || id === 163) continue;
                        vox[idx] = 0;
                        carved++;
                    }
                    const floorY = Math.max(2, topY - colDepth);
                    const fIdx = (floorY * CS + clz) * CS + clx;
                    const fId = vox[fIdx];
                    if (fId !== 0 && fId !== 8 && fId !== 21 && fId !== 25 && fId !== 153 && fId !== 154 && fId !== 155 && fId !== 156 && fId !== 163) {
                        // Crushed dark Cobbled Deepslate boot floor + bright purple Amethyst toe-arrow marker pointing toward the Wild Mech!
                        vox[fIdx] = isToeArrow ? 115 : 92;
                    }
                }
            }
            if (carved > 0) ch.dirty = true;
            return carved;
        }

        function setWildMechTrail(points) {
            wildMechTrail = Array.isArray(points) ? points.slice() : [];
            if (dimension !== 'overworld') return 0;
            let totalCarved = 0;
            const dirtyCks = new Set();
            for (const fp of wildMechTrail) {
                const minCx = floorDiv(Math.floor(fp.x) - 7, CS), maxCx = floorDiv(Math.floor(fp.x) + 7, CS);
                const minCz = floorDiv(Math.floor(fp.z) - 7, CS), maxCz = floorDiv(Math.floor(fp.z) + 7, CS);
                for (let ccx = minCx; ccx <= maxCx; ccx++) {
                    for (let ccz = minCz; ccz <= maxCz; ccz++) {
                        const ch = chunks.get(cKey(ccx, ccz));
                        if (ch) {
                            const c = stampWildTrailInChunk(ch, fp);
                            if (c > 0) {
                                totalCarved += c;
                                fp.stamped = true;
                                dirtyCks.add(cKey(ccx, ccz));
                            }
                        }
                    }
                }
            }
            for (const ck of dirtyCks) {
                const [ccx, ccz] = ck.split(',').map(Number);
                for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const nb = chunks.get(cKey(ccx + ox, ccz + oz));
                    if (nb) nb.dirty = true;
                }
            }
            return totalCarved;
        }

        function buildHauntedCastleInChunk(ch, castle) {
            if (!ch || !castle || dimension !== 'overworld') return false;
            const baseX = ch.cx * CS, baseZ = ch.cz * CS;
            const R = castle.radius || 30; // 61x61 colossal gothic haunted castle!
            if (baseX + CS <= castle.x - (R + 1) || baseX > castle.x + (R + 1) || baseZ + CS <= castle.z - (R + 1) || baseZ > castle.z + (R + 18)) return false;
            const cy = castle.y;
            const topY = castle.topY || (CH - 2); // 🏰 spire reaches the very top of the world!
            const spireH = Math.max(60, topY - cy); // Pierces straight into the clouds (CLOUD_Y = 160)!
            const towerH = Math.max(48, Math.min(spireH - 4, (CLOUD_Y + 2) - cy));
            const baseFloorDy = -14; // Deep 14-block hollow Haunted Basement crypt!
            const vox = ch.vox;
            const setW = (wx, wy, wz, id) => {
                const lx = wx - baseX, lz = wz - baseZ;
                if (lx < 0 || lx >= CS || lz < 0 || lz >= CS || wy < 1 || wy >= CH - 1) return;
                const cur = vox[(wy * CS + lz) * CS + lx];
                if (cur === 21 || cur === 163 || cur === 153 || cur === 154 || cur === 155 || cur === 156) return;
                vox[(wy * CS + lz) * CS + lx] = id;
            };
            const pickStone = (wx, wy, wz) => {
                const h = hash3(wx, wy, wz, seed + 6661);
                if (h < 0.44) return 93;       // Deepslate Bricks
                if (h < 0.66) return 83;       // Cracked Stone Bricks
                if (h < 0.80) return 82;       // Mossy Stone Bricks
                if (h < 0.90) return 118;      // Dark Crimson Nether Bricks (gothic horror trim!)
                return 92;                     // Cobbled Deepslate
            };
            for (let rx = -R; rx <= R; rx++) {
                const wx = castle.x + rx;
                if (wx < baseX || wx >= baseX + CS) continue;
                for (let rz = -R; rz <= R; rz++) {
                    const wz = castle.z + rz;
                    if (wz < baseZ || wz >= baseZ + CS) continue;
                    const ax = Math.abs(rx), az = Math.abs(rz);

                    // 0) Deep Haunted Basement Crypt (ax <= 12, rz = -12..10, dy = -14..-1)
                    const inBasement = ax <= 12 && rz >= -12 && rz <= 10;
                    if (inBasement) {
                        const bWall = ax === 12 || rz === -12 || rz === 10;
                        // Solid bedrock-safe deep crypt floor & outer foundation skirt
                        setW(wx, cy + baseFloorDy - 1, wz, 92);
                        const bfHash = hash2(wx, wz, seed + 6699);
                        const isRitual = Math.hypot(rx, rz) <= 4.6;
                        const isRitualRing = Math.hypot(rx, rz) >= 3.6 && Math.hypot(rx, rz) <= 4.6;
                        setW(wx, cy + baseFloorDy, wz, isRitualRing ? 120 : (isRitual ? 118 : (bfHash < 0.22 ? 150 : (bfHash < 0.36 ? 117 : 92))));
                        for (let dy = baseFloorDy + 1; dy <= -1; dy++) {
                            if (bWall) {
                                const isSconce = dy === baseFloorDy + 4 && (ax === 0 || ax === 6 || rz === 0 || rz === -6 || rz === 6);
                                setW(wx, cy + dy, wz, isSconce ? 130 : (dy === -1 ? 16 : pickStone(wx, cy + dy, wz)));
                            } else {
                                setW(wx, cy + dy, wz, 0); // Tall vaulted 12-block-high hollow basement!
                            }
                        }
                        if (!bWall) {
                            // Thick reinforced basement ceiling under ground floor
                            setW(wx, cy - 1, wz, 93);
                            // Vaulted Obsidian & Bone support pillars
                            if (ax === 5 && (rz === -6 || rz === 5)) {
                                for (let dy = baseFloorDy + 1; dy <= -2; dy++) setW(wx, cy + dy, wz, (dy & 1) === 0 ? 16 : 137);
                                setW(wx, cy + baseFloorDy + 5, wz, 130);
                            }
                            // Creepy hanging slime & deepslate ceiling stalactites
                            if (bfHash > 0.90 && ax > 2 && !(rx >= 6 && rx <= 9)) {
                                setW(wx, cy - 2, wz, bfHash > 0.95 ? 134 : 92);
                                if (bfHash > 0.96) setW(wx, cy - 3, wz, 134);
                            }
                            // Central glowing ritual altar & floating lantern
                            if (rx === 0 && rz === 0) {
                                setW(wx, cy + baseFloorDy + 1, wz, 16);
                                setW(wx, cy + baseFloorDy + 2, wz, 120);
                                setW(wx, cy + baseFloorDy + 3, wz, 126);
                            } else if (ax === 2 && rz === 0) {
                                setW(wx, cy + baseFloorDy + 1, wz, 137);
                                setW(wx, cy + baseFloorDy + 2, wz, 130);
                            }
                            // North & West crypt dungeon treasure chests & haunted spawners
                            if (rz === -10 && (rx === -3 || rx === 3 || rx === 0)) setW(wx, cy + baseFloorDy + 1, wz, rx === 0 ? 161 : 29);
                            if (rx === -10 && (rz === -3 || rz === 3)) setW(wx, cy + baseFloorDy + 1, wz, rz === 0 ? 161 : 29);
                            if (rx === -10 && rz === 0) setW(wx, cy + baseFloorDy + 1, wz, 161);
                        }
                    } else {
                        // Solid stone foundation skirt outside basement so the castle never floats on slopes!
                        for (let dy = -6; dy <= -1; dy++) setW(wx, cy + dy, wz, dy === -1 ? 92 : 91);
                    }

                    // Clear air above footprint (up through keep/tower height, and full spireH near center/towers)
                    const clearTop = (ax <= 11 && az <= 11) || (ax >= R - 5 && az >= R - 5) ? spireH + 2 : 38;
                    for (let wy = cy + 1; wy <= cy + clearTop; wy++) setW(wx, wy, wz, 0);

                    // Courtyard & Ground Floor (cy): preserve (0,0) = 43 purple carpet!
                    const isCarpet = ax <= 1 && rz >= -6 && rz <= R;
                    const fh = hash2(wx, wz, seed + 6671);
                    setW(wx, cy, wz, isCarpet ? 43 : (fh < 0.16 ? 117 : (fh < 0.28 ? 150 : 92)));

                    // 1) Four Colossal Corner Towers (6x6 each, reaching RIGHT INTO THE CLOUDS!)
                    const inTurret = ax >= R - 5 && az >= R - 5;
                    if (inTurret) {
                        const tEdge = ax === R - 5 || ax === R || az === R - 5 || az === R;
                        const tInner = ax >= R - 3 && ax <= R - 2 && az >= R - 3 && az <= R - 2;
                        for (let dy = 1; dy <= towerH - 6; dy++) {
                            if (tEdge) {
                                const isWin = (dy % 10 === 5 || dy % 10 === 6 || dy % 10 === 7) && (ax === R - 3 || ax === R - 2 || az === R - 3 || az === R - 2);
                                const isBand = (dy % 12 === 0);
                                setW(wx, cy + dy, wz, isWin ? (dy % 20 === 5 ? 130 : 10) : (isBand ? 120 : pickStone(wx, cy + dy, wz)));
                            } else if (dy % 12 === 0) {
                                setW(wx, cy + dy, wz, 61); // Multi-story Dark Oak tower floors
                            }
                        }
                        if (tEdge && ((rx + rz) & 1) === 0) setW(wx, cy + towerH - 5, wz, 16);
                        if (tInner) {
                            for (let dy = towerH - 5; dy <= towerH - 2; dy++) setW(wx, cy + dy, wz, 16);
                            if (ax === R - 3 && az === R - 3) {
                                setW(wx, cy + towerH - 1, wz, 120);
                                setW(wx, cy + towerH, wz, 16);
                                setW(wx, cy + towerH + 1, wz, 130); // Cloud-piercing glowing corner beacon!
                            }
                        }
                        // 🌀 Spiral staircase around the turret wall: 12 steps (1 rise each) climb one tower floor,
                        // all the way up; ground door through the inner wall (ax=R-5, az=R-3).
                        if (ax === R - 5 && az === R - 3) { for (let dy = 1; dy <= 3; dy++) setW(wx, cy + dy, wz, 0); }
                        const tiu = ax - (R - 4), tiv = az - (R - 4);
                        if (tiu >= 0 && tiu <= 3 && tiv >= 0 && tiv <= 3) {
                            const PERIM = [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [3, 2], [3, 1], [3, 0], [2, 0], [1, 0]];
                            let pIdx = -1;
                            for (let pi = 0; pi < 12; pi++) if (PERIM[pi][0] === tiu && PERIM[pi][1] === tiv) pIdx = pi;
                            if (pIdx >= 0) {
                                for (let lvl = 0; (lvl + 1) * 12 <= towerH - 6; lvl++) {
                                    const sdy = lvl * 12 + 1 + pIdx;
                                    setW(wx, cy + sdy, wz, 93);
                                    setW(wx, cy + sdy + 1, wz, 0);
                                    setW(wx, cy + sdy + 2, wz, 0);
                                }
                            }
                        }
                        continue;
                    }

                    // 2) Outer Grand Curtain Fortress Walls (height 16 + battlements + twin gatehouse towers!)
                    const inGatehouse = (ax >= 5 && ax <= 7) && (rz >= R - 3 && rz <= R);
                    if (inGatehouse) {
                        const gEdge = ax === 5 || ax === 7 || rz === R - 3 || rz === R;
                        for (let dy = 1; dy <= 26; dy++) {
                            if (gEdge) setW(wx, cy + dy, wz, (dy % 8 === 4 && (ax === 6 || rz === R - 1)) ? 130 : (dy > 20 ? 16 : pickStone(wx, cy + dy, wz)));
                        }
                        if (ax === 6 && rz === R - 1) {
                            setW(wx, cy + 27, wz, 120);
                            setW(wx, cy + 28, wz, 130);
                        }
                        continue;
                    }
                    if (ax === R || az === R) {
                        const isFrontGate = rz === R && ax <= 4;
                        for (let dy = 1; dy <= 16; dy++) {
                            if (isFrontGate) {
                                const archH = 11 - Math.floor((ax * ax) / 4);
                                if (dy <= archH) {
                                    setW(wx, cy + dy, wz, 0); // Massive 9-wide, 11-tall arched gothic horror gate!
                                } else if (dy === archH + 1 && ax === 4) {
                                    setW(wx, cy + dy, wz, 134); // Dripping green slime!
                                } else if (dy === archH + 1) {
                                    setW(wx, cy + dy, wz, ax === 0 ? 130 : 120);
                                } else {
                                    setW(wx, cy + dy, wz, 16);
                                }
                            } else {
                                const isSlit = (dy === 6 || dy === 7 || dy === 12 || dy === 13) && (ax % 4 === 0 || az % 4 === 0);
                                setW(wx, cy + dy, wz, isSlit ? 10 : pickStone(wx, cy + dy, wz));
                            }
                        }
                        if (((rx + rz) & 1) === 0) setW(wx, cy + 17, wz, 93);
                        continue;
                    }

                    // 3) Colossal Central 3-Story Gothic Haunted Cathedral Keep (27x23 WIDE middle tower, ax <= 13, rz = -12..10, height 34 + exterior buttresses + cloud-piercing spire!)
                    if ((ax === 14 && rz >= -12 && rz <= 10 && rz % 4 === 0) || (ax <= 13 && (rz === -13 || rz === 11) && ax % 4 === 0 && !(rz === 11 && ax <= 2))) {
                        // 🧱 Heavy gothic exterior buttress pilasters reinforcing the massive keep tower!
                        for (let dy = 1; dy <= 31; dy++) setW(wx, cy + dy, wz, (dy === 12 || dy === 24) ? 118 : 92);
                    }
                    if (ax <= 13 && rz >= -12 && rz <= 10) {
                        const kWall = ax === 13 || rz === -12 || rz === 10;
                        const isKeepDoor = rz === 10 && ax <= 2;
                        if (kWall) {
                            for (let dy = 1; dy <= 34; dy++) {
                                if (isKeepDoor && dy <= 7) {
                                    setW(wx, cy + dy, wz, 0);
                                } else if (isKeepDoor && dy === 8) {
                                    setW(wx, cy + dy, wz, ax === 0 ? 120 : 16);
                                } else if ((dy % 11 === 5 || dy % 11 === 6 || dy % 11 === 7 || dy % 11 === 8) && (ax % 4 === 0 || rz % 4 === 0)) {
                                    setW(wx, cy + dy, wz, (dy === 27 && ax === 0) ? 130 : 10); // Giant gothic stained glass windows!
                                } else if (dy === 12 || dy === 24 || dy === 34) {
                                    setW(wx, cy + dy, wz, 118); // Crimson horror trim belts!
                                } else {
                                    setW(wx, cy + dy, wz, pickStone(wx, cy + dy, wz));
                                }
                            }
                            if (((rx + rz) & 1) === 0) setW(wx, cy + 35, wz, 16);
                        } else {
                            // 2nd Floor (cy + 12), 3rd Floor Attic (cy + 24), and Roof (cy + 34)
                            setW(wx, cy + 12, wz, (ax <= 2 && rz >= -5 && rz <= 5) ? 43 : 61);
                            setW(wx, cy + 24, wz, 61);
                            setW(wx, cy + 34, wz, 93);
                            // Grand double-height opening in center of 2nd floor so the Boss Throne Hall feels monumental!
                            if (ax <= 3 && rz >= -2 && rz <= 2) setW(wx, cy + 12, wz, 0);

                            // Soaring Central Cathedral Bell-Tower & Cloud-Piercing Spire (dy = 35..spireH) — WAAAAY thicker:
                            // bell chamber 15x14 (ax<=7, rz-8..5), spire tier 9x9, solid needle tip 5x5, same beacon on top!
                            const bellTop = Math.max(48, spireH - 14);
                            if (ax <= 7 && rz >= -8 && rz <= 5) {
                                const bEdge = ax === 7 || rz === -8 || rz === 5;
                                for (let dy = 35; dy <= bellTop; dy++) {
                                    if (bEdge) {
                                        const isBellWin = (dy >= bellTop - 9 && dy <= bellTop - 3) && (ax <= 3 || (rz >= -3 && rz <= 1));
                                        setW(wx, cy + dy, wz, isBellWin ? (dy === bellTop - 6 ? 130 : 0) : ((dy & 3) === 0 ? 120 : 16));
                                    }
                                }
                                if (bEdge && ((rx + rz) & 1) === 0) setW(wx, cy + bellTop + 1, wz, 16);
                                if (ax <= 4 && rz >= -5 && rz <= 3) {
                                    for (let dy = bellTop + 1; dy <= spireH - 6; dy++) {
                                        if (ax === 4 || rz === -5 || rz === 3) setW(wx, cy + dy, wz, dy === spireH - 8 ? 120 : 16);
                                    }
                                }
                                if (ax <= 2 && rz >= -3 && rz <= 1) {
                                    for (let dy = spireH - 5; dy <= spireH - 2; dy++) setW(wx, cy + dy, wz, 16);
                                }
                                if (rx === 0 && rz === -1) {
                                    setW(wx, cy + spireH - 2, wz, 120);
                                    setW(wx, cy + spireH - 1, wz, 16);
                                    setW(wx, cy + spireH, wz, 126); // Cloud-piercing eerie pale Sea Lantern beacon!
                                }
                            }

                            // Interior Ground-Floor Grand Throne Hall (preserve exact test coords!)
                            if (ax <= 2 && rz >= -4 && rz <= -2) {
                                // 🩸 BLOODY THRONE: deepslate dais, blood-red seat & dais edge, towering obsidian backrest,
                                // white-wool SKULLS with black eye blocks crowning the backrest and both armrests!
                                setW(wx, cy + 1, wz, 93); // dais platform
                                if (rz === -2) setW(wx, cy + 1, wz, 118); // blood-stained dais front edge
                                if (rx === 0 && rz === -3) {
                                    setW(wx, cy + 1, wz, 16); // obsidian base (exact test coord preserved)
                                    setW(wx, cy + 2, wz, 118); setW(wx, cy + 3, wz, 118); // bloody crimson seat — the Horror Boss SITS here
                                } else if (ax === 1 && rz === -3) {
                                    setW(wx, cy + 1, wz, 16); setW(wx, cy + 2, wz, 118); setW(wx, cy + 3, wz, 16); // armrests
                                    setW(wx, cy + 4, wz, 33); // skull head atop the armrest
                                } else if (ax === 1 && rz === -2) {
                                    setW(wx, cy + 4, wz, 48); // skull eye block on its front face
                                }
                                if (rz === -4) {
                                    for (let dy = 2; dy <= 7; dy++) setW(wx, cy + dy, wz, dy === 5 ? 118 : 16); // backrest + blood band
                                    setW(wx, cy + 8, wz, 33); // skull crowning the backrest
                                }
                                if (rz === -3) setW(wx, cy + 8, wz, 48); // backrest skull eye blocks (front row)
                            } else if (rx === 0 && rz === 0) {
                                setW(wx, cy + 1, wz, 147); // Spooky Enchanting Altar!
                                setW(wx, cy + 20, wz, 126); // Giant hanging chandelier!
                                setW(wx, cy + 21, wz, 16);
                                setW(wx, cy + 22, wz, 16);
                                setW(wx, cy + 23, wz, 16);
                            } else if (rx === 0 && rz === -1) {
                                setW(wx, cy + 1, wz, 161); // Haunted Mob Spawner!
                            } else if (ax === 9 && (rz === -7 || rz === -6 || rz === -2 || rz === 2 || rz === 5)) {
                                for (let dy = 1; dy <= 4; dy++) setW(wx, cy + dy, wz, 127); // Towering Haunted Library Bookshelves!
                            } else if (ax === 3 && rz === -8) {
                                setW(wx, cy + 1, wz, 29); // Grand Throne Hall Treasure Chests!
                            } else if (ax === 6 && (rz === -7 || rz === 5)) {
                                for (let dy = 1; dy <= 11; dy++) setW(wx, cy + dy, wz, (dy % 3 === 0) ? 130 : 137); // Towering Bone Pillars!
                            }
                            // 2nd floor & 3rd floor spooky furnishings
                            if (ax === 5 && rz === -7) { setW(wx, cy + 13, wz, 29); setW(wx, cy + 25, wz, 29); }
                            if (rx === 0 && rz === -7) { setW(wx, cy + 13, wz, 161); setW(wx, cy + 25, wz, 147); }
                        }
                    }

                    // 4) Open Walkable Stairwell DOWN to Basement (rx = 7..8, rz = 4..-8 -> dy = -1..-13)
                    if ((rx === 7 || rx === 8) && rz <= 4 && rz >= -8) {
                        const stepIdx = 4 - rz; // 0..12
                        const stepDy = -(stepIdx + 1); // -1..-13
                        for (let dy = Math.max(baseFloorDy + 1, stepDy + 1); dy <= 5; dy++) setW(wx, cy + dy, wz, 0);
                        setW(wx, cy + stepDy, wz, 93);
                        for (let dy = baseFloorDy + 1; dy < stepDy; dy++) setW(wx, cy + dy, wz, 92);
                    }
                    // 5) Open Walkable Stairwell UP to 2nd Floor (rx = -8..-7, rz = 5..-6 -> dy = 1..12)
                    if ((rx === -8 || rx === -7) && rz <= 5 && rz >= -6) {
                        const stepDy = 5 - rz + 1; // 1..12
                        for (let dy = stepDy + 1; dy <= Math.min(18, stepDy + 5); dy++) setW(wx, cy + dy, wz, 0);
                        setW(wx, cy + stepDy, wz, 93);
                    }
                    // 6) 🪜 Stairwell 2nd -> 3rd Floor (rx = 7..8, rz = 5..-6 -> dy = 13..24, solid stair mass on the 2nd slab)
                    if ((rx === 7 || rx === 8) && rz <= 5 && rz >= -6) {
                        const stepDy6 = 18 - rz; // rz5->13 ... rz-6->24 (top step replaces the 3rd slab)
                        for (let dy = 13; dy < stepDy6; dy++) setW(wx, cy + dy, wz, 93);
                        setW(wx, cy + stepDy6, wz, 93);
                        for (let dy = stepDy6 + 1; dy <= stepDy6 + 5; dy++) setW(wx, cy + dy, wz, 0); // headroom + emerge hole in 3rd slab
                    }
                    // 7) 🪜 Stairwell 3rd -> Roof & Bell Tower (rx = 2..3, rz = 2..-7 -> dy = 25..34; headroom carves the bell door)
                    if ((rx === 2 || rx === 3) && rz <= 2 && rz >= -7) {
                        const stepDy7 = 27 - rz; // rz2->25 ... rz-7->34 (top step replaces the roof slab)
                        for (let dy = 25; dy < stepDy7; dy++) setW(wx, cy + dy, wz, 93);
                        setW(wx, cy + stepDy7, wz, 93);
                        for (let dy = stepDy7 + 1; dy <= stepDy7 + 5; dy++) setW(wx, cy + dy, wz, 0);
                    }

                    // Courtyard eerie torch & bone pillars
                    if (ax === 12 && (rz === 12 || rz === 0 || rz === -12)) {
                        for (let dy = 1; dy <= 5; dy++) setW(wx, cy + dy, wz, dy === 5 ? 130 : 16);
                    }
                }
            }
            // 💀 TWO giant skeleton skulls flanking the castle entrance — one LEFT, one RIGHT of the gate
            // (hollow white-wool craniums, black eye sockets, toothy jaws; the gate path runs between them!)
            {
                const placeGateSkull = (sxC, szC) => {
                    const syC = cy + 7;
                    for (let dx = -7; dx <= 7; dx++) for (let dy = -7; dy <= 8; dy++) for (let dz = -7; dz <= 7; dz++) {
                        const wx = sxC + dx, wy = syC + dy, wz = szC + dz;
                        // 💀 Realistic skull shaping: narrower tapered jaw, cheekbones, and SEPARATED features —
                        // small round eye sockets (bone bridge between them), a lone triangular nose below, never connected!
                        const jawTaper = dy <= -3 ? 1.3 : (dy <= -1 ? 1.12 : 1);
                        const ex = (dx * jawTaper) / 7, ey = dy / 7.5, ez = (dz * (dy <= -3 ? 1.15 : 1)) / 6.5;
                        const d2 = ex * ex + ey * ey + ez * ez;
                        const cheek = Math.abs(dx) >= 5 && Math.abs(dz) >= 3 && dy >= -1 && dy <= 0;
                        const shell = (d2 <= 1.05 || (cheek && d2 <= 1.3)) && d2 > 0.55;
                        const eyeL = Math.hypot(dx + 3.2, (dy - 1.5) * 1.2, dz - 5.2) < 1.7; // dx -4..-2, dy 1..2 only
                        const eyeR = Math.hypot(dx - 3.2, (dy - 1.5) * 1.2, dz - 5.2) < 1.7; // dx 2..4 — 3 bone columns between the eyes
                        const nose = (dy === -2 && Math.abs(dx) <= 1 && dz >= 5) || (dy === -3 && dx === 0 && dz >= 5); // lone inverted-triangle nose cavity
                        if ((eyeL || eyeR || nose) && dz >= 4) { setW(wx, wy, wz, 48); continue; }
                        // Dark mouth line between upper teeth (dy-4) and lower teeth (dy-6, added in jaw branch below)
                        if (dy === -5 && dz >= 5 && Math.abs(dx) <= 3) { setW(wx, wy, wz, 48); continue; }
                        if (dy <= -4) {
                            // Teeth rows: upper (dy-4) on even columns, lower (dy-6) offset on odd — mouth line sits between
                            if (dz >= 4 && dy >= -6) { setW(wx, wy, wz, (((Math.abs(dx) % 2 === 0) !== (dy === -6)) ? 33 : 0)); continue; }
                            if (d2 <= 1.2) setW(wx, wy, wz, 33);
                            continue;
                        }
                        if (d2 <= 0.55) { setW(wx, wy, wz, 0); continue; }
                        if (shell) {
                            const bridge = dz >= 4 && dx === 0 && dy >= 0 && dy <= 3; // bone bridge between the eyes (never black)
                            const brow = dz >= 4 && dy === 3; // brow ridge above the sockets
                            const crack = dx === 2 && dz >= 3 && dy >= 4; // one dark crack stripe up the cranium
                            setW(wx, wy, wz, (bridge || brow) ? 33 : (((crack || hash3(wx, wy, wz, seed + 7701) < 0.07) ? 92 : 33)));
                        }
                    }
                };
                placeGateSkull(castle.x - 15, castle.z + R + 4); // ⬅️ LEFT skull (inner edge x-8, gate path stays open)
                placeGateSkull(castle.x + 15, castle.z + R + 4); // ➡️ RIGHT skull
            }
            ch.dirty = true;
            return true;
        }

        function enableHauntedCastles(nearX = 0, nearZ = 0) {
            if (dimension !== 'overworld') return hauntedCastles;
            hauntedCastlesEnabled = true;
            if (hauntedCastles.length === 0) {
                const isSafeSpot = (cx0, cz0) => {
                    if (Math.hypot(cx0, cz0) < 38) return false;
                    if (Math.hypot(cx0 - nearX, cz0 - nearZ) < 38) return false;
                    for (const v of villages) {
                        if (Math.hypot(cx0 - v.x, cz0 - v.z) < 42) return false;
                    }
                    for (const hc of hauntedCastles) {
                        if (Math.hypot(cx0 - hc.x, cz0 - hc.z) < 420) return false; // 🏰 castles sit SUPER far apart (61-wide castles, 420+ block gaps)
                    }
                    return true;
                };
                // 11 Colossal 61x61 cloud-touching Haunted Castles (Castle #0 looms right beside you!)
                // The other 10 ride a golden-angle spiral (137.5deg steps, radius growing ~175/castle to ~2000):
                // neighbouring castles end up 420+ blocks apart instead of clustered ~100 blocks from spawn.
                const specs = [{ baseAng: 0.35, rad: 48 }];
                for (let si = 1; si < 11; si++) {
                    specs.push({ baseAng: 0.35 + si * 2.39996, rad: 280 + si * 175 + hash2(si * 31, 7, seed + 991) * 90 });
                }
                for (let ci = 0; ci < specs.length; ci++) {
                    let chosen = null;
                    for (let step = 0; step < 40; step++) {
                        const ang = specs[ci].baseAng + step * 0.41 + hash2(ci * 19, step * 7, seed + 6660) * 0.25;
                        const rad = specs[ci].rad + step * 35;
                        const bx = Math.round((ci === 0 ? nearX : 0) + Math.cos(ang) * rad);
                        const bz = Math.round((ci === 0 ? nearZ : 0) + Math.sin(ang) * rad);
                        if (isSafeSpot(bx, bz)) {
                            const hN = fbm(bx, bz, seed);
                            const by = Math.max(WATER_Y + 2, Math.min(WATER_Y + 12, Math.round(WATER_Y + 2 + hN * 10)));
                            const topY = CH - 2; // 🏰 spire reaches the very top of the world!
                            chosen = { id: ci, x: bx, y: by, z: bz, radius: 30, size: 61, topY, basementY: by - 14, visited: false, bossDefeated: false };
                            break;
                        }
                    }
                    if (!chosen) {
                        const bx = Math.round(nearX + (ci + 1) * 430);
                        const bz = Math.round(nearZ - (ci + 1) * 340);
                        const by = WATER_Y + 4;
                        chosen = { id: ci, x: bx, y: by, z: bz, radius: 30, size: 61, topY: CH - 2, basementY: by - 14, visited: false, bossDefeated: false };
                    }
                    hauntedCastles.push(chosen);
                }
            }
            // Materialize Castle #0 (beside you) immediately; stamp the other 10 into already-loaded
            // chunks only — they build themselves chunk-by-chunk as you explore (no huge load-time hitch).
            const dirtyCks = new Set();
            for (let ci = 0; ci < hauntedCastles.length; ci++) {
                const hc = hauntedCastles[ci];
                const span = (hc.radius || 30) + 18;
                const minCx = floorDiv(hc.x - span, CS), maxCx = floorDiv(hc.x + span, CS);
                const minCz = floorDiv(hc.z - span, CS), maxCz = floorDiv(hc.z + span, CS);
                for (let ccx = minCx; ccx <= maxCx; ccx++) {
                    for (let ccz = minCz; ccz <= maxCz; ccz++) {
                        let ch = null;
                        if (ci === 0) ch = getChunk(ccx, ccz, true);
                        else if (chunks.has(cKey(ccx, ccz))) ch = chunks.get(cKey(ccx, ccz));
                        if (ch && buildHauntedCastleInChunk(ch, hc)) dirtyCks.add(cKey(ccx, ccz));
                    }
                }
            }
            for (const ck of dirtyCks) {
                const [ccx, ccz] = ck.split(',').map(Number);
                for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const nb = chunks.get(cKey(ccx + ox, ccz + oz));
                    if (nb) nb.dirty = true;
                }
            }
            return hauntedCastles;
        }

        function disableHauntedCastles() {
            hauntedCastlesEnabled = false;
            if (dimension !== 'overworld' || hauntedCastles.length === 0) return hauntedCastles;
            const prevCastles = hauntedCastles.slice();
            hauntedCastles.length = 0;
            const regenCks = new Set();
            for (const hc of prevCastles) {
                const span = (hc.radius || 30) + 18;
                const minCx = floorDiv(hc.x - span, CS), maxCx = floorDiv(hc.x + span, CS);
                const minCz = floorDiv(hc.z - span, CS), maxCz = floorDiv(hc.z + span, CS);
                for (let ccx = minCx; ccx <= maxCx; ccx++) {
                    for (let ccz = minCz; ccz <= maxCz; ccz++) {
                        const ck = cKey(ccx, ccz);
                        if (chunks.has(ck)) regenCks.add(ck);
                    }
                }
            }
            for (const ck of regenCks) {
                const oldCh = chunks.get(ck);
                const [ccx, ccz] = ck.split(',').map(Number);
                const fresh = generateChunk(ccx, ccz);
                if (oldCh) {
                    fresh.vbo = oldCh.vbo;
                    fresh.vao = oldCh.vao;
                    fresh.dirty = true;
                }
            }
            return hauntedCastles;
        }

        const cKey = (cx, cz) => cx + ',' + cz;
        const eKey = (x, y, z) => x + ',' + y + ',' + z;
        const floorDiv = (v, n) => Math.floor(v / n);
        const mod = (v, n) => ((v % n) + n) % n;

        function getFluidLevel(wx, wy, wz) {
            const k = eKey(wx, wy, wz);
            return fluidLevels.has(k) ? fluidLevels.get(k) : 0;
        }

        function generateChunk(cx, cz) {
            const vox = new Uint8Array(CS * CH * CS);
            const lIdx = (lx, y, lz) => (y * CS + lz) * CS + lx;
            const setL = (lx, y, lz, id) => {
                if (lx >= 0 && lx < CS && y >= 0 && y < CH && lz >= 0 && lz < CS) vox[lIdx(lx, y, lz)] = id;
            };
            const getL = (lx, y, lz) => (lx >= 0 && lx < CS && y >= 0 && y < CH && lz >= 0 && lz < CS) ? vox[lIdx(lx, y, lz)] : 0;

            const baseX = cx * CS;
            const baseZ = cz * CS;

            if (dimension === 'nether') {
                // 🔥 THE NETHER: Netherrack caverns, molten Lava sea (y<=22), Soul Sand, Magma, Glowstone & Fortress pillars!
                const NETHER_LAVA_Y = 22;
                const NETHER_CEIL_Y = 62;
                for (let lz = 0; lz < CS; lz++) {
                    for (let lx = 0; lx < CS; lx++) {
                        const wx = baseX + lx;
                        const wz = baseZ + lz;
                        const nFloor = fbm(wx * 1.15, wz * 1.15, seed + 601);
                        const nCeil = fbm(wx * 0.9, wz * 0.9, seed + 709);
                        let floorH = Math.round(17 + nFloor * 17); // 17..34
                        const ceilH = Math.round(48 + nCeil * 11); // 48..59
                        // Flat safe landing plateau near origin (0, 28, 0) for arrival Nether Portal
                        const distOrigin = Math.hypot(wx, wz);
                        if (distOrigin < 8) floorH = 27;
                        else if (distOrigin < 12) floorH = Math.round(floorH * 0.4 + 27 * 0.6);

                        for (let y = 0; y <= NETHER_CEIL_Y + 2; y++) {
                            if (y === 0 || y >= NETHER_CEIL_Y + 1) { setL(lx, y, lz, 21); continue; }
                            if ((y <= 2 || y >= NETHER_CEIL_Y) && hash3(wx, y, wz, seed + 911) < 0.55) { setL(lx, y, lz, 21); continue; }
                            if (y <= floorH) {
                                const r = hash3(wx, y, wz, seed + 613);
                                if (y <= 14 && r < 0.025) setL(lx, y, lz, 103);      // Ancient Debris!
                                else if (r < 0.09) setL(lx, y, lz, 102);             // Nether Quartz Ore
                                else if (y === floorH && y <= NETHER_LAVA_Y + 2 && r < 0.35) setL(lx, y, lz, 119); // Magma shore
                                else if (y === floorH && r > 0.78 && distOrigin > 7) setL(lx, y, lz, 117); // Soul Sand patches
                                else setL(lx, y, lz, 116);                           // Netherrack
                            } else if (y >= ceilH) {
                                const gr = hash3(wx, y, wz, seed + 641);
                                if (y <= ceilH + 1 && gr < 0.06) setL(lx, y, lz, 11); // Hanging Glowstone!
                                else setL(lx, y, lz, 116);
                            } else if (y <= NETHER_LAVA_Y) {
                                setL(lx, y, lz, 25); // Glowing Nether Lava Sea!
                            }
                        }
                        // Occasional Nether Brick Fortress Pillars
                        if (distOrigin > 10 && Math.abs(wx) % 14 === 0 && Math.abs(wz) % 14 === 0) {
                            for (let y = floorH + 1; y < ceilH; y++) setL(lx, y, lz, 118);
                        }
                    }
                }
                // Guaranteed Return Obsidian Nether Portal at (-1..2, 28..32, 0) in Nether!
                for (let px = -1; px <= 2; px++) {
                    for (let py = 27; py <= 32; py++) {
                        const lx = px - baseX, lz = 0 - baseZ;
                        if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                        if (py === 27) { setL(lx, py, lz, 16); continue; }
                        const isEdge = (px === -1 || px === 2 || py === 28 || py === 32);
                        setL(lx, py, lz, isEdge ? 16 : 153);
                    }
                }
                // Clear space around arrival portal
                for (let dz = -2; dz <= 4; dz++) for (let dx = -2; dx <= 3; dx++) {
                    const lx = dx - baseX, lz = dz - baseZ;
                    if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                    setL(lx, 27, lz, dz === 0 && dx >= -1 && dx <= 2 ? 16 : 116);
                    if (dz !== 0 || dx < -1 || dx > 2) {
                        for (let py = 28; py <= 33; py++) setL(lx, py, lz, 0);
                    }
                }
                // 🔥 Nether Fortress Blaze Mob Spawner Platform at (0, 28, -11) & flanking spawners!
                const netherSpawners = [[0, 28, -11], [14, 28, 12], [-14, 28, -12]];
                for (const [sx, sy, sz] of netherSpawners) {
                    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
                        const lx = (sx + dx) - baseX, lz = (sz + dz) - baseZ;
                        if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                        setL(lx, sy - 1, lz, 118); // Nether Bricks platform
                        for (let py = sy; py <= sy + 4; py++) setL(lx, py, lz, 0);
                        if (dx === 0 && dz === 0) setL(lx, sy, lz, 161); // Glowing Blaze Mob Spawner!
                        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) setL(lx, sy, lz, 11); // Glowstone corner torches
                    }
                }
            } else if (dimension === 'end') {
                // 🌌 THE END: Floating End Stone island over starry void, Obsidian Pillars, Crystals & Exit Portal!
                for (let lz = 0; lz < CS; lz++) {
                    for (let lx = 0; lx < CS; lx++) {
                        const wx = baseX + lx;
                        const wz = baseZ + lz;
                        const d = Math.hypot(wx, wz);
                        if (d <= 22.5) {
                            const nTop = smoothNoise(wx * 0.11, wz * 0.11, seed + 809);
                            const topY = d < 6 ? 39 : Math.round(38 + nTop * 2.4 - (d > 17 ? (d - 17) * 0.5 : 0));
                            const botY = Math.round(31 + (d * d) / 68);
                            for (let y = Math.max(28, botY); y <= topY; y++) setL(lx, y, lz, 123); // End Stone
                        }
                    }
                }
                // 4 Iconic Obsidian Pillars topped with glowing Beacon Crystals
                const pillars = [[-12, -12, 14], [12, -12, 16], [-12, 12, 15], [12, 12, 17]];
                for (const [px, pz, ph] of pillars) {
                    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
                        const lx = (px + dx) - baseX, lz = (pz + dz) - baseZ;
                        if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                        for (let y = 38; y <= 38 + ph; y++) setL(lx, y, lz, 16);
                        if (dx === 0 && dz === 0) setL(lx, 39 + ph, lz, 148); // Glowing End Crystal Beacon!
                    }
                }
                // Central Bedrock Exit Fountain + Return End Portal (156) at (0, 40, 0)
                for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
                    const lx = dx - baseX, lz = dz - baseZ;
                    if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                    const edge = (Math.abs(dx) === 2 || Math.abs(dz) === 2);
                    const corner = (Math.abs(dx) === 2 && Math.abs(dz) === 2);
                    if (corner) continue;
                    setL(lx, 39, lz, 21);
                    setL(lx, 40, lz, edge ? 21 : 156);
                }
                // Central bedrock spire
                if (0 - baseX >= 0 && 0 - baseX < CS && 0 - baseZ >= 0 && 0 - baseZ < CS) {
                    for (let y = 40; y <= 43; y++) setL(-baseX, y, -baseZ, 21);
                    setL(-baseX, 44, -baseZ, 30);
                }
            } else {
                // 🌍 OVERWORLD: Deep 112-block world — mine 60-80 blocks down through Stone & Deepslate to Bedrock!
                for (let lz = 0; lz < CS; lz++) {
                    for (let lx = 0; lx < CS; lx++) {
                        const wx = baseX + lx;
                        const wz = baseZ + lz;
                        const biome = getBiomeAt(wx, wz, seed);
                        const n = fbm(wx, wz, seed);
                        // High rolling surface hills (y = 62..84) + Deep Ocean Seabeds (y = 48..56) across all 11 Overworld biomes!
                        const hillAmp = biome === 'snow' ? 22 : (biome === 'badlands' ? 18 : (biome === 'swamp' ? 6 : (biome === 'desert' ? 10 : 15)));
                        let h = biome === 'ocean'
                            ? Math.round(48 + n * 8) // Deep 8..16-block ocean seabed beneath WATER_Y = 64!
                            : Math.round((biome === 'swamp' ? 61 : 62) + n * hillAmp);
                        // Keep spawn point strictly above water on lush grassy hills
                        if (Math.abs(wx) < 6 && Math.abs(wz) < 6 && h < WATER_Y + 2) h = WATER_Y + 2;
                        h = Math.max(46, Math.min(CH - 10, h));

                        for (let y = 0; y <= h; y++) {
                            // Authentic jagged Bedrock bottom (y=0 solid, y=1..2 speckled bedrock!)
                            if (y === 0) {
                                setL(lx, y, lz, 21);
                                continue;
                            }
                            if (y <= 2) {
                                const br = hash3(wx, y, wz, seed + 909);
                                if ((y === 1 && br < 0.65) || (y === 2 && br < 0.30)) {
                                    setL(lx, y, lz, 21);
                                    continue;
                                }
                            }

                            // Deep winding underground cave pockets (y = 3..54) + glowing Lava Pools at y = 3..9!
                            if (y >= 3 && y <= Math.min(54, h - 6) && (Math.abs(wx) > 3 || Math.abs(wz) > 3)) {
                                const cave = smoothNoise3(wx * 0.12, y * 0.14, wz * 0.12, seed + 404);
                                if (cave > 0.76) {
                                    if (y <= 9) setL(lx, y, lz, 25); // Glowing underground Lava lakes!
                                    continue;
                                }
                            }

                            if (y < h - 3) {
                                const r = hash3(wx, y, wz, seed + 77);
                                const isDeep = y <= 31;
                                if (y <= 10 && r < 0.045) setL(lx, y, lz, 16);                                     // Deep Obsidian pockets near bedrock
                                else if (y <= 22 && r < 0.088) setL(lx, y, lz, 12);                               // Deep Diamond Cube Ore!
                                else if (y <= 28 && r < (biome === 'snow' ? 0.125 : 0.102)) setL(lx, y, lz, 24);  // Rare Emerald Ore!
                                else if (y <= 20 && r < 0.132) setL(lx, y, lz, 100);                              // Deep Redstone Ore!
                                else if (y <= 30 && r < 0.155) setL(lx, y, lz, 101);                              // Lapis Lazuli Ore!
                                else if (y <= 36 && r < 0.185) setL(lx, y, lz, 23);                               // Shimmering Gold Ore!
                                else if (y <= 54 && r < 0.235) setL(lx, y, lz, 15);                               // Mid-Deep Iron Ore
                                else if (y <= 56 && r < 0.265) setL(lx, y, lz, 99);                               // Copper Ore
                                else if (y <= 64 && r < 0.315) setL(lx, y, lz, 13);                               // Upper-Mid Coal Ore
                                else setL(lx, y, lz, isDeep ? 91 : 3);                                            // Deepslate (y<=31) & Stone (y>31)!
                            } else if (y < h) {
                                if (biome === 'badlands') setL(lx, y, lz, y % 2 === 0 ? 138 : 98); // Terracotta + Red Sandstone strata!
                                else if (biome === 'desert' || h <= WATER_Y + 1) setL(lx, y, lz, 7);
                                else if (biome === 'swamp') setL(lx, y, lz, y === h - 1 ? 74 : 70); // Mud & Clay!
                                else if (biome === 'snow' && h > 76) setL(lx, y, lz, 3);
                                else setL(lx, y, lz, 2);
                            } else {
                                if (biome === 'ocean') setL(lx, y, lz, hash2(wx, wz, seed + 431) < 0.28 ? 70 : (hash2(wx, wz, seed + 433) < 0.16 ? 69 : 7)); // Ocean floor Sand, Clay & Gravel!
                                else if (biome === 'badlands') setL(lx, y, lz, h >= 72 ? 138 : 97);      // Red Sand & Terracotta!
                                else if (biome === 'desert' || h <= WATER_Y + 1) setL(lx, y, lz, 7);
                                else if (biome === 'snow' && h >= 73) setL(lx, y, lz, 18);
                                else if (biome === 'taiga') setL(lx, y, lz, 72);                    // Podzol forest floor!
                                else if (biome === 'mushroom') setL(lx, y, lz, 73);                 // Purple Mycelium!
                                else if (biome === 'swamp') setL(lx, y, lz, (wx + wz) % 3 === 0 ? 76 : 74); // Moss & Mud!
                                else setL(lx, y, lz, 1);
                            }
                        }
                        if (h < WATER_Y) {
                            for (let y = h + 1; y <= WATER_Y; y++) setL(lx, y, lz, 8);
                            // Underwater Prismarine & glowing Sea Lantern coral reef pillars in deep ocean!
                            if (biome === 'ocean' && h <= WATER_Y - 7 && lx >= 2 && lx <= CS - 3 && lz >= 2 && lz <= CS - 3) {
                                const reefR = hash2(wx, wz, seed + 449);
                                if (reefR < 0.011) {
                                    setL(lx, h + 1, lz, 125);
                                    setL(lx, h + 2, lz, 125);
                                    setL(lx, h + 3, lz, reefR < 0.005 ? 126 : 125); // Glowing Sea Lanterns!
                                }
                            }
                        }

                        // Natural Wild Trees, Cherry Blossoms, Giant Jungle Canopies, Pine Taiga, Mushrooms & Cacti!
                        if (lx >= 2 && lx <= CS - 3 && lz >= 2 && lz <= CS - 3 && h > WATER_Y + 1) {
                            const onSpawnFoot = Math.abs(wx) <= 2 && Math.abs(wz) <= 2;
                            const tr = hash2(wx, wz, seed + 555);
                            const topBlk = getL(lx, h, lz);
                            if (!onSpawnFoot && (biome === 'desert' || biome === 'badlands' || topBlk === 7 || topBlk === 97) && tr < (biome === 'desert' ? 0.022 : 0.014)) {
                                const ch = 2 + (Math.floor(tr * 150) % 2);
                                for (let ty = 1; ty <= ch; ty++) setL(lx, h + ty, lz, 19);
                            } else if (!onSpawnFoot && biome === 'mushroom' && tr < 0.022 && topBlk === 73) {
                                // Giant Red Mushroom cap!
                                for (let ty = 1; ty <= 4; ty++) setL(lx, h + ty, lz, 114);
                                for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
                                    if (Math.abs(dx) + Math.abs(dz) <= 3 && getL(lx + dx, h + 5, lz + dz) === 0) setL(lx + dx, h + 5, lz + dz, 47);
                                }
                            } else if (!onSpawnFoot && biome === 'cherry' && tr < 0.036 && topBlk === 1) {
                                // Pink Cherry Blossom Tree (63 log + 65 pink leaves)!
                                const th = 4 + (Math.abs(wx + wz) % 2);
                                for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, 63);
                                for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = th - 1; dy <= th + 1; dy++) {
                                    if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - th) <= 3 && !(dx === 0 && dz === 0 && dy < th)) {
                                        if (getL(lx + dx, h + dy, lz + dz) === 0) setL(lx + dx, h + dy, lz + dz, 65);
                                    }
                                }
                            } else if (!onSpawnFoot && biome === 'jungle' && tr < 0.044 && topBlk === 1) {
                                // Towering Jungle Tree (54 log + 56 leaves) + occasional Melon (131)!
                                const th = 6 + (Math.abs(wx + wz) % 3);
                                for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, 54);
                                for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = th - 1; dy <= th + 1; dy++) {
                                    if (Math.abs(dx) + Math.abs(dz) <= 3 && getL(lx + dx, h + dy, lz + dz) === 0) setL(lx + dx, h + dy, lz + dz, 56);
                                }
                                if (getL(lx + 1, h + 1, lz) === 0 && (wx + wz) % 3 === 0) setL(lx + 1, h + 1, lz, 131);
                            } else if (!onSpawnFoot && (biome === 'taiga' || biome === 'snow') && tr < 0.036 && (topBlk === 72 || topBlk === 1 || topBlk === 18)) {
                                // Pointy Spruce Pine Tree (51 log + 53 leaves)!
                                const th = 5 + (Math.abs(wx + wz) % 2);
                                for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, 51);
                                for (let dy = 2; dy <= th + 1; dy++) {
                                    const rad = dy >= th ? 1 : (dy >= th - 1 ? 1 : 2);
                                    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) {
                                        if (Math.abs(dx) + Math.abs(dz) <= rad + 1 && !(dx === 0 && dz === 0 && dy <= th)) {
                                            if (getL(lx + dx, h + dy, lz + dz) === 0) setL(lx + dx, h + dy, lz + dz, 53);
                                        }
                                    }
                                }
                            } else if (!onSpawnFoot && biome === 'swamp' && tr < 0.028 && (topBlk === 74 || topBlk === 76 || topBlk === 1)) {
                                // Dark Oak Swamp Tree (60 log + 62 leaves)!
                                const th = 4;
                                for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, 60);
                                for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 5; dy++) {
                                    if (Math.abs(dx) + Math.abs(dz) <= 3 && getL(lx + dx, h + dy, lz + dz) === 0) setL(lx + dx, h + dy, lz + dz, 62);
                                }
                            } else if (!onSpawnFoot && (biome === 'forest' ? tr < 0.038 : (biome === 'plains' ? tr < 0.009 : tr < 0.014)) && topBlk === 1) {
                                const th = 4 + (Math.abs(wx + wz) % 2);
                                const logId = (hash2(wx, wz, seed + 881) < 0.30) ? 26 : 4; // Natural Oak + Birch Trees!
                                for (let ty = 1; ty <= th; ty++) setL(lx, h + ty, lz, logId);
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

                // Guarantee at least one nearby natural Oak Tree + golden Wheat patch in starter chunk (0,0) so Survival always has trees & wheat!
                if (cx === 0 && cz === 0) {
                    const tx = 5, tz = 5;
                    let th0 = WATER_Y + 2;
                    for (let y = CH - 8; y >= WATER_Y - 4; y--) { if (getL(tx, y, tz) === 1) { th0 = y; break; } }
                    if (getL(tx, th0, tz) === 1 && getL(tx, th0 + 1, tz) === 0) {
                        for (let ty = 1; ty <= 4; ty++) setL(tx, th0 + ty, tz, 4);
                        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 3; dy <= 5; dy++) {
                            if (Math.abs(dx) + Math.abs(dz) + Math.max(0, dy - 4) <= 3 && !(dx === 0 && dz === 0 && dy < 4)) {
                                if (getL(tx + dx, th0 + dy, tz + dz) === 0) setL(tx + dx, th0 + dy, tz + dz, 5);
                            }
                        }
                    }
                    // Small natural golden Wheat Crop patch (164) in starter meadow
                    for (let wx0 = 10; wx0 <= 12; wx0++) {
                        for (let wz0 = 3; wz0 <= 4; wz0++) {
                            for (let wy0 = CH - 8; wy0 >= WATER_Y; wy0--) {
                                if (getL(wx0, wy0, wz0) === 1 && getL(wx0, wy0 + 1, wz0) === 0) {
                                    setL(wx0, wy0 + 1, wz0, 164);
                                    break;
                                }
                            }
                        }
                    }
                }
                // Scatter natural wild golden Wheat Crop patches in Plains & Forest meadows!
                if (hash2(cx, cz, seed + 5151) < 0.22 && !(cx === 0 && cz === 0)) {
                    const px0 = 3 + Math.floor(hash2(cx, cz, seed + 5152) * 8);
                    const pz0 = 3 + Math.floor(hash2(cx, cz, seed + 5153) * 8);
                    const bmW = getBiomeAt(baseX + px0, baseZ + pz0);
                    if (bmW === 'plains' || bmW === 'forest') {
                        for (let ddx = 0; ddx < 3; ddx++) for (let ddz = 0; ddz < 2; ddz++) {
                            const lxW = px0 + ddx, lzW = pz0 + ddz;
                            for (let wyW = CH - 8; wyW >= WATER_Y; wyW--) {
                                if (getL(lxW, wyW, lzW) === 1 && getL(lxW, wyW + 1, lzW) === 0) {
                                    setL(lxW, wyW + 1, lzW, 164);
                                    break;
                                }
                            }
                        }
                    }
                }

                // 🏰 DEEP UNDERGROUND STRONGHOLD + END PORTAL ROOM around STRONGHOLD (40, 18, 40)!
                const shX = STRONGHOLD.x, shY = STRONGHOLD.y, shZ = STRONGHOLD.z;
                if (baseX + CS > shX - 6 && baseX <= shX + 6 && baseZ + CS > shZ - 6 && baseZ <= shZ + 6) {
                    for (let wx = shX - 5; wx <= shX + 5; wx++) {
                        for (let wz = shZ - 5; wz <= shZ + 5; wz++) {
                            const lx = wx - baseX, lz = wz - baseZ;
                            if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                            const rx = wx - shX, rz = wz - shZ;
                            for (let wy = shY - 3; wy <= shY + 5; wy++) {
                                const isWall = (Math.abs(rx) === 5 || Math.abs(rz) === 5 || wy === shY - 3 || wy === shY + 5);
                                if (isWall) {
                                    const bh = hash3(wx, wy, wz, seed + 333);
                                    setL(lx, wy, lz, bh < 0.22 ? 82 : (bh < 0.44 ? 83 : 31)); // Mossy / Cracked / Stone Bricks!
                                } else {
                                    setL(lx, wy, lz, 0); // Hollow Stronghold Portal Chamber!
                                }
                            }
                            // Stronghold chamber floor at shY - 2 & central End Portal dais at shY - 1
                            setL(lx, shY - 2, lz, (Math.abs(rx) <= 1 && Math.abs(rz) <= 1) ? 25 : 31); // Lava under End Portal!
                            if (Math.abs(rx) <= 2 && Math.abs(rz) <= 2 && !(Math.abs(rx) <= 1 && Math.abs(rz) <= 1)) {
                                setL(lx, shY - 1, lz, 31);
                            }
                            // Corner Torch Lanterns lighting the Stronghold
                            if (Math.abs(rx) === 4 && Math.abs(rz) === 4) {
                                setL(lx, shY - 1, lz, 31);
                                setL(lx, shY, lz, 30);
                            }
                            // Stronghold Dungeon Mob Spawner (161) guarding the End Portal chamber!
                            if (rx === -3 && rz === -3) {
                                setL(lx, shY - 1, lz, 161);
                            }
                            // 12 Authentic End Portal Frame blocks surrounding the 3x3 portal center (shY)!
                            const onFrameRing = ((Math.abs(rx) === 2 && Math.abs(rz) <= 1) || (Math.abs(rz) === 2 && Math.abs(rx) <= 1));
                            if (onFrameRing) {
                                // Pre-fill 3 frames with Eyes of Ender (155), leaving 9 empty (154) to activate with Eyes of Ender!
                                const preFilled = (rx === -2 && rz === 0) || (rx === 2 && rz === -1) || (rx === 0 && rz === -2);
                                setL(lx, shY, lz, preFilled ? 155 : 154);
                            }
                        }
                    }
                }

                // 🌌 DEEP DARK ANCIENT CITY around ANCIENT_CITY (-40, 14, -40) — THE WARDEN ONLY LIVES HERE!
                const acX = ANCIENT_CITY.x, acY = ANCIENT_CITY.y, acZ = ANCIENT_CITY.z;
                if (baseX + CS > acX - 9 && baseX <= acX + 9 && baseZ + CS > acZ - 9 && baseZ <= acZ + 9) {
                    for (let wx = acX - 8; wx <= acX + 8; wx++) {
                        for (let wz = acZ - 8; wz <= acZ + 8; wz++) {
                            const lx = wx - baseX, lz = wz - baseZ;
                            if (lx < 0 || lx >= CS || lz < 0 || lz >= CS) continue;
                            const rx = wx - acX, rz = wz - acZ;
                            for (let wy = acY - 2; wy <= acY + 10; wy++) {
                                const isShell = (Math.abs(rx) === 8 || Math.abs(rz) === 8 || wy === acY - 2 || wy === acY + 10);
                                if (isShell) {
                                    const sh = hash3(wx, wy, wz, seed + 777);
                                    setL(lx, wy, lz, sh < 0.28 ? 150 : (sh < 0.62 ? 93 : 92)); // Sculk & Deepslate Bricks!
                                } else {
                                    setL(lx, wy, lz, 0);
                                }
                            }
                            // Ancient City floor at acY - 1: Deepslate Bricks + glowing Sculk veins + wool walkway!
                            const floorH = hash2(wx, wz, seed + 789);
                            if (Math.abs(rx) <= 1 && Math.abs(rz) <= 6) setL(lx, acY - 1, lz, 40); // Silent Gray Wool path!
                            else setL(lx, acY - 1, lz, floorH < 0.38 ? 150 : 93);                  // Glowing Sculk + Deepslate Bricks!
                            // Iconic Giant Central Ancient City Arch Frame (at rz = -5, rx = -4..4, wy = acY..acY+7)
                            if (rz === -5 && Math.abs(rx) <= 4) {
                                for (let wy = acY; wy <= acY + 7; wy++) {
                                    if (Math.abs(rx) === 4 || wy === acY + 7 || wy === acY) setL(lx, wy, lz, 93);
                                }
                            }
                            // Ancient City corner Deepslate Pillars + Glowing Blue Ice & Treasure Chests!
                            if ((Math.abs(rx) === 6 && Math.abs(rz) === 6) || (Math.abs(rx) === 6 && rz === 0)) {
                                for (let wy = acY; wy <= acY + 6; wy++) setL(lx, wy, lz, 93);
                                setL(lx, acY + 7, lz, 126); // Eerie Sea Lantern glow!
                            }
                            if ((rx === -4 && rz === 3) || (rx === 4 && rz === 3)) setL(lx, acY, lz, 29); // Ancient City Loot Chests!
                        }
                    }
                }
            }

            // 🌈 Place ONLY the 10 super-rare rainbow God Ore blocks (163) when God Mode is active!
            if (dimension === 'overworld' && godOreEnabled) {
                for (const spot of godOreSpots) {
                    if (spot.mined) continue;
                    if (floorDiv(spot.x, CS) === cx && floorDiv(spot.z, CS) === cz) {
                        const sk = eKey(spot.x, spot.y, spot.z);
                        if (!edits.has(sk)) {
                            setL(mod(spot.x, CS), spot.y, mod(spot.z, CS), 163);
                        }
                    }
                }
            }

            // 🌈📦 Bury THE ONE Rainbow Sword chest underground (stone-sealed pocket, one per world!)
            if (dimension === 'overworld' && rainbowChestSpot && floorDiv(rainbowChestSpot.x, CS) === cx && floorDiv(rainbowChestSpot.z, CS) === cz) {
                const sp = rainbowChestSpot;
                const sk = eKey(sp.x, sp.y, sp.z);
                if (!edits.has(sk)) {
                    const lx = mod(sp.x, CS), lz = mod(sp.z, CS);
                    setL(lx, sp.y, lz, 29); // Oak Chest holding the Rainbow Sword!
                    setL(lx, sp.y + 1, lz, 3); // stone sealed right above it — buried!
                    setL(lx, sp.y - 1, lz, 3);
                    setL(lx + 1, sp.y, lz, 3); setL(lx - 1, sp.y, lz, 3);
                    setL(lx, sp.y, lz + 1, 3); setL(lx, sp.y, lz - 1, 3);
                }
            }

            // 🏘️ VILLAGES: flattened ground + gravel paths + plank houses + well + lanterns (seeded, surface)!
            if (dimension === 'overworld') {
                for (const vill of villages) {
                    if (baseX + CS <= vill.x - 14 || baseX > vill.x + 14 || baseZ + CS <= vill.z - 14 || baseZ > vill.z + 14) continue;
                    const vy = vill.y;
                    const setW = (wx, wy, wz, id) => {
                        const lx = wx - baseX, lz = wz - baseZ;
                        if (lx >= 0 && lx < CS && lz >= 0 && lz < CS && wy >= 0 && wy < CH) setL(lx, wy, lz, id);
                    };
                    // Flatten the village ground and clear the sky above it!
                    for (let wx = vill.x - 13; wx <= vill.x + 13; wx++) {
                        for (let wz = vill.z - 13; wz <= vill.z + 13; wz++) {
                            const isPath = (wx === vill.x || wz === vill.z);
                            setW(wx, vy - 3, wz, 3);
                            setW(wx, vy - 2, wz, 2);
                            setW(wx, vy - 1, wz, 2);
                            setW(wx, vy, wz, isPath ? 69 : 1); // Gravel cross-paths & grass!
                            for (let wy = vy + 1; wy <= vy + 11; wy++) setW(wx, wy, wz, 0);
                        }
                    }
                    const buildHouse = (hx, hz, hw, hd, kind) => {
                        for (let ix = hx; ix < hx + hw; ix++) for (let iz = hz; iz < hz + hd; iz++) setW(ix, vy, iz, 6); // plank floor!
                        for (let wy = vy + 1; wy <= vy + 3; wy++) {
                            for (let ix = hx; ix < hx + hw; ix++) for (let iz = hz; iz < hz + hd; iz++) {
                                if (ix !== hx && ix !== hx + hw - 1 && iz !== hz && iz !== hz + hd - 1) continue;
                                const isDoor = (iz === hz + hd - 1 && ix === hx + Math.floor(hw / 2) && wy <= vy + 2);
                                const isWindow = (wy === vy + 2 && ((ix === hx || ix === hx + hw - 1) && iz > hz && iz < hz + hd - 1));
                                setW(ix, wy, iz, isDoor ? 166 : (isWindow ? 10 : 6)); // walls with a real 🚪 Oak Door (tap to open!) & glass windows!
                            }
                        }
                        for (let ix = hx - 1; ix <= hx + hw; ix++) for (let iz = hz - 1; iz <= hz + hd; iz++) setW(ix, vy + 4, iz, 4); // log roof!
                        for (let ix = hx; ix < hx + hw; ix++) setW(ix, vy + 5, hz + Math.floor(hd / 2), 4); // roof ridge!
                        const cxm = hx + Math.floor(hw / 2), czm = hz + Math.floor(hd / 2);
                        setW(cxm, vy + 3, czm, 30); // glowing lantern inside!
                        if (kind === 0) { setW(hx + 1, vy + 1, hz + 1, 29); setW(hx + hw - 2, vy + 1, hz + 1, 27); setW(hx + hw - 3, vy + 1, hz + 1, 165); } // chest + two-block bed house!
                        else if (kind === 1) { setW(hx + 1, vy + 1, hz + 1, 17); setW(hx + hw - 2, vy + 1, hz + hd - 2, 28); } // crafting + furnace house!
                        else { setW(hx + 1, vy + 1, hz + 1, 127); } // bookshelf house!
                    };
                    buildHouse(vill.x - 8, vill.z - 7, 6, 5, 0);
                    buildHouse(vill.x + 3, vill.z + 4, 6, 5, 1);
                    buildHouse(vill.x + 4, vill.z - 9, 5, 4, 2);
                    // Village well at the path crossing!
                    const wx0 = vill.x + 2, wz0 = vill.z - 2;
                    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
                        if (dx === 0 && dz === 0) setW(wx0, vy + 1, wz0, 8); // water in the well!
                        else setW(wx0 + dx, vy + 1, wz0 + dz, 14); // cobblestone rim!
                    }
                    setW(wx0 - 1, vy + 2, wz0 - 1, 4); setW(wx0 + 1, vy + 2, wz0 + 1, 4);
                    setW(wx0, vy + 3, wz0, 30); // lantern over the well!
                    // Path lantern posts lighting the village at night!
                    for (const [lx2, lz2] of [[-5, -5], [5, 5], [-5, 5], [5, -5]]) {
                        setW(vill.x + lx2, vy + 1, vill.z + lz2, 4);
                        setW(vill.x + lx2, vy + 2, vill.z + lz2, 30);
                    }
                }
            }

            // Re-apply lightweight mega-nuke craters overlapping this chunk
            if (craters.length > 0) {
                for (let ci = 0; ci < craters.length; ci++) {
                    const cr = craters[ci];
                    if (baseX + CS - 1 < cr.cx - cr.rx || baseX > cr.cx + cr.rx || baseZ + CS - 1 < cr.cz - cr.rz || baseZ > cr.cz + cr.rz) continue;
                    const xS = Math.max(baseX, cr.cx - cr.rx), xE = Math.min(baseX + CS - 1, cr.cx + cr.rx);
                    const zS = Math.max(baseZ, cr.cz - cr.rz), zE = Math.min(baseZ + CS - 1, cr.cz + cr.rz);
                    const yS = cr.breakBedrock ? 0 : Math.max(1, cr.cy - cr.ry);
                    const yE = Math.min(CH - 2, cr.cy + cr.ry);
                    const invRx2 = 1 / (cr.rx * cr.rx), invRy2 = 1 / (cr.ry * cr.ry), invRz2 = 1 / (cr.rz * cr.rz);
                    for (let by = yS; by <= yE; by++) {
                        const dyN = (by - cr.cy) * (by - cr.cy) * invRy2;
                        if (dyN > 1) continue;
                        for (let bz = zS; bz <= zE; bz++) {
                            const dzN = dyN + (bz - cr.cz) * (bz - cr.cz) * invRz2;
                            if (dzN > 1) continue;
                            const row = (by * CS + (bz - baseZ)) * CS;
                            for (let bx = xS; bx <= xE; bx++) {
                                if (dzN + (bx - cr.cx) * (bx - cr.cx) * invRx2 > 1) continue;
                                const idx = row + (bx - baseX);
                                const id = vox[idx];
                                if (id === 0 || id === 8 || id === 153 || id === 154 || id === 155 || id === 156 || id === 163) continue;
                                if (id === 21 && !cr.breakBedrock) continue;
                                vox[idx] = 0;
                            }
                        }
                    }
                }
            }

            // 🌈📦 Re-seal THE buried Rainbow Sword chest AFTER craters (a nuke crater must never erase the one sword!)
            if (dimension === 'overworld' && rainbowChestSpot && floorDiv(rainbowChestSpot.x, CS) === cx && floorDiv(rainbowChestSpot.z, CS) === cz) {
                const sp2 = rainbowChestSpot;
                if (!edits.has(eKey(sp2.x, sp2.y, sp2.z))) {
                    const lx2 = mod(sp2.x, CS), lz2 = mod(sp2.z, CS);
                    setL(lx2, sp2.y, lz2, 29);
                    setL(lx2, sp2.y + 1, lz2, 3);
                    setL(lx2, sp2.y - 1, lz2, 3);
                    setL(lx2 + 1, sp2.y, lz2, 3); setL(lx2 - 1, sp2.y, lz2, 3);
                    setL(lx2, sp2.y, lz2 + 1, 3); setL(lx2, sp2.y, lz2 - 1, 3);
                }
            }

            const chunk = { cx, cz, vox, vbo: null, vertCount: 0, dirty: true };
            // 🏰👻 Stamp any overlapping Haunted Castles when Haunted Mode is active!
            if (dimension === 'overworld' && hauntedCastlesEnabled && hauntedCastles.length > 0) {
                for (const hc of hauntedCastles) buildHauntedCastleInChunk(chunk, hc);
            }
            // 👣🤖 Stamp any overlapping Wild Mech Footprint Trail craters as the player tracks it!
            if (dimension === 'overworld' && wildMechTrail.length > 0) {
                for (const fp of wildMechTrail) {
                    if (stampWildTrailInChunk(chunk, fp) > 0) fp.stamped = true;
                }
            }
            // Re-apply saved sparse player edits last (O(1) per-chunk index!) so player-built blocks always win!
            const ce = chunkEdits.get(cKey(cx, cz));
            if (ce && ce.size > 0) {
                for (const [k, idxVal] of ce.entries()) {
                    const val = edits.get(k);
                    if (val !== undefined) vox[idxVal] = val;
                }
            }
            chunks.set(cKey(cx, cz), chunk);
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

        function isChunkLoadedAt(wx, wz) {
            return chunks.has(cKey(floorDiv(wx, CS), floorDiv(wz, CS)));
        }

        function get(wx, wy, wz) {
            if (wy < 0 || wy >= CH) return 0;
            const cx = floorDiv(wx, CS), cz = floorDiv(wz, CS);
            const ch = chunks.get(cKey(cx, cz));
            if (!ch) return 0;
            return ch.vox[(wy * CS + mod(wz, CS)) * CS + mod(wx, CS)];
        }

        function enqueueFluidArea(wx, wy, wz) {
            const pts = [
                [wx, wy, wz],
                [wx + 1, wy, wz], [wx - 1, wy, wz],
                [wx, wy, wz + 1], [wx, wy, wz - 1],
                [wx, wy + 1, wz], [wx, wy - 1, wz]
            ];
            for (const [nx, ny, nz] of pts) {
                if (ny < 1 || ny >= CH - 1 || !isChunkLoadedAt(nx, nz)) continue;
                const nid = get(nx, ny, nz);
                if (nid === 8 || nid === 25) fluidQueue.add(eKey(nx, ny, nz));
            }
        }

        function setRaw(wx, wy, wz, id) {
            if (wy < 0 || wy >= CH) return false;
            const cx = floorDiv(wx, CS), cz = floorDiv(wz, CS);
            const ch = getChunk(cx, cz, true);
            const lx = mod(wx, CS), lz = mod(wz, CS);
            ch.vox[(wy * CS + lz) * CS + lx] = id;
            ch.dirty = true;
            edits.set(eKey(wx, wy, wz), id);
            if (lx === 0) { const n = getChunk(cx - 1, cz, false); if (n) n.dirty = true; }
            if (lx === CS - 1) { const n = getChunk(cx + 1, cz, false); if (n) n.dirty = true; }
            if (lz === 0) { const n = getChunk(cx, cz - 1, false); if (n) n.dirty = true; }
            if (lz === CS - 1) { const n = getChunk(cx, cz + 1, false); if (n) n.dirty = true; }
            return true;
        }

        function set(wx, wy, wz, id) {
            if (!setRaw(wx, wy, wz, id)) return false;
            const k = eKey(wx, wy, wz);
            if (id === 8 || id === 25) fluidLevels.set(k, 0); // Player-placed liquid is a source block (level 0)
            else fluidLevels.delete(k);
            enqueueFluidArea(wx, wy, wz);
            return true;
        }

        // Authentic Minecraft-style Water & Lava cellular liquid flow (gravity falls + lateral spread + Obsidian/Cobblestone + Wood burns in Lava!)
        function stepFluids(allowWater = true, allowLava = true, maxCells = 48) {
            const reactions = [];
            const burned = [];
            let flowed = 0;
            if (fluidQueue.size === 0) return { flowed, reactions, burned };
            const snapshot = Array.from(fluidQueue);
            let processed = 0;

            const reactLavaWater = (lx, ly, lz) => {
                const lLvl = getFluidLevel(lx, ly, lz);
                const toId = lLvl === 0 ? 16 : 14; // Source Lava -> Obsidian (16), Flowing Lava -> Cobblestone (14)!
                setRaw(lx, ly, lz, toId);
                fluidLevels.delete(eKey(lx, ly, lz));
                reactions.push({ x: lx, y: ly, z: lz, toId });
                enqueueFluidArea(lx, ly, lz);
            };

            for (const key of snapshot) {
                if (processed >= maxCells) break;
                const parts = key.split(',');
                const x = parseInt(parts[0], 10), y = parseInt(parts[1], 10), z = parseInt(parts[2], 10);
                if (!isChunkLoadedAt(x, z)) { fluidQueue.delete(key); continue; }
                const id = get(x, y, z);
                if (id !== 8 && id !== 25) { fluidQueue.delete(key); fluidLevels.delete(key); continue; }
                if ((id === 8 && !allowWater) || (id === 25 && !allowLava)) continue;

                fluidQueue.delete(key);
                processed++;

                const maxDist = id === 8 ? 7 : (dimension === 'nether' ? 7 : 4);
                const otherId = id === 8 ? 25 : 8;
                const lvl = getFluidLevel(x, y, z);

                // 1) Flowing liquid drains away if its upstream source was plugged!
                if (lvl > 0) {
                    let supported = (get(x, y + 1, z) === id);
                    if (!supported) {
                        const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                        for (const [dx, dz] of dirs4) {
                            const nx = x + dx, nz = z + dz;
                            if (get(nx, y, nz) === id && getFluidLevel(nx, y, nz) < lvl) {
                                supported = true;
                                break;
                            }
                        }
                    }
                    if (!supported) {
                        setRaw(x, y, z, 0);
                        fluidLevels.delete(key);
                        enqueueFluidArea(x, y, z);
                        flowed++;
                        continue;
                    }
                }

                // 1b) Lava burns adjacent flammable Wood / Leaves / Wool / Bookshelves / Chests!
                if (id === 25) {
                    const dirs6 = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
                    for (const [dx, dy, dz] of dirs6) {
                        const nx = x + dx, ny = y + dy, nz = z + dz;
                        if (ny <= 0 || ny >= CH - 1 || !isChunkLoadedAt(nx, nz)) continue;
                        const nid = get(nx, ny, nz);
                        if (FLAMMABLE_BLOCKS.has(nid)) {
                            setRaw(nx, ny, nz, 0);
                            burned.push({ x: nx, y: ny, z: nz, id: nid });
                            enqueueFluidArea(nx, ny, nz);
                            flowed++;
                        }
                    }
                }

                // 2) Gravity flow straight DOWN first (waterfall / lavafall)!
                const below = y > 1 ? get(x, y - 1, z) : 21;
                if (y > 1) {
                    if (below === 0) {
                        setRaw(x, y - 1, z, id);
                        fluidLevels.set(eKey(x, y - 1, z), 1);
                        fluidQueue.add(eKey(x, y - 1, z));
                        flowed++;
                    } else if (below === otherId) {
                        if (id === 8) reactLavaWater(x, y - 1, z);
                        else { setRaw(x, y - 1, z, 3); fluidLevels.delete(eKey(x, y - 1, z)); reactions.push({ x, y: y - 1, z, toId: 3 }); }
                        flowed++;
                    }
                }

                // 3) Horizontal leaking/spreading when sitting on solid floor (or from a source block!)
                const canSpreadSide = (lvl < maxDist) && (lvl === 0 || (below !== 0 && below !== id));
                if (canSpreadSide) {
                    const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                    for (const [dx, dz] of dirs4) {
                        const nx = x + dx, nz = z + dz;
                        if (!isChunkLoadedAt(nx, nz)) continue;
                        const nb = get(nx, y, nz);
                        if (nb === 0) {
                            setRaw(nx, y, nz, id);
                            fluidLevels.set(eKey(nx, y, nz), lvl + 1);
                            fluidQueue.add(eKey(nx, y, nz));
                            flowed++;
                        } else if (nb === id) {
                            const nbLvl = getFluidLevel(nx, y, nz);
                            if (nbLvl > lvl + 1) {
                                fluidLevels.set(eKey(nx, y, nz), lvl + 1);
                                fluidQueue.add(eKey(nx, y, nz));
                            }
                        } else if (nb === otherId) {
                            if (id === 8) reactLavaWater(nx, y, nz);
                            else reactLavaWater(x, y, z);
                            flowed++;
                        }
                    }
                }
            }
            return { flowed, reactions, burned };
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
            // Always unload far chunks beyond radius + 2 so infinite exploration uses constant RAM & GPU VRAM!
            for (const [k, ch] of chunks.entries()) {
                if (Math.abs(ch.cx - pcx) > VIEW_RAD + 2 || Math.abs(ch.cz - pcz) > VIEW_RAD + 2) {
                    if (gl) {
                        if (ch.vbo) { gl.deleteBuffer(ch.vbo); ch.vbo = null; }
                        if (ch.vao) {
                            if (typeof gl.deleteVertexArray === 'function') gl.deleteVertexArray(ch.vao);
                            else if (gl.__cubeVaoExt && typeof gl.__cubeVaoExt.deleteVertexArrayOES === 'function') gl.__cubeVaoExt.deleteVertexArrayOES(ch.vao);
                            ch.vao = null;
                        }
                    }
                    chunks.delete(k);
                }
            }
        }

        function isMobFloorBlock(id) {
            // Never allow animals or hostiles to stand on Air(0), Logs(4,26), Leaves(5), Water(8), Cactus(19), Lava(25), or Portals(153,156)!
            return id !== 0 && id !== 4 && id !== 5 && id !== 8 && id !== 19 && id !== 25 && id !== 26 && id !== 153 && id !== 156;
        }

        function hasTreeDirectlyUnder(ix, floorY, iz) {
            for (let cy = floorY - 1; cy >= Math.max(1, floorY - 6); cy--) {
                const cid = get(ix, cy, iz);
                if (cid === 4 || cid === 5 || cid === 26) return true;
            }
            return false;
        }

        function isMobFootprintClear(wx, footY, wz, r = 0.26) {
            const c0 = get(Math.floor(wx - r), footY, Math.floor(wz - r));
            const c1 = get(Math.floor(wx + r), footY, Math.floor(wz - r));
            const c2 = get(Math.floor(wx - r), footY, Math.floor(wz + r));
            const c3 = get(Math.floor(wx + r), footY, Math.floor(wz + r));
            return c0 === 0 && c1 === 0 && c2 === 0 && c3 === 0;
        }

        function mobColumnGround(wx, wz, requireOpenSky = false) {
            const ix = Math.floor(wx), iz = Math.floor(wz);
            getChunk(floorDiv(ix, CS), floorDiv(iz, CS), true);
            const topSearch = dimension === 'nether' ? 46 : (CH - 3);
            const minSearch = dimension === 'nether' ? 14 : (dimension === 'end' ? 28 : (requireOpenSky ? WATER_Y - 1 : 2));
            for (let y = topSearch; y >= minSearch; y--) {
                const id = get(ix, y, iz);
                if (id === 0) continue;
                if (requireOpenSky && dimension === 'overworld' && (id === 4 || id === 5 || id === 8 || id === 19 || id === 25 || id === 26)) return null;
                if (!isMobFloorBlock(id)) continue;
                if (get(ix, y + 1, iz) === 0 && get(ix, y + 2, iz) === 0
                    && !hasTreeDirectlyUnder(ix, y, iz)
                    && isMobFootprintClear(wx, y + 1, wz, 0.28)) {
                    return y + 1;
                }
            }
            return null;
        }

        function mobStepY(wx, wz, curY) {
            const ix = Math.floor(wx), iz = Math.floor(wz);
            getChunk(floorDiv(ix, CS), floorDiv(iz, CS), true);
            const baseY = Math.round(curY);
            const offsets = [0, 1, -1];
            for (const dy of offsets) {
                const y = baseY + dy;
                if (y < 2 || y >= CH - 2) continue;
                const below = get(ix, y - 1, iz);
                if (!isMobFloorBlock(below)) continue;
                const footCell = get(ix, y, iz), headCell = get(ix, y + 1, iz);
                if ((footCell !== 0 && footCell !== 167) || (headCell !== 0 && headCell !== 167)) continue; // open doorway (167) is walk-through air
                if (hasTreeDirectlyUnder(ix, y - 1, iz)) continue;
                if (!isMobFootprintClear(wx, y, wz, 0.26)) continue;
                return y;
            }
            return null;
        }

        function findSafeMobSpot(cx, cz, minDist, maxDist, baseAngle = 0) {
            // Pass 1: open-sky grass/ground (zero trees overhead or underfoot!)
            for (let pass = 0; pass < 2; pass++) {
                const requireOpenSky = pass === 0 && dimension === 'overworld';
                for (let attempt = 0; attempt < 20; attempt++) {
                    const a = baseAngle + attempt * 0.47;
                    const frac = ((attempt * 0.37) % 1);
                    const d = minDist + frac * Math.max(0.5, maxDist - minDist);
                    const mx = Math.floor(cx + Math.cos(a) * d) + 0.5;
                    const mz = Math.floor(cz + Math.sin(a) * d) + 0.5;
                    const gy = mobColumnGround(mx, mz, requireOpenSky);
                    if (gy !== null) return { x: mx, y: gy, z: mz };
                }
            }
            const fallbackY = mobColumnGround(cx, cz, false);
            return { x: Math.floor(cx) + 0.5, y: fallbackY !== null ? fallbackY : groundHeight(cx, cz), z: Math.floor(cz) + 0.5 };
        }

        function groundHeight(wx, wz) {
            const ix = Math.floor(wx), iz = Math.floor(wz);
            getChunk(floorDiv(ix, CS), floorDiv(iz, CS), true);
            const topY = dimension === 'nether' ? 46 : (CH - 3);
            // Prefer real solid ground with clear headroom, never spawning on top of tree leaves/trunks/cacti!
            for (let y = topY; y >= 1; y--) {
                const id = get(ix, y, iz);
                if (isMobFloorBlock(id) && get(ix, y + 1, iz) === 0 && get(ix, y + 2, iz) === 0) return y + 1;
            }
            for (let y = topY; y >= 1; y--) {
                const id = get(ix, y, iz);
                if (isMobFloorBlock(id)) return y + 1;
            }
            return dimension === 'nether' ? 28 : (dimension === 'end' ? 40 : WATER_Y + 2);
        }

        function enableGodOre() {
            if (dimension !== 'overworld') return godOreSpots;
            godOreEnabled = true;
            for (const spot of godOreSpots) {
                if (spot.mined) continue;
                const sk = eKey(spot.x, spot.y, spot.z);
                if (edits.has(sk)) continue;
                const cx = floorDiv(spot.x, CS), cz = floorDiv(spot.z, CS);
                const ch = chunks.get(cKey(cx, cz));
                if (ch) {
                    ch.vox[(spot.y * CS + mod(spot.z, CS)) * CS + mod(spot.x, CS)] = 163;
                    ch.dirty = true;
                }
            }
            return godOreSpots;
        }

        function markGodOreMined(wx, wy, wz) {
            for (const spot of godOreSpots) {
                if (spot.x === wx && spot.y === wy && spot.z === wz) {
                    spot.mined = true;
                    return true;
                }
            }
            return false;
        }

        function getRemainingGodOre() {
            return godOreSpots.filter(s => !s.mined);
        }

        function estimateGroundY(wx, wz) {
            if (dimension === 'nether') return 28;
            if (dimension === 'end') return 40;
            const bm = getBiomeAt(wx, wz, seed);
            const n = fbm(wx, wz, seed);
            if (bm === 'ocean') return WATER_Y;
            const hillAmp = bm === 'snow' ? 22 : (bm === 'badlands' ? 18 : (bm === 'swamp' ? 6 : (bm === 'desert' ? 10 : 15)));
            let h = Math.round((bm === 'swamp' ? 61 : 62) + n * hillAmp);
            if (Math.abs(wx) < 6 && Math.abs(wz) < 6 && h < WATER_Y + 2) h = WATER_Y + 2;
            return Math.max(WATER_Y + 1, Math.min(CH - 10, h + 1));
        }

        return {
            seed, dimension, chunks, edits, craters, fluidLevels, fluidQueue,
            godOreSpots, enableGodOre, markGodOreMined, getRemainingGodOre, rainbowChestSpot, villages,
            oceanZones, hauntedCastles, enableHauntedCastles, disableHauntedCastles,
            isHauntedCastlesEnabled: () => hauntedCastlesEnabled,
            getWildMechTrail: () => wildMechTrail,
            setWildMechTrail, stampWildTrailInChunk,
            isGodOreEnabled: () => godOreEnabled,
            get, set, getChunk, isChunkLoadedAt, ensureAround, getFluidLevel, stepFluids, enqueueFluidArea,
            groundHeight, estimateGroundY, isMobFloorBlock, mobColumnGround, mobStepY, findSafeMobSpot,
            getBiomeAt: (x, z) => (dimension === 'nether' ? 'nether' : (dimension === 'end' ? 'end' : getBiomeAt(x, z, seed)))
        };
    }

    // -------------------------------------------------------------------------
    // 4. FAST PER-CHUNK FACE-CULLED MESH BUILDER (OPTIMIZED FOR CH = 64!)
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

    // Reusable module-level typed scratch buffer so buildChunkMesh allocates ZERO boxed JS arrays!
    let chunkMeshScratch = new Float32Array(65536 * 6);
    function ensureChunkScratch(needed) {
        if (needed <= chunkMeshScratch.length) return;
        let cap = chunkMeshScratch.length;
        while (cap < needed) cap *= 2;
        const grown = new Float32Array(cap);
        grown.set(chunkMeshScratch);
        chunkMeshScratch = grown;
    }

    function buildChunkMesh(world, ch) {
        let outLen = 0;
        let minY = CH, maxY = 0;
        const vox = ch.vox;
        const bx = ch.cx * CS, bz = ch.cz * CS;
        const STRIDE_Y = CS * CS;
        const isOpaqueAt = (gx, gy, gz) => {
            if (gy < 0 || gy >= CH) return false;
            const lx = gx - bx, lz = gz - bz;
            let nid;
            if (lx >= 0 && lx < CS && lz >= 0 && lz < CS) nid = vox[(gy * CS + lz) * CS + lx];
            else nid = world.get(gx, gy, gz);
            if (!nid) return false;
            const nd = BLOCKS[nid];
            return Boolean(nd && !nd.transparent);
        };
        for (let y = 0; y < CH; y++) {
            const yOff = y * STRIDE_Y;
            for (let lz = 0; lz < CS; lz++) {
                const zOff = yOff + lz * CS;
                const wz = bz + lz;
                for (let lx = 0; lx < CS; lx++) {
                    const id = vox[zOff + lx];
                    if (id === 0 || id === 167) continue; // 167 = OPEN doorway (invisible gap, no mesh)
                    const def = BLOCKS[id];
                    if (!def) continue;
                    const wx = bx + lx;
                    for (let fi = 0; fi < 6; fi++) {
                        const f = FACES[fi];
                        const nxDir = f.dir[0], nyDir = f.dir[1], nzDir = f.dir[2];
                        const ny = y + nyDir;
                        if (ny < 0) continue; // Skip invisible bottom of bedrock
                        const nlx = lx + nxDir, nlz = lz + nzDir;
                        let nid;
                        if (ny >= CH) nid = 0;
                        else if (nlx >= 0 && nlx < CS && nlz >= 0 && nlz < CS) nid = vox[(ny * CS + nlz) * CS + nlx];
                        else nid = world.get(wx + nxDir, ny, wz + nzDir);

                        if (nid !== 0) {
                            const ndef = BLOCKS[nid];
                            if (ndef && (!ndef.transparent || nid === id)) continue;
                        }
                        if (y < minY) minY = y;
                        if (y + 1 > maxY) maxY = y + 1;
                        const tile = def[f.tex];
                        const tCol = tile % ATLAS_COLS;
                        const tRow = Math.floor(tile / ATLAS_COLS);
                        const u0 = (tCol + 0.015) / ATLAS_COLS;
                        const u1 = (tCol + 0.985) / ATLAS_COLS;
                        const v0 = (tRow + 0.015) / ATLAS_ROWS;
                        const v1 = (tRow + 0.985) / ATLAS_ROWS;
                        const rawLight = def.emissive ? 1.22 : (y < 36 ? f.light * (0.68 + (y / 36) * 0.32) : f.light);
                        const baseLight = id === 166 ? rawLight * 0.56 : rawLight; // 🚪 Darker rich oak wood tone (#55332a) for Oak Doors!
                        // Smooth 4-corner Minecraft Vertex Ambient Occlusion (AO) for rich crisp 3D depth!
                        const fx = wx + nxDir, fy = ny, fz = wz + nzDir;
                        let ao0 = 1, ao1 = 1, ao2 = 1, ao3 = 1;
                        if (!def.emissive && !def.transparent) {
                            for (let vi = 0; vi < 4; vi++) {
                                const p = f.v[vi];
                                const sx = p[0] ? 1 : -1, sy = p[1] ? 1 : -1, sz = p[2] ? 1 : -1;
                                let s1 = false, s2 = false, cn = false;
                                if (nyDir !== 0) {
                                    s1 = isOpaqueAt(fx + sx, fy, fz);
                                    s2 = isOpaqueAt(fx, fy, fz + sz);
                                    cn = isOpaqueAt(fx + sx, fy, fz + sz);
                                } else if (nxDir !== 0) {
                                    s1 = isOpaqueAt(fx, fy + sy, fz);
                                    s2 = isOpaqueAt(fx, fy, fz + sz);
                                    cn = isOpaqueAt(fx, fy + sy, fz + sz);
                                } else {
                                    s1 = isOpaqueAt(fx + sx, fy, fz);
                                    s2 = isOpaqueAt(fx, fy + sy, fz);
                                    cn = isOpaqueAt(fx + sx, fy + sy, fz);
                                }
                                const av = (s1 && s2) ? 0.62 : (1.0 - ((s1 ? 1 : 0) + (s2 ? 1 : 0) + (cn ? 1 : 0)) * 0.115);
                                if (vi === 0) ao0 = av; else if (vi === 1) ao1 = av; else if (vi === 2) ao2 = av; else ao3 = av;
                            }
                        }
                        const isLiquid = (id === 8 || id === 25);
                        const liquidTopH = isLiquid
                            ? (world.get(wx, y + 1, wz) === id ? 1.0 : Math.max(0.20, 0.88 - (world.getFluidLevel ? world.getFluidLevel(wx, y, wz) : 0) * 0.095))
                            : 1.0;
                        ensureChunkScratch(outLen + 36);
                        const buf = chunkMeshScratch;
                        for (let qi = 0; qi < 6; qi++) {
                            const vi = QUAD_IDX[qi];
                            const p = f.v[vi];
                            const uv = QUAD_UV[vi];
                            const yy = (isLiquid && p[1] === 1) ? y + liquidTopH : y + p[1];
                            const aov = vi === 0 ? ao0 : (vi === 1 ? ao1 : (vi === 2 ? ao2 : ao3));
                            buf[outLen++] = wx + p[0];
                            buf[outLen++] = yy;
                            buf[outLen++] = wz + p[2];
                            buf[outLen++] = uv[0] === 0 ? u0 : u1;
                            buf[outLen++] = uv[1] === 0 ? v0 : v1;
                            buf[outLen++] = baseLight * aov;
                        }
                    }
                }
            }
        }
        ch.minY = minY <= maxY ? minY : 0;
        ch.maxY = minY <= maxY ? maxY : CH;
        return chunkMeshScratch.slice(0, outLen);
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
        const maxSteps = Math.max(48, Math.ceil(maxDist * 3));
        for (let i = 0; i < maxSteps && dist <= maxDist; i++) {
            const id = world.get(x, y, z);
            if (id !== 0 && id !== 8 && id !== 25) return { hit: { x, y, z, id }, prev };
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

    // Continuous ultra-smooth Minecraft Day -> Golden Sunset -> Purple Dusk -> Starry Night -> Dawn -> Sunrise sky
    const SKY_KEYS = [
        { p: 0.00, sky: [0.47, 0.76, 0.98], light: 1.00, night: 0.00, cloud: [0.97, 0.98, 1.00], label: '☀️ Day' },
        { p: 0.34, sky: [0.50, 0.75, 0.96], light: 0.99, night: 0.00, cloud: [0.98, 0.97, 0.96], label: '☀️ Day' },
        { p: 0.42, sky: [0.80, 0.64, 0.58], light: 0.88, night: 0.16, cloud: [1.00, 0.84, 0.72], label: '🌇 Sunset' },
        { p: 0.48, sky: [0.88, 0.48, 0.34], light: 0.76, night: 0.36, cloud: [0.98, 0.66, 0.50], label: '🌇 Sunset' },
        { p: 0.54, sky: [0.46, 0.28, 0.44], light: 0.60, night: 0.64, cloud: [0.62, 0.44, 0.62], label: '🌆 Dusk' },
        { p: 0.60, sky: [0.16, 0.14, 0.28], light: 0.48, night: 0.86, cloud: [0.30, 0.30, 0.46], label: '🌆 Dusk' },
        { p: 0.65, sky: [0.04, 0.07, 0.16], light: 0.42, night: 1.00, cloud: [0.18, 0.23, 0.38], label: '🌙 Night' },
        { p: 0.82, sky: [0.04, 0.07, 0.16], light: 0.42, night: 1.00, cloud: [0.18, 0.23, 0.38], label: '🌙 Night' },
        { p: 0.88, sky: [0.24, 0.18, 0.34], light: 0.54, night: 0.72, cloud: [0.46, 0.36, 0.54], label: '🌅 Dawn' },
        { p: 0.93, sky: [0.76, 0.46, 0.42], light: 0.72, night: 0.38, cloud: [0.94, 0.68, 0.60], label: '🌅 Sunrise' },
        { p: 0.97, sky: [0.72, 0.74, 0.78], light: 0.88, night: 0.14, cloud: [0.98, 0.90, 0.84], label: '🌅 Sunrise' },
        { p: 1.00, sky: [0.47, 0.76, 0.98], light: 1.00, night: 0.00, cloud: [0.97, 0.98, 1.00], label: '☀️ Day' }
    ];

    function getSkyState(phase) {
        const p = ((phase % 1) + 1) % 1;
        let a = SKY_KEYS[0], b = SKY_KEYS[1];
        for (let i = 0; i < SKY_KEYS.length - 1; i++) {
            if (p >= SKY_KEYS[i].p && p <= SKY_KEYS[i + 1].p) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
        }
        const span = Math.max(0.0001, b.p - a.p);
        const rawT = Math.max(0, Math.min(1, (p - a.p) / span));
        const t = rawT * rawT * (3 - 2 * rawT); // smoothstep for zero abrupt transitions!
        const mix = (x, y) => x + (y - x) * t;
        const sky = [mix(a.sky[0], b.sky[0]), mix(a.sky[1], b.sky[1]), mix(a.sky[2], b.sky[2])];
        const cloud = [mix(a.cloud[0], b.cloud[0]), mix(a.cloud[1], b.cloud[1]), mix(a.cloud[2], b.cloud[2])];
        const light = mix(a.light, b.light);
        const nightFactor = mix(a.night, b.night);
        let label = '☀️ Day';
        if (p >= 0.38 && p < 0.51) label = '🌇 Sunset';
        else if (p >= 0.51 && p < 0.62) label = '🌆 Dusk';
        else if (p >= 0.62 && p < 0.85) label = '🌙 Night';
        else if (p >= 0.85 && p < 0.91) label = '🌅 Dawn';
        else if (p >= 0.91 && p < 0.99) label = '🌅 Sunrise';
        return { phase: p, sky, cloud, light, nightFactor, label };
    }

    // Export Core for automated unit tests!
    global.CubeCraftCore = {
        CS, CH, WATER_Y, CLOUD_Y, STRONGHOLD, ANCIENT_CITY, OVERWORLD_BIOMES, FLAMMABLE_BLOCKS, MAX_HEARTS, MAX_HUNGER, MAX_GOD_ORE_PER_WORLD, ATLAS_COLS, ATLAS_ROWS, ATLAS_TILES, DIFFICULTIES, BLOCKS, ITEMS, RECIPES, TIER_NAMES,
        createInfiniteWorld, buildChunkMesh, raycastVoxel, searchCreativeItems, getSkyState, getAtlasPixelColor, getBiomeAt
    };

    // -------------------------------------------------------------------------
    // 5. MAIN CUBECRAFT 3D INTERACTIVE RUNTIME
    // -------------------------------------------------------------------------
    function initCubeCraftGame() {
        const glCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft') : null;
        const hudCanvas = typeof document !== 'undefined' ? document.getElementById('canvas-cubecraft-hud') : null;
        if (!glCanvas || !hudCanvas || !Extra || !H_API) return;

        // ⚡ GPU-ACCELERATED WEBGL2 (with WebGL1 fallback): synchronized DWM-safe swapchain (desynchronized: false
        // prevents Windows laptop Intel Arc / Optimus MPO screen blinking under the stacked 2D HUD & DOM overlays!),
        // zero-copy preserveDrawingBuffer: false, VAOs, cached shader locations & 6-plane frustum culling!
        const glOpts = {
            antialias: false,
            alpha: false,
            depth: true,
            stencil: false,
            premultipliedAlpha: false,
            preserveDrawingBuffer: false,
            powerPreference: 'default',
            desynchronized: false
        };
        let gl = glCanvas.getContext('webgl2', glOpts);
        let isWebGL2 = Boolean(gl && typeof gl.createVertexArray === 'function');
        if (!gl) {
            gl = glCanvas.getContext('webgl', glOpts) || glCanvas.getContext('experimental-webgl', glOpts);
            isWebGL2 = false;
        }
        const hctx = hudCanvas.getContext('2d', { alpha: true, desynchronized: false });
        const stageWrap = glCanvas.parentElement;
        let gpuContextLost = false;
        let viewportNeedsSync = true;
        let lastFullscreenCls = Boolean(document.body && document.body.classList && document.body.classList.contains('switch-fullscreen-mode'));

        let W = hudCanvas.width || 780;
        let H = hudCanvas.height || 480;

        // Dynamic Viewport & Big Screen Resolution Sync — runs strictly inside requestAnimationFrame
        // (NEVER out-of-vsync from setTimeout/ResizeObserver!) so preserveDrawingBuffer:false never flashes!
        function syncViewportSize(forceRender = false) {
            viewportNeedsSync = false;
            if (!stageWrap) return;
            const rect = stageWrap.getBoundingClientRect();
            if (rect.width < 120 || rect.height < 80) return;
            const maxDim = (document.body && document.body.classList && document.body.classList.contains('switch-fullscreen-mode')) ? 1360 : 920;
            const scale = Math.min(1, maxDim / Math.max(rect.width, rect.height));
            const tw = Math.max(320, Math.round(rect.width * scale));
            const th = Math.max(200, Math.round(rect.height * scale));
            const changed = (Math.abs(tw - W) > 24 || Math.abs(th - H) > 24); // >24px hysteresis: scrollbars/URL-bar jiggle must not reset (flash) the GL canvas every frame
            if (changed) {
                W = tw; H = th;
                glCanvas.width = W; glCanvas.height = H;
                hudCanvas.width = W; hudCanvas.height = H;
            }
            if ((changed || forceRender) && gl && worldProg && typeof render3D === 'function' && typeof renderHUD === 'function') {
                render3D();
                renderHUD();
            }
        }
        const scheduleViewportSync = () => {
            viewportNeedsSync = true;
        };
        if (typeof ResizeObserver !== 'undefined' && stageWrap) {
            new ResizeObserver(() => { viewportNeedsSync = true; }).observe(stageWrap);
        }
        if (typeof MutationObserver !== 'undefined' && document.body) {
            new MutationObserver(() => {
                const nowFs = Boolean(document.body && document.body.classList && document.body.classList.contains('switch-fullscreen-mode'));
                if (nowFs !== lastFullscreenCls) {
                    lastFullscreenCls = nowFs;
                    viewportNeedsSync = true;
                }
            }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
        }
        window.addEventListener('resize', scheduleViewportSync);
        window.addEventListener('orientationchange', scheduleViewportSync);
        document.addEventListener('fullscreenchange', scheduleViewportSync);
        document.addEventListener('webkitfullscreenchange', scheduleViewportSync);

        let worldProg = null, colorProg = null, dynBuf = null, wireBuf = null, atlasTex = null;
        let dynVao = null, wireVao = null, vaoExt = null, vaoEnabled = false;
        let dynBufCap = 0, wireBufCap = 0;
        let wLoc = null, cLoc = null;
        let lastChunksDrawn = 0, lastChunksCulled = 0;
        const fogVec3 = new Float32Array(3);
        const vpMat16 = new Float32Array(16);
        const frustumPlanes24 = new Float32Array(24);
        let dynArr = new Float32Array(32768 * 6);
        let dynFloatLen = 0;
        let wireArr = new Float32Array(2048 * 6);
        let wireFloatLen = 0;

        function createGpuVao() {
            if (!gl) return null;
            if (isWebGL2 && typeof gl.createVertexArray === 'function') return gl.createVertexArray();
            if (vaoExt && typeof vaoExt.createVertexArrayOES === 'function') return vaoExt.createVertexArrayOES();
            return null;
        }
        function bindGpuVao(vao) {
            if (!gl || !vaoEnabled) return;
            if (isWebGL2 && typeof gl.bindVertexArray === 'function') gl.bindVertexArray(vao);
            else if (vaoExt && typeof vaoExt.bindVertexArrayOES === 'function') vaoExt.bindVertexArrayOES(vao);
        }
        function deleteGpuVao(vao) {
            if (!gl || !vao) return;
            if (isWebGL2 && typeof gl.deleteVertexArray === 'function') gl.deleteVertexArray(vao);
            else if (vaoExt && typeof vaoExt.deleteVertexArrayOES === 'function') vaoExt.deleteVertexArrayOES(vao);
        }
        function uploadChunkToGpu(ch, data) {
            if (!gl || gpuContextLost) return;
            if (!ch.vbo) ch.vbo = gl.createBuffer();
            if (vaoEnabled && !ch.vao && wLoc) {
                ch.vao = createGpuVao();
                bindGpuVao(ch.vao);
                gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
                gl.enableVertexAttribArray(wLoc.aPos);
                gl.enableVertexAttribArray(wLoc.aUv);
                gl.enableVertexAttribArray(wLoc.aLight);
                gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                gl.vertexAttribPointer(wLoc.aUv, 2, gl.FLOAT, false, 24, 12);
                gl.vertexAttribPointer(wLoc.aLight, 1, gl.FLOAT, false, 24, 20);
                bindGpuVao(null);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            ch.vertCount = data.length / 6;
            ch.dirty = false;
        }

        const atlasCanvas = buildTextureAtlasCanvas();
        function initGlResources() {
            if (!gl) return;
            if (!isWebGL2 && typeof gl.getExtension === 'function') {
                vaoExt = gl.getExtension('OES_vertex_array_object');
                gl.__cubeVaoExt = vaoExt;
            }
            vaoEnabled = Boolean(isWebGL2 || (vaoExt && typeof vaoExt.createVertexArrayOES === 'function'));
            const makeS = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
            const makeP = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, makeS(gl.VERTEX_SHADER, vs)); gl.attachShader(p, makeS(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); return p; };
            worldProg = makeP(
                `attribute vec3 aPos; attribute vec2 aUv; attribute float aLight;
                 uniform mat4 uProj; uniform mat4 uView;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() { vec4 mv = uView * vec4(aPos, 1.0); vDist = length(mv.xyz); vUv = aUv; vLight = aLight; gl_Position = uProj * mv; }`,
                `precision mediump float; uniform sampler2D uAtlas; uniform vec3 uFog; uniform float uSkyLight; uniform float uFogFar;
                 varying vec2 vUv; varying float vLight; varying float vDist;
                 void main() {
                   vec4 tex = texture2D(uAtlas, vUv);
                   if (tex.a < 0.5) discard; // 🪟 transparent glass & torch cutout centers: see straight through (no depth written)
                   float shade = min(1.24, vLight * (vLight > 1.1 ? 1.0 : uSkyLight));
                   float fFar = max(54.0, uFogFar);
                   vec3 col = mix(tex.rgb * shade, uFog, smoothstep(fFar * 0.48, fFar, vDist));
                   // Subtle in-shader filmic realism grade (replaces CSS filter over WebGL2 to prevent Windows laptop MPO blinking!)
                   float luma = dot(col, vec3(0.299, 0.587, 0.114));
                   col = mix(vec3(luma), col, 1.12);
                   col = clamp((col - 0.5) * 1.06 + 0.51, 0.0, 1.0);
                   gl_FragColor = vec4(col, 1.0);
                 }`
            );
            colorProg = makeP(
                `attribute vec3 aPos; attribute vec3 aCol; uniform mat4 uProj; uniform mat4 uView; varying vec3 vCol;
                 void main() { vCol = aCol; gl_Position = uProj * uView * vec4(aPos, 1.0); }`,
                `precision mediump float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }`
            );
            // Cache ALL WebGL uniform & attribute locations ONCE (zero driver string lookups in render3D!)
            wLoc = {
                uProj: gl.getUniformLocation(worldProg, 'uProj'),
                uView: gl.getUniformLocation(worldProg, 'uView'),
                uFog: gl.getUniformLocation(worldProg, 'uFog'),
                uSkyLight: gl.getUniformLocation(worldProg, 'uSkyLight'),
                uFogFar: gl.getUniformLocation(worldProg, 'uFogFar'),
                uAtlas: gl.getUniformLocation(worldProg, 'uAtlas'),
                aPos: gl.getAttribLocation(worldProg, 'aPos'),
                aUv: gl.getAttribLocation(worldProg, 'aUv'),
                aLight: gl.getAttribLocation(worldProg, 'aLight')
            };
            cLoc = {
                uProj: gl.getUniformLocation(colorProg, 'uProj'),
                uView: gl.getUniformLocation(colorProg, 'uView'),
                aPos: gl.getAttribLocation(colorProg, 'aPos'),
                aCol: gl.getAttribLocation(colorProg, 'aCol')
            };
            dynBuf = gl.createBuffer();
            dynBufCap = dynArr.length;
            gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
            gl.bufferData(gl.ARRAY_BUFFER, dynArr.byteLength, gl.DYNAMIC_DRAW);
            if (vaoEnabled) {
                dynVao = createGpuVao();
                bindGpuVao(dynVao);
                gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
                gl.enableVertexAttribArray(cLoc.aPos);
                gl.enableVertexAttribArray(cLoc.aCol);
                gl.vertexAttribPointer(cLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                gl.vertexAttribPointer(cLoc.aCol, 3, gl.FLOAT, false, 24, 12);
                bindGpuVao(null);
            }
            wireBuf = gl.createBuffer();
            wireBufCap = wireArr.length;
            gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
            gl.bufferData(gl.ARRAY_BUFFER, wireArr.byteLength, gl.DYNAMIC_DRAW);
            if (vaoEnabled) {
                wireVao = createGpuVao();
                bindGpuVao(wireVao);
                gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
                gl.enableVertexAttribArray(cLoc.aPos);
                gl.enableVertexAttribArray(cLoc.aCol);
                gl.vertexAttribPointer(cLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                gl.vertexAttribPointer(cLoc.aCol, 3, gl.FLOAT, false, 24, 12);
                bindGpuVao(null);
            }
            atlasTex = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, atlasTex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.enable(gl.DEPTH_TEST);
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.BACK);
        }
        initGlResources();
        if (typeof glCanvas.addEventListener === 'function') {
            glCanvas.addEventListener('webglcontextlost', (e) => {
                if (e && e.preventDefault) e.preventDefault();
                gpuContextLost = true;
            }, false);
            glCanvas.addEventListener('webglcontextrestored', () => {
                gpuContextLost = false;
                initGlResources();
                for (const dimW of [worlds.overworld, worlds.nether, worlds.end]) {
                    if (!dimW || !dimW.chunks) continue;
                    for (const ch of dimW.chunks.values()) {
                        ch.vbo = null;
                        ch.vao = null;
                        ch.dirty = true;
                    }
                }
                viewportNeedsSync = true;
            }, false);
        }

        // Player & Game State
        let active = false, paused = false;
        let mode = 'survival';
        let difficulty = 'normal';
        try {
            const savedDiff = localStorage.getItem(DIFF_KEY);
            if (savedDiff && DIFFICULTIES[savedDiff]) difficulty = savedDiff;
        } catch (_) {}
        let bossBarsVisible = true;
        try { bossBarsVisible = localStorage.getItem('cube_cc_bossbars_visible') !== '0'; } catch (_) {}
        let kingCastleId = -1, kingGuardT = 0, kingPopupT = 0; // 👑 set by standing on a Haunted Castle's very middle
        let dayPhase = 0.16, skyTargetPhase = null, isNight = false, flyMode = false, godMode = false;
        let selectedSlot = 0;
        let blocksMined = 0, blocksPlaced = 0, diamondsFound = 0, craftedCount = 0;
        let hearts = MAX_HEARTS, hunger = MAX_HUNGER, air = 10, armor = 0;
        let equippedArmor = { helmet: null, chestplate: null, leggings: null, boots: null };
        const TITAN_MECH_MAX_HP = 150000; // 100x stronger hull (150,000 HP — same 70-block size!)
        const BABY_MECH_START_HP = 45000; // 100x stronger Baby Mech (45,000 -> 150,000 HP as it grows!)
        const OP_COST = 999999;           // Costs 999,999 Arcade Coins to unlock OP Mode!
        const OP_MULT = 1e18;             // 1,000,000,000,000,000,000x OP power multiplier!
        // 👑 OP ownership follows your ARCADE ACCOUNT (cube_cubecraft_op_owned is a synced profile key):
        // buy OP once on any phone, sign in on another phone, and OP is already yours — never buy twice!
        const OP_OWNED_KEY = 'cube_cubecraft_op_owned';
        const OP_OWNED_LEGACY_KEY = 'cube_cubecraft_op_owned_v1'; // old device-only key (migrated automatically!)
        let opOwned = false;
        try { opOwned = localStorage.getItem(OP_OWNED_KEY) === '1' || localStorage.getItem(OP_OWNED_LEGACY_KEY) === '1'; } catch (_) {}
        function refreshOpOwnershipFromAccount() {
            if (opOwned) return true;
            try {
                if (localStorage.getItem(OP_OWNED_KEY) === '1' || localStorage.getItem(OP_OWNED_LEGACY_KEY) === '1') {
                    opOwned = true;
                    try { localStorage.setItem(OP_OWNED_KEY, '1'); } catch (_) {} // migrate + sync to account profile!
                    return true;
                }
            } catch (_) {}
            return opOwned;
        }
        let opMode = false;
        const GODZILLA_MAX_HP = TITAN_MECH_MAX_HP * 10; // 🦖 Godzilla = 10× stronger (1,500,000 HP)!
        const GODZILLA_LASER_DMG = 5000000;        // ⚡ Atomic Mouth Laser = EXACT same 5,000,000 DMG & 100,000× TNT blast power as Mech Missile!
        const GODZILLA_LASER_TNT = 100000;
        const HORROR_BOSS_MAX_HP = 1500;           // ☠️ Terrifying Castle Horror Boss (guards every Haunted Castle!)
        const HORROR_BOSS_NAMES = ['👁️ THE NIGHTMARE REAPER', '🩸 THE DREAD PHANTOM', '☠️ THE HOLLOW KING'];
        // ☠️ ONE giant Horror Boss guards each Haunted Castle (in its throne hall) — no more boss per layer spam!
        const HORROR_LAYER_BOSSES = [
            { layer: 'main', title: '🩸 THE DREAD PHANTOM', height: 18, hp: 45000, dmgMul: 2.6 }
        ];
        const KRAKEN_MAX_HP = 500;                 // 🦑 Super powerful Ocean Kraken (only spawns in Haunted or God Mode!)
        const KRAKEN_WRAP_TICK_SEC = 0.45;         // Tentacle wrap crushes prey health VERY fast!
        const KRAKEN_WRAP_PLAYER_DMG = 1.5;        // 1.5 ❤️ every 0.45s (~3.3 ❤️/sec!)
        const KRAKEN_WRAP_MOB_DPS = 18;            // Rapidly drains wrapped mob prey HP!
        const STRONG_MOB_TYPES = new Set(['warden', 'wither', 'dragon', 'wither_skeleton', 'blaze', 'enderman', 'creeper', 'piglin', 'godzilla', 'kraken', 'horror_boss', 'horror_spider', 'door_watcher']);
        const CREATIVE_STEALTH_TYPES = new Set(['zombie', 'skeleton', 'creeper', 'spider', 'blaze', 'wither', 'enderman', 'piglin', 'wither_skeleton', 'ghost', 'horror_boss', 'horror_spider', 'kraken', 'godzilla', 'warden', 'chicken_jockey', 'door_watcher']);
        let lastGodzillaLaserTnt = 0;
        let lastGodzillaLaserDmg = 0;
        let lastGodzillaLaserBlocksBlasted = 0;
        let godzillaLaserCount = 0;
        let krakenWrappedBy = null;                // Kraken mob currently wrapping the player in its tentacles!
        let spiderWebbedBy = null;                 // Horror Spider Mother currently reeling the player into her mouth!
        let krakenStruggleCount = 0;
        let krakenGrabImmunity = 0;
        let krakenSyncT = 1.5;
        let krakenWrapCount = 0;
        let titanMech = null;   // Primary Follower 70-block cloud-reaching God Mode Titan Mech Bot (150,000 HP)!
        let wildMech = null;    // Wild Titan Mech in a random distant spot (does NOT follow until bred with God Ore!)
        let babyMech = null;    // Baby Little Mech born from breeding with God Ore — grows up over 10 real minutes, all 3 protect you!
        let summonedMech = null; // Bonus Mech spawned by placing 10 God Ore blocks in a line on the ground!
        let godOreFoundCount = 0;
        let mechBreedCount = 0;
        let godOreLineSpawnCount = 0;
        let animalBreedCount = 0;      // 🐮 Total animal babies bred with Wheat!
        let babyAnimalBornCount = 0;   // 🍼 Total animal babies ever born this world!
        let animalBreedReadyAt = 0;    // 📅 Real timestamp when animals can breed again (1 real day after a baby!)
        let mechBreedReadyAt = 0;      // 📅 Real timestamp when Titan Mechs can breed again (1 real day after a Baby Mech!)
        let rainbowChestOpened = false; // 🌈 One buried Rainbow Sword chest per world — opened only once ever!
        let hauntedMode = false; // 👻 Haunted Mode: scary ghosts, dark tricks & disgusting gooey surprises!
        let hauntedSyncT = 0;
        let hauntedMsgT = 0;
        // 🚪👻 DOOR KNOCK EVENT: knock -> open to nothing -> knock again -> scary dude stares 2s -> chases!
        let doorKnockStage = 0; // 0 idle, 1 knocked, 2 opened-nothing, 3 knocked again, 4 staring, 5 chasing
        let doorKnockTimer = 0;
        let doorKnockCooldown = 25;
        let doorKnockKey = null;
        let doorKnockPos = null;
        let doorWatcher = null;
        const doorKnockDoneHouses = new Set();
        let mechDestroyed = false;
        let ridingMech = false; // Pilot ANY friendly Titan Mech (Follower, Partner, or Baby/Grown) from its head cockpit!
        let riddenMech = null;  // Exact Mech object currently being piloted (titanMech, wildMech, or babyMech)
        let mechLaserCutMode = false; // Cockpit Laser Eyes touch-to-cut-in-ruins toggle!
        let mechShieldActiveTimer = 0; // Active energy shield blocking ALL attacks!
        let mechShieldReloadTimer = 0; // 2.0s shield reload timer after active block!
        let mechShieldBlocksCount = 0;
        let mechDashTimer = 0;         // Supersonic turbo Mech Dash burst!
        let mechDashCd = 0;
        let mechDashDir = { x: 0, z: -1 };
        let mechDashCount = 0;
        let lastLaserRuinBlocksCut = 0;
        let lastMechDeathExplosionTnt = 0;
        let lastMechDeathBlocksBlasted = 0;
        let bedrockMissileHits = 0;
        let bedrockExplodedCount = 0;
        let lastBedrockBlocksExploded = 0;
        let mechFootprintCount = 0;
        let lastFootprintBlocks = 0;
        let pendingCraterJobs = []; // Time-sliced chunk carving queue for lag-free 60fps missile blasts!
        let nukeFlashTimer = 0;
        let mechBeams = [];      // Active 3D glowing sky-splitting plasma beams & laser eyes from the Titan Mech!
        let mechMissiles = [];   // Active 3D 100,000x-TNT Titan Mech Omega-Nuke missiles!
        let mechExplosions = []; // Active 3D expanding nuclear fireballs & plasma shockwave rings!
        let cameraShake = 0;     // Dynamic screen shake on mega blasts & orbital strikes!
        // Online 2P-4P Shared World Multiplayer State (CubeJoin Battle-style Host / Join!)
        let onlineActive = false, onlineRole = 'none', onlineSlot = 0, onlineSeedApplied = null;
        let onlineRoster = [];
        let remotePlayers = Object.create(null);
        let onlineEditLog = [];
        let onlineEditSeq = 0;
        let guestAppliedSeq = 0;
        let guestAppliedCraters = 0;
        let pendingGuestEdits = [];
        let guestLocalSeq = 0;
        const hostAppliedGuestSeq = Object.create(null);

        function opPow(base) { return opMode ? (base * OP_MULT) : base; }
        function getEffectiveMechMaxHp(isBabyStart = false) {
            const base = isBabyStart ? BABY_MECH_START_HP : TITAN_MECH_MAX_HP;
            return opMode ? (base * OP_MULT) : base;
        }
        function getEffectiveGodzillaMaxHp() {
            return opMode ? (GODZILLA_MAX_HP * OP_MULT) : GODZILLA_MAX_HP;
        }
        function formatBigNum(n) {
            if (!Number.isFinite(n)) return '∞';
            if (Math.abs(n) >= 1e12) {
                const exp = Math.floor(Math.log10(Math.abs(n)));
                const mant = n / Math.pow(10, exp);
                return `${mant.toFixed(1)}×10^${exp}`;
            }
            return Math.round(n).toLocaleString();
        }
        // Real-time breed cooldown text: "23h 12m" / "45m" / "30s" until the next baby may be bred!
        function formatBreedWait(ms) {
            const s = Math.max(0, Math.ceil(ms / 1000));
            if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
            if (s >= 60) return `${Math.floor(s / 60)}m ${s % 60}s`;
            return `${s}s`;
        }
        function getGlobalCoins() {
            if (typeof global.getArcadeCoins === 'function') return global.getArcadeCoins();
            try {
                const raw = localStorage.getItem('cube_arcade_coins');
                const v = raw === null ? 100 : parseInt(raw, 10);
                return Number.isFinite(v) ? Math.max(0, v) : 100;
            } catch (_) { return 100; }
        }
        function spendGlobalCoins(amt) {
            if (typeof global.spendArcadeCoins === 'function') return global.spendArcadeCoins(amt);
            const cur = getGlobalCoins();
            if (cur < amt) return false;
            try { localStorage.setItem('cube_arcade_coins', String(cur - amt)); } catch (_) {}
            return true;
        }
        function toggleOpMode(forceState) {
            refreshOpOwnershipFromAccount(); // account-bought OP on another device counts — no second purchase!
            if (!opOwned) {
                const cur = getGlobalCoins();
                if (cur < OP_COST) {
                    playCraftSfx('hit');
                    const need = OP_COST - cur;
                    addPopup(`👑 OP MODE costs 999,999 💰! You have ${cur.toLocaleString()} 💰 (need ${need.toLocaleString()} more)!`, '#fde047');
                    announceStatus(`👑 OP Mode costs 999,999 coins! You currently have ${cur.toLocaleString()} coins.`);
                    syncHUD();
                    return false;
                }
                if (!spendGlobalCoins(OP_COST)) return false;
                opOwned = true;
                try { localStorage.setItem(OP_OWNED_KEY, '1'); } catch (_) {}
                opMode = true;
            } else {
                opMode = typeof forceState === 'boolean' ? forceState : !opMode;
            }
            // Scale existing Titan Mechs cleanly between normal 150,000 HP and OP 1.5e23 HP (EXACT same 70-block size!)
            for (const tm of getAllTitanMechs()) {
                const frac = tm.maxHp > 0 ? Math.max(0.01, Math.min(1, tm.hp / tm.maxHp)) : 1;
                const baseMax = tm.role === 'baby' && !tm.grown
                    ? Math.round(BABY_MECH_START_HP + (TITAN_MECH_MAX_HP - BABY_MECH_START_HP) * (tm.growth || 0))
                    : TITAN_MECH_MAX_HP;
                tm.maxHp = opMode ? (baseMax * OP_MULT) : baseMax;
                tm.hp = opMode ? tm.maxHp : Math.max(1, Math.round(tm.maxHp * frac));
            }
            // Also scale existing Godzillas cleanly between 1,500,000 HP and OP 1.5e24 HP!
            for (const gm of mobs) {
                if (gm && gm.type === 'godzilla') {
                    const frac = gm.maxHp > 0 ? Math.max(0.01, Math.min(1, gm.hp / gm.maxHp)) : 1;
                    gm.maxHp = getEffectiveGodzillaMaxHp();
                    gm.hp = opMode ? gm.maxHp : Math.max(1, Math.round(gm.maxHp * frac));
                }
            }
            if (opMode) {
                hearts = MAX_HEARTS; hunger = MAX_HUNGER; air = 10;
                playCraftSfx('levelup');
                playCraftSfx('diamond');
                spawnBreakParticles('#fde047', 34);
                spawnBreakParticles('#ec4899', 28);
                spawnBreakParticles('#22d3ee', 28);
                addPopup('👑🌈 OP MODE ON! ALL WEAPONS & STUFF 1,000,000,000,000,000,000× BETTER! MECH EYES GO RAINBOW!', '#fde047');
                announceStatus('👑🌈 OP MODE UNLOCKED & ACTIVE! All weapons, tools, mining, Mech health & attacks are 1,000,000,000,000,000,000× stronger — and every Titan Mech eye turns RAINBOW!');
            } else {
                playCraftSfx('place');
                addPopup('👑 OP Mode OFF (Owned — Mech eyes back to crimson visor!)', '#cbd5e1');
                announceStatus('👑 OP Mode turned OFF. You still own OP Mode permanently!');
            }
            syncHUD();
            render3D(); renderHUD();
            return opMode;
        }
        function recordOnlineBlockEdit(bx, by, bz, id) {
            if (!onlineActive) return;
            if (onlineRole === 'host') {
                onlineEditSeq++;
                onlineEditLog.push([onlineEditSeq, bx, by, bz, id]);
                if (onlineEditLog.length > 200) onlineEditLog.shift();
            } else if (onlineRole === 'guest') {
                guestLocalSeq++;
                pendingGuestEdits.push([guestLocalSeq, bx, by, bz, id]);
                if (pendingGuestEdits.length > 80) pendingGuestEdits.shift();
            }
        }
        let mechLaserExplodeMode = 'auto'; // 'auto' (Mech decides!) | 'on' (always explode) | 'off' (never explode)
        let lastLaserExploded = false;
        let lastMissileBlocksBlasted = 0;
        let lastBladeBlocksCut = 0;
        let mechStompCount = 0;
        let stompCd = 0;
        let scannerAlertTimer = 0;
        let scannerBeepCd = 0;
        let scannerCooldown = 0;
        let scannerTarget = null;
        let hoveredMechPart = null;
        let hoveredMechObj = null;
        const pistonState = new Map();   // "x,y,z" -> { dx, dy, dz, extended, sticky }
        const spawnerConfig = new Map(); // "x,y,z" -> { mobType, timer }
        let spawnerScanT = 0;
        const ARMOR_SLOTS = [
            { id: 'helmet',     label: 'Helmet',     icon: '🪖' },
            { id: 'chestplate', label: 'Chestplate', icon: '🦺' },
            { id: 'leggings',   label: 'Leggings',   icon: '👖' },
            { id: 'boots',      label: 'Boots',      icon: '🥾' }
        ];
        const SPAWNER_MOBS = ['zombie', 'skeleton', 'creeper', 'wither_skeleton', 'piglin', 'blaze', 'wolf', 'pig'];

        function recomputeArmor() {
            let pts = 0;
            for (const s of ARMOR_SLOTS) {
                const k = equippedArmor[s.id];
                if (k && ITEMS[k] && ITEMS[k].armor) pts += ITEMS[k].armor;
            }
            armor = Math.min(20, pts);
            return armor;
        }

        function isWearingGoldArmor() {
            for (const s of ARMOR_SLOTS) {
                const k = equippedArmor[s.id];
                if (k && ITEMS[k] && ITEMS[k].armorTier === 'gold') return true;
            }
            return false;
        }

        function equipArmorPiece(itemKey, consumeFromInv = true) {
            const it = ITEMS[itemKey];
            if (!it || !it.armor) return false;
            const slot = it.armorSlot || 'chestplate';
            if (consumeFromInv && mode === 'survival') {
                if (!consumeItem(itemKey, 1)) return false;
            }
            const prev = equippedArmor[slot];
            if (prev && prev !== itemKey && mode === 'survival') {
                addItem(prev, 1);
            }
            equippedArmor[slot] = itemKey;
            recomputeArmor();
            playCraftSfx('levelup');
            const goldNote = it.armorTier === 'gold' ? ' (Nether Piglins stay friendly!)' : '';
            announceStatus(`${it.icon} Wearing ${it.name}! Total Armor: ${armor}/20 🛡️${goldNote}`);
            addPopup(`${it.icon} WORE ${it.name.toUpperCase()}! 🛡️ ${armor}/20`, it.color || '#38bdf8');
            syncHUD();
            return true;
        }

        function unequipArmorSlot(slot) {
            const cur = equippedArmor[slot];
            if (!cur) return false;
            equippedArmor[slot] = null;
            if (mode === 'survival') addItem(cur, 1);
            recomputeArmor();
            playCraftSfx('place');
            const it = ITEMS[cur];
            announceStatus(`🎒 Removed ${it ? it.name : cur} back to Inventory. Armor: ${armor}/20 🛡️`);
            addPopup(`🎒 Unequipped ${it ? it.icon + ' ' + it.name : slot}`, '#cbd5e1');
            syncHUD();
            return true;
        }
        let xp = 0, xpLevel = 0, hungerDrainT = 0;
        let homePos = null; // { x, y, z } custom Bed spawn point!
        let weather = 'clear', weatherTimer = 95;
        let hurtCd = 0, hurtFlash = 0, regenTimer = 0, handSwing = 0, elapsed = 0;
        let walkBob = 0, footstepCd = 0, fallPeakY = WATER_Y + 8, airDrainT = 0;
        let portalCooldown = 0, waterTickT = 0, lavaTickT = 0;
        const DOUBLE_JUMP_MS = 380;
        let lastSpaceTap = 0, lastWTap = 0, sprinting = false, fovCur = 68;
        let lastJumpBtnTap = 0, lastJumpBtnDownAt = 0, lastJumpBtnUpAt = 0;

        // Rock-solid Jump, Creative Double-Click Fly, Direct-Pointer Mining & Animal Hit state
        let coyoteTimer = 0, jumpBufferTimer = 0, jumpBtnHeld = false, flyDownBtnHeld = false, mineBtnHeld = false;
        let mineAimPt = null, hoveredMob = null;
        let miningTargetKey = '', miningTargetBlock = null, miningProgress = 0, miningDecayGrace = 0;
        function clearMiningCracks() {
            miningProgress = 0;
            miningTargetBlock = null;
            miningTargetKey = '';
            miningDecayGrace = 0;
        }

        // Survival & Creative Inventories (Survival starts 100% EMPTY!)
        let inv = Object.create(null);
        let survivalHotbar = new Array(9).fill(null);
        let creativeHotbar = CREATIVE_DEFAULT_HOTBAR.slice();

        function resetSurvivalInventory() {
            inv = Object.create(null);
            survivalHotbar = new Array(9).fill(null);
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
            return mode === 'creative' ? creativeHotbar : survivalHotbar;
        }

        function getHeldItemKey() {
            return activeHotbarList()[selectedSlot] || null;
        }

        function getHeldToolInfo() {
            const k = getHeldItemKey();
            const it = k ? ITEMS[k] : null;
            // 🌈⚔️ Rainbow Sword ALWAYS keeps its true 15,000 DMG (never overridden by God/Creative caps)!
            if (it && it.rainbowSword) return { toolType: 'sword', tier: 5, speed: it.speed || 1.6, dmg: it.dmg || 15000 };
            if (godMode) return { toolType: 'pick', tier: 4, speed: 9.0, dmg: 50 };
            if (mode === 'creative') return { toolType: 'pick', tier: 4, speed: 4.0, dmg: 9 };
            if (!it || !it.toolType) return { toolType: 'hand', tier: 0, speed: 1.0, dmg: 1 };
            return { toolType: it.toolType, tier: it.tier || 0, speed: it.speed || 1.0, dmg: it.dmg || 1 };
        }

        let dimension = 'overworld'; // 'overworld' | 'nether' | 'end'
        let worlds = { overworld: createInfiniteWorld(2026, 'overworld'), nether: null, end: null };
        let world = worlds.overworld;
        let overworldReturnPos = null;
        let player = { x: 0.5, y: WATER_Y + 6 + 0.001, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: -0.78, pitch: -0.14, grounded: true, ridingSpider: null };
        let targetHit = null;
        let mobs = [];
        let arrows = [];     // 3D flying arrows { x, y, z, vx, vy, vz, owner: 'player'|'skeleton', dmg, life }
        let enderProjs = []; // 3D thrown Ender Pearls & floating Eyes of Ender!
        let primedTnts = []; // { x, y, z, fuse, maxFuse }
        const popups = [];
        const breakParts = [];
        const keys = Object.create(null);
        let lookDrag = { active: false, id: null, lx: 0, ly: 0, moved: false };
        let moveJoy = { active: false, id: null, sx: 0, sy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };
        let dpadInput = { fwd: 0, str: 0 };
        let tapPending = null; // { id, pt, hit, holdTime, armedMine }

        // Web Audio SFX (including sizzling fuse & booming TNT explosion!)
        let localAc = null;
        function playCraftSfx(kind) {
            try {
                if (typeof global.soundEnabled !== 'undefined' && !global.soundEnabled) return;
                const ac = (typeof global.getAudioContext === 'function' ? global.getAudioContext() : null) || localAc || (localAc = new (global.AudioContext || global.webkitAudioContext)());
                if (!ac) return;
                if (ac.state === 'suspended') ac.resume().catch(() => {});
                const t = ac.currentTime;
                if (kind === 'knock') {
                    // 🚪🚪🚪 Three dull wooden KNOCKS on a door (knock... knock... knock!)
                    const ko = ac.createOscillator(), kg = ac.createGain();
                    ko.type = 'triangle';
                    kg.gain.setValueAtTime(0.001, t);
                    for (const off of [0, 0.19, 0.38]) {
                        ko.frequency.setValueAtTime(155, t + off);
                        ko.frequency.exponentialRampToValueAtTime(62, t + off + 0.08);
                        kg.gain.setValueAtTime(0.001, t + off);
                        kg.gain.setValueAtTime(0.36, t + off + 0.012);
                        kg.gain.exponentialRampToValueAtTime(0.001, t + off + 0.10);
                    }
                    ko.connect(kg); kg.connect(ac.destination);
                    ko.start(t); ko.stop(t + 0.55);
                    return;
                }
                if (kind === 'boom') {
                    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.55), ac.sampleRate);
                    const ch = buf.getChannelData(0);
                    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 1.5);
                    const src = ac.createBufferSource(); src.buffer = buf;
                    const filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.setValueAtTime(340, t); filt.frequency.exponentialRampToValueAtTime(55, t + 0.5);
                    const g = ac.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
                    src.connect(filt); filt.connect(g); g.connect(ac.destination); src.start(t);
                    return;
                }
                const osc = ac.createOscillator(), g = ac.createGain();
                if (kind === 'hit') { osc.type = 'triangle'; osc.frequency.setValueAtTime(160, t); osc.frequency.exponentialRampToValueAtTime(90, t + 0.05); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); }
                else if (kind === 'mine') { osc.type = 'square'; osc.frequency.setValueAtTime(210, t); osc.frequency.exponentialRampToValueAtTime(70, t + 0.09); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.10); }
                else if (kind === 'place') { osc.type = 'triangle'; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(390, t + 0.08); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); }
                else if (kind === 'craft') { osc.type = 'triangle'; osc.frequency.setValueAtTime(523, t); osc.frequency.exponentialRampToValueAtTime(1046, t + 0.16); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); }
                else if (kind === 'diamond') { osc.type = 'sine'; osc.frequency.setValueAtTime(880, t); osc.frequency.exponentialRampToValueAtTime(1320, t + 0.2); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); }
                else if (kind === 'jump') { osc.type = 'sine'; osc.frequency.setValueAtTime(220, t); osc.frequency.exponentialRampToValueAtTime(380, t + 0.09); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.10); }
                else if (kind === 'animal_hit') { osc.type = 'triangle'; osc.frequency.setValueAtTime(320, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.11); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); }
                else if (kind === 'fuse' || kind === 'hiss') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(620, t); osc.frequency.linearRampToValueAtTime(1180, t + 0.16); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); }
                else if (kind === 'xp') { osc.type = 'sine'; osc.frequency.setValueAtTime(980, t); osc.frequency.exponentialRampToValueAtTime(1480, t + 0.11); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); }
                else if (kind === 'levelup') { osc.type = 'triangle'; osc.frequency.setValueAtTime(523, t); osc.frequency.setValueAtTime(659, t + 0.08); osc.frequency.setValueAtTime(1046, t + 0.16); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); }
                else if (kind === 'bow') { osc.type = 'triangle'; osc.frequency.setValueAtTime(440, t); osc.frequency.exponentialRampToValueAtTime(160, t + 0.12); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); }
                else if (kind === 'step') { osc.type = 'triangle'; osc.frequency.setValueAtTime(115, t); osc.frequency.exponentialRampToValueAtTime(75, t + 0.04); g.gain.setValueAtTime(0.028, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045); }
                else if (kind === 'portal') { osc.type = 'sine'; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(740, t + 0.28); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.30); }
                else if (kind === 'tame') { osc.type = 'sine'; osc.frequency.setValueAtTime(587, t); osc.frequency.setValueAtTime(880, t + 0.09); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); }
                else if (kind === 'piston') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(140, t); osc.frequency.linearRampToValueAtTime(260, t + 0.09); osc.frequency.exponentialRampToValueAtTime(85, t + 0.18); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.20); }
                else if (kind === 'laser') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(920, t); osc.frequency.exponentialRampToValueAtTime(110, t + 0.32); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); }
                else if (kind === 'scanner') { osc.type = 'square'; osc.frequency.setValueAtTime(980, t); osc.frequency.setValueAtTime(1420, t + 0.08); osc.frequency.setValueAtTime(980, t + 0.16); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); }
                else if (kind === 'slash') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(1280, t); osc.frequency.exponentialRampToValueAtTime(190, t + 0.22); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); }
                else if (kind === 'dooropen') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(170, t); osc.frequency.linearRampToValueAtTime(430, t + 0.16); g.gain.setValueAtTime(0.055, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.20); }
                else if (kind === 'doorclose') { osc.type = 'triangle'; osc.frequency.setValueAtTime(420, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.12); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); }
                else if (kind === 'scare') { osc.type = 'triangle'; osc.frequency.setValueAtTime(392, t); osc.frequency.exponentialRampToValueAtTime(185, t + 0.45); g.gain.setValueAtTime(0.13, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.50); }
                else if (kind === 'mount') { osc.type = 'triangle'; osc.frequency.setValueAtTime(260, t); osc.frequency.exponentialRampToValueAtTime(520, t + 0.12); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); }
                else if (kind === 'dismount') { osc.type = 'triangle'; osc.frequency.setValueAtTime(420, t); osc.frequency.exponentialRampToValueAtTime(210, t + 0.11); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); }
                else { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(150, t); osc.frequency.exponentialRampToValueAtTime(52, t + 0.18); g.gain.setValueAtTime(0.10, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.20); }
                osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t + 0.35);
            } catch (_) {}
        }

        function xpNeededForLevel(lv) { return 20 + lv * 12; }

        function awardXP(amount) {
            if (!amount || amount <= 0) return;
            xp += amount;
            let leveled = false;
            while (xp >= xpNeededForLevel(xpLevel)) {
                xp -= xpNeededForLevel(xpLevel);
                xpLevel++;
                leveled = true;
            }
            if (leveled) {
                playCraftSfx('levelup');
                H_API.safeCoins(5, `CubeCraft Level ${xpLevel}!`, 'cubecraft', true);
                addPopup(`✨ LEVEL UP! Lv ${xpLevel} (+5 💰)`, '#86efac');
            } else {
                playCraftSfx('xp');
            }
        }

        function getRespawnPoint() {
            if (homePos) {
                const gy = world.groundHeight(homePos.x, homePos.z);
                return { x: homePos.x, y: Math.max(homePos.y, gy) + 0.001, z: homePos.z };
            }
            return { x: 0.5, y: world.groundHeight(0.5, 0.5) + 0.001, z: 0.5 };
        }

        function damagePlayer(rawDmg, msg, ignoreArmor = false) {
            if (godMode || opMode || mode !== 'survival' || rawDmg <= 0) return;
            const reduction = ignoreArmor ? 0 : Math.min(0.80, armor * 0.04);
            const eff = Math.max(0.5, Math.round(rawDmg * (1 - reduction) * 2) / 2);
            hurtFlash = 0.42;
            hearts = Math.max(0, Math.round((hearts - eff) * 2) / 2);
            playCraftSfx('hurt');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('warning');
            const dmgStr = eff === 0.5 ? '½' : String(eff);
            addPopup(`${msg} -${dmgStr} ❤️`, '#fb7185');
            if (hearts <= 0) {
                hearts = MAX_HEARTS;
                hunger = MAX_HUNGER;
                air = 10;
                clearKrakenWrap();
                spiderWebbedBy = null;
                const sp = getRespawnPoint();
                player.x = sp.x; player.y = sp.y; player.z = sp.z;
                player.vy = 0; fallPeakY = sp.y;
                for (const wm of mobs) if (wm.type === 'wolf') wm.angry = false;
                addPopup(homePos ? '🛏️ RESPAWNED AT YOUR BED!' : '🏠 RESPAWNED AT SPAWN HILLS!', '#38bdf8');
            }
            syncHUD();
        }

        function releaseWorldVBOs(w) {
            if (!w || !gl) return;
            for (const ch of w.chunks.values()) {
                if (ch.vbo) { gl.deleteBuffer(ch.vbo); ch.vbo = null; }
                if (ch.vao) { deleteGpuVao(ch.vao); ch.vao = null; }
                ch.dirty = true;
            }
        }

        function travelToDimension(targetDim) {
            const dest = (targetDim === 'nether' || targetDim === 'end') ? targetDim : 'overworld';
            if (dest === dimension) return false;
            if (dimension === 'overworld') {
                overworldReturnPos = { x: player.x, y: player.y, z: player.z };
            }
            releaseWorldVBOs(world);
            const baseSeed = worlds.overworld ? worlds.overworld.seed : world.seed;
            if (!worlds[dest]) {
                const off = dest === 'nether' ? 666 : (dest === 'end' ? 999 : 0);
                worlds[dest] = createInfiniteWorld(baseSeed + off, dest);
            }
            dimension = dest;
            world = worlds[dest];
            primedTnts = [];
            arrows = [];
            enderProjs = [];
            clearKrakenWrap();
            clearMiningCracks();
            portalCooldown = 2.6;

            let tx = 0.5, ty = WATER_Y + 4, tz = 0.5;
            if (dest === 'nether') {
                tx = 0.5; tz = 2.5;
                world.ensureAround(tx, tz, gl, 25);
                ty = 28.001;
            } else if (dest === 'end') {
                tx = 0.5; tz = 10.5;
                world.ensureAround(tx, tz, gl, 25);
                ty = world.groundHeight(tx, tz) + 0.001;
                player.yaw = 0; player.pitch = 0.10;
            } else {
                const ret = overworldReturnPos || getRespawnPoint();
                tx = ret.x; tz = ret.z + 2.2;
                world.ensureAround(tx, tz, gl, 25);
                ty = Math.max(2.001, world.get(Math.floor(tx), Math.floor(ret.y), Math.floor(tz)) === 0 ? ret.y : world.groundHeight(tx, tz) + 0.001);
            }
            player.x = tx; player.y = ty; player.z = tz;
            player.vy = 0; fallPeakY = ty;

            // Spawn dimension-appropriate mobs!
            mobs = [];
            if (dest === 'overworld') {
                spawnMobsAround(player.x, player.z);
            } else if (dest === 'nether') {
                const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
                const hpBase = Math.max(6, diff.hp || 6);
                // Authentic Nether population: Wither Skeletons, Piglins, Blazes & Skeletons (Endermen stay in The End!)
                const netherPool = ['wither_skeleton', 'wither_skeleton', 'wither_skeleton', 'piglin', 'piglin', 'piglin', 'blaze', 'blaze', 'blaze', 'skeleton', 'skeleton'];
                for (let i = 0; i < netherPool.length; i++) {
                    const a = (i / netherPool.length) * Math.PI * 2 + 0.35;
                    const spot = world.findSafeMobSpot(player.x, player.z, 8, 20, a);
                    const nType = netherPool[i];
                    const nHp = nType === 'wither_skeleton' ? 10 : (nType === 'blaze' ? 8 : (nType === 'piglin' ? 7 : hpBase));
                    mobs.push({ type: nType, x: spot.x, y: nType === 'blaze' ? spot.y + 1.8 : spot.y, z: spot.z, yaw: a, hp: nHp, timer: 0, hurt: 0, fuse: 0, shootCd: 1.8, tpCd: 0, hoverBaseY: spot.y });
                }
            } else if (dest === 'end') {
                // Iconic End Realm: Ender Dragon + a BUNCH of Endermen (10) ONLY in The End!
                mobs.push({ type: 'dragon', x: 0.5, y: 53, z: -10, yaw: 0, orbitAng: 0, hp: 40, maxHp: 40, timer: 0, hurt: 0, shootCd: 3.0 });
                for (let i = 0; i < 10; i++) {
                    const a = (i / 10) * Math.PI * 2 + 0.25;
                    const spot = world.findSafeMobSpot(0.5, 0.5, 5.0, 17.5, a);
                    mobs.push({ type: 'enderman', x: spot.x, y: spot.y, z: spot.z, yaw: a + Math.PI, hp: 12, timer: 1.5 + (i % 3), hurt: 0, provoked: false, tpCd: 0 });
                }
            }
            if (godMode) summonTitanMech();

            playCraftSfx('portal');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
            if (dest === 'nether') {
                spawnBreakParticles('#c084fc', 24);
                addPopup('🔥 ENTERED THE NETHER!', '#f97316');
                announceStatus('🔥 Welcome to The Nether! Watch out for Lava seas, Skeletons & Creepers! Step back in the portal to return!');
            } else if (dest === 'end') {
                spawnBreakParticles('#22c55e', 24);
                addPopup('🌌 ENTERED THE END! ENDER DRAGON AWAITS!', '#c084fc');
                announceStatus('🌌 You entered The End! Defeat the Ender Dragon or step in the central Exit Portal to return!');
            } else {
                spawnBreakParticles('#38bdf8', 22);
                addPopup('🌍 RETURNED TO THE OVERWORLD!', '#4ade80');
                announceStatus('🌍 Returned safely to the Overworld!');
            }
            syncHUD();
            render3D(); renderHUD();
            return true;
        }

        function goHomeAction() {
            if (dimension !== 'overworld') {
                overworldReturnPos = null;
                travelToDimension('overworld');
            }
            const sp = getRespawnPoint();
            world.ensureAround(sp.x, sp.z, gl, 25);
            player.x = sp.x; player.y = sp.y; player.z = sp.z;
            player.vy = 0; fallPeakY = sp.y;
            playCraftSfx('portal');
            spawnBreakParticles('#38bdf8', 16);
            addPopup(homePos ? '🛏️ WARPED TO YOUR BED!' : '🏠 WARPED TO SPAWN HILLS!', '#38bdf8');
            announceStatus(homePos ? '🛏️ Teleported safely home to your Bed!' : '🏠 Teleported safely back to Spawn Hills!');
            syncHUD();
        }

        function isHostileMob(m) {
            return m && (m.type === 'zombie' || m.type === 'creeper' || m.type === 'skeleton' || m.type === 'wither_skeleton' || m.type === 'enderman' || m.type === 'piglin' || m.type === 'blaze' || m.type === 'wither' || m.type === 'warden' || m.type === 'ghost' || m.type === 'horror_boss' || m.type === 'chicken_jockey' || m.type === 'godzilla' || m.type === 'kraken' || m.type === 'door_watcher');
        }

        function clearKrakenWrap(grantImmunity = false) {
            if (krakenWrappedBy && krakenWrappedBy.wrappedPrey === 'player') {
                krakenWrappedBy.wrappedPrey = null;
                krakenWrappedBy.wrapBreakCd = 3.2;
            }
            krakenWrappedBy = null;
            krakenStruggleCount = 0;
            if (grantImmunity) krakenGrabImmunity = 3.5;
        }

        function struggleKrakenWrap(boost = 1) {
            if (!krakenWrappedBy) return false;
            krakenStruggleCount += boost;
            playCraftSfx('hit');
            spawnBreakParticles('#f43f5e', 8);
            if (krakenStruggleCount >= 4) {
                clearKrakenWrap(true);
                player.vy = Math.max(player.vy, 6.2);
                addPopup('🦑💪 YOU BROKE FREE FROM THE KRAKEN TENTACLES!', '#4ade80');
                announceStatus('🦑💪 You tore free from the Ocean Kraken\'s tentacles! Swim away or fight back!');
                return true;
            }
            addPopup(`🦑 STRUGGLING FREE (${krakenStruggleCount}/4)... KEEP JUMPING / ATTACKING!`, '#fde047');
            return false;
        }

        // 🦑 SUPER POWERFUL OCEAN KRAKENS: lurk in deep Ocean waters, wrap prey in writhing tentacles & crush health FAST!
        function spawnSingleKraken(sx, sz, spawnedByEgg = false) {
            const kr = {
                type: 'kraken', face: 'normal', spawnedByEgg: Boolean(spawnedByEgg),
                x: sx, y: WATER_Y - 1.4, z: sz,
                homeX: sx, homeZ: sz,
                yaw: Math.atan2(player.x - sx, player.z - sz),
                hp: KRAKEN_MAX_HP, maxHp: KRAKEN_MAX_HP,
                timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0,
                biteCd: 0, shootCd: 0, tpCd: 0,
                wrappedPrey: null, wrapTimer: 0, wrapTickCd: 0, wrapBreakCd: 0
            };
            mobs.push(kr);
            return kr;
        }

        function syncOceanKrakens() {
            if (dimension !== 'overworld') return mobs.filter(m => m.type === 'kraken').length;
            // 🦑 NO natural Krakens except in God Mode (spawn eggs always stay)! Not in normal, haunted or creative play.
            const allowNaturalKrakens = Boolean(godMode);
            if (!allowNaturalKrakens) {
                for (let i = mobs.length - 1; i >= 0; i--) {
                    const m = mobs[i];
                    if (m.type === 'kraken' && !m.spawnedByEgg) {
                        if (krakenWrappedBy === m) clearKrakenWrap();
                        mobs.splice(i, 1);
                    }
                }
                return mobs.filter(m => m.type === 'kraken').length;
            }
            let krakens = mobs.filter(m => m.type === 'kraken');
            // Despawn natural distant Krakens > 125 blocks away (NEVER despawn egg-spawned Krakens!)
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (m.type === 'kraken' && !m.spawnedByEgg && Math.hypot(m.x - player.x, m.z - player.z) > 125) {
                    if (krakenWrappedBy === m) clearKrakenWrap();
                    mobs.splice(i, 1);
                }
            }
            krakens = mobs.filter(m => m.type === 'kraken');
            const naturalCount = krakens.filter(k => !k.spawnedByEgg).length;
            if (naturalCount >= 2) return krakens.length;

            // 1) Check guaranteed Deep Ocean Bay & nearby Ocean biome water!
            const ozList = Array.isArray(world.oceanZones) ? world.oceanZones : [];
            for (const oz of ozList) {
                if (mobs.filter(m => m.type === 'kraken' && !m.spawnedByEgg).length >= 2) break;
                const dOz = Math.hypot(player.x - oz.x, player.z - oz.z);
                if (dOz < 92) {
                    const alreadyHere = mobs.some(m => m.type === 'kraken' && Math.hypot(m.x - oz.x, m.z - oz.z) < oz.r + 12);
                    if (!alreadyHere) {
                        const kr = spawnSingleKraken(oz.x + 2.5, oz.z - 2.5, false);
                        if (dOz < 60) {
                            addPopup('🦑🌊 DANGER! A SUPER POWERFUL OCEAN KRAKEN EMERGED FROM THE DEEP!', '#fb7185');
                            announceStatus('🦑🌊 WATCH OUT! A super powerful Ocean Kraken (500 HP) lurks in this Ocean — its tentacles wrap up prey and drain health FAST!');
                        }
                        if (kr) krakens.push(kr);
                    }
                }
            }
            // 2) Also spawn a Kraken if player explores ANY natural Ocean biome water!
            if (mobs.filter(m => m.type === 'kraken' && !m.spawnedByEgg).length < 2) {
                const pBiome = world.getBiomeAt(Math.floor(player.x), Math.floor(player.z));
                if (pBiome === 'ocean') {
                    for (let attempt = 0; attempt < 8; attempt++) {
                        const ang = Math.random() * Math.PI * 2;
                        const dist = 16 + Math.random() * 14;
                        const kx = Math.floor(player.x + Math.cos(ang) * dist) + 0.5;
                        const kz = Math.floor(player.z + Math.sin(ang) * dist) + 0.5;
                        if (world.getBiomeAt(Math.floor(kx), Math.floor(kz)) !== 'ocean') continue;
                        if (mobs.some(m => m.type === 'kraken' && Math.hypot(m.x - kx, m.z - kz) < 26)) continue;
                        spawnSingleKraken(kx, kz, false);
                        addPopup('🦑🌊 A GIANT OCEAN KRAKEN RISES FROM THE WAVES!', '#fb7185');
                        announceStatus('🦑🌊 A giant Ocean Kraken (500 HP) surfaced in the ocean! Avoid its wrapping tentacles!');
                        break;
                    }
                }
            }
            return mobs.filter(m => m.type === 'kraken').length;
        }

        // ☠️ Horror Animals: ONE farm animal starts infected in Haunted Mode; when it touches another
        // animal that animal turns horror too — the infection keeps spreading until every animal is horror!
        // Feed a 🌈🍎 Rainbow Apple (found in Haunted Castle chests) to an infected animal to cure it for good.
        const HORROR_ANIMAL_TYPES = new Set(['cow', 'pig', 'sheep', 'chicken']);
        const HORROR_TOUCH_DIST = 2.3; // horizontal centre distance that counts as touching (horror animals are 2-2.6x wide, so bodies visibly overlap at this range)
        function infectAnimal(m) {
            if (!m || !HORROR_ANIMAL_TYPES.has(m.type) || m.horrorAnimal || m._curedHorror) return false;
            m.horrorAnimal = true;
            if (!m._preHorrorFace) m._preHorrorFace = m.face;
            m.face = 'horror';
            m.baseMaxHp = m.baseMaxHp || m.maxHp || m.hp;
            const boost = m.type === 'cow' ? 20 : m.type === 'pig' ? 18 : m.type === 'sheep' ? 16 : 12;
            m.maxHp = Math.max(80, Math.round(m.baseMaxHp * boost));
            m.hp = Math.min(m.maxHp, Math.max(m.hp, Math.round(m.maxHp * 0.6)));
            m.horrorScale = m.type === 'chicken' ? 2.6 : 2.0;
            m.biteCd = 0;
            m.fleeTimer = 0;
            m.infectedAt = elapsed; // 3s grace: a brand-new infection cannot spread instantly
            return true;
        }
        function calmAnimal(m) {
            if (!m || !m.horrorAnimal) return false;
            m.horrorAnimal = false;
            if (m._preHorrorFace) m.face = m._preHorrorFace;
            m.maxHp = m.baseMaxHp || m.maxHp;
            m.hp = Math.min(m.hp, m.maxHp);
            m.horrorScale = 1;
            m.biteCd = 0;
            m.fleeTimer = 0;
            return true;
        }
        function cureAnimal(m) {
            if (!calmAnimal(m)) return false;
            m._curedHorror = true; // rainbow-apple cured animals are immune — horror touches cannot reinfect them
            delete m._preHorrorFace;
            return true;
        }
        function setHorrorAnimals(onHaunted) {
            if (!onHaunted) {
                let calmed = 0;
                for (const m of mobs) if (calmAnimal(m)) calmed++;
                return calmed;
            }
            // NEVER add another horror animal if one already exists — the outbreak starts with EXACTLY ONE.
            if (mobs.some(m => m.horrorAnimal)) return 0;
            // Seed exactly ONE infected animal: the farm animal nearest the player (cured animals are immune).
            let first = null, firstD = Infinity;
            for (const m of mobs) {
                if (!HORROR_ANIMAL_TYPES.has(m.type) || m.horrorAnimal || m._curedHorror) continue;
                const d = Math.hypot(m.x - player.x, m.z - player.z);
                if (d < firstD) { firstD = d; first = m; }
            }
            if (first && infectAnimal(first)) {
                const meta = ANIMAL_META[first.type] || {};
                addPopup(`☠️🦠 ONE ${meta.icon || ''} ${String(meta.name || first.type).toUpperCase()} IS INFECTED! IT SPREADS BY TOUCH!`, '#ef4444');
                announceStatus('☠️🦠 One farm animal is infected with horror! When it touches another animal, that one turns horror too — it keeps spreading! Cure one with a 🌈🍎 Rainbow Apple from a Haunted Castle chest!');
                return 1;
            }
            return 0;
        }
        function syncHorrorInfection(forceGrace = false) {
            if (!hauntedMode) return 0;
            const horrors = mobs.filter(m => m.horrorAnimal);
            if (!horrors.length) return setHorrorAnimals(true); // all cured/gone: seed one fresh infection
            let spread = 0;
            for (const m of mobs) {
                if (!HORROR_ANIMAL_TYPES.has(m.type) || m.horrorAnimal || m._curedHorror) continue;
                for (const h of horrors) {
                    if (!forceGrace && elapsed - (h.infectedAt || 0) < 3) continue; // just infected this tick — grace period, no instant chain
                    if (Math.hypot(m.x - h.x, m.z - h.z) < HORROR_TOUCH_DIST && Math.abs(m.y - h.y) < 3) {
                        if (infectAnimal(m)) {
                            spread++;
                            const meta = ANIMAL_META[m.type] || {};
                            spawnBreakParticles('#dc2626', 12);
                            spawnBreakParticles('#a855f7', 8);
                            playCraftSfx('hiss');
                            addPopup(`🦠☠️ TOUCHED! ${meta.icon || ''} ${String(meta.name || m.type).toUpperCase()} IS NOW INFECTED!`, '#f97316');
                        }
                        break;
                    }
                }
            }
            return spread;
        }
        function tryCureWithRainbowApple(m) {
            if (!m || !BREEDABLE_ANIMALS.has(m.type)) return false;
            const meta = ANIMAL_META[m.type] || ANIMAL_META.cow;
            if (!m.horrorAnimal) {
                addPopup(`🌈🍎 RAINBOW APPLES ONLY CURE INFECTED ANIMALS! THIS ${meta.name.toUpperCase()} IS FINE!`, '#facc15');
                announceStatus(`🌈🍎 This ${meta.name} is not infected — save your Rainbow Apple for a horror animal (big, dark, red eyes)!`);
                return true; // handled (never a hit, apple kept)
            }
            if (!consumeItem('rainbow_apple', 1)) {
                addPopup('🌈🍎 YOU NEED A RAINBOW APPLE! FIND ONE IN A HAUNTED CASTLE CHEST!', '#ec4899');
                announceStatus('🌈🍎 To cure a horror animal, hold a Rainbow Apple — Haunted Castle chests (throne hall & crypt) each hold one!');
                return true;
            }
            cureAnimal(m);
            m.inLove = 0;
            handSwing = 1.0;
            playCraftSfx('tame');
            spawnBreakParticles('#ec4899', 18);
            spawnBreakParticles('#4ade80', 14);
            addPopup(`🌈🍎 CURED! ${meta.icon} ${meta.name.toUpperCase()} IS NORMAL AGAIN!`, '#4ade80');
            announceStatus(`🌈🍎 You fed the Rainbow Apple to the infected ${meta.name}! It is normal again — and horror touches can never infect it now.`);
            syncHUD();
            return true;
        }

        // 🕷️ Horror Spider face geometry (LOCAL units, before the ~3.88x scale).
        // pushLocalBox takes the CORNER (min x/y/z) of a box, NOT its centre — the old
        // spider renderer was written centre-style, so its body sat ~30 blocks to one
        // side and its eyes/fangs were buried inside (or floating beside) the head.
        // Every rect below is the exact corner-rect that gets drawn, centred on x=0,
        // with all 8 eyes ON the head front and protruding past it (eyeFrontZ > frontZ).
        const SPIDER_HEAD = { x0: -5, y0: 17, x1: 5, y1: 25, frontZ: 20.5 };
        const SPIDER_EYE_FRONT_Z = 20.85; // eyes start at 20.3 (embedded base) and protrude to here
        const SPIDER_FANG_FRONT_Z = 21.8;
        const SPIDER_EYES = [
            // [centreX, centreY, w, h] — 4 symmetric pairs, all inside x[-5,5] y[17,25]
            [-3.4, 23.2, 1.7, 1.3], [3.4, 23.2, 1.7, 1.3],   // main glowing pair
            [-1.3, 24.3, 1.1, 1.0], [1.3, 24.3, 1.1, 1.0],   // upper-inner pair
            [-3.2, 21.2, 0.9, 0.8], [3.2, 21.2, 0.9, 0.8],   // lower-outer pair
            [-1.2, 20.4, 0.8, 0.7], [1.2, 20.4, 0.8, 0.7]    // lower-inner pair
        ].map(([cx, cy, w, h]) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2 }));
        // 🕷️ Mouth world position (head front centre, local z=20.5 / y=18 at spider scale) — webs shoot from here.
        function spiderMouthPos(m) {
            const sc = (m.height || 132) / 34;
            const fz = SPIDER_HEAD.frontZ * sc;
            return { x: m.x + Math.sin(m.yaw) * fz, y: m.y + 18 * sc, z: m.z + Math.cos(m.yaw) * fz, sc };
        }
        function clearSpiderWeb(silent = true) {
            if (spiderWebbedBy && spiderWebbedBy.type === 'horror_spider') { spiderWebbedBy.webbed = null; spiderWebbedBy.webT = 0; }
            spiderWebbedBy = null;
            return silent;
        }

        // 🕷️ The Horror Spider Mother: ONE colossal spider boss (bigger than the Mech!) wandering the whole map in Haunted Mode!
        function syncHorrorSpider() {
            if (!hauntedMode || dimension !== 'overworld') return 0;
            let spiders = mobs.filter(m => m.type === 'horror_spider' && !m.spawnedByEgg);
            while (spiders.length > 1) {
                const extra = spiders.pop();
                const xi = mobs.indexOf(extra);
                if (xi >= 0) mobs.splice(xi, 1);
            }
            if (!spiders.length) {
                const a = Math.random() * Math.PI * 2;
                const spot = world.findSafeMobSpot(player.x, player.z, 70, 120, a);
                const sx = spot.x, sz = spot.z;
                const sy = Number.isFinite(spot.y) ? spot.y : player.y;
                mobs.push({
                    type: 'horror_spider', face: 'angry', hauntedMob: true,
                    bossName: '🕷️ THE HORROR SPIDER MOTHER', height: 132,
                    x: sx, y: sy, z: sz, yaw: Math.atan2(player.x - sx, player.z - sz),
                    hp: 15000000, maxHp: 15000000,
                    timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0,
                    biteCd: 0, shootCd: 0, wanderX: sx, wanderZ: sz, wanderT: 12, moving: false,
                    webCd: 2.5, webbed: null, webT: 0, webEatenCount: 0
                });
                spiders = mobs.filter(m => m.type === 'horror_spider');
            }
            return spiders.length;
        }

        // Spawn (or top up) the ONE giant Horror Boss guarding this castle's throne hall.
        function spawnHorrorBossForCastle(hc) {
            if (!hc) return null;
            let first = null;
            for (let li = 0; li < HORROR_LAYER_BOSSES.length; li++) {
                if (mobs.some(mm => mm.type === 'horror_boss' && mm.castleId === hc.id && mm.layerIdx === 1)) continue;
                const cfg = HORROR_LAYER_BOSSES[li];
                const bx = hc.x + 0.5;
                const bz = hc.z - 2.5; // 🩸 seated on the bloody throne (seat blocks dy2-3 at rz-3)
                const by = hc.y + 4.0;
                const boss = {
                    type: 'horror_boss', face: 'angry', hauntedMob: true, castleId: hc.id,
                    layerIdx: 1, layerName: cfg.layer, bossName: cfg.title, dmgMul: cfg.dmgMul, height: cfg.height,
                    x: bx, y: by, z: bz, homeX: bx, homeY: by, homeZ: bz, hoverBaseY: by + 0.2, // seated on the throne until disturbed
                    yaw: Math.atan2(player.x - bx, player.z - bz),
                    hp: cfg.hp, maxHp: cfg.hp,
                    timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0,
                    biteCd: 0, shootCd: 1.8 + li * 0.7, tpCd: 5.0 + li * 2, warnedPlayer: false
                };
                mobs.push(boss);
                if (!first) first = boss;
            }
            return first;
        }

        // 👻🏰 Haunted Mode toggle: Colossal cloud-touching Haunted Castles (with basements & Horror Bosses), terrifying horror-movie monsters!
        function toggleHauntedMode(forceState) {
            const want = typeof forceState === 'boolean' ? forceState : !hauntedMode;
            hauntedMode = want;
            setHorrorAnimals(want);
            if (!hauntedMode) {
                resetDoorKnock(9999);
                mobs = mobs.filter(m => (m.type !== 'ghost' && m.type !== 'horror_boss' && m.type !== 'door_watcher' && !m.hauntedMob) || m.spawnedByEgg);
                if (worlds.overworld && typeof worlds.overworld.disableHauntedCastles === 'function') {
                    worlds.overworld.disableHauntedCastles();
                }
                syncOceanKrakens();
            } else if (worlds.overworld && typeof worlds.overworld.enableHauntedCastles === 'function') {
                worlds.overworld.enableHauntedCastles(player.x, player.z);
            }
            playCraftSfx(want ? 'portal' : 'place');
            if (want) {
                const hcCount = (worlds.overworld && worlds.overworld.hauntedCastles) ? worlds.overworld.hauntedCastles.length : 0;
                addPopup(`☠️🏰 HAUNTED MODE ON! ${hcCount} COLOSSAL CLOUD-HIGH CASTLES & HORROR BOSSES AWOKE!`, '#ef4444');
                announceStatus(`☠️🏰 HAUNTED MODE ON! ${hcCount} gigantic 61×61 cloud-touching Haunted Castles with deep basements rose across the Overworld! Every castle has a giant skeleton skull at its gate, and a giant Horror Boss guards every castle — enter if you dare! One farm animal starts INFECTED: it spreads horror by touch until every animal is horror — cure animals with 🌈🍎 Rainbow Apples from castle chests! And if you build a house with a 🚪 Oak Door... listen for KNOCKING at your door!`);
                spawnBreakParticles('#dc2626', 26);
                spawnBreakParticles('#c084fc', 24);
            } else {
                addPopup('👻😌 HAUNTED MODE OFF. THE NIGHTMARE FADES...', '#cbd5e1');
                announceStatus('👻 Haunted Mode OFF — the horror monsters fade away for now.');
            }
            syncHauntedGhosts();
            syncHUD();
            return hauntedMode;
        }
        function syncHauntedGhosts() {
            if (!hauntedMode) return 0;
            syncHorrorSpider();
            syncHorrorInfection(); // 🦠 spread-by-touch (seeds one infection if none is alive)
            // Check Haunted Castle discovery & guarantee 1 Horror Boss in EVERY un-cleared castle!
            if (dimension === 'overworld' && worlds.overworld && Array.isArray(worlds.overworld.hauntedCastles)) {
                for (const hc of worlds.overworld.hauntedCastles) {
                    const dh = Math.hypot(player.x - hc.x, player.z - hc.z);
                    if (dh < 42 && !hc.visited) {
                        hc.visited = true;
                        playCraftSfx('portal');
                        const bTitle = HORROR_BOSS_NAMES[(hc.id || 0) % HORROR_BOSS_NAMES.length];
                        addPopup(`☠️🏰 YOU ENTERED A COLOSSAL HAUNTED CASTLE! ${bTitle} WAITS INSIDE!`, '#ef4444');
                        announceStatus(`☠️🏰 You discovered a cloud-touching Haunted Castle! Beware ${bTitle} in the throne hall, and find the staircase down into the cursed basement!`);
                    }
                    if (!hc.bossDefeated) spawnHorrorBossForCastle(hc);
                }
            }
            let ghosts = mobs.filter(m => m.type === 'ghost' && !m.spawnedByEgg);
            if (ghosts.length > 6) {
                ghosts.sort((a, b) => (Math.hypot(b.x - player.x, b.z - player.z) - Math.hypot(a.x - player.x, a.z - player.z)));
                const drop = ghosts.slice(0, ghosts.length - 6);
                for (const g of drop) { const gi = mobs.indexOf(g); if (gi >= 0) mobs.splice(gi, 1); }
                ghosts = mobs.filter(m => m.type === 'ghost' && !m.spawnedByEgg);
            }
            while (ghosts.length < 4) {
                const a = Math.random() * Math.PI * 2;
                const spot = world.findSafeMobSpot(player.x, player.z, 13, 24, a);
                const gy = Math.max(spot.y + 1.2, player.y + 0.8);
                const g = {
                    type: 'ghost', face: 'angry', hauntedGhost: true, hauntedMob: true,
                    x: spot.x, y: gy, z: spot.z, hoverBaseY: Math.max(spot.y, player.y),
                    yaw: Math.atan2(player.x - spot.x, player.z - spot.z),
                    hp: 16, maxHp: 16, timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0, shootCd: 0, tpCd: 0
                };
                mobs.push(g);
                ghosts.push(g);
            }
            // Also keep 3 terrifying horror-mode stalkers (zombie / skeleton / creeper) prowling nearby!
            const stalkers = mobs.filter(m => m.hauntedMob && (m.type === 'zombie' || m.type === 'skeleton' || m.type === 'creeper') && !m.spawnedByEgg);
            const pool = ['zombie', 'skeleton', 'creeper'];
            for (let i = stalkers.length; i < 3; i++) {
                const kind = pool[i % pool.length];
                const a = Math.random() * Math.PI * 2;
                const spot = world.findSafeMobSpot(player.x, player.z, 15, 28, a);
                mobs.push({
                    type: kind, face: 'angry', hauntedMob: true,
                    x: spot.x, y: spot.y, z: spot.z,
                    yaw: Math.atan2(player.x - spot.x, player.z - spot.z),
                    hp: kind === 'zombie' ? 14 : 12, maxHp: kind === 'zombie' ? 14 : 12,
                    timer: 1.8, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0, shootCd: 0, tpCd: 0
                });
            }
            return ghosts.length;
        }

        // 🏘️ Villagers live in villages: spawn 3 when you visit, they wander home paths, fade when you leave!
        function syncVillagers() {
            if (dimension !== 'overworld' || !world.villages) return mobs.filter(m => m.type === 'villager').length;
            for (const vill of world.villages) {
                const d = Math.hypot(player.x - vill.x, player.z - vill.z);
                const here = mobs.filter(m => m.type === 'villager' && m.villageId === vill.id && !m.spawnedByEgg);
                if (d < 42 && Math.abs(player.y - vill.y) < 34) {
                    if (here.length === 0) {
                        world.ensureAround(vill.x, vill.z, gl, 10);
                        const spots = [[0.5, 0.5], [3.5, -1.5], [-2.5, 3.5]];
                        for (let i = 0; i < 3; i++) {
                            mobs.push({
                                type: 'villager', face: 'normal', villageId: vill.id,
                                homeX: vill.x + 0.5, homeZ: vill.z + 0.5,
                                x: vill.x + spots[i][0], y: vill.y + 1, z: vill.z + spots[i][1],
                                yaw: Math.random() * Math.PI * 2,
                                hp: 10, maxHp: 10, timer: 1.5 + i, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0
                            });
                        }
                        addPopup('🏘️🧑‍🌾 YOU FOUND A VILLAGE! SAY HELLO TO THE VILLAGERS!', '#facc15');
                        announceStatus('🏘️ You found a Village! Villagers wander the paths — hold 💚 Emerald and tap one to trade for Bread + Wheat!');
                    }
                } else if (d > 58) {
                    mobs = mobs.filter(m => !(m.type === 'villager' && m.villageId === vill.id && !m.spawnedByEgg));
                }
            }
            return mobs.filter(m => m.type === 'villager').length;
        }

        let jockeySyncT = 4.0;
        // 🐔🧟 CHICKEN JOCKEY: a Baby Zombie RIDING a Chicken! Spawns rarely at night, races at you super fast!
        function spawnChickenJockey() {
            const a = Math.random() * Math.PI * 2;
            const spot = world.findSafeMobSpot(player.x, player.z, 12, 21, a);
            const j = {
                type: 'chicken_jockey', face: 'normal',
                x: spot.x, y: spot.y, z: spot.z,
                yaw: Math.atan2(player.x - spot.x, player.z - spot.z),
                hp: 10, maxHp: 10, timer: 1.6, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0
            };
            mobs.push(j);
            addPopup('🐔🧟😱 A CHICKEN JOCKEY! BABY ZOMBIE RIDING A CHICKEN IS CHARGING!', '#4ade80');
            announceStatus('🐔🧟😱 CHICKEN JOCKEY! A Baby Zombie is riding a speedy Chicken straight at you — blast the rider and the chicken will run away!');
            playCraftSfx('boom');
            return j;
        }

        let ancientCityVisited = false;

        // THE WARDEN ONLY spawns underground inside the Deep Dark Ancient City (-40, 14, -40)!
        function syncAncientCityWarden() {
            if (dimension !== 'overworld') return;
            const dCity = Math.hypot(player.x - ANCIENT_CITY.x, player.z - ANCIENT_CITY.z);
            const inAncientCity = (dCity < 22 && player.y < 32);
            const hasWarden = mobs.some(m => m.type === 'warden');
            if (inAncientCity) {
                if (!hasWarden && !ancientCityVisited) {
                    ancientCityVisited = true;
                    const wx = ANCIENT_CITY.x + 0.5;
                    const wz = ANCIENT_CITY.z - 2.5;
                    const wy = ANCIENT_CITY.y;
                    mobs.push({ type: 'warden', x: wx, y: wy, z: wz, yaw: 0, hp: 100, maxHp: 100, timer: 0, hurt: 0, shootCd: 2.6, biteCd: 0 });
                    playCraftSfx('boom');
                    spawnBreakParticles('#22d3ee', 22);
                    addPopup('🌌💀 THE WARDEN AWAKENS IN THE ANCIENT CITY! (100 HP)', '#22d3ee');
                    announceStatus('🌌💀 DANGER! You entered the underground Ancient City — THE WARDEN (100 HP) emerged from the Sculk! (God Mode Titan Mech one-shots it!)');
                }
            } else if (dCity > 34 || player.y > 40) {
                // Despawn natural Ancient City Warden when leaving Ancient City, NEVER despawn Spawn-Egg Wardens!
                if (hasWarden) mobs = mobs.filter(m => m.type !== 'warden' || m.spawnedByEgg);
                ancientCityVisited = false;
            }
        }

        // Summon THE WITHER BOSS when 3 Wither Skeleton Skulls (162) sit atop a T-shape of 4 Soul Sand (117)!
        function trySummonWither(sx, sy, sz) {
            if (world.get(sx, sy, sz) !== 162) return false;
            for (const axis of ['x', 'z']) {
                for (const off of [-1, 0, 1]) {
                    const cx = axis === 'x' ? sx - off : sx;
                    const cz = axis === 'z' ? sz - off : sz;
                    const dx = axis === 'x' ? 1 : 0;
                    const dz = axis === 'z' ? 1 : 0;
                    const skullsOk = world.get(cx - dx, sy, cz - dz) === 162 && world.get(cx, sy, cz) === 162 && world.get(cx + dx, sy, cz + dz) === 162;
                    const sandTopOk = world.get(cx - dx, sy - 1, cz - dz) === 117 && world.get(cx, sy - 1, cz) === 117 && world.get(cx + dx, sy - 1, cz + dz) === 117;
                    const sandBaseOk = world.get(cx, sy - 2, cz) === 117;
                    if (skullsOk && sandTopOk && sandBaseOk) {
                        world.set(cx - dx, sy, cz - dz, 0); world.set(cx, sy, cz, 0); world.set(cx + dx, sy, cz + dz, 0);
                        world.set(cx - dx, sy - 1, cz - dz, 0); world.set(cx, sy - 1, cz, 0); world.set(cx + dx, sy - 1, cz + dz, 0);
                        world.set(cx, sy - 2, cz, 0);
                        mobs.push({
                            type: 'wither',
                            x: cx + 0.5, y: sy + 1.8, z: cz + 0.5,
                            hoverBaseY: sy + 1.8,
                            yaw: Math.atan2(player.x - (cx + 0.5), player.z - (cz + 0.5)),
                            hp: 60, maxHp: 60, timer: 0, hurt: 0, shootCd: 1.6
                        });
                        playCraftSfx('boom');
                        playCraftSfx('portal');
                        spawnBreakParticles('#a855f7', 30);
                        spawnBreakParticles('#18181b', 20);
                        addPopup('💀⚡ THE WITHER BOSS HAS BEEN SUMMONED! (60 HP)', '#e879f9');
                        announceStatus('💀⚡ THE WITHER BOSS awakened from the Soul Sand & Wither Skulls! Defeat it for the ⭐ Nether Star!');
                        syncHUD();
                        return true;
                    }
                }
            }
            return false;
        }

        // Mobs: Passive animals + Tameable Wolves in Day & Night; HOSTILES (Skeletons, Creepers & Zombies at Overworld Night; Endermen ONLY in The End!)
        function syncNightZombies(announceDayBurn = false) {
            if (dimension === 'end' || dimension === 'nether') return;
            const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
            const allowHostiles = isNight && mode === 'survival' && diff.maxZombies > 0;
            const isNightSurfaceHostile = (m) => m && !m.spawnedByEgg && !(m.hauntedMob && hauntedMode) && (m.type === 'zombie' || m.type === 'creeper' || m.type === 'skeleton');
            const prevH = mobs.filter(isNightSurfaceHostile).length;

            if (!allowHostiles) {
                if (prevH > 0) {
                    mobs = mobs.filter(m => !isNightSurfaceHostile(m));
                    if (announceDayBurn) {
                        addPopup('☀️ Night mobs vanished in sunlight!', '#fde047');
                    }
                }
                return;
            }
            let curH = mobs.filter(isNightSurfaceHostile).length;
            if (curH > diff.maxZombies) {
                let toDrop = curH - diff.maxZombies;
                for (let i = mobs.length - 1; i >= 0 && toDrop > 0; i--) {
                    if (isNightSurfaceHostile(mobs[i])) { mobs.splice(i, 1); toDrop--; }
                }
                return;
            }
            // Endermen ONLY spawn in The End (never randomly in Overworld!)
            const hostilePool = ['skeleton', 'creeper', 'zombie', 'skeleton', 'creeper'];
            for (let i = curH; i < diff.maxZombies; i++) {
                const a = (i / Math.max(1, diff.maxZombies)) * Math.PI * 2 + Math.random() * 0.7;
                const spot = world.findSafeMobSpot(player.x, player.z, 12, 22, a);
                const hType = hostilePool[i % hostilePool.length];
                mobs.push({ type: hType, x: spot.x, y: spot.y, z: spot.z, yaw: a, hp: diff.hp, timer: 0, hurt: 0, fuse: 0, shootCd: 1.8, tpCd: 0 });
            }
        }

        // ---------------------------------------------------------------------
        // 5b. GOD MODE & ULTRA-GIGANTIC CLOUD-REACHING TITAN MECH FAMILY (1500 HP!)
        // ---------------------------------------------------------------------
        function getAllTitanMechs() {
            const list = [];
            if (titanMech) list.push(titanMech);
            if (wildMech) list.push(wildMech);
            if (babyMech) list.push(babyMech);
            if (summonedMech) list.push(summonedMech);
            return list;
        }
        function getSittingMechs() {
            return getAllTitanMechs().filter(tm => tm.sitting && tm.role !== 'wild');
        }
        function isAnyMechSitting() {
            return getSittingMechs().length > 0;
        }

        function isMechRideable(tm) {
            // Follower Mech, Bonded Partner Mech ('mate'), and Baby/Grown Mech ('baby') can ALL be ridden!
            // Unbred Wild Mech ('wild') must be bred with Rainbow God Ore first.
            return Boolean(tm && tm.role !== 'wild');
        }

        function getRideableMechs() {
            return getAllTitanMechs().filter(isMechRideable);
        }

        function getActiveMech() {
            if (ridingMech && riddenMech && getAllTitanMechs().includes(riddenMech)) return riddenMech;
            if (titanMech) return titanMech;
            const rideable = getRideableMechs();
            return rideable.length > 0 ? rideable[0] : null;
        }

        function getMechDisplayName(tm) {
            if (!tm) return 'ULTRA TITAN MECH';
            if (tm.role === 'baby') return tm.grown ? 'GROWN BABY TITAN MECH' : 'BABY LITTLE MECH';
            if (tm.role === 'mate') return 'PARTNER TITAN MECH';
            if (tm.role === 'wild') return 'WILD TITAN MECH';
            if (tm.role === 'summoned') return 'GOD ORE LINE TITAN MECH';
            return 'ULTRA TITAN MECH';
        }

        function getMechRoleKey(tm) {
            if (!tm) return null;
            if (tm === titanMech) return 'follower';
            if (tm === wildMech) return tm.role === 'mate' ? 'mate' : 'wild';
            if (tm === babyMech) return 'baby';
            if (tm === summonedMech) return 'summoned';
            return tm.role || 'follower';
        }

        function getMechScale(tm) {
            if (!tm) return 1;
            const base = (tm.height || 70) / 70;
            if (tm.role === 'baby') {
                const g = Math.max(0, Math.min(1, tm.growth || 0));
                return base * (0.22 + 0.78 * g); // Cute ~15-block Baby Mech that grows up over time to 70+ blocks!
            }
            return base;
        }

        function mechLocalToWorld(tm, lx, ly, lz) {
            const sc = getMechScale(tm);
            const s = Math.sin(tm.yaw), c = Math.cos(tm.yaw);
            const sx = lx * sc, sy = ly * sc, sz = lz * sc;
            return {
                x: tm.x + sx * c + sz * s,
                y: tm.y + sy,
                z: tm.z - sx * s + sz * c
            };
        }

        function worldToMechLocal(tm, wx, wy, wz) {
            const sc = Math.max(0.1, getMechScale(tm));
            const s = Math.sin(tm.yaw), c = Math.cos(tm.yaw);
            const dx = wx - tm.x, dy = wy - tm.y, dz = wz - tm.z;
            return {
                lx: (dx * c - dz * s) / sc,
                ly: dy / sc,
                lz: (dx * s + dz * c) / sc
            };
        }

        function isMechLocalRideHatch(lx, ly, lz) {
            return Math.abs(lx) <= 5.2 && ly >= 25.0 && ly <= 33.8 && lz >= 2.2 && lz <= 9.6;
        }

        function raycastTitanMech(ray, maxDist = 92) {
            if (!godMode || ridingMech) return null;
            const list = getAllTitanMechs();
            if (list.length === 0) return null;
            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const ex = player.x, ey = player.y + (sneaking ? 1.32 : 1.52), ez = player.z;
            let bodyHit = null;
            for (let t = 1.0; t <= maxDist; t += 0.45) {
                const wx = ex + ray.x * t, wy = ey + ray.y * t, wz = ez + ray.z * t;
                for (const tm of list) {
                    const loc = worldToMechLocal(tm, wx, wy, wz);
                    if (isMechRideable(tm) && isMechLocalRideHatch(loc.lx, loc.ly, loc.lz)) {
                        return { mech: tm, part: 'ride_hatch', t, lx: loc.lx, ly: loc.ly, lz: loc.lz };
                    }
                    if (!bodyHit && Math.abs(loc.lx) <= 13.5 && loc.ly >= 0 && loc.ly <= 74.5 && Math.abs(loc.lz) <= 9.5) {
                        bodyHit = { mech: tm, part: 'body', t, lx: loc.lx, ly: loc.ly, lz: loc.lz };
                    }
                }
            }
            return bodyHit;
        }

        function getMechFootWorldCenters(tm) {
            const stepL = tm.flying ? -2.2 : Math.sin(tm.stride || 0) * 1.4;
            const stepR = tm.flying ? -2.2 : -stepL;
            return [
                mechLocalToWorld(tm, -6.0, 0, 0.75 + stepL),
                mechLocalToWorld(tm,  6.0, 0, 0.75 + stepR)
            ];
        }

        function getSafeStompRespawnPoint(tm) {
            const base = getRespawnPoint();
            if (!tm || Math.hypot(base.x - tm.x, base.z - tm.z) >= 20) return base;
            const rx = tm.x + 24, rz = tm.z + 24;
            world.ensureAround(rx, rz, gl, 4);
            return { x: rx, y: world.groundHeight(rx, rz) + 0.001, z: rz };
        }

        function summonTitanMech(posOverride = null, flyStart = false) {
            let mx, mz;
            if (posOverride && typeof posOverride.x === 'number') {
                mx = posOverride.x;
                mz = posOverride.z;
            } else {
                const fwd = lookDir();
                const hLen = Math.hypot(fwd.x, fwd.z) || 1;
                const dist = 26;
                mx = player.x + (fwd.x / hLen) * dist;
                mz = player.z + (fwd.z / hLen) * dist;
            }
            world.ensureAround(mx, mz, gl, 12);
            const groundY = world.groundHeight(mx, mz);
            // Ultra-big height so its armored crown ALWAYS reaches into the clouds (CLOUD_Y = 160)!
            const height = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(groundY, WATER_Y)));
            // NEVER auto-fly when summoned on the ground — only fly if explicitly requested via Mech Fly (V)!
            const startFly = Boolean(flyStart);
            mechDestroyed = false;
            if (!ridingMech || riddenMech === titanMech) { ridingMech = false; riddenMech = null; }
            titanMech = {
                role: 'follower',
                x: mx,
                y: startFly ? groundY + 18 : groundY,
                z: mz,
                groundY,
                flyAlt: 18,
                yaw: Math.atan2(player.x - mx, player.z - mz),
                height,
                hp: getEffectiveMechMaxHp(false),
                maxHp: getEffectiveMechMaxHp(false),
                regenDelay: 0,
                touchBreedCd: 0,
                hurt: 0,
                eyeGlow: 0,
                inLove: 0,
                flying: startFly,
                manualFly: startFly,
                bladeMode: false,
                bladeSlashCd: 0,
                stride: 0,
                fireCd: 1.2,
                armSwing: 0,
                enemyAtkCd: 0,
                sitting: false
            };
            return titanMech;
        }

        // 👣🤖 Wild 2nd Titan Mech (does NOT follow you!) spawns FAR AWAY (148..192 blocks) — NEVER right next to you!
        // Follow its giant deep 3D footprint trail starting near you all the way to its distant camp!
        function spawnWildTitanMech(posOverride = null) {
            let wx, wz, trailAng;
            const startX = player.x, startZ = player.z;
            if (posOverride && typeof posOverride.x === 'number') {
                wx = posOverride.x;
                wz = posOverride.z;
                trailAng = Math.atan2(wz - startZ, wx - startX);
            } else {
                // Spawn far behind/side away from the Follower Mech & far out of immediate view (148..192 blocks away!)
                trailAng = Math.random() * Math.PI * 2;
                const dist = 148 + Math.random() * 44; // Far away so ONLY the Follower Mech spawns next to you!
                wx = Math.round(startX + Math.cos(trailAng) * dist) + 0.5;
                wz = Math.round(startZ + Math.sin(trailAng) * dist) + 0.5;
            }
            const dx = wx - startX, dz = wz - startZ;
            const totalDist = Math.hypot(dx, dz) || 1;
            const ux = dx / totalDist, uz = dz / totalDist;
            const rightX = -uz, rightZ = ux;
            const trailYaw = Math.atan2(ux, uz);
            // Build alternating Left / Right giant Mech footprints from 18 blocks near the player straight to the 2nd Mech!
            const trailPts = [];
            const stepLen = 13.0;
            let sideIdx = 0;
            for (let d = 18; d <= totalDist - 8; d += stepLen) {
                const side = (sideIdx & 1) === 0 ? -1 : 1;
                sideIdx++;
                const jitter = Math.sin(sideIdx * 1.3) * 1.4;
                const fx = startX + ux * d + rightX * (side * 5.2 + jitter);
                const fz = startZ + uz * d + rightZ * (side * 5.2 + jitter);
                trailPts.push({ x: fx, z: fz, yaw: trailYaw, side, stamped: false });
            }
            // Append 2 standing boot footprints right at the Wild Mech's distant camp so they stamp when the player arrives!
            trailPts.push({ x: wx - rightX * 5.2, z: wz - rightZ * 5.2, yaw: trailYaw, side: -1, stamped: false });
            trailPts.push({ x: wx + rightX * 5.2, z: wz + rightZ * 5.2, yaw: trailYaw, side: 1, stamped: false });
            // Load ONLY the first 3-4 footprint chunks near the player (without evicting player's chunks!) so the trail starts visibly right around you!
            for (let i = 0; i < Math.min(4, trailPts.length); i++) {
                world.getChunk(Math.floor(trailPts[i].x / CS), Math.floor(trailPts[i].z / CS), true);
            }
            if (typeof world.setWildMechTrail === 'function') {
                world.setWildMechTrail(trailPts);
            }
            const groundY = world.isChunkLoadedAt(wx, wz) ? world.groundHeight(wx, wz) : world.estimateGroundY(wx, wz);
            const height = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(groundY, WATER_Y)));
            wildMech = {
                role: 'wild', // Stays in its distant camp and DOES NOT follow you until found via footprints & bred!
                x: wx,
                y: groundY,
                z: wz,
                homeX: wx,
                homeZ: wz,
                groundY,
                flyAlt: 18,
                yaw: trailYaw,
                height,
                hp: getEffectiveMechMaxHp(false),
                maxHp: getEffectiveMechMaxHp(false),
                regenDelay: 0,
                touchBreedCd: 0,
                hurt: 0,
                eyeGlow: 0,
                inLove: 0,
                flying: false,
                manualFly: false,
                bladeMode: false,
                bladeSlashCd: 0,
                stride: 0,
                fireCd: 1.6,
                armSwing: 0,
                enemyAtkCd: 0,
                sitting: false
            };
            return wildMech;
        }

        // 🦖⚡ GOD MODE GODZILLAS: 10× stronger (1,500,000 HP!) + Missile-power (100,000× TNT, 5,000,000 DMG) Atomic Mouth Laser!
        function spawnSingleGodzilla(gx, gz, spawnedByEgg = false) {
            const groundY = world.isChunkLoadedAt(gx, gz) ? world.groundHeight(gx, gz) : world.estimateGroundY(gx, gz);
            const maxHp = getEffectiveGodzillaMaxHp();
            const gzMob = {
                type: 'godzilla', face: 'normal', spawnedByEgg: Boolean(spawnedByEgg),
                x: gx, y: groundY, z: gz,
                homeX: gx, homeZ: gz,
                height: 68, // Towering ~70-block Kaiju matching the Ultra Titan Mech!
                yaw: Math.atan2(player.x - gx, player.z - gz),
                hp: maxHp, maxHp,
                stride: 0,
                timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0,
                biteCd: 0, shootCd: 9.0, tpCd: 0,
                chargeT: 0, laserActiveT: 0, jawOpen: 0,
                provoked: false,
                aimTx: gx, aimTy: groundY + 4, aimTz: gz + 30
            };
            mobs.push(gzMob);
            return gzMob;
        }

        function spawnGodzillas() {
            if (!godMode || dimension !== 'overworld') return mobs.filter(m => m.type === 'godzilla').length;
            const existing = mobs.filter(m => m.type === 'godzilla' && !m.spawnedByEgg);
            const spots = [
                { ang: 1.9, dist: 92 },
                { ang: -1.45, dist: 128 }
            ];
            for (let i = existing.length; i < 2; i++) {
                const sp = spots[i % spots.length];
                const ang = sp.ang + (Math.random() - 0.5) * 0.55;
                const d = sp.dist + Math.random() * 18;
                const gx = Math.round(player.x + Math.cos(ang) * d) + 0.5;
                const gz = Math.round(player.z + Math.sin(ang) * d) + 0.5;
                spawnSingleGodzilla(gx, gz, false);
            }
            return mobs.filter(m => m.type === 'godzilla').length;
        }

        function getGodzillaMouthPos(gz) {
            const sc = (gz.height || 68) / 70;
            const s = Math.sin(gz.yaw), c = Math.cos(gz.yaw);
            const lx = 0, ly = 56.5 * sc, lz = 13.8 * sc;
            return {
                x: gz.x + lx * c + lz * s,
                y: gz.y + ly,
                z: gz.z - lx * s + lz * c
            };
        }

        // 🦖🔥⚡ GODZILLA ATOMIC MOUTH LASER: EXACT same 100,000× TNT & 5,000,000 DMG power as the Titan Mech Missile!
        function fireGodzillaAtomicLaser(gz, tx, ty, tz, instantImpact = false) {
            if (!gz) return 0;
            gz.yaw = Math.atan2(tx - gz.x, tz - gz.z);
            gz.laserActiveT = 1.15;
            gz.jawOpen = 1.0;
            gz.chargeT = 0;
            const mouth = getGodzillaMouthPos(gz);
            // Colossal blazing multi-layer Atomic Blue/Cyan/White Mouth Laser beam!
            mechBeams.push({ x0: mouth.x, y0: mouth.y, z0: mouth.z, x1: tx, y1: ty, z1: tz, life: 1.05, maxLife: 1.05, col: [0.16, 0.88, 1.0], radMult: 2.35 });
            mechBeams.push({ x0: mouth.x, y0: mouth.y + 1.1, z0: mouth.z, x1: tx, y1: ty + 1.0, z1: tz, life: 0.90, maxLife: 0.90, col: [0.42, 0.65, 1.0], radMult: 1.65 });
            mechBeams.push({ x0: mouth.x, y0: mouth.y - 0.8, z0: mouth.z, x1: tx, y1: ty - 0.8, z1: tz, life: 0.85, maxLife: 0.85, col: [0.85, 0.98, 1.0], radMult: 1.15 });
            playCraftSfx('laser');
            playCraftSfx('boom');
            playCraftSfx('boom');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');

            // EXACT SAME 100,000× TNT Omega-Nuke crater as the Titan Mech Missile (lag-free time-sliced chunks)!
            const cx = Math.floor(tx), cy = Math.floor(ty), cz = Math.floor(tz);
            const Rx = opMode ? 96 : 78;
            const Ry = opMode ? 68 : 58;
            const Rz = opMode ? 96 : 78;
            const res = carveMegaCrater(cx, cy, cz, Rx, Ry, Rz, instantImpact ? 2 : 1, { instant: Boolean(instantImpact) });
            const blown = res.blown;
            const laserDmg = opPow(GODZILLA_LASER_DMG); // Exact same 5,000,000 DMG (or 5e24 OP) as Mech Missile!
            const laserRad = opMode ? 400 : 240;
            lastGodzillaLaserTnt = GODZILLA_LASER_TNT;
            lastGodzillaLaserDmg = laserDmg;
            lastGodzillaLaserBlocksBlasted = blown;
            godzillaLaserCount++;

            // Vaporize enemy mobs/bosses caught in Godzilla's Atomic Breath blast (excluding Godzilla itself!)
            let zapped = 0;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!m || m === gz || m.type === 'godzilla') continue;
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - tx, m.y - ty, m.z - tz) < laserRad) {
                    m.hp -= laserDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            // If targeting a Titan Mech in range, hit the Mech with massive Kaiju atomic power (Shield blocks 100%!)
            for (const tm of getAllTitanMechs()) {
                if (Math.hypot(tm.x - tx, tm.z - tz) < 42) {
                    damageTitanMech(opPow(50000), '🦖⚡ GODZILLA ATOMIC MOUTH LASER!', tm);
                }
            }
            // Colossal 3D Electric-Blue Atomic Fireball + Shockwave Rings!
            spawnMechExplosion(tx, ty + 6, tz, opMode ? 64 : 52, [0.82, 0.98, 1.0], [0.14, 0.78, 1.0], 1.55);
            spawnMechExplosion(tx, ty + 24, tz, opMode ? 48 : 38, [0.22, 0.92, 1.0], [0.35, 0.45, 1.0], 1.75);
            const dPlayer = Math.hypot(tx - player.x, tz - player.z);
            if (dPlayer < 140) {
                nukeFlashTimer = Math.max(nukeFlashTimer, 0.36);
                cameraShake = Math.max(cameraShake, dPlayer < 65 ? 1.15 : 0.65);
                spawnBreakParticles('#22d3ee', 24);
                spawnBreakParticles('#e0f2fe', 18);
                addPopup(`🦖⚡ GODZILLA ATOMIC MOUTH LASER! 100,000× TNT (${blown.toLocaleString()} blocks blasted${zapped ? `, ${zapped} VAPORIZED` : ''})!`, '#22d3ee');
                announceStatus(`🦖⚡ GODZILLA fired a 100,000× TNT Atomic Mouth Laser (${formatBigNum(laserDmg)} DMG — same power as the Mech Missile)!`);
            }
            syncHUD();
            return blown;
        }

        function tryBreedTitanMechs() {
            if (!godMode || !titanMech || !wildMech) return false;
            if (titanMech.inLove <= 0 || wildMech.inLove <= 0) return false;
            // 📅 One REAL day must pass after breeding a Baby Mech before the parents can breed again!
            if (Date.now() < mechBreedReadyAt) {
                addPopup(`🤖💤 MECHS BRED RECENTLY! Next Baby Mech in ${formatBreedWait(mechBreedReadyAt - Date.now())} (1 real day!)`, '#f472b6');
                announceStatus(`🤖💤 Titan Mechs can breed again in ${formatBreedWait(mechBreedReadyAt - Date.now())} — one real day after the last baby!`);
                return false;
            }
            // Parents breed! Wild Mech bonds as your Partner ('mate') AND a cute Baby Little Mech is born!
            titanMech.inLove = 0;
            wildMech.inLove = 0;
            wildMech.role = 'mate'; // Now the Wild Mech ALSO follows & protects you!
            const bx = (titanMech.x + wildMech.x) * 0.5;
            const bz = (titanMech.z + wildMech.z) * 0.5;
            world.ensureAround(bx, bz, gl, 6);
            const bGroundY = world.groundHeight(bx, bz);
            const bHeight = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(bGroundY, WATER_Y)));
            babyMech = {
                role: 'baby',
                growth: 0.0,       // Starts as cute ~15-block Baby Little Mech, grows 0 -> 1 over 10 REAL minutes!
                grown: false,
                bornAt: Date.now(),
                growDuration: BABY_GROW_SECONDS,
                x: bx,
                y: bGroundY,
                z: bz,
                groundY: bGroundY,
                flyAlt: 14,
                yaw: Math.atan2(player.x - bx, player.z - bz),
                height: bHeight,
                hp: getEffectiveMechMaxHp(true),
                maxHp: getEffectiveMechMaxHp(true),
                regenDelay: 0,
                touchBreedCd: 0,
                hurt: 0,
                eyeGlow: 0,
                inLove: 0,
                flying: false,
                manualFly: false,
                bladeMode: false,
                bladeSlashCd: 0,
                stride: 0,
                fireCd: 1.4,
                armSwing: 0,
                enemyAtkCd: 0,
                sitting: false
            };
            mechBreedCount++;
            mechBreedReadyAt = Date.now() + BREED_COOLDOWN_MS; // 📅 Next Baby Mech only after 1 real day!
            playCraftSfx('levelup');
            playCraftSfx('tame');
            playCraftSfx('diamond');
            spawnBreakParticles('#ec4899', 26);
            spawnBreakParticles('#22d3ee', 24);
            spawnBreakParticles('#fde047', 20);
            addPopup('🌈🤖👶 BABY MECH BORN! GROWS UP IN 10 REAL MINUTES! ALL 3 MECHS FOLLOW YOU!', '#f472b6');
            announceStatus('🌈🤖👶 TITAN MECHS BRED WITH RAINBOW GOD ORE! A Baby Little Mech was born and grows up through time — ALL THREE Mechs now follow you, and you can go inside ALL THREE (tap any green hatch, press X, or tap 🔄 Switch Mech)!');
            syncHUD();
            return true;
        }

        function feedGodOreToMech(targetMech, fromAutoTouch = false) {
            if (!godMode || !targetMech) return false;
            const hasOre = (inv.god_ore || 0) >= 1 || (inv.b_163 || 0) >= 1 || mode === 'creative' || opMode;
            const consumeOneGodOre = () => {
                if (mode === 'creative' || opMode) return;
                if ((inv.god_ore || 0) >= 1) consumeItem('god_ore', 1);
                else if ((inv.b_163 || 0) >= 1) consumeItem('b_163', 1);
            };
            if (targetMech.role === 'baby') {
                // Feeding God Ore to the Baby Mech gives it an extra happy growth boost!
                if (!hasOre) { if (!fromAutoTouch) addPopup('🌈 Find & mine super-rare Rainbow God Ore (10 per world) first!', '#f472b6'); return false; }
                consumeOneGodOre();
                targetMech.growth = Math.min(1, (targetMech.growth || 0) + 0.25);
                // Wall-clock growth: feeding God Ore ages the Baby Mech by 25% of its 10 real minutes!
                if (targetMech.bornAt) targetMech.bornAt -= (targetMech.growDuration || BABY_GROW_SECONDS) * 1000 * 0.25;
                else targetMech.bornAt = Date.now() - targetMech.growth * (targetMech.growDuration || BABY_GROW_SECONDS) * 1000;
                targetMech.inLove = 12;
                targetMech.touchBreedCd = 2.0;
                playCraftSfx('tame');
                spawnBreakParticles('#f472b6', 18);
                addPopup(`🌈👶 FED GOD ORE TO BABY MECH! (${Math.round(targetMech.growth * 100)}% GROWN!)`, '#f472b6');
                syncHUD();
                return true;
            }
            if (!hasOre) {
                if (!fromAutoTouch) {
                    playCraftSfx('hit');
                    addPopup('🌈 Mine super-rare Rainbow God Ore (only 10 in one world) to breed Mechs!', '#f472b6');
                }
                return false;
            }
            // Guarantee a second Mech exists in the Overworld so touching Mech #1 -> Mech #2 always works!
            if (!wildMech && dimension === 'overworld') spawnWildTitanMech();
            targetMech.inLove = 300.0; // Generous 5-minute love timer so touching Mech #1 then Mech #2 always breeds!
            targetMech.touchBreedCd = 2.0;
            playCraftSfx('tame');
            spawnBreakParticles('#ec4899', 22);
            spawnBreakParticles('#fde047', 16);
            const who = targetMech === wildMech ? 'SECOND (WILD) TITAN MECH' : 'FIRST TITAN MECH';
            if (titanMech && wildMech && titanMech.inLove > 0 && wildMech.inLove > 0) {
                consumeOneGodOre();
                tryBreedTitanMechs();
            } else {
                const otherHint = targetMech === wildMech
                    ? 'Now touch the FIRST Titan Mech with 🌈 God Ore and they will breed!'
                    : 'Now touch the SECOND Titan Mech with 🌈 God Ore and they will breed!';
                addPopup(`🌈❤️ TOUCHED ${who}! Touch the other Mech to BREED!`, '#f472b6');
                announceStatus(`🌈❤️ ${who} is ready to breed! ${otherHint}`);
            }
            syncHUD();
            return true;
        }

        // 🌈📦 THE ONE buried Rainbow Sword chest (per world, seeded random underground spot):
        // tap it OR dig it up to claim the ONLY Rainbow Sword ever — it can never respawn!
        function getRainbowChestSpot() {
            return worlds.overworld && worlds.overworld.rainbowChestSpot ? worlds.overworld.rainbowChestSpot : null;
        }
        function isRainbowChestAt(x, y, z) {
            const sp = getRainbowChestSpot();
            return Boolean(sp && !sp.opened && sp.x === x && sp.y === y && sp.z === z);
        }
        function openRainbowChest() {
            const sp = getRainbowChestSpot();
            if (!sp || sp.opened) return false;
            sp.opened = true;
            rainbowChestOpened = true;
            addItem('rainbow_sword', 1);
            if (mode === 'creative' && !creativeHotbar.includes('rainbow_sword')) creativeHotbar[selectedSlot] = 'rainbow_sword';
            else if (mode !== 'creative') {
                const sSlot = survivalHotbar.indexOf('rainbow_sword');
                if (sSlot >= 0) selectedSlot = sSlot;
                else survivalHotbar[selectedSlot] = 'rainbow_sword';
            } else {
                selectedSlot = creativeHotbar.indexOf('rainbow_sword');
            }
            playCraftSfx('levelup');
            playCraftSfx('diamond');
            spawnBreakParticles('#ec4899', 26);
            spawnBreakParticles('#fde047', 22);
            spawnBreakParticles('#22d3ee', 18);
            addPopup('🌈⚔️😲 YOU FOUND THE ONE RAINBOW SWORD! IT KILLS A MECH IN 10 HITS!', '#f472b6');
            announceStatus('🌈⚔️ LEGENDARY! You dug up the buried chest and claimed the ONLY Rainbow Sword in this world! Every Titan Mech takes exactly 10 sword hits to destroy (15,000 DMG each)! There is no second sword!');
            syncHUD();
            return true;
        }

        // 📦 Storage chests (Minecraft-style): every Oak Chest (block 29) has 27 little squares you can
        // put stuff into / take stuff out of. Haunted Castle chests come pre-filled with loot — including
        // a 🌈🍎 Rainbow Apple in EVERY castle chest (throne hall, towers & crypt)!
        let chestStore = {}; // "dim:x,y,z" -> Array(27) of {id, qty}|null
        let openChestPos = null;
        const CHEST_SLOTS = 27, CHEST_STACK_MAX = 64;
        function chestKeyAt(x, y, z) { return dimension + ':' + x + ',' + y + ',' + z; }
        function isInHauntedCastle(x, y, z) {
            const list = (worlds.overworld && worlds.overworld.hauntedCastles) || [];
            return list.some(hc => {
                const r = (hc.radius || 30) + 2;
                const y0 = (hc.basementY !== undefined ? hc.basementY : hc.y - 14) - 2;
                const y1 = hc.topY || (hc.y + 64);
                return Math.abs(x - hc.x) <= r && Math.abs(z - hc.z) <= r && y >= y0 && y <= y1;
            });
        }
        function ensureChestSlots(x, y, z) {
            const key = chestKeyAt(x, y, z);
            const existing = chestStore[key];
            if (Array.isArray(existing) && existing.length === CHEST_SLOTS) return existing;
            const slots = new Array(CHEST_SLOTS).fill(null);
            if (isInHauntedCastle(x, y, z)) {
                let hs = 2166136261 >>> 0;
                for (let ci2 = 0; ci2 < key.length; ci2++) hs = Math.imul(hs ^ key.charCodeAt(ci2), 16777619) >>> 0;
                const rnd = () => { hs = (Math.imul(hs, 1103515245) + 12345) >>> 0; return hs / 4294967296; };
                const used = new Set();
                const put = (id, qty) => { if (!ITEMS[id]) return; let s; do { s = Math.floor(rnd() * CHEST_SLOTS); } while (used.has(s)); used.add(s); slots[s] = { id, qty }; };
                put('rainbow_apple', 1); // 🌈🍎 the cure for horror infection — every castle chest!
                put('spider_potion', 1); // 🟣🕷️ transforms Horror Spiders into rideable normal Spiders!
                put('gold', 2 + Math.floor(rnd() * 4));
                put('iron', 1 + Math.floor(rnd() * 4));
                put('bread', 2);
                put('arrow', 8);
                if (rnd() < 0.5) put('diamond', 1);
                if (rnd() < 0.4) put('golden_apple', 1);
                if (rnd() < 0.4) put('emerald', 2);
            }
            chestStore[key] = slots;
            return slots;
        }
        function depositToChest(x, y, z, id, n) {
            if (!id || !ITEMS[id] || n <= 0) return 0;
            let want = n;
            if (mode !== 'creative' && !opMode) want = Math.min(want, inv[id] || 0);
            if (want <= 0) return 0;
            const slots = ensureChestSlots(x, y, z);
            let left = want;
            for (let i = 0; i < CHEST_SLOTS && left > 0; i++) { // top up matching stacks first
                const s = slots[i];
                if (s && s.id === id && s.qty < CHEST_STACK_MAX) { const add = Math.min(left, CHEST_STACK_MAX - s.qty); s.qty += add; left -= add; }
            }
            for (let i = 0; i < CHEST_SLOTS && left > 0; i++) { // then empty squares
                if (!slots[i]) { const add = Math.min(left, CHEST_STACK_MAX); slots[i] = { id, qty: add }; left -= add; }
            }
            const moved = want - left;
            if (moved > 0 && mode !== 'creative' && !opMode) consumeItem(id, moved);
            return moved;
        }
        function takeFromChest(x, y, z, slotIdx, n = 1) {
            const slots = ensureChestSlots(x, y, z);
            const s = slots[slotIdx];
            if (!s || s.qty <= 0) return 0;
            const taken = Math.min(n, s.qty);
            s.qty -= taken;
            if (s.qty <= 0) slots[slotIdx] = null;
            addItem(s.id, taken);
            return taken;
        }
        function takeAllFromChest(x, y, z) {
            const slots = ensureChestSlots(x, y, z);
            let total = 0;
            for (let i = 0; i < CHEST_SLOTS; i++) if (slots[i]) total += takeFromChest(x, y, z, i, slots[i].qty);
            return total;
        }
        function renderChestDialog() {
            const dlg = document.getElementById('cubecraft-chest-dialog');
            if (!dlg || !openChestPos) return;
            const body = dlg.querySelector('#cc-chest-body');
            if (!body) return;
            const slots = ensureChestSlots(openChestPos.x, openChestPos.y, openChestPos.z);
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            const square = (i) => {
                const s = slots[i];
                const it = s ? ITEMS[s.id] : null;
                const inner = it ? `<span style="font-size:23px;line-height:1;">${it.icon}</span>${s.qty > 1 ? `<b style="position:absolute;right:3px;bottom:2px;font-size:12px;color:#fff;text-shadow:0 1px 2px #000;">${s.qty}</b>` : ''}` : '<span style="opacity:.22;font-size:18px;">·</span>';
                const title = it ? `${it.name} ×${s.qty} — click to take 1` : 'Empty square — click to store 1 of your held item';
                return `<button type="button" data-chest-slot="${i}" title="${title}" aria-label="${title}" style="position:relative;aspect-ratio:1;background:#2b1d0e;border:2px solid #000;border-radius:6px;box-shadow:inset 2px 2px 0 #6b4423,inset -2px -2px 0 #120a02;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;padding:0;">${inner}</button>`;
            };
            let squares = '';
            for (let i = 0; i < CHEST_SLOTS; i++) squares += square(i);
            body.innerHTML =
                `<p style="margin:0 0 8px;color:#e7c9a9;font-size:.92em;">📦 <strong>Chest</strong> — click a little square to <strong>take 1</strong> out, or click an empty/matching square to <strong>store 1</strong> of your held item. In your hands: <strong>${heldIt ? heldIt.icon + ' ' + heldIt.name : '(nothing — pick an item with 1-9 / tap the hotbar)'}</strong></p>` +
                `<div style="display:grid;grid-template-columns:repeat(9,minmax(38px,48px));gap:5px;justify-content:center;">${squares}</div>` +
                `<div style="display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap;">` +
                `<button type="button" data-chest-store-all class="cc-craft-btn">💾 Store ALL held item</button>` +
                `<button type="button" data-chest-take-all class="cc-craft-btn">⬆️ Take EVERYTHING</button></div>`;
            body.querySelectorAll('[data-chest-slot]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const i = Number(btn.getAttribute('data-chest-slot'));
                    const s = slots[i];
                    const held = getHeldItemKey();
                    if (s && (!held || s.id !== held)) {
                        takeFromChest(openChestPos.x, openChestPos.y, openChestPos.z, i, 1);
                        playCraftSfx('place');
                    } else if (held) {
                        const moved = depositToChest(openChestPos.x, openChestPos.y, openChestPos.z, held, 1);
                        if (moved > 0) playCraftSfx('place');
                        else { addPopup('📦 CHEST IS FULL!', '#facc15'); }
                    }
                    renderChestDialog();
                    syncHUD();
                });
            });
            const storeAllBtn = body.querySelector('[data-chest-store-all]');
            if (storeAllBtn) storeAllBtn.addEventListener('click', () => {
                const held = getHeldItemKey();
                if (held) depositToChest(openChestPos.x, openChestPos.y, openChestPos.z, held, (mode === 'creative' || opMode) ? CHEST_STACK_MAX : (inv[held] || 0));
                renderChestDialog();
                syncHUD();
            });
            const takeAllBtn = body.querySelector('[data-chest-take-all]');
            if (takeAllBtn) takeAllBtn.addEventListener('click', () => {
                takeAllFromChest(openChestPos.x, openChestPos.y, openChestPos.z);
                playCraftSfx('levelup');
                renderChestDialog();
                syncHUD();
            });
        }
        function openChestAt(x, y, z) {
            openChestPos = { x, y, z };
            ensureChestSlots(x, y, z);
            playCraftSfx('place');
            const dlg = document.getElementById('cubecraft-chest-dialog');
            mineBtnHeld = false;
            jumpBtnHeld = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) document.exitPointerLock();
            renderChestDialog();
            if (dlg && !dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
            return true;
        }

        // 🌈🤖 GOD ORE SUMMON RITUAL: placing Rainbow God Ore on the ground summons a Titan Mech!
        // Bonus: a straight line of 10 God Ore summons the Ultra Titan Mech PLUS a second line Mech.
        function checkGodOreLineAt(px, py, pz) {
            if (world.get(px, py, pz) !== 163) return false;
            const axes = [{ dx: 1, dz: 0 }, { dx: 0, dz: 1 }];
            for (const ax of axes) {
                // Expand both ways from the placed block: contiguous God Ore with solid ground underneath!
                let sx = px, sz = pz;
                while (world.get(sx - ax.dx, py, sz - ax.dz) === 163 && world.get(sx - ax.dx, py - 1, sz - ax.dz) !== 0) { sx -= ax.dx; sz -= ax.dz; }
                let ex = px, ez = pz;
                while (world.get(ex + ax.dx, py, ez + ax.dz) === 163 && world.get(ex + ax.dx, py - 1, ez + ax.dz) !== 0) { ex += ax.dx; ez += ax.dz; }
                const len = Math.abs(ex - sx) + Math.abs(ez - sz) + 1;
                if (len < 10) continue;
                // Consume exactly the first 10 blocks of the line and spawn both Mechs at its middle!
                const cells = [];
                for (let i = 0; i < 10; i++) cells.push([sx + ax.dx * i, py, sz + ax.dz * i]);
                for (const [cx, cy, cz] of cells) {
                    world.set(cx, cy, cz, 0);
                    recordOnlineBlockEdit(cx, cy, cz, 0);
                }
                const mid = cells[4];
                if (!godMode) toggleGodMode(true); // the ritual wakes God Mode so the Mech can live!
                world.ensureAround(mid[0], mid[2], gl, 8);
                summonTitanMech({ x: mid[0] + 0.5, z: mid[2] + 0.5 }, false);
                const mgY = world.groundHeight(mid[0] + 0.5, mid[2] + 0.5);
                const mHeight = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(mgY, WATER_Y)));
                summonedMech = {
                    role: 'summoned',
                    x: mid[0] + 0.5, y: mgY, z: mid[2] + 0.5,
                    groundY: mgY, flyAlt: 18,
                    yaw: Math.atan2(player.x - (mid[0] + 0.5), player.z - (mid[2] + 0.5)),
                    height: mHeight,
                    hp: getEffectiveMechMaxHp(false),
                    maxHp: getEffectiveMechMaxHp(false),
                    regenDelay: 0, touchBreedCd: 0, hurt: 0, eyeGlow: 0, inLove: 0,
                    flying: false, manualFly: false, bladeMode: false, bladeSlashCd: 0,
                    stride: 0, fireCd: 1.2, armSwing: 0, enemyAtkCd: 0, sitting: false
                };
                godOreLineSpawnCount++;
                playCraftSfx('levelup');
                playCraftSfx('laser');
                playCraftSfx('diamond');
                spawnBreakParticles('#ec4899', 28);
                spawnBreakParticles('#22d3ee', 22);
                spawnBreakParticles('#fde047', 20);
                addPopup('🌈🤖✨ 10 GOD ORE IN A LINE! TWO TITAN MECHS SPAWNED!', '#f472b6');
                announceStatus('🌈🤖✨ Your line of 10 God Ore blocks blazed with rainbow light and spawned an Ultra Titan Mech AND a bonus line Mech! Tap their glowing green pelvis hatches or press X to ride!');
                syncHUD();
                return true;
            }

            // Placing ANY God Ore block summons the Ultra Titan Mech on that exact spot
            // (preserving its HP/inLove/state if already alive instead of wiping it!).
            if (!godMode) toggleGodMode(true); // the ritual wakes God Mode so the Mech can live!
            world.ensureAround(px, pz, gl, 8);
            if (!titanMech || mechDestroyed) {
                summonTitanMech({ x: px + 0.5, z: pz + 0.5 }, false);
            } else {
                const mgY2 = world.groundHeight(px + 0.5, pz + 0.5);
                titanMech.x = px + 0.5;
                titanMech.z = pz + 0.5;
                titanMech.groundY = mgY2;
                titanMech.y = titanMech.flying ? (mgY2 + (titanMech.flyAlt || 18)) : mgY2;
                titanMech.sitting = false;
            }
            godOreLineSpawnCount++;
            playCraftSfx('levelup');
            playCraftSfx('laser');
            playCraftSfx('diamond');
            spawnBreakParticles('#ec4899', 26);
            spawnBreakParticles('#22d3ee', 20);
            spawnBreakParticles('#fde047', 18);
            addPopup('🌈🤖 A PLACED GOD ORE SUMMONED A TITAN MECH!', '#f472b6');
            announceStatus('🌈🤖 Your placed God Ore awakened the Ultra Titan Mech! Tap its glowing green pelvis hatch or press X to ride it. Place 10 God Ore in a line for a bonus Mech!');
            syncHUD();
            return true;
        }

        function toggleMechFly(forceState) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            const want = typeof forceState === 'boolean' ? forceState : !tm.flying;
            tm.flying = want;
            tm.manualFly = want;
            if (want) {
                const baseYNow = Math.max(tm.groundY || 0, dimension === 'overworld' ? WATER_Y : 0);
                tm.flyAlt = Math.max(22, (tm.y - baseYNow) + 18, tm.flyAlt || 22);
            }
            const mName = getMechDisplayName(tm);
            playCraftSfx(want ? 'laser' : 'piston');
            spawnBreakParticles(want ? '#22d3ee' : '#facc15', 16);
            addPopup(want ? `🤖🚀 ${mName} FLIGHT ON! SOARING ABOVE CLOUDS!` : `🤖🥾 ${mName} LANDING!`, '#22d3ee');
            announceStatus(want ? `🤖🚀 ${mName} jetpack engaged — flying high above the clouds!` : `🤖🥾 ${mName} touching down on the ground.`);
            syncHUD();
            return tm.flying;
        }

        // 🪑 SIT / STAND: every friendly Titan Mech sits down & stays put (no following) — press again and they follow you again!
        function toggleMechSit(forceState) {
            const friendly = getAllTitanMechs().filter(tm => tm.role !== 'wild');
            if (!godMode || friendly.length === 0) {
                addPopup('⚡ Turn ON God Mode (G) and summon your Titan Mechs first!', '#fde047');
                announceStatus('⚡ Sit needs friendly Titan Mechs — turn ON God Mode (G) first!');
                return false;
            }
            const wantSit = typeof forceState === 'boolean' ? forceState : !isAnyMechSitting();
            if (wantSit && ridingMech && riddenMech) toggleRideMech(false); // cannot sit while you are inside!
            for (const tm of friendly) tm.sitting = wantSit;
            playCraftSfx(wantSit ? 'tame' : 'levelup');
            spawnBreakParticles(wantSit ? '#facc15' : '#4ade80', 16);
            if (wantSit) {
                addPopup(`🪑🤖 ALL ${friendly.length} MECHS SIT & STAY! THEY WILL NOT FOLLOW YOU NOW!`, '#facc15');
                announceStatus(`🪑🤖 Your ${friendly.length} Titan Mechs are SITTING and staying right here — they will NOT follow you while sitting. Press 🪑 Sit again (or Z) to stand up and follow you again!`);
            } else {
                addPopup('🤖💨 MECHS STAND UP & FOLLOW YOU AGAIN!', '#4ade80');
                announceStatus('🤖💨 All Titan Mechs stood up — they follow you again!');
            }
            syncHUD();
            if (typeof syncCockpitDockUI === 'function') syncCockpitDockUI();
            return wantSit;
        }

        function toggleMechBladeMode(forceState) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            const want = typeof forceState === 'boolean' ? forceState : !tm.bladeMode;
            tm.bladeMode = want;
            playCraftSfx(want ? 'slash' : 'piston');
            spawnBreakParticles(want ? '#22d3ee' : '#cbd5e1', 20);
            spawnBreakParticles(want ? '#facc15' : '#94a3b8', 14);
            addPopup(want ? '⚔️⚡ HYPER BLADE MODE ON! 3.5× SPEED — 50,000 DMG CUTS ANYTHING!' : '⚔️ Mech Blade Mode OFF', want ? '#22d3ee' : '#cbd5e1');
            announceStatus(want ? '⚔️⚡ TITAN MECH HYPER BLADE MODE ACTIVE! 3.5× Speed Boost — 50,000 DMG plasma greatsword slices straight through ANY block!' : '⚔️ Ultra Titan Mech Blade Mode turned OFF.');
            syncHUD();
            return tm.bladeMode;
        }

        function spawnMechExplosion(x, y, z, maxRad, colCore, colRing, life = 1.0) {
            mechExplosions.push({ x, y, z, maxRad, colCore, colRing, life, maxLife: life });
            if (mechExplosions.length > 6) mechExplosions.shift();
        }

        // Big, deep 3D Mech Footprints stamped into the ground on each colossal step or heavy landing!
        function stampMechFootprint(tm, side = -1, force = false) {
            if (!tm || tm.flying) return 0;
            const sc = getMechScale(tm);
            const feet = getMechFootWorldCenters(tm);
            const ft = side < 0 ? feet[0] : feet[1];
            const lastKey = side < 0 ? 'lastFootL' : 'lastFootR';
            const prev = tm[lastKey];
            const minStepDist = Math.max(2.2, 4.8 * sc);
            if (!force && prev && Math.hypot(ft.x - prev.x, ft.z - prev.z) < minStepDist) return 0;
            tm[lastKey] = { x: ft.x, z: ft.z };

            const hw = Math.max(1.2, 3.4 * sc); // ~7 blocks wide for full 70-block Mech!
            const hl = Math.max(1.8, 5.0 * sc); // ~10-11 blocks long!
            const depth = Math.max(1, Math.round(3.6 * sc)); // ~4 blocks DEEP!
            const cosY = Math.cos(tm.yaw), sinY = Math.sin(tm.yaw);
            const maxR = Math.ceil(Math.hypot(hw, hl)) + 1;
            const fcx = Math.floor(ft.x), fcz = Math.floor(ft.z);
            const dirtySet = new Set();
            let stamped = 0;
            for (let dz = -maxR; dz <= maxR; dz++) {
                const wz = fcz + dz;
                for (let dx = -maxR; dx <= maxR; dx++) {
                    const wx = fcx + dx;
                    const rx = (wx + 0.5) - ft.x, rz = (wz + 0.5) - ft.z;
                    // Rotate into foot's local facing rectangle so footprints align with walking direction!
                    const lx = rx * cosY - rz * sinY;
                    const lz = rx * sinY + rz * cosY;
                    if (Math.abs(lx) > hw || Math.abs(lz) > hl) continue;
                    const ccx = Math.floor(wx / CS), ccz = Math.floor(wz / CS);
                    const ch = world.getChunk(ccx, ccz, true);
                    if (!ch) continue;
                    const clx = ((wx % CS) + CS) % CS, clz = ((wz % CS) + CS) % CS;
                    // Find surface block at this column near the Mech's foot Y
                    let topY = -1;
                    const yTopSearch = Math.min(CH - 2, Math.floor(tm.y + 12));
                    const yBotSearch = Math.max(2, Math.floor(tm.y - 12));
                    for (let y = yTopSearch; y >= yBotSearch; y--) {
                        const bid = ch.vox[(y * CS + clz) * CS + clx];
                        if (bid !== 0 && bid !== 8 && bid !== 25 && bid !== 153 && bid !== 156) { topY = y; break; }
                    }
                    if (topY < 2) continue;
                    // Deeper in center of boot, stepped at outer edge for realistic massive boot imprint!
                    const edgeFactor = (Math.abs(lx) > hw * 0.78 || Math.abs(lz) > hl * 0.80) ? 1 : 0;
                    const colDepth = Math.max(1, depth - edgeFactor);
                    for (let d = 0; d < colDepth; d++) {
                        const by = topY - d;
                        if (by <= 1) break;
                        const idx = (by * CS + clz) * CS + clx;
                        const id = ch.vox[idx];
                        if (id === 0 || id === 8 || id === 21 || id === 153 || id === 154 || id === 155 || id === 156 || id === 163) continue;
                        ch.vox[idx] = 0;
                        stamped++;
                    }
                    // Press compressed dark stone/cobbled floor at the bottom of the deep footprint!
                    const floorY = Math.max(1, topY - colDepth);
                    const fIdx = (floorY * CS + clz) * CS + clx;
                    const fId = ch.vox[fIdx];
                    if (fId !== 0 && fId !== 8 && fId !== 21 && fId !== 25 && fId !== 153 && fId !== 154 && fId !== 155 && fId !== 156 && fId !== 163) {
                        ch.vox[fIdx] = (fId === 1 || fId === 2) ? 92 : 14; // Cobbled Deepslate / Cobblestone crushed imprint!
                    }
                    ch.dirty = true;
                    dirtySet.add(`${ccx},${ccz}`);
                }
            }
            if (stamped > 0) {
                for (const ck of dirtySet) {
                    const [ccx, ccz] = ck.split(',').map(Number);
                    for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                        const nb = world.getChunk(ccx + ox, ccz + oz, false);
                        if (nb) nb.dirty = true;
                    }
                }
                mechFootprintCount++;
                lastFootprintBlocks = stamped;
                const dPlayer = Math.hypot(ft.x - player.x, ft.z - player.z);
                // Your own follower/baby/mate Mech walking beside you must NOT shake your screen every step.
                const isOwnMech = (tm === titanMech || tm === babyMech || tm.role === 'mate');
                if (!isOwnMech && dPlayer < 26) {
                    cameraShake = Math.max(cameraShake, 0.06 * sc);
                }
                if (dPlayer < 45) playCraftSfx('step');
            }
            return stamped;
        }

        function performMechBladeSlash(rayOverride = null) {
            const tm = getActiveMech();
            if (!godMode || !tm) return false;
            const sc = getMechScale(tm);
            let dirX, dirY, dirZ;
            if (rayOverride) {
                const len = Math.hypot(rayOverride.x, rayOverride.y, rayOverride.z) || 1;
                dirX = rayOverride.x / len; dirY = rayOverride.y / len; dirZ = rayOverride.z / len;
                tm.yaw = Math.atan2(dirX, dirZ);
            } else if (ridingMech) {
                const ld = lookDir();
                dirX = ld.x; dirY = ld.y; dirZ = ld.z;
                tm.yaw = player.yaw + Math.PI;
            } else {
                dirX = Math.sin(tm.yaw); dirY = -0.15; dirZ = Math.cos(tm.yaw);
            }
            tm.armSwing = 1.0;
            tm.bladeSlashCd = opMode ? 0.10 : 0.28;
            cameraShake = Math.max(cameraShake, opMode ? 0.72 : 0.42);
            playCraftSfx('slash');
            playCraftSfx('boom');

            const handW = mechLocalToWorld(tm, 14.5, 25.5, 8.0);
            const rightX = Math.cos(tm.yaw), rightZ = -Math.sin(tm.yaw);
            const arcSpan = opMode ? 4 : 2;
            const slashLen = opMode ? 54 : 36;
            // 5 (or 9 in OP Mode!) colossal sweeping hyper-plasma slash ribbons in 3D!
            for (let arc = -arcSpan; arc <= arcSpan; arc++) {
                const sweepOff = arc * 4.8;
                const endX = handW.x + dirX * slashLen + rightX * sweepOff;
                const endY = Math.max(2, handW.y + dirY * slashLen + arc * 2.4);
                const endZ = handW.z + dirZ * slashLen + rightZ * sweepOff;
                mechBeams.push({
                    x0: handW.x - rightX * sweepOff * 0.4, y0: handW.y + 3 * sc, z0: handW.z - rightZ * sweepOff * 0.4,
                    x1: endX, y1: endY, z1: endZ,
                    life: 0.56, maxLife: 0.56, col: opMode ? [1.0, 0.35 + (Math.abs(arc) % 3) * 0.25, 0.92] : (arc === 0 ? [1.0, 0.92, 0.20] : (Math.abs(arc) === 1 ? [0.14, 0.96, 1.0] : [0.98, 0.42, 0.14]))
                });
            }

            // Cut straight through ANY block in a huge 36-block-long x 9-block-wide canyon (including Obsidian & Deepslate)!
            const cutStart = { x: tm.x + dirX * 5, y: Math.max(2, Math.min(CH - 6, tm.y + 5)), z: tm.z + dirZ * 5 };
            let cutCount = 0;
            const cutDirty = new Set();
            const fastZero = (bx, by, bz) => {
                if (by <= 0 || by >= CH - 1) return;
                const ccx = Math.floor(bx / CS), ccz = Math.floor(bz / CS);
                const ch = world.getChunk(ccx, ccz, true);
                if (!ch) return;
                const lx = ((bx % CS) + CS) % CS, lz = ((bz % CS) + CS) % CS;
                const idx = (by * CS + lz) * CS + lx;
                const bid = ch.vox[idx];
                if (bid !== 0 && bid !== 8 && bid !== 153 && bid !== 155 && bid !== 156 && bid !== 163) {
                    ch.vox[idx] = 0;
                    world.edits.set(`${bx},${by},${bz}`, 0);
                    ch.dirty = true;
                    cutDirty.add(`${ccx},${ccz}`);
                    cutCount++;
                    blocksMined++;
                }
            };
            const cutSpot = (cx, cy, cz, rad = 4) => {
                for (let dy = -rad; dy <= rad; dy++) {
                    for (let dz = -rad; dz <= rad; dz++) {
                        for (let dx = -rad; dx <= rad; dx++) {
                            if (Math.hypot(dx, dy, dz) <= rad + 0.4) fastZero(cx + dx, cy + dy, cz + dz);
                        }
                    }
                }
            };
            for (let step = 0; step <= 36; step += 1.0) {
                const cx = Math.floor(cutStart.x + dirX * step);
                const cy = Math.floor(cutStart.y + dirY * step * 0.45);
                const cz = Math.floor(cutStart.z + dirZ * step);
                for (let dy = -4; dy <= 4; dy++) {
                    for (let side = -4; side <= 4; side++) {
                        fastZero(Math.round(cx + rightX * side), cy + dy, Math.round(cz + rightZ * side));
                    }
                }
            }
            if (ridingMech) {
                const aimHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, dirX, dirY, dirZ, 240);
                if (aimHit) {
                    cutSpot(aimHit.hit.x, aimHit.hit.y, aimHit.hit.z, 5);
                    spawnMechExplosion(aimHit.hit.x, aimHit.hit.y, aimHit.hit.z, 11, [1.0, 0.92, 0.25], [0.16, 0.96, 1.0], 0.65);
                }
            }
            for (const ck of cutDirty) {
                const [ccx, ccz] = ck.split(',').map(Number);
                for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const nb = world.getChunk(ccx + ox, ccz + oz, false);
                    if (nb) nb.dirty = true;
                }
            }
            lastBladeBlocksCut = cutCount;

            // Slice every hostile mob / boss in the hyper-slash zone for 50,000 DMG (or 5e22 DMG in OP Mode)!
            let sliced = 0;
            const slashDmg = opPow(50000);
            const slashRad = opMode ? 120 : 48;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                const d1 = Math.hypot(m.x - (cutStart.x + dirX * 16), m.z - (cutStart.z + dirZ * 16));
                const d2 = Math.hypot(m.x - tm.x, m.z - tm.z);
                if (d1 < (opMode ? 70 : 28) || d2 < slashRad) {
                    m.hp -= slashDmg;
                    sliced++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            spawnBreakParticles('#22d3ee', 26);
            spawnBreakParticles('#fde047', 22);
            addPopup(`⚔️💥 HYPER BLADE CUT ${cutCount} BLOCKS!${sliced ? ` (${sliced} VAPORIZED!)` : ''}`, '#22d3ee');
            syncHUD();
            return true;
        }

        function cycleMechLaserExplodeMode(forceMode = null) {
            const order = ['auto', 'on', 'off'];
            if (forceMode && order.includes(forceMode)) {
                mechLaserExplodeMode = forceMode;
            } else {
                mechLaserExplodeMode = order[(order.indexOf(mechLaserExplodeMode) + 1) % order.length];
            }
            const desc = mechLaserExplodeMode === 'auto'
                ? '🤖 Laser Eyes: AUTO (Mech explodes ONLY if he wants to!)'
                : (mechLaserExplodeMode === 'on' ? '💥 Laser Eyes: ALWAYS EXPLODE' : '🛡️ Laser Eyes: SAFE (No Explosions)');
            playCraftSfx('place');
            addPopup(desc, mechLaserExplodeMode === 'on' ? '#fb7185' : '#fde047');
            announceStatus(desc);
            syncHUD();
            return mechLaserExplodeMode;
        }

        function cutTerrainIntoRuins(tx, ty, tz, ray = null) {
            // 100x (or 10^18x OP!) Hyper Laser Eyes Cut-in-Ruins: carves a massive jagged molten trench AND shatters surviving rim into charred ruins!
            const cx = Math.floor(tx), cy = Math.floor(ty), cz = Math.floor(tz);
            const R = opMode ? 11.5 : 7.2;
            const ruinBlocks = [83, 14, 92, 119, 83, 16, 14, 119]; // Cracked Stone Bricks, Cobblestone, Cobbled Deepslate, Magma, Obsidian!
            let cut = 0;
            const dirtySet = new Set();
            const carvePoint = (px, py, pz, rad) => {
                const ri = Math.ceil(rad + 1.5);
                const minCx = Math.floor((px - ri) / CS), maxCx = Math.floor((px + ri) / CS);
                const minCz = Math.floor((pz - ri) / CS), maxCz = Math.floor((pz + ri) / CS);
                for (let ccx = minCx; ccx <= maxCx; ccx++) {
                    for (let ccz = minCz; ccz <= maxCz; ccz++) {
                        const ch = world.getChunk(ccx, ccz, true);
                        if (!ch) continue;
                        const bx0 = ccx * CS, bz0 = ccz * CS;
                        const xS = Math.max(bx0, px - ri), xE = Math.min(bx0 + CS - 1, px + ri);
                        const zS = Math.max(bz0, pz - ri), zE = Math.min(bz0 + CS - 1, pz + ri);
                        let touched = false;
                        for (let dy = -ri; dy <= ri; dy++) {
                            const by = py + dy;
                            if (by <= 0 || by >= CH - 1) continue;
                            for (let bz = zS; bz <= zE; bz++) {
                                const dz = bz - pz;
                                const rowOff = (by * CS + (bz - bz0)) * CS;
                                for (let bx = xS; bx <= xE; bx++) {
                                    const d = Math.hypot(bx - px, dy, dz);
                                    if (d > rad + 1.4) continue;
                                    const idx = rowOff + (bx - bx0);
                                    const bid = ch.vox[idx];
                                    if (bid === 0 || bid === 8 || bid === 21 || bid === 153 || bid === 154 || bid === 155 || bid === 156 || bid === 163) continue;
                                    if (bid === 22) { igniteTNT(bx, by, bz, 0.22, true); continue; }
                                    if (d <= rad) {
                                        ch.vox[idx] = 0;
                                        world.edits.set(`${bx},${by},${bz}`, 0);
                                        cut++;
                                        blocksMined++;
                                        touched = true;
                                    } else if (((bx * 13 + by * 7 + bz * 17) & 3) !== 0) {
                                        const rIdx = Math.abs(bx * 7 + by * 11 + bz * 5) % ruinBlocks.length;
                                        ch.vox[idx] = ruinBlocks[rIdx];
                                        world.edits.set(`${bx},${by},${bz}`, ruinBlocks[rIdx]);
                                        touched = true;
                                    }
                                }
                            }
                        }
                        if (touched) { ch.dirty = true; dirtySet.add(`${ccx},${ccz}`); }
                    }
                }
            };
            carvePoint(cx, cy, cz, R);
            if (ray) {
                // Slice a 3-step 14-block molten canyon forward along the beam so structures split wide open in ruins!
                carvePoint(Math.floor(tx + ray.x * 5.0), Math.floor(ty + ray.y * 5.0), Math.floor(tz + ray.z * 5.0), 5.4);
                carvePoint(Math.floor(tx + ray.x * 10.5), Math.floor(ty + ray.y * 10.5), Math.floor(tz + ray.z * 10.5), 4.0);
            }
            for (const ck of dirtySet) {
                const [ccx, ccz] = ck.split(',').map(Number);
                for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const nb = world.getChunk(ccx + ox, ccz + oz, false);
                    if (nb) nb.dirty = true;
                }
            }
            spawnMechExplosion(tx, ty, tz, 13, [1.0, 0.22, 0.28], [1.0, 0.85, 0.22], 0.75);
            cameraShake = Math.max(cameraShake, 0.45);
            lastLaserRuinBlocksCut = cut;
            return cut;
        }

        function toggleMechLaserCutMode(forceState) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            const want = typeof forceState === 'boolean' ? forceState : !mechLaserCutMode;
            mechLaserCutMode = want;
            if (want) {
                // Immediately fire a ruin-cutting Laser Eyes beam where you're looking!
                fireMechLaserEyes(lookDir(), true, true);
                addPopup('👁️💥 HYPER LASER EYES CUT MODE ON! Touch anywhere to slice it into RUINS!', '#fb7185');
                announceStatus('👁️💥 Hyper Laser Eyes Cut Mode ON! Every place you touch or click will be sliced apart and left in ruins (50,000 DMG)!');
            } else {
                addPopup('👁️ Laser Eyes Cut Mode OFF', '#cbd5e1');
            }
            syncHUD();
            return mechLaserCutMode;
        }

        function triggerShieldCounterPulse() {
            const tm = getActiveMech();
            if (!tm) return 0;
            let zapped = 0;
            const pulseRad = opMode ? 120 : 38;
            const pulseDmg = opPow(50000);
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - tm.x, m.z - tm.z) < pulseRad) {
                    m.hp -= pulseDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            spawnMechExplosion(tm.x, tm.y + 32 * getMechScale(tm), tm.z, opMode ? 36 : 22, opMode ? [1.0, 0.88, 0.25] : [0.22, 0.96, 1.0], [0.85, 1.0, 1.0], 0.72);
            return zapped;
        }

        function activateMechShield() {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            if (mechShieldActiveTimer > 0) return true;
            if (mechShieldReloadTimer > 0) {
                playCraftSfx('hit');
                addPopup(`🛡️⏳ Shield reloading (${mechShieldReloadTimer.toFixed(1)}s)...`, '#38bdf8');
                return false;
            }
            mechShieldActiveTimer = opMode ? 4.0 : 2.4; // Blocks 100% of attacks while raised + zaps attackers!
            mechShieldReloadTimer = 2.0; // Takes exactly 2.0 seconds to reload once shield drops!
            const zapped = triggerShieldCounterPulse();
            playCraftSfx('diamond');
            playCraftSfx('portal');
            spawnBreakParticles('#22d3ee', 26);
            addPopup(`🛡️⚡ ${opMode ? '👑 OP ' : ''}HYPER ENERGY SHIELD UP!${zapped ? ` (${zapped} ZAPPED!)` : ' BLOCKING ALL ATTACKS!'}`, '#22d3ee');
            announceStatus('🛡️⚡ Titan Mech Hyper Energy Shield raised! Blocks 100% of attacks + counter-pulse (2s reload).');
            syncHUD();
            return true;
        }

        function triggerMechDash() {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            if (mechDashCd > 0) {
                playCraftSfx('hit');
                return false;
            }
            const yawUse = ridingMech ? (player.yaw + Math.PI) : tm.yaw;
            mechDashDir = { x: Math.sin(yawUse), z: Math.cos(yawUse) };
            mechDashTimer = 0.32;
            mechDashCd = opMode ? 0.25 : 0.65;
            mechDashCount++;
            cameraShake = Math.max(cameraShake, 0.32);
            // Blazing sonic-boom launch streaks & plasma shockwave ring!
            const scD = getMechScale(tm);
            for (const sx of [-10, 0, 10]) {
                const p0 = mechLocalToWorld(tm, sx, 30, -8);
                mechBeams.push({
                    x0: p0.x, y0: p0.y, z0: p0.z,
                    x1: p0.x - mechDashDir.x * 26, y1: p0.y, z1: p0.z - mechDashDir.z * 26,
                    life: 0.45, maxLife: 0.45, col: opMode ? [1.0, 0.45, 0.92] : (sx === 0 ? [1.0, 0.92, 0.25] : [0.16, 0.96, 1.0])
                });
            }
            spawnMechExplosion(tm.x, tm.y + 24 * scD, tm.z, opMode ? 24 : 15, [0.22, 0.96, 1.0], [1.0, 0.90, 0.24], 0.55);
            playCraftSfx('slash');
            playCraftSfx('laser');
            spawnBreakParticles('#22d3ee', 24);
            spawnBreakParticles('#fde047', 18);
            addPopup(opMode ? '💨👑 OP WARP DASH!' : '💨⚡ SUPERSONIC TITAN MECH DASH!', '#38bdf8');
            syncHUD();
            return true;
        }

        function fireMechLaserEyes(rayOverride = null, wantExplodeOverride = null, forceRuins = false) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            const ray = rayOverride || lookDir();
            const eyeY = player.y + 1.52;
            const hit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 260);
            const tx = hit ? hit.hit.x + 0.5 : player.x + ray.x * 54;
            const ty = hit ? hit.hit.y + 0.5 : Math.max(2, eyeY + ray.y * 54);
            const tz = hit ? hit.hit.z + 0.5 : player.z + ray.z * 54;

            if (!ridingMech) tm.yaw = Math.atan2(tx - tm.x, tz - tm.z);
            tm.eyeGlow = 1.25;
            const leftEye = mechLocalToWorld(tm, -2.6, 60.8, 5.8);
            const rightEye = mechLocalToWorld(tm, 2.6, 60.8, 5.8);
            // Blazing twin crimson beams + hot golden core convergence beam (5 prismatic beams in OP Mode)!
            mechBeams.push({ x0: leftEye.x, y0: leftEye.y, z0: leftEye.z, x1: tx, y1: ty, z1: tz, life: 0.85, maxLife: 0.85, col: [1.0, 0.12, 0.22] });
            mechBeams.push({ x0: rightEye.x, y0: rightEye.y, z0: rightEye.z, x1: tx, y1: ty, z1: tz, life: 0.85, maxLife: 0.85, col: [1.0, 0.12, 0.22] });
            mechBeams.push({ x0: (leftEye.x + rightEye.x) * 0.5, y0: leftEye.y, z0: (leftEye.z + rightEye.z) * 0.5, x1: tx, y1: ty, z1: tz, life: 0.65, maxLife: 0.65, col: [1.0, 0.86, 0.22] });
            if (opMode) {
                mechBeams.push({ x0: leftEye.x, y0: leftEye.y + 1.4, z0: leftEye.z, x1: tx, y1: ty, z1: tz, life: 0.9, maxLife: 0.9, col: [0.98, 0.25, 0.92] });
                mechBeams.push({ x0: rightEye.x, y0: rightEye.y + 1.4, z0: rightEye.z, x1: tx, y1: ty, z1: tz, life: 0.9, maxLife: 0.9, col: [0.16, 0.96, 1.0] });
            }
            playCraftSfx('laser');

            let zapped = 0;
            const laserDmg = opPow(50000);
            const laserRad = opMode ? 80 : 26;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - tx, m.y - ty, m.z - tz) < laserRad) {
                    m.hp -= laserDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }

            // Laser Eyes: in Cockpit Cut-in-Ruins Mode, ALWAYS slices & leaves touched spot in ruins;
            // otherwise explodes ONLY if the Mech wants to (AUTO / ON / OFF)!
            let willExplode;
            if (forceRuins || (ridingMech && mechLaserCutMode && typeof wantExplodeOverride !== 'boolean')) {
                willExplode = true;
            } else if (typeof wantExplodeOverride === 'boolean') {
                willExplode = wantExplodeOverride;
            } else if (mechLaserExplodeMode === 'on') {
                willExplode = true;
            } else if (mechLaserExplodeMode === 'off') {
                willExplode = false;
            } else {
                const hitTnt = Boolean(hit && hit.hit.id === 22);
                willExplode = zapped > 0 || hitTnt || Math.random() < 0.55;
            }
            lastLaserExploded = willExplode;

            if (willExplode) {
                playCraftSfx('boom');
                const cutCnt = cutTerrainIntoRuins(tx, ty, tz, ray);
                spawnBreakParticles('#ef4444', 32);
                spawnBreakParticles('#fde047', 24);
                addPopup(`👁️💥 ${opMode ? '👑 10¹⁸× ' : ''}HYPER LASER EYES CUT INTO RUINS! (${cutCnt} blocks${zapped ? `, ${zapped} VAPORIZED` : ''})`, '#fb7185');
                announceStatus(`👁️💥 Ultra Titan Mech Hyper Laser Eyes sliced the target into ruins (${cutCnt} blocks cut, ${formatBigNum(laserDmg)} DMG)!`);
            } else {
                spawnBreakParticles('#f43f5e', 18);
                addPopup(`👁️✨ HYPER LASER EYES — SPARED BLOCKS!${zapped ? ` (${zapped} VAPORIZED!)` : ''}`, '#fda4af');
                announceStatus('👁️✨ Ultra Titan Mech fired Twin Hyper Laser Eyes and chose NOT to explode the terrain!');
            }
            syncHUD();
            return true;
        }

        // Ultra-fast flat-typed-array crater carver with time-sliced chunk queue for butter-smooth 60fps missiles!
        function carveSingleCraterChunk(ch, cx, cy, cz, invRx2, invRy2, invRz2, outerR, outerY, rimMax, breakBedrock, rimBlocks) {
            const ccx = ch.cx, ccz = ch.cz;
            const bx0 = ccx * CS, bz0 = ccz * CS;
            const xStart = Math.max(bx0, cx - outerR), xEnd = Math.min(bx0 + CS - 1, cx + outerR);
            const zStart = Math.max(bz0, cz - outerR), zEnd = Math.min(bz0 + CS - 1, cz + outerR);
            if (xStart > xEnd || zStart > zEnd) return { blown: 0, touchedBedrock: false };
            const yStart = Math.max(breakBedrock ? 0 : 1, cy - outerY);
            const yEnd = Math.min(CH - 2, cy + outerY);
            let blown = 0, touched = false, touchedBedrock = false, chainCount = 0;
            const vox = ch.vox;
            for (let by = yStart; by <= yEnd; by++) {
                const dy = by - cy;
                const dyN = dy * dy * invRy2;
                if (dyN > rimMax) continue;
                const yOff = by * CS;
                for (let bz = zStart; bz <= zEnd; bz++) {
                    const dz = bz - cz;
                    const dyzN = dyN + dz * dz * invRz2;
                    if (dyzN > rimMax) continue;
                    const rowOff = (yOff + (bz - bz0)) * CS;
                    for (let bx = xStart; bx <= xEnd; bx++) {
                        const dx = bx - cx;
                        const norm = dyzN + dx * dx * invRx2;
                        if (norm > rimMax) continue;
                        const idx = rowOff + (bx - bx0);
                        const id = vox[idx];
                        if (id === 0 || id === 8 || id === 153 || id === 154 || id === 155 || id === 156 || id === 163) continue;
                        if (id === 21) {
                            touchedBedrock = true;
                            if (!breakBedrock) continue;
                        }
                        if (id === 22 && chainCount < 10) {
                            chainCount++;
                            igniteTNT(bx, by, bz, 0.22, true);
                            continue;
                        }
                        if (norm <= 1.0) {
                            vox[idx] = 0;
                            blown++;
                            touched = true;
                        } else if (((bx * 11 + by * 7 + bz * 13) & 3) === 0) {
                            const rIdx = ((bx * 5 + by * 3 + bz * 7) & 63) % rimBlocks.length;
                            vox[idx] = rimBlocks[rIdx];
                            touched = true;
                        }
                    }
                }
            }
            if (touched) {
                ch.dirty = true;
                for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                    const nb = world.getChunk(ccx + ox, ccz + oz, false);
                    if (nb) nb.dirty = true;
                }
            }
            return { blown, touchedBedrock };
        }

        function drainPendingCraterJobs(maxChunksPerFrame = 8) {
            let done = 0;
            while (pendingCraterJobs.length > 0 && done < maxChunksPerFrame) {
                const job = pendingCraterJobs[0];
                if (job.worldRef !== world || job.idx >= job.chunks.length) {
                    pendingCraterJobs.shift();
                    continue;
                }
                const ch = job.chunks[job.idx++];
                if (ch) {
                    const r = carveSingleCraterChunk(ch, job.cx, job.cy, job.cz, job.invRx2, job.invRy2, job.invRz2, job.outerR, job.outerY, job.rimMax, job.breakBedrock, job.rimBlocks);
                    blocksMined += r.blown;
                }
                done++;
                if (job.idx >= job.chunks.length) pendingCraterJobs.shift();
            }
        }

        function carveMegaCrater(cx, cy, cz, Rx, Ry, Rz, coreChunkRadius = 1, opts = null) {
            const instant = !opts || opts.instant !== false;
            const breakBedrock = Boolean(opts && opts.breakBedrock);
            const invRx2 = 1 / (Rx * Rx), invRy2 = 1 / (Ry * Ry), invRz2 = 1 / (Rz * Rz);
            const rimMax = 1.08;
            const outerR = Math.ceil(Rx * Math.sqrt(rimMax));
            const outerY = Math.ceil(Ry * Math.sqrt(rimMax));
            if (Array.isArray(world.craters)) {
                world.craters.push({ cx, cy, cz, rx: Rx, ry: Ry, rz: Rz, breakBedrock });
                if (world.craters.length > 32) world.craters.shift();
            }
            const impCx = Math.floor(cx / CS), impCz = Math.floor(cz / CS);
            const minCx = Math.floor((cx - outerR) / CS), maxCx = Math.floor((cx + outerR) / CS);
            const minCz = Math.floor((cz - outerR) / CS), maxCz = Math.floor((cz + outerR) / CS);
            const rimBlocks = [119, 16, 83, 92, 119, 14];
            // Never synchronously generate dozens of far chunks (huge lag fix!); carve already-loaded chunks + tiny core only!
            const targetChunks = [];
            for (let ccx = minCx; ccx <= maxCx; ccx++) {
                for (let ccz = minCz; ccz <= maxCz; ccz++) {
                    const createNow = Math.abs(ccx - impCx) <= coreChunkRadius && Math.abs(ccz - impCz) <= coreChunkRadius;
                    const ch = world.getChunk(ccx, ccz, createNow);
                    if (ch) targetChunks.push(ch);
                }
            }
            targetChunks.sort((a, b) => {
                const da = (a.cx - impCx) * (a.cx - impCx) + (a.cz - impCz) * (a.cz - impCz);
                const db = (b.cx - impCx) * (b.cx - impCx) + (b.cz - impCz) * (b.cz - impCz);
                return da - db;
            });
            const syncLimit = instant ? targetChunks.length : Math.min(8, targetChunks.length);
            let blown = 0, touchedBedrock = false;
            for (let i = 0; i < syncLimit; i++) {
                const r = carveSingleCraterChunk(targetChunks[i], cx, cy, cz, invRx2, invRy2, invRz2, outerR, outerY, rimMax, breakBedrock, rimBlocks);
                blown += r.blown;
                if (r.touchedBedrock) touchedBedrock = true;
            }
            blocksMined += blown;
            if (!instant && syncLimit < targetChunks.length) {
                pendingCraterJobs.push({
                    worldRef: world, chunks: targetChunks, idx: syncLimit,
                    cx, cy, cz, invRx2, invRy2, invRz2, outerR, outerY, rimMax, breakBedrock, rimBlocks
                });
                if (pendingCraterJobs.length > 4) pendingCraterJobs.shift();
            }
            return { blown, touchedBedrock };
        }

        function explodeBedrockAt(cx, cz) {
            playCraftSfx('boom');
            playCraftSfx('boom');
            playCraftSfx('boom');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');
            // Shatter & EXPLODE Bedrock (ID 21, down through y = 0, 1, 2!) in a colossal glowing R=22 chasm!
            const res = carveMegaCrater(cx, 1, cz, 22, 8, 22, 1, { instant: true, breakBedrock: true });
            lastBedrockBlocksExploded = res.blown;
            bedrockExplodedCount++;
            spawnMechExplosion(cx, 3, cz, 44, [1.0, 1.0, 1.0], [0.76, 0.22, 1.0], 1.85);
            spawnMechExplosion(cx, 12, cz, 32, [1.0, 0.85, 0.22], [1.0, 0.22, 0.14], 1.65);
            nukeFlashTimer = 0.85;
            cameraShake = 1.5;
            spawnBreakParticles('#a855f7', 36);
            spawnBreakParticles('#fde047', 28);
            addPopup(`⬛☢️💥 10 MISSILES HIT BEDROCK — BEDROCK EXPLODED! (${res.blown.toLocaleString()} blocks shattered!)`, '#c084fc');
            announceStatus(`⬛☢️💥 10 missiles hit Bedrock — BEDROCK EXPLODED & SHATTERED (${res.blown.toLocaleString()} blocks destroyed)!`);
            return res.blown;
        }

        function detonateMechDeathSupernova(tm) {
            if (!tm) return 0;
            playCraftSfx('boom');
            playCraftSfx('boom');
            playCraftSfx('boom');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');
            const cx = Math.floor(tm.x), cz = Math.floor(tm.z);
            // Ground-coupled meltdown center so even a high-flying Mech dying blasts the entire terrain below down to Bedrock!
            const cy = Math.min(Math.floor(tm.y + 12), Math.max(24, Math.floor((tm.groundY || WATER_Y) - 6)));
            // 1,000,000x TNT TITAN MECH DEATH SUPERNOVA EXPLOSION! (Rx=118, Ry=74, Rz=118 bedrock-floor caldera!)
            const res = carveMegaCrater(cx, cy, cz, 118, 74, 118, 2, { instant: true });
            const blown = res.blown;
            lastMechDeathExplosionTnt = 1000000;
            lastMechDeathBlocksBlasted = blown;
            const deathDmg = opPow(10000000);
            let zapped = 0;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - tm.x, m.z - tm.z) < 260) {
                    m.hp -= deathDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            // Colossal layered 3D Supernova Fireballs & Shockwave Rings + White Flash + Mega Shake!
            spawnMechExplosion(tm.x, tm.y + 8, tm.z, 72, [1.0, 1.0, 0.92], [1.0, 0.85, 0.22], 2.1);
            spawnMechExplosion(tm.x, tm.y + 28, tm.z, 58, [1.0, 0.65, 0.14], [1.0, 0.22, 0.08], 2.3);
            spawnMechExplosion(tm.x, tm.y + 52, tm.z, 46, [0.98, 0.35, 0.92], [0.22, 0.96, 1.0], 2.0);
            nukeFlashTimer = 0.9;
            cameraShake = 1.6;
            spawnBreakParticles('#ffffff', 28);
            spawnBreakParticles('#f97316', 28);
            spawnBreakParticles('#fde047', 24);
            addPopup(`☢️💥 1,000,000× TNT MECH DEATH SUPERNOVA! (${blown.toLocaleString()} blocks vaporized${zapped ? `, ${zapped} OBLITERATED` : ''})`, '#ef4444');
            announceStatus(`☢️💥 A Titan Mech died in a 1,000,000× TNT SUPERNOVA EXPLOSION! (${blown.toLocaleString()} blocks obliterated!)`);
            return blown;
        }

        function detonateMechMissile(ms) {
            playCraftSfx('boom');
            playCraftSfx('boom');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');
            const cx = Math.floor(ms.x), cy = Math.floor(ms.y), cz = Math.floor(ms.z);
            const directBedrock = (cy <= 4)
                || world.get(cx, Math.max(0, cy), cz) === 21
                || world.get(cx, Math.max(0, cy - 1), cz) === 21
                || world.get(cx, 0, cz) === 21 && cy <= 10;
            // 10x STRONGER OMEGA-NUKE MISSILE = 100,000x TNT POWER — lag-free time-sliced carving in live play!
            const Rx = opMode ? 96 : 78;
            const Ry = opMode ? 68 : 58;
            const Rz = opMode ? 96 : 78;
            const res = carveMegaCrater(cx, cy, cz, Rx, Ry, Rz, ms.instant ? 2 : 1, { instant: Boolean(ms.instant) });
            const blown = res.blown;
            lastMissileBlocksBlasted = blown;
            // 10x STRONGER BLAST DAMAGE: 5,000,000 DMG (or 5e24 DMG in OP Mode!) within 240 blocks (400m OP)!
            const nukeDmg = opPow(5000000);
            const nukeRad = opMode ? 400 : 240;
            let zapped = 0;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - ms.x, m.y - ms.y, m.z - ms.z) < nukeRad) {
                    m.hp -= nukeDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            // Colossal 3D Omega-Nuke fireballs + shockwave rings + flash + shake!
            spawnMechExplosion(ms.x, ms.y + 6, ms.z, opMode ? 64 : 52, [1.0, 0.98, 0.68], [1.0, 0.36, 0.06], 1.55);
            spawnMechExplosion(ms.x, ms.y + 24, ms.z, opMode ? 48 : 38, opMode ? [0.98, 0.25, 0.92] : [1.0, 0.58, 0.12], opMode ? [0.16, 0.96, 1.0] : [0.95, 0.16, 0.08], 1.75);
            nukeFlashTimer = Math.max(nukeFlashTimer, opMode ? 0.55 : 0.38);
            cameraShake = Math.max(cameraShake, opMode ? 1.35 : 1.10);
            spawnBreakParticles('#f97316', 24);
            spawnBreakParticles('#fde047', 18);

            // Shoot missile 10 times on Bedrock -> BEDROCK EXPLODES!
            if (directBedrock || res.touchedBedrock) {
                bedrockMissileHits++;
                if (bedrockMissileHits >= 10) {
                    bedrockMissileHits = 0;
                    explodeBedrockAt(cx, cz);
                    syncHUD();
                    return blown;
                } else {
                    addPopup(`⬛💥 BEDROCK HIT (${bedrockMissileHits}/10)! Shoot ${10 - bedrockMissileHits} more to EXPLODE BEDROCK!`, '#c084fc');
                    announceStatus(`⬛💥 Missile hit Bedrock (${bedrockMissileHits}/10)! Shoot ${10 - bedrockMissileHits} more missiles on Bedrock to make it explode!`);
                    syncHUD();
                    return blown;
                }
            }

            addPopup(`🚀☢️ ${opMode ? '👑 10¹⁸× ' : ''}100,000× TNT OMEGA-NUKE! (${blown.toLocaleString()} blocks vaporized${zapped ? `, ${zapped} OBLITERATED` : ''})`, '#fb923c');
            announceStatus(`🚀☢️ ${opMode ? 'OP ' : ''}100,000× TNT Omega-Nuke Missile detonated — vaporized ${blown.toLocaleString()} blocks and dealt ${formatBigNum(nukeDmg)} DMG!${zapped ? ` (${zapped} hostiles obliterated!)` : ''}`);
            syncHUD();
            return blown;
        }

        function fireMechMissile(rayOverride = null, instantImpact = false) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                addPopup('⚡ Turn ON God Mode (G) and summon the Titan Mech first!', '#fde047');
                return false;
            }
            const ray = rayOverride || lookDir();
            const eyeY = player.y + 1.52;
            const hit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 260);
            let tx = hit ? hit.hit.x + 0.5 : player.x + ray.x * 56;
            let ty = hit ? hit.hit.y + 0.5 : Math.max(2, eyeY + ray.y * 56);
            let tz = hit ? hit.hit.z + 0.5 : player.z + ray.z * 56;
            // Smart homing lock-on if a hostile/boss is near your crosshair ray!
            if (!rayOverride) {
                let bestMob = null, bestScore = 20;
                for (const m of mobs) {
                    if (!isHostileMob(m) && m.type !== 'dragon') continue;
                    const vx = m.x - player.x, vy = (m.y + 1) - eyeY, vz = m.z - player.z;
                    const proj = vx * ray.x + vy * ray.y + vz * ray.z;
                    if (proj < 4 || proj > 220) continue;
                    const perp = Math.hypot(vx - ray.x * proj, vy - ray.y * proj, vz - ray.z * proj);
                    if (perp < bestScore) { bestScore = perp; bestMob = m; }
                }
                if (bestMob) { tx = bestMob.x; ty = bestMob.y + 1; tz = bestMob.z; }
            }

            if (!ridingMech) tm.yaw = Math.atan2(tx - tm.x, tz - tm.z);
            tm.armSwing = 0.95;
            const muzzle = mechLocalToWorld(tm, 14.4, 60.2, 14.5);
            // Stagger OP triple-salvo speeds slightly so impacts spread smoothly over separate frames with ZERO lag!
            const salvoOffsets = (opMode && !instantImpact) ? [[0, 108], [-14, 92], [14, 80]] : [[0, 105]];
            const rightX = Math.cos(tm.yaw), rightZ = -Math.sin(tm.yaw);
            playCraftSfx('laser');
            playCraftSfx('fuse');
            spawnBreakParticles('#f97316', 14);
            for (const [off, spd] of salvoOffsets) {
                const stx = tx + rightX * off, stz = tz + rightZ * off;
                const sdx = stx - muzzle.x, sdy = ty - muzzle.y, sdz = stz - muzzle.z;
                const sdist = Math.hypot(sdx, sdy, sdz) || 1;
                const ms = {
                    x: muzzle.x, y: muzzle.y, z: muzzle.z,
                    vx: (sdx / sdist) * spd, vy: (sdy / sdist) * spd, vz: (sdz / sdist) * spd,
                    tx: stx, ty, tz: stz,
                    instant: Boolean(instantImpact),
                    life: Math.min(2.4, sdist / spd + 0.10)
                };
                if (instantImpact) {
                    ms.x = stx; ms.y = ty; ms.z = stz;
                    detonateMechMissile(ms);
                } else {
                    if (mechMissiles.length >= 8) mechMissiles.shift();
                    mechMissiles.push(ms);
                }
            }
            if (!instantImpact) {
                addPopup(opMode ? '🚀👑 LAUNCHED TRIPLE 10¹⁸× OMEGA-NUKE SALVO!' : '🚀☢️ LAUNCHED 100,000× TNT OMEGA-NUKE MISSILE!', '#fb923c');
            }
            return true;
        }

        function updateMechMissiles(dt) {
            for (let i = mechMissiles.length - 1; i >= 0; i--) {
                const ms = mechMissiles[i];
                ms.life -= dt;
                ms.x += ms.vx * dt;
                ms.y += ms.vy * dt;
                ms.z += ms.vz * dt;
                const nearTarget = Math.hypot(ms.x - ms.tx, ms.y - ms.ty, ms.z - ms.tz) < 2.2;
                const hitBlk = isSolidAt(ms.x, ms.y, ms.z);
                if (ms.life <= 0 || nearTarget || hitBlk) {
                    mechMissiles.splice(i, 1);
                    detonateMechMissile(ms);
                }
            }
        }

        function checkMechStomp(forceTest = false) {
            if (!godMode || !titanMech || titanMech.flying || ridingMech || titanMech.sitting) return false; // 🪑 Sitting Mechs never stomp!
            const tm = titanMech;
            const sc = tm.height / 70;
            const feet = getMechFootWorldCenters(tm);

            // Crush ground hostile mobs standing under either gigantic Mech foot!
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m)) continue;
                if (m.y > tm.y + 5.5 * sc) continue;
                for (const ft of feet) {
                    if (Math.hypot(m.x - ft.x, m.z - ft.z) < 5.5 * sc) {
                        const meta = ANIMAL_META[m.type] || { icon: '💀', name: m.type };
                        m.hp -= 50000;
                        playCraftSfx('boom');
                        if (m.hp <= 0) handleMobDeath(m, i);
                        addPopup(`🦶💥 MECH STOMPED ${meta.icon} ${meta.name.toUpperCase()}!`, '#fb923c');
                        break;
                    }
                }
            }

            if (stompCd > 0 && !forceTest) return false;
            let steppedOnPlayer = false;
            if (player.y <= tm.y + 5.2 * sc) {
                for (const ft of feet) {
                    if (Math.hypot(player.x - ft.x, player.z - ft.z) < 5.4 * sc) {
                        steppedOnPlayer = true;
                        break;
                    }
                }
            }
            if (!steppedOnPlayer) return false;

            // INSTANT DEATH if the Ultra Titan Mech steps on you (even in God Mode)!
            mechStompCount++;
            stompCd = 3.2;
            hurtFlash = 0.85;
            playCraftSfx('boom');
            playCraftSfx('hurt');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');
            spawnBreakParticles('#ef4444', 32);
            spawnBreakParticles('#fde047', 18);
            const sp = getSafeStompRespawnPoint(tm);
            player.x = sp.x; player.y = sp.y; player.z = sp.z;
            player.vy = 0; fallPeakY = sp.y;
            hearts = MAX_HEARTS; hunger = MAX_HUNGER; air = 10;
            addPopup('🦶💀 STOMPED BY THE ULTRA TITAN MECH! INSTANT DEATH!', '#ef4444');
            announceStatus('🦶💀 The Ultra Titan Mech stepped on you — INSTANT DEATH! Watch out for its giant feet!');
            syncHUD();
            return true;
        }

        function updateStrongMobScanner(dt) {
            const tm = getActiveMech();
            if (!godMode || !tm) {
                scannerAlertTimer = 0;
                scannerTarget = null;
                return false;
            }
            if (scannerCooldown > 0 && scannerAlertTimer <= 0) {
                scannerCooldown = Math.max(0, scannerCooldown - dt);
            }
            let bestMob = null, bestD = 96;
            for (const m of mobs) {
                if (!STRONG_MOB_TYPES.has(m.type)) continue;
                const d = Math.hypot(m.x - tm.x, m.z - tm.z);
                if (d < bestD) { bestD = d; bestMob = m; }
            }
            if (bestMob) {
                const meta = ANIMAL_META[bestMob.type] || { icon: '⚠️', name: bestMob.type };
                scannerTarget = { type: bestMob.type, name: meta.name, icon: meta.icon, dist: Math.round(bestD) };
                if (scannerAlertTimer <= 0 && scannerCooldown <= 0) {
                    scannerAlertTimer = 5.0; // Full 5-second alert sound!
                    scannerBeepCd = 0;
                    scannerCooldown = 9.0;
                    addPopup(`🚨 STRONG MOB SCANNER ALERT! ${meta.icon} ${meta.name.toUpperCase()} (${Math.round(bestD)}m)!`, '#ef4444');
                    announceStatus(`🚨 STRONG MOB SCANNER ALERT! ${meta.icon} ${meta.name} detected ${Math.round(bestD)} blocks away! (5s alarm)`);
                }
            } else if (scannerAlertTimer <= 0) {
                scannerTarget = null;
                scannerCooldown = 0;
            }

            if (scannerAlertTimer > 0) {
                scannerAlertTimer = Math.max(0, scannerAlertTimer - dt);
                scannerBeepCd -= dt;
                if (scannerBeepCd <= 0) {
                    scannerBeepCd = 0.45;
                    playCraftSfx('scanner');
                }
                return true;
            }
            return false;
        }

        function toggleRideMech(forceState, targetMech = null) {
            const rideable = getRideableMechs();
            if (!godMode || rideable.length === 0) {
                ridingMech = false;
                riddenMech = null;
                addPopup('⚡ Turn ON God Mode (G) and summon a Titan Mech first!', '#fde047');
                syncHUD();
                return false;
            }
            // Pick target Mech when boarding: explicit target -> hovered rideable Mech -> nearest rideable Mech!
            let chosen = null;
            if (targetMech && isMechRideable(targetMech) && rideable.includes(targetMech)) {
                chosen = targetMech;
            }
            const switchingDirectly = Boolean(ridingMech && chosen && chosen !== riddenMech && forceState !== false);
            const want = switchingDirectly ? true : (typeof forceState === 'boolean' ? forceState : !ridingMech);
            if (!switchingDirectly && want === ridingMech) return ridingMech;

            if (want) {
                if (!chosen) {
                    if (hoveredMechObj && isMechRideable(hoveredMechObj) && rideable.includes(hoveredMechObj)) {
                        chosen = hoveredMechObj;
                    } else {
                        let bestD = Infinity;
                        for (const rm of rideable) {
                            const d = Math.hypot(rm.x - player.x, rm.z - player.z);
                            if (d < bestD) { bestD = d; chosen = rm; }
                        }
                    }
                }
                if (!chosen) chosen = rideable[0];
                clearKrakenWrap();
                ridingMech = true;
                riddenMech = chosen;
                if (chosen.sitting) chosen.sitting = false; // 🪑 Boarding a sitting Mech stands THAT Mech up so you can pilot it!
                const tm = riddenMech;
                const sc = getMechScale(tm);
                // Board cockpit! Keep Mech's current ground/fly state — NEVER force it to fly!
                player.yaw = tm.yaw - Math.PI;
                player.pitch = -0.18;
                player.x = tm.x + Math.sin(tm.yaw) * 6.8 * sc;
                player.z = tm.z + Math.cos(tm.yaw) * 6.8 * sc;
                player.y = tm.y + 59.0 * sc;
                player.vy = 0;
                fallPeakY = player.y;
                playCraftSfx('levelup');
                playCraftSfx('piston');
                spawnBreakParticles('#22c55e', 18);
                const mName = getMechDisplayName(tm);
                const squadHint = rideable.length > 1 ? ` (${rideable.indexOf(tm) + 1}/${rideable.length} — tap 🔄 Switch to hop between all ${rideable.length} Mechs!)` : '';
                addPopup(`🤖🎮 RIDING ${mName}!${squadHint}`, '#4ade80');
                announceStatus(`🤖🎮 Boarded ${mName} cockpit!${squadHint} WASD moves, Click/B fires Beam or Blade, N shoots 100,000× Nukes, L fires Laser Eyes, V flies, X exits!`);
            } else {
                const tm = riddenMech || getActiveMech();
                ridingMech = false;
                riddenMech = null;
                mechLaserCutMode = false;
                stompCd = 3.2;
                if (tm) {
                    const sc = getMechScale(tm);
                    const exitDist = Math.max(7, 16 * sc);
                    const exitX = tm.x + Math.cos(tm.yaw) * exitDist;
                    const exitZ = tm.z - Math.sin(tm.yaw) * exitDist;
                    world.ensureAround(exitX, exitZ, gl, 4);
                    const exitY = world.groundHeight(exitX, exitZ) + 0.001;
                    player.x = exitX; player.y = exitY; player.z = exitZ;
                    player.vy = 0; fallPeakY = exitY;
                }
                playCraftSfx('piston');
                addPopup(`🚪 Exited ${getMechDisplayName(tm)} Cockpit`, '#cbd5e1');
                announceStatus(`🚪 Safely exited ${getMechDisplayName(tm)} cockpit!`);
            }
            syncHUD();
            return ridingMech;
        }

        function switchRideMech() {
            const rideable = getRideableMechs();
            if (!godMode || rideable.length === 0) {
                addPopup('⚡ Turn ON God Mode (G) and breed Mechs to switch between all 3!', '#fde047');
                return false;
            }
            if (!ridingMech || !riddenMech || !rideable.includes(riddenMech)) {
                return toggleRideMech(true, rideable[0]);
            }
            const curIdx = rideable.indexOf(riddenMech);
            const nextMech = rideable[(curIdx + 1) % rideable.length];
            return toggleRideMech(true, nextMech);
        }

        // 🌈⚔️ One shared melee path (canvas clicks + tests): Rainbow Sword deals exactly maxHp/10 per hit = 10-shot Mech kill!
        function damageMechByHeldTool(tm) {
            if (!tm) return false;
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            if (heldIt && heldIt.rainbowSword) {
                const swordDmg = Math.max(1, Math.ceil((tm.maxHp || TITAN_MECH_MAX_HP) / RAINBOW_SWORD_MECH_SHOTS));
                handSwing = 1.0;
                return damageTitanMech(swordDmg, '🌈⚔️ RAINBOW SWORD HIT!', tm);
            }
            const toolDmg = Math.max(10, getHeldToolInfo().dmg || 10);
            return damageTitanMech(toolDmg, '⚔️ HIT TITAN MECH!', tm);
        }

        function damageTitanMech(dmg, sourceMsg = '💥 TITAN MECH HIT!', targetMech = null) {
            const tm = targetMech || getActiveMech();
            if (!tm || dmg <= 0) return false;
            // Energy Shield blocks 100% of incoming attacks on your active/ridden Mech + fires 50,000 DMG counter-pulse!
            if (tm === getActiveMech() && mechShieldActiveTimer > 0) {
                mechShieldBlocksCount++;
                const zapped = triggerShieldCounterPulse();
                playCraftSfx('diamond');
                spawnBreakParticles('#22d3ee', 20);
                addPopup(`🛡️⚡ HYPER SHIELD BLOCKED ATTACK (0 DMG${zapped ? ` • ${zapped} ZAPPED` : ''})!`, '#22d3ee');
                return false;
            }
            const effDmg = Math.round(dmg);
            tm.hp = Math.max(0, Math.round(tm.hp - effDmg));
            tm.hurt = 0.42;
            tm.regenDelay = 3.0;
            playCraftSfx('hurt');
            spawnBreakParticles('#ef4444', 12);
            spawnBreakParticles('#facc15', 8);
            if (tm.hp <= 0) {
                // 1,000,000x TNT TITAN MECH DEATH SUPERNOVA EXPLOSION!
                detonateMechDeathSupernova(tm);
                if (ridingMech && riddenMech === tm) {
                    const ex = tm.x + 16, ez = tm.z + 16;
                    const ey = world.groundHeight(ex, ez) + 0.001;
                    ridingMech = false;
                    riddenMech = null;
                    mechLaserCutMode = false;
                    player.x = ex; player.y = ey; player.z = ez; player.vy = 0; fallPeakY = ey;
                }
                if (tm === titanMech) {
                    titanMech = null;
                    mechDestroyed = true;
                    addPopup('🤖☢️ ULTRA TITAN MECH DIED — 1,000,000× TNT EXPLOSION! Use 🤖 Spawn Egg to summon a new one!', '#ef4444');
                    announceStatus('🤖☢️ Your Ultra Titan Mech died in a 1,000,000× TNT explosion! Use the 🤖 Ultra Titan Mech Spawn Egg in God Mode to summon a fresh one!');
                } else if (tm === wildMech) {
                    wildMech = null;
                    addPopup('🤖☢️ PARTNER/WILD TITAN MECH DIED — 1,000,000× TNT EXPLOSION!', '#ef4444');
                } else if (tm === babyMech) {
                    babyMech = null;
                    addPopup('🤖☢️ BABY TITAN MECH DIED — 1,000,000× TNT EXPLOSION!', '#ef4444');
                } else if (tm === summonedMech) {
                    summonedMech = null;
                    addPopup('🤖☢️ GOD ORE LINE TITAN MECH DIED — 1,000,000× TNT EXPLOSION!', '#ef4444');
                }
            } else {
                addPopup(`${sourceMsg} -${formatBigNum(effDmg)} HP (🤖 ${formatBigNum(tm.hp)}/${formatBigNum(tm.maxHp)})`, '#fb923c');
            }
            syncHUD();
            return true;
        }

        function useSpawnEgg(itemKey, hit = null, aimRay = null) {
            const it = ITEMS[itemKey];
            if (!it || !it.spawnMob) return false;
            const mType = it.spawnMob;
            const ray = aimRay || lookDir();
            const eyeY = player.y + 1.52;
            if (mType === 'titan_mech') {
                if (!godMode) {
                    playCraftSfx('hit');
                    addPopup('⚡ Turn ON God Mode (G) to use the Ultra Titan Mech Spawn Egg!', '#fde047');
                    announceStatus('⚡ The 🤖 Ultra Titan Mech Spawn Egg only works in ⚡ God Mode! Press God Mode (G) first!');
                    return false;
                }
                const hLen = Math.hypot(ray.x, ray.z) || 1;
                const tx = hit ? hit.hit.x + 0.5 : player.x + (ray.x / hLen) * 24;
                const tz = hit ? hit.hit.z + 0.5 : player.z + (ray.z / hLen) * 24;
                // Always spawn grounded (flyStart = false) — press V to fly!
                summonTitanMech({ x: tx, z: tz }, false);
                if (!wildMech && dimension === 'overworld') spawnWildTitanMech();
                playCraftSfx('levelup');
                playCraftSfx('laser');
                spawnBreakParticles('#22d3ee', 26);
                spawnBreakParticles('#fde047', 18);
                addPopup(`🤖🥚 ULTRA TITAN MECH SPAWNED! (${TITAN_MECH_MAX_HP}/${TITAN_MECH_MAX_HP} HP)`, '#22d3ee');
                announceStatus(`🤖🥚 Summoned a brand-new ${TITAN_MECH_MAX_HP} HP Ultra Titan Mech on the ground! Tap its glowing green pelvis hatch (or press X) to ride it, or V to fly!`);
                syncHUD();
                return true;
            }
            if (mType === 'godzilla') {
                if (!godMode) {
                    playCraftSfx('hit');
                    addPopup('⚡ Turn ON God Mode (G) to use the 🦖 Godzilla Spawn Egg!', '#fde047');
                    announceStatus('⚡ The 🦖 Godzilla Spawn Egg only works in ⚡ God Mode! Press God Mode (G) first!');
                    return false;
                }
                const hLen = Math.hypot(ray.x, ray.z) || 1;
                const gx = hit ? hit.hit.x + 0.5 : player.x + (ray.x / hLen) * 34;
                const gz = hit ? hit.hit.z + 0.5 : player.z + (ray.z / hLen) * 34;
                const gMob = spawnSingleGodzilla(gx, gz, true);
                if (gMob) gMob.provoked = true;
                playCraftSfx('boom');
                playCraftSfx('laser');
                spawnBreakParticles('#22d3ee', 26);
                spawnBreakParticles('#4ade80', 18);
                addPopup(`🦖🥚 GODZILLA SPAWNED! (${formatBigNum(getEffectiveMechMaxHp(false))} HP • 100,000× TNT ATOMIC LASER!)`, '#22d3ee');
                announceStatus('🦖🥚 Summoned GODZILLA! Same power as the Ultra Titan Mech — watch out for its 100,000× TNT Atomic Mouth Laser!');
                syncHUD();
                return true;
            }
            if (mType === 'kraken') {
                const hLen = Math.hypot(ray.x, ray.z) || 1;
                const kx = hit ? hit.hit.x + 0.5 : player.x + (ray.x / hLen) * 10;
                const kz = hit ? hit.hit.z + 0.5 : player.z + (ray.z / hLen) * 10;
                const kr = spawnSingleKraken(kx, kz, true);
                if (kr) {
                    const gy = world.groundHeight(kx, kz);
                    kr.y = world.get(Math.floor(kx), WATER_Y, Math.floor(kz)) === 8 ? WATER_Y - 1.4 : gy;
                }
                playCraftSfx('boom');
                spawnBreakParticles('#be123c', 22);
                spawnBreakParticles('#38bdf8', 16);
                addPopup(`🦑🥚 OCEAN KRAKEN SPAWNED! (${KRAKEN_MAX_HP} HP • TENTACLE WRAP!)`, '#fb7185');
                announceStatus(`🦑🥚 Summoned a super powerful Ocean Kraken (${KRAKEN_MAX_HP} HP)! Its tentacles wrap up prey and drain health fast!`);
                syncHUD();
                return true;
            }
            if (mode === 'survival' && !godMode && !consumeItem(itemKey, 1)) return false;
            const useHit = hit || raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 24);
            let sx, sy, sz;
            if (useHit && useHit.prev) {
                sx = useHit.prev.x + 0.5;
                sz = useHit.prev.z + 0.5;
                world.ensureAround(sx, sz, gl, 2);
                sy = useHit.prev.y;
                if (mType !== 'dragon' && mType !== 'wither' && mType !== 'blaze') {
                    const belowId = world.get(Math.floor(sx), Math.floor(sy) - 1, Math.floor(sz));
                    if (!world.isMobFloorBlock(belowId)) sy = world.groundHeight(sx, sz);
                }
            } else {
                const hLen = Math.hypot(ray.x, ray.z) || 1;
                sx = Math.floor(player.x + (ray.x / hLen) * 5.0) + 0.5;
                sz = Math.floor(player.z + (ray.z / hLen) * 5.0) + 0.5;
                world.ensureAround(sx, sz, gl, 2);
                sy = world.groundHeight(sx, sz);
            }
            const hpMap = { pig: 3, cow: 3, sheep: 3, chicken: 3, wolf: 6, spider: 8, villager: 10, ghost: 12, chicken_jockey: 10, zombie: 6, skeleton: 6, creeper: 6, piglin: 7, blaze: 8, wither_skeleton: 10, enderman: 12, dragon: 40, wither: 60, warden: 100 };
            const mHp = hpMap[mType] || 6;
            const spawnY = (mType === 'dragon') ? Math.max(sy + 12, player.y + 4) : ((mType === 'wither' || mType === 'blaze' || mType === 'ghost') ? sy + 2.2 : sy);
            const eggMob = {
                type: mType, face: 'normal', tamed: false, angry: false, spawnedByEgg: true,
                x: sx, y: spawnY, z: sz,
                hoverBaseY: spawnY,
                orbitAng: Math.random() * Math.PI * 2,
                yaw: Math.atan2(player.x - sx, player.z - sz),
                hp: mHp, maxHp: mHp, timer: 1.5, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, fuse: 0, shootCd: 2.0, biteCd: 0, tpCd: 0
            };
            mobs.push(eggMob);
            // ☠️ Haunted Mode outbreak starts with EXACTLY ONE horror animal — newly spawned
            // farm animals stay normal until the infected horror animal touches them!
            if (hauntedMode && HORROR_ANIMAL_TYPES.has(mType)) {
                addPopup(`🥚 ${(ANIMAL_META[mType] || {}).icon || ''} SPAWNED NORMAL — HORROR TOUCH WILL INFECT IT!`, '#fde047');
            }
            handSwing = 1.0;
            const meta = ANIMAL_META[mType] || { icon: '🥚', name: mType };
            playCraftSfx(mType === 'dragon' || mType === 'wither' || mType === 'warden' ? 'portal' : 'place');
            spawnBreakParticles(it.color || '#38bdf8', 14);
            addPopup(`🥚 Spawned ${meta.icon} ${meta.name}!`, it.color || '#4ade80');
            announceStatus(`🥚 Used ${it.name} — spawned ${meta.icon} ${meta.name} right in front of you!`);
            syncHUD();
            return true;
        }

        function toggleGodMode(forceState) {
            const want = typeof forceState === 'boolean' ? forceState : !godMode;
            godMode = want;
            if (godMode) {
                hearts = MAX_HEARTS;
                hunger = MAX_HUNGER;
                air = 10;
                flyMode = true;
                // Place the strictly 10 super-rare Rainbow God Ore blocks in this Overworld!
                if (worlds.overworld && typeof worlds.overworld.enableGodOre === 'function') {
                    worlds.overworld.enableGodOre();
                }
                // Automatically grant the 🤖 Ultra Titan Mech Spawn Egg in God Mode!
                addItem('egg_titan_mech', 1);
                if (mode === 'creative' && !creativeHotbar.includes('egg_titan_mech')) {
                    creativeHotbar[7] = 'egg_titan_mech';
                }
                summonTitanMech(null, false);
                // Spawn 2nd Wild Titan Mech FAR AWAY (never right next to you!) — follow its giant footprints to find it!
                if (!wildMech && dimension === 'overworld') spawnWildTitanMech();
                // Spawn colossal God Mode GODZILLAS (same 150,000 HP power as Mech + 100,000× TNT Atomic Mouth Laser!)
                if (dimension === 'overworld') spawnGodzillas();
                playCraftSfx('levelup');
                playCraftSfx('laser');
                spawnBreakParticles('#22d3ee', 28);
                spawnBreakParticles('#facc15', 22);
                const remOre = worlds.overworld ? worlds.overworld.getRemainingGodOre().length : MAX_GOD_ORE_PER_WORLD;
                addPopup(`⚡ GOD MODE ON! 🤖 MECH + 👣 FOLLOW FOOTPRINTS FOR 2ND MECH + 🦖 GODZILLAS!`, '#fde047');
                announceStatus(`⚡ GOD MODE ACTIVE! Your Follower Mech spawned right next to you — follow the GIANT FOOTPRINTS to find the distant 2nd Mech, watch out for towering 🦖 GODZILLAS (1,500,000 HP — 10× stronger! + Atomic Mouth Laser!), and find ${remOre} Rainbow God Ores!`);
            } else {
                if (ridingMech && riddenMech) toggleRideMech(false);
                ridingMech = false;
                riddenMech = null;
                mechLaserCutMode = false;
                mechShieldActiveTimer = 0; mechShieldReloadTimer = 0; mechDashTimer = 0; mechDashCd = 0;
                titanMech = null;
                wildMech = null;
                babyMech = null;
                summonedMech = null;
                mechDestroyed = false;
                mechBeams = [];
                mechMissiles = [];
                mechExplosions = [];
                mobs = mobs.filter(m => m.type !== 'godzilla' || m.spawnedByEgg);
                syncOceanKrakens();
                if (worlds.overworld && typeof worlds.overworld.setWildMechTrail === 'function') {
                    worlds.overworld.setWildMechTrail([]);
                }
                cameraShake = 0;
                scannerAlertTimer = 0;
                scannerTarget = null;
                if (mode === 'survival') flyMode = false;
                playCraftSfx('place');
                addPopup('⚡ God Mode OFF', '#cbd5e1');
                announceStatus('⚡ God Mode turned OFF — Titan Mechs dismissed.');
            }
            syncHUD();
            render3D(); renderHUD();
            return godMode;
        }

        function triggerMechStrike(rayOverride = null) {
            const tm = getActiveMech();
            if (!godMode || !tm) return false;
            const ray = rayOverride || lookDir();
            const eyeY = player.y + 1.52;
            const hit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 240);
            let tx = hit ? hit.hit.x + 0.5 : player.x + ray.x * 46;
            let ty = hit ? hit.hit.y + 0.5 : Math.max(2, player.y + ray.y * 46);
            let tz = hit ? hit.hit.z + 0.5 : player.z + ray.z * 46;
            // Smart crosshair mob lock-on so shooting a Warden/Dragon/Wither in open sky or an open nuke crater ALWAYS hits dead-on!
            let bestMob = null, bestScore = 18;
            for (const m of mobs) {
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                const vx = m.x - player.x, vy = (m.y + 1.2) - eyeY, vz = m.z - player.z;
                const proj = vx * ray.x + vy * ray.y + vz * ray.z;
                if (proj < 0.5 || proj > 220) continue;
                const perp = Math.hypot(vx - ray.x * proj, vy - ray.y * proj, vz - ray.z * proj);
                if (perp < bestScore) { bestScore = perp; bestMob = m; }
            }
            if (bestMob) { tx = bestMob.x; ty = bestMob.y + 1.0; tz = bestMob.z; }

            const scale = getMechScale(tm);
            const originY = tm.y + 46 * scale;
            // Tri-Core Hyper-Cyan Orbital Sky-Beam (7-Beam Prismatic Storm in 10^18x OP Mode!)
            mechBeams.push({ x0: tm.x, y0: originY, z0: tm.z, x1: tx, y1: ty, z1: tz, life: 0.85, maxLife: 0.85, col: opMode ? [1.0, 0.92, 0.24] : [0.16, 0.96, 1.0] });
            const rX = Math.cos(tm.yaw) * 7.5 * scale, rZ = -Math.sin(tm.yaw) * 7.5 * scale;
            mechBeams.push({ x0: tm.x + rX, y0: originY + 8 * scale, z0: tm.z + rZ, x1: tx, y1: ty, z1: tz, life: 0.72, maxLife: 0.72, col: [0.98, 0.86, 0.22] });
            mechBeams.push({ x0: tm.x - rX, y0: originY + 8 * scale, z0: tm.z - rZ, x1: tx, y1: ty, z1: tz, life: 0.72, maxLife: 0.72, col: [0.62, 0.42, 1.0] });
            mechBeams.push({ x0: tx, y0: Math.min(CH + 80, ty + 90), z0: tz, x1: tx, y1: ty, z1: tz, life: 0.92, maxLife: 0.92, col: [0.22, 0.98, 1.0] });
            if (opMode) {
                for (let ob = 0; ob < 3; ob++) {
                    const ang = (ob / 3) * Math.PI * 2;
                    mechBeams.push({ x0: tx + Math.cos(ang) * 14, y0: Math.min(CH + 85, ty + 95), z0: tz + Math.sin(ang) * 14, x1: tx, y1: ty, z1: tz, life: 0.95, maxLife: 0.95, col: ob === 0 ? [1.0, 0.25, 0.85] : [0.25, 1.0, 0.75] });
                }
            }
            tm.armSwing = 1.0;
            if (!ridingMech) tm.yaw = Math.atan2(tx - tm.x, tz - tm.z);
            cameraShake = Math.max(cameraShake, opMode ? 0.95 : 0.55);
            playCraftSfx('laser');
            playCraftSfx('boom');

            // Vaporize all hostiles, Warden, Wither & Dragon near the strike point (50,000 DMG, or 5e22 DMG in OP Mode!)
            let zapped = 0, killedWarden = false;
            const beamDmg = opPow(50000);
            const beamRad = opMode ? 120 : 36;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (!isHostileMob(m) && m.type !== 'dragon') continue;
                if (Math.hypot(m.x - tx, m.y - ty, m.z - tz) < beamRad) {
                    if (m.type === 'warden') killedWarden = true;
                    m.hp -= beamDmg;
                    zapped++;
                    if (m.hp <= 0) handleMobDeath(m, i);
                }
            }
            // Glowing R=6.5 (or R=11 in OP Mode!) hyper-plasma crater (Bedrock & Portal safe, fast chunk batch!)
            if (hit) {
                const cx = Math.floor(tx), cy = Math.floor(ty), cz = Math.floor(tz);
                const cr = opMode ? 11 : 6;
                const crF = opMode ? 11.4 : 6.5;
                const dSet = new Set();
                for (let dy = -cr; dy <= cr; dy++) {
                    const by = cy + dy;
                    if (by <= 1 || by >= CH - 1) continue;
                    for (let dz = -cr; dz <= cr; dz++) {
                        for (let dx = -cr; dx <= cr; dx++) {
                            if (Math.hypot(dx, dy, dz) > crF) continue;
                            const bx = cx + dx, bz = cz + dz;
                            const ccx = Math.floor(bx / CS), ccz = Math.floor(bz / CS);
                            const ch = world.getChunk(ccx, ccz, true);
                            if (!ch) continue;
                            const idx = (by * CS + (((bz % CS) + CS) % CS)) * CS + (((bx % CS) + CS) % CS);
                            const bid = ch.vox[idx];
                            if (bid !== 0 && bid !== 8 && bid !== 21 && bid !== 153 && bid !== 154 && bid !== 155 && bid !== 156 && bid !== 163) {
                                ch.vox[idx] = 0;
                                world.edits.set(`${bx},${by},${bz}`, 0);
                                ch.dirty = true;
                                dSet.add(`${ccx},${ccz}`);
                            }
                        }
                    }
                }
                for (const ck of dSet) {
                    const [ccx, ccz] = ck.split(',').map(Number);
                    for (const [ox, oz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                        const nb = world.getChunk(ccx + ox, ccz + oz, false);
                        if (nb) nb.dirty = true;
                    }
                }
            }
            spawnMechExplosion(tx, ty, tz, opMode ? 32 : 18, opMode ? [1.0, 0.35, 0.92] : [0.22, 0.98, 1.0], [0.98, 0.88, 0.24], 0.85);
            spawnBreakParticles('#22d3ee', 34);
            spawnBreakParticles('#fde047', 24);
            addPopup(killedWarden ? `🤖⚡ ${opMode ? '👑 10¹⁸× ' : ''}HYPER ORBITAL BEAM VAPORIZED THE WARDEN!` : `🤖⚡ ${opMode ? '👑 10¹⁸× ' : ''}HYPER ORBITAL BEAM!${zapped ? ` (${zapped} VAPORIZED!)` : ''}`, '#22d3ee');
            announceStatus(killedWarden ? `🤖⚡ ULTRA TITAN MECH ONE-SHOTTED THE WARDEN (${formatBigNum(beamDmg)} DMG)!` : `🤖⚡ Ultra Titan Mech fired its Hyper Orbital Cannon (${formatBigNum(beamDmg)} DMG)!${zapped ? ` Obliterated ${zapped} hostiles!` : ''}`);
            return true;
        }

        function updateTitanMech(dt) {
            if (stompCd > 0) stompCd = Math.max(0, stompCd - dt);
            if (cameraShake > 0) { cameraShake = Math.max(0, cameraShake - dt * 2.4); if (cameraShake < 0.03) cameraShake = 0; }
            if (nukeFlashTimer > 0) nukeFlashTimer = Math.max(0, nukeFlashTimer - dt * 1.35);
            if (pendingCraterJobs.length > 0) drainPendingCraterJobs(8);
            for (let i = mechExplosions.length - 1; i >= 0; i--) {
                mechExplosions[i].life -= dt;
                if (mechExplosions[i].life <= 0) mechExplosions.splice(i, 1);
            }
            if (mechBeams.length > 20) mechBeams.splice(0, mechBeams.length - 20);
            // Shield active timer -> 2.0s reload countdown!
            const shieldUiPrev = mechShieldActiveTimer > 0 || mechShieldReloadTimer > 0 || mechDashCd > 0;
            if (mechShieldActiveTimer > 0) {
                mechShieldActiveTimer = Math.max(0, mechShieldActiveTimer - dt);
            } else if (mechShieldReloadTimer > 0) {
                mechShieldReloadTimer = Math.max(0, mechShieldReloadTimer - dt);
            }
            if (mechDashCd > 0) mechDashCd = Math.max(0, mechDashCd - dt);
            const dashTm = getActiveMech();
            if (mechDashTimer > 0 && dashTm) {
                const dashStep = Math.min(dt, mechDashTimer);
                mechDashTimer = Math.max(0, mechDashTimer - dt);
                const dashSpd = opMode ? 280.0 : (dashTm.bladeMode ? 195.0 : 140.0);
                dashTm.x += mechDashDir.x * dashSpd * dashStep;
                dashTm.z += mechDashDir.z * dashSpd * dashStep;
                dashTm.stride += dashStep * 14.0;
                // Ram through hostiles during supersonic turbo dash!
                const dashDmg = opPow(50000);
                const dashRad = opMode ? 65 : 26;
                for (let i = mobs.length - 1; i >= 0; i--) {
                    const m = mobs[i];
                    if (!isHostileMob(m) && m.type !== 'dragon') continue;
                    if (Math.hypot(m.x - dashTm.x, m.z - dashTm.z) < dashRad) {
                        m.hp -= dashDmg;
                        if (m.hp <= 0) handleMobDeath(m, i);
                    }
                }
            }
            if (shieldUiPrev && godMode && getActiveMech()) syncCockpitDockUI();
            for (let i = mechBeams.length - 1; i >= 0; i--) {
                mechBeams[i].life -= dt;
                if (mechBeams[i].life <= 0) mechBeams.splice(i, 1);
            }
            updateMechMissiles(dt);
            if (!godMode) {
                ridingMech = false;
                riddenMech = null;
                mechLaserCutMode = false;
                mechShieldActiveTimer = 0; mechShieldReloadTimer = 0; mechDashTimer = 0; mechDashCd = 0;
                titanMech = null;
                wildMech = null;
                babyMech = null;
                summonedMech = null;
                mechExplosions = [];
                scannerAlertTimer = 0;
                scannerTarget = null;
                return;
            }
            if (!titanMech && !mechDestroyed) {
                summonTitanMech(null, false);
            }
            if (ridingMech && (!riddenMech || !getAllTitanMechs().includes(riddenMech))) {
                ridingMech = false;
                riddenMech = null;
            }
            if (titanMech && titanMech.inLove > 0) titanMech.inLove = Math.max(0, titanMech.inLove - dt);
            if (titanMech && titanMech.touchBreedCd > 0) titanMech.touchBreedCd = Math.max(0, titanMech.touchBreedCd - dt);

            // Auto-Touch Breeding: physically walking up and touching Mech #1 then Mech #2 while holding 🌈 God Ore breeds them immediately!
            if (godMode && !ridingMech && active && !paused && getHeldItemKey() === 'god_ore') {
                for (const tmCheck of getAllTitanMechs()) {
                    if (tmCheck.touchBreedCd > 0) continue;
                    if (tmCheck.role !== 'baby' && (tmCheck.inLove || 0) > 0) continue;
                    const touchDist = Math.hypot(player.x - tmCheck.x, player.z - tmCheck.z);
                    if (touchDist < Math.max(8, 16 * getMechScale(tmCheck))) {
                        feedGodOreToMech(tmCheck, true);
                        break;
                    }
                }
            }

            // Helper to step Companion Partner Mech ('mate') and Growing Baby Little Mech ('baby') — Wild Mech stays put until bred!
            // Both Partner & Baby Mechs can ALSO be entered & piloted directly (when cm === riddenMech)!
            const updateCompanionMech = (cm) => {
                if (!cm) return;
                const isRiddenNow = Boolean(ridingMech && riddenMech === cm);
                if (cm.hurt > 0) cm.hurt = Math.max(0, cm.hurt - dt);
                if (cm.touchBreedCd > 0) cm.touchBreedCd = Math.max(0, cm.touchBreedCd - dt);
                if (cm.regenDelay > 0) cm.regenDelay = Math.max(0, cm.regenDelay - dt);
                else if (cm.hp > 0 && cm.hp < cm.maxHp) cm.hp = Math.min(cm.maxHp, cm.hp + Math.round(opPow(500) * dt));
                if (cm.eyeGlow > 0) cm.eyeGlow = Math.max(0, cm.eyeGlow - dt);
                if (cm.armSwing > 0) cm.armSwing = Math.max(0, cm.armSwing - dt * 2.2);
                if (cm.inLove > 0) cm.inLove = Math.max(0, cm.inLove - dt);
                if (cm.enemyAtkCd > 0) cm.enemyAtkCd = Math.max(0, cm.enemyAtkCd - dt);
                if (cm.bladeSlashCd > 0) cm.bladeSlashCd = Math.max(0, cm.bladeSlashCd - dt);

                const cgy = world.isChunkLoadedAt(cm.x, cm.z) ? world.groundHeight(cm.x, cm.z) : world.estimateGroundY(cm.x, cm.z);
                cm.groundY = cgy;
                cm.height = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(cgy, WATER_Y)));
                const cFlyBaseY = (isRiddenNow && (cm.flyAlt || 0) < 10) ? cgy : Math.max(cgy, dimension === 'overworld' ? WATER_Y : cgy);
                const cTargetY = cm.flying
                    ? Math.max(cgy + 1.5, Math.min(CH + 90, cFlyBaseY + (cm.flyAlt !== undefined ? cm.flyAlt : 18))) + Math.sin(elapsed * 2.2) * 0.9
                    : cgy;
                cm.y += (cTargetY - cm.y) * Math.min(1, dt * (cm.flying ? 5.2 : 5.0));

                // Baby Little Mech grows up in 10 REAL minutes (wall-clock bornAt, 0.22x -> 1.0x and 45,000 -> 150,000 HP!)
                if (cm.role === 'baby' && !cm.grown) {
                    const prevMax = cm.maxHp;
                    const growSecs = cm.growDuration || BABY_GROW_SECONDS;
                    if (cm.bornAt) cm.growth = Math.max(0, Math.min(1, (Date.now() - cm.bornAt) / (growSecs * 1000)));
                    else cm.growth = Math.min(1, (cm.growth || 0) + dt / growSecs);
                    const rawMax = Math.round(BABY_MECH_START_HP + (TITAN_MECH_MAX_HP - BABY_MECH_START_HP) * cm.growth);
                    cm.maxHp = opMode ? (rawMax * OP_MULT) : rawMax;
                    cm.hp = Math.min(cm.maxHp, cm.hp + Math.max(0, cm.maxHp - prevMax));
                    if (cm.growth >= 1.0) {
                        cm.grown = true;
                        cm.hp = getEffectiveMechMaxHp(false);
                        cm.maxHp = getEffectiveMechMaxHp(false);
                        playCraftSfx('levelup');
                        spawnBreakParticles('#22d3ee', 24);
                        spawnBreakParticles('#fde047', 18);
                        addPopup('🤖🌟 YOUR BABY MECH GREW UP INTO A FULL 150,000 HP ULTRA TITAN MECH! ALL 3 GUARD YOU!', '#fde047');
                        announceStatus('🤖🌟 Your Baby Little Mech finished growing up into a full 70-block 150,000 HP Ultra Titan Mech! All 3 Mechs follow & protect you!');
                        syncHUD();
                    }
                }

                if (cm.role === 'wild') {
                    // WILD MECH: stays calmly in its random place and DOES NOT follow the player until bred!
                    const hx = (cm.homeX !== undefined ? cm.homeX : cm.x) - cm.x;
                    const hz = (cm.homeZ !== undefined ? cm.homeZ : cm.z) - cm.z;
                    const hd = Math.hypot(hx, hz);
                    if (hd > 10) {
                        cm.x += (hx / hd) * Math.min(hd, 6.0 * dt);
                        cm.z += (hz / hd) * Math.min(hd, 6.0 * dt);
                        cm.stride += dt * 2.2;
                    } else {
                        cm.yaw += Math.sin(elapsed * 0.6) * dt * 0.25;
                        cm.stride += dt * 0.25;
                    }
                    return;
                }

                // When player is piloting this Mech, pilot controls movement & attacks directly!
                if (isRiddenNow) return;

                // 🪑 SITTING: stay right here! No following, no marching to fights — unsit (🪑 button / Z) to follow again!
                if (cm.sitting) {
                    cm.stride += dt * 0.15; // gentle idle breathing only — position NEVER changes while sitting!
                    return;
                }

                // Bonded Partner ('mate') & Baby/Grown Mech ('baby'): ALWAYS FOLLOW & PROTECT THE PLAYER!
                const sideOff = cm.role === 'mate' ? 22 : -16;
                const backOff = cm.role === 'mate' ? 16 : 18;
                const desiredX = player.x + sideOff;
                const desiredZ = player.z + backOff;
                const dx = desiredX - cm.x, dz = desiredZ - cm.z;
                const d = Math.hypot(dx, dz);
                const maxHold = cm.role === 'baby' ? 12 : 18;
                if (d > 175) {
                    // Instant escort catch-up if player dashed/warped far across the world so all 3 Mechs stay together!
                    cm.x = desiredX;
                    cm.z = desiredZ;
                    const newGy = world.groundHeight(cm.x, cm.z);
                    cm.groundY = newGy;
                    if (!cm.flying) cm.y = newGy;
                    cm.yaw = Math.atan2(player.x - cm.x, player.z - cm.z);
                } else if (d > maxHold) {
                    const baseSpd = (cm.role === 'baby' ? 17.5 : 15.5) * (opMode ? 1.6 : 1.0) * (cm.bladeMode ? 3.5 : 1.0);
                    const spd = d > 55 ? Math.max(baseSpd, d * 0.95) : baseSpd;
                    const step = Math.min(d - maxHold * 0.55, spd * dt);
                    cm.x += (dx / d) * step;
                    cm.z += (dz / d) * step;
                    cm.yaw = Math.atan2(dx, dz);
                    cm.stride += dt * (cm.role === 'baby' ? 5.6 : 4.4);
                } else {
                    cm.stride += dt * 0.45;
                }

                // Auto-protect player: rapid-fire plasma beams at hostiles!
                cm.fireCd = (cm.fireCd || 0) - dt;
                if (cm.fireCd <= 0 && active && !paused) {
                    let targetIdx = -1, bestD = opMode ? 160 : 96;
                    for (let i = 0; i < mobs.length; i++) {
                        const m = mobs[i];
                        if (!isHostileMob(m) && m.type !== 'dragon') continue;
                        const md = Math.hypot(m.x - cm.x, m.z - cm.z);
                        if (m.type === 'godzilla' && !m.provoked && md > 58) continue;
                        if (m.type === 'kraken' && !m.wrappedPrey && md > 46) continue;
                        if (md < bestD) { bestD = md; targetIdx = i; }
                    }
                    if (targetIdx >= 0) {
                        const hm = mobs[targetIdx];
                        if (hm.type === 'godzilla') hm.provoked = true;
                        cm.fireCd = opMode ? 0.35 : 0.85;
                        cm.armSwing = 1.0;
                        cm.yaw = Math.atan2(hm.x - cm.x, hm.z - cm.z);
                        const scC = getMechScale(cm);
                        const colBeam = cm.role === 'baby' ? [1.0, 0.35, 0.85] : [0.78, 0.32, 1.0];
                        mechBeams.push({
                            x0: cm.x, y0: cm.y + 52 * scC, z0: cm.z,
                            x1: hm.x, y1: hm.y + 1.0, z1: hm.z,
                            life: 0.56, maxLife: 0.56, col: colBeam
                        });
                        playCraftSfx('laser');
                        hm.hp -= opPow((cm.role === 'baby' && !cm.grown) ? 25000 : 50000);
                        hm.hurt = 0.45;
                        spawnBreakParticles(cm.role === 'baby' ? '#f472b6' : '#c084fc', 14);
                        if (hm.hp <= 0) handleMobDeath(hm, targetIdx);
                    } else {
                        cm.fireCd = 0.35;
                    }
                }
            };
            updateCompanionMech(wildMech);
            updateCompanionMech(babyMech);
            updateCompanionMech(summonedMech);
            hearts = MAX_HEARTS;
            hunger = MAX_HUNGER;
            air = 10;

            // Strong Mob Scanner (detects Warden, Wither, Dragon, Blazes, Endermen, Creepers, Piglins up to 96m -> 5s alert!)
            if (active && !paused && getActiveMech()) updateStrongMobScanner(dt);

            if (titanMech) {
                const titanIsRidden = Boolean(ridingMech && riddenMech === titanMech);
                if (titanMech.hurt > 0) titanMech.hurt = Math.max(0, titanMech.hurt - dt);
                if (titanMech.regenDelay > 0) titanMech.regenDelay = Math.max(0, titanMech.regenDelay - dt);
                else if (titanMech.hp > 0 && titanMech.hp < titanMech.maxHp) titanMech.hp = Math.min(titanMech.maxHp, titanMech.hp + Math.round(opPow(500) * dt));
                if (titanMech.eyeGlow > 0) titanMech.eyeGlow = Math.max(0, titanMech.eyeGlow - dt);
                if (titanMech.armSwing > 0) titanMech.armSwing = Math.max(0, titanMech.armSwing - dt * 2.2);
                if (titanMech.enemyAtkCd > 0) titanMech.enemyAtkCd = Math.max(0, titanMech.enemyAtkCd - dt);
                if (titanMech.bladeSlashCd > 0) titanMech.bladeSlashCd = Math.max(0, titanMech.bladeSlashCd - dt);

                const gy = world.groundHeight(titanMech.x, titanMech.z);
                titanMech.groundY = gy;
                // NEVER auto-fly on its own! Mech ONLY flies when explicitly toggled with Fly!
                const flyBaseY = (titanIsRidden && (titanMech.flyAlt || 0) < 10) ? gy : Math.max(gy, dimension === 'overworld' ? WATER_Y : gy);
                const targetY = titanMech.flying
                    ? Math.max(gy + 1.5, Math.min(CH + 90, flyBaseY + (titanMech.flyAlt !== undefined ? titanMech.flyAlt : 18))) + Math.sin(elapsed * 2.2) * 0.9
                    : gy;
                titanMech.y += (targetY - titanMech.y) * Math.min(1, dt * (titanMech.flying ? 5.2 : 5.4));
                titanMech.height = Math.min(95, Math.max(70, (CLOUD_Y + 6) - Math.max(gy, WATER_Y)));

                if (!titanIsRidden && titanMech.sitting) {
                    // 🪑 SITTING Follower Mech: stays put and does NOT follow — unsit to march again!
                    titanMech.stride += dt * 0.15;
                } else if (!titanIsRidden) {
                    // Autonomous Mode: follows the player (even when you're riding Partner or Baby Mech!) & slices hostiles in Blade Mode!
                    const bladeBoost = titanMech.bladeMode ? 3.5 : 1.0;
                    const moveSpd = (titanMech.flying ? 22.0 : 14.0) * bladeBoost * (opMode ? 1.6 : 1.0);
                    let chaseTarget = null;
                    if (titanMech.bladeMode && active && !paused) {
                        let bestCD = 96;
                        for (const m of mobs) {
                            if (!isHostileMob(m) && m.type !== 'dragon') continue;
                            const cd = Math.hypot(m.x - titanMech.x, m.z - titanMech.z);
                            if (cd < bestCD) { bestCD = cd; chaseTarget = m; }
                        }
                    }
                    if (chaseTarget) {
                        const cdx = chaseTarget.x - titanMech.x, cdz = chaseTarget.z - titanMech.z;
                        const cd = Math.hypot(cdx, cdz) || 1;
                        titanMech.yaw = Math.atan2(cdx, cdz);
                        if (cd > 16) {
                            const step = Math.min(cd - 10, moveSpd * dt);
                            titanMech.x += (cdx / cd) * step;
                            titanMech.z += (cdz / cd) * step;
                            titanMech.stride += dt * (titanMech.flying ? 1.8 : 6.8);
                        } else if (titanMech.bladeSlashCd <= 0) {
                            performMechBladeSlash({ x: cdx, y: (chaseTarget.y - (titanMech.y + 8)), z: cdz });
                        }
                    } else {
                        // Stay within 22..38 blocks of player (or escort offset when riding another Mech) and catch up fast!
                        const fxOff = ridingMech ? -20 : 0;
                        const fzOff = ridingMech ? -14 : 0;
                        const dx = (player.x + fxOff) - titanMech.x, dz = (player.z + fzOff) - titanMech.z;
                        const d = Math.hypot(dx, dz);
                        if (d > 175) {
                            titanMech.x = player.x + (fxOff || -22);
                            titanMech.z = player.z + (fzOff || -16);
                            const nGy = world.groundHeight(titanMech.x, titanMech.z);
                            titanMech.groundY = nGy;
                            if (!titanMech.flying) titanMech.y = nGy;
                            titanMech.yaw = Math.atan2(player.x - titanMech.x, player.z - titanMech.z);
                        } else if (d > 38) {
                            const effSpd = d > 60 ? Math.max(moveSpd, d * 0.95) : moveSpd;
                            const step = Math.min(d - 24, effSpd * dt);
                            titanMech.x += (dx / d) * step;
                            titanMech.z += (dz / d) * step;
                            titanMech.yaw = Math.atan2(dx, dz);
                            titanMech.stride += dt * (titanMech.flying ? 1.5 : 3.8 * bladeBoost);
                        } else {
                            titanMech.stride += dt * 0.45;
                        }
                    }
                }
            }

            // Stepping on the player (or ground hostiles) while on the ground -> INSTANT DEATH!
            if (active && !paused) checkMechStomp(false);

            // Stamp BIG, DEEP 3D Footprints under each grounded Mech as it marches or lands!
            if (active && !paused) {
                for (const fm of getAllTitanMechs()) {
                    if (fm.flying) {
                        fm.wasFlyingForPrint = true;
                        continue;
                    }
                    if (fm.wasFlyingForPrint && Math.abs(fm.y - fm.groundY) < 2.2) {
                        fm.wasFlyingForPrint = false;
                        fm.lastFootL = null; fm.lastFootR = null;
                        stampMechFootprint(fm, -1);
                        stampMechFootprint(fm, 1);
                    } else {
                        const stepIdx = Math.floor((fm.stride || 0) / Math.PI);
                        if (fm.lastPrintStepIdx !== stepIdx) {
                            fm.lastPrintStepIdx = stepIdx;
                            stampMechFootprint(fm, (stepIdx & 1) === 0 ? -1 : 1);
                        }
                    }
                }
            }

            // Hostile mobs & Bosses fight back and deal real damage to the active/ridden Titan Mech!
            const combatTm = getActiveMech();
            if (combatTm && (combatTm.enemyAtkCd || 0) <= 0 && active && !paused) {
                for (let i = 0; i < mobs.length; i++) {
                    const m = mobs[i];
                    if (!isHostileMob(m) && m.type !== 'dragon') continue;
                    const md = Math.hypot(m.x - combatTm.x, m.z - combatTm.z);
                    if (md < 24) {
                        const mDmg = m.type === 'godzilla' ? 18000 : (m.type === 'kraken' ? 2500 : (m.type === 'warden' ? 18 : (m.type === 'dragon' ? 15 : (m.type === 'wither' ? 14 : (m.type === 'creeper' ? 12 : 6)))));
                        combatTm.enemyAtkCd = 2.0;
                        const meta = ANIMAL_META[m.type] || { icon: '⚔️', name: m.type };
                        damageTitanMech(mDmg, `${meta.icon} ${meta.name.toUpperCase()} HIT MECH!`, combatTm);
                        break;
                    }
                }
            }

            // Auto-guard: rapid-fire plasma beams from primary Follower Mech when NOT riding it!
            if (titanMech && !(ridingMech && riddenMech === titanMech)) {
                titanMech.fireCd -= dt;
                if (titanMech.fireCd <= 0 && active && !paused) {
                    let targetIdx = -1, bestD = opMode ? 160 : 96;
                    for (let i = 0; i < mobs.length; i++) {
                        const m = mobs[i];
                        if (!isHostileMob(m) && m.type !== 'dragon') continue;
                        const md = Math.hypot(m.x - titanMech.x, m.z - titanMech.z);
                        if (m.type === 'godzilla' && !m.provoked && md > 58) continue;
                        if (m.type === 'kraken' && !m.wrappedPrey && md > 46) continue;
                        if (md < bestD) { bestD = md; targetIdx = i; }
                    }
                    if (targetIdx >= 0) {
                        const hm = mobs[targetIdx];
                        if (hm.type === 'godzilla') hm.provoked = true;
                        titanMech.fireCd = opMode ? 0.35 : 0.85;
                        titanMech.armSwing = 1.0;
                        titanMech.yaw = Math.atan2(hm.x - titanMech.x, hm.z - titanMech.z);
                        const sc = titanMech.height / 70;
                        mechBeams.push({
                            x0: titanMech.x, y0: titanMech.y + 52 * sc, z0: titanMech.z,
                            x1: hm.x, y1: hm.y + 1.0, z1: hm.z,
                            life: 0.56, maxLife: 0.56, col: opMode ? [1.0, 0.85, 0.22] : [0.22, 0.94, 1.0]
                        });
                        playCraftSfx('laser');
                        const wasWarden = hm.type === 'warden';
                        hm.hp -= opPow(50000);
                        hm.hurt = 0.45;
                        spawnBreakParticles('#22d3ee', 18);
                        if (hm.hp <= 0) {
                            handleMobDeath(hm, targetIdx);
                            if (wasWarden) addPopup(`🤖⚡ TITAN MECH VAPORIZED THE WARDEN (${formatBigNum(opPow(50000))} DMG)!`, '#22d3ee');
                        }
                    } else {
                        titanMech.fireCd = 0.35;
                    }
                }
            }
        }

        // ---------------------------------------------------------------------
        // 5c. PISTONS, STICKY PISTONS & MOB SPAWNERS
        // ---------------------------------------------------------------------
        function isMovableByPiston(id) {
            return id !== 0 && id !== 8 && id !== 21 && id !== 16 && id !== 25 && id !== 153 && id !== 154 && id !== 155 && id !== 156 && id !== 159 && id !== 160 && id !== 161;
        }

        function recordPlacedPiston(x, y, z, sticky) {
            const vx = player.x - (x + 0.5);
            const vy = (player.y + 1.4) - (y + 0.5);
            const vz = player.z - (z + 0.5);
            let dx = 0, dy = 0, dz = 0;
            if (Math.abs(vy) >= Math.abs(vx) && Math.abs(vy) >= Math.abs(vz)) {
                dy = vy >= 0 ? 1 : -1;
            } else if (Math.abs(vx) >= Math.abs(vz)) {
                dx = vx >= 0 ? 1 : -1;
            } else {
                dz = vz >= 0 ? 1 : -1;
            }
            pistonState.set(`${x},${y},${z}`, { dx, dy, dz, extended: false, sticky: Boolean(sticky) });
        }

        function togglePistonAt(x, y, z, dirOverride = null) {
            const bid = world.get(x, y, z);
            if (bid !== 157 && bid !== 158) return false;
            const sticky = (bid === 158);
            const key = `${x},${y},${z}`;
            let st = pistonState.get(key);
            if (!st) {
                st = { dx: 0, dy: 1, dz: 0, extended: false, sticky };
                pistonState.set(key, st);
            }
            if (dirOverride) { st.dx = dirOverride.dx; st.dy = dirOverride.dy; st.dz = dirOverride.dz; }
            st.sticky = sticky;
            const { dx, dy, dz } = st;
            const headId = sticky ? 160 : 159;

            if (!st.extended) {
                // Scan up to 12 pushable blocks in front of the piston!
                const chain = [];
                let canPush = false;
                for (let step = 1; step <= 12; step++) {
                    const cx = x + dx * step, cy = y + dy * step, cz = z + dz * step;
                    if (cy <= 0 || cy >= CH - 1) { canPush = false; break; }
                    const cid = world.get(cx, cy, cz);
                    if (cid === 0 || cid === 8 || cid === 25) { canPush = true; break; }
                    if (!isMovableByPiston(cid)) { canPush = false; break; }
                    chain.push({ x: cx, y: cy, z: cz, id: cid });
                }
                if (!canPush) {
                    playCraftSfx('hit');
                    addPopup('🔩 Piston blocked (unmovable or >12 blocks)!', '#fb923c');
                    return false;
                }
                for (let i = chain.length - 1; i >= 0; i--) {
                    const b = chain[i];
                    world.set(b.x + dx, b.y + dy, b.z + dz, b.id);
                    if (b.id === 157 || b.id === 158) {
                        const moved = pistonState.get(`${b.x},${b.y},${b.z}`);
                        if (moved) { pistonState.delete(`${b.x},${b.y},${b.z}`); pistonState.set(`${b.x + dx},${b.y + dy},${b.z + dz}`, moved); }
                    }
                }
                world.set(x + dx, y + dy, z + dz, headId);
                st.extended = true;
                // Launch player upward if standing right on an UP-pushing piston!
                if (dy === 1 && Math.abs(player.x - (x + 0.5)) < 1.0 && Math.abs(player.z - (z + 0.5)) < 1.0 && player.y >= y && player.y <= y + chain.length + 2.5) {
                    player.y += 1.05;
                    player.vy = 10.5;
                }
                playCraftSfx('piston');
                spawnBreakParticles(sticky ? '#4ade80' : '#d6a461', 10);
                addPopup(sticky ? `🟢 Sticky Piston Extended! (Pushed ${chain.length})` : `🔩 Piston Extended! (Pushed ${chain.length})`, sticky ? '#4ade80' : '#facc15');
                return true;
            } else {
                // Retract piston head; Sticky Piston pulls attached block 1 step back!
                const hx = x + dx, hy = y + dy, hz = z + dz;
                if (world.get(hx, hy, hz) === 159 || world.get(hx, hy, hz) === 160) {
                    world.set(hx, hy, hz, 0);
                }
                let pulled = false;
                if (sticky) {
                    const px = x + dx * 2, py = y + dy * 2, pz = z + dz * 2;
                    const pid = world.get(px, py, pz);
                    if (isMovableByPiston(pid)) {
                        world.set(hx, hy, hz, pid);
                        world.set(px, py, pz, 0);
                        pulled = true;
                    }
                }
                st.extended = false;
                playCraftSfx('piston');
                spawnBreakParticles(sticky ? '#4ade80' : '#94a3b8', 8);
                addPopup(pulled ? '🟢 Sticky Piston Pulled Block Back!' : (sticky ? '🟢 Sticky Piston Retracted!' : '🔩 Piston Retracted!'), sticky ? '#4ade80' : '#cbd5e1');
                return true;
            }
        }

        function getSpawnerEntry(x, y, z) {
            const key = `${x},${y},${z}`;
            let cfg = spawnerConfig.get(key);
            if (!cfg) {
                const defMob = dimension === 'nether' ? 'blaze' : (dimension === 'end' ? 'enderman' : (y < 32 ? 'skeleton' : 'zombie'));
                cfg = { mobType: defMob, timer: 2.5 };
                spawnerConfig.set(key, cfg);
            }
            return cfg;
        }

        function cycleSpawnerAt(x, y, z, explicitType = null) {
            if (world.get(x, y, z) !== 161) return false;
            const cfg = getSpawnerEntry(x, y, z);
            if (explicitType && SPAWNER_MOBS.includes(explicitType)) {
                cfg.mobType = explicitType;
            } else {
                const idx = SPAWNER_MOBS.indexOf(cfg.mobType);
                cfg.mobType = SPAWNER_MOBS[(idx + 1) % SPAWNER_MOBS.length];
            }
            cfg.timer = 1.0;
            const meta = ANIMAL_META[cfg.mobType] || { icon: '👾', name: cfg.mobType };
            playCraftSfx('craft');
            spawnBreakParticles('#f97316', 12);
            addPopup(`⛓️ Spawner → ${meta.icon} ${meta.name}!`, '#fb923c');
            announceStatus(`⛓️ Mob Spawner configured to spawn ${meta.icon} ${meta.name}s every few seconds!`);
            return true;
        }

        function spawnMobFromSpawner(sx, sy, sz, mobType) {
            if (mobs.length >= 26) return false;
            const offsets = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1]];
            for (const [ox, oz] of offsets) {
                const mx = sx + ox + 0.5, mz = sz + oz + 0.5;
                const gy = world.mobStepY(mx, mz, sy) || (world.get(sx + ox, sy, sz + oz) === 0 ? sy : null);
                if (gy !== null || mobType === 'blaze') {
                    const my = mobType === 'blaze' ? sy + 1.8 : (gy !== null ? gy : sy + 1);
                    const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
                    const hp = mobType === 'enderman' ? 12 : (mobType === 'blaze' ? 8 : (mobType === 'piglin' ? 7 : Math.max(5, diff.hp || 6)));
                    mobs.push({ type: mobType, face: 'normal', tamed: false, x: mx, y: my, z: mz, yaw: Math.random() * Math.PI * 2, hp, timer: 1.5, hurt: 0, fuse: 0, shootCd: 1.8, tpCd: 0, hoverBaseY: sy });
                    playCraftSfx('hiss');
                    spawnBreakParticles('#f97316', 10);
                    return true;
                }
            }
            return false;
        }

        function stepMobSpawners(dt) {
            if (!active || paused) return;
            spawnerScanT += dt;
            if (spawnerScanT < 0.85) return;
            const stepDt = spawnerScanT;
            spawnerScanT = 0;
            const px = Math.floor(player.x), py = Math.floor(player.y), pz = Math.floor(player.z);
            const R = 14;
            for (let x = px - R; x <= px + R; x++) {
                for (let z = pz - R; z <= pz + R; z++) {
                    for (let y = Math.max(1, py - 6); y <= Math.min(CH - 2, py + 6); y++) {
                        if (world.get(x, y, z) !== 161) continue;
                        const cfg = getSpawnerEntry(x, y, z);
                        cfg.timer -= stepDt;
                        if (cfg.timer <= 0) {
                            cfg.timer = 5.5;
                            spawnMobFromSpawner(x, y, z, cfg.mobType);
                        }
                    }
                }
            }
        }

        const FACE_STYLES = ['derp_cross', 'derp_wide', 'normal', 'derp_shock', 'derp_blep', 'normal'];

        function spawnMobsAround(px, pz) {
            mobs = [];
            // Lively Minecraft ecosystem: Pigs, Cows, Sheep, Chickens & Tameable Wolves — strictly on open ground!
            const animalTypes = ['pig', 'cow', 'sheep', 'chicken', 'wolf', 'pig', 'cow', 'sheep', 'chicken', 'wolf'];
            for (let i = 0; i < animalTypes.length; i++) {
                const a = (i / animalTypes.length) * Math.PI * 2 + 0.35;
                const minD = i < 5 ? 4.5 : 8.5;
                const maxD = i < 5 ? 9.5 : 17.5;
                const spot = world.findSafeMobSpot(px, pz, minD, maxD, a);
                const face = animalTypes[i] === 'wolf' ? 'normal' : FACE_STYLES[(i + Math.floor(Math.random() * 2)) % FACE_STYLES.length];
                const lookSpawn = Math.atan2(px - spot.x, pz - spot.z);
                mobs.push({ type: animalTypes[i], face, tamed: false, x: spot.x, y: spot.y, z: spot.z, yaw: lookSpawn, hp: animalTypes[i] === 'wolf' ? 6 : 3, timer: 2.2 + (i % 3), hurt: 0, biteCd: 0 });
            }
            syncNightZombies(false);
        }

        function announceStatus(msg) {
            const live = document.getElementById('cubecraft-live-status');
            if (live) live.textContent = msg;
            const st = document.getElementById('cubecraft-status');
            if (st) st.textContent = msg;
        }

        function addPopup(text, color) {
            popups.push({ x: W / 2 + (Math.random() - 0.5) * 90, y: H / 2 - 42, text, color: color || '#fde047', life: 1.2 });
        }

        function spawnBreakParticles(color, count = 10, originX, originY) {
            const ox = originX !== undefined ? originX : W / 2;
            const oy = originY !== undefined ? originY : H / 2;
            const capCount = Math.min(count, 28);
            for (let i = 0; i < capCount; i++) {
                const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 150;
                breakParts.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 45, s: 4 + Math.random() * 5, color: color || '#cbd5e1', life: 0.45 });
            }
            if (breakParts.length > 110) breakParts.splice(0, breakParts.length - 110);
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
                    btn.title = `Slot ${idx + 1} (Empty — Mine blocks to collect!)`;
                }
            });
        }

        function syncCockpitDockUI() {
            const dock = document.getElementById('cc-mech-cockpit-dock');
            if (!dock) return;
            const activeTm = getActiveMech();
            // ALWAYS visible whenever God Mode Titan Mech is active — so attack buttons are clearly visible in Big Screen & Normal Screen (both riding and on foot)!
            const show = Boolean(godMode && activeTm);
            dock.hidden = !show;
            if (!show) return;
            const lBtn = document.getElementById('btn-cc-cockpit-laser');
            if (lBtn) {
                lBtn.setAttribute('aria-pressed', mechLaserCutMode ? 'true' : 'false');
                lBtn.textContent = mechLaserCutMode ? '👁️ Laser ON' : '👁️ Laser';
            }
            const bBtn = document.getElementById('btn-cc-cockpit-blade');
            if (bBtn) {
                const bOn = Boolean(activeTm && activeTm.bladeMode);
                bBtn.setAttribute('aria-pressed', bOn ? 'true' : 'false');
                bBtn.textContent = bOn ? '⚔️ Blade ON' : '⚔️ Blade';
            }
            syncBossBarsBtn();
            const sBtn = document.getElementById('btn-cc-cockpit-shield');
            if (sBtn) {
                if (mechShieldActiveTimer > 0) {
                    sBtn.setAttribute('aria-pressed', 'true');
                    sBtn.setAttribute('aria-disabled', 'false');
                    sBtn.textContent = `🛡️ ${mechShieldActiveTimer.toFixed(1)}s`;
                } else if (mechShieldReloadTimer > 0) {
                    sBtn.setAttribute('aria-pressed', 'false');
                    sBtn.setAttribute('aria-disabled', 'true');
                    sBtn.textContent = `⏳ ${mechShieldReloadTimer.toFixed(1)}s`;
                } else {
                    sBtn.setAttribute('aria-pressed', 'false');
                    sBtn.setAttribute('aria-disabled', 'false');
                    sBtn.textContent = '🛡️ Shield';
                }
            }
            const dBtn = document.getElementById('btn-cc-cockpit-dash');
            if (dBtn) {
                dBtn.setAttribute('aria-disabled', mechDashCd > 0 ? 'true' : 'false');
                dBtn.textContent = mechDashCd > 0 ? `💨 ${mechDashCd.toFixed(1)}s` : '💨 Dash';
            }
            const compactSide = W < 540;
            const mBtn = document.getElementById('btn-cc-cockpit-missile');
            if (mBtn) {
                mBtn.textContent = compactSide ? (opMode ? '👑 Nuke' : '🚀 Nuke') : (opMode ? '👑 10¹⁸× Nuke' : '🚀 100k Nuke');
            }
            const fBtn = document.getElementById('btn-cc-cockpit-fly');
            if (fBtn) {
                const mFly = Boolean(activeTm && activeTm.flying);
                fBtn.setAttribute('aria-pressed', mFly ? 'true' : 'false');
                fBtn.textContent = mFly ? '🥾 Land' : '🚀 Fly';
            }
            const rBtn = document.getElementById('btn-cc-cockpit-exit');
            if (rBtn) {
                rBtn.setAttribute('aria-pressed', ridingMech ? 'true' : 'false');
                rBtn.textContent = ridingMech ? '🚪 Exit' : '🤖 Ride';
            }
            const swBtn = document.getElementById('btn-cc-cockpit-switch');
            if (swBtn) {
                const rideable = getRideableMechs();
                const showSw = Boolean(godMode && rideable.length > 1);
                swBtn.hidden = !showSw;
                if (showSw) {
                    const idx = ridingMech && riddenMech ? Math.max(0, rideable.indexOf(riddenMech)) : 0;
                    const shortRole = ridingMech && riddenMech
                        ? (riddenMech.role === 'baby' ? 'Baby' : (riddenMech.role === 'mate' ? 'Partner' : 'Mech 1'))
                        : 'All 3';
                    swBtn.textContent = compactSide
                        ? (ridingMech ? `🔄 ${idx + 1}/${rideable.length}` : `🔄 1-${rideable.length}`)
                        : (ridingMech ? `🔄 ${idx + 1}/${rideable.length} ${shortRole}` : `🔄 Mech 1-${rideable.length}`);
                }
            }
            const sitBtn = document.getElementById('btn-cc-cockpit-sit');
            if (sitBtn) {
                const sitNow = isAnyMechSitting();
                sitBtn.setAttribute('aria-pressed', sitNow ? 'true' : 'false');
                sitBtn.textContent = sitNow ? (compactSide ? '🪑 Up' : '🪑 Stand') : '🪑 Sit';
            }
        }

        function syncHUD() {
            const totalScore = blocksMined + blocksPlaced + craftedCount * 5 + diamondsFound * 10;
            const heldK = getHeldItemKey();
            const heldName = heldK && ITEMS[heldK] ? ITEMS[heldK].name : 'Bare Hand';
            const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
            H_API.setElText('cubecraft-score', totalScore);
            H_API.setElText('cubecraft-stat2', heldName);
            H_API.setElText('cubecraft-stat3', godMode
                ? `⚡ GOD MODE • 🤖 MECH`
                : (mode === 'creative'
                    ? (flyMode ? `FLY 🕊️ • Lv${xpLevel}` : `CREATIVE • Lv${xpLevel}`)
                    : `❤️ ${hearts}/${MAX_HEARTS} • 🛡️${armor} • Lv${xpLevel}`));
            H_API.saveBestScore(BEST_KEY, totalScore, 'cubecraft-best');

            const setP = (id, val) => { const el = document.getElementById(id); if (el) el.setAttribute('aria-pressed', val ? 'true' : 'false'); };
            setP('btn-cc-creative', mode === 'creative');
            setP('btn-cc-survival', mode === 'survival');
            setP('btn-cc-god', godMode);
            setP('btn-cc-fly', flyMode);
            setP('btn-cc-night', isNight);
            const opBtn = document.getElementById('btn-cc-op');
            if (opBtn) {
                opBtn.setAttribute('aria-pressed', opMode ? 'true' : 'false');
                opBtn.textContent = opOwned
                    ? (opMode ? '👑 OP: ON (10¹⁸×)' : '👑 OP: OFF')
                    : '👑 OP (999,999 💰)';
            }
            const activeTm = getActiveMech();
            const strikeBtn = document.getElementById('btn-cc-mech-strike');
            if (strikeBtn) strikeBtn.hidden = !godMode;
            const mechFlyBtn = document.getElementById('btn-cc-mech-fly');
            if (mechFlyBtn) {
                mechFlyBtn.hidden = !godMode;
                const mFly = Boolean(activeTm && activeTm.flying);
                mechFlyBtn.setAttribute('aria-pressed', mFly ? 'true' : 'false');
                mechFlyBtn.textContent = mFly ? '🥾 Land Mech (V)' : '🚀 Mech Fly (V)';
            }
            const mechRideBtn = document.getElementById('btn-cc-mech-ride');
            if (mechRideBtn) {
                mechRideBtn.hidden = !godMode;
                mechRideBtn.setAttribute('aria-pressed', ridingMech ? 'true' : 'false');
                mechRideBtn.textContent = ridingMech ? '🚪 Exit Mech (X)' : '🤖 Ride Mech (X)';
            }
            const mechSwitchBtn = document.getElementById('btn-cc-mech-switch');
            if (mechSwitchBtn) {
                const rideable = getRideableMechs();
                const showSw = Boolean(godMode && rideable.length > 1);
                mechSwitchBtn.hidden = !showSw;
                if (showSw) {
                    const idx = ridingMech && riddenMech ? Math.max(0, rideable.indexOf(riddenMech)) : 0;
                    mechSwitchBtn.textContent = ridingMech
                        ? `🔄 Switch Mech (${idx + 1}/${rideable.length})`
                        : `🔄 Switch Mech (1-${rideable.length})`;
                }
            }
            const mechMissileBtn = document.getElementById('btn-cc-mech-missile');
            if (mechMissileBtn) mechMissileBtn.hidden = !godMode;
            const mechLaserBtn = document.getElementById('btn-cc-mech-laser');
            if (mechLaserBtn) mechLaserBtn.hidden = !godMode;
            const mechLaserBoomBtn = document.getElementById('btn-cc-mech-laser-boom');
            if (mechLaserBoomBtn) {
                mechLaserBoomBtn.hidden = !godMode;
                mechLaserBoomBtn.setAttribute('aria-pressed', mechLaserExplodeMode === 'on' ? 'true' : 'false');
                mechLaserBoomBtn.textContent = mechLaserExplodeMode === 'auto'
                    ? '🤖 Laser Boom: AUTO'
                    : (mechLaserExplodeMode === 'on' ? '💥 Laser Boom: ON' : '🛡️ Laser Boom: OFF');
            }
            const mechBladeBtn = document.getElementById('btn-cc-mech-blade');
            if (mechBladeBtn) {
                mechBladeBtn.hidden = !godMode;
                const bOn = Boolean(activeTm && activeTm.bladeMode);
                mechBladeBtn.setAttribute('aria-pressed', bOn ? 'true' : 'false');
                mechBladeBtn.textContent = bOn ? '⚔️ Blade Mode: ON (K)' : '⚔️ Blade Mode (K)';
            }
            const mechSitBtn = document.getElementById('btn-cc-mech-sit');
            if (mechSitBtn) {
                mechSitBtn.hidden = !godMode;
                const sitNow = isAnyMechSitting();
                mechSitBtn.setAttribute('aria-pressed', sitNow ? 'true' : 'false');
                mechSitBtn.textContent = sitNow ? '🪑 STAND MECHS UP (Z)' : '🪑 SIT MECHS (Z)';
            }
            const hauntedBtn = document.getElementById('btn-cc-haunted');
            if (hauntedBtn) {
                hauntedBtn.setAttribute('aria-pressed', hauntedMode ? 'true' : 'false');
                hauntedBtn.textContent = hauntedMode ? '👻 HAUNTED: ON!' : '👻 Haunted Mode';
            }
            const hauntedOverlay = document.getElementById('cc-haunted-overlay');
            if (hauntedOverlay) hauntedOverlay.hidden = !hauntedMode;

            const nightBtn = document.getElementById('btn-cc-night');
            if (nightBtn) nightBtn.textContent = isNight ? '☀️ Day' : '🌙 Night';
            const weatherBtn = document.getElementById('btn-cc-weather');
            if (weatherBtn) {
                weatherBtn.setAttribute('aria-pressed', weather === 'rain' ? 'true' : 'false');
                weatherBtn.textContent = weather === 'rain' ? '🌧️ Rain' : '☀️ Clear';
            }
            const craftToolBtn = document.getElementById('btn-cc-toolbar-craft');
            if (craftToolBtn) craftToolBtn.textContent = mode === 'creative' ? '🔍 Blocks (E)' : '⚒️ Craft (E)';
            const craftActBtn = document.getElementById('btn-cc-craft');
            if (craftActBtn) craftActBtn.textContent = mode === 'creative' ? '🔍 SEARCH BLOCKS (E)' : '⚒️ CRAFT (E)';
            const ovJumpBtn = document.getElementById('btn-cc-overlay-jump');
            if (ovJumpBtn) {
                const flyingNow = ridingMech ? Boolean(activeTm && activeTm.flying) : ((mode === 'creative' || godMode || opMode) && flyMode);
                ovJumpBtn.classList.toggle('is-flying', flyingNow);
                ovJumpBtn.textContent = flyingNow ? '🛫 FLY UP' : (ridingMech ? '🚀 FLY UP' : '⬆️ JUMP');
                ovJumpBtn.title = flyingNow
                    ? 'Hold to Fly Up'
                    : (ridingMech ? 'Press to engage Mech Flight and Fly Up!' : ((mode === 'creative' || godMode || opMode) ? 'Jump (Space) • Double-click to Fly!' : 'Jump (Space)'));
            }
            const ovMechFlyBtn = document.getElementById('btn-cc-overlay-mech-fly');
            if (ovMechFlyBtn) {
                const showMechFly = Boolean(ridingMech && godMode && activeTm);
                const mFly = Boolean(activeTm && activeTm.flying);
                ovMechFlyBtn.hidden = !showMechFly;
                ovMechFlyBtn.setAttribute('aria-pressed', mFly ? 'true' : 'false');
                ovMechFlyBtn.textContent = mFly ? '🛫 FLYING: ON' : '🚀 FLYING';
            }
            const ovDownBtn = document.getElementById('btn-cc-overlay-down');
            if (ovDownBtn) {
                const showDown = ridingMech ? Boolean(activeTm && activeTm.flying) : ((mode === 'creative' || godMode || opMode) && flyMode);
                ovDownBtn.hidden = !showDown;
            }
            const flyBarBtn = document.getElementById('btn-cc-fly');
            if (flyBarBtn && ridingMech && activeTm) {
                flyBarBtn.setAttribute('aria-pressed', activeTm.flying ? 'true' : 'false');
            }
            const actJumpBtn = document.getElementById('btn-cc-jump');
            if (actJumpBtn) {
                const flyingNow = ridingMech ? Boolean(activeTm && activeTm.flying) : ((mode === 'creative' || godMode) && flyMode);
                actJumpBtn.textContent = flyingNow ? '🕊️ FLY UP (2× Stop)' : ((mode === 'creative' || godMode) ? '⬆️ JUMP (2× Fly)' : '⬆️ JUMP (Space)');
            }
            const diffSel = document.getElementById('cc-difficulty-select');
            if (diffSel && diffSel.value !== diff.id) diffSel.value = diff.id;

            syncCockpitDockUI();
            syncHotbarDOM();
        }

        // ---------------------------------------------------------------------
        // 6. CRAFTING & CREATIVE BLOCK SEARCH DIALOG (<dialog closedby="any">)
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
            const outIt = ITEMS[r.out];
            if (outIt && outIt.armor) {
                craftedCount++;
                awardXP(8);
                equipArmorPiece(r.out, false);
                renderCraftDialog();
                return true;
            }
            addItem(r.out, r.qty);
            craftedCount++;
            awardXP(3);
            const idx = survivalHotbar.indexOf(r.out);
            if (idx >= 0 && mode === 'survival') selectedSlot = idx;
            playCraftSfx('craft');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
            announceStatus(`⚒️ Crafted ${outIt.icon} ${outIt.name}${r.qty > 1 ? ' ×' + r.qty : ''}!`);
            addPopup(`⚒️ +${r.qty} ${outIt.icon} ${outIt.name}!`, '#4ade80');
            syncHUD();
            renderCraftDialog();
            return true;
        }

        function equipCreativeBlock(itemKey) {
            if (!ITEMS[itemKey]) return false;
            const it = ITEMS[itemKey];
            if (it.armor) {
                equipArmorPiece(itemKey, false);
                renderCraftDialog();
                return true;
            }
            const existing = creativeHotbar.indexOf(itemKey);
            if (existing >= 0) {
                selectedSlot = existing;
            } else {
                creativeHotbar[selectedSlot] = itemKey;
            }
            playCraftSfx('place');
            announceStatus(`🎨 Equipped ${it.icon} ${it.name} in Hotbar Slot ${selectedSlot + 1}!`);
            addPopup(`🎨 ${it.icon} ${it.name}`, '#38bdf8');
            syncHUD();
            renderCraftDialog();
            return true;
        }

        function renderCreativeCatalog(query) {
            const grid = document.getElementById('cc-creative-results');
            const countEl = document.getElementById('cc-creative-count');
            if (!grid) return;
            const matches = searchCreativeItems(query);
            if (countEl) countEl.textContent = `${matches.length} / ${CREATIVE_CATALOG_KEYS.length} items`;
            if (matches.length === 0) {
                grid.innerHTML = '<div class="cc-inv-pill">No blocks matched that search. Try "tnt", "bedrock", "diamond", "glass", or "wood".</div>';
                return;
            }
            const held = getHeldItemKey();
            grid.innerHTML = matches.map(k => {
                const it = ITEMS[k];
                const isHeld = held === k;
                const kind = it.blockId ? 'Block' : (it.spawnMob ? (it.godOnly ? '⚡ God Egg' : 'Spawn Egg') : (it.food ? 'Food' : (it.toolType ? 'Tool' : (it.armor ? 'Armor' : 'Item'))));
                return `
                    <button type="button" class="cc-cat-card${isHeld ? ' active' : ''}" data-cat-equip="${k}">
                        <span class="cc-cat-icon" style="background:${it.color || '#334155'}">${it.icon}</span>
                        <span class="cc-cat-meta">
                            <span class="cc-cat-name">${it.name}</span>
                            <span class="cc-cat-kind">${kind} • ∞</span>
                        </span>
                    </button>
                `;
            }).join('');
            grid.querySelectorAll('[data-cat-equip]').forEach(btn => {
                btn.addEventListener('click', () => {
                    equipCreativeBlock(btn.getAttribute('data-cat-equip'));
                });
            });
        }

        function renderCraftDialog() {
            const dlg = document.getElementById('cubecraft-craft-dialog');
            if (!dlg) return;
            const titleEl = dlg.querySelector('#cc-craft-title');
            const creativeSec = dlg.querySelector('#cc-creative-search-section');
            const survivalInvSec = dlg.querySelector('#cc-survival-inv-section');
            const armorBox = dlg.querySelector('#cc-armor-slots');
            const armorSummary = dlg.querySelector('#cc-armor-summary');
            const invBox = dlg.querySelector('#cc-craft-inv');
            const recBox = dlg.querySelector('#cc-craft-recipes');

            if (titleEl) {
                titleEl.textContent = mode === 'creative'
                    ? '🎒 Inventory, Wearable Armor & Creative Catalog'
                    : '🎒 Inventory, Wearable Armor & Crafting Table';
            }
            if (creativeSec) creativeSec.hidden = (mode !== 'creative');
            if (survivalInvSec) survivalInvSec.hidden = false;

            // Render 4 Interactive Wearable Armor Slots (Helmet, Chestplate, Leggings, Boots!)
            if (armorSummary) {
                const piglinNote = isWearingGoldArmor() ? ' • 🐷 Piglins Friendly!' : '';
                armorSummary.textContent = `🛡️ Defense: ${armor} / 20 (-${Math.round(Math.min(80, armor * 4))}% DMG)${piglinNote}`;
            }
            if (armorBox) {
                const slotsHtml = ARMOR_SLOTS.map(s => {
                    const k = equippedArmor[s.id];
                    const it = k ? ITEMS[k] : null;
                    if (it) {
                        return `<button type="button" class="cc-armor-slot equipped" data-unequip-armor="${s.id}" title="Click to unequip ${it.name}"><span class="cc-armor-ico" style="background:${it.color || '#334155'}">${it.icon}</span><span class="cc-armor-txt"><strong>${s.label}</strong><small>${it.name} (+${it.armor} 🛡️)</small></span></button>`;
                    }
                    return `<div class="cc-armor-slot empty"><span class="cc-armor-ico">${s.icon}</span><span class="cc-armor-txt"><strong>${s.label}</strong><small>Empty — Craft or Wear Armor</small></span></div>`;
                }).join('');
                // Quick-wear Armor Strip in Creative or when wearing from owned Survival armor!
                const wearableKeys = Object.keys(ITEMS).filter(k => ITEMS[k].armor && (mode === 'creative' || (inv[k] || 0) > 0));
                const quickWearHtml = wearableKeys.length > 0
                    ? `<div class="cc-armor-quick">${wearableKeys.map(k => {
                        const it = ITEMS[k];
                        const worn = equippedArmor[it.armorSlot || 'chestplate'] === k;
                        return `<button type="button" class="cc-inv-pill${worn ? ' active' : ''}" data-wear-armor="${k}">${it.icon} ${worn ? 'Wearing ' : 'Wear '}${it.name} (+${it.armor}🛡️)</button>`;
                    }).join('')}</div>`
                    : '';
                armorBox.innerHTML = `<div class="cc-armor-grid">${slotsHtml}</div>${quickWearHtml}`;
                armorBox.querySelectorAll('[data-unequip-armor]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        unequipArmorSlot(btn.getAttribute('data-unequip-armor'));
                        renderCraftDialog();
                    });
                });
                armorBox.querySelectorAll('[data-wear-armor]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        equipArmorPiece(btn.getAttribute('data-wear-armor'), mode === 'survival');
                        renderCraftDialog();
                    });
                });
            }
            // Spawn Eggs quick-equip section (all Mob Spawn Eggs in Creative + Ultra Titan Mech Spawn Egg in God Mode!)
            const eggSec = dlg.querySelector('#cc-spawn-eggs-section');
            const eggBox = dlg.querySelector('#cc-spawn-eggs-grid');
            if (eggSec && eggBox) {
                const showEggs = (mode === 'creative' || godMode);
                eggSec.hidden = !showEggs;
                if (showEggs) {
                    const eggKeys = Object.keys(ITEMS).filter(k => ITEMS[k].spawnMob && (!ITEMS[k].godOnly || godMode));
                    const heldNow = getHeldItemKey();
                    eggBox.innerHTML = eggKeys.map(k => {
                        const it = ITEMS[k];
                        const isH = heldNow === k;
                        return `<button type="button" class="cc-inv-pill${isH ? ' active' : ''}" data-egg-equip="${k}" style="border-color:${it.color || '#38bdf8'}">${it.icon} ${it.name}</button>`;
                    }).join('');
                    eggBox.querySelectorAll('[data-egg-equip]').forEach(btn => {
                        btn.addEventListener('click', () => {
                            const k = btn.getAttribute('data-egg-equip');
                            const it = ITEMS[k];
                            if (mode === 'creative') {
                                equipCreativeBlock(k);
                            } else {
                                addItem(k, 16);
                                let slot = survivalHotbar.indexOf(k);
                                if (slot < 0) { survivalHotbar[selectedSlot] = k; slot = selectedSlot; }
                                selectedSlot = slot;
                                syncHUD();
                            }
                            if (dlg && dlg.open) dlg.close();
                            if (it) {
                                addPopup(`${it.icon} ${it.name} READY! Click or Tap anywhere to SPAWN!`, it.color || '#4ade80');
                                announceStatus(`${it.icon} Equipped ${it.name}! Click or tap anywhere in the 3D world (or press R / 🧱 PLACE) to spawn it!`);
                            }
                        });
                    });
                }
            }

            if (mode === 'creative') {
                const inp = dlg.querySelector('#cc-creative-search');
                renderCreativeCatalog(inp ? inp.value : '');
            }
            if (invBox) {
                const entries = Object.entries(inv).filter(([, c]) => c > 0);
                if (entries.length === 0) {
                    invBox.innerHTML = `<span class="cc-inv-pill">${mode === 'creative' ? '🎒 Creative Mode: Search any of the 161 blocks, Pistons, Spawners, or Armor above to equip!' : '🎒 Inventory is empty! Mine trees, stone, ores, or defeat mobs to collect items!'}</span>`;
                } else {
                    invBox.innerHTML = entries.map(([k, c]) => {
                        const it = ITEMS[k];
                        if (!it) return '';
                        const activeCls = getHeldItemKey() === k ? ' active' : '';
                        const actionLabel = it.armor ? 'Wear' : `×${c}`;
                        return `<button type="button" class="cc-inv-pill${activeCls}" data-equip="${k}">${it.icon} ${it.name} <strong>${actionLabel}</strong></button>`;
                    }).join('');
                    invBox.querySelectorAll('[data-equip]').forEach(b => {
                        b.addEventListener('click', () => {
                            const k = b.getAttribute('data-equip');
                            if (ITEMS[k] && ITEMS[k].armor) {
                                equipArmorPiece(k, mode === 'survival');
                                renderCraftDialog();
                                return;
                            }
                            if (mode === 'creative') {
                                equipCreativeBlock(k);
                                return;
                            }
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
            if (!dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
            if (mode === 'creative') {
                const inp = dlg.querySelector('#cc-creative-search');
                if (inp) { inp.focus(); inp.select(); }
            }
        }

        // Dialog light-dismiss Safari fallback + IME-safe Creative Search Enter handling
        const craftDlgEl = document.getElementById('cubecraft-craft-dialog');
        if (craftDlgEl) {
            craftDlgEl.addEventListener('close', () => { craftDlgEl.returnValue = ''; });
            if (typeof HTMLDialogElement === 'undefined' || !('closedBy' in HTMLDialogElement.prototype)) {
                const outside = (e) => {
                    const r = craftDlgEl.getBoundingClientRect();
                    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
                };
                let downOut = false;
                craftDlgEl.addEventListener('pointerdown', (e) => { downOut = outside(e); });
                craftDlgEl.addEventListener('pointerup', (e) => { if (downOut && outside(e)) craftDlgEl.close(); });
            }
            const searchForm = craftDlgEl.querySelector('#cc-search-form');
            const searchInp = craftDlgEl.querySelector('#cc-creative-search');
            if (searchInp) {
                searchInp.addEventListener('input', () => renderCreativeCatalog(searchInp.value));
                // IME-safe enter-to-submit (modern-web-guidance: ime-safe-enter-submit)
                searchInp.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        if (event.isComposing || event.keyCode === 229) return;
                        if (searchForm) searchForm.requestSubmit();
                    }
                });
            }
            if (searchForm) {
                searchForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const matches = searchCreativeItems(searchInp ? searchInp.value : '');
                    if (matches.length > 0) {
                        equipCreativeBlock(matches[0]);
                        craftDlgEl.close();
                    }
                });
            }
        }

        // ---------------------------------------------------------------------
        // 7. MINECRAFT-STYLE MULTIPLE INFINITE WORLDS (MAKE, SAVE & QUIT, LIST, RENAME, DELETE!)
        // ---------------------------------------------------------------------
        let currentWorldId = null;
        let currentWorldName = 'My World 1';
        let renamingWorldId = null;

        function escapeWorldHtml(s) {
            return String(s || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function sanitizeWorldName(raw, fallbackIdx = 1) {
            const clean = String(raw || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 40);
            return clean || `World ${fallbackIdx}`;
        }

        function makeWorldId() {
            return `w_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}`;
        }

        function readWorldsStore() {
            try {
                const raw = localStorage.getItem(SAVE_WORLDS_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && Array.isArray(parsed.worlds)) {
                        return { activeId: parsed.activeId || null, worlds: parsed.worlds };
                    }
                }
                // Auto-migrate legacy single-world save so players never lose an existing world!
                const legacyRaw = localStorage.getItem(SAVE_KEY);
                if (legacyRaw) {
                    const leg = JSON.parse(legacyRaw);
                    if (leg && typeof leg.seed === 'number') {
                        const mig = Object.assign({ id: 'w_legacy_1', name: 'My World 1', updatedAt: Date.now() }, leg);
                        const store = { activeId: mig.id, worlds: [mig] };
                        try { localStorage.setItem(SAVE_WORLDS_KEY, JSON.stringify(store)); } catch (_) {}
                        return store;
                    }
                }
            } catch (_) {}
            return { activeId: null, worlds: [] };
        }

        function writeWorldsStore(store) {
            try {
                localStorage.setItem(SAVE_WORLDS_KEY, JSON.stringify(store));
                return true;
            } catch (_) {
                // Graceful storage quota protection if someone creates dozens of heavily edited worlds!
                try {
                    const slim = {
                        activeId: store.activeId,
                        worlds: store.worlds.map(w => Object.assign({}, w, {
                            edits: Array.isArray(w.edits) ? w.edits.slice(-1500) : [],
                            netherEdits: Array.isArray(w.netherEdits) ? w.netherEdits.slice(-600) : [],
                            endEdits: Array.isArray(w.endEdits) ? w.endEdits.slice(-600) : []
                        }))
                    };
                    localStorage.setItem(SAVE_WORLDS_KEY, JSON.stringify(slim));
                    return true;
                } catch (_2) { return false; }
            }
        }

        function snapshotCurrentWorld() {
            if (!currentWorldId) currentWorldId = makeWorldId();
            const ow = worlds.overworld || world;
            const editArr = Array.from(ow.edits.entries()).slice(-5000);
            const netherEdits = worlds.nether ? Array.from(worlds.nether.edits.entries()).slice(-2000) : [];
            const endEdits = worlds.end ? Array.from(worlds.end.edits.entries()).slice(-2000) : [];
            const godOreMined = ow && Array.isArray(ow.godOreSpots) ? ow.godOreSpots.map(s => Boolean(s.mined)) : [];
            return {
                id: currentWorldId,
                name: currentWorldName,
                seed: ow.seed,
                edits: editArr,
                craters: ow && Array.isArray(ow.craters) ? ow.craters.slice(-24) : [],
                netherEdits,
                endEdits,
                godOreMined,
                godOreFoundCount,
                rainbowChestOpened,
                chests: chestStore,
                animalBreedReadyAt,
                mechBreedReadyAt,
                animalBreedCount,
                babyAnimalBornCount,
                hauntedMode,
                p: { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch },
                inv: Object.assign({}, inv),
                equippedArmor: Object.assign({}, equippedArmor),
                hotbar: survivalHotbar.slice(),
                creativeHotbar: creativeHotbar.slice(),
                selectedSlot,
                mode,
                godMode,
                difficulty,
                isNight,
                dayPhase,
                hearts,
                hunger,
                armor,
                xp,
                xpLevel,
                homePos: homePos ? Object.assign({}, homePos) : null,
                weather,
                mined: blocksMined,
                placed: blocksPlaced,
                diamonds: diamondsFound,
                crafted: craftedCount,
                updatedAt: Date.now()
            };
        }

        function saveWorldToStorage(silent = false) {
            try {
                const snap = snapshotCurrentWorld();
                const store = readWorldsStore();
                const idx = store.worlds.findIndex(w => w.id === snap.id);
                if (idx >= 0) store.worlds[idx] = snap;
                else store.worlds.unshift(snap);
                store.activeId = snap.id;
                writeWorldsStore(store);
                try { localStorage.setItem(SAVE_KEY, JSON.stringify(snap)); } catch (_) {}
                if (!silent) {
                    addPopup(`💾 SAVED "${snap.name}"!`, '#4ade80');
                    announceStatus(`💾 Saved world "${snap.name}" (${snap.edits.length} edited blocks)!`);
                    if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('success');
                }
                return snap;
            } catch (_) {
                if (!silent) announceStatus('⚠️ Could not save world.');
                return null;
            }
        }

        function applyLoadedWorldRecord(d) {
            if (!d || typeof d.seed !== 'number') return false;
            releaseWorldVBOs(world);
            dimension = 'overworld';
            worlds = { overworld: createInfiniteWorld(d.seed, 'overworld'), nether: null, end: null };
            world = worlds.overworld;
            overworldReturnPos = null;
            enderProjs = [];
            primedTnts = [];
            arrows = [];
            portalCooldown = 0;
            currentWorldId = d.id || makeWorldId();
            currentWorldName = sanitizeWorldName(d.name, 1);

            if (Array.isArray(d.craters) && Array.isArray(world.craters)) {
                for (const cr of d.craters) {
                    if (cr && typeof cr.cx === 'number') world.craters.push(Object.assign({}, cr));
                }
            }
            if (Array.isArray(d.edits)) {
                for (const [k, v] of d.edits) world.edits.set(k, v);
            }
            if (Array.isArray(d.godOreMined) && Array.isArray(world.godOreSpots)) {
                for (let i = 0; i < Math.min(d.godOreMined.length, world.godOreSpots.length); i++) {
                    world.godOreSpots[i].mined = Boolean(d.godOreMined[i]);
                }
            }
            godOreFoundCount = typeof d.godOreFoundCount === 'number' ? d.godOreFoundCount : 0;
            rainbowChestOpened = Boolean(d.rainbowChestOpened);
            chestStore = {};
            if (d.chests && typeof d.chests === 'object') {
                for (const [ck, cv] of Object.entries(d.chests)) {
                    if (!Array.isArray(cv)) continue;
                    const clean = new Array(CHEST_SLOTS).fill(null);
                    cv.slice(0, CHEST_SLOTS).forEach((s, i) => { if (s && ITEMS[s.id] && s.qty > 0) clean[i] = { id: s.id, qty: Math.min(CHEST_STACK_MAX, Math.floor(s.qty)) }; });
                    chestStore[ck] = clean;
                }
            }
            openChestPos = null;
            if (world.rainbowChestSpot) world.rainbowChestSpot.opened = rainbowChestOpened;
            animalBreedReadyAt = typeof d.animalBreedReadyAt === 'number' ? d.animalBreedReadyAt : 0;
            mechBreedReadyAt = typeof d.mechBreedReadyAt === 'number' ? d.mechBreedReadyAt : 0;
            animalBreedCount = typeof d.animalBreedCount === 'number' ? d.animalBreedCount : 0;
            babyAnimalBornCount = typeof d.babyAnimalBornCount === 'number' ? d.babyAnimalBornCount : 0;
            hauntedMode = Boolean(d.hauntedMode);
            clearKrakenWrap();
            krakenGrabImmunity = 0;
            // Haunted castles are NOT generated in normal or god mode;
            // they are ONLY generated when hauntedMode is explicitly enabled.
            if (hauntedMode && worlds.overworld && typeof worlds.overworld.enableHauntedCastles === 'function') {
                worlds.overworld.enableHauntedCastles(d.p ? d.p.x : 0.5, d.p ? d.p.z : 0.5);
            }
            if (Array.isArray(d.netherEdits) && d.netherEdits.length > 0) {
                worlds.nether = createInfiniteWorld(d.seed + 666, 'nether');
                for (const [k, v] of d.netherEdits) worlds.nether.edits.set(k, v);
            }
            if (Array.isArray(d.endEdits) && d.endEdits.length > 0) {
                worlds.end = createInfiniteWorld(d.seed + 999, 'end');
                for (const [k, v] of d.endEdits) worlds.end.edits.set(k, v);
            }

            world.ensureAround(d.p ? d.p.x : 0.5, d.p ? d.p.z : 0.5, gl, 25);
            if (d.p) {
                player.x = d.p.x; player.y = d.p.y; player.z = d.p.z;
                player.yaw = d.p.yaw || -0.78; player.pitch = d.p.pitch || -0.14;
                player.vx = 0; player.vy = 0; player.vz = 0; player.ridingSpider = null;
            } else {
                const sy = world.groundHeight(0.5, 0.5) + 0.001;
                player = { x: 0.5, y: sy, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: -0.78, pitch: -0.12, grounded: true, ridingSpider: null };
            }
            inv = Object.create(null);
            if (d.inv && typeof d.inv === 'object') Object.assign(inv, d.inv);
            survivalHotbar = (Array.isArray(d.hotbar) && d.hotbar.length === 9) ? d.hotbar.slice() : new Array(9).fill(null);
            creativeHotbar = (Array.isArray(d.creativeHotbar) && d.creativeHotbar.length === 9) ? d.creativeHotbar.slice() : CREATIVE_DEFAULT_HOTBAR.slice();
            if (typeof d.selectedSlot === 'number') selectedSlot = Math.max(0, Math.min(8, d.selectedSlot));
            mode = (d.mode === 'creative') ? 'creative' : 'survival';
            if (d.difficulty && DIFFICULTIES[d.difficulty]) difficulty = d.difficulty;
            if (typeof d.dayPhase === 'number' && Number.isFinite(d.dayPhase)) {
                dayPhase = ((d.dayPhase % 1) + 1) % 1;
                isNight = getSkyState(dayPhase).nightFactor >= 0.75;
            } else if (typeof d.isNight === 'boolean') {
                isNight = d.isNight;
                dayPhase = isNight ? 0.68 : 0.16;
            }
            skyTargetPhase = null;
            hearts = typeof d.hearts === 'number' ? Math.max(1, Math.min(MAX_HEARTS, d.hearts)) : MAX_HEARTS;
            hunger = typeof d.hunger === 'number' ? Math.max(0, Math.min(MAX_HUNGER, d.hunger)) : MAX_HUNGER;
            air = 10;
            equippedArmor = { helmet: null, chestplate: null, leggings: null, boots: null };
            if (d.equippedArmor && typeof d.equippedArmor === 'object') {
                equippedArmor = {
                    helmet: ITEMS[d.equippedArmor.helmet] ? d.equippedArmor.helmet : null,
                    chestplate: ITEMS[d.equippedArmor.chestplate] ? d.equippedArmor.chestplate : null,
                    leggings: ITEMS[d.equippedArmor.leggings] ? d.equippedArmor.leggings : null,
                    boots: ITEMS[d.equippedArmor.boots] ? d.equippedArmor.boots : null
                };
            }
            recomputeArmor();
            if (typeof d.armor === 'number' && armor === 0) armor = Math.max(0, Math.min(20, d.armor));

            titanMech = null; wildMech = null; babyMech = null; summonedMech = null; ridingMech = false; riddenMech = null;
            mechBeams = []; mechMissiles = []; mechExplosions = []; pendingCraterJobs = []; bedrockMissileHits = 0; cameraShake = 0; mechDestroyed = false;
            scannerAlertTimer = 0; scannerTarget = null; scannerCooldown = 0; stompCd = 0;
            godMode = Boolean(d.godMode);
            flyMode = godMode;
            if (godMode) {
                if (typeof world.enableGodOre === 'function') world.enableGodOre();
                summonTitanMech(null, false);
                spawnWildTitanMech();
            }
            xp = typeof d.xp === 'number' ? Math.max(0, d.xp) : 0;
            xpLevel = typeof d.xpLevel === 'number' ? Math.max(0, d.xpLevel) : 0;
            homePos = (d.homePos && typeof d.homePos.x === 'number') ? Object.assign({}, d.homePos) : null;
            weather = (d.weather === 'rain') ? 'rain' : 'clear';
            fallPeakY = player.y;
            blocksMined = d.mined || 0; blocksPlaced = d.placed || 0;
            diamondsFound = d.diamonds || 0; craftedCount = d.crafted || 0;
            clearMiningCracks(); mineBtnHeld = false; mineAimPt = null;
            if (gl) {
                for (const ch of world.chunks.values()) {
                    uploadChunkToGpu(ch, buildChunkMesh(world, ch));
                }
            }
            return true;
        }

        function tryLoadSavedWorld() {
            try {
                const store = readWorldsStore();
                if (!store.worlds || store.worlds.length === 0) return false;
                const rec = store.worlds.find(w => w.id === store.activeId) || store.worlds[0];
                return applyLoadedWorldRecord(rec);
            } catch (_) { return false; }
        }

        function loadWorldById(worldId) {
            const store = readWorldsStore();
            const rec = store.worlds.find(w => w.id === worldId);
            if (!rec) return false;
            if (active && currentWorldId && currentWorldId !== worldId) {
                saveWorldToStorage(true);
            }
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('cubecraft');
            Extra.pauseAll('cubecraft');
            syncViewportSize();
            applyLoadedWorldRecord(rec);
            active = true; paused = false;
            const freshStore = readWorldsStore();
            freshStore.activeId = currentWorldId;
            writeWorldsStore(freshStore);
            spawnMobsAround(player.x, player.z);
            if (worldsDlgEl && worldsDlgEl.open && typeof worldsDlgEl.close === 'function') worldsDlgEl.close();
            playCraftSfx('portal');
            addPopup(`🌍 LOADED "${currentWorldName}"!`, '#38bdf8');
            announceStatus(`🌍 Loaded world "${currentWorldName}" (Seed #${rec.seed})!`);
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
            syncHUD();
            render3D(); renderHUD();
            return true;
        }

        function createNamedWorld(rawName = '', modeChoice = null, diffChoice = null) {
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('cubecraft');
            Extra.pauseAll('cubecraft');
            // Auto-save previous world first so creating infinite new worlds NEVER erases an older world!
            if (active && currentWorldId) saveWorldToStorage(true);
            const store = readWorldsStore();
            const oldSeed = world.seed;
            const usedSeeds = new Set(store.worlds.map(w => w.seed));
            let newSeed = (Date.now() % 900000) + Math.floor(Math.random() * 99999) + 1;
            while (newSeed === oldSeed || usedSeeds.has(newSeed)) newSeed += 7919;

            const chosenName = sanitizeWorldName(rawName, store.worlds.length + 1);
            currentWorldId = makeWorldId();
            currentWorldName = chosenName;
            if (modeChoice === 'creative' || modeChoice === 'survival') mode = modeChoice;
            if (diffChoice && DIFFICULTIES[diffChoice]) difficulty = diffChoice;

            releaseWorldVBOs(world);
            dimension = 'overworld';
            worlds = { overworld: createInfiniteWorld(newSeed, 'overworld'), nether: null, end: null };
            world = worlds.overworld;
            overworldReturnPos = null;
            portalCooldown = 0;
            world.ensureAround(0.5, 0.5, gl, 25);

            // Force immediate upload of starter chunks so brand-new hills appear instantly!
            if (gl) {
                for (const ch of world.chunks.values()) {
                    uploadChunkToGpu(ch, buildChunkMesh(world, ch));
                }
            }

            const spawnY = world.groundHeight(0.5, 0.5) + 0.001;
            player = { x: 0.5, y: spawnY, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: -0.78, pitch: -0.12, grounded: true, ridingSpider: null };
            active = true; paused = false; flyMode = false;
            isNight = false; dayPhase = 0.16; skyTargetPhase = null;
            hearts = MAX_HEARTS; hunger = MAX_HUNGER; air = 10; armor = 0; xp = 0; xpLevel = 0;
            equippedArmor = { helmet: null, chestplate: null, leggings: null, boots: null };
            godMode = false; titanMech = null; wildMech = null; babyMech = null; summonedMech = null; ridingMech = false; riddenMech = null; mechBeams = []; mechMissiles = []; mechExplosions = []; pendingCraterJobs = []; bedrockMissileHits = 0; cameraShake = 0;
            godOreFoundCount = 0; mechBreedCount = 0; godOreLineSpawnCount = 0; animalBreedCount = 0; babyAnimalBornCount = 0; animalBreedReadyAt = 0; mechBreedReadyAt = 0; rainbowChestOpened = false; hauntedMode = false; chestStore = {}; openChestPos = null; doorKnockDoneHouses.clear(); resetDoorKnock(25);
            scannerAlertTimer = 0; scannerTarget = null; scannerCooldown = 0; stompCd = 0;
            pistonState.clear(); spawnerConfig.clear();
            homePos = null; weather = 'clear'; weatherTimer = 95; fallPeakY = spawnY;
            hurtCd = 0; regenTimer = 0;
            primedTnts = []; arrows = []; enderProjs = [];
            clearMiningCracks(); mineBtnHeld = false; mineAimPt = null;
            blocksMined = 0; blocksPlaced = 0; diamondsFound = 0; craftedCount = 0;
            resetSurvivalInventory();
            spawnMobsAround(player.x, player.z);
            const savedRec = saveWorldToStorage(true);
            if (worldsDlgEl && worldsDlgEl.open && typeof worldsDlgEl.close === 'function') worldsDlgEl.close();
            playCraftSfx('levelup');
            announceStatus(`🌍 Created new world "${currentWorldName}" (Seed #${newSeed})! Use 🗺️ Worlds to switch worlds anytime!`);
            addPopup(`🌍 CREATED "${currentWorldName}"!`, '#4ade80');
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
            syncHUD();
            render3D(); renderHUD();
            return savedRec;
        }

        function generateFreshWorld(nameOverride = '') {
            return createNamedWorld(nameOverride);
        }

        function renameSavedWorld(worldId, rawNewName) {
            const store = readWorldsStore();
            const rec = store.worlds.find(w => w.id === worldId);
            if (!rec) return false;
            const nextName = sanitizeWorldName(rawNewName, 1);
            rec.name = nextName;
            rec.updatedAt = Date.now();
            if (worldId === currentWorldId) currentWorldName = nextName;
            renamingWorldId = null;
            writeWorldsStore(store);
            renderWorldsDialog();
            syncHUD();
            renderHUD();
            announceStatus(`✏️ Renamed world to "${nextName}"!`);
            return true;
        }

        function deleteSavedWorld(worldId) {
            const store = readWorldsStore();
            const idx = store.worlds.findIndex(w => w.id === worldId);
            if (idx < 0) return false;
            const removed = store.worlds.splice(idx, 1)[0];
            if (store.activeId === worldId) {
                store.activeId = store.worlds[0] ? store.worlds[0].id : null;
            }
            writeWorldsStore(store);
            if (worldId === currentWorldId) {
                currentWorldId = null;
                if (store.worlds.length > 0) {
                    applyLoadedWorldRecord(store.worlds[0]);
                    paused = true;
                } else {
                    currentWorldName = 'My World 1';
                    paused = true;
                }
            }
            if (renamingWorldId === worldId) renamingWorldId = null;
            renderWorldsDialog();
            syncHUD();
            renderHUD();
            announceStatus(`🗑️ Deleted world "${removed.name}".`);
            return true;
        }

        function listSavedWorlds() {
            const store = readWorldsStore();
            return store.worlds.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        }

        function renderWorldsDialog() {
            const dlg = document.getElementById('cubecraft-worlds-dialog');
            if (!dlg) return;
            const listEl = dlg.querySelector('#cc-worlds-list');
            const cntEl = dlg.querySelector('#cc-worlds-count');
            const modeSel = dlg.querySelector('#cc-new-world-mode');
            if (modeSel && !dlg.open) modeSel.value = mode;
            const allW = listSavedWorlds();
            if (cntEl) cntEl.textContent = `${allW.length} ${allW.length === 1 ? 'world' : 'worlds'}`;
            if (!listEl) return;
            if (allW.length === 0) {
                listEl.innerHTML = '<div class="cc-inv-pill">🌍 No saved worlds yet! Type a name above and press <strong>🌍 Make World</strong>!</div>';
                return;
            }
            listEl.innerHTML = allW.map(w => {
                const isCur = w.id === currentWorldId;
                const safeName = escapeWorldHtml(w.name || 'World');
                const mTag = w.mode === 'creative' ? '🎨 Creative' : '⚔️ Survival';
                const gTag = w.godMode ? ' • ⚡ God' : '';
                const dInfo = DIFFICULTIES[w.difficulty] || DIFFICULTIES.normal;
                const editsCnt = Array.isArray(w.edits) ? w.edits.length : 0;
                const dateStr = w.updatedAt ? new Date(w.updatedAt).toLocaleDateString() : 'Saved';
                const isRenaming = renamingWorldId === w.id;
                const titleBlock = isRenaming
                    ? `<form class="cc-world-rename-form" data-rename-form="${escapeWorldHtml(w.id)}"><input type="text" class="cc-search-input cc-world-rename-input" maxlength="40" value="${safeName}" aria-label="New world name"><button type="submit" class="cc-craft-btn">✅ Save</button><button type="button" class="cc-tool-btn" data-rename-cancel="1">Cancel</button></form>`
                    : `<div class="cc-world-name">${safeName}${isCur ? ' <span class="cc-world-active-badge">🟢 CURRENT</span>' : ''}</div>`;
                return `
                    <div class="cc-world-card${isCur ? ' active' : ''}">
                        <div class="cc-world-info">
                            ${titleBlock}
                            <div class="cc-world-meta">${mTag}${gTag} • ${dInfo.icon} ${dInfo.label} • Seed #${w.seed} • ${editsCnt} edits • ${dateStr}</div>
                        </div>
                        <div class="cc-world-actions">
                            <button type="button" class="cc-craft-btn" data-world-play="${escapeWorldHtml(w.id)}">${isCur && active && !paused ? '▶ Resume' : '▶ Play'}</button>
                            <button type="button" class="cc-tool-btn" data-world-rename="${escapeWorldHtml(w.id)}" title="Rename world">✏️ Rename</button>
                            <button type="button" class="cc-tool-btn cc-world-del-btn" data-world-delete="${escapeWorldHtml(w.id)}" title="Delete world">🗑️ Delete</button>
                        </div>
                    </div>
                `;
            }).join('');

            listEl.querySelectorAll('[data-world-play]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const id = btn.getAttribute('data-world-play');
                    if (id === currentWorldId && active) {
                        paused = false;
                        if (dlg.open) dlg.close();
                        const pBtn = document.getElementById('btn-cubecraft-pause');
                        if (pBtn) pBtn.textContent = '⏸️ Pause';
                        syncHUD(); render3D(); renderHUD();
                    } else {
                        loadWorldById(id);
                    }
                });
            });
            listEl.querySelectorAll('[data-world-rename]').forEach(btn => {
                btn.addEventListener('click', () => {
                    renamingWorldId = btn.getAttribute('data-world-rename');
                    renderWorldsDialog();
                    const rInp = listEl.querySelector('.cc-world-rename-input');
                    if (rInp) { rInp.focus(); rInp.select(); }
                });
            });
            listEl.querySelectorAll('[data-rename-cancel]').forEach(btn => {
                btn.addEventListener('click', () => { renamingWorldId = null; renderWorldsDialog(); });
            });
            listEl.querySelectorAll('[data-rename-form]').forEach(frm => {
                frm.addEventListener('submit', (ev) => {
                    ev.preventDefault();
                    const id = frm.getAttribute('data-rename-form');
                    const inp = frm.querySelector('.cc-world-rename-input');
                    renameSavedWorld(id, inp ? inp.value : '');
                });
            });
            listEl.querySelectorAll('[data-world-delete]').forEach(btn => {
                btn.addEventListener('click', () => {
                    deleteSavedWorld(btn.getAttribute('data-world-delete'));
                });
            });
        }

        function openWorldsDialog(focusNewInput = false) {
            const dlg = document.getElementById('cubecraft-worlds-dialog');
            if (!dlg) return;
            if (active && currentWorldId) saveWorldToStorage(true);
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) {
                document.exitPointerLock();
            }
            mineBtnHeld = false; jumpBtnHeld = false; flyDownBtnHeld = false;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            clearDpadVisuals();
            renamingWorldId = null;
            renderWorldsDialog();
            if (!dlg.open && typeof dlg.showModal === 'function') dlg.showModal();
            const nameInp = dlg.querySelector('#cc-new-world-name');
            if (nameInp && focusNewInput) {
                nameInp.value = '';
                nameInp.focus();
            }
        }

        function saveAndQuitToWorlds() {
            const snap = saveWorldToStorage(true);
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) {
                document.exitPointerLock();
            }
            paused = true;
            mineBtnHeld = false; jumpBtnHeld = false; flyDownBtnHeld = false; tapPending = null;
            Object.keys(keys).forEach(k => { keys[k] = false; });
            clearDpadVisuals();
            playCraftSfx('craft');
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '▶ Resume';
            if (snap) {
                addPopup(`💾 SAVED "${snap.name}"!`, '#4ade80');
                announceStatus(`💾 Saved "${snap.name}" & quit to Worlds Menu! Pick any world or type a name to make a new one!`);
            }
            renderHUD();
            openWorldsDialog(false);
            return snap;
        }

        const worldsDlgEl = document.getElementById('cubecraft-worlds-dialog');
        if (worldsDlgEl) {
            worldsDlgEl.addEventListener('close', () => { renamingWorldId = null; worldsDlgEl.returnValue = ''; });
            if (typeof HTMLDialogElement === 'undefined' || !('closedBy' in HTMLDialogElement.prototype)) {
                const outsideW = (e) => {
                    const r = worldsDlgEl.getBoundingClientRect();
                    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
                };
                let downOutW = false;
                worldsDlgEl.addEventListener('pointerdown', (e) => { downOutW = outsideW(e); });
                worldsDlgEl.addEventListener('pointerup', (e) => { if (downOutW && outsideW(e)) worldsDlgEl.close(); });
            }
            const makeWorldForm = worldsDlgEl.querySelector('#cc-make-world-form');
            if (makeWorldForm) {
                makeWorldForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    const inp = worldsDlgEl.querySelector('#cc-new-world-name');
                    const mSel = worldsDlgEl.querySelector('#cc-new-world-mode');
                    const rawN = inp ? inp.value : '';
                    const mVal = mSel ? mSel.value : mode;
                    if (inp) inp.value = '';
                    createNamedWorld(rawN, mVal);
                });
            }
        }

        // ---------------------------------------------------------------------
        // 8. TIMED MINING (NO INSTANT MINE!), TNT EXPLOSIONS, PLACING & COMBAT
        // ---------------------------------------------------------------------
        function lookDir() {
            const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            return { x: -sy * cp, y: sp, z: -cy * cp };
        }

        // Exact 3D world ray through any canvas pixel (px, py) matching mat4ViewFPS + mat4Perspective!
        function screenRayDir(px, py) {
            const ndcX = (px / Math.max(1, W)) * 2 - 1;
            const ndcY = 1 - (py / Math.max(1, H)) * 2;
            const aspect = Math.max(0.2, W / Math.max(1, H));
            const tanHalf = Math.tan((fovCur * Math.PI / 180) * 0.5);
            const vx = ndcX * aspect * tanHalf;
            const vy = ndcY * tanHalf;
            const cy = Math.cos(player.yaw), sy = Math.sin(player.yaw);
            const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
            // Camera basis from mat4ViewFPS: right=(cy,0,-sy), up=(sy*sp,cp,cy*sp), forward=(-sy*cp,sp,-cy*cp)
            const dx = (-sy * cp) + cy * vx + (sy * sp) * vy;
            const dy = sp + cp * vy;
            const dz = (-cy * cp) + (-sy) * vx + (cy * sp) * vy;
            const len = Math.hypot(dx, dy, dz) || 1;
            return { x: dx / len, y: dy / len, z: dz / len };
        }

        function igniteTNT(x, y, z, fuseSec = 2.6, viaFlint = false) {
            if (world.get(x, y, z) !== 22) return false;
            world.set(x, y, z, 0);
            primedTnts.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, fuse: fuseSec, maxFuse: fuseSec });
            playCraftSfx('fuse');
            if (viaFlint) spawnBreakParticles('#f97316', 14);
            addPopup(viaFlint ? '🔥🧨 FLINT & STEEL LIT TNT! STAND BACK!' : '🧨 TNT LIT! STAND BACK!', '#fb923c');
            announceStatus(viaFlint ? '🔥 Flint & Steel ignited TNT! Stand back — BOOM in 2.6 seconds!' : '🧨 TNT ignited! Stand back — BOOM in 2.6 seconds!');
            return true;
        }

        // Light an enclosed Obsidian (16) Nether Portal frame (XY or ZY plane, inner >= 1x2 up to 6x6, corners optional!)
        function tryLightNetherPortal(hx, hy, hz) {
            const seeds = [
                [hx, hy + 1, hz], [hx + 1, hy, hz], [hx - 1, hy, hz],
                [hx, hy, hz + 1], [hx, hy, hz - 1], [hx, hy - 1, hz]
            ];
            for (const [sx, sy, sz] of seeds) {
                if (sy <= 1 || sy >= CH - 2) continue;
                if (world.get(sx, sy, sz) !== 0) continue;
                for (const axis of ['x', 'z']) {
                    const visited = new Set();
                    const cells = [];
                    const queue = [[sx, sy, sz]];
                    visited.add(`${sx},${sy},${sz}`);
                    let valid = true;
                    let minU = axis === 'x' ? sx : sz, maxU = minU;
                    let minY = sy, maxY = sy;

                    while (queue.length > 0 && valid) {
                        const [cx, cy, cz] = queue.shift();
                        cells.push([cx, cy, cz]);
                        const u = axis === 'x' ? cx : cz;
                        if (u < minU) minU = u;
                        if (u > maxU) maxU = u;
                        if (cy < minY) minY = cy;
                        if (cy > maxY) maxY = cy;
                        if (cells.length > 36 || (maxU - minU + 1) > 6 || (maxY - minY + 1) > 6) {
                            valid = false;
                            break;
                        }
                        const nbs = axis === 'x'
                            ? [[cx + 1, cy, cz], [cx - 1, cy, cz], [cx, cy + 1, cz], [cx, cy - 1, cz]]
                            : [[cx, cy, cz + 1], [cx, cy, cz - 1], [cx, cy + 1, cz], [cx, cy - 1, cz]];
                        for (const [nx, ny, nz] of nbs) {
                            if (ny < 0 || ny >= CH) { valid = false; break; }
                            const nid = world.get(nx, ny, nz);
                            if (nid === 0) {
                                const nk = `${nx},${ny},${nz}`;
                                if (!visited.has(nk)) { visited.add(nk); queue.push([nx, ny, nz]); }
                            } else if (nid !== 16 && nid !== 153) {
                                valid = false;
                                break;
                            }
                        }
                    }
                    const innerW = maxU - minU + 1;
                    const innerH = maxY - minY + 1;
                    if (valid && innerW >= 1 && innerH >= 2 && cells.length === innerW * innerH) {
                        for (const [px, py, pz] of cells) world.set(px, py, pz, 153);
                        playCraftSfx('portal');
                        awardXP(10);
                        spawnBreakParticles('#c084fc', 22);
                        addPopup('🔥🟣 NETHER PORTAL LIT! STEP INSIDE!', '#e879f9');
                        announceStatus('🔥🟣 Nether Portal activated with Flint & Steel! Walk into the swirling purple portal to enter The Nether!');
                        syncHUD();
                        return true;
                    }
                }
            }
            return false;
        }

        // Insert Eye of Ender into an empty End Portal Frame (154 -> 155); light 3x3 End Portal (156) when all 12 are filled!
        function tryPlaceEyeInEndFrame(hx, hy, hz) {
            if (world.get(hx, hy, hz) !== 154) return false;
            if (mode === 'survival' && !consumeItem('eye_ender', 1)) return false;
            world.set(hx, hy, hz, 155);
            playCraftSfx('diamond');
            spawnBreakParticles('#22c55e', 14);
            handSwing = 1.0;

            // Check every candidate 3x3 portal center (cx, hy, cz) around this frame block
            let portalLit = false;
            for (let cx = hx - 2; cx <= hx + 2 && !portalLit; cx++) {
                for (let cz = hz - 2; cz <= hz + 2 && !portalLit; cz++) {
                    const ring = [
                        [cx - 1, cz - 2], [cx, cz - 2], [cx + 1, cz - 2],
                        [cx - 1, cz + 2], [cx, cz + 2], [cx + 1, cz + 2],
                        [cx - 2, cz - 1], [cx - 2, cz], [cx - 2, cz + 1],
                        [cx + 2, cz - 1], [cx + 2, cz], [cx + 2, cz + 1]
                    ];
                    if (ring.every(([rx, rz]) => world.get(rx, hy, rz) === 155)) {
                        for (let dx = -1; dx <= 1; dx++) {
                            for (let dz = -1; dz <= 1; dz++) world.set(cx + dx, hy, cz + dz, 156);
                        }
                        portalLit = true;
                    }
                }
            }
            if (portalLit) {
                playCraftSfx('levelup');
                playCraftSfx('portal');
                awardXP(25);
                spawnBreakParticles('#22d3ee', 26);
                addPopup('🌌 END PORTAL ACTIVATED! JUMP IN!', '#22d3ee');
                announceStatus('🌌 All 12 Eyes of Ender are set — the End Portal is OPEN! Step in to travel to The End!');
            } else {
                addPopup('👁️ Eye of Ender placed in Frame!', '#4ade80');
                announceStatus('👁️ Inserted Eye of Ender into End Portal Frame! Fill all 12 frames around the ring to open The End!');
            }
            syncHUD();
            return true;
        }

        // Throw 3D Ender Pearl (teleports on landing!) or Eye of Ender (floats toward Stronghold!)
        function throwEnderItem(itemKey, rayOverride = null) {
            if (itemKey !== 'ender_pearl' && itemKey !== 'eye_ender') return false;
            if (mode === 'survival' && !consumeItem(itemKey, 1)) return false;
            const ray = rayOverride || lookDir();
            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const eyeY = player.y + (sneaking ? 1.32 : 1.52);
            handSwing = 1.0;

            if (itemKey === 'ender_pearl') {
                enderProjs.push({
                    kind: 'ender_pearl',
                    x: player.x + ray.x * 0.65,
                    y: eyeY + ray.y * 0.5 - 0.05,
                    z: player.z + ray.z * 0.65,
                    prevX: player.x, prevY: player.y, prevZ: player.z,
                    vx: ray.x * 21,
                    vy: ray.y * 21 + 3.2,
                    vz: ray.z * 21,
                    life: 4.5
                });
                playCraftSfx('bow');
                addPopup('🟣 Threw Ender Pearl!', '#c084fc');
                syncHUD();
                return true;
            }
            // Eye of Ender guides you straight toward the underground Stronghold!
            if (dimension !== 'overworld') {
                addPopup('👁️ Eye of Ender only tracks the Overworld Stronghold!', '#facc15');
                if (mode === 'survival') addItem('eye_ender', 1);
                syncHUD();
                return true;
            }
            const dx = (STRONGHOLD.x + 0.5) - player.x;
            const dz = (STRONGHOLD.z + 0.5) - player.z;
            const dist = Math.hypot(dx, dz);
            const ux = dist > 0.5 ? dx / dist : ray.x;
            const uz = dist > 0.5 ? dz / dist : ray.z;
            enderProjs.push({
                kind: 'eye_ender',
                x: player.x + ux * 0.8,
                y: eyeY + 0.2,
                z: player.z + uz * 0.8,
                vx: ux * 7.5,
                vy: dist < 8 ? -2.2 : 1.8,
                vz: uz * 7.5,
                life: 2.6
            });
            playCraftSfx('portal');
            spawnBreakParticles('#22c55e', 10);
            const dirNS = dz < -4 ? 'N' : (dz > 4 ? 'S' : '');
            const dirEW = dx > 4 ? 'E' : (dx < -4 ? 'W' : '');
            const compass = (dirNS + dirEW) || 'BELOW YOU';
            const msg = dist < 8
                ? `👁️ Stronghold is RIGHT BELOW YOU! Dig down to Y:${STRONGHOLD.y}!`
                : `👁️ Eye floats ${compass} — Stronghold ~${Math.round(dist)} blocks away (X:${STRONGHOLD.x} Y:${STRONGHOLD.y} Z:${STRONGHOLD.z})!`;
            addPopup(msg, '#4ade80');
            announceStatus(msg);
            syncHUD();
            return true;
        }

        function updateEnderProjs(dt) {
            for (let i = enderProjs.length - 1; i >= 0; i--) {
                const ep = enderProjs[i];
                ep.life -= dt;
                if (ep.kind === 'ender_pearl') {
                    const subSteps = 4;
                    const subDt = dt / subSteps;
                    let hitSolid = false;
                    for (let s = 0; s < subSteps; s++) {
                        ep.prevX = ep.x; ep.prevY = ep.y; ep.prevZ = ep.z;
                        ep.vy -= 15.5 * subDt;
                        ep.x += ep.vx * subDt;
                        ep.y += ep.vy * subDt;
                        ep.z += ep.vz * subDt;
                        if (isSolidAt(ep.x, ep.y, ep.z) || ep.y <= 1.2) {
                            hitSolid = true;
                            break;
                        }
                    }
                    if (hitSolid || ep.life <= 0) {
                        if (hitSolid) {
                            world.ensureAround(ep.prevX, ep.prevZ, gl, 12);
                            let ty = Math.max(1.001, Math.floor(ep.prevY) + 0.001);
                            while (ty < CH - 3 && playerCollides(ep.prevX, ty, ep.prevZ)) ty += 1;
                            player.x = ep.prevX;
                            player.y = ty;
                            player.z = ep.prevZ;
                            player.vy = 0;
                            fallPeakY = ty;
                            playCraftSfx('portal');
                            spawnBreakParticles('#a855f7', 18);
                            spawnBreakParticles('#10b981', 10);
                            if (mode === 'survival' && difficulty !== 'peaceful') {
                                damagePlayer(0.5, '🟣 ENDER PEARL WARP!', true);
                            } else {
                                addPopup('🟣 ENDER PEARL TELEPORT!', '#c084fc');
                            }
                            announceStatus(`🟣 Teleported with Ender Pearl to X:${Math.floor(player.x)} Y:${Math.floor(player.y)} Z:${Math.floor(player.z)}!`);
                            syncHUD();
                        }
                        enderProjs.splice(i, 1);
                    }
                } else {
                    // Floating glowing Eye of Ender drifting toward the Stronghold!
                    ep.x += ep.vx * dt;
                    ep.y += ep.vy * dt;
                    ep.z += ep.vz * dt;
                    ep.vy *= Math.max(0, 1 - dt * 1.4);
                    if (ep.life <= 0) {
                        spawnBreakParticles('#22c55e', 10);
                        enderProjs.splice(i, 1);
                    }
                }
            }
        }

        function detonateTNT(tnt) {
            playCraftSfx('boom');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('heavy');
            const cx = Math.floor(tnt.x), cy = Math.floor(tnt.y), cz = Math.floor(tnt.z);
            const R = 3.6;
            let blown = 0;
            for (let dy = -3; dy <= 3; dy++) {
                for (let dz = -3; dz <= 3; dz++) {
                    for (let dx = -3; dx <= 3; dx++) {
                        const dist = Math.hypot(dx, dy, dz);
                        if (dist > R) continue;
                        const bx = cx + dx, by = cy + dy, bz = cz + dz;
                        if (by <= 0 || by >= CH - 1) continue;
                        const id = world.get(bx, by, bz);
                        if (id === 0 || id === 8 || id === 21) continue; // Bedrock is 100% Blast-Proof!
                        if (id === 22) {
                            igniteTNT(bx, by, bz, 0.38); // Chain-reaction TNT!
                            continue;
                        }
                        const def = BLOCKS[id];
                        world.set(bx, by, bz, 0);
                        blown++;
                        blocksMined++;
                        if (mode === 'survival' && def && def.item && id !== 21) {
                            addItem(def.item, 1);
                            if (def.coinBonus) {
                                if (id === 12) diamondsFound++;
                                H_API.safeCoins(def.coinBonus, `${def.name} Blasted!`, 'cubecraft', false);
                            }
                        }
                    }
                }
            }
            // Blast nearby mobs!
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                if (Math.hypot(m.x - tnt.x, m.y - tnt.y, m.z - tnt.z) < 5.5) {
                    m.hp -= 12;
                    if (m.hp <= 0) {
                        if (isHostileMob(m)) { H_API.safeCoins(10, 'TNT Blasted Hostile!', 'cubecraft', false); awardXP(10); }
                        mobs.splice(i, 1);
                    }
                }
            }
            // Blast player lightly if standing right on top in Survival
            const pDist = Math.hypot(player.x - tnt.x, (player.y + 0.8) - tnt.y, player.z - tnt.z);
            if (pDist < 4.0 && mode === 'survival' && difficulty !== 'peaceful') {
                const dmg = pDist < 2.2 ? 2 : 1;
                damagePlayer(dmg, '💥 TNT BLAST!');
                player.vy = 7.2;
            }
            spawnBreakParticles('#fb923c', 22);
            spawnBreakParticles('#f8fafc', 12);
            addPopup(`💥 KABOOM! ${blown} blocks blasted!`, '#fb923c');
            announceStatus(`💥 TNT exploded! Blasted ${blown} blocks (Bedrock survived untouched)!`);
            syncHUD();
        }

        const ANIMAL_META = {
            pig:      { icon: '🐷', name: 'Pig',      cry: 'OINK!',  col: '#f472b6', rad: 0.86, cy: 0.58 },
            cow:      { icon: '🐮', name: 'Cow',      cry: 'MOO!',   col: '#d97706', rad: 0.95, cy: 0.72 },
            sheep:    { icon: '🐑', name: 'Sheep',    cry: 'BAA!',   col: '#f8fafc', rad: 0.88, cy: 0.64 },
            chicken:  { icon: '🐔', name: 'Chicken',  cry: 'BAWK!',  col: '#facc15', rad: 0.72, cy: 0.45 },
            wolf:     { icon: '🐺', name: 'Wolf',     cry: 'WOOF!',  col: '#cbd5e1', rad: 0.82, cy: 0.52 },
            spider:   { icon: '🕷️', name: 'Spider',   cry: 'HISS!',  col: '#334155', rad: 0.95, cy: 0.55 },
            villager: { icon: '🧑‍🌾', name: 'Villager', cry: 'HMMMM!', col: '#92400e', rad: 0.82, cy: 1.05 },
            ghost:    { icon: '👻', name: 'Ghost',    cry: 'WAILLL!', col: '#e9d5ff', rad: 0.9, cy: 1.25 },
            chicken_jockey: { icon: '🐔', name: 'Chicken Jockey', cry: 'CLUCK-GRRR!', col: '#4ade80', rad: 0.95, cy: 0.95 },
            zombie:   { icon: '🧟', name: 'Zombie',   cry: 'GRRR!',  col: '#4ade80', rad: 0.85, cy: 0.95 },
            creeper:  { icon: '🧨', name: 'Creeper',  cry: 'SSSSS!', col: '#22c55e', rad: 0.84, cy: 0.92 },
            skeleton: { icon: '💀', name: 'Skeleton', cry: 'CLACK!', col: '#e2e8f0', rad: 0.82, cy: 0.95 },
            wither_skeleton: { icon: '🖤', name: 'Wither Skeleton', cry: 'RATTLE!', col: '#3f3f46', rad: 0.88, cy: 1.25 },
            piglin:   { icon: '🐷', name: 'Piglin',   cry: 'SNORT!', col: '#f59e0b', rad: 0.88, cy: 0.96 },
            enderman: { icon: '👾', name: 'Enderman', cry: 'VWOOP!', col: '#a855f7', rad: 0.90, cy: 1.50 },
            blaze:    { icon: '🔥', name: 'Blaze',    cry: 'FWOOSH!', col: '#f97316', rad: 0.92, cy: 1.05 },
            wither:   { icon: '💀', name: 'The Wither', cry: 'WITHER!!', col: '#a855f7', rad: 1.65, cy: 1.45 },
            warden:   { icon: '🌌', name: 'The Warden', cry: 'SHRIEK!!', col: '#22d3ee', rad: 1.35, cy: 1.55 },
            dragon:   { icon: '🐉', name: 'Ender Dragon', cry: 'ROAAAR!', col: '#a855f7', rad: 2.4, cy: 1.4 },
            godzilla: { icon: '🦖', name: 'Godzilla', cry: 'SKREEEONK!!', col: '#22d3ee', rad: 14.0, cy: 34.0 },
            kraken:   { icon: '🦑', name: 'Ocean Kraken', cry: 'GURGLE-ROAR!!', col: '#be123c', rad: 3.4, cy: 2.8 },
            horror_boss: { icon: '☠️', name: 'Nightmare Reaper', cry: 'SHRIEEEEEEEK!!', col: '#dc2626', rad: 2.4, cy: 3.8 },
            door_watcher: { icon: '🕴️', name: 'The Watcher', cry: '...', col: '#111827', rad: 0.85, cy: 1.55 }
        };

        function shootPlayerBow(rayOverride = null) {
            if (mode === 'survival' && !consumeItem('arrow', 1)) {
                addPopup('➶ Need Arrows! Craft Arrows (E)!', '#fb7185');
                return false;
            }
            const ray = rayOverride || lookDir();
            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const eyeY = player.y + (sneaking ? 1.32 : 1.52);
            arrows.push({
                x: player.x + ray.x * 0.6,
                y: eyeY + ray.y * 0.5 - 0.08,
                z: player.z + ray.z * 0.6,
                vx: ray.x * 24,
                vy: ray.y * 24 + 1.8,
                vz: ray.z * 24,
                owner: 'player',
                dmg: 6,
                life: 3.2
            });
            handSwing = 1.0;
            playCraftSfx('bow');
            syncHUD();
            return true;
        }

        function handleMobDeath(m, idx) {
            const meta = ANIMAL_META[m.type] || ANIMAL_META.pig;
            if (m.type === 'kraken') {
                if (krakenWrappedBy === m) clearKrakenWrap();
                if (m.wrappedPrey && typeof m.wrappedPrey === 'object') m.wrappedPrey.wrappedByKraken = null;
                m.wrappedPrey = null;
            }
            for (const om of mobs) {
                if (om.type === 'kraken' && om.wrappedPrey === m) om.wrappedPrey = null;
            }
            if (player.ridingSpider === m) {
                m.mountedBy = null;
                player.ridingSpider = null;
            }
            mobs.splice(idx, 1);
            if (m.type === 'door_watcher' && doorWatcher === m) {
                if (doorKnockKey) doorKnockDoneHouses.add(doorKnockKey);
                resetDoorKnock(90); // 🕴️ Watcher banished — event over (no death text!)
            }
            if (m.type === 'zombie') {
                H_API.safeCoins(10, 'Night Zombie Defeated!', 'cubecraft', true);
                addItem('iron', 1);
                awardXP(10);
                playCraftSfx('diamond');
            } else if (m.type === 'creeper') {
                H_API.safeCoins(15, 'Creeper Defeated!', 'cubecraft', true);
                addItem('gunpowder', 2);
                addItem('coal', 1);
                awardXP(14);
                playCraftSfx('diamond');
            } else if (m.type === 'skeleton') {
                H_API.safeCoins(15, 'Skeleton Defeated!', 'cubecraft', true);
                addItem('bone', 2);
                addItem('arrow', 4);
                awardXP(14);
                playCraftSfx('diamond');
            } else if (m.type === 'wither_skeleton') {
                H_API.safeCoins(25, 'Wither Skeleton Defeated!', 'cubecraft', true);
                addItem('b_162', 1); // Guaranteed Wither Skeleton Skull drop so players can summon The Wither!
                addItem('coal', 2);
                addItem('bone', 1);
                awardXP(22);
                playCraftSfx('diamond');
            } else if (m.type === 'wither') {
                H_API.safeCoins(120, 'The Wither Defeated!', 'cubecraft', true);
                addItem('nether_star', 1);
                awardXP(80);
                playCraftSfx('levelup');
                spawnBreakParticles('#fef08a', 34);
            } else if (m.type === 'warden') {
                H_API.safeCoins(150, 'The Warden Defeated!', 'cubecraft', true);
                addItem('b_150', 4);
                addItem('diamond', 2);
                awardXP(100);
                playCraftSfx('levelup');
                spawnBreakParticles('#22d3ee', 34);
            } else if (m.type === 'piglin') {
                H_API.safeCoins(15, 'Nether Piglin Defeated!', 'cubecraft', true);
                addItem('gold', 2);
                awardXP(14);
                playCraftSfx('diamond');
            } else if (m.type === 'enderman') {
                H_API.safeCoins(20, 'Enderman Defeated!', 'cubecraft', true);
                addItem('ender_pearl', 2);
                awardXP(18);
                playCraftSfx('portal');
            } else if (m.type === 'blaze') {
                H_API.safeCoins(20, 'Blaze Defeated!', 'cubecraft', true);
                addItem('blaze_rod', 2);
                awardXP(18);
                playCraftSfx('diamond');
            } else if (m.type === 'dragon') {
                H_API.safeCoins(100, 'Ender Dragon Defeated!', 'cubecraft', true);
                addItem('ender_pearl', 6);
                addItem('b_20', 1);
                awardXP(60);
                playCraftSfx('levelup');
                spawnBreakParticles('#c084fc', 32);
            } else if (m.type === 'chicken_jockey') {
                H_API.safeCoins(12, 'Chicken Jockey Defeated!', 'cubecraft', true);
                addItem('wheat', 3);
                awardXP(16);
                playCraftSfx('diamond');
                // The Chicken survives and runs off free (the Baby Zombie rider vanished in a puff)!
                mobs.push({ type: 'chicken', face: 'normal', tamed: false, x: m.x + 1.2, y: m.y, z: m.z + 0.6, yaw: Math.random() * Math.PI * 2, hp: 3, maxHp: 3, timer: 1.2, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 3.0, biteCd: 0 });
            } else if (m.type === 'spider') {
                H_API.safeCoins(15, 'Spider Defeated!', 'cubecraft', true);
                addItem('bone', 1);
                awardXP(16);
                playCraftSfx('diamond');
            } else if (m.type === 'ghost') {
                H_API.safeCoins(30, 'Ghost Blasted!', 'cubecraft', true);
                addItem('b_134', 1);
                addItem('wheat', 2);
                awardXP(25);
                playCraftSfx('diamond');
                spawnBreakParticles('#86efac', 22);
                spawnBreakParticles('#e9d5ff', 18);
            } else if (m.type === 'godzilla') {
                H_API.safeCoins(500, 'Godzilla Defeated!', 'cubecraft', true);
                addItem('diamond', 4);
                addItem('nether_star', 2);
                awardXP(200);
                playCraftSfx('levelup');
                playCraftSfx('boom');
                spawnMechExplosion(m.x, m.y + 24, m.z, 46, [0.82, 0.98, 1.0], [0.16, 0.85, 1.0], 1.65);
                spawnBreakParticles('#22d3ee', 34);
                spawnBreakParticles('#fde047', 26);
            } else if (m.type === 'horror_boss') {
                H_API.safeCoins(400, 'Castle Horror Boss Defeated!', 'cubecraft', true);
                addItem('diamond', 4);
                addItem('nether_star', 1);
                addItem('b_120', 2);
                addItem('b_162', 1);
                awardXP(250);
                if (worlds.overworld && Array.isArray(worlds.overworld.hauntedCastles) && typeof m.castleId === 'number') {
                    const hc = worlds.overworld.hauntedCastles.find(c => c.id === m.castleId);
                    // Castle counts as defeated only when ALL THREE layer bosses are banished.
                    if (hc && !mobs.some(mm => mm.type === 'horror_boss' && mm.castleId === hc.id && mm !== m)) hc.bossDefeated = true;
                }
                playCraftSfx('levelup');
                playCraftSfx('boom');
                spawnBreakParticles('#dc2626', 32);
                spawnBreakParticles('#c084fc', 26);
                const bName = m.bossName || '☠️ NIGHTMARE REAPER';
            } else if (m.type === 'kraken') {
                H_API.safeCoins(250, 'Ocean Kraken Defeated!', 'cubecraft', true);
                addItem('b_125', 6);
                addItem('b_126', 4);
                addItem('diamond', 2);
                awardXP(120);
                playCraftSfx('levelup');
                spawnBreakParticles('#be123c', 28);
                spawnBreakParticles('#38bdf8', 24);
            } else if (m.type === 'villager') {
                addItem('emerald', 1);
                awardXP(2);
            } else if (m.type === 'sheep') {
                H_API.safeCoins(2, 'Sheep Harvested!', 'cubecraft', true);
                addItem('wool', 2);
                addItem('raw_mutton', 2);
                awardXP(3);
            } else if (m.type === 'pig') {
                H_API.safeCoins(2, 'Pig Harvested!', 'cubecraft', true);
                addItem('raw_porkchop', 2);
                awardXP(3);
            } else if (m.type === 'chicken') {
                H_API.safeCoins(2, 'Chicken Harvested!', 'cubecraft', true);
                addItem('raw_chicken', 2);
                awardXP(3);
            } else {
                H_API.safeCoins(2, `${meta.name} Harvested!`, 'cubecraft', true);
                addItem('raw_meat', 2);
                awardXP(3);
            }
            if (!isHostileMob(m) && m.type !== 'dragon' && m.type !== 'villager' && m.type !== 'ghost' && dimension === 'overworld') {
                const liveAnimals = mobs.filter(x => !isHostileMob(x)).length;
                if (liveAnimals < 7) {
                    const spot = world.findSafeMobSpot(player.x, player.z, 12, 20, Math.random() * Math.PI * 2);
                    const face = m.type === 'wolf' ? 'normal' : FACE_STYLES[Math.floor(Math.random() * FACE_STYLES.length)];
                    mobs.push({ type: m.type, face, tamed: false, x: spot.x, y: spot.y, z: spot.z, yaw: Math.random() * Math.PI * 2, hp: m.type === 'wolf' ? 6 : 3, timer: 2.5, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0 });
                }
            }
            syncHUD();
        }
        function findMobOnRay(ray, maxDist = 6.2) {
            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const ex = player.x, ey = player.y + (sneaking ? 1.32 : 1.52), ez = player.z;
            let bestMob = null, bestIdx = -1, bestT = maxDist;
            for (let i = mobs.length - 1; i >= 0; i--) {
                const m = mobs[i];
                const meta = ANIMAL_META[m.type] || ANIMAL_META.pig;
                const effMax = m.type === 'godzilla' ? Math.max(maxDist, 32) : (m.type === 'horror_boss' ? Math.max(maxDist, 14) : (m.type === 'kraken' ? Math.max(maxDist, 10) : maxDist));
                const mx = m.x - ex, my = (m.y + meta.cy + (m.hopY || 0)) - ey, mz = m.z - ez;
                const t = mx * ray.x + my * ray.y + mz * ray.z;
                if (t <= 0.1 || t >= effMax || t >= bestT && m.type !== 'godzilla') continue;
                if (bestMob && t >= bestT) continue;
                const px = mx - ray.x * t, py = my - ray.y * t, pz = mz - ray.z * t;
                const perpDist = Math.hypot(px, py, pz);
                if (perpDist <= meta.rad * getMobScale(m)) {
                    bestT = t; bestMob = m; bestIdx = i;
                }
            }
            return bestMob ? { mob: bestMob, idx: bestIdx, dist: bestT } : null;
        }

        function provokeWolf(w) {
            if (!w || w.type !== 'wolf' || w.tamed) return;
            w.angry = true;
            w.fleeTimer = 0;
            w.biteCd = Math.min(w.biteCd || 0.25, 0.25);
            for (const o of mobs) {
                if (o !== w && o.type === 'wolf' && !o.tamed && Math.hypot(o.x - w.x, o.z - w.z) < 16) {
                    o.angry = true;
                    o.fleeTimer = 0;
                }
            }
        }

        function isHoldingGodOre() {
            const k = getHeldItemKey();
            return Boolean(k && (k === 'god_ore' || k === 'b_163' || (ITEMS[k] && ITEMS[k].breedMech)));
        }
        function isHoldingWheat() {
            const k = getHeldItemKey();
            return Boolean(k && (k === 'wheat' || k === 'b_164' || (ITEMS[k] && ITEMS[k].breedAnimal)));
        }

        // 🐮🌾 MINECRAFT-STYLE WHEAT BREEDING: feed Wheat (tap = feed, NEVER a hit!), two in-love adults make a baby!
        const BREEDABLE_ANIMALS = new Set(['cow', 'sheep', 'pig', 'chicken']);
        function getMobScale(m) {
            if (!m) return 1;
            let sc = 1;
            if (m.isBaby) {
                const g = m.bornAt ? Math.max(0, Math.min(1, (Date.now() - m.bornAt) / (BABY_GROW_SECONDS * 1000))) : (m.growth || 0);
                sc = 0.5 + 0.5 * g;
            }
            return sc * (m.horrorScale || 1); // ☠️ horror animals render 2-2.6x bigger! // 🍼 babies start at half size and grow over 10 REAL minutes!
        }
        function getMobGrowth(m) {
            if (!m || !m.isBaby) return 1;
            return m.bornAt ? Math.max(0, Math.min(1, (Date.now() - m.bornAt) / (BABY_GROW_SECONDS * 1000))) : (m.growth || 0);
        }
        function breedAnimals(a, b) {
            const bx = (a.x + b.x) * 0.5, bz = (a.z + b.z) * 0.5;
            world.ensureAround(bx, bz, gl, 4);
            const by = world.mobStepY(bx, bz, a.y);
            const babyY = (by !== null && by !== undefined) ? by : a.y;
            const meta = ANIMAL_META[a.type] || ANIMAL_META.cow;
            mobs.push({
                type: a.type, face: 'normal', tamed: false,
                x: bx, y: babyY, z: bz,
                yaw: Math.random() * Math.PI * 2,
                hp: 3, maxHp: 3, timer: 2.0, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0,
                isBaby: true, bornAt: Date.now(), growth: 0, inLove: 0
            });
            a.inLove = 0; b.inLove = 0;
            animalBreedCount++;
            babyAnimalBornCount++;
            // 📅 One REAL day before any new animal baby can be bred again!
            animalBreedReadyAt = Date.now() + BREED_COOLDOWN_MS;
            a.breedCooldownUntil = animalBreedReadyAt;
            b.breedCooldownUntil = animalBreedReadyAt;
            playCraftSfx('levelup');
            playCraftSfx('tame');
            spawnBreakParticles('#f472b6', 20);
            spawnBreakParticles('#fb7185', 16);
            spawnBreakParticles('#fde047', 12);
            addPopup(`❤️👶 BABY ${meta.name.toUpperCase()} BORN! GROWS UP IN 10 REAL MINUTES!`, '#f472b6');
            announceStatus(`❤️👶 Two ${meta.name}s bred with Wheat made a baby ${meta.name}! It grows up over 10 real minutes. Next animal baby can be bred in ${formatBreedWait(BREED_COOLDOWN_MS)} (1 real day)!`);
            syncHUD();
            return true;
        }
        function tryFeedWheatToMob(m) {
            if (!m || !BREEDABLE_ANIMALS.has(m.type)) return false;
            const meta = ANIMAL_META[m.type] || ANIMAL_META.cow;
            if (m.isBaby) {
                addPopup(`👶🍼 BABY ${meta.name.toUpperCase()} IS TOO LITTLE TO BREED YET! (${Math.round(getMobGrowth(m) * 100)}% GROWN)`, '#facc15');
                announceStatus(`👶 Too little! Baby ${meta.name} must grow up first (10 real minutes) before it can breed.`);
                return true; // handled — tapping a baby never hits it!
            }
            if (Date.now() < animalBreedReadyAt || (m.breedCooldownUntil && Date.now() < m.breedCooldownUntil)) {
                const waitMs = Math.max(animalBreedReadyAt, m.breedCooldownUntil || 0) - Date.now();
                addPopup(`💤 ${meta.icon} NOT READY TO BREED! NEXT BABY IN ${formatBreedWait(waitMs)} (1 REAL DAY!)`, '#facc15');
                announceStatus(`💤 ${meta.name} was bred recently — the next baby can be bred in ${formatBreedWait(waitMs)} (one real day after the last baby!). Your Wheat was NOT used.`);
                playCraftSfx('tame');
                return true; // handled, no consumption, no damage!
            }
            const hasWheat = (inv.wheat || 0) >= 1 || (inv.b_164 || 0) >= 1 || mode === 'creative' || opMode;
            if (!hasWheat) {
                addPopup('🌾 Find Wheat first! Mine Wheat Crops or a Hay Bale, or craft Wheat from Hay (E)!', '#eab308');
                return true;
            }
            if (mode !== 'creative' && !opMode) {
                if ((inv.wheat || 0) >= 1) { if (!consumeItem('wheat', 1)) return true; }
                else if ((inv.b_164 || 0) >= 1) { if (!consumeItem('b_164', 1)) return true; }
                else return true;
            }
            // ❤️ LOVE MODE — zero damage, zero fleeing, just happy hearts (like feeding a Minecraft cow)!
            m.inLove = 25;
            m.fleeTimer = 0;
            handSwing = 1.0;
            playCraftSfx('tame');
            spawnBreakParticles('#f472b6', 14);
            spawnBreakParticles('#fb7185', 10);
            addPopup(`🌾❤️ FED WHEAT TO ${meta.icon} ${meta.name.toUpperCase()}! FIND A SECOND ${meta.name.toUpperCase()} IN LOVE!`, '#f472b6');
            announceStatus(`🌾❤️ You fed Wheat to a ${meta.name}! It is in love — feed a second adult ${meta.name} while holding Wheat and they will make a baby (no hitting needed!)!`);
            // If another adult of the same kind is already in love nearby, they breed right now!
            let partner = null, partnerD = 20;
            for (const o of mobs) {
                if (o === m || o.type !== m.type || o.isBaby || (o.inLove || 0) <= 0) continue;
                if (o.breedCooldownUntil && Date.now() < o.breedCooldownUntil) continue;
                const d = Math.hypot(o.x - m.x, o.z - m.z);
                if (d < partnerD) { partnerD = d; partner = o; }
            }
            if (partner) breedAnimals(m, partner);
            syncHUD();
            return true;
        }

        function attackMobByRay(ray) {
            if (isHoldingGodOre()) return false; // 🌈 God Ore CANNOT hit anything — ONLY used to breed Titan Mechs!
            if (krakenWrappedBy) struggleKrakenWrap(1);
            const hit = findMobOnRay(ray, 6.2);
            if (!hit) return false;
            const m = hit.mob;
            if (m.type === 'godzilla') m.provoked = true;
            if (m.type === 'kraken' && krakenWrappedBy === m) struggleKrakenWrap(1);
            const meta = ANIMAL_META[m.type] || ANIMAL_META.pig;
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            // 🌾🐮 MINECRAFT COW BREEDING: holding Wheat (or Wheat Crop) and tapping a farm animal FEEDS it — NEVER hits!
            if (isHoldingWheat() && BREEDABLE_ANIMALS.has(m.type)) {
                return tryFeedWheatToMob(m);
            }
            // 🌈🍎 Holding a Rainbow Apple and tapping a farm animal CURES its horror infection — NEVER hits!
            if (heldK === 'rainbow_apple' && BREEDABLE_ANIMALS.has(m.type)) {
                return tryCureWithRainbowApple(m);
            }
            // 🧑‍🌾 Villagers are friends: tap = talk/trade, never a hit! Emerald trades for Bread + Wheat!
            if (m.type === 'villager') {
                m.hopVy = 3.4;
                if (heldK === 'emerald' && (mode === 'creative' || opMode || consumeItem('emerald', 1))) {
                    addItem('bread', 2);
                    addItem('wheat', 2);
                    awardXP(8);
                    playCraftSfx('craft');
                    spawnBreakParticles('#10b981', 14);
                    spawnBreakParticles('#fde047', 10);
                    addPopup('🧑‍🌾💚 VILLAGER TRADE! +2 🍞 Bread +2 🌾 Wheat!', '#4ade80');
                    announceStatus('🧑‍🌾 You traded 1 Emerald with the Villager for +2 Bread and +2 Wheat!');
                    syncHUD();
                    return true;
                }
                playCraftSfx('tame');
                spawnBreakParticles('#f472b6', 8);
                addPopup('🧑‍🌾 HMMMM... HELLO! (Trade: hold 💚 Emerald & tap me!)', '#facc15');
                announceStatus('🧑‍🌾 Villager says hello! Hold an Emerald and tap a Villager to trade it for Bread + Wheat.');
                return true;
            }
            // Friendly Minecraft Wolf Taming! Tap a calm wild Wolf with Meat to tame it as your bodyguard!
            if (m.type === 'wolf' && !m.tamed && !m.angry && heldIt && heldIt.tameWolf) {
                if (mode === 'creative' || consumeItem(heldK, 1)) {
                    m.tamed = true;
                    m.angry = false;
                    m.hp = 10;
                    m.hopVy = 4.2;
                    playCraftSfx('tame');
                    awardXP(6);
                    spawnBreakParticles('#ef4444', 14);
                    addPopup('🐺❤️ WOLF TAMED! IT PROTECTS YOU!', '#4ade80');
                    announceStatus('🐺 You tamed a friendly Wolf! It follows you & attacks Night Monsters!');
                    syncHUD();
                    return true;
                }
            }
            if (m.type === 'wolf' && m.tamed) {
                m.hopVy = 3.6;
                playCraftSfx('tame');
                addPopup('🐺❤️ Good Wolf! (Bodyguard Active)', '#f472b6');
                return true;
            }
            // Piglin Gold Bartering! Holding Gold Ingot and tapping a Nether Piglin trades for Ender Pearls / Obsidian / Blaze Rods!
            if (m.type === 'piglin' && heldK === 'gold') {
                if (mode === 'creative' || consumeItem('gold', 1)) {
                    const lootTable = [['ender_pearl', 2, '🟣 Ender Pearls'], ['b_16', 2, '🟣 Obsidian'], ['blaze_rod', 2, '🔥 Blaze Rods']];
                    const pick = lootTable[Math.floor(Math.random() * lootTable.length)];
                    addItem(pick[0], pick[1]);
                    m.hopVy = 3.8;
                    awardXP(8);
                    playCraftSfx('craft');
                    spawnBreakParticles('#facc15', 14);
                    addPopup(`🐷🪙 PIGLIN BARTER! +${pick[1]} ${pick[2]}!`, '#facc15');
                    announceStatus(`🐷 You bartered 1 Gold Ingot with a Nether Piglin for +${pick[1]} ${pick[2]}!`);
                    syncHUD();
                    return true;
                }
            }
            if (m.type === 'enderman') m.provoked = true;
            const tool = getHeldToolInfo();
            // Authentic Minecraft Critical Hit when falling from a jump (plus 10^18x OP Mode power!)
            const isCrit = !player.grounded && !flyMode && player.vy < -0.5;
            const baseDealt = isCrit ? Math.ceil(tool.dmg * 1.5) : tool.dmg;
            const dealt = opPow(baseDealt);
            handSwing = 1.0;
            m.hp -= dealt;
            m.hurt = 0.42;
            m.hopVy = 4.6;
            m.hopY = Math.max(m.hopY || 0, 0.08);
            m.fleeTimer = 2.8;
            if (m.type === 'wolf' && !m.tamed) provokeWolf(m);
            if (m.type === 'creeper') m.fuse = Math.max(0, (m.fuse || 0) - 0.5); // Knockback resets Creeper fuse!
            // Safe knockback push away from player without shoving into trees/walls!
            const kx = m.x - player.x, kz = m.z - player.z;
            const kd = Math.hypot(kx, kz) || 1;
            const awayX = kx / kd, awayZ = kz / kd;
            m.yaw = m.angry ? Math.atan2(-awayX, -awayZ) : Math.atan2(awayX, awayZ);
            for (const stepDist of [0.95, 0.50]) {
                const nx = m.x + awayX * stepDist, nz = m.z + awayZ * stepDist;
                const ny = world.mobStepY(nx, nz, m.y);
                if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; break; }
            }
            playCraftSfx(isHostileMob(m) || m.angry ? 'mine' : 'animal_hit');
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic(isCrit ? 'medium' : 'light');
            spawnBreakParticles(isCrit ? '#fde047' : '#fb7185', isCrit ? 12 : 8);
            spawnBreakParticles(meta.col, 6);
            if (m.hp <= 0) {
                handleMobDeath(m, hit.idx);
            } else if (m.type === 'wolf' && m.angry) {
                addPopup(`🐺💢 ANGRY WOLF ATTACKS! -${dealt} HP (${m.hp} ❤️)`, '#ef4444');
                announceStatus(`🐺💢 You hit a Wolf! Angry wolves are attacking you! (${m.hp} HP left)`);
            } else {
                addPopup(`${isCrit ? '💥 CRIT! ' : ''}${meta.icon} ${meta.cry} -${dealt} HP (${m.hp} ❤️)`, isCrit ? '#fde047' : '#fb923c');
                announceStatus(`${isCrit ? '💥 CRITICAL HIT! ' : ''}${meta.icon} Hit ${meta.name}! (${m.hp} HP left)`);
            }
            return true;
        }

        function attackMobIfTargeted() {
            return attackMobByRay(lookDir());
        }

        function finishBreakingBlock(hit) {
            const { x, y, z, id } = hit;
            const def = BLOCKS[id];
            if (!def) return;
            if ((y === 0 || def.indestructible) && mode !== 'creative') {
                addPopup('⬛ Bedrock is unbreakable!', '#94a3b8');
                announceStatus('⬛ You hit Bedrock at the bottom of the world — it cannot be broken!');
                miningProgress = 0;
                return;
            }
            // Creative mode may mine Bedrock at ANY depth, including y=0.
            const tool = getHeldToolInfo();
            const canHarvest = mode === 'creative' || tool.tier >= def.minTier;

            world.set(x, y, z, 0);
            recordOnlineBlockEdit(x, y, z, 0);
            // 🚪 Breaking the haunted-event door ends the knock event (the Watcher is loose now!)
            if ((id === 166 || id === 167) && doorKnockPos && x === doorKnockPos.x && z === doorKnockPos.z && Math.abs(y - doorKnockPos.y) <= 1) {
                resetDoorKnock(60);
            }
            // 🛏️ Breaking either half of a bed removes BOTH blocks (head 27 + foot 165)!
            if (id === 27 || id === 165) {
                const partnerId = id === 27 ? 165 : 27;
                for (const [pdx, pdz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    if (world.get(x + pdx, y, z + pdz) === partnerId) {
                        world.set(x + pdx, y, z + pdz, 0);
                        recordOnlineBlockEdit(x + pdx, y, z + pdz, 0);
                    }
                }
            }
            blocksMined += opMode ? 10 : 1;
            if (opMode) {
                // OP Mode 10^18x Vein-Breaker + Bonus Treasures!
                for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
                    if (dx === 0 && dy === 0 && dz === 0) continue;
                    const nx = x + dx, ny = y + dy, nz = z + dz;
                    if (ny <= 0 || ny >= CH - 1) continue;
                    const nid = world.get(nx, ny, nz);
                    if (nid !== 0 && nid !== 8 && nid !== 21 && nid !== 153 && nid !== 154 && nid !== 155 && nid !== 156 && nid !== 163) {
                        world.set(nx, ny, nz, 0);
                        recordOnlineBlockEdit(nx, ny, nz, 0);
                        blocksMined++;
                    }
                }
                addItem('diamond', 2);
                addItem('netherite', 1);
                addItem('emerald', 2);
                diamondsFound++;
            }
            spawnBreakParticles(def.color, 14);
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');

            // 🌈 SUPER-RARE RAINBOW GOD ORE (163): strictly ONLY 10 in one world — drops God Ore in BOTH Survival & Creative God Mode!
            if (id === 163) {
                if (typeof world.markGodOreMined === 'function') world.markGodOreMined(x, y, z);
                godOreFoundCount++;
                addItem('god_ore', 1);
                if (mode === 'creative') {
                    if (!creativeHotbar.includes('god_ore')) creativeHotbar[selectedSlot] = 'god_ore';
                    else selectedSlot = creativeHotbar.indexOf('god_ore');
                } else {
                    const gSlot = survivalHotbar.indexOf('god_ore');
                    if (gSlot >= 0) selectedSlot = gSlot;
                }
                awardXP(40);
                playCraftSfx('levelup');
                playCraftSfx('diamond');
                H_API.safeCoins(25, 'Rainbow God Ore Harvested!', 'cubecraft', true);
                spawnBreakParticles('#ec4899', 24);
                spawnBreakParticles('#22d3ee', 18);
                spawnBreakParticles('#fde047', 16);
                const rem = typeof world.getRemainingGodOre === 'function' ? world.getRemainingGodOre().length : 0;
                addPopup(`🌈✨ FOUND RAINBOW GOD ORE! (${godOreFoundCount}/${MAX_GOD_ORE_PER_WORLD} • ${rem} left in world!)`, '#f472b6');
                announceStatus(`🌈✨ MINED SUPER-RARE RAINBOW GOD ORE! (${rem} left in this world!) Hold 🌈 God Ore and click both Titan Mechs to BREED a growing Baby Mech!`);
                miningProgress = 0; miningTargetKey = ''; miningTargetBlock = null; miningDecayGrace = 0;
                syncHUD();
                return;
            }

            // 🌈📦 Digging up THE buried chest (breaking it) also claims the ONLY Rainbow Sword!
            if (id === 29 && isRainbowChestAt(x, y, z)) {
                openRainbowChest();
                if (mode === 'survival') addItem('b_29', 1);
                miningProgress = 0; miningTargetKey = ''; miningTargetBlock = null; miningDecayGrace = 0;
                syncHUD();
                return;
            }

            if (!canHarvest) {
                playCraftSfx('mine');
                const req = TIER_NAMES[def.minTier] || 'a better Pickaxe';
                addPopup(`⚠️ Need ${req} to harvest ${def.name}!`, '#fb7185');
                announceStatus(`⚠️ ${def.name} broke without dropping! Craft a ${req} (press E) to harvest it!`);
            } else {
                if (mode === 'survival') {
                    if (def.item) {
                        addItem(def.item, 1);
                        const dropIt = ITEMS[def.item];
                        if (def.xp) awardXP(def.xp);
                        if (def.coinBonus) {
                            if (id === 12) diamondsFound++;
                            playCraftSfx('diamond');
                            H_API.safeCoins(def.coinBonus, `${def.name} Harvested!`, 'cubecraft', true);
                            addPopup(`${dropIt.icon} +1 ${dropIt.name} • +${def.coinBonus} 💰${def.xp ? ' +' + def.xp + ' XP' : ''}!`, '#22d3ee');
                        } else {
                            playCraftSfx('mine');
                            addPopup(`+1 ${dropIt.icon} ${dropIt.name}${def.xp ? ' +' + def.xp + ' XP' : ''}`, '#f8fafc');
                        }
                    } else {
                        playCraftSfx('mine');
                    }
                    if (def.appleDrop && Math.random() < def.appleDrop) {
                        addItem('apple', 1);
                        addPopup('🍎 Bonus Apple!', '#fb7185');
                    }
                    if (id === 132) { // 🌾 Hay Bale unravels into Wheat for breeding cows & sheep!
                        addItem('wheat', 3);
                        addPopup('🌾 +3 Wheat from Hay Bale!', '#eab308');
                    } else if (id === 164) { // 🌾 Wild Wheat Crops drop usable Wheat for breeding!
                        addItem('wheat', 2);
                        addPopup('🌾 +2 Wheat harvested!', '#eab308');
                    }
                } else {
                    playCraftSfx('mine');
                    addPopup(`⛏️ Broke ${def.icon} ${def.name}`, '#e2e8f0');
                }
            }
            miningProgress = 0;
            miningTargetKey = '';
            miningTargetBlock = null;
            miningDecayGrace = 0;
            syncHUD();
        }

        // Eat held food instead of mining (you CANNOT mine blocks with food — pressing eats it!)
        function isHoldingFood() {
            const k = getHeldItemKey();
            return Boolean(k && ITEMS[k] && ITEMS[k].food);
        }
        function eatHeldFood() {
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            if (!heldIt || !heldIt.food) return false;
            miningProgress = 0;
            miningTargetBlock = null;
            miningTargetKey = '';
            mineBtnHeld = false;
            handSwing = 1.0;
            const needFood = hearts < MAX_HEARTS || hunger < MAX_HUNGER;
            if (mode === 'survival' || mode === 'creative') {
                if (consumeItem(heldK, 1)) {
                    hearts = Math.min(MAX_HEARTS, Math.round((hearts + heldIt.food) * 2) / 2);
                    hunger = Math.min(MAX_HUNGER, hunger + (heldIt.hunger || 3));
                    playCraftSfx('craft');
                    spawnBreakParticles(heldIt.color || '#fb923c', 10);
                    
                    // 🕷️ Spider Potion: transform Horror Spiders into normal rideable Spiders (works in ALL modes: Survival, Creative, God & Haunted!)
                    if (heldK === 'spider_potion') {
                        let transformed = 0;
                        for (const spider of mobs) {
                            if (spider.type !== 'horror_spider') continue;
                            if (Math.hypot(spider.x - player.x, spider.z - player.z) > 260) continue;
                            if (spiderWebbedBy === spider) clearSpiderWeb(true);
                            spider.type = 'spider';
                            spider.face = 'normal';
                            spider.hauntedMob = false;
                            spider.tamed = true;
                            spider.doorFrozen = false;
                            spider.webbed = null;
                            spider.webT = 0;
                            spider.height = 1.0;
                            spider.hp = 8;
                            spider.maxHp = 8;
                            spider.vx = 0;
                            spider.vz = 0;
                            spider.mountedBy = null;
                            spider.y = world.groundHeight(spider.x, spider.z);
                            transformed++;
                        }
                        const spiderMsg = transformed > 0
                            ? `🕷️ Spider Potion! Transformed ${transformed} Horror Spider${transformed > 1 ? 's' : ''} into normal rideable Spider${transformed > 1 ? 's' : ''}!`
                            : `🟣 Drank Spider Potion! (Use near a Horror Spider to turn it into a rideable normal Spider!)`;
                        addPopup(spiderMsg, '#8b5cf6');
                        announceStatus(spiderMsg);
                    } else {
                        addPopup(`${heldIt.icon} ATE ${heldIt.name.toUpperCase()}! ❤️ ${hearts}/${MAX_HEARTS} 🍗 ${Math.round(hunger)}/${MAX_HUNGER}`, '#4ade80');
                        announceStatus(`${heldIt.icon} Ate ${heldIt.name}! Hearts: ${hearts}/${MAX_HEARTS}, Hunger: ${Math.round(hunger)}/${MAX_HUNGER}.`);
                    }
                    syncHUD();
                    return true;
                }
                return false;
            }
            // Should not reach here, but just in case:
            playCraftSfx('craft');
            spawnBreakParticles(heldIt.color || '#fb923c', 8);
            addPopup(`${heldIt.icon} NOM NOM! ATE ${heldIt.name.toUpperCase()}!${needFood ? '' : ' 😋'}`, '#4ade80');
            announceStatus(`${heldIt.icon} Ate ${heldIt.name}! (Food is for eating — switch to a pickaxe or hand to mine!)`);
            syncHUD();
            return true;
        }

        // Progressive timed mining — NEVER instant in Survival OR Creative, NEVER mines with food or God Ore!
        function stepProgressiveMining(dt) {
            if (isHoldingFood() || isHoldingGodOre()) {
                clearMiningCracks();
                return;
            }
            if (!targetHit) {
                clearMiningCracks();
                return;
            }
            const hit = targetHit.hit;
            const def = BLOCKS[hit.id];
            if (!def) { clearMiningCracks(); return; }
            if ((hit.y === 0 || def.indestructible) && mode !== 'creative') {
                clearMiningCracks();
                if (Math.random() < dt * 2.5) addPopup('⬛ Bedrock is unbreakable!', '#94a3b8');
                return;
            }
            const key = `${hit.x},${hit.y},${hit.z}`;
            if (key !== miningTargetKey) { miningTargetKey = key; miningProgress = 0; }
            miningTargetBlock = { x: hit.x, y: hit.y, z: hit.z, id: hit.id };
            miningDecayGrace = 0; // Cracks vanish right away when you stop mining!

            const tool = getHeldToolInfo();
            let dur;
            if (opMode) {
                // OP Mode: instant 10^18x God Mining!
                dur = 0.01;
            } else if (mode === 'creative') {
                // Creative still respects easy vs hard block feel (0.30s..0.75s), NEVER instant!
                dur = Math.max(0.30, Math.min(0.75, def.breakTime * 0.14 + 0.26));
            } else {
                let mult = 1.0;
                if (def.toolType === tool.toolType && tool.tier >= def.minTier) mult = tool.speed;
                dur = Math.max(0.30, def.breakTime / mult);
            }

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
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            if (heldIt && heldIt.spawnMob) {
                useSpawnEgg(heldK, targetHit, lookDir());
                return;
            }
            if (heldK === 'god_ore') {
                if (godMode) {
                    const mh = raycastTitanMech(lookDir(), 120);
                    if (mh && mh.mech) { feedGodOreToMech(mh.mech); return; }
                    let nearM = null, nearD = 45;
                    for (const cm of getAllTitanMechs()) {
                        const d = Math.hypot(cm.x - player.x, cm.z - player.z);
                        if (d < nearD) { nearD = d; nearM = cm; }
                    }
                    if (nearM) { feedGodOreToMech(nearM); return; }
                }
                addPopup('🌈 God Ore can ONLY breed Titan Mechs — touch both Mechs!', '#f472b6');
                return; // NEVER hit or mine when holding Rainbow God Ore!
            }
            if (isHoldingFood()) {
                // Taming a calm untamed wolf with food still works if looking straight at it
                const mHit = findMobOnRay(lookDir(), 6.2);
                if (mHit && mHit.mob.type === 'wolf' && !mHit.mob.tamed && !mHit.mob.angry) { attackMobIfTargeted(); return; }
                eatHeldFood();
                return;
            }
            if (attackMobIfTargeted()) return;
            if (!targetHit) {
                addPopup('⛏️ Look at a nearby block to mine!', '#94a3b8');
                return;
            }
            handSwing = 1.0;
            playCraftSfx('hit');
            // Snappy chip progress — NEVER instant-breaks on 1 tap, always shows growing cracks!
            stepProgressiveMining(0.24);
        }

        // 🛏️ A bed is TWO blocks long: head (27, pillow) + foot (165) in the direction you face!
        function bedFootCell(x, y, z) {
            const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
            const dx = Math.abs(fx) > Math.abs(fz) ? Math.sign(fx) : 0;
            const dz = dx ? 0 : Math.sign(fz);
            return { x: x + dx, y, z: z + dz, dx, dz };
        }
        function placeBedPair(x, y, z) {
            world.set(x, y, z, 27);
            recordOnlineBlockEdit(x, y, z, 27);
            const f = bedFootCell(x, y, z);
            world.set(f.x, f.y, f.z, 165);
            recordOnlineBlockEdit(f.x, f.y, f.z, 165);
            return f;
        }

        // 🚪 OAK DOOR (166 closed <-> 167 open doorway): tap to open/close, solid when closed!
        function doorKeyOf(x, y, z) { return x + ',' + y + ',' + z; }

        function toggleDoorAt(x, y, z) {
            const id = world.get(x, y, z);
            if (id !== 166 && id !== 167) return false;
            const nowOpen = id === 166;
            world.set(x, y, z, nowOpen ? 167 : 166);
            recordOnlineBlockEdit(x, y, z, nowOpen ? 167 : 166);
            playCraftSfx(nowOpen ? 'dooropen' : 'doorclose');
            spawnBreakParticles('#b45309', 6);
            addPopup(nowOpen ? '🚪 Door opened!' : '🚪 Door closed!', '#fbbf24');
            onDoorToggled(x, y, z, nowOpen);
            syncHUD();
            return true;
        }

        function resetDoorKnock(cooldown) {
            if (doorWatcher) { doorWatcher.doorFrozen = false; doorWatcher.doorChasing = true; doorWatcher = null; }
            doorKnockStage = 0;
            doorKnockTimer = 0;
            doorKnockKey = null;
            doorKnockPos = null;
            doorKnockCooldown = typeof cooldown === 'number' ? cooldown : 60;
        }

        function isPlayerInsideHouse() {
            const px = Math.floor(player.x), py = Math.floor(player.y), pz = Math.floor(player.z);
            let hasRoof = false;
            for (let dy = 2; dy <= 8; dy++) {
                const id = world.get(px, py + dy, pz);
                if (id !== 0 && id !== 8 && id !== 25 && id !== 167 && id !== 30) { hasRoof = true; break; }
            }
            if (!hasRoof) return false;
            let wallDirs = 0;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                for (let step = 1; step <= 8; step++) {
                    const id1 = world.get(px + dx * step, py + 1, pz + dz * step);
                    const id0 = world.get(px + dx * step, py, pz + dz * step);
                    if ((id1 !== 0 && id1 !== 8 && id1 !== 25 && id1 !== 30) || (id0 !== 0 && id0 !== 8 && id0 !== 25 && id0 !== 30)) {
                        wallDirs++;
                        break;
                    }
                }
            }
            return wallDirs >= 2;
        }

        function findNearestClosedDoor(radius, requireInside = false) {
            if (requireInside && !isPlayerInsideHouse()) return null;
            const px = Math.floor(player.x), py = Math.floor(player.y), pz = Math.floor(player.z);
            let best = null, bestD = Infinity;
            for (let y = Math.max(1, py - 1); y <= py + 3; y++) {
                for (let x = px - radius; x <= px + radius; x++) {
                    for (let z = pz - radius; z <= pz + radius; z++) {
                        if (world.get(x, y, z) !== 166) continue;
                        if (requireInside && doorKnockDoneHouses.has(doorKeyOf(x, y, z))) continue;
                        const d = Math.hypot(x + 0.5 - player.x, z + 0.5 - player.z);
                        if (d < bestD) { bestD = d; best = { x, y, z }; }
                    }
                }
            }
            return bestD <= radius + 0.5 ? best : null;
        }

        function playDoorKnockSound() {
            playCraftSfx('knock'); // 🚪 real wooden knock-knock-knock sound (not just text!)
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('warning');
        }

        function startDoorKnock(requireInside = false) {
            const found = findNearestClosedDoor(8, requireInside);
            if (!found) return false;
            doorKnockPos = found;
            doorKnockKey = doorKeyOf(found.x, found.y, found.z);
            doorKnockStage = 1;
            doorKnockTimer = 25; // player has 25s to open it before the knocking fades
            playDoorKnockSound();
            cameraShake = Math.max(cameraShake, 0.3);
            addPopup('🚪 KNOCK KNOCK KNOCK!', '#fde047');
            announceStatus('🚪 KNOCK KNOCK KNOCK! Someone is at your door... Tap your 🚪 Oak Door to open it!');
            return true;
        }

        function spawnDoorWatcher(doorX, doorY, doorZ) {
            let dx = (doorX + 0.5) - player.x, dz = (doorZ + 0.5) - player.z;
            const dl = Math.hypot(dx, dz) || 1;
            dx /= dl; dz /= dl;
            const wx = doorX + 0.5 + dx * 2.3, wz = doorZ + 0.5 + dz * 2.3;
            let wy = world.mobStepY(wx, wz, doorY);
            if (wy === null || wy === undefined) wy = world.groundHeight(Math.floor(wx), Math.floor(wz)) + 1;
            const watcher = {
                type: 'door_watcher', face: 'scary', tamed: false,
                x: wx, y: wy, z: wz, yaw: Math.atan2(player.x - wx, player.z - wz),
                hp: 24, maxHp: 24, timer: 0, hurt: 0, shootCd: 0, biteCd: 0, tpCd: 0,
                doorFrozen: true, doorChasing: false, hoverBaseY: wy
            };
            mobs.push(watcher);
            doorWatcher = watcher;
            doorKnockStage = 4;
            doorKnockTimer = 2.0; // stares at you for exactly 2 seconds...
            playCraftSfx('scare');
            cameraShake = Math.max(cameraShake, 0.55);
            spawnBreakParticles('#dc2626', 18);
            addPopup('😱 Something is staring at you from the doorway...', '#f87171');
            announceStatus('😱 A very scary tall dude is standing RIGHT THERE, staring straight at you... do not move...');
            return watcher;
        }

        function onDoorToggled(x, y, z, nowOpen) {
            if (!hauntedMode || !nowOpen) return;
            const sameDoor = doorKnockPos && x === doorKnockPos.x && z === doorKnockPos.z && Math.abs(y - doorKnockPos.y) <= 1;
            if (!sameDoor) return;
            if (doorKnockStage === 1) {
                // Opened the first knock... nobody there. (toggleDoorAt already played the door sound)
                doorKnockStage = 2;
                doorKnockTimer = 6 + Math.random() * 4;
                addPopup('🚪 You open the door... nobody is there. 🌑', '#e2e8f0');
                announceStatus('🚪 You opened the door... but nobody is there. Just the cold, empty night.');
            } else if (doorKnockStage === 3) {
                // Opened the second knock... HE is there!
                spawnDoorWatcher(x, y, z);
            }
        }

        function updateDoorKnock(dt) {
            // Works in both Survival & Creative while Haunted Mode is active, and ONLY triggers automatically inside a house with a door!
            if (!hauntedMode || !active || paused) return;
            if (doorKnockCooldown > 0) doorKnockCooldown -= dt;
            if (doorKnockStage === 0) {
                if (doorKnockCooldown > 0) return;
                doorKnockTimer -= dt;
                if (doorKnockTimer > 0) return;
                doorKnockTimer = 1.2;
                if (Math.random() < 0.45) startDoorKnock(true);
                return;
            }
            doorKnockTimer -= dt;
            if (doorKnockStage === 1) {
                if (doorKnockTimer <= 0) {
                    resetDoorKnock(45);
                    announceStatus('🌑 The knocking slowly fades away into the night...');
                }
            } else if (doorKnockStage === 2) {
                if (doorKnockTimer <= 0) {
                    doorKnockStage = 3;
                    doorKnockTimer = 25;
                    playDoorKnockSound();
                    cameraShake = Math.max(cameraShake, 0.4);
                    addPopup('🚪 Knock knock knock... AGAIN!', '#f87171');
                    announceStatus('🚪 KNOCK KNOCK KNOCK... someone is at the door AGAIN! Open it?');
                }
            } else if (doorKnockStage === 3) {
                if (doorKnockTimer <= 0) {
                    resetDoorKnock(60);
                    announceStatus('🌑 The knocking fades... but you feel watched.');
                }
            } else if (doorKnockStage === 4) {
                if (doorWatcher) doorWatcher.yaw = Math.atan2(player.x - doorWatcher.x, player.z - doorWatcher.z);
                if (doorKnockTimer <= 0) {
                    if (doorWatcher) { doorWatcher.doorFrozen = false; doorWatcher.doorChasing = true; }
                    doorKnockStage = 5;
                    doorKnockTimer = 75;
                    playCraftSfx('scare');
                    cameraShake = Math.max(cameraShake, 0.85);
                    addPopup('💀 IT MOVES!! RUN!!!', '#ef4444');
                    announceStatus('💀 THE WATCHER IS CHASING YOU! Fight it or run — it will NOT stop!');
                }
            } else if (doorKnockStage === 5) {
                if (!doorWatcher || !mobs.includes(doorWatcher)) {
                    if (doorKnockKey) doorKnockDoneHouses.add(doorKnockKey);
                    resetDoorKnock(90);
                    return;
                }
                if (doorKnockTimer <= 0) {
                    const wi = mobs.indexOf(doorWatcher);
                    if (wi >= 0) mobs.splice(wi, 1);
                    if (doorKnockKey) doorKnockDoneHouses.add(doorKnockKey);
                    spawnBreakParticles('#475569', 22);
                    addPopup('🌫️ The Watcher melts into the shadows...', '#94a3b8');
                    resetDoorKnock(120);
                }
            }
        }

        // 🕷️ SPIDER RIDING: safely mount & dismount normal spiders on desktop and phone!
        function mountSpider(sp) {
            if (!sp || sp.type !== 'spider' || !mobs.includes(sp)) return false;
            if (ridingMech) toggleRideMech(false);
            player.ridingSpider = sp;
            sp.mountedBy = 'player';
            sp.tamed = true;
            sp.vx = 0;
            sp.vz = 0;
            if (typeof sp.hopY !== 'number') sp.hopY = 0;
            if (typeof sp.hopVy !== 'number') sp.hopVy = 0;
            playCraftSfx('mount');
            spawnBreakParticles('#8b5cf6', 10);
            addPopup('🕷️ RIDING SPIDER! WASD / D-Pad to steer, Space to jump, Shift / X to dismount!', '#c084fc');
            announceStatus('🕷️ You climbed onto the Spider! Use WASD / D-Pad to ride, Space to jump, and Shift or X to dismount!');
            syncHUD();
            return true;
        }
        function dismountSpider(silent = false) {
            const sp = player.ridingSpider;
            if (!sp) return false;
            player.ridingSpider = null;
            sp.mountedBy = null;
            sp.vx = 0;
            sp.vz = 0;
            // Place player safely next to the spider (or directly above ground if tight)
            const dx = Math.cos(player.yaw) * 1.15, dz = -Math.sin(player.yaw) * 1.15;
            if (!playerCollides(sp.x + dx, sp.y + 0.1, sp.z + dz)) {
                player.x = sp.x + dx;
                player.z = sp.z + dz;
            }
            player.y = sp.y + 0.05;
            player.vy = 0;
            fallPeakY = player.y;
            if (!silent) {
                playCraftSfx('dismount');
                addPopup('🕷️ Dismounted Spider!', '#cbd5e1');
                announceStatus('🕷️ You climbed off the Spider.');
            }
            syncHUD();
            return true;
        }

        function placeOrUseAction(hitOverride = null, showHints = true, screenPt = null) {
            if (!active || paused) return false;
            const hit = hitOverride || targetHit;
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            const aimRay = screenPt ? screenRayDir(screenPt.x, screenPt.y) : lookDir();

            // 0. Holding 🌈 God Ore feeds a Titan Mech to put it in Love Mode & breed a Baby Little Mech!
            if (heldK === 'god_ore' && godMode) {
                const mh = raycastTitanMech(aimRay, 92);
                if (mh && mh.mech) return feedGodOreToMech(mh.mech);
                let nearM = null, nearD = 42;
                for (const cm of getAllTitanMechs()) {
                    const d = Math.hypot(cm.x - player.x, cm.z - player.z);
                    if (d < nearD) { nearD = d; nearM = cm; }
                }
                if (nearM) return feedGodOreToMech(nearM);
                if (!hit) {
                    addPopup('🌈 Walk up to a Titan Mech (Follower or Wild) and click it with God Ore to breed!', '#f472b6');
                    return false;
                }
                // 🌈 No Mech nearby & aiming at the ground: fall through so you can PLACE God Ore blocks
                // (place 10 in a straight line on the ground to spawn a Mech!).
            }
            // 0. Holding a Bone (or Wolf-taming Meat) & right-clicking/using on a wild Wolf tames it into your loyal pet!
            if (heldIt && heldIt.tameWolf) {
                const wolfHit = findMobOnRay(aimRay, 6.2);
                if (wolfHit && wolfHit.mob.type === 'wolf' && !wolfHit.mob.tamed && !wolfHit.mob.angry) {
                    return attackMobByRay(aimRay);
                }
            }
            // 0a. Holding Gold Ingot near a Piglin barters for Nether loot!
            if (heldK === 'gold') {
                const pigHit = findMobOnRay(aimRay, 6.2);
                if (pigHit && pigHit.mob.type === 'piglin') {
                    return attackMobByRay(aimRay);
                }
            }
            // 0aaa. 🌾 Holding Wheat & using on a farm animal FEEDS it to breed babies — NEVER hits it (Minecraft cow style)!
            if (isHoldingWheat()) {
                const wHit = findMobOnRay(aimRay, 6.2);
                if (wHit && BREEDABLE_ANIMALS.has(wHit.mob.type)) return tryFeedWheatToMob(wHit.mob);
            }
            // 0aab. 🕷️ Tapping / Right-clicking a normal Spider climbs onto its back to ride it!
            if (!player.ridingSpider && (!heldIt || (!heldIt.spawnMob && !heldIt.food && !heldIt.toolType))) {
                const spHit = findMobOnRay(aimRay, 6.0);
                if (spHit && spHit.mob.type === 'spider') return mountSpider(spHit.mob);
            }
            // 0aa. Tapping / Right-clicking a Piston (157) or Sticky Piston (158) extends/retracts it!
            if (hit && (hit.hit.id === 157 || hit.hit.id === 158)) {
                return togglePistonAt(hit.hit.x, hit.hit.y, hit.hit.z);
            }
            // 0ab. Tapping / Right-clicking a Mob Spawner (161) cycles which mob it spawns!
            if (hit && hit.hit.id === 161) {
                return cycleSpawnerAt(hit.hit.x, hit.hit.y, hit.hit.z);
            }
            // 0b. Holding Flint & Steel: lights Obsidian Nether Portals AND ignites TNT blocks!
            if (heldK === 'flint_steel' && hit) {
                if (hit.hit.id === 22) {
                    return igniteTNT(hit.hit.x, hit.hit.y, hit.hit.z, 2.6, true);
                }
                if (hit.hit.id === 16) {
                    if (tryLightNetherPortal(hit.hit.x, hit.hit.y, hit.hit.z)) return true;
                    playCraftSfx('hit');
                    spawnBreakParticles('#f97316', 8);
                    addPopup('🔥 Build a closed Obsidian frame (4×5) to light a Nether Portal!', '#fb923c');
                    announceStatus('🔥 Build a closed Obsidian rectangular frame (at least 3×4 or 4×5) and use Flint & Steel on the inner Obsidian!');
                    return true;
                }
                playCraftSfx('hit');
                spawnBreakParticles('#f97316', 6);
                addPopup('🔥 Use Flint & Steel on an Obsidian Portal Frame or TNT!', '#fb923c');
                return true;
            }
            // 0c. Holding Eye of Ender on an empty End Portal Frame (154) inserts it (all 12 open the End Portal!)
            if (heldK === 'eye_ender' && hit && hit.hit.id === 154) {
                return tryPlaceEyeInEndFrame(hit.hit.x, hit.hit.y, hit.hit.z);
            }
            // 1. TNT REQUIRES Flint & Steel to ignite!
            if (hit && hit.hit.id === 22) {
                playCraftSfx('hit');
                addPopup('🔥 You need Flint & Steel to light TNT!', '#fb923c');
                announceStatus('🔥 Hold 🔥 Flint & Steel and tap/right-click TNT to light it!');
                return false;
            }
            // 1b. 🌈📦 Tapping THE buried Rainbow Sword chest claims the one Rainbow Sword!
            if (hit && hit.hit.id === 29 && isRainbowChestAt(hit.hit.x, hit.hit.y, hit.hit.z)) {
                return openRainbowChest();
            }
            // 2a. Tapping a 📦 Chest opens its 27 little storage squares (put stuff in / take stuff out)!
            if (hit && hit.hit.id === 29) {
                return openChestAt(hit.hit.x, hit.hit.y, hit.hit.z);
            }
            // 2b. Tapping / Right-clicking a Crafting Table opens Crafting/Backpack!
            if (hit && hit.hit.id === 17) {
                openCraftDialog();
                return true;
            }
            // 3a. Tapping an Oak Door (166 closed / 167 open) OPENS or CLOSES it!
            if (hit && (hit.hit.id === 166 || hit.hit.id === 167)) {
                return toggleDoorAt(hit.hit.x, hit.hit.y, hit.hit.z);
            }
            // 3. Tapping a Red Bed sets your Home Spawn, heals to full & sleeps straight to Sunrise at Night!
            if (hit && (hit.hit.id === 27 || hit.hit.id === 165)) {
                homePos = { x: hit.hit.x + 0.5, y: hit.hit.y + 1.001, z: hit.hit.z + 0.5 };
                hearts = MAX_HEARTS;
                hunger = MAX_HUNGER;
                const skyNow = getSkyState(dayPhase);
                if (skyNow.nightFactor >= 0.30) {
                    skyTargetPhase = 0.12;
                    playCraftSfx('levelup');
                    addPopup('🛏️ SLEPT UNTIL SUNRISE! HOME SET!', '#fde047');
                    announceStatus('🛏️ Sweet dreams! Slept until Sunrise, full ❤️/🍗 restored & Home Spawn set!');
                } else {
                    playCraftSfx('craft');
                    addPopup('🛏️ BED HOME SPAWN SET! FULL ❤️!', '#4ade80');
                    announceStatus('🛏️ Home Spawn set at your Bed & full Hearts restored! (Press H anytime to warp home!)');
                }
                syncHUD();
                return true;
            }
            // 4. Tapping a Furnace quick-smelts any Raw Meat -> Cooked Meat or opens Smelting/Crafting!
            if (hit && hit.hit.id === 28) {
                const rawPairs = [
                    ['raw_meat', 'steak', '🍖 COOKED STEAK'],
                    ['raw_porkchop', 'cooked_porkchop', '🍖 COOKED PORKCHOP'],
                    ['raw_mutton', 'cooked_mutton', '🍖 COOKED MUTTON'],
                    ['raw_chicken', 'cooked_chicken', '🍗 COOKED CHICKEN']
                ];
                if (mode === 'survival' && (inv.coal || 0) >= 1) {
                    const pair = rawPairs.find(([rk]) => (inv[rk] || 0) >= 1);
                    if (pair) {
                        consumeItem(pair[0], 1);
                        consumeItem('coal', 1);
                        addItem(pair[1], 1);
                        awardXP(4);
                        playCraftSfx('craft');
                        spawnBreakParticles('#fb923c', 12);
                        addPopup(`🔥 SMELTED +1 ${pair[2]}! +4 XP`, '#fb923c');
                        announceStatus(`🔥 Furnace cooked +1 ${ITEMS[pair[1]].name}!`);
                        syncHUD();
                        return true;
                    }
                }
                openCraftDialog();
                return true;
            }
            // 5. Tapping a Warp Portal teleports to an uncharted distant biome OR back Home!
            if (hit && hit.hit.id === 32) {
                const distFromOrigin = Math.hypot(player.x, player.z);
                if (distFromOrigin > 32) {
                    goHomeAction();
                } else {
                    const ang = Math.random() * Math.PI * 2;
                    const dist = 54 + Math.random() * 28;
                    const tx = Math.floor(Math.cos(ang) * dist) + 0.5;
                    const tz = Math.floor(Math.sin(ang) * dist) + 0.5;
                    world.ensureAround(tx, tz, gl, 25);
                    const ty = world.groundHeight(tx, tz) + 0.001;
                    player.x = tx; player.y = ty; player.z = tz;
                    player.vy = 0; fallPeakY = ty;
                    playCraftSfx('portal');
                    spawnBreakParticles('#e879f9', 22);
                    const bm = world.getBiomeAt(Math.floor(tx), Math.floor(tz));
                    addPopup(`🌀 WARPED TO ${bm.toUpperCase()} BIOME!`, '#e879f9');
                    announceStatus(`🌀 Warp Portal jumped to uncharted ${bm} biome (X:${Math.floor(tx)} Z:${Math.floor(tz)})! Press H to return Home!`);
                    syncHUD();
                }
                return true;
            }
            // 6. Holding a Hunter Bow shoots a 3D Arrow!
            if (heldIt && heldIt.toolType === 'bow') {
                return shootPlayerBow(aimRay);
            }
            // 6b. Holding Ender Pearl or Eye of Ender throws it!
            if (heldIt && heldIt.throwable) {
                return throwEnderItem(heldK, aimRay);
            }
            // 6c. Holding ANY Mob Spawn Egg or God Mode Ultra Titan Mech Spawn Egg spawns it!
            if (heldIt && heldIt.spawnMob) {
                return useSpawnEgg(heldK, hit, aimRay);
            }
            // 7. Equipping Wearable Armor directly from Hotbar into its Helmet/Chestplate/Leggings/Boots slot!
            if (heldIt && heldIt.armor) {
                equipArmorPiece(heldK, mode === 'survival');
                return true;
            }
            // 8. Eating Food always eats when pressed (in Survival OR Creative — NEVER falls through to mining or "is a tool"!)
            if (heldIt && heldIt.food) {
                return eatHeldFood();
            }
            // 9. Place Block right where you tapped / aimed!
            if (!hit || !heldIt || !heldIt.blockId) {
                if (showHints) {
                    if (!heldIt) addPopup('✋ Backpack empty — hold Mine on trees or grass first!', '#94a3b8');
                    else if (!heldIt.blockId) addPopup(`${heldIt.icon} ${heldIt.name} is a ${heldIt.toolType ? 'tool' : 'crafting item'} — pick a block to place!`, '#94a3b8');
                    else addPopup('🧱 Tap or aim at a nearby block to place!', '#94a3b8');
                }
                return false;
            }
            const { x, y, z } = hit.prev;
            if (y <= 0 || y >= CH - 1) return false;
            if (Math.abs((x + 0.5) - player.x) < 0.76 && Math.abs((z + 0.5) - player.z) < 0.76 &&
                (y + 1 > player.y + 0.04) && (y < player.y + 1.72)) {
                addPopup('🧱 Step back a bit to place here!', '#facc15');
                return false;
            }
            // 🛏️ Beds are two blocks long — refuse (without consuming) when the foot cell is blocked/unsupported!
            if (heldIt.blockId === 27) {
                const bf = bedFootCell(x, y, z);
                if (world.get(bf.x, bf.y, bf.z) !== 0 || world.get(bf.x, bf.y - 1, bf.z) === 0) {
                    addPopup('🛏️ A BED IS 2 BLOCKS LONG! CLEAR THE SPACE IN FRONT OF YOU!', '#facc15');
                    announceStatus('🛏️ Beds take two blocks (head + foot) — the cell in front of you must be free with solid ground under it!');
                    return false;
                }
            }
            if (!consumeItem(heldK, 1)) return false;
            handSwing = 1.0;
            if (heldIt.blockId === 27) placeBedPair(x, y, z);
            else world.set(x, y, z, heldIt.blockId);
            recordOnlineBlockEdit(x, y, z, heldIt.blockId);
            if (heldIt.blockId === 157 || heldIt.blockId === 158) {
                recordPlacedPiston(x, y, z, heldIt.blockId === 158);
            }
            if (heldIt.blockId === 161) {
                getSpawnerEntry(x, y, z);
            }
            if (heldIt.blockId === 162) {
                trySummonWither(x, y, z);
            }
            if (heldIt.blockId === 163) {
                checkGodOreLineAt(x, y, z); // 🌈🤖 Placing God Ore summons a Titan Mech!
            }
            blocksPlaced++;
            playCraftSfx('place');
            const def = BLOCKS[heldIt.blockId];
            if (screenPt) spawnBreakParticles(def ? def.color : '#86efac', 7, screenPt.x, screenPt.y);
            else spawnBreakParticles(def ? def.color : '#86efac', 6);
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
            syncHUD();
            return true;
        }

        // ---------------------------------------------------------------------
        // 9. ROCK-SOLID MINECRAFT PHYSICS (ZERO-JITTER JUMP + SNEAK + SPRINT)
        // ---------------------------------------------------------------------
        function isSolidAt(x, y, z) {
            const id = world.get(Math.floor(x), Math.floor(y), Math.floor(z));
            return id !== 0 && id !== 8 && id !== 25 && id !== 153 && id !== 156 && id !== 167; // 167 = open doorway (walk-through)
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
            if (krakenWrappedBy) struggleKrakenWrap(1);
            jumpBufferTimer = 0.16;
        }

        // 👑 KING OF THE HAUNTED CASTLE: stand on the very middle (throne-hall or crypt center)
        // and the monsters become your protectors — they will not touch you, and they strike your enemies!
        function updateKingStatus(dt) {
            if (!hauntedMode || dimension !== 'overworld' || !worlds.overworld || !Array.isArray(worlds.overworld.hauntedCastles)) { kingCastleId = -1; return; }
            let found = -1;
            for (const hc of worlds.overworld.hauntedCastles) {
                const dx = player.x - (hc.x + 0.5), dz = player.z - (hc.z + 0.5);
                if (dx * dx + dz * dz > 4) continue;
                const baseY = (hc.basementY !== undefined ? hc.basementY : hc.y - 14);
                if (Math.abs(player.y - (hc.y + 1)) <= 4 || Math.abs(player.y - (baseY + 1)) <= 4) { found = hc.id; break; }
            }
            if (found >= 0 && kingCastleId !== found) {
                kingCastleId = found;
                playCraftSfx('levelup');
                addPopup('👑 YOU ARE THE KING OF THE HAUNTED CASTLE! The monsters will protect you!', '#facc15');
                announceStatus('👑👑👑 KING! You stand on the very middle of the Haunted Castle — its monsters now guard YOU and strike your enemies! Step off the middle and the crown fades...');
                spawnBreakParticles('#facc15', 26);
                spawnBreakParticles('#a855f7', 18);
            } else if (found < 0 && kingCastleId >= 0) {
                kingCastleId = -1;
                addPopup('👑💨 The crown fades... you are no longer king.', '#cbd5e1');
                announceStatus('👑 The crown fades as you step off the castle middle. The monsters are wild again!');
            }
            if (kingCastleId < 0) return;
            kingGuardT -= dt;
            if (kingGuardT > 0) return;
            kingGuardT = 0.9;
            spawnBreakParticles('#facc15', 3);
            let best = null, bestD = 26;
            for (const om of mobs) {
                if (!isHostileMob(om)) continue;
                if (om.type === 'horror_boss' || om.type === 'ghost' || om.type === 'horror_spider') continue;
                const od = Math.hypot(om.x - player.x, om.z - player.z);
                if (od < bestD) { bestD = od; best = om; }
            }
            if (best) {
                best.hp -= 450;
                best.hurt = 0.42;
                spawnBreakParticles('#a855f7', 16);
                spawnBreakParticles('#facc15', 8);
                kingPopupT -= 0.9;
                if (kingPopupT <= 0) { kingPopupT = 4; addPopup('👑⚔️ Your monster guards strike!', '#c084fc'); }
            }
        }

        function updateMobs(dt) {
            const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
            // Authentic Minecraft natural health regen (Peaceful OR Survival when well-fed Hunger >= 8!)
            const canRegen = active && !paused && mode === 'survival' && hearts < MAX_HEARTS && (diff.regenSec > 0 || hunger >= 8);
            if (canRegen) {
                regenTimer += dt;
                const needSec = diff.regenSec > 0 ? diff.regenSec : 4.2;
                if (regenTimer >= needSec) {
                    regenTimer = 0;
                    hearts = Math.min(MAX_HEARTS, Math.round((hearts + 0.5) * 2) / 2);
                    if (diff.regenSec <= 0) hunger = Math.max(0, Number((hunger - 0.35).toFixed(2)));
                    syncHUD();
                }
            }
            // Enforce Night-Only Hostiles & Difficulty cap continuously!
            syncNightZombies(false);
            syncVillagers();
            if (krakenGrabImmunity > 0) krakenGrabImmunity = Math.max(0, krakenGrabImmunity - dt);
            krakenSyncT -= dt;
            if (krakenSyncT <= 0) {
                krakenSyncT = 1.6;
                syncOceanKrakens();
            }
            if (krakenWrappedBy && !mobs.includes(krakenWrappedBy)) clearKrakenWrap();
            // 🐔🧟 Rare night visitor: a Chicken Jockey may gallop in (only one at a time)!
            jockeySyncT -= dt;
            if (jockeySyncT <= 0) {
                jockeySyncT = 6.0;
                if (isNight && dimension === 'overworld' && active && !paused && !mobs.some(mm => mm.type === 'chicken_jockey') && Math.random() < 0.30) {
                    spawnChickenJockey();
                }
            }
            if (hauntedMode) {
                hauntedSyncT -= dt;
                if (hauntedSyncT <= 0) { hauntedSyncT = 1.2; syncHauntedGhosts(); }
                hauntedMsgT -= dt;
                if (hauntedMsgT <= 0) {
                    hauntedMsgT = 14 + Math.random() * 9;
                    const spooky = [
                        '👁️ DON\'T TURN AROUND... SOMETHING IS STANDING RIGHT BEHIND YOU!',
                        '🩸 Footsteps echo slowly up from the Haunted Castle basement...',
                        '☠️ A hollow voice rasps your name out of the dark...',
                        '👻 SCREEECH! Glowing red eyes blink in the fog!',
                        '⚡ Claws scrape across the cold Obsidian stone walls!'
                    ];
                    addPopup(spooky[Math.floor(Math.random() * spooky.length)], '#f87171');
                    spawnBreakParticles('#dc2626', 10);
                    cameraShake = Math.max(cameraShake, 0.12);
                }
                updateDoorKnock(dt); // 🚪 knock... knock... (Haunted Mode door event)
            }
            updateKingStatus(dt);

            for (let mi = mobs.length - 1; mi >= 0; mi--) {
                const m = mobs[mi];
                if (!m) continue;
                if (m.hurt > 0) m.hurt = Math.max(0, m.hurt - dt);
                if ((m.inLove || 0) > 0) m.inLove = Math.max(0, m.inLove - dt);
                // 🍼 Baby animals grow up over 10 REAL minutes (wall-clock)!
                if (m.isBaby) {
                    m.growth = getMobGrowth(m);
                    if (m.growth >= 1) {
                        m.isBaby = false;
                        m.growth = 1;
                        playCraftSfx('levelup');
                        spawnBreakParticles('#4ade80', 14);
                        addPopup(`🎉 ${(ANIMAL_META[m.type] || ANIMAL_META.cow).icon} BABY GREW UP AFTER 10 REAL MINUTES!`, '#4ade80');
                        announceStatus(`🎉 A baby ${(ANIMAL_META[m.type] || ANIMAL_META.cow).name} grew up into an adult after 10 real minutes!`);
                        syncHUD();
                    }
                }
                if (m.fleeTimer > 0) m.fleeTimer = Math.max(0, m.fleeTimer - dt);
                if (m.biteCd > 0) m.biteCd = Math.max(0, m.biteCd - dt);
                if (m.shootCd > 0) m.shootCd = Math.max(0, m.shootCd - dt);
                if ((m.hopY || 0) > 0 || (m.hopVy || 0) !== 0) {
                    m.hopY = (m.hopY || 0) + (m.hopVy || 0) * dt;
                    m.hopVy = (m.hopVy || 0) - 18.0 * dt;
                    if (m.hopY <= 0) { m.hopY = 0; m.hopVy = 0; }
                }
                m.timer -= dt;
                // 🎨 Creative Stealth: in Creative Mode NO hostile mob notices, chases or attacks you (door_watcher still plays its scare sequence without damaging you in Creative).
                // Hovering horrors just drift in place; ground hostiles wander slowly; giants idle.
                if (((mode === 'creative' && CREATIVE_STEALTH_TYPES.has(m.type) && m.type !== 'door_watcher') || (kingCastleId >= 0 && (m.type === 'horror_boss' || m.type === 'ghost' || m.type === 'horror_spider'))) && !(m.type === 'door_watcher' && m.doorFrozen) && m !== player.ridingSpider) {
                    if (m.type === 'kraken' && m.wrappedPrey === 'player') clearKrakenWrap();
                    if (m.type === 'horror_spider' && m.webbed === 'player') clearSpiderWeb();
                    if (m.type === 'ghost' || m.type === 'horror_boss' || m.type === 'wither' || m.type === 'blaze') {
                        const hb2 = (typeof m.hoverBaseY === 'number') ? m.hoverBaseY : m.y;
                        m.y = hb2 + Math.sin(elapsed * 2.6 + m.x) * 0.5;
                    } else if (m.type === 'kraken' || m.type === 'godzilla' || m.type === 'horror_spider') {
                        // Giant bosses idle where they are (their renderers still animate). No stalking in Creative.
                    } else {
                        if (m.timer <= 0) { m.timer = 2.5 + Math.random() * 3; m.wanderAng = Math.random() * Math.PI * 2; }
                        const wa2 = (typeof m.wanderAng === 'number') ? m.wanderAng : (m.yaw || 0);
                        m.yaw = wa2;
                        m.x += Math.sin(wa2) * 0.9 * dt;
                        m.z += Math.cos(wa2) * 0.9 * dt;
                        const gy2 = world.isChunkLoadedAt(Math.floor(m.x), Math.floor(m.z)) ? world.groundHeight(Math.floor(m.x), Math.floor(m.z)) : world.estimateGroundY(Math.floor(m.x), Math.floor(m.z));
                        if (Number.isFinite(gy2)) m.y += (Math.max(gy2, WATER_Y) - m.y) * Math.min(1, dt * 6);
                    }
                    continue;
                }
                if (m.type === 'dragon') {
                    // Iconic circling Ender Dragon boss gliding above The End island!
                    m.orbitAng = (m.orbitAng || 0) + dt * 0.55;
                    const rad = 14.5;
                    const tx = Math.cos(m.orbitAng) * rad;
                    const tz = Math.sin(m.orbitAng) * rad;
                    const ty = 50 + Math.sin(m.orbitAng * 2.2) * 3.5;
                    m.yaw = Math.atan2(tx - m.x, tz - m.z);
                    m.x = tx; m.y = ty; m.z = tz;
                    continue;
                }
                if (m.type === 'wither') {
                    // Hovering 3-Headed Wither Boss: floats menacingly & fires explosive dark Wither Skulls!
                    const baseY = (typeof m.hoverBaseY === 'number') ? m.hoverBaseY : m.y;
                    m.y = baseY + Math.sin(elapsed * 2.4 + m.x) * 0.9;
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 38) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 9.5) {
                            m.x += (dx / d) * 3.0 * dt;
                            m.z += (dz / d) * 3.0 * dt;
                        }
                        if (m.shootCd <= 0 && active && !paused && mode === 'survival' && !godMode && diff.dmg > 0 && d < 28) {
                            m.shootCd = 1.65;
                            const dy = (player.y + 1.0) - (m.y + 1.5);
                            const len = Math.hypot(dx, dy, dz) || 1;
                            arrows.push({
                                x: m.x, y: m.y + 1.5, z: m.z,
                                vx: (dx / len) * 18, vy: (dy / len) * 18, vz: (dz / len) * 18,
                                owner: 'wither', dmg: Math.max(2.0, diff.dmg * 2.5), life: 3.4
                            });
                            playCraftSfx('boom');
                        }
                    }
                    continue;
                }
                if (m.type === 'blaze') {
                    // Hovering Nether Blaze: floats smoothly above ground and launches fiery 3D Fireballs!
                    const baseY = (typeof m.hoverBaseY === 'number') ? m.hoverBaseY : m.y;
                    m.y = baseY + 1.85 + Math.sin(elapsed * 2.8 + m.x) * 0.55;
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 28) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 8.5) {
                            m.x += (dx / d) * 2.1 * dt;
                            m.z += (dz / d) * 2.1 * dt;
                        }
                        if (m.shootCd <= 0 && active && !paused && mode === 'survival' && !godMode && diff.dmg > 0 && d < 20) {
                            m.shootCd = Math.max(1.8, diff.cd * 1.9);
                            const dy = (player.y + 1.0) - (m.y + 1.0);
                            const len = Math.hypot(dx, dy, dz) || 1;
                            arrows.push({
                                x: m.x, y: m.y + 1.0, z: m.z,
                                vx: (dx / len) * 15, vy: (dy / len) * 15, vz: (dz / len) * 15,
                                owner: 'blaze', dmg: Math.max(1.0, diff.dmg * 1.5), life: 3.0
                            });
                            playCraftSfx('hiss');
                        }
                    }
                    continue;
                }
                if (m.type === 'ghost') {
                    // 👻 Terrifying Haunted Banshee/Wraith: floats, twitches & lunges with a brief camera shiver!
                    const gBaseY = (typeof m.hoverBaseY === 'number') ? m.hoverBaseY : m.y;
                    m.hoverBaseY = gBaseY + ((player.y + 0.6) - gBaseY) * Math.min(1, dt * 0.85);
                    m.y = m.hoverBaseY + Math.sin(elapsed * 3.1 + m.x) * 0.55 + 0.9;
                    const gdx = player.x - m.x, gdz = player.z - m.z, gd = Math.hypot(gdx, gdz);
                    if (gd > 0.3 && gd < 38) {
                        m.yaw = Math.atan2(gdx, gdz);
                        if (gd < 7.0 && active && !paused) {
                            m.shiverCd = (m.shiverCd || 0) - dt;
                            if (m.shiverCd <= 0) { m.shiverCd = 1.8; cameraShake = Math.max(cameraShake, 0.16); }
                        }
                        if (gd > 2.0) {
                            m.x += (gdx / gd) * 3.0 * dt;
                            m.z += (gdz / gd) * 3.0 * dt;
                        } else if (m.biteCd <= 0 && mode === 'survival' && !godMode && diff.dmg > 0) {
                            m.biteCd = 1.1;
                            cameraShake = Math.max(cameraShake, 0.5);
                            damagePlayer(Math.max(1.2, diff.dmg * 1.4), '☠️👻 BANSHEE SHRIEK!');
                        }
                    }
                    continue;
                }
                if (m.type === 'horror_spider') {
                    // 🕷️ Horror Spider Mother: lumbers around the whole map on 8 colossal legs, biting anything that gets close!
                    const spGy = world.isChunkLoadedAt(m.x, m.z) ? world.groundHeight(m.x, m.z) : world.estimateGroundY(m.x, m.z);
                    if (Number.isFinite(spGy)) m.y += (Math.max(spGy, WATER_Y) - m.y) * Math.min(1, dt * 3);
                    if (typeof m.wanderX !== 'number' || (m.wanderT || 0) <= 0 || Math.hypot(m.wanderX - m.x, m.wanderZ - m.z) < 16) {
                        const wa3 = Math.random() * Math.PI * 2, wr3 = 50 + Math.random() * 150;
                        m.wanderX = player.x + Math.cos(wa3) * wr3;
                        m.wanderZ = player.z + Math.sin(wa3) * wr3;
                        m.wanderT = 14 + Math.random() * 8;
                    }
                    m.wanderT = (m.wanderT || 0) - dt;
                    const sdx = m.wanderX - m.x, sdz = m.wanderZ - m.z, sd = Math.hypot(sdx, sdz);
                    m.moving = !m.webbed && sd > 4; // 🕸️ while reeling in prey she anchors still and faces it
                    if (!m.webbed && sd > 4) {
                        m.yaw = Math.atan2(sdx, sdz);
                        const stepD = Math.min(sd, 10.5 * dt);
                        m.x += (sdx / sd) * stepD;
                        m.z += (sdz / sd) * stepD;
                    }
                    const pdx2 = player.x - m.x, pdz2 = player.z - m.z, pd2 = Math.hypot(pdx2, pdz2);
                    if (pd2 < 110) m.yaw = Math.atan2(pdx2, pdz2); // face prey within web range of her mouth (mouth sits ~80 ahead of centre)
                    // 🕸️ WEB SHOT: snare prey with a strand from her mouth, reel it in, and EAT it at her fangs!
                    {
                        const mouth = spiderMouthPos(m);
                        const EAT_R = 12; // blocks from mouth centre that count as "in the mouth"
                        m.webCd = Math.max(0, (m.webCd || 0) - dt);
                        if (m.webbed && m.webbed !== 'player' && !mobs.includes(m.webbed)) m.webbed = null; // prey died/removed
                        if (m.webbed) {
                            const isPlayerPrey = m.webbed === 'player';
                            const prey = isPlayerPrey ? player : m.webbed;
                            const preyY = prey.y + (isPlayerPrey ? 0.9 : 0.8);
                            m.yaw = Math.atan2(prey.x - m.x, prey.z - m.z); // face the prey while reeling it in
                            const wdx = mouth.x - prey.x, wdy = mouth.y - preyY, wdz = mouth.z - prey.z;
                            const wDist = Math.hypot(wdx, wdy, wdz) || 1;
                            m.webT -= dt;
                            if (wDist < EAT_R) {
                                // 🍽️ IN THE MOUTH — EATEN!
                                m.webEatenCount = (m.webEatenCount || 0) + 1;
                                spawnBreakParticles('#ef4444', 26);
                                spawnBreakParticles('#ffffff', 16);
                                cameraShake = Math.max(cameraShake, 0.8);
                                playCraftSfx('boom');
                                if (isPlayerPrey) {
                                    if (spiderWebbedBy === m) spiderWebbedBy = null;
                                    m.webbed = null; m.webT = 0; m.webCd = 4;
                                    if (mode === 'survival' && !godMode && diff.dmg > 0) damagePlayer(Math.max(9, diff.dmg * 8), '🕷️ EATEN BY THE HORROR SPIDER MOTHER!');
                                    addPopup('🕷️🍽️ THE SPIDER MOTHER ATE YOU!!', '#ef4444');
                                } else {
                                    prey.hp = 0; prey.hurt = 1;
                                    addPopup(`🕷️🍽️ THE SPIDER MOTHER ATE THE ${String(prey.type || 'prey').toUpperCase()}!`, '#f97316');
                                    m.webbed = null; m.webT = 0; m.webCd = 4;
                                }
                            } else if (m.webT <= 0) {
                                // 💨 Web snapped after 6s of struggling — prey escapes (player pull slows while moving, below)
                                if (isPlayerPrey && spiderWebbedBy === m) spiderWebbedBy = null;
                                m.webbed = null; m.webCd = 4;
                                addPopup('💨🕸️ YOU BROKE FREE OF THE WEB!', '#4ade80');
                            } else if (!isPlayerPrey) {
                                // Reel mob prey through the air toward the mouth (player reeling happens in the player update)
                                const pull = Math.min(wDist, Math.max(10, wDist * 0.5) * dt);
                                prey.x += (wdx / wDist) * pull;
                                prey.y += (wdy / wDist) * pull;
                                prey.z += (wdz / wDist) * pull;
                            }
                        } else if (m.webCd <= 0) {
                            let target = null;
                            // Range is measured from the MOUTH (which sits ~80 blocks in front of her centre at full scale)
                            if (mode === 'survival' && Math.hypot(player.x - mouth.x, (player.y + 0.9) - mouth.y, player.z - mouth.z) < 85) target = 'player';
                            else {
                                let bestD = 70;
                                for (const om of mobs) {
                                    if (om === m || om.horrorAnimal || om.type === 'horror_spider' || om.type === 'horror_boss' || om.type === 'ghost' || om.hp <= 0) continue;
                                    const od = Math.hypot(om.x - mouth.x, om.z - mouth.z);
                                    if (od < bestD && Math.abs(om.y - mouth.y) < 40) { bestD = od; target = om; }
                                }
                            }
                            if (target) {
                                m.webbed = target; m.webT = 6; m.webCd = 5;
                                if (target === 'player') {
                                    spiderWebbedBy = m;
                                    cameraShake = Math.max(cameraShake, 0.55);
                                    playCraftSfx('hit');
                                    addPopup('🕸️😱 WEBBED!! THE SPIDER MOTHER IS REELING YOU IN — STRUGGLE (MOVE!) TO SLOW HER!', '#ef4444');
                                    announceStatus('🕸️ The Horror Spider Mother shot a web at you! She is pulling you toward her mouth to EAT you — move/struggle to slow the pull, or break the web within 6 seconds!');
                                } else {
                                    addPopup(`🕸️ THE SPIDER MOTHER WEBBED A ${String(target.type || 'prey').toUpperCase()}!`, '#f97316');
                                }
                            }
                        }
                    }
                    if (pd2 < 34 && mode === 'survival' && !godMode && diff.dmg > 0 && m.biteCd <= 0) {
                        m.biteCd = 1.5;
                        cameraShake = Math.max(cameraShake, 0.35);
                        damagePlayer(Math.max(6, diff.dmg * 6), '🕷️ HORROR SPIDER BITE!');
                    }
                    continue;
                }
                if (m.type === 'horror_boss') {
                    // ☠️ CASTLE HORROR BOSS: guards every castle layer, stalks, shadow-blinks & hurls twin Nightmare Orbs!
                    const hbBase = (typeof m.hoverBaseY === 'number') ? m.hoverBaseY : (m.homeY || m.y);
                    const bdx = player.x - m.x, bdz = player.z - m.z, bd = Math.hypot(bdx, bdz);
                    const homeD = Math.hypot(m.x - (m.homeX || m.x), m.z - (m.homeZ || m.z));
                    if (bd < 48 && Math.abs(player.y - hbBase) < 36) {
                        m.yaw = Math.atan2(bdx, bdz);
                        let bossTargetY = Math.max((m.homeY || 64) - 12, player.y);
                        if (typeof m.layerIdx === 'number') bossTargetY = Math.max((m.homeY || 64) - 2, Math.min((m.homeY || 64) + 16, bossTargetY)); // layer leash: basement/spire bosses stay on their layer
                        m.hoverBaseY = hbBase + (bossTargetY - hbBase) * Math.min(1, dt * 0.9);
                        m.y = m.hoverBaseY + Math.sin(elapsed * 2.5 + (m.castleId || 0)) * 0.7;
                        if (bd < 28 && !m.warnedPlayer && active && !paused) {
                            m.warnedPlayer = true;
                            cameraShake = Math.max(cameraShake, 0.75);
                            playCraftSfx('boom');
                            addPopup(`☠️ ${m.bossName || 'THE NIGHTMARE REAPER'} SEES YOU!!`, '#ef4444');
                        }
                        if (bd > 3.2) {
                            const spd = bd > 16 ? 4.4 : 3.2;
                            m.x += (bdx / bd) * spd * dt;
                            m.z += (bdz / bd) * spd * dt;
                        } else if (m.biteCd <= 0 && mode === 'survival' && !godMode && diff.dmg > 0) {
                            m.biteCd = 1.25;
                            cameraShake = Math.max(cameraShake, 0.9);
                            damagePlayer(Math.max(3.0, diff.dmg * 3.0 * (m.dmgMul || 1)), `🩸 ${m.bossName || 'NIGHTMARE REAPER'} SCYTHE SLASH!`);
                        }
                        // Shadow-blink lunge closer every ~6.5s when player tries to run
                        m.tpCd = (m.tpCd || 0) - dt;
                        if (m.tpCd <= 0 && bd > 13 && bd < 34 && active && !paused) {
                            m.tpCd = 6.5;
                            m.x = player.x - (bdx / bd) * 7.5;
                            m.z = player.z - (bdz / bd) * 7.5;
                            spawnBreakParticles('#dc2626', 18);
                            cameraShake = Math.max(cameraShake, 0.55);
                            addPopup('👁️ IT BLINKED BEHIND YOU!!', '#f87171');
                        }
                        if (typeof m.layerIdx === 'number') {
                            const LR = 38;
                            m.x = Math.max((m.homeX || m.x) - LR, Math.min((m.homeX || m.x) + LR, m.x));
                            m.z = Math.max((m.homeZ || m.z) - LR, Math.min((m.homeZ || m.z) + LR, m.z));
                        }
                        // Twin crimson Nightmare Orbs every 2.1s
                        if (m.shootCd <= 0 && bd < 38 && active && !paused && mode === 'survival' && !godMode && diff.dmg > 0) {
                            m.shootCd = 2.1;
                            const bdy = (player.y + 1.0) - (m.y + 4.2);
                            const len = Math.hypot(bdx, bdy, bdz) || 1;
                            for (const spread of [-0.14, 0.14]) {
                                const cs = Math.cos(spread), sn = Math.sin(spread);
                                const vx = (bdx / len) * cs - (bdz / len) * sn;
                                const vz = (bdx / len) * sn + (bdz / len) * cs;
                                arrows.push({
                                    x: m.x, y: m.y + 4.2, z: m.z,
                                    vx: vx * 19, vy: (bdy / len) * 19, vz: vz * 19,
                                    owner: 'horror_boss', dmg: Math.max(2.5, diff.dmg * 2.5 * (m.dmgMul || 1)), life: 3.6
                                });
                            }
                            playCraftSfx('boom');
                        }
                    } else if (homeD > 6) {
                        // Glide back to guard its castle throne hall
                        const hdx = (m.homeX || m.x) - m.x, hdz = (m.homeZ || m.z) - m.z;
                        m.yaw = Math.atan2(hdx, hdz);
                        m.x += (hdx / homeD) * 3.0 * dt;
                        m.z += (hdz / homeD) * 3.0 * dt;
                        m.y = (m.homeY || m.y) + 0.6 + Math.sin(elapsed * 2.0) * 0.5;
                    } else {
                        m.y = (m.homeY || m.y) + 0.6 + Math.sin(elapsed * 2.0 + (m.castleId || 0)) * 0.5;
                    }
                    continue;
                }
                if (m.type === 'godzilla') {
                    // 🦖⚡ GOD MODE GODZILLA: towering 68-block Kaiju with 150,000 HP & Missile-power (100,000× TNT, 5,000,000 DMG) Atomic Mouth Laser!
                    const gGy = world.isChunkLoadedAt(m.x, m.z) ? world.groundHeight(m.x, m.z) : world.estimateGroundY(m.x, m.z);
                    m.y += (gGy - m.y) * Math.min(1, dt * 4.5);
                    if (m.laserActiveT > 0) m.laserActiveT = Math.max(0, m.laserActiveT - dt);
                    const targetJaw = (m.chargeT > 0 || m.laserActiveT > 0) ? 1.0 : 0.0;
                    m.jawOpen = (m.jawOpen || 0) + (targetJaw - (m.jawOpen || 0)) * Math.min(1, dt * 6.0);
                    if (!active || paused) continue;

                    // Pick combat target: provoked or nearby Mech/Player (< 52m), OR nearby hostile mob (< 72m)!
                    let targetObj = null, targetX = 0, targetY = 0, targetZ = 0, targetKind = 'none', bestTD = 72;
                    const activeTm = getActiveMech();
                    const dPlayer = Math.hypot(player.x - m.x, player.z - m.z);
                    const dMech = activeTm ? Math.hypot(activeTm.x - m.x, activeTm.z - m.z) : Infinity;
                    if (m.provoked || dMech < 52 || dPlayer < 52) {
                        if (activeTm && dMech <= dPlayer + 22) {
                            targetObj = activeTm; targetX = activeTm.x; targetY = activeTm.y + 22; targetZ = activeTm.z; targetKind = 'mech'; bestTD = dMech;
                        } else {
                            targetObj = player; targetX = player.x; targetY = player.y + 1.5; targetZ = player.z; targetKind = 'player'; bestTD = dPlayer;
                        }
                    } else {
                        for (let hi = 0; hi < mobs.length; hi++) {
                            const hm = mobs[hi];
                            if (!hm || hm === m || hm.type === 'godzilla') continue;
                            if (!isHostileMob(hm) && hm.type !== 'dragon') continue;
                            const hd = Math.hypot(hm.x - m.x, hm.z - m.z);
                            if (hd < bestTD) { bestTD = hd; targetObj = hm; targetX = hm.x; targetY = hm.y + 1.5; targetZ = hm.z; targetKind = 'mob'; }
                        }
                    }

                    // If currently charging dorsal spines for Atomic Mouth Laser -> count down then BLAST!
                    if (m.chargeT > 0) {
                        m.chargeT -= dt;
                        if (targetObj) {
                            m.aimTx = targetX; m.aimTy = targetY; m.aimTz = targetZ;
                            m.yaw = Math.atan2(targetX - m.x, targetZ - m.z);
                        }
                        if (m.chargeT <= 0) {
                            m.shootCd = targetKind === 'mech' || targetKind === 'player' ? 11.5 : 14.0;
                            fireGodzillaAtomicLaser(m, m.aimTx, m.aimTy, m.aimTz, false);
                        }
                        continue;
                    }

                    if (targetObj) {
                        const dx = targetX - m.x, dz = targetZ - m.z, d = Math.hypot(dx, dz) || 1;
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 26) {
                            const spd = 9.5;
                            m.x += (dx / d) * spd * dt;
                            m.z += (dz / d) * spd * dt;
                            m.stride = (m.stride || 0) + dt * 3.2;
                        } else {
                            m.stride = (m.stride || 0) + dt * 0.4;
                            if (targetKind === 'mob' && m.biteCd <= 0) {
                                m.biteCd = 1.6;
                                targetObj.hp -= opPow(50000);
                                targetObj.hurt = 0.5;
                                playCraftSfx('boom');
                                if (targetObj.hp <= 0) {
                                    const tIdx = mobs.indexOf(targetObj);
                                    if (tIdx >= 0) { handleMobDeath(targetObj, tIdx); if (tIdx < mi) mi--; }
                                }
                            }
                        }
                        // Charge up Atomic Mouth Laser (100,000× TNT, 5,000,000 DMG — same power as Mech Missile!)
                        if (m.shootCd <= 0 && d < 120) {
                            m.chargeT = 1.65;
                            m.aimTx = targetX; m.aimTy = targetY; m.aimTz = targetZ;
                            playCraftSfx('portal');
                            if (dPlayer < 120) {
                                addPopup('🦖⚡ GODZILLA IS CHARGING ITS ATOMIC MOUTH LASER! (100,000× TNT!)', '#22d3ee');
                            }
                        }
                    } else {
                        // Majestic Kaiju patrol around its territory!
                        const hx = (m.homeX !== undefined ? m.homeX : m.x), hz = (m.homeZ !== undefined ? m.homeZ : m.z);
                        if (m.timer <= 0) {
                            m.timer = 4.5 + Math.random() * 4.0;
                            const pa = Math.random() * Math.PI * 2;
                            m.patrolX = hx + Math.cos(pa) * 24;
                            m.patrolZ = hz + Math.sin(pa) * 24;
                        }
                        if (typeof m.patrolX === 'number') {
                            const pdx = m.patrolX - m.x, pdz = m.patrolZ - m.z, pd = Math.hypot(pdx, pdz);
                            if (pd > 3.5) {
                                m.yaw = Math.atan2(pdx, pdz);
                                m.x += (pdx / pd) * 5.2 * dt;
                                m.z += (pdz / pd) * 5.2 * dt;
                                m.stride = (m.stride || 0) + dt * 2.1;
                            } else {
                                m.stride = (m.stride || 0) + dt * 0.25;
                            }
                        }
                    }
                    continue;
                }
                if (m.type === 'kraken') {
                    // 🦑🌊 SUPER POWERFUL OCEAN KRAKEN (500 HP): swims deep ocean, wraps prey in tentacles & drains health FAST!
                    if (m.wrapBreakCd > 0) m.wrapBreakCd = Math.max(0, m.wrapBreakCd - dt);
                    const inSeaHere = world.get(Math.floor(m.x), WATER_Y, Math.floor(m.z)) === 8;
                    const baseKrY = inSeaHere ? (WATER_Y - 1.45) : Math.max(world.groundHeight(m.x, m.z) - 0.3, WATER_Y - 1.45);
                    m.y = baseKrY + Math.sin(elapsed * 2.4 + m.x) * 0.38;
                    if (!active || paused) continue;

                    // Validate active wrapped prey
                    if (m.wrappedPrey === 'player') {
                        if (ridingMech || Math.hypot(player.x - m.x, player.z - m.z) > 16) {
                            clearKrakenWrap();
                        }
                    } else if (m.wrappedPrey && !mobs.includes(m.wrappedPrey)) {
                        m.wrappedPrey = null;
                    }

                    // 1) Actively wrapping & crushing prey with tentacles!
                    if (m.wrappedPrey === 'player') {
                        krakenWrappedBy = m;
                        m.wrapTimer = (m.wrapTimer || 0) + dt;
                        const dx = player.x - m.x, dz = player.z - m.z;
                        m.yaw = Math.atan2(dx, dz);
                        m.wrapTickCd = (m.wrapTickCd || 0) - dt;
                        if (m.wrapTickCd <= 0) {
                            m.wrapTickCd = KRAKEN_WRAP_TICK_SEC; // Crushes every 0.45s — health drops VERY fast!
                            cameraShake = Math.max(cameraShake, 0.24);
                            spawnBreakParticles('#be123c', 12);
                            spawnBreakParticles('#38bdf8', 8);
                            if (mode === 'survival' && !godMode && !opMode) {
                                damagePlayer(KRAKEN_WRAP_PLAYER_DMG, '🦑💥 KRAKEN TENTACLE CRUSH!', true);
                            } else {
                                hurtFlash = 0.25;
                                playCraftSfx('hurt');
                                addPopup('🦑💥 KRAKEN TENTACLES SQUEEZING YOU! TAP JUMP / ATTACK TO BREAK FREE!', '#fb7185');
                            }
                        }
                        continue;
                    } else if (m.wrappedPrey && typeof m.wrappedPrey === 'object') {
                        const prey = m.wrappedPrey;
                        m.wrapTimer = (m.wrapTimer || 0) + dt;
                        const holdX = m.x + Math.sin(m.yaw) * 3.1;
                        const holdZ = m.z + Math.cos(m.yaw) * 3.1;
                        const holdY = m.y + 2.3 + Math.sin(elapsed * 6.0) * 0.25;
                        prey.x += (holdX - prey.x) * Math.min(1, dt * 8);
                        prey.z += (holdZ - prey.z) * Math.min(1, dt * 8);
                        prey.y += (holdY - prey.y) * Math.min(1, dt * 8);
                        prey.wrappedByKraken = m;
                        prey.hp -= KRAKEN_WRAP_MOB_DPS * dt; // Prey's health drops FAST in Kraken's tentacles!
                        prey.hurt = 0.25;
                        m.wrapTickCd = (m.wrapTickCd || 0) - dt;
                        if (m.wrapTickCd <= 0) {
                            m.wrapTickCd = 0.45;
                            spawnBreakParticles('#be123c', 10);
                            playCraftSfx('animal_hit');
                        }
                        if (prey.hp <= 0) {
                            const pIdx = mobs.indexOf(prey);
                            m.wrappedPrey = null;
                            prey.wrappedByKraken = null;
                            if (pIdx >= 0) {
                                const pMeta = ANIMAL_META[prey.type] || { icon: '🐟', name: prey.type };
                                handleMobDeath(prey, pIdx);
                                if (pIdx < mi) mi--;
                                if (Math.hypot(m.x - player.x, m.z - player.z) < 42) {
                                    addPopup(`🦑💀 OCEAN KRAKEN CRUSHED ${pMeta.icon} ${pMeta.name.toUpperCase()} IN ITS TENTACLES!`, '#fb7185');
                                }
                            }
                        }
                        continue;
                    }

                    // 2) Hunting prey: surge toward Player in/near ocean water OR nearby swimming/shoreline mobs!
                    const pdx = player.x - m.x, pdz = player.z - m.z, pd = Math.hypot(pdx, pdz);
                    const canHuntPlayer = !ridingMech && krakenGrabImmunity <= 0 && m.wrapBreakCd <= 0 && pd < 18 && player.y <= WATER_Y + 4.5;
                    if (canHuntPlayer) {
                        m.yaw = Math.atan2(pdx, pdz);
                        if (pd > 4.6) {
                            const nx = m.x + (pdx / pd) * 5.6 * dt, nz = m.z + (pdz / pd) * 5.6 * dt;
                            if (m.spawnedByEgg || world.get(Math.floor(nx), WATER_Y, Math.floor(nz)) === 8) {
                                m.x = nx; m.z = nz;
                            }
                        } else {
                            // 🦑 WRAP UP THE PLAYER IN TENTACLES!
                            m.wrappedPrey = 'player';
                            m.wrapTimer = 0;
                            m.wrapTickCd = 0.20;
                            krakenWrappedBy = m;
                            krakenStruggleCount = 0;
                            krakenWrapCount++;
                            playCraftSfx('boom');
                            spawnBreakParticles('#be123c', 18);
                            spawnBreakParticles('#38bdf8', 14);
                            addPopup('🦑🚨 THE KRAKEN WRAPPED YOU IN ITS TENTACLES! HEALTH DROPPING FAST!', '#ef4444');
                            announceStatus('🦑🚨 THE OCEAN KRAKEN WRAPPED ITS TENTACLES AROUND YOU! Your health is going down fast — tap JUMP or ATTACK 4 times to break free!');
                        }
                        continue;
                    }

                    // Look for nearby mob prey (animals / monsters near ocean!)
                    let bestPrey = null, bestPreyD = 22;
                    for (const om of mobs) {
                        if (!om || om === m || om.type === 'kraken' || om.type === 'godzilla' || om.type === 'dragon' || om.wrappedByKraken) continue;
                        const od = Math.hypot(om.x - m.x, om.z - m.z);
                        if (od < bestPreyD && om.y <= WATER_Y + 6) { bestPreyD = od; bestPrey = om; }
                    }
                    if (bestPrey && m.wrapBreakCd <= 0) {
                        const bdx = bestPrey.x - m.x, bdz = bestPrey.z - m.z, bd = Math.hypot(bdx, bdz) || 1;
                        m.yaw = Math.atan2(bdx, bdz);
                        if (bd > 5.2) {
                            const nx = m.x + (bdx / bd) * 4.8 * dt, nz = m.z + (bdz / bd) * 4.8 * dt;
                            if (m.spawnedByEgg || world.get(Math.floor(nx), WATER_Y, Math.floor(nz)) === 8) {
                                m.x = nx; m.z = nz;
                            }
                        } else {
                            // 🦑 WRAP UP MOB PREY IN TENTACLES!
                            m.wrappedPrey = bestPrey;
                            bestPrey.wrappedByKraken = m;
                            m.wrapTimer = 0;
                            m.wrapTickCd = 0.25;
                            krakenWrapCount++;
                            playCraftSfx('animal_hit');
                            spawnBreakParticles('#38bdf8', 12);
                            if (pd < 42) {
                                const bMeta = ANIMAL_META[bestPrey.type] || { icon: '🐾', name: bestPrey.type };
                                addPopup(`🦑🌀 KRAKEN WRAPPED UP ${bMeta.icon} ${bMeta.name.toUpperCase()} IN ITS TENTACLES!`, '#fb7185');
                            }
                        }
                        continue;
                    }

                    // Otherwise prowl smoothly through deep ocean water!
                    if (m.timer <= 0) {
                        m.timer = 2.6 + Math.random() * 3.0;
                        const hx = (m.homeX !== undefined ? m.homeX : m.x), hz = (m.homeZ !== undefined ? m.homeZ : m.z);
                        const dHome = Math.hypot(hx - m.x, hz - m.z);
                        m.yaw = dHome > 20 ? Math.atan2(hx - m.x, hz - m.z) : (m.yaw + (Math.random() - 0.5) * 2.2);
                    }
                    const pnx = m.x + Math.sin(m.yaw) * 2.8 * dt, pnz = m.z + Math.cos(m.yaw) * 2.8 * dt;
                    if (m.spawnedByEgg || world.get(Math.floor(pnx), WATER_Y, Math.floor(pnz)) === 8) {
                        m.x = pnx; m.z = pnz;
                    } else {
                        m.yaw += Math.PI * 0.75;
                    }
                    continue;
                }
                if (m.wrappedByKraken && mobs.includes(m.wrappedByKraken) && m.wrappedByKraken.wrappedPrey === m) {
                    continue; // Suspended inside Kraken tentacles — skip ground physics & despawn!
                }
                m.wrappedByKraken = null;
                const maxMobDist = m.spawnedByEgg ? 68 : 36;
                if (m.type !== 'villager' && Math.hypot(m.x - player.x, m.z - player.z) > maxMobDist) {
                    const a = Math.random() * Math.PI * 2;
                    const spot = world.findSafeMobSpot(player.x, player.z, m.tamed ? 3 : 11, m.tamed ? 6 : 20, a);
                    m.x = spot.x; m.y = spot.y; m.z = spot.z;
                }
                // Safety guard: NEVER let any mob stand on trees, leaves, cacti, water, lava, or inside trunks!
                const curBelow = world.get(Math.floor(m.x), Math.floor(m.y) - 1, Math.floor(m.z));
                const curBody = world.get(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z));
                if (!world.isMobFloorBlock(curBelow) || curBody !== 0) {
                    const safeY = world.mobColumnGround(m.x, m.z, false);
                    if (safeY !== null) {
                        m.y = safeY;
                    } else {
                        const spot = world.findSafeMobSpot(player.x, player.z, 6, 16, Math.random() * Math.PI * 2);
                        m.x = spot.x; m.y = spot.y; m.z = spot.z;
                    }
                }
                if (m.type === 'wolf' && m.tamed && active && !paused) {
                    // Tamed Wolf bodyguard: charges nearest Night Monster or trots loyally beside you!
                    let targetIdx = -1, bestHD = 16;
                    for (let hi = 0; hi < mobs.length; hi++) {
                        if (!isHostileMob(mobs[hi])) continue;
                        const hd = Math.hypot(mobs[hi].x - m.x, mobs[hi].z - m.z);
                        if (hd < bestHD) { bestHD = hd; targetIdx = hi; }
                    }
                    if (targetIdx >= 0) {
                        const hm = mobs[targetIdx];
                        const dx = hm.x - m.x, dz = hm.z - m.z, d = Math.hypot(dx, dz) || 1;
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 1.1) {
                            const nx = m.x + (dx / d) * 3.8 * dt, nz = m.z + (dz / d) * 3.8 * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        } else if (m.biteCd <= 0) {
                            m.biteCd = 0.85;
                            m.hopVy = 3.2;
                            hm.hp -= 3;
                            hm.hurt = 0.35;
                            playCraftSfx('animal_hit');
                            if (hm.hp <= 0) {
                                handleMobDeath(hm, targetIdx);
                                if (targetIdx < mi) mi--;
                            }
                        }
                    } else {
                        const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                        if (d > 3.2) {
                            m.yaw = Math.atan2(dx, dz);
                            const nx = m.x + (dx / d) * 3.4 * dt, nz = m.z + (dz / d) * 3.4 * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        }
                    }
                } else if (m.type === 'wolf' && m.angry && active && !paused) {
                    // Authentic Minecraft Angry Wolf: chases you at sprint speed and bites back!
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 28) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 1.15) {
                            const nx = m.x + (dx / d) * 3.9 * dt, nz = m.z + (dz / d) * 3.9 * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        }
                    }
                    if (d < 1.65 && Math.abs(player.y - m.y) < 2.2 && m.biteCd <= 0) {
                        m.biteCd = 0.95;
                        m.hopVy = 3.2;
                        if (mode === 'survival' && hurtCd <= 0) {
                            hurtCd = 0.65;
                            damagePlayer(Math.max(1, diff.dmg || 1), '🐺💢 ANGRY WOLF BITE!');
                        } else if (mode === 'creative') {
                            playCraftSfx('animal_hit');
                            addPopup('🐺💢 GRRR! ANGRY WOLF LUNGED!', '#ef4444');
                        }
                    }
                } else if (m.type === 'chicken_jockey') {
                    // 🐔🧟 Baby Zombie rider steers its Chicken: races at you fast, pecking zombie bites!
                    const jdx = player.x - m.x, jdz = player.z - m.z, jd = Math.hypot(jdx, jdz);
                    if (jd > 0.3 && jd < 26 && active && !paused) {
                        m.yaw = Math.atan2(jdx, jdz);
                        if (jd > 1.7) {
                            const nx = m.x + (jdx / jd) * 2.9 * dt, nz = m.z + (jdz / jd) * 2.9 * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; } else m.yaw += Math.PI * 0.6;
                        } else if (m.biteCd <= 0) {
                            m.biteCd = 0.9;
                            m.hopVy = 3.4;
                            if (mode === 'survival' && diff.dmg > 0 && hurtCd <= 0) {
                                hurtCd = 0.7;
                                damagePlayer(Math.max(1, diff.dmg), '🐔🧟 CHICKEN JOCKEY PECK-BITE!');
                            }
                        }
                    } else {
                        if (m.timer <= 0) { m.timer = 1.8 + Math.random() * 2.4; m.yaw += (Math.random() - 0.5) * 2.4; }
                        const nx = m.x + Math.sin(m.yaw) * 1.7 * dt, nz = m.z + Math.cos(m.yaw) * 1.7 * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; } else m.yaw += Math.PI * 0.7;
                    }
                } else if (m.type === 'villager') {
                    // 🏘️ Villager: peaceful wander around its village home (paths & well), never chases anyone!
                    const hx2 = (typeof m.homeX === 'number') ? m.homeX : m.x;
                    const hz2 = (typeof m.homeZ === 'number') ? m.homeZ : m.z;
                    if (m.timer <= 0) {
                        m.timer = 2.4 + Math.random() * 3.0;
                        const ta = Math.random() * Math.PI * 2;
                        const tr2 = 1.5 + Math.random() * 5.5;
                        m.wanderX = hx2 + Math.sin(ta) * tr2;
                        m.wanderZ = hz2 + Math.cos(ta) * tr2;
                    }
                    if (typeof m.wanderX === 'number' && typeof m.wanderZ === 'number') {
                        const vloX = m.wanderX - m.x, vloZ = m.wanderZ - m.z, vloD = Math.hypot(vloX, vloZ);
                        if (vloD > 0.45) {
                            m.yaw = Math.atan2(vloX, vloZ);
                            const nx = m.x + (vloX / vloD) * 0.85 * dt, nz = m.z + (vloZ / vloD) * 0.85 * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                            else m.timer = 0;
                        }
                    }
                } else if (m.type === 'sheep' || m.type === 'pig' || m.type === 'cow' || m.type === 'chicken' || m.type === 'wolf') {
                    if (m.horrorAnimal && mode !== 'creative') {
                        if (kingCastleId >= 0) {
                            // 👑 You are KING: horror animals guard you — attack your enemies instead of you!
                            let foe = null, foeD = 20;
                            for (const om of mobs) {
                                if (!isHostileMob(om) || om.type === 'horror_boss' || om.type === 'ghost' || om.type === 'horror_spider') continue;
                                const od2 = Math.hypot(om.x - player.x, om.z - player.z);
                                if (od2 < foeD) { foeD = od2; foe = om; }
                            }
                            if (foe) {
                                const fdx = foe.x - m.x, fdz = foe.z - m.z, fd = Math.hypot(fdx, fdz);
                                if (fd > 0.3) {
                                    m.yaw = Math.atan2(fdx, fdz);
                                    if (fd > 1.9) {
                                        const hSpd2 = (m.type === 'cow' ? 0.72 : m.type === 'chicken' ? 1.15 : 0.9) * 2.4;
                                        const hnx2 = m.x + (fdx / fd) * hSpd2 * dt, hnz2 = m.z + (fdz / fd) * hSpd2 * dt;
                                        const hny2 = world.mobStepY(hnx2, hnz2, m.y);
                                        if (hny2 !== null) { m.x = hnx2; m.z = hnz2; m.y = hny2; }
                                        else {
                                            const fgy2 = world.isChunkLoadedAt(hnx2, hnz2) ? world.groundHeight(hnx2, hnz2) : world.estimateGroundY(hnx2, hnz2);
                                            if (Number.isFinite(fgy2) && fgy2 <= m.y + 3.5 && fgy2 >= m.y - 6) { m.x = hnx2; m.z = hnz2; m.y = Math.max(fgy2, WATER_Y); }
                                        }
                                    } else if (m.biteCd <= 0) {
                                        m.biteCd = 1.1;
                                        foe.hp -= (m.type === 'cow' ? 120 : m.type === 'pig' ? 100 : m.type === 'sheep' ? 85 : 60);
                                        foe.hurt = 0.42;
                                        spawnBreakParticles('#a855f7', 8);
                                    }
                                }
                                continue;
                            }
                        }
                        // ☠️ HORROR ANIMAL: stalks the player — but while you are far away it hunts HEALTHY animals to touch & infect them!
                        const pdH = Math.hypot(player.x - m.x, player.z - m.z);
                        let txH = player.x, tzH = player.z, targetIsPlayer = true;
                        if (kingCastleId < 0 && pdH > 6) {
                            let prey = null, preyD = 12;
                            for (const om of mobs) {
                                if (om === m || !HORROR_ANIMAL_TYPES.has(om.type) || om.horrorAnimal || om._curedHorror || Math.abs(om.y - m.y) >= 4) continue;
                                const od = Math.hypot(om.x - m.x, om.z - m.z);
                                if (od < preyD) { preyD = od; prey = om; }
                            }
                            if (prey) { txH = prey.x; tzH = prey.z; targetIsPlayer = false; }
                        }
                        const hdx2 = txH - m.x, hdz2 = tzH - m.z, hd2 = Math.hypot(hdx2, hdz2);
                        if (kingCastleId < 0 && hd2 > 0.3 && hd2 < 20 && (targetIsPlayer ? Math.abs(player.y - m.y) < 6 : true)) {
                            m.yaw = Math.atan2(hdx2, hdz2);
                            if (hd2 > 1.9) {
                                const hSpd = (m.type === 'cow' ? 0.72 : m.type === 'chicken' ? 1.15 : 0.9) * 2.4;
                                const hnx = m.x + (hdx2 / hd2) * hSpd * dt, hnz = m.z + (hdz2 / hd2) * hSpd * dt;
                                const hny = world.mobStepY(hnx, hnz, m.y);
                                if (hny !== null) { m.x = hnx; m.z = hnz; m.y = hny; }
                                else {
                                    const fgy = world.isChunkLoadedAt(hnx, hnz) ? world.groundHeight(hnx, hnz) : world.estimateGroundY(hnx, hnz);
                                    if (Number.isFinite(fgy) && fgy <= m.y + 3.5 && fgy >= m.y - 6) { m.x = hnx; m.z = hnz; m.y = Math.max(fgy, WATER_Y); }
                                }
                            } else if (targetIsPlayer && m.biteCd <= 0 && mode === 'survival' && !godMode && diff.dmg > 0) {
                                m.biteCd = 1.1;
                                cameraShake = Math.max(cameraShake, 0.18);
                                const hDmg = (m.type === 'cow' ? 3 : m.type === 'pig' ? 2.5 : m.type === 'sheep' ? 2 : 1.5) * Math.max(1, diff.dmg);
                                damagePlayer(hDmg, `☠️ HORROR ${m.type.toUpperCase()} ATTACK!`);
                            }
                            continue;
                        }
                    }
                    // ❤️ In-love farm animals seek each other out and breed when they meet (no hitting needed)!
                    let lovePartner = null, loveD = 20;
                    if ((m.inLove || 0) > 0 && !m.isBaby && BREEDABLE_ANIMALS.has(m.type)) {
                        for (const o of mobs) {
                            if (o === m || o.type !== m.type || o.isBaby || (o.inLove || 0) <= 0) continue;
                            const od = Math.hypot(o.x - m.x, o.z - m.z);
                            if (od < loveD) { loveD = od; lovePartner = o; }
                        }
                    }
                    if (lovePartner && loveD < 2.4) { breedAnimals(m, lovePartner); continue; }
                    if (lovePartner) {
                        const ldx = lovePartner.x - m.x, ldz = lovePartner.z - m.z, ld = Math.hypot(ldx, ldz) || 1;
                        m.yaw = Math.atan2(ldx, ldz);
                        const nx2 = m.x + (ldx / ld) * 1.7 * dt, nz2 = m.z + (ldz / ld) * 1.7 * dt;
                        const ny2 = world.mobStepY(nx2, nz2, m.y);
                        if (ny2 !== null) { m.x = nx2; m.z = nz2; m.y = ny2; }
                    } else {
                    if (m.timer <= 0 && !(m.fleeTimer > 0)) { m.timer = 2.2 + Math.random() * 3.2; m.yaw += (Math.random() - 0.5) * 2.1; }
                    const baseSpd = (m.type === 'wolf' ? 1.35 : (m.type === 'chicken' ? 1.15 : (m.type === 'cow' ? 0.72 : 0.9))) * (m.horrorAnimal ? 1.9 : 1);
                    const animalSpd = (m.fleeTimer > 0) ? baseSpd * 2.25 : baseSpd;
                    const nx = m.x + Math.sin(m.yaw) * animalSpd * dt, nz = m.z + Math.cos(m.yaw) * animalSpd * dt;
                    const ny = world.mobStepY(nx, nz, m.y);
                    if (ny !== null) {
                        m.x = nx; m.z = nz; m.y = ny;
                    } else m.yaw += Math.PI * 0.68 + (Math.random() - 0.5) * 0.5;
                    }
                } else if (m.type === 'creeper' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.4 && d < 24) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 1.8) {
                            const nx = m.x + (dx / d) * (diff.speed * 0.92) * dt, nz = m.z + (dz / d) * (diff.speed * 0.92) * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        }
                    }
                    if (d < 2.8 && Math.abs(player.y - m.y) < 2.2 && mode === 'survival' && diff.dmg > 0) {
                        if ((m.fuse || 0) <= 0.01) { playCraftSfx('hiss'); addPopup('🧨 CREEPER: SSSSSS!!', '#4ade80'); }
                        m.fuse = (m.fuse || 0) + dt;
                        if (m.fuse >= 1.45) {
                            // Creeper Explodes with authentic Bedrock-safe crater!
                            playCraftSfx('boom');
                            spawnBreakParticles('#4ade80', 18);
                            spawnBreakParticles('#f8fafc', 12);
                            const crX = Math.floor(m.x), crY = Math.floor(m.y), crZ = Math.floor(m.z);
                            for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
                                if (Math.hypot(dx, dy, dz) > 2.2) continue;
                                const bx = crX + dx, by = crY + dy, bz = crZ + dz;
                                if (by <= 1 || by >= CH - 1) continue;
                                const bid = world.get(bx, by, bz);
                                if (bid !== 0 && bid !== 8 && bid !== 21 && bid !== 16 && bid !== 154 && bid !== 155 && bid !== 156) {
                                    world.set(bx, by, bz, 0);
                                }
                            }
                            if (d < 4.2) {
                                damagePlayer(diff.dmg * 3, '💥 CREEPER BOOM!');
                                player.vy = 6.4;
                            }
                            mobs.splice(mi, 1);
                            continue;
                        }
                    } else if ((m.fuse || 0) > 0) {
                        m.fuse = Math.max(0, m.fuse - dt * 1.4);
                    }
                } else if (m.type === 'skeleton' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 24) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 6.5) {
                            const nx = m.x + (dx / d) * (diff.speed * 0.85) * dt, nz = m.z + (dz / d) * (diff.speed * 0.85) * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        } else if (m.shootCd <= 0 && mode === 'survival' && diff.dmg > 0 && d < 16) {
                            m.shootCd = Math.max(1.5, diff.cd * 1.6);
                            const dy = (player.y + 1.0) - (m.y + 1.35);
                            const len = Math.hypot(dx, dy, dz) || 1;
                            arrows.push({
                                x: m.x, y: m.y + 1.35, z: m.z,
                                vx: (dx / len) * 14, vy: (dy / len) * 14 + 1.4, vz: (dz / len) * 14,
                                owner: 'skeleton', dmg: diff.dmg, life: 2.8
                            });
                            playCraftSfx('bow');
                        }
                    }
                } else if (m.type === 'wither_skeleton' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 26) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * (diff.speed * 1.15) * dt, nz = m.z + (dz / d) * (diff.speed * 1.15) * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                    }
                    if (d < 1.35 && Math.abs(player.y - m.y) < 2.0 && hurtCd <= 0 && mode === 'survival' && !godMode && diff.dmg > 0) {
                        hurtCd = diff.cd;
                        damagePlayer(Math.max(1.5, diff.dmg * 2.0), '🖤💀 WITHER SKELETON STRIKE!');
                    }
                } else if (m.type === 'warden' && active && !paused) {
                    // Deep Dark Ancient City Warden (100 HP): heavy stalker + cyan Sonic Boom!
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 28) {
                        m.yaw = Math.atan2(dx, dz);
                        if (d > 1.8) {
                            const nx = m.x + (dx / d) * (diff.speed * 1.05) * dt, nz = m.z + (dz / d) * (diff.speed * 1.05) * dt;
                            const ny = world.mobStepY(nx, nz, m.y);
                            if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        }
                        if (d < 2.2 && Math.abs(player.y - m.y) < 2.4 && hurtCd <= 0 && mode === 'survival' && !godMode && diff.dmg > 0) {
                            hurtCd = 1.25;
                            damagePlayer(4.0, '🌌💀 WARDEN SLAM!');
                            player.vy = 6.2;
                        } else if (m.shootCd <= 0 && d >= 4.0 && d < 18 && mode === 'survival' && !godMode && diff.dmg > 0) {
                            m.shootCd = 3.2;
                            const dy = (player.y + 1.0) - (m.y + 1.8);
                            const len = Math.hypot(dx, dy, dz) || 1;
                            arrows.push({
                                x: m.x, y: m.y + 1.8, z: m.z,
                                vx: (dx / len) * 20, vy: (dy / len) * 20, vz: (dz / len) * 20,
                                owner: 'warden', dmg: 3.0, life: 2.2
                            });
                            playCraftSfx('laser');
                        }
                    }
                } else if (m.type === 'piglin' && active && !paused) {
                    // Nether Piglin: NEUTRAL if you wear Gold Armor! Otherwise charges with its Golden Sword!
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    const neutralGold = isWearingGoldArmor() && !(m.hurt > 0);
                    if (neutralGold || mode !== 'survival' || godMode) {
                        if (m.timer <= 0) { m.timer = 2.0 + Math.random() * 2.5; m.yaw += (Math.random() - 0.5) * 1.9; }
                        const nx = m.x + Math.sin(m.yaw) * 1.4 * dt, nz = m.z + Math.cos(m.yaw) * 1.4 * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; } else m.yaw += Math.PI * 0.6;
                    } else if (d > 0.3 && d < 24) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * (diff.speed * 1.15) * dt, nz = m.z + (dz / d) * (diff.speed * 1.15) * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        if (d < 1.35 && Math.abs(player.y - m.y) < 1.8 && hurtCd <= 0 && diff.dmg > 0) {
                            hurtCd = diff.cd;
                            damagePlayer(Math.max(1.0, diff.dmg * 1.5), '🐷⚔️ PIGLIN GOLD SWORD!');
                        }
                    }
                } else if (m.type === 'enderman' && active && !paused) {
                    // Tall Teleporting Enderman: roams eerily, teleports if hurt/provoked or touching Water!
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    const inWaterHere = world.get(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z)) === 8;
                    if (inWaterHere || (m.provoked && m.tpCd <= 0 && d > 5.5 && d < 26)) {
                        const ta = Math.random() * Math.PI * 2;
                        const spot = world.findSafeMobSpot(player.x, player.z, 2.5, 6.5, ta);
                        m.x = spot.x; m.y = spot.y; m.z = spot.z;
                        m.tpCd = 3.2;
                        playCraftSfx('portal');
                        spawnBreakParticles('#a855f7', 10);
                    }
                    if (m.provoked && mode === 'survival' && !godMode && d > 0.3 && d < 26) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * (diff.speed * 1.35) * dt, nz = m.z + (dz / d) * (diff.speed * 1.35) * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        if (d < 1.45 && Math.abs(player.y - m.y) < 2.2 && hurtCd <= 0 && diff.dmg > 0) {
                            hurtCd = diff.cd;
                            damagePlayer(Math.max(1.0, diff.dmg * 1.8), '👾 ENDERMAN STRIKE!');
                        }
                    } else {
                        if (m.timer <= 0) { m.timer = 2.4 + Math.random() * 3.0; m.yaw += (Math.random() - 0.5) * 2.0; }
                        const nx = m.x + Math.sin(m.yaw) * 1.15 * dt, nz = m.z + Math.cos(m.yaw) * 1.15 * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; } else m.yaw += Math.PI * 0.7;
                    }
                } else if (m.type === 'door_watcher' && active && !paused) {
                    // 🕴️ THE WATCHER: frozen & staring for 2s after you open the door... then it CHASES you!
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    m.yaw = Math.atan2(dx, dz);
                    if (!m.doorFrozen && d > 0.3 && d < 64) {
                        const spd = diff.speed * 1.55;
                        const nx = m.x + (dx / d) * spd * dt, nz = m.z + (dz / d) * spd * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null && ny !== undefined) { m.x = nx; m.z = nz; m.y = ny; }
                        else {
                            const ny2 = world.mobStepY(nx, nz, m.y + 1.05);
                            if (ny2 !== null && ny2 !== undefined) { m.x = nx; m.z = nz; m.y = ny2; }
                        }
                    }
                    if (!m.doorFrozen && d < 1.5 && Math.abs(player.y - m.y) < 2.2 && hurtCd <= 0 && mode === 'survival' && diff.dmg > 0) {
                        hurtCd = diff.cd;
                        cameraShake = Math.max(cameraShake, 0.5);
                        damagePlayer(Math.max(1.5, diff.dmg * 1.8), '🖐️ THE WATCHER GRABBED YOU!');
                    }
                } else if (m.type === 'spider' && active && !paused) {
                    // 🕷️ Normal Spider: rideable when mounted/tamed; calm wander in daytime, agile hunter at night in Survival!
                    if (m === player.ridingSpider) {
                        continue; // Steered directly by the player!
                    }
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (!m.tamed && isNight && mode === 'survival' && !godMode && diff.dmg > 0 && d > 0.4 && d < 20) {
                        m.yaw = Math.atan2(dx, dz);
                        const spd = diff.speed * 1.25;
                        const nx = m.x + (dx / d) * spd * dt, nz = m.z + (dz / d) * spd * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                        if (d < 1.45 && Math.abs(player.y - m.y) < 1.8 && hurtCd <= 0) {
                            hurtCd = diff.cd;
                            damagePlayer(Math.max(1.0, diff.dmg), '🕷️ SPIDER BITE!');
                        }
                    } else {
                        if (m.timer <= 0) { m.timer = 2.0 + Math.random() * 2.5; m.yaw += (Math.random() - 0.5) * 1.8; }
                        const nx = m.x + Math.sin(m.yaw) * 1.5 * dt, nz = m.z + Math.cos(m.yaw) * 1.5 * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; } else m.yaw += Math.PI * 0.7;
                    }
                } else if (m.type === 'zombie' && active && !paused) {
                    const dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz);
                    if (d > 0.3 && d < 24) {
                        m.yaw = Math.atan2(dx, dz);
                        const nx = m.x + (dx / d) * diff.speed * dt, nz = m.z + (dz / d) * diff.speed * dt;
                        const ny = world.mobStepY(nx, nz, m.y);
                        if (ny !== null) { m.x = nx; m.z = nz; m.y = ny; }
                    }
                    if (d < 1.08 && Math.abs(player.y - m.y) < 1.6 && hurtCd <= 0 && mode === 'survival' && diff.dmg > 0) {
                        hurtCd = diff.cd;
                        damagePlayer(diff.dmg, '💔 NIGHT ZOMBIE HIT!');
                    }
                }
            }
        }

        function checkCactusDamage() {
            if (mode !== 'survival' || hurtCd > 0) return;
            const r = 0.36;
            const pts = [
                [player.x - r, player.y + 0.12, player.z - r], [player.x + r, player.y + 0.12, player.z - r],
                [player.x - r, player.y + 0.12, player.z + r], [player.x + r, player.y + 0.12, player.z + r],
                [player.x - r, player.y + 0.95, player.z - r], [player.x + r, player.y + 0.95, player.z + r],
                [player.x,     player.y - 0.08, player.z]
            ];
            for (const [px, py, pz] of pts) {
                const bx = Math.floor(px), by = Math.floor(py), bz = Math.floor(pz);
                const bid = world.get(bx, by, bz);
                if (bid === 19) {
                    hurtCd = 1.35;
                    const kx = player.x - (bx + 0.5), kz = player.z - (bz + 0.5);
                    const kd = Math.hypot(kx, kz) || 1;
                    const pushX = player.x + (kx / kd) * 0.32, pushZ = player.z + (kz / kd) * 0.32;
                    if (!playerCollides(pushX, player.y, player.z)) player.x = pushX;
                    if (!playerCollides(player.x, player.y, pushZ)) player.z = pushZ;
                    player.vy = Math.max(player.vy, 3.6);
                    damagePlayer(0.5, '🌵 OUCH! CACTUS PRICK!');
                    announceStatus(`🌵 Ouch! You touched a prickly Cactus! Hearts: ${hearts}/${MAX_HEARTS}`);
                    return;
                }
                if (bid === 25) {
                    hurtCd = 0.95;
                    player.vy = Math.max(player.vy, 6.2);
                    spawnBreakParticles('#f97316', 12);
                    damagePlayer(1.5, '🌋 HOT LAVA BURN!');
                    announceStatus(`🌋 Watch out — molten Lava! Hearts: ${hearts}/${MAX_HEARTS}`);
                    return;
                }
            }
        }

        function updateArrows(dt) {
            for (let i = arrows.length - 1; i >= 0; i--) {
                const ar = arrows[i];
                ar.life -= dt;
                ar.vy -= 14.5 * dt;
                ar.x += ar.vx * dt;
                ar.y += ar.vy * dt;
                ar.z += ar.vz * dt;
                if (ar.life <= 0 || isSolidAt(ar.x, ar.y, ar.z)) {
                    arrows.splice(i, 1);
                    continue;
                }
                if (titanMech) {
                    const scM = getMechScale(titanMech);
                    const mechHitXZ = Math.hypot(ar.x - titanMech.x, ar.z - titanMech.z) < 12 * scM;
                    const mechHitY = ar.y >= titanMech.y && ar.y <= titanMech.y + titanMech.height;
                    if (mechHitXZ && mechHitY) {
                        const mDmg = ar.owner === 'horror_boss' ? 350 : (ar.owner === 'warden' ? 18 : (ar.owner === 'wither' ? 14 : (ar.owner === 'blaze' ? 8 : (ar.owner === 'player' ? 10 : 6))));
                        damageTitanMech(mDmg, ar.owner === 'player' ? '🏹 HIT TITAN MECH!' : '💥 PROJECTILE HIT MECH!', titanMech);
                        arrows.splice(i, 1);
                        continue;
                    }
                }
                if (ar.owner === 'player') {
                    let hitMob = false;
                    for (let mi = mobs.length - 1; mi >= 0; mi--) {
                        const m = mobs[mi];
                        const meta = ANIMAL_META[m.type] || ANIMAL_META.pig;
                        if (Math.hypot(m.x - ar.x, (m.y + meta.cy) - ar.y, m.z - ar.z) < meta.rad + 0.25) {
                            const arrowDmg = opPow(ar.dmg);
                            m.hp -= arrowDmg;
                            m.hurt = 0.42;
                            m.hopVy = 4.2;
                            if (m.type === 'wolf' && !m.tamed) provokeWolf(m);
                            playCraftSfx('animal_hit');
                            spawnBreakParticles('#fde047', 10);
                            if (m.hp <= 0) handleMobDeath(m, mi);
                            else if (m.type === 'wolf' && m.angry) addPopup(`🐺💢 ANGRY WOLF ATTACKS! -${formatBigNum(arrowDmg)} HP!`, '#ef4444');
                            else addPopup(`🏹 HIT ${meta.icon} -${formatBigNum(arrowDmg)} HP!`, '#fde047');
                            arrows.splice(i, 1);
                            hitMob = true;
                            break;
                        }
                    }
                    if (hitMob) continue;
                } else if ((ar.owner === 'skeleton' || ar.owner === 'blaze' || ar.owner === 'wither' || ar.owner === 'warden' || ar.owner === 'horror_boss') && mode === 'survival') {
                    if (Math.hypot(player.x - ar.x, (player.y + 0.95) - ar.y, player.z - ar.z) < 0.95) {
                        if (hurtCd <= 0) {
                            hurtCd = 0.8;
                            if (ar.owner === 'horror_boss') {
                                spawnBreakParticles('#dc2626', 18);
                                cameraShake = Math.max(cameraShake, 0.7);
                                damagePlayer(ar.dmg, '🩸👁️ NIGHTMARE ORB!');
                            } else if (ar.owner === 'blaze') {
                                spawnBreakParticles('#f97316', 14);
                                damagePlayer(ar.dmg, '🔥 BLAZE FIREBALL!');
                            } else if (ar.owner === 'wither') {
                                spawnBreakParticles('#a855f7', 16);
                                damagePlayer(ar.dmg, '💀 WITHER SKULL BLAST!');
                            } else if (ar.owner === 'warden') {
                                spawnBreakParticles('#22d3ee', 18);
                                damagePlayer(ar.dmg, '🌌 WARDEN SONIC BOOM!');
                            } else {
                                damagePlayer(ar.dmg, '🏹 SKELETON ARROW!');
                            }
                        }
                        arrows.splice(i, 1);
                    }
                }
            }
        }

        function update(dt) {
            elapsed += dt;
            if (handSwing > 0) handSwing = Math.max(0, handSwing - dt * 5.5);
            if (hurtCd > 0) hurtCd = Math.max(0, hurtCd - dt);
            if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);
            if (portalCooldown > 0) portalCooldown = Math.max(0, portalCooldown - dt);
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 34 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
            for (let i = breakParts.length - 1; i >= 0; i--) {
                const p = breakParts[i]; p.life -= dt; p.vy += 320 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
                if (p.life <= 0) breakParts.splice(i, 1);
            }

            // Update Primed TNT fuses!
            for (let i = primedTnts.length - 1; i >= 0; i--) {
                const t = primedTnts[i];
                t.fuse -= dt;
                if (t.fuse <= 0) {
                    primedTnts.splice(i, 1);
                    detonateTNT(t);
                }
            }

            world.ensureAround(player.x, player.z, gl, 2);

            if (!active) {
                const a = elapsed * 0.22;
                const baseH = world.groundHeight(0.5, 0.5);
                player.x = 0.5 + Math.cos(a) * 12;
                player.z = 0.5 + Math.sin(a) * 12;
                player.y = baseH + 7.2 + Math.sin(a * 2) * 0.6;
                player.yaw = Math.atan2(-(0.5 - player.x), -(0.5 - player.z));
                player.pitch = -0.34;
                updateMobs(dt);
                return;
            }
            if (paused) return;
            if (craftDlgEl && craftDlgEl.open) return;
            if (worldsDlgEl && worldsDlgEl.open) return;

            // Continuous gradual Day -> Sunset -> Dusk -> Night -> Dawn -> Sunrise cycle!
            if (skyTargetPhase !== null) {
                const fwdDelta = ((skyTargetPhase - dayPhase) % 1 + 1) % 1;
                const step = dt * 0.16; // Smooth ~3-second cinematic sunset/sunrise glide!
                if (fwdDelta <= step || fwdDelta > 0.992) {
                    dayPhase = skyTargetPhase;
                    skyTargetPhase = null;
                } else {
                    dayPhase = (dayPhase + step) % 1;
                }
            } else {
                dayPhase = (dayPhase + dt / DAY_CYCLE_SEC) % 1;
            }
            const skyState = getSkyState(dayPhase);
            if (!isNight && skyState.nightFactor >= 0.75) {
                isNight = true;
                syncNightZombies(false);
                syncHUD();
                const diff = DIFFICULTIES[difficulty];
                announceStatus(diff.maxZombies > 0 ? `🌙 Night fell (${diff.label}) — Zombies are coming out!` : '🌙 Peaceful Night fell — 0 Zombies!');
            } else if (isNight && skyState.nightFactor <= 0.45) {
                isNight = false;
                syncNightZombies(true);
                syncHUD();
                announceStatus('🌅 Morning sunrise! Daytime is safe from Zombies!');
            }

            let fwd = 0, str = 0;
            if (keys.KeyW || keys.ArrowUp) fwd += 1;
            if (keys.KeyS || keys.ArrowDown) fwd -= 1;
            if (keys.KeyD || keys.ArrowRight) str += 1;
            if (keys.KeyA || keys.ArrowLeft) str -= 1;
            if (Math.abs(dpadInput.fwd) > 0.01 || Math.abs(dpadInput.str) > 0.01) {
                fwd += dpadInput.fwd;
                str += dpadInput.str;
            }
            if (moveJoy.active) { fwd = -moveJoy.dy; str = moveJoy.dx; }

            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode);
            const wantSprint = Boolean(fwd > 0.2 && !sneaking && (keys.ControlLeft || keys.ControlRight || sprinting));
            if (fwd <= 0.1) sprinting = false;
            const targetFov = wantSprint ? 76 : (sneaking ? 65 : 68);
            fovCur += (targetFov - fovCur) * Math.min(1, dt * 10);

            // Smoothly interpolate online multiplayer friends' 3D avatars!
            if (onlineActive) {
                for (const sk of Object.keys(remotePlayers)) {
                    const rp = remotePlayers[sk];
                    if (!rp) continue;
                    const lerp = Math.min(1, dt * 10);
                    rp.x += (rp.tx - rp.x) * lerp;
                    rp.y += (rp.ty - rp.y) * lerp;
                    rp.z += (rp.tz - rp.z) * lerp;
                }
            }

            const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
            const opSpdMult = opMode ? 1.65 : 1.0;
            const moveSpd = (flyMode ? 9.5 : (sneaking ? 2.4 : (wantSprint ? 7.4 : 5.2))) * opSpdMult;
            let mx = (-sy * fwd + cy * str), mz = (-cy * fwd - sy * str);
            const mLen = Math.hypot(mx, mz);
            if (mLen > 0.01) { mx = (mx / mLen) * moveSpd; mz = (mz / mLen) * moveSpd; }
            // 🦑 If wrapped up in Ocean Kraken tentacles, player is gripped tight and pulled toward the Kraken!
            if (krakenWrappedBy && mobs.includes(krakenWrappedBy) && krakenWrappedBy.wrappedPrey === 'player') {
                mx *= 0.16;
                mz *= 0.16;
                const kdx = (krakenWrappedBy.x + Math.sin(krakenWrappedBy.yaw) * 3.0) - player.x;
                const kdz = (krakenWrappedBy.z + Math.cos(krakenWrappedBy.yaw) * 3.0) - player.z;
                const kd = Math.hypot(kdx, kdz);
                if (kd > 0.4) {
                    const pull = Math.min(kd, 4.8 * dt);
                    const pnx = player.x + (kdx / kd) * pull;
                    const pnz = player.z + (kdz / kd) * pull;
                    if (!playerCollides(pnx, player.y, player.z)) player.x = pnx;
                    if (!playerCollides(player.x, player.y, pnz)) player.z = pnz;
                }
            }

            // 🕸️🕷️ Webbed by the Horror Spider Mother: reeled through the air toward her mouth (moving/struggling slows the pull!)
            if (spiderWebbedBy && mobs.includes(spiderWebbedBy) && spiderWebbedBy.webbed === 'player') {
                mx *= 0.22;
                mz *= 0.22;
                const sm = spiderMouthPos(spiderWebbedBy);
                const wdx2 = sm.x - player.x, wdy2 = (sm.y - 1) - player.y, wdz2 = sm.z - player.z;
                const wd2 = Math.hypot(wdx2, wdy2, wdz2);
                if (wd2 > 0.4) {
                    const struggling = (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || keys.Space);
                    const pullSpd = Math.max(14, wd2 * 0.5) * (struggling ? 0.45 : 1);
                    const pull2 = Math.min(wd2, pullSpd * dt);
                    const pnx2 = player.x + (wdx2 / wd2) * pull2;
                    const pnz2 = player.z + (wdz2 / wd2) * pull2;
                    const pny2 = player.y + (wdy2 / wd2) * pull2;
                    if (!playerCollides(pnx2, player.y, player.z)) player.x = pnx2;
                    if (!playerCollides(player.x, player.y, pnz2)) player.z = pnz2;
                    if (!playerCollides(player.x, pny2, player.z)) { player.y = pny2; player.vy = 0; }
                    player.grounded = false;
                }
            }

            // 🤖🎮 RIDING & PILOTING ANY OF YOUR 3 TITAN MECHS (Follower, Partner, or Baby/Grown)!
            const activeRideTm = (ridingMech && godMode && riddenMech && getAllTitanMechs().includes(riddenMech)) ? riddenMech : null;
            if (activeRideTm) {
                const tm = activeRideTm;
                tm.yaw = player.yaw + Math.PI; // Mech faces your exact crosshair yaw!
                const rideSpd = (tm.flying ? 34.0 : 20.0) * (tm.bladeMode ? (opMode ? 5.0 : 3.5) : (opMode ? 1.6 : 1.0));
                if (mLen > 0.01) {
                    const dirX = (-sy * fwd + cy * str) / mLen;
                    const dirZ = (-cy * fwd - sy * str) / mLen;
                    tm.x += dirX * rideSpd * dt;
                    tm.z += dirZ * rideSpd * dt;
                    tm.stride += dt * (tm.flying ? 1.8 : (tm.bladeMode ? 7.4 : 4.4));
                }
                const holdingJumpR = Boolean(keys.Space || jumpBtnHeld);
                const holdingDownR = Boolean(keys.ShiftLeft || keys.ShiftRight || keys.KeyC || flyDownBtnHeld);
                if (tm.flying) {
                    if (holdingJumpR) tm.flyAlt = Math.min(120, (tm.flyAlt !== undefined ? tm.flyAlt : 18) + 32 * dt);
                    if (holdingDownR) tm.flyAlt = Math.max(1.5, (tm.flyAlt !== undefined ? tm.flyAlt : 18) - 34 * dt);
                }
                world.ensureAround(tm.x, tm.z, gl, 2);
                updateTitanMech(dt);
                if (ridingMech && riddenMech && getAllTitanMechs().includes(riddenMech)) {
                    const scR = getMechScale(riddenMech);
                    player.x = riddenMech.x + Math.sin(riddenMech.yaw) * 6.8 * scR;
                    player.z = riddenMech.z + Math.cos(riddenMech.yaw) * 6.8 * scR;
                    player.y = riddenMech.y + 59.0 * scR;
                    player.vy = 0;
                    player.grounded = false;
                    fallPeakY = player.y;
                }
                hoveredMechPart = null;
                hoveredMechObj = null;
                targetHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, lookDir().x, lookDir().y, lookDir().z, 160);
                hoveredMob = findMobOnRay(lookDir(), 42);
                updateArrows(dt);
                updateEnderProjs(dt);
                stepMobSpawners(dt);
                updateMobs(dt);
                return;
            }

            // 🕷️ SPIDER RIDING: steer your mounted normal spider cleanly in look direction (WASD / Arrows / D-Pad / Joystick + Space jump + Shift/X dismount!)
            if (player.ridingSpider) {
                const spider = player.ridingSpider;
                if (!mobs.includes(spider) || spider.type !== 'spider') {
                    dismountSpider(true);
                } else if (keys.ShiftLeft || keys.ShiftRight) {
                    dismountSpider(false);
                } else {
                    spider.yaw = player.yaw + Math.PI;
                    const spiderSpd = 8.4 * opSpdMult;
                    if (mLen > 0.01) {
                        const dirX = (-sy * fwd + cy * str) / mLen;
                        const dirZ = (-cy * fwd - sy * str) / mLen;
                        const snx = spider.x + dirX * spiderSpd * dt;
                        const snz = spider.z + dirZ * spiderSpd * dt;
                        const sny = world.mobStepY(snx, snz, spider.y);
                        if (sny !== null && sny !== undefined) {
                            spider.x = snx;
                            spider.z = snz;
                            spider.y = sny;
                        } else {
                            const snyX = world.mobStepY(snx, spider.z, spider.y);
                            if (snyX !== null && snyX !== undefined) { spider.x = snx; spider.y = snyX; }
                            const snyZ = world.mobStepY(spider.x, snz, spider.y);
                            if (snyZ !== null && snyZ !== undefined) { spider.z = snz; spider.y = snyZ; }
                        }
                        spider.moving = true;
                        walkBob += dt * 11;
                    } else {
                        spider.moving = false;
                    }
                    const holdingJumpS = Boolean(keys.Space || jumpBtnHeld);
                    if (holdingJumpS && (spider.hopY || 0) <= 0.01) {
                        spider.hopVy = 7.6;
                        playCraftSfx('jump');
                    }
                    world.ensureAround(spider.x, spider.z, gl, 2);
                    player.x = spider.x;
                    player.z = spider.z;
                    player.y = spider.y + 0.72 + (spider.hopY || 0);
                    player.vx = 0; player.vy = 0; player.vz = 0;
                    player.grounded = (spider.hopY || 0) <= 0.01;
                    fallPeakY = player.y;
                    targetHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, lookDir().x, lookDir().y, lookDir().z, 7.5);
                    hoveredMob = findMobOnRay(lookDir(), 5.5);
                    updateArrows(dt);
                    updateEnderProjs(dt);
                    stepMobSpawners(dt);
                    updateMobs(dt);
                    return;
                }
            }

            // Gentle dynamic Weather cycle (Clear <-> Rain/Snow!)
            weatherTimer -= dt;
            if (weatherTimer <= 0) {
                weather = (weather === 'clear') ? 'rain' : 'clear';
                weatherTimer = weather === 'rain' ? (35 + Math.random() * 25) : (85 + Math.random() * 50);
                syncHUD();
            }

            // Gentle Hunger drain when sprinting/active in Survival (not in Peaceful!)
            if (mode === 'survival' && difficulty !== 'peaceful') {
                hungerDrainT += dt * (wantSprint ? 1.8 : 0.45);
                if (hungerDrainT >= 32) {
                    hungerDrainT = 0;
                    if (hunger > 1) { hunger = Math.max(1, Number((hunger - 0.5).toFixed(2))); syncHUD(); }
                }
            }

            const inWater = world.get(Math.floor(player.x), Math.floor(player.y + 0.4), Math.floor(player.z)) === 8;
            const headInWater = world.get(Math.floor(player.x), Math.floor(player.y + 1.48), Math.floor(player.z)) === 8;

            // Underwater Oxygen Bubbles!
            if (headInWater && mode === 'survival') {
                airDrainT += dt;
                if (airDrainT >= 1.5) {
                    airDrainT = 0;
                    if (air > 0) air--;
                    else damagePlayer(0.5, '🫧 OUT OF AIR!', true);
                }
            } else {
                airDrainT = 0;
                if (air < 10) air = Math.min(10, air + dt * 6);
            }

            const onFloorNow = !flyMode && isSolidUnder(player.x, player.y - 0.07, player.z) && player.vy <= 0.1;
            player.grounded = onFloorNow;
            if (flyMode || inWater) {
                fallPeakY = player.y;
            } else if (!onFloorNow) {
                fallPeakY = Math.max(fallPeakY, player.y);
            } else {
                // Keep fallPeakY synced when calmly standing on ground
                fallPeakY = player.y;
            }

            // Walk view-bobbing & crisp Minecraft footsteps
            if (onFloorNow && mLen > 0.4) {
                walkBob += dt * (wantSprint ? 13 : 9.5);
                footstepCd -= dt;
                if (footstepCd <= 0) {
                    footstepCd = wantSprint ? 0.28 : 0.38;
                    playCraftSfx('step');
                }
            } else {
                walkBob *= Math.max(0, 1 - dt * 8);
                footstepCd = 0.08;
            }
            if (onFloorNow) coyoteTimer = 0.13;
            else coyoteTimer = Math.max(0, coyoteTimer - dt);

            const holdingJump = Boolean(keys.Space || jumpBtnHeld);
            if (holdingJump && !flyMode) jumpBufferTimer = 0.12;
            else jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

            if (flyMode) {
                let fy = 0;
                if (holdingJump) fy += 7.5;
                if (keys.ShiftLeft || keys.ShiftRight || keys.KeyC || flyDownBtnHeld) fy -= 7.5;
                player.vy = fy;
            } else if (inWater) {
                player.vy = Math.max(-2.4, player.vy - 9 * dt);
                if (holdingJump) player.vy = 4.4;
                mx *= 0.65; mz *= 0.65;
            } else {
                if (jumpBufferTimer > 0 && coyoteTimer > 0) {
                    player.vy = 8.45;
                    player.grounded = false;
                    coyoteTimer = 0;
                    jumpBufferTimer = 0;
                    playCraftSfx('jump');
                    if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
                }
                player.vy = Math.max(-26, player.vy - 22.5 * dt);
            }

            const nx = player.x + mx * dt;
            if (!playerCollides(nx, player.y, player.z)) {
                if (!sneaking || !player.grounded || isSolidUnder(nx, player.y - 0.12, player.z)) player.x = nx;
            }
            const nz = player.z + mz * dt;
            if (!playerCollides(player.x, player.y, nz)) {
                if (!sneaking || !player.grounded || isSolidUnder(player.x, player.y - 0.12, nz)) player.z = nz;
            }

            const totalDy = player.vy * dt;
            const steps = Math.max(1, Math.ceil(Math.abs(totalDy) / 0.35));
            const stepDy = totalDy / steps;
            for (let s = 0; s < steps; s++) {
                // Unlimited upward altitude when flying in Creative or God Mode!
                const ny = ((mode === 'creative' || godMode) && flyMode)
                    ? Math.max(1.001, player.y + stepDy)
                    : Math.max(1.001, Math.min(CH + 14, player.y + stepDy));
                if (!playerCollides(player.x, ny, player.z)) {
                    player.y = ny;
                } else {
                    if (player.vy < 0) {
                        const landedY = Math.floor(ny + 0.001) + 1.001;
                        const dropDist = fallPeakY - landedY;
                        player.y = landedY;
                        const underBlk = world.get(Math.floor(player.x), Math.floor(landedY - 0.15), Math.floor(player.z));
                        if (underBlk === 134 && dropDist > 1.5 && !sneaking) {
                            // Bouncy Slime Block saves you from fall damage!
                            player.vy = Math.min(13, Math.max(6.5, dropDist * 0.95));
                            player.grounded = false;
                            fallPeakY = landedY;
                            playCraftSfx('jump');
                            break;
                        }
                        // Authentic Minecraft Fall Damage (> 3.0 blocks fallen in Survival, 0 in Water/Fly/Creative/God Mode!)
                        if (!flyMode && !inWater && !godMode && mode === 'survival' && dropDist > 3.0) {
                            const fallDmg = Math.min(MAX_HEARTS, Math.round((dropDist - 3.0) * 0.5 * 2) / 2);
                            if (fallDmg >= 0.5) damagePlayer(fallDmg, '⬇️ FALL DAMAGE!');
                        }
                        fallPeakY = player.y;
                        player.grounded = true;
                        coyoteTimer = 0.13;
                    }
                    player.vy = 0;
                    break;
                }
            }

            const eyeY = player.y + (sneaking ? 1.32 : 1.52);
            // Smooth Tap-to-Place vs Hold-to-Mine promotion (NEVER mines when holding food — eats it!)
            if (tapPending && !tapPending.armedMine) {
                tapPending.holdTime += dt;
                if (tapPending.holdTime >= 0.28) {
                    if (isHoldingGodOre()) {
                        tapPending = null;
                        clearMiningCracks();
                    } else if (isHoldingFood()) {
                        tapPending = null;
                        eatHeldFood();
                    } else {
                        tapPending.armedMine = true;
                        const holdRay = screenRayDir(tapPending.pt.x, tapPending.pt.y);
                        const holdHit = raycastVoxel(world, player.x, eyeY, player.z, holdRay.x, holdRay.y, holdRay.z, 7.5);
                        if (holdHit) {
                            targetHit = holdHit;
                            mineAimPt = tapPending.pt;
                            mineBtnHeld = true;
                            handSwing = 1.0;
                            playCraftSfx('hit');
                            stepProgressiveMining(0.24);
                        }
                    }
                }
            }
            const activeRay = (mineBtnHeld && mineAimPt && document.pointerLockElement !== glCanvas)
                ? screenRayDir(mineAimPt.x, mineAimPt.y)
                : lookDir();
            targetHit = raycastVoxel(world, player.x, eyeY, player.z, activeRay.x, activeRay.y, activeRay.z, 7.5);
            if (!targetHit && mineBtnHeld && mineAimPt) {
                const centerRay = lookDir();
                targetHit = raycastVoxel(world, player.x, eyeY, player.z, centerRay.x, centerRay.y, centerRay.z, 7.5);
            }
            hoveredMob = findMobOnRay(lookDir(), 5.5);
            const mechLookHit = (godMode && !ridingMech && getAllTitanMechs().length > 0) ? raycastTitanMech(lookDir(), 84) : null;
            hoveredMechPart = mechLookHit ? mechLookHit.part : null;
            hoveredMechObj = mechLookHit ? mechLookHit.mech : null;
            const holdingMineNow = Boolean(mineBtnHeld || keys.KeyM || keys.KeyQ);
            if (holdingMineNow) {
                stepProgressiveMining(dt);
            } else if (miningProgress > 0 || miningTargetBlock || miningTargetKey) {
                // Stopping mining clears block cracks right away — zero lingering cracks!
                clearMiningCracks();
            }

            // Authentic Minecraft Water & Lava fluid leaking/flowing simulation!
            waterTickT += dt;
            lavaTickT += dt;
            const doWater = waterTickT >= 0.22;
            const lavaInterval = dimension === 'nether' ? 0.26 : 0.58;
            const doLava = lavaTickT >= lavaInterval;
            if (doWater) waterTickT = 0;
            if (doLava) lavaTickT = 0;
            if ((doWater || doLava) && world.fluidQueue && world.fluidQueue.size > 0) {
                const res = world.stepFluids(doWater, doLava, 48);
                if (res.reactions.length > 0) {
                    playCraftSfx('hiss');
                    spawnBreakParticles('#e2e8f0', 10);
                    const hasObs = res.reactions.some(r => r.toId === 16);
                    addPopup(hasObs ? '💨 Water + Lava → 🟣 Obsidian!' : '💨 Water + Lava → 🪨 Cobblestone!', '#cbd5e1');
                }
                if (res.burned && res.burned.length > 0) {
                    playCraftSfx('hiss');
                    spawnBreakParticles('#f97316', 14);
                    addPopup('🔥 Wood burned in Lava!', '#fb923c');
                }
            }

            // Stepping into a lit Nether Portal (153) or End Portal (156) warps dimensions!
            if (portalCooldown <= 0) {
                const bodyBlk = world.get(Math.floor(player.x), Math.floor(player.y + 0.5), Math.floor(player.z));
                const footBlk = world.get(Math.floor(player.x), Math.floor(player.y + 0.08), Math.floor(player.z));
                if (bodyBlk === 153 || footBlk === 153) {
                    travelToDimension(dimension === 'nether' ? 'overworld' : 'nether');
                    return;
                }
                if (bodyBlk === 156 || footBlk === 156) {
                    travelToDimension(dimension === 'end' ? 'overworld' : 'end');
                    return;
                }
            }

            checkCactusDamage();
            syncAncientCityWarden();
            updateArrows(dt);
            updateEnderProjs(dt);
            updateTitanMech(dt);
            stepMobSpawners(dt);
            updateMobs(dt);
        }

        // ---------------------------------------------------------------------
        // 10. GPU-ACCELERATED WEBGL2/WEBGL1 3D RENDERING (VAOs + FRUSTUM CULL + ZERO-GC STREAMING)
        // ---------------------------------------------------------------------
        function ensureDynCapacity(extraFloats) {
            const needed = dynFloatLen + extraFloats;
            if (needed <= dynArr.length) return;
            let cap = dynArr.length;
            while (cap < needed) cap *= 2;
            const grown = new Float32Array(cap);
            grown.set(dynArr.subarray(0, dynFloatLen));
            dynArr = grown;
        }
        function ensureWireCapacity(extraFloats) {
            const needed = wireFloatLen + extraFloats;
            if (needed <= wireArr.length) return;
            let cap = wireArr.length;
            while (cap < needed) cap *= 2;
            const grown = new Float32Array(cap);
            grown.set(wireArr.subarray(0, wireFloatLen));
            wireArr = grown;
        }
        const wireStream = {
            push(x0, y0, z0, r0, g0, b0, x1, y1, z1, r1, g1, b1) {
                ensureWireCapacity(12);
                const o = wireFloatLen;
                wireArr[o] = x0; wireArr[o + 1] = y0; wireArr[o + 2] = z0;
                wireArr[o + 3] = r0; wireArr[o + 4] = g0; wireArr[o + 5] = b0;
                wireArr[o + 6] = x1; wireArr[o + 7] = y1; wireArr[o + 8] = z1;
                wireArr[o + 9] = r1; wireArr[o + 10] = g1; wireArr[o + 11] = b1;
                wireFloatLen = o + 12;
            }
        };

        // Zero-allocation axis-aligned 3D box emitter (writes 36 vertices = 216 floats straight into dynArr!)
        function pushBox(_arr, x, y, z, sx, sy, sz, col) {
            ensureDynCapacity(216);
            const buf = dynArr;
            let o = dynFloatLen;
            const x0 = x, x1 = x + sx, y0 = y, y1 = y + sy, z0 = z, z1 = z + sz;
            const r = col[0], g = col[1], b = col[2];
            const emitFace = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, shade) => {
                const rr = r * shade, gg = g * shade, bb = b * shade;
                buf[o++] = ax; buf[o++] = ay; buf[o++] = az; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = bx; buf[o++] = by; buf[o++] = bz; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = cx; buf[o++] = cy; buf[o++] = cz; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = ax; buf[o++] = ay; buf[o++] = az; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = cx; buf[o++] = cy; buf[o++] = cz; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = dx; buf[o++] = dy; buf[o++] = dz; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
            };
            emitFace(x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0, 1.0);
            emitFace(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, 0.6);
            emitFace(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0.9);
            emitFace(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0, 0.75);
            emitFace(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1, 0.82);
            emitFace(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, 0.78);
            dynFloatLen = o;
        }

        // Zero-allocation local-space rotated 3D box emitter (eliminates ~73 heap allocations per box!)
        function pushLocalBox(_arr, cx, cy, cz, yaw, lx, ly, lz, sx, sy, sz, col) {
            ensureDynCapacity(216);
            const buf = dynArr;
            let o = dynFloatLen;
            const s = Math.sin(yaw), c = Math.cos(yaw);
            const x0 = lx, x1 = lx + sx, y0 = cy + ly, y1 = cy + ly + sy, z0 = lz, z1 = lz + sz;
            // Precompute the 4 rotated XZ corners once (8 floats instead of 36 object allocations!)
            const p00x = cx + x0 * c + z0 * s, p00z = cz - x0 * s + z0 * c;
            const p10x = cx + x1 * c + z0 * s, p10z = cz - x1 * s + z0 * c;
            const p11x = cx + x1 * c + z1 * s, p11z = cz - x1 * s + z1 * c;
            const p01x = cx + x0 * c + z1 * s, p01z = cz - x0 * s + z1 * c;
            const r = col[0], g = col[1], b = col[2];
            const emitFace = (ax, ay, az, bx, by, bz, dx2, dy2, dz2, ex, ey, ez, shade) => {
                const rr = r * shade, gg = g * shade, bb = b * shade;
                buf[o++] = ax; buf[o++] = ay; buf[o++] = az; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = bx; buf[o++] = by; buf[o++] = bz; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = dx2; buf[o++] = dy2; buf[o++] = dz2; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = ax; buf[o++] = ay; buf[o++] = az; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = dx2; buf[o++] = dy2; buf[o++] = dz2; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
                buf[o++] = ex; buf[o++] = ey; buf[o++] = ez; buf[o++] = rr; buf[o++] = gg; buf[o++] = bb;
            };
            emitFace(p01x, y1, p01z, p11x, y1, p11z, p10x, y1, p10z, p00x, y1, p00z, 1.0);
            emitFace(p00x, y0, p00z, p10x, y0, p10z, p11x, y0, p11z, p01x, y0, p01z, 0.6);
            emitFace(p01x, y0, p01z, p11x, y0, p11z, p11x, y1, p11z, p01x, y1, p01z, 0.95);
            emitFace(p10x, y0, p10z, p00x, y0, p00z, p00x, y1, p00z, p10x, y1, p10z, 0.74);
            emitFace(p11x, y0, p11z, p10x, y0, p10z, p10x, y1, p10z, p11x, y1, p11z, 0.84);
            emitFace(p00x, y0, p00z, p01x, y0, p01z, p01x, y1, p01z, p00x, y1, p00z, 0.78);
            dynFloatLen = o;
        }

        // Gribb-Hartmann exact 6-plane View-Projection frustum extraction & AABB culling
        function extractFrustumPlanes(proj, view, outVP, planes) {
            for (let col = 0; col < 4; col++) {
                const v0 = view[col * 4], v1 = view[col * 4 + 1], v2 = view[col * 4 + 2], v3 = view[col * 4 + 3];
                for (let row = 0; row < 4; row++) {
                    outVP[col * 4 + row] = proj[row] * v0 + proj[4 + row] * v1 + proj[8 + row] * v2 + proj[12 + row] * v3;
                }
            }
            const m = outVP;
            // Left, Right, Bottom, Top, Near, Far
            planes[0] = m[3] + m[0];  planes[1] = m[7] + m[4];  planes[2] = m[11] + m[8];  planes[3] = m[15] + m[12];
            planes[4] = m[3] - m[0];  planes[5] = m[7] - m[4];  planes[6] = m[11] - m[8];  planes[7] = m[15] - m[12];
            planes[8] = m[3] + m[1];  planes[9] = m[7] + m[5];  planes[10] = m[11] + m[9]; planes[11] = m[15] + m[13];
            planes[12] = m[3] - m[1]; planes[13] = m[7] - m[5]; planes[14] = m[11] - m[9]; planes[15] = m[15] - m[13];
            planes[16] = m[3] + m[2]; planes[17] = m[7] + m[6]; planes[18] = m[11] + m[10]; planes[19] = m[15] + m[14];
            planes[20] = m[3] - m[2]; planes[21] = m[7] - m[6]; planes[22] = m[11] - m[10]; planes[23] = m[15] - m[14];
        }
        function isChunkInFrustum(planes, x0, y0, z0, x1, y1, z1) {
            for (let i = 0; i < 24; i += 4) {
                const a = planes[i], b = planes[i + 1], c = planes[i + 2], d = planes[i + 3];
                const px = a >= 0 ? x1 : x0;
                const py = b >= 0 ? y1 : y0;
                const pz = c >= 0 ? z1 : z0;
                if (a * px + b * py + c * pz + d < 0) return false;
            }
            return true;
        }

        // Draw expressive normal OR hilarious goofy/dumb 3D faces onto the +Z front of any mob head!
        function pushAnimalFace(arr, cx, cy, cz, yaw, faceZ, headY, headH, faceType, isZombie) {
            const fs = Math.max(0.6, headH / 0.44); // scale features with the head (horror animals are 2-2.6x!)
            const midY0 = headY + headH * 0.56;
            const B = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(arr, cx, cy, cz, yaw, lx * fs, midY0 + (ly - midY0) * fs, faceZ + (lz - faceZ) * fs, sx * fs, sy * fs, sz * fs, col);
            const WHT = [0.98, 0.99, 1.0], BLK = [0.06, 0.06, 0.09], PNK = [0.98, 0.35, 0.56], RED = [0.92, 0.14, 0.18];
            const midY = headY + headH * 0.56;
            if (isZombie) {
                B(-0.18, midY, faceZ, 0.12, 0.09, 0.03, BLK);
                B( 0.06, midY, faceZ, 0.12, 0.09, 0.03, BLK);
                B(-0.14, midY + 0.02, faceZ + 0.015, 0.05, 0.05, 0.02, RED);
                B( 0.09, midY + 0.02, faceZ + 0.015, 0.05, 0.05, 0.02, RED);
                B(-0.11, headY + 0.08, faceZ, 0.22, 0.07, 0.03, [0.10, 0.28, 0.14]);
                return;
            }
            if (faceType === 'horror') {
                // ☠️ Horror animal face: glowing red eyes, angry black brows & a jagged fanged snarl!
                B(-0.18, midY, faceZ, 0.15, 0.12, 0.03, RED);
                B( 0.06, midY, faceZ, 0.15, 0.12, 0.03, RED);
                B(-0.24, midY + 0.13, faceZ, 0.20, 0.05, 0.03, BLK);
                B( 0.10, midY + 0.13, faceZ, 0.20, 0.05, 0.03, BLK);
                B(-0.13, headY + 0.06, faceZ, 0.26, 0.09, 0.03, [0.28, 0.04, 0.06]);
                B(-0.10, headY + 0.10, faceZ + 0.01, 0.05, 0.09, 0.02, WHT);
                B( 0.02, headY + 0.10, faceZ + 0.01, 0.05, 0.09, 0.02, WHT);
                B(-0.04, headY + 0.10, faceZ + 0.01, 0.05, 0.09, 0.02, WHT);
            } else if (faceType === 'derp_cross') {
                // Cross-eyed derp + giant floppy pink tongue sticking out!
                B(-0.19, midY - 0.02, faceZ, 0.15, 0.14, 0.03, WHT);
                B( 0.04, midY - 0.02, faceZ, 0.15, 0.14, 0.03, WHT);
                B(-0.09, midY + 0.01, faceZ + 0.02, 0.06, 0.07, 0.02, BLK); // pupils slammed inward!
                B( 0.03, midY + 0.01, faceZ + 0.02, 0.06, 0.07, 0.02, BLK);
                B(-0.08, headY + 0.04, faceZ, 0.16, 0.05, 0.03, BLK);       // open dumb grin
                B( 0.01, headY - 0.04, faceZ + 0.02, 0.09, 0.11, 0.04, PNK);// giant pink floppy tongue!
            } else if (faceType === 'derp_wide') {
                // Wall-eyed lopsided chameleon eyes (one way UP-left, one way DOWN-right!) + single buck tooth!
                B(-0.20, midY + 0.04, faceZ, 0.14, 0.14, 0.03, WHT);
                B(-0.19, midY + 0.09, faceZ + 0.02, 0.06, 0.06, 0.02, BLK);
                B( 0.06, midY - 0.06, faceZ, 0.15, 0.15, 0.03, WHT);
                B( 0.14, midY - 0.04, faceZ + 0.02, 0.06, 0.06, 0.02, BLK);
                B(-0.10, headY + 0.05, faceZ, 0.20, 0.05, 0.03, BLK);
                B(-0.03, headY + 0.01, faceZ + 0.02, 0.06, 0.07, 0.03, WHT); // goofy single buck tooth!
            } else if (faceType === 'derp_shock') {
                // Tiny uneven dot eyes + huge O-shaped shocked dumb mouth + silly unibrow!
                B(-0.16, midY + 0.03, faceZ, 0.11, 0.11, 0.03, WHT);
                B( 0.06, midY + 0.01, faceZ, 0.12, 0.12, 0.03, WHT);
                B(-0.12, midY + 0.06, faceZ + 0.02, 0.04, 0.04, 0.02, BLK);
                B( 0.10, midY + 0.04, faceZ + 0.02, 0.04, 0.04, 0.02, BLK);
                B(-0.15, midY + 0.15, faceZ + 0.01, 0.30, 0.04, 0.02, [0.18, 0.14, 0.12]); // unibrow!
                B(-0.07, headY + 0.03, faceZ, 0.14, 0.13, 0.03, BLK); // giant O mouth
                B(-0.04, headY + 0.06, faceZ + 0.02, 0.08, 0.05, 0.02, PNK);
            } else if (faceType === 'derp_blep') {
                // One HUGE googly eye + one tiny squint eye + sideways pink blep!
                B(-0.20, midY - 0.02, faceZ, 0.17, 0.17, 0.03, WHT);
                B(-0.13, midY + 0.04, faceZ + 0.02, 0.06, 0.06, 0.02, BLK);
                B( 0.08, midY + 0.03, faceZ, 0.10, 0.05, 0.03, BLK);         // squinty right eye
                B(-0.05, headY + 0.02, faceZ + 0.02, 0.11, 0.08, 0.05, PNK); // cheeky blep tongue!
            } else {
                // Cute classic Minecraft wide-set eyes!
                B(-0.19, midY, faceZ, 0.13, 0.10, 0.03, WHT);
                B( 0.06, midY, faceZ, 0.13, 0.10, 0.03, WHT);
                B(-0.19, midY, faceZ + 0.02, 0.06, 0.09, 0.02, BLK);
                B( 0.13, midY, faceZ + 0.02, 0.06, 0.09, 0.02, BLK);
            }
        }

        // Progressive 3D Block Cracks (10 escalating break stages rendered directly onto all 6 faces!)
        const CRACK_SEGS = [
            // Stage 1: tiny center fracture
            [0.44, 0.48, 0.56, 0.54], [0.50, 0.44, 0.52, 0.58],
            // Stage 2: first fork
            [0.56, 0.54, 0.66, 0.45], [0.44, 0.48, 0.34, 0.57],
            // Stage 3: vertical crack
            [0.50, 0.44, 0.45, 0.28], [0.52, 0.58, 0.58, 0.72],
            // Stage 4: side branches
            [0.66, 0.45, 0.78, 0.52], [0.34, 0.57, 0.22, 0.46],
            // Stage 5: upper-left & lower-right spiderweb
            [0.45, 0.28, 0.28, 0.20], [0.58, 0.72, 0.76, 0.80],
            // Stage 6: cross fractures
            [0.66, 0.45, 0.70, 0.24], [0.34, 0.57, 0.30, 0.78],
            // Stage 7: near edges
            [0.28, 0.20, 0.10, 0.14], [0.76, 0.80, 0.90, 0.86],
            // Stage 8: diagonal shatter
            [0.78, 0.52, 0.92, 0.42], [0.22, 0.46, 0.08, 0.58],
            // Stage 9: opposite corners
            [0.70, 0.24, 0.88, 0.12], [0.30, 0.78, 0.12, 0.88],
            // Stage 10: full shattered cross-web right before break!
            [0.28, 0.20, 0.48, 0.08], [0.76, 0.80, 0.52, 0.92], [0.22, 0.46, 0.14, 0.26], [0.78, 0.52, 0.86, 0.74]
        ];

        function pushBlockCracks(wireArr, b, progress) {
            const stage = Math.min(10, Math.ceil(progress * 10));
            const count = Math.min(CRACK_SEGS.length, stage * 2 + (stage === 10 ? 2 : 0));
            const e = 0.013;
            const cCol = [0.05, 0.05, 0.07];
            const addFaceSeg = (u0, v0, u1, v1) => {
                // Map (u,v) onto all 6 faces of block (b.x, b.y, b.z)
                const faces = [
                    [[b.x + u0, b.y + 1 + e, b.z + v0], [b.x + u1, b.y + 1 + e, b.z + v1]], // +Y top
                    [[b.x + u0, b.y - e,     b.z + v0], [b.x + u1, b.y - e,     b.z + v1]], // -Y bot
                    [[b.x + u0, b.y + v0, b.z + 1 + e], [b.x + u1, b.y + v1, b.z + 1 + e]], // +Z front
                    [[b.x + u0, b.y + v0, b.z - e],     [b.x + u1, b.y + v1, b.z - e]],     // -Z back
                    [[b.x + 1 + e, b.y + v0, b.z + u0], [b.x + 1 + e, b.y + v1, b.z + u1]], // +X right
                    [[b.x - e,     b.y + v0, b.z + u0], [b.x - e,     b.y + v1, b.z + u1]]  // -X left
                ];
                for (const [p0, p1] of faces) {
                    wireArr.push(p0[0], p0[1], p0[2], cCol[0], cCol[1], cCol[2], p1[0], p1[1], p1[2], cCol[0], cCol[1], cCol[2]);
                }
            };
            for (let i = 0; i < count; i++) {
                const [u0, v0, u1, v1] = CRACK_SEGS[i];
                addFaceSeg(u0, v0, u1, v1);
                // Thicken cracks visually at stage >= 5 with a parallel offset fracture line!
                if (stage >= 5) addFaceSeg(u0 + 0.014, v0 - 0.012, u1 + 0.014, v1 - 0.012);
            }
        }

        function render3D() {
            if (!gl || gpuContextLost || !wLoc || !cLoc) return;
            const skyState = getSkyState(dayPhase);
            let sky, skyLight;
            if (dimension === 'nether') {
                sky = [0.24, 0.05, 0.05];
                skyLight = 0.78;
            } else if (dimension === 'end') {
                sky = [0.06, 0.03, 0.13];
                skyLight = 0.82;
            } else {
                const undergroundDark = Math.max(0, Math.min(1, (48 - player.y) / 26));
                const baseSky = skyState.sky;
                if (hauntedMode) {
                    // ☠️🏰 Dark blood-violet gothic horror-movie sky with a smooth, infrequent lightning swell (never a strobe!)
                    const flashH = Math.pow(Math.max(0, Math.sin(elapsed * 0.43)), 24) * 0.16;
                    sky = [
                        Math.min(1, (baseSky[0] * 0.26 + 0.09 + flashH) * (1 - undergroundDark * 0.85)),
                        Math.min(1, (baseSky[1] * 0.12 + 0.015 + flashH * 0.5) * (1 - undergroundDark * 0.85)),
                        Math.min(1, (baseSky[2] * 0.34 + 0.11 + flashH * 0.8) * (1 - undergroundDark * 0.85))
                    ];
                    skyLight = Math.min(skyState.light, 0.44 + flashH * 0.5);
                } else {
                    sky = [
                        baseSky[0] * (1 - undergroundDark * 0.85),
                        baseSky[1] * (1 - undergroundDark * 0.85),
                        baseSky[2] * (1 - undergroundDark * 0.85)
                    ];
                    skyLight = skyState.light;
                }
            }

            gl.viewport(0, 0, glCanvas.width, glCanvas.height);
            gl.clearColor(sky[0], sky[1], sky[2], 1.0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode && active);
            const bobY = active ? Math.abs(Math.sin(walkBob)) * 0.055 : 0;
            const shakeMag = cameraShake > 0.03 ? Math.min(cameraShake, 1.25) * 0.30 : 0;
            const shX = shakeMag ? Math.sin(elapsed * 58) * shakeMag : 0;
            const shY = shakeMag ? Math.cos(elapsed * 73) * shakeMag * 0.7 : 0;
            const farClip = godMode ? Math.max(280.0, player.y * 2.0 + 210.0) : (hauntedMode ? Math.max(220.0, player.y * 1.9 + 150.0) : Math.max(125.0, player.y * 1.8 + 115.0));
            const proj = mat4Perspective(fovCur * Math.PI / 180, glCanvas.width / glCanvas.height, 0.12, farClip);
            const view = mat4ViewFPS(player.x + shX, player.y + (sneaking ? 1.32 : 1.52) + bobY + shY, player.z, player.yaw, player.pitch);
            extractFrustumPlanes(proj, view, vpMat16, frustumPlanes24);

            fogVec3[0] = sky[0]; fogVec3[1] = sky[1]; fogVec3[2] = sky[2];
            gl.useProgram(worldProg);
            gl.uniformMatrix4fv(wLoc.uProj, false, proj);
            gl.uniformMatrix4fv(wLoc.uView, false, view);
            gl.uniform3fv(wLoc.uFog, fogVec3);
            gl.uniform1f(wLoc.uSkyLight, skyLight);
            gl.uniform1f(wLoc.uFogFar, godMode ? Math.max(140.0, player.y + 90.0) : (hauntedMode ? Math.max(115.0, player.y + 68.0) : Math.max(54.0, player.y + 42.0)));
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, atlasTex);
            gl.uniform1i(wLoc.uAtlas, 0);

            if (!vaoEnabled) {
                gl.enableVertexAttribArray(wLoc.aPos);
                gl.enableVertexAttribArray(wLoc.aUv);
                gl.enableVertexAttribArray(wLoc.aLight);
            }

            // Prioritize dirty chunks closest to the player with a strict 4.0ms per-frame GPU upload budget for lag-free 60fps missiles!
            const dirtyList = [];
            for (const ch of world.chunks.values()) {
                if (ch.dirty) dirtyList.push(ch);
            }
            if (dirtyList.length > 0) {
                const pcx = Math.floor(player.x / CS), pcz = Math.floor(player.z / CS);
                dirtyList.sort((a, b) => ((a.cx - pcx) ** 2 + (a.cz - pcz) ** 2) - ((b.cx - pcx) ** 2 + (b.cz - pcz) ** 2));
                const tUp0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : 0;
                let uploaded = 0;
                for (let di = 0; di < dirtyList.length && uploaded < 6; di++) {
                    const ch = dirtyList[di];
                    uploadChunkToGpu(ch, buildChunkMesh(world, ch));
                    uploaded++;
                    if (uploaded >= 2 && tUp0 && (performance.now() - tUp0) > 4.0) break;
                }
            }
            // Draw ONLY visible chunks inside the 6-plane camera frustum (skips ~70% off-screen GPU work!)
            let drawn = 0, culled = 0;
            for (const ch of world.chunks.values()) {
                if (!ch.vbo || ch.vertCount <= 0) continue;
                const bx0 = ch.cx * CS, bz0 = ch.cz * CS;
                const by0 = (typeof ch.minY === 'number') ? ch.minY : 0;
                const by1 = (typeof ch.maxY === 'number') ? ch.maxY : CH;
                if (!isChunkInFrustum(frustumPlanes24, bx0, by0, bz0, bx0 + CS, by1, bz0 + CS)) {
                    culled++;
                    continue;
                }
                if (vaoEnabled && ch.vao) {
                    bindGpuVao(ch.vao);
                } else {
                    gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
                    gl.vertexAttribPointer(wLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                    gl.vertexAttribPointer(wLoc.aUv, 2, gl.FLOAT, false, 24, 12);
                    gl.vertexAttribPointer(wLoc.aLight, 1, gl.FLOAT, false, 24, 20);
                }
                gl.drawArrays(gl.TRIANGLES, 0, ch.vertCount);
                drawn++;
            }
            if (vaoEnabled) bindGpuVao(null);
            lastChunksDrawn = drawn;
            lastChunksCulled = culled;

            // Dynamic Orbiting Sun, Moon, Twinkling Stars, Sunset Clouds, Primed TNT & 3D Mobs (zero-GC typed stream!)
            dynFloatLen = 0;
            const dynVerts = null;
            if (dimension === 'overworld') {
                const orbitAng = (dayPhase - 0.22) * Math.PI * 2;
                const sunH = Math.cos(orbitAng);
                const sunSide = Math.sin(orbitAng);
                if (sunH > -0.25) {
                    const warm = Math.max(0, Math.min(1, (0.45 - sunH) / 0.55));
                    const sunCol = [1.0, 0.96 - warm * 0.42, 0.58 - warm * 0.44];
                    pushBox(dynVerts, player.x + sunSide * 44, player.y + 8 + sunH * 42, player.z - 34, 6.2, 6.2, 6.2, sunCol);
                }
                const moonH = -sunH;
                if (moonH > -0.25) {
                    pushBox(dynVerts, player.x - sunSide * 44, player.y + 8 + moonH * 42, player.z - 34, 5.4, 5.4, 5.4, [0.92, 0.96, 1.0]);
                }
                if (skyState.nightFactor > 0.35) {
                    const starB = Math.min(1, (skyState.nightFactor - 0.35) / 0.45);
                    for (let s = 0; s < 14; s++) {
                        const tw = 0.7 + 0.3 * Math.sin(elapsed * 2.4 + s * 1.9);
                        const sc = [0.92 * starB * tw, 0.95 * starB * tw, 1.0 * starB * tw];
                        const sx = player.x + Math.sin(s * 2.39) * 46;
                        const sz = player.z + Math.cos(s * 1.73) * 46;
                        const sy = player.y + 34 + (s % 4) * 5;
                        pushBox(dynVerts, sx, sy, sz, 0.65, 0.65, 0.65, sc);
                    }
                }
                // Hide clouds while riding the Mech so clouds NEVER block your cockpit sight!
                if (!ridingMech) {
                    const cCol = skyState.cloud;
                    for (let c = 0; c < 7; c++) {
                        const cx = player.x - 36 + (((c * 13 + elapsed * 0.5) % 72) + 72) % 72;
                        const cz = player.z - 36 + ((c * 11) % 72);
                        pushBox(dynVerts, cx, CLOUD_Y + (c % 3) * 2, cz, 6.5, 1.0, 3.8, cCol);
                    }
                }
            } else if (dimension === 'end') {
                // Cosmic glowing purple-cyan void stars in The End!
                for (let s = 0; s < 20; s++) {
                    const tw = 0.65 + 0.35 * Math.sin(elapsed * 3 + s * 1.7);
                    const sc = s % 2 === 0 ? [0.76 * tw, 0.48 * tw, 0.98 * tw] : [0.42 * tw, 0.92 * tw, 0.98 * tw];
                    pushBox(dynVerts, player.x + Math.sin(s * 2.13) * 48, player.y + 18 + (s % 5) * 6, player.z + Math.cos(s * 1.61) * 48, 0.75, 0.75, 0.75, sc);
                }
            }
            // Primed TNT blocks pulsing white/crimson & swelling right before KABOOM!
            for (const t of primedTnts) {
                const flash = Math.floor(t.fuse * 10) % 2 === 0;
                const swell = 1.0 + Math.max(0, 0.4 - t.fuse) * 0.45;
                const col = flash ? [1.0, 1.0, 1.0] : [0.92, 0.18, 0.18];
                pushBox(dynVerts, t.x - 0.5 * swell, t.y - 0.5 * swell, t.z - 0.5 * swell, swell, swell, swell, col);
            }
            // 3D Flying Arrows, Blaze Fireballs, Wither Skulls & Warden Sonic Booms!
            for (const ar of arrows) {
                if (ar.owner === 'blaze') {
                    pushBox(dynVerts, ar.x - 0.18, ar.y - 0.18, ar.z - 0.18, 0.36, 0.36, 0.36, [0.98, 0.44, 0.08]);
                    pushBox(dynVerts, ar.x - 0.10, ar.y - 0.10, ar.z - 0.10, 0.20, 0.20, 0.20, [1.0, 0.94, 0.38]);
                } else if (ar.owner === 'wither') {
                    pushBox(dynVerts, ar.x - 0.22, ar.y - 0.22, ar.z - 0.22, 0.44, 0.44, 0.44, [0.14, 0.12, 0.18]);
                    pushBox(dynVerts, ar.x - 0.12, ar.y - 0.12, ar.z - 0.12, 0.24, 0.24, 0.24, [0.76, 0.36, 0.98]);
                } else if (ar.owner === 'warden') {
                    pushBox(dynVerts, ar.x - 0.30, ar.y - 0.30, ar.z - 0.30, 0.60, 0.60, 0.60, [0.10, 0.86, 0.96]);
                    pushBox(dynVerts, ar.x - 0.16, ar.y - 0.16, ar.z - 0.16, 0.32, 0.32, 0.32, [0.90, 1.0, 1.0]);
                } else {
                    const aCol = ar.owner === 'player' ? [0.98, 0.88, 0.32] : [0.95, 0.96, 1.0];
                    pushBox(dynVerts, ar.x - 0.07, ar.y - 0.07, ar.z - 0.07, 0.14, 0.14, 0.14, aCol);
                }
            }
            // 3D Flying Ender Pearls & Glowing Eyes of Ender!
            for (const ep of enderProjs) {
                const outer = ep.kind === 'eye_ender' ? [0.16, 0.90, 0.44] : [0.08, 0.58, 0.46];
                const core = ep.kind === 'eye_ender' ? [0.85, 1.0, 0.52] : [0.68, 0.34, 0.98];
                pushBox(dynVerts, ep.x - 0.17, ep.y - 0.17, ep.z - 0.17, 0.34, 0.34, 0.34, outer);
                pushBox(dynVerts, ep.x - 0.09, ep.y - 0.09, ep.z - 0.09, 0.18, 0.18, 0.18, core);
            }
            // 👥 3D ONLINE MULTIPLAYER FRIEND AVATARS (Host & 2P-4P Guests see each other live in 3D!)
            if (onlineActive) {
                const palCols = [[0.22, 0.74, 0.97], [0.98, 0.45, 0.14], [0.24, 0.86, 0.48], [0.76, 0.36, 0.98]];
                for (const sk of Object.keys(remotePlayers)) {
                    const rp = remotePlayers[sk];
                    if (!rp || Number(sk) === onlineSlot) continue;
                    const shirt = palCols[Number(sk) % palCols.length];
                    const skin = [0.95, 0.78, 0.64];
                    const pants = [0.16, 0.24, 0.44];
                    const R = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(dynVerts, rp.x, rp.y, rp.z, (rp.yaw || 0) + Math.PI, lx, ly, lz, sx, sy, sz, col);
                    const stride = Math.sin(elapsed * 7 + Number(sk) * 2) * 0.12;
                    R(-0.22, 0.00, -0.10 + stride, 0.20, 0.68, 0.20, pants);  // left leg
                    R( 0.02, 0.00, -0.10 - stride, 0.20, 0.68, 0.20, pants);  // right leg
                    R(-0.26, 0.68, -0.15, 0.52, 0.68, 0.30, shirt);           // torso
                    R(-0.46, 0.70, -0.10 - stride, 0.20, 0.62, 0.20, shirt);  // left arm
                    R( 0.26, 0.70, -0.10 + stride, 0.20, 0.62, 0.20, shirt);  // right arm
                    R(-0.24, 1.36, -0.24, 0.48, 0.48, 0.48, skin);            // head
                    R(-0.25, 1.72, -0.25, 0.50, 0.14, 0.50, [0.18, 0.12, 0.08]); // hair cap
                    R(-0.14, 1.54,  0.23, 0.08, 0.07, 0.04, [0.10, 0.12, 0.18]); // eyes
                    R( 0.06, 1.54,  0.23, 0.08, 0.07, 0.04, [0.10, 0.12, 0.18]);
                    // Bright floating player marker beacon above friend's head so you can spot them across biomes!
                    pushBox(dynVerts, rp.x - 0.16, rp.y + 2.15 + Math.sin(elapsed * 4) * 0.12, rp.z - 0.16, 0.32, 0.32, 0.32, shirt);
                }
            }
            // 🤖⚡ ULTRA-GIGANTIC CLOUD-REACHING GOD MODE TITAN MECH FAMILY (FOLLOWER + WILD/MATE + GROWING BABY MECH!)
            if (godMode) {
                const allMechs = getAllTitanMechs();
                // Helper: Ultra-realistic multi-layer flickering jetpack & foot thruster flame cone + falling sparks/embers!
                const pushRealisticFlame = (M, cx, topY, cz, w, len, seedOff, cyanBoost) => {
                    const f1 = 0.88 + 0.16 * Math.sin(elapsed * 31.0 + seedOff) + 0.08 * Math.cos(elapsed * 49.0 + seedOff * 1.7);
                    const swayX = Math.sin(elapsed * 27.0 + seedOff * 2.1) * (w * 0.16);
                    const swayZ = Math.cos(elapsed * 23.0 + seedOff * 1.3) * (w * 0.14);
                    const L = Math.max(2.2, len * f1);
                    // 1) Blinding white-hot nozzle core (0..34%)
                    const h0 = L * 0.34, w0 = w * 0.56;
                    M(cx - w0 * 0.5, topY - h0, cz - w0 * 0.5, w0, h0, w0, cyanBoost ? [0.92, 1.0, 1.0] : [1.0, 0.99, 0.90]);
                    // 2) Electric yellow-gold (or hyper-cyan) inner cone (15..64%)
                    const h1 = L * 0.52, w1 = w * 0.82;
                    M(cx - w1 * 0.5 + swayX * 0.35, topY - L * 0.12 - h1, cz - w1 * 0.5 + swayZ * 0.35, w1, h1, w1, cyanBoost ? [0.22, 0.96, 1.0] : [1.0, 0.88, 0.20]);
                    // 3) Blazing tangerine-orange mid plume (34..86%)
                    const h2 = L * 0.52, w2 = w * 0.96;
                    M(cx - w2 * 0.5 + swayX * 0.72, topY - L * 0.34 - h2, cz - w2 * 0.5 + swayZ * 0.72, w2, h2, w2, cyanBoost ? [0.98, 0.62, 0.14] : [1.0, 0.46, 0.06]);
                    // 4) Flickering deep-crimson outer flame tongue tips (68..100%)
                    const h3 = L * 0.34, w3 = w * 0.54;
                    M(cx - w3 * 0.5 + swayX * 1.15, topY - L * 0.66 - h3, cz - w3 * 0.5 + swayZ * 1.15, w3, h3, w3, [0.88, 0.14, 0.04]);
                    // 5) Animated falling hot fire sparks & glowing embers trailing beneath the flame!
                    for (let e = 0; e < 5; e++) {
                        const ph = ((elapsed * 4.4 + e * 0.21 + seedOff * 0.37) % 1 + 1) % 1;
                        const ex = cx + Math.sin(seedOff + e * 2.7 + elapsed * 7.0) * (w * (0.28 + ph * 0.65));
                        const ez = cz + Math.cos(seedOff + e * 3.1 + elapsed * 6.0) * (w * (0.28 + ph * 0.65));
                        const ey = topY - L * (0.52 + ph * 0.95);
                        const es = w * (0.34 - ph * 0.20);
                        const eCol = ph < 0.35 ? [1.0, 0.92, 0.34] : (ph < 0.72 ? [1.0, 0.48, 0.08] : [0.76, 0.14, 0.05]);
                        M(ex - es * 0.5, ey, ez - es * 0.5, es, es * 1.25, es, eCol);
                    }
                };

                for (let mi = 0; mi < allMechs.length; mi++) {
                    const tm = allMechs[mi];
                    // First-person cockpit view: hide ONLY the currently ridden Mech's opaque body so looking down is unobstructed AND the other 2 Mechs stay visible!
                    if (ridingMech && tm === riddenMech) continue;
                    const sc = getMechScale(tm); // Follower/Wild = 1.0+ (70+ blocks); Baby scales 0.22 -> 1.0 as it grows!
                    const sitSquash = tm.sitting ? 0.84 : 1.0; // 🪑 sitting Mechs crouch down low!
                    const M = (lx, ly, lz, sx, sy, sz, col) => {
                        const sq = (tm.sitting && ly >= 20) ? sitSquash : 1.0;
                        return pushLocalBox(dynVerts, tm.x, tm.y, tm.z, tm.yaw, lx * sc, ly * sq * sc, lz * sc, sx * sc, sy * sq * sc, sz * sc, col);
                    };
                    const pulse = 0.84 + 0.16 * Math.sin(elapsed * 6.0 + mi);
                    const hurtM = (tm.hurt || 0) > 0;
                    const stepL = tm.flying ? -2.2 : Math.sin(tm.stride || 0) * 1.4;
                    const stepR = tm.flying ? -2.2 : -stepL;
                    const swing = (tm.armSwing || 0) * 4.5;
                    const isWild = tm.role === 'wild' || tm.role === 'mate';
                    const isBaby = tm.role === 'baby';
                    const STEEL   = hurtM ? [0.98, 0.28, 0.28] : (isBaby ? [0.22, 0.28, 0.38] : [0.18, 0.22, 0.30]);
                    const DARK    = hurtM ? [0.72, 0.16, 0.18] : [0.09, 0.11, 0.17];
                    const COBALT  = hurtM ? [1.0, 0.32, 0.32] : (isWild ? [0.46, 0.16, 0.76] : (isBaby ? [0.12, 0.62, 0.92] : [0.12, 0.34, 0.78]));
                    const GOLD    = opMode ? [1.0, 0.88, 0.24] : (isBaby ? [0.98, 0.72, 0.86] : [0.98, 0.78, 0.16]);
                    const opHue = (elapsed * 3.5 + mi) % 6;
                    const opPrism = [0.55 + 0.45 * Math.sin(opHue), 0.55 + 0.45 * Math.sin(opHue + 2.09), 0.55 + 0.45 * Math.sin(opHue + 4.18)];
                    const CYAN    = opMode ? opPrism : (isWild ? [0.92 * pulse, 0.36 * pulse, 1.0] : [0.12 * pulse, 0.92 * pulse, 1.0]);
                    const WHITE   = [0.96, 0.99, 1.0];
                    const CRIMSON = [0.98, 0.18, 0.26];
                    const PLASMA  = [0.98, 0.56, 0.12];

                    // 1) Massive Armored Mecha Feet & Hydraulic Ankle Pistons (y = 0..5)
                    M(-9.5, 0, -4.5 + stepL, 7.0, 4.0, 10.5, DARK);
                    M( 2.5, 0, -4.5 + stepR, 7.0, 4.0, 10.5, DARK);
                    M(-9.0, 1.2, 5.2 + stepL, 6.0, 2.2, 1.4, GOLD);
                    M( 3.0, 1.2, 5.2 + stepR, 6.0, 2.2, 1.4, GOLD);
                    M(-8.0, 3.8, -2.5 + stepL, 4.2, 2.5, 4.8, STEEL);
                    M( 3.8, 3.8, -2.5 + stepR, 4.2, 2.5, 4.8, STEEL);
                    // Glowing thruster nozzle rings under each foot!
                    M(-7.8, -0.5, -1.8 + stepL, 3.6, 0.8, 4.2, DARK);
                    M( 4.2, -0.5, -1.8 + stepR, 3.6, 0.8, 4.2, DARK);

                    // 2) Colossal Armored Legs + Glowing Knee Reactors (y = 6..27)
                    M(-8.6, 6.0, -3.2 + stepL * 0.7, 5.4, 10.5, 6.4, COBALT);
                    M( 3.2, 6.0, -3.2 + stepR * 0.7, 5.4, 10.5, 6.4, COBALT);
                    M(-9.0, 15.5, 2.4 + stepL * 0.5, 6.2, 4.0, 2.2, GOLD);  // gold knee guards
                    M( 2.8, 15.5, 2.4 + stepR * 0.5, 6.2, 4.0, 2.2, GOLD);
                    // 🦵⚔️ KNEE SPIKES: jagged forward spike + twin upward spikes on BOTH armored knees!
                    M(-7.2, 16.2 + stepL * 0.5, 4.4, 2.2, 2.2, 2.6, WHITE);   // left knee spike base!
                    M(-7.0, 16.6 + stepL * 0.5, 6.6, 1.4, 1.4, 2.4, GOLD);    // left knee spike mid!
                    M(-6.9, 17.0 + stepL * 0.5, 8.6, 0.8, 0.8, 1.8, CYAN);    // left knee spike tip (glowing)!
                    M( 4.6, 16.2 + stepR * 0.5, 4.4, 2.2, 2.2, 2.6, WHITE);   // right knee spike base!
                    M( 4.8, 16.6 + stepR * 0.5, 6.6, 1.4, 1.4, 2.4, GOLD);    // right knee spike mid!
                    M( 4.9, 17.0 + stepR * 0.5, 8.6, 0.8, 0.8, 1.8, CYAN);    // right knee spike tip!
                    M(-8.6, 19.4 + stepL * 0.5, 3.0, 1.0, 3.0, 1.0, STEEL);   // left knee upward fin spike!
                    M( 3.4, 19.4 + stepR * 0.5, 3.0, 1.0, 3.0, 1.0, STEEL);   // right knee upward fin spike!
                    M(-7.4, 16.5, 4.0 + stepL * 0.5, 3.0, 2.0, 0.8, CYAN);  // glowing knee reactors
                    M( 4.4, 16.5, 4.0 + stepR * 0.5, 3.0, 2.0, 0.8, CYAN);
                    M(-8.4, 17.5, -3.0 + stepL * 0.4, 5.2, 10.0, 6.0, STEEL);
                    M( 3.2, 17.5, -3.0 + stepR * 0.4, 5.2, 10.0, 6.0, STEEL);

                    // 3) Armored Waist Pelvis + Glowing Green Cockpit Boarding Hatch Button (y = 27..33)
                    const hatchPulse = 0.78 + 0.22 * Math.sin(elapsed * 8.0);
                    const EMERALD = [0.08 * hatchPulse, 0.96 * hatchPulse, 0.44 * hatchPulse];
                    M(-9.5, 27.0, -4.5, 19.0, 5.5, 9.0, DARK);
                    M(-10.2, 28.5, -5.0, 20.4, 2.4, 10.0, GOLD);
                    // Prominent Lower-Front Pelvis Boarding Hatch (click/tap on ANY friendly Mech to go inside!)
                    M(-3.6, 26.8, 4.6, 7.2, 5.0, 1.3, GOLD);
                    M(-2.6, 27.5, 5.5, 5.2, 3.6, 0.9, isMechRideable(tm) ? EMERALD : CYAN);
                    M(-1.1, 28.4, 6.1, 2.2, 1.8, 0.6, WHITE);

                    // 4) Monstrous Reinforced Armored Chest Torso (Solid Titanium Chestplate — NO weak spot!)
                    const rbHue = (elapsed * 2.2 + mi) % 6;
                    const rainbowHeart = [
                        0.55 + 0.45 * Math.sin(rbHue),
                        0.55 + 0.45 * Math.sin(rbHue + 2.09),
                        0.55 + 0.45 * Math.sin(rbHue + 4.18)
                    ];
                    const HEART_CORE = isBaby ? rainbowHeart : CYAN;
                    M(-11.5, 32.5, -6.0, 23.0, 23.0, 12.0, COBALT);
                    M(-12.2, 42.0, -6.6, 24.4, 11.5, 13.2, STEEL);          // heavy upper chest armor
                    M(-11.0, 34.5,  5.6, 22.0, 4.0,  1.6, DARK);            // lower rib vents
                    M(-9.6,  42.6,  6.2, 19.2, 9.8,  1.5, STEEL);           // solid armored chest shield plate
                    M(-7.4,  44.0,  7.0, 14.8, 7.0,  1.2, GOLD);            // gold armored chest crest trim
                    M(-4.2,  45.4,  7.6,  8.4, 4.2,  1.0, isBaby ? rainbowHeart : CYAN); // sealed power core vent
                    // 100x upgraded cyber-armor trim details (exact same 70-block silhouette — NOT larger!)
                    M(-10.8, 39.2,  6.1,  3.2, 1.4,  0.9, CYAN);            // left chest reactor conduit
                    M(  7.6, 39.2,  6.1,  3.2, 1.4,  0.9, CYAN);            // right chest reactor conduit
                    M( -7.8,  8.5,  3.3 + stepL * 0.7, 2.2, 6.2, 0.6, CYAN); // left shin energy bar
                    M(  5.6,  8.5,  3.3 + stepR * 0.7, 2.2, 6.2, 0.6, CYAN); // right shin energy bar
                    M(-23.2, 46.8, -10.8, 2.4, 4.2, 2.2, PLASMA);           // left wingtip hyper-ion pod
                    M( 20.8, 46.8, -10.8, 2.4, 4.2, 2.2, PLASMA);           // right wingtip hyper-ion pod
                    // Shimmering 3D Hyper Energy Shield hexagonal barrier panels when Shield is raised!
                    if (tm === getActiveMech() && mechShieldActiveTimer > 0) {
                        const sPulse = 0.72 + 0.28 * Math.sin(elapsed * 22.0);
                        const shCol = [0.15 * sPulse, 0.96 * sPulse, 1.0];
                        M(-24.0, 22.0,  11.5, 48.0, 2.2, 1.2, shCol);
                        M(-24.0, 44.0,  11.5, 48.0, 2.2, 1.2, shCol);
                        M(-24.0, 62.0,  11.5, 48.0, 2.2, 1.2, shCol);
                        M(-24.0, 22.0, -13.5, 48.0, 2.2, 1.2, shCol);
                        M(-24.0, 44.0, -13.5, 48.0, 2.2, 1.2, shCol);
                    }

                    // 5) Winged Jetpack Thrusters on Back + REALISTIC MULTI-LAYER FLICKERING JETPACK & FOOT FIRE!
                    M(-9.5,  37.0, -10.5, 6.5, 17.0, 4.8, DARK);
                    M( 3.0,  37.0, -10.5, 6.5, 17.0, 4.8, DARK);
                    M(-8.8,  35.6, -10.0, 5.1,  1.8, 3.8, STEEL);           // left jetpack bell nozzle
                    M( 3.7,  35.6, -10.0, 5.1,  1.8, 3.8, STEEL);           // right jetpack bell nozzle
                    M(-22.0, 46.0, -10.0, 13.0, 8.5, 2.2, COBALT);          // huge left jet wing!
                    M(  9.0, 46.0, -10.0, 13.0, 8.5, 2.2, COBALT);          // huge right jet wing!
                    M(-23.5, 51.5, -10.4, 14.5, 2.2, 2.6, tm.bladeMode ? GOLD : CYAN); // glowing wing edges!
                    M(  9.0, 51.5, -10.4, 14.5, 2.2, 2.6, tm.bladeMode ? GOLD : CYAN);
                    const jetLen = tm.flying ? 21.0 : (tm.bladeMode ? 15.5 : 8.5);
                    pushRealisticFlame(M, -6.25, 35.6, -8.1, 4.6, jetLen, mi * 5.1 + 1.1, Boolean(tm.bladeMode));
                    pushRealisticFlame(M,  6.25, 35.6, -8.1, 4.6, jetLen, mi * 5.1 + 3.7, Boolean(tm.bladeMode));
                    if (tm.flying) {
                        // Blazing realistic multi-layer rocket flames & ember sparks under BOTH feet while flying!
                        pushRealisticFlame(M, -6.0, -0.5, 0.3 + stepL, 4.8, 14.5, mi * 5.1 + 7.2, Boolean(tm.bladeMode));
                        pushRealisticFlame(M,  6.0, -0.5, 0.3 + stepR, 4.8, 14.5, mi * 5.1 + 9.8, Boolean(tm.bladeMode));
                    } else if (tm.bladeMode) {
                        // Hot speed-boost afterburner flames beneath feet during Blade Mode sprint!
                        pushRealisticFlame(M, -6.0, 1.0, -5.0 + stepL, 3.2, 6.2, mi * 5.1 + 4.3, true);
                        pushRealisticFlame(M,  6.0, 1.0, -5.0 + stepR, 3.2, 6.2, mi * 5.1 + 6.9, true);
                    }

                    // 6) Giant Spiked Shoulder Pauldrons + TWIN SHOULDER MISSILE & RAILGUN CANNONS!
                    M(-18.5, 48.0, -6.5, 7.5, 9.5, 13.0, COBALT);
                    M( 11.0, 48.0, -6.5, 7.5, 9.5, 13.0, COBALT);
                    M(-19.5, 55.5, -5.5, 8.5, 3.0, 11.0, GOLD);
                    M( 11.0, 55.5, -5.5, 8.5, 3.0, 11.0, GOLD);
                    M(-16.5, 58.0, -5.0, 4.2, 4.5, 18.0, DARK);
                    M( 12.3, 58.0, -5.0, 4.2, 4.5, 18.0, DARK);
                    M(-15.7, 59.0, 12.2, 2.6, 2.6, 2.6, CYAN);
                    M( 13.1, 59.0, 12.2, 2.6, 2.6, 2.6, PLASMA);

                    // 7) Colossal Articulated Arms — Left: GIANT ENERGY SHIELD, Right: ULTRA PLASMA GREATSWORD!
                    M(-17.8, 28.0, -3.5, 5.8, 21.0, 6.8, STEEL);
                    M(-18.6, 24.5, -4.0, 6.8,  5.5, 7.8, DARK);
                    M(-21.2, 24.0,  2.5, 2.2, 24.0, 12.0, COBALT);
                    M(-22.0, 26.5,  4.2, 1.4, 19.0,  8.6, CYAN);
                    const bladeLen = tm.bladeMode ? 38.0 : 22.0;
                    const bladeW = tm.bladeMode ? 3.2 : 2.0;
                    const bladeCol = tm.bladeMode ? [0.98, 0.84, 0.14] : CYAN;
                    M( 12.0, 28.0 + swing, -3.5, 5.8, 21.0, 6.8, STEEL);
                    M( 11.8, 24.5 + swing, -4.0, 6.8,  5.5, 7.8, DARK);
                    M( 13.5, 24.0 + swing,  3.0, 3.2,  3.2, 6.5, GOLD);
                    M( 13.8, 24.2 + swing,  9.2, bladeW, bladeW, bladeLen, bladeCol);
                    M( 14.4, 24.9 + swing, 10.0, 1.4, 1.4, bladeLen - 1.2, WHITE);
                    if (tm.bladeMode) {
                        M( 13.0, 25.0 + swing, 10.5, 4.8, 0.8, bladeLen - 2.0, CYAN);
                        M( 14.8, 22.8 + swing, 10.5, 0.8, 5.2, bladeLen - 2.0, HEART_CORE);
                    }

                    // 💪⚔️ UPGRADED ARMS: ELBOW SPIKES + THREE CLAWS on each hand + forearm energy fins!
                    // Left elbow spikes (stepped, sweeping up & back from the shield-arm elbow!)
                    M(-19.8, 26.5, -6.2, 2.4, 3.4, 2.4, GOLD);               // left elbow spike base!
                    M(-20.2, 29.4, -7.6, 1.6, 3.0, 1.6, WHITE);              // left elbow spike mid!
                    M(-20.4, 32.0, -8.8, 0.9, 2.4, 0.9, CYAN);               // left elbow spike glowing tip!
                    M(-21.6, 25.0, -4.6, 1.4, 2.2, 1.4, STEEL);              // left elbow side spur!
                    // Right elbow spikes (sword-arm elbow!)
                    M( 12.4, 26.5, -6.2, 2.4, 3.4, 2.4, GOLD);               // right elbow spike base!
                    M( 12.8, 29.4, -7.6, 1.6, 3.0, 1.6, WHITE);              // right elbow spike mid!
                    M( 13.0, 32.0, -8.8, 0.9, 2.4, 0.9, CYAN);               // right elbow spike glowing tip!
                    M( 10.6, 25.0, -4.6, 1.4, 2.2, 1.4, STEEL);              // right elbow side spur!
                    // 🦅 THREE CLAWS on the LEFT shield hand (gold base -> white mid -> glowing cyan tip!)
                    for (const clawX of [-22.4, -21.0, -19.6]) {
                        M(clawX, 23.2, 12.8, 1.1, 1.1, 3.2, GOLD);           // claw base!
                        M(clawX + 0.15, 22.9, 15.6, 0.8, 0.8, 2.6, WHITE);    // claw mid!
                        M(clawX + 0.25, 22.6, 17.8, 0.5, 0.5, 1.8, CYAN);     // claw razor tip!
                    }
                    // 🦅 THREE CLAWS on the RIGHT plasma-sword hand (curling under the sword grip!)
                    for (const clawX of [12.2, 13.6, 15.0]) {
                        M(clawX, 21.6 + swing, 9.4, 1.1, 1.1, 3.0, GOLD);     // claw base!
                        M(clawX + 0.15, 21.3 + swing, 12.0, 0.8, 0.8, 2.4, WHITE); // claw mid!
                        M(clawX + 0.25, 21.0 + swing, 14.0, 0.5, 0.5, 1.7, CYAN);  // claw razor tip!
                    }
                    // Forearm energy fins + baked cooling vents (extra upgraded detail!)
                    M(-22.6, 36.0, 2.2, 0.8, 9.0, 8.0, CYAN);                // left forearm power fin!
                    M( 16.4, 36.0 + swing, 2.2, 0.8, 9.0, 8.0, CYAN);         // right forearm power fin!
                    M(-15.5, 55.5, -5.5, 2.0, 4.4, 2.0, DARK);                // left shoulder vent spike!
                    M( 14.5, 55.5, -5.5, 2.0, 4.4, 2.0, DARK);                // right shoulder vent spike!
                    // Hip side blades + heel spurs (full upgraded silhouette!)
                    M(-11.8, 28.5, -1.5, 2.2, 5.5, 7.0, STEEL);              // left hip blade!
                    M(  9.6, 28.5, -1.5, 2.2, 5.5, 7.0, STEEL);              // right hip blade!
                    M(-7.6, 1.0 + stepL, -5.8, 3.4, 1.8, 2.0, GOLD);          // left heel spur!
                    M( 4.4, 1.0 + stepR, -5.8, 3.4, 1.8, 2.0, GOLD);          // right heel spur!
                    // 🪑 Golden seat cushion visible while SITTING (mech crouches onto it!)
                    if (tm.sitting) {
                        M(-4.8, 23.4, 3.2, 9.6, 2.4, 4.6, GOLD);              // sitting cushion!
                        M(-4.2, 25.2, 6.2, 8.4, 1.4, 1.6, [0.98, 0.35, 0.55]); // pink cushion trim!
                    }

                    // 8) Towering Mecha Head + ORIGINAL Glowing Crimson-White Visor (exact beginning style!) + Curved 3D Horns!
                    const eyeHot = (tm.eyeGlow || 0) > 0;
                    // 👑🌈 OP Mode ON = RAINBOW Mech eyes! OP OFF = original crimson visor!
                    const EYE_COL = opMode ? opPrism : (eyeHot ? [1.0, 0.35, 0.25] : CRIMSON);
                    const EYE_SLIT = opMode ? [0.55 + 0.45 * Math.sin(rbHue + 1.3), 0.55 + 0.45 * Math.sin(rbHue + 3.4), 0.55 + 0.45 * Math.sin(rbHue + 5.5)] : WHITE;
                    M(-5.8, 56.0, -5.2, 11.6, 10.2, 10.4, STEEL);
                    M(-6.2, 63.0, -5.6, 12.4,  3.6, 11.2, COBALT);          // armored helmet brow
                    M(-4.8, 59.5,  4.8,  9.6,  2.8,  1.2, EYE_COL);         // original glowing fierce visor!
                    M(-3.8, 60.2,  5.5,  7.6,  1.4,  0.8, EYE_SLIT);        // bright visor slit (RAINBOW in OP Mode!)
                    M(-1.6, 65.5, -2.5,  3.2,  5.0,  5.5, GOLD);            // center cyber crown crest
                    M(-1.2, 68.8,  1.8,  2.4,  2.4,  2.4, CYAN);            // sky-crown beacon

                    // 🐂⚡ COLOSSAL CURVED 3D CYBER-MECHA HORNS (4 dramatic sweeping segments on BOTH sides!)
                    // Left Horn (curves outward -X, forward +Z, and sweeps sharply upward to y = +76.5!)
                    M( -8.2, 62.4, -0.4,  2.8,  3.2,  3.4, DARK);           // horn base socket
                    M(-10.8, 64.6,  0.8,  3.0,  3.4,  3.0, GOLD);           // lower sweeping horn curve
                    M(-12.8, 67.6,  2.0,  2.6,  4.2,  2.6, DARK);           // rising horn shaft
                    M(-12.2, 71.4,  2.8,  2.0,  4.6,  2.0, GOLD);           // razor curved upper horn!
                    M(-11.4, 75.0,  3.3,  1.2,  2.2,  1.2, CYAN);           // glowing plasma horn tip!
                    // Right Horn (symmetrical mirror sweeping out +X and high upward to y = +76.5!)
                    M(  5.4, 62.4, -0.4,  2.8,  3.2,  3.4, DARK);           // horn base socket
                    M(  7.8, 64.6,  0.8,  3.0,  3.4,  3.0, GOLD);           // lower sweeping horn curve
                    M( 10.2, 67.6,  2.0,  2.6,  4.2,  2.6, DARK);           // rising horn shaft
                    M( 10.2, 71.4,  2.8,  2.0,  4.6,  2.0, GOLD);           // razor curved upper horn!
                    M( 10.2, 75.0,  3.3,  1.2,  2.2,  1.2, CYAN);           // glowing plasma horn tip!

                    // 9) Floating 3D Rainbow Love Hearts when fed 🌈 God Ore!
                    if ((tm.inLove || 0) > 0) {
                        const bobH = Math.sin(elapsed * 6.0) * 1.8;
                        M(-4.5, 76.5 + bobH, 0.5, 2.6, 2.6, 2.0, [1.0, 0.22, 0.62]);
                        M( 1.9, 76.5 + bobH, 0.5, 2.6, 2.6, 2.0, [1.0, 0.22, 0.62]);
                        M(-2.8, 74.4 + bobH, 0.5, 5.6, 2.4, 2.0, rainbowHeart);
                        M(-1.2, 72.6 + bobH, 0.5, 2.4, 2.0, 2.0, [1.0, 0.85, 0.25]);
                    }
                }
            }
            // 3D Flying 10,000x-TNT Hyper-Nuke Titan Mech Missiles with Blazing Plasma Plumes!
            for (const ms of mechMissiles) {
                pushBox(dynVerts, ms.x - 0.85, ms.y - 0.85, ms.z - 0.85, 1.70, 1.70, 1.70, [0.98, 0.14, 0.16]);
                pushBox(dynVerts, ms.x - 0.52, ms.y - 0.52, ms.z - 0.52, 1.04, 1.04, 1.04, [1.0, 0.96, 0.36]);
                const spd = Math.hypot(ms.vx, ms.vy, ms.vz) || 1;
                for (let tr = 1; tr <= 3; tr++) {
                    const tx = ms.x - (ms.vx / spd) * (tr * 1.45), ty = ms.y - (ms.vy / spd) * (tr * 1.45), tz = ms.z - (ms.vz / spd) * (tr * 1.45);
                    const sz = 1.2 - tr * 0.25;
                    pushBox(dynVerts, tx - sz * 0.5, ty - sz * 0.5, tz - sz * 0.5, sz, sz, sz, tr === 1 ? [0.22, 0.96, 1.0] : [1.0, 0.52, 0.08]);
                }
            }
            // 3D Expanding Nuclear Fireballs & Hyper Plasma Shockwave Rings!
            for (const ex of mechExplosions) {
                const prog = 1 - Math.max(0, ex.life / Math.max(0.01, ex.maxLife));
                const rNow = Math.max(1.2, ex.maxRad * (0.25 + 0.75 * Math.pow(prog, 0.55)));
                const coreSz = rNow * (1 - prog * 0.55);
                if (coreSz > 0.6) {
                    pushBox(dynVerts, ex.x - coreSz * 0.5, ex.y - coreSz * 0.5, ex.z - coreSz * 0.5, coreSz, coreSz, coreSz, ex.colCore);
                }
                const ringN = 10;
                const segS = Math.max(0.7, rNow * 0.18 * (1 - prog * 0.5));
                for (let k = 0; k < ringN; k++) {
                    const a = (k / ringN) * Math.PI * 2 + prog * 1.4;
                    const rx = ex.x + Math.cos(a) * rNow, rz = ex.z + Math.sin(a) * rNow;
                    pushBox(dynVerts, rx - segS * 0.5, ex.y - segS * 0.35, rz - segS * 0.5, segS, segS * 0.7, segS, ex.colRing);
                }
            }
            // Thick Blazing 3D Plasma Laser Beams (Titan Mech + Godzilla Atomic Mouth Laser!)
            for (const bm of mechBeams) {
                const segs = bm.radMult ? 18 : 14;
                const rad = (0.55 * (bm.life / Math.max(0.01, bm.maxLife)) + 0.18) * (bm.radMult || 1.0);
                for (let s = 0; s <= segs; s++) {
                    const t = s / segs;
                    const bx = bm.x0 + (bm.x1 - bm.x0) * t;
                    const by = bm.y0 + (bm.y1 - bm.y0) * t;
                    const bz = bm.z0 + (bm.z1 - bm.z0) * t;
                    pushBox(dynVerts, bx - rad, by - rad, bz - rad, rad * 2, rad * 2, rad * 2, bm.col);
                    pushBox(dynVerts, bx - rad * 0.45, by - rad * 0.45, bz - rad * 0.45, rad * 0.9, rad * 0.9, rad * 0.9, [1, 1, 1]);
                }
            }
            for (const m of mobs) {
                const bob = Math.abs(Math.sin(elapsed * 5 + m.x)) * 0.07 + (m.hopY || 0);
                const mScale = getMobScale(m); // 🍼 baby animals render at half size, growing over 10 real minutes!
                const B = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(dynVerts, m.x, m.y + bob, m.z, m.yaw, lx * mScale, ly * mScale, lz * mScale, sx * mScale, sy * mScale, sz * mScale, col);
                const hurtTint = m.hurt > 0;
                if (m.type === 'pig') {
                    const pBody = hurtTint ? [1.0, 0.35, 0.35] : (m.horrorAnimal ? [0.30, 0.15, 0.19] : [0.96, 0.64, 0.72]);
                    const pHead = hurtTint ? [1.0, 0.42, 0.42] : (m.horrorAnimal ? [0.36, 0.19, 0.23] : [0.98, 0.72, 0.79]);
                    const pSnout = m.horrorAnimal ? [0.28, 0.11, 0.15] : [0.94, 0.54, 0.64];
                    B(-0.34, 0.34, -0.44, 0.68, 0.56, 0.88, pBody);          // chubby pink body
                    B(-0.23, 0.52,  0.34, 0.46, 0.44, 0.42, pHead);          // head
                    B(-0.12, 0.56,  0.74, 0.24, 0.14, 0.09, pSnout);         // pig snout!
                    B(-0.08, 0.61,  0.82, 0.04, 0.05, 0.02, [0.35, 0.14, 0.20]); // nostrils
                    B( 0.04, 0.61,  0.82, 0.04, 0.05, 0.02, [0.35, 0.14, 0.20]);
                    B(-0.27, 0.82,  0.46, 0.07, 0.12, 0.12, pSnout);         // ears
                    B( 0.20, 0.82,  0.46, 0.07, 0.12, 0.12, pSnout);
                    B(-0.28, 0.00, -0.32, 0.16, 0.36, 0.16, pBody);          // 4 legs
                    B( 0.12, 0.00, -0.32, 0.16, 0.36, 0.16, pBody);
                    B(-0.28, 0.00,  0.18, 0.16, 0.36, 0.16, pBody);
                    B( 0.12, 0.00,  0.18, 0.16, 0.36, 0.16, pBody);
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.74 * mScale, 0.52 * mScale, 0.44 * mScale, m.face, false); // face plane just inside head front (0.76) so features protrude, never buried
                } else if (m.type === 'sheep') {
                    const wool = hurtTint ? [1.0, 0.45, 0.45] : (m.horrorAnimal ? [0.28, 0.24, 0.29] : [0.96, 0.97, 0.99]);
                    const skin = m.horrorAnimal ? [0.33, 0.21, 0.17] : [0.88, 0.74, 0.64];
                    const hoof = [0.26, 0.22, 0.20];
                    B(-0.38, 0.36, -0.46, 0.76, 0.64, 0.92, wool);           // fluffy wool body
                    B(-0.24, 0.86,  0.34, 0.48, 0.14, 0.44, wool);           // fluffy wool hair tuft!
                    B(-0.22, 0.52,  0.36, 0.44, 0.40, 0.40, skin);           // beige face
                    B(-0.28, 0.72,  0.44, 0.07, 0.14, 0.12, hoof);           // floppy ears
                    B( 0.21, 0.72,  0.44, 0.07, 0.14, 0.12, hoof);
                    B(-0.28, 0.00, -0.32, 0.16, 0.38, 0.16, hoof);           // 4 legs
                    B( 0.12, 0.00, -0.32, 0.16, 0.38, 0.16, hoof);
                    B(-0.28, 0.00,  0.18, 0.16, 0.38, 0.16, hoof);
                    B( 0.12, 0.00,  0.18, 0.16, 0.38, 0.16, hoof);
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.74 * mScale, 0.52 * mScale, 0.40 * mScale, m.face, false); // head front is 0.76 — plane sits just inside it
                } else if (m.type === 'cow') {
                    const brown = hurtTint ? [1.0, 0.35, 0.35] : (m.horrorAnimal ? [0.13, 0.08, 0.07] : [0.38, 0.24, 0.16]);
                    const patch = m.horrorAnimal ? [0.42, 0.35, 0.33] : [0.95, 0.95, 0.96];
                    const horn = [0.85, 0.82, 0.74];
                    const muzzle = [0.82, 0.72, 0.70];
                    B(-0.38, 0.42, -0.52, 0.76, 0.68, 1.04, brown);          // cow body
                    B(-0.39, 0.62, -0.18, 0.78, 0.32, 0.36, patch);          // classic white cow spots!
                    B(-0.16, 0.34, -0.22, 0.32, 0.10, 0.26, [0.96, 0.68, 0.74]); // pink udder
                    B(-0.24, 0.64,  0.44, 0.48, 0.46, 0.40, brown);          // head
                    B(-0.16, 0.64,  0.82, 0.32, 0.16, 0.06, muzzle);         // cow muzzle
                    B(-0.28, 1.04,  0.54, 0.07, 0.16, 0.07, horn);           // left horn
                    B( 0.21, 1.04,  0.54, 0.07, 0.16, 0.07, horn);           // right horn
                    B(-0.32, 0.00, -0.38, 0.17, 0.44, 0.17, brown);          // 4 legs
                    B( 0.15, 0.00, -0.38, 0.17, 0.44, 0.17, brown);
                    B(-0.32, 0.00,  0.22, 0.17, 0.44, 0.17, patch);
                    B( 0.15, 0.00,  0.22, 0.17, 0.44, 0.17, brown);
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.82 * mScale, 0.64 * mScale, 0.46 * mScale, m.face, false); // head front is 0.84 — plane sits just inside it
                } else if (m.type === 'chicken_jockey') {
                    // 🐔🧟 CHICKEN JOCKEY: speedy Chicken mount + tiny Baby Zombie rider on its back!
                    const jWhite = hurtTint ? [1.0, 0.45, 0.45] : [0.98, 0.98, 1.0];
                    const jBeak = [0.98, 0.76, 0.16];
                    const jRed = [0.90, 0.16, 0.20];
                    const zSkin = hurtTint ? [1.0, 0.35, 0.35] : (m.hurt > 0 ? [0.5, 0.9, 0.55] : [0.25, 0.78, 0.35]);
                    B(-0.22, 0.24, -0.26, 0.44, 0.36, 0.52, jWhite);           // chicken body (the ride!)
                    B(-0.27, 0.30, -0.16, 0.06, 0.22, 0.32, [0.90, 0.92, 0.95]); // wings flapping as it races!
                    B( 0.21, 0.30, -0.16, 0.06, 0.22, 0.32, [0.90, 0.92, 0.95]);
                    B(-0.16, 0.48,  0.14, 0.32, 0.34, 0.28, jWhite);           // chicken head
                    B(-0.08, 0.54,  0.40, 0.16, 0.08, 0.12, jBeak);            // beak
                    B(-0.04, 0.45,  0.41, 0.08, 0.10, 0.06, jRed);             // wattle
                    B(-0.12, 0.00, -0.02, 0.07, 0.25, 0.07, jBeak);            // racing legs
                    B( 0.05, 0.00, -0.02, 0.07, 0.25, 0.07, jBeak);
                    // 🧟 Baby Zombie rider (tiny, sitting astride the chicken, arms reaching forward!)
                    B(-0.15, 0.92, -0.14, 0.30, 0.28, 0.28, zSkin);            // baby zombie head
                    B(-0.11, 1.02,  0.13, 0.06, 0.06, 0.03, [0.08, 0.08, 0.10]); // baby zombie eyes!
                    B( 0.05, 1.02,  0.13, 0.06, 0.06, 0.03, [0.08, 0.08, 0.10]);
                    B(-0.17, 0.62, -0.13, 0.34, 0.30, 0.26, [0.12, 0.52, 0.85]); // teal shirt torso
                    B(-0.30, 0.72,  0.08, 0.09, 0.09, 0.34, zSkin);            // reaching left arm!
                    B( 0.21, 0.72,  0.08, 0.09, 0.09, 0.34, zSkin);            // reaching right arm!
                    B(-0.24, 0.48,  0.02, 0.11, 0.24, 0.13, [0.25, 0.22, 0.55]); // dangling purple legs on chicken sides!
                    B( 0.13, 0.48,  0.02, 0.11, 0.24, 0.13, [0.25, 0.22, 0.55]);
                    // Two real faces: the chicken's own (head front 0.42) and the baby-zombie rider's (head front 0.14).
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.40 * mScale, 0.48 * mScale, 0.34 * mScale, m.face, false);
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.12 * mScale, 0.92 * mScale, 0.28 * mScale, 'normal', true);
                } else if (m.type === 'chicken') {
                    const white = hurtTint ? [1.0, 0.45, 0.45] : (m.horrorAnimal ? [0.52, 0.46, 0.43] : [0.98, 0.98, 1.0]);
                    const beak = m.horrorAnimal ? [0.45, 0.12, 0.08] : [0.98, 0.76, 0.16];
                    const red = [0.90, 0.16, 0.20];
                    B(-0.22, 0.24, -0.26, 0.44, 0.36, 0.52, white);          // plump chicken body
                    B(-0.27, 0.30, -0.16, 0.06, 0.22, 0.32, [0.90, 0.92, 0.95]); // wings
                    B( 0.21, 0.30, -0.16, 0.06, 0.22, 0.32, [0.90, 0.92, 0.95]);
                    B(-0.16, 0.48,  0.14, 0.32, 0.34, 0.28, white);          // head
                    B(-0.08, 0.54,  0.40, 0.16, 0.08, 0.12, beak);           // orange beak!
                    B(-0.04, 0.45,  0.41, 0.08, 0.10, 0.06, red);            // red wattle!
                    B(-0.12, 0.00, -0.02, 0.07, 0.25, 0.07, beak);           // legs
                    B( 0.05, 0.00, -0.02, 0.07, 0.25, 0.07, beak);
                    pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.40 * mScale, 0.48 * mScale, 0.34 * mScale, m.face, false); // head front is 0.42 — plane sits just inside it
                } else if (m.type === 'wolf') {
                    const fur = hurtTint ? [1.0, 0.45, 0.45] : (m.angry ? [0.64, 0.60, 0.64] : [0.84, 0.86, 0.90]);
                    const darkFur = m.angry ? [0.34, 0.30, 0.34] : [0.55, 0.58, 0.64];
                    const nose = [0.12, 0.12, 0.15];
                    B(-0.24, 0.34, -0.42, 0.48, 0.40, 0.82, fur);           // sleek wolf body
                    B(-0.26, 0.38,  0.08, 0.52, 0.42, 0.28, darkFur);       // fluffy chest mane
                    if (m.tamed) B(-0.27, 0.40, 0.30, 0.54, 0.38, 0.09, [0.92, 0.16, 0.22]); // iconic RED tamed collar!
                    B(-0.20, 0.46,  0.34, 0.40, 0.38, 0.36, fur);           // head
                    B(-0.11, 0.48,  0.68, 0.22, 0.16, 0.18, m.angry ? darkFur : fur); // muzzle
                    B(-0.06, 0.56,  0.84, 0.12, 0.08, 0.04, nose);          // black nose
                    B(-0.19, 0.82,  0.44, 0.11, 0.15, 0.08, darkFur);       // pointed ears!
                    B( 0.08, 0.82,  0.44, 0.11, 0.15, 0.08, darkFur);
                    B(-0.07, m.angry ? 0.62 : 0.56, -0.72, 0.14, 0.14, 0.34, darkFur); // wagging / bristled tail
                    B(-0.20, 0.00, -0.34, 0.13, 0.36, 0.13, fur);           // 4 legs
                    B( 0.07, 0.00, -0.34, 0.13, 0.36, 0.13, fur);
                    B(-0.20, 0.00,  0.18, 0.13, 0.36, 0.13, fur);
                    B( 0.07, 0.00,  0.18, 0.13, 0.36, 0.13, fur);
                    if (m.angry) {
                        // Iconic Minecraft Angry Wolf glowing red eyes + furrowed brow!
                        B(-0.16, 0.64, 0.70, 0.10, 0.08, 0.03, [0.98, 0.10, 0.12]);
                        B( 0.06, 0.64, 0.70, 0.10, 0.08, 0.03, [0.98, 0.10, 0.12]);
                        B(-0.17, 0.72, 0.70, 0.12, 0.04, 0.03, [0.12, 0.10, 0.12]);
                        B( 0.05, 0.72, 0.70, 0.12, 0.04, 0.03, [0.12, 0.10, 0.12]);
                    } else {
                        pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.70, 0.46, 0.38, 'normal', false);
                    }
                } else if (m.type === 'creeper') {
                    const swellFlash = (m.fuse || 0) > 0 && Math.floor(elapsed * 16) % 2 === 0;
                    const sw = 1 + Math.min(0.32, (m.fuse || 0) * 0.22);
                    const isHorror = Boolean(hauntedMode || m.hauntedMob);
                    const tw = isHorror && Math.sin(elapsed * 19 + m.x) > 0.78 ? 0.05 : 0;
                    const cCol = swellFlash ? [0.98, 0.99, 1.0] : (hurtTint ? [1.0, 0.35, 0.35] : (isHorror ? [0.10, 0.14, 0.11] : [0.22, 0.74, 0.26]));
                    const cDark = swellFlash ? [0.92, 0.94, 0.96] : (isHorror ? [0.38, 0.04, 0.06] : [0.14, 0.52, 0.18]);
                    B(-0.26 * sw + tw, 1.26, -0.26 * sw, 0.52 * sw, 0.52 * sw, 0.52 * sw, cCol);
                    B(-0.24 * sw, 0.42, -0.18 * sw, 0.48 * sw, 0.84, 0.36 * sw, cCol);
                    B(-0.25 * sw, 0.72, -0.19 * sw, 0.50 * sw, 0.22, 0.38 * sw, cDark);
                    B(-0.26, 0.00, -0.24, 0.20, 0.44, 0.20, cDark);
                    B( 0.06, 0.00, -0.24, 0.20, 0.44, 0.20, cDark);
                    B(-0.26, 0.00,  0.04, 0.20, 0.44, 0.20, cDark);
                    B( 0.06, 0.00,  0.04, 0.20, 0.44, 0.20, cDark);
                    const fz = 0.26 * sw;
                    const eyeCol = isHorror ? [1.0, 0.06, 0.08] : [0.05, 0.07, 0.05];
                    B(-0.18 + tw, 1.54, fz, 0.12, 0.12, 0.03, eyeCol);
                    B( 0.06 + tw, 1.54, fz, 0.12, 0.12, 0.03, eyeCol);
                    B(-0.07 + tw, 1.42, fz, 0.14, 0.14, 0.03, [0.05, 0.07, 0.05]);
                    B(-0.14 + tw, 1.30, fz, 0.09, isHorror ? 0.18 : 0.14, 0.03, [0.05, 0.07, 0.05]);
                    B( 0.05 + tw, 1.30, fz, 0.09, isHorror ? 0.18 : 0.14, 0.03, [0.05, 0.07, 0.05]);
                    if (isHorror) {
                        B(-0.13 + tw, 1.38, fz + 0.02, 0.05, 0.06, 0.02, [0.98, 0.96, 0.92]); // jagged fangs!
                        B( 0.00 + tw, 1.38, fz + 0.02, 0.05, 0.06, 0.02, [0.98, 0.96, 0.92]);
                        B( 0.08 + tw, 1.38, fz + 0.02, 0.05, 0.06, 0.02, [0.98, 0.96, 0.92]);
                    }
                } else if (m.type === 'skeleton') {
                    const isHorror = Boolean(hauntedMode || m.hauntedMob);
                    const bone = hurtTint ? [1.0, 0.42, 0.42] : (isHorror ? [0.76, 0.72, 0.68] : [0.90, 0.91, 0.93]);
                    const rib = isHorror ? [0.36, 0.05, 0.07] : [0.68, 0.70, 0.75];
                    const bowCol = isHorror ? [0.22, 0.05, 0.06] : [0.58, 0.35, 0.16];
                    const tw = isHorror && Math.sin(elapsed * 21 + m.z) > 0.75 ? -0.05 : 0;
                    B(-0.25 + tw, 1.28, -0.25, 0.50, 0.50, 0.50, bone);
                    B(-0.22, 0.58, -0.14, 0.44, 0.70, 0.28, rib);
                    B(-0.36, 0.96,  0.02, 0.12, 0.13, isHorror ? 0.68 : 0.54, bone);
                    B( 0.24, 0.96,  0.02, 0.12, 0.13, isHorror ? 0.68 : 0.54, bone);
                    B( 0.24, 0.80,  0.50, 0.09, 0.48, 0.09, bowCol);
                    B(-0.18, 0.00, -0.08, 0.13, 0.60, 0.14, bone);
                    B( 0.05, 0.00, -0.08, 0.13, 0.60, 0.14, bone);
                    B(-0.17 + tw, 1.50,  0.25, 0.12, 0.11, 0.03, [0.05, 0.03, 0.04]);
                    B( 0.05 + tw, 1.50,  0.25, 0.12, 0.11, 0.03, [0.05, 0.03, 0.04]);
                    B(-0.12 + tw, 1.33 - (isHorror ? Math.abs(Math.sin(elapsed * 14)) * 0.05 : 0), 0.25, 0.24, isHorror ? 0.10 : 0.06, 0.03, [0.12, 0.04, 0.05]);
                    if (isHorror) {
                        B(-0.14 + tw, 1.53, 0.28, 0.06, 0.06, 0.02, [1.0, 0.08, 0.08]); // blazing crimson ember eyes!
                        B( 0.08 + tw, 1.53, 0.28, 0.06, 0.06, 0.02, [1.0, 0.08, 0.08]);
                        B(-0.26 + tw, 1.76, -0.04, 0.08, 0.26, 0.08, [0.35, 0.04, 0.06]); // jagged bone horns!
                        B( 0.18 + tw, 1.76, -0.04, 0.08, 0.26, 0.08, [0.35, 0.04, 0.06]);
                        B(-0.37, 0.96, 0.66, 0.14, 0.12, 0.12, [0.75, 0.06, 0.08]); // crimson claws!
                        B( 0.23, 0.96, 0.66, 0.14, 0.12, 0.12, [0.75, 0.06, 0.08]);
                    }
                } else if (m.type === 'wither_skeleton') {
                    // Tall Charred-Black Nether Wither Skeleton with Dark Stone Sword!
                    const wBone = hurtTint ? [1.0, 0.35, 0.35] : [0.18, 0.18, 0.22];
                    const wRib = [0.28, 0.28, 0.33];
                    const wSword = [0.54, 0.56, 0.62];
                    B(-0.27, 1.72, -0.27, 0.54, 0.54, 0.54, wBone);          // tall dark skull (2.26m tall!)
                    B(-0.18, 1.96,  0.27, 0.13, 0.10, 0.03, [0.04, 0.04, 0.05]); // hollow eyes
                    B( 0.05, 1.96,  0.27, 0.13, 0.10, 0.03, [0.04, 0.04, 0.05]);
                    B(-0.14, 1.80,  0.27, 0.28, 0.07, 0.03, [0.08, 0.08, 0.10]); // dark jaw
                    B(-0.25, 0.84, -0.15, 0.50, 0.88, 0.30, wRib);           // tall charred ribcage
                    B(-0.40, 1.18, -0.04, 0.14, 0.62, 0.16, wBone);          // left arm
                    B( 0.26, 1.24,  0.04, 0.14, 0.56, 0.24, wBone);          // right sword arm
                    B( 0.28, 1.32,  0.24, 0.09, 0.11, 0.82, wSword);         // dark Stone Sword!
                    B(-0.20, 0.00, -0.09, 0.15, 0.86, 0.16, wBone);          // tall legs
                    B( 0.05, 0.00, -0.09, 0.15, 0.86, 0.16, wBone);
                } else if (m.type === 'wither') {
                    // Iconic 3-Headed Floating WITHER BOSS!
                    const wBlk = hurtTint ? [1.0, 0.35, 0.55] : [0.12, 0.11, 0.15];
                    const wRib = [0.24, 0.23, 0.28];
                    const wEye = [0.92, 0.96, 1.0];
                    B(-0.34, 1.56, -0.34, 0.68, 0.68, 0.68, wBlk);           // giant center Wither head!
                    B(-1.12, 1.54, -0.24, 0.52, 0.52, 0.52, wBlk);           // left Wither head!
                    B( 0.60, 1.54, -0.24, 0.52, 0.52, 0.52, wBlk);           // right Wither head!
                    B(-0.22, 1.88,  0.34, 0.14, 0.10, 0.04, wEye);           // center glowing eyes
                    B( 0.08, 1.88,  0.34, 0.14, 0.10, 0.04, wEye);
                    B(-1.02, 1.78,  0.28, 0.11, 0.08, 0.04, wEye);           // left head eyes
                    B(-0.78, 1.78,  0.28, 0.11, 0.08, 0.04, wEye);
                    B( 0.70, 1.78,  0.28, 0.11, 0.08, 0.04, wEye);           // right head eyes
                    B( 0.94, 1.78,  0.28, 0.11, 0.08, 0.04, wEye);
                    B(-0.98, 1.32, -0.14, 1.96, 0.22, 0.28, wRib);           // broad bone shoulders!
                    B(-0.22, 0.28, -0.14, 0.44, 1.24, 0.28, wBlk);           // floating dark spine
                    B(-0.56, 1.02, -0.18, 1.12, 0.14, 0.36, wRib);           // rib 1
                    B(-0.48, 0.76, -0.18, 0.96, 0.14, 0.36, wRib);           // rib 2
                    B(-0.36, 0.50, -0.18, 0.72, 0.14, 0.36, wRib);           // rib 3
                } else if (m.type === 'warden') {
                    // Terrifying 3.1-Block Deep Dark Ancient City WARDEN with Pulsing Cyan Sculk Heart!
                    const wdDark = hurtTint ? [1.0, 0.32, 0.45] : [0.05, 0.16, 0.20];
                    const wdBone = [0.76, 0.74, 0.64];
                    const pulseW = 0.72 + 0.28 * Math.sin(elapsed * 5.2);
                    const wdCyan = [0.10 * pulseW, 0.90 * pulseW, 0.98 * pulseW];
                    B(-0.56, 2.18, -0.44, 1.12, 0.88, 0.88, wdDark);         // huge blind Sculk head (top at 3.06!)
                    B(-0.32, 2.26,  0.44, 0.64, 0.30, 0.06, [0.02, 0.06, 0.08]); // gaping roar mouth
                    B(-1.04, 2.66, -0.12, 0.50, 0.52, 0.20, wdCyan);         // glowing left sonic ear-tendril!
                    B( 0.54, 2.66, -0.12, 0.50, 0.52, 0.20, wdCyan);         // glowing right sonic ear-tendril!
                    B(-0.74, 0.92, -0.46, 1.48, 1.30, 0.92, wdDark);         // massive armored Sculk chest
                    B(-0.46, 1.24,  0.44, 0.92, 0.74, 0.10, wdCyan);         // pulsing glowing cyan soul heart!
                    B(-0.60, 1.80,  0.46, 1.20, 0.14, 0.10, wdBone);         // pale bone ribs
                    B(-0.56, 1.48,  0.46, 1.12, 0.14, 0.10, wdBone);
                    B(-1.26, 0.48, -0.28, 0.50, 1.66, 0.56, wdDark);         // colossal left smashing arm
                    B( 0.76, 0.48, -0.28, 0.50, 1.66, 0.56, wdDark);         // colossal right smashing arm
                    B(-1.28, 0.54, -0.30, 0.54, 0.26, 0.60, wdBone);         // bony forearm guards
                    B( 0.74, 0.54, -0.30, 0.54, 0.26, 0.60, wdBone);
                    B(-0.56, 0.00, -0.28, 0.42, 0.94, 0.56, wdDark);         // sturdy pillar legs
                    B( 0.14, 0.00, -0.28, 0.42, 0.94, 0.56, wdDark);
                } else if (m.type === 'piglin') {
                    // Authentic Nether Piglin: snout, white tusks, floppy ears, gold shoulder guard & Golden Sword!
                    const pSkin = hurtTint ? [1.0, 0.35, 0.35] : [0.94, 0.66, 0.56];
                    const pTunic = [0.46, 0.26, 0.14];
                    const pGold = [0.98, 0.82, 0.18];
                    B(-0.28, 1.28, -0.26, 0.56, 0.50, 0.52, pSkin);          // piglin head
                    B(-0.14, 1.32,  0.24, 0.28, 0.18, 0.12, [0.96, 0.56, 0.52]); // snout
                    B(-0.16, 1.24,  0.30, 0.06, 0.16, 0.12, [0.98, 0.98, 0.96]); // left tusk (protrudes below+past the snout!)
                    B( 0.10, 1.24,  0.30, 0.06, 0.16, 0.12, [0.98, 0.98, 0.96]); // right tusk!
                    B(-0.37, 1.42, -0.06, 0.10, 0.26, 0.16, pSkin);          // floppy left ear
                    B( 0.27, 1.42, -0.06, 0.10, 0.26, 0.16, pSkin);          // floppy right ear
                    B(-0.18, 1.54,  0.26, 0.10, 0.09, 0.03, [0.98, 0.98, 1.0]); // fierce eyes
                    B( 0.08, 1.54,  0.26, 0.10, 0.09, 0.03, [0.98, 0.98, 1.0]);
                    B(-0.30, 0.58, -0.18, 0.60, 0.72, 0.36, pTunic);         // leather tunic
                    B(-0.32, 0.78, -0.20, 0.64, 0.14, 0.40, pGold);          // gold belt
                    B(-0.46, 0.70, -0.10, 0.16, 0.58, 0.20, pSkin);          // left arm
                    B( 0.30, 0.84,  0.04, 0.16, 0.44, 0.24, pSkin);          // right sword arm
                    B( 0.32, 0.94,  0.24, 0.08, 0.10, 0.72, pGold);          // gleaming Golden Sword!
                    B(-0.26, 0.00, -0.14, 0.22, 0.58, 0.26, pTunic);         // legs
                    B( 0.04, 0.00, -0.14, 0.22, 0.58, 0.26, pTunic);
                } else if (m.type === 'enderman') {
                    // Iconic Tall 2.9-block Jet-Black Enderman with Glowing Purple Eyes!
                    const eBlk = hurtTint ? [1.0, 0.35, 0.65] : [0.06, 0.06, 0.09];
                    const eDark = [0.11, 0.10, 0.15];
                    const eEye = [0.92, 0.26, 0.98];
                    const eCore = [0.99, 0.76, 1.0];
                    B(-0.24, 2.34, -0.24, 0.48, 0.48, 0.48, eBlk);           // tall head (top at 2.82!)
                    B(-0.20, 2.52,  0.24, 0.14, 0.08, 0.03, eEye);           // glowing purple eyes!
                    B( 0.06, 2.52,  0.24, 0.14, 0.08, 0.03, eEye);
                    B(-0.15, 2.54,  0.26, 0.05, 0.04, 0.02, eCore);
                    B( 0.11, 2.54,  0.26, 0.05, 0.04, 0.02, eCore);
                    B(-0.24, 1.44, -0.14, 0.48, 0.90, 0.28, eDark);          // slender torso
                    B(-0.37, 0.92, -0.06, 0.11, 1.38, 0.12, eBlk);           // long slender arms
                    B( 0.26, 0.92, -0.06, 0.11, 1.38, 0.12, eBlk);
                    B(-0.18, 0.00, -0.06, 0.11, 1.44, 0.12, eBlk);           // super long legs!
                    B( 0.07, 0.00, -0.06, 0.11, 1.44, 0.12, eBlk);
                    // Orbiting purple Ender sparkle (plus screaming jaw & red shadow eyes in Haunted Mode!)
                    const spA = elapsed * 3.5 + m.x;
                    B(Math.cos(spA) * 0.55 - 0.06, 1.6 + Math.sin(spA * 2) * 0.35, Math.sin(spA) * 0.55 - 0.06, 0.12, 0.12, 0.12, eEye);
                    if (hauntedMode) {
                        B(-0.18, 2.36, 0.25, 0.36, 0.12, 0.05, [0.02, 0.01, 0.02]); // unhinged screaming mouth (below the eyes at 2.52, never covering them!)
                        B(-0.12, 2.38, 0.28, 0.24, 0.08, 0.03, [1.0, 0.08, 0.14]);
                        for (let td = -1; td <= 1; td += 2) {
                            B(td * 0.42, 1.7 + Math.sin(elapsed * 6 + td) * 0.15, -0.35, 0.09, 0.95, 0.09, [0.04, 0.02, 0.05]);
                        }
                    }
                } else if (m.type === 'blaze') {
                    // Hovering Nether Blaze with Glowing Eyes & 4 Orbiting Spinning Golden Blaze Rods!
                    const bHead = hurtTint ? [1.0, 0.35, 0.35] : [0.98, 0.72, 0.14];
                    const bRod = [1.0, 0.86, 0.20];
                    const bCore = [0.24, 0.12, 0.06];
                    B(-0.26, 1.12, -0.26, 0.52, 0.52, 0.52, bHead);          // fiery golden head
                    B(-0.18, 1.32,  0.26, 0.12, 0.10, 0.03, [1.0, 1.0, 0.82]); // blazing bright eyes!
                    B( 0.06, 1.32,  0.26, 0.12, 0.10, 0.03, [1.0, 1.0, 0.82]);
                    B(-0.14, 0.35, -0.14, 0.28, 0.76, 0.28, bCore);          // smoky core pillar
                    for (let r = 0; r < 4; r++) {
                        const ra = elapsed * 4.2 + r * (Math.PI / 2);
                        const rx = Math.cos(ra) * 0.52 - 0.06;
                        const rz = Math.sin(ra) * 0.52 - 0.06;
                        const ry = 0.28 + (r % 2) * 0.34 + Math.sin(elapsed * 5 + r) * 0.08;
                        B(rx, ry, rz, 0.12, 0.58, 0.12, bRod);               // spinning Blaze Rods!
                    }
                } else if (m.type === 'dragon') {
                    // Iconic Voxel Ender Dragon circling over The End!
                    const dBody = hurtTint ? [1.0, 0.35, 0.55] : [0.10, 0.09, 0.13];
                    const dWing = [0.22, 0.14, 0.28];
                    const dSpine = [0.58, 0.54, 0.62];
                    const dEye = [0.96, 0.28, 0.98];
                    const flap = Math.sin(elapsed * 6.5) * 0.75;
                    B(-0.75, 0.60, -1.60, 1.50, 1.15, 3.20, dBody);          // massive obsidian torso
                    B(-0.18, 1.75, -1.20, 0.36, 0.32, 2.40, dSpine);         // dorsal spine spikes
                    B(-0.55, 0.85,  1.60, 1.10, 0.85, 1.30, dBody);          // horned head
                    B(-0.38, 0.90,  2.85, 0.76, 0.50, 0.70, dBody);          // snout
                    B(-0.48, 1.42,  2.82, 0.24, 0.16, 0.22, dEye);           // glowing purple eyes (on head front 2.9, above snout top 1.4 — old z 2.65 was buried inside the head!)
                    B( 0.24, 1.42,  2.82, 0.24, 0.16, 0.22, dEye);
                    B(-3.55, 1.15 + flap, -0.75, 2.85, 0.18, 1.95, dWing);   // left flapping wing!
                    B( 0.70, 1.15 + flap, -0.75, 2.85, 0.18, 1.95, dWing);   // right flapping wing!
                    B(-0.32, 0.75, -3.40, 0.64, 0.52, 1.85, dBody);          // segmented dragon tail
                } else if (m.type === 'villager') {
                    // 🧑‍🌾 Villager: long nose, unibrow, brown robe & crossed arms (friendly trader!)
                    const vSkin = hurtTint ? [1.0, 0.4, 0.4] : [0.76, 0.58, 0.44];
                    const vRobe = [0.42, 0.27, 0.14];
                    const vRobe2 = [0.55, 0.36, 0.20];
                    B(-0.26, 1.30, -0.24, 0.52, 0.52, 0.48, vSkin);              // head
                    B(-0.09, 1.44,  0.24, 0.18, 0.26, 0.22, vSkin);              // BIG long villager nose!
                    B(-0.18, 1.62,  0.24, 0.36, 0.07, 0.03, [0.16, 0.12, 0.10]); // unibrow!
                    B(-0.19, 1.52,  0.24, 0.09, 0.07, 0.03, [0.10, 0.20, 0.16]); // green eyes
                    B( 0.10, 1.52,  0.24, 0.09, 0.07, 0.03, [0.10, 0.20, 0.16]);
                    B(-0.30, 0.62, -0.20, 0.60, 0.70, 0.40, vRobe);              // brown robe body
                    B(-0.26, 0.96,  0.18, 0.52, 0.20, 0.06, vRobe2);             // crossed arms!
                    B(-0.32, 0.10, -0.16, 0.64, 0.30, 0.32, vRobe2);             // robe skirt
                    B(-0.44, 0.92, -0.06, 0.14, 0.44, 0.18, vSkin);              // arms
                    B( 0.30, 0.92, -0.06, 0.14, 0.44, 0.18, vSkin);
                    B(-0.22, 0.00, -0.10, 0.18, 0.14, 0.22, [0.30, 0.20, 0.12]); // shoes
                    B( 0.04, 0.00, -0.10, 0.18, 0.14, 0.22, [0.30, 0.20, 0.12]);
                } else if (m.type === 'door_watcher') {
                    // 🕴️ THE WATCHER: impossibly tall pale dude in a black suit — huge hollow eyes, tiny red pupils, endless arms.
                    // Absolutely motionless while it stares at you through your doorway (then it walks... fast).
                    const wTwitch = (!m.doorFrozen && Math.sin(elapsed * 17 + m.x) > 0.8) ? (Math.sin(elapsed * 39) * 0.05) : 0;
                    const wSkin = hurtTint ? [1.0, 0.4, 0.45] : [0.92, 0.90, 0.84];
                    const wSuit = hurtTint ? [0.55, 0.12, 0.18] : [0.05, 0.05, 0.09];
                    const wVoid = [0.01, 0.01, 0.02];
                    const wRed = [1.0, 0.06, 0.10];
                    const legSwing = m.doorFrozen ? 0 : Math.sin(elapsed * 9 + m.x) * 0.10;
                    B(-0.20, 0.02, -0.13 + legSwing, 0.17, 0.95, 0.20, wSuit);              // long legs
                    B( 0.05, 0.02, -0.13 - legSwing, 0.17, 0.95, 0.20, wSuit);
                    B(-0.34, 0.95, -0.20, 0.68, 1.05, 0.40, wSuit);                        // tall black suit torso
                    B(-0.05, 1.30,  0.20, 0.10, 0.55, 0.04, [0.75, 0.06, 0.10]);            // blood-red tie
                    B(-0.52, 0.75, -0.08, 0.13, 1.35, 0.16, wSuit);                        // endless arms hanging past the knees
                    B( 0.39, 0.75, -0.08, 0.13, 1.35, 0.16, wSuit);
                    B(-0.54, 0.62, -0.10, 0.17, 0.22, 0.20, wSkin);                        // long pale hands
                    B( 0.37, 0.62, -0.10, 0.17, 0.22, 0.20, wSkin);
                    B(-0.27 + wTwitch, 2.02, -0.24, 0.54, 0.62, 0.48, wSkin);              // tall pale bald head, staring straight at you
                    B(-0.19 + wTwitch, 2.34,  0.24, 0.15, 0.20, 0.04, wVoid);              // huge hollow eye sockets
                    B( 0.05 + wTwitch, 2.34,  0.24, 0.15, 0.20, 0.04, wVoid);
                    B(-0.13 + wTwitch, 2.42,  0.28, 0.05, 0.05, 0.03, wRed);               // tiny pinpoint crimson pupils (locked on YOU)
                    B( 0.11 + wTwitch, 2.42,  0.28, 0.05, 0.05, 0.03, wRed);
                    B(-0.13 + wTwitch, 2.08,  0.25, 0.26, 0.05, 0.03, wVoid);              // thin flat lipless mouth
                } else if (m.type === 'ghost') {
                    // 👻☠️ TERRIFYING HORROR-MOVIE BANSHEE/WRAITH: twitching skull, bleeding void eyes, red pupils, unhinged fanged jaw & clawed arms!
                    const gPulse = 0.80 + 0.20 * Math.sin(elapsed * 5.2 + m.x);
                    const twitch = Math.sin(elapsed * 23 + m.z) > 0.72 ? (Math.sin(elapsed * 41) * 0.08) : 0;
                    const gRobe = hurtTint ? [1.0, 0.25, 0.3] : [0.16, 0.14, 0.22];
                    const gPale = hurtTint ? [1.0, 0.45, 0.5] : [0.84 * gPulse, 0.82 * gPulse, 0.88 * gPulse];
                    const gVoid = [0.02, 0.01, 0.03];
                    const gBlood = [0.88, 0.05, 0.08];
                    const gRed = [1.0, 0.08, 0.12];
                    B(-0.38, 0.48, -0.28, 0.76, 1.25, 0.56, gRobe);                           // tattered dark wraith shroud
                    B(-0.30 + twitch, 1.48, -0.28, 0.60, 0.68, 0.56, gPale);                  // elongated gaunt twitching skull!
                    B(-0.21 + twitch, 1.78,  0.28, 0.16, 0.22, 0.04, gVoid);                  // deep hollow eye sockets!
                    B( 0.05 + twitch, 1.78,  0.28, 0.16, 0.22, 0.04, gVoid);
                    B(-0.16 + twitch, 1.85,  0.31, 0.06, 0.06, 0.03, gRed);                   // blazing pinpoint crimson pupils!
                    B( 0.10 + twitch, 1.85,  0.31, 0.06, 0.06, 0.03, gRed);
                    B(-0.16 + twitch, 1.62,  0.29, 0.04, 0.18, 0.03, gBlood);                 // dark crimson tear streaks!
                    B( 0.12 + twitch, 1.60,  0.29, 0.04, 0.20, 0.03, gBlood);
                    const jawDrop = 0.28 + Math.abs(Math.sin(elapsed * 9 + m.x)) * 0.12;
                    B(-0.18 + twitch, 1.50 - jawDrop * 0.4, 0.28, 0.36, jawDrop, 0.05, gVoid); // huge unhinged screaming jaw!
                    for (let f = -1; f <= 1; f++) {
                        B(f * 0.10 - 0.02 + twitch, 1.60, 0.31, 0.04, 0.09, 0.03, [0.98, 0.96, 0.92]); // razor upper fangs!
                        B(f * 0.10 - 0.02 + twitch, 1.50 - jawDrop * 0.4, 0.31, 0.04, 0.07, 0.03, [0.98, 0.96, 0.92]);
                    }
                    // Long crooked spindly clawed arms reaching straight toward you!
                    B(-0.56, 1.05, -0.04, 0.14, 0.16, 0.88, gRobe);
                    B( 0.42, 1.05, -0.04, 0.14, 0.16, 0.88, gRobe);
                    B(-0.58, 1.04,  0.80, 0.18, 0.14, 0.22, gBlood);                          // long crimson claws!
                    B( 0.40, 1.04,  0.80, 0.18, 0.14, 0.22, gBlood);
                    // Exposed jagged ribs & floating tattered shroud tails
                    B(-0.22, 1.18, 0.26, 0.44, 0.07, 0.06, gPale);
                    B(-0.18, 0.98, 0.26, 0.36, 0.07, 0.06, gPale);
                    B(-0.34, 0.16 + Math.sin(elapsed * 6 + m.x) * 0.08, -0.22, 0.18, 0.38, 0.44, gRobe);
                    B( 0.16, 0.12 + Math.cos(elapsed * 5 + m.z) * 0.08, -0.22, 0.18, 0.42, 0.44, gRobe);
                    const wa = elapsed * 4.5 + m.x;
                    B(Math.cos(wa) * 0.72, 1.9 + Math.sin(wa * 2) * 0.2, Math.sin(wa) * 0.72, 0.12, 0.12, 0.12, gRed);
                } else if (m.type === 'horror_boss') {
                    // ☠️👁️ TOWERING 7.5-BLOCK CASTLE HORROR BOSS: Nightmarish Reaper Demon with 5 glowing crimson eyes, twisted horns, tattered wings & massive scythe!
                    const scH = (m.height || 7.5) / 7.5;
                    const HB = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(dynVerts, m.x, m.y, m.z, m.yaw, lx * scH, ly * scH, lz * scH, sx * scH, sy * scH, sz * scH, col);
                    const hTwitch = Math.sin(elapsed * 19 + (m.castleId || 0)) > 0.76 ? Math.sin(elapsed * 43) * 0.18 : 0;
                    const hPulse = 0.72 + 0.28 * Math.sin(elapsed * 7.0);
                    const hVoid = hurtTint ? [1.0, 0.25, 0.3] : [0.05, 0.03, 0.07];
                    const hCloak = hurtTint ? [0.95, 0.2, 0.25] : [0.12, 0.05, 0.14];
                    const hBone = [0.88, 0.85, 0.80];
                    const hRed = [1.0 * hPulse, 0.06 * hPulse, 0.10 * hPulse];
                    const hCrimson = [0.58, 0.03, 0.07];
                    // Massive hovering tattered reaper cloak torso
                    HB(-1.35, 1.0, -0.85, 2.70, 4.10, 1.70, hCloak);
                    HB(-1.10, 0.2 + Math.sin(elapsed * 4) * 0.25, -0.70, 0.70, 1.1, 1.40, hVoid);
                    HB( 0.40, 0.1 + Math.cos(elapsed * 4.5) * 0.25, -0.70, 0.70, 1.2, 1.40, hVoid);
                    // Exposed glowing ribcage & pulsing blood-red nightmare heart!
                    HB(-0.55, 2.95, 0.72, 1.10, 1.15, 0.28, hRed);
                    for (let rb = 0; rb < 4; rb++) {
                        HB(-0.98, 4.25 - rb * 0.42, 0.86, 1.96, 0.18, 0.16, hBone);
                    }
                    // Giant hooded horror skull with 5 glowing crimson eyes!
                    HB(-1.05 + hTwitch, 5.10, -0.95, 2.10, 2.05, 1.90, hVoid);
                    HB(-0.82 + hTwitch, 5.20, -0.60, 1.64, 1.68, 1.48, hBone);
                    // 5 blazing eyes (2 main + 1 giant third eye + 2 creepy outer eyes!)
                    HB(-0.56 + hTwitch, 6.20, 0.86, 0.34, 0.30, 0.08, hVoid);
                    HB( 0.22 + hTwitch, 6.20, 0.86, 0.34, 0.30, 0.08, hVoid);
                    HB(-0.46 + hTwitch, 6.28, 0.92, 0.16, 0.16, 0.06, hRed);
                    HB( 0.30 + hTwitch, 6.28, 0.92, 0.16, 0.16, 0.06, hRed);
                    HB(-0.14 + hTwitch, 6.56, 0.90, 0.28, 0.22, 0.06, hRed); // giant 3rd eye!
                    HB(-0.74 + hTwitch, 6.46, 0.88, 0.14, 0.12, 0.05, hRed);
                    HB( 0.60 + hTwitch, 6.46, 0.88, 0.14, 0.12, 0.05, hRed);
                    // Unhinged gaping fanged jaw
                    const bJaw = 0.52 + Math.abs(Math.sin(elapsed * 6.5)) * 0.34;
                    HB(-0.58 + hTwitch, 5.38 - bJaw * 0.45, 0.84, 1.16, bJaw, 0.14, hVoid);
                    for (let f = -2; f <= 2; f++) {
                        HB(f * 0.22 - 0.05 + hTwitch, 5.58, 0.92, 0.10, 0.22, 0.08, [1.0, 0.98, 0.94]);
                        HB(f * 0.22 - 0.05 + hTwitch, 5.38 - bJaw * 0.45, 0.92, 0.10, 0.18, 0.08, hCrimson);
                    }
                    // Giant curved twisted crimson-black demon horns!
                    HB(-1.15 + hTwitch, 6.95, -0.20, 0.42, 1.15, 0.42, hVoid);
                    HB(-1.60 + hTwitch, 7.80, -0.05, 0.34, 0.95, 0.34, hCrimson);
                    HB( 0.73 + hTwitch, 6.95, -0.20, 0.42, 1.15, 0.42, hVoid);
                    HB( 1.26 + hTwitch, 7.80, -0.05, 0.34, 0.95, 0.34, hCrimson);
                    // Giant flapping tattered shadow wings!
                    const wFlap = Math.sin(elapsed * 3.8 + (m.castleId || 0)) * 0.85;
                    HB(-4.85, 3.60 + wFlap, -1.05, 3.55, 1.95, 0.22, hVoid);
                    HB(-4.95, 3.20 + wFlap, -1.05, 3.65, 0.32, 0.26, hCrimson);
                    HB( 1.30, 3.60 + wFlap, -1.05, 3.55, 1.95, 0.22, hVoid);
                    HB( 1.30, 3.20 + wFlap, -1.05, 3.65, 0.32, 0.26, hCrimson);
                    // Spindly clawed left arm + massive right arm gripping a giant glowing crimson SCYTHE!
                    HB(-2.15, 2.75, 0.10, 0.72, 2.15, 0.72, hCloak);
                    HB(-2.20, 2.65, 0.70, 0.78, 0.55, 1.10, hCrimson);
                    HB( 1.43, 2.85, 0.10, 0.72, 2.15, 0.72, hCloak);
                    HB( 1.78, 0.40, 1.15, 0.22, 6.80, 0.22, hVoid);                           // giant scythe shaft!
                    HB( 1.65, 6.45, 1.15, 0.32, 0.65, 2.85, [0.92, 0.94, 0.98]);              // razor scythe blade!
                    HB( 1.60, 6.25, 1.25, 0.38, 0.24, 2.95, hRed);                            // glowing blood-red blade edge!
                    // 3 orbiting screaming phantom skulls!
                    for (let sk = 0; sk < 3; sk++) {
                        const sa = elapsed * 2.6 + sk * (Math.PI * 2 / 3);
                        HB(Math.cos(sa) * 2.6 - 0.32, 4.6 + Math.sin(sa * 2) * 0.5, Math.sin(sa) * 2.6 - 0.32, 0.64, 0.64, 0.64, hBone);
                        HB(Math.cos(sa) * 2.6 - 0.12, 4.8 + Math.sin(sa * 2) * 0.5, Math.sin(sa) * 2.6 + 0.30, 0.24, 0.20, 0.08, hRed);
                    }
                    // 🩸 Extra horror detail: exposed spine, stringy hair, blood drips, long claws & a jagged torn cloak hem!
                    for (let sv = 0; sv < 6; sv++) HB(-0.28, 4.9 - sv * 0.62, -1.78, 0.56, 0.30, 0.22, hBone); // spine vertebrae down the back
                    for (let hs = 0; hs < 4; hs++) {
                        const hx = (hs % 2 === 0 ? -1 : 1) * (0.95 + (hs > 1 ? 0.35 : 0));
                        HB(hx + hTwitch + Math.sin(elapsed * 3.1 + hs * 1.7) * 0.10, 4.55, 0.10, 0.13, 1.9 + Math.sin(elapsed * 2.3 + hs) * 0.25, 0.13, hVoid); // stringy grave hair
                    }
                    for (let dr = 0; dr < 3; dr++) HB(-0.35 + dr * 0.35 + hTwitch, 5.02 - (0.35 + 0.28 * Math.abs(Math.sin(elapsed * 3.7 + dr * 2.1))), 0.94, 0.09, 0.55 + 0.4 * Math.abs(Math.sin(elapsed * 3.7 + dr * 2.1)), 0.09, hCrimson); // dripping blood
                    for (let cl = 0; cl < 3; cl++) HB(-2.45 + cl * 0.28, 1.95, 1.55, 0.11, 0.75, 0.11, hBone); // long bone claws on the left hand
                    for (let ck = 0; ck < 5; ck++) {
                        const sway = Math.sin(elapsed * 4.2 + ck * 1.3) * 0.16;
                        HB(-1.75 + ck * 0.68, -0.15 - (ck % 2) * 0.42 + sway, -0.85, 0.5, 1.15 + (ck % 2) * 0.55, 1.7, hVoid); // jagged torn cloak spikes
                    }
                    HB(-0.40 + hTwitch, 6.85, 0.55, 0.8, 0.5, 0.1, hVoid); // cracked dark plate centred on the skull crown
                } else if (m.type === 'horror_spider') {
                    // 🕷️ COLOSSAL HORROR SPIDER MOTHER: huge chitin body, 8 glowing eyes on the head front, venom fangs & 8 giant animated legs!
                    // ⚠️ SB takes the box CORNER (min x/y/z) like every other monster — never its centre.
                    const scS = (m.height || 132) / 34;
                    const SB = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(dynVerts, m.x, m.y, m.z, m.yaw, lx * scS, ly * scS, lz * scS, sx * scS, sy * scS, sz * scS, col);
                    const sChitin = hurtTint ? [0.95, 0.3, 0.3] : [0.10, 0.07, 0.13];
                    const sDark = hurtTint ? [0.8, 0.22, 0.22] : [0.17, 0.12, 0.23];
                    const sEye = [1.0, 0.12 + 0.08 * Math.sin(elapsed * 6), 0.12];
                    const sBone = [0.9, 0.88, 0.8];
                    SB(-8.5, 18, -16.5, 17, 14, 19, sChitin);  // huge abdomen (x -8.5..8.5, centred on the legs below)
                    SB(-7, 17.5, 0.5, 14, 11, 13, sDark);     // thorax
                    SB(SPIDER_HEAD.x0, SPIDER_HEAD.y0, 11.5, 10, 8, 9, sChitin); // head: x -5..5, y 17..25, front z = 20.5
                    // 👁️ All 8 eyes sit ON the head front (SPIDER_EYES rects) and protrude past it (20.3 -> 20.85).
                    for (const e of SPIDER_EYES) SB(e.x0, e.y0, SPIDER_HEAD.frontZ - 0.2, e.x1 - e.x0, e.y1 - e.y0, 0.55, sEye);
                    // Angry chitin brow ridges over the main eye pair + dark mouth plate with bone teeth between the fangs.
                    SB(-4.5, 23.95, SPIDER_HEAD.frontZ - 0.25, 2.2, 0.55, 0.65, sDark);
                    SB(2.3, 23.95, SPIDER_HEAD.frontZ - 0.25, 2.2, 0.55, 0.65, sDark);
                    SB(-1.9, 17.2, SPIDER_HEAD.frontZ - 0.2, 3.8, 2, 0.5, [0.16, 0.02, 0.05]); // mouth plate
                    for (let tt = -1; tt <= 1; tt++) SB(tt * 1.2 - 0.22, 18.9, SPIDER_HEAD.frontZ + 0.25, 0.45, 0.7, 0.3, sBone); // bone teeth
                    // Venom fangs hang from the lower head front (tips reach y 15.3, front z 21.8), flanked by clawed pedipalps.
                    SB(-3.15, 16.8, 20.25, 1.1, 3.2, 1.1, sBone);
                    SB(2.05, 16.8, 20.25, 1.1, 3.2, 1.1, sBone);
                    SB(-3.0, 15.3, 21.0, 0.8, 1.8, 0.8, sBone);
                    SB(2.2, 15.3, 21.0, 0.8, 1.8, 0.8, sBone);
                    SB(-4.3, 19.8, 19.6, 0.7, 1.6, 1.4, sDark); // left pedipalp upper claw
                    SB(3.6, 19.8, 19.6, 0.7, 1.6, 1.4, sDark);  // right pedipalp upper claw
                    SB(-4.15, 17.6, 20.6, 0.55, 1.4, 1.15, sBone); // left pedipalp bone tip
                    SB(3.6, 17.6, 20.6, 0.55, 1.4, 1.15, sBone);   // right pedipalp bone tip
                    SB(-2.25, 31.75, -12, 4.5, 3.5, 10, sDark); // abdomen shell plate (centred on abdomen top)
                    for (let spk = 0; spk < 5; spk++) SB(-6 + spk * 3 - 0.6, 32.8, -14 + spk * 3.5 - 0.6, 1.2, 3.4, 1.2, sChitin); // back spikes
                    const sPulse = 0.6 + 0.4 * Math.sin(elapsed * 5);
                    SB(-3, 15.25, -12, 6, 4.5, 8, [0.15 + 0.85 * sPulse * 0.6, 0.1, 0.18]); // glowing venom sac under the abdomen
                    // 8 colossal walking legs like a real spider: thick femur up to a raised knee, tapering tibia down, flat tarsus toe on the ground.
                    // Each part is a CONTINUOUS overlapping chain of boxes (step <= 55% of box size, so neighbours always touch —
                    // the old 3-boxes-per-segment version left ~20-block gaps and read as floating dots).
                    const strideAmp = m.moving ? 3.4 : 0.5;
                    const legPart = (a, b, s0, s1, col) => {
                        const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
                        const steps = Math.max(2, Math.ceil(len / (((s0 + s1) / 2) * 0.55)));
                        for (let si2 = 0; si2 <= steps; si2++) {
                            const f = si2 / steps;
                            const sz2 = s0 + (s1 - s0) * f;
                            SB(a[0] + (b[0] - a[0]) * f - sz2 / 2, a[1] + (b[1] - a[1]) * f - sz2 / 2, a[2] + (b[2] - a[2]) * f - sz2 / 2, sz2, sz2, sz2, col);
                        }
                    };
                    for (let side = -1; side <= 1; side += 2) {
                        for (let li3 = 0; li3 < 4; li3++) {
                            const hipZ = 12 - li3 * 7;
                            const phase = (li3 % 2 === 0 ? 0 : Math.PI) + (side > 0 ? Math.PI : 0);
                            const stepSwing = Math.sin(elapsed * (m.moving ? 2.6 : 0.7) + phase) * strideAmp;
                            const hip = [side * 7, 26, hipZ];
                            const knee = [side * 21, 33 + Math.abs(stepSwing) * 0.7, hipZ + stepSwing * 0.6];
                            const foot = [side * 31, 1.2, hipZ + stepSwing + (li3 - 1.5) * 2];
                            const toe = [foot[0] + side * 2.0, 0.55, foot[2] + 5.0]; // tarsus lying flat on the ground, pointing forward
                            legPart(hip, knee, 3.0, 2.3, sDark);   // femur: hip out+up to the raised knee
                            legPart(knee, foot, 2.1, 1.15, sChitin); // tibia: tapering down to the foot
                            legPart(foot, toe, 1.15, 0.65, sDark);   // tarsus toe flat on the ground
                            SB(knee[0] - 1.55, knee[1] - 1.55, knee[2] - 1.55, 3.1, 3.1, 3.1, sDark); // knee joint knob
                            SB(hip[0] - 1.7, hip[1] - 1.7, hip[2] - 1.7, 3.4, 3.4, 3.4, sDark);      // hip joint buried in the thorax side
                        }
                    }
                    // 🕸️ Web strand from mouth to snared prey (sagging white silk, cocoon wraps at the prey)
                    if (m.webbed) {
                        const prey2 = m.webbed === 'player' ? player : m.webbed;
                        if (prey2) {
                            const wm2 = spiderMouthPos(m);
                            const py2 = prey2.y + (m.webbed === 'player' ? 0.9 : 0.8);
                            const wLen = Math.hypot(wm2.x - prey2.x, wm2.y - py2, wm2.z - prey2.z) || 1;
                            const wCol = [0.96, 0.96, 0.98];
                            const wSteps = 16;
                            for (let wi = 1; wi <= wSteps; wi++) {
                                const f2 = wi / wSteps;
                                const sag = Math.sin(f2 * Math.PI) * wLen * 0.07;
                                const bx2 = wm2.x + (prey2.x - wm2.x) * f2, by2 = wm2.y + (py2 - wm2.y) * f2 - sag, bz2 = wm2.z + (prey2.z - wm2.z) * f2;
                                const wSz = 0.34 * scS * (1 - f2 * 0.3);
                                pushBox(dynVerts, bx2 - wSz / 2, by2 - wSz / 2, bz2 - wSz / 2, wSz, wSz, wSz, wCol);
                            }
                            for (let ci2 = 0; ci2 < 4; ci2++) { // silk wraps binding the prey
                                const ca2 = elapsed * 3 + ci2 * 1.7;
                                const wr2 = 0.75;
                                pushBox(dynVerts, prey2.x + Math.cos(ca2) * wr2 - 0.3, py2 - 0.4 + ci2 * 0.35, prey2.z + Math.sin(ca2) * wr2 - 0.3, 0.6, 0.3, 0.6, wCol);
                            }
                        }
                    }
                } else if (m.type === 'spider') {
                    // 🕷️ Normal Rideable Spider: dark charcoal Minecraft spider with 8 animated legs, glowing red eyes & purple saddle when tamed/ridden!
                    const spBlk = hurtTint ? [1.0, 0.32, 0.32] : [0.13, 0.12, 0.16];
                    const spChit = hurtTint ? [0.85, 0.25, 0.25] : [0.22, 0.20, 0.26];
                    const spEye = [1.0, 0.10, 0.14];
                    const legS = Math.sin(elapsed * (m.moving ? 14 : 3.5) + m.x) * (m.moving ? 0.18 : 0.04);
                    B(-0.34, 0.34, -0.78, 0.68, 0.44, 0.68, spBlk);   // rounded abdomen
                    B(-0.26, 0.38, -0.10, 0.52, 0.34, 0.46, spChit);  // thorax
                    B(-0.24, 0.36,  0.34, 0.48, 0.36, 0.40, spBlk);   // head
                    // Glowing crimson spider eyes on head front (z = 0.74)
                    B(-0.19, 0.54,  0.74, 0.11, 0.09, 0.04, spEye);
                    B( 0.08, 0.54,  0.74, 0.11, 0.09, 0.04, spEye);
                    B(-0.14, 0.44,  0.74, 0.08, 0.06, 0.04, spEye);
                    B( 0.06, 0.44,  0.74, 0.08, 0.06, 0.04, spEye);
                    if (m.tamed || m.mountedBy === 'player') {
                        B(-0.24, 0.72, -0.58, 0.48, 0.09, 0.46, [0.55, 0.30, 0.88]); // cozy rider saddle!
                    }
                    // 8 jointed spider legs (4 left, 4 right)
                    for (let side = -1; side <= 1; side += 2) {
                        for (let li = 0; li < 4; li++) {
                            const lz = 0.28 - li * 0.24;
                            const sw = (li % 2 === 0 ? legS : -legS) * side;
                            const x1 = side > 0 ? 0.26 : -0.70;
                            const x2 = side > 0 ? 0.62 : -0.82;
                            B(x1, 0.42, lz + sw * 0.5, 0.44, 0.10, 0.10, spChit);
                            B(x2, 0.02, lz + sw,       0.14, 0.44, 0.10, spBlk);
                        }
                    }
                } else if (m.type === 'godzilla') {
                    // 🦖⚡ COLOSSAL 68-BLOCK GODZILLA KAIJU: scaly titan, swaying tail, opening atomic jaw & glowing blue dorsal spines!
                    const scG = (m.height || 68) / 70;
                    const G = (lx, ly, lz, sx, sy, sz, col) => pushLocalBox(dynVerts, m.x, m.y, m.z, m.yaw, lx * scG, ly * scG, lz * scG, sx * scG, sy * scG, sz * scG, col);
                    const gSkin = hurtTint ? [1.0, 0.34, 0.34] : [0.13, 0.17, 0.19];
                    const gDark = hurtTint ? [0.75, 0.20, 0.20] : [0.08, 0.10, 0.12];
                    const gBelly = hurtTint ? [0.95, 0.48, 0.42] : [0.24, 0.29, 0.27];
                    const gClaw = [0.90, 0.91, 0.84];
                    const charging = (m.chargeT || 0) > 0;
                    const firing = (m.laserActiveT || 0) > 0;
                    const chargeProg = charging ? Math.max(0, Math.min(1, 1 - (m.chargeT / 1.65))) : (firing ? 1.0 : 0.0);
                    const gEye = (charging || firing) ? [0.24, 0.98, 1.0] : [1.0, 0.80, 0.16];
                    const stepL = Math.sin(m.stride || 0) * 1.9;
                    const stepR = -stepL;
                    const tailSway = Math.sin(elapsed * 2.1 + m.x) * 3.4;

                    // 1) Massive Kaiju Feet & Claws + Muscular Thunder Thighs (y = 0..24)
                    G(-10.8, 0, -5.0 + stepL, 8.0, 4.4, 11.5, gDark);
                    G(  2.8, 0, -5.0 + stepR, 8.0, 4.4, 11.5, gDark);
                    for (const cxOff of [-10.0, -7.4, -4.8]) G(cxOff, 0.2, 6.2 + stepL, 1.8, 2.2, 3.0, gClaw);
                    for (const cxOff of [  3.6,  6.2,  8.8]) G(cxOff, 0.2, 6.2 + stepR, 1.8, 2.2, 3.0, gClaw);
                    G(-10.2, 4.2, -4.4 + stepL * 0.7, 7.2, 11.5, 9.2, gSkin);
                    G(  3.0, 4.2, -4.4 + stepR * 0.7, 7.2, 11.5, 9.2, gSkin);
                    G(-11.4, 14.5, -5.8 + stepL * 0.4, 9.4, 12.5, 11.8, gSkin); // huge thunder thighs
                    G(  2.0, 14.5, -5.8 + stepR * 0.4, 9.4, 12.5, 11.8, gSkin);

                    // 2) Colossal Tapered Reptilian Torso & Armored Plated Belly (y = 22..52)
                    G(-10.8, 22.0, -7.8, 21.6, 17.5, 16.2, gSkin);
                    G( -9.2, 37.5, -6.4, 18.4, 14.5, 14.2, gSkin);
                    G( -7.4, 23.0,  7.4, 14.8, 26.5,  2.4, gBelly); // ribbed kaiju chest plates!
                    for (let rb = 0; rb < 5; rb++) G(-6.8, 25.0 + rb * 4.8, 9.3, 13.6, 1.4, 0.8, gDark);

                    // 3) Sweeping 5-Segment Animated Kaiju Tail (lz = -8 .. -48)
                    for (let ts = 0; ts < 5; ts++) {
                        const tw = Math.max(2.6, 11.4 - ts * 2.1);
                        const th = Math.max(2.4, 11.0 - ts * 2.0);
                        const tl = 8.4;
                        const sway = tailSway * ((ts + 1) * 0.32);
                        const ty = Math.max(1.2, 15.0 - ts * 3.1);
                        const tz = -15.5 - ts * 7.6;
                        G(-tw * 0.5 + sway, ty, tz, tw, th, tl, ts % 2 === 0 ? gSkin : gDark);
                    }

                    // 4) Muscular Clawed Kaiju Arms
                    G(-15.8, 36.5, -1.0, 5.6, 12.0, 6.2, gSkin);
                    G( 10.2, 36.5, -1.0, 5.6, 12.0, 6.2, gSkin);
                    G(-16.2, 34.0,  3.8, 5.2,  5.6, 8.8, gDark);
                    G( 11.0, 34.0,  3.8, 5.2,  5.6, 8.8, gDark);
                    for (const ac of [-15.8, -14.0, -12.2]) G(ac, 33.4, 12.2, 1.2, 2.2, 2.8, gClaw);
                    for (const ac of [ 11.4,  13.2,  15.0]) G(ac, 33.4, 12.2, 1.2, 2.2, 2.8, gClaw);

                    // 5) Thick Kaiju Neck, Fierce Sculpted Head & HINGED OPENING ATOMIC JAW (y = 50..68)
                    G(-6.4, 50.0, -4.4, 12.8, 9.5, 11.2, gSkin);
                    G(-6.0, 58.0, -3.6, 12.0, 8.6, 11.8, gSkin);         // cranium
                    G(-5.0, 58.6,  7.4, 10.0, 5.4,  8.6, gSkin);         // upper snout!
                    // Eyes+brows sit ON the cranium front (z 8.2) ABOVE the snout (top y 64) and protrude past it —
                    // the old boxes were inside the cranium/snout volume, so the eyes never showed at all.
                    G(-5.2, 66.0,  7.9,  2.8,  0.6,  0.7, gDark);         // fierce brow ridges (cranium top is 66.6)
                    G( 2.4, 66.0,  7.9,  2.8,  0.6,  0.7, gDark);
                    G(-4.9, 64.2,  7.8,  2.2,  1.8,  1.0, gEye);          // blazing Kaiju eyes!
                    G( 2.7, 64.2,  7.8,  2.2, 1.8,  1.0, gEye);
                    // Hinged lower jaw drops open when charging/firing the Atomic Mouth Laser!
                    const jawDrop = (m.jawOpen || 0) * 3.8;
                    G(-4.4, 55.2 - jawDrop,  5.8,  8.8, 3.0,  9.4, gDark);
                    // Sharp white fangs along upper & lower jaws!
                    for (let fx = -3.8; fx <= 3.0; fx += 2.2) {
                        G(fx, 57.4, 14.2, 1.0, 1.5, 1.0, gClaw);
                        G(fx, 57.6 - jawDrop, 13.6, 1.0, 1.4, 1.0, gClaw);
                    }
                    // Blazing Cyan-White Atomic Throat Glow inside open jaws!
                    if (charging || firing) {
                        const glowP = 0.78 + 0.22 * Math.sin(elapsed * 24.0);
                        G(-3.2, 55.6 - jawDrop * 0.45, 10.0, 6.4, 3.0 + jawDrop * 0.6, 6.8, [0.22 * glowP, 0.96 * glowP, 1.0]); // glow spills past jaw front (15.2) so the charge always shows
                        G(-2.0, 56.2 - jawDrop * 0.35, 13.0, 4.0, 2.0 + jawDrop * 0.4, 4.8, [0.92, 0.99, 1.0]);
                    }

                    // 6) ICONIC JAGGED DORSAL PLATES / SPINES (wave-pulse electric atomic blue tail-to-head when charging!)
                    const spineDefs = [
                        // [ly, lz, w, h, d] ordered from tail up to neck!
                        [11.0, -34.0, 2.0, 5.2, 3.4],
                        [15.0, -25.0, 2.4, 7.0, 4.0],
                        [20.5, -16.0, 2.8, 8.8, 4.8],
                        [27.0, -10.5, 3.2, 10.6, 5.6],
                        [34.5, -10.0, 3.6, 12.2, 6.4],
                        [42.0,  -9.2, 3.4, 11.0, 5.8],
                        [49.0,  -7.8, 2.8,  9.0, 4.8],
                        [55.5,  -6.2, 2.2,  6.6, 3.8],
                        [61.5,  -4.8, 1.8,  4.6, 3.0]
                    ];
                    for (let si = 0; si < spineDefs.length; si++) {
                        const [sly, slz, sw, sh, sd] = spineDefs[si];
                        const frac = si / (spineDefs.length - 1);
                        const lit = firing || (charging && chargeProg >= frac * 0.88);
                        const spPulse = 0.80 + 0.20 * Math.sin(elapsed * 20.0 - si * 0.9);
                        const spCol = lit ? [0.18 * spPulse, 0.92 * spPulse, 1.0] : [0.28, 0.34, 0.38];
                        const spTip = lit ? [0.88, 0.99, 1.0] : [0.44, 0.50, 0.56];
                        const tailSw = si < 3 ? tailSway * ((3 - si) * 0.30) : 0;
                        // Center giant maple-leaf jagged dorsal fin + flanking side spines!
                        G(-sw * 0.5 + tailSw, sly, slz - sd * 0.4, sw, sh, sd, spCol);
                        G(-sw * 0.3 + tailSw, sly + sh * 0.72, slz - sd * 0.7, sw * 0.6, sh * 0.48, sd * 0.6, spTip);
                        if (si >= 2 && si <= 6) {
                            G(-sw * 1.55 + tailSw, sly + 1.0, slz - sd * 0.2, sw * 0.65, sh * 0.62, sd * 0.65, spCol);
                            G( sw * 0.90 + tailSw, sly + 1.0, slz - sd * 0.2, sw * 0.65, sh * 0.62, sd * 0.65, spCol);
                        }
                    }
                } else if (m.type === 'kraken') {
                    // 🦑🌊 SUPER POWERFUL OCEAN KRAKEN: colossal abyssal head, golden eyes & 8 articulated writhing tentacles + live wrap coils!
                    const kSkin = hurtTint ? [1.0, 0.38, 0.45] : [0.52, 0.09, 0.22];
                    const kDark = hurtTint ? [0.85, 0.24, 0.30] : [0.30, 0.05, 0.18];
                    const kGlow = [1.0, 0.80, 0.14];
                    const kSuck = [0.96, 0.46, 0.68];
                    const kBob = Math.sin(elapsed * 3.0 + m.x) * 0.22;
                    // Bulbous giant Kraken mantle head + arrow side fins!
                    B(-1.65, 2.2 + kBob, -1.85, 3.30, 3.80, 3.70, kSkin);
                    B(-1.25, 5.8 + kBob, -1.45, 2.50, 1.90, 2.90, kDark);
                    B(-0.80, 7.5 + kBob, -0.95, 1.60, 1.20, 1.90, kSkin);
                    B(-2.90, 5.2 + kBob, -0.75, 1.40, 1.80, 1.50, kDark); // left mantle fin
                    B( 1.50, 5.2 + kBob, -0.75, 1.40, 1.80, 1.50, kDark); // right mantle fin
                    // Fierce glowing predatory golden eyes + menacing beak!
                    B(-1.45, 3.1 + kBob,  1.80, 0.85, 0.72, 0.26, kGlow);
                    B( 0.60, 3.1 + kBob,  1.80, 0.85, 0.72, 0.26, kGlow);
                    B(-1.15, 3.2 + kBob,  2.02, 0.26, 0.52, 0.14, [0.05, 0.03, 0.06]); // slit pupils
                    B( 0.88, 3.2 + kBob,  2.02, 0.26, 0.52, 0.14, [0.05, 0.03, 0.06]);
                    B(-0.65, 1.7 + kBob,  1.50, 1.30, 0.80, 0.90, [0.10, 0.04, 0.08]); // dark beak mouth!

                    // 8 Giant Articulated 5-Segment Writhing Tentacles with Pink Suction Cups!
                    for (let ti = 0; ti < 8; ti++) {
                        const baseAng = (ti / 8) * Math.PI * 2 + m.yaw;
                        const waveP = elapsed * 3.8 + ti * 0.95;
                        for (let seg = 0; seg < 5; seg++) {
                            const frac = (seg + 1) / 5;
                            const reach = 1.6 + seg * 1.45;
                            const swayAng = baseAng + Math.sin(waveP - seg * 0.65) * 0.34;
                            const tx = m.x + Math.sin(swayAng) * reach;
                            const tz = m.z + Math.cos(swayAng) * reach;
                            const ty = m.y + 1.8 + Math.sin(waveP * 1.15 - seg * 0.8) * (0.85 + seg * 0.22) - seg * 0.15;
                            const thick = Math.max(0.36, 0.92 - frac * 0.50);
                            pushBox(dynVerts, tx - thick * 0.5, ty - thick * 0.5, tz - thick * 0.5, thick, thick * 1.15, thick, seg % 2 === 0 ? kSkin : kDark);
                            pushBox(dynVerts, tx - thick * 0.28, ty - thick * 0.58, tz - thick * 0.28, thick * 0.56, thick * 0.22, thick * 0.56, kSuck);
                        }
                    }

                    // 🌀 LIVE 3D COILING WRAP TENTACLES physically wrapped around the Kraken's prey!
                    if (m.wrappedPrey) {
                        const px = m.wrappedPrey === 'player' ? player.x : m.wrappedPrey.x;
                        const py = m.wrappedPrey === 'player' ? (player.y + 0.85) : (m.wrappedPrey.y + 0.75);
                        const pz = m.wrappedPrey === 'player' ? player.z : m.wrappedPrey.z;
                        // 2 thick reaching bridge tentacles from Kraken body -> Prey!
                        for (let br = -1; br <= 1; br += 2) {
                            for (let s = 1; s <= 6; s++) {
                                const t = s / 6;
                                const bx = m.x + (px - m.x) * t + Math.cos(m.yaw) * br * (1 - t) * 1.4;
                                const by = (m.y + 2.0) + (py - (m.y + 2.0)) * t + Math.sin(t * Math.PI + elapsed * 6) * 0.45;
                                const bz = m.z + (pz - m.z) * t - Math.sin(m.yaw) * br * (1 - t) * 1.4;
                                pushBox(dynVerts, bx - 0.34, by - 0.34, bz - 0.34, 0.68, 0.68, 0.68, kSkin);
                            }
                        }
                        // Tight constricting 3D spiral coils wrapping around the prey's torso!
                        const coilR = m.wrappedPrey === 'player' ? 0.92 : 0.82;
                        for (let cs = 0; cs < 14; cs++) {
                            const ca = elapsed * 5.2 + cs * 0.92;
                            const cy = py - 0.55 + (cs / 13) * 1.35;
                            const cx = px + Math.cos(ca) * coilR;
                            const cz = pz + Math.sin(ca) * coilR;
                            pushBox(dynVerts, cx - 0.24, cy - 0.20, cz - 0.24, 0.48, 0.40, 0.48, cs % 2 === 0 ? kSkin : kDark);
                            pushBox(dynVerts, cx - 0.12, cy - 0.22, cz - 0.12, 0.24, 0.12, 0.24, kSuck);
                        }
                    }
                } else {
                    const isHorror = Boolean(hauntedMode || m.hauntedMob);
                    const tw = isHorror && Math.sin(elapsed * 22 + m.x) > 0.74 ? 0.06 : 0;
                    const skin = hurtTint ? [1.0, 0.35, 0.35] : (isHorror ? [0.42, 0.48, 0.44] : [0.25, 0.78, 0.35]);
                    const shirt = isHorror ? [0.10, 0.08, 0.12] : [0.12, 0.52, 0.85];
                    const pants = isHorror ? [0.06, 0.05, 0.08] : [0.25, 0.22, 0.55];
                    B(-0.26 + tw, 1.28, -0.26, 0.52, 0.52, 0.52, skin);
                    B(-0.30, 0.56, -0.18, 0.60, 0.72, 0.36, shirt);
                    B(-0.46, 0.98,  0.02, 0.16, 0.18, isHorror ? 0.74 : 0.52, skin);
                    B( 0.30, 0.98,  0.02, 0.16, 0.18, isHorror ? 0.74 : 0.52, skin);
                    B(-0.26, 0.00, -0.14, 0.22, 0.58, 0.28, pants);
                    B( 0.04, 0.00, -0.14, 0.22, 0.58, 0.28, pants);
                    if (isHorror) {
                        // Exposed blood-stained ribs, glowing red eyes & gaping fanged jaw!
                        B(-0.20, 0.96, 0.18, 0.40, 0.07, 0.05, [0.90, 0.86, 0.80]);
                        B(-0.18, 0.80, 0.18, 0.36, 0.07, 0.05, [0.90, 0.86, 0.80]);
                        B(-0.12, 0.86, 0.19, 0.24, 0.18, 0.04, [0.78, 0.04, 0.07]);
                        B(-0.20 + tw, 1.54, 0.26, 0.14, 0.14, 0.04, [0.03, 0.01, 0.02]);
                        B( 0.06 + tw, 1.54, 0.26, 0.14, 0.14, 0.04, [0.03, 0.01, 0.02]);
                        B(-0.16 + tw, 1.58, 0.29, 0.06, 0.06, 0.03, [1.0, 0.06, 0.08]);
                        B( 0.10 + tw, 1.58, 0.29, 0.06, 0.06, 0.03, [1.0, 0.06, 0.08]);
                        B(-0.16 + tw, 1.30, 0.26, 0.32, 0.18, 0.05, [0.04, 0.01, 0.02]);
                        B(-0.12 + tw, 1.42, 0.29, 0.05, 0.07, 0.02, [0.98, 0.96, 0.92]);
                        B( 0.07 + tw, 1.42, 0.29, 0.05, 0.07, 0.02, [0.98, 0.96, 0.92]);
                        B(-0.48, 0.96, 0.72, 0.20, 0.18, 0.14, [0.80, 0.05, 0.08]);
                        B( 0.28, 0.96, 0.72, 0.20, 0.18, 0.14, [0.80, 0.05, 0.08]);
                    } else {
                        pushAnimalFace(dynVerts, m.x, m.y + bob, m.z, m.yaw, 0.26, 1.28, 0.52, 'normal', true);
                    }
                }
                // ❤️ Floating 3D LOVE HEARTS above farm animals fed Wheat (Minecraft breeding mode)!
                if (BREEDABLE_ANIMALS.has(m.type) && (m.inLove || 0) > 0) {
                    const heartBob = Math.sin(elapsed * 6.0 + m.x) * 0.09;
                    const hTop = ((ANIMAL_META[m.type] || ANIMAL_META.cow).cy + 0.62 + heartBob) / Math.max(0.2, mScale);
                    B(-0.16, hTop, 0.02, 0.13, 0.13, 0.05, [1.0, 0.22, 0.55]);
                    B( 0.03, hTop, 0.02, 0.13, 0.13, 0.05, [1.0, 0.22, 0.55]);
                    B(-0.13, hTop - 0.12, 0.02, 0.26, 0.12, 0.05, [1.0, 0.35, 0.65]);
                    B(-0.04, hTop - 0.22, 0.02, 0.09, 0.10, 0.05, [1.0, 0.55, 0.75]);
                }
            }

            gl.useProgram(colorProg);
            gl.uniformMatrix4fv(cLoc.uProj, false, proj);
            gl.uniformMatrix4fv(cLoc.uView, false, view);
            if (dynFloatLen > 0) {
                if (vaoEnabled && dynVao) {
                    bindGpuVao(dynVao);
                }
                gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf);
                if (dynArr.length > dynBufCap) {
                    dynBufCap = dynArr.length;
                    gl.bufferData(gl.ARRAY_BUFFER, dynArr.byteLength, gl.DYNAMIC_DRAW);
                }
                gl.bufferSubData(gl.ARRAY_BUFFER, 0, dynArr.subarray(0, dynFloatLen));
                if (!vaoEnabled || !dynVao) {
                    gl.enableVertexAttribArray(cLoc.aPos);
                    gl.enableVertexAttribArray(cLoc.aCol);
                    gl.vertexAttribPointer(cLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                    gl.vertexAttribPointer(cLoc.aCol, 3, gl.FLOAT, false, 24, 12);
                }
                gl.drawArrays(gl.TRIANGLES, 0, dynFloatLen / 6);
                if (vaoEnabled) bindGpuVao(null);
            }

            // 3D Selection Wireframe + Growing 3D Block Mining Cracks (separate persistent wireBuf via bufferSubData!)
            if (active && (targetHit || (miningProgress > 0.03 && miningTargetBlock))) {
                wireFloatLen = 0;
                if (targetHit) {
                    const b = targetHit.hit, e = 0.008;
                    const x0 = b.x - e, x1 = b.x + 1 + e, y0 = b.y - e, y1 = b.y + 1 + e, z0 = b.z - e, z1 = b.z + 1 + e;
                    const edges = [
                        [x0,y0,z0,x1,y0,z0],[x1,y0,z0,x1,y0,z1],[x1,y0,z1,x0,y0,z1],[x0,y0,z1,x0,y0,z0],
                        [x0,y1,z0,x1,y1,z0],[x1,y1,z0,x1,y1,z1],[x1,y1,z1,x0,y1,z1],[x0,y1,z1,x0,y1,z0],
                        [x0,y0,z0,x0,y1,z0],[x1,y0,z0,x1,y1,z0],[x1,y0,z1,x1,y1,z1],[x0,y0,z1,x0,y1,z1]
                    ];
                    for (const ln of edges) wireStream.push(ln[0], ln[1], ln[2], 1, 1, 1, ln[3], ln[4], ln[5], 1, 1, 1);
                }
                if (miningProgress > 0.03) {
                    const crackBlk = miningTargetBlock || (targetHit && targetHit.hit);
                    if (crackBlk && world.get(crackBlk.x, crackBlk.y, crackBlk.z) !== 0) {
                        pushBlockCracks(wireStream, crackBlk, miningProgress);
                    }
                }
                if (wireFloatLen > 0) {
                    if (vaoEnabled && wireVao) bindGpuVao(wireVao);
                    gl.bindBuffer(gl.ARRAY_BUFFER, wireBuf);
                    if (wireArr.length > wireBufCap) {
                        wireBufCap = wireArr.length;
                        gl.bufferData(gl.ARRAY_BUFFER, wireArr.byteLength, gl.DYNAMIC_DRAW);
                    }
                    gl.bufferSubData(gl.ARRAY_BUFFER, 0, wireArr.subarray(0, wireFloatLen));
                    if (!vaoEnabled || !wireVao) {
                        gl.enableVertexAttribArray(cLoc.aPos);
                        gl.enableVertexAttribArray(cLoc.aCol);
                        gl.vertexAttribPointer(cLoc.aPos, 3, gl.FLOAT, false, 24, 0);
                        gl.vertexAttribPointer(cLoc.aCol, 3, gl.FLOAT, false, 24, 12);
                    }
                    gl.drawArrays(gl.LINES, 0, wireFloatLen / 6);
                    if (vaoEnabled) bindGpuVao(null);
                }
            }
        }

        function drawHeldBlock3D(tileTop, tileSide) {
            // Crisp 3D isometric Minecraft voxel block in the right hand using the 16x16 grid pixel-art atlas!
            const sz = 24;
            const sX = (tileSide % ATLAS_COLS) * 16, sY = Math.floor(tileSide / ATLAS_COLS) * 16;
            const tX = (tileTop % ATLAS_COLS) * 16, tY = Math.floor(tileTop / ATLAS_COLS) * 16;
            hctx.save();
            hctx.imageSmoothingEnabled = false;
            // Left face (side tile)
            hctx.save();
            hctx.transform(0.86, 0.42, 0, 1.0, -sz * 0.86, -sz * 0.52);
            hctx.drawImage(atlasCanvas, sX, sY, 16, 16, 0, 0, sz, sz);
            hctx.fillStyle = 'rgba(0,0,0,0.12)';
            hctx.fillRect(0, 0, sz, sz);
            hctx.restore();
            // Right face (side tile, shaded)
            hctx.save();
            hctx.transform(0.86, -0.42, 0, 1.0, 0, -sz * 0.10);
            hctx.drawImage(atlasCanvas, sX, sY, 16, 16, 0, 0, sz, sz);
            hctx.fillStyle = 'rgba(0,0,0,0.28)';
            hctx.fillRect(0, 0, sz, sz);
            hctx.restore();
            // Top face (top tile, brightest!)
            hctx.save();
            hctx.transform(0.86, -0.42, 0.86, 0.42, -sz * 0.86, -sz * 0.52);
            hctx.drawImage(atlasCanvas, tX, tY, 16, 16, 0, 0, sz, sz);
            hctx.restore();
            hctx.restore();
        }

        function toggleBossBarsVisibility(forceState) {
            bossBarsVisible = (typeof forceState === 'boolean') ? forceState : !bossBarsVisible;
            try { localStorage.setItem('cube_cc_bossbars_visible', bossBarsVisible ? '1' : '0'); } catch (_) {}
            syncBossBarsBtn();
            return bossBarsVisible;
        }

        function syncBossBarsBtn() {
            try {
                // Update BOTH the toolbar button and the big in-game overlay button (top-right over the canvas)
                document.querySelectorAll('.cc-bossbars-toggle').forEach((b) => {
                    b.textContent = bossBarsVisible
                        ? (b.dataset.onText || '❤️ Boss Bars: ON')
                        : (b.dataset.offText || '🚫 Boss Bars: OFF');
                    b.setAttribute('aria-pressed', bossBarsVisible ? 'true' : 'false');
                });
            } catch (_) {}
        }

        function getActiveBossBars() {
            const bars = [];
            if (titanMech && titanMech.hp > 0) {
                const tags = [titanMech.flying ? '🚀 FLYING' : '🛡️ GROUND'];
                if (opMode) tags.push('👑 10¹⁸× OP');
                if (titanMech.bladeMode) tags.push(opMode ? '⚔️ BLADE 5×' : '⚔️ BLADE 3.5×');
                if (ridingMech && riddenMech === titanMech) tags.push('🎮 PILOTING');
                bars.push({
                    kind: 'titan_mech',
                    label: `🤖 ULTRA TITAN MECH (${tags.join(' • ')})`,
                    hp: titanMech.hp,
                    maxHp: titanMech.maxHp || getEffectiveMechMaxHp(false),
                    c1: titanMech.hurt > 0 ? '#ef4444' : (opMode ? '#ec4899' : (titanMech.bladeMode ? '#f59e0b' : '#06b6d4')),
                    c2: titanMech.hurt > 0 ? '#fb923c' : '#facc15',
                    border: opMode ? '#f472b6' : (titanMech.bladeMode ? '#facc15' : '#22d3ee')
                });
            }
            if (babyMech && babyMech.hp > 0) {
                const pct = Math.round((babyMech.growth || 0) * 100);
                const bTags = [];
                if (babyMech.flying) bTags.push('🚀 FLYING');
                if (babyMech.bladeMode) bTags.push('⚔️ BLADE');
                if (ridingMech && riddenMech === babyMech) bTags.push('🎮 PILOTING');
                else bTags.push(babyMech.grown ? '🛡️ GUARDING' : `${pct}% GROWN`);
                bars.push({
                    kind: 'baby_mech',
                    label: `${babyMech.grown ? '🌟 GROWN TITAN MECH' : '👶 BABY LITTLE MECH'} (${bTags.join(' • ')})`,
                    hp: babyMech.hp,
                    maxHp: babyMech.maxHp || BABY_MECH_START_HP,
                    c1: '#ec4899',
                    c2: '#38bdf8',
                    border: (ridingMech && riddenMech === babyMech) ? '#fde047' : '#f472b6'
                });
            }
            if (wildMech && wildMech.hp > 0 && (wildMech.role === 'mate' || Math.hypot(wildMech.x - player.x, wildMech.z - player.z) < 55)) {
                const wTags = [];
                if (wildMech.flying) wTags.push('🚀 FLYING');
                if (wildMech.bladeMode) wTags.push('⚔️ BLADE');
                if (ridingMech && riddenMech === wildMech) wTags.push('🎮 PILOTING');
                else wTags.push(wildMech.role === 'mate' ? '🛡️ GUARDING' : '🌈 FEED GOD ORE!');
                bars.push({
                    kind: 'wild_mech',
                    label: `${wildMech.role === 'mate' ? '💜 PARTNER TITAN MECH' : '💜 WILD TITAN MECH'} (${wTags.join(' • ')})`,
                    hp: wildMech.hp,
                    maxHp: wildMech.maxHp || TITAN_MECH_MAX_HP,
                    c1: '#9333ea',
                    c2: '#facc15',
                    border: (ridingMech && riddenMech === wildMech) ? '#fde047' : '#c084fc'
                });
            }
            for (const m of mobs) {
                if (m.type === 'dragon') {
                    bars.push({ kind: 'dragon', label: '🐉 ENDER DRAGON', hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || 40, c1: '#a855f7', c2: '#ec4899', border: '#e879f9' });
                } else if (m.type === 'wither') {
                    bars.push({ kind: 'wither', label: '💀 THE WITHER', hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || 60, c1: '#4c1d95', c2: '#9333ea', border: '#c084fc' });
                } else if (m.type === 'warden') {
                    bars.push({ kind: 'warden', label: '🌌 THE WARDEN', hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || 100, c1: '#0e7490', c2: '#22d3ee', border: '#67e8f9' });
                } else if (m.type === 'godzilla' && Math.hypot(m.x - player.x, m.z - player.z) < 140) {
                    const gTag = (m.chargeT || 0) > 0 ? '⚡ CHARGING ATOMIC LASER!' : ((m.laserActiveT || 0) > 0 ? '🔥 ATOMIC BREATH!' : '⚡ ATOMIC TITAN');
                    bars.push({ kind: 'godzilla', label: `🦖 GODZILLA (${gTag})`, hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || GODZILLA_MAX_HP, c1: '#0284c7', c2: '#22d3ee', border: '#38bdf8' });
                } else if (m.type === 'kraken' && Math.hypot(m.x - player.x, m.z - player.z) < 75) {
                    const kTag = m.wrappedPrey ? '🌀 WRAPPING PREY!' : '🌊 DEEP SEA BOSS';
                    bars.push({ kind: 'kraken', label: `🦑 OCEAN KRAKEN (${kTag})`, hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || KRAKEN_MAX_HP, c1: '#9f1239', c2: '#fb7185', border: '#fda4af' });
                } else if (m.type === 'horror_boss' && Math.hypot(m.x - player.x, m.z - player.z) < 95) {
                    bars.push({ kind: 'horror_boss', label: `${m.bossName || '☠️ THE NIGHTMARE REAPER'} (CASTLE BOSS)`, hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || HORROR_BOSS_MAX_HP, c1: '#450a0a', c2: '#dc2626', border: '#f87171' });
                } else if (m.type === 'horror_spider' && Math.hypot(m.x - player.x, m.z - player.z) < 340) {
                    bars.push({ kind: 'horror_spider', label: '🕷️ HORROR SPIDER MOTHER', hp: Math.max(0, Math.ceil(m.hp)), maxHp: m.maxHp || 15000000, c1: '#2e1065', c2: '#7c3aed', border: '#c4b5fd' });
                }
            }
            return bars;
        }

        function renderHUD() {
            hctx.clearRect(0, 0, W, H);
            if (!gl) { H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D', 'WebGL is unavailable in this browser.', '#f59e0b'); return; }
            if (!active) { H_API.drawOverlay(hctx, W, H, '⛏️ CUBECRAFT 3D MINECRAFT+', 'Infinite Biomes, Ambient Occlusion, Wolves, Creepers, Beds, Bows & Flying! Press START!', '#4ade80'); return; }

            const biome = world.getBiomeAt(Math.floor(player.x), Math.floor(player.z));

            // Dynamic Weather Streaks (Rain in Forest/Plains/Desert, Snowflakes in Snow Biome!)
            if (dimension === 'overworld' && weather === 'rain' && player.y >= WATER_Y - 8) {
                hctx.save();
                const isSnow = biome === 'snow';
                hctx.strokeStyle = isSnow ? 'rgba(241, 245, 249, 0.82)' : 'rgba(147, 197, 253, 0.42)';
                hctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
                hctx.lineWidth = 1.6;
                for (let i = 0; i < 36; i++) {
                    const rx = ((i * 97 + elapsed * (isSnow ? 24 : 90)) % (W + 40)) - 20;
                    const ry = ((i * 61 + elapsed * (isSnow ? 85 : 460)) % (H + 40)) - 20;
                    if (isSnow) {
                        hctx.beginPath(); hctx.arc(rx, ry, 2.4, 0, Math.PI * 2); hctx.fill();
                    } else {
                        hctx.beginPath(); hctx.moveTo(rx, ry); hctx.lineTo(rx - 3, ry + 16); hctx.stroke();
                    }
                }
                hctx.restore();
            }

            // Top-Left Coordinates, Dimension, Depth, Time, Weather & Difficulty Badge
            const bLabels = {
                forest: '🌲 Forest', plains: '🌿 Plains', desert: '🏜️ Desert', snow: '🏔️ Snow',
                cherry: '🌸 Cherry Grove', jungle: '🌴 Jungle', badlands: '🏜️ Badlands',
                taiga: '🌲 Taiga', swamp: '🐸 Swamp', mushroom: '🍄 Mushroom', ocean: '🌊 Ocean',
                nether: '🔥 The Nether', end: '🌌 The End'
            };
            const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
            const inCityNow = dimension === 'overworld' && player.y < 32 && Math.hypot(player.x - ANCIENT_CITY.x, player.z - ANCIENT_CITY.z) < 22;
            const depthTag = dimension === 'overworld'
                ? (inCityNow ? ' • 🌌 Ancient City' : (player.y < 32 ? ' • 💎 Deepslate' : (player.y < 54 ? ' • ⛏️ Cave' : '')))
                : '';
            const skyHud = getSkyState(dayPhase);
            const weatherTag = dimension === 'overworld' && weather === 'rain' ? (biome === 'snow' ? ' • ❄️' : ' • 🌧️') : '';
            const timeTxt = dimension === 'nether' ? '🌋 Molten' : (dimension === 'end' ? '🐉 Boss Realm' : skyHud.label);
            const coordTxt = `🌍 ${currentWorldName} • X:${Math.floor(player.x)} Y:${Math.floor(player.y)} Z:${Math.floor(player.z)} • ${bLabels[biome] || bLabels.forest}${depthTag} • ${timeTxt}${weatherTag} • ${diff.icon} ${diff.label}`;
            hctx.save();
            hctx.font = '800 11px Outfit, monospace';
            const coordW = Math.ceil(hctx.measureText(coordTxt).width) + 18;
            hctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            hctx.beginPath(); hctx.roundRect(10, 10, coordW, 24, 10); hctx.fill();
            hctx.fillStyle = '#e2e8f0';
            hctx.textBaseline = 'middle';
            hctx.fillText(coordTxt, 19, 22);
            hctx.restore();

            // Authentic Minecraft 10 Hearts + Hunger Drumsticks + Armor Shields + Underwater Oxygen Bubbles!
            if (mode === 'survival') {
                hctx.save();
                const hw = MAX_HEARTS * 16 + 14;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                hctx.beginPath(); hctx.roundRect(10, 38, hw, 22, 9); hctx.fill();
                const drawHeart = (cx, cy, fillAmt) => {
                    const s = 5.6;
                    const pathHeart = () => {
                        hctx.beginPath();
                        hctx.moveTo(cx, cy + s * 0.85);
                        hctx.bezierCurveTo(cx - s * 1.15, cy + s * 0.15, cx - s * 1.15, cy - s * 0.85, cx - s * 0.45, cy - s * 0.85);
                        hctx.bezierCurveTo(cx - s * 0.1, cy - s * 0.85, cx, cy - s * 0.45, cx, cy - s * 0.35);
                        hctx.bezierCurveTo(cx, cy - s * 0.45, cx + s * 0.1, cy - s * 0.85, cx + s * 0.45, cy - s * 0.85);
                        hctx.bezierCurveTo(cx + s * 1.15, cy - s * 0.85, cx + s * 1.15, cy + s * 0.15, cx, cy + s * 0.85);
                        hctx.closePath();
                    };
                    pathHeart(); hctx.fillStyle = '#334155'; hctx.fill();
                    if (fillAmt > 0) {
                        hctx.save();
                        if (fillAmt < 1) { hctx.beginPath(); hctx.rect(cx - s * 1.4, cy - s * 1.2, s * 1.4, s * 2.4); hctx.clip(); }
                        pathHeart(); hctx.fillStyle = '#ef4444'; hctx.fill();
                        hctx.fillStyle = '#fca5a5'; hctx.fillRect(cx - s * 0.55, cy - s * 0.52, 2.0, 2.0);
                        hctx.restore();
                    }
                    pathHeart(); hctx.strokeStyle = '#0f172a'; hctx.lineWidth = 1.2; hctx.stroke();
                };
                for (let i = 0; i < MAX_HEARTS; i++) {
                    const rem = Math.max(0, Math.min(1, hearts - i));
                    drawHeart(22 + i * 16, 49.5, rem >= 0.75 ? 1 : (rem >= 0.25 ? 0.5 : 0));
                }
                // Hunger Drumsticks pill right below Hearts
                const hungY = 63;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                hctx.beginPath(); hctx.roundRect(10, hungY, hw, 18, 8); hctx.fill();
                for (let i = 0; i < MAX_HUNGER; i++) {
                    const filled = hunger >= i + 0.5;
                    const dx = 22 + i * 16, dy = hungY + 9;
                    hctx.fillStyle = filled ? '#d97706' : '#334155';
                    hctx.beginPath(); hctx.arc(dx - 1.5, dy, 4.2, 0, Math.PI * 2); hctx.fill();
                    hctx.fillStyle = filled ? '#fef3c7' : '#475569';
                    hctx.fillRect(dx + 1.5, dy - 1.5, 4.5, 3);
                }
                // Armor Shield Pill (when wearing Iron / Gold / Diamond / Netherite Armor!)
                if (armor > 0) {
                    const armY = 84;
                    hctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
                    const wornIcons = ARMOR_SLOTS.map(s => equippedArmor[s.id] ? ITEMS[equippedArmor[s.id]].icon : '').join('');
                    const armTxt = `🛡️ Armor: ${armor}/20 (-${Math.round(Math.min(80, armor * 4))}%) ${wornIcons}`;
                    hctx.font = '800 10.5px Outfit, sans-serif';
                    const aw = Math.ceil(hctx.measureText(armTxt).width) + 18;
                    hctx.beginPath(); hctx.roundRect(10, armY, aw, 19, 8); hctx.fill();
                    hctx.fillStyle = armor >= 14 ? '#22d3ee' : (isWearingGoldArmor() ? '#facc15' : '#cbd5e1');
                    hctx.textBaseline = 'middle';
                    hctx.fillText(armTxt, 18, armY + 9.5);
                }
                // Underwater Oxygen Bubbles (when diving!)
                if (air < 10) {
                    const bx0 = W / 2 - 76, by0 = H - 46;
                    hctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
                    hctx.beginPath(); hctx.roundRect(bx0 - 8, by0 - 10, 168, 20, 10); hctx.fill();
                    for (let i = 0; i < 10; i++) {
                        hctx.beginPath();
                        hctx.arc(bx0 + i * 16 + 4, by0, 5.2, 0, Math.PI * 2);
                        hctx.fillStyle = i < Math.ceil(air) ? '#38bdf8' : 'rgba(56,189,248,0.18)';
                        hctx.fill();
                        hctx.strokeStyle = '#e0f2fe'; hctx.lineWidth = 1.2; hctx.stroke();
                    }
                }
                hctx.restore();
            } else if (armor > 0) {
                // Show worn Armor badge even in Creative Mode!
                hctx.save();
                const wornIcons = ARMOR_SLOTS.map(s => equippedArmor[s.id] ? ITEMS[equippedArmor[s.id]].icon : '').join('');
                const armTxt = `🛡️ Wearing Armor: ${armor}/20 ${wornIcons}${isWearingGoldArmor() ? ' • 🐷 Piglins Friendly' : ''}`;
                hctx.font = '800 11px Outfit, sans-serif';
                const aw = Math.ceil(hctx.measureText(armTxt).width) + 18;
                hctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
                hctx.beginPath(); hctx.roundRect(10, 38, aw, 20, 8); hctx.fill();
                hctx.fillStyle = '#38bdf8';
                hctx.textBaseline = 'middle';
                hctx.fillText(armTxt, 19, 48);
                hctx.restore();
            }

            // 🏆 TOP-OF-SCREEN BOSS HEALTH BARS (Ultra Titan Mech, Ender Dragon, The Wither & The Warden!)
            const bossBars = bossBarsVisible ? getActiveBossBars() : [];
            if (bossBars.length > 0) {
                hctx.save();
                const barW = Math.min(410, Math.max(240, W - 210));
                const barX = Math.round(W / 2 - barW / 2);
                let barY = 38;
                for (let bi = 0; bi < Math.min(3, bossBars.length); bi++) {
                    const b = bossBars[bi];
                    const frac = Math.max(0, Math.min(1, b.hp / Math.max(1, b.maxHp)));
                    hctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
                    hctx.strokeStyle = b.border;
                    hctx.lineWidth = 1.6;
                    hctx.beginPath(); hctx.roundRect(barX, barY, barW, 24, 9); hctx.fill(); hctx.stroke();
                    // Inner track
                    const tx = barX + 6, ty = barY + 13, tw = barW - 12, th = 7;
                    hctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
                    hctx.beginPath(); hctx.roundRect(tx, ty, tw, th, 3.5); hctx.fill();
                    if (frac > 0) {
                        const grad = hctx.createLinearGradient(tx, ty, tx + tw, ty);
                        grad.addColorStop(0, b.c1);
                        grad.addColorStop(1, b.c2);
                        hctx.fillStyle = grad;
                        hctx.beginPath(); hctx.roundRect(tx, ty, Math.max(4, tw * frac), th, 3.5); hctx.fill();
                    }
                    hctx.font = '900 10px Outfit, sans-serif';
                    hctx.fillStyle = '#f8fafc';
                    hctx.textAlign = 'left'; hctx.textBaseline = 'top';
                    const hpTxt = `HP ${formatBigNum(b.hp)}/${formatBigNum(b.maxHp)}`;
                    const hpW = Math.ceil(hctx.measureText(hpTxt).width) + 18;
                    hctx.fillText(b.label, barX + 8, barY + 2, Math.max(80, barW - hpW));
                    hctx.textAlign = 'right';
                    hctx.fillStyle = '#fde047';
                    hctx.fillText(hpTxt, barX + barW - 8, barY + 2);
                    barY += 28;
                }
                hctx.restore();
            } else if (godMode && bossBarsVisible) {
                hctx.save();
                const gTxt = '⚡ GOD MODE • Use 🤖 Ultra Titan Mech Spawn Egg to summon a new Mech!';
                hctx.font = '900 11px Outfit, sans-serif';
                const gw = Math.min(W - 24, Math.ceil(hctx.measureText(gTxt).width) + 22);
                const gx = Math.max(12, W / 2 - gw / 2);
                hctx.fillStyle = 'rgba(8, 47, 73, 0.86)';
                hctx.strokeStyle = '#22d3ee'; hctx.lineWidth = 1.6;
                hctx.beginPath(); hctx.roundRect(gx, 38, gw, 22, 10); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#fde047'; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(gTxt, gx + gw / 2, 49, gw - 12);
                hctx.restore();
            }

            // 🚨 STRONG MOB SCANNER 5-SECOND ALERT BANNER!
            if (scannerAlertTimer > 0 && scannerTarget) {
                hctx.save();
                const blink = Math.floor(elapsed * 8) % 2 === 0;
                const scTxt = `🚨 STRONG MOB SCANNER! ${scannerTarget.icon} ${scannerTarget.name.toUpperCase()} (${scannerTarget.dist}m) — ${scannerAlertTimer.toFixed(1)}s`;
                hctx.font = '900 11px Outfit, sans-serif';
                const sw = Math.min(W - 24, Math.ceil(hctx.measureText(scTxt).width) + 26);
                const sx = Math.max(12, Math.round(W / 2 - sw / 2));
                const sy = 38 + Math.min(3, bossBars.length) * 28 + 2;
                hctx.fillStyle = blink ? 'rgba(185, 28, 28, 0.92)' : 'rgba(127, 29, 29, 0.88)';
                hctx.strokeStyle = blink ? '#fde047' : '#fb7185';
                hctx.lineWidth = 2;
                hctx.beginPath(); hctx.roundRect(sx, sy, sw, 23, 10); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#fef08a'; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(scTxt, sx + sw / 2, sy + 11.5, sw - 14);
                hctx.restore();
            }

            if (player.ridingSpider && mobs.includes(player.ridingSpider)) {
                hctx.save();
                const spTxt = '🕷️ RIDING SPIDER • WASD / D-Pad Move • Space Jump • Shift / X Dismount';
                hctx.font = '800 10.5px Outfit, sans-serif';
                const spw = Math.min(W - 20, Math.ceil(hctx.measureText(spTxt).width) + 22);
                const spx = Math.max(10, Math.round(W / 2 - spw / 2));
                const spy = H - 30;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
                hctx.strokeStyle = '#a855f7';
                hctx.lineWidth = 1.6;
                hctx.beginPath(); hctx.roundRect(spx, spy, spw, 22, 9); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#e9d5ff'; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(spTxt, spx + spw / 2, spy + 11, spw - 12);
                hctx.restore();
            }
            // 🤖🎮 RIDING MECH COCKPIT PILOT BANNER, SHIELD GLOW & CROSSHAIR PROMPT!
            if (ridingMech && riddenMech) {
                if (mechShieldActiveTimer > 0) {
                    hctx.save();
                    hctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
                    hctx.lineWidth = 8;
                    hctx.strokeRect(4, 4, W - 8, H - 8);
                    hctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
                    hctx.fillRect(0, 0, W, H);
                    hctx.restore();
                }
                if (mechDashTimer > 0) {
                    hctx.save();
                    hctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
                    hctx.lineWidth = 2.4;
                    for (let sl = 0; sl < 12; sl++) {
                        const ang = (sl / 12) * Math.PI * 2;
                        const r0 = Math.min(W, H) * 0.30, r1 = Math.max(W, H) * 0.65;
                        hctx.beginPath();
                        hctx.moveTo(W * 0.5 + Math.cos(ang) * r0, H * 0.5 + Math.sin(ang) * r0);
                        hctx.lineTo(W * 0.5 + Math.cos(ang) * r1, H * 0.5 + Math.sin(ang) * r1);
                        hctx.stroke();
                    }
                    hctx.restore();
                }
                hctx.save();
                const modeTag = mechLaserCutMode ? 'Touch/Click: 👁️ LASER RUINS' : (riddenMech.bladeMode ? 'Click/B: ⚔️ Hyper Blade' : 'Click/B: ⚡ Hyper Beam');
                const swTag = getRideableMechs().length > 1 ? ' • 🔄 ]: Switch Mech' : '';
                const pTxt = `🎮 ${getMechDisplayName(riddenMech)} • ${modeTag} • N: ${opMode ? '10¹⁸×' : '100,000×'} Nuke • 🚀 FLYING / ⬇️ DOWN${swTag} • X: Exit`;
                hctx.font = '800 10.5px Outfit, sans-serif';
                const pw = Math.min(W - 20, Math.ceil(hctx.measureText(pTxt).width) + 22);
                const px = Math.max(10, Math.round(W / 2 - pw / 2));
                const py = H - 30;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
                hctx.strokeStyle = mechLaserCutMode ? '#fb7185' : '#22c55e';
                hctx.lineWidth = 1.6;
                hctx.beginPath(); hctx.roundRect(px, py, pw, 22, 9); hctx.fill(); hctx.stroke();
                hctx.fillStyle = mechLaserCutMode ? '#fda4af' : '#86efac'; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(pTxt, px + pw / 2, py + 11, pw - 12);
                hctx.restore();
            } else if (godMode && !ridingMech && getHeldItemKey() === 'god_ore' && wildMech && wildMech.role === 'wild') {
                hctx.save();
                const wd = Math.round(Math.hypot(wildMech.x - player.x, wildMech.z - player.z));
                const gHint = wd < 55
                    ? `🌈 HOLDING GOD ORE (×${inv.god_ore || 0}) • 💜 Wild Mech spotted ${wd}m away — touch it to breed!`
                    : `🌈 HOLDING GOD ORE (×${inv.god_ore || 0}) • 👣 Follow the giant Mech footprints to find the distant 2nd Mech!`;
                hctx.font = '800 10.5px Outfit, sans-serif';
                const gw2 = Math.min(W - 24, Math.ceil(hctx.measureText(gHint).width) + 22);
                const gx2 = Math.max(12, Math.round(W / 2 - gw2 / 2));
                hctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
                hctx.strokeStyle = '#c084fc';
                hctx.lineWidth = 1.6;
                hctx.beginPath(); hctx.roundRect(gx2, H - 30, gw2, 22, 9); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#f5d0fe';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(gHint, gx2 + gw2 / 2, H - 19, gw2 - 12);
                hctx.restore();
            } else if (hoveredMechObj && getHeldItemKey() === 'god_ore') {
                hctx.save();
                const hintTxt = '🌈 CLICK TITAN MECH TO FEED GOD ORE & BREED A GROWING BABY MECH!';
                hctx.font = '900 11px Outfit, sans-serif';
                const hw2 = Math.min(W - 24, Math.ceil(hctx.measureText(hintTxt).width) + 22);
                const hx2 = Math.max(12, Math.round(W / 2 - hw2 / 2));
                const hy2 = Math.round(H / 2 + 24);
                hctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
                hctx.strokeStyle = '#f472b6';
                hctx.lineWidth = 1.8;
                hctx.beginPath(); hctx.roundRect(hx2, hy2, hw2, 22, 9); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#fbcfe8';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(hintTxt, hx2 + hw2 / 2, hy2 + 11, hw2 - 12);
                hctx.restore();
            } else if (hoveredMechPart === 'ride_hatch') {
                hctx.save();
                const hintTxt = `🤖 CLICK GREEN PELVIS HATCH (OR PRESS X) TO RIDE ${getMechDisplayName(hoveredMechObj)}!`;
                hctx.font = '900 11px Outfit, sans-serif';
                const hw2 = Math.min(W - 24, Math.ceil(hctx.measureText(hintTxt).width) + 22);
                const hx2 = Math.max(12, Math.round(W / 2 - hw2 / 2));
                const hy2 = Math.round(H / 2 + 24);
                hctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
                hctx.strokeStyle = '#22c55e';
                hctx.lineWidth = 1.6;
                hctx.beginPath(); hctx.roundRect(hx2, hy2, hw2, 22, 9); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#86efac';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(hintTxt, hx2 + hw2 / 2, hy2 + 11, hw2 - 12);
                hctx.restore();
            }

            // Better-Than-Minecraft Live Terrain & Mob Mini-Map Radar (Top-Right!)
            if (W >= 420) {
                hctx.save();
                const mapSz = 76, mx0 = W - mapSz - 12, my0 = 10, rad = 11;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
                hctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
                hctx.lineWidth = 2;
                hctx.beginPath(); hctx.roundRect(mx0, my0, mapSz, mapSz, 12); hctx.fill(); hctx.stroke();
                const cell = (mapSz - 10) / (rad * 2 + 1);
                const px0 = Math.floor(player.x), pz0 = Math.floor(player.z);
                for (let dz = -rad; dz <= rad; dz += 2) {
                    for (let dx = -rad; dx <= rad; dx += 2) {
                        const bm = world.getBiomeAt(px0 + dx, pz0 + dz);
                        if (dimension === 'nether') {
                            const lId = world.get(px0 + dx, 22, pz0 + dz);
                            hctx.fillStyle = lId === 25 ? '#ea580c' : '#7f1d1d';
                        } else if (dimension === 'end') {
                            const eId = world.get(px0 + dx, 38, pz0 + dz);
                            hctx.fillStyle = eId === 123 ? '#e6e4a8' : '#1e1b4b';
                        } else {
                            const topId = world.get(px0 + dx, WATER_Y, pz0 + dz);
                            const bmCols = { desert: '#eab308', badlands: '#c25e2c', snow: '#e2e8f0', taiga: '#166534', cherry: '#f9a8d4', jungle: '#16a34a', swamp: '#3f6212', mushroom: '#8b5cf6', forest: '#15803d', plains: '#4ade80', ocean: '#0284c7' };
                            hctx.fillStyle = topId === 8 ? '#0284c7' : (bmCols[bm] || '#4ade80');
                        }
                        hctx.fillRect(mx0 + 5 + (dx + rad) * cell, my0 + 5 + (dz + rad) * cell, cell * 2.1, cell * 2.1);
                    }
                }
                // Home / Bed beacon on Mini-Map
                const hp = homePos || { x: 0.5, z: 0.5 };
                const hdx = Math.max(-rad, Math.min(rad, hp.x - player.x));
                const hdz = Math.max(-rad, Math.min(rad, hp.z - player.z));
                hctx.fillStyle = '#fde047';
                hctx.fillRect(mx0 + 5 + (hdx + rad) * cell - 2.5, my0 + 5 + (hdz + rad) * cell - 2.5, 5, 5);
                // Mobs on Mini-Map (Cyan-Green = Godzilla, Crimson = Kraken, Red = Night Monster, Cyan = Tamed Wolf, White = Animal)
                for (const m of mobs) {
                    const mdx = m.x - player.x, mdz = m.z - player.z;
                    if (m.type === 'godzilla') {
                        if (Math.abs(mdx) > rad * 4.5 || Math.abs(mdz) > rad * 4.5) continue;
                        const gxM = Math.max(-rad, Math.min(rad, mdx)), gzM = Math.max(-rad, Math.min(rad, mdz));
                        hctx.fillStyle = '#06b6d4';
                        hctx.fillRect(mx0 + 5 + (gxM + rad) * cell - 3, my0 + 5 + (gzM + rad) * cell - 3, 6, 6);
                        continue;
                    }
                    if (m.type === 'kraken') {
                        if (Math.abs(mdx) > rad * 3.0 || Math.abs(mdz) > rad * 3.0) continue;
                        const kxM = Math.max(-rad, Math.min(rad, mdx)), kzM = Math.max(-rad, Math.min(rad, mdz));
                        hctx.fillStyle = '#e11d48';
                        hctx.beginPath();
                        hctx.arc(mx0 + 5 + (kxM + rad) * cell, my0 + 5 + (kzM + rad) * cell, 3.4, 0, Math.PI * 2);
                        hctx.fill();
                        continue;
                    }
                    if (m.type === 'horror_boss') {
                        if (Math.abs(mdx) > rad * 5.0 || Math.abs(mdz) > rad * 5.0) continue;
                        const bxM = Math.max(-rad, Math.min(rad, mdx)), bzM = Math.max(-rad, Math.min(rad, mdz));
                        hctx.fillStyle = Math.floor(elapsed * 4) % 2 === 0 ? '#dc2626' : '#fef08a';
                        hctx.fillRect(mx0 + 5 + (bxM + rad) * cell - 3, my0 + 5 + (bzM + rad) * cell - 3, 6, 6);
                        continue;
                    }
                    if (Math.abs(mdx) > rad || Math.abs(mdz) > rad) continue;
                    hctx.fillStyle = (isHostileMob(m) || m.angry) ? '#ef4444' : (m.tamed ? '#22d3ee' : '#f8fafc');
                    hctx.beginPath();
                    hctx.arc(mx0 + 5 + (mdx + rad) * cell, my0 + 5 + (mdz + rad) * cell, (isHostileMob(m) || m.angry) ? 2.6 : 1.9, 0, Math.PI * 2);
                    hctx.fill();
                }
                // 🏰👻 Haunted Castles on Mini-Map while Haunted Mode is ON!
                if (hauntedMode && dimension === 'overworld' && worlds.overworld && Array.isArray(worlds.overworld.hauntedCastles)) {
                    for (const hc of worlds.overworld.hauntedCastles) {
                        const cdx = Math.max(-rad, Math.min(rad, hc.x - player.x));
                        const cdz = Math.max(-rad, Math.min(rad, hc.z - player.z));
                        hctx.fillStyle = '#a855f7';
                        hctx.fillRect(mx0 + 5 + (cdx + rad) * cell - 2.5, my0 + 5 + (cdz + rad) * cell - 2.5, 5, 5);
                    }
                }
                // Titan Mechs & Rare Rainbow God Ore pings on Mini-Map Radar!
                // Hide unbred Wild 2nd Mech from radar until you follow its footprints within 55m!
                if (godMode) {
                    const remOres = (worlds.overworld && dimension === 'overworld') ? worlds.overworld.getRemainingGodOre() : [];
                    for (const sp of remOres) {
                        const odx = sp.x - player.x, odz = sp.z - player.z;
                        if (Math.abs(odx) > rad * 2.2 || Math.abs(odz) > rad * 2.2) continue;
                        const clampedX = Math.max(-rad, Math.min(rad, odx));
                        const clampedZ = Math.max(-rad, Math.min(rad, odz));
                        hctx.fillStyle = (Math.floor(elapsed * 6) % 2 === 0) ? '#f472b6' : '#38bdf8';
                        hctx.fillRect(mx0 + 5 + (clampedX + rad) * cell - 2, my0 + 5 + (clampedZ + rad) * cell - 2, 4, 4);
                    }
                    for (const tmR of getAllTitanMechs()) {
                        if (tmR.role === 'wild' && Math.hypot(tmR.x - player.x, tmR.z - player.z) >= 55) continue;
                        const tdx = Math.max(-rad, Math.min(rad, tmR.x - player.x));
                        const tdz = Math.max(-rad, Math.min(rad, tmR.z - player.z));
                        hctx.fillStyle = tmR.role === 'baby' ? '#f472b6' : (tmR === wildMech ? '#c084fc' : '#22d3ee');
                        hctx.fillRect(mx0 + 5 + (tdx + rad) * cell - 3, my0 + 5 + (tdz + rad) * cell - 3, 6, 6);
                    }
                }
                // Online Multiplayer Friends on Mini-Map Radar!
                if (onlineActive) {
                    const pColors = ['#38bdf8', '#fb923c', '#4ade80', '#c084fc'];
                    for (const sk of Object.keys(remotePlayers)) {
                        const rp = remotePlayers[sk];
                        if (!rp || Number(sk) === onlineSlot) continue;
                        const rdx = Math.max(-rad, Math.min(rad, rp.x - player.x));
                        const rdz = Math.max(-rad, Math.min(rad, rp.z - player.z));
                        hctx.fillStyle = pColors[Number(sk) % pColors.length];
                        hctx.beginPath();
                        hctx.arc(mx0 + 5 + (rdx + rad) * cell, my0 + 5 + (rdz + rad) * cell, 3.6, 0, Math.PI * 2);
                        hctx.fill();
                        hctx.strokeStyle = '#ffffff'; hctx.lineWidth = 1.2; hctx.stroke();
                    }
                }
                // Player facing arrow at radar center
                const rcx = mx0 + mapSz * 0.5, rcy = my0 + mapSz * 0.5;
                hctx.translate(rcx, rcy);
                hctx.rotate(-player.yaw);
                hctx.fillStyle = '#ffffff';
                hctx.strokeStyle = '#0f172a';
                hctx.lineWidth = 1.2;
                hctx.beginPath(); hctx.moveTo(0, -5.5); hctx.lineTo(4, 4.5); hctx.lineTo(0, 2.2); hctx.lineTo(-4, 4.5); hctx.closePath();
                hctx.fill(); hctx.stroke();
                hctx.restore();
            }

            // Classic Glowing Lime-Green Minecraft XP Bar along Bottom-Center!
            if (W >= 360) {
                hctx.save();
                const xw = Math.min(220, W * 0.34), xx = W / 2 - xw / 2, xy = H - 22;
                const xpNeed = xpNeededForLevel(xpLevel);
                const xpFrac = Math.max(0, Math.min(1, xp / Math.max(1, xpNeed)));
                hctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
                hctx.beginPath(); hctx.roundRect(xx, xy, xw, 9, 4.5); hctx.fill();
                hctx.fillStyle = '#4ade80';
                hctx.beginPath(); hctx.roundRect(xx + 1.5, xy + 1.5, (xw - 3) * xpFrac, 6, 3); hctx.fill();
                hctx.font = '900 11px DynaPuff, Outfit, sans-serif';
                hctx.textAlign = 'center'; hctx.textBaseline = 'bottom';
                hctx.lineWidth = 3; hctx.strokeStyle = '#0f172a';
                hctx.strokeText(`Lv ${xpLevel}`, W / 2, xy - 1);
                hctx.fillStyle = '#86efac';
                hctx.fillText(`Lv ${xpLevel}`, W / 2, xy - 1);
                hctx.restore();
            }

            // Center Crosshair
            hctx.save();
            hctx.strokeStyle = targetHit ? '#fde047' : 'rgba(255,255,255,0.92)';
            hctx.lineWidth = 2.5;
            hctx.beginPath();
            hctx.moveTo(W / 2 - 9, H / 2); hctx.lineTo(W / 2 + 9, H / 2);
            hctx.moveTo(W / 2, H / 2 - 9); hctx.lineTo(W / 2, H / 2 + 9);
            hctx.stroke();
            hctx.restore();

            // 🦑🚨 KRAKEN TENTACLE WRAP SCREEN VIGNETTE + FLASHING BREAK-FREE BANNER!
            if (krakenWrappedBy && mobs.includes(krakenWrappedBy) && krakenWrappedBy.wrappedPrey === 'player') {
                hctx.save();
                const pulseW = 0.55 + 0.35 * Math.sin(elapsed * 14.0);
                hctx.strokeStyle = `rgba(190, 18, 60, ${pulseW})`;
                hctx.lineWidth = 14;
                hctx.strokeRect(7, 7, W - 14, H - 14);
                // Stylized writhing purple-crimson tentacle bars gripping screen edges!
                hctx.fillStyle = 'rgba(136, 19, 55, 0.72)';
                for (let side = 0; side < 4; side++) {
                    const yOff = H * (0.24 + side * 0.16) + Math.sin(elapsed * 10 + side) * 8;
                    hctx.beginPath(); hctx.roundRect(-8, yOff, 34, 14, 7); hctx.fill();
                    hctx.beginPath(); hctx.roundRect(W - 26, yOff + 6, 34, 14, 7); hctx.fill();
                }
                const wTxt = `🦑🚨 WRAPPED IN KRAKEN TENTACLES! TAP JUMP / ATTACK TO BREAK FREE (${krakenStruggleCount}/4)`;
                hctx.font = '900 11px Outfit, sans-serif';
                const ww = Math.min(W - 24, Math.ceil(hctx.measureText(wTxt).width) + 24);
                const wx = Math.max(12, Math.round(W / 2 - ww / 2));
                const wy = Math.round(H * 0.5 + 32);
                hctx.fillStyle = 'rgba(136, 19, 55, 0.92)';
                hctx.strokeStyle = '#fda4af'; hctx.lineWidth = 2;
                hctx.beginPath(); hctx.roundRect(wx, wy, ww, 24, 10); hctx.fill(); hctx.stroke();
                hctx.fillStyle = '#fef08a'; hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(wTxt, wx + ww / 2, wy + 12, ww - 12);
                hctx.restore();
            }

            // White blinding flash on 100,000x Omega-Nuke & 1,000,000x Mech Death Supernova!
            if (nukeFlashTimer > 0) {
                hctx.save();
                hctx.fillStyle = `rgba(255, 248, 220, ${Math.min(0.68, nukeFlashTimer * 0.72)})`;
                hctx.fillRect(0, 0, W, H);
                hctx.restore();
            }
            // OP Mode gleaming golden-rainbow HUD border!
            if (opMode) {
                hctx.save();
                const opGrad = hctx.createLinearGradient(0, 0, W, H);
                opGrad.addColorStop(0, 'rgba(236, 72, 153, 0.72)');
                opGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.75)');
                opGrad.addColorStop(1, 'rgba(34, 211, 238, 0.72)');
                hctx.strokeStyle = opGrad;
                hctx.lineWidth = 4;
                hctx.strokeRect(2, 2, W - 4, H - 4);
                hctx.restore();
            }
            // Red damage screen vignette
            if (hurtFlash > 0) {
                hctx.save();
                hctx.fillStyle = `rgba(220, 38, 38, ${(hurtFlash / 0.48) * 0.34})`;
                hctx.fillRect(0, 0, W, H);
                hctx.restore();
            }

            // Progressive Mining Crack Stage Bar under Crosshair
            if (miningProgress > 0.02) {
                const pct = Math.min(100, Math.round(miningProgress * 100));
                const stage = Math.min(10, Math.ceil(miningProgress * 10));
                const def = targetHit ? BLOCKS[targetHit.hit.id] : null;
                hctx.save();
                hctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
                hctx.beginPath(); hctx.roundRect(W / 2 - 54, H / 2 + 16, 108, 14, 5); hctx.fill();
                hctx.fillStyle = miningProgress > 0.7 ? '#facc15' : '#4ade80';
                hctx.beginPath(); hctx.roundRect(W / 2 - 51, H / 2 + 19, 102 * Math.min(1, miningProgress), 8, 3); hctx.fill();
                hctx.font = '800 10.5px Outfit, sans-serif';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                const crackTxt = `⛏️ Crack ${stage}/10 (${pct}%)${def && def.hardness ? ' • ' + def.hardness : ''}`;
                const cw = Math.ceil(hctx.measureText(crackTxt).width) + 16;
                hctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
                hctx.beginPath(); hctx.roundRect(W / 2 - cw / 2, H / 2 + 32, cw, 18, 6); hctx.fill();
                hctx.fillStyle = '#ffffff';
                hctx.fillText(crackTxt, W / 2, H / 2 + 41);
                hctx.restore();
            }

            // Target Animal / Wolf / Hostile or Interactive Block Callout
            if (hoveredMob && !mineBtnHeld) {
                const hm = hoveredMob.mob;
                const meta = ANIMAL_META[hm.type] || ANIMAL_META.pig;
                const heldK0 = getHeldItemKey();
                const heldIt0 = heldK0 ? ITEMS[heldK0] : null;
                let txt = `${meta.icon} ${meta.name} (${hm.hp} ❤️)  •  Click to Hit!`;
                let bg = 'rgba(153, 27, 27, 0.82)';
                if (hm.type === 'wolf' && hm.tamed) {
                    txt = `🐺❤️ Your Tamed Wolf (${hm.hp} ❤️)  •  Bodyguard Active!`;
                    bg = 'rgba(22, 101, 52, 0.85)';
                } else if (hm.type === 'wolf' && hm.angry) {
                    txt = `🐺💢 Angry Wolf (${hm.hp} ❤️)  •  ATTACKING YOU!`;
                    bg = 'rgba(185, 28, 28, 0.92)';
                } else if (hm.type === 'wolf' && heldIt0 && heldIt0.tameWolf) {
                    txt = `🐺 Wild Wolf  •  Click with ${heldIt0.icon} to TAME!`;
                    bg = 'rgba(14, 116, 144, 0.86)';
                } else if (hm.type === 'spider' && !player.ridingSpider) {
                    txt = `🕷️ Spider (${hm.hp} ❤️)  •  Tap / R-Click / X to RIDE!`;
                    bg = 'rgba(88, 28, 135, 0.88)';
                }
                hctx.save();
                hctx.font = '800 12px Outfit, sans-serif';
                const tw = hctx.measureText(txt).width + 20;
                hctx.fillStyle = bg;
                hctx.beginPath(); hctx.roundRect(W / 2 - tw / 2, 40, tw, 24, 12); hctx.fill();
                hctx.fillStyle = '#fef2f2';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(txt, W / 2, 52);
                hctx.restore();
            } else if (targetHit) {
                const def = BLOCKS[targetHit.hit.id];
                const tool = getHeldToolInfo();
                if (def) {
                    let txt, warn = false;
                    if (def.indestructible && mode !== 'creative') {
                        txt = `${def.icon} ${def.name}  •  🔒 Unbreakable!`;
                        warn = true;
                    } else if (def.indestructible) {
                        txt = `${def.icon} ${def.name}  •  ⛏️ Creative: Hold / Tap Mine`;
                    } else if (def.id === 22) {
                        txt = `${def.icon} ${def.name}  •  Tap IGNITE BOOM! / Hold Mine`;
                    } else if (def.id === 17) {
                        txt = `${def.icon} ${def.name}  •  Tap to Craft!`;
                    } else if (def.id === 27) {
                        txt = `${def.icon} ${def.name}  •  Tap to Sleep & Set Home Spawn!`;
                    } else if (def.id === 28) {
                        txt = `${def.icon} ${def.name}  •  Tap to Smelt Steak / Craft!`;
                    } else if (def.id === 29) {
                        txt = `${def.icon} ${def.name}  •  Tap to Open Backpack!`;
                    } else if (def.id === 32) {
                        txt = `${def.icon} ${def.name}  •  Tap to WARP Biomes!`;
                    } else if (mode === 'survival' && def.minTier > tool.tier) {
                        txt = `${def.icon} ${def.name} (${def.hardness})  •  🔒 Needs ${TIER_NAMES[def.minTier]}!`;
                        warn = true;
                    } else {
                        const hk = getHeldItemKey();
                        const hi = hk ? ITEMS[hk] : null;
                        txt = (hi && hi.toolType === 'bow')
                            ? `🏹 Hunter Bow  •  Tap to Shoot Arrow!`
                            : (hi && hi.blockId)
                                ? `${def.icon} ${def.name} (${def.hardness})  •  Tap Place / Hold Mine`
                                : `${def.icon} ${def.name} (${def.hardness})  •  Hold / Tap Mine`;
                    }
                    hctx.save();
                    hctx.font = '800 12px Outfit, sans-serif';
                    const tw = hctx.measureText(txt).width + 20;
                    hctx.fillStyle = warn ? 'rgba(127, 29, 29, 0.86)' : 'rgba(2, 6, 23, 0.74)';
                    hctx.beginPath(); hctx.roundRect(W / 2 - tw / 2, 40, tw, 24, 12); hctx.fill();
                    hctx.fillStyle = warn ? '#fecaca' : '#f8fafc';
                    hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                    hctx.fillText(txt, W / 2, 52);
                    hctx.restore();
                }
            }

            // 3D Isometric Voxel Block OR Tool in Right Hand with authentic Walk Bobbing & Swing!
            const heldK = getHeldItemKey();
            const held = heldK ? ITEMS[heldK] : { icon: '✋', color: '#f5c29b', name: 'Hand' };
            const swingY = Math.sin(handSwing * Math.PI) * 26;
            const swingRot = -0.14 - Math.sin(handSwing * Math.PI) * 0.56;
            const bobHandX = Math.cos(walkBob) * 5;
            const bobHandY = Math.abs(Math.sin(walkBob)) * 6;
            const handAnchorY = (mode === 'creative' && flyMode) ? (H - 134) : (H - 104);
            hctx.save();
            hctx.translate(W - 62 + bobHandX, handAnchorY + swingY + bobHandY);
            hctx.rotate(swingRot);
            if (held.blockId && BLOCKS[held.blockId]) {
                const bDef = BLOCKS[held.blockId];
                drawHeldBlock3D(bDef.top, bDef.side);
            } else {
                hctx.fillStyle = held.color || '#64748b';
                hctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
                hctx.lineWidth = 3;
                hctx.beginPath(); hctx.roundRect(-24, -24, 48, 48, 10); hctx.fill(); hctx.stroke();
                hctx.font = '24px sans-serif';
                hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
                hctx.fillText(held.icon, 0, 2);
            }
            hctx.restore();

            for (const p of breakParts) {
                hctx.save(); hctx.globalAlpha = Math.max(0, p.life / 0.45);
                hctx.fillStyle = p.color; hctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); hctx.restore();
            }
            for (const pop of popups) {
                hctx.save(); hctx.globalAlpha = Math.max(0, pop.life / 1.2);
                hctx.font = '900 17px DynaPuff, Outfit, sans-serif'; hctx.textAlign = 'center';
                hctx.lineWidth = 4; hctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                hctx.strokeText(pop.text, pop.x, pop.y); hctx.fillStyle = pop.color; hctx.fillText(pop.text, pop.x, pop.y); hctx.restore();
            }
            if (paused) H_API.drawOverlay(hctx, W, H, '⏸️ PAUSED', 'Press P or Pause to keep exploring CubeCraft 3D!', '#38bdf8');
        }

        function start() {
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('cubecraft');
            Extra.pauseAll('cubecraft');
            syncViewportSize();
            active = true; paused = false;
            const loaded = tryLoadSavedWorld();
            if (!loaded) {
                world.ensureAround(0.5, 0.5, gl, 25);
                player = { x: 0.5, y: world.groundHeight(0.5, 0.5) + 0.001, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: -0.78, pitch: -0.12, grounded: true, ridingSpider: null };
                hearts = MAX_HEARTS; hunger = MAX_HUNGER; air = 10; armor = 0; xp = 0; xpLevel = 0;
            equippedArmor = { helmet: null, chestplate: null, leggings: null, boots: null };
            godMode = false; titanMech = null; wildMech = null; babyMech = null; summonedMech = null; ridingMech = false; riddenMech = null; mechBeams = []; mechMissiles = []; mechExplosions = []; pendingCraterJobs = []; bedrockMissileHits = 0; cameraShake = 0;
            godOreFoundCount = 0; mechBreedCount = 0; godOreLineSpawnCount = 0; animalBreedCount = 0; babyAnimalBornCount = 0; animalBreedReadyAt = 0; mechBreedReadyAt = 0; rainbowChestOpened = false; hauntedMode = false; chestStore = {}; openChestPos = null;
            scannerAlertTimer = 0; scannerTarget = null; scannerCooldown = 0; stompCd = 0;
            pistonState.clear(); spawnerConfig.clear();
                homePos = null; weather = 'clear'; fallPeakY = player.y;
                isNight = false; dayPhase = 0.16; skyTargetPhase = null;
                resetSurvivalInventory();
                if (!currentWorldId) {
                    currentWorldId = makeWorldId();
                    currentWorldName = 'My World 1';
                    saveWorldToStorage(true);
                }
            }
            spawnMobsAround(player.x, player.z);
            syncHUD();
            announceStatus('⛏️ CubeCraft 3D Minecraft+! 10 Hearts, Hunger, XP, Wolves, Creepers, Beds, Bows, Ambient Occlusion & Creative 2× Jump Fly!');
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
        }

        function clearDpadVisuals() {
            dpadInput.fwd = 0;
            dpadInput.str = 0;
            const dpad = document.getElementById('cc-dpad');
            if (dpad) {
                dpad.querySelectorAll('.cc-dpad-btn').forEach((b) => { b.dataset.pressed = 'false'; });
            }
        }

        function triggerCreativeDoubleJump(now) {
            if (mode !== 'creative') return false;
            if (lastJumpBtnTap > 0 && (now - lastJumpBtnTap) <= DOUBLE_JUMP_MS) {
                lastJumpBtnTap = 0;
                global.CubeCraftActions.toggleFly();
                return true;
            }
            lastJumpBtnTap = now;
            return false;
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            mineBtnHeld = false; jumpBtnHeld = false; flyDownBtnHeld = false; tapPending = null;
            lastJumpBtnTap = 0; lastSpaceTap = 0;
            clearDpadVisuals();
            if (paused && document.pointerLockElement === glCanvas && document.exitPointerLock) document.exitPointerLock();
            const pBtn = document.getElementById('btn-cubecraft-pause');
            if (pBtn) pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }

        function stop() {
            active = false; paused = false; mineBtnHeld = false; jumpBtnHeld = false; flyDownBtnHeld = false; tapPending = null;
            lastJumpBtnTap = 0; lastSpaceTap = 0;
            moveJoy.active = false; lookDrag.active = false;
            clearDpadVisuals();
            if (document.pointerLockElement === glCanvas && document.exitPointerLock) document.exitPointerLock();
        }

        global.CubeCraftActions = {
            setMode(m) {
                mode = (m === 'creative') ? 'creative' : 'survival';
                if (mode === 'survival') { flyMode = false; flyDownBtnHeld = false; hearts = Math.min(MAX_HEARTS, Math.max(1, hearts)); }
                lastJumpBtnTap = 0; lastSpaceTap = 0;
                syncNightZombies(false);
                syncHUD();
                announceStatus(mode === 'survival'
                    ? '⚔️ Survival Mode: 10 Hearts, Hunger, XP, Armor, Wolves, Beds & Night Creepers/Skeletons/Zombies!'
                    : '🎨 Creative Mode: Double-click ⬆️ JUMP (or Space / F) to Fly • Press E to search ALL 50+ blocks & items!');
            },
            setDifficulty(d) {
                if (!DIFFICULTIES[d]) return;
                difficulty = d;
                try { localStorage.setItem(DIFF_KEY, difficulty); } catch (_) {}
                const info = DIFFICULTIES[difficulty];
                if (difficulty === 'peaceful') hearts = MAX_HEARTS;
                syncNightZombies(false);
                syncHUD();
                announceStatus(`${info.icon} Difficulty set to ${info.label}! ${info.maxZombies === 0 ? '0 Zombies day & night + heart regen!' : `Up to ${info.maxZombies} Zombies at Night (${info.dmg} ❤️ dmg)!`}`);
            },
            toggleFly() {
                if (ridingMech && godMode && riddenMech) { toggleMechFly(); return; }
                if (mode === 'survival' && !godMode) { announceStatus('🕊️ Switch to Creative or God Mode to enable Fly Mode!'); return; }
                flyMode = !flyMode;
                flyDownBtnHeld = false;
                player.vy = 0;
                if (flyMode) {
                    if (player.grounded && !playerCollides(player.x, player.y + 0.35, player.z)) {
                        player.y += 0.35;
                        player.grounded = false;
                    }
                    playCraftSfx('jump');
                    if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('medium');
                    addPopup('🕊️ FLY ON!', '#38bdf8');
                } else {
                    addPopup('🥾 FLY OFF', '#cbd5e1');
                }
                syncHUD();
                announceStatus(flyMode ? '🕊️ Fly Mode ON — Hold 🕊️ FLY UP / Space to rise, ⬇️ DOWN / Shift to descend, double-click Jump to land!' : '🥾 Fly Mode OFF!');
            },
            toggleBossBars() { return toggleBossBarsVisibility(); },
            toggleNight() {
                const wantNight = getSkyState(dayPhase).nightFactor < 0.5;
                skyTargetPhase = wantNight ? 0.68 : 0.18;
                const diff = DIFFICULTIES[difficulty];
                announceStatus(wantNight
                    ? (diff.maxZombies > 0 ? `🌇 Sunset starting! Slowly turning to ${diff.label} Night...` : '🌇 Sunset starting! Slowly turning to Peaceful Night...')
                    : '🌅 Sunrise starting! Slowly turning to bright Daytime...');
                addPopup(wantNight ? '🌇 SUNSET -> NIGHT...' : '🌅 SUNRISE -> DAY...', wantNight ? '#fb923c' : '#fde047');
            },
            selectSlot(i) { selectedSlot = Math.max(0, Math.min(8, i)); syncHUD(); },
            mine: singleTapMine,
            setMineHold(on) {
                mineAimPt = null;
                if (on && isHoldingGodOre()) {
                    mineBtnHeld = false;
                    clearMiningCracks();
                    singleTapMine();
                    return;
                }
                mineBtnHeld = Boolean(on);
                if (on) {
                    if (attackMobIfTargeted()) {
                        mineBtnHeld = false;
                    } else if (targetHit) {
                        handSwing = 1.0;
                        playCraftSfx('hit');
                        stepProgressiveMining(0.18);
                    }
                } else {
                    clearMiningCracks();
                }
            },
            place: () => placeOrUseAction(null, true, null),
            jump() {
                const now = performance.now();
                // Skip duplicate click event that immediately follows pointerdown/pointerup on the Jump button
                if ((lastJumpBtnDownAt > 0 && (now - lastJumpBtnDownAt) < 160) || (lastJumpBtnUpAt > 0 && (now - lastJumpBtnUpAt) < 160)) {
                    return;
                }
                if (ridingMech && godMode && riddenMech && !riddenMech.flying) {
                    toggleMechFly(true);
                    return;
                }
                requestJump();
                triggerCreativeDoubleJump(now);
            },
            setJumpHold(on) {
                const want = Boolean(on);
                const now = performance.now();
                if (want) {
                    const freshPress = !jumpBtnHeld;
                    jumpBtnHeld = true;
                    if (freshPress) {
                        lastJumpBtnDownAt = now;
                        if (ridingMech && godMode && riddenMech && !riddenMech.flying) {
                            toggleMechFly(true);
                            return;
                        }
                        requestJump();
                        triggerCreativeDoubleJump(now);
                    }
                } else {
                    if (jumpBtnHeld) lastJumpBtnUpAt = now;
                    jumpBtnHeld = false;
                }
            },
            setFlyDownHold(on) { flyDownBtnHeld = Boolean(on); },
            setMoveDir(fwd, str) {
                dpadInput.fwd = Math.max(-1, Math.min(1, Number(fwd) || 0));
                dpadInput.str = Math.max(-1, Math.min(1, Number(str) || 0));
            },
            toggleWeather() {
                weather = (weather === 'clear') ? 'rain' : 'clear';
                weatherTimer = 80;
                syncHUD();
                const bm = world.getBiomeAt(Math.floor(player.x), Math.floor(player.z));
                const wTxt = weather === 'rain' ? (bm === 'snow' ? '❄️ Snowfall Started!' : '🌧️ Rain Started!') : '☀️ Sky Cleared!';
                addPopup(wTxt, '#38bdf8');
                announceStatus(wTxt);
            },
            goHome: goHomeAction,
            shootBow: () => shootPlayerBow(),
            openCraft: openCraftDialog,
            openInventory: openCraftDialog,
            toggleGodMode: (v) => toggleGodMode(v),
            toggleOpMode: (v) => toggleOpMode(v),
            toggleMechFly: (v) => toggleMechFly(v),
            toggleMechSit: (v) => toggleMechSit(v),
            toggleHaunted: (v) => toggleHauntedMode(v),
            toggleRideMech: (v) => toggleRideMech(v),
            switchRideMech: () => switchRideMech(),
            mechStrike: () => { const actM = getActiveMech(); return actM && actM.bladeMode ? performMechBladeSlash() : triggerMechStrike(); },
            mechMissile: () => fireMechMissile(),
            mechLaserEyes: () => fireMechLaserEyes(),
            toggleMechLaserCut: (v) => toggleMechLaserCutMode(v),
            mechShield: () => activateMechShield(),
            mechDash: () => triggerMechDash(),
            cycleMechLaserBoom: (m) => cycleMechLaserExplodeMode(m),
            toggleMechBlade: (v) => toggleMechBladeMode(v),
            mechBladeSlash: () => performMechBladeSlash(),
            useSpawnEgg: (k) => useSpawnEgg(k, null),
            equipArmor: (k) => equipArmorPiece(k, mode === 'survival'),
            unequipArmor: (s) => unequipArmorSlot(s),
            togglePiston: (x, y, z, d) => togglePistonAt(x, y, z, d),
            cycleSpawner: (x, y, z, t) => cycleSpawnerAt(x, y, z, t),
            craftRecipe,
            equipCreativeBlock,
            igniteAt: igniteTNT,
            save: saveWorldToStorage,
            saveAndQuit: saveAndQuitToWorlds,
            openWorlds: () => openWorldsDialog(false),
            openMakeWorld: () => openWorldsDialog(true),
            makeWorld: (name, m, d) => createNamedWorld(name, m, d),
            loadWorld: (id) => loadWorldById(id),
            renameWorld: (id, name) => renameSavedWorld(id, name),
            deleteWorld: (id) => deleteSavedWorld(id),
            listWorlds: listSavedWorlds,
            newWorld: (name) => generateFreshWorld(name)
        };

        // Accessible roving-tabindex fallback for role="toolbar" ONLY when focusgroup unsupported
        if (!('focusGroup' in HTMLElement.prototype)) {
            ['cubecraft-toolbar', 'cubecraft-hotbar'].forEach(barId => {
                const bar = document.getElementById(barId);
                if (!bar) return;
                const items = Array.from(bar.querySelectorAll('button, select'));
                items.forEach((b, i) => (b.tabIndex = i ? -1 : 0));
                bar.addEventListener('focusin', ({ target }) => {
                    if (items.includes(target)) items.forEach(b => (b.tabIndex = b === target ? 0 : -1));
                });
                bar.addEventListener('keydown', (e) => {
                    const idx = items.indexOf(document.activeElement);
                    if (idx < 0 || document.activeElement.tagName === 'SELECT') return;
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

        // Exact Minecraft Keyboard Controls
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('cubecraft') || H_API.isTypingTarget(e)) return;
            if (craftDlgEl && craftDlgEl.open) {
                if (e.code === 'KeyE') { e.preventDefault(); craftDlgEl.close(); }
                return;
            }
            if (worldsDlgEl && worldsDlgEl.open) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
            if (e.code === 'KeyE' && !e.repeat) { openCraftDialog(); return; }
            if (e.code === 'KeyI' && !e.repeat) { openCraftDialog(); return; }
            if (e.code === 'KeyG' && !e.repeat) { toggleGodMode(); return; }
            if (e.code === 'KeyV' && !e.repeat && godMode) { toggleMechFly(); return; }
            if (e.code === 'KeyX' && !e.repeat) {
                if (player.ridingSpider) { dismountSpider(false); return; }
                const spLook = findMobOnRay(lookDir(), 6.0);
                if (spLook && spLook.mob.type === 'spider') { mountSpider(spLook.mob); return; }
                if (godMode) { toggleRideMech(); return; }
            }
            if (e.code === 'KeyZ' && !e.repeat && godMode) { toggleMechSit(); return; } // 🪑 Sit / Stand all Mechs!
            if (e.code === 'BracketRight' && !e.repeat && godMode && getRideableMechs().length > 1) { switchRideMech(); return; }
            if (e.code === 'KeyN' && !e.repeat && godMode) { fireMechMissile(); return; }
            if (e.code === 'KeyL' && !e.repeat && godMode) { fireMechLaserEyes(); return; }
            if (e.code === 'KeyU' && !e.repeat && godMode) { activateMechShield(); return; }
            if (e.code === 'KeyJ' && !e.repeat && godMode) { triggerMechDash(); return; }
            if (e.code === 'KeyK' && !e.repeat && godMode) { toggleMechBladeMode(); return; }
            if (e.code === 'KeyB' && !e.repeat && godMode) {
                const actM = getActiveMech();
                if (actM && actM.bladeMode) performMechBladeSlash();
                else triggerMechStrike();
                return;
            }
            if (e.code === 'KeyF' && !e.repeat) { global.CubeCraftActions.toggleFly(); return; }
            if (e.code === 'KeyT' && !e.repeat) { global.CubeCraftActions.toggleNight(); return; }
            if (e.code === 'KeyH' && !e.repeat) { global.CubeCraftActions.goHome(); return; }
            if (e.code === 'KeyR' && !e.repeat) { placeOrUseAction(); return; }
            if (e.code === 'KeyQ' && !e.repeat) { singleTapMine(); return; }
            if (e.code === 'KeyW' && !e.repeat) {
                const now = performance.now();
                if (now - lastWTap < 280) sprinting = true;
                lastWTap = now;
            }
            if (e.code === 'Space' && !e.repeat) {
                requestJump();
                if (mode === 'creative' || godMode) {
                    const now = performance.now();
                    if (lastSpaceTap > 0 && (now - lastSpaceTap) <= DOUBLE_JUMP_MS) {
                        lastSpaceTap = 0;
                        global.CubeCraftActions.toggleFly();
                    } else {
                        lastSpaceTap = now;
                    }
                }
            }
            if (e.code.startsWith('Digit')) {
                const n = parseInt(e.code.slice(5), 10) - 1;
                if (n >= 0 && n < 9) global.CubeCraftActions.selectSlot(n);
            }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            keys[e.code] = false;
            if (e.code === 'KeyM' || e.code === 'KeyQ') clearMiningCracks();
        });

        glCanvas.addEventListener('wheel', (e) => {
            if (!active) return;
            e.preventDefault();
            selectedSlot = (selectedSlot + (e.deltaY > 0 ? 1 : -1) + 9) % 9;
            syncHUD();
        }, { passive: false });
        glCanvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Persistent Always-Visible 4-Way Movement D-Pad (#cc-dpad — NEVER disappears when untouched!)
        const dpadEl = document.getElementById('cc-dpad');
        if (dpadEl) {
            let dpadPtrId = null;
            const dpadBtns = {
                fwd: dpadEl.querySelector('[data-dir="fwd"]'),
                back: dpadEl.querySelector('[data-dir="back"]'),
                left: dpadEl.querySelector('[data-dir="left"]'),
                right: dpadEl.querySelector('[data-dir="right"]')
            };
            const applyDpadVector = (fwdVal, strVal) => {
                dpadInput.fwd = fwdVal;
                dpadInput.str = strVal;
                if (dpadBtns.fwd) dpadBtns.fwd.dataset.pressed = fwdVal > 0.25 ? 'true' : 'false';
                if (dpadBtns.back) dpadBtns.back.dataset.pressed = fwdVal < -0.25 ? 'true' : 'false';
                if (dpadBtns.left) dpadBtns.left.dataset.pressed = strVal < -0.25 ? 'true' : 'false';
                if (dpadBtns.right) dpadBtns.right.dataset.pressed = strVal > 0.25 ? 'true' : 'false';
            };
            const updateDpadFromEvent = (e, useDirectBtn) => {
                if (useDirectBtn) {
                    const btn = e.target && e.target.closest ? e.target.closest('[data-dir]') : null;
                    if (btn) {
                        const d = btn.dataset.dir;
                        if (d === 'fwd') { applyDpadVector(1, 0); return; }
                        if (d === 'back') { applyDpadVector(-1, 0); return; }
                        if (d === 'left') { applyDpadVector(0, -1); return; }
                        if (d === 'right') { applyDpadVector(0, 1); return; }
                    }
                }
                const r = dpadEl.getBoundingClientRect();
                const cx = r.left + r.width * 0.5;
                const cy = r.top + r.height * 0.5;
                const dx = e.clientX - cx;
                const dy = e.clientY - cy;
                const dist = Math.hypot(dx, dy);
                if (dist < 10) {
                    applyDpadVector(0, 0);
                    return;
                }
                // Snap cleanly to cardinal or diagonal movement as thumb slides across the D-pad
                const nx = dx / dist;
                const ny = dy / dist;
                const fwdVal = Math.abs(ny) >= 0.35 ? (ny < 0 ? 1 : -1) : 0;
                const strVal = Math.abs(nx) >= 0.35 ? (nx > 0 ? 1 : -1) : 0;
                applyDpadVector(fwdVal, strVal);
            };
            dpadEl.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!active) start();
                if (paused) return;
                dpadPtrId = e.pointerId;
                try { dpadEl.setPointerCapture(e.pointerId); } catch (_) {}
                updateDpadFromEvent(e, true);
            });
            dpadEl.addEventListener('pointermove', (e) => {
                if (dpadPtrId === null || e.pointerId !== dpadPtrId) return;
                e.preventDefault();
                e.stopPropagation();
                updateDpadFromEvent(e, false);
            });
            const releaseDpad = (e) => {
                if (dpadPtrId !== null && e.pointerId !== undefined && e.pointerId !== dpadPtrId) return;
                dpadPtrId = null;
                applyDpadVector(0, 0);
            };
            dpadEl.addEventListener('pointerup', releaseDpad);
            dpadEl.addEventListener('pointercancel', releaseDpad);
            dpadEl.addEventListener('lostpointercapture', releaseDpad);
            dpadEl.addEventListener('click', (e) => { e.stopPropagation(); });
        }

        glCanvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(glCanvas, e);
            const locked = document.pointerLockElement === glCanvas;
            const ray = locked ? lookDir() : screenRayDir(pt.x, pt.y);
            const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode);
            const eyeY = player.y + (sneaking ? 1.32 : 1.52);

            // 0) Riding the Ultra Titan Mech:
            //    - Right-Click launches 100x TNT Super Missile!
            //    - Left-Click / Touch while Laser Eyes Cut Mode is ON slices touched spot & leaves it in RUINS!
            //    - Otherwise Left-Click fires Blade Slash (if Blade Mode) or Plasma Beam!
            if (ridingMech && godMode && riddenMech) {
                if (e.button === 2) {
                    fireMechMissile(ray, false);
                } else if (mechLaserCutMode) {
                    fireMechLaserEyes(ray, true, true);
                } else {
                    if (riddenMech.bladeMode) performMechBladeSlash(ray);
                    else triggerMechStrike(ray);
                }
                if (!locked) {
                    lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                return;
            }

            // 0a) Holding ANY Spawn Egg: ALWAYS spawn immediately on Left-Click OR Right-Click (locked or unlocked, NEVER stolen by Mech/mining!)
            const earlyHeldK = getHeldItemKey();
            const earlyHeldIt = earlyHeldK ? ITEMS[earlyHeldK] : null;
            if (earlyHeldIt && earlyHeldIt.spawnMob) {
                const eggHit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 24);
                useSpawnEgg(earlyHeldK, eggHit, ray);
                mineBtnHeld = false; mineAimPt = null; tapPending = null;
                if (!locked) {
                    lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                return;
            }
            // 0a2) Holding 🌈 Rainbow God Ore: CANNOT hit mobs/Mechs or mine blocks — ONLY used to breed Titan Mechs!
            if (earlyHeldK === 'god_ore') {
                let bredTarget = null;
                if (godMode) {
                    const gmh = raycastTitanMech(ray, 120);
                    if (gmh && gmh.mech) bredTarget = gmh.mech;
                    else {
                        let nearD = 45;
                        for (const cm of getAllTitanMechs()) {
                            const d = Math.hypot(cm.x - player.x, cm.z - player.z);
                            if (d < nearD) { nearD = d; bredTarget = cm; }
                        }
                    }
                }
                if (bredTarget) feedGodOreToMech(bredTarget);
                else {
                    // 🌈 No Mech in reach: aiming at the GROUND falls through so God Ore blocks can be PLACED (each block summons a Titan Mech)!
                    const gGroundHit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 7.5);
                    if (!gGroundHit) {
                        addPopup('🌈 God Ore breeds Mechs — or place it on the ground to summon a Titan Mech!', '#f472b6');
                        mineBtnHeld = false; mineAimPt = null; tapPending = null; clearMiningCracks();
                        if (!locked) {
                            lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                            try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                        }
                        return;
                    }
                    // fall through to normal tap-to-place handling below!
                }
                if (bredTarget) {
                    mineBtnHeld = false; mineAimPt = null; tapPending = null; clearMiningCracks();
                    if (!locked) {
                        lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                        try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                    }
                    return;
                }
            }

            if (e.button === 2) {
                const rMechHit = raycastTitanMech(ray, 88);
                if (rMechHit && earlyHeldK === 'god_ore') {
                    feedGodOreToMech(rMechHit.mech);
                    return;
                }
                // Right-clicking ANY rideable Mech's lower-front Pelvis Hatch boards THAT Mech WITHOUT making it fly!
                if (rMechHit && rMechHit.part === 'ride_hatch') {
                    toggleRideMech(true, rMechHit.mech);
                    return;
                }
                const rcHit = locked ? targetHit : raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 7.5);
                placeOrUseAction(rcHit || targetHit, true, locked ? null : pt);
                return;
            }

            // 0b) Clicking/tapping ANY Titan Mech on the ground NEVER makes it fly!
            // Holding 🌈 God Ore feeds the Mech to breed a growing Baby Mech!
            // Tapping the glowing green lower-front Pelvis Hatch on ANY of your 3 Mechs boards THAT Mech; hitting body deals normal 1x damage.
            const mechHit = raycastTitanMech(ray, 88);
            if (mechHit) {
                if (earlyHeldK === 'god_ore') {
                    feedGodOreToMech(mechHit.mech);
                } else if (mechHit.part === 'ride_hatch') {
                    toggleRideMech(true, mechHit.mech);
                } else {
                    damageMechByHeldTool(mechHit.mech); // 🌈⚔️ Rainbow Sword = exact 10-hit Mech kill!
                }
                mineBtnHeld = false; mineAimPt = null; tapPending = null;
                if (!locked) {
                    lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                return;
            }

            // 1) Pressing/clicking ANY animal or zombie directly hits it immediately (works on Touch AND Mouse!)
            if (attackMobByRay(ray)) {
                lookDrag = { active: !locked, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                mineBtnHeld = false;
                mineAimPt = null;
                tapPending = null;
                if (!locked) { try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {} }
                return;
            }

            // 2) Raycast the exact tapped/clicked 3D block face
            const ptrHit = raycastVoxel(world, player.x, eyeY, player.z, ray.x, ray.y, ray.z, 7.5);
            const heldK = getHeldItemKey();
            const heldIt = heldK ? ITEMS[heldK] : null;
            // Holding Food: pressing ALWAYS eats it and NEVER mines blocks!
            if (heldIt && heldIt.food) {
                if (ptrHit && ptrHit.hit.id === 28) {
                    placeOrUseAction(ptrHit, true, locked ? null : pt);
                } else {
                    eatHeldFood();
                }
                mineBtnHeld = false;
                mineAimPt = null;
                tapPending = null;
                if (!locked) {
                    lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                    try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
                }
                return;
            }
            const canTapPlaceOrUse = !locked && Boolean(
                (ptrHit && (ptrHit.hit.id === 16 || ptrHit.hit.id === 22 || ptrHit.hit.id === 17 || ptrHit.hit.id === 27 || ptrHit.hit.id === 28 || ptrHit.hit.id === 29 || ptrHit.hit.id === 32 || ptrHit.hit.id === 154 || ptrHit.hit.id === 157 || ptrHit.hit.id === 158 || ptrHit.hit.id === 161))
                || (heldIt && heldIt.blockId && ptrHit)
                || (heldIt && (heldIt.toolType === 'bow' || heldIt.toolType === 'flint' || heldIt.armor || heldIt.throwable || heldIt.tameWolf || heldIt.spawnMob))
            );

            if (canTapPlaceOrUse) {
                // Tap-to-Place / Ignite TNT / Open Crafting Table / Eat Apple!
                // Quick tap (< 0.28s) places right where you tapped; holding (>= 0.28s) transitions smoothly into Hold-to-Mine!
                tapPending = { id: e.pointerId, pt, hit: ptrHit, holdTime: 0, armedMine: false };
                mineBtnHeld = false;
                mineAimPt = null;
            } else {
                // Bare hand / pickaxe / axe / shovel (or Pointer-Lock mode): immediate chip + Hold-to-Mine!
                tapPending = null;
                if (ptrHit) {
                    targetHit = ptrHit;
                    mineAimPt = locked ? null : { x: pt.x, y: pt.y };
                    mineBtnHeld = true;
                    handSwing = 1.0;
                    playCraftSfx('hit');
                    stepProgressiveMining(0.18);
                } else {
                    const centerRay = lookDir();
                    const centerHit = raycastVoxel(world, player.x, eyeY, player.z, centerRay.x, centerRay.y, centerRay.z, 7.5);
                    mineAimPt = null;
                    if (centerHit) {
                        targetHit = centerHit;
                        mineBtnHeld = true;
                        handSwing = 1.0;
                        playCraftSfx('hit');
                        stepProgressiveMining(0.18);
                    } else {
                        mineBtnHeld = false;
                    }
                }
            }

            if (!locked) {
                lookDrag = { active: true, id: e.pointerId, startX: e.clientX, startY: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
                try { glCanvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
        });

        window.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (document.pointerLockElement === glCanvas) {
                player.yaw -= e.movementX * 0.0032;
                player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - e.movementY * 0.0032));
                return;
            }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                const totalDist = Math.hypot(e.clientX - lookDrag.startX, e.clientY - lookDrag.startY);
                const dragThreshold = mineBtnHeld ? 30 : 16;
                // Ignore small finger/trackpad tremor so tapping to place or holding to mine never gets canceled!
                if (!lookDrag.moved) {
                    if (totalDist <= dragThreshold) return;
                    lookDrag.moved = true;
                    mineBtnHeld = false;
                    mineAimPt = null;
                    tapPending = null;
                    clearMiningCracks();
                    lookDrag.lx = e.clientX;
                    lookDrag.ly = e.clientY;
                    return;
                }
                const dx = e.clientX - lookDrag.lx, dy = e.clientY - lookDrag.ly;
                lookDrag.lx = e.clientX; lookDrag.ly = e.clientY;
                player.yaw -= dx * 0.0052;
                player.pitch = Math.max(-1.42, Math.min(1.42, player.pitch - dy * 0.0052));
            }
        });

        const endPtr = (e) => {
            if (moveJoy.active && e.pointerId === moveJoy.id) { moveJoy.active = false; moveJoy.dx = 0; moveJoy.dy = 0; }
            const isCancel = e.type === 'pointercancel';
            if (tapPending && e.pointerId === tapPending.id) {
                const tp = tapPending;
                tapPending = null;
                if (!isCancel && !tp.armedMine && (!lookDrag.active || !lookDrag.moved)) {
                    const sneaking = Boolean((keys.ShiftLeft || keys.ShiftRight) && !flyMode);
                    const eyeY = player.y + (sneaking ? 1.32 : 1.52);
                    const tapRay = screenRayDir(tp.pt.x, tp.pt.y);
                    const freshHit = raycastVoxel(world, player.x, eyeY, player.z, tapRay.x, tapRay.y, tapRay.z, 7.5);
                    placeOrUseAction(freshHit || tp.hit, false, tp.pt);
                }
            }
            if (lookDrag.active && e.pointerId === lookDrag.id) {
                lookDrag.active = false;
                mineBtnHeld = false;
                mineAimPt = null;
                clearMiningCracks();
            } else if (e.button === 0) {
                mineBtnHeld = false;
                mineAimPt = null;
                clearMiningCracks();
            }
        };
        window.addEventListener('pointerup', endPtr);
        window.addEventListener('pointercancel', endPtr);

        // Main loop
        let lastTs = performance.now();
        function loop(ts) {
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            if (H_API.isPanelActive('cubecraft')) {
                if (viewportNeedsSync) syncViewportSize(false);
                update(dt);
                render3D();
                renderHUD();
            }
            requestAnimationFrame(loop);
        }

        // Boot natural scenic preview
        world.ensureAround(0.5, 0.5, gl, 25);
        player.y = world.groundHeight(0.5, 0.5) + 0.001;
        resetSurvivalInventory();
        spawnMobsAround(0.5, 0.5);
        H_API.setElText('cubecraft-best', H_API.readBestScore(BEST_KEY));
        syncHUD();
        requestAnimationFrame(loop);

        H_API.registerGame('cubecraft', {
            start, stop, togglePause,
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => { syncViewportSize(); world.ensureAround(player.x, player.z, gl, 25); render3D(); renderHUD(); },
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
                fallPeakY = player.y;
                const d = lookDir();
                targetHit = raycastVoxel(world, player.x, player.y + 1.52, player.z, d.x, d.y, d.z, 6.2);
                render3D(); renderHUD();
            },
            _testSetBlock(x, y, z, id) { world.set(x, y, z, id); },
            _testGetBlock(x, y, z) { return world.get(x, y, z); },
            // Regenerate a small area (drop player edits + overlapping craters) so a later
            // test can verify pure world generation even after Mech stomps / nuclear tests.
            _testRegenArea(x, z, radius) {
                const R = Math.max(1, radius || 16);
                for (const k of Array.from(world.edits.keys())) {
                    const parts = k.split(',');
                    const ex = Number(parts[0]), ez = Number(parts[2]);
                    if (Math.hypot(ex - x, ez - z) <= R) world.edits.delete(k);
                }
                for (let i = world.craters.length - 1; i >= 0; i--) {
                    const cr = world.craters[i];
                    if (Math.hypot(cr.cx - x, cr.cz - z) <= R + Math.max(cr.rx || 0, cr.rz || 0)) world.craters.splice(i, 1);
                }
                const c0x = Math.floor((x - R) / CS), c1x = Math.floor((x + R) / CS);
                const c0z = Math.floor((z - R) / CS), c1z = Math.floor((z + R) / CS);
                for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) world.chunks.delete(cx + ',' + cz);
                world.ensureAround(x, z, gl, Math.ceil(R / CS) + 1);
                return true;
            },
            _testStep(dt) { update(dt); },
            _testSetHealthHunger(h, hu) { if (typeof h === 'number') hearts = h; if (typeof hu === 'number') hunger = hu; syncHUD(); },
            _testGiveAndSelect(itemKey, count) {
                addItem(itemKey, count || 1);
                if (mode === 'creative') creativeHotbar[selectedSlot] = itemKey;
                else survivalHotbar[selectedSlot] = itemKey;
                syncHUD();
            },
            _testKillAnimalType(type) {
                const idx = mobs.findIndex(m => m.type === type);
                if (idx < 0) return false;
                handleMobDeath(mobs[idx], idx);
                return true;
            },
            _testHitWildWolf() {
                const w = mobs.find(m => m.type === 'wolf' && !m.tamed);
                if (!w) return false;
                // Position wild wolf directly in front of player on safe ground and hit it with bare hand
                w.x = player.x + 1.8; w.z = player.z; w.y = player.y;
                survivalHotbar[selectedSlot] = null;
                player.yaw = Math.PI / 2; player.pitch = -0.15;
                return attackMobByRay({ x: 1, y: -0.15, z: 0 });
            },
            _testTameWolfWithBone() {
                const w = mobs.find(m => m.type === 'wolf' && !m.tamed);
                if (!w) return false;
                w.angry = false;
                w.x = player.x + 1.8; w.z = player.z; w.y = player.y;
                addItem('bone', 1);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'bone';
                else survivalHotbar[selectedSlot] = 'bone';
                player.yaw = -Math.PI / 2; player.pitch = -0.50;
                return placeOrUseAction(null, false, null);
            },
            _testKillHostileType(type) {
                const idx = mobs.findIndex(m => m.type === type);
                if (idx < 0) return false;
                handleMobDeath(mobs[idx], idx);
                return true;
            },
            _testLightNetherPortal(x, y, z) { return tryLightNetherPortal(x, y, z); },
            _testPlaceEyeInFrame(x, y, z) { return tryPlaceEyeInEndFrame(x, y, z); },
            _testThrowEnder(kind, ray) { return throwEnderItem(kind, ray); },
            _testStepFluids(steps = 1) {
                let totalFlowed = 0;
                const allReactions = [];
                const allBurned = [];
                for (let s = 0; s < steps; s++) {
                    const r = world.stepFluids(true, true, 128);
                    totalFlowed += r.flowed;
                    for (const rx of r.reactions) allReactions.push(rx);
                    if (r.burned) for (const b of r.burned) allBurned.push(b);
                }
                return { flowed: totalFlowed, reactions: allReactions, burned: allBurned };
            },
            _testSummonWither(x, y, z) { return trySummonWither(x, y, z); },
            _testSyncAncientCity() { syncAncientCityWarden(); return mobs.filter(m => m.type === 'warden').length; },
            _testTravelDimension(dim) { return travelToDimension(dim); },
            _testTogglePiston(x, y, z, dir) { return togglePistonAt(x, y, z, dir); },
            _testCycleSpawner(x, y, z, mobType) { return cycleSpawnerAt(x, y, z, mobType); },
            _testSpawnFromSpawner(x, y, z, mobType) { return spawnMobFromSpawner(x, y, z, mobType); },
            _testEquipArmor(itemKey) { return equipArmorPiece(itemKey, false); },
            _testUnequipArmor(slot) { return unequipArmorSlot(slot); },
            _testSetGodMode(on) { return toggleGodMode(Boolean(on)); },
            _testToggleOpMode(on) { return toggleOpMode(typeof on === 'boolean' ? on : undefined); },
            _testResetOpOwned() { opOwned = false; opMode = false; try { localStorage.removeItem(OP_OWNED_KEY); localStorage.removeItem(OP_OWNED_LEGACY_KEY); } catch (_) {} syncHUD(); return true; },
            _testRefreshOpOwnership() { return refreshOpOwnershipFromAccount(); },
            _testResetMechLove() {
                for (const m of [titanMech, wildMech, babyMech]) {
                    if (!m) continue;
                    m.inLove = 0;
                    m.touchBreedCd = 0;
                }
                return true;
            },
            _testTouchMechWithGodOre(which = 'follower') {
                const m = which === 'wild' ? wildMech : (which === 'baby' ? babyMech : titanMech);
                if (!m) return false;
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'god_ore';
                else survivalHotbar[selectedSlot] = 'god_ore';
                player.x = m.x + 2; player.z = m.z + 2; player.y = m.y + 1;
                // Deterministic touch: feed this exact Mech (auto-touch radius/collision is verified in live play).
                return feedGodOreToMech(m, true);
            },
            _testStampMechFootprint(side = -1) { return titanMech ? stampMechFootprint(titanMech, side, true) : 0; },
            _testResetBedrockHits() { bedrockMissileHits = 0; bedrockExplodedCount = 0; lastBedrockBlocksExploded = 0; return true; },
            _testToggleMechFly(on) { return toggleMechFly(typeof on === 'boolean' ? on : undefined); },
            _testDamageTitanMech(dmg) { return damageTitanMech(dmg, '💥 TEST DAMAGE', titanMech); },
            _testHealMechs() { let healed = false; for (const m of [titanMech, wildMech, babyMech, summonedMech]) { if (m && m.maxHp > 0) { m.hp = m.maxHp; healed = true; } } return healed; },
            _testToggleBossBars(v) { return toggleBossBarsVisibility(v); },
            _testUseSpawnEgg(key) { return useSpawnEgg(key, null); },
            _testMechStrike() { return triggerMechStrike(); },
            _testFireMechMissile(ray = null, instant = true) { return fireMechMissile(ray, Boolean(instant)); },
            _testFireMechLaserEyes(ray = null, wantExplode = null) { return fireMechLaserEyes(ray, wantExplode); },
            _testSetMechLaserMode(m) { return cycleMechLaserExplodeMode(m); },
            _testToggleMechBlade(on) { return toggleMechBladeMode(typeof on === 'boolean' ? on : undefined); },
            _testMechBladeSlash(ray = null) { return performMechBladeSlash(ray); },
            _testCheckMechStomp() { return checkMechStomp(true); },
            _testStepScanner(dt = 0.05) { return updateStrongMobScanner(dt); },
            _testToggleRideMech(on, which = null) {
                const target = which === 'mate' || which === 'wild' ? wildMech : (which === 'baby' ? babyMech : (which === 'follower' ? titanMech : null));
                return toggleRideMech(typeof on === 'boolean' ? on : undefined, target);
            },
            _testSwitchRideMech() { return switchRideMech(); },
            _testToggleMechLaserCut(on) { return toggleMechLaserCutMode(typeof on === 'boolean' ? on : undefined); },
            _testTouchLaserRuins(ray = null) { return fireMechLaserEyes(ray, true, true); },
            _testActivateMechShield() { return activateMechShield(); },
            _testMechDash() { return triggerMechDash(); },
            _testClickMechPart(part, which = 'follower') {
                const target = which === 'mate' || which === 'wild' ? wildMech : (which === 'baby' ? babyMech : titanMech);
                if (!godMode || !target) return false;
                if (part === 'ride_hatch') return isMechRideable(target) ? toggleRideMech(true, target) : false;
                return damageTitanMech(20, '⚔️ CLICKED MECH', target);
            },
            _testGetMechFootPos() { return titanMech ? getMechFootWorldCenters(titanMech)[0] : null; },
            _testGetGodOreSpots() { return worlds.overworld ? worlds.overworld.godOreSpots.map(s => Object.assign({}, s)) : []; },
            _testMineGodOre(idx = 0) {
                const spots = worlds.overworld ? worlds.overworld.godOreSpots : [];
                const sp = spots[idx];
                if (!sp || sp.mined) return false;
                world.ensureAround(sp.x, sp.z, gl, 4);
                const idNow = world.get(sp.x, sp.y, sp.z);
                if (idNow !== 163) return false;
                finishBreakingBlock({ x: sp.x, y: sp.y, z: sp.z, id: 163 });
                return true;
            },
            _testFeedGodOre(which = 'follower') {
                const m = which === 'wild' ? wildMech : (which === 'baby' ? babyMech : titanMech);
                if (!m) return false;
                return feedGodOreToMech(m);
            },
            _testToggleMechSit(on) { return toggleMechSit(typeof on === 'boolean' ? on : undefined); },
            _testToggleHaunted(on) { return toggleHauntedMode(typeof on === 'boolean' ? on : undefined); },
            _testSyncHauntedGhosts() { return syncHauntedGhosts(); },
            _testSyncInfection() { return syncHorrorInfection(true); },
            // 🚪 Place a real two-high Oak Door doorway in front of the player (facing +x)
            _testPlaceDoor() {
                player.yaw = -Math.PI / 2; // forward = +x
                const gx = Math.floor(player.x) + 3, gz = Math.floor(player.z);
                const gy = world.groundHeight(gx + 0.5, gz + 0.5);
                world.set(gx, gy + 1, gz, 166);
                world.set(gx, gy + 2, gz, 166);
                return { x: gx, y: gy + 1, z: gz };
            },
            _testForceDoorKnock(requireInside = false) { return startDoorKnock(Boolean(requireInside)); },
            _testIsInsideHouse() { return isPlayerInsideHouse(); },
            _testTickDoorKnock(dt) { updateDoorKnock(typeof dt === 'number' ? dt : 0.1); },
            _testToggleDoorAt(x, y, z) { return toggleDoorAt(x, y, z); },
            _testDrinkSpiderPotion() {
                addItem('spider_potion', 1);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'spider_potion';
                else survivalHotbar[selectedSlot] = 'spider_potion';
                return eatHeldFood();
            },
            _testMountSpider() {
                const sp = mobs.find(mm => mm.type === 'spider');
                return sp ? mountSpider(sp) : false;
            },
            _testDismountSpider() { return dismountSpider(false); },
            _testIsRidingSpider() { return Boolean(player.ridingSpider && mobs.includes(player.ridingSpider)); },
            _testNormalSpiderCount() { return mobs.filter(mm => mm.type === 'spider').length; },
            _testDoorKnockState() {
                return {
                    stage: doorKnockStage,
                    doorKey: doorKnockKey,
                    watcherType: doorWatcher ? doorWatcher.type : null,
                    watcherFrozen: doorWatcher ? Boolean(doorWatcher.doorFrozen) : null,
                    watcherChasing: doorWatcher ? Boolean(doorWatcher.doorChasing) : null,
                    watcherInMobs: doorWatcher ? mobs.includes(doorWatcher) : false
                };
            },
            // 🛏️ Place a real two-block bed in front of the player (facing +x), returns the head cell
            _testPlaceBedPair() {
                player.yaw = -Math.PI / 2; // forward = +x
                const gx = Math.floor(player.x) + 4, gz = Math.floor(player.z);
                const gy = world.groundHeight(gx + 0.5, gz + 0.5);
                world.set(gx, gy + 1, gz, 0);
                world.set(gx + 1, gy + 1, gz, 0);
                placeBedPair(gx, gy + 1, gz);
                return { x: gx, y: gy + 1, z: gz };
            },
            // 🕸️ Stand the player in front of the Spider Mother's mouth with her web ready to shoot
            _testSpiderWebSetup() {
                const sp = mobs.find(mm => mm.type === 'horror_spider');
                if (!sp) return false;
                const mouth = spiderMouthPos(sp);
                player.x = mouth.x + Math.sin(sp.yaw) * 22;
                player.z = mouth.z + Math.cos(sp.yaw) * 22;
                player.y = Math.max(player.y, mouth.y - 14);
                player.vx = 0; player.vy = 0; player.vz = 0;
                sp.webCd = 0; sp.webbed = null; sp.webT = 0;
                if (spiderWebbedBy === sp) spiderWebbedBy = null;
                return true;
            },
            // 🦠🦠 Place a healthy farm animal right next to a horror animal (touch = infection next sync)
            _testPlaceAnimalNearHorror(eggSpawnedOnly = false) {
                const h = mobs.find(mm => mm.horrorAnimal);
                const n = mobs.find(mm => HORROR_ANIMAL_TYPES.has(mm.type) && !mm.horrorAnimal && !mm._curedHorror && (!eggSpawnedOnly || mm.spawnedByEgg));
                if (!h || !n) return false;
                n.x = h.x + 1.2; n.z = h.z; n.y = h.y;
                return true;
            },
            // 🦠 Bring an existing horror animal next to a freshly egg-spawned healthy farm animal near the player
            _testBringHorrorToEggAnimal(type = 'cow') {
                const h = mobs.find(mm => mm.horrorAnimal);
                let n = null, nD = Infinity;
                for (const mm of mobs) {
                    if (!mm.spawnedByEgg || !HORROR_ANIMAL_TYPES.has(mm.type) || mm.horrorAnimal || mm._curedHorror) continue;
                    if (type && mm.type !== type) continue;
                    const d = Math.hypot(mm.x - player.x, mm.z - player.z);
                    if (d < nD) { nD = d; n = mm; }
                }
                if (!h || !n) return false;
                // Deterministic contact spot right next to the player (terrain raycast may spawn blocks away)
                n.x = player.x + 3; n.z = player.z; n.y = player.y;
                h.x = n.x + 1.2; h.z = n.z; h.y = n.y;
                return true;
            },
            _testSeedHorror() { return setHorrorAnimals(true); },
            // Place a rainbow-cured (immune) animal next to a horror animal — touch must NOT reinfect it
            _testPlaceCuredNearHorror() {
                const h = mobs.find(mm => mm.horrorAnimal);
                const c = mobs.find(mm => mm._curedHorror && !mm.horrorAnimal);
                if (!h || !c) return false;
                c.x = h.x + 1.2; c.z = h.z; c.y = h.y;
                return true;
            },
            // 🌈🍎 Feed a Rainbow Apple to a horror animal (real cure path, apple consumed in Survival)
            _testCureHorrorAnimal(type) {
                const target = mobs.find(mm => mm.horrorAnimal && (!type || mm.type === type)) || mobs.find(mm => mm.horrorAnimal);
                if (!target) return false;
                addItem('rainbow_apple', 3);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'rainbow_apple';
                else survivalHotbar[selectedSlot] = 'rainbow_apple';
                return tryCureWithRainbowApple(target);
            },
            // 📦 Find a real castle chest block (29) inside Castle #0's bounds
            _testFindHauntedChest() {
                const hc = (worlds.overworld && worlds.overworld.hauntedCastles || [])[0];
                if (!hc) return null;
                world.ensureAround(hc.x, hc.z, gl, 6);
                for (let y = Math.max(1, hc.basementY - 2); y <= hc.topY; y++) {
                    for (let x = hc.x - 32; x <= hc.x + 32; x++) {
                        for (let z = hc.z - 32; z <= hc.z + 32; z++) {
                            if (world.get(x, y, z) === 29) return { x, y, z };
                        }
                    }
                }
                return null;
            },
            _testChestSlots(x, y, z) { return ensureChestSlots(x, y, z).map(s => s ? Object.assign({}, s) : null); },
            _testDepositToChest(x, y, z, id, n) { return depositToChest(x, y, z, id, n); },
            _testTakeFromChest(x, y, z, slotIdx, n) { return takeFromChest(x, y, z, slotIdx, n); },
            _testSyncVillagers() { return syncVillagers(); },
            _testSyncOceanKrakens() { return syncOceanKrakens(); },
            _testFireGodzillaLaser(instant = true) {
                const gz = mobs.find(m => m.type === 'godzilla');
                if (!gz) return 0;
                const tx = gz.x + Math.sin(gz.yaw) * 32;
                const tz = gz.z + Math.cos(gz.yaw) * 32;
                const ty = world.groundHeight(tx, tz);
                return fireGodzillaAtomicLaser(gz, tx, ty, tz, Boolean(instant));
            },
            _testKrakenWrapPlayer() {
                let kr = mobs.find(m => m.type === 'kraken');
                if (!kr) kr = spawnSingleKraken(player.x + 2.5, player.z + 2.5, true);
                kr.x = player.x + 2.5; kr.z = player.z + 2.5; kr.y = player.y - 0.5;
                kr.wrappedPrey = 'player'; kr.wrapTimer = 0; kr.wrapTickCd = 0.05; kr.wrapBreakCd = 0;
                krakenWrappedBy = kr; krakenStruggleCount = 0; krakenGrabImmunity = 0; krakenWrapCount++;
                return true;
            },
            _testStruggleKrakenWrap() { return struggleKrakenWrap(1); },
            _testSpawnChickenJockey() { return spawnChickenJockey() ? mobs.filter(m => m.type === 'chicken_jockey').length : 0; },
            _testResetAnimalBreedCooldown() { animalBreedReadyAt = 0; for (const mm of mobs) { mm.breedCooldownUntil = 0; } return true; },
            _testResetMechBreedCooldown() { mechBreedReadyAt = 0; return true; },
            _testResetBreedCooldowns() { animalBreedReadyAt = 0; mechBreedReadyAt = 0; for (const mm of mobs) mm.breedCooldownUntil = 0; return true; },
            _testAgeBabyMech(seconds = 601) {
                if (!babyMech) return false;
                if (!babyMech.bornAt) babyMech.bornAt = Date.now() - (babyMech.growth || 0) * BABY_GROW_SECONDS * 1000;
                babyMech.bornAt -= seconds * 1000;
                updateTitanMech(0.05);
                return babyMech ? Boolean(babyMech.grown) : false;
            },
            _testAgeBabyAnimals(seconds = 601) {
                let aged = 0;
                for (const mm of mobs) if (mm.isBaby) { mm.bornAt = (mm.bornAt || Date.now()) - seconds * 1000; aged++; }
                updateMobs(0.05);
                return aged;
            },
            // Real tap path: stand in front of the nearest adult of type, aim, and attackMobByRay (feed, never hit!)
            _testFeedWheatByAim(type = 'cow', which = 0) {
                const adults = mobs.filter(mm => mm.type === type && !mm.isBaby)
                    .slice().sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
                const notInLove = adults.filter(mm => (mm.inLove || 0) <= 0);
                const target = notInLove[which] || adults[which] || adults[0];
                if (!target) return false;
                addItem('wheat', 10);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'wheat';
                else survivalHotbar[selectedSlot] = 'wheat';
                const dist = 2.2;
                let tdx = target.x - player.x, tdz = target.z - player.z;
                const tlen = Math.hypot(tdx, tdz) || 1;
                player.x = target.x - (tdx / tlen) * dist;
                player.z = target.z - (tdz / tlen) * dist;
                const gy = world.mobStepY(player.x, player.z, target.y);
                player.y = (gy !== null && gy !== undefined) ? gy : target.y;
                // Recompute the aim vector AFTER moving next to the target (exact center-hit ray)!
                tdx = target.x - player.x; tdz = target.z - player.z;
                player.yaw = Math.atan2(-tdx, -tdz); // player lookDir() forward is (-sin yaw, -cos yaw)!
                const meta = ANIMAL_META[target.type] || ANIMAL_META.cow;
                const eyeY = player.y + 1.52;
                const dyHit = (target.y + meta.cy) - eyeY;
                const tDist = Math.hypot(tdx, dyHit, tdz) || 1;
                player.pitch = Math.asin(Math.max(-1, Math.min(1, dyHit / tDist)));
                return attackMobByRay(lookDir());
            },
            // Feed the CLOSEST pair of adult animals of a type (egg-spawned pairs overlap, so they always breed!)
            _testFeedWheatPair(type = 'cow') {
                const adults = mobs.filter(mm => mm.type === type && !mm.isBaby);
                if (adults.length < 2) return false;
                let bestA = null, bestB = null, bestD = Infinity;
                for (let i = 0; i < adults.length; i++) for (let j = i + 1; j < adults.length; j++) {
                    const d = Math.hypot(adults[i].x - adults[j].x, adults[i].z - adults[j].z);
                    if (d < bestD) { bestD = d; bestA = adults[i]; bestB = adults[j]; }
                }
                if (!bestA || !bestB) return false;
                addItem('wheat', 10);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'wheat';
                else survivalHotbar[selectedSlot] = 'wheat';
                tryFeedWheatToMob(bestA);
                return tryFeedWheatToMob(bestB);
            },
            _testFeedWheatToMob(type = 'cow') {
                const target = mobs.find(mm => mm.type === type && !mm.isBaby);
                if (!target) return false;
                addItem('wheat', 10);
                if (mode === 'creative') creativeHotbar[selectedSlot] = 'wheat';
                else survivalHotbar[selectedSlot] = 'wheat';
                return tryFeedWheatToMob(target);
            },
            _testGetRainbowChestPos() {
                const sp = worlds.overworld ? worlds.overworld.rainbowChestSpot : null;
                return sp ? Object.assign({}, sp) : null;
            },
            _testOpenRainbowChest() {
                const sp = worlds.overworld ? worlds.overworld.rainbowChestSpot : null;
                if (!sp) return false;
                world.ensureAround(sp.x, sp.z, gl, 6);
                if (world.get(sp.x, sp.y, sp.z) !== 29 && !sp.opened) {
                    // Simulate streaming a fresh chunk in (earlier test nukes may have carved the cached one):
                    world.edits.delete(sp.x + ',' + sp.y + ',' + sp.z);
                    world.chunks.delete(Math.floor(sp.x / CS) + ',' + Math.floor(sp.z / CS));
                    world.getChunk(Math.floor(sp.x / CS), Math.floor(sp.z / CS), true);
                }
                if (world.get(sp.x, sp.y, sp.z) !== 29) return 'not-chest:' + world.get(sp.x, sp.y, sp.z);
                return openRainbowChest();
            },
            _testHitMechWithHeldTool(which = 'follower') {
                const target = which === 'mate' || which === 'wild' ? wildMech : (which === 'baby' ? babyMech : (which === 'summoned' ? summonedMech : titanMech));
                if (!target) return false;
                return damageMechByHeldTool(target);
            },
            _testCheckGodOreLine(x, y, z) { return checkGodOreLineAt(x, y, z); },
            _testClickHeldSpawnEgg(itemKey) {
                addItem(itemKey, 4);
                if (mode === 'creative') creativeHotbar[selectedSlot] = itemKey;
                else survivalHotbar[selectedSlot] = itemKey;
                singleTapMine();
                return true;
            },
            _testCreateWorld(name, modeChoice, diffChoice) { return createNamedWorld(name, modeChoice, diffChoice); },
            _testSaveAndQuit() { return saveAndQuitToWorlds(); },
            _testLoadWorld(id) { return loadWorldById(id); },
            _testRenameWorld(id, newName) { return renameSavedWorld(id, newName); },
            _testDeleteWorld(id) { return deleteSavedWorld(id); },
            _testListWorlds() { return listSavedWorlds().map(w => ({ id: w.id, name: w.name, seed: w.seed, mode: w.mode, editsCount: Array.isArray(w.edits) ? w.edits.length : 0 })); },
            _testSetDayPhase(p) {
                dayPhase = ((p % 1) + 1) % 1;
                skyTargetPhase = null;
                isNight = getSkyState(dayPhase).nightFactor >= 0.75;
                syncNightZombies(false);
                syncHUD();
                render3D(); renderHUD();
            },
            getDebugState: () => {
                const skyNow = getSkyState(dayPhase);
                const packMech = (m) => m ? {
                    role: m.role, x: Number(m.x.toFixed(1)), y: Number(m.y.toFixed(1)), z: Number(m.z.toFixed(1)),
                    height: Number(m.height.toFixed(1)),
                    effHeight: Number((m.height * (m.role === 'baby' ? (0.22 + 0.78 * (m.growth || 0)) : 1)).toFixed(1)),
                    topY: Number((m.y + m.height).toFixed(1)), hp: m.hp, maxHp: m.maxHp,
                    flying: Boolean(m.flying), bladeMode: Boolean(m.bladeMode),
                    eyeGlow: Number((m.eyeGlow || 0).toFixed(2)),
                    inLove: Number((m.inLove || 0).toFixed(1)),
                    growth: m.role === 'baby' ? Number((m.growth || 0).toFixed(3)) : 1,
                    grown: m.role === 'baby' ? Boolean(m.grown) : true,
                    sitting: Boolean(m.sitting),
                    growDuration: m.role === 'baby' ? (m.growDuration || BABY_GROW_SECONDS) : BABY_GROW_SECONDS
                } : null;
                const owSpots = worlds.overworld ? worlds.overworld.godOreSpots : [];
                return {
                active, paused, mode, difficulty, flyMode, godMode, isNight, hasWebGL: !!gl,
                dimension, worldHeight: CH, waterY: WATER_Y, strongholdPos: Object.assign({}, STRONGHOLD), ancientCityPos: Object.assign({}, ANCIENT_CITY),
                equippedArmor: Object.assign({}, equippedArmor),
                wearingGoldArmor: isWearingGoldArmor(),
                titanMech: packMech(titanMech),
                wildMech: packMech(wildMech),
                babyMech: packMech(babyMech),
                summonedMech: packMech(summonedMech),
                sittingMechCount: getSittingMechs().length,
                mechsSitting: isAnyMechSitting(),
                babyGrowSeconds: BABY_GROW_SECONDS,
                breedCooldownMs: BREED_COOLDOWN_MS,
                animalBreedCount,
                babyAnimalCount: mobs.filter(mm => mm.isBaby).length,
                babyAnimalBornCount,
                animalBreedReadyInSec: Math.max(0, Math.ceil((animalBreedReadyAt - Date.now()) / 1000)),
                mechBreedReadyInSec: Math.max(0, Math.ceil((mechBreedReadyAt - Date.now()) / 1000)),
                godOreLineSpawnCount,
                rainbowChest: (() => { const sp = worlds.overworld ? worlds.overworld.rainbowChestSpot : null; return sp ? { x: sp.x, y: sp.y, z: sp.z, opened: Boolean(sp.opened) } : null; })(),
                rainbowSwordCount: inv.rainbow_sword || 0,
                hauntedMode,
                hauntedCastleCount: (worlds.overworld && worlds.overworld.hauntedCastles) ? worlds.overworld.hauntedCastles.length : 0,
                hauntedCastles: (worlds.overworld && worlds.overworld.hauntedCastles) ? worlds.overworld.hauntedCastles.map(c => ({ id: c.id, x: c.x, y: c.y, z: c.z, size: c.size || 61, radius: c.radius || 30, topY: c.topY || (c.y + 64), basementY: c.basementY !== undefined ? c.basementY : (c.y - 14), bossDefeated: Boolean(c.bossDefeated) })) : [],
                hauntedSkulls: (hauntedMode && worlds.overworld && worlds.overworld.hauntedCastles) ? worlds.overworld.hauntedCastles.flatMap(c => { const rr = c.radius || 30; return [{ castleId: c.id, side: -1, x: c.x - 15, y: c.y + 7, z: c.z + rr + 4 }, { castleId: c.id, side: 1, x: c.x + 15, y: c.y + 7, z: c.z + rr + 4 }]; }) : [],
                cameraShake: Number(cameraShake.toFixed(3)),
                horrorBossCount: mobs.filter(mm => mm.type === 'horror_boss').length,
                horrorBosses: mobs.filter(mm => mm.type === 'horror_boss').map(b => ({ castleId: b.castleId, layerIdx: b.layerIdx, layer: b.layerName, name: b.bossName, x: Number(b.x.toFixed(1)), y: Number(b.y.toFixed(1)), z: Number(b.z.toFixed(1)), hp: b.hp, maxHp: b.maxHp, height: b.height })),
                horrorSpiderCount: mobs.filter(mm => mm.type === 'horror_spider').length,
                horrorSpiders: mobs.filter(mm => mm.type === 'horror_spider').map(s => ({ name: s.bossName, x: Number(s.x.toFixed(1)), y: Number(s.y.toFixed(1)), z: Number(s.z.toFixed(1)), hp: s.hp, maxHp: s.maxHp, height: s.height, moving: Boolean(s.moving), webbed: s.webbed === 'player' ? 'player' : (s.webbed ? s.webbed.type : null), webCd: Number((s.webCd || 0).toFixed(1)), webT: Number((s.webT || 0).toFixed(1)), webEatenCount: s.webEatenCount || 0, face: { head: SPIDER_HEAD, eyes: SPIDER_EYES, eyeFrontZ: SPIDER_EYE_FRONT_Z, fangFrontZ: SPIDER_FANG_FRONT_Z } })),
                wildMechTrailCount: (worlds.overworld && typeof worlds.overworld.getWildMechTrail === 'function') ? worlds.overworld.getWildMechTrail().length : 0,
                wildMechTrailStampedCount: (worlds.overworld && typeof worlds.overworld.getWildMechTrail === 'function') ? worlds.overworld.getWildMechTrail().filter(f => f.stamped).length : 0,
                wildMechTrail: (worlds.overworld && typeof worlds.overworld.getWildMechTrail === 'function') ? worlds.overworld.getWildMechTrail().map(f => ({ x: Number(f.x.toFixed(1)), z: Number(f.z.toFixed(1)), stamped: Boolean(f.stamped) })) : [],
                godzillaCount: mobs.filter(mm => mm.type === 'godzilla').length,
                godzillas: mobs.filter(mm => mm.type === 'godzilla').map(g => ({ x: Number(g.x.toFixed(1)), y: Number(g.y.toFixed(1)), z: Number(g.z.toFixed(1)), hp: g.hp, maxHp: g.maxHp, height: g.height })),
                lastGodzillaLaserTnt,
                lastGodzillaLaserDmg,
                lastGodzillaLaserBlocksBlasted,
                godzillaLaserCount,
                krakenCount: mobs.filter(mm => mm.type === 'kraken').length,
                krakens: mobs.filter(mm => mm.type === 'kraken').map(k => ({ x: Number(k.x.toFixed(1)), y: Number(k.y.toFixed(1)), z: Number(k.z.toFixed(1)), hp: k.hp, maxHp: k.maxHp, wrappedPrey: k.wrappedPrey === 'player' ? 'player' : (k.wrappedPrey ? k.wrappedPrey.type : null) })),
                krakenWrappedPlayer: Boolean(krakenWrappedBy && mobs.includes(krakenWrappedBy) && krakenWrappedBy.wrappedPrey === 'player'),
                krakenWrapCount,
                oceanZones: (worlds.overworld && worlds.overworld.oceanZones) ? worlds.overworld.oceanZones.map(o => Object.assign({}, o)) : [],
                ghostCount: mobs.filter(mm => mm.type === 'ghost').length,
                chickenJockeyCount: mobs.filter(mm => mm.type === 'chicken_jockey').length,
                villagerCount: mobs.filter(mm => mm.type === 'villager').length,
                villages: (worlds.overworld && worlds.overworld.villages) ? worlds.overworld.villages.map(v => ({ id: v.id, x: v.x, y: v.y, z: v.z })) : [],
                mechsFollowingCount: getAllTitanMechs().filter(m => m.role !== 'wild').length,
                rideableMechCount: getRideableMechs().length,
                godOreTotal: owSpots.length,
                godOreRemaining: owSpots.filter(s => !s.mined).length,
                godOreFoundCount,
                mechBreedCount,
                ridingMech,
                riddenMechRole: ridingMech && riddenMech ? getMechRoleKey(riddenMech) : null,
                cloudsRendered: !ridingMech,
                mechBodyHiddenForPilot: Boolean(ridingMech && riddenMech),
                mechLaserCutMode,
                lastLaserRuinBlocksCut,
                mechShieldActiveTimer: Number(mechShieldActiveTimer.toFixed(2)),
                mechShieldReloadTimer: Number(mechShieldReloadTimer.toFixed(2)),
                mechShieldBlocksCount,
                mechDashCount,
                bossBarsVisible,
                isKing: kingCastleId >= 0, kingCastleId,
                bossBars: getActiveBossBars().map(b => ({ kind: b.kind, label: b.label, hp: b.hp, maxHp: b.maxHp })),
                mechBeamCount: mechBeams.length,
                mechMissileCount: mechMissiles.length,
                mechExplosionCount: mechExplosions.length,
                mechMaxHp: getEffectiveMechMaxHp(false),
                mechBladeSpeedMult: opMode ? 5.0 : 3.5,
                mechAttackDockVisible: Boolean(godMode && getActiveMech()),
                mechFlyButtonVisible: Boolean(ridingMech && godMode && riddenMech),
                opOwned,
                opMode,
                opCost: OP_COST,
                opMult: OP_MULT,
                lastMechDeathExplosionTnt,
                lastMechDeathBlocksBlasted,
                bedrockMissileHits,
                bedrockExplodedCount,
                lastBedrockBlocksExploded,
                mechFootprintCount,
                lastFootprintBlocks,
                mechEyeStyle: opMode ? 'rainbow_op' : 'original_visor',
                gpuBackend: gl ? (isWebGL2 ? 'webgl2' : 'webgl') : 'none',
                vaoEnabled,
                preserveDrawingBuffer: false,
                desynchronized: false,
                frustumCulling: true,
                chunksDrawn: lastChunksDrawn,
                chunksCulled: lastChunksCulled,
                onlineActive,
                onlineRole,
                remotePlayerCount: Object.keys(remotePlayers).filter(k => Number(k) !== onlineSlot).length,
                mechStompCount,
                mechLaserExplodeMode,
                lastLaserExploded,
                lastMissileBlocksBlasted,
                hasWeakSpot: false,
                lastBladeBlocksCut,
                scannerAlertTimer: Number(scannerAlertTimer.toFixed(2)),
                scannerTarget: scannerTarget ? Object.assign({}, scannerTarget) : null,
                fluidQueueSize: world.fluidQueue ? world.fluidQueue.size : 0,
                enderProjCount: enderProjs.length,
                dragonCount: mobs.filter(m => m.type === 'dragon').length,
                piglinCount: mobs.filter(m => m.type === 'piglin').length,
                endermanCount: mobs.filter(m => m.type === 'enderman').length,
                blazeCount: mobs.filter(m => m.type === 'blaze').length,
                witherSkeletonCount: mobs.filter(m => m.type === 'wither_skeleton').length,
                witherCount: mobs.filter(m => m.type === 'wither').length,
                wardenCount: mobs.filter(m => m.type === 'warden').length,
                dayPhase: Number(dayPhase.toFixed(3)),
                nightFactor: Number(skyNow.nightFactor.toFixed(3)),
                timeLabel: skyNow.label,
                skyColor: skyNow.sky.map(v => Number(v.toFixed(3))),
                skyLight: Number(skyNow.light.toFixed(3)),
                cloudY: CLOUD_Y,
                seed: world.seed,
                worldId: currentWorldId,
                worldName: currentWorldName,
                savedWorldCount: listSavedWorlds().length,
                viewport: { W, H },
                loadedChunks: world.chunks.size,
                biome: world.getBiomeAt(Math.floor(player.x), Math.floor(player.z)),
                blocksMined, blocksPlaced, diamondsFound, craftedCount, hearts, maxHearts: MAX_HEARTS,
                hunger: Number(hunger.toFixed(1)), maxHunger: MAX_HUNGER, armor, xp, xpLevel, air: Math.round(air),
                weather, homePos: homePos ? Object.assign({}, homePos) : null,
                tamedWolfCount: mobs.filter(m => m.type === 'wolf' && m.tamed).length,
                hostileCount: mobs.filter(isHostileMob).length,
                arrowCount: arrows.length,
                zombieCount: mobs.filter(m => m.type === 'zombie').length,
                zombies: mobs.filter(isHostileMob).map(m => ({
                    type: m.type, x: Number(m.x.toFixed(1)), y: Number(m.y.toFixed(1)), z: Number(m.z.toFixed(1)), hp: m.hp, hurt: Number((m.hurt || 0).toFixed(2)),
                    groundId: world.get(Math.floor(m.x), Math.floor(m.y) - 1, Math.floor(m.z)),
                    bodyId: world.get(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z))
                })),
                horrorAnimalCount: mobs.filter(mm => mm.horrorAnimal).length,
                curedAnimalCount: mobs.filter(mm => mm._curedHorror).length,
                chestCount: Object.keys(chestStore).length,
                openChest: openChestPos ? Object.assign({}, openChestPos) : null,
                animals: mobs.filter(m => !isHostileMob(m)).map(m => ({
                    type: m.type, face: m.face, horror: Boolean(m.horrorAnimal), cured: Boolean(m._curedHorror), tamed: Boolean(m.tamed), angry: Boolean(m.angry), hp: m.hp, maxHp: m.maxHp, hurt: Number((m.hurt || 0).toFixed(2)),
                    isBaby: Boolean(m.isBaby), growth: Number(getMobGrowth(m).toFixed(3)), inLove: Number((m.inLove || 0).toFixed(1)), scale: Number(getMobScale(m).toFixed(2)),
                    hopY: Number((m.hopY || 0).toFixed(2)), fleeTimer: Number((m.fleeTimer || 0).toFixed(2)),
                    x: Number(m.x.toFixed(1)), y: Number(m.y.toFixed(1)), z: Number(m.z.toFixed(1)),
                    groundId: world.get(Math.floor(m.x), Math.floor(m.y) - 1, Math.floor(m.z)),
                    bodyId: world.get(Math.floor(m.x), Math.floor(m.y), Math.floor(m.z))
                })),
                primedTntCount: primedTnts.length,
                miningProgress: Number(miningProgress.toFixed(2)),
                mineBtnHeld,
                dpadInput: { fwd: dpadInput.fwd, str: dpadInput.str },
                crackStage: miningProgress > 0.03 ? Math.min(10, Math.ceil(miningProgress * 10)) : 0,
                heldItem: getHeldItemKey(),
                inv: Object.assign({}, inv),
                hotbar: activeHotbarList().slice(),
                targetHit,
                hoveredMob: hoveredMob ? { type: hoveredMob.mob.type, hp: hoveredMob.mob.hp } : null,
                player: { x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)), z: Number(player.z.toFixed(2)), vy: Number(player.vy.toFixed(2)), grounded: player.grounded }
                };
            }
        });

        // 🏠🌐 CUBECRAFT 3D ONLINE MULTIPLAYER (2P-4P SHARED WORLD VIA CUBEJOIN!)
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('cubecraft', {
                title: '⛏️ CubeCraft 3D Online',
                desc: 'Play CubeCraft 3D together (2P–4P)! Share your world seed, block builds, craters & Titan Mechs — see each other live in 3D!',
                allowSolo: true,
                allowLocal2P: false,
                allowMultiCount: true,
                onStartMatch(role, roster, matchId, mySlot) {
                    onlineActive = true;
                    onlineRole = role || 'host';
                    onlineSlot = typeof mySlot === 'number' ? mySlot : (role === 'host' ? 0 : 1);
                    onlineRoster = Array.isArray(roster) ? roster.slice() : [];
                    remotePlayers = Object.create(null);
                    onlineEditLog = [];
                    onlineEditSeq = 0;
                    guestAppliedSeq = 0;
                    guestAppliedCraters = 0;
                    pendingGuestEdits = [];
                    guestLocalSeq = 0;
                    onlineSeedApplied = (role === 'host') ? world.seed : null;
                    for (const k of Object.keys(hostAppliedGuestSeq)) delete hostAppliedGuestSeq[k];
                    if (!active) {
                        if (global.ExtraArcadeGames && typeof global.ExtraArcadeGames.start === 'function') {
                            global.ExtraArcadeGames.start('cubecraft');
                        } else {
                            active = true; paused = false;
                        }
                    }
                    paused = false;
                    addPopup(`🌐 CUBECRAFT ONLINE (${onlineRoster.length || 2}P) — PLAYING TOGETHER!`, '#4ade80');
                    announceStatus(`🌐 Connected to CubeCraft 3D Online (${onlineRole.toUpperCase()})! Build, explore & battle together!`);
                    syncHUD();
                },
                onStopMatch() {
                    onlineActive = false;
                    onlineRole = 'none';
                    remotePlayers = Object.create(null);
                    onlineEditLog = [];
                    pendingGuestEdits = [];
                    onlineSeedApplied = null;
                    syncHUD();
                },
                packHostState() {
                    if (!onlineActive || onlineRole !== 'host') return null;
                    const playersOut = {};
                    const myEntry = onlineRoster[0] || { name: 'Host', avatar: '😎' };
                    playersOut['0'] = {
                        x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)), z: Number(player.z.toFixed(2)),
                        yaw: Number(player.yaw.toFixed(2)), pitch: Number(player.pitch.toFixed(2)),
                        name: myEntry.name || 'Host', avatar: myEntry.avatar || '😎', ridingMech: Boolean(ridingMech)
                    };
                    for (const sk of Object.keys(remotePlayers)) {
                        const rp = remotePlayers[sk];
                        if (!rp || sk === '0') continue;
                        playersOut[sk] = {
                            x: Number(rp.tx.toFixed(2)), y: Number(rp.ty.toFixed(2)), z: Number(rp.tz.toFixed(2)),
                            yaw: Number((rp.yaw || 0).toFixed(2)), pitch: Number((rp.pitch || 0).toFixed(2)),
                            name: rp.name || ('P' + (Number(sk) + 1)), avatar: rp.avatar || '🎮', ridingMech: Boolean(rp.ridingMech)
                        };
                    }
                    return {
                        seed: world.seed,
                        dimension,
                        isNight,
                        dayPhase: Number(dayPhase.toFixed(3)),
                        weather,
                        godMode,
                        players: playersOut,
                        edits: onlineEditLog.slice(-60),
                        craters: Array.isArray(world.craters) ? world.craters.slice(-12) : []
                    };
                },
                applyGuestInput(inp, slot) {
                    if (!onlineActive || onlineRole !== 'host' || !inp) return;
                    const s = Number(slot) || 1;
                    const key = String(s);
                    const entry = onlineRoster[s] || { name: 'Player ' + (s + 1), avatar: '🎮' };
                    const prev = remotePlayers[key];
                    const tx = Number(inp.x) || 0.5, ty = Number(inp.y) || (WATER_Y + 4), tz = Number(inp.z) || 0.5;
                    if (!prev) {
                        remotePlayers[key] = { x: tx, y: ty, z: tz, tx, ty, tz, yaw: Number(inp.yaw) || 0, pitch: Number(inp.pitch) || 0, name: inp.name || entry.name, avatar: inp.avatar || entry.avatar, ridingMech: Boolean(inp.ridingMech) };
                    } else {
                        prev.tx = tx; prev.ty = ty; prev.tz = tz;
                        prev.yaw = Number(inp.yaw) || 0; prev.pitch = Number(inp.pitch) || 0;
                        prev.ridingMech = Boolean(inp.ridingMech);
                    }
                    if (Array.isArray(inp.edits)) {
                        let lastS = hostAppliedGuestSeq[key] || 0;
                        for (const ed of inp.edits) {
                            if (!Array.isArray(ed) || ed.length < 5) continue;
                            const [seq, bx, by, bz, bid] = ed;
                            if (seq <= lastS) continue;
                            lastS = seq;
                            world.set(bx, by, bz, bid);
                            onlineEditSeq++;
                            onlineEditLog.push([onlineEditSeq, bx, by, bz, bid]);
                            if (onlineEditLog.length > 200) onlineEditLog.shift();
                        }
                        hostAppliedGuestSeq[key] = lastS;
                    }
                },
                packGuestInput() {
                    if (!onlineActive || onlineRole !== 'guest') return null;
                    const me = onlineRoster[onlineSlot] || { name: 'Guest', avatar: '🎮' };
                    const editsOut = pendingGuestEdits.slice(-30);
                    return {
                        x: Number(player.x.toFixed(2)), y: Number(player.y.toFixed(2)), z: Number(player.z.toFixed(2)),
                        yaw: Number(player.yaw.toFixed(2)), pitch: Number(player.pitch.toFixed(2)),
                        name: me.name || 'Guest', avatar: me.avatar || '🎮', ridingMech: Boolean(ridingMech),
                        edits: editsOut
                    };
                },
                applyHostState(st, mySlot) {
                    if (!onlineActive || onlineRole !== 'guest' || !st) return;
                    if (typeof mySlot === 'number') onlineSlot = mySlot;
                    // Sync exact world seed on join so Host & all Guests share the same 3D terrain!
                    if (typeof st.seed === 'number' && onlineSeedApplied !== st.seed) {
                        onlineSeedApplied = st.seed;
                        if (world.seed !== st.seed) {
                            releaseWorldVBOs(world);
                            dimension = 'overworld';
                            worlds = { overworld: createInfiniteWorld(st.seed, 'overworld'), nether: null, end: null };
                            world = worlds.overworld;
                            world.ensureAround(player.x, player.z, gl, 16);
                            const sy = world.groundHeight(player.x, player.z) + 0.001;
                            player.y = sy; player.vy = 0; fallPeakY = sy;
                        }
                    }
                    if (typeof st.dayPhase === 'number') dayPhase = st.dayPhase;
                    if (typeof st.weather === 'string') weather = st.weather;
                    if (st.players && typeof st.players === 'object') {
                        for (const sk of Object.keys(st.players)) {
                            if (Number(sk) === onlineSlot) continue;
                            const p = st.players[sk];
                            if (!p) continue;
                            const prev = remotePlayers[sk];
                            if (!prev) {
                                remotePlayers[sk] = { x: p.x, y: p.y, z: p.z, tx: p.x, ty: p.y, tz: p.z, yaw: p.yaw || 0, pitch: p.pitch || 0, name: p.name || 'Friend', avatar: p.avatar || '😎', ridingMech: Boolean(p.ridingMech) };
                            } else {
                                prev.tx = p.x; prev.ty = p.y; prev.tz = p.z;
                                prev.yaw = p.yaw || 0; prev.pitch = p.pitch || 0;
                                prev.ridingMech = Boolean(p.ridingMech);
                            }
                        }
                    }
                    if (Array.isArray(st.edits)) {
                        for (const ed of st.edits) {
                            if (!Array.isArray(ed) || ed.length < 5) continue;
                            const [seq, bx, by, bz, bid] = ed;
                            if (seq <= guestAppliedSeq) continue;
                            guestAppliedSeq = seq;
                            world.set(bx, by, bz, bid);
                        }
                    }
                    if (Array.isArray(st.craters) && st.craters.length > guestAppliedCraters) {
                        for (let ci = guestAppliedCraters; ci < st.craters.length; ci++) {
                            const cr = st.craters[ci];
                            if (cr && typeof cr.cx === 'number') carveMegaCrater(cr.cx, cr.cy, cr.cz, cr.rx, cr.ry, cr.rz, 1, { instant: false, breakBedrock: Boolean(cr.breakBedrock) });
                        }
                        guestAppliedCraters = st.craters.length;
                    }
                }
            });
            if (typeof global.CubeJoin.mountAllGameButtons === 'function') {
                global.CubeJoin.mountAllGameButtons();
            }
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCubeCraftGame);
        else initCubeCraftGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
