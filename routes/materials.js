const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/materials/:barcode
router.get('/:barcode', async (req, res) => {
  try {
    const { barcode } = req.params;

    if (!barcode) {
      return res.status(400).json({ error: 'Barcode is required' });
    }

    const pool = await getPool();
    const result = await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query(`
        SELECT 
          m.material_code,
          m.material_name,
          m.specification,
          m.unit,
          m.barcode,
          ISNULL(SUM(CASE WHEN i.location_type = 'warehouse' THEN i.quantity ELSE 0 END), 0) AS warehouse_stock,
          ISNULL(SUM(CASE WHEN i.location_type = 'line_side' THEN i.quantity ELSE 0 END), 0) AS line_side_stock,
          ISNULL(SUM(i.quantity), 0) AS total_stock
        FROM materials m
        LEFT JOIN inventory i ON m.material_code = i.material_code
        WHERE m.barcode = @barcode OR m.material_code = @barcode
        GROUP BY m.material_code, m.material_name, m.specification, m.unit, m.barcode
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    const material = result.recordset[0];
    res.json(material);
  } catch (error) {
    console.error('Get material by barcode error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

