export const BLOCK_IDS = {
    AIR: 0,
    GRASS: 1,
    DIRT: 2,
    STONE: 3
};

/**
 * 紋理索引對應 TextureAtlas.js：
 * 0: 草地頂面
 * 1: 草地側面
 * 2: 泥土
 * 3: 石頭
 */
export const BLOCK_REGISTRY = {
    [BLOCK_IDS.AIR]: {
        name: '空氣',
        transparent: true,
        textures: null
    },
    [BLOCK_IDS.GRASS]: {
        name: '草地',
        transparent: false,
        hardness: 0.6,
        textures: {
            top: 0,
            bottom: 2,
            side: 1
        }
    },
    [BLOCK_IDS.DIRT]: {
        name: '泥土',
        transparent: false,
        hardness: 0.5,
        textures: {
            top: 2,
            bottom: 2,
            side: 2
        }
    },
    [BLOCK_IDS.STONE]: {
        name: '石頭',
        transparent: false,
        hardness: 1.5,
        textures: {
            top: 3,
            bottom: 3,
            side: 3
        }
    }
};

export function getBlockData(blockId) {
    return BLOCK_REGISTRY[blockId] || BLOCK_REGISTRY[BLOCK_IDS.AIR];
}
