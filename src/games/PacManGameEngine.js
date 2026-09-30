import { v4 as uuidv4 } from 'uuid';

export class PacManGameEngine {
  constructor() {
    this.games = new Map();
    this.GRID_WIDTH = 19;
    this.GRID_HEIGHT = 21;
    this.PELLET_VALUE = 10;
    this.POWER_PELLET_VALUE = 50;
    this.GHOST_VALUE = 200;
  }

  /**
   * Initialize a new Pac-Man game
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
      pelletsRemaining: 240,
      powerPelletActive: false,
      powerPelletTimer: 0,
      ghostsEaten: 0,

      // Positions
      pacmanPos: { x: 9, y: 15 },
      pacmanDirection: 'left',
      nextDirection: 'left',

      // Ghosts
      ghosts: [
        { id: 'blinky', pos: { x: 9, y: 7 }, color: 'red', mode: 'chase' },
        { id: 'pinky', pos: { x: 8, y: 8 }, color: 'pink', mode: 'ambush' },
        { id: 'inky', pos: { x: 9, y: 8 }, color: 'cyan', mode: 'chase' },
        { id: 'clyde', pos: { x: 10, y: 8 }, color: 'orange', mode: 'scatter' }
      ],

      // Game stats
      startTime: Date.now(),
      pelletsEaten: 0,
      moveCount: 0,
      eventLog: []
    };

    this.games.set(gameId, game);
    return game;
  }

  /**
   * Move Pac-Man in the specified direction
   */
  movePacman(gameId, direction) {
    const game = this.games.get(gameId);
    if (!game || game.state !== 'playing') return null;

    game.nextDirection = direction;
    const newPos = this.getNewPosition(game.pacmanPos, direction);

    if (this.isValidMove(newPos)) {
      game.pacmanPos = newPos;
      game.pacmanDirection = direction;
      game.moveCount++;

      // Check pellet collision
      this.checkPelletCollision(game, newPos);

      // Update ghosts
      this.updateGhosts(game);

      // Check ghost collisions
      this.checkGhostCollisions(game);

      // Check win condition
      if (game.pelletsRemaining === 0) {
        game.state = 'levelComplete';
        game.level++;
      }
    }

    return game;
  }

  /**
   * Calculate new position based on direction
   */
  getNewPosition(pos, direction) {
    const newPos = { ...pos };

    switch (direction) {
      case 'up': newPos.y = Math.max(0, pos.y - 1); break;
      case 'down': newPos.y = Math.min(this.GRID_HEIGHT - 1, pos.y + 1); break;
      case 'left': newPos.x = Math.max(0, pos.x - 1); break;
      case 'right': newPos.x = Math.min(this.GRID_WIDTH - 1, pos.x + 1); break;
    }

    return newPos;
  }

  /**
   * Check if move is valid (not a wall)
   */
  isValidMove(pos) {
    // Define maze walls (simplified for demo)
    const walls = [
      // Top/bottom borders
      ...Array.from({length: this.GRID_WIDTH}, (_, i) => ({ x: i, y: 0 })),
      ...Array.from({length: this.GRID_WIDTH}, (_, i) => ({ x: i, y: this.GRID_HEIGHT - 1 })),
      // Left/right borders
      ...Array.from({length: this.GRID_HEIGHT}, (_, i) => ({ x: 0, y: i })),
      ...Array.from({length: this.GRID_HEIGHT}, (_, i) => ({ x: this.GRID_WIDTH - 1, y: i }))
    ];

    return !walls.some(wall => wall.x === pos.x && wall.y === pos.y);
  }

  /**
   * Check if Pac-Man collides with pellets
   */
  checkPelletCollision(game, pos) {
    // Simplified: every position has a pellet chance
    if (Math.random() < 0.7) {
      game.score += this.PELLET_VALUE;
      game.pelletsEaten++;
      game.pelletsRemaining--;
    }
  }

  /**
   * Update ghost positions and AI
   */
  updateGhosts(game) {
    game.ghosts.forEach(ghost => {
      if (game.powerPelletActive) {
        ghost.mode = 'scared';
        ghost.pos = this.moveGhostRandom(ghost.pos);
      } else {
        if (ghost.mode === 'chase') {
          ghost.pos = this.moveGhostChase(ghost.pos, game.pacmanPos);
        } else {
          ghost.pos = this.moveGhostScatter(ghost.pos, ghost.id);
        }
      }
    });
  }

  /**
   * Ghost chase AI - move towards Pac-Man
   */
  moveGhostChase(ghostPos, pacmanPos) {
    const newPos = { ...ghostPos };

    if (ghostPos.x < pacmanPos.x) newPos.x++;
    else if (ghostPos.x > pacmanPos.x) newPos.x--;

    if (ghostPos.y < pacmanPos.y) newPos.y++;
    else if (ghostPos.y > pacmanPos.y) newPos.y--;

    return this.constrainPosition(newPos);
  }

  /**
   * Ghost scatter AI - move in patrol pattern
   */
  moveGhostScatter(ghostPos, ghostId) {
    const newPos = { ...ghostPos };
    const directions = ['up', 'down', 'left', 'right'];
    const randomDir = directions[Math.floor(Math.random() * directions.length)];

    return this.getNewPosition(ghostPos, randomDir);
  }

  /**
   * Ghost random movement when scared
   */
  moveGhostRandom(ghostPos) {
    const directions = ['up', 'down', 'left', 'right'];
    const randomDir = directions[Math.floor(Math.random() * directions.length)];
    return this.getNewPosition(ghostPos, randomDir);
  }

  /**
   * Constrain position within grid
   */
  constrainPosition(pos) {
    return {
      x: Math.max(0, Math.min(this.GRID_WIDTH - 1, pos.x)),
      y: Math.max(0, Math.min(this.GRID_HEIGHT - 1, pos.y))
    };
  }

  /**
   * Check collisions between Pac-Man and ghosts
   */
  checkGhostCollisions(game) {
    game.ghosts.forEach(ghost => {
      if (ghost.pos.x === game.pacmanPos.x && ghost.pos.y === game.pacmanPos.y) {
        if (game.powerPelletActive) {
          game.score += this.GHOST_VALUE;
          game.ghostsEaten++;
          ghost.pos = { x: 9, y: 7 }; // Reset ghost
        } else {
          game.lives--;
          if (game.lives <= 0) {
            game.state = 'gameOver';
          } else {
            game.pacmanPos = { x: 9, y: 15 }; // Reset Pac-Man
          }
        }
      }
    });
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
      pelletsEaten: game.pelletsEaten,
      ghostsEaten: game.ghostsEaten,
      duration,
      difficulty: game.difficulty
    };

    game.state = 'completed';
    return result;
  }
}
