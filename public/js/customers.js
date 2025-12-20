const API_BASE = '/api/customers';

let customersData = {
    customers: [],
    pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 1
    }
};

let currentPage = 1;
let itemsPerPage = 20;
let sortColumn = 'customer_code';
let sortOrder = 'ASC';
let searchQuery = '';

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadCustomers();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 검색
    const searchInput = document.getElementById('customer-search');
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchQuery = e.target.value.trim();
            currentPage = 1;
            loadCustomers();
        }, 500);
    });

    // 페이지네이션
    document.getElementById('prev-page').addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadCustomers();
        }
    });

    document.getElementById('next-page').addEventListener('click', () => {
        if (currentPage < customersData.pagination.totalPages) {
            currentPage++;
            loadCustomers();
        }
    });

    // Export 버튼
    document.getElementById('export-customers-btn').addEventListener('click', () => {
        exportData();
    });

    // 새로고침 버튼
    document.getElementById('refresh-btn').addEventListener('click', () => {
        loadCustomers();
    });

    // 테이블 정렬
    document.querySelectorAll('.data-table th').forEach((th, index) => {
        th.addEventListener('click', () => {
            handleSort(index);
        });
    });

    // 모달 닫기
    document.getElementById('close-modal-btn').addEventListener('click', () => {
        closeCustomerDetailModal();
    });

    // 모달 배경 클릭 시 닫기
    document.getElementById('customer-detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'customer-detail-modal') {
            closeCustomerDetailModal();
        }
    });

    // ESC 키로 모달 닫기
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeCustomerDetailModal();
        }
    });
}

// 고객 목록 로드
async function loadCustomers() {
    try {
        const params = new URLSearchParams({
            page: currentPage,
            limit: itemsPerPage,
            sort_by: sortColumn,
            order: sortOrder
        });
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE}?${params}`);
        if (!response.ok) {
            throw new Error('고객 목록 로드 실패');
        }
        const data = await response.json();
        customersData.customers = data.customers || [];
        customersData.pagination = data.pagination || customersData.pagination;
        renderTable();
        updatePagination();
    } catch (error) {
        console.error('고객 목록 로드 실패:', error);
        const tbody = document.getElementById('customers-table-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        데이터를 불러올 수 없습니다
                    </td>
                </tr>
            `;
        }
    }
}

// 테이블 렌더링
function renderTable() {
    const tbody = document.getElementById('customers-table-body');
    if (!tbody) return;

    if (customersData.customers.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">
                    고객 데이터가 없습니다
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = customersData.customers.map((customer, index) => {
        const createdDate = customer.created_at 
            ? new Date(customer.created_at).toLocaleDateString('ko-KR')
            : '-';
        
        return `
            <tr class="customer-row" data-code="${customer.customer_code}" style="cursor: pointer; transition: background 0.2s;">
                <td>${customer.customer_code || '-'}</td>
                <td><strong>${customer.customer_name || '-'}</strong></td>
                <td>${customer.industry || '-'}</td>
                <td>${customer.country || '-'}</td>
                <td>${createdDate}</td>
            </tr>
        `;
    }).join('');
    
    // 고객 행 클릭 이벤트
    document.querySelectorAll('.customer-row').forEach(row => {
        row.addEventListener('click', () => {
            const customerCode = row.getAttribute('data-code');
            if (customerCode) {
                showCustomerDetail(customerCode);
            }
        });
    });
}

// 페이지네이션 업데이트
function updatePagination() {
    const pagination = customersData.pagination;
    
    document.getElementById('total-count').textContent = pagination.total || 0;
    document.getElementById('current-page').textContent = pagination.page || 1;
    document.getElementById('total-pages').textContent = pagination.totalPages || 1;
    
    const prevBtn = document.getElementById('prev-page');
    const nextBtn = document.getElementById('next-page');
    
    prevBtn.disabled = pagination.page === 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages || pagination.totalPages === 0;
}

// 테이블 정렬
function handleSort(columnIndex) {
    const columns = ['customer_code', 'customer_name', 'industry', 'country', 'created_at'];
    const column = columns[columnIndex];
    
    if (sortColumn === column) {
        sortOrder = sortOrder === 'ASC' ? 'DESC' : 'ASC';
    } else {
        sortColumn = column;
        sortOrder = 'ASC';
    }
    
    currentPage = 1;
    loadCustomers();
    
    // 정렬 아이콘 업데이트
    document.querySelectorAll('.sort-icon').forEach(icon => {
        icon.textContent = '⇅';
    });
    const currentIcon = document.querySelectorAll('.data-table th')[columnIndex].querySelector('.sort-icon');
    if (currentIcon) {
        currentIcon.textContent = sortOrder === 'ASC' ? '↑' : '↓';
    }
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
        
        if (searchQuery) {
            params.append('search', searchQuery);
        }

        const response = await fetch(`${API_BASE}?${params}`);
        const data = await response.json();
        const allCustomers = data.customers || [];
        
        const headers = ['고객 코드', '고객명', '업종', '국가', '등록일'];
        const rows = allCustomers.map(customer => [
            customer.customer_code || '-',
            customer.customer_name || '-',
            customer.industry || '-',
            customer.country || '-',
            customer.created_at ? new Date(customer.created_at).toLocaleDateString('ko-KR') : '-'
        ]);
        
        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `고객목록_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } catch (error) {
        console.error('데이터 내보내기 실패:', error);
        alert('데이터 내보내기에 실패했습니다.');
    }
}

// 고객 상세 정보 표시
async function showCustomerDetail(customerCode) {
    try {
        const response = await fetch(`${API_BASE}/${customerCode}`);
        if (!response.ok) {
            throw new Error('고객 상세 정보 로드 실패');
        }
        const customer = await response.json();
        renderCustomerDetail(customer);
        document.getElementById('customer-detail-modal').style.display = 'flex';
        document.body.style.overflow = 'hidden';
    } catch (error) {
        console.error('고객 상세 정보 로드 실패:', error);
        alert('고객 상세 정보를 불러올 수 없습니다.');
    }
}

// 고객 상세 정보 렌더링
function renderCustomerDetail(customer) {
    const content = document.getElementById('customer-detail-content');
    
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

    content.innerHTML = `
        <div class="detail-section">
            <h3 class="detail-section-title">기본 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>고객 코드</label>
                    <div class="detail-value">${customer.customer_code || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>고객명</label>
                    <div class="detail-value"><strong>${customer.customer_name || '-'}</strong></div>
                </div>
                <div class="detail-item">
                    <label>업종</label>
                    <div class="detail-value">${customer.industry || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>국가</label>
                    <div class="detail-value">${customer.country || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>등록일</label>
                    <div class="detail-value">${formatDate(customer.created_at)}</div>
                </div>
            </div>
        </div>

        <div class="detail-section">
            <h3 class="detail-section-title">상세 정보</h3>
            <div class="detail-grid">
                <div class="detail-item">
                    <label>대표자명</label>
                    <div class="detail-value">${customer.ceo_name || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>담당자명</label>
                    <div class="detail-value">${customer.contact_name || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>전화번호</label>
                    <div class="detail-value">${customer.phone || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>이메일</label>
                    <div class="detail-value">${customer.email || '-'}</div>
                </div>
                <div class="detail-item full-width">
                    <label>주소</label>
                    <div class="detail-value">${customer.address || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>사업자등록번호</label>
                    <div class="detail-value">${customer.business_no || '-'}</div>
                </div>
                <div class="detail-item">
                    <label>상세정보 등록일</label>
                    <div class="detail-value">${formatDate(customer.detail_created_at)}</div>
                </div>
            </div>
        </div>
    `;
}

// 모달 닫기
function closeCustomerDetailModal() {
    document.getElementById('customer-detail-modal').style.display = 'none';
    document.body.style.overflow = '';
}
