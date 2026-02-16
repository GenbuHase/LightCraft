// ========================================
// LightCraft - プレイヤー制御
// ========================================
import * as THREE from 'three';
import { BlockType, isSolid } from './blocks.js';
import { CHUNK_HEIGHT } from './world.js';

const GRAVITY = -28;
const JUMP_VELOCITY = 9;
const WALK_SPEED = 5.5;
const SPRINT_SPEED = 9;
const FLY_SPEED = 12;
const FLY_SPRINT_SPEED = 24;
const FLY_VERTICAL_SPEED = 8;
const DOUBLE_TAP_MS = 300;
const MOUSE_SENSITIVITY = 0.002;
const PLAYER_HEIGHT = 1.65;
const PLAYER_WIDTH = 0.3;
const REACH_DISTANCE = 6;

// 三人称カメラ設定
const TP_DISTANCE = 4.5;
const TP_HEIGHT_OFFSET = 1.2;
const TP_MIN_DIST = 1.0;

export class Player {
    constructor(camera, world) {
        this.camera = camera;
        this.world = world;

        // 位置・速度
        this.position = new THREE.Vector3(0, 40, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.onGround = false;

        // 回転
        this.pitch = 0;
        this.yaw = 0;

        // 入力状態
        this.keys = {};
        this.isLocked = false;
        this.isSprinting = false;

        // 飛行モード
        this.isFlying = false;
        this._lastSpaceTime = 0;
        this._spaceHandled = false;

        // レイキャスト
        this.raycaster = new THREE.Raycaster();
        this.raycaster.far = REACH_DISTANCE;

        // 選択中のブロック
        this.targetBlock = null;
        this.targetNormal = null;

        // 三人称視点
        this.isThirdPerson = false;
        this.playerModel = null;
        this.walkAnimTime = 0;

        this._initControls();
    }

    _initControls() {
        // キーボード
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            // ダッシュ（Ctrl）
            if (e.code === 'ControlLeft' || e.code === 'ControlRight') this.isSprinting = true;
            // Space二連打で飛行切り替え（リピートイベントは無視）
            if (e.code === 'Space' && !this._spaceHandled && !e.repeat) {
                const now = performance.now();
                if (now - this._lastSpaceTime < DOUBLE_TAP_MS) {
                    this.isFlying = !this.isFlying;
                    this.velocity.y = 0;
                    this._spaceHandled = true;
                }
                this._lastSpaceTime = now;
            }
        });
        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
            if (e.code === 'ControlLeft' || e.code === 'ControlRight') this.isSprinting = false;
            if (e.code === 'Space') this._spaceHandled = false;
        });

        // マウス移動
        document.addEventListener('mousemove', (e) => {
            if (!this.isLocked) return;
            this.yaw -= e.movementX * MOUSE_SENSITIVITY;
            this.pitch -= e.movementY * MOUSE_SENSITIVITY;
            this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
        });
    }

    setLocked(locked) {
        this.isLocked = locked;
    }

    // 視点切り替え
    toggleViewMode() {
        this.isThirdPerson = !this.isThirdPerson;
        if (this.playerModel) {
            this.playerModel.visible = this.isThirdPerson;
        }
        return this.isThirdPerson;
    }

    // 飛行モード切り替え（外部から状態取得用）
    get flyingMode() { return this.isFlying; }

    // ========================================
    // プレイヤーモデル生成
    // ========================================
    createPlayerModel() {
        const group = new THREE.Group();

        // 色定義
        const skinColor = 0xD4A574;
        const shirtColor = 0x3B82F6;
        const pantsColor = 0x4338CA;
        const shoeColor = 0x374151;
        const hairColor = 0x5C3317;

        const skinMat = new THREE.MeshLambertMaterial({ color: skinColor });
        const shirtMat = new THREE.MeshLambertMaterial({ color: shirtColor });
        const pantsMat = new THREE.MeshLambertMaterial({ color: pantsColor });
        const shoeMat = new THREE.MeshLambertMaterial({ color: shoeColor });
        const hairMat = new THREE.MeshLambertMaterial({ color: hairColor });

        // 頭（0.5 x 0.5 x 0.5）
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), skinMat);
        head.position.y = 1.6;
        head.name = 'head';
        group.add(head);

        // 髪の毛
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.52), hairMat);
        hair.position.y = 1.75;
        group.add(hair);

        // 体（0.5 x 0.7 x 0.3）
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), shirtMat);
        body.position.y = 1.1;
        group.add(body);

        // 左腕
        const leftArmPivot = new THREE.Group();
        leftArmPivot.position.set(-0.38, 1.4, 0);
        const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.25), skinMat);
        leftArm.position.y = -0.32;
        leftArmPivot.add(leftArm);
        leftArmPivot.name = 'leftArm';
        group.add(leftArmPivot);

        // 右腕
        const rightArmPivot = new THREE.Group();
        rightArmPivot.position.set(0.38, 1.4, 0);
        const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.25), skinMat);
        rightArm.position.y = -0.32;
        rightArmPivot.add(rightArm);
        rightArmPivot.name = 'rightArm';
        group.add(rightArmPivot);

        // 左脚
        const leftLegPivot = new THREE.Group();
        leftLegPivot.position.set(-0.13, 0.75, 0);
        const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.26), pantsMat);
        leftLeg.position.y = -0.2;
        const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), shoeMat);
        leftShoe.position.y = -0.52;
        leftLegPivot.add(leftLeg);
        leftLegPivot.add(leftShoe);
        leftLegPivot.name = 'leftLeg';
        group.add(leftLegPivot);

        // 右脚
        const rightLegPivot = new THREE.Group();
        rightLegPivot.position.set(0.13, 0.75, 0);
        const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.26), pantsMat);
        rightLeg.position.y = -0.2;
        const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), shoeMat);
        rightShoe.position.y = -0.52;
        rightLegPivot.add(rightLeg);
        rightLegPivot.add(rightShoe);
        rightLegPivot.name = 'rightLeg';
        group.add(rightLegPivot);

        group.visible = false; // 初期は一人称
        this.playerModel = group;
        return group;
    }

    // スポーン位置を設定
    spawn(x, z) {
        const y = this.world.getSpawnHeight(Math.floor(x), Math.floor(z));
        this.position.set(x, y + 0.1, z);
        this.velocity.set(0, 0, 0);
    }

    // ========================================
    // 物理更新（サブステップ方式）
    // ========================================
    update(dt) {
        if (!this.isLocked) return;

        // 移動入力
        const forward = new THREE.Vector3(
            -Math.sin(this.yaw),
            0,
            -Math.cos(this.yaw)
        ).normalize();
        const right = new THREE.Vector3(
            Math.cos(this.yaw),
            0,
            -Math.sin(this.yaw)
        ).normalize();

        const speed = this.isFlying
            ? (this.isSprinting ? FLY_SPRINT_SPEED : FLY_SPEED)
            : (this.isSprinting ? SPRINT_SPEED : WALK_SPEED);
        const moveDir = new THREE.Vector3(0, 0, 0);

        if (this.keys['KeyW']) moveDir.add(forward);
        if (this.keys['KeyS']) moveDir.sub(forward);
        if (this.keys['KeyD']) moveDir.add(right);
        if (this.keys['KeyA']) moveDir.sub(right);

        const isMoving = moveDir.lengthSq() > 0;
        if (isMoving) {
            moveDir.normalize().multiplyScalar(speed);
        }

        if (this.isFlying) {
            // === 飛行モード ===
            this.velocity.y = 0;
            if (this.keys['Space']) this.velocity.y = FLY_VERTICAL_SPEED;
            if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) this.velocity.y = -FLY_VERTICAL_SPEED;
            this.onGround = false;
        } else {
            // === 通常モード ===
            if (this.keys['Space'] && this.onGround) {
                this.velocity.y = JUMP_VELOCITY;
                this.onGround = false;
            }
            // 重力
            this.velocity.y += GRAVITY * dt;
            this.velocity.y = Math.max(this.velocity.y, -50);
        }

        // サブステップ
        const horizontalSpeed = Math.sqrt(moveDir.x * moveDir.x + moveDir.z * moveDir.z);
        const verticalSpeed = Math.abs(this.velocity.y);
        const maxSpeed = Math.max(horizontalSpeed, verticalSpeed);
        const MAX_STEP_DISTANCE = 0.15;
        const numSteps = Math.max(1, Math.ceil(maxSpeed * dt / MAX_STEP_DISTANCE));
        const subDt = dt / numSteps;

        for (let step = 0; step < numSteps; step++) {
            const dx = moveDir.x * subDt;
            if (dx !== 0) {
                this.position.x += dx;
                this._resolveCollisionX(dx);
            }
            const dz = moveDir.z * subDt;
            if (dz !== 0) {
                this.position.z += dz;
                this._resolveCollisionZ(dz);
            }
            const dy = this.velocity.y * subDt;
            if (dy !== 0) {
                this.position.y += dy;
                this._resolveCollisionY();
                // 飛行中に着地したら飛行解除
                if (this.isFlying && this.onGround && this.velocity.y === 0
                    && (this.keys['ShiftLeft'] || this.keys['ShiftRight'])) {
                    this.isFlying = false;
                }
            }
        }

        // 落下防止
        if (this.position.y < -10) {
            this.spawn(this.position.x, this.position.z);
        }

        // ========================================
        // カメラ更新（一人称 / 三人称）
        // ========================================
        if (this.isThirdPerson) {
            this._updateThirdPersonCamera(dt, isMoving);
        } else {
            this._updateFirstPersonCamera();
        }

        // ブロック選択更新
        this._updateTargetBlock();
    }

    // 一人称カメラ
    _updateFirstPersonCamera() {
        this.camera.position.copy(this.position);
        this.camera.position.y += PLAYER_HEIGHT;

        const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
        this.camera.quaternion.setFromEuler(euler);
    }

    // 三人称カメラ
    _updateThirdPersonCamera(dt, isMoving) {
        // 注視点（プレイヤーの上半身）
        const lookTarget = new THREE.Vector3(
            this.position.x,
            this.position.y + PLAYER_HEIGHT * 0.85,
            this.position.z
        );

        // カメラオフセット（球面座標）
        const camPitch = Math.max(-0.6, Math.min(0.9, -this.pitch * 0.6 + 0.25));
        const horizontalDist = TP_DISTANCE * Math.cos(camPitch);
        const verticalDist = TP_DISTANCE * Math.sin(camPitch) + TP_HEIGHT_OFFSET;

        const idealCamPos = new THREE.Vector3(
            lookTarget.x + Math.sin(this.yaw) * horizontalDist,
            lookTarget.y + verticalDist,
            lookTarget.z + Math.cos(this.yaw) * horizontalDist
        );

        // カメラ衝突検出（ブロックにめり込まないようにする）
        const rayDir = idealCamPos.clone().sub(lookTarget).normalize();
        const maxDist = idealCamPos.distanceTo(lookTarget);
        const step = 0.25;
        let safeDist = maxDist;

        for (let d = step; d < maxDist; d += step) {
            const point = lookTarget.clone().add(rayDir.clone().multiplyScalar(d));
            const bx = Math.floor(point.x);
            const by = Math.floor(point.y);
            const bz = Math.floor(point.z);
            if (isSolid(this.world.getBlock(bx, by, bz))) {
                safeDist = Math.max(TP_MIN_DIST, d - step);
                break;
            }
        }

        const finalCamPos = lookTarget.clone().add(rayDir.multiplyScalar(safeDist));
        this.camera.position.copy(finalCamPos);
        this.camera.lookAt(lookTarget);

        // プレイヤーモデル更新
        if (this.playerModel) {
            this.playerModel.position.copy(this.position);
            this.playerModel.rotation.y = this.yaw + Math.PI;

            // 歩行アニメーション
            if (isMoving && this.onGround) {
                const animSpeed = this.isSprinting ? 14 : 9;
                this.walkAnimTime += dt * animSpeed;
                const swing = Math.sin(this.walkAnimTime) * 0.6;

                const leftArm = this.playerModel.getObjectByName('leftArm');
                const rightArm = this.playerModel.getObjectByName('rightArm');
                const leftLeg = this.playerModel.getObjectByName('leftLeg');
                const rightLeg = this.playerModel.getObjectByName('rightLeg');

                if (leftArm) leftArm.rotation.x = swing;
                if (rightArm) rightArm.rotation.x = -swing;
                if (leftLeg) leftLeg.rotation.x = -swing * 0.8;
                if (rightLeg) rightLeg.rotation.x = swing * 0.8;
            } else {
                // 停止時はリセット
                this.walkAnimTime = 0;
                const parts = ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'];
                for (const name of parts) {
                    const part = this.playerModel.getObjectByName(name);
                    if (part) part.rotation.x = 0;
                }
            }
        }
    }

    // プレイヤーAABBの取得
    _getPlayerBounds() {
        return {
            minX: this.position.x - PLAYER_WIDTH,
            maxX: this.position.x + PLAYER_WIDTH,
            minY: this.position.y,
            maxY: this.position.y + PLAYER_HEIGHT,
            minZ: this.position.z - PLAYER_WIDTH,
            maxZ: this.position.z + PLAYER_WIDTH,
        };
    }

    // AABB衝突判定 - X軸
    _resolveCollisionX(dx) {
        const EPSILON = 0.001;
        const b = this._getPlayerBounds();

        for (let by = Math.floor(b.minY); by <= Math.floor(b.maxY); by++) {
            for (let bz = Math.floor(b.minZ); bz <= Math.floor(b.maxZ); bz++) {
                for (let bx = Math.floor(b.minX); bx <= Math.floor(b.maxX); bx++) {
                    if (!isSolid(this.world.getBlock(bx, by, bz))) continue;
                    if (dx > 0) {
                        this.position.x = bx - PLAYER_WIDTH - EPSILON;
                    } else {
                        this.position.x = bx + 1 + PLAYER_WIDTH + EPSILON;
                    }
                    return;
                }
            }
        }
    }

    // AABB衝突判定 - Z軸
    _resolveCollisionZ(dz) {
        const EPSILON = 0.001;
        const b = this._getPlayerBounds();

        for (let by = Math.floor(b.minY); by <= Math.floor(b.maxY); by++) {
            for (let bx = Math.floor(b.minX); bx <= Math.floor(b.maxX); bx++) {
                for (let bz = Math.floor(b.minZ); bz <= Math.floor(b.maxZ); bz++) {
                    if (!isSolid(this.world.getBlock(bx, by, bz))) continue;
                    if (dz > 0) {
                        this.position.z = bz - PLAYER_WIDTH - EPSILON;
                    } else {
                        this.position.z = bz + 1 + PLAYER_WIDTH + EPSILON;
                    }
                    return;
                }
            }
        }
    }

    // AABB衝突判定 - Y軸
    _resolveCollisionY() {
        const EPSILON = 0.001;
        const b = this._getPlayerBounds();
        this.onGround = false;

        for (let bx = Math.floor(b.minX); bx <= Math.floor(b.maxX); bx++) {
            for (let bz = Math.floor(b.minZ); bz <= Math.floor(b.maxZ); bz++) {
                for (let by = Math.floor(b.minY); by <= Math.floor(b.maxY); by++) {
                    if (!isSolid(this.world.getBlock(bx, by, bz))) continue;
                    if (this.velocity.y <= 0) {
                        this.position.y = by + 1 + EPSILON;
                        this.velocity.y = 0;
                        this.onGround = true;
                    } else {
                        this.position.y = by - PLAYER_HEIGHT - EPSILON;
                        this.velocity.y = 0;
                    }
                    return;
                }
            }
        }
    }

    // レイキャストでブロック選択
    _updateTargetBlock() {
        this.targetBlock = null;
        this.targetNormal = null;

        // 一人称と三人称で視線方向が異なる
        let origin, dir;
        if (this.isThirdPerson) {
            // 三人称: プレイヤーの目の位置から前方へ
            origin = this.position.clone();
            origin.y += PLAYER_HEIGHT;
            dir = new THREE.Vector3(
                -Math.sin(this.yaw) * Math.cos(this.pitch),
                Math.sin(this.pitch),
                -Math.cos(this.yaw) * Math.cos(this.pitch)
            ).normalize();
        } else {
            dir = new THREE.Vector3(0, 0, -1);
            dir.applyQuaternion(this.camera.quaternion);
            origin = this.camera.position.clone();
        }

        const step = 0.05;
        const maxSteps = REACH_DISTANCE / step;

        let prevX = null, prevY = null, prevZ = null;

        for (let i = 0; i < maxSteps; i++) {
            const point = origin.clone().add(dir.clone().multiplyScalar(i * step));
            const bx = Math.floor(point.x);
            const by = Math.floor(point.y);
            const bz = Math.floor(point.z);

            if (bx === prevX && by === prevY && bz === prevZ) continue;

            const block = this.world.getBlock(bx, by, bz);
            if (isSolid(block)) {
                this.targetBlock = { x: bx, y: by, z: bz, type: block };

                if (prevX !== null) {
                    this.targetNormal = {
                        x: prevX - bx,
                        y: prevY - by,
                        z: prevZ - bz,
                    };
                } else {
                    this.targetNormal = { x: 0, y: 1, z: 0 };
                }
                return;
            }

            prevX = bx;
            prevY = by;
            prevZ = bz;
        }
    }

    // ブロック破壊
    breakBlock() {
        if (!this.targetBlock) return false;
        const { x, y, z, type } = this.targetBlock;
        if (type === BlockType.BEDROCK) return false;
        this.world.setBlock(x, y, z, BlockType.AIR);
        return true;
    }

    // ブロック設置
    placeBlock(blockType) {
        if (!this.targetBlock || !this.targetNormal) return false;
        const px = this.targetBlock.x + this.targetNormal.x;
        const py = this.targetBlock.y + this.targetNormal.y;
        const pz = this.targetBlock.z + this.targetNormal.z;

        if (py < 0 || py >= CHUNK_HEIGHT) return false;

        // プレイヤーと重ならないか確認
        const b = this._getPlayerBounds();
        if (px + 1 > b.minX && px < b.maxX &&
            py + 1 > b.minY && py < b.maxY &&
            pz + 1 > b.minZ && pz < b.maxZ) {
            return false;
        }

        const existing = this.world.getBlock(px, py, pz);
        if (existing !== BlockType.AIR && existing !== BlockType.WATER) return false;

        this.world.setBlock(px, py, pz, blockType);
        return true;
    }
}
