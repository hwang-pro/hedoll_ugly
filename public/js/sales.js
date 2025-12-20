const API_BASE_ORDERS = '/api/sales/orders';
const API_BASE_SHIPMENTS = '/api/sales/shipments';

let currentTab = 'orders';
let ordersData = {
    sales_orders: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};
let shipmentsData = {
    shipments: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};

let ordersPage = 1;
let shipmentsPage = 1;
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
    const searchInput = document.getElementById('sales-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.trim();
            if (currentTab === 'orders') {
                ordersPage = 1;
                loadOrders();
            } else {
                shipmentsPage = 1;
                loadShipments();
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
            } else {
                shipmentsPage = 1;
                loadShipments();
            }
        });
    });

    // 판매주문 페이지네이션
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

    // 출하 페이지네이션
    document.getElementById('shipments-prev-page').addEventListener('click', () => {
        if (shipmentsPage > 1) {
            shipmentsPage--;
            loadShipments();
        }
    });
    document.getElementById('shipments-next-page').addEventListener('click', () => {
        if (shipmentsPage < shipmentsData.pagination.totalPages) {
            shipmentsPage++;
            loadShipments();
        }
    });
    document.getElementById('shipments-refresh-btn').addEventListener('click', () => {
        loadShipments();
    });

    // 판매주문 등록 버튼
    document.getElementById('add-order-btn').addEventListener('click', () => {
        openOrderForm();
    });

    // 출하 등록 버튼
    document.getElementById('add-shipment-btn').addEventListener('click', () => {
        openShipmentForm();
    });

    // Export 버튼
    document.getElementById('export-btn').addEventListener('click', () => {
        exportData();
    });

    // 모달 닫기
    document.getElementById('close-order-modal-btn').addEventListener('click', () => {
        closeOrderDetailModal();
    });
    document.getElementById('close-shipment-modal-btn').addEventListener('click', () => {
        closeShipmentDetailModal();
    });
    document.getElementById('close-order-form-btn').addEventListener('click', () => {
        closeOrderFormModal();
    });
    document.getElementById('close-shipment-form-btn').addEventListener('click', () => {
        closeShipmentFormModal();
    });
    document.getElementById('cancel-order-form-btn').addEventListener('click', () => {
        closeOrderFormModal();
    });
    document.getElementById('cancel-shipment-form-btn').addEventListener('click', () => {
        closeShipmentFormModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('order-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'order-detail-modal') {
            closeOrderDetailModal();
        }
    });
    document.getElementById('shipment-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'shipment-detail-modal') {
            closeShipmentDetailModal();
        }
    });
    document.getElementById('order-form-modal').addEventListener('click', (e) => {
        if (e.target.id === 'order-form-modal') {
            closeOrderFormModal();
        }
    });
    document.getElementById('shipment-form-modal').addEventListener('click', (e) => {
        if (e.target.id === 'shipment-form-modal') {
            closeShipmentFormModal();
        }
    });

    // 폼 제출
    document.getElementById('order-form').addEventListener('submit', handleOrderFormSubmit);
    document.getElementById('shipment-form').addEventListener('submit', handleShipmentFormSubmit);

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeOrderDetailModal();
            closeShipmentDetailModal();
            closeOrderFormModal();
            closeShipmentFormModal();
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
        document.getElementById('shipments-panel').style.display = 'none';
        loadOrders();
    } else {
        document.getElementById('orders-panel').style.display = 'none';
        document.getElementById('shipments-panel').style.display = 'block';
        loadShipments();
    }
}

// 판매주문 목록 로드
async function loadOrders() {
    try {
        const params = new URLSearchParams({
            page: ordersPage,
            limit: itemsPerPage,
            sort_by: 'sales_order_id',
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
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: 판매주문 목록 로드 실패`);
        }
        const data = await response.json();
        ordersData.sales_orders = data.sales_orders || [];
        ordersData.pagination = data.pagination || ordersData.pagination;
        
        renderOrdersTable();
        updateOrdersPagination();
    } catch (error) {
        console.error('판매주문 목록 로드 실패:', error);
        const tbody = document.getElementById('orders-table-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        데이터를 불러올 수 없습니다<br>
                        <small style="color: var(--text-secondary);">${error.message || '알 수 없는 오류'}</small>
                    </td>
                </tr>
            `;
        }
    }
}

// 출하 목록 로드
async function loadShipments() {
    try {
        const params = new URLSearchParams({
            page: shipmentsPage,
            limit: itemsPerPage,
            sort_by: 'shipment_id',
            order: 'DESC'
        });
        
        if (statusFilter !== 'all') {
            params.append('status', statusFilter);
        }
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE_SHIPMENTS}?${params}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: 출하 목록 로드 실패`);
        }
        const data = await response.json();
        shipmentsData.shipments = data.shipments || [];
        shipmentsData.pagination = data.pagination || shipmentsData.pagination;
        
        renderShipmentsTable();
        updateShipmentsPagination();
    } catch (error) {
        console.error('출하 목록 로드 실패:', error);
        const tbody = document.getElementById('shipments-table-body');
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

// 판매주문 테이블 렌더링
function renderOrdersTable() {
    const tbody = document.getElementById('orders-table-body');
    if (!tbody) return;

    if (ordersData.sales_orders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    판매주문 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = ordersData.sales_orders.map((order) => {
        const statusBadge = getStatusBadge(order.status);
        const orderDate = order.order_date ? new Date(order.order_date).toLocaleDateString('ko-KR') : '-';
        const deliveryDate = order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ko-KR') : '-';
        const amount = order.total_amount ? order.total_amount.toLocaleString() + ' 원' : '-';
        
        return `
            <tr class="order-row" data-id="${order.sales_order_id}" style="cursor: pointer;">
                <td><strong>${order.sales_order_number || order.sales_order_id || '-'}</strong></td>
                <td>${order.customer_code || '-'}</td>
                <td>${order.customer_name || '-'}</td>
                <td>${orderDate}</td>
                <td>${deliveryDate}</td>
                <td>${statusBadge}</td>
                <td>${amount}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewOrderDetail(${order.sales_order_id})" title="상세보기">상세</button>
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
                viewOrderDetail(parseInt(orderId));
            }
        });
    });
}

// 출하 테이블 렌더링
function renderShipmentsTable() {
    const tbody = document.getElementById('shipments-table-body');
    if (!tbody) return;

    if (shipmentsData.shipments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    출하 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = shipmentsData.shipments.map((shipment) => {
        const statusBadge = getStatusBadge(shipment.status);
        const shipmentDate = shipment.shipment_date ? new Date(shipment.shipment_date).toLocaleDateString('ko-KR') : '-';
        const deliveryDate = shipment.delivery_date ? new Date(shipment.delivery_date).toLocaleDateString('ko-KR') : '-';
        
        return `
            <tr class="shipment-row" data-id="${shipment.shipment_id}" style="cursor: pointer;">
                <td><strong>${shipment.shipment_number || shipment.shipment_id || '-'}</strong></td>
                <td>${shipment.sales_order_number || shipment.sales_order_id || '-'}</td>
                <td>${shipment.customer_code || '-'}</td>
                <td>${shipment.customer_name || '-'}</td>
                <td>${shipmentDate}</td>
                <td>${deliveryDate}</td>
                <td>${shipment.quantity || 0} EA</td>
                <td>${statusBadge}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewShipmentDetail(${shipment.shipment_id})" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.shipment-row').forEach(row => {
        row.addEventListener('click', () => {
            const shipmentId = row.getAttribute('data-id');
            if (shipmentId) {
                viewShipmentDetail(parseInt(shipmentId));
            }
        });
    });
}

// 상태 배지 생성
function getStatusBadge(status) {
    const statusMap = {
        'ordered': { label: '주문', color: '#f59e0b', bg: '#fef3c7' },
        'producing': { label: '생산중', color: '#3b82f6', bg: '#dbeafe' },
        'shipped': { label: '출하', color: '#10b981', bg: '#d1fae5' },
        'delivered': { label: '배송완료', color: '#065f46', bg: '#d1fae5' },
        'pending': { label: '대기', color: '#f59e0b', bg: '#fef3c7' },
        'confirmed': { label: '확정', color: '#3b82f6', bg: '#dbeafe' },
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

function updateShipmentsPagination() {
    const pagination = shipmentsData.pagination;
    
    document.getElementById('shipments-total-count').textContent = pagination.total || 0;
    document.getElementById('shipments-current-page').textContent = pagination.page || 1;
    document.getElementById('shipments-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('shipments-prev-page');
    const nextBtn = document.getElementById('shipments-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

// 판매주문 상세 정보 표시
async function viewOrderDetail(orderId) {
    try {
        const response = await fetch(`${API_BASE_ORDERS}/${orderId}`);
        if (!response.ok) {
            throw new Error('판매주문 상세 정보 로드 실패');
        }
        const order = await response.json();
        renderOrderDetail(order);
        document.getElementById('order-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('판매주문 상세 정보 로드 실패:', error);
        alert('판매주문 상세 정보를 불러올 수 없습니다.');
    }
}

// 출하 상세 정보 표시
async function viewShipmentDetail(shipmentId) {
    try {
        const response = await fetch(`${API_BASE_SHIPMENTS}/${shipmentId}`);
        if (!response.ok) {
            throw new Error('출하 상세 정보 로드 실패');
        }
        const shipment = await response.json();
        renderShipmentDetail(shipment);
        document.getElementById('shipment-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('출하 상세 정보 로드 실패:', error);
        alert('출하 상세 정보를 불러올 수 없습니다.');
    }
}

// 판매주문 상세 정보 렌더링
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
                    <div class="detail-value"><strong>${order.sales_order_number || order.sales_order_id || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>고객코드</label>
                    <div class="detail-value">${order.customer_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>고객명</label>
                    <div class="detail-value"><strong>${order.customer_name || '-'}</strong></div>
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

// 출하 상세 정보 렌더링
function renderShipmentDetail(shipment) {
    const content = document.getElementById('shipment-detail-content');
    
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    };

    const statusBadge = getStatusBadge(shipment.status);

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>출하번호</label>
                    <div class="detail-value"><strong>${shipment.shipment_number || shipment.shipment_id || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>판매주문번호</label>
                    <div class="detail-value">${shipment.sales_order_number || shipment.sales_order_id || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>고객코드</label>
                    <div class="detail-value">${shipment.customer_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>고객명</label>
                    <div class="detail-value"><strong>${shipment.customer_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>업종</label>
                    <div class="detail-value">${shipment.industry || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>국가</label>
                    <div class="detail-value">${shipment.country || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>출하일</label>
                    <div class="detail-value">${formatDate(shipment.shipment_date)}</div>
                </div>
                <div class="detail-item">
                    <label>납기일</label>
                    <div class="detail-value">${formatDate(shipment.delivery_date)}</div>
                </div>
                <div class="detail-item">
                    <label>수량</label>
                    <div class="detail-value">${shipment.quantity || 0} EA</div>
                </div>
                <div class="detail-item">
                    <label>상태</label>
                    <div class="detail-value">${statusBadge}</div>
                </div>
                <div class="detail-item">
                    <label>등록일</label>
                    <div class="detail-value">${formatDate(shipment.created_at)}</div>
                </div>
            </div>
        </div>
    `;
}

// 판매주문 등록 폼 열기
function openOrderForm() {
    const form = document.getElementById('order-form');
    const today = new Date().toISOString().split('T')[0];
    
    form.reset();
    document.getElementById('order-date').value = today;
    document.getElementById('order-status').value = 'ordered';
    document.getElementById('order-amount').value = '0';
    
    document.getElementById('order-form-modal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
    document.getElementById('order-number').focus();
}

// 출하 등록 폼 열기
function openShipmentForm() {
    const form = document.getElementById('shipment-form');
    const today = new Date().toISOString().split('T')[0];
    
    form.reset();
    document.getElementById('shipment-date').value = today;
    document.getElementById('shipment-status').value = 'shipped';
    document.getElementById('shipment-quantity').value = '0';
    
    document.getElementById('shipment-form-modal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
    document.getElementById('shipment-number').focus();
}

// 판매주문 등록 처리
async function handleOrderFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        sales_order_number: document.getElementById('order-number').value.trim(),
        customer_code: document.getElementById('order-customer-code').value.trim(),
        order_date: document.getElementById('order-date').value || null,
        delivery_date: document.getElementById('order-delivery-date').value || null,
        status: document.getElementById('order-status').value,
        total_amount: parseFloat(document.getElementById('order-amount').value) || 0
    };

    if (!formData.sales_order_number || !formData.customer_code) {
        alert('주문번호와 고객코드는 필수 항목입니다.');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_ORDERS}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '판매주문 등록 실패');
        }

        closeOrderFormModal();
        loadOrders();
        alert('판매주문이 등록되었습니다.');
    } catch (error) {
        console.error('판매주문 등록 실패:', error);
        alert(error.message || '판매주문 등록에 실패했습니다.');
    }
}

// 출하 등록 처리
async function handleShipmentFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        shipment_number: document.getElementById('shipment-number').value.trim(),
        sales_order_id: document.getElementById('shipment-sales-order-id').value ? parseInt(document.getElementById('shipment-sales-order-id').value) : null,
        customer_code: document.getElementById('shipment-customer-code').value.trim(),
        shipment_date: document.getElementById('shipment-date').value || null,
        delivery_date: document.getElementById('shipment-delivery-date').value || null,
        status: document.getElementById('shipment-status').value,
        quantity: parseFloat(document.getElementById('shipment-quantity').value) || 0
    };

    if (!formData.shipment_number || !formData.customer_code) {
        alert('출하번호와 고객코드는 필수 항목입니다.');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_SHIPMENTS}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '출하 등록 실패');
        }

        closeShipmentFormModal();
        loadShipments();
        alert('출하가 등록되었습니다.');
    } catch (error) {
        console.error('출하 등록 실패:', error);
        alert(error.message || '출하 등록에 실패했습니다.');
    }
}

// 모달 닫기
function closeOrderDetailModal() {
    document.getElementById('order-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeShipmentDetailModal() {
    document.getElementById('shipment-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeOrderFormModal() {
    document.getElementById('order-form-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeShipmentFormModal() {
    document.getElementById('shipment-form-modal').style.display = 'none';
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
                sort_by: 'sales_order_id',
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
            data = result.sales_orders || [];
            
            headers = ['주문번호', '고객코드', '고객명', '주문일', '납기일', '상태', '주문금액'];
            rows = data.map(order => [
                order.sales_order_number || order.sales_order_id || '-',
                order.customer_code || '-',
                order.customer_name || '-',
                order.order_date ? new Date(order.order_date).toLocaleDateString('ko-KR') : '-',
                order.delivery_date ? new Date(order.delivery_date).toLocaleDateString('ko-KR') : '-',
                order.status || '-',
                order.total_amount ? order.total_amount.toLocaleString() : '-'
            ]);
            filename = `판매주문목록_${new Date().toISOString().split('T')[0]}.csv`;
        } else {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'shipment_id',
                order: 'DESC'
            });
            
            if (statusFilter !== 'all') {
                params.append('status', statusFilter);
            }
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE_SHIPMENTS}?${params}`);
            const result = await response.json();
            data = result.shipments || [];
            
            headers = ['출하번호', '판매주문번호', '고객코드', '고객명', '출하일', '납기일', '수량', '상태'];
            rows = data.map(shipment => [
                shipment.shipment_number || shipment.shipment_id || '-',
                shipment.sales_order_number || shipment.sales_order_id || '-',
                shipment.customer_code || '-',
                shipment.customer_name || '-',
                shipment.shipment_date ? new Date(shipment.shipment_date).toLocaleDateString('ko-KR') : '-',
                shipment.delivery_date ? new Date(shipment.delivery_date).toLocaleDateString('ko-KR') : '-',
                shipment.quantity || 0,
                shipment.status || '-'
            ]);
            filename = `출하목록_${new Date().toISOString().split('T')[0]}.csv`;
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

