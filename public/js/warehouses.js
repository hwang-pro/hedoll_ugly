const API_BASE = '/api/warehouses';

let warehousesData = [];

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadWarehouses();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 검색
    const searchInput = document.getElementById('warehouse-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            const query = e.target.value.trim().toLowerCase();
            filterWarehouses(query);
        }, 300);
    });

    // 모달 닫기
    document.getElementById('close-warehouse-modal-btn').addEventListener('click', () => {
        closeWarehouseModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('warehouse-inventory-modal').addEventListener('click', (e) => {
        if (e.target.id === 'warehouse-inventory-modal') {
            closeWarehouseModal();
        }
    });

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeWarehouseModal();
        }
    });
}

// 창고 목록 로드
async function loadWarehouses() {
    try {
        const response = await fetch(API_BASE);
        if (!response.ok) {
            throw new Error('창고 목록 로드 실패');
        }
        const data = await response.json();
        warehousesData = data.warehouses || [];
        renderWarehouses();
    } catch (error) {
        console.error('창고 목록 로드 실패:', error);
        const grid = document.getElementById('warehouse-grid');
        if (grid) {
            grid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                    데이터를 불러올 수 없습니다
                </div>
            `;
        }
    }
}

// 창고 목록 렌더링
function renderWarehouses(warehouses = warehousesData) {
    const grid = document.getElementById('warehouse-grid');
    if (!grid) return;

    if (warehouses.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
                창고 데이터가 없습니다
            </div>
        `;
        return;
    }

    grid.innerHTML = warehouses.map(warehouse => {
        const createdDate = warehouse.created_at 
            ? new Date(warehouse.created_at).toLocaleDateString('ko-KR')
            : '-';
        
        const typeLabels = {
            'RAW': '원자재',
            'FINISHED': '완제품',
            'RETURN': '반품/불량',
            'WIP': '재공품'
        };
        
        const typeLabel = typeLabels[warehouse.warehouse_type] || warehouse.warehouse_type;
        
        return `
            <div class="warehouse-card" data-code="${warehouse.warehouse_code}" style="cursor: pointer; transition: transform 0.3s ease;">
                <div class="warehouse-card-header">
                    <h3>${warehouse.warehouse_name}</h3>
                    <span class="warehouse-type-badge">${typeLabel}</span>
                </div>
                <div class="warehouse-card-body">
                    <div class="warehouse-info-item">
                        <span class="info-label">창고 코드</span>
                        <span class="info-value">${warehouse.warehouse_code}</span>
                    </div>
                    <div class="warehouse-info-item">
                        <span class="info-label">등록일</span>
                        <span class="info-value">${createdDate}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // 창고 카드 클릭 이벤트
    document.querySelectorAll('.warehouse-card').forEach(card => {
        card.addEventListener('click', () => {
            const warehouseCode = card.getAttribute('data-code');
            if (warehouseCode) {
                showWarehouseInventory(warehouseCode);
            }
        });
    });
}

// 창고 필터링
function filterWarehouses(query) {
    if (!query) {
        renderWarehouses();
        return;
    }
    
    const filtered = warehousesData.filter(warehouse => 
        warehouse.warehouse_name.toLowerCase().includes(query) ||
        warehouse.warehouse_code.toLowerCase().includes(query) ||
        warehouse.warehouse_type.toLowerCase().includes(query)
    );
    
    renderWarehouses(filtered);
}

// 창고 재고 현황 표시
async function showWarehouseInventory(warehouseCode) {
    try {
        const response = await fetch(`${API_BASE}/${warehouseCode}/inventory`);
        if (!response.ok) {
            throw new Error('창고 재고 현황 로드 실패');
        }
        const data = await response.json();
        
        const warehouse = warehousesData.find(w => w.warehouse_code === warehouseCode);
        const warehouseName = warehouse ? warehouse.warehouse_name : warehouseCode;
        
        document.getElementById('warehouse-modal-title').textContent = `${warehouseName} 재고 현황`;
        renderWarehouseInventoryTable(data.inventory);
        
        document.getElementById('warehouse-inventory-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('창고 재고 현황 로드 실패:', error);
        alert('창고 재고 현황을 불러올 수 없습니다.');
    }
}

// 창고 재고 현황 테이블 렌더링
function renderWarehouseInventoryTable(inventory) {
    const tbody = document.getElementById('warehouse-inventory-table-body');
    if (!tbody) return;

    if (inventory.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    재고 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = inventory.map(item => {
        return `
            <tr>
                <td>${item.material_code || '-'}</td>
                <td><strong>${item.material_name || '-'}</strong></td>
                <td>${item.quantity ? item.quantity.toLocaleString() : '0'}</td>
            </tr>
        `;
    }).join('');
}

// 모달 닫기
function closeWarehouseModal() {
    document.getElementById('warehouse-inventory-modal').style.display = 'none';
    document.body.style.overflow = '';
}
