const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/purchases/orders - 구매주문 목록 조회
router.get('/orders', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, sort_by = 'purchase_order_id', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        po.po_id AS purchase_order_id,
        po.po_id AS purchase_order_number,
        po.vendor_code AS supplier_code,
        po.vendor_code AS supplier_name,
        po.order_date,
        po.due_date AS delivery_date,
        po.status,
        CAST(0 AS DECIMAL(18, 2)) AS total_amount,
        po.created_at
      FROM erp.purchase_order po
      WHERE 1=1
    `;

    if (status) {
      query += ` AND po.status = @status`;
    }

    if (search) {
      query += ` AND (po.po_id LIKE @search OR po.vendor_code LIKE @search)`;
    }

    // 정렬
    const sortColumnMap = {
      'purchase_order_id': 'po.po_id',
      'purchase_order_number': 'po.po_id',
      'supplier_code': 'po.vendor_code',
      'order_date': 'po.order_date',
      'delivery_date': 'po.due_date',
      'status': 'po.status',
      'total_amount': '0'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'po.po_id';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY ${actualSortColumn} ${sortOrder}`;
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
      FROM erp.purchase_order po
      WHERE 1=1
    `;

    if (status) {
      countQuery += ` AND po.status = @status`;
    }

    if (search) {
      countQuery += ` AND (po.po_id LIKE @search OR po.vendor_code LIKE @search)`;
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
      purchase_orders: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get purchase orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/purchases/materials - 자재 목록 조회
router.get('/materials', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, sort_by = 'material_code', order = 'ASC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        m.material_code,
        m.material_name,
        NULL AS specification,
        m.unit,
        NULL AS barcode,
        ISNULL(SUM(CASE WHEN i.location_type = 'WAREHOUSE' THEN i.quantity ELSE 0 END), 0) AS warehouse_stock,
        ISNULL(SUM(CASE WHEN i.location_type = 'LINE' THEN i.quantity ELSE 0 END), 0) AS line_stock,
        ISNULL(SUM(i.quantity), 0) AS total_stock
      FROM erp.material m
      LEFT JOIN erp.inventory i ON m.material_code = i.material_code
      WHERE 1=1
    `;

    if (search) {
      query += ` AND (m.material_code LIKE @search OR m.material_name LIKE @search)`;
    }

    query += ` GROUP BY m.material_code, m.material_name, m.unit`;

    // 정렬
    const sortColumnMap = {
      'material_code': 'm.material_code',
      'material_name': 'm.material_name',
      'specification': 'NULL',
      'unit': 'm.unit',
      'barcode': 'NULL'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'm.material_code';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY ${actualSortColumn} ${sortOrder}`;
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
      SELECT COUNT(DISTINCT m.material_code) AS total
      FROM erp.material m
      WHERE 1=1
    `;

    if (search) {
      countQuery += ` AND (m.material_code LIKE @search OR m.material_name LIKE @search)`;
    }

    const countRequest = pool.request();
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      materials: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get materials error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/purchases/requests - 자재 호출 요청 목록 조회
router.get('/requests', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, sort_by = 'request_id', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        mr.request_id,
        mr.material_code,
        m.material_name,
        NULL AS specification,
        m.unit,
        mr.quantity,
        NULL AS request_reason,
        mr.work_order_id AS line_number,
        mr.status,
        mr.requested_at AS created_at,
        mr.requested_at AS updated_at
      FROM erp.material_request mr
      LEFT JOIN erp.material m ON mr.material_code = m.material_code
      WHERE 1=1
    `;

    if (status) {
      query += ` AND mr.status = @status`;
    }

    if (search) {
      query += ` AND (mr.material_code LIKE @search OR m.material_name LIKE @search OR mr.work_order_id LIKE @search)`;
    }

    // 정렬
    const sortColumnMap = {
      'request_id': 'mr.request_id',
      'material_code': 'mr.material_code',
      'quantity': 'mr.quantity',
      'status': 'mr.status',
      'created_at': 'mr.requested_at'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'mr.request_id';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY ${actualSortColumn} ${sortOrder}`;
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
      FROM erp.material_request mr
      LEFT JOIN erp.material m ON mr.material_code = m.material_code
      WHERE 1=1
    `;

    if (status) {
      countQuery += ` AND mr.status = @status`;
    }

    if (search) {
      countQuery += ` AND (mr.material_code LIKE @search OR m.material_name LIKE @search OR mr.work_order_id LIKE @search)`;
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
      requests: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get material requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/purchases/orders/:id - 구매주문 상세 조회
router.get('/orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const pool = await getPool();
    
    const result = await pool.request()
      .input('po_id', sql.NVarChar, id)
      .query(`
        SELECT 
          po.*,
          po.vendor_code AS supplier_code,
          po.vendor_code AS supplier_name,
          NULL AS industry,
          NULL AS country
        FROM erp.purchase_order po
        WHERE po.po_id = @po_id
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Purchase order not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get purchase order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/purchases/materials/:code - 자재 상세 조회
router.get('/materials/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const pool = await getPool();
    
    const result = await pool.request()
      .input('material_code', sql.NVarChar, code)
      .query(`
        SELECT 
          m.material_code,
          m.material_name,
          NULL AS specification,
          m.unit,
          NULL AS barcode,
          ISNULL(SUM(CASE WHEN i.location_type = 'WAREHOUSE' THEN i.quantity ELSE 0 END), 0) AS warehouse_stock,
          ISNULL(SUM(CASE WHEN i.location_type = 'LINE' THEN i.quantity ELSE 0 END), 0) AS line_stock,
          ISNULL(SUM(i.quantity), 0) AS total_stock
        FROM erp.material m
        LEFT JOIN erp.inventory i ON m.material_code = i.material_code
        WHERE m.material_code = @material_code
        GROUP BY m.material_code, m.material_name, m.unit
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    res.json(result.recordset[0]);
  } catch (error) {
    console.error('Get material error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

