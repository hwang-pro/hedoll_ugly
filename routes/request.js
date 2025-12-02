const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// POST /api/request
router.post('/', async (req, res) => {
  try {
    const { material_code, quantity, request_reason, line_number } = req.body;

    if (!material_code || !quantity) {
      return res.status(400).json({ error: 'Material code and quantity are required' });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('material_code', sql.NVarChar, material_code)
      .input('quantity', sql.Decimal(18, 2), quantity)
      .input('request_reason', sql.NVarChar, request_reason || '')
      .input('line_number', sql.NVarChar, line_number || '')
      .input('requested_by', sql.Int, null)
      .query(`
        INSERT INTO material_requests (material_code, quantity, request_reason, line_number, requested_by, status, created_at)
        OUTPUT INSERTED.request_id, INSERTED.material_code, INSERTED.quantity, INSERTED.status, INSERTED.created_at
        VALUES (@material_code, @quantity, @request_reason, @line_number, @requested_by, 'pending', GETDATE())
      `);

    res.status(201).json(result.recordset[0]);
  } catch (error) {
    console.error('Create material request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/request/status
router.get('/status', async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    let query = `
      SELECT 
        mr.request_id,
        mr.material_code,
        m.material_name,
        m.specification,
        mr.quantity,
        mr.request_reason,
        mr.line_number,
        mr.status,
        mr.requested_by,
        u.name AS requested_by_name,
        mr.processed_by,
        u2.name AS processed_by_name,
        mr.created_at,
        mr.updated_at
      FROM material_requests mr
      INNER JOIN materials m ON mr.material_code = m.material_code
      LEFT JOIN users u ON mr.requested_by = u.user_id
      LEFT JOIN users u2 ON mr.processed_by = u2.user_id
      WHERE 1=1
    `;

    if (status) {
      query += ` AND mr.status = @status`;
    }

    query += ` ORDER BY mr.created_at DESC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (status) {
      request.input('status', sql.NVarChar, status);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM material_requests mr
      WHERE 1=1
    `;
    if (status) {
      countQuery += ` AND mr.status = @status`;
    }

    const countRequest = pool.request();
    if (status) {
      countRequest.input('status', sql.NVarChar, status);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      requests: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get request status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/request/:id/status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('request_id', sql.Int, id)
      .input('status', sql.NVarChar, status)
      .input('processed_by', sql.Int, null)
      .query(`
        UPDATE material_requests
        SET status = @status,
            processed_by = @processed_by,
            updated_at = GETDATE()
        WHERE request_id = @request_id
        OUTPUT INSERTED.request_id, INSERTED.status, INSERTED.updated_at
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Update request status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

