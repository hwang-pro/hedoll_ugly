const API_BASE_ORDERS = '/api/purchases/orders';
const API_BASE_MATERIALS = '/api/purchases/materials';
const API_BASE_REQUESTS = '/api/purchases/requests';

let currentTab = 'orders';
let ordersData = {
    purchase_orders: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};
let materialsData = {
    materials: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};
let requestsData = {
    requests: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};

let ordersPage = 1;
let materialsPage = 1;
let requestsPage = 1;
let itemsPerPage = 20;
let searchQuery = '';
let statusFilter = 'all';

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadOrders();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 탭 전환
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            switchTab(tab);
        });
    });

    // 검색
    const searchInput = document.getElementById('purchases-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.trim();
            if (currentTab === 'orders') {
                ordersPage = 1;
                loadOrders();
            } else if (currentTab === 'materials') {
                materialsPage = 1;
                loadMaterials();
            } else {
                requestsPage = 1;
                loadRequests();
            }
        }, 500);
    });

    // 상태 필터
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            statusFilter = btn.getAttribute('data-status');
            if (currentTab === 'orders') {
                ordersPage = 1;
                loadOrders();
            } else if (currentTab === 'materials') {
                materialsPage = 1;
                loadMaterials();
            } else {
                requestsPage = 1;
                loadRequests();
            }
        });
    });

    // 구매주문 페이지네이션
    document.getElementById('orders-prev-page').addEventListener('click', () => {
        if (ordersPage > 1) {
            ordersPage--;
            loadOrders();
        }
    });
    document.getElementById('orders-next-page').addEventListener('click', () => {
        if (ordersPage < ordersData.pagination.totalPages) {
            ordersPage++;
            loadOrders();
        }
    });
    document.getElementById('orders-refresh-btn').addEventListener('click', () => {
        loadOrders();
    });

    // 자재 목록 페이지네이션
    document.getElementById('materials-prev-page').addEventListener('click', () => {
        if (materialsPage > 1) {
            materialsPage--;
            loadMaterials();
        }
    });
    document.getElementById('materials-next-page').addEventListener('click', () => {
        if (materialsPage < materialsData.pagination.totalPages) {
            materialsPage++;
            loadMaterials();
        }
    });
    document.getElementById('materials-refresh-btn').addEventListener('click', () => {
        loadMaterials();
    });

    // 자재 호출 페이지네이션
    document.getElementById('requests-prev-page').addEventListener('click', () => {
        if (requestsPage > 1) {
            requestsPage--;
            loadRequests();
        }
    });
    document.getElementById('requests-next-page').addEventListener('click', () => {
        if (requestsPage < requestsData.pagination.totalPages) {
            requestsPage++;
            loadRequests();
        }
    });
    document.getElementById('requests-refresh-btn').addEventListener('click', () => {
        loadRequests();
    });

    // Export 버튼
    document.getElementById('export-btn').addEventListener('click', () => {
        exportData();
    });

    // 모달 닫기
    document.getElementById('close-order-modal-btn').addEventListener('click', () => {
        closeOrderDetailModal();
    });
    document.getElementById('close-material-modal-btn').addEventListener('click', () => {
        closeMaterialDetailModal();
    });
    document.getElementById('close-request-modal-btn').addEventListener('click', () => {
        closeRequestDetailModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('order-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'order-detail-modal') {
            closeOrderDetailModal();
        }
    });
    document.getElementById('material-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'material-detail-modal') {
            closeMaterialDetailModal();
        }
    });
    document.getElementById('request-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'request-detail-modal') {
            closeRequestDetailModal();
        }
    });

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeOrderDetailModal();
            closeMaterialDetailModal();
            closeRequestDetailModal();
        }
    });
}

// 탭 전환
function switchTab(tab) {
    currentTab = tab;
    
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tab) {
            btn.classList.add('active');
        }
    });

    if (tab === 'orders') {
        document.getElementById('orders-panel').style.display = 'block';
        document.getElementById('materials-panel').style.display = 'none';
        document.getElementById('requests-panel').style.display = 'none';
        loadOrders();
    } else if (tab === 'materials') {
        document.getElementById('orders-panel').style.display = 'none';
        document.getElementById('materials-panel').style.display = 'block';
        document.getElementById('requests-panel').style.display = 'none';
        loadMaterials();
    } else {
        document.getElementById('orders-panel').style.display = 'none';
        document.getElementById('materials-panel').style.display = 'none';
        document.getElementById('requests-panel').style.display = 'block';
        loadRequests();
    }
}

// 구매주문 목록 로드
async function loadOrders() {
    try {
        const params = new URLSearchParams({
            page: ordersPage,
            limit: itemsPerPage,
            sort_by: 'purchase_order_id',
            order: 'DESC'
        });
        
        if (statusFilter !== 'all') {
            params.append('status', statusFilter);
        }
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE_ORDERS}?${params}`);
        if (!response.ok) {
            throw new Error('구매주문 목록 로드 실패');
        }
        const data = await response.json();
        ordersData.purchase_orders = data.purchase_orders || [];
        ordersData.pagination = data.pagination || ordersData.pagination;
        
        renderOrdersTable();
        updateOrdersPagination();
    } catch (error) {
        console.error('구매주문 목록 로드 실패:', error);
        const tbody = document.getElementById('orders-table-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        데이터를 불러올 수 없습니다
                    </td>
                </tr>
            `;
        }
    }
}

// 자재 목록 로드
async function loadMaterials() {
    try {
        const params = new URLSearchParams({
            page: materialsPage,
            limit: itemsPerPage,
            sort_by: 'material_code',
            order: 'ASC'
        });
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE_MATERIALS}?${params}`);
        if (!response.ok) {
            throw new Error('자재 목록 로드 실패');
        }
        const data = await response.json();
        materialsData.materials = data.materials || [];
        materialsData.pagination = data.pagination || materialsData.pagination;
        
        renderMaterialsTable();
        updateMaterialsPagination();
    } catch (error) {
        console.error('자재 목록 로드 실패:', error);
        const tbody = document.getElementById('materials-table-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        데이터를 불러올 수 없습니다
                    </td>
                </tr>
            `;
        }
    }
}

// 자재 호출 목록 로드
async function loadRequests() {
    try {
        const params = new URLSearchParams({
            page: requestsPage,
            limit: itemsPerPage,
            sort_by: 'request_id',
            order: 'DESC'
        });
        
        if (statusFilter !== 'all') {
            params.append('status', statusFilter);
        }
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE_REQUESTS}?${params}`);
        if (!response.ok) {
            throw new Error('자재 호출 목록 로드 실패');
        }
        const data = await response.json();
        requestsData.requests = data.requests || [];
        requestsData.pagination = data.pagination || requestsData.pagination;
        
        renderRequestsTable();
        updateRequestsPagination();
    } catch (error) {
        console.error('자재 호출 목록 로드 실패:', error);
        const tbody = document.getElementById('requests-table-body');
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

// 구매주문 테이블 렌더링
function renderOrdersTable() {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    if (ordersData.purchase_orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    구매주문 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = ordersData.purchase_orders.map((order) => {
        const statusBadge = getStatusBadge(order.status);
        const orderDate = order.order_date ? new Date(order.order_date).toLocaleDateString('ko-KR') : '-';
        const deliveryDate = order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ko-KR') : '-';
        const amount = order.total_amount ? order.total_amount.toLocaleString() + ' 원' : '-';
        
        return `
            <tr class="order-row" data-id="${order.purchase_order_id}" style="cursor: pointer;">
                <td><strong>${order.purchase_order_number || order.purchase_order_id || '-'}</strong></td>
                <td>${order.supplier_code || '-'}</td>
                <td>${order.supplier_name || '-'}</td>
                <td>${orderDate}</td>
                <td>${deliveryDate}</td>
                <td>${statusBadge}</td>
                <td>${amount}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewOrderDetail('${order.purchase_order_id}')" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.order-row').forEach(row => {
        row.addEventListener('click', () => {
            const orderId = row.getAttribute('data-id');
            if (orderId) {
                viewOrderDetail(orderId);
            }
        });
    });
}

// 자재 테이블 렌더링
function renderMaterialsTable() {
    const tbody = document.getElementById('materials-table-body');
    if (!tbody) return;

    if (materialsData.materials.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    자재 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = materialsData.materials.map((material) => {
        return `
            <tr class="material-row" data-code="${material.material_code}" style="cursor: pointer;">
                <td><strong>${material.material_code || '-'}</strong></td>
                <td>${material.material_name || '-'}</td>
                <td>${material.specification || '-'}</td>
                <td>${material.unit || '-'}</td>
                <td>${material.barcode || '-'}</td>
                <td>${material.warehouse_stock || 0}</td>
                <td>${material.line_stock || 0}</td>
                <td><strong>${material.total_stock || 0}</strong></td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewMaterialDetail('${material.material_code}')" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.material-row').forEach(row => {
        row.addEventListener('click', () => {
            const materialCode = row.getAttribute('data-code');
            if (materialCode) {
                viewMaterialDetail(materialCode);
            }
        });
    });
}

// 자재 호출 테이블 렌더링
function renderRequestsTable() {
    const tbody = document.getElementById('requests-table-body');
    if (!tbody) return;

    if (requestsData.requests.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    자재 호출 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = requestsData.requests.map((request) => {
        const statusBadge = getStatusBadge(request.status);
        const requestDate = request.created_at ? new Date(request.created_at).toLocaleDateString('ko-KR') : '-';
        
        return `
            <tr class="request-row" data-id="${request.request_id}" style="cursor: pointer;">
                <td><strong>${request.request_id || '-'}</strong></td>
                <td>${request.material_code || '-'}</td>
                <td>${request.material_name || '-'}</td>
                <td>${request.specification || '-'}</td>
                <td>${request.quantity || 0} ${request.unit || ''}</td>
                <td>${request.line_number || '-'}</td>
                <td>${request.request_reason || '-'}</td>
                <td>${statusBadge}</td>
                <td>${requestDate}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewRequestDetail(${request.request_id})" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.request-row').forEach(row => {
        row.addEventListener('click', () => {
            const requestId = row.getAttribute('data-id');
            if (requestId) {
                viewRequestDetail(parseInt(requestId));
            }
        });
    });
}

// 상태 배지 생성
function getStatusBadge(status) {
    const statusMap = {
        'ordered': { label: '주문', color: '#3b82f6', bg: '#dbeafe' },
        'pending': { label: '대기', color: '#f59e0b', bg: '#fef3c7' },
        'confirmed': { label: '확정', color: '#3b82f6', bg: '#dbeafe' },
        'received': { label: '입고완료', color: '#10b981', bg: '#d1fae5' },
        'processing': { label: '진행중', color: '#3b82f6', bg: '#dbeafe' },
        'completed': { label: '완료', color: '#10b981', bg: '#d1fae5' },
        'cancelled': { label: '취소', color: '#ef4444', bg: '#fee2e2' }
    };
    const statusInfo = statusMap[status] || { label: status || '-', color: '#64748b', bg: '#f1f5f9' };
    return `<span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 600; background: ${statusInfo.bg}; color: ${statusInfo.color};">${statusInfo.label}</span>`;
}

// 페이지네이션 업데이트
function updateOrdersPagination() {
    const pagination = ordersData.pagination;
    
    document.getElementById('orders-total-count').textContent = pagination.total || 0;
    document.getElementById('orders-current-page').textContent = pagination.page || 1;
    document.getElementById('orders-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('orders-prev-page');
    const nextBtn = document.getElementById('orders-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

function updateMaterialsPagination() {
    const pagination = materialsData.pagination;
    
    document.getElementById('materials-total-count').textContent = pagination.total || 0;
    document.getElementById('materials-current-page').textContent = pagination.page || 1;
    document.getElementById('materials-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('materials-prev-page');
    const nextBtn = document.getElementById('materials-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

function updateRequestsPagination() {
    const pagination = requestsData.pagination;
    
    document.getElementById('requests-total-count').textContent = pagination.total || 0;
    document.getElementById('requests-current-page').textContent = pagination.page || 1;
    document.getElementById('requests-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('requests-prev-page');
    const nextBtn = document.getElementById('requests-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

// 구매주문 상세 정보 표시
async function viewOrderDetail(orderId) {
    try {
        const response = await fetch(`${API_BASE_ORDERS}/${orderId}`);
        if (!response.ok) {
            throw new Error('구매주문 상세 정보 로드 실패');
        }
        const order = await response.json();
        renderOrderDetail(order);
        document.getElementById('order-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('구매주문 상세 정보 로드 실패:', error);
        alert('구매주문 상세 정보를 불러올 수 없습니다.');
    }
}

// 자재 상세 정보 표시
async function viewMaterialDetail(materialCode) {
    try {
        const response = await fetch(`${API_BASE_MATERIALS}/${materialCode}`);
        if (!response.ok) {
            throw new Error('자재 상세 정보 로드 실패');
        }
        const material = await response.json();
        renderMaterialDetail(material);
        document.getElementById('material-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('자재 상세 정보 로드 실패:', error);
        alert('자재 상세 정보를 불러올 수 없습니다.');
    }
}

// 자재 호출 상세 정보 표시
async function viewRequestDetail(requestId) {
    try {
        const request = requestsData.requests.find(r => r.request_id === requestId);
        if (!request) {
            alert('자재 호출 정보를 찾을 수 없습니다.');
            return;
        }
        renderRequestDetail(request);
        document.getElementById('request-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('자재 호출 상세 정보 로드 실패:', error);
        alert('자재 호출 상세 정보를 불러올 수 없습니다.');
    }
}

// 구매주문 상세 정보 렌더링
function renderOrderDetail(order) {
    const content = document.getElementById('order-detail-content');
    
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    const statusBadge = getStatusBadge(order.status);
    const amount = order.total_amount ? order.total_amount.toLocaleString() + ' 원' : '-';

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>주문번호</label>
                    <div class="detail-value"><strong>${order.purchase_order_number || order.purchase_order_id || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>공급업체코드</label>
                    <div class="detail-value">${order.supplier_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>공급업체명</label>
                    <div class="detail-value"><strong>${order.supplier_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>업종</label>
                    <div class="detail-value">${order.industry || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>국가</label>
                    <div class="detail-value">${order.country || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>주문일</label>
                    <div class="detail-value">${formatDate(order.order_date)}</div>
                </div>
                <div class="detail-item">
                    <label>납기일</label>
                    <div class="detail-value">${formatDate(order.delivery_date)}</div>
                </div>
                <div class="detail-item">
                    <label>상태</label>
                    <div class="detail-value">${statusBadge}</div>
                </div>
                <div class="detail-item">
                    <label>주문금액</label>
                    <div class="detail-value"><strong>${amount}</strong></div>
                </div>
                <div class="detail-item">
                    <label>등록일</label>
                    <div class="detail-value">${formatDate(order.created_at)}</div>
                </div>
            </div>
        </div>
    `;
}

// 자재 상세 정보 렌더링
function renderMaterialDetail(material) {
    const content = document.getElementById('material-detail-content');

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>자재코드</label>
                    <div class="detail-value"><strong>${material.material_code || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>자재명</label>
                    <div class="detail-value"><strong>${material.material_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>규격</label>
                    <div class="detail-value">${material.specification || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>단위</label>
                    <div class="detail-value">${material.unit || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>바코드</label>
                    <div class="detail-value">${material.barcode || '-'}</div>
                </div>
            </div>
        </div>
        <div class="detail-section">
            <h3 class="detail-section-title">재고 현황</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>창고 재고</label>
                    <div class="detail-value"><strong>${material.warehouse_stock || 0}</strong></div>
                </div>
                <div class="detail-item">
                    <label>라인 재고</label>
                    <div class="detail-value"><strong>${material.line_stock || 0}</strong></div>
                </div>
                <div class="detail-item">
                    <label>총 재고</label>
                    <div class="detail-value"><strong style="color: var(--primary-color); font-size: 1.2rem;">${material.total_stock || 0}</strong></div>
                </div>
            </div>
        </div>
    `;
}

// 자재 호출 상세 정보 렌더링
function renderRequestDetail(request) {
    const content = document.getElementById('request-detail-content');
    
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    const statusBadge = getStatusBadge(request.status);

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>요청번호</label>
                    <div class="detail-value"><strong>${request.request_id || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>자재코드</label>
                    <div class="detail-value">${request.material_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>자재명</label>
                    <div class="detail-value"><strong>${request.material_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>규격</label>
                    <div class="detail-value">${request.specification || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>단위</label>
                    <div class="detail-value">${request.unit || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>수량</label>
                    <div class="detail-value"><strong>${request.quantity || 0} ${request.unit || ''}</strong></div>
                </div>
                <div class="detail-item">
                    <label>라인번호</label>
                    <div class="detail-value">${request.line_number || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>요청사유</label>
                    <div class="detail-value">${request.request_reason || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>상태</label>
                    <div class="detail-value">${statusBadge}</div>
                </div>
                <div class="detail-item">
                    <label>요청일</label>
                    <div class="detail-value">${formatDate(request.created_at)}</div>
                </div>
                <div class="detail-item">
                    <label>수정일</label>
                    <div class="detail-value">${formatDate(request.updated_at)}</div>
                </div>
            </div>
        </div>
    `;
}

// 모달 닫기
function closeOrderDetailModal() {
    document.getElementById('order-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeMaterialDetailModal() {
    document.getElementById('material-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeRequestDetailModal() {
    document.getElementById('request-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

// 데이터 내보내기
async function exportData() {
    try {
        let data, headers, rows, filename;
        
        if (currentTab === 'orders') {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'purchase_order_id',
                order: 'DESC'
            });
            
            if (statusFilter !== 'all') {
                params.append('status', statusFilter);
            }
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE_ORDERS}?${params}`);
            const result = await response.json();
            data = result.purchase_orders || [];
            
            headers = ['주문번호', '공급업체코드', '공급업체명', '주문일', '납기일', '상태', '주문금액'];
            rows = data.map(order => [
                order.purchase_order_number || order.purchase_order_id || '-',
                order.supplier_code || '-',
                order.supplier_name || '-',
                order.order_date ? new Date(order.order_date).toLocaleDateString('ko-KR') : '-',
                order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ko-KR') : '-',
                order.status || '-',
                order.total_amount ? order.total_amount.toLocaleString() : '-'
            ]);
            filename = `구매주문목록_${new Date().toISOString().split('T')[0]}.csv`;
        } else if (currentTab === 'materials') {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'material_code',
                order: 'ASC'
            });
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE_MATERIALS}?${params}`);
            const result = await response.json();
            data = result.materials || [];
            
            headers = ['자재코드', '자재명', '규격', '단위', '바코드', '창고재고', '라인재고', '총재고'];
            rows = data.map(material => [
                material.material_code || '-',
                material.material_name || '-',
                material.specification || '-',
                material.unit || '-',
                material.barcode || '-',
                material.warehouse_stock || 0,
                material.line_stock || 0,
                material.total_stock || 0
            ]);
            filename = `자재목록_${new Date().toISOString().split('T')[0]}.csv`;
        } else {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'request_id',
                order: 'DESC'
            });
            
            if (statusFilter !== 'all') {
                params.append('status', statusFilter);
            }
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE_REQUESTS}?${params}`);
            const result = await response.json();
            data = result.requests || [];
            
            headers = ['요청번호', '자재코드', '자재명', '규격', '수량', '라인번호', '요청사유', '상태', '요청일'];
            rows = data.map(request => [
                request.request_id || '-',
                request.material_code || '-',
                request.material_name || '-',
                request.specification || '-',
                request.quantity || 0,
                request.line_number || '-',
                request.request_reason || '-',
                request.status || '-',
                request.created_at ? new Date(request.created_at).toLocaleDateString('ko-KR') : '-'
            ]);
            filename = `자재호출목록_${new Date().toISOString().split('T')[0]}.csv`;
        }
        
        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error('데이터 내보내기 실패:', error);
        alert('데이터 내보내기에 실패했습니다.');
    }
}

