import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { JarvisAI } from './jarvis/JarvisAI.js';
import { PacManGameEngine } from './games/PacManGameEngine.js';
import { AIAgentManager } from './agents/AIAgentManager.js';
import gameRoutes from './routes/gameRoutes.js';
import agentRoutes from './routes/agentRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize AI Systems
const jarvis = new JarvisAI();
const pacManEngine = new PacManGameEngine();
const agentManager = new AIAgentManager();

// Make them available to routes
app.locals.jarvis = jarvis;
app.locals.pacManEngine = pacManEngine;
app.locals.agentManager = agentManager;

// Routes
app.use('/api/games', gameRoutes);
app.use('/api/agents', agentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'Jarvis AI Gaming Backend Online', timestamp: new Date() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🤖 Jarvis AI Gaming Backend running on port ${PORT}`);
  console.log(`👾 Pac-Man Game Engine initialized`);
  console.log(`🧠 AI Agent Manager ready`);
});

export default app;
