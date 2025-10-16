const pool = require('../config/database');

// Define the questions for each parameter
const QUESTIONS = {
  game_type: "What game type are you playing? (e.g., No-Limit Hold'em, Pot-Limit Omaha, etc.)",
  game_format: "Is this a cash game or tournament?",
  stakes: "What are the stakes? (e.g., $1/$2, $5/$10, etc.)",
  play_mode: "Are you playing live or online?",
  position: "What was your position? (e.g., UTG, MP, CO, BTN, SB, BB)",
  stack_size: "What was your stack size? (You can give it in big blinds or exact amount)",
  hole_cards: "What were your hole cards?",
  decision_point: "What's the decision you're unsure about? (e.g., Should I have folded pre-flop? Did I bet too much on the turn?)"
};

// Order of questions to ask
const QUESTION_ORDER = [
  'game_type',
  'game_format', 
  'stakes',
  'play_mode',
  'position',
  'stack_size',
  'hole_cards',
  'decision_point'
];

/**
 * Get or create hand review context for a conversation
 */
const getOrCreateContext = async (conversationId, client = null) => {
  try {
    const db = client || pool;
    
    // Try to get existing context
    const result = await db.query(
      'SELECT * FROM hand_review_context WHERE conversation_id = $1',
      [conversationId]
    );
    
    if (result.rows.length > 0) {
      return result.rows[0];
    }
    
    // Create new context if it doesn't exist
    const insertResult = await db.query(
      'INSERT INTO hand_review_context (conversation_id) VALUES ($1) RETURNING *',
      [conversationId]
    );
    
    return insertResult.rows[0];
  } catch (error) {
    console.error('Error in getOrCreateContext:', error);
    throw error;
  }
};

/**
 * Update hand review context
 */
const updateContext = async (conversationId, updates, client = null) => {
  try {
    const db = client || pool;
    const fields = Object.keys(updates);
    const values = Object.values(updates);
    
    // Build SET clause with $1, $2, etc.
    const setClause = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
    const query = `
      UPDATE hand_review_context 
      SET ${setClause}, updated_at = CURRENT_TIMESTAMP 
      WHERE conversation_id = $${fields.length + 1}
    `;
    
    await db.query(query, [...values, conversationId]);
  } catch (error) {
    console.error('Error in updateContext:', error);
    throw error;
  }
};

/**
 * Extract hand review information from user message using pattern matching
 */
const extractInfoFromMessage = (message) => {
  const extracted = {};
  const lowerMsg = message.toLowerCase();
  
  // Game type patterns
  if (lowerMsg.match(/\b(nlh|nlhe|no-?limit hold'?em|no limit hold'?em|hold'?em)\b/i)) {
    extracted.game_type = "No-Limit Hold'em";
  } else if (lowerMsg.match(/\b(plo|pot-?limit omaha|pot limit omaha|omaha)\b/i)) {
    extracted.game_type = 'Pot-Limit Omaha';
  }
  
  // Game format patterns
  if (lowerMsg.match(/\b(cash|cash game)\b/i)) {
    extracted.game_format = 'Cash Game';
  } else if (lowerMsg.match(/\b(tournament|tourney|mtt|sit n go|sng)\b/i)) {
    extracted.game_format = 'Tournament';
  }
  
  // Stakes patterns (e.g., $1/$2, 1/2, $100NL)
  const stakesMatch = message.match(/\$?(\d+)[\/\-]\$?(\d+)|(\d+)NL/i);
  if (stakesMatch) {
    if (stakesMatch[3]) {
      extracted.stakes = `$${stakesMatch[3]} NL`;
    } else {
      extracted.stakes = `$${stakesMatch[1]}/$${stakesMatch[2]}`;
    }
  }
  
  // Play mode patterns
  if (lowerMsg.match(/\b(live|in person|at the casino|card room)\b/i)) {
    extracted.play_mode = 'Live';
  } else if (lowerMsg.match(/\b(online|pokerstars|ggpoker|888poker)\b/i)) {
    extracted.play_mode = 'Online';
  }
  
  // Position patterns
  const positions = ['utg', 'mp', 'co', 'btn', 'button', 'sb', 'bb', 'ep', 'lp'];
  for (const pos of positions) {
    if (lowerMsg.match(new RegExp(`\\b${pos}\\b`, 'i'))) {
      extracted.position = pos.toUpperCase();
      break;
    }
  }
  
  // Stack size patterns
  const stackMatch = message.match(/(\d+)\s*(bb|big blinds?)|stack[:\s]+\$?(\d+)/i);
  if (stackMatch) {
    if (stackMatch[1]) {
      extracted.stack_size = `${stackMatch[1]}BB`;
    } else if (stackMatch[3]) {
      extracted.stack_size = `$${stackMatch[3]}`;
    }
  }
  
  // Hole cards patterns (e.g., AK, AKs, AKo, AsKh, A♠K♥)
  const cardsMatch = message.match(/\b([AKQJT2-9]{2}[so]?|[AKQJT2-9][♠♥♦♣s][AKQJT2-9][♠♥♦♣s])\b/i);
  if (cardsMatch) {
    extracted.hole_cards = cardsMatch[0].toUpperCase();
  }
  
  return extracted;
};

/**
 * Get the next question to ask based on current context
 */
const getNextQuestion = (context) => {
  for (const param of QUESTION_ORDER) {
    if (!context[param]) {
      return {
        parameter: param,
        question: QUESTIONS[param]
      };
    }
  }
  return null; // All questions answered
};

/**
 * Check if minimum context is met
 */
const isMinimumContextMet = (context) => {
  return QUESTION_ORDER.every(param => context[param]);
};

/**
 * Format context for display
 */
const formatContextSummary = (context) => {
  const lines = [];
  
  if (context.game_type) lines.push(`🎮 Game: ${context.game_type}`);
  if (context.game_format) lines.push(`💰 Format: ${context.game_format}`);
  if (context.stakes) lines.push(`💵 Stakes: ${context.stakes}`);
  if (context.play_mode) lines.push(`🎯 Mode: ${context.play_mode}`);
  if (context.position) lines.push(`📍 Position: ${context.position}`);
  if (context.stack_size) lines.push(`🏦 Stack: ${context.stack_size}`);
  if (context.hole_cards) lines.push(`🃏 Cards: ${context.hole_cards}`);
  if (context.decision_point) lines.push(`❓ Decision: ${context.decision_point}`);
  
  return lines.join('\n');
};

/**
 * Main function to process a message and update context
 */
const processHandReviewMessage = async (conversationId, userMessage, userParameters = {}, client = null) => {
  // Get or create context
  let context = await getOrCreateContext(conversationId, client);
  
  // Pre-fill defaults from user parameters if this is a new context (no data yet)
  const isNewContext = !context.game_type && !context.game_format && 
                        !context.stakes && !context.play_mode;
  
  if (isNewContext) {
    const defaults = {};
    if (userParameters.default_game_type) defaults.game_type = userParameters.default_game_type;
    if (userParameters.default_game_format) defaults.game_format = userParameters.default_game_format;
    if (userParameters.default_stakes) defaults.stakes = userParameters.default_stakes;
    if (userParameters.default_play_mode) defaults.play_mode = userParameters.default_play_mode;
    
    if (Object.keys(defaults).length > 0) {
      await updateContext(conversationId, defaults, client);
      context = { ...context, ...defaults };
    }
  }
  
  // Extract information from message
  const extracted = extractInfoFromMessage(userMessage);
  
  // Check if user is providing a decision point (often a longer explanation)
  if (!context.decision_point && userMessage.length > 50 && 
      (userMessage.includes('?') || userMessage.toLowerCase().includes('should'))) {
    extracted.decision_point = userMessage;
  }
  
  // Update context with extracted info (user input overrides defaults)
  if (Object.keys(extracted).length > 0) {
    await updateContext(conversationId, extracted, client);
    context = { ...context, ...extracted };
  }
  
  // Check if minimum context is met
  const minimumMet = isMinimumContextMet(context);
  
  if (minimumMet && !context.context_complete) {
    // Mark context as complete
    await updateContext(conversationId, { context_complete: 1 }, client);
    context.context_complete = 1;
  }
  
  return {
    context,
    extracted,
    minimumMet,
    nextQuestion: minimumMet ? null : getNextQuestion(context),
    usedDefaults: isNewContext && Object.keys(context).some(key => 
      ['game_type', 'game_format', 'stakes', 'play_mode'].includes(key) && context[key]
    )
  };
};

module.exports = {
  getOrCreateContext,
  updateContext,
  extractInfoFromMessage,
  getNextQuestion,
  isMinimumContextMet,
  formatContextSummary,
  processHandReviewMessage,
  QUESTIONS,
  QUESTION_ORDER
};

