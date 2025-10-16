const pool = require('../config/database');

// Save or update user parameters
exports.saveParameters = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { parameters } = req.body;
    const userId = req.user.id;

    if (!parameters || typeof parameters !== 'object') {
      return res.status(400).json({ success: false, error: 'Invalid parameters format' });
    }

    await client.query('BEGIN');

    for (const [key, value] of Object.entries(parameters)) {
      await client.query(
        `INSERT INTO user_parameters (user_id, param_key, param_value, updated_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id, param_key) 
         DO UPDATE SET param_value = $3, updated_at = CURRENT_TIMESTAMP`,
        [userId, key, value]
      );
    }

    await client.query('COMMIT');

    res.json({ success: true, message: 'Parameters saved successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Save parameters error:', error);
    res.status(500).json({ success: false, error: 'Failed to save parameters' });
  } finally {
    client.release();
  }
};

// Get user parameters
exports.getParameters = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      'SELECT param_key, param_value FROM user_parameters WHERE user_id = $1',
      [userId]
    );

    const parameters = result.rows.reduce((acc, row) => {
      acc[row.param_key] = row.param_value;
      return acc;
    }, {});

    res.json({ success: true, parameters });
  } catch (error) {
    console.error('Get parameters error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch parameters' });
  }
};
