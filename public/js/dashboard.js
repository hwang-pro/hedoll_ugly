const API_BASE = '/api/dashboard';

let dashboardData = {
    summary: {}
};

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadDashboardSummary();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    // 네비게이터 메뉴 활성화
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            // href가 #인 경우에만 활성화 처리 (페이지 이동 방지)
            if (item.getAttribute('href') === '#') {
                e.preventDefault();
                document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
                item.classList.add('active');
            }
        });
    });
}

// 대시보드 요약 데이터 로드
async function loadDashboardSummary() {
    try {
        const response = await fetch(`${API_BASE}/summary`);
        if (!response.ok) {
            throw new Error('대시보드 요약 데이터 로드 실패');
        }
        const data = await response.json();
        dashboardData.summary = data;
        updateDashboardSummary();
        renderCharts();
    } catch (error) {
        console.error('대시보드 요약 데이터 로드 실패:', error);
        updateDashboardSummary();
    }
}

// 대시보드 요약 업데이트
function updateDashboardSummary() {
    const summary = dashboardData.summary;
    
    // 전체 작업지시 수
    const totalWorkOrders = summary.total_work_orders || 0;
    document.getElementById('total-work-orders').textContent = totalWorkOrders.toLocaleString();
    
    // 상태별 카드 업데이트
    const statusCounts = summary.work_order_status || {};
    document.getElementById('category-pending').textContent = statusCounts.pending || 0;
    document.getElementById('category-processing').textContent = statusCounts.processing || 0;
    document.getElementById('category-completed').textContent = statusCounts.completed || 0;
    
    // 출하 상태별 수
    const shipmentStatus = summary.shipment_status || {};
    const totalShipments = Object.values(shipmentStatus).reduce((sum, count) => sum + count, 0);
    
    // 납기 준수율
    const complianceRate = summary.delivery_compliance_rate || 0;
    document.getElementById('metric-compliance').textContent = `${complianceRate}%`;
    
    // 전체 재고
    const totalInventory = summary.total_inventory || 0;
    document.getElementById('metric-total-inventory').textContent = totalInventory.toLocaleString();
    document.getElementById('category-inventory').textContent = totalInventory.toLocaleString();
    
    // 창고 수
    const warehouseInventory = summary.inventory_by_warehouse || {};
    const warehouseCount = Object.keys(warehouseInventory).length;
    document.getElementById('metric-warehouse-count').textContent = warehouseCount;
    
    // 변화율 (더미 데이터)
    const changeValue = '+2.5%';
    const changeElement = document.getElementById('total-stat-change');
    if (changeElement) {
        changeElement.querySelector('.change-value').textContent = changeValue;
        changeElement.querySelector('.change-arrow').textContent = '↑';
        changeElement.style.color = 'var(--success-color)';
    }
    
    // 추가 카드 (더미 데이터)
    document.getElementById('category-production').textContent = '5';
    document.getElementById('category-alerts').textContent = '3';
}

// 차트 렌더링
function renderCharts() {
    renderWorkOrderStatusChart();
    renderShipmentStatusChart();
    renderComplianceChart();
    renderTotalInventoryChart();
    renderWarehouseInventoryChart();
}

// 작업지시 상태별 차트
function renderWorkOrderStatusChart() {
    const canvas = document.getElementById('chart-work-order-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const statusCounts = dashboardData.summary.work_order_status || {};
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', value: statusCounts.pending || 0 },
        'processing': { label: '진행중', color: '#3b82f6', value: statusCounts.processing || 0 },
        'completed': { label: '완료', color: '#10b981', value: statusCounts.completed || 0 },
        'cancelled': { label: '취소', color: '#ef4444', value: statusCounts.cancelled || 0 }
    };
    
    const data = Object.values(statusMap);
    const maxValue = Math.max(...data.map(d => d.value), 1);
    const chartHeight = height - 60;
    const startX = 50;
    const startY = height - 30;
    const barWidth = (width - 100) / data.length;
    
    let hoveredIndex = -1;
    let animationProgress = 0;
    const animationDuration = 1000;
    let animationStartTime = null;
    let isAnimating = true;
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            // Easing function (ease-out)
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            drawChart(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            drawChart(1);
        }
    }
    
    function drawChart(progress = 1) {
        ctx.clearRect(0, 0, width, height);
        
        // 그리드 라인
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = startY - (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(width - 50, y);
            ctx.stroke();
        }
        
        // 바 차트 그리기
        data.forEach((item, index) => {
            const x = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.value / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * progress;
            const isHovered = hoveredIndex === index;
            const scale = isHovered ? 1.15 : 1;
            const scaledBarWidth = (barWidth - 20) * scale;
            const scaledBarHeight = currentBarHeight * scale;
            const offsetX = (scaledBarWidth - (barWidth - 20)) / 2;
            
            // 바 그리기
            ctx.fillStyle = item.color;
            ctx.fillRect(x - barWidth / 2 + 10 - offsetX, startY - scaledBarHeight, scaledBarWidth, scaledBarHeight);
            
            // 값 표시 (애니메이션 중에는 정수로 표시)
            const displayValue = Math.round(item.value * progress);
            ctx.fillStyle = '#1e293b';
            ctx.font = isHovered ? 'bold 16px sans-serif' : 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            if (scaledBarHeight > 10) {
                ctx.fillText(displayValue, x, startY - scaledBarHeight - 5);
            }
            
            // 레이블
            ctx.fillStyle = '#64748b';
            ctx.font = isHovered ? '13px sans-serif' : '12px sans-serif';
            ctx.fillText(item.label, x, startY + 20);
        });
    }
    
    // 마우스 이벤트 (애니메이션과 함께 작동)
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        
        const newHoveredIndex = data.findIndex((item, index) => {
            const barX = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.value / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * currentProgress;
            return x >= barX - barWidth / 2 + 10 && x <= barX + barWidth / 2 - 10 &&
                   y >= startY - currentBarHeight && y <= startY;
        });
        
        if (newHoveredIndex !== hoveredIndex) {
            hoveredIndex = newHoveredIndex;
            const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
            drawChart(currentProgress);
            canvas.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'default';
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredIndex = -1;
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        drawChart(currentProgress);
        canvas.style.cursor = 'default';
    });
    
    // 애니메이션 시작
    requestAnimationFrame(animate);
}

// 출하 상태별 차트
function renderShipmentStatusChart() {
    const canvas = document.getElementById('chart-shipment-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const shipmentStatus = dashboardData.summary.shipment_status || {};
    const statusMap = {
        'ready': { label: '준비', color: '#f59e0b', value: shipmentStatus.ready || 0 },
        'shipped': { label: '출하', color: '#3b82f6', value: shipmentStatus.shipped || 0 },
        'delivered': { label: '배송완료', color: '#10b981', value: shipmentStatus.delivered || 0 }
    };
    
    const data = Object.values(statusMap);
    const maxValue = Math.max(...data.map(d => d.value), 1);
    const chartHeight = height - 60;
    const startX = 50;
    const startY = height - 30;
    const barWidth = (width - 100) / data.length;
    
    let hoveredIndex = -1;
    let animationProgress = 0;
    const animationDuration = 1000;
    let animationStartTime = null;
    let isAnimating = true;
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            // Easing function (ease-out)
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            drawChart(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            drawChart(1);
        }
    }
    
    function drawChart(progress = 1) {
        ctx.clearRect(0, 0, width, height);
        
        // 그리드 라인
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = startY - (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(width - 50, y);
            ctx.stroke();
        }
        
        // 바 차트 그리기
        data.forEach((item, index) => {
            const x = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.value / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * progress;
            const isHovered = hoveredIndex === index;
            const scale = isHovered ? 1.15 : 1;
            const scaledBarWidth = (barWidth - 20) * scale;
            const scaledBarHeight = currentBarHeight * scale;
            const offsetX = (scaledBarWidth - (barWidth - 20)) / 2;
            
            ctx.fillStyle = item.color;
            ctx.fillRect(x - barWidth / 2 + 10 - offsetX, startY - scaledBarHeight, scaledBarWidth, scaledBarHeight);
            
            const displayValue = Math.round(item.value * progress);
            ctx.fillStyle = '#1e293b';
            ctx.font = isHovered ? 'bold 16px sans-serif' : 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            if (scaledBarHeight > 10) {
                ctx.fillText(displayValue, x, startY - scaledBarHeight - 5);
            }
            
            ctx.fillStyle = '#64748b';
            ctx.font = isHovered ? '13px sans-serif' : '12px sans-serif';
            ctx.fillText(item.label, x, startY + 20);
        });
    }
    
    // 마우스 이벤트 (애니메이션과 함께 작동)
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        
        const newHoveredIndex = data.findIndex((item, index) => {
            const barX = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.value / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * currentProgress;
            return x >= barX - barWidth / 2 + 10 && x <= barX + barWidth / 2 - 10 &&
                   y >= startY - currentBarHeight && y <= startY;
        });
        
        if (newHoveredIndex !== hoveredIndex) {
            hoveredIndex = newHoveredIndex;
            const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
            drawChart(currentProgress);
            canvas.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'default';
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredIndex = -1;
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        drawChart(currentProgress);
        canvas.style.cursor = 'default';
    });
    
    // 애니메이션 시작
    requestAnimationFrame(animate);
}

// 납기 준수율 도넛 차트

// 납기 준수율 도넛 차트
function renderComplianceChart() {
    const canvas = document.getElementById('chart-compliance');
    const legendContainer = document.getElementById('legend-compliance');
    if (!canvas || !legendContainer) return;
    
    const summary = dashboardData.summary;
    const complianceRate = summary.delivery_compliance_rate || 0;
    const workOrderStatus = summary.work_order_status || {};
    const total = summary.total_work_orders || 0;
    const completed = workOrderStatus.completed || 0;
    
    // 준수율 정보 표시
    legendContainer.innerHTML = `
        <div class="legend-item">
            <div class="legend-color" style="background: #10b981;"></div>
            <span class="legend-label">준수</span>
            <span class="legend-value">${completed}</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #d1fae5;"></div>
            <span class="legend-label">전체</span>
            <span class="legend-value">${total}</span>
        </div>
    `;
    
    // 애니메이션을 포함한 도넛 차트 그리기
    const ctx = canvas.getContext('2d');
    const size = 100;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 38;
    const lineWidth = 12;
    const color = '#10b981';
    const bgColor = '#d1fae5';
    
    let animationProgress = 0;
    const animationDuration = 1200;
    let animationStartTime = null;
    
    function drawAnimatedDonut(progress) {
        ctx.clearRect(0, 0, size, size);
        
        // 배경 원
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.strokeStyle = bgColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();
        
        // 애니메이션된 진행률 원 (시계방향)
        const startAngle = -Math.PI / 2;
        const targetAngle = startAngle + (Math.PI * 2 * complianceRate / 100);
        const currentAngle = startAngle + (targetAngle - startAngle) * progress;
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, currentAngle);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
    }
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            // ease-out 효과
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            drawAnimatedDonut(eased);
            requestAnimationFrame(animate);
        } else {
            // 애니메이션 완료 후 최종 상태 그리기
            drawAnimatedDonut(1);
        }
    }
    
    // 애니메이션 시작
    requestAnimationFrame(animate);
}

function drawDonutChart(canvas, percentage, color, bgColor) {
    const ctx = canvas.getContext('2d');
    const size = 100;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 38;
    const lineWidth = 12;
    
    // 배경 원
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = bgColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    
    // 진행률 원
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * percentage / 100);
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
}

// 전체 재고 현황 원형 그래프 (창고 vs 라인)
function renderTotalInventoryChart() {
    const canvas = document.getElementById('chart-total-inventory');
    const legendContainer = document.getElementById('legend-total-inventory');
    if (!canvas || !legendContainer) return;
    
    const summary = dashboardData.summary;
    const inventoryByType = summary.inventory_by_location_type || {};
    const warehouseQty = inventoryByType.WAREHOUSE || 0;
    const lineQty = inventoryByType.LINE || 0;
    const total = warehouseQty + lineQty;
    
    if (total === 0) {
        drawDonutChart(canvas, 0, '#10b981', '#d1fae5');
        legendContainer.innerHTML = '';
        return;
    }
    
    const warehousePercent = Math.round((warehouseQty / total) * 100);
    
    const ctx = canvas.getContext('2d');
    const size = 100;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const baseRadius = 38;
    
    const startAngle = -Math.PI / 2;
    const warehouseAngle = startAngle + (Math.PI * 2 * warehousePercent / 100);
    const lineAngle = startAngle + Math.PI * 2;
    
    const segments = [
        { start: startAngle, end: warehouseAngle, color: '#3b82f6', label: '창고', value: warehouseQty, id: 'warehouse' },
        { start: warehouseAngle, end: lineAngle, color: '#10b981', label: '라인', value: lineQty, id: 'line' }
    ];
    
    let hoveredSegment = null;
    let animationProgress = 0;
    const animationDuration = 1200;
    let animationStartTime = null;
    let isAnimating = true;
    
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
    
    function drawChart(progress = 1) {
        ctx.clearRect(0, 0, size, size);
        
        segments.forEach((segment, index) => {
            const isHovered = hoveredSegment === segment.id;
            const radius = isHovered ? baseRadius * 1.15 : baseRadius;
            
            // 애니메이션: 각 세그먼트를 시계방향으로 채움
            let currentStart = segment.start;
            let currentEnd = segment.start + (segment.end - segment.start) * progress;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentStart, currentEnd);
            ctx.closePath();
            ctx.fillStyle = segment.color;
            ctx.fill();
        });
        
        // 중앙 원 (도넛 효과)
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }
    
    function updateLegend() {
        legendContainer.innerHTML = segments.map(segment => {
            const isHovered = hoveredSegment === segment.id;
            const scale = isHovered ? 1.15 : 1;
            return `
                <div class="legend-item" data-segment="${segment.id}" style="transform: scale(${scale}); transition: transform 0.3s ease;">
                    <div class="legend-color" style="background: ${segment.color};"></div>
                    <span class="legend-label">${segment.label}</span>
                    <span class="legend-value">${segment.value.toLocaleString()}</span>
                </div>
            `;
        }).join('');
    }
    
    // 마우스 이벤트 (애니메이션과 함께 작동)
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - centerX;
        const y = e.clientY - rect.top - centerY;
        const distance = Math.sqrt(x * x + y * y);
        
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        
        if (distance < baseRadius && distance > baseRadius * 0.6) {
            let angle = Math.atan2(y, x);
            if (angle < 0) angle += Math.PI * 2;
            angle = (angle + Math.PI / 2) % (Math.PI * 2);
            
            const newHovered = segments.find(seg => {
                let segStart = (seg.start + Math.PI / 2) % (Math.PI * 2);
                let segEnd = (seg.start + (seg.end - seg.start) * currentProgress + Math.PI / 2) % (Math.PI * 2);
                if (segEnd < segStart) segEnd += Math.PI * 2;
                if (angle < segStart) angle += Math.PI * 2;
                return angle >= segStart && angle <= segEnd;
            });
            
            if (newHovered && hoveredSegment !== newHovered.id) {
                hoveredSegment = newHovered.id;
                // hover 상태 변경 시 즉시 반영
                if (isAnimating) {
                    // 애니메이션 중이면 다음 프레임에서 자동 반영 (애니메이션 함수가 계속 실행됨)
                } else {
                    // 애니메이션 완료 후에는 즉시 그리기
                    drawChart(1);
                }
                updateLegend();
                canvas.style.cursor = 'pointer';
            }
        } else {
            if (hoveredSegment !== null) {
                hoveredSegment = null;
                // hover 상태 변경 시 즉시 반영
                if (!isAnimating) {
                    drawChart(1);
                }
                updateLegend();
                canvas.style.cursor = 'default';
            }
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredSegment = null;
        // hover 상태 변경 시 즉시 반영
        if (!isAnimating) {
            drawChart(1);
        }
        updateLegend();
        canvas.style.cursor = 'default';
    });
    
    // 애니메이션 시작
    requestAnimationFrame(animate);
    updateLegend();
}

// 창고별 재고 현황 원형 그래프
function renderWarehouseInventoryChart() {
    const canvas = document.getElementById('chart-warehouse-inventory');
    const legendContainer = document.getElementById('legend-warehouse-inventory');
    if (!canvas || !legendContainer) return;
    
    const summary = dashboardData.summary;
    const warehouseInventory = summary.inventory_by_warehouse || {};
    const warehouses = Object.entries(warehouseInventory);
    
    if (warehouses.length === 0) {
        drawDonutChart(canvas, 0, '#8b5cf6', '#e0e7ff');
        legendContainer.innerHTML = '';
        return;
    }
    
    const total = warehouses.reduce((sum, [_, qty]) => sum + qty, 0);
    if (total === 0) {
        drawDonutChart(canvas, 0, '#8b5cf6', '#e0e7ff');
        legendContainer.innerHTML = '';
        return;
    }
    
    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];
    
    const ctx = canvas.getContext('2d');
    const size = 100;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const baseRadius = 38;
    
    const startAngle = -Math.PI / 2;
    let currentAngle = startAngle;
    
    const segments = warehouses.map(([warehouse, qty], index) => {
        const percent = qty / total;
        const angle = percent * Math.PI * 2;
        const segment = {
            start: currentAngle,
            end: currentAngle + angle,
            color: colors[index % colors.length],
            label: warehouse,
            value: qty,
            id: `warehouse-${index}`
        };
        currentAngle += angle;
        return segment;
    });
    
    let hoveredSegment = null;
    let animationProgress = 0;
    const animationDuration = 1200;
    let animationStartTime = null;
    let isAnimating = true;
    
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
    
    function drawChart(progress = 1) {
        ctx.clearRect(0, 0, size, size);
        
        segments.forEach(segment => {
            const isHovered = hoveredSegment === segment.id;
            const radius = isHovered ? baseRadius * 1.15 : baseRadius;
            
            // 애니메이션: 각 세그먼트를 시계방향으로 채움
            let currentStart = segment.start;
            let currentEnd = segment.start + (segment.end - segment.start) * progress;
            
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, currentStart, currentEnd);
            ctx.closePath();
            ctx.fillStyle = segment.color;
            ctx.fill();
        });
        
        // 중앙 원 (도넛 효과)
        ctx.beginPath();
        ctx.arc(centerX, centerY, baseRadius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }
    
    function updateLegend() {
        legendContainer.innerHTML = segments.map(segment => {
            const isHovered = hoveredSegment === segment.id;
            const scale = isHovered ? 1.15 : 1;
            return `
                <div class="legend-item" data-segment="${segment.id}" style="transform: scale(${scale}); transition: transform 0.3s ease;">
                    <div class="legend-color" style="background: ${segment.color};"></div>
                    <span class="legend-label">${segment.label}</span>
                    <span class="legend-value">${segment.value.toLocaleString()}</span>
                </div>
            `;
        }).join('');
    }
    
    // 마우스 이벤트 (애니메이션과 함께 작동)
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left - centerX;
        const y = e.clientY - rect.top - centerY;
        const distance = Math.sqrt(x * x + y * y);
        
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        
        if (distance < baseRadius && distance > baseRadius * 0.6) {
            let angle = Math.atan2(y, x);
            if (angle < 0) angle += Math.PI * 2;
            angle = (angle + Math.PI / 2) % (Math.PI * 2);
            
            const newHovered = segments.find(seg => {
                let segStart = (seg.start + Math.PI / 2) % (Math.PI * 2);
                let segEnd = (seg.start + (seg.end - seg.start) * currentProgress + Math.PI / 2) % (Math.PI * 2);
                if (segEnd < segStart) segEnd += Math.PI * 2;
                if (angle < segStart) angle += Math.PI * 2;
                return angle >= segStart && angle <= segEnd;
            });
            
            if (newHovered && hoveredSegment !== newHovered.id) {
                hoveredSegment = newHovered.id;
                // hover 상태 변경 시 즉시 반영
                if (isAnimating) {
                    // 애니메이션 중이면 다음 프레임에서 자동 반영 (애니메이션 함수가 계속 실행됨)
                } else {
                    // 애니메이션 완료 후에는 즉시 그리기
                    drawChart(1);
                }
                updateLegend();
                canvas.style.cursor = 'pointer';
            }
        } else {
            if (hoveredSegment !== null) {
                hoveredSegment = null;
                // hover 상태 변경 시 즉시 반영
                if (!isAnimating) {
                    drawChart(1);
                }
                updateLegend();
                canvas.style.cursor = 'default';
            }
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredSegment = null;
        // hover 상태 변경 시 즉시 반영
        if (!isAnimating) {
            drawChart(1);
        }
        updateLegend();
        canvas.style.cursor = 'default';
    });
    
    // 애니메이션 시작
    requestAnimationFrame(animate);
    updateLegend();
}
