const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/customers - 고객 목록 조회
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, sort_by = 'customer_code', order = 'ASC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        customer_code,
        customer_name,
        industry,
        country,
        created_at
      FROM erp.customer
      WHERE 1=1
    `;

    if (search) {
      query += ` AND (customer_name LIKE @search OR customer_code LIKE @search OR industry LIKE @search)`;
    }

    // 정렬
    const validSortColumns = ['customer_code', 'customer_name', 'industry', 'country', 'created_at'];
    const sortColumn = validSortColumns.includes(sort_by) ? sort_by : 'customer_code';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY ${sortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (search) {
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM erp.customer
      WHERE 1=1
    `;

    if (search) {
      countQuery += ` AND (customer_name LIKE @search OR customer_code LIKE @search OR industry LIKE @search)`;
    }

    const countRequest = pool.request();
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      customers: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/customers/:code - 특정 고객 조회 (상세 정보 포함)
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const pool = await getPool();
    
    // 고객 기본 정보와 상세 정보 조인
    const result = await pool.request()
      .input('customer_code', sql.NVarChar, code)
      .query(`
        SELECT 
          c.customer_code,
          c.customer_name,
          c.industry,
          c.country,
          c.created_at,
          cd.ceo_name,
          cd.contact_name,
          cd.phone,
          cd.email,
          cd.address,
          cd.business_no,
          cd.created_at AS detail_created_at
        FROM erp.customer c
        LEFT JOIN erp.customer_detail cd ON c.customer_code = cd.customer_code
        WHERE c.customer_code = @customer_code
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
