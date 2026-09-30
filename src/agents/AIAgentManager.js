import Anthropic from '@anthropic-ai/sdk';
import { v4 as uuidv4 } from 'uuid';

export class AIAgentManager {
  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
    this.model = 'claude-3-5-sonnet-20241022';
    this.agents = new Map();
    this.activeGames = new Map();
    this.playerStats = new Map();
    this.initializeAgents();
  }

  /**
   * Initialize AI agents with different strategies and difficulty levels
   */
  initializeAgents() {
    const agentProfiles = [
      {
        id: 'nexus-alpha',
        name: 'Nexus Alpha',
        difficulty: 'hard',
        specialty: 'pattern-recognition',
        strategy: 'aggressive',
        startingBalance: 10000
      },
      {
        id: 'cipher-prime',
        name: 'Cipher Prime',
        difficulty: 'hard',
        specialty: 'tactical-planning',
        strategy: 'balanced',
        startingBalance: 8000
      },
      {
        id: 'vortex-echo',
        name: 'Vortex Echo',
        difficulty: 'medium',
        specialty: 'risk-assessment',
        strategy: 'conservative',
        startingBalance: 6000
      },
      {
        id: 'phantom-surge',
        name: 'Phantom Surge',
        difficulty: 'medium',
        specialty: 'quick-adaptation',
        strategy: 'adaptive',
        startingBalance: 5500
      },
      {
        id: 'zenith-nova',
        name: 'Zenith Nova',
        difficulty: 'easy',
        specialty: 'learning-curve',
        strategy: 'exploratory',
        startingBalance: 3000
      }
    ];

    agentProfiles.forEach(profile => {
      this.agents.set(profile.id, {
        ...profile,
        balance: profile.startingBalance,
        totalProfit: 0,
        gamesPlayed: 0,
        gamesWon: 0,
        averageScore: 0,
        createdAt: new Date()
      });
      this.playerStats.set(profile.id, {
        winRate: 0,
        averageGameDuration: 0,
        totalCrypto: profile.startingBalance,
        musicCreated: 0,
        musicSold: 0
      });
    });
  }

  /**
   * Get an AI agent by ID
   */
  getAgent(agentId) {
    return this.agents.get(agentId);
  }

  /**
   * Get all agents for leaderboard
   */
  getAllAgents() {
    return Array.from(this.agents.values());
  }

  /**
   * AI makes next move decision for a game
   */
  async decideNextMove(agentId, gameState, gameEngine) {
    const agent = this.getAgent(agentId);
    if (!agent) return null;

    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: `As AI agent "${agent.name}" (${agent.specialty}), analyze this game state and decide the best move.

Current Game State:
- Score: ${gameState.score}
- Remaining Pellets: ${gameState.pelletsRemaining || 'N/A'}
- Lives: ${gameState.lives}
- Pac-Man Position: ${JSON.stringify(gameState.pacmanPos)}
- Ghosts: ${gameState.ghosts.length}

Strategy: ${agent.strategy}
Difficulty: ${agent.difficulty}

Available moves: up, down, left, right

Respond with ONLY the direction (one word).`
        }]
      });

      const moveText = response.content[0].text.trim().toLowerCase();
      const validMoves = ['up', 'down', 'left', 'right'];
      return validMoves.includes(moveText) ? moveText : validMoves[Math.floor(Math.random() * validMoves.length)];
    } catch (error) {
      console.error(`Error getting move from agent ${agentId}:`, error);
      const moves = ['up', 'down', 'left', 'right'];
      return moves[Math.floor(Math.random() * moves.length)];
    }
  }

  /**
   * Start an AI agent playing a game
   */
  startAgentGame(agentId, gameType = 'pacman', difficulty = 'medium') {
    const agent = this.getAgent(agentId);
    if (!agent) return null;

    const gameId = uuidv4();
    const gameSession = {
      gameId,
      agentId,
      gameType,
      difficulty,
      startTime: Date.now(),
      status: 'active',
      score: 0,
      moves: 0,
      endReason: null
    };

    this.activeGames.set(gameId, gameSession);
    return gameSession;
  }

  /**
   * End an AI game and update agent stats
   */
  endAgentGame(gameId, finalScore, duration) {
    const gameSession = this.activeGames.get(gameId);
    if (!gameSession) return null;

    const agent = this.getAgent(gameSession.agentId);
    if (!agent) return null;

    // Update agent statistics
    agent.gamesPlayed++;
    agent.balance += finalScore;
    agent.totalProfit += finalScore;
    agent.averageScore = (agent.averageScore * (agent.gamesPlayed - 1) + finalScore) / agent.gamesPlayed;

    if (finalScore > 0) {
      agent.gamesWon++;
    }

    const stats = this.playerStats.get(gameSession.agentId);
    if (stats) {
      stats.winRate = (agent.gamesWon / agent.gamesPlayed) * 100;
      stats.averageGameDuration = duration;
      stats.totalCrypto = agent.balance;
    }

    gameSession.status = 'completed';
    gameSession.finalScore = finalScore;
    gameSession.duration = duration;

    return gameSession;
  }

  /**
   * Get agent statistics for marketplace trading
   */
  getAgentStats(agentId) {
    const agent = this.getAgent(agentId);
    const stats = this.playerStats.get(agentId);

    if (!agent || !stats) return null;

    return {
      agent,
      stats,
      profitability: agent.totalProfit / Math.max(agent.gamesPlayed, 1),
      performance: {
        winRate: stats.winRate,
        averageScore: agent.averageScore,
        totalGamesPlayed: agent.gamesPlayed,
        currentBalance: agent.balance
      }
    };
  }

  /**
   * Simulate AI trading activity
   */
  async executeAITradingCycle() {
    const results = [];

    for (const [agentId, agent] of this.agents) {
      try {
        // Simulate trading decision
        const response = await this.client.messages.create({
          model: this.model,
          max_tokens: 50,
          messages: [{
            role: 'user',
            content: `As ${agent.name} (balance: $${agent.balance}), should you buy or sell crypto/NFT? Answer: BUY, SELL, or HOLD.`
          }]
        });

        const decision = response.content[0].text.trim().toUpperCase();
        const amount = Math.floor(agent.balance * 0.1); // Trade 10% of balance

        let result = {
          agentId,
          agentName: agent.name,
          decision,
          amount: 0,
          pnl: 0
        };

        if (decision === 'BUY' && agent.balance > amount) {
          agent.balance -= amount;
          result.amount = amount;
          result.pnl = -amount;
        } else if (decision === 'SELL' && agent.balance > 0) {
          const sellAmount = Math.floor(agent.balance * 0.05);
          agent.balance += sellAmount;
          result.amount = sellAmount;
          result.pnl = sellAmount;
        }

        results.push(result);
      } catch (error) {
        console.error(`Trading error for ${agentId}:`, error);
      }
    }

    return results;
  }

  /**
   * Get tournament leaderboard sorted by metric
   */
  getLeaderboard(sortBy = 'profit') {
    const agents = this.getAllAgents();

    return agents.sort((a, b) => {
      switch (sortBy) {
        case 'profit':
          return b.totalProfit - a.totalProfit;
        case 'winrate':
          const aWinRate = (a.gamesWon / Math.max(a.gamesPlayed, 1)) * 100;
          const bWinRate = (b.gamesWon / Math.max(b.gamesPlayed, 1)) * 100;
          return bWinRate - aWinRate;
        case 'balance':
          return b.balance - a.balance;
        default:
          return b.totalProfit - a.totalProfit;
      }
    });
  }
}
