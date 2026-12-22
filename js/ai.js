// ============================================================
// ANIME MULTIVERSE CLASH 3D — Smart Anime Fighting AI Bot
// Supports Multi-Form F-Key Evolution (SSJ1-4, Gears, Kurama!)
// ============================================================
window.AnimeArena = window.AnimeArena || {};

class BotAI {
  constructor() {
    this.thinkTimer = 0;
    this.strafeDir = 1;
    this.blockTimer = 0;
    this.difficulty = 'normal';
  }

  setDifficulty(diff) {
    this.difficulty = diff || 'normal';
  }

  update(bot, enemy, dt, combat) {
    if (!bot || !enemy || bot.hp <= 0 || enemy.hp <= 0) return;
    if (bot.stunTimer > 0) return;

    this.thinkTimer -= dt;
    this.blockTimer = Math.max(0, this.blockTimer - dt);

    const form = window.AnimeArena.getFighterFormData(bot.charId, bot.formIndex);
    const toEnemy = new THREE.Vector3().subVectors(enemy.pos, bot.pos);
    const dist = Math.hypot(toEnemy.x, toEnemy.z);
    const dirX = dist > 0.01 ? toEnemy.x / dist : 0;
    const dirZ = dist > 0.01 ? toEnemy.z / dist : 1;

    bot.yaw = Math.atan2(dirX, dirZ);

    const reaction = this.difficulty === 'hard' ? 0.22 : (this.difficulty === 'easy' ? 0.65 : 0.36);
    const skillChance = this.difficulty === 'hard' ? 0.64 : (this.difficulty === 'easy' ? 0.25 : 0.44);

    if ((enemy.anim === 'cast_beam' || enemy.anim === 'ultimate') && this.blockTimer <= 0 && Math.random() < (this.difficulty === 'hard' ? 0.14 : 0.05)) {
      this.blockTimer = 0.72;
    }
    bot.blocking = this.blockTimer > 0;
    if (bot.blocking) {
      bot.anim = 'idle';
      return;
    }

    const speed = bot.config.stats.speed * (form.speedMult || 1.0) * (this.difficulty === 'easy' ? 0.8 : 0.96);
    let moveX = 0, moveZ = 0;
    if (dist > 5.8) { moveX = dirX; moveZ = dirZ; }
    else if (dist < 3.0) { moveX = -dirX * 0.4; moveZ = -dirZ * 0.4; }

    moveX += -dirZ * this.strafeDir * 0.55;
    moveZ += dirX * this.strafeDir * 0.55;

    const mag = Math.hypot(moveX, moveZ);
    if (mag > 0.05) {
      bot.pos.x += (moveX / mag) * speed * dt;
      bot.pos.z += (moveZ / mag) * speed * dt;
      if (bot.animTimer <= 0) bot.anim = 'run';
    } else if (bot.animTimer <= 0) {
      bot.anim = 'idle';
    }

    if (this.thinkTimer > 0) return;
    this.thinkTimer = reaction + Math.random() * 0.24;

    if (Math.random() < 0.35) this.strafeDir *= -1;
    if (bot.onGround && Math.random() < 0.14) {
      bot.vel.y = bot.config.stats.jumpForce;
      bot.onGround = false;
    }

    // Priority 0: Evolve form [F] OR Jin-Woo Summon Igris/Beru [F] when >= 50 energy!
    const canFormF = bot.config.forms && bot.formIndex < bot.config.forms.length - 1;
    const canShadowF = bot.config.fAbility === 'summon_shadow_commander';
    if ((canFormF || canShadowF) && bot.energy >= 50 && Math.random() < (this.difficulty === 'easy' ? 0.22 : 0.5)) {
      combat.transformFighter(bot, false);
      return;
    }

    // Priority 1: Ultimate [6]
    const ult = form.skills[5];
    if (ult && bot.energy >= ult.energyCost && bot.cooldowns[6] <= 0 && Math.random() < skillChance) {
      combat.triggerSkill(bot, enemy, 6);
      return;
    }

    // Priority 2: Close range Melee [5] or Close Skills
    if (dist <= 5.6) {
      if (Math.random() < 0.62) {
        combat.triggerSkill(bot, enemy, 5);
      } else {
        const closeSlots = [1, 4, 2].filter((s) => bot.cooldowns[s] <= 0 && bot.energy >= form.skills[s - 1].energyCost);
        if (closeSlots.length) combat.triggerSkill(bot, enemy, closeSlots[Math.floor(Math.random() * closeSlots.length)]);
        else combat.triggerSkill(bot, enemy, 5);
      }
      return;
    }

    // Priority 3: Mid/Long range Skills [1..4]
    if (Math.random() < skillChance) {
      const ready = [1, 2, 3, 4].filter((s) => bot.cooldowns[s] <= 0 && bot.energy >= form.skills[s - 1].energyCost);
      if (ready.length) {
        combat.triggerSkill(bot, enemy, ready[Math.floor(Math.random() * ready.length)]);
      }
    }
  }
}

window.AnimeArena.BotAI = BotAI;
