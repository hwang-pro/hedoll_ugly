const API_BASE = '/api/kanban';

let workOrders = [];
let stats = {
    pending: 0,
    processing: 0,
    completed: 0,
    cancelled: 0,
    total: 0
};

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadWorkOrders();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 새 작업지시 추가 버튼
    document.getElementById('addWorkOrderBtn').addEventListener('click', () => {
        openWorkOrderModal();
    });

    // 모달 닫기
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    // 작업지시 폼 제출
    document.getElementById('workOrderForm').addEventListener('submit', handleWorkOrderSubmit);

    // 모달 외부 클릭 시 닫기
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

// 작업지시 로드
async function loadWorkOrders() {
    try {
        const response = await fetch(`${API_BASE}/work-orders`);
        const data = await response.json();
        workOrders = data.work_orders || [];
        calculateStats();
        renderKanban();
        updateStats();
    } catch (error) {
        console.error('작업지시 로드 실패:', error);
    }
}

// 통계 계산
function calculateStats() {
    stats = {
        pending: 0,
        processing: 0,
        completed: 0,
        cancelled: 0,
        total: workOrders.length
    };

    workOrders.forEach(wo => {
        if (stats.hasOwnProperty(wo.status)) {
            stats[wo.status]++;
        }
    });
}

// 통계 업데이트
function updateStats() {
    document.getElementById('stat-pending').textContent = stats.pending;
    document.getElementById('stat-processing').textContent = stats.processing;
    document.getElementById('stat-completed').textContent = stats.completed;
    document.getElementById('stat-total').textContent = stats.total;
}

// 칸반 보드 렌더링
function renderKanban() {
    const container = document.getElementById('kanban-container');
    
    const columns = [
        { id: 'pending', name: '대기', status: 'pending' },
        { id: 'processing', name: '진행중', status: 'processing' },
        { id: 'completed', name: '완료', status: 'completed' },
        { id: 'cancelled', name: '취소', status: 'cancelled' }
    ];

    container.innerHTML = `
        <div class="kanban-board">
            <div class="board-header">
                <h2>📋 작업지시 관리</h2>
            </div>
            <div class="columns-container">
                ${columns.map(column => {
                    const columnWorkOrders = workOrders.filter(wo => wo.status === column.status);
                    return `
                        <div class="column" data-status="${column.status}" 
                             ondrop="handleDrop(event)" 
                             ondragover="handleDragOver(event)"
                             ondragleave="handleDragLeave(event)">
                            <div class="column-header">
                                <h3>${column.name}</h3>
                                <span class="task-count">${columnWorkOrders.length}</span>
                            </div>
                            <div class="task-list">
                                ${columnWorkOrders.length > 0 
                                    ? columnWorkOrders.map(wo => createWorkOrderCardHTML(wo)).join('')
                                    : `<div class="empty-state">
                                        <div class="empty-state-icon">📭</div>
                                        <div class="empty-state-text">작업지시가 없습니다</div>
                                       </div>`
                                }
                            </div>
                            ${column.status !== 'completed' && column.status !== 'cancelled' 
                                ? `<button class="add-work-order-btn" onclick="openWorkOrderModal('${column.status}')">
                                    + 작업지시 추가
                                   </button>`
                                : ''
                            }
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    // 드래그 이벤트 재설정
    setupDragAndDrop();
}

// 작업지시 카드 HTML 생성
function createWorkOrderCardHTML(workOrder) {
    const priorityClass = `priority-${workOrder.priority || 'medium'}`;
    const statusClass = `status-${workOrder.status}`;
    const dueDateText = workOrder.due_date 
        ? new Date(workOrder.due_date).toLocaleDateString('ko-KR') 
        : '-';
    const startDateText = workOrder.start_date 
        ? new Date(workOrder.start_date).toLocaleDateString('ko-KR') 
        : '-';

    return `
        <div class="work-order-card ${statusClass}" 
             draggable="true" 
             data-work-order-id="${workOrder.work_order_id || workOrder.id}"
             data-status="${workOrder.status}">
            <div class="card-header">
                <div class="work-order-number">${workOrder.work_order_number || `WO-${workOrder.work_order_id || workOrder.id}`}</div>
                <div class="work-order-actions">
                    <button class="btn-icon btn-view" onclick="viewWorkOrderDetails(${workOrder.work_order_id || workOrder.id})" title="상세보기">👁️</button>
                    <button class="btn-icon btn-delete" onclick="deleteWorkOrder(${workOrder.work_order_id || workOrder.id}, '${workOrder.status}')" title="삭제">×</button>
                </div>
            </div>
            <div class="product-info">
                <div class="product-name">${workOrder.product_name || workOrder.product_code || '제품명 없음'}</div>
                <div class="product-code">${workOrder.product_code || ''}</div>
            </div>
            <div class="work-order-details">
                <div class="detail-item">
                    <span class="detail-label">수량:</span>
                    <span class="detail-value">${workOrder.quantity || 0} EA</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">라인:</span>
                    <span class="detail-value">${workOrder.line_number || '-'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-label">시작일:</span>
                    <span class="detail-value">${startDateText}</span>
                </div>
            </div>
            <div class="card-footer">
                <span class="priority-badge ${priorityClass}">
                    ${workOrder.priority === 'high' ? '높음' : workOrder.priority === 'medium' ? '보통' : '낮음'}
                </span>
                <span class="due-date">📅 ${dueDateText}</span>
            </div>
        </div>
    `;
}

// 드래그 앤 드롭 설정
function setupDragAndDrop() {
    document.querySelectorAll('.work-order-card').forEach(card => {
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
    });
}

function handleDragStart(e) {
    e.dataTransfer.setData('text/plain', e.target.dataset.workOrderId);
    e.target.classList.add('dragging');
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.column').forEach(col => {
        col.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    const workOrderId = parseInt(e.dataTransfer.getData('text/plain'));
    const targetColumn = e.currentTarget.closest('.column');
    const targetStatus = targetColumn.dataset.status;
    
    // 원본 작업지시 찾기
    const workOrder = workOrders.find(wo => (wo.work_order_id || wo.id) === workOrderId);
    if (!workOrder) return;
    
    const fromStatus = workOrder.status;
    
    // 같은 상태면 리턴
    if (fromStatus === targetStatus) return;
    
    // 작업지시 상태 변경
    moveWorkOrder(workOrderId, fromStatus, targetStatus);
}

// 작업지시 상태 변경
async function moveWorkOrder(workOrderId, fromStatus, toStatus) {
    try {
        const response = await fetch(`${API_BASE}/work-orders/${workOrderId}/status`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: toStatus
            })
        });
        
        if (response.ok) {
            await loadWorkOrders();
        } else {
            const error = await response.json();
            alert(`상태 변경 실패: ${error.error || '알 수 없는 오류'}`);
        }
    } catch (error) {
        console.error('작업지시 상태 변경 실패:', error);
        alert('작업지시 상태 변경 중 오류가 발생했습니다.');
    }
}

// 작업지시 모달 열기
function openWorkOrderModal(status = null) {
    const modal = document.getElementById('workOrderModal');
    const form = document.getElementById('workOrderForm');
    
    form.reset();
    if (status) {
        document.getElementById('workOrderStatus').value = status;
    }
    
    // 오늘 날짜를 기본값으로 설정
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('workOrderStartDate').value = today;
    
    modal.style.display = 'block';
    document.getElementById('workOrderNumber').focus();
}

// 작업지시 생성
async function handleWorkOrderSubmit(e) {
    e.preventDefault();
    
    const formData = {
        work_order_number: document.getElementById('workOrderNumber').value.trim(),
        product_code: document.getElementById('workOrderProductCode').value.trim(),
        product_name: document.getElementById('workOrderProductName').value.trim(),
        quantity: parseInt(document.getElementById('workOrderQuantity').value) || 1,
        priority: document.getElementById('workOrderPriority').value,
        status: document.getElementById('workOrderStatus').value,
        start_date: document.getElementById('workOrderStartDate').value,
        due_date: document.getElementById('workOrderDueDate').value || null,
        line_number: document.getElementById('workOrderLineNumber').value.trim() || null
    };
    
    if (!formData.work_order_number || !formData.product_code) {
        alert('작업지시 번호와 제품 코드는 필수입니다.');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/work-orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (response.ok) {
            document.getElementById('workOrderModal').style.display = 'none';
            await loadWorkOrders();
        } else {
            const error = await response.json();
            alert(`작업지시 생성 실패: ${error.error || '알 수 없는 오류'}`);
        }
    } catch (error) {
        console.error('작업지시 생성 실패:', error);
        alert('작업지시 생성 중 오류가 발생했습니다.');
    }
}

// 작업지시 삭제
async function deleteWorkOrder(workOrderId, status) {
    if (!confirm('이 작업지시를 삭제하시겠습니까?')) return;
    
    try {
        const response = await fetch(`${API_BASE}/work-orders/${workOrderId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            await loadWorkOrders();
        } else {
            const error = await response.json();
            alert(`작업지시 삭제 실패: ${error.error || '알 수 없는 오류'}`);
        }
    } catch (error) {
        console.error('작업지시 삭제 실패:', error);
        alert('작업지시 삭제 중 오류가 발생했습니다.');
    }
}

// 작업지시 상세보기
async function viewWorkOrderDetails(workOrderId) {
    try {
        // 실제 API 연동 시 /api/workorders/:id/bom 사용
        alert(`작업지시 상세보기 (ID: ${workOrderId})\n\n나중에 DB 연동 시 BOM 정보를 표시합니다.`);
    } catch (error) {
        console.error('작업지시 상세 조회 실패:', error);
    }
}
