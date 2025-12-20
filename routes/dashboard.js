const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/dashboard/summary - 대시보드 요약 데이터
router.get('/summary', async (req, res) => {
  try {
    const pool = await getPool();
    
    // 전체 작업지시 수
    const totalWorkOrdersResult = await pool.request()
      .query(`
        SELECT COUNT(*) AS total
        FROM erp.work_order
      `);
    const totalWorkOrders = totalWorkOrdersResult.recordset[0].total;

    // 상태별 작업지시 수
    const statusCountResult = await pool.request()
      .query(`
        SELECT status, COUNT(*) AS count
        FROM erp.work_order
        GROUP BY status
      `);
    
    const statusCounts = {};
    statusCountResult.recordset.forEach(row => {
      statusCounts[row.status] = row.count;
    });

    // 출하 상태별 수
    const shipmentStatusResult = await pool.request()
      .query(`
        SELECT status, COUNT(*) AS count
        FROM erp.shipment
        GROUP BY status
      `);
    
    const shipmentStatusCounts = {};
    shipmentStatusResult.recordset.forEach(row => {
      shipmentStatusCounts[row.status] = row.count;
    });

    // 납기 준수율 계산 (작업지시 기준)
    const deliveryComplianceResult = await pool.request()
      .query(`
        SELECT 
          COUNT(*) AS total,
          SUM(CASE WHEN due_date >= GETDATE() OR status = 'completed' THEN 1 ELSE 0 END) AS on_time
        FROM erp.work_order
        WHERE status != 'cancelled'
      `);
    
    const deliveryCompliance = deliveryComplianceResult.recordset[0];
    const complianceRate = deliveryCompliance.total > 0 
      ? Math.round((deliveryCompliance.on_time / deliveryCompliance.total) * 100)
      : 0;

    // 전체 재고 현황 (위치 타입별)
    const inventoryByLocationTypeResult = await pool.request()
      .query(`
        SELECT 
          location_type,
          SUM(quantity) AS total_quantity
        FROM erp.inventory
        GROUP BY location_type
      `);
    
    const inventoryByLocationType = {};
    let totalInventory = 0;
    inventoryByLocationTypeResult.recordset.forEach(row => {
      inventoryByLocationType[row.location_type] = row.total_quantity;
      totalInventory += row.total_quantity;
    });

    // 창고별 재고 현황
    const inventoryByWarehouseResult = await pool.request()
      .query(`
        SELECT 
          location_code,
          SUM(quantity) AS total_quantity
        FROM erp.inventory
        WHERE location_type = 'WAREHOUSE'
        GROUP BY location_code
        ORDER BY total_quantity DESC
      `);
    
    const inventoryByWarehouse = {};
    inventoryByWarehouseResult.recordset.forEach(row => {
      inventoryByWarehouse[row.location_code] = row.total_quantity;
    });

    res.json({
      total_work_orders: totalWorkOrders,
      work_order_status: statusCounts,
      shipment_status: shipmentStatusCounts,
      delivery_compliance_rate: complianceRate,
      inventory_by_location_type: inventoryByLocationType,
      total_inventory: totalInventory,
      inventory_by_warehouse: inventoryByWarehouse
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/dashboard/work-orders - 작업지시 목록 (대시보드용)
router.get('/work-orders', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, sort_by = 'work_order_id', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        w.work_order_id,
        w.work_order_id AS work_order_number,
        w.product_code,
        p.product_name,
        w.quantity,
        w.status,
        w.priority,
        w.line_code,
        w.due_date,
        w.created_at,
        c.customer_name
      FROM erp.work_order w
      LEFT JOIN erp.product p ON w.product_code = p.product_code
      LEFT JOIN erp.sales_order so ON w.sales_order_id = so.sales_order_id
      LEFT JOIN erp.customer c ON so.customer_code = c.customer_code
      WHERE 1=1
    `;

    if (status) {
      query += ` AND w.status = @status`;
    }

    // 정렬
    const validSortColumns = ['work_order_id', 'product_code', 'quantity', 'status', 'due_date', 'line_code'];
    const sortColumn = validSortColumns.includes(sort_by) ? sort_by : 'work_order_id';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY w.${sortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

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
      FROM erp.work_order w
      WHERE 1=1
    `;

    if (status) {
      countQuery += ` AND w.status = @status`;
    }

    const countRequest = pool.request();
    if (status) {
      countRequest.input('status', sql.NVarChar, status);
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

module.exports = router;
