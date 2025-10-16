const { createClient } = require('@supabase/supabase-js');
const { Pool } = require('pg');

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_KEY || '';

// Create Supabase client (for real-time features in the future)
const supabase = createClient(supabaseUrl, supabaseKey);

// Create direct PostgreSQL connection pool for custom queries
// Supabase provides a direct connection string for pg
const pool = new Pool({
  connectionString: process.env.SUPABASE_DB_URL || process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

// Initialize database tables
async function initializeDatabase() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Enable pgvector extension (already enabled in Supabase, but safe to run)
    await client.query('CREATE EXTENSION IF NOT EXISTS vector');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // User parameters table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_parameters (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        param_key VARCHAR(255) NOT NULL,
        param_value TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, param_key)
      )
    `);

    // Conversations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS conversations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        title VARCHAR(500) DEFAULT 'New Conversation',
        game_type VARCHAR(100),
        game_format VARCHAR(50),
        stakes VARCHAR(50),
        play_mode VARCHAR(50),
        position VARCHAR(20),
        stack_size VARCHAR(50),
        hole_cards VARCHAR(50),
        decision_point TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    // Create index on conversations for faster queries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_conversations_user_id 
      ON conversations(user_id, updated_at DESC)
    `);

    // Messages table
    await client.query(`
      CREATE TABLE IF NOT EXISTS messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
        content TEXT NOT NULL,
        tokens_used INTEGER DEFAULT 0,
        embedding vector(1536),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
      )
    `);

    // Create index for vector similarity search
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_embedding 
      ON messages USING ivfflat (embedding vector_cosine_ops)
      WITH (lists = 100)
    `).catch(() => {
      // Index might fail if there are no rows yet, that's ok
      console.log('⚠️  Vector index will be created after first embeddings are added');
    });

    // Hand review context table
    await client.query(`
      CREATE TABLE IF NOT EXISTS hand_review_context (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER NOT NULL UNIQUE,
        game_type VARCHAR(100),
        game_format VARCHAR(50),
        stakes VARCHAR(50),
        play_mode VARCHAR(50),
        position VARCHAR(20),
        stack_size VARCHAR(50),
        hole_cards VARCHAR(50),
        decision_point TEXT,
        additional_context TEXT,
        context_complete BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
      )
    `);

    await client.query('COMMIT');
    console.log('✅ Database tables initialized');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Database initialization error:', error);
    throw error;
  } finally {
    client.release();
  }
}

// Test connection and initialize
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Error connecting to Supabase PostgreSQL:', err.stack);
  } else {
    console.log('✅ Connected to Supabase PostgreSQL database');
    release();
    initializeDatabase().catch(err => {
      console.error('Failed to initialize database:', err);
    });
  }
});

// Export both pool (for queries) and supabase client (for future real-time features)
module.exports = pool;
module.exports.supabase = supabase;
