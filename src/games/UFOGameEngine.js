import { v4 as uuidv4 } from 'uuid';

export class UFOGameEngine {
  constructor() {
    this.games = new Map();
    this.GRID_WIDTH = 20;
    this.GRID_HEIGHT = 24;
    this.ASTEROID_VALUE = 50;
    this.ALIEN_VALUE = 100;
    this.SHIELD_VALUE = 75;
    this.POWER_UP_VALUE = 150;
  }

  /**
   * Initialize a new UFO game
   */
  createGame(playerId, difficulty = 'medium') {
    const gameId = uuidv4();

    const game = {
      gameId,
      playerId,
      difficulty,
      state: 'playing',
      score: 0,
      level: 1,
      lives: 3,
      health: 100,
      shieldActive: false,
      shieldTimer: 0,

      // UFO position and status
      ufoPos: { x: 10, y: 20 },
      ufoDirection: 'neutral',
      ufoSpeed: this.getSpeedForDifficulty(difficulty),

      // Enemies
      asteroids: this.generateAsteroids(8),
      aliens: this.generateAliens(3),

      // Power-ups
      powerUps: this.generatePowerUps(2),

      // Game stats
      startTime: Date.now(),
      asteroidsDestroyed: 0,
      aliensDestroyed: 0,
      moveCount: 0,
      shotsFired: 0,
      eventLog: []
    };

    this.games.set(gameId, game);
    return game;
  }

  /**
   * Get UFO speed based on difficulty
   */
  getSpeedForDifficulty(difficulty) {
    const speeds = {
      easy: 1,
      medium: 2,
      hard: 3
    };
    return speeds[difficulty] || 2;
  }

  /**
   * Generate random asteroids
   */
  generateAsteroids(count) {
    const asteroids = [];
    for (let i = 0; i < count; i++) {
      asteroids.push({
        id: `asteroid-${i}`,
        pos: {
          x: Math.floor(Math.random() * this.GRID_WIDTH),
          y: Math.floor(Math.random() * (this.GRID_HEIGHT / 2))
        },
        size: Math.floor(Math.random() * 3) + 1,
        velocity: {
          x: (Math.random() - 0.5) * 2,
          y: Math.random() + 0.5
        }
      });
    }
    return asteroids;
  }

  /**
   * Generate random aliens
   */
  generateAliens(count) {
    const aliens = [];
    const alienTypes = ['scout', 'fighter', 'boss'];

    for (let i = 0; i < count; i++) {
      aliens.push({
        id: `alien-${i}`,
        type: alienTypes[Math.floor(Math.random() * alienTypes.length)],
        pos: {
          x: Math.floor(Math.random() * this.GRID_WIDTH),
          y: Math.floor(Math.random() * (this.GRID_HEIGHT / 3))
        },
        health: Math.floor(Math.random() * 50) + 20,
        attackPattern: Math.floor(Math.random() * 3)
      });
    }
    return aliens;
  }

  /**
   * Generate power-ups
   */
  generatePowerUps(count) {
    const powerUps = [];
    const types = ['rapidFire', 'shield', 'slowTime', 'multiShot'];

    for (let i = 0; i < count; i++) {
      powerUps.push({
        id: `powerup-${i}`,
        type: types[Math.floor(Math.random() * types.length)],
        pos: {
          x: Math.floor(Math.random() * this.GRID_WIDTH),
          y: Math.floor(Math.random() * this.GRID_HEIGHT)
        },
        active: true
      });
    }
    return powerUps;
  }

  /**
   * Move UFO and handle collisions
   */
  moveUFO(gameId, direction) {
    const game = this.games.get(gameId);
    if (!game || game.state !== 'playing') return null;

    game.ufoDirection = direction;
    const newPos = this.getNewUFOPosition(game.ufoPos, direction, game.ufoSpeed);

    if (this.isValidPosition(newPos)) {
      game.ufoPos = newPos;
      game.moveCount++;

      // Update enemy positions
      this.updateEnemies(game);

      // Check collisions
      this.checkCollisions(game);

      // Check win condition
      if (game.asteroids.length === 0 && game.aliens.length === 0) {
        game.state = 'levelComplete';
        game.level++;
        game.asteroids = this.generateAsteroids(8 + game.level * 2);
        game.aliens = this.generateAliens(3 + game.level);
      }
    }

    return game;
  }

  /**
   * Calculate new UFO position
   */
  getNewUFOPosition(pos, direction, speed) {
    const newPos = { ...pos };

    switch (direction) {
      case 'up':
        newPos.y = Math.max(this.GRID_HEIGHT / 2, pos.y - speed);
        break;
      case 'down':
        newPos.y = Math.min(this.GRID_HEIGHT - 1, pos.y + speed);
        break;
      case 'left':
        newPos.x = Math.max(0, pos.x - speed);
        break;
      case 'right':
        newPos.x = Math.min(this.GRID_WIDTH - 1, pos.x + speed);
        break;
    }

    return newPos;
  }

  /**
   * Check if position is valid (no obstacles)
   */
  isValidPosition(pos) {
    return (
      pos.x >= 0 && pos.x < this.GRID_WIDTH &&
      pos.y >= 0 && pos.y < this.GRID_HEIGHT
    );
  }

  /**
   * Update enemy positions
   */
  updateEnemies(game) {
    // Update asteroids
    game.asteroids = game.asteroids.filter(asteroid => {
      asteroid.pos.x += asteroid.velocity.x;
      asteroid.pos.y += asteroid.velocity.y;
      return this.isValidPosition(asteroid.pos);
    });

    // Update aliens with basic AI
    game.aliens.forEach(alien => {
      if (alien.pos.x < game.ufoPos.x) alien.pos.x++;
      else if (alien.pos.x > game.ufoPos.x) alien.pos.x--;

      if (alien.pos.y < game.ufoPos.y - 2) alien.pos.y++;
    });
  }

  /**
   * Check collisions between UFO and asteroids/aliens
   */
  checkCollisions(game) {
    // Check asteroid collisions
    game.asteroids = game.asteroids.filter(asteroid => {
      if (this.checkDistance(game.ufoPos, asteroid.pos, 1)) {
        game.score += this.ASTEROID_VALUE;
        game.asteroidsDestroyed++;
        return false;
      }
      return true;
    });

    // Check alien collisions
    game.aliens = game.aliens.filter(alien => {
      if (this.checkDistance(game.ufoPos, alien.pos, 1.5)) {
        if (game.shieldActive) {
          game.score += this.ALIEN_VALUE;
          game.aliensDestroyed++;
          return false;
        } else {
          game.health -= 25;
          if (game.health <= 0) {
            game.lives--;
            if (game.lives <= 0) {
              game.state = 'gameOver';
            } else {
              game.health = 100;
              game.ufoPos = { x: 10, y: 20 };
            }
          }
        }
      }
      return true;
    });

    // Check power-up collisions
    game.powerUps = game.powerUps.filter(powerUp => {
      if (powerUp.active && this.checkDistance(game.ufoPos, powerUp.pos, 1)) {
        this.activatePowerUp(game, powerUp.type);
        game.score += this.POWER_UP_VALUE;
        return false;
      }
      return true;
    });
  }

  /**
   * Check distance between two points
   */
  checkDistance(pos1, pos2, range) {
    const dx = Math.abs(pos1.x - pos2.x);
    const dy = Math.abs(pos1.y - pos2.y);
    return dx <= range && dy <= range;
  }

  /**
   * Activate a power-up
   */
  activatePowerUp(game, type) {
    switch (type) {
      case 'shield':
        game.shieldActive = true;
        game.shieldTimer = 300; // 5 seconds at 60fps
        break;
      case 'rapidFire':
        game.shotsFired = Math.max(0, game.shotsFired - 5);
        break;
      case 'slowTime':
        game.ufoSpeed = Math.max(1, game.ufoSpeed - 1);
        break;
      case 'multiShot':
        game.score += 500;
        break;
    }
  }

  /**
   * Fire weapon
   */
  fireWeapon(gameId) {
    const game = this.games.get(gameId);
    if (!game || game.state !== 'playing') return null;

    game.shotsFired++;

    // Simple hitscan detection
    const target = this.findNearestEnemy(game);
    if (target) {
      game.score += target.value;
      target.hit = true;
    }

    return game;
  }

  /**
   * Find nearest enemy to fire at
   */
  findNearestEnemy(game) {
    let nearest = null;
    let minDistance = Infinity;

    game.asteroids.forEach(asteroid => {
      const distance = this.calculateDistance(game.ufoPos, asteroid.pos);
      if (distance < minDistance && distance < 5) {
        minDistance = distance;
        nearest = { ...asteroid, value: this.ASTEROID_VALUE, type: 'asteroid' };
      }
    });

    game.aliens.forEach(alien => {
      const distance = this.calculateDistance(game.ufoPos, alien.pos);
      if (distance < minDistance && distance < 8) {
        minDistance = distance;
        nearest = { ...alien, value: this.ALIEN_VALUE, type: 'alien' };
      }
    });

    return nearest;
  }

  /**
   * Calculate Euclidean distance
   */
  calculateDistance(pos1, pos2) {
    const dx = pos1.x - pos2.x;
    const dy = pos1.y - pos2.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Get current game state
   */
  getGameState(gameId) {
    return this.games.get(gameId) || null;
  }

  /**
   * End game and return final score
   */
  endGame(gameId) {
    const game = this.games.get(gameId);
    if (!game) return null;

    const duration = Math.floor((Date.now() - game.startTime) / 1000);
    const result = {
      gameId,
      playerName: game.playerId,
      score: game.score,
      level: game.level,
      asteroidsDestroyed: game.asteroidsDestroyed,
      aliensDestroyed: game.aliensDestroyed,
      shotsFired: game.shotsFired,
      duration,
      difficulty: game.difficulty
    };

    game.state = 'completed';
    return result;
  }
}
