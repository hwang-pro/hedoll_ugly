const API_BASE = '/api/inventory';
const API_BASE_TRANSACTIONS = '/api/inventory/transactions';

let currentTab = 'all';
let inventoryData = {
    inventory: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};
let transactionsData = {
    transactions: [],
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
};

let inventoryPage = 1;
let transactionsPage = 1;
let itemsPerPage = 20;
let searchQuery = '';
let locationTypeFilter = 'all';
let warehouseChartData = [];
let lineChartData = [];

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    switchTab('all');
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
    const searchInput = document.getElementById('inventory-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.trim();
            if (currentTab === 'inventory') {
                inventoryPage = 1;
                loadInventory();
            } else {
                transactionsPage = 1;
                loadTransactions();
            }
        }, 500);
    });


    // 재고 목록 페이지네이션
    document.getElementById('inventory-prev-page').addEventListener('click', () => {
        if (inventoryPage > 1) {
            inventoryPage--;
            loadInventory();
        }
    });
    document.getElementById('inventory-next-page').addEventListener('click', () => {
        if (inventoryPage < inventoryData.pagination.totalPages) {
            inventoryPage++;
            loadInventory();
        }
    });
    document.getElementById('inventory-refresh-btn').addEventListener('click', () => {
        loadInventory();
    });

    // 재고 이력 페이지네이션
    document.getElementById('transactions-prev-page').addEventListener('click', () => {
        if (transactionsPage > 1) {
            transactionsPage--;
            loadTransactions();
        }
    });
    document.getElementById('transactions-next-page').addEventListener('click', () => {
        if (transactionsPage < transactionsData.pagination.totalPages) {
            transactionsPage++;
            loadTransactions();
        }
    });
    document.getElementById('transactions-refresh-btn').addEventListener('click', () => {
        loadTransactions();
    });

    // 재고 이동 버튼
    document.getElementById('transfer-btn').addEventListener('click', () => {
        openTransferModal();
    });

    // Export 버튼
    document.getElementById('export-btn').addEventListener('click', () => {
        exportData();
    });

    // 모달 닫기
    document.getElementById('close-transfer-modal-btn').addEventListener('click', () => {
        closeTransferModal();
    });
    document.getElementById('cancel-transfer-btn').addEventListener('click', () => {
        closeTransferModal();
    });
    document.getElementById('close-inventory-modal-btn').addEventListener('click', () => {
        closeInventoryDetailModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('transfer-modal').addEventListener('click', (e) => {
        if (e.target.id === 'transfer-modal') {
            closeTransferModal();
        }
    });
    document.getElementById('inventory-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'inventory-detail-modal') {
            closeInventoryDetailModal();
        }
    });

    // 폼 제출
    document.getElementById('transfer-form').addEventListener('submit', handleTransferSubmit);

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeTransferModal();
            closeInventoryDetailModal();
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

    // 모든 패널 숨기기
    document.getElementById('inventory-panel').style.display = 'none';
    document.getElementById('transactions-panel').style.display = 'none';
    document.getElementById('warehouse-section').style.display = 'none';
    document.getElementById('line-section').style.display = 'none';

    if (tab === 'all') {
        locationTypeFilter = 'all';
        document.getElementById('inventory-panel').style.display = 'block';
        loadInventory();
    } else if (tab === 'warehouse') {
        document.getElementById('warehouse-section').style.display = 'block';
        loadWarehouseCards();
    } else if (tab === 'line') {
        document.getElementById('line-section').style.display = 'block';
        loadLineCards();
    } else if (tab === 'transactions') {
        document.getElementById('transactions-panel').style.display = 'block';
        loadTransactions();
    }
}

// 재고 목록 로드
async function loadInventory() {
    try {
        const params = new URLSearchParams({
            page: inventoryPage,
            limit: itemsPerPage,
            sort_by: 'material_code',
            order: 'ASC'
        });
        
        if (locationTypeFilter !== 'all') {
            params.append('location_type', locationTypeFilter);
        }
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE}?${params}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: 재고 목록 로드 실패`);
        }
        const data = await response.json();
        inventoryData.inventory = data.inventory || [];
        inventoryData.pagination = data.pagination || inventoryData.pagination;
        
        renderInventoryTable();
        updateInventoryPagination();
    } catch (error) {
        console.error('재고 목록 로드 실패:', error);
        const tbody = document.getElementById('inventory-table-body');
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

// 재고 이력 로드
async function loadTransactions() {
    try {
        const params = new URLSearchParams({
            page: transactionsPage,
            limit: itemsPerPage,
            sort_by: 'created_at',
            order: 'DESC'
        });
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE_TRANSACTIONS}?${params}`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: 재고 이력 로드 실패`);
        }
        const data = await response.json();
        transactionsData.transactions = data.transactions || [];
        transactionsData.pagination = data.pagination || transactionsData.pagination;
        
        renderTransactionsTable();
        updateTransactionsPagination();
    } catch (error) {
        console.error('재고 이력 로드 실패:', error);
        const tbody = document.getElementById('transactions-table-body');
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

// 재고 테이블 렌더링
function renderInventoryTable() {
    const tbody = document.getElementById('inventory-table-body');
    if (!tbody) return;

    if (inventoryData.inventory.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    재고 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = inventoryData.inventory.map((item) => {
        const locationTypeBadge = getLocationTypeBadge(item.location_type);
        
        return `
            <tr class="inventory-row" data-id="${item.inventory_id}" style="cursor: pointer;">
                <td><strong>${item.material_code || '-'}</strong></td>
                <td>${item.material_name || '-'}</td>
                <td>${item.specification || '-'}</td>
                <td>${item.unit || '-'}</td>
                <td>${locationTypeBadge}</td>
                <td>${item.location_code || '-'}</td>
                <td>${item.location_name || '-'}</td>
                <td><strong>${item.quantity || 0} ${item.unit || ''}</strong></td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="event.stopPropagation(); viewInventoryDetail('${item.material_code}')" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // 행 클릭 이벤트
    document.querySelectorAll('.inventory-row').forEach(row => {
        row.addEventListener('click', () => {
            const materialCode = row.getAttribute('data-code') || row.querySelector('td:first-child strong').textContent;
            if (materialCode) {
                viewInventoryDetail(materialCode);
            }
        });
    });
}

// 재고 이력 테이블 렌더링
function renderTransactionsTable() {
    const tbody = document.getElementById('transactions-table-body');
    if (!tbody) return;

    if (transactionsData.transactions.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    재고 이력 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = transactionsData.transactions.map((transaction) => {
        const transactionTypeBadge = getTransactionTypeBadge(transaction.transaction_type);
        const transactionDate = transaction.created_at ? new Date(transaction.created_at).toLocaleString('ko-KR') : '-';
        const quantityDisplay = transaction.quantity < 0 
            ? `<span style="color: #ef4444;">${transaction.quantity}</span>`
            : `<span style="color: #10b981;">+${transaction.quantity}</span>`;
        
        return `
            <tr class="transaction-row" data-id="${transaction.transaction_id}">
                <td><strong>${transaction.transaction_id || '-'}</strong></td>
                <td>${transaction.material_code || '-'}</td>
                <td>${transaction.material_name || '-'}</td>
                <td>${transactionTypeBadge}</td>
                <td>${transaction.location_code || '-'}</td>
                <td>${transaction.to_location_code || '-'}</td>
                <td>${quantityDisplay}</td>
                <td>${transaction.work_order_id || '-'}</td>
                <td>${transactionDate}</td>
                <td>
                    <div style="display: flex; gap: 5px;">
                        <button class="btn-icon btn-view" onclick="viewTransactionDetail(${transaction.transaction_id})" title="상세보기">상세</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// 위치 타입 배지 생성
function getLocationTypeBadge(locationType) {
    const typeMap = {
        'WAREHOUSE': { label: '창고', color: '#3b82f6', bg: '#dbeafe' },
        'LINE': { label: '라인', color: '#10b981', bg: '#d1fae5' }
    };
    const typeInfo = typeMap[locationType] || { label: locationType || '-', color: '#64748b', bg: '#f1f5f9' };
    return `<span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 600; background: ${typeInfo.bg}; color: ${typeInfo.color};">${typeInfo.label}</span>`;
}

// 거래 유형 배지 생성
function getTransactionTypeBadge(transactionType) {
    const typeMap = {
        'consume': { label: '소비', color: '#ef4444', bg: '#fee2e2' },
        'transfer': { label: '이동', color: '#3b82f6', bg: '#dbeafe' },
        'receive': { label: '입고', color: '#10b981', bg: '#d1fae5' }
    };
    const typeInfo = typeMap[transactionType] || { label: transactionType || '-', color: '#64748b', bg: '#f1f5f9' };
    return `<span style="display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 600; background: ${typeInfo.bg}; color: ${typeInfo.color};">${typeInfo.label}</span>`;
}

// 페이지네이션 업데이트
function updateInventoryPagination() {
    const pagination = inventoryData.pagination;
    
    document.getElementById('inventory-total-count').textContent = pagination.total || 0;
    document.getElementById('inventory-current-page').textContent = pagination.page || 1;
    document.getElementById('inventory-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('inventory-prev-page');
    const nextBtn = document.getElementById('inventory-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

function updateTransactionsPagination() {
    const pagination = transactionsData.pagination;
    
    document.getElementById('transactions-total-count').textContent = pagination.total || 0;
    document.getElementById('transactions-current-page').textContent = pagination.page || 1;
    document.getElementById('transactions-total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('transactions-prev-page');
    const nextBtn = document.getElementById('transactions-next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

// 재고 상세 정보 표시
async function viewInventoryDetail(materialCode) {
    try {
        const response = await fetch(`${API_BASE}/${materialCode}`);
        if (!response.ok) {
            throw new Error('재고 상세 정보 로드 실패');
        }
        const data = await response.json();
        renderInventoryDetail(data);
        document.getElementById('inventory-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('재고 상세 정보 로드 실패:', error);
        alert('재고 상세 정보를 불러올 수 없습니다.');
    }
}

// 재고 상세 정보 렌더링
function renderInventoryDetail(data) {
    const content = document.getElementById('inventory-detail-content');
    const material = data.material;
    const locations = data.locations || [];
    const summary = data.summary || {};

    let locationsHtml = '';
    if (locations.length > 0) {
        locationsHtml = `
            <div class="table-container" style="margin-top: 15px;">
                <table class="data-table" style="font-size: 0.9rem;">
                    <thead>
                        <tr>
                            <th>위치타입</th>
                            <th>위치코드</th>
                            <th>위치명</th>
                            <th>수량</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${locations.map(loc => `
                            <tr>
                                <td>${getLocationTypeBadge(loc.location_type)}</td>
                                <td>${loc.location_code || '-'}</td>
                                <td>${loc.location_name || '-'}</td>
                                <td><strong>${loc.quantity || 0} ${material.unit || ''}</strong></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } else {
        locationsHtml = '<p style="color: var(--text-secondary);">위치별 재고 정보가 없습니다.</p>';
    }

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">자재 정보</h3>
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
            </div>
        </div>
        <div class="detail-section">
            <h3 class="detail-section-title">재고 요약</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>창고 재고</label>
                    <div class="detail-value"><strong>${summary.warehouse_stock || 0} ${material.unit || ''}</strong></div>
                </div>
                <div class="detail-item">
                    <label>라인 재고</label>
                    <div class="detail-value"><strong>${summary.line_side_stock || 0} ${material.unit || ''}</strong></div>
                </div>
                <div class="detail-item">
                    <label>총 재고</label>
                    <div class="detail-value"><strong style="color: var(--primary-color); font-size: 1.2rem;">${summary.total_stock || 0} ${material.unit || ''}</strong></div>
                </div>
            </div>
        </div>
        <div class="detail-section">
            <h3 class="detail-section-title">위치별 재고 현황</h3>
            ${locationsHtml}
        </div>
    `;
}

// 거래 상세 정보 표시
function viewTransactionDetail(transactionId) {
    const transaction = transactionsData.transactions.find(t => t.transaction_id === transactionId);
    if (!transaction) {
        alert('거래 정보를 찾을 수 없습니다.');
        return;
    }
    
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    alert(`거래 상세 정보\n\n거래번호: ${transaction.transaction_id}\n자재코드: ${transaction.material_code}\n자재명: ${transaction.material_name}\n거래유형: ${transaction.transaction_type}\n출발지: ${transaction.location_code || '-'}\n도착지: ${transaction.to_location_code || '-'}\n수량: ${transaction.quantity}\n작업지시번호: ${transaction.work_order_id || '-'}\n비고: ${transaction.notes || '-'}\n거래일시: ${formatDate(transaction.created_at)}`);
}

// 재고 이동 모달 열기
function openTransferModal() {
    document.getElementById('transfer-modal').style.display = 'flex';
    document.body.style.overflow = 'hidden';
    document.getElementById('transfer-form').reset();
}

// 재고 이동 처리
async function handleTransferSubmit(e) {
    e.preventDefault();
    
    const formData = {
        material_code: document.getElementById('transfer-material-code').value.trim(),
        quantity: parseFloat(document.getElementById('transfer-quantity').value),
        from_location: document.getElementById('transfer-from-location').value.trim(),
        to_location: document.getElementById('transfer-to-location').value.trim(),
        notes: document.getElementById('transfer-notes').value.trim() || null
    };

    if (!formData.material_code || !formData.quantity || !formData.from_location || !formData.to_location) {
        alert('모든 필수 항목을 입력해주세요.');
        return;
    }

    if (formData.from_location === formData.to_location) {
        alert('출발지와 도착지는 다르게 입력해주세요.');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/transfer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || '재고 이동 실패');
        }

        closeTransferModal();
        loadInventory();
        loadTransactions();
        alert('재고 이동이 완료되었습니다.');
    } catch (error) {
        console.error('재고 이동 실패:', error);
        alert(error.message || '재고 이동에 실패했습니다.');
    }
}

// 모달 닫기
function closeTransferModal() {
    document.getElementById('transfer-modal').style.display = 'none';
    document.body.style.overflow = '';
}

function closeInventoryDetailModal() {
    document.getElementById('inventory-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}

// 창고별 카드 로드
async function loadWarehouseCards() {
    try {
        const response = await fetch(`${API_BASE}?page=1&limit=10000&location_type=WAREHOUSE`);
        if (!response.ok) {
            throw new Error('창고 데이터 로드 실패');
        }
        const data = await response.json();
        const inventory = data.inventory || [];
        
        // 창고별로 그룹화
        const warehouseMap = {};
        inventory.forEach(item => {
            const code = item.location_code || 'Unknown';
            if (!warehouseMap[code]) {
                warehouseMap[code] = {
                    code: code,
                    name: item.location_name || code,
                    items: []
                };
            }
            warehouseMap[code].items.push(item);
        });
        
        const warehouses = Object.values(warehouseMap).sort((a, b) => a.code.localeCompare(b.code));
        renderWarehouseCards(warehouses);
    } catch (error) {
        console.error('창고 카드 로드 실패:', error);
        document.getElementById('warehouse-cards-grid').innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                데이터를 불러올 수 없습니다
            </div>
        `;
    }
}

// 라인별 카드 로드
async function loadLineCards() {
    try {
        const response = await fetch(`${API_BASE}?page=1&limit=10000&location_type=LINE`);
        if (!response.ok) {
            throw new Error('라인 데이터 로드 실패');
        }
        const data = await response.json();
        const inventory = data.inventory || [];
        
        // 라인별로 그룹화
        const lineMap = {};
        inventory.forEach(item => {
            const code = item.location_code || 'Unknown';
            if (!lineMap[code]) {
                lineMap[code] = {
                    code: code,
                    name: item.location_name || code,
                    items: []
                };
            }
            lineMap[code].items.push(item);
        });
        
        const lines = Object.values(lineMap).sort((a, b) => a.code.localeCompare(b.code));
        renderLineCards(lines);
    } catch (error) {
        console.error('라인 카드 로드 실패:', error);
        document.getElementById('line-cards-grid').innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                데이터를 불러올 수 없습니다
            </div>
        `;
    }
}

// 창고별 카드 렌더링
function renderWarehouseCards(warehouses) {
    const grid = document.getElementById('warehouse-cards-grid');
    if (!grid) return;
    
    if (warehouses.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                창고 데이터가 없습니다
            </div>
        `;
        return;
    }
    
    grid.innerHTML = warehouses.map((warehouse, index) => {
        const canvasId = `warehouse-chart-${warehouse.code}`;
        const legendId = `warehouse-legend-${warehouse.code}`;
        const tableId = `warehouse-table-${warehouse.code}`;
        
        const totalQuantity = warehouse.items.reduce((sum, item) => sum + parseFloat(item.quantity || 0), 0);
        
        return `
            <div class="location-card" data-warehouse="${warehouse.code}">
                <div class="location-card-header">
                    <div class="location-card-title">${warehouse.name}</div>
                    <div class="location-card-subtitle">${warehouse.code}</div>
                </div>
                <div style="text-align: center; margin-bottom: 12px;">
                    <div style="font-size: 1.44rem; font-weight: 700; color: var(--primary-color);">${totalQuantity.toLocaleString()}</div>
                    <div style="font-size: 0.68rem; color: var(--text-secondary); margin-top: 4px;">총 재고</div>
                </div>
                <div class="location-chart-container">
                    <div class="location-chart-wrapper">
                        <canvas id="${canvasId}" width="150" height="150"></canvas>
                    </div>
                    <div id="${legendId}" class="location-chart-legend"></div>
                </div>
                <div class="location-table-container">
                    <table class="location-table" id="${tableId}">
                        <thead>
                            <tr>
                                <th>자재코드</th>
                                <th>자재명</th>
                                <th>수량</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${warehouse.items.map(item => `
                                <tr>
                                    <td><strong>${item.material_code || '-'}</strong></td>
                                    <td>${item.material_name || '-'}</td>
                                    <td><strong>${item.quantity || 0} ${item.unit || ''}</strong></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }).join('');
    
    // 각 창고별로 차트 렌더링
    warehouses.forEach((warehouse, index) => {
        setTimeout(() => {
            renderLocationChart(
                `warehouse-chart-${warehouse.code}`,
                `warehouse-legend-${warehouse.code}`,
                warehouse.items
            );
        }, index * 100);
    });
}

// 라인별 카드 렌더링
function renderLineCards(lines) {
    const grid = document.getElementById('line-cards-grid');
    if (!grid) return;
    
    if (lines.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                라인 데이터가 없습니다
            </div>
        `;
        return;
    }
    
    grid.innerHTML = lines.map((line, index) => {
        const canvasId = `line-chart-${line.code}`;
        const legendId = `line-legend-${line.code}`;
        const tableId = `line-table-${line.code}`;
        
        const totalQuantity = line.items.reduce((sum, item) => sum + parseFloat(item.quantity || 0), 0);
        
        return `
            <div class="location-card" data-line="${line.code}">
                <div class="location-card-header">
                    <div class="location-card-title">${line.name}</div>
                    <div class="location-card-subtitle">${line.code}</div>
                </div>
                <div style="text-align: center; margin-bottom: 12px;">
                    <div style="font-size: 1.44rem; font-weight: 700; color: var(--primary-color);">${totalQuantity.toLocaleString()}</div>
                    <div style="font-size: 0.68rem; color: var(--text-secondary); margin-top: 4px;">총 재고</div>
                </div>
                <div class="location-chart-container">
                    <div class="location-chart-wrapper">
                        <canvas id="${canvasId}" width="150" height="150"></canvas>
                    </div>
                    <div id="${legendId}" class="location-chart-legend"></div>
                </div>
                <div class="location-table-container">
                    <table class="location-table" id="${tableId}">
                        <thead>
                            <tr>
                                <th>자재코드</th>
                                <th>자재명</th>
                                <th>수량</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${line.items.map(item => `
                                <tr>
                                    <td><strong>${item.material_code || '-'}</strong></td>
                                    <td>${item.material_name || '-'}</td>
                                    <td><strong>${item.quantity || 0} ${item.unit || ''}</strong></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }).join('');
    
    // 각 라인별로 차트 렌더링
    lines.forEach((line, index) => {
        setTimeout(() => {
            renderLocationChart(
                `line-chart-${line.code}`,
                `line-legend-${line.code}`,
                line.items
            );
        }, index * 100);
    });
}

// 위치별 원형 그래프 렌더링 (공통 함수)
function renderLocationChart(canvasId, legendId, items) {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !items || items.length === 0) return;
    
    const ctx = canvas.getContext('2d');
    const size = 150;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const baseRadius = 50;
    const hoverRadius = 57;
    
    const colors = [
        '#667eea', '#764ba2', '#f093fb', '#f5576c',
        '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
        '#fa709a', '#fee140', '#30cfd0', '#330867'
    ];
    
    // 자재별로 그룹화
    const materialMap = {};
    items.forEach(item => {
        const code = item.material_code || 'Unknown';
        if (!materialMap[code]) {
            materialMap[code] = {
                code: code,
                name: item.material_name || code,
                quantity: 0
            };
        }
        materialMap[code].quantity += parseFloat(item.quantity || 0);
    });
    
    const materials = Object.values(materialMap);
    const total = materials.reduce((sum, item) => sum + item.quantity, 0);
    if (total === 0) return;
    
    let currentAngle = -Math.PI / 2;
    const segments = materials.map((item, index) => {
        const percentage = (item.quantity / total) * 100;
        const angle = (item.quantity / total) * Math.PI * 2;
        const start = currentAngle;
        const end = currentAngle + angle;
        currentAngle = end;
        
        return {
            id: item.code,
            name: item.name,
            quantity: item.quantity,
            percentage: percentage,
            start: start,
            end: end,
            color: colors[index % colors.length]
        };
    });
    
    let hoveredSegment = null;
    let animationProgress = 0;
    const animationDuration = 1500;
    let animationStartTime = null;
    let isAnimating = true;
    
    function drawChart(progress = 1) {
        ctx.clearRect(0, 0, size, size);
        
        segments.forEach(segment => {
            const isHovered = hoveredSegment === segment.id;
            const radius = isHovered ? hoverRadius : baseRadius;
            
            // 애니메이션: 각 세그먼트를 시계방향으로 채움
            let currentStart = segment.start;
            let currentEnd = segment.start + (segment.end - segment.start) * progress;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentStart, currentEnd);
            ctx.closePath();
            ctx.fillStyle = segment.color;
            ctx.fill();
            
            // 호버 시 테두리 추가
            if (isHovered) {
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 3;
                ctx.stroke();
            }
        });
        
        // 중앙 원 (도넛 효과)
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }
    
    function updateLegend() {
        const legendContainer = document.getElementById(legendId);
        if (!legendContainer) return;
        
        legendContainer.innerHTML = segments.map(segment => {
            const isHovered = hoveredSegment === segment.id;
            return `
                <div class="legend-item" data-segment="${segment.id}" style="
                    padding: 8px;
                    border-radius: 6px;
                    margin-bottom: 4px;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    background: ${isHovered ? 'var(--bg-color)' : 'transparent'};
                    transform: ${isHovered ? 'scale(1.05)' : 'scale(1)'};
                ">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <div class="legend-color" style="
                            width: 14px;
                            height: 14px;
                            border-radius: 3px;
                            background: ${segment.color};
                            flex-shrink: 0;
                        "></div>
                        <div style="flex: 1; min-width: 0;">
                            <div style="
                                font-weight: ${isHovered ? '700' : '600'};
                                font-size: ${isHovered ? '0.76rem' : '0.68rem'};
                                color: var(--text-primary);
                                transition: all 0.3s ease;
                                white-space: nowrap;
                                overflow: hidden;
                                text-overflow: ellipsis;
                            ">${segment.name}</div>
                            <div style="
                                font-size: ${isHovered ? '0.68rem' : '0.6rem'};
                                color: var(--text-secondary);
                                margin-top: 2px;
                                transition: all 0.3s ease;
                            ">${segment.quantity.toLocaleString()} (${segment.percentage.toFixed(1)}%)</div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        // 범례 아이템에 호버 이벤트 추가
        legendContainer.querySelectorAll('.legend-item').forEach(item => {
            item.addEventListener('mouseenter', () => {
                hoveredSegment = item.getAttribute('data-segment');
                drawChart(animationProgress);
                updateLegend();
            });
            item.addEventListener('mouseleave', () => {
                hoveredSegment = null;
                drawChart(animationProgress);
                updateLegend();
            });
        });
    }
    
    // 캔버스 호버 이벤트
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - centerX;
        const y = e.clientY - rect.top - centerY;
        const distance = Math.sqrt(x * x + y * y);
        const angle = Math.atan2(y, x);
        
        let newHoveredSegment = null;
        if (distance >= baseRadius * 0.5 && distance <= baseRadius) {
            // 각도 정규화 (-PI/2부터 시작)
            let normalizedAngle = angle + Math.PI / 2;
            if (normalizedAngle < 0) normalizedAngle += Math.PI * 2;
            
            segments.forEach(segment => {
                let segStart = segment.start + Math.PI / 2;
                if (segStart < 0) segStart += Math.PI * 2;
                let segEnd = segment.end + Math.PI / 2;
                if (segEnd < 0) segEnd += Math.PI * 2;
                
                if (segStart <= segEnd) {
                    if (normalizedAngle >= segStart && normalizedAngle <= segEnd) {
                        newHoveredSegment = segment.id;
                    }
                } else {
                    if (normalizedAngle >= segStart || normalizedAngle <= segEnd) {
                        newHoveredSegment = segment.id;
                    }
                }
            });
        }
        
        if (newHoveredSegment !== hoveredSegment) {
            hoveredSegment = newHoveredSegment;
            drawChart(animationProgress);
            updateLegend();
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredSegment = null;
        drawChart(animationProgress);
        updateLegend();
    });
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            drawChart(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            drawChart(1);
        }
    }
    
    requestAnimationFrame(animate);
    updateLegend();
}

// 데이터 내보내기
async function exportData() {
    try {
        let data, headers, rows, filename;
        
        if (currentTab === 'all' || currentTab === 'warehouse' || currentTab === 'line') {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'material_code',
                order: 'ASC'
            });
            
            if (locationTypeFilter !== 'all') {
                params.append('location_type', locationTypeFilter);
            }
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE}?${params}`);
            const result = await response.json();
            data = result.inventory || [];
            
            headers = ['자재코드', '자재명', '규격', '단위', '위치타입', '위치코드', '위치명', '수량'];
            rows = data.map(item => [
                item.material_code || '-',
                item.material_name || '-',
                item.specification || '-',
                item.unit || '-',
                item.location_type || '-',
                item.location_code || '-',
                item.location_name || '-',
                item.quantity || 0
            ]);
            filename = `재고목록_${new Date().toISOString().split('T')[0]}.csv`;
        } else {
            const params = new URLSearchParams({
                page: 1,
                limit: 10000,
                sort_by: 'created_at',
                order: 'DESC'
            });
            
            if (searchQuery) {
                params.append('search', searchQuery);
            }

            const response = await fetch(`${API_BASE_TRANSACTIONS}?${params}`);
            const result = await response.json();
            data = result.transactions || [];
            
            headers = ['거래번호', '자재코드', '자재명', '거래유형', '출발지', '도착지', '수량', '작업지시번호', '거래일시'];
            rows = data.map(transaction => [
                transaction.transaction_id || '-',
                transaction.material_code || '-',
                transaction.material_name || '-',
                transaction.transaction_type || '-',
                transaction.location_code || '-',
                transaction.to_location_code || '-',
                transaction.quantity || 0,
                transaction.work_order_id || '-',
                transaction.created_at ? new Date(transaction.created_at).toLocaleString('ko-KR') : '-'
            ]);
            filename = `재고이력_${new Date().toISOString().split('T')[0]}.csv`;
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

