/**
 * Système de particules magiques pour le canvas (lucioles, étoiles, éclats temporels, portails).
 * S'adapte au niveau de qualité graphique et à l'option "réduction des animations".
 */

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.quality = 'high'; // 'high' | 'medium' | 'low'
    this.reducedMotion = false;
  }

  configure({ quality = 'high', reducedMotion = false }) {
    this.quality = quality;
    this.reducedMotion = reducedMotion;
  }

  getMaxParticles() {
    if (this.reducedMotion) return 20;
    if (this.quality === 'low') return 45;
    if (this.quality === 'medium') return 90;
    return 180;
  }

  spawnAmbient(x, y, color, type = 'firefly') {
    if (this.reducedMotion && Math.random() > 0.25) return;
    if (this.particles.length >= this.getMaxParticles()) return;

    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 22,
      vy: type === 'leaf' ? 18 + Math.random() * 20 : -10 - Math.random() * 18,
      size: type === 'firefly' ? 2 + Math.random() * 3 : 3 + Math.random() * 3,
      alpha: 0,
      maxAlpha: 0.45 + Math.random() * 0.45,
      life: 0,
      maxLife: 2.5 + Math.random() * 2.5,
      color,
      type,
    });
  }

  burst(x, y, color, count = 18) {
    const actualCount = this.reducedMotion
      ? Math.min(4, count)
      : this.quality === 'low'
      ? Math.ceil(count * 0.5)
      : count;

    for (let i = 0; i < actualCount; i++) {
      if (this.particles.length >= this.getMaxParticles() + 40) break;
      const angle = (Math.PI * 2 * i) / actualCount + Math.random() * 0.4;
      const speed = 60 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 3 + Math.random() * 4.5,
        alpha: 1,
        maxAlpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        color,
        type: 'spark',
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'spark') {
        p.vy += 240 * dt;
        p.alpha = (1 - t) * p.maxAlpha;
      } else {
        p.alpha = Math.sin(t * Math.PI) * p.maxAlpha;
      }
    }
  }

  draw(ctx, camX = 0, camY = 0) {
    ctx.save();
    for (const p of this.particles) {
      const sx = p.x - camX;
      const sy = p.y - camY;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.type === 'firefly' ? 10 : 6;
      ctx.beginPath();
      if (p.type === 'spark') {
        // Petite étoile à 4 branches
        const r = p.size;
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
        ctx.lineTo(sx - r, sy);
        ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
        ctx.closePath();
      } else {
        ctx.arc(sx, sy, p.size, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }
}
