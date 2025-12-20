const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/sales/orders - 판매주문 목록 조회
router.get('/orders', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, sort_by = 'sales_order_id', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        so.sales_order_id,
        so.sales_order_id AS sales_order_number,
        so.customer_code,
        c.customer_name,
        so.order_date,
        so.due_date AS delivery_date,
        so.status,
        NULL AS total_amount,
        so.created_at
      FROM erp.sales_order so
      LEFT JOIN erp.customer c ON so.customer_code = c.customer_code
      WHERE 1=1
    `;

    if (status) {
      query += ` AND so.status = @status`;
    }

    if (search) {
      query += ` AND (so.sales_order_id LIKE @search OR c.customer_name LIKE @search OR c.customer_code LIKE @search)`;
    }

    // 정렬
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // 정렬 컬럼 매핑
    const sortColumnMap = {
      'sales_order_number': 'sales_order_id',
      'delivery_date': 'due_date',
      'sales_order_id': 'sales_order_id',
      'customer_code': 'customer_code',
      'order_date': 'order_date',
      'due_date': 'due_date',
      'status': 'status'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'sales_order_id';
    
    query += ` ORDER BY so.${actualSortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (status) {
      request.input('status', sql.NVarChar, status);
    }

    if (search) {
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM erp.sales_order so
      LEFT JOIN erp.customer c ON so.customer_code = c.customer_code
      WHERE 1=1
    `;

    if (status) {
      countQuery += ` AND so.status = @status`;
    }

    if (search) {
      countQuery += ` AND (so.sales_order_id LIKE @search OR c.customer_name LIKE @search OR c.customer_code LIKE @search)`;
    }

    const countRequest = pool.request();
    if (status) {
      countRequest.input('status', sql.NVarChar, status);
    }
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      sales_orders: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get sales orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/sales/shipments - 출하 목록 조회
router.get('/shipments', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, sort_by = 'shipment_id', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        s.shipment_id,
        s.shipment_id AS shipment_number,
        s.sales_order_id,
        so.sales_order_id AS sales_order_number,
        s.customer_code,
        c.customer_name,
        s.shipment_date,
        NULL AS delivery_date,
        s.status,
        NULL AS quantity,
        s.created_at
      FROM erp.shipment s
      LEFT JOIN erp.sales_order so ON s.sales_order_id = so.sales_order_id
      LEFT JOIN erp.customer c ON s.customer_code = c.customer_code
      WHERE 1=1
    `;

    if (status) {
      query += ` AND s.status = @status`;
    }

    if (search) {
      query += ` AND (s.shipment_id LIKE @search OR so.sales_order_id LIKE @search OR c.customer_name LIKE @search)`;
    }

    // 정렬
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // 정렬 컬럼 매핑
    const sortColumnMap = {
      'shipment_number': 'shipment_id',
      'shipment_id': 'shipment_id',
      'sales_order_id': 'sales_order_id',
      'shipment_date': 'shipment_date',
      'status': 'status'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'shipment_id';
    
    query += ` ORDER BY s.${actualSortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (status) {
      request.input('status', sql.NVarChar, status);
    }

    if (search) {
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM erp.shipment s
      LEFT JOIN erp.sales_order so ON s.sales_order_id = so.sales_order_id
      LEFT JOIN erp.customer c ON s.customer_code = c.customer_code
      WHERE 1=1
    `;

    if (status) {
      countQuery += ` AND s.status = @status`;
    }

    if (search) {
      countQuery += ` AND (s.shipment_id LIKE @search OR so.sales_order_id LIKE @search OR c.customer_name LIKE @search)`;
    }

    const countRequest = pool.request();
    if (status) {
      countRequest.input('status', sql.NVarChar, status);
    }
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      shipments: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get shipments error:', error);
    res.status(500).json({ 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// GET /api/sales/orders/:id - 판매주문 상세 조회
router.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    
    const result = await pool.request()
      .input('sales_order_id', sql.NVarChar, id)
      .query(`
        SELECT 
          so.*,
          so.sales_order_id AS sales_order_number,
          so.due_date AS delivery_date,
          NULL AS total_amount,
          c.customer_name,
          c.industry,
          c.country
        FROM erp.sales_order so
        LEFT JOIN erp.customer c ON so.customer_code = c.customer_code
        WHERE so.sales_order_id = @sales_order_id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/sales/shipments/:id - 출하 상세 조회
router.get('/shipments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    
    const result = await pool.request()
      .input('shipment_id', sql.NVarChar, id)
      .query(`
        SELECT 
          s.*,
          s.shipment_id AS shipment_number,
          so.sales_order_id AS sales_order_number,
          NULL AS delivery_date,
          NULL AS quantity,
          c.customer_name,
          c.industry,
          c.country
        FROM erp.shipment s
        LEFT JOIN erp.sales_order so ON s.sales_order_id = so.sales_order_id
        LEFT JOIN erp.customer c ON s.customer_code = c.customer_code
        WHERE s.shipment_id = @shipment_id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/sales/orders - 판매주문 등록
router.post('/orders', async (req, res) => {
  try {
    const { 
      sales_order_number, 
      customer_code, 
      order_date, 
      delivery_date, 
      status
    } = req.body;

    if (!sales_order_number || !customer_code) {
      return res.status(400).json({ error: '주문번호와 고객코드는 필수입니다.' });
    }

    const pool = await getPool();
    
    // 중복 체크
    const checkResult = await pool.request()
      .input('sales_order_id', sql.NVarChar, sales_order_number)
      .query(`
        SELECT COUNT(*) AS count
        FROM erp.sales_order
        WHERE sales_order_id = @sales_order_id
      `);

    if (checkResult.recordset[0].count > 0) {
      return res.status(400).json({ error: '이미 존재하는 주문번호입니다.' });
    }

    const result = await pool.request()
      .input('sales_order_id', sql.NVarChar, sales_order_number)
      .input('customer_code', sql.NVarChar, customer_code)
      .input('order_date', sql.Date, order_date || new Date().toISOString().split('T')[0])
      .input('due_date', sql.Date, delivery_date || null)
      .input('status', sql.NVarChar, status || 'ordered')
      .query(`
        INSERT INTO erp.sales_order (
          sales_order_id, 
          customer_code, 
          order_date, 
          due_date, 
          status,
          created_at
        )
        OUTPUT INSERTED.sales_order_id, INSERTED.customer_code, 
               INSERTED.order_date, INSERTED.due_date, INSERTED.status, INSERTED.created_at
        VALUES (
          @sales_order_id, 
          @customer_code, 
          @order_date, 
          @due_date, 
          @status,
          GETDATE()
        )
      `);

    const inserted = result.recordset[0];
    res.status(201).json({
      sales_order_id: inserted.sales_order_id,
      sales_order_number: inserted.sales_order_id,
      customer_code: inserted.customer_code,
      order_date: inserted.order_date,
      delivery_date: inserted.due_date,
      status: inserted.status,
      total_amount: null,
      created_at: inserted.created_at
    });
  } catch (error) {
    console.error('Create sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/sales/shipments - 출하 등록
router.post('/shipments', async (req, res) => {
  try {
    const { 
      shipment_number, 
      sales_order_id, 
      customer_code, 
      shipment_date, 
      status
    } = req.body;

    if (!shipment_number || !customer_code) {
      return res.status(400).json({ error: '출하번호와 고객코드는 필수입니다.' });
    }

    const pool = await getPool();
    
    // 중복 체크
    const checkResult = await pool.request()
      .input('shipment_id', sql.NVarChar, shipment_number)
      .query(`
        SELECT COUNT(*) AS count
        FROM erp.shipment
        WHERE shipment_id = @shipment_id
      `);

    if (checkResult.recordset[0].count > 0) {
      return res.status(400).json({ error: '이미 존재하는 출하번호입니다.' });
    }

    const result = await pool.request()
      .input('shipment_id', sql.NVarChar, shipment_number)
      .input('sales_order_id', sql.NVarChar, sales_order_id || null)
      .input('customer_code', sql.NVarChar, customer_code)
      .input('shipment_date', sql.Date, shipment_date || new Date().toISOString().split('T')[0])
      .input('status', sql.NVarChar, status || 'shipped')
      .query(`
        INSERT INTO erp.shipment (
          shipment_id, 
          sales_order_id, 
          customer_code, 
          shipment_date, 
          status,
          created_at
        )
        OUTPUT INSERTED.shipment_id, INSERTED.sales_order_id, 
               INSERTED.customer_code, INSERTED.shipment_date, INSERTED.status, INSERTED.created_at
        VALUES (
          @shipment_id, 
          @sales_order_id, 
          @customer_code, 
          @shipment_date, 
          @status,
          GETDATE()
        )
      `);

    const inserted = result.recordset[0];
    res.status(201).json({
      shipment_id: inserted.shipment_id,
      shipment_number: inserted.shipment_id,
      sales_order_id: inserted.sales_order_id,
      customer_code: inserted.customer_code,
      shipment_date: inserted.shipment_date,
      delivery_date: null,
      status: inserted.status,
      quantity: null,
      created_at: inserted.created_at
    });
  } catch (error) {
    console.error('Create shipment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

