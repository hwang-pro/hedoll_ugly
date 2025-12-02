const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/workorders
router.get('/', async (req, res) => {
  try {
    const { status, date, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    let query = `
      SELECT 
        wo.work_order_id,
        wo.work_order_number,
        wo.product_code,
        p.product_name,
        wo.quantity,
        wo.status,
        wo.priority,
        wo.start_date,
        wo.due_date,
        wo.line_number,
        wo.created_at,
        wo.updated_at
      FROM work_orders wo
      INNER JOIN products p ON wo.product_code = p.product_code
      WHERE 1=1
    `;

    if (status) {
      query += ` AND wo.status = @status`;
    }

    if (date) {
      query += ` AND CAST(wo.start_date AS DATE) = @date`;
    } else {
      // 기본적으로 오늘 날짜의 작업지시만 조회
      query += ` AND CAST(wo.start_date AS DATE) = CAST(GETDATE() AS DATE)`;
    }

    query += ` ORDER BY wo.priority DESC, wo.start_date ASC OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (status) {
      request.input('status', sql.NVarChar, status);
    }

    if (date) {
      request.input('date', sql.Date, date);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM work_orders wo
      WHERE 1=1
    `;
    if (status) {
      countQuery += ` AND wo.status = @status`;
    }
    if (date) {
      countQuery += ` AND CAST(wo.start_date AS DATE) = @date`;
    } else {
      countQuery += ` AND CAST(wo.start_date AS DATE) = CAST(GETDATE() AS DATE)`;
    }

    const countRequest = pool.request();
    if (status) {
      countRequest.input('status', sql.NVarChar, status);
    }
    if (date) {
      countRequest.input('date', sql.Date, date);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      work_orders: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get work orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/workorders/:id/bom
router.get('/:id/bom', async (req, res) => {
  try {
    const { id } = req.params;

    const pool = await getPool();
    
    // 작업지시 정보 조회
    const workOrderResult = await pool.request()
      .input('work_order_id', sql.Int, id)
      .query(`
        SELECT 
          wo.work_order_id,
          wo.work_order_number,
          wo.product_code,
          p.product_name,
          wo.quantity AS work_order_quantity,
          wo.status,
          wo.line_number
        FROM work_orders wo
        INNER JOIN products p ON wo.product_code = p.product_code
        WHERE wo.work_order_id = @work_order_id
      `);

    if (workOrderResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Work order not found' });
    }

    const workOrder = workOrderResult.recordset[0];

    // BOM 조회
    const bomResult = await pool.request()
      .input('product_code', sql.NVarChar, workOrder.product_code)
      .input('work_order_quantity', sql.Decimal(18, 2), workOrder.work_order_quantity)
      .query(`
        SELECT 
          b.bom_id,
          b.material_code,
          m.material_name,
          m.specification,
          m.unit,
          b.quantity_per_unit AS bom_quantity,
          (b.quantity_per_unit * @work_order_quantity) AS required_quantity,
          ISNULL(SUM(CASE WHEN i.location_type = 'warehouse' THEN i.quantity ELSE 0 END), 0) AS warehouse_stock,
          ISNULL(SUM(CASE WHEN i.location_type = 'line_side' THEN i.quantity ELSE 0 END), 0) AS line_side_stock,
          ISNULL(SUM(i.quantity), 0) AS total_stock,
          CASE 
            WHEN ISNULL(SUM(i.quantity), 0) >= (b.quantity_per_unit * @work_order_quantity) THEN 'sufficient'
            ELSE 'insufficient'
          END AS stock_status
        FROM bom b
        INNER JOIN materials m ON b.material_code = m.material_code
        LEFT JOIN inventory i ON b.material_code = i.material_code
        WHERE b.product_code = @product_code AND b.is_active = 1
        GROUP BY b.bom_id, b.material_code, m.material_name, m.specification, m.unit, b.quantity_per_unit
        ORDER BY b.bom_id
      `);

    res.json({
      work_order: workOrder,
      bom: bomResult.recordset
    });
  } catch (error) {
    console.error('Get work order BOM error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

