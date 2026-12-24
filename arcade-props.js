/* Cube4Fun Props
 * Realistic little 3D models for the arcade games: cube heroes, balls, cars, ships, trees, coins, rocks...
 * The models are painted before (tools/make-arcade-props.mjs) with light, shadow and shine, and wait in arcade-props-N.png (a new number for each new picture, so no old copy is used).
 * Here they only get their colours and are copied. CubeProps.draw() says false until the picture is ready: then the game draws its simple shape.
 */
(function (global) {
    'use strict';
    if (typeof document === 'undefined' || global.CubeProps) return;
    const N = 160, COLS = 8, SPAN = 1.18, max = Math.max, min = Math.min, TAU = Math.PI * 2;
    // Materials of each model: [colour, or the number of a colour that the game chooses; shine; metal; glow]
    const MODELS = /*TABLE*/{
        hero: [[0,0.5,0,0],[1,0.7,0,0],[2,0.7,0,0],[3,0.7,0,0],[4,0.7,0,0],[1,0.7,0,0],[2,0.7,0,0],[2,0.7,0,0],[4,0.7,0,0],['#ffffff',0.9,0,0.06]],
        cube: [[0,0.5,0,0],[1,0.7,0,0],[2,0.7,0,0],[3,0.7,0,0],[4,0.7,0,0],[1,0.7,0,0],[2,0.7,0,0],[2,0.7,0,0],[4,0.7,0,0],['#f4f6fb',0.4,0,0]],
        basketball: [['#e0701c',0.25,0,0],['#2a1408',0.1,0,0]],
        soccer: [['#f6f7fa',0.5,0,0],['#1b1d24',0.5,0,0],['#9aa1ae',0.2,0,0]],
        volleyball: [['#fff7e0',0.35,0,0],['#2f6fd6',0.35,0,0],['#ffcf33',0.35,0,0],['#8b8f9c',0.1,0,0]],
        tennis: [['#d6ee2e',0.05,0,0],['#f8fbef',0.05,0,0]],
        baseball: [['#f8f4ea',0.3,0,0],['#d3222c',0.2,0,0]],
        golfball: [['#fbfcff',0.7,0,0]],
        bowlingball: [[0,1,0,0],['#05060a',0,0,0]],
        marble: [[0,1,0.15,0],[1,1,0.15,0]],
        steelball: [['#8f99aa',1,0.8,0]],
        coin: [['#ffc83a',0.9,0.75,0],['#e09a14',0.8,0.6,0]],
        gem: [[0,1,0.1,0.42]],
        star: [['#ffc83a',0.9,0.75,0]],
        heart: [['#f0243e',1,0,0.1]],
        car: [[0,0.95,0,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.75],['#2b303b',0.4,0.3,0],['#f4f6fb',0.4,0,0]],
        carside: [[0,0.95,0,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.7],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0]],
        truck: [[0,0.9,0,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],[1,0.4,0,0],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0]],
        racecar: [[0,1,0,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#111318',0.5,0,0],[1,0.8,0,0]],
        fighter: [[0,0.95,0.35,0],['#aeb6c4',0.9,0.8,0],['#7be8ff',1,0.2,0.35],[1,0.8,0.2,0],['#ff9a2e',0,0,1],['#2b303b',0.4,0.3,0]],
        saucer: [['#b9c3d6',1,0.75,0],[0,0.9,0.1,0],['#8ff7ff',1,0.15,0.25],['#fff2a0',0.4,0,1],['#52d06a',0.4,0,0],['#0a0c12',1,0,0]],
        alien: [[0,0.6,0,0],['#f4f6fb',0.4,0,0],['#0b0d14',1,0,0],['#3a0b18',0.2,0,0]],
        rock: [['#8d8a92',0.12,0,0],['#6c6872',0.05,0,0],['#a8a4ab',0.15,0,0]],
        bomb: [['#252933',1,0.25,0],['#aeb6c4',0.9,0.8,0],['#c9a06a',0.1,0,0],['#ff9a2e',0,0,1]],
        rocket: [['#f4f6fb',0.4,0,0],['#e02a32',0.6,0,0],['#69d9ff',1,0.2,0.3],['#aeb6c4',0.9,0.8,0],['#ff9a2e',0,0,1]],
        tank: [[0,0.35,0,0],['#22252c',0.15,0,0],['#2b303b',0.4,0.3,0],[0,0.5,0,0]],
        turret: [[0,0.45,0,0],['#2b303b',0.4,0.3,0],['#aeb6c4',0.9,0.8,0]],
        boat: [['#8a5527',0.25,0,0],['#c98f4e',0.15,0,0],[0,0.1,0,0],['#2b303b',0.4,0.3,0],['#ffc83a',0.9,0.75,0],['#5f3718',0.1,0,0]],
        pine: [['#2c7a3c',0.08,0,0],['#6d4526',0.05,0,0],['#f7fbff',0.3,0,0.05],['#1f5f2e',0.05,0,0]],
        snowpine: [['#2c7a3c',0.08,0,0],['#6d4526',0.05,0,0],['#f7fbff',0.3,0,0.05],['#1f5f2e',0.05,0,0]],
        tree: [['#3f9a3a',0.08,0,0],['#7a4e2a',0.05,0,0],['#57b848',0.08,0,0],['#2c7a30',0.05,0,0]],
        pin: [['#fbfaf6',0.9,0,0],['#e02a32',0.6,0,0]],
        knife: [['#dfe6f0',1,0.85,0],['#3a2417',0.3,0,0],['#ffc83a',0.9,0.75,0],['#aab4c4',1,0.8,0]],
        crate: [['#b87a3c',0.12,0,0],['#8a5424',0.1,0,0],['#aeb6c4',0.9,0.8,0]],
        barrel: [[0,0.5,0,0],['#aeb6c4',0.9,0.8,0],['#2b303b',0.4,0.3,0]],
        bucket: [[0,0.7,0,0],['#aeb6c4',0.9,0.8,0],['#141a26',0.1,0,0],[1,0.7,0,0]],
        brick: [[0,0.85,0,0]],
        paddle: [['#d5dcea',1,0.7,0],[0,0.9,0.1,0],['#2b303b',0.4,0.3,0],['#bff4ff',0.5,0,0.9]],
        tile: [[0,0.85,0,0]],
        chip: [[0,0.9,0,0],[0,0.7,0,0]],
        apple: [[0,0.95,0,0],['#6b4322',0.1,0,0],['#4fae3a',0.4,0,0]],
        zombie: [['#6fae4d',0.2,0,0],['#3c5aa6',0.1,0,0],['#4a3a63',0.1,0,0],['#f4f6fb',0.4,0,0],['#14161c',1,0,0],['#5a1f24',0.1,0,0],['#3f6b2c',0.1,0,0]],
        robot: [[0,0.9,0.25,0],['#aab3c4',1,0.75,0],['#2b303b',0.4,0.3,0],['#6fe9ff',0.6,0,0.9],['#ffb03a',0.4,0,0.8],[1,0.8,0.2,0]],
        cow: [['#f7f5f0',0.25,0,0],['#26221f',0.2,0,0],['#f0a8a8',0.3,0,0],['#e8dcc0',0.4,0,0],['#0a0a0d',1,0,0]],
        pig: [[0,0.6,0,0],[1,0.6,0,0],['#f4f6fb',0.4,0,0],['#101218',1,0,0]],
        bird: [[0,0.5,0,0],['#f6ead0',0.3,0,0],['#ffb423',0.6,0,0],['#f4f6fb',0.4,0,0],['#0e1016',1,0,0],['#5a1118',0.2,0,0]],
        palm: [['#a77b48',0.1,0,0],['#3fa845',0.25,0,0],['#7a5128',0.3,0,0],['#2c7f35',0.2,0,0]],
        jetski: [[0,0.95,0,0],['#f4f6fb',0.4,0,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],[1,0.9,0,0]],
        ringboat: [[0,0.95,0,0],['#f4f6fb',0.4,0,0],['#2b303b',0.4,0.3,0],['#aeb6c4',0.9,0.8,0]],
        chest: [['#8d5427',0.2,0,0],['#ffc83a',0.9,0.75,0],['#5d3515',0.1,0,0]],
        galleon: [['#8a5527',0.2,0,0],['#5f3718',0.1,0,0],[0,0.1,0,0],['#ffc83a',0.9,0.75,0],['#c98f4e',0.15,0,0],[1,0.2,0,0]],
        missile: [['#d9dee8',0.8,0.4,0],['#e02a32',0.6,0,0],['#2b303b',0.4,0.3,0],['#ff9a2e',0,0,1]],
        stone: [['#8f959e',0.8,0,0],[0,0.95,0,0],['#6e747d',0.7,0,0]],
        heli: [[0,0.9,0,0],['#1d2c44',1,0.45,0],['#aeb6c4',0.9,0.8,0],['#2b303b',0.4,0.3,0],['#e02a32',0.6,0,0]],
        dragon: [[0,0.5,0,0],['#ffd98a',0.25,0,0],['#f4f6fb',0.4,0,0],['#101218',1,0,0],[1,0.3,0,0],['#7a1220',0.2,0,0]],
        cannonball: [['#3b404c',0.9,0.4,0]],
        roadblock: [['#b9b6ae',0.08,0,0],['#8f8c86',0.05,0,0],['#f4f6fb',0.5,0,0.12],['#e0202c',0.6,0,0.12],['#ffb21e',0.7,0,0.85],['#2b303b',0.4,0.3,0],['#aeb6c4',0.9,0.8,0]],
        signgate: [['#9aa4b4',0.9,0.7,0],['#5d6675',0.6,0.5,0],['#0f6b42',0.35,0,0.1],['#f4f6fb',0.5,0,0.15],['#ffc21e',0.5,0,0.12],['#15171d',0.3,0,0],['#ff2b3c',0.8,0,0.95],['#b9b6ae',0.08,0,0],['#ffe9a8',0.4,0,0.9]],
        stripegate: [['#aeb6c4',0.9,0.8,0],['#2b303b',0.4,0.3,0],['#f6c81c',0.55,0,0.1],['#0e9a5f',0.55,0,0.1],['#22252c',0.15,0,0],['#8dffb8',0.6,0,0.9]],
        cubeblock: [['#14161c',0.6,0,0],['#d81f2c',0.8,0,0],['#1d5fd6',0.8,0,0],['#17a04a',0.8,0,0],['#ff7a12',0.8,0,0],['#ffd21c',0.8,0,0],['#f4f6fb',0.8,0,0]],
        cubewall: [['#14161c',0.6,0,0],['#d81f2c',0.8,0,0],['#1d5fd6',0.8,0,0],['#17a04a',0.8,0,0],['#ff7a12',0.8,0,0],['#ffd21c',0.8,0,0],['#f4f6fb',0.8,0,0]],
        coinsack: [['#b98545',0.12,0,0],['#8a5c2a',0.08,0,0],['#5a3a18',0.2,0,0],['#ffc83a',0.9,0.75,0],['#e09a14',0.8,0.6,0]],
        trafficcone: [['#ff6a1a',0.45,0,0.08],['#f6f7fa',0.5,0,0.1],['#23262e',0.15,0,0]],
        hydrant: [['#d61f26',0.7,0,0],['#f2c230',0.7,0.2,0],['#8f1218',0.4,0,0]],
        bushes: [['#3f8f36',0.08,0,0],['#5cad46',0.08,0,0],['#2b6a28',0.05,0,0],['#ff7fb0',0.3,0,0.12],['#fff2a8',0.3,0,0.12]],
        parkbench: [['#a9692f',0.3,0,0],['#2b303b',0.6,0.4,0],['#8a5222',0.25,0,0]],
        citycar: [[0,0.95,0.1,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.7],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0],['#f4f6fb',0.4,0,0]],
        citycarback: [[0,0.95,0.1,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.7],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0],['#f4f6fb',0.4,0,0]],
        citycarside: [[0,0.95,0.1,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.7],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0],['#f4f6fb',0.4,0,0]],
        taxi: [[0,0.95,0.1,0],['#22252c',0.15,0,0],['#aeb6c4',0.9,0.8,0],['#1d2c44',1,0.45,0],['#ff2a2a',0.8,0,0.7],['#ffe9a8',0.4,0,0.9],['#2b303b',0.4,0.3,0],['#f4f6fb',0.4,0,0]],
        townhouse: [[0,0.1,0,0],[1,0.2,0,0],['#1d2c44',1,0.45,0],['#f4f6fb',0.4,0,0],['#7a4a26',0.25,0,0],['#8b8f98',0.08,0,0],['#ffd98a',0.5,0,0.6],['#a5503c',0.06,0,0]],
        cornershop: [[0,0.1,0,0],[1,0.4,0,0],['#1d2c44',1,0.45,0],['#f4f6fb',0.4,0,0],['#565c68',0.1,0,0],['#8b8f98',0.08,0,0],['#ffd98a',0.5,0,0.6],['#aeb6c4',0.9,0.8,0]],
        glasstower: [[0,1,0.35,0],['#dfe5ee',0.6,0.2,0],['#8b8f98',0.08,0,0],['#ffe39a',0.5,0,0.75],['#565c68',0.1,0,0],['#ff3a3a',0.6,0,0.9]],
        bricktower: [[0,0.08,0,0],['#e9dfcb',0.15,0,0],['#1d2c44',1,0.45,0],['#ffd98a',0.5,0,0.65],['#565c68',0.1,0,0],['#8a5a34',0.15,0,0],['#8b8f98',0.08,0,0],[0,0.05,0,0]],
        toptree: [['#3f9a3a',0.08,0,0],['#7a4e2a',0.05,0,0],['#57b848',0.08,0,0],['#2c7a30',0.05,0,0]],
        toppine: [['#2c7a3c',0.08,0,0],['#6d4526',0.05,0,0],['#f7fbff',0.3,0,0.05],['#1f5f2e',0.05,0,0]],
        melon: [['#2f8f3a',0.7,0,0],['#14502a',0.7,0,0],['#6b4a26',0.1,0,0]],
        melonhalf: [['#2f8f3a',0.7,0,0],['#14502a',0.6,0,0],['#e8f4d0',0.5,0,0],['#ee2f3c',0.7,0,0.08],['#1b1210',0.9,0,0]],
        pineapple: [['#e7a325',0.35,0,0],['#a8661a',0.15,0,0],['#3f9a45',0.35,0,0]],
        pinehalf: [['#c08020',0.2,0,0],['#ffd23c',0.7,0,0.1],['#ffe98c',0.6,0,0.1],['#eab428',0.6,0,0.05]],
        kiwi: [['#8a6334',0.08,0,0],['#6b4a24',0.05,0,0]],
        kiwihalf: [['#8a6334',0.08,0,0],['#76c52c',0.8,0,0.1],['#f2f6d2',0.6,0,0.1],['#17150c',0.8,0,0],['#a4dd55',0.8,0,0.1]],
        grapes: [['#7a35b8',0.95,0,0],['#6b4a26',0.1,0,0],['#4fae3a',0.4,0,0]],
        banana: [['#ffd93a',0.5,0,0],['#6e5320',0.1,0,0],['#d9a91e',0.3,0,0]],
        lemon: [['#ffe12e',0.6,0,0],['#4fae3a',0.4,0,0]],
        reeffish: [[0,0.85,0,0],[1,0.6,0,0],['#f4f6fb',0.4,0,0],['#0b0d14',1,0,0]],
        octopus: [[0,0.8,0,0],['#f4f6fb',0.4,0,0],['#0b0d14',1,0,0],['#ffd0d8',0.5,0,0]],
        pufferfish: [[0,0.7,0,0],['#fff4d8',0.5,0,0],['#f4f6fb',0.4,0,0],['#0b0d14',1,0,0],[1,0.5,0,0]],
        alarmclock: [[0,0.9,0,0],['#aeb6c4',0.9,0.8,0],['#f4f6fb',0.4,0,0],['#15171d',0.4,0,0],['#e02a32',0.6,0,0.2],['#ffc83a',0.9,0.75,0]],
        pepperoni: [['#c22a1c',0.7,0,0],['#8c1810',0.5,0,0],['#ee7a58',0.7,0,0]],
        mushroomslice: [['#efe3cd',0.3,0,0],['#a9835c',0.2,0,0],['#6f4e33',0.1,0,0]],
        pineapplechunk: [['#ffd640',0.9,0,0.1],['#e9ab1f',0.6,0,0]],
        pepperring: [['#2fa53a',0.95,0,0],['#a6dd86',0.6,0,0]],
        bunbottom: [['#d98a35',0.5,0,0],['#f7dfae',0.1,0,0],['#b8651f',0.4,0,0]],
        buntop: [['#d8842c',0.85,0,0],['#fbeecb',0.5,0,0],['#f3d9a4',0.1,0,0],['#bd691e',0.8,0,0]],
        beefpatty: [['#6d3b1e',0.45,0,0],['#3a1c0d',0.3,0,0],['#8d5430',0.4,0,0]],
        cheeseslice: [['#ffbe28',0.7,0,0.08]],
        lettuceleaf: [['#5fbf3a',0.5,0,0.04],['#a6e070',0.4,0,0.05],['#3d9428',0.4,0,0]],
        tomatoslice: [['#d6231f',0.95,0,0],['#f26a4e',0.9,0,0.04],['#ffd58a',0.6,0,0.05]],
        baconstrip: [['#a82a1e',0.7,0,0],['#f2b79a',0.6,0,0],['#7a180f',0.6,0,0]],
        oldboot: [['#6d6a35',0.25,0,0],['#33301c',0.1,0,0],['#d8c79a',0.1,0,0],['#4c4a26',0.1,0,0]],
        fishbone: [['#f1ead8',0.5,0,0],['#14161c',0.6,0,0]],
        nigiri: [['#ff8a4c',0.95,0,0.05],['#ffd2b4',0.9,0,0.05],['#fbfaf4',0.35,0,0],['#17261c',0.4,0,0]],
        maki: [['#16291d',0.5,0,0],['#fbfaf4',0.35,0,0],['#e0304a',0.9,0,0.05],['#5fbf3a',0.6,0,0.05]],
        tempura: [['#e9a63a',0.35,0,0],['#f7d482',0.3,0,0],['#e8492c',0.8,0,0]],
        dragonroll: [['#7cbf3f',0.8,0,0.03],['#d9ec9a',0.7,0,0.05],['#fbfaf4',0.35,0,0],['#ff7a18',1,0,0.2],['#17261c',0.4,0,0]],
        teacup: [['#3f6e58',0.9,0,0],['#7fc24a',0.95,0,0.1],['#e9f0e2',0.8,0,0],['#a8c9b4',0.8,0,0]],
        plate: [[0,0.95,0,0],['#f8fafc',0.95,0,0],['#dfe5ec',0.8,0,0]],
        corn: [['#ffd02a',0.8,0,0],['#d79a12',0.4,0,0],['#58ab3c',0.35,0,0],['#8fce5c',0.3,0,0]],
        strawberry: [['#e8202e',0.95,0,0.03],['#ffe08a',0.5,0,0],['#3f9f36',0.4,0,0]],
        pumpkin: [['#f07f1c',0.6,0,0],['#c75a0e',0.4,0,0],['#5d7d30',0.2,0,0],['#4a9a3a',0.3,0,0]],
        sprout: [['#6cc940',0.5,0,0.05],['#a2e36c',0.4,0,0.05],['#5b3719',0.05,0,0]],
        lemonjug: [['#ffe45a',1,0.1,0.18],['#e8f6ff',1,0.25,0.1],['#fff6b8',0.8,0,0.2],['#ffd21c',0.6,0,0.1]],
        blender: [['#38a8e8',0.9,0,0],['#dff2ff',1,0.25,0.1],['#ffd83a',0.9,0,0.2],['#2b303b',0.4,0.3,0],['#aeb6c4',0.9,0.8,0]]
    }/*END*/;
    const NAMES = Object.keys(MODELS), sprites = new Map();
    let sheet = null, ready = false, off = false, tick = -99, made = 0;
    const clock = () => (global.performance && performance.now ? performance.now() : Date.now());
    const newCanvas = (n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; return c; };
    function load() {
        if (sheet || off) return;
        if (typeof global.Image !== 'function') { off = true; return; }
        sheet = new global.Image(); sheet.onload = () => { if (sheet.naturalHeight && sheet.naturalHeight !== Math.ceil(NAMES.length / COLS) * N) off = true; else ready = true; }; // an old picture does not fit: then the simple shapes
         sheet.onerror = () => { off = true; }; sheet.src = 'arcade-props-4.png';
    }
    function pixelsOf(name) {
        const n = NAMES.indexOf(name), c = newCanvas(N);
        try { const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(sheet, (n % COLS) * N, Math.floor(n / COLS) * N, N, N, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data; if (d && d.length === N * N * 4) return d; } catch (_) { /* a page without a server may not read pictures */ }
        off = true; return null;
    }
    const rgb = (c) => { if (typeof c !== 'string') return c; let m = /^#([0-9a-f]{6})/i.exec(c); if (m) { const v = parseInt(m[1], 16); return [v >> 16, v >> 8 & 255, v & 255]; } m = /^#([0-9a-f]{3})$/i.exec(c); if (m) return [...m[1]].map((h) => parseInt(h + h, 16)); m = /^hsla?\(\s*([\d.-]+)[^\d-]+([\d.]+)%[^\d]+([\d.]+)%/i.exec(c); if (m) { const h = ((+m[1] % 360) + 360) % 360 / 30, s = +m[2] / 100, l = +m[3] / 100, a = s * min(l, 1 - l), f = (n) => { const k = (n + h) % 12; return 255 * (l - a * max(-1, min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; } m = /^rgba?\(\s*([\d.]+)[^\d]+([\d.]+)[^\d]+([\d.]+)/i.exec(c); return m ? [+m[1], +m[2], +m[3]] : [130, 140, 160]; };
    // A picture in your colours, in several sizes
    function sprite(name, cols) {
        const key = name + '|' + (cols ? cols.join() : ''); let s = sprites.get(key); if (s) return s;
        if (!ready) { load(); return null; }
        const now = clock(); if (now - tick > 10) { tick = now; made = 0; } if (made > 2) return null; made++; // only a few new pictures at a time, so no game stops
        const tile = pixelsOf(name); if (!tile) return null;
        const mats = MODELS[name].map((m) => [typeof m[0] === 'number' ? rgb((cols && cols[m[0]]) || ['#e23b3b', '#ffd23a', '#2f6fe0', '#2fae55', '#f3f5fa'][m[0]] || '#8899aa') : rgb(m[0]), m[1], m[2], m[3]]);
        let w = N, px = new Float32Array(N * N * 4);
        for (let k = 0; k < N * N; k++) {
            const id = tile[k * 4] >> 4; if (!id) continue; const [c, shine, metal, glow] = mats[id - 1] || mats[0], lit = tile[k * 4 + 1] / 160 * (1 - metal * 0.55), env = (tile[k * 4] & 15) / 15 * 1.4, sp = tile[k * 4 + 2] / 220 * shine * 235 + (1 - metal) * shine * 26 * max(0, env - 0.45);
            for (let q = 0; q < 3; q++) px[k * 4 + q] = min(255, c[q] * (lit * (1 - glow * 0.7) + metal * env * 0.95 + glow * 1.05) + sp);
            px[k * 4 + 3] = 255;
        }
        s = [];
        for (let n = 0; n < 4; n++) { // each picture has half the size of the one before
            const c = newCanvas(w), x = c.getContext('2d'); if (!x || typeof x.createImageData !== 'function') { off = true; return null; }
            const im = x.createImageData(w, w); if (!im || !im.data) { off = true; return null; }
            for (let k = 0; k < w * w; k++) { const a = px[k * 4 + 3]; for (let q = 0; q < 3; q++) im.data[k * 4 + q] = a ? px[k * 4 + q] : 0; im.data[k * 4 + 3] = a; } x.putImageData(im, 0, 0); s.push(c);
            const h = w >> 1, next = new Float32Array(h * h * 4);
            for (let j = 0; j < h; j++) for (let i = 0; i < h; i++) { let a = 0, r = 0, gr = 0, b = 0; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((j * 2 + q) * w + i * 2 + p) * 4, t = px[k + 3]; a += t; r += px[k] * t; gr += px[k + 1] * t; b += px[k + 2] * t; } if (a) { const k = (j * h + i) * 4; next[k] = r / a; next[k + 1] = gr / a; next[k + 2] = b / a; next[k + 3] = a / 4; } }
            px = next; w = h;
        }
        if (sprites.size > 260) sprites.delete(sprites.keys().next().value);
        sprites.set(key, s);
        return s;
    }
    // Draws a model with its middle at x, y. size = width of the whole model (radius 1 = size / 2). false = not ready, draw the simple shape
    function draw(ctx, name, x, y, size, o = {}) {
        if (off || !MODELS[name] || !(size > 0) || !ctx || typeof ctx.drawImage !== 'function') return false;
        const s = sprite(name, o.colors); if (!s) return false;
        const w = size * SPAN, big = w * (o.scale || 1) * (global.devicePixelRatio > 1.5 ? 1.5 : 1), pic = s[big > 100 ? 0 : big > 52 ? 1 : big > 26 ? 2 : 3], turned = o.angle || o.flip || o.sx || o.sy;
        if (o.shadow) { ctx.save(); ctx.globalAlpha *= 0.32; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + size * (o.shadow === true ? 0.5 : o.shadow), size * 0.46, size * 0.12, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        if (!turned) { ctx.drawImage(pic, x - w / 2, y - w / 2, w, w); return true; }
        ctx.save(); ctx.translate(x, y); if (o.angle) ctx.rotate(o.angle); ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1); ctx.drawImage(pic, -w / 2, -w / 2, w, w); ctx.restore();
        return true;
    }
    // The cube hero: a real little cube with eyes that look around and blink
    const tint = (c) => { const m = /^hsla?\(\s*([\d.-]+)/i.exec(c); return m ? c.replace(m[1], String(Math.round(+m[1] / 30) * 30 % 360)) : c; };
    function hero(ctx, size, o) {
        const cols = [o.body, ...[0, 1, 2, 3].map((k) => o.stickers[k % o.stickers.length])].map(tint), name = o.face === false ? 'cube' : 'hero';
        if (!draw(ctx, name, 0, 0, size * (o.face === false ? 1.16 : 1.10), { colors: cols })) return false;
        if (o.face === false) return true;
        const now = (global.performance && performance.now ? performance.now() : Date.now()) / 1000, blink = (now * 0.31 + size * 0.017) % 1 < 0.035, look = max(-0.055, min(0.055, (o.lookX || 0) / size)), u = size * 0.55 / 1; // same corner of view as the model
        for (const s of [-1, 1]) {
            const ex = (s * 0.301 - 0.231) * u, ey = (0.030 + s * 0.0175) * u;
            if (blink) { ctx.fillStyle = o.body; ctx.beginPath(); ctx.ellipse(ex, ey, u * 0.225, u * 0.23, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#05070c'; ctx.lineWidth = max(0.8, u * 0.05); ctx.beginPath(); ctx.moveTo(ex - u * 0.17, ey); ctx.quadraticCurveTo(ex, ey + u * 0.12, ex + u * 0.17, ey); ctx.stroke(); continue; }
            ctx.fillStyle = '#0a0d15'; ctx.beginPath(); ctx.arc(ex + look * size, ey + u * 0.02, max(1.1, u * 0.125), 0, TAU); ctx.fill();
            if (size > 15) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + look * size - u * 0.045, ey - u * 0.04, max(0.5, u * 0.042), 0, TAU); ctx.fill(); }
        }
        return true;
    }
    // Stretches a model over a box (middle x, y): for things with a fixed size
    const bounds = Object.create(null);
    function fit(ctx, name, x, y, w, h, o = {}) {
        if (!(w > 0) || !(h > 0) || off || !MODELS[name] || !sprite(name, o.colors)) return false;
        let b = bounds[name];
        if (!b) { const t = pixelsOf(name); if (!t) return false; b = [N, N, 0, 0]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (t[(j * N + i) * 4] >> 4) { b[0] = min(b[0], i); b[1] = min(b[1], j); b[2] = max(b[2], i + 1); b[3] = max(b[3], j + 1); } bounds[name] = b; }
        const s = sprite(name, o.colors), big = max(w * N / (b[2] - b[0]), h * N / (b[3] - b[1])), k = big > 100 ? 0 : big > 52 ? 1 : 2, q = 1 << k;
        ctx.save(); ctx.translate(x, y); if (o.angle) ctx.rotate(o.angle); if (o.flip) ctx.scale(-1, 1); ctx.drawImage(s[k], b[0] / q, b[1] / q, (b[2] - b[0]) / q, (b[3] - b[1]) / q, -w / 2, -h / 2, w, h); ctx.restore();
        return true;
    }
    // The player's own cube with the skin from the shop
    function me(ctx, x, y, size, o = {}) {
        if (!ready || off) return false;
        const pal = global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null;
        ctx.save(); ctx.translate(x, y); if (o.angle) ctx.rotate(o.angle);
        const ok = hero(ctx, size, { body: o.body || (pal ? pal.body : '#1e293b'), stickers: pal ? pal.stickers4 : o.stickers || ['#ef4444', '#facc15', '#3b82f6', '#22c55e'], face: o.face, lookX: o.lookX }); ctx.restore(); return ok;
    }
    // A round bar (log, pipe, post) or a thick shiny plate, painted with light. up = the bar stands
    const mix = (c, to, k) => { const a = rgb(c), b = to ? 255 : 0; return `rgb(${a.map((v) => Math.round(v + (b - v) * k)).join()})`; };
    function bar(ctx, x, y, w, h, col, o = {}) {
        const g = o.up ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h), r = o.r === undefined ? min(w, h) * 0.5 : o.r;
        for (const [at, to, k] of [[0, 0, 0.30], [0.22, 1, 0.30], [0.34, 1, 0.42], [0.55, 0, 0], [0.86, 0, 0.42], [1, 0, 0.55]]) g.addColorStop(at, mix(col, to, k));
        ctx.fillStyle = g; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill();
    }
    function plate(ctx, x, y, w, h, col, r = 6) {
        ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 4, w, h, r); ctx.fill();
        ctx.fillStyle = mix(col, 0, 0.5); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
        const d = min(5, h * 0.25), g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mix(col, 1, 0.38)); g.addColorStop(0.25, mix(col, 1, 0.08)); g.addColorStop(1, mix(col, 0, 0.18));
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y, w, h - d, r); ctx.fill();
    }
    global.CubeProps = { draw, fit, me, bar, plate, hero, sprite, load, names: NAMES, ready: () => ready && !off, _use(img) { sheet = img; ready = true; off = false; } };
})(typeof window !== 'undefined' ? window : globalThis);
