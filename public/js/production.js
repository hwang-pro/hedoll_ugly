const API_BASE = '/api/dashboard/work-orders';

let workOrdersData = {
    work_orders: [],
    pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    }
};

let currentPage = 1;
let itemsPerPage = 20;
let sortColumn = 'work_order_id';
let sortOrder = 'DESC';
let searchQuery = '';
let statusFilter = 'all';
let editingWorkOrderId = null;

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadWorkOrders();
    setupEventListeners();
    setTodayDate();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 검색
    const searchInput = document.getElementById('work-order-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.trim();
            currentPage = 1;
            loadWorkOrders();
        }, 500);
    });

    // 상태 필터
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            statusFilter = btn.getAttribute('data-status');
            currentPage = 1;
            loadWorkOrders();
        });
    });

    // 페이지네이션
    document.getElementById('prev-page').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadWorkOrders();
        }
    });

    document.getElementById('next-page').addEventListener('click', () => {
        if (currentPage < workOrdersData.pagination.totalPages) {
            currentPage++;
            loadWorkOrders();
        }
    });

    // 작업지시 등록 버튼
    document.getElementById('add-work-order-btn').addEventListener('click', () => {
        openWorkOrderForm();
    });

    // Export 버튼
    document.getElementById('export-btn').addEventListener('click', () => {
        exportData();
    });

    // 새로고침 버튼
    document.getElementById('refresh-btn').addEventListener('click', () => {
        loadWorkOrders();
    });

    // 모달 닫기
    document.getElementById('close-detail-modal-btn').addEventListener('click', () => {
        closeWorkOrderDetailModal();
    });

    document.getElementById('close-form-modal-btn').addEventListener('click', () => {
        closeWorkOrderFormModal();
    });

    document.getElementById('cancel-form-btn').addEventListener('click', () => {
        closeWorkOrderFormModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('work-order-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'work-order-detail-modal') {
            closeWorkOrderDetailModal();
        }
    });

    document.getElementById('work-order-form-modal').addEventListener('click', (e) => {
        if (e.target.id === 'work-order-form-modal') {
            closeWorkOrderFormModal();
        }
    });

    // 폼 제출
    document.getElementById('work-order-form').addEventListener('submit', handleFormSubmit);

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeWorkOrderDetailModal();
            closeWorkOrderFormModal();
        }
    });
}

// 오늘 날짜를 기본값으로 설정
function setTodayDate() {
    const today = new Date().toISOString().split('T')[0];
    const startDateInput = document.getElementById('start-date');
    if (startDateInput && !startDateInput.value) {
        startDateInput.value = today;
    }
}

// 작업지시 목록 로드
async function loadWorkOrders() {
    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: itemsPerPage,
            sort_by: sortColumn,
            order: sortOrder
        });
        
        if (statusFilter !== 'all') {
            params.append('status', statusFilter);
        }

        const response = await fetch(`${API_BASE}?${params}`);
        if (!response.ok) {
            throw new Error('작업지시 목록 로드 실패');
        }
        const data = await response.json();
        workOrdersData.work_orders = data.work_orders || [];
        workOrdersData.pagination = data.pagination || workOrdersData.pagination;
        
        // 검색 필터링 (클라이언트 사이드)
        if (searchQuery) {
            workOrdersData.work_orders = workOrdersData.work_orders.filter(wo => {
                const searchLower = searchQuery.toLowerCase();
                return (
                    (wo.work_order_number && wo.work_order_number.toString().toLowerCase().includes(searchLower)) ||
                    (wo.product_code && wo.product_code.toLowerCase().includes(searchLower)) ||
                    (wo.product_name && wo.product_name.toLowerCase().includes(searchLower))
                );
            });
        }
        
        renderTable();
        updatePagination();
    } catch (error) {
        console.error('작업지시 목록 로드 실패:', error);
        const tbody = document.getElementById('work-orders-table-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        데이터를 불러올 수 없습니다
                    </td>
                </tr>
            `;
        }
    }
}

// 테이블 렌더링
function renderTable() {
    const tbody = document.getElementById('work-orders-table-body');
    if (!tbody) return;

    if (workOrdersData.work_orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    작업지시 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = workOrdersData.work_orders.map((wo) => {
        const statusBadge = getStatusBadge(wo.status);
        const priorityBadge = getPriorityBadge(wo.priority);
        const startDate = wo.start_date ? new Date(wo.start_date).toLocaleDateString('ko-KR') : '-';
        const dueDate = wo.due_date ? new Date(wo.due_date).toLocaleDateString('ko-KR') : '-';
        
        return `
            <tr class="work-order-row" data-id="${wo.work_order_id}" style="cursor: pointer;">
                <td><strong>${wo.work_order_number || wo.work_order_id || '-'}</strong></td>
                <td>${wo.product_code || '-'}</td>
                <td>${wo.product_name || '-'}</td>
                <td>${wo.quantity || 0} EA</td>
                <td>${statusBadge}</td>
                <td>${priorityBadge}</td>
                <td>${wo.line_code || wo.line_number || '-'}</td>
                <td>${startDate}</td>
                <td>${dueDate}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewWorkOrderDetail(${wo.work_order_id})" title="상세보기">상세</button>
                        <button class="btn-icon btn-edit" onclick="event.stopPropagation(); editWorkOrder(${wo.work_order_id})" title="수정">수정</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.work-order-row').forEach(row => {
        row.addEventListener('click', () => {
            const workOrderId = row.getAttribute('data-id');
            if (workOrderId) {
                viewWorkOrderDetail(parseInt(workOrderId));
            }
        });
    });
}

// 상태 배지 생성
function getStatusBadge(status) {
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', bg: '#fef3c7' },
        'processing': { label: '진행중', color: '#3b82f6', bg: '#dbeafe' },
        'completed': { label: '완료', color: '#10b981', bg: '#d1fae5' },
        'cancelled': { label: '취소', color: '#ef4444', bg: '#fee2e2' }
    };
    const statusInfo = statusMap[status] || { label: status || '-', color: '#64748b', bg: '#f1f5f9' };
    return `<span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 600; background: ${statusInfo.bg}; color: ${statusInfo.color};">${statusInfo.label}</span>`;
}

// 우선순위 배지 생성
function getPriorityBadge(priority) {
    const priorityMap = {
        'high': { label: '높음', color: '#ef4444' },
        'medium': { label: '보통', color: '#f59e0b' },
        'low': { label: '낮음', color: '#10b981' }
    };
    const priorityInfo = priorityMap[priority] || { label: priority || '-', color: '#64748b' };
    return `<span style="color: ${priorityInfo.color}; font-weight: 600;">${priorityInfo.label}</span>`;
}

// 페이지네이션 업데이트
function updatePagination() {
    const pagination = workOrdersData.pagination;
    
    document.getElementById('total-count').textContent = pagination.total || 0;
    document.getElementById('current-page').textContent = pagination.page || 1;
    document.getElementById('total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

// 작업지시 상세 정보 표시
async function viewWorkOrderDetail(workOrderId) {
    try {
        const workOrder = workOrdersData.work_orders.find(wo => wo.work_order_id === workOrderId);
        if (!workOrder) {
            alert('작업지시를 찾을 수 없습니다.');
            return;
        }
        
        renderWorkOrderDetail(workOrder);
        document.getElementById('work-order-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // BOM 정보 로드 시도
        try {
            const bomResponse = await fetch(`/api/workorders/${workOrderId}/bom`);
            if (bomResponse.ok) {
                const bomData = await bomResponse.json();
                renderBOMInfo(bomData);
            }
        } catch (error) {
            console.log('BOM 정보를 불러올 수 없습니다:', error);
        }
    } catch (error) {
        console.error('작업지시 상세 정보 로드 실패:', error);
        alert('작업지시 상세 정보를 불러올 수 없습니다.');
    }
}

// 작업지시 상세 정보 렌더링
function renderWorkOrderDetail(workOrder) {
    const content = document.getElementById('work-order-detail-content');
    
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    const statusBadge = getStatusBadge(workOrder.status);
    const priorityBadge = getPriorityBadge(workOrder.priority);

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>작업지시번호</label>
                    <div class="detail-value"><strong>${workOrder.work_order_number || workOrder.work_order_id || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>제품코드</label>
                    <div class="detail-value">${workOrder.product_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>제품명</label>
                    <div class="detail-value"><strong>${workOrder.product_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>수량</label>
                    <div class="detail-value">${workOrder.quantity || 0} EA</div>
                </div>
                <div class="detail-item">
                    <label>상태</label>
                    <div class="detail-value">${statusBadge}</div>
                </div>
                <div class="detail-item">
                    <label>우선순위</label>
                    <div class="detail-value">${priorityBadge}</div>
                </div>
                <div class="detail-item">
                    <label>생산라인</label>
                    <div class="detail-value">${workOrder.line_code || workOrder.line_number || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>고객명</label>
                    <div class="detail-value">${workOrder.customer_name || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>시작일</label>
                    <div class="detail-value">${formatDate(workOrder.start_date)}</div>
                </div>
                <div class="detail-item">
                    <label>납기일</label>
                    <div class="detail-value">${formatDate(workOrder.due_date)}</div>
                </div>
            </div>
        </div>
        <div id="bom-section" class="detail-section" style="display: none;">
            <h3 class="detail-section-title">BOM 정보</h3>
            <div id="bom-content"></div>
        </div>
    `;
}

// BOM 정보 렌더링
function renderBOMInfo(bomData) {
    const bomSection = document.getElementById('bom-section');
    const bomContent = document.getElementById('bom-content');
    
    if (!bomData.bom || bomData.bom.length === 0) {
        bomContent.innerHTML = '<p style="color: var(--text-secondary);">BOM 정보가 없습니다.</p>';
        bomSection.style.display = 'block';
        return;
    }

    let html = `
        <div class="table-container" style="margin-top: 15px;">
            <table class="data-table" style="font-size: 0.9rem;">
                <thead>
                    <tr>
                        <th>자재코드</th>
                        <th>자재명</th>
                        <th>규격</th>
                        <th>단위</th>
                        <th>BOM 수량</th>
                        <th>필요 수량</th>
                        <th>창고 재고</th>
                        <th>라인사이드 재고</th>
                        <th>총 재고</th>
                        <th>재고 상태</th>
                    </tr>
                </thead>
                <tbody>
    `;

    bomData.bom.forEach(item => {
        const stockStatus = item.stock_status === 'sufficient' 
            ? '<span style="color: #10b981; font-weight: 600;">충분</span>'
            : '<span style="color: #ef4444; font-weight: 600;">부족</span>';
        
        html += `
            <tr>
                <td>${item.material_code || '-'}</td>
                <td><strong>${item.material_name || '-'}</strong></td>
                <td>${item.specification || '-'}</td>
                <td>${item.unit || '-'}</td>
                <td>${item.bom_quantity || 0}</td>
                <td><strong>${item.required_quantity || 0}</strong></td>
                <td>${item.warehouse_stock || 0}</td>
                <td>${item.line_side_stock || 0}</td>
                <td>${item.total_stock || 0}</td>
                <td>${stockStatus}</td>
            </tr>
        `;
    });

    html += `
                </tbody>
            </table>
        </div>
    `;

    bomContent.innerHTML = html;
    bomSection.style.display = 'block';
}

// 작업지시 등록 폼 열기
function openWorkOrderForm(workOrderId = null) {
    editingWorkOrderId = workOrderId;
    const form = document.getElementById('work-order-form');
    const modalTitle = document.getElementById('form-modal-title');
    
    if (workOrderId) {
        modalTitle.textContent = '작업지시 수정';
        const workOrder = workOrdersData.work_orders.find(wo => wo.work_order_id === workOrderId);
        if (workOrder) {
            document.getElementById('work-order-number').value = workOrder.work_order_number || '';
            document.getElementById('product-code').value = workOrder.product_code || '';
            document.getElementById('product-name').value = workOrder.product_name || '';
            document.getElementById('quantity').value = workOrder.quantity || 1;
            document.getElementById('priority').value = workOrder.priority || 'medium';
            document.getElementById('status').value = workOrder.status || 'pending';
            document.getElementById('line-number').value = workOrder.line_code || workOrder.line_number || '';
            document.getElementById('start-date').value = workOrder.start_date ? workOrder.start_date.split('T')[0] : '';
            document.getElementById('due-date').value = workOrder.due_date ? workOrder.due_date.split('T')[0] : '';
        }
    } else {
        modalTitle.textContent = '작업지시 등록';
        form.reset();
        setTodayDate();
    }
    
    document.getElementById('work-order-form-modal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

// 작업지시 수정
function editWorkOrder(workOrderId) {
    openWorkOrderForm(workOrderId);
}

// 폼 제출 처리
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        work_order_number: document.getElementById('work-order-number').value.trim(),
        product_code: document.getElementById('product-code').value.trim(),
        product_name: document.getElementById('product-name').value.trim(),
        quantity: parseInt(document.getElementById('quantity').value) || 1,
        priority: document.getElementById('priority').value,
        status: document.getElementById('status').value,
        line_number: document.getElementById('line-number').value.trim() || null,
        start_date: document.getElementById('start-date').value || null,
        due_date: document.getElementById('due-date').value || null
    };

    if (!formData.work_order_number || !formData.product_code) {
        alert('작업지시번호와 제품코드는 필수 항목입니다.');
        return;
    }

    try {
        let response;
        if (editingWorkOrderId) {
            // 수정 (칸반 API 사용)
            response = await fetch(`/api/kanban/work-orders/${editingWorkOrderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            // 등록 (칸반 API 사용)
            response = await fetch('/api/kanban/work-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '작업지시 저장 실패');
        }

        closeWorkOrderFormModal();
        loadWorkOrders();
        alert(editingWorkOrderId ? '작업지시가 수정되었습니다.' : '작업지시가 등록되었습니다.');
    } catch (error) {
        console.error('작업지시 저장 실패:', error);
        alert(error.message || '작업지시 저장에 실패했습니다.');
    }
}

// 모달 닫기
function closeWorkOrderDetailModal() {
    document.getElementById('work-order-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeWorkOrderFormModal() {
    document.getElementById('work-order-form-modal').style.display = 'none';
    document.body.style.overflow = '';
    editingWorkOrderId = null;
}

// 데이터 내보내기
async function exportData() {
    try {
        const params = new URLSearchParams({
            page: 1,
            limit: 10000,
            sort_by: sortColumn,
            order: sortOrder
        });
        
        if (statusFilter !== 'all') {
            params.append('status', statusFilter);
        }

        const response = await fetch(`${API_BASE}?${params}`);
        const data = await response.json();
        const allWorkOrders = data.work_orders || [];
        
        const headers = ['작업지시번호', '제품코드', '제품명', '수량', '상태', '우선순위', '생산라인', '시작일', '납기일'];
        const rows = allWorkOrders.map(wo => [
            wo.work_order_number || wo.work_order_id || '-',
            wo.product_code || '-',
            wo.product_name || '-',
            wo.quantity || 0,
            wo.status || '-',
            wo.priority || '-',
            wo.line_code || wo.line_number || '-',
            wo.start_date ? new Date(wo.start_date).toLocaleDateString('ko-KR') : '-',
            wo.due_date ? new Date(wo.due_date).toLocaleDateString('ko-KR') : '-'
        ]);
        
        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `작업지시목록_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error('데이터 내보내기 실패:', error);
        alert('데이터 내보내기에 실패했습니다.');
    }
}

