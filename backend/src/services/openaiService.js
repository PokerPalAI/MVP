const OpenAI = require('openai');
const { formatContextSummary } = require('./handReviewService');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const generateChatResponse = async (messages, userParameters, handReviewData = null) => {
  // Build system message with user parameters
  const paramText = Object.entries(userParameters)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');

  // MOCK MODE - Remove this block to use real OpenAI
  const USE_MOCK = true; // Set to false when you have OpenAI credits
  
  if (USE_MOCK) {
    const lastUserMessage = messages[messages.length - 1]?.content || '';
    
    // HAND REVIEW MODE - Context Collection
    if (handReviewData) {
      const { context, extracted, minimumMet, nextQuestion, usedDefaults } = handReviewData;
      
      let mockResponse = '';
      
      // If minimum context not met, ask next question
      if (!minimumMet && nextQuestion) {
        mockResponse = '';
        
        // Show defaults on first message if they were used
        if (usedDefaults && Object.keys(extracted).length === 0) {
          mockResponse += "Welcome! I've pre-filled your usual game settings from your profile:\n";
          if (context.game_type) mockResponse += `• Game: ${context.game_type}\n`;
          if (context.game_format) mockResponse += `• Format: ${context.game_format}\n`;
          if (context.stakes) mockResponse += `• Stakes: ${context.stakes}\n`;
          if (context.play_mode) mockResponse += `• Mode: ${context.play_mode}\n`;
          mockResponse += "\nYou can override any of these if this hand was different.\n\n";
        }
        
        // Acknowledge what was extracted
        if (Object.keys(extracted).length > 0) {
          mockResponse += "Got it! ";
          const extractedItems = Object.entries(extracted)
            .map(([key, value]) => value)
            .join(', ');
          mockResponse += `I've noted: ${extractedItems}.\n\n`;
        }
        
        // Show current progress
        const filledCount = Object.values(context).filter(v => v).length - 3; // exclude id, conversation_id, timestamps
        mockResponse += `📋 Progress: ${filledCount}/8 parameters collected\n\n`;
        
        // Ask next question
        mockResponse += `${nextQuestion.question}\n\n`;
        mockResponse += `💬 You can skip any question by saying "skip" or provide as much detail as you'd like.`;
      } 
      // Minimum context met - provide analysis
      else if (minimumMet) {
        // Check if this is the first message (all params provided upfront)
        const isFirstMessage = messages.length === 1;
        
        if (isFirstMessage) {
          mockResponse = `Great! I have all the details I need to analyze your hand:\n\n`;
          mockResponse += formatContextSummary(context);
          mockResponse += `\n\n🎯 **HAND ANALYSIS**\n\n`;
        } else {
          mockResponse = `Perfect! I now have enough context to analyze your hand. Here's what you've told me:\n\n`;
          mockResponse += formatContextSummary(context);
          mockResponse += `\n\n🎯 **HAND ANALYSIS**\n\n`;
        }
        
        // Generate a basic mock analysis based on the context
        mockResponse += `Based on your ${context.game_type} ${context.game_format} hand at ${context.stakes}:\n\n`;
        mockResponse += `**Position & Stack Analysis:**\n`;
        mockResponse += `Playing from ${context.position} with ${context.stack_size}, you have `;
        
        // Simple position analysis
        if (['BTN', 'CO'].includes(context.position)) {
          mockResponse += `good position to be aggressive and apply pressure.\n\n`;
        } else if (['UTG', 'EP'].includes(context.position)) {
          mockResponse += `early position, so you need a stronger range to continue.\n\n`;
        } else {
          mockResponse += `middle position with some flexibility in your range.\n\n`;
        }
        
        mockResponse += `**Your Cards (${context.hole_cards}):**\n`;
        mockResponse += `This is a hand that requires careful consideration given your position and stack depth.\n\n`;
        
        mockResponse += `**Regarding your decision:**\n`;
        mockResponse += `"${context.decision_point}"\n\n`;
        
        // Provide more specific analysis based on user's message
        if (lastUserMessage.toLowerCase().includes('flop') || lastUserMessage.toLowerCase().includes('turn') || lastUserMessage.toLowerCase().includes('river')) {
          mockResponse += `Looking at the action you described, this is a critical decision point. `;
        }
        
        mockResponse += `This is a common spot that many players face. The key factors to consider are your position, stack depth, and the action before you.\n\n`;
        
        mockResponse += `💡 **My Recommendation:**\n`;
        mockResponse += `[MOCK MODE] This is a demonstration analysis. With OpenAI integration, you'll get:\n`;
        mockResponse += `• Deep strategic analysis of your specific situation\n`;
        mockResponse += `• Range analysis and equity calculations\n`;
        mockResponse += `• Exploitative and GTO perspectives\n`;
        mockResponse += `• Specific bet sizing recommendations\n`;
        mockResponse += `• Follow-up questions to refine the analysis\n\n`;
        
        mockResponse += `💬 Feel free to add more context (board texture, villain tendencies, etc.) and I'll refine my analysis!`;
      }
      
      return {
        content: mockResponse,
        tokensUsed: 0,
      };
    }
    
    // REGULAR CHAT MODE (non-hand review)
    const name = userParameters.name || 'there';
    const interests = userParameters.interests || '';
    const goals = userParameters.goals || '';
    const preferences = userParameters.preferences || '';
    
    // Generate personalized mock responses based on user's message
    let mockResponse = '';
    const lowerMsg = lastUserMessage.toLowerCase();
    
    if (lowerMsg.includes('hello') || lowerMsg.includes('hi') || lowerMsg.includes('hey')) {
      mockResponse = `Hello ${name}! 👋 I'm your PokerPal coach! I'm here to help you analyze hands and improve your game.\n\n🎯 To get started with a hand review, just start describing a hand you played, and I'll ask you questions to gather the details I need.\n\nOr ask me anything about poker strategy!`;
    } else if (lowerMsg.includes('who are you') || lowerMsg.includes('what are you')) {
      mockResponse = `I'm PokerPal, your personal poker coaching assistant! 🎰\n\nI help you:\n• Analyze hands with guided context collection\n• Learn poker strategy through detailed breakdowns\n• Develop critical thinking about the game\n\nI'm different from regular AI because I ask the right questions to understand your exact situation before giving advice.\n\n[This is mock mode - add OpenAI credits for real AI responses]`;
    } else if (lowerMsg.includes('how') && lowerMsg.includes('work')) {
      mockResponse = `Here's how I work:\n\n1️⃣ **You describe a hand** - Just start telling me about a hand you played\n\n2️⃣ **I collect context** - I'll ask specific questions to understand:\n   • Game type & stakes\n   • Your position & stack\n   • Your cards\n   • The decision you're unsure about\n\n3️⃣ **I analyze** - Once I have enough info, I provide detailed strategic analysis\n\n4️⃣ **We refine** - Add more details and I'll give you deeper insights\n\nJust start by describing a hand and I'll guide you through!`;
    } else if (lowerMsg.includes('poker') || lowerMsg.includes('hand')) {
      mockResponse = `Great! Let's review a poker hand together.\n\nTo give you the best analysis, I'll need some information. You can start by telling me about the hand in your own words, and I'll ask follow-up questions to fill in any gaps.\n\n🎯 Just describe the situation however feels natural - I'll handle the rest!`;
    } else {
      mockResponse = `Thanks for your message! I'm PokerPal, your poker coaching assistant.\n\n🎰 Ready to analyze a hand? Just describe a hand you played and I'll guide you through a detailed review.\n\nOr feel free to ask me any poker strategy questions!\n\n💡 [Mock Mode Active] Add OpenAI credits for intelligent, context-aware responses!`;
    }
    
    return {
      content: mockResponse,
      tokensUsed: 0,
    };
  }

  // Real OpenAI implementation
  try {
    let systemMessage;
    
    // HAND REVIEW MODE with real OpenAI
    if (handReviewData) {
      const { context, extracted, minimumMet, nextQuestion, usedDefaults } = handReviewData;
      
      // If minimum context not met, ask next question
      if (!minimumMet && nextQuestion) {
        let responseContent = '';
        
        // Show defaults on first message if they were used
        if (usedDefaults && Object.keys(extracted).length === 0) {
          responseContent += "Welcome! I've pre-filled your usual game settings from your profile:\n";
          if (context.game_type) responseContent += `• Game: ${context.game_type}\n`;
          if (context.game_format) responseContent += `• Format: ${context.game_format}\n`;
          if (context.stakes) responseContent += `• Stakes: ${context.stakes}\n`;
          if (context.play_mode) responseContent += `• Mode: ${context.play_mode}\n`;
          responseContent += "\nYou can override any of these if this hand was different.\n\n";
        }
        
        // Acknowledge what was extracted
        if (Object.keys(extracted).length > 0) {
          const extractedItems = Object.entries(extracted)
            .map(([key, value]) => value)
            .join(', ');
          responseContent += `Got it! I've noted: ${extractedItems}.\n\n`;
        }
        
        // Show progress
        const filledCount = Object.values(context).filter(v => v).length - 3;
        responseContent += `📋 Progress: ${filledCount}/8 parameters collected\n\n`;
        
        // Ask next question
        responseContent += `${nextQuestion.question}\n\n`;
        responseContent += `💬 You can skip any question by saying "skip" or provide as much detail as you'd like.`;
        
        return {
          content: responseContent,
          tokensUsed: 0,
        };
      }
      
      // Minimum context met - use OpenAI for analysis
      systemMessage = {
        role: 'system',
        content: `You are an expert poker coach and strategist specializing in hand analysis. You provide detailed, actionable poker advice based on GTO (Game Theory Optimal) principles while also considering exploitative play.

Current hand context:
${formatContextSummary(context)}

Provide a comprehensive hand analysis covering:
1. Position and stack depth considerations
2. Hand strength in the given context
3. Range analysis (what hands should we be playing this way)
4. Action recommendations with specific bet sizing
5. Alternative lines and their merits
6. Common mistakes to avoid in similar spots

Be specific, educational, and help the player think critically about their decisions.`
      };
    } 
    // REGULAR CHAT MODE
    else {
      systemMessage = {
        role: 'system',
        content: `You are PokerPal, an expert poker coaching assistant. You help players analyze hands and improve their game through guided conversations.

When a user wants to review a hand, ask clarifying questions to gather:
- Game type (e.g., No-Limit Hold'em)
- Cash game or tournament
- Stakes
- Live or online
- Position
- Stack size
- Hole cards
- The specific decision they're unsure about

User information:
${paramText}

Be encouraging, educational, and help players develop critical thinking about poker.`
      };
    }

    const allMessages = [systemMessage, ...messages];

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: allMessages,
      temperature: 0.7,
      max_tokens: 1000,
    });

    return {
      content: completion.choices[0].message.content,
      tokensUsed: completion.usage.total_tokens,
    };
  } catch (error) {
    console.error('OpenAI API Error:', error.message);
    throw new Error('Failed to generate AI response');
  }
};

module.exports = { generateChatResponse };

