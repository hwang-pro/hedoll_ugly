const express = require('express');
const router = express.Router();

// 더미 데이터 - 작업지시 (나중에 데이터베이스로 교체)
// 실제 DB 구조: work_orders 테이블 참고
let workOrders = [
  {
    work_order_id: 1,
    work_order_number: 'WO-2024-001',
    product_code: 'P001',
    product_name: '제품 A',
    quantity: 100,
    status: 'pending',
    priority: 'high',
    start_date: '2024-01-15',
    due_date: '2024-01-20',
    line_number: 'LINE-01',
    created_at: new Date().toISOString()
  },
  {
    work_order_id: 2,
    work_order_number: 'WO-2024-002',
    product_code: 'P002',
    product_name: '제품 B',
    quantity: 50,
    status: 'processing',
    priority: 'medium',
    start_date: '2024-01-14',
    due_date: '2024-01-18',
    line_number: 'LINE-02',
    created_at: new Date().toISOString()
  },
  {
    work_order_id: 3,
    work_order_number: 'WO-2024-003',
    product_code: 'P003',
    product_name: '제품 C',
    quantity: 200,
    status: 'completed',
    priority: 'low',
    start_date: '2024-01-10',
    due_date: '2024-01-12',
    line_number: 'LINE-01',
    created_at: new Date().toISOString()
  }
];

// GET /api/kanban/work-orders - 모든 작업지시 조회 (칸반용)
router.get('/work-orders', (req, res) => {
  res.json({ work_orders: workOrders });
});

// GET /api/kanban/work-orders/:id - 특정 작업지시 조회
router.get('/work-orders/:id', (req, res) => {
  const workOrder = workOrders.find(wo => wo.work_order_id === parseInt(req.params.id));
  if (!workOrder) {
    return res.status(404).json({ error: 'Work order not found' });
  }
  res.json(workOrder);
});

// POST /api/kanban/work-orders - 새 작업지시 생성
router.post('/work-orders', (req, res) => {
  const { 
    work_order_number, 
    product_code, 
    product_name,
    quantity, 
    priority, 
    status,
    start_date,
    due_date,
    line_number
  } = req.body;

  if (!work_order_number || !product_code) {
    return res.status(400).json({ error: '작업지시 번호와 제품 코드는 필수입니다.' });
  }

  // 중복 체크
  const existing = workOrders.find(wo => wo.work_order_number === work_order_number);
  if (existing) {
    return res.status(400).json({ error: '이미 존재하는 작업지시 번호입니다.' });
  }

  const newWorkOrder = {
    work_order_id: workOrders.length > 0 
      ? Math.max(...workOrders.map(wo => wo.work_order_id)) + 1 
      : 1,
    work_order_number,
    product_code,
    product_name: product_name || product_code,
    quantity: quantity || 1,
    status: status || 'pending',
    priority: priority || 'medium',
    start_date: start_date || new Date().toISOString().split('T')[0],
    due_date: due_date || null,
    line_number: line_number || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  workOrders.push(newWorkOrder);
  res.status(201).json(newWorkOrder);
});

// PATCH /api/kanban/work-orders/:id/status - 작업지시 상태 변경 (드래그 앤 드롭)
router.patch('/work-orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: '유효하지 않은 상태입니다.' });
  }

  const workOrder = workOrders.find(wo => wo.work_order_id === parseInt(id));
  if (!workOrder) {
    return res.status(404).json({ error: 'Work order not found' });
  }

  workOrder.status = status;
  workOrder.updated_at = new Date().toISOString();

  res.json(workOrder);
});

// PATCH /api/kanban/work-orders/:id - 작업지시 수정
router.patch('/work-orders/:id', (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  const workOrder = workOrders.find(wo => wo.work_order_id === parseInt(id));
  if (!workOrder) {
    return res.status(404).json({ error: 'Work order not found' });
  }

  // 업데이트 가능한 필드만 수정
  Object.keys(updates).forEach(key => {
    if (key !== 'work_order_id' && key !== 'created_at') {
      workOrder[key] = updates[key];
    }
  });

  workOrder.updated_at = new Date().toISOString();
  res.json(workOrder);
});

// DELETE /api/kanban/work-orders/:id - 작업지시 삭제
router.delete('/work-orders/:id', (req, res) => {
  const { id } = req.params;

  const workOrderIndex = workOrders.findIndex(wo => wo.work_order_id === parseInt(id));
  if (workOrderIndex === -1) {
    return res.status(404).json({ error: 'Work order not found' });
  }

  workOrders.splice(workOrderIndex, 1);
  res.json({ message: '작업지시가 삭제되었습니다.' });
});

module.exports = router;
