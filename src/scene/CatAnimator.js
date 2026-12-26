import * as THREE from 'three';
import { BOARD_TOP_Y } from './BoardBuilder.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function lerpAngle(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

/**
 * Manages all continuous feline idle animations, hover/selection reactions,
 * expressive movement/pounce/capture/promotion animations, and 3D particle bursts.
 */
export class CatAnimator {
  constructor(scene) {
    this.scene = scene;
    this.activeAnimations = [];
    this.particles = [];
    this.particleGroup = new THREE.Group();
    this.particleGroup.name = 'ParticleEffects';
    this.scene.add(this.particleGroup);

    this._sparkleGeo = new THREE.OctahedronGeometry(0.06, 0);
    this._puffGeo = new THREE.SphereGeometry(0.085, 10, 8);
  }

  /**
   * Spawns a burst of celebratory or impact particles in 3D space.
   */
  spawnBurst(origin, { count = 16, colors = [0xe8b654, 0xfbf4e6, 0xc96844], spread = 1.1, lift = 1.6, style = 'sparkle' } = {}) {
    const geo = style === 'puff' ? this._puffGeo : this._sparkleGeo;
    for (let i = 0; i < count; i++) {
      const color = colors[i % colors.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: style === 'sparkle' ? 0.45 : 0.12,
        roughness: 0.4,
        transparent: true,
        opacity: 0.95
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = (0.45 + Math.random() * 0.75) * spread;
      const vx = Math.cos(angle) * speed;
      const vz = Math.sin(angle) * speed;
      const vy = (0.55 + Math.random() * 0.85) * lift;
      const scale = 0.65 + Math.random() * 0.75;
      mesh.scale.setScalar(scale);
      this.particleGroup.add(mesh);

      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(vx, vy, vz),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 8
        ),
        age: 0,
        life: 0.65 + Math.random() * 0.45,
        gravity: style === 'puff' ? 2.4 : 3.8,
        baseScale: scale
      });
    }
  }

  /**
   * Spawns festive golden confetti floating over the board on checkmate.
   */
  spawnVictoryShower() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const origin = new THREE.Vector3(
          (Math.random() - 0.5) * 5.2,
          2.2 + Math.random() * 1.1,
          (Math.random() - 0.5) * 5.2
        );
        this.spawnBurst(origin, {
          count: 18,
          colors: [0xe6b44c, 0xd46a44, 0xfaf4e8, 0x5c8c6c],
          spread: 1.5,
          lift: 1.2,
          style: 'sparkle'
        });
      }, i * 240);
    }
  }

  /**
   * Animates a cat bounding/walking, leaping (Knight), or pouncing (Capture)
   * from its current world position to a destination world position.
   */
  animatePieceMove(piece, targetPos, options = {}) {
    const {
      isKnight = false,
      isCapture = false,
      duration = isCapture ? 0.68 : isKnight ? 0.64 : 0.52,
      onImpact = null
    } = options;

    const rig = piece.userData.catRig;
    const startPos = piece.position.clone();
    const dx = targetPos.x - startPos.x;
    const dz = targetPos.z - startPos.z;
    const dist = Math.hypot(dx, dz);
    const travelYaw = Math.atan2(dx, dz);
    const hopCount = isKnight || isCapture ? 1 : Math.max(1, Math.min(4, Math.round(dist / 1.45)));

    return new Promise((resolve) => {
      let impactTriggered = false;
      this.activeAnimations.push({
        piece,
        elapsed: 0,
        duration,
        update: (t) => {
          // Anticipation crouch wiggle for pounce captures (first 22% of clip)
          if (isCapture && t < 0.22) {
            const p = t / 0.22;
            const wiggle = Math.sin(p * Math.PI * 5) * 0.11;
            rig.visualGroup.rotation.y = lerpAngle(rig.visualGroup.rotation.y, travelYaw, 0.28);
            rig.bodyGroup.scale.set(1 + p * 0.14, 1 - p * 0.22, 1 + p * 0.12);
            rig.bodyGroup.rotation.z = wiggle;
            rig.headGroup.rotation.x = 0.22 * p;
            rig.frontLeftPaw.rotation.x = rig.leftPawRestX - 0.35 * p;
            rig.frontRightPaw.rotation.x = rig.rightPawRestX - 0.35 * p;
            return;
          }

          const moveT = isCapture ? (t - 0.22) / 0.78 : t;
          const eased = easeInOutQuad(Math.min(1, Math.max(0, moveT)));

          // Horizontal travel
          piece.position.x = THREE.MathUtils.lerp(startPos.x, targetPos.x, eased);
          piece.position.z = THREE.MathUtils.lerp(startPos.z, targetPos.z, eased);

          // Vertical feline arc / bounding hops
          let arcY = 0;
          if (isKnight) {
            arcY = Math.sin(eased * Math.PI) * 1.95;
          } else if (isCapture) {
            arcY = Math.sin(eased * Math.PI) * 1.38;
          } else {
            const hopPhase = (moveT * hopCount) % 1;
            arcY = Math.sin(hopPhase * Math.PI) * (0.42 + Math.min(0.28, dist * 0.05));
          }
          piece.position.y = BOARD_TOP_Y + arcY;

          // Face direction of travel mid-move, settle back toward opponent near the end
          const desiredYaw = moveT < 0.82 ? travelYaw : rig.baseYaw;
          rig.visualGroup.rotation.y = lerpAngle(rig.visualGroup.rotation.y, desiredYaw, 0.22);

          // Expressive body pitch, squash-and-stretch, and paddling paws
          const airborne = Math.sin(Math.min(1, moveT) * Math.PI);
          rig.bodyGroup.rotation.z = 0;
          rig.bodyGroup.rotation.x = isCapture
            ? THREE.MathUtils.lerp(0.32, -0.22, eased)
            : (0.5 - eased) * 0.34;
          rig.bodyGroup.scale.set(
            1 - airborne * 0.08,
            1 + airborne * 0.14,
            1 - airborne * 0.06
          );

          const pawWave = Math.sin(moveT * Math.PI * hopCount * 2) * 0.55;
          rig.frontLeftPaw.rotation.x = rig.leftPawRestX - 0.45 * airborne + pawWave;
          rig.frontRightPaw.rotation.x = rig.rightPawRestX - 0.45 * airborne - pawWave;

          // Trigger capture impact just as attacker lands
          if (isCapture && !impactTriggered && moveT >= 0.78) {
            impactTriggered = true;
            this.spawnBurst(
              new THREE.Vector3(targetPos.x, BOARD_TOP_Y + 0.45, targetPos.z),
              {
                count: 16,
                colors: [0xf7ead6, 0xd4714a, 0xe8b95b],
                spread: 1.15,
                lift: 1.35,
                style: 'puff'
              }
            );
            if (onImpact) onImpact();
          }
        },
        onComplete: () => {
          piece.position.set(targetPos.x, BOARD_TOP_Y, targetPos.z);
          rig.visualGroup.rotation.y = rig.baseYaw;
          rig.bodyGroup.rotation.set(0, 0, 0);
          rig.bodyGroup.scale.set(1, 1, 1);
          rig.headGroup.rotation.set(0, 0, 0);
          rig.frontLeftPaw.rotation.x = rig.leftPawRestX;
          rig.frontRightPaw.rotation.x = rig.rightPawRestX;

          // Little landing cushion bounce
          this.animateLandingSquash(piece);
          resolve();
        }
      });
    });
  }

  /**
   * Soft feline landing cushion squash & spring recovery.
   */
  animateLandingSquash(piece) {
    const rig = piece.userData.catRig;
    this.activeAnimations.push({
      piece,
      elapsed: 0,
      duration: 0.2,
      update: (t) => {
        const s = Math.sin(t * Math.PI);
        rig.bodyGroup.scale.set(1 + s * 0.1, 1 - s * 0.12, 1 + s * 0.1);
      },
      onComplete: () => {
        rig.bodyGroup.scale.set(1, 1, 1);
      }
    });
  }

  /**
   * Startled captured cat leaps with a comical spin off the board onto its sideline perch.
   */
  animateCaptureExit(piece, sidelinePos) {
    const rig = piece.userData.catRig;
    const startPos = piece.position.clone();
    const startYaw = rig.visualGroup.rotation.y;
    rig.isCaptured = true;
    rig.isSelected = false;
    rig.isHovered = false;
    rig.isInCheck = false;

    return new Promise((resolve) => {
      this.activeAnimations.push({
        piece,
        elapsed: 0,
        duration: 0.62,
        update: (t) => {
          const e = easeOutCubic(t);
          piece.position.x = THREE.MathUtils.lerp(startPos.x, sidelinePos.x, e);
          piece.position.z = THREE.MathUtils.lerp(startPos.z, sidelinePos.z, e);
          piece.position.y =
            THREE.MathUtils.lerp(startPos.y, sidelinePos.y, e) + Math.sin(t * Math.PI) * 1.7;
          rig.visualGroup.rotation.y = startYaw + t * Math.PI * 2;
          rig.bodyGroup.scale.setScalar(THREE.MathUtils.lerp(1, 0.72, e));
          rig.frontLeftPaw.rotation.x = rig.leftPawRestX - 0.8 * Math.sin(t * Math.PI);
          rig.frontRightPaw.rotation.x = rig.rightPawRestX - 0.8 * Math.sin(t * Math.PI);
        },
        onComplete: () => {
          piece.position.copy(sidelinePos);
          rig.bodyGroup.scale.setScalar(0.72);
          rig.visualGroup.rotation.y = rig.baseYaw + (piece.userData.color === 'w' ? -0.35 : 0.35);
          rig.frontLeftPaw.rotation.x = rig.leftPawRestX;
          rig.frontRightPaw.rotation.x = rig.rightPawRestX;
          resolve();
        }
      });
    });
  }

  /**
   * Joyful coronation spin & golden sparkle shower for Pawn Promotion.
   */
  animatePromotion(piece) {
    const rig = piece.userData.catRig;
    this.spawnBurst(
      new THREE.Vector3(piece.position.x, BOARD_TOP_Y + 0.75, piece.position.z),
      {
        count: 24,
        colors: [0xe8b94f, 0xfff7e2, 0xd46a44],
        spread: 1.25,
        lift: 1.9,
        style: 'sparkle'
      }
    );

    return new Promise((resolve) => {
      this.activeAnimations.push({
        piece,
        elapsed: 0,
        duration: 0.56,
        update: (t) => {
          const arc = Math.sin(t * Math.PI);
          piece.position.y = BOARD_TOP_Y + arc * 0.95;
          rig.visualGroup.rotation.y = rig.baseYaw + easeOutCubic(t) * Math.PI * 2;
          const pop = 0.4 + 0.6 * easeOutCubic(t) + arc * 0.14;
          rig.bodyGroup.scale.setScalar(pop);
        },
        onComplete: () => {
          piece.position.y = BOARD_TOP_Y;
          rig.visualGroup.rotation.y = rig.baseYaw;
          rig.bodyGroup.scale.set(1, 1, 1);
          resolve();
        }
      });
    });
  }

  /**
   * Master per-frame update: advances tweens, particles, and every cat's
   * breathing, blinking, ear twitches, tail swishes, hover/select perks,
   * check nervousness, and victory leaps.
   */
  update(delta, elapsedTime, pieces) {
    const dt = Math.min(delta, 0.05);

    // 1. Update active move/capture/promotion animations
    const animatingSet = new Set();
    for (let i = this.activeAnimations.length - 1; i >= 0; i--) {
      const anim = this.activeAnimations[i];
      anim.elapsed += dt;
      animatingSet.add(anim.piece);
      const t = Math.min(1, anim.elapsed / anim.duration);
      anim.update(t);
      if (t >= 1) {
        this.activeAnimations.splice(i, 1);
        anim.onComplete();
      }
    }

    // 2. Update 3D particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particleGroup.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.velocity.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
      const lifeRatio = 1 - p.age / p.life;
      p.mesh.scale.setScalar(p.baseScale * lifeRatio);
      p.mesh.material.opacity = lifeRatio * 0.95;
    }

    // 3. Continuous idle & reactive feline life for every cat piece
    for (const piece of pieces) {
      const rig = piece.userData?.catRig;
      if (!rig) continue;

      const phase = rig.phase;
      const isAnimating = animatingSet.has(piece);

      // Sinuous multi-segment tail wave (runs even while moving!)
      const tailSpeed = rig.isSelected ? 4.8 : rig.isHovered ? 3.8 : rig.isInCheck ? 6.2 : rig.isCaptured ? 1.1 : 2.1;
      const tailAmp = rig.isSelected ? 0.34 : rig.isHovered ? 0.25 : rig.isCaptured ? 0.08 : 0.18;
      for (let s = 0; s < rig.tailSegments.length; s++) {
        const seg = rig.tailSegments[s];
        const wave = Math.sin(elapsedTime * tailSpeed + phase - s * 0.72) * tailAmp * (1 + s * 0.22);
        seg.rotation.z = wave;
      }

      // Natural blinking eyelids
      if (elapsedTime >= rig.nextBlinkAt && rig.blinkProgress < 0) {
        rig.blinkProgress = 0;
      }
      if (rig.blinkProgress >= 0) {
        rig.blinkProgress += dt / 0.16;
        const blinkAmt = rig.blinkProgress < 0.5
          ? rig.blinkProgress * 2
          : Math.max(0, 1 - (rig.blinkProgress - 0.5) * 2);
        // -0.48*PI is open, 0.06*PI closes over the iris
        const lidRot = THREE.MathUtils.lerp(-Math.PI * 0.48, Math.PI * 0.06, blinkAmt);
        for (const lid of rig.eyelids) {
          lid.rotation.x = lidRot;
        }
        if (rig.blinkProgress >= 1) {
          rig.blinkProgress = -1;
          rig.nextBlinkAt = elapsedTime + 2.4 + Math.random() * 4.2;
          for (const lid of rig.eyelids) {
            lid.rotation.x = -Math.PI * 0.48;
          }
        }
      }

      // Occasional cute ear twitch
      if (elapsedTime >= rig.nextEarTwitchAt && rig.earTwitchProgress < 0) {
        rig.earTwitchProgress = 0;
        rig.earTwitchSide = Math.random() > 0.5 ? 1 : -1;
      }
      let leftTwitch = 0;
      let rightTwitch = 0;
      if (rig.earTwitchProgress >= 0) {
        rig.earTwitchProgress += dt / 0.24;
        const flick = Math.sin(rig.earTwitchProgress * Math.PI * 2) * 0.26 * (1 - rig.earTwitchProgress);
        if (rig.earTwitchSide < 0) leftTwitch = flick;
        else rightTwitch = flick;
        if (rig.earTwitchProgress >= 1) {
          rig.earTwitchProgress = -1;
          rig.nextEarTwitchAt = elapsedTime + 2.8 + Math.random() * 6.5;
        }
      }

      // Ear mood posture: perked up on hover/select, flattened when King is in check
      const checkFlatten = rig.isInCheck ? 0.42 : 0;
      const alertPerk = rig.isSelected || rig.isHovered ? -0.14 : 0;
      rig.leftEar.rotation.z = 0.34 + checkFlatten + alertPerk + leftTwitch;
      rig.rightEar.rotation.z = -0.34 - checkFlatten - alertPerk - rightTwitch;

      // Pawn bell gentle jingle
      if (rig.bellPivot) {
        const jingle = rig.isSelected || isAnimating ? 0.32 : 0.06;
        rig.bellPivot.rotation.z = Math.sin(elapsedTime * 5.2 + phase) * jingle;
      }

      // Skip body/root overrides if currently in a move/capture/promotion tween
      if (isAnimating) continue;

      if (rig.isCelebrating) {
        // Checkmate joyful bouncing & spinning celebration!
        const hop = Math.abs(Math.sin(elapsedTime * 5.6 + phase));
        piece.position.y = BOARD_TOP_Y + hop * 0.48;
        rig.bodyGroup.scale.set(1 - hop * 0.07, 1 + hop * 0.1, 1 - hop * 0.07);
        rig.headGroup.rotation.z = Math.sin(elapsedTime * 4.5 + phase) * 0.18;
        rig.frontLeftPaw.rotation.x = rig.leftPawRestX - hop * 0.45;
        rig.frontRightPaw.rotation.x = rig.rightPawRestX - hop * 0.45;
        continue;
      }

      if (rig.isCaptured) {
        // Sleepy gentle breathing on the parlor sideline
        const nap = Math.sin(elapsedTime * 1.4 + phase) * 0.025;
        rig.bodyGroup.scale.set(0.72 + nap, 0.72 - nap * 0.6, 0.72 + nap);
        rig.headGroup.rotation.x = 0.22 + Math.sin(elapsedTime * 1.4 + phase) * 0.04;
        rig.headGroup.rotation.y = Math.sin(elapsedTime * 0.6 + phase) * 0.08;
        continue;
      }

      // Gentle breathing expansion
      const breath = Math.sin(elapsedTime * 2.1 + phase);
      const breathScale = 1 + breath * 0.022;

      if (rig.isSelected) {
        // Excited cat ready to pounce: lively bounce & attentive tilt
        const perkBounce = Math.abs(Math.sin(elapsedTime * 4.6)) * 0.14;
        piece.position.y = BOARD_TOP_Y + 0.09 + perkBounce;
        rig.bodyGroup.scale.set(1.03, 1.0 + perkBounce * 0.35, 1.03);
        rig.headGroup.rotation.x = -0.08;
        rig.headGroup.rotation.z = Math.sin(elapsedTime * 3.1) * 0.11;
        rig.headGroup.rotation.y = lerpAngle(rig.headGroup.rotation.y, rig.lookTargetYaw, 0.14);
        rig.frontLeftPaw.rotation.x = rig.leftPawRestX - Math.abs(Math.sin(elapsedTime * 4.6)) * 0.22;
        rig.frontRightPaw.rotation.x = rig.rightPawRestX - Math.abs(Math.cos(elapsedTime * 4.6)) * 0.22;
      } else if (rig.isHovered) {
        // Curious perk-up on mouse hover
        piece.position.y = THREE.MathUtils.lerp(piece.position.y, BOARD_TOP_Y + 0.07, 0.18);
        rig.bodyGroup.scale.set(1.02, 1.04, 1.02);
        rig.headGroup.rotation.x = -0.1;
        rig.headGroup.rotation.z = 0.09 * Math.sin(elapsedTime * 2.8 + phase);
        rig.headGroup.rotation.y = lerpAngle(rig.headGroup.rotation.y, 0, 0.12);
      } else if (rig.isInCheck) {
        // Threatened King cat shivers nervously
        piece.position.y = BOARD_TOP_Y;
        rig.bodyGroup.scale.set(breathScale, 1 - breath * 0.015, breathScale);
        rig.headGroup.rotation.y = Math.sin(elapsedTime * 12) * 0.08;
        rig.headGroup.rotation.z = Math.sin(elapsedTime * 16) * 0.05;
        rig.headGroup.rotation.x = 0.1;
      } else {
        // Relaxed seated feline idle
        piece.position.y = THREE.MathUtils.lerp(piece.position.y, BOARD_TOP_Y, 0.16);
        rig.bodyGroup.scale.set(breathScale, 1 + breath * 0.016, breathScale);
        rig.headGroup.rotation.y = THREE.MathUtils.lerp(
          rig.headGroup.rotation.y,
          Math.sin(elapsedTime * 0.65 + phase) * 0.14,
          0.08
        );
        rig.headGroup.rotation.z = Math.sin(elapsedTime * 0.9 + phase * 1.3) * 0.055;
        rig.headGroup.rotation.x = Math.sin(elapsedTime * 0.75 + phase) * 0.035;
        rig.frontLeftPaw.rotation.x = THREE.MathUtils.lerp(rig.frontLeftPaw.rotation.x, rig.leftPawRestX, 0.14);
        rig.frontRightPaw.rotation.x = THREE.MathUtils.lerp(rig.frontRightPaw.rotation.x, rig.rightPawRestX, 0.14);
      }
    }
  }
}
