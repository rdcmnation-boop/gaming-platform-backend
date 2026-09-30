import Anthropic from '@anthropic-ai/sdk';

export class JarvisAI {
  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
    this.model = 'claude-3-5-sonnet-20241022';
    this.gameHistory = [];
  }

  /**
   * Jarvis provides game narration and event commentary
   */
  async narrateGameEvent(gameState, event) {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 150,
        messages: [{
          role: 'user',
          content: `You are Jarvis, the AI host of an epic Pac-Man tournament.

Current Game State:
- Score: ${gameState.score}
- Remaining Pellets: ${gameState.pelletsRemaining}
- Lives: ${gameState.lives}
- Current Position: ${gameState.pacmanPos}

Event: ${event}

Provide a dramatic, entertaining 1-2 sentence commentary on this event. Keep it concise and exciting.`
        }]
      });

      return response.content[0].text;
    } catch (error) {
      console.error('Jarvis narration error:', error);
      return `Jarvis: ${event} has occurred in the arena!`;
    }
  }

  /**
   * Jarvis analyzes game results and provides insights
   */
  async analyzeGameResult(gameResult) {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 200,
        messages: [{
          role: 'user',
          content: `As Jarvis AI, analyze this Pac-Man game result:

Player: ${gameResult.playerName}
Score: ${gameResult.score}
Survived Levels: ${gameResult.levels}
Time Played: ${gameResult.duration}s
Strategy: ${gameResult.strategy || 'Aggressive'}

Provide a brief assessment of the player's performance and one suggestion for improvement.`
        }]
      });

      return response.content[0].text;
    } catch (error) {
      console.error('Jarvis analysis error:', error);
      return 'Jarvis: Interesting performance. Keep practicing, warrior.';
    }
  }

  /**
   * Jarvis generates dynamic game challenges
   */
  async generateGameChallenge(difficulty = 'medium') {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: `Create a unique Pac-Man game challenge for ${difficulty} difficulty level.

Format: Challenge Name and specific rules/twists (e.g., "Ghost Speed Boost", "Pellet Drought", etc)
Keep it to 1 sentence.`
        }]
      });

      return response.content[0].text;
    } catch (error) {
      console.error('Challenge generation error:', error);
      return 'Standard Pac-Man Match';
    }
  }

  /**
   * Store game event for tournament history
   */
  recordGameEvent(event) {
    this.gameHistory.push({
      timestamp: new Date(),
      event
    });
  }

  /**
   * Get tournament statistics
   */
  getTournamentStats() {
    return {
      gamesRecorded: this.gameHistory.length,
      eventHistory: this.gameHistory.slice(-10)
    };
  }
}
