export const BLOCK_IDS = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3,
    LOG: 4,
    LEAVES: 5,
    WATER: 6,
    LANTERN: 7,
    PLANKS: 8,
    GLASS: 9
};

export const BLOCK_REGISTRY = {
    [BLOCK_IDS.AIR]: { name: '空氣', transparent: true, textures: null },
    [BLOCK_IDS.GRASS]: {
        name: '草地', transparent: false, hardness: 0.6,
        textures: { top: 0, bottom: 2, side: 1 }
    },
    [BLOCK_IDS.DIRT]: {
        name: '泥土', transparent: false, hardness: 0.5,
        textures: { top: 2, bottom: 2, side: 2 }
    },
    [BLOCK_IDS.STONE]: {
        name: '石頭', transparent: false, hardness: 1.5,
        textures: { top: 3, bottom: 3, side: 3 }
    },
    [BLOCK_IDS.LOG]: {
        name: '原木', transparent: false, hardness: 2.0,
        textures: { top: 5, bottom: 5, side: 4 }
    },
    [BLOCK_IDS.LEAVES]: {
        name: '樹葉', transparent: false, hardness: 0.2,
        textures: { top: 6, bottom: 6, side: 6 }
    },
    [BLOCK_IDS.WATER]: {
        name: '水', transparent: true, isFluid: true,
        textures: { top: 7, bottom: 7, side: 7 }
    },
    [BLOCK_IDS.LANTERN]: {
        name: '燈籠', transparent: false, hardness: 0.8, emissive: true,
        textures: { top: 8, bottom: 8, side: 8 }
    },
    [BLOCK_IDS.PLANKS]: {
        name: '木板', transparent: false, hardness: 1.0,
        textures: { top: 9, bottom: 9, side: 9 }
    },
    [BLOCK_IDS.GLASS]: {
        name: '玻璃', transparent: false, hardness: 0.3,
        textures: { top: 10, bottom: 10, side: 10 }
    }
};

export function getBlockData(blockId) {
    return BLOCK_REGISTRY[blockId] || BLOCK_REGISTRY[BLOCK_IDS.AIR];
}
