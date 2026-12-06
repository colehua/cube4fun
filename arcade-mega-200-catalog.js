// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — MEGA 200 GAMES CATALOG (GAMES 124–323)
// 25 Distinct Handcrafted Gameplay Engines × 8 Unique Variants = 200 Games!
// Every game has unique rules, mechanics, visuals, HUD stats & high score.
// =========================================================================
(function (global) {
    'use strict';

    const CATEGORIES = [
        { id: 'space_shooters',  title: '🚀 Space & Twin-Stick Shooters',    color: '#38bdf8' },
        { id: 'top_racing',      title: '🏎️ Drift, Rally & Chase Racing',    color: '#f97316' },
        { id: 'parkour_climb',   title: '🏃 Parkour, Wall-Jump & Climbers',  color: '#22c55e' },
        { id: 'grid_puzzles',    title: '🧩 Classic Grid & Logic Puzzles',   color: '#a855f7' },
        { id: 'brain_reflex',    title: '🧠 Brain Blitz, Math & Memory',     color: '#eab308' },
        { id: 'sword_combat',    title: '⚔️ Sword, Shield & Arena Brawlers', color: '#ef4444' },
        { id: 'sling_launch',    title: '🏹 Catapult, Bow & Trick Shots',    color: '#fb923c' },
        { id: 'pro_arcade_sport',title: '⚽ Sports, Hockey & Arena Skill',   color: '#10b981' },
        { id: 'timing_precision',title: '🎯 Timing, Vault & Precision Tap',  color: '#ec4899' },
        { id: 'trail_territory', title: '🐍 Trails, Light-Cycles & Turf',    color: '#06b6d4' },
        { id: 'tactical_defense',title: '🏰 Turrets, Shields & Wave Tactics',color: '#6366f1' },
        { id: 'stealth_escape',  title: '👻 Stealth Heist & Monster Escape', color: '#c084fc' },
        { id: 'kitchen_tycoon',  title: '🍳 Fast Kitchen & Express Service', color: '#f59e0b' },
        { id: 'flight_lander',   title: '🛸 Lunar Lander, Chopper & Flight', color: '#60a5fa' },
        { id: 'deep_diggers',    title: '💎 Deep Digging, Caves & Treasure', color: '#fbbf24' },
        { id: 'wave_tunnel',     title: '🎵 Geometric Wave & Tunnel Surfers',color: '#e879f9' },
        { id: 'cards_board',     title: '🃏 Cards, Dice & Strategy Boards',  color: '#34d399' },
        { id: 'target_frenzy',   title: '🎪 Carnival, Pop & Target Frenzy',  color: '#f43f5e' },
        { id: 'orbit_grapple',   title: '🪝 Grapple, Orbit & Zero-G Hooks',  color: '#2dd4bf' },
        { id: 'physics_towers',  title: '🏗️ Balance, Cranes & Physics Towers',color: '#facc15' },
        { id: 'ocean_voyage',    title: '🌊 Ocean Waves, Boats & Reefs',     color: '#0ea5e9' },
        { id: 'winter_alpine',   title: '❄️ Winter Slopes, Ice & Sky Tricks',color: '#93c5fd' },
        { id: 'cyber_circuits',  title: '🤖 Hacking, Signals & Sci-Fi Labs', color: '#4ade80' },
        { id: 'hazard_dash',     title: '⚡ Laser Floor & Hazard Survival',  color: '#fb7185' },
        { id: 'party_chaos',     title: '🎉 Party Chaos & Quirky Toys',      color: '#f472b6' }
    ];

    function g(id, name, icon, cat, engine, variant, accent, bg1, bg2, stat2, stat3, desc, controls, cfg) {
        return { id, name, icon, cat, engine, variant, accent, bg1, bg2, stat2, stat3, desc, controls, cfg: cfg || {} };
    }

    const GAMES = [
        // =====================================================================
        // 1. SPACE & TWIN-STICK SHOOTERS (engine: 'orbit_shooter', variants 0-7)
        // =====================================================================
        g('m_orbit_strike', 'Orbital Strike', '🚀', 'space_shooters', 'orbit_shooter', 0, '#38bdf8', '#020617', '#0f172a', 'WAVE', 'SHIELD',
            'Pilot a 360° starfighter blasting splitting meteor rocks!', 'WASD/Drag Move • Aim/Click Fire', { speed: 240, fireRate: 0.16, splitRock: true }),
        g('m_bullet_nova', 'Bullet Nova Hell', '💥', 'space_shooters', 'orbit_shooter', 1, '#f43f5e', '#1a0311', '#2e071d', 'GRAZE', 'HP',
            'Weave through spiral plasma rings and take down dreadnought cores!', 'Mouse/Drag Move • Auto-Fire', { speed: 265, fireRate: 0.12, bulletPatterns: true }),
        g('m_rail_turret', 'Neon Rail Turret', '🔫', 'space_shooters', 'orbit_shooter', 2, '#22d3ee', '#04121f', '#0a2239', 'CHARGE', 'BASE HP',
            'Hold to charge piercing hyper-rail beams that vaporize whole lines!', 'Aim & Hold Click/Tap to Charge', { stationary: true, pierce: true, fireRate: 0.35 }),
        g('m_swarm_hive', 'Alien Swarm Hive', '👾', 'space_shooters', 'orbit_shooter', 3, '#a3e635', '#061409', '#122b14', 'SWARM', 'COMBO',
            'Homing rockets & twin blasters against splitting bug swarms!', 'Move/Drag • Auto-Homing Missiles', { speed: 230, homing: true, fireRate: 0.18 }),
        g('m_gravity_ring', 'Gravity Well Blaster', '🌌', 'space_shooters', 'orbit_shooter', 4, '#c084fc', '#0d031f', '#1c0a3d', 'ORBIT', 'SHIELD',
            'A central black hole curves every shot and enemy around the arena!', 'WASD/Drag Move • Click Shoot', { gravityWell: true, speed: 245, fireRate: 0.17 }),
        g('m_wormhole_sniper', 'Wormhole Sniper', '🔭', 'space_shooters', 'orbit_shooter', 5, '#fde047', '#0c0a1d', '#1b163a', 'STREAK', 'AMMO',
            'Warp portals bounce your sniper laser to snipe cloaked ships!', 'Aim & Click/Tap Precision Shot', { ricochet: true, speed: 210, fireRate: 0.34 }),
        g('m_plasma_mech', 'Plasma Mech Core', '🤖', 'space_shooters', 'orbit_shooter', 6, '#fb923c', '#1a0a04', '#2e1508', 'HEAT', 'ARMOR',
            'Heavy dual-gatling mech with dash shockwave & twin plasma cannons!', 'WASD/Drag Move • Space/Click Dash-Fire', { heavy: true, twinShot: true, speed: 195, fireRate: 0.14 }),
        g('m_drone_escort', 'Cyber Drone Squad', '🛸', 'space_shooters', 'orbit_shooter', 7, '#2dd4bf', '#031517', '#092a2e', 'DRONES', 'WAVE',
            'Rescue floating alloy pods to grow an orbiting squadron of gun drones!', 'Move/Drag • Drones Auto-Shoot', { drones: true, speed: 250, fireRate: 0.22 }),

        // =====================================================================
        // 2. DRIFT, RALLY & CHASE RACING (engine: 'top_racer', variants 0-7)
        // =====================================================================
        g('m_drift_gp', 'Turbo Drift GP', '🏎️', 'top_racing', 'top_racer', 0, '#f97316', '#111827', '#1f2937', 'DRIFT', 'SPEED',
            'Slide sideways around neon corners to build 5x drift boost chains!', 'A/D or Drag Steer • Space/Tap Boost', { grip: 0.88, roadColor: '#334155', mode: 'highway' }),
        g('m_nitro_weave', 'Nitro Highway Weave', '🔥', 'top_racing', 'top_racer', 1, '#ef4444', '#180909', '#2b1212', 'NEAR MISS', 'MPH',
            'Thread between turbo traffic at 240 MPH for near-miss nitro chains!', 'Left/Right or Drag Lane • Boost', { grip: 0.95, traffic: 1.4, mode: 'weave' }),
        g('m_ice_rally', 'Arctic Ice Rally', '❄️', 'top_racing', 'top_racer', 2, '#7dd3fc', '#081829', '#122d47', 'SLIDE', 'GATES',
            'Low-friction frozen lake rally — counter-steer through ice gates!', 'A/D or Drag Counter-Steer', { grip: 0.72, icy: true, mode: 'slalom' }),
        g('m_police_pursuit', 'Neon Police Pursuit', '🚔', 'top_racing', 'top_racer', 3, '#3b82f6', '#090d1f', '#171f3f', 'WANTED', 'HP',
            'Outrun chasing interceptors and dodge spike strips in midnight traffic!', 'WASD/Drag Dodge • Space Turbo', { cops: true, grip: 0.92, mode: 'chase' }),
        g('m_hover_canyon', 'Hovercraft Canyon', '🚤', 'top_racing', 'top_racer', 4, '#22d3ee', '#1f1006', '#3b1e0a', 'ALT', 'GATES',
            'Skim across red-rock canyons dodging laser pylons with hover drift!', 'Left/Right or Drag • Hover Boost', { grip: 0.82, canyon: true, mode: 'slalom' }),
        g('m_bumper_derby', 'Demolition Bumper', '💥', 'top_racing', 'top_racer', 5, '#eab308', '#1c1208', '#33210e', 'KOs', 'ARMOR',
            'Ram rival derby cars off the arena ring while guarding your bumper!', 'WASD/Drag Ram • Space Slam', { arena: true, grip: 0.9, mode: 'derby' }),
        g('m_mud_crawler', 'Off-Road Mud Rush', '🚙', 'top_racing', 'top_racer', 6, '#a16207', '#171108', '#291f0d', 'MUD', 'DIST',
            'Dodge deep mud bogs, hit wooden jump ramps, and grab fuel cans!', 'A/D or Drag • Space Jump Ramp', { mud: true, grip: 0.86, mode: 'offroad' }),
        g('m_boat_slalom', 'Hydroplane Slalom', '⛵', 'top_racing', 'top_racer', 7, '#06b6d4', '#042030', '#083a54', 'BUOYS', 'KNOTS',
            'Carve roaring water wakes around floating buoys and whirlpools!', 'A/D or Drag Carve • Boost', { water: true, grip: 0.80, mode: 'slalom' }),

        // =====================================================================
        // 3. PARKOUR, WALL-JUMP & CLIMBERS (engine: 'wall_platformer', variants 0-7)
        // =====================================================================
        g('m_ninja_wall', 'Ninja Wall Climber', '🥷', 'parkour_climb', 'wall_platformer', 0, '#4ade80', '#071710', '#0f2b1e', 'HEIGHT', 'COMBO',
            'Kick off twin bamboo walls dodging shurikens & spike ledges!', 'Tap/Space Wall-Kick • Left/Right', { wallKick: true, gravity: 780 }),
        g('m_lava_parkour', 'Rising Lava Parkour', '🌋', 'parkour_climb', 'wall_platformer', 1, '#f97316', '#1c0804', '#381208', 'FLOORS', 'GEMS',
            'The floor is rising magma! Double-jump up crumbling basalt ledges!', 'A/D Move • Space/Tap Double-Jump', { lavaRise: true, gravity: 840 }),
        g('m_jet_cavern', 'Jetpack Cavern Run', '🎒', 'parkour_climb', 'wall_platformer', 2, '#38bdf8', '#061124', '#0f2342', 'METERS', 'FUEL',
            'Tap-burn your crystal jetpack between stalactites and laser beams!', 'Hold Space/Mouse/Touch to Thrust', { jetpack: true, gravity: 640 }),
        g('m_slime_tower', 'Bouncy Slime Tower', '🟢', 'parkour_climb', 'wall_platformer', 3, '#a3e635', '#0a1c08', '#153612', 'BOUNCE', 'STARS',
            'Auto-bounce higher on springy neon slime pads while dodging bats!', 'A/D or Drag Left/Right to Land', { autoBounce: true, gravity: 760 }),
        g('m_ice_speedrun', 'Frozen Slide Sprint', '🧊', 'parkour_climb', 'wall_platformer', 4, '#67e8f9', '#071b26', '#0e3347', 'SPEED', 'COINS',
            'Ice-slick platforms and shattering frost bridges — keep momentum!', 'A/D Slide • Space/Tap Jump', { icy: true, crumble: true, gravity: 800 }),
        g('m_portal_hop', 'Portal Door Hopper', '🌀', 'parkour_climb', 'wall_platformer', 5, '#c084fc', '#120724', '#220e42', 'WARPS', 'GEMS',
            'Leap through glowing warp gates that sling you across chasms!', 'A/D Move • Space/Tap Jump + Warp', { portals: true, gravity: 780 }),
        g('m_roof_grapple', 'Rooftop Sprint Dash', '🏙️', 'parkour_climb', 'wall_platformer', 6, '#fb7185', '#17081c', '#2c1033', 'ROOFS', 'DASH',
            'Sprint neon cyberpunk rooftops with mid-air dash bursts!', 'Space/Tap Jump • Shift/R-Click Air Dash', { runner: true, airDash: true, gravity: 900 }),
        g('m_grav_corridor', 'Gravity Flip Run', '🔄', 'parkour_climb', 'wall_platformer', 7, '#facc15', '#0a0f1f', '#17203d', 'FLIPS', 'ORBS',
            'Flip gravity between floor and ceiling at will to dodge laser spikes!', 'Space/Click/Tap Flip Gravity!', { gravFlip: true, gravity: 1100 }),

        // =====================================================================
        // 4. CLASSIC GRID & LOGIC PUZZLES (engine: 'grid_puzzle', variants 0-7)
        // =====================================================================
        g('m_lights_out', 'Lights-Out Matrix', '💡', 'grid_puzzles', 'grid_puzzle', 0, '#facc15', '#0b1020', '#162038', 'LEVEL', 'MOVES',
            'Click a neon tile to flip it and its neighbors — turn ALL lights off!', 'Click/Tap Tile to Toggle Cross', { size: 5 }),
        g('m_color_flood', 'Prism Flood Fill', '🎨', 'grid_puzzles', 'grid_puzzle', 1, '#ec4899', '#120a1f', '#221338', 'MOVES LEFT', 'FILLED',
            'Flood the entire mosaic into ONE color before your move budget runs out!', 'Click/Tap Color Swatch at Bottom', { size: 8, colors: 6 }),
        g('m_slide_15', 'Neon 15-Slide Rush', '🔢', 'grid_puzzles', 'grid_puzzle', 2, '#38bdf8', '#061526', '#0d2947', 'MOVES', 'SOLVED',
            'Slide glowing numbered tiles back into 1–15 order in record moves!', 'Click/Tap Adjacent Tile or Arrows', { size: 4 }),
        g('m_gem_cascade', 'Crystal Match Cascade', '💎', 'grid_puzzles', 'grid_puzzle', 3, '#c084fc', '#150826', '#281047', 'COMBO', 'MOVES',
            'Swap adjacent gems to trigger 3/4/5-in-a-row chain explosions!', 'Click Two Adjacent Gems to Swap', { size: 7, colors: 6 }),
        g('m_hex_merge', 'Power-Up 2048 Merge', '🔷', 'grid_puzzles', 'grid_puzzle', 4, '#2dd4bf', '#041a1d', '#093036', 'MAX TILE', 'MERGES',
            'Slide numbered energy cubes to fuse 2→4→8→...→2048 with power wildcards!', 'Arrow Keys / WASD / Swipe', { size: 4 }),
        g('m_mirror_beam', 'Laser Prism Router', '🔦', 'grid_puzzles', 'grid_puzzle', 5, '#4ade80', '#06170e', '#0d2e1c', 'STAGE', 'TURNS',
            'Rotate angled mirrors so the emerald laser hits every crystal target!', 'Click/Tap Mirror Tile to Rotate 90°', { size: 6 }),
        g('m_pipe_flow', 'Cyber Pipe Circuit', '🔧', 'grid_puzzles', 'grid_puzzle', 6, '#fb923c', '#1a0e05', '#301b0b', 'LEVEL', 'LINKS',
            'Rotate neon power conduits to connect the Generator to the Vault Core!', 'Click/Tap Pipe Tile to Rotate', { size: 5 }),
        g('m_knight_tour', 'Knight Hop Board', '♞', 'grid_puzzles', 'grid_puzzle', 7, '#f8fafc', '#0f172a', '#1e293b', 'VISITED', 'STREAK',
            'Move like a chess Knight (L-shape) to visit as many squares without repeating!', 'Click/Tap Highlighted Legal L-Move', { size: 6 }),

        // =====================================================================
        // 5. BRAIN BLITZ, MATH & MEMORY (engine: 'brain_reflex', variants 0-7)
        // =====================================================================
        g('m_simon_hyper', 'Hyper Simon 6-Pad', '🎵', 'brain_reflex', 'brain_reflex', 0, '#a855f7', '#0e0721', '#1d1040', 'ROUND', 'CHAIN',
            'Watch and repeat an escalating 6-color synth melody sequence!', 'Click/Tap Pads or Keys 1–6', { pads: 6 }),
        g('m_math_blitz', 'Turbo Math Blitz', '➕', 'brain_reflex', 'brain_reflex', 1, '#22c55e', '#061a0e', '#0d331d', 'STREAK', 'TIME',
            'Solve lightning arithmetic before the neon fuse burns out!', 'Click/Tap Correct Answer or Keys 1–4', { timeSec: 45 }),
        g('m_odd_cube', 'Odd-Cube Eagle Eye', '👁️', 'brain_reflex', 'brain_reflex', 2, '#facc15', '#171204', '#2e2408', 'LEVEL', 'TIME',
            'Spot the ONE cube with a subtly different shade before time runs out!', 'Click/Tap the Different Colored Tile', { timeSec: 40 }),
        g('m_stroop_clash', 'Color-Word Clash', '🌈', 'brain_reflex', 'brain_reflex', 3, '#ec4899', '#1a0616', '#330d2b', 'STREAK', 'TIME',
            'Ignore what the word SAYS — click the INK COLOR it is painted in!', 'Click/Tap Matching Ink Color', { timeSec: 45 }),
        g('m_pattern_recall', 'Matrix Memory Flash', '🧠', 'brain_reflex', 'brain_reflex', 4, '#38bdf8', '#061424', '#0e2845', 'ROUND', 'TILES',
            'Memorize the glowing blue grid pattern for 1.5s, then tap every tile!', 'Click/Tap Remembered Squares', { gridSize: 4 }),
        g('m_binary_vault', 'Binary Bit Decoder', '💻', 'brain_reflex', 'brain_reflex', 5, '#4ade80', '#041409', '#092914', 'CRACKED', 'TIME',
            'Flip the 5 binary bits (16, 8, 4, 2, 1) to match the target vault number!', 'Click/Tap Bits 1–5 to Flip 0/1', { bits: 5 }),
        g('m_highlow_vault', 'Higher-Lower Streak', '📈', 'brain_reflex', 'brain_reflex', 6, '#fb923c', '#1c0d04', '#331808', 'STREAK', 'MULT',
            'Guess whether the next hidden vault card (1–13) is HIGHER or LOWER!', 'Click HIGHER / LOWER or Up/Down', { maxNum: 13 }),
        g('m_f1_lights', 'F1 Reaction Lights', '🚦', 'brain_reflex', 'brain_reflex', 7, '#ef4444', '#170709', '#2e0f12', 'BEST MS', 'ROUND',
            'Wait for all 5 red lights to go OUT — slam Space/Click in under 200ms!', 'Space/Click ONLY When Lights Out!', { rounds: 5 }),

        // =====================================================================
        // 6. SWORD, SHIELD & ARENA BRAWLERS (engine: 'sword_arena', variants 0-7)
        // =====================================================================
        g('m_samurai_dash', 'Samurai Dash Slash', '⚔️', 'sword_combat', 'sword_arena', 0, '#f43f5e', '#1a060c', '#330d19', 'COMBO', 'HP',
            'Dash straight through shadow bots to slice them — kills reset dash!', 'Click/Tap Direction to Dash-Slash', { dashReset: true, range: 95 }),
        g('m_shield_parry', 'Aegis Shield Parry', '🛡️', 'sword_combat', 'sword_arena', 1, '#38bdf8', '#071326', '#102647', 'PARRIES', 'HP',
            'Time your shield raise to deflect enemy fireballs right back at them!', 'Aim Shield • Click/Space Perfect Parry', { parry: true, range: 70 }),
        g('m_fire_orbit', 'Pyro Spell Ring', '🔥', 'sword_combat', 'sword_arena', 2, '#f97316', '#1f0a03', '#3b1506', 'ORBS', 'WAVE',
            'Spin blazing fireballs around your wizard and unleash meteor bursts!', 'WASD/Drag Move • Click Nova Blast', { orbitOrbs: true, range: 82 }),
        g('m_boomerang_pro', 'Boomerang Catch Duel', '🪃', 'sword_combat', 'sword_arena', 3, '#facc15', '#171204', '#2e2409', 'CATCHES', 'HP',
            'Hurl a spinning razor boomerang that curves back — catch it for 2x power!', 'Move + Click/Tap Throw Boomerang', { boomerang: true, range: 180 }),
        g('m_lance_joust', 'Turbo Knight Joust', '🐴', 'sword_combat', 'sword_arena', 4, '#a855f7', '#130824', '#251045', 'JOUSTS', 'ARMOR',
            'Build charging speed across the arena to impale rival armored knights!', 'WASD/Drag Steer • Hold Click Charge', { joust: true, range: 85 }),
        g('m_quake_hammer', 'Titan Quake Hammer', '🔨', 'sword_combat', 'sword_arena', 5, '#fb923c', '#1c0c04', '#381909', 'SMASH', 'HP',
            'Leap and slam shockwave rings that launch waves of golems flying!', 'Move • Click/Space Ground Slam', { slam: true, range: 115 }),
        g('m_shuriken_storm', 'Shuriken Fan Storm', '✴️', 'sword_combat', 'sword_arena', 6, '#2dd4bf', '#041a1a', '#093333', 'STARS', 'WAVE',
            'Unleash 5-way razor shuriken fans while blinking behind enemy ninjas!', 'WASD/Drag Move • Click Fan Throw', { fanShot: true, range: 160 }),
        g('m_thunder_blade', 'Lightning Chain Blade', '⚡', 'sword_combat', 'sword_arena', 7, '#60a5fa', '#071026', '#0f204a', 'CHAINS', 'HP',
            'Every sword strike arcs chain-lightning across up to 5 nearby robots!', 'Move • Click/Space Chain Strike', { chain: true, range: 95 }),

        // =====================================================================
        // 7. CATAPULT, BOW & TRICK SHOTS (engine: 'sling_physics', variants 0-7)
        // =====================================================================
        g('m_castle_siege', 'Castle Catapult Siege', '🏰', 'sling_launch', 'sling_physics', 0, '#f97316', '#0f172a', '#1e293b', 'TOWERS', 'SHOTS',
            'Pull back the siege catapult to topple stone fortresses & crown targets!', 'Drag Back & Release to Launch!', { gravity: 480, wind: 0, targetType: 'tower' }),
        g('m_apple_archer', 'Apple Marksman Bow', '🍎', 'sling_launch', 'sling_physics', 1, '#ef4444', '#081c0f', '#123820', 'BULLSEYE', 'ARROWS',
            'Arc precision arrows across shifting breeze to split floating apples!', 'Drag Aim Bow & Release!', { gravity: 380, wind: 45, targetType: 'apples' }),
        g('m_bank_trick', 'Neon Ricochet Shot', '🎱', 'sling_launch', 'sling_physics', 2, '#22d3ee', '#071524', '#0f2a45', 'BANKS', 'BALLS',
            'Zero-gravity trick shots! Bounce plasma orbs off glowing walls into pockets!', 'Drag & Release Bank Shot!', { gravity: 0, bounce: 0.96, targetType: 'pockets' }),
        g('m_ship_mortar', 'Pirate Ship Mortar', '🏴‍☠️', 'sling_launch', 'sling_physics', 3, '#38bdf8', '#041a2b', '#0a3352', 'SUNKEN', 'CANNONS',
            'Lob heavy iron cannonballs onto bobbing pirate galleons on rolling waves!', 'Drag & Release Cannon Arc!', { gravity: 510, wind: 25, targetType: 'ships' }),
        g('m_paper_glide', 'Paper Plane Thermals', '✈️', 'sling_launch', 'sling_physics', 4, '#f8fafc', '#0c2340', '#1a4270', 'RINGS', 'DIST',
            'Launch your paper glider through glowing updrafts and golden sky rings!', 'Drag Launch Angle & Speed!', { gravity: 150, glide: true, targetType: 'rings' }),
        g('m_domino_cannon', 'TNT Barrel Demolition', '🧨', 'sling_launch', 'sling_physics', 5, '#fb923c', '#1f0b05', '#3d160a', 'BLASTS', 'SHOTS',
            'Hit ONE red TNT barrel to detonate massive chain-reaction explosions!', 'Drag & Release Explosive Shot!', { gravity: 470, explosive: true, targetType: 'tnt' }),
        g('m_trick_hoops', 'Trick-Shot Hoops', '🏀', 'sling_launch', 'sling_physics', 6, '#f59e0b', '#170d06', '#2e1a0c', 'SWISH', 'BALLS',
            'Bank rainbow basketballs off moving backboards for 3x swish combos!', 'Drag Aim Arc & Release!', { gravity: 540, bounce: 0.78, targetType: 'hoop' }),
        g('m_cannon_bowl', 'Hyper Pin Blaster', '🎳', 'sling_launch', 'sling_physics', 7, '#a855f7', '#130724', '#260f45', 'STRIKES', 'FRAMES',
            'Curve glowing bowling cannonballs through bumper pillars for mega strikes!', 'Drag Aim & Release!', { gravity: 120, bounce: 0.88, targetType: 'pins' }),

        // =====================================================================
        // 8. SPORTS, HOCKEY & ARENA SKILL (engine: 'paddle_sport', variants 0-7)
        // =====================================================================
        g('m_turbo_hockey', 'Neon Air Hockey DX', '🏒', 'pro_arcade_sport', 'paddle_sport', 0, '#38bdf8', '#061529', '#0e2a4f', 'YOU-CPU', 'SPEED',
            'Lightning-fast air hockey duel against a pro neon puck AI!', 'Move Mouse/Finger to Smash Puck', { style: 'airhockey', targetScore: 7 }),
        g('m_penalty_keeper', 'Penalty Kick Pro', '⚽', 'pro_arcade_sport', 'paddle_sport', 1, '#22c55e', '#052110', '#0c4021', 'SAVES', 'ROUND',
            'Dive left, center, or right to block screaming penalty shots & score back!', 'Mouse/Drag Dive Gloves!', { style: 'penalty', targetScore: 10 }),
        g('m_volley_spike', 'Beach Volley Spike', '🏐', 'pro_arcade_sport', 'paddle_sport', 2, '#facc15', '#0b2545', '#184478', 'RALLY', 'SCORE',
            'Bump, set, and spike glowing beach balls over the net past the AI!', 'A/D or Drag • Space/Click Jump Spike', { style: 'volley', targetScore: 7 }),
        g('m_spin_pong', 'Curve-Spin Table Tennis', '🏓', 'pro_arcade_sport', 'paddle_sport', 3, '#f43f5e', '#09182e', '#133059', 'SPIN', 'RALLY',
            'Swipe across the ball to add wild top-spin curves past the robot paddle!', 'Mouse/Touch Paddle + Fast Swipe Spin', { style: 'spinpong', targetScore: 7 }),
        g('m_squash_4wall', '4-Wall Neon Squash', '🎾', 'pro_arcade_sport', 'paddle_sport', 4, '#a3e635', '#0a1a08', '#153312', 'COMBO', 'SPEED',
            'Keep the turbo-accelerating squash ball alive inside a 4-wall cube court!', 'Move Paddle • Hit Bonus Targets', { style: 'squash', targetScore: 99 }),
        g('m_magnet_break', 'Magnet Twin-Ball Smash', '🧲', 'pro_arcade_sport', 'paddle_sport', 5, '#c084fc', '#120624', '#240d45', 'BRICKS', 'BALLS',
            'Juggle TWO magnetized neon balls through rainbow fortress bricks!', 'Move Paddle • Click Magnet Pull', { style: 'twinbreak', targetScore: 99 }),
        g('m_ring_breaker', 'Rotating Ring Breaker', '⭕', 'pro_arcade_sport', 'paddle_sport', 6, '#fb923c', '#1a0c05', '#33180b', 'RINGS', 'LIVES',
            'Shatter spinning concentric brick shields guarding a glowing boss core!', 'Move Curved Paddle • Smash Core', { style: 'ringbreak', targetScore: 99 }),
        g('m_orbit_deflect', 'Orbital Shield Deflect', '🛡️', 'pro_arcade_sport', 'paddle_sport', 7, '#2dd4bf', '#03171a', '#072e33', 'REFLECT', 'CORE HP',
            'Rotate a 360° plasma paddle around your planet to bounce lasers back!', 'Mouse/Drag Aim Shield Angle', { style: 'orbitshield', targetScore: 99 }),

        // =====================================================================
        // 9. TIMING, VAULT & PRECISION TAP (engine: 'timing_vault', variants 0-7)
        // =====================================================================
        g('m_vault_lockpick', 'Vault Lockpick Spin', '🔐', 'timing_precision', 'timing_vault', 0, '#facc15', '#0d1324', '#1b2645', 'VAULT', 'STREAK',
            'Tap the exact instant the laser needle crosses the golden tumbler pin!', 'Click / Tap / Space on Gold Pin!', { style: 'ring', speed: 2.4 }),
        g('m_sky_drop', 'Skyscraper Precision', '🏙️', 'timing_precision', 'timing_vault', 1, '#38bdf8', '#061529', '#102b4f', 'FLOORS', 'PERFECT',
            'Drop swaying skyscraper floors dead-center — overhangs slice right off!', 'Click / Tap / Space to Drop Floor', { style: 'stack', speed: 2.2 }),
        g('m_knife_wheel', 'Cyber Knife Wheel', '🗡️', 'timing_precision', 'timing_vault', 2, '#f43f5e', '#1a060d', '#330d1b', 'STAGE', 'KNIVES',
            'Sink every laser dagger into the spinning core without hitting another blade!', 'Click / Tap / Space Throw Knife', { style: 'wheel', speed: 2.0 }),
        g('m_hammer_bell', 'Carnival Hammer Bell', '🔨', 'timing_precision', 'timing_vault', 3, '#fb923c', '#1f0d04', '#3d1b0a', 'RING', 'POWER',
            'Stop the turbo power meter right on 100% MAX to shatter the carnival bell!', 'Click / Tap / Space at Peak Zone!', { style: 'meter', speed: 3.1 }),
        g('m_tightrope_wind', 'Skyline Tightrope', '🎪', 'timing_precision', 'timing_vault', 4, '#a855f7', '#100721', '#210f42', 'METERS', 'WIND',
            'Counter-tap against sudden gusts to stay balanced on the high wire!', 'Left/Right or Tap Sides to Balance', { style: 'balance', speed: 2.0 }),
        g('m_crane_plush', 'Arcade Plush Claw', '🧸', 'timing_precision', 'timing_vault', 5, '#ec4899', '#1f0719', '#3b0f30', 'PRIZES', 'TRIES',
            'Time the swinging arcade claw drop to snag golden cubes & mega plushies!', 'Click / Tap / Space Drop Claw!', { style: 'claw', speed: 2.3 }),
        g('m_tension_reel', 'Monster Bass Reel', '🎣', 'timing_precision', 'timing_vault', 6, '#22d3ee', '#041a26', '#09344a', 'CATCH', 'TENSION',
            'Hold to reel when the fish rests — release before the red tension snaps!', 'Hold Space/Click inside Green Zone', { style: 'reel', speed: 2.2 }),
        g('m_beat_highway', 'Synth Guitar Highway', '🎸', 'timing_precision', 'timing_vault', 7, '#4ade80', '#06170d', '#0d2e1b', 'COMBO', 'MULT',
            'Hit falling neon notes across 4 synth lanes right on the glowing bar!', 'Keys D/F/J/K or Tap 4 Lanes!', { style: 'guitar', speed: 2.6 }),

        // =====================================================================
        // 10. TRAILS, LIGHT-CYCLES & TURF (engine: 'trail_capture', variants 0-7)
        // =====================================================================
        g('m_tron_duel', 'Neon Light-Cycle Duel', '🏍️', 'trail_territory', 'trail_capture', 0, '#22d3ee', '#020817', '#081838', 'WINS', 'SPEED',
            'Leave solid laser walls behind your cycle and trap the rival AI bike!', 'WASD / Arrows / Swipe Turn 90°', { style: 'tron', speed: 155 }),
        g('m_qix_slicer', 'Laser Qix Slicer', '✂️', 'trail_territory', 'trail_capture', 1, '#a855f7', '#0e0621', '#1d0d42', 'AREA %', 'LIVES',
            'Slice across the arena to claim 75% territory without letting sparks hit your line!', 'WASD / Arrows / Drag Carve', { style: 'qix', speed: 165 }),
        g('m_worm_feast', 'Glow Worm Arena', '🪱', 'trail_territory', 'trail_capture', 2, '#4ade80', '#05170c', '#0b2e19', 'LENGTH', 'KILLS',
            'Eat glowing orbs & cut off rival worms to absorb their giant glowing loot!', 'Mouse/Drag Steer • Click Boost', { style: 'worm', speed: 155 }),
        g('m_paint_turf', 'Paint Turf War 45s', '🖌️', 'trail_territory', 'trail_capture', 3, '#f43f5e', '#170712', '#2e0f24', 'TURF %', 'TIME',
            'Spray more neon paint tiles across the arena than 3 rival painters in 45s!', 'WASD / Drag Paint • Space Splash', { style: 'paint', speed: 190 }),
        g('m_lasso_loop', 'Laser Lasso Capture', '🤠', 'trail_territory', 'trail_capture', 4, '#facc15', '#171104', '#2e2208', 'CAUGHT', 'COMBO',
            'Draw closed glowing loops around roaming star cubes to capture whole groups!', 'Drag / WASD Loop Around Stars!', { style: 'lasso', speed: 185 }),
        g('m_centipede_zap', 'Garden Centipede Blast', '🐛', 'trail_territory', 'trail_capture', 5, '#a3e635', '#091a07', '#13330f', 'WAVE', 'LIVES',
            'Blast winding segmented cyber-centipedes weaving through glowing mushrooms!', 'Move & Auto-Fire / Click Shoot', { style: 'centipede', speed: 170 }),
        g('m_ring_trap', 'Constrictor Ring Trap', '🐍', 'trail_territory', 'trail_capture', 6, '#fb923c', '#1a0c04', '#331708', 'TRAPPED', 'TAIL',
            'Coil your glowing serpent tail around fleeing bots to shrink-crush them!', 'Mouse/Drag Steer & Encircle', { style: 'lasso', speed: 175 }),
        g('m_lava_trail', 'Magma Trail Survival', '🔥', 'trail_territory', 'trail_capture', 7, '#ef4444', '#1a0605', '#330d0b', 'TIME', 'GEMS',
            'Every tile you step on turns to lava 1s later — grab gems without boxing yourself in!', 'WASD / Arrows / Drag Keep Moving!', { style: 'lavatrail', speed: 175 }),

        // =====================================================================
        // 11. TURRETS, SHIELDS & WAVE TACTICS (engine: 'wave_defense', variants 0-7)
        // =====================================================================
        g('m_turret_grid', 'Micro Turret Grid', '🗼', 'tactical_defense', 'wave_defense', 0, '#6366f1', '#080a21', '#121740', 'GOLD', 'BASE HP',
            'Click pad slots to deploy & upgrade Laser, Frost & Cannon defense towers!', 'Click Pad to Build/Upgrade ($25)', { style: 'grid', gold: 75 }),
        g('m_planet_orbit', 'Orbital Planet Guard', '🌍', 'tactical_defense', 'wave_defense', 1, '#38bdf8', '#020b1c', '#071b3b', 'WAVE', 'PLANET HP',
            'Deploy rotating laser satellites & tap incoming comets before impact!', 'Click/Tap Comets • Click Orbit Add Sat', { style: 'planet', gold: 60 }),
        g('m_castle_bows', 'Castle Gate Archers', '🏹', 'tactical_defense', 'wave_defense', 2, '#f59e0b', '#171006', '#2e200c', 'ARROWS', 'GATE HP',
            'Click/hold to rain volley arrows & boiling oil down on goblin waves!', 'Aim & Click/Hold Fire Volley', { style: 'gate', gold: 50 }),
        g('m_sonar_depth', 'Sub Sonar Depth-Charge', '🚢', 'tactical_defense', 'wave_defense', 3, '#22d3ee', '#031524', '#062a47', 'SUBS', 'HULL',
            'Move your destroyer & drop timed depth charges onto stealth submarines!', 'A/D Move Ship • Space/Click Drop Bomb', { style: 'sonar', gold: 50 }),
        g('m_missile_cmd', 'Missile Command Dome', '🚀', 'tactical_defense', 'wave_defense', 4, '#ef4444', '#14060b', '#290d16', 'CITIES', 'WAVE',
            'Click ahead of falling meteor warheads to detonate flak interceptor rings!', 'Click/Tap Sky to Intercept Missiles!', { style: 'missile', gold: 50 }),
        g('m_volcano_dam', 'Volcano Wall Builder', '🌋', 'tactical_defense', 'wave_defense', 5, '#f97316', '#1c0904', '#381308', 'BLOCKS', 'VILLAGE',
            'Click to build stone dam blocks & cool magma balls before they hit town!', 'Click/Tap to Place Cooling Blocks', { style: 'dam', gold: 70 }),
        g('m_drone_zap', 'Tesla Coil Defense', '⚡', 'tactical_defense', 'wave_defense', 6, '#c084fc', '#0e0621', '#1e0d42', 'CHARGE', 'CORE HP',
            'Link glowing Tesla towers to fry incoming cyber-drones with arc bolts!', 'Click/Tap Drones & Place Tesla Coils', { style: 'tesla', gold: 65 }),
        g('m_bridge_bomb', 'Bridge Demolition Guard', '💣', 'tactical_defense', 'wave_defense', 7, '#eab308', '#141206', '#29240d', 'TANKS', 'HQ HP',
            'Detonate bridge charges & artillery shells right under armored convoys!', 'Click/Tap Convoy Tanks to Strike!', { style: 'bridge', gold: 60 }),

        // =====================================================================
        // 12. STEALTH HEIST & MONSTER ESCAPE (engine: 'stealth_heist', variants 0-7)
        // =====================================================================
        g('m_guard_cones', 'Museum Shadow Heist', '🕵️', 'stealth_escape', 'stealth_heist', 0, '#c084fc', '#0b081c', '#181138', 'LOOT', 'FLOOR',
            'Slip past sweeping guard flashlights, steal the Crown & reach the exit!', 'WASD / Arrows / Drag Sneak!', { style: 'cones', guards: 4 }),
        g('m_laser_vault', 'Laser Grid Vault', '🚨', 'stealth_escape', 'stealth_heist', 1, '#ef4444', '#17060a', '#2e0d14', 'DIAMONDS', 'STAGE',
            'Time your dashes between blinking crimson security beams to rob the vault!', 'WASD / Drag Dash Through Gaps', { style: 'lasers', guards: 3 }),
        g('m_haunt_freeze', 'Ghost Freeze Mansion', '👻', 'stealth_escape', 'stealth_heist', 2, '#93c5fd', '#070b1c', '#101838', 'KEYS', 'ROOM',
            'Ghosts ONLY chase when your lantern is OFF — shine light to freeze them!', 'WASD/Drag Move • Space/Click Flash', { style: 'ghosts', guards: 4 }),
        g('m_shark_reef', 'Shark Reef Snorkel', '🦈', 'stealth_escape', 'stealth_heist', 3, '#0ea5e9', '#031729', '#072e52', 'PEARLS', 'O2',
            'Grab sunken pearls & hide inside kelp patches while tiger sharks patrol!', 'WASD / Drag Swim • Hide in Kelp', { style: 'sharks', guards: 4 }),
        g('m_temple_sand', 'Quicksand Temple Run', '🏺', 'stealth_escape', 'stealth_heist', 4, '#f59e0b', '#1c1205', '#36230a', 'IDOLS', 'STAGE',
            'Snatch golden idols across slowing quicksand pits while mummies prowl!', 'WASD / Drag Avoid Quicksand', { style: 'quicksand', guards: 3 }),
        g('m_blackhole_run', 'Black Hole Escape', '🕳️', 'stealth_escape', 'stealth_heist', 5, '#a855f7', '#080317', '#140830', 'CELLS', 'PULL',
            'Collect warp cells & reach the wormhole while a black hole pulls you in!', 'WASD / Drag Fight Gravity Pull', { style: 'gravity', guards: 3 }),
        g('m_boulder_flee', 'Rolling Boulder Cave', '🪨', 'stealth_escape', 'stealth_heist', 6, '#fb923c', '#1a0f08', '#331e10', 'GEMS', 'WAVE',
            'Outrun giant rolling temple boulders & weave through dart traps!', 'WASD / Drag Sprint to Exit', { style: 'boulders', guards: 4 }),
        g('m_spy_hack', 'Spy Drone Sabotage', '📡', 'stealth_escape', 'stealth_heist', 7, '#4ade80', '#05170e', '#0a2e1c', 'NODES', 'ALERT',
            'Hold near glowing server terminals to hack them while dodging radar drones!', 'WASD / Drag Sneak & Hack Nodes', { style: 'hack', guards: 4 }),

        // =====================================================================
        // 13. FAST KITCHEN & EXPRESS SERVICE (engine: 'kitchen_rush', variants 0-7)
        // =====================================================================
        g('m_taco_blitz', 'Taco Truck Blitz', '🌮', 'kitchen_tycoon', 'kitchen_rush', 0, '#f59e0b', '#1c1005', '#361f0a', 'ORDERS', 'STREAK',
            'Assemble custom street tacos (Shell, Beef, Cheese, Salsa, Guac) fast!', 'Click Ingredients in Order • Keys 1–5', { menu: [['🌮','Shell','#facc15'],['🥩','Beef','#b45309'],['🧀','Cheese','#fde047'],['🍅','Salsa','#ef4444'],['🥑','Guac','#22c55e']] }),
        g('m_latte_rush', 'Espresso Cafe Rush', '☕', 'kitchen_tycoon', 'kitchen_rush', 1, '#d97706', '#1a0f08', '#301c0f', 'CUPS', 'TIPS',
            'Brew Espresso, Milk, Foam, Caramel & Mocha lattes before customers leave!', 'Click Ingredients in Order • Keys 1–5', { menu: [['☕','Shot','#78350f'],['🥛','Milk','#f8fafc'],['☁️','Foam','#e2e8f0'],['🍯','Caramel','#f59e0b'],['🍫','Mocha','#451a03']] }),
        g('m_icecream_bar', 'Gelato Scoop Tower', '🍦', 'kitchen_tycoon', 'kitchen_rush', 2, '#f472b6', '#1f081a', '#3b1032', 'CONES', 'STREAK',
            'Stack exact triple-scoop ice cream orders with cherry & sprinkle toppings!', 'Click Scoops in Order • Keys 1–5', { menu: [['🍦','Cone','#d97706'],['🍓','Berry','#f43f5e'],['🍫','Choco','#78350f'],['🌿','Mint','#34d399'],['🍒','Cherry','#ef4444']] }),
        g('m_cake_bakery', 'Royal Cake Decorator', '🎂', 'kitchen_tycoon', 'kitchen_rush', 3, '#c084fc', '#160824', '#2b1045', 'CAKES', 'TIPS',
            'Layer sponge, frosting, berries, gold leaf & candles for VIP party cakes!', 'Click Layers in Order • Keys 1–5', { menu: [['🍰','Sponge','#fde68a'],['🧁','Icing','#f9a8d4'],['🫐','Blueberry','#60a5fa'],['✨','Gold','#facc15'],['🕯️','Candle','#ef4444']] }),
        g('m_potion_lab', 'Wizard Potion Cauldron', '🧪', 'kitchen_tycoon', 'kitchen_rush', 4, '#22c55e', '#071a10', '#0f3320', 'BREW', 'COMBO',
            'Mix Dragon Scale, Star Dust, Moon Dew, Slime & Ember in exact recipes!', 'Click Reagents in Order • Keys 1–5', { menu: [['🐉','Scale','#ef4444'],['⭐','Dust','#fde047'],['💧','Dew','#38bdf8'],['🟢','Slime','#4ade80'],['🔥','Ember','#f97316']] }),
        g('m_donut_belt', 'Donut Glaze Express', '🍩', 'kitchen_tycoon', 'kitchen_rush', 5, '#ec4899', '#1c0714', '#380e28', 'BOXES', 'STREAK',
            'Dip warm rings in Strawberry, Choco, Matcha, Vanilla & Rainbow Sprinkles!', 'Click Toppings in Order • Keys 1–5', { menu: [['🍩','Ring','#d97706'],['🍓','Pink','#f472b6'],['🍫','Choco','#713f12'],['🍵','Matcha','#4ade80'],['🌈','Sprink','#38bdf8']] }),
        g('m_smoothie_bar', 'Turbo Smoothie Blender', '🥤', 'kitchen_tycoon', 'kitchen_rush', 6, '#38bdf8', '#051a26', '#0a334a', 'DRINKS', 'TIPS',
            'Blend Mango, Berry, Kiwi, Banana & Ice super-smoothies at beach speed!', 'Click Fruits in Order • Keys 1–5', { menu: [['🥭','Mango','#fb923c'],['🍓','Berry','#f43f5e'],['🥝','Kiwi','#4ade80'],['🍌','Banana','#facc15'],['🧊','Ice','#7dd3fc']] }),
        g('m_ramen_shop', 'Midnight Ramen Master', '🍜', 'kitchen_tycoon', 'kitchen_rush', 7, '#ef4444', '#1c0806', '#36100c', 'BOWLS', 'STREAK',
            'Build steaming bowls of Broth, Noodles, Egg, Pork & Nori for hungry ninjas!', 'Click Toppings in Order • Keys 1–5', { menu: [['🍲','Broth','#ea580c'],['🍜','Noodle','#fde047'],['🥚','Egg','#f8fafc'],['🥩','Chashu','#b91c1c'],['🌿','Nori','#15803d']] }),

        // =====================================================================
        // 14. LUNAR LANDER, CHOPPER & FLIGHT (engine: 'lander_flight', variants 0-7)
        // =====================================================================
        g('m_mars_lander', 'Mars Crater Lander', '🚀', 'flight_lander', 'lander_flight', 0, '#f97316', '#1a0905', '#33120a', 'FUEL', 'LANDINGS',
            'Feather your retro-thrusters to land softly on glowing Martian pads!', 'W/Up/Hold Thrust • A/D Tilt', { style: 'lander', gravity: 110, padMode: true }),
        g('m_cave_chopper', 'Cave Chopper Rescue', '🚁', 'flight_lander', 'lander_flight', 1, '#22c55e', '#071710', '#0e2e20', 'RESCUED', 'FUEL',
            'Pilot a rescue helicopter through winding neon caves picking up explorers!', 'Hold Space/Click Lift • A/D Steer', { style: 'tunnel', gravity: 240 }),
        g('m_balloon_wind', 'Hot-Air Balloon Drift', '🎈', 'flight_lander', 'lander_flight', 2, '#f43f5e', '#0c2340', '#1d497a', 'RINGS', 'ALT',
            'Pulse the burner flame to catch sky wind currents & pop golden sky stars!', 'Hold Space/Click Burner • Drift', { style: 'balloon', gravity: 130 }),
        g('m_wingsuit_dive', 'Wingsuit Canyon Dive', '🦅', 'flight_lander', 'lander_flight', 3, '#38bdf8', '#06192e', '#0e345c', 'GATES', 'MPH',
            'Swoop through mountain canyon hoops at supersonic wingsuit speeds!', 'Up/Down or Drag Dive & Pull Up', { style: 'tunnel', gravity: 190 }),
        g('m_sub_trench', 'Abyssal Sub Pilot', '🚤', 'flight_lander', 'lander_flight', 4, '#22d3ee', '#021221', '#052642', 'DEPTH', 'HULL',
            'Navigate a glowing submarine through dark abyssal trenches & sea mines!', 'Hold Space/Click Rise • Dodge Mines', { style: 'tunnel', gravity: 165 }),
        g('m_ufo_abduct', 'UFO Beam Collector', '🛸', 'flight_lander', 'lander_flight', 5, '#a3e635', '#08141f', '#122a40', 'BEAMED', 'FUEL',
            'Hover over pasture targets to tractor-beam cubes while dodging jets!', 'WASD/Drag Hover • Auto Tractor Beam', { style: 'ufo', gravity: 60 }),
        g('m_space_dock', 'Zero-G Space Dock', '🛰️', 'flight_lander', 'lander_flight', 6, '#e2e8f0', '#020617', '#0f172a', 'DOCKS', 'FUEL',
            'Gently align your shuttle into the spinning space station docking ring!', 'WASD / Touch Thrusters to Dock Softly', { style: 'lander', gravity: 35, padMode: true }),
        g('m_glider_soar', 'Alpine Glider Soar', '🪁', 'flight_lander', 'lander_flight', 7, '#facc15', '#0a2540', '#164573', 'THERMALS', 'DIST',
            'Ride warm golden updraft columns across endless misty mountain ridges!', 'Hold Space/Click Pitch Up', { style: 'balloon', gravity: 155 }),

        // =====================================================================
        // 15. DEEP DIGGING, CAVES & TREASURE (engine: 'deep_diggers', variants 0-7)
        // =====================================================================
        g('m_mole_gold', 'Deep Mole Gold Rush', '🐹', 'deep_diggers', 'dig_treasure', 0, '#fbbf24', '#1c1208', '#33220f', 'DEPTH', 'GOLD',
            'Burrow underground collecting gold veins while dodging falling boulders!', 'WASD / Arrows / Swipe Dig!', { style: 'dig', hazards: 'rocks' }),
        g('m_boulder_dash', 'Emerald Boulder Dash', '💎', 'deep_diggers', 'dig_treasure', 1, '#22c55e', '#081a0e', '#11331d', 'GEMS', 'LEVEL',
            'Tunnel beneath heavy rocks to collect sparkling emeralds without getting squished!', 'WASD / Arrows / Swipe Dig!', { style: 'dig', hazards: 'heavy' }),
        g('m_pearl_diver', 'Deep Pearl Breath', '🐚', 'deep_diggers', 'dig_treasure', 2, '#38bdf8', '#041a2b', '#093454', 'PEARLS', 'OXYGEN',
            'Dive deep for giant pearls & return to air bubbles before oxygen runs out!', 'WASD / Drag Swim & Surface for Air', { style: 'diver', hazards: 'o2' }),
        g('m_crystal_bomb', 'Crystal Cave Bomber', '🧨', 'deep_diggers', 'dig_treasure', 3, '#c084fc', '#140826', '#261047', 'CRYSTALS', 'BOMBS',
            'Dig tunnels & drop dynamite (Space) to crack open crystal vaults!', 'WASD Dig • Space/Click Drop Bomb', { style: 'bombdig', hazards: 'rocks' }),
        g('m_fossil_brush', 'Dino Fossil Excavator', '🦕', 'deep_diggers', 'dig_treasure', 4, '#f59e0b', '#1f150a', '#3b2814', 'FOSSILS', 'TOOLS',
            'Carefully dig away sandstone layers to uncover glowing T-Rex bones!', 'Click/Drag Brush Away Sand Tiles', { style: 'brush', hazards: 'fragile' }),
        g('m_radar_hunt', 'Treasure Sonar Dig', '📡', 'deep_diggers', 'dig_treasure', 5, '#4ade80', '#05170e', '#0b2e1d', 'CHESTS', 'SHOVELS',
            'Use hot/cold sonar pings to pinpoint buried pirate chests in fewest digs!', 'Click/Tap Tiles — Follow Sonar Color!', { style: 'sonar', hazards: 'none' }),
        g('m_magnet_scrap', 'Scrapyard Magnet Claw', '🧲', 'deep_diggers', 'dig_treasure', 6, '#fb923c', '#1a0f08', '#331e10', 'SCRAP', 'TIME',
            'Drop your swinging electromagnet to haul up golden gears & battery cores!', 'Space/Click Launch Swinging Magnet', { style: 'clawdig', hazards: 'rocks' }),
        g('m_minecart_rail', 'Minecart Track Switch', '⛏️', 'deep_diggers', 'dig_treasure', 7, '#ef4444', '#170a08', '#2e1510', 'GEMS', 'SPEED',
            'Switch rails between 3 glowing cavern tracks dodging dead ends & grabbing gems!', 'Up/Down or Tap Track to Switch!', { style: 'rails', hazards: 'barriers' }),

        // =====================================================================
        // 16. GEOMETRIC WAVE & TUNNEL SURFERS (engine: 'wave_surfer', variants 0-7)
        // =====================================================================
        g('m_geo_wave', 'Hyper Geometry Wave', '📐', 'wave_tunnel', 'wave_surfer', 0, '#e879f9', '#120521', '#250c42', 'DIST', 'SPEED',
            'Hold to angle sharply UP, release to angle DOWN through neon spike corridors!', 'Hold Space/Mouse/Touch = UP!', { style: 'wave', speed: 250 }),
        g('m_warp_tube', '3D Warp Tube Rush', '🌀', 'wave_tunnel', 'wave_surfer', 1, '#22d3ee', '#020c1b', '#071f3d', 'SECTOR', 'SPEED',
            'Spin around a blazing 3D hyperspace tunnel dodging glowing barrier arcs!', 'A/D or Drag Spin Around Tunnel', { style: 'tube', speed: 260 }),
        g('m_eq_jumper', 'Equalizer Bar Hop', '🎚️', 'wave_tunnel', 'wave_surfer', 2, '#4ade80', '#04170c', '#092e18', 'BEATS', 'COMBO',
            'Bounce across pulsing music equalizer bars that rise and fall to the beat!', 'Hold/Tap Jump Between Sound Bars', { style: 'wave', bouncy: true, speed: 225 }),
        g('m_pulse_rider', 'Synth Pulse Rider', '🎵', 'wave_tunnel', 'wave_surfer', 3, '#f43f5e', '#1a0510', '#330b20', 'STREAK', 'MULT',
            'Ride the glowing synthwave sine curve collecting diamond beat rings!', 'Hold Space/Touch Ride High Wave', { style: 'wave', rings: true, speed: 235 }),
        g('m_meteor_brolly', 'Meteor Umbrella Dash', '☂️', 'wave_tunnel', 'wave_surfer', 4, '#fb923c', '#1a0c05', '#33180b', 'BLOCKED', 'HP',
            'Tilt your energy umbrella to bounce falling fiery meteors into bonus stars!', 'Move/Drag Tilt Shield Umbrella', { style: 'umbrella', speed: 220 }),
        g('m_orbit_switch', 'Twin-Ring Orbit Hop', '🪐', 'wave_tunnel', 'wave_surfer', 5, '#38bdf8', '#040d21', '#0a1c42', 'LAPS', 'ORBS',
            'Tap to flip inside/outside a glowing planet ring dodging orbiting mines!', 'Click/Tap/Space Flip Orbit Side!', { style: 'orbit', speed: 240 }),
        g('m_pipe_flier', 'Cyber Pipe Flier', '⚡', 'wave_tunnel', 'wave_surfer', 6, '#facc15', '#171204', '#2e2409', 'GATES', 'STREAK',
            'Thread a glowing spark through narrow moving cyber-pipes & speed portals!', 'Hold Space/Mouse Float Smoothly', { style: 'wave', gates: true, speed: 245 }),
        g('m_laser_limbo', 'Laser Limbo Slide', '🔦', 'wave_tunnel', 'wave_surfer', 7, '#a855f7', '#0e0521', '#1e0b42', 'CLEARS', 'SPEED',
            'Jump over low lasers and crouch-slide under high beams at breakneck speed!', 'Up/W Jump • Down/S Slide (or Tap Top/Bot)', { style: 'limbo', speed: 255 }),

        // =====================================================================
        // 17. CARDS, DICE & STRATEGY BOARDS (engine: 'card_board', variants 0-7)
        // =====================================================================
        g('m_blackjack_21', 'Blackjack 21 Blitz', '🃏', 'cards_board', 'card_board', 0, '#22c55e', '#052112', '#0b3d22', 'CHIPS', 'STREAK',
            'Hit or Stand to beat the Neon Dealer as close to 21 without busting!', 'Click HIT / STAND / DOUBLE', { mode: 'blackjack' }),
        g('m_yahtzee_rush', 'Hyper 5-Dice Combo', '🎲', 'cards_board', 'card_board', 1, '#f59e0b', '#1c1005', '#361f0a', 'ROLLS', 'ROUND',
            'Lock lucky dice & roll for 3-of-a-kind, Full House, Straight & 5-of-a-Kind!', 'Click Dice to Hold • Click ROLL / SCORE', { mode: 'yahtzee' }),
        g('m_mines_neon', 'Neon Minesweeper', '💣', 'cards_board', 'card_board', 2, '#38bdf8', '#071426', '#0f294a', 'SAFE', 'MINES',
            'Use numbered clues to clear every safe tile without detonating a mine!', 'Click Reveal • Right-Click/Flag Toggle', { mode: 'mines' }),
        g('m_reversi_ai', 'Reversi Flip Duel', '⚫', 'cards_board', 'card_board', 3, '#34d399', '#061c14', '#0d3627', 'YOU-AI', 'MOVES',
            'Outflank the AI to flip lines of glowing emerald discs across the 6×6 board!', 'Click Glowing Legal Square to Flip', { mode: 'reversi' }),
        g('m_ttt_4x4', '4×4 Mega Tic-Tac-Toe', '❌', 'cards_board', 'card_board', 4, '#ec4899', '#1a0617', '#330d2d', 'WINS', 'ROUND',
            'Connect 4 glowing X cubes in any row, column, or diagonal vs smart AI!', 'Click Empty Cell to Place X', { mode: 'ttt4' }),
        g('m_pyramid_13', 'Pair-13 Solitaire', '🔺', 'cards_board', 'card_board', 5, '#facc15', '#171104', '#2e2209', 'CLEARED', 'DECK',
            'Click pairs of cards that add up to 13 (or solo Kings=13) to clear the grid!', 'Click Two Cards Summing to 13', { mode: 'pair13' }),
        g('m_card_war', 'Turbo Card War', '⚔️', 'cards_board', 'card_board', 6, '#ef4444', '#1a0608', '#330d11', 'CARDS', 'WARS',
            'Pick 1 of 3 face-up tactics cards to crush the CPU card & win mega wars!', 'Click 1 of Your 3 Cards to Battle!', { mode: 'war' }),
        g('m_farkle_dice', 'Push-Luck Dice Vault', '🎰', 'cards_board', 'card_board', 7, '#a855f7', '#100721', '#210f42', 'POT', 'BANK',
            'Roll 1s, 5s & triples to stack your pot — BANK before you bust!', 'Click ROLL DICE or BANK POT', { mode: 'farkle' }),

        // =====================================================================
        // 18. CARNIVAL, POP & TARGET FRENZY (engine: 'target_frenzy', variants 0-7)
        // =====================================================================
        g('m_duck_gallery', 'Duck Carnival Gallery', '🦆', 'target_frenzy', 'target_frenzy', 0, '#facc15', '#0b1c36', '#163563', 'COMBO', 'TIME',
            'Blast gliding carnival ducks & golden bonus geese without hitting decoys!', 'Click / Tap Moving Targets Fast!', { style: 'ducks', timeSec: 45 }),
        g('m_bubble_chain', 'Chain Bubble Pop', '🫧', 'target_frenzy', 'target_frenzy', 1, '#38bdf8', '#041a2b', '#0a3352', 'CHAIN', 'STAGE',
            'Trigger ONE expanding shockwave ring to chain-pop dozens of floating bubbles!', 'Click / Tap Anywhere to Start Chain', { style: 'chain', timeSec: 45 }),
        g('m_balloon_circus', 'Balloon Dart Circus', '🎈', 'target_frenzy', 'target_frenzy', 2, '#f43f5e', '#1f0612', '#3b0d24', 'STREAK', 'DARTS',
            'Pop spinning circus balloon wheels & bonus rainbow balloons — skip bombs!', 'Click / Tap Balloons (Avoid Bombs!)', { style: 'balloons', timeSec: 45 }),
        g('m_cyber_mole', 'Cyber Mole Whack', '🤖', 'target_frenzy', 'target_frenzy', 3, '#4ade80', '#06170e', '#0e2e1d', 'WHACKS', 'TIME',
            'Smash pop-up glitch bots across 9 neon hatches — skip friendly gold bots!', 'Click / Tap Pop-Up Bots (Keys 1–9)', { style: 'moles', timeSec: 40 }),
        g('m_swamp_zap', 'Swamp Bug Zapper', '🦟', 'target_frenzy', 'target_frenzy', 4, '#a3e635', '#0a1a08', '#153312', 'ZAPS', 'TIME',
            'Zap buzzing neon swamp bugs in mid-air before they steal your picnic!', 'Click / Tap Buzzing Bugs!', { style: 'bugs', timeSec: 40 }),
        g('m_comet_tap', 'Comet Shield Tap', '☄️', 'target_frenzy', 'target_frenzy', 5, '#fb923c', '#09071f', '#17123d', 'SAVED', 'SHIELD',
            'Tap fiery falling comets before they smash the glowing crystal dome!', 'Click / Tap Comets Before Impact!', { style: 'comets', timeSec: 50 }),
        g('m_candy_pinata', 'Candy Pinata Bash', '🪅', 'target_frenzy', 'target_frenzy', 6, '#ec4899', '#1c071b', '#380f36', 'CANDY', 'TIME',
            'Bash the swinging pinata & tap exploding rainbow candies before they drop!', 'Click / Tap Pinata & Flying Candy!', { style: 'pinata', timeSec: 40 }),
        g('m_frog_tongue', 'Frog Tongue Fly Catch', '🐸', 'target_frenzy', 'target_frenzy', 7, '#22c55e', '#051f11', '#0c3d22', 'FLIES', 'STREAK',
            'Shoot your snappy pink frog tongue at buzzing golden flies & dragonflies!', 'Click / Tap Direction to Snap Tongue!', { style: 'frog', timeSec: 45 }),

        // =====================================================================
        // 19. GRAPPLE, ORBIT & ZERO-G HOOKS (engine: 'orbit_hook', variants 0-7)
        // =====================================================================
        g('m_planet_hop', 'Planet Slingshot Hop', '🪐', 'orbit_grapple', 'orbit_hook', 0, '#2dd4bf', '#030c1c', '#081b38', 'PLANETS', 'STREAK',
            'Orbit each spinning planet and tap to slingshot onto the next world!', 'Click / Tap / Space Launch!', { style: 'planets' }),
        g('m_bh_swing', 'Black Hole Grapple', '🪝', 'orbit_grapple', 'orbit_hook', 1, '#a855f7', '#0a041c', '#180a3b', 'SWINGS', 'DIST',
            'Hold to grapple neon ceiling anchors & whip forward at blazing speed!', 'Hold Space/Mouse to Hook & Swing!', { style: 'swing' }),
        g('m_clock_climb', 'Clockwork Pendulum', '⏰', 'orbit_grapple', 'orbit_hook', 2, '#facc15', '#171005', '#2e210b', 'GEARS', 'HEIGHT',
            'Jump from spinning golden clock gear to gear climbing the giant tower!', 'Click / Tap / Space Leap to Next Gear', { style: 'planets' }),
        g('m_magnet_flip', 'Polarity Magnet Run', '🧲', 'orbit_grapple', 'orbit_hook', 3, '#38bdf8', '#051226', '#0c244a', 'FLIPS', 'ORBS',
            'Swap North/South polarity to attract to blue rails and repel red spikes!', 'Click / Space Flip Polarity (N/S)', { style: 'polarity' }),
        g('m_zerog_soccer', 'Zero-G Thruster Ball', '⚽', 'orbit_grapple', 'orbit_hook', 4, '#4ade80', '#051710', '#0c2e20', 'GOALS', 'TIME',
            'Jet around a zero-gravity space pitch bumping the neon ball into goals!', 'WASD / Drag Jet Boost into Ball!', { style: 'zerog' }),
        g('m_yoyo_climb', 'Yo-Yo Bounce Ascend', '🪀', 'orbit_grapple', 'orbit_hook', 5, '#f43f5e', '#1a0610', '#330d20', 'ALT', 'COMBO',
            'Reel your glowing yo-yo string onto floating pegs to whip higher!', 'Hold Click/Space Reel Up to Peg', { style: 'swing' }),
        g('m_tether_smash', 'Tether Wrecking Ball', '⛓️', 'orbit_grapple', 'orbit_hook', 6, '#fb923c', '#1a0c04', '#331808', 'SMASH', 'WAVE',
            'Whip a heavy chained wrecking ball in circles to smash crystal bots!', 'Mouse / Drag Whip Wrecking Ball!', { style: 'tether' }),
        g('m_meteor_grapple', 'Meteor Grapple Throw', '☄️', 'orbit_grapple', 'orbit_hook', 7, '#60a5fa', '#050c21', '#0c1a42', 'HITS', 'COMBO',
            'Lasso drifting asteroids with your tether and fling them into alien saucers!', 'Hold Near Rock to Grab • Release Fling', { style: 'tether' }),

        // =====================================================================
        // 20. BALANCE, CRANES & PHYSICS TOWERS (engine: 'balance_tower', variants 0-7)
        // =====================================================================
        g('m_seesaw_match', 'Seesaw Weight Balance', '⚖️', 'physics_towers', 'balance_tower', 0, '#facc15', '#141106', '#29220c', 'LEVEL', 'TILT',
            'Drop numbered weights on the right side to balance the seesaw level!', 'Click Spot on Plank to Drop Weight', { style: 'seesaw' }),
        g('m_crate_crane', 'Mega Crate Crane', '🏗️', 'physics_towers', 'balance_tower', 1, '#f97316', '#0c1829', '#183052', 'CRATES', 'SWAY',
            'Drop swaying cargo crates onto a wobbly tower without toppling it!', 'Click / Tap / Space Release Crate', { style: 'crane' }),
        g('m_bridge_load', 'Bridge Beam Tester', '🌉', 'physics_towers', 'balance_tower', 2, '#38bdf8', '#061524', '#0e2b47', 'TRUCKS', 'STRESS',
            'Click support pillars to reinforce bridge spans right under heavy trucks!', 'Click Weak Span to Reinforce!', { style: 'bridge' }),
        g('m_domino_chain', 'Domino Line Master', '🁣', 'physics_towers', 'balance_tower', 3, '#ec4899', '#1a0616', '#330e2c', 'FALLEN', 'STAGE',
            'Place angled domino bridges & tip the starter tile to topple every star!', 'Click to Place Domino • Space Push!', { style: 'domino' }),
        g('m_cup_pyramid', 'Speed Cup Pyramid', '🥤', 'physics_towers', 'balance_tower', 4, '#22c55e', '#061a10', '#0d3320', 'STACKS', 'TIME',
            'Tap glowing pyramid slots in lightning sequence to stack & unstack cups!', 'Click Highlighted Cup Slot Fast!', { style: 'cups' }),
        g('m_sand_guard', 'Sandcastle Tide Guard', '🏖️', 'physics_towers', 'balance_tower', 5, '#fde047', '#082538', '#114466', 'WAVES', 'CASTLE',
            'Click to pile wet sand walls before surging ocean tides wash away your fort!', 'Click/Tap Front Wall to Rebuild!', { style: 'sand' }),
        g('m_unicycle_wire', 'Unicycle Circus Ride', '🚲', 'physics_towers', 'balance_tower', 6, '#a855f7', '#130721', '#260f42', 'METERS', 'ANGLE',
            'Pedal a circus unicycle across ramps while keeping your tilt centered!', 'A/D or Tap Left/Right to Balance', { style: 'unicycle' }),
        g('m_rocket_balance', 'Rocket Nose Balance', '🚀', 'physics_towers', 'balance_tower', 7, '#ef4444', '#090c1f', '#141a3d', 'ALT', 'TILT',
            'Keep a tall balancing rocket booster upright on your pad as wind gusts hit!', 'Move Mouse/Drag Base Under Rocket!', { style: 'unicycle' }),

        // =====================================================================
        // 21. OCEAN WAVES, BOATS & REEFS (engine: 'ocean_action', variants 0-7)
        // =====================================================================
        g('m_barrel_surf', 'Barrel Wave Surfer', '🏄', 'ocean_voyage', 'ocean_action', 0, '#0ea5e9', '#041d2e', '#093959', 'TRICKS', 'SPEED',
            'Carve up and down curling turquoise waves doing 360° air flips off crests!', 'Up/Down or Drag Carve • Space Flip', { style: 'surf' }),
        g('m_kayak_rapids', 'Whitewater Kayak', '🛶', 'ocean_voyage', 'ocean_action', 1, '#22d3ee', '#042029', '#093d4f', 'GATES', 'RAPIDS',
            'Paddle through foaming river rapids weaving between boulders & slalom flags!', 'A/D or Drag Steer • Space Paddle', { style: 'kayak' }),
        g('m_whale_splash', 'Orca Whale Splash', '🐋', 'ocean_voyage', 'ocean_action', 2, '#38bdf8', '#051930', '#0c315c', 'FLIPS', 'STREAK',
            'Dive deep for speed, burst out of the ocean & leap through glowing sky rings!', 'Hold Down/Click Dive • Release Leap!', { style: 'whale' }),
        g('m_harbor_guide', 'Lighthouse Boat Guide', '⚓', 'ocean_voyage', 'ocean_action', 3, '#facc15', '#061526', '#0d2a4a', 'DOCKED', 'SHIPS',
            'Click ships to steer them safely into matching color harbor docks without crashes!', 'Click Boat to Turn Toward Dock', { style: 'harbor' }),
        g('m_octopus_dodge', 'Octopus Ink Escape', '🐙', 'ocean_voyage', 'ocean_action', 4, '#c084fc', '#0d0724', '#1d0f47', 'INK', 'PEARLS',
            'Jet around deep coral caves blinding chasing eels with bursts of purple ink!', 'WASD/Drag Swim • Space/Click Ink Cloud', { style: 'squid' }),
        g('m_reef_clean', 'Coral Reef Cleanup', '🐠', 'ocean_voyage', 'ocean_action', 5, '#4ade80', '#03211e', '#07403a', 'CLEANED', 'REEF',
            'Scoop floating plastic bottles with your eco-sub while saving colorful fish!', 'WASD/Drag Scoop Trash (Skip Fish!)', { style: 'cleanup' }),
        g('m_pirate_broad', 'Pirate Broadside Duel', '🏴‍☠️', 'ocean_voyage', 'ocean_action', 6, '#fb923c', '#071a2b', '#0f3354', 'SUNKEN', 'HULL',
            'Sail circles around rival galleons firing booming left/right broadside salvos!', 'WASD/Drag Sail • Space/Click Broadside', { style: 'broadside' }),
        g('m_jelly_glide', 'Jellyfish Current Glide', '🪼', 'ocean_voyage', 'ocean_action', 7, '#f472b6', '#0c0826', '#1b114d', 'DEPTH', 'GLOW',
            'Pulse gently through bioluminescent ocean currents collecting plankton light!', 'Tap/Space Pulse Up • Drift Currents', { style: 'whale' }),

        // =====================================================================
        // 22. WINTER SLOPES, ICE & SKY TRICKS (engine: 'winter_sky', variants 0-7)
        // =====================================================================
        g('m_slalom_ski', 'Alpine Slalom Pro', '⛷️', 'winter_alpine', 'winter_sky', 0, '#93c5fd', '#0c1c33', '#1a3861', 'GATES', 'MPH',
            'Carve crisp turns through red & blue Olympic slalom gates dodging pine trees!', 'A/D or Drag Carve Slalom!', { style: 'slalom' }),
        g('m_halfpipe_flip', 'Halfpipe Snowboard', '🏂', 'winter_alpine', 'winter_sky', 1, '#38bdf8', '#0a1930', '#16335e', 'TRICK', 'AIR',
            'Launch off snowy halfpipe walls and spin grabs before landing clean!', 'Hold Space/Click Spin in Air!', { style: 'ramp' }),
        g('m_snowball_clash', 'Snowball Fort Fight', '⛄', 'winter_alpine', 'winter_sky', 2, '#e2e8f0', '#0c1f36', '#183c66', 'HITS', 'HP',
            'Duck behind snow forts and hurl rapid snowballs at cheeky rival snowmen!', 'Move/Drag Dodge • Click Throw Snowball', { style: 'snowball' }),
        g('m_ice_trace', 'Figure-8 Ice Skater', '⛸️', 'winter_alpine', 'winter_sky', 3, '#f472b6', '#101b33', '#1e325e', 'STARS', 'STYLE',
            'Glide smoothly over glowing star trails on the rink for 10.0 judge scores!', 'Move Mouse / Drag Smooth Rink Curves', { style: 'skate' }),
        g('m_ski_jump', 'Mega Ski Jump Ramp', '🎿', 'winter_alpine', 'winter_sky', 4, '#22d3ee', '#071c30', '#0f365c', 'METERS', 'BEST M',
            'Time your takeoff at the lip of the huge jump ramp & lean into the wind!', 'Click/Space Takeoff • A/D Glide Balance', { style: 'ramp' }),
        g('m_penguin_slide', 'Penguin Belly Slide', '🐧', 'winter_alpine', 'winter_sky', 5, '#60a5fa', '#0a1c2e', '#143659', 'FISH', 'SPEED',
            'Slide down icy glaciers on your belly grabbing silver fish & jumping cracks!', 'Hold Down Dive Steep • Space Jump', { style: 'slalom' }),
        g('m_igloo_stack', 'Igloo Ice Builder', '🧊', 'winter_alpine', 'winter_sky', 6, '#67e8f9', '#081b2e', '#113354', 'IGLOOS', 'BLOCKS',
            'Catch sliding glacial ice blocks to seal your warm igloo before the blizzard!', 'A/D or Drag Catch & Stack Ice Blocks', { style: 'igloo' }),
        g('m_cloud_storm', 'Thundercloud Hopper', '⛈️', 'winter_alpine', 'winter_sky', 7, '#facc15', '#0b1026', '#19224d', 'CLOUDS', 'BOLTS',
            'Hop across fluffy storm clouds before they flash yellow and strike lightning!', 'A/D Move • Space/Tap Hop Cloud!', { style: 'cloud' }),

        // =====================================================================
        // 23. HACKING, SIGNALS & SCI-FI LABS (engine: 'cyber_hack', variants 0-7)
        // =====================================================================
        g('m_firewall_sort', 'Firewall Packet Guard', '🛡️', 'cyber_circuits', 'cyber_hack', 0, '#4ade80', '#04140b', '#0a2b18', 'SAFE', 'WALL HP',
            'Click red VIRUS packets to destroy them — let green DATA packets pass through!', 'Click/Tap Red Viruses (Spare Green!)', { style: 'firewall' }),
        g('m_wave_tuner', 'Sine-Wave Signal Lock', '📻', 'cyber_circuits', 'cyber_hack', 1, '#22d3ee', '#04141f', '#0a2940', 'LOCKED', 'MATCH %',
            'Adjust Frequency & Amplitude sliders until your cyan wave locks onto gold!', 'W/S Amp • A/D Freq (or Drag Canvas)', { style: 'signal' }),
        g('m_reactor_cool', 'Reactor Heat Balance', '☢️', 'cyber_circuits', 'cyber_hack', 2, '#facc15', '#171204', '#2e2408', 'MW', 'TEMP',
            'Tap 4 reactor coolant valves to keep every core right inside the green zone!', 'Click/Tap Valves 1–4 to Cool Cores!', { style: 'reactor' }),
        g('m_prism_split', 'Quantum Prism Split', '🌈', 'cyber_circuits', 'cyber_hack', 3, '#c084fc', '#100721', '#210f42', 'BEAMS', 'STAGE',
            'Aim color filters to match Red, Green & Blue photons into matching receivers!', 'Click Lanes to Cycle RGB Filters!', { style: 'prism' }),
        g('m_quantum_blink', 'Quantum Blink Dash', '✨', 'cyber_circuits', 'cyber_hack', 4, '#38bdf8', '#061224', '#0e2447', 'BLINKS', 'DATA',
            'Click anywhere to teleport-blink through solid firewalls & grab data cubes!', 'Click/Tap Spot to Teleport Blink!', { style: 'blink' }),
        g('m_sat_lock', 'Satellite Dish Align', '🛰️', 'cyber_circuits', 'cyber_hack', 5, '#60a5fa', '#050e21', '#0c1e42', 'SIGNALS', 'SYNC',
            'Rotate your radar dish to track orbiting satellites and download telemetry!', 'A/D or Drag Aim Dish at Satellite', { style: 'dish' }),
        g('m_matrix_code', 'Code Matrix Decrypt', '💻', 'cyber_circuits', 'cyber_hack', 6, '#22c55e', '#031208', '#072611', 'HACKS', 'TIME',
            'Spot and click the matching hex code block shown at the top of the terminal!', 'Click Matching Hex Code Fast!', { style: 'matrix' }),
        g('m_emp_pulse', 'EMP Shield Timing', '⚡', 'cyber_circuits', 'cyber_hack', 7, '#f43f5e', '#1a060e', '#330d1c', 'PULSES', 'CORE HP',
            'Trigger an expanding EMP ring right as incoming shockwaves touch your shield!', 'Space / Click / Tap Perfect EMP!', { style: 'emp' }),

        // =====================================================================
        // 24. LASER FLOOR & HAZARD SURVIVAL (engine: 'rhythm_dodge', variants 0-7)
        // =====================================================================
        g('m_laser_floor', 'Disco Laser Floor', '🪩', 'hazard_dash', 'rhythm_dodge', 0, '#fb7185', '#170614', '#2e0d28', 'WAVES', 'HP',
            'Yellow warning tiles light up — dash onto safe neon squares before lasers fire!', 'WASD / Arrows / Drag Safe Tile!', { style: 'tiles' }),
        g('m_anvil_rain', 'Falling Anvil Dodge', '🔨', 'hazard_dash', 'rhythm_dodge', 1, '#94a3b8', '#0f172a', '#1e293b', 'DODGED', 'COINS',
            'Watch shadows on the floor & dodge giant falling iron anvils while grabbing gold!', 'A/D or Drag Left/Right!', { style: 'falling' }),
        g('m_saw_corridor', 'Sawblade Gauntlet', '⚙️', 'hazard_dash', 'rhythm_dodge', 2, '#ef4444', '#1a0606', '#330c0c', 'SECS', 'GEMS',
            'Weave between zooming circular sawblades slicing vertically & horizontally!', 'WASD / Drag Weave Between Saws', { style: 'saws' }),
        g('m_train_switch', 'Express Train Dodge', '🚆', 'hazard_dash', 'rhythm_dodge', 3, '#f59e0b', '#171006', '#2e200d', 'TRAINS', 'COINS',
            'Hop across 5 subway tracks as warning bells flash before bullet trains roar past!', 'Up/Down or Tap Track Lane!', { style: 'lanes' }),
        g('m_spotlight_step', 'Spotlight Dance Dash', '🌟', 'hazard_dash', 'rhythm_dodge', 4, '#facc15', '#140821', '#291042', 'MOVES', 'STREAK',
            'Sprint into moving golden spotlights before the stage timer counts to zero!', 'WASD / Drag Stay Inside Spotlight!', { style: 'spotlight' }),
        g('m_volt_fence', 'Electric Fence Hop', '⚡', 'hazard_dash', 'rhythm_dodge', 5, '#38bdf8', '#051226', '#0c264d', 'JUMPS', 'COMBO',
            'Time high & low jumps over dual-height rolling electric plasma fences!', 'Space/Tap Jump • Double-Tap High!', { style: 'fences' }),
        g('m_crusher_run', 'Spike Crusher Sprint', '🧱', 'hazard_dash', 'rhythm_dodge', 6, '#fb923c', '#1a0c05', '#33180b', 'CRUSHES', 'DIST',
            'Sprint beneath rhythmic slamming temple crushers — stop in safe alcoves!', 'Hold Right/Click Sprint • Release Stop', { style: 'crusher' }),
        g('m_meteor_ring', 'Meteor Ring Survival', '☄️', 'hazard_dash', 'rhythm_dodge', 7, '#a855f7', '#0e0621', '#1d0d42', 'TIME', 'HP',
            'Survive escalating 360° asteroid shockwave rings inside the crystal arena!', 'WASD / Drag Weave Through Gaps!', { style: 'saws' }),

        // =====================================================================
        // 25. PARTY CHAOS & QUIRKY TOYS (engine: 'party_chaos', variants 0-7)
        // =====================================================================
        g('m_tramp_flip', 'Trampoline Mega Flip', '🤸', 'party_chaos', 'party_chaos', 0, '#f472b6', '#0c1c36', '#183769', 'FLIPS', 'HEIGHT',
            'Hold in mid-air to spin triple backflips — release to land feet-first on the mat!', 'Hold Space/Click Flip • Release Land!', { style: 'trampoline' }),
        g('m_pogo_volcano', 'Volcano Pogo Stick', '🌋', 'party_chaos', 'party_chaos', 1, '#f97316', '#1c0904', '#381308', 'BOUNCE', 'STARS',
            'Bounce across rocky lava islands on a turbo pogo stick grabbing floating stars!', 'A/D Tilt Pogo • Hold Boost Bounce', { style: 'pogo' }),
        g('m_cart_drift', 'Supermarket Cart Drift', '🛒', 'party_chaos', 'party_chaos', 2, '#22c55e', '#071a12', '#0f3324', 'ITEMS', 'TIME',
            'Drift a crazy shopping cart down supermarket aisles snagging bonus snacks!', 'WASD / Drag Drift & Grab Groceries', { style: 'cart' }),
        g('m_cat_laser', 'Cat Laser Chase', '🐱', 'party_chaos', 'party_chaos', 3, '#ef4444', '#170a12', '#2e1424', 'POUNCES', 'STREAK',
            'Pounce onto the darting red laser dot before it teleports across the rug!', 'Click/Tap or WASD Pounce Red Dot!', { style: 'cat' }),
        g('m_paper_toss', 'Office Paper Toss Fan', '🗑️', 'party_chaos', 'party_chaos', 4, '#e2e8f0', '#0f172a', '#1e293b', 'STREAK', 'WIND',
            'Flick crumpled paper balls into the office trash bin against a blowing desk fan!', 'Swipe/Drag Up Toward Bin (Watch Fan!)', { style: 'papertoss' }),
        g('m_chicken_egg', 'Chicken Egg Dash', '🐔', 'party_chaos', 'party_chaos', 5, '#facc15', '#171406', '#2e270c', 'EGGS', 'COOP',
            'Catch tumbling golden eggs from 4 clucking hens before they splat!', 'A/D or Move Basket Under Eggs!', { style: 'eggs' }),
        g('m_balloon_keep', 'Balloon Keepy-Uppy', '🎈', 'party_chaos', 'party_chaos', 6, '#38bdf8', '#081a2e', '#10345c', 'BOOPS', 'BALLOONS',
            'Tap balloons from underneath to keep 1, 2, then 3 balloons from touching the floor!', 'Click/Tap Under Balloons to Boop Up!', { style: 'keepyuppy' }),
        g('m_ragdoll_target', 'Human Cannonball Bullseye', '🎪', 'party_chaos', 'party_chaos', 7, '#a855f7', '#130721', '#260f42', 'BULLSEYE', 'SHOTS',
            'Aim the circus cannon & adjust power to launch your cube hero onto the bullseye mat!', 'Drag Aim & Release Cannonball!', { style: 'cannon' })
    ];

    global.MEGA_200_CATEGORIES = CATEGORIES;
    global.MEGA_200_GAMES = GAMES;
})(typeof window !== 'undefined' ? window : globalThis);
