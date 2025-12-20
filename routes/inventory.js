const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../config/database');

// GET /api/inventory - 재고 목록 조회 (특정 경로보다 먼저 정의)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, location_type, location_code, sort_by = 'material_code', order = 'ASC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    let query = `
      SELECT 
        i.material_code,
        m.material_name,
        NULL AS specification,
        m.unit,
        i.location_type,
        i.location_code,
        i.location_code AS location_name,
        i.quantity,
        GETDATE() AS created_at,
        GETDATE() AS updated_at
      FROM erp.inventory i
      LEFT JOIN erp.material m ON i.material_code = m.material_code
      WHERE 1=1
    `;

    if (location_type) {
      query += ` AND i.location_type = @location_type`;
    }

    if (location_code) {
      query += ` AND i.location_code = @location_code`;
    }

    if (search) {
      query += ` AND (i.material_code LIKE @search OR m.material_name LIKE @search OR i.location_code LIKE @search)`;
    }

    // 정렬
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // 정렬 컬럼 매핑
    const sortColumnMap = {
      'material_code': 'i.material_code',
      'material_name': 'm.material_name',
      'location_type': 'i.location_type',
      'location_code': 'i.location_code',
      'quantity': 'i.quantity'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'i.material_code';
    
    query += ` ORDER BY ${actualSortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (location_type) {
      request.input('location_type', sql.NVarChar, location_type);
    }

    if (location_code) {
      request.input('location_code', sql.NVarChar, location_code);
    }

    if (search) {
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM erp.inventory i
      LEFT JOIN erp.material m ON i.material_code = m.material_code
      WHERE 1=1
    `;

    if (location_type) {
      countQuery += ` AND i.location_type = @location_type`;
    }

    if (location_code) {
      countQuery += ` AND i.location_code = @location_code`;
    }

    if (search) {
      countQuery += ` AND (i.material_code LIKE @search OR m.material_name LIKE @search OR i.location_code LIKE @search)`;
    }

    const countRequest = pool.request();
    if (location_type) {
      countRequest.input('location_type', sql.NVarChar, location_type);
    }
    if (location_code) {
      countRequest.input('location_code', sql.NVarChar, location_code);
    }
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      inventory: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get inventory list error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/inventory/transactions - 재고 거래 이력 조회 (특정 경로보다 먼저 정의)
router.get('/transactions', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, transaction_type, material_code, sort_by = 'created_at', order = 'DESC' } = req.query;
    const offset = (page - 1) * limit;

    const pool = await getPool();
    
    // material_movement 테이블 사용
    let query = `
      SELECT 
        mm.movement_id AS transaction_id,
        mm.material_code,
        m.material_name,
        mm.from_location AS location_code,
        CASE 
          WHEN mm.from_location IS NULL AND mm.to_location IS NOT NULL THEN 'IN'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NULL THEN 'OUT'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NOT NULL THEN 'TRANSFER'
          ELSE 'UNKNOWN'
        END AS transaction_type,
        mm.quantity,
        mm.to_location AS to_location_code,
        mm.work_order_id,
        NULL AS notes,
        mm.created_at,
        NULL AS created_by
      FROM erp.material_movement mm
      LEFT JOIN erp.material m ON mm.material_code = m.material_code
      WHERE 1=1
    `;

    if (transaction_type) {
      query += ` AND (
        CASE 
          WHEN mm.from_location IS NULL AND mm.to_location IS NOT NULL THEN 'IN'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NULL THEN 'OUT'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NOT NULL THEN 'TRANSFER'
          ELSE 'UNKNOWN'
        END
      ) = @transaction_type`;
    }

    if (material_code) {
      query += ` AND mm.material_code = @material_code`;
    }

    if (search) {
      query += ` AND (mm.material_code LIKE @search OR m.material_name LIKE @search OR mm.from_location LIKE @search OR mm.to_location LIKE @search)`;
    }

    // 정렬
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // 정렬 컬럼 매핑
    const sortColumnMap = {
      'transaction_id': 'mm.movement_id',
      'material_code': 'mm.material_code',
      'transaction_type': 'transaction_type',
      'created_at': 'mm.created_at'
    };
    const actualSortColumn = sortColumnMap[sort_by] || 'mm.created_at';
    
    query += ` ORDER BY ${actualSortColumn} ${sortOrder}`;
    query += ` OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`;

    const request = pool.request()
      .input('offset', sql.Int, offset)
      .input('limit', sql.Int, parseInt(limit));

    if (transaction_type) {
      request.input('transaction_type', sql.NVarChar, transaction_type);
    }

    if (material_code) {
      request.input('material_code', sql.NVarChar, material_code);
    }

    if (search) {
      request.input('search', sql.NVarChar, `%${search}%`);
    }

    const result = await request.query(query);

    // 전체 개수 조회
    let countQuery = `
      SELECT COUNT(*) AS total
      FROM erp.material_movement mm
      LEFT JOIN erp.material m ON mm.material_code = m.material_code
      WHERE 1=1
    `;

    if (transaction_type) {
      countQuery += ` AND (
        CASE 
          WHEN mm.from_location IS NULL AND mm.to_location IS NOT NULL THEN 'IN'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NULL THEN 'OUT'
          WHEN mm.from_location IS NOT NULL AND mm.to_location IS NOT NULL THEN 'TRANSFER'
          ELSE 'UNKNOWN'
        END
      ) = @transaction_type`;
    }

    if (material_code) {
      countQuery += ` AND mm.material_code = @material_code`;
    }

    if (search) {
      countQuery += ` AND (mm.material_code LIKE @search OR m.material_name LIKE @search OR mm.from_location LIKE @search OR mm.to_location LIKE @search)`;
    }

    const countRequest = pool.request();
    if (transaction_type) {
      countRequest.input('transaction_type', sql.NVarChar, transaction_type);
    }
    if (material_code) {
      countRequest.input('material_code', sql.NVarChar, material_code);
    }
    if (search) {
      countRequest.input('search', sql.NVarChar, `%${search}%`);
    }
    const countResult = await countRequest.query(countQuery);

    res.json({
      transactions: result.recordset,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: countResult.recordset[0].total,
        totalPages: Math.ceil(countResult.recordset[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Get inventory transactions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/inventory/consume
router.post('/consume', async (req, res) => {
  try {
    const { material_code, quantity, location_code, work_order_id, notes } = req.body;

    if (!material_code || !quantity || !location_code) {
      return res.status(400).json({ error: 'Material code, quantity, and location code are required' });
    }

    if (quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' });
    }

    const pool = await getPool();
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      // 재고 확인
      const checkResult = await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('location_code', sql.NVarChar, location_code)
        .query(`
          SELECT SUM(quantity) AS available_quantity
          FROM inventory
          WHERE material_code = @material_code AND location_code = @location_code
        `);

      const availableQuantity = checkResult.recordset[0].available_quantity || 0;
      if (availableQuantity < quantity) {
        await transaction.rollback();
        return res.status(400).json({ 
          error: 'Insufficient inventory',
          available: availableQuantity,
          requested: quantity
        });
      }

      // 재고 차감
      await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('location_code', sql.NVarChar, location_code)
        .input('quantity', sql.Decimal(18, 2), quantity)
        .input('consumed_by', sql.Int, null)
        .input('work_order_id', sql.Int, work_order_id || null)
        .input('notes', sql.NVarChar, notes || '')
        .query(`
          INSERT INTO inventory_transactions (
            material_code, location_code, transaction_type, quantity, 
            work_order_id, created_by, notes, created_at
          )
          VALUES (@material_code, @location_code, 'consume', -@quantity, 
                  @work_order_id, @consumed_by, @notes, GETDATE())
        `);

      // 재고 업데이트 (FIFO 방식으로 가장 오래된 재고부터 차감)
      await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('location_code', sql.NVarChar, location_code)
        .input('quantity', sql.Decimal(18, 2), quantity)
        .query(`
          UPDATE inventory
          SET quantity = quantity - @quantity
          WHERE inventory_id IN (
            SELECT TOP 1 inventory_id
            FROM inventory
            WHERE material_code = @material_code 
              AND location_code = @location_code
              AND quantity > 0
            ORDER BY created_at ASC
          )
        `);

      await transaction.commit();

      res.status(201).json({
        message: 'Inventory consumed successfully',
        material_code,
        quantity,
        location_code
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Consume inventory error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/inventory/transfer
router.post('/transfer', async (req, res) => {
  try {
    const { material_code, quantity, from_location, to_location, notes } = req.body;

    if (!material_code || !quantity || !from_location || !to_location) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' });
    }

    if (from_location === to_location) {
      return res.status(400).json({ error: 'From and to locations must be different' });
    }

    const pool = await getPool();
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      // 출발지 재고 확인
      const checkResult = await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('from_location', sql.NVarChar, from_location)
        .query(`
          SELECT SUM(quantity) AS available_quantity
          FROM inventory
          WHERE material_code = @material_code AND location_code = @from_location
        `);

      const availableQuantity = checkResult.recordset[0].available_quantity || 0;
      if (availableQuantity < quantity) {
        await transaction.rollback();
        return res.status(400).json({ 
          error: 'Insufficient inventory at source location',
          available: availableQuantity,
          requested: quantity
        });
      }

      // 출발지 재고 차감
      await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('from_location', sql.NVarChar, from_location)
        .input('quantity', sql.Decimal(18, 2), quantity)
        .query(`
          UPDATE inventory
          SET quantity = quantity - @quantity
          WHERE inventory_id IN (
            SELECT TOP 1 inventory_id
            FROM inventory
            WHERE material_code = @material_code 
              AND location_code = @from_location
              AND quantity > 0
            ORDER BY created_at ASC
          )
        `);

      // 도착지 재고 추가
      const toLocationResult = await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('to_location', sql.NVarChar, to_location)
        .query(`
          SELECT location_type, location_name
          FROM locations
          WHERE location_code = @to_location
        `);

      if (toLocationResult.recordset.length === 0) {
        await transaction.rollback();
        return res.status(404).json({ error: 'Destination location not found' });
      }

      const locationInfo = toLocationResult.recordset[0];

      await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('location_code', sql.NVarChar, to_location)
        .input('location_type', sql.NVarChar, locationInfo.location_type)
        .input('location_name', sql.NVarChar, locationInfo.location_name)
        .input('quantity', sql.Decimal(18, 2), quantity)
        .input('transferred_by', sql.Int, null)
        .input('notes', sql.NVarChar, notes || '')
        .query(`
          IF EXISTS (
            SELECT 1 FROM inventory 
            WHERE material_code = @material_code AND location_code = @to_location
          )
          BEGIN
            UPDATE inventory
            SET quantity = quantity + @quantity
            WHERE material_code = @material_code AND location_code = @to_location
          END
          ELSE
          BEGIN
            INSERT INTO inventory (material_code, location_code, location_type, location_name, quantity, created_at)
            VALUES (@material_code, @to_location, @location_type, @location_name, @quantity, GETDATE())
          END
        `);

      // 거래 기록
      await transaction.request()
        .input('material_code', sql.NVarChar, material_code)
        .input('from_location', sql.NVarChar, from_location)
        .input('to_location', sql.NVarChar, to_location)
        .input('quantity', sql.Decimal(18, 2), quantity)
        .input('transferred_by', sql.Int, null)
        .input('notes', sql.NVarChar, notes || '')
        .query(`
          INSERT INTO inventory_transactions (
            material_code, location_code, transaction_type, quantity,
            to_location_code, created_by, notes, created_at
          )
          VALUES (@material_code, @from_location, 'transfer', -@quantity,
                  @to_location, @transferred_by, @notes, GETDATE())
        `);

      await transaction.commit();

      res.status(201).json({
        message: 'Inventory transferred successfully',
        material_code,
        quantity,
        from_location,
        to_location
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Transfer inventory error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/inventory/:material_code - 특정 자재 재고 조회 (마지막에 정의하여 다른 경로와 충돌 방지)
router.get('/:material_code', async (req, res) => {
  try {
    const { material_code } = req.params;

    if (!material_code) {
      return res.status(400).json({ error: 'Material code is required' });
    }

    const pool = await getPool();
    
    // 자재 정보 조회
    const materialResult = await pool.request()
      .input('material_code', sql.NVarChar, material_code)
      .query(`
        SELECT material_code, material_name, NULL AS specification, unit
        FROM erp.material
        WHERE material_code = @material_code
      `);

    if (materialResult.recordset.length === 0) {
      return res.status(404).json({ error: 'Material not found' });
    }

    // 재고 정보 조회 (위치별)
    const inventoryResult = await pool.request()
      .input('material_code', sql.NVarChar, material_code)
      .query(`
        SELECT 
          location_type,
          location_code,
          location_code AS location_name,
          SUM(quantity) AS quantity
        FROM erp.inventory
        WHERE material_code = @material_code
        GROUP BY location_type, location_code
        ORDER BY location_type, location_code
      `);

    // 요약 정보
    const summaryResult = await pool.request()
      .input('material_code', sql.NVarChar, material_code)
      .query(`
        SELECT 
          ISNULL(SUM(CASE WHEN location_type = 'WAREHOUSE' THEN quantity ELSE 0 END), 0) AS warehouse_stock,
          ISNULL(SUM(CASE WHEN location_type = 'LINE' THEN quantity ELSE 0 END), 0) AS line_side_stock,
          ISNULL(SUM(quantity), 0) AS total_stock
        FROM erp.inventory
        WHERE material_code = @material_code
      `);

    res.json({
      material: materialResult.recordset[0],
      locations: inventoryResult.recordset,
      summary: summaryResult.recordset[0]
    });
  } catch (error) {
    console.error('Get inventory error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

