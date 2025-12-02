const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// POST /api/log
router.post('/', async (req, res) => {
  try {
    const { 
      action_type, 
      entity_type, 
      entity_id, 
      description, 
      metadata,
      ip_address,
      user_agent
    } = req.body;

    if (!action_type || !entity_type) {
      return res.status(400).json({ error: 'Action type and entity type are required' });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('user_id', sql.Int, null)
      .input('action_type', sql.NVarChar, action_type)
      .input('entity_type', sql.NVarChar, entity_type)
      .input('entity_id', sql.NVarChar, entity_id || null)
      .input('description', sql.NVarChar, description || '')
      .input('metadata', sql.NVarChar, metadata ? JSON.stringify(metadata) : null)
      .input('ip_address', sql.NVarChar, ip_address || req.ip)
      .input('user_agent', sql.NVarChar, user_agent || req.get('user-agent'))
      .query(`
        INSERT INTO system_logs (
          user_id, action_type, entity_type, entity_id, 
          description, metadata, ip_address, user_agent, created_at
        )
        OUTPUT INSERTED.log_id, INSERTED.created_at
        VALUES (
          @user_id, @action_type, @entity_type, @entity_id,
          @description, @metadata, @ip_address, @user_agent, GETDATE()
        )
      `);

    res.status(201).json({
      log_id: result.recordset[0].log_id,
      message: 'Log created successfully',
      created_at: result.recordset[0].created_at
    });
  } catch (error) {
    console.error('Create log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

