// LightCraft - ブロック破壊パーティクルエフェクト
import * as THREE from 'three';

const particles = [];
const LIFETIME = 0.65;
const GRAV = -18;
const COUNT = 10;

const sharedGeo = new THREE.BoxGeometry(1, 1, 1);

export function spawnBreakParticles(scene, bx, by, bz, color) {
    for (let i = 0; i < COUNT; i++) {
        const size = 0.06 + Math.random() * 0.09;
        // 色にわずかなバリエーション
        const variation = 0.85 + Math.random() * 0.3;
        const c = new THREE.Color(
            Math.min(1, color.r * variation),
            Math.min(1, color.g * variation),
            Math.min(1, color.b * variation)
        );
        const mat = new THREE.MeshLambertMaterial({ color: c });
        const mesh = new THREE.Mesh(sharedGeo, mat);

        mesh.scale.setScalar(size);
        mesh.position.set(
            bx + 0.2 + Math.random() * 0.6,
            by + 0.2 + Math.random() * 0.6,
            bz + 0.2 + Math.random() * 0.6
        );
        mesh.rotation.set(
            Math.random() * Math.PI,
            Math.random() * Math.PI,
            Math.random() * Math.PI
        );

        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 3.5,
            Math.random() * 2.5 + 1.5,
            (Math.random() - 0.5) * 3.5
        );
        const rotVel = new THREE.Vector3(
            (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 12,
            (Math.random() - 0.5) * 12
        );

        scene.add(mesh);
        particles.push({ mesh, vel, rotVel, life: LIFETIME, maxLife: LIFETIME });
    }
}

export function updateParticles(scene, dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;

        if (p.life <= 0) {
            scene.remove(p.mesh);
            p.mesh.material.dispose();
            particles.splice(i, 1);
            continue;
        }

        // 物理更新
        p.vel.y += GRAV * dt;
        p.mesh.position.x += p.vel.x * dt;
        p.mesh.position.y += p.vel.y * dt;
        p.mesh.position.z += p.vel.z * dt;

        // 回転
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;

        // 縮小 + フェード
        const t = p.life / p.maxLife;
        p.mesh.scale.setScalar(p.mesh.scale.x > 0.01 ? p.mesh.scale.x * (0.95 + t * 0.05) : 0);
        p.mesh.material.opacity = t;
        p.mesh.material.transparent = t < 0.8;
    }
}
