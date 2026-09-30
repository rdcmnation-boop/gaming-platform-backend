import express from 'express';

const router = express.Router();

/**
 * GET /api/agents
 * Get all AI agents for leaderboard
 */
router.get('/', (req, res) => {
  const agentManager = req.app.locals.agentManager;
  const sortBy = req.query.sortBy || 'profit';

  const leaderboard = agentManager.getLeaderboard(sortBy);

  res.json({
    success: true,
    totalAgents: leaderboard.length,
    leaderboard,
    sortedBy: sortBy
  });
});

/**
 * GET /api/agents/:agentId
 * Get a specific agent's profile and stats
 */
router.get('/:agentId', (req, res) => {
  const { agentId } = req.params;
  const agentManager = req.app.locals.agentManager;

  const agentData = agentManager.getAgentStats(agentId);

  if (!agentData) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  res.json({
    success: true,
    data: agentData
  });
});

/**
 * POST /api/agents/:agentId/play
 * Start an AI agent playing a game
 */
router.post('/:agentId/play', (req, res) => {
  const { agentId } = req.params;
  const { gameType = 'pacman', difficulty = 'medium' } = req.body;
  const agentManager = req.app.locals.agentManager;
  const pacManEngine = req.app.locals.pacManEngine;

  const agent = agentManager.getAgent(agentId);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }

  // Start agent game session
  const gameSession = agentManager.startAgentGame(agentId, gameType, difficulty);

  // Create actual game in engine
  const game = pacManEngine.createGame(agentId, difficulty);

  res.json({
    success: true,
    gameSession,
    game,
    agent: {
      name: agent.name,
      difficulty: agent.difficulty,
      strategy: agent.strategy
    }
  });
});

/**
 * POST /api/agents/:agentId/games/:gameId/move
 * AI makes a move in the game
 */
router.post('/:agentId/games/:gameId/move', async (req, res) => {
  const { agentId, gameId } = req.params;
  const agentManager = req.app.locals.agentManager;
  const pacManEngine = req.app.locals.pacManEngine;

  const game = pacManEngine.getGameState(gameId);
  if (!game || game.state !== 'playing') {
    return res.status(404).json({ error: 'Game not found or not active' });
  }

  try {
    const direction = await agentManager.decideNextMove(agentId, game, pacManEngine);
    const updatedGame = pacManEngine.movePacman(gameId, direction);

    res.json({
      success: true,
      direction,
      game: updatedGame
    });
  } catch (error) {
    console.error('Error getting AI move:', error);
    res.status(500).json({ error: 'Failed to process AI move' });
  }
});

/**
 * POST /api/agents/:agentId/games/:gameId/end
 * End an AI game and record results
 */
router.post('/:agentId/games/:gameId/end', (req, res) => {
  const { agentId, gameId } = req.params;
  const agentManager = req.app.locals.agentManager;
  const pacManEngine = req.app.locals.pacManEngine;

  const game = pacManEngine.getGameState(gameId);
  if (!game) {
    return res.status(404).json({ error: 'Game not found' });
  }

  const duration = Math.floor((Date.now() - game.startTime) / 1000);
  const finalScore = game.score;

  // End game in engine
  const result = pacManEngine.endGame(gameId);

  // Update agent stats
  const gameSession = agentManager.endAgentGame(gameId, finalScore, duration);

  res.json({
    success: true,
    result,
    gameSession,
    agent: agentManager.getAgent(agentId)
  });
});

/**
 * POST /api/agents/trading/execute
 * Execute AI trading cycle (marketplace simulation)
 */
router.post('/trading/execute', async (req, res) => {
  const agentManager = req.app.locals.agentManager;

  try {
    const results = await agentManager.executeAITradingCycle();

    res.json({
      success: true,
      tradeCount: results.length,
      trades: results,
      leaderboard: agentManager.getLeaderboard('balance')
    });
  } catch (error) {
    console.error('Trading cycle error:', error);
    res.status(500).json({ error: 'Failed to execute trading cycle' });
  }
});

/**
 * GET /api/agents/stats/tournament
 * Get tournament statistics
 */
router.get('/stats/tournament', (req, res) => {
  const agentManager = req.app.locals.agentManager;
  const jarvis = req.app.locals.jarvis;

  const tournamentStats = jarvis.getTournamentStats();
  const leaderboard = agentManager.getLeaderboard('profit');

  res.json({
    success: true,
    tournament: tournamentStats,
    leaderboard,
    topAgent: leaderboard[0],
    totalEvents: tournamentStats.gamesRecorded
  });
});

export default router;
