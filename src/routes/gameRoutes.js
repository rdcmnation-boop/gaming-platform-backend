import express from 'express';

const router = express.Router();

/**
 * POST /api/games/create
 * Create a new Pac-Man game
 */
router.post('/create', (req, res) => {
  const { playerId, difficulty = 'medium' } = req.body;
  const pacManEngine = req.app.locals.pacManEngine;
  const jarvis = req.app.locals.jarvis;

  if (!playerId) {
    return res.status(400).json({ error: 'playerId is required' });
  }

  const game = pacManEngine.createGame(playerId, difficulty);

  // Jarvis narrates the start
  jarvis.recordGameEvent(`Game started: ${playerId} (${difficulty})`);

  res.json({
    success: true,
    game,
    narration: `Welcome to the arena, ${playerId}! Your ${difficulty} challenge begins now!`
  });
});

/**
 * POST /api/games/:gameId/move
 * Move Pac-Man in the specified direction
 */
router.post('/:gameId/move', (req, res) => {
  const { gameId } = req.params;
  const { direction } = req.body;
  const pacManEngine = req.app.locals.pacManEngine;
  const jarvis = req.app.locals.jarvis;

  if (!direction) {
    return res.status(400).json({ error: 'direction is required' });
  }

  const game = pacManEngine.movePacman(gameId, direction);

  if (!game) {
    return res.status(404).json({ error: 'Game not found or not active' });
  }

  // Generate narration based on game event
  let event = `${direction} move`;
  if (game.pelletsEaten > (game.moveCount - 1)) {
    event = 'Pellet collected!';
  }
  if (game.ghostsEaten > 0) {
    event = 'Ghost defeated!';
  }
  if (game.state === 'levelComplete') {
    event = 'Level completed!';
  }

  jarvis.recordGameEvent(event);

  res.json({
    success: true,
    game,
    event
  });
});

/**
 * GET /api/games/:gameId/state
 * Get current game state
 */
router.get('/:gameId/state', (req, res) => {
  const { gameId } = req.params;
  const pacManEngine = req.app.locals.pacManEngine;

  const game = pacManEngine.getGameState(gameId);

  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }

  res.json({
    success: true,
    game
  });
});

/**
 * POST /api/games/:gameId/end
 * End the game and get final score
 */
router.post('/:gameId/end', (req, res) => {
  const { gameId } = req.params;
  const pacManEngine = req.app.locals.pacManEngine;
  const jarvis = req.app.locals.jarvis;

  const result = pacManEngine.endGame(gameId);

  if (!result) {
    return res.status(404).json({ error: 'Game not found' });
  }

  // Get Jarvis analysis
  jarvis.recordGameEvent(`Game ended: ${result.playerName} - Score: ${result.score}`);

  res.json({
    success: true,
    result,
    message: `Game Over! Final Score: ${result.score}`
  });
});

/**
 * GET /api/games/recent
 * Get recent games for leaderboard
 */
router.get('/', (req, res) => {
  const pacManEngine = req.app.locals.pacManEngine;

  // Return all active games
  const games = Array.from(pacManEngine.games.values());

  res.json({
    success: true,
    totalGames: games.length,
    games: games.slice(0, 10) // Return last 10 games
  });
});

export default router;
