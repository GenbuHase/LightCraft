// ========================================
// LightCraft - メインゲームループ
// ========================================
import * as THREE from 'three';
import { World, initMaterials, getWaterMaterial } from './world.js';
import { Player } from './player.js';
import { BlockType, HOTBAR_BLOCKS, BLOCK_NAMES, getBlockCSSColor, getBlockRGB } from './blocks.js';
import { getBlockPreviewURL } from './textures.js';
import { spawnBreakParticles, updateParticles } from './particles.js';

// ========================================
// DOM要素
// ========================================
const canvas = document.getElementById('game-canvas');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const loadingScreen = document.getElementById('loading-screen');
const loadingBar = document.getElementById('loading-bar');
const hud = document.getElementById('hud');
const hotbarEl = document.getElementById('hotbar');
const coordsEl = document.getElementById('coordinates');
const fpsEl = document.getElementById('fps-counter');
const viewModeEl = document.getElementById('view-mode');

// インベントリDOM
const inventoryScreen = document.getElementById('inventory-screen');
const inventoryGrid = document.getElementById('inventory-grid');
const inventoryHotbar = document.getElementById('inventory-hotbar');
const heldBlockEl = document.getElementById('held-block');

// ========================================
// Three.js セットアップ
// ========================================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x87CEEB);
renderer.shadowMap.enabled = false;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x87CEEB, 40, 120);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 200);

// ========================================
// ライティング
// ========================================
const ambientLight = new THREE.AmbientLight(0x8899aa, 0.7);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xFFEECC, 1.2);
sunLight.position.set(50, 100, 30);
scene.add(sunLight);

const hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x556B2F, 0.4);
scene.add(hemiLight);

// ========================================
// スカイボックス
// ========================================
function createSky() {
    const skyGeo = new THREE.SphereGeometry(180, 32, 15);
    const skyMat = new THREE.ShaderMaterial({
        uniforms: {
            topColor:    { value: new THREE.Color(0x0077ff) },
            bottomColor: { value: new THREE.Color(0x87CEEB) },
            offset:      { value: 20 },
            exponent:    { value: 0.6 },
        },
        vertexShader: `
            varying vec3 vWorldPosition;
            void main() {
                vec4 worldPosition = modelMatrix * vec4(position, 1.0);
                vWorldPosition = worldPosition.xyz;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 topColor;
            uniform vec3 bottomColor;
            uniform float offset;
            uniform float exponent;
            varying vec3 vWorldPosition;
            void main() {
                float h = normalize(vWorldPosition + offset).y;
                gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
            }
        `,
        side: THREE.BackSide,
    });
    return new THREE.Mesh(skyGeo, skyMat);
}

const sky = createSky();
scene.add(sky);

// ========================================
// ブロック選択ハイライト
// ========================================
const highlightGeo = new THREE.BoxGeometry(1.005, 1.005, 1.005);
const highlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.6,
});
const highlightMesh = new THREE.Mesh(highlightGeo, highlightMat);
highlightMesh.visible = false;
scene.add(highlightMesh);

// ========================================
// マテリアル初期化（テクスチャアトラス生成）
// ========================================
initMaterials();

// ========================================
// ワールド & プレイヤー
// ========================================
const world = new World();
const player = new Player(camera, world);

// プレイヤーモデルをシーンに追加
const playerModel = player.createPlayerModel();
scene.add(playerModel);

// ========================================
// ゲーム状態
// ========================================
let gameStarted = false;
let selectedSlot = 0;
let inventoryOpen = false;
let heldBlock = null; // インベントリで持ち上げ中のブロック

// カスタマイズ可能なホットバー（デフォルト9スロット）
const hotbarSlots = [
    BlockType.GRASS,
    BlockType.DIRT,
    BlockType.STONE,
    BlockType.COBBLE,
    BlockType.WOOD,
    BlockType.PLANKS,
    BlockType.SAND,
    BlockType.GLASS,
    BlockType.BRICK,
];

// ========================================
// ホットバーUI（ゲーム中の9スロット表示）
// ========================================
function blockBgStyle(bt) {
    const url = getBlockPreviewURL(bt);
    if (url) return `background-image:url(${url});background-size:cover;image-rendering:pixelated;`;
    return `background:${getBlockCSSColor(bt)};`;
}
function buildHotbar() {
    hotbarEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const blockType = hotbarSlots[i];
        const isActive = i === selectedSlot;
        const slot = document.createElement('div');
        slot.className = `hotbar-slot ${isActive ? 'active' : ''}`;
        slot.innerHTML = `
            <span class="hotbar-key">${i + 1}</span>
            <div class="hotbar-block" style="${blockBgStyle(blockType)}"></div>
            <span class="hotbar-name">${isActive ? (BLOCK_NAMES[blockType] || '') : ''}</span>
        `;
        hotbarEl.appendChild(slot);
    }
}

// ========================================
// インベントリUI
// ========================================
function buildInventoryUI() {
    // ブロックグリッド
    inventoryGrid.innerHTML = '';
    HOTBAR_BLOCKS.forEach((blockType) => {
        const item = document.createElement('div');
        item.className = 'inv-item';
        item.dataset.name = BLOCK_NAMES[blockType] || '';
        if (heldBlock === blockType) item.classList.add('inv-selected');

        item.innerHTML = `
            <div class="inv-block" style="${blockBgStyle(blockType)}"></div>
            <span class="inv-name">${BLOCK_NAMES[blockType] || ''}</span>
        `;

        item.addEventListener('click', () => {
            pickUpBlock(blockType);
        });

        inventoryGrid.appendChild(item);
    });

    // ホットバースロット
    inventoryHotbar.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        const blockType = hotbarSlots[i];
        const slot = document.createElement('div');
        slot.className = 'inv-hotbar-slot';
        if (i === selectedSlot) slot.classList.add('inv-slot-active');

        slot.innerHTML = `
            <span class="inv-slot-key">${i + 1}</span>
            <div class="inv-slot-block" style="${blockBgStyle(blockType)}"></div>
        `;

        slot.addEventListener('click', () => {
            if (heldBlock !== null) {
                // 持ち上げ中のブロックをスロットに配置
                hotbarSlots[i] = heldBlock;
                dropHeldBlock();
                buildInventoryUI();
                buildHotbar();
            } else {
                // スロットを選択
                selectedSlot = i;
                buildInventoryUI();
                buildHotbar();
            }
        });

        inventoryHotbar.appendChild(slot);
    }
}

function pickUpBlock(blockType) {
    heldBlock = blockType;
    const url = getBlockPreviewURL(blockType);
    if (url) { heldBlockEl.style.backgroundImage = `url(${url})`; heldBlockEl.style.backgroundSize = 'cover'; heldBlockEl.style.imageRendering = 'pixelated'; }
    else { heldBlockEl.style.background = getBlockCSSColor(blockType); }
    heldBlockEl.classList.remove('hidden');
    // グリッドの選択状態を更新
    inventoryGrid.querySelectorAll('.inv-item').forEach(el => {
        el.classList.toggle('inv-selected', el.dataset.name === BLOCK_NAMES[blockType]);
    });
    // ホットバースロットをターゲットモードに
    inventoryHotbar.querySelectorAll('.inv-hotbar-slot').forEach(el => {
        el.classList.add('inv-slot-target');
    });
}

function dropHeldBlock() {
    heldBlock = null;
    heldBlockEl.classList.add('hidden');
    inventoryHotbar.querySelectorAll('.inv-hotbar-slot').forEach(el => {
        el.classList.remove('inv-slot-target');
    });
}

// ========================================
// インベントリ開閉
// ========================================
function openInventory() {
    inventoryOpen = true;
    document.exitPointerLock();
    player.setLocked(false);
    inventoryScreen.classList.remove('hidden');
    pauseScreen.classList.add('hidden');
    buildInventoryUI();
}

function closeInventory(relock = true) {
    inventoryOpen = false;
    inventoryScreen.classList.add('hidden');
    dropHeldBlock();
    if (relock) {
        requestPointerLock();
    }
}

// マウス追従（持ち上げブロック）
document.addEventListener('mousemove', (e) => {
    if (heldBlock !== null) {
        heldBlockEl.style.left = e.clientX + 'px';
        heldBlockEl.style.top = e.clientY + 'px';
    }
});

// インベントリ背景クリックでブロックドロップ
inventoryScreen.querySelector('.inventory-overlay').addEventListener('click', () => {
    if (heldBlock !== null) {
        dropHeldBlock();
        buildInventoryUI();
    }
});

// 右クリックでドロップキャンセル
inventoryScreen.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (heldBlock !== null) {
        dropHeldBlock();
        buildInventoryUI();
    }
});

// ========================================
// イベントハンドラ
// ========================================

// ポインターロック
function requestPointerLock() {
    canvas.requestPointerLock();
}

document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    player.setLocked(locked);
    if (locked) {
        pauseScreen.classList.add('hidden');
        // ポインターロック取得時にインベントリ閉じる
        if (inventoryOpen) {
            inventoryOpen = false;
            inventoryScreen.classList.add('hidden');
            dropHeldBlock();
        }
    } else if (gameStarted && !inventoryOpen) {
        pauseScreen.classList.remove('hidden');
    }
});

// スタート画面クリック
startScreen.addEventListener('click', async () => {
    if (gameStarted) return;

    startScreen.classList.add('hidden');
    loadingScreen.classList.remove('hidden');

    // ワールド生成
    await world.generateInitial(0, 0, scene, (progress) => {
        loadingBar.style.width = `${Math.floor(progress * 100)}%`;
    });

    // プレイヤースポーン
    player.spawn(8, 8);

    loadingScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    buildHotbar();
    gameStarted = true;

    requestPointerLock();
});

// ポーズ画面クリック
pauseScreen.addEventListener('click', () => {
    requestPointerLock();
});

// マウスクリック（ブロック操作）
canvas.addEventListener('mousedown', (e) => {
    if (!player.isLocked) return;

    if (e.button === 0) {
        const target = player.targetBlock;
        if (target && player.breakBlock()) {
            // パーティクルエフェクト
            const rgb = getBlockRGB(target.type);
            const color = new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
            spawnBreakParticles(scene, target.x, target.y, target.z, color);
            // 水流シミュレーション
            world.propagateWater(target.x, target.y, target.z);
            world.update(player.position.x, player.position.z, scene);
        }
    } else if (e.button === 2) {
        const blockType = hotbarSlots[selectedSlot];
        if (player.placeBlock(blockType)) {
            world.update(player.position.x, player.position.z, scene);
        }
    }
});

// 右クリックメニュー抑制
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// キーボードイベント
document.addEventListener('keydown', (e) => {
    // E: インベントリ開閉
    if (e.code === 'KeyE') {
        if (inventoryOpen) {
            closeInventory(true);
        } else if (player.isLocked) {
            openInventory();
        }
        return;
    }

    // Escape: インベントリ閉じる（ポーズ画面へ）
    if (e.code === 'Escape' && inventoryOpen) {
        closeInventory(false);
        pauseScreen.classList.remove('hidden');
        return;
    }

    // 以下はインベントリ閉じている時のみ
    if (inventoryOpen) return;

    // 1-9: スロット選択
    const num = parseInt(e.key);
    if (num >= 1 && num <= 9) {
        selectedSlot = num - 1;
        buildHotbar();
    }

    // F5: 視点切り替え
    if (e.code === 'F5') {
        e.preventDefault();
        const isTP = player.toggleViewMode();
        if (viewModeEl) {
            viewModeEl.textContent = isTP ? '三人称視点' : '一人称視点';
            viewModeEl.classList.remove('view-mode-fade');
            void viewModeEl.offsetWidth;
            viewModeEl.classList.add('view-mode-fade');
        }
    }
});

// スロット選択（ホイール）
canvas.addEventListener('wheel', (e) => {
    if (!player.isLocked) return;
    e.preventDefault();
    if (e.deltaY > 0) {
        selectedSlot = (selectedSlot + 1) % 9;
    } else {
        selectedSlot = (selectedSlot - 1 + 9) % 9;
    }
    buildHotbar();
}, { passive: false });

// リサイズ
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ========================================
// ゲームループ
// ========================================
let lastTime = performance.now();
let frameCount = 0;
let fpsTimer = 0;
let currentFps = 0;
let chunkUpdateTimer = 0;

function gameLoop(now) {
    requestAnimationFrame(gameLoop);

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (!gameStarted) return;

    // プレイヤー更新
    player.update(dt);

    // パーティクル更新
    updateParticles(scene, dt);

    // チャンク更新（定期的に）
    chunkUpdateTimer += dt;
    if (chunkUpdateTimer > 0.5) {
        chunkUpdateTimer = 0;
        world.update(player.position.x, player.position.z, scene);
    }

    // ブロックハイライト
    if (player.targetBlock) {
        highlightMesh.visible = true;
        highlightMesh.position.set(
            player.targetBlock.x + 0.5,
            player.targetBlock.y + 0.5,
            player.targetBlock.z + 0.5
        );
    } else {
        highlightMesh.visible = false;
    }

    // スカイドームをカメラに追従
    sky.position.copy(camera.position);

    // 水アニメーション
    const wm = getWaterMaterial();
    if (wm) {
        wm.opacity = 0.45 + Math.sin(now * 0.001) * 0.08;
    }

    // レンダリング
    renderer.render(scene, camera);

    // UI更新
    const px = player.position.x.toFixed(1);
    const py = player.position.y.toFixed(1);
    const pz = player.position.z.toFixed(1);
    coordsEl.textContent = `X: ${px}  Y: ${py}  Z: ${pz}${player.flyingMode ? '  ✈️ 飛行中' : ''}`;

    // FPS計算
    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 1) {
        currentFps = Math.round(frameCount / fpsTimer);
        fpsEl.textContent = `${currentFps} FPS`;
        frameCount = 0;
        fpsTimer = 0;
    }
}

requestAnimationFrame(gameLoop);
