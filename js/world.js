// ========================================
// LightCraft - ワールド・チャンク管理
// ========================================
import * as THREE from 'three';
import { SimplexNoise } from './noise.js';
import { BlockType, isTransparent, isSolid } from './blocks.js';
import { createTextureAtlas, getBlockFaceUVs } from './textures.js';

// 定数
export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 80;
const SEA_LEVEL = 22;
const SNOW_LEVEL = 48;

// 面の方向ベクトルと頂点オフセット
// 順序: +Y(top), -Y(bottom), +Z(north), -Z(south), +X(east), -X(west)
const FACE_DIRS = [
    { dir: [0, 1, 0], corners: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },   // top
    { dir: [0,-1, 0], corners: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },   // bottom
    { dir: [0, 0, 1], corners: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },   // north (+Z)
    { dir: [0, 0,-1], corners: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },   // south (-Z)
    { dir: [1, 0, 0], corners: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },   // east (+X)
    { dir: [-1,0, 0], corners: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },   // west (-X)
];

// 面頂点のUVマッピング（各面の4頂点→UV座標）
const FACE_UV_MAP = [
    [0, 0], [1, 0], [1, 1], [0, 1]
];

// ========================================
// 共有マテリアル（アトラステクスチャ）
// ========================================
let sharedMaterial = null;
let sharedTransparentMaterial = null;
let sharedWaterMaterial = null;

export function initMaterials() {
    const atlas = createTextureAtlas();

    sharedMaterial = new THREE.MeshLambertMaterial({
        map: atlas,
        vertexColors: true,
    });

    // 透過ブロック用（ガラス・葉・氷）
    sharedTransparentMaterial = new THREE.MeshLambertMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        alphaTest: 0.1,
        side: THREE.DoubleSide,
        depthWrite: true,
    });

    sharedWaterMaterial = new THREE.MeshLambertMaterial({
        map: atlas,
        vertexColors: true,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
    });
}

// 水アニメーション用
export function getWaterMaterial() { return sharedWaterMaterial; }

// ========================================
// チャンククラス
// ========================================
export class Chunk {
    constructor(cx, cz, world) {
        this.cx = cx;
        this.cz = cz;
        this.world = world;
        this.blocks = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);
        this.waterLevel = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE * CHUNK_HEIGHT);
        this.mesh = null;
        this.transparentMesh = null;
        this.waterMesh = null;
        this.isGenerated = false;
        this.isDirty = false;
    }

    // 配列インデックス
    index(x, y, z) {
        return y * CHUNK_SIZE * CHUNK_SIZE + z * CHUNK_SIZE + x;
    }

    // ローカル座標のブロック取得
    getBlock(x, y, z) {
        if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) {
            return BlockType.AIR;
        }
        return this.blocks[this.index(x, y, z)];
    }

    // ローカル座標のブロック設定
    setBlock(x, y, z, type) {
        if (x < 0 || x >= CHUNK_SIZE || y < 0 || y >= CHUNK_HEIGHT || z < 0 || z >= CHUNK_SIZE) return;
        this.blocks[this.index(x, y, z)] = type;
        this.isDirty = true;
    }

    // 地形生成（2パス：地形→木）
    generate(noise) {
        if (this.isGenerated) return;

        const worldBaseX = this.cx * CHUNK_SIZE;
        const worldBaseZ = this.cz * CHUNK_SIZE;

        // 高さマップとバイオームを記録
        const heightMap = new Int32Array(CHUNK_SIZE * CHUNK_SIZE);
        const desertMap = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);

        // === パス1: 地形ブロック生成 ===
        for (let x = 0; x < CHUNK_SIZE; x++) {
            for (let z = 0; z < CHUNK_SIZE; z++) {
                const wx = worldBaseX + x;
                const wz = worldBaseZ + z;

                const baseHeight = noise.fbm2D(wx * 0.005, wz * 0.005, 5, 2.0, 0.5);
                const detail = noise.fbm2D(wx * 0.02, wz * 0.02, 3, 2.0, 0.4);
                const mountains = Math.max(0, noise.fbm2D(wx * 0.003, wz * 0.003, 4, 2.2, 0.55));

                let height = Math.floor(
                    25 + baseHeight * 18 + detail * 4 + mountains * mountains * 30
                );
                height = Math.max(1, Math.min(CHUNK_HEIGHT - 2, height));

                const moisture = noise.noise2D(wx * 0.004 + 500, wz * 0.004 + 500);
                const isDesert = moisture < -0.3 && height < 30;

                heightMap[x * CHUNK_SIZE + z] = height;
                desertMap[x * CHUNK_SIZE + z] = isDesert ? 1 : 0;

                for (let y = 0; y < CHUNK_HEIGHT; y++) {
                    let type = BlockType.AIR;

                    if (y === 0) {
                        type = BlockType.BEDROCK;
                    } else if (y < height - 4) {
                        type = BlockType.STONE;
                    } else if (y < height) {
                        type = isDesert ? BlockType.SAND : BlockType.DIRT;
                    } else if (y === height) {
                        if (isDesert) {
                            type = BlockType.SAND;
                        } else if (height > SNOW_LEVEL) {
                            type = BlockType.SNOW;
                        } else {
                            type = BlockType.GRASS;
                        }
                    } else if (y <= SEA_LEVEL && height < SEA_LEVEL) {
                        type = BlockType.WATER;
                    }

                    const idx = this.index(x, y, z);
                    this.blocks[idx] = type;
                    if (type === BlockType.WATER) this.waterLevel[idx] = 8;
                }
            }
        }

        // === パス2: 木の配置（全地形生成後） ===
        for (let x = 0; x < CHUNK_SIZE; x++) {
            for (let z = 0; z < CHUNK_SIZE; z++) {
                const height = heightMap[x * CHUNK_SIZE + z];
                const isDesert = desertMap[x * CHUNK_SIZE + z];
                if (isDesert) continue;

                if (height > SEA_LEVEL && height < SNOW_LEVEL - 5) {
                    const wx = worldBaseX + x;
                    const wz = worldBaseZ + z;
                    const treeNoise = noise.noise2D(wx * 0.8, wz * 0.8);
                    if (treeNoise > 0.55 && x > 1 && x < CHUNK_SIZE - 2 && z > 1 && z < CHUNK_SIZE - 2) {
                        this._placeTree(x, height + 1, z);
                    }
                }
            }
        }

        this.isGenerated = true;
        this.isDirty = true;
    }

    // 木を配置
    _placeTree(x, y, z) {
        // 座標ベースのハッシュ（決定論的）
        const h0 = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
        const trunkHeight = 4 + Math.floor((h0 - Math.floor(h0)) * 3);

        // 幹
        for (let i = 0; i < trunkHeight; i++) {
            if (y + i < CHUNK_HEIGHT) {
                this.blocks[this.index(x, y + i, z)] = BlockType.WOOD;
            }
        }

        // 葉（座標ハッシュで角の除去を決定）
        const leafStart = trunkHeight - 2;
        const leafEnd = trunkHeight + 1;
        for (let ly = leafStart; ly <= leafEnd; ly++) {
            const radius = ly === leafEnd ? 1 : 2;
            for (let lx = -radius; lx <= radius; lx++) {
                for (let lz = -radius; lz <= radius; lz++) {
                    if (lx === 0 && lz === 0 && ly < trunkHeight) continue;
                    // 角の除去をハッシュベースで決定
                    if (Math.abs(lx) === radius && Math.abs(lz) === radius) {
                        const ch = Math.sin((x+lx)*13.7 + (y+ly)*7.3 + (z+lz)*23.1) * 43758.5453;
                        if ((ch - Math.floor(ch)) > 0.6) continue;
                    }

                    const bx = x + lx, by = y + ly, bz = z + lz;
                    if (bx >= 0 && bx < CHUNK_SIZE && by >= 0 && by < CHUNK_HEIGHT && bz >= 0 && bz < CHUNK_SIZE) {
                        if (this.blocks[this.index(bx, by, bz)] === BlockType.AIR) {
                            this.blocks[this.index(bx, by, bz)] = BlockType.LEAVES;
                        }
                    }
                }
            }
        }
    }

    // 隣接ブロック取得（チャンク境界考慮）
    _getNeighborBlock(x, y, z) {
        if (y < 0 || y >= CHUNK_HEIGHT) return BlockType.AIR;
        if (x >= 0 && x < CHUNK_SIZE && z >= 0 && z < CHUNK_SIZE) {
            return this.blocks[this.index(x, y, z)];
        }
        return this.world.getBlock(
            this.cx * CHUNK_SIZE + x,
            y,
            this.cz * CHUNK_SIZE + z
        );
    }

    // 隣接水かさ取得（チャンク境界考慮）
    _getNeighborWaterLevel(x, y, z) {
        if (y < 0 || y >= CHUNK_HEIGHT) return 0;
        if (x >= 0 && x < CHUNK_SIZE && z >= 0 && z < CHUNK_SIZE) {
            return this.waterLevel[this.index(x, y, z)];
        }
        return this.world.getWaterLevel(
            this.cx * CHUNK_SIZE + x,
            y,
            this.cz * CHUNK_SIZE + z
        );
    }

    // メッシュ構築（テクスチャアトラス + 頂点カラーAO）
    // 3メッシュ: 不透明 / 透過(ガラス・葉・氷) / 水
    buildMesh(scene) {
        if (!this.isDirty) return;
        this.isDirty = false;

        // 旧メッシュ削除
        if (this.mesh) { scene.remove(this.mesh); this.mesh.geometry.dispose(); }
        if (this.transparentMesh) { scene.remove(this.transparentMesh); this.transparentMesh.geometry.dispose(); }
        if (this.waterMesh) { scene.remove(this.waterMesh); this.waterMesh.geometry.dispose(); }

        // 3つのバッファセット
        const buf = [[], [], []];
        const makeSet = () => ({ pos: [], nor: [], col: [], uv: [], idx: [], vc: 0 });
        const opaque = makeSet(), trans = makeSet(), water = makeSet();

        const worldX = this.cx * CHUNK_SIZE;
        const worldZ = this.cz * CHUNK_SIZE;

        for (let y = 0; y < CHUNK_HEIGHT; y++) {
            for (let z = 0; z < CHUNK_SIZE; z++) {
                for (let x = 0; x < CHUNK_SIZE; x++) {
                    const blockType = this.blocks[this.index(x, y, z)];
                    if (blockType === BlockType.AIR) continue;

                    const isWater = blockType === BlockType.WATER;
                    const isTrans = isTransparent(blockType) && !isWater && blockType !== BlockType.AIR;

                    for (let faceIdx = 0; faceIdx < 6; faceIdx++) {
                        const face = FACE_DIRS[faceIdx];
                        const nx = x + face.dir[0];
                        const ny = y + face.dir[1];
                        const nz = z + face.dir[2];
                        const neighbor = this._getNeighborBlock(nx, ny, nz);

                        // 表示条件
                        let shouldRender = false;
                        if (isWater) {
                            if (neighbor === BlockType.WATER) {
                                // 水同士: 上面のみ、隣の水かさが低い場合に描画
                                if (faceIdx === 0) {
                                    const myLvl = this.waterLevel[this.index(x, y, z)];
                                    const nIdx = (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny >= 0 && ny < CHUNK_HEIGHT)
                                        ? this.waterLevel[this.index(nx, ny, nz)] : 0;
                                    shouldRender = nIdx < myLvl;
                                }
                            } else {
                                // 水以外: 上面は常に描画、それ以外は透過またはAirなら描画
                                if (faceIdx === 0) {
                                    shouldRender = true;
                                } else {
                                    shouldRender = neighbor === BlockType.AIR || (isTransparent(neighbor));
                                }
                            }
                        } else if (isTrans) {
                            shouldRender = neighbor !== blockType && (neighbor === BlockType.AIR || isTransparent(neighbor));
                        } else {
                            shouldRender = isTransparent(neighbor);
                        }
                        if (!shouldRender) continue;

                        const faceUV = getBlockFaceUVs(blockType, faceIdx);
                        const variation = (Math.sin(x * 13.7 + y * 7.3 + z * 23.1 + faceIdx * 3.7) * 0.5 + 0.5) * 0.06 - 0.03;

                        const tgt = isWater ? water : isTrans ? trans : opaque;

                        for (let ci = 0; ci < 4; ci++) {
                            const corner = face.corners[ci];
                            let vertY;
                            if (isWater && corner[1] > 0) {
                                // 水面スムージング: この頂点を共有す4ブロックの水かさを平均
                                const dx0 = corner[0] === 0 ? -1 : 1;
                                const dz0 = corner[2] === 0 ? -1 : 1;
                                let total = 0, cnt = 0;
                                for (const ox of [0, dx0]) {
                                    for (const oz of [0, dz0]) {
                                        const sx = x + ox, sz = z + oz;
                                        if (this._getNeighborBlock(sx, y, sz) === BlockType.WATER) {
                                            const aboveW = this._getNeighborBlock(sx, y + 1, sz) === BlockType.WATER;
                                            total += aboveW ? 8 : this._getNeighborWaterLevel(sx, y, sz);
                                            cnt++;
                                        }
                                    }
                                }
                                const avgLvl = cnt > 0 ? total / cnt : (this.waterLevel[this.index(x, y, z)] || 8);
                                vertY = y + avgLvl / 8 - 0.1;
                            } else {
                                vertY = y + corner[1];
                            }
                            tgt.pos.push(
                                worldX + x + corner[0],
                                vertY,
                                worldZ + z + corner[2]
                            );
                            tgt.nor.push(face.dir[0], face.dir[1], face.dir[2]);
                            const uvCoord = FACE_UV_MAP[ci];
                            tgt.uv.push(
                                faceUV.u0 + uvCoord[0] * (faceUV.u1 - faceUV.u0),
                                faceUV.v0 + uvCoord[1] * (faceUV.v1 - faceUV.v0)
                            );
                            let ao = 1.0 + variation;
                            if (faceIdx === 1) ao *= 0.65;
                            else if (faceIdx >= 2 && faceIdx <= 3) ao *= 0.82;
                            else if (faceIdx >= 4) ao *= 0.75;
                            tgt.col.push(ao, ao, ao);
                        }
                        tgt.idx.push(tgt.vc, tgt.vc + 1, tgt.vc + 2, tgt.vc, tgt.vc + 2, tgt.vc + 3);
                        tgt.vc += 4;
                    }
                }
            }
        }

        // メッシュ生成ヘルパー
        const makeMesh = (data, material) => {
            if (data.pos.length === 0) return null;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
            g.setAttribute('normal', new THREE.Float32BufferAttribute(data.nor, 3));
            g.setAttribute('color', new THREE.Float32BufferAttribute(data.col, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
            g.setIndex(data.idx);
            const m = new THREE.Mesh(g, material);
            scene.add(m);
            return m;
        };

        this.mesh = makeMesh(opaque, sharedMaterial);
        this.transparentMesh = makeMesh(trans, sharedTransparentMaterial);
        if (this.transparentMesh) this.transparentMesh.renderOrder = 1;
        this.waterMesh = makeMesh(water, sharedWaterMaterial);
        if (this.waterMesh) this.waterMesh.renderOrder = 2;
    }

    // メッシュ破棄
    dispose(scene) {
        if (this.mesh) { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; }
        if (this.transparentMesh) { scene.remove(this.transparentMesh); this.transparentMesh.geometry.dispose(); this.transparentMesh = null; }
        if (this.waterMesh) { scene.remove(this.waterMesh); this.waterMesh.geometry.dispose(); this.waterMesh = null; }
    }
}

// ========================================
// ワールドクラス
// ========================================
export class World {
    constructor() {
        this.chunks = new Map();
        this.noise = new SimplexNoise(42);
        this.renderDistance = 5;
    }

    chunkKey(cx, cz) {
        return `${cx},${cz}`;
    }

    worldToChunk(wx, wz) {
        return {
            cx: Math.floor(wx / CHUNK_SIZE),
            cz: Math.floor(wz / CHUNK_SIZE),
        };
    }

    getBlock(wx, wy, wz) {
        if (wy < 0 || wy >= CHUNK_HEIGHT) return BlockType.AIR;
        const cx = Math.floor(wx / CHUNK_SIZE);
        const cz = Math.floor(wz / CHUNK_SIZE);
        const key = this.chunkKey(cx, cz);
        const chunk = this.chunks.get(key);
        if (!chunk || !chunk.isGenerated) return BlockType.AIR;

        let lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        let lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        return chunk.getBlock(lx, wy, lz);
    }

    setBlock(wx, wy, wz, type) {
        if (wy < 0 || wy >= CHUNK_HEIGHT) return;
        const cx = Math.floor(wx / CHUNK_SIZE);
        const cz = Math.floor(wz / CHUNK_SIZE);
        const key = this.chunkKey(cx, cz);
        const chunk = this.chunks.get(key);
        if (!chunk) return;

        let lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        let lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        chunk.setBlock(lx, wy, lz, type);

        if (lx === 0) this._markDirty(cx - 1, cz);
        if (lx === CHUNK_SIZE - 1) this._markDirty(cx + 1, cz);
        if (lz === 0) this._markDirty(cx, cz - 1);
        if (lz === CHUNK_SIZE - 1) this._markDirty(cx, cz + 1);
    }

    // 水かさ取得
    getWaterLevel(wx, wy, wz) {
        const { cx, cz } = this.worldToChunk(wx, wz);
        const chunk = this.chunks.get(this.chunkKey(cx, cz));
        if (!chunk) return 0;
        const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        if (wy < 0 || wy >= CHUNK_HEIGHT) return 0;
        return chunk.waterLevel[chunk.index(lx, wy, lz)];
    }

    // 水かさ設定
    setWaterLevel(wx, wy, wz, level) {
        const { cx, cz } = this.worldToChunk(wx, wz);
        const chunk = this.chunks.get(this.chunkKey(cx, cz));
        if (!chunk) return;
        const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
        if (wy < 0 || wy >= CHUNK_HEIGHT) return;
        chunk.waterLevel[chunk.index(lx, wy, lz)] = level;
    }

    // 水流シミュレーション（水かさレベル対応）
    propagateWater(wx, wy, wz) {
        const isW = (x, y, z) => this.getBlock(x, y, z) === BlockType.WATER;
        const hDirs = [[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];

        // 破壊位置 + 全6隣接のAIRブロックを起点候補として評価
        const candidates = [
            [wx, wy, wz],
            [wx-1, wy, wz], [wx+1, wy, wz],
            [wx, wy-1, wz], [wx, wy+1, wz],
            [wx, wy, wz-1], [wx, wy, wz+1]
        ];

        const queue = [];
        for (const [px, py, pz] of candidates) {
            if (this.getBlock(px, py, pz) !== BlockType.AIR) continue;

            let level = 0;
            // 上から流入 → レベル8
            if (isW(px, py+1, pz)) {
                level = 8;
            } else {
                // 横方向から流入 → 隣のレベル - 1
                for (const [dx,,dz] of hDirs) {
                    if (isW(px+dx, py, pz+dz)) {
                        const nl = this.getWaterLevel(px+dx, py, pz+dz);
                        level = Math.max(level, nl - 1);
                    }
                }
            }
            if (level > 0) queue.push([px, py, pz, level]);
        }

        if (queue.length === 0) return;

        // BFS で水かさ付き伝播
        const visited = new Set();
        const MAX_FILL = 200;
        let filled = 0;

        while (queue.length > 0 && filled < MAX_FILL) {
            const [x, y, z, level] = queue.shift();
            if (level <= 0) continue;
            const key = `${x}|${y}|${z}`;
            if (visited.has(key)) continue;
            visited.add(key);

            const cur = this.getBlock(x, y, z);
            if (cur === BlockType.WATER) {
                if (this.getWaterLevel(x, y, z) >= level) continue;
            } else if (cur !== BlockType.AIR) {
                continue;
            }

            this.setBlock(x, y, z, BlockType.WATER);
            this.setWaterLevel(x, y, z, level);
            filled++;

            // 下方向: レベル8（落下水は水源と同等）
            queue.push([x, y-1, z, 8]);

            // 横方向: レベル-1
            if (level > 1) {
                for (const [dx,,dz] of hDirs) {
                    queue.push([x+dx, y, z+dz, level - 1]);
                }
            }
        }
    }

    _markDirty(cx, cz) {
        const chunk = this.chunks.get(this.chunkKey(cx, cz));
        if (chunk) chunk.isDirty = true;
    }

    update(playerX, playerZ, scene, onProgress) {
        const { cx: pcx, cz: pcz } = this.worldToChunk(playerX, playerZ);
        const rd = this.renderDistance;

        const needed = new Set();
        let totalChunks = 0;
        let generatedChunks = 0;

        for (let dx = -rd; dx <= rd; dx++) {
            for (let dz = -rd; dz <= rd; dz++) {
                if (dx * dx + dz * dz > rd * rd + 1) continue;
                const cx = pcx + dx;
                const cz = pcz + dz;
                const key = this.chunkKey(cx, cz);
                needed.add(key);
                totalChunks++;

                if (!this.chunks.has(key)) {
                    const chunk = new Chunk(cx, cz, this);
                    chunk.generate(this.noise);
                    this.chunks.set(key, chunk);
                }

                const chunk = this.chunks.get(key);
                if (chunk.isDirty) {
                    chunk.buildMesh(scene);
                }
                generatedChunks++;
            }
        }

        if (onProgress) {
            onProgress(generatedChunks / totalChunks);
        }

        for (const [key, chunk] of this.chunks) {
            if (!needed.has(key)) {
                chunk.dispose(scene);
                this.chunks.delete(key);
            }
        }
    }

    async generateInitial(playerX, playerZ, scene, onProgress) {
        const { cx: pcx, cz: pcz } = this.worldToChunk(playerX, playerZ);
        const rd = this.renderDistance;
        const chunkList = [];

        for (let dx = -rd; dx <= rd; dx++) {
            for (let dz = -rd; dz <= rd; dz++) {
                if (dx * dx + dz * dz > rd * rd + 1) continue;
                chunkList.push({ cx: pcx + dx, cz: pcz + dz });
            }
        }

        for (let i = 0; i < chunkList.length; i++) {
            const { cx, cz } = chunkList[i];
            const key = this.chunkKey(cx, cz);
            if (!this.chunks.has(key)) {
                const chunk = new Chunk(cx, cz, this);
                chunk.generate(this.noise);
                this.chunks.set(key, chunk);
            }
            if (onProgress) onProgress((i + 1) / chunkList.length);
            if (i % 4 === 0) await new Promise(r => setTimeout(r, 0));
        }

        for (const [, chunk] of this.chunks) {
            if (chunk.isDirty) chunk.buildMesh(scene);
        }
    }

    getSpawnHeight(wx, wz) {
        for (let y = CHUNK_HEIGHT - 1; y >= 0; y--) {
            const block = this.getBlock(wx, y, wz);
            if (isSolid(block)) {
                return y + 1;
            }
        }
        return 30;
    }
}
