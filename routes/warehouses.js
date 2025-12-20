const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/warehouses - 창고 목록 조회
router.get('/', async (req, res) => {
  try {
    const pool = await getPool();
    
    const result = await pool.request()
      .query(`
        SELECT 
          warehouse_code,
          warehouse_name,
          warehouse_type,
          created_at
        FROM erp.warehouse
        ORDER BY warehouse_code
      `);

    res.json({
      warehouses: result.recordset
    });
  } catch (error) {
    console.error('Get warehouses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/warehouses/:code/inventory - 창고별 재고 현황
router.get('/:code/inventory', async (req, res) => {
  try {
    const { code } = req.params;
    const pool = await getPool();
    
    const result = await pool.request()
      .input('warehouse_code', sql.NVarChar, code)
      .query(`
        SELECT 
          i.material_code,
          m.material_name,
          i.quantity
        FROM erp.inventory i
        JOIN erp.material m ON i.material_code = m.material_code
        WHERE i.location_type = 'WAREHOUSE' 
          AND i.location_code = @warehouse_code
        ORDER BY i.material_code
      `);

    res.json({
      warehouse_code: code,
      inventory: result.recordset
    });
  } catch (error) {
    console.error('Get warehouse inventory error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
