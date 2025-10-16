const pool = require('../config/database');
const { generateChatResponse } = require('../services/openaiService');
const { processHandReviewMessage } = require('../services/handReviewService');

// Send a message and get AI response
exports.sendMessage = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { conversationId, content, initialParameters } = req.body;
    const userId = req.user.id;

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, error: 'Message content required' });
    }

    await client.query('BEGIN');

    // If no conversationId, create a new conversation
    let finalConversationId = conversationId;
    if (!conversationId) {
      const result = await client.query(
        'INSERT INTO conversations (user_id, title) VALUES ($1, $2) RETURNING id',
        [userId, 'Hand Review']
      );
      finalConversationId = result.rows[0].id;

      // If initialParameters provided, set them immediately
      if (initialParameters) {
        await client.query(
          `UPDATE conversations SET 
            game_type = $1,
            game_format = $2,
            stakes = $3,
            play_mode = $4,
            position = $5,
            stack_size = $6,
            hole_cards = $7,
            decision_point = $8,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $9`,
          [
            initialParameters.game_type,
            initialParameters.game_format,
            initialParameters.stakes,
            initialParameters.play_mode,
            initialParameters.position,
            initialParameters.stack_size,
            initialParameters.hole_cards,
            initialParameters.decision_point,
            finalConversationId
          ]
        );

        // Also create hand_review_context with all parameters
        await client.query(
          `INSERT INTO hand_review_context (
            conversation_id, game_type, game_format, stakes, play_mode,
            position, stack_size, hole_cards, decision_point, context_complete
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (conversation_id) DO UPDATE SET
            game_type = $2,
            game_format = $3,
            stakes = $4,
            play_mode = $5,
            position = $6,
            stack_size = $7,
            hole_cards = $8,
            decision_point = $9,
            context_complete = $10,
            updated_at = CURRENT_TIMESTAMP`,
          [
            finalConversationId,
            initialParameters.game_type,
            initialParameters.game_format,
            initialParameters.stakes,
            initialParameters.play_mode,
            initialParameters.position,
            initialParameters.stack_size,
            initialParameters.hole_cards,
            initialParameters.decision_point,
            1 // context_complete = true
          ]
        );
      }
    }

    // Save user message
    await client.query(
      'INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3)',
      [finalConversationId, 'user', content]
    );

    // Get user parameters
    const paramsResult = await client.query(
      'SELECT param_key, param_value FROM user_parameters WHERE user_id = $1',
      [userId]
    );
    
    const parameters = paramsResult.rows.reduce((acc, row) => {
      acc[row.param_key] = row.param_value;
      return acc;
    }, {});

    // Get recent conversation history (last 20 messages)
    const messagesResult = await client.query(
      'SELECT role, content FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC LIMIT 20',
      [finalConversationId]
    );
    
    const recentMessages = messagesResult.rows;

    // Check if user wants to opt out of hand review mode
    const lowerContent = content.toLowerCase();
    const wantsHandReview = !lowerContent.includes('just chat') && 
                            !lowerContent.includes('normal chat') &&
                            !lowerContent.includes('regular chat');

    // Process hand review context (only if initialParameters weren't provided)
    let handReviewData = null;
    if (wantsHandReview) {
      handReviewData = await processHandReviewMessage(finalConversationId, content, parameters, client);
      
      // Update conversation with extracted parameters (only if not already set by initialParameters)
      if (handReviewData.context && !initialParameters) {
        const ctx = handReviewData.context;
        await client.query(
          `UPDATE conversations SET 
            game_type = COALESCE($1, game_type),
            game_format = COALESCE($2, game_format),
            stakes = COALESCE($3, stakes),
            play_mode = COALESCE($4, play_mode),
            position = COALESCE($5, position),
            stack_size = COALESCE($6, stack_size),
            hole_cards = COALESCE($7, hole_cards),
            decision_point = COALESCE($8, decision_point),
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $9`,
          [ctx.game_type, ctx.game_format, ctx.stakes, ctx.play_mode,
           ctx.position, ctx.stack_size, ctx.hole_cards, ctx.decision_point,
           finalConversationId]
        );
      }
    }

    // Get AI response
    const { content: aiResponse, tokensUsed } = await generateChatResponse(
      recentMessages,
      parameters,
      handReviewData
    );

    // Save AI response
    const aiMessageResult = await client.query(
      'INSERT INTO messages (conversation_id, role, content, tokens_used) VALUES ($1, $2, $3, $4) RETURNING *',
      [finalConversationId, 'assistant', aiResponse, tokensUsed]
    );

    const assistantMessage = aiMessageResult.rows[0];

    await client.query('COMMIT');

    res.json({
      success: true,
      conversationId: finalConversationId,
      message: {
        id: assistantMessage.id,
        role: 'assistant',
        content: assistantMessage.content,
        created_at: assistantMessage.created_at,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Send message error:', error);
    res.status(500).json({ success: false, error: error.message || 'Failed to send message' });
  } finally {
    client.release();
  }
};

// Get chat history for a conversation
exports.getChatHistory = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Verify conversation belongs to user
    const conversationResult = await pool.query(
      'SELECT * FROM conversations WHERE id = $1 AND user_id = $2',
      [conversationId, userId]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Conversation not found' });
    }

    // Get messages
    const messagesResult = await pool.query(
      'SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC',
      [conversationId]
    );

    res.json({ 
      success: true, 
      messages: messagesResult.rows,
      conversation: conversationResult.rows[0]
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch messages' });
  }
};

// Get all conversations for user with hand details
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT 
        c.*,
        (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id) as message_count
      FROM conversations c
      WHERE c.user_id = $1 
      ORDER BY c.updated_at DESC`,
      [userId]
    );

    res.json({ success: true, conversations: result.rows });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch conversations' });
  }
};

// Delete a conversation
exports.deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    console.log('Delete conversation request received:', {
      conversationId,
      userId,
      params: req.params
    });

    // Verify ownership and delete
    console.log('Executing DELETE query...');
    const result = await pool.query(
      'DELETE FROM conversations WHERE id = $1 AND user_id = $2 RETURNING id',
      [conversationId, userId]
    );

    console.log('Delete query result:', {
      rowCount: result.rowCount,
      rows: result.rows
    });

    if (result.rows.length === 0) {
      console.log('Conversation not found or user does not own it');
      return res.status(404).json({ success: false, error: 'Conversation not found or you do not have permission to delete it' });
    }

    console.log('Conversation deleted successfully:', conversationId);
    res.json({ success: true, message: 'Conversation deleted successfully' });
  } catch (error) {
    console.error('Delete conversation error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ success: false, error: error.message || 'Failed to delete conversation' });
  }
};
