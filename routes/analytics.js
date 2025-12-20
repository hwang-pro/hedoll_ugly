const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/analytics/summary - 통계 분석 요약 데이터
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

    // 판매주문 상태별 수
    const salesOrderStatusResult = await pool.request()
      .query(`
        SELECT status, COUNT(*) AS count
        FROM erp.sales_order
        GROUP BY status
      `);
    
    const salesOrderStatusCounts = {};
    salesOrderStatusResult.recordset.forEach(row => {
      salesOrderStatusCounts[row.status] = row.count;
    });

    // 구매주문 상태별 수
    const purchaseOrderStatusResult = await pool.request()
      .query(`
        SELECT status, COUNT(*) AS count
        FROM erp.purchase_order
        GROUP BY status
      `);
    
    const purchaseOrderStatusCounts = {};
    purchaseOrderStatusResult.recordset.forEach(row => {
      purchaseOrderStatusCounts[row.status] = row.count;
    });

    // 납기 준수율 계산
    const deliveryComplianceResult = await pool.request()
      .query(`
        SELECT 
          COUNT(*) AS total,
          SUM(CASE WHEN (due_date >= GETDATE() OR status IN ('completed', 'finished')) THEN 1 ELSE 0 END) AS on_time,
          SUM(CASE WHEN (due_date < GETDATE() AND status NOT IN ('completed', 'finished') AND (status IS NULL OR status != 'cancelled')) THEN 1 ELSE 0 END) AS delayed
        FROM erp.work_order
        WHERE status IS NULL OR status != 'cancelled'
      `);
    
    const deliveryCompliance = deliveryComplianceResult.recordset[0];
    const total = parseInt(deliveryCompliance.total) || 0;
    const onTime = parseInt(deliveryCompliance.on_time) || 0;
    const delayed = parseInt(deliveryCompliance.delayed) || 0;
    const complianceRate = total > 0 
      ? Math.round((onTime / total) * 100)
      : 0;

    // 월별 납기 준수율 추이 (최근 6개월)
    const monthlyComplianceResult = await pool.request()
      .query(`
        SELECT 
          FORMAT(created_at, 'yyyy-MM') AS month,
          COUNT(*) AS total,
          SUM(CASE WHEN (due_date >= GETDATE() OR status IN ('completed', 'finished')) THEN 1 ELSE 0 END) AS on_time
        FROM erp.work_order
        WHERE created_at >= DATEADD(MONTH, -6, GETDATE())
          AND (status IS NULL OR status != 'cancelled')
        GROUP BY FORMAT(created_at, 'yyyy-MM')
        ORDER BY month ASC
      `);
    
    const monthlyCompliance = monthlyComplianceResult.recordset.map(row => {
      const total = parseInt(row.total) || 0;
      const onTime = parseInt(row.on_time) || 0;
      return {
        month: row.month,
        total: total,
        on_time: onTime,
        compliance_rate: total > 0 ? Math.round((onTime / total) * 100) : 0
      };
    });

    // 납기 지연 작업지시 목록 (상위 10개)
    const delayedWorkOrdersResult = await pool.request()
      .query(`
        SELECT TOP 10
          wo.work_order_id,
          wo.product_code,
          ISNULL(p.product_name, wo.product_code) AS product_name,
          wo.quantity,
          wo.due_date,
          wo.status,
          DATEDIFF(DAY, wo.due_date, GETDATE()) AS delay_days
        FROM erp.work_order wo
        LEFT JOIN erp.product p ON wo.product_code = p.product_code
        WHERE wo.due_date < GETDATE()
          AND wo.status NOT IN ('completed', 'finished')
          AND (wo.status IS NULL OR wo.status != 'cancelled')
        ORDER BY delay_days DESC, wo.due_date ASC
      `);
    
    const delayedWorkOrders = delayedWorkOrdersResult.recordset.map(row => ({
      work_order_id: row.work_order_id,
      product_code: row.product_code,
      product_name: row.product_name,
      quantity: parseInt(row.quantity) || 0,
      due_date: row.due_date ? new Date(row.due_date).toISOString() : null,
      status: row.status,
      delay_days: parseInt(row.delay_days) || 0
    }));

    // 전체 재고 현황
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
    
    const inventoryByWarehouse = [];
    inventoryByWarehouseResult.recordset.forEach(row => {
      inventoryByWarehouse.push({
        warehouse_code: row.location_code,
        quantity: row.total_quantity
      });
    });

    // 월별 작업지시 통계 (최근 6개월)
    const monthlyWorkOrdersResult = await pool.request()
      .query(`
        SELECT 
          FORMAT(created_at, 'yyyy-MM') AS month,
          COUNT(*) AS count
        FROM erp.work_order
        WHERE created_at >= DATEADD(MONTH, -6, GETDATE())
        GROUP BY FORMAT(created_at, 'yyyy-MM')
        ORDER BY month ASC
      `);
    
    const monthlyWorkOrders = monthlyWorkOrdersResult.recordset.map(row => ({
      month: row.month,
      count: row.count
    }));

    // 제품별 생산량 통계 (상위 10개)
    const productProductionResult = await pool.request()
      .query(`
        SELECT TOP 10
          w.product_code,
          ISNULL(p.product_name, w.product_code) AS product_name,
          SUM(w.quantity) AS total_quantity
        FROM erp.work_order w
        LEFT JOIN erp.product p ON w.product_code = p.product_code
        WHERE w.status IN ('completed', 'finished') OR w.status IS NULL
        GROUP BY w.product_code, p.product_name
        ORDER BY total_quantity DESC
      `);
    
    const productProduction = productProductionResult.recordset.map(row => ({
      product_code: row.product_code,
      product_name: row.product_name,
      quantity: row.total_quantity
    }));

    // 고객별 판매 통계 (상위 10개)
    const customerSalesResult = await pool.request()
      .query(`
        SELECT TOP 10
          c.customer_code,
          c.customer_name,
          COUNT(so.sales_order_id) AS order_count,
          CAST(0 AS DECIMAL(18, 2)) AS total_amount
        FROM erp.customer c
        LEFT JOIN erp.sales_order so ON c.customer_code = so.customer_code
        GROUP BY c.customer_code, c.customer_name
        HAVING COUNT(so.sales_order_id) > 0
        ORDER BY order_count DESC
      `);
    
    const customerSales = customerSalesResult.recordset.map(row => ({
      customer_code: row.customer_code,
      customer_name: row.customer_name,
      order_count: row.order_count,
      total_amount: 0
    }));

    res.json({
      total_work_orders: totalWorkOrders,
      work_order_status: statusCounts,
      shipment_status: shipmentStatusCounts,
      sales_order_status: salesOrderStatusCounts,
      purchase_order_status: purchaseOrderStatusCounts,
      delivery_compliance_rate: complianceRate,
      delivery_compliance_detail: {
        total: total,
        on_time: onTime,
        delayed: delayed
      },
      monthly_compliance: monthlyCompliance,
      delayed_work_orders: delayedWorkOrders,
      inventory_by_location_type: inventoryByLocationType,
      total_inventory: totalInventory,
      inventory_by_warehouse: inventoryByWarehouse,
      monthly_work_orders: monthlyWorkOrders,
      product_production: productProduction,
      customer_sales: customerSales
    });
  } catch (error) {
    console.error('Analytics summary error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

