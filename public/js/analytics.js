const API_BASE = '/api/analytics';

let analyticsData = {
    summary: {}
};

// 페이지 로드 시 초기화
document.addEventListener('DOMContentLoaded', () => {
    loadAnalyticsSummary();
    setupEventListeners();
});

// 이벤트 리스너 설정
function setupEventListeners() {
    document.getElementById('refresh-btn').addEventListener('click', () => {
        loadAnalyticsSummary();
    });

    document.getElementById('export-btn').addEventListener('click', () => {
        exportReport();
    });
}

// 통계 분석 요약 데이터 로드
async function loadAnalyticsSummary() {
    try {
        const response = await fetch(`${API_BASE}/summary`);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: 통계 분석 데이터 로드 실패`);
        }
        const data = await response.json();
        console.log('Analytics Data:', data); // 디버깅용
        analyticsData.summary = data;
        updateAnalyticsSummary();
        renderCharts();
    } catch (error) {
        console.error('통계 분석 데이터 로드 실패:', error);
        console.error('Error details:', error);
        alert('통계 분석 데이터를 불러올 수 없습니다: ' + error.message);
        // 에러 발생 시에도 빈 데이터로 업데이트하지 않음
    }
}

// 통계 분석 요약 업데이트
function updateAnalyticsSummary() {
    const summary = analyticsData.summary || {};
    console.log('Updating summary with data:', summary); // 디버깅용
    
    // 전체 작업지시 수
    const totalWorkOrders = parseInt(summary.total_work_orders) || 0;
    const totalWorkOrdersEl = document.getElementById('total-work-orders');
    if (totalWorkOrdersEl) totalWorkOrdersEl.textContent = totalWorkOrders.toLocaleString();
    
    // 상태별 카드 업데이트
    const statusCounts = summary.work_order_status || {};
    const pendingEl = document.getElementById('category-pending');
    if (pendingEl) pendingEl.textContent = parseInt(statusCounts.pending) || 0;
    const processingEl = document.getElementById('category-processing');
    if (processingEl) processingEl.textContent = parseInt(statusCounts.processing) || 0;
    const completedEl = document.getElementById('category-completed');
    if (completedEl) completedEl.textContent = parseInt(statusCounts.completed) || 0;
    
    // 총 재고
    const totalInventory = parseInt(summary.total_inventory) || 0;
    const inventoryEl = document.getElementById('category-inventory');
    if (inventoryEl) inventoryEl.textContent = totalInventory.toLocaleString();
    
    // 판매주문 수
    const salesOrderStatus = summary.sales_order_status || {};
    const totalSalesOrders = Object.values(salesOrderStatus).reduce((sum, count) => sum + (parseInt(count) || 0), 0);
    const salesEl = document.getElementById('category-sales');
    if (salesEl) salesEl.textContent = totalSalesOrders;
    
    // 구매주문 수
    const purchaseOrderStatus = summary.purchase_order_status || {};
    const totalPurchaseOrders = Object.values(purchaseOrderStatus).reduce((sum, count) => sum + (parseInt(count) || 0), 0);
    const purchaseEl = document.getElementById('category-purchase');
    if (purchaseEl) purchaseEl.textContent = totalPurchaseOrders;
    
    // 납기 준수율
    const complianceRate = parseInt(summary.delivery_compliance_rate) || 0;
    const complianceRateEl = document.getElementById('metric-compliance');
    if (complianceRateEl) complianceRateEl.textContent = `${complianceRate}%`;
    
    // 납기 준수율 상세 정보
    const complianceDetail = summary.delivery_compliance_detail || {};
    console.log('Compliance Detail:', complianceDetail); // 디버깅용
    const total = parseInt(complianceDetail.total) || 0;
    const onTime = parseInt(complianceDetail.on_time) || 0;
    const delayed = parseInt(complianceDetail.delayed) || 0;
    
    const totalEl = document.getElementById('compliance-total');
    if (totalEl) totalEl.textContent = total.toLocaleString();
    const onTimeEl = document.getElementById('compliance-on-time');
    if (onTimeEl) onTimeEl.textContent = onTime.toLocaleString();
    const delayedEl = document.getElementById('compliance-delayed');
    if (delayedEl) delayedEl.textContent = delayed.toLocaleString();
    
    // 전체 재고
    document.getElementById('metric-total-inventory').textContent = totalInventory.toLocaleString();
    
    // 창고 수
    const warehouseInventory = summary.inventory_by_warehouse || [];
    const warehouseCount = warehouseInventory.length;
    document.getElementById('metric-warehouse-count').textContent = warehouseCount;
}

// 모든 차트 렌더링
function renderCharts() {
    renderWorkOrderStatusChart();
    renderShipmentStatusChart();
    renderSalesOrderStatusChart();
    renderPurchaseOrderStatusChart();
    renderComplianceChart();
    renderMonthlyComplianceChart();
    renderDelayedWorkOrdersTable();
    renderTotalInventoryChart();
    renderWarehouseInventoryChart();
    renderMonthlyWorkOrdersChart();
    renderProductProductionChart();
    renderCustomerSalesChart();
}

// 작업지시 상태별 차트
function renderWorkOrderStatusChart() {
    const canvas = document.getElementById('chart-work-order-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const statusCounts = analyticsData.summary.work_order_status || {};
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', value: statusCounts.pending || 0 },
        'processing': { label: '진행중', color: '#3b82f6', value: statusCounts.processing || 0 },
        'completed': { label: '완료', color: '#10b981', value: statusCounts.completed || 0 },
        'cancelled': { label: '취소', color: '#ef4444', value: statusCounts.cancelled || 0 }
    };
    
    drawBarChart(canvas, ctx, width, height, Object.values(statusMap));
}

// 출하 상태별 차트
function renderShipmentStatusChart() {
    const canvas = document.getElementById('chart-shipment-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const shipmentStatus = analyticsData.summary.shipment_status || {};
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', value: shipmentStatus.pending || 0 },
        'shipped': { label: '출하', color: '#3b82f6', value: shipmentStatus.shipped || 0 },
        'completed': { label: '완료', color: '#10b981', value: shipmentStatus.completed || 0 },
        'cancelled': { label: '취소', color: '#ef4444', value: shipmentStatus.cancelled || 0 }
    };
    
    drawBarChart(canvas, ctx, width, height, Object.values(statusMap));
}

// 판매주문 상태별 차트
function renderSalesOrderStatusChart() {
    const canvas = document.getElementById('chart-sales-order-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const salesOrderStatus = analyticsData.summary.sales_order_status || {};
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', value: salesOrderStatus.pending || 0 },
        'confirmed': { label: '확정', color: '#3b82f6', value: salesOrderStatus.confirmed || 0 },
        'completed': { label: '완료', color: '#10b981', value: salesOrderStatus.completed || 0 },
        'cancelled': { label: '취소', color: '#ef4444', value: salesOrderStatus.cancelled || 0 }
    };
    
    drawBarChart(canvas, ctx, width, height, Object.values(statusMap));
}

// 구매주문 상태별 차트
function renderPurchaseOrderStatusChart() {
    const canvas = document.getElementById('chart-purchase-order-status');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const purchaseOrderStatus = analyticsData.summary.purchase_order_status || {};
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b', value: purchaseOrderStatus.pending || 0 },
        'confirmed': { label: '확정', color: '#3b82f6', value: purchaseOrderStatus.confirmed || 0 },
        'received': { label: '입고완료', color: '#10b981', value: purchaseOrderStatus.received || 0 },
        'cancelled': { label: '취소', color: '#ef4444', value: purchaseOrderStatus.cancelled || 0 }
    };
    
    drawBarChart(canvas, ctx, width, height, Object.values(statusMap));
}

// 바 차트 그리기 (공통 함수)
function drawBarChart(canvas, ctx, width, height, data) {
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
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            draw(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            draw(1);
        }
    }
    
    function draw(progress = 1) {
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
            draw(currentProgress);
            canvas.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'default';
        }
    });
    
    canvas.addEventListener('mouseleave', () => {
        hoveredIndex = -1;
        const currentProgress = isAnimating ? (1 - Math.pow(1 - animationProgress, 3)) : 1;
        draw(currentProgress);
        canvas.style.cursor = 'default';
    });
    
    requestAnimationFrame(animate);
}

// 납기 준수율 도넛 차트
function renderComplianceChart() {
    const canvas = document.getElementById('chart-compliance');
    const legendContainer = document.getElementById('legend-compliance');
    if (!canvas || !legendContainer) return;
    
    const summary = analyticsData.summary;
    const complianceRate = parseInt(summary.delivery_compliance_rate) || 0;
    const complianceDetail = summary.delivery_compliance_detail || {};
    const total = parseInt(complianceDetail.total) || 0;
    const onTime = parseInt(complianceDetail.on_time) || 0;
    const delayed = parseInt(complianceDetail.delayed) || 0;
    
    legendContainer.innerHTML = `
        <div class="legend-item">
            <div class="legend-color" style="background: #10b981;"></div>
            <span class="legend-label">준수</span>
            <span class="legend-value">${onTime}</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #ef4444;"></div>
            <span class="legend-label">지연</span>
            <span class="legend-value">${delayed}</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #d1fae5;"></div>
            <span class="legend-label">전체</span>
            <span class="legend-value">${total}</span>
        </div>
    `;
    
    drawAnimatedDonutChart(canvas, complianceRate, '#10b981', '#d1fae5');
}

// 월별 납기 준수율 추이 차트
function renderMonthlyComplianceChart() {
    const canvas = document.getElementById('chart-monthly-compliance');
    if (!canvas) {
        console.warn('chart-monthly-compliance canvas not found');
        return;
    }
    
    const summary = analyticsData.summary || {};
    const monthlyCompliance = summary.monthly_compliance || [];
    console.log('Monthly compliance data:', monthlyCompliance); // 디버깅용
    
    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;
    const width = canvas.width = container ? Math.max(container.offsetWidth, 400) : 400;
    const height = canvas.height = 200;
    
    ctx.clearRect(0, 0, width, height);
    
    if (!monthlyCompliance || monthlyCompliance.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('데이터가 없습니다', width / 2, height / 2);
        return;
    }
    
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const startX = padding.left;
    const startY = padding.top;
    
    ctx.clearRect(0, 0, width, height);
    
    // 그리드 라인
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
        const y = startY + (chartHeight / 5) * i;
        ctx.beginPath();
        ctx.moveTo(startX, y);
        ctx.lineTo(startX + chartWidth, y);
        ctx.stroke();
    }
    
    // Y축 레이블
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const value = 100 - (i * 20);
        const y = startY + (chartHeight / 5) * i;
        ctx.fillText(`${value}%`, startX - 10, y + 4);
    }
    
    // 데이터 포인트 계산
    const maxValue = 100;
    const dataCount = monthlyCompliance.length;
    const pointSpacing = dataCount > 1 ? chartWidth / (dataCount - 1) : 0;
    
    // 라인 그리기
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    monthlyCompliance.forEach((item, index) => {
        const x = dataCount > 1 ? startX + index * pointSpacing : startX + chartWidth / 2;
        const y = startY + chartHeight - (item.compliance_rate / maxValue) * chartHeight;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    ctx.stroke();
    
    // 데이터 포인트 그리기
    ctx.fillStyle = '#3b82f6';
    monthlyCompliance.forEach((item, index) => {
        const x = dataCount > 1 ? startX + index * pointSpacing : startX + chartWidth / 2;
        const y = startY + chartHeight - (item.compliance_rate / maxValue) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 값 표시
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${item.compliance_rate}%`, x, y - 8);
        ctx.fillStyle = '#3b82f6';
    });
    
    // X축 레이블
    ctx.fillStyle = '#64748b';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    monthlyCompliance.forEach((item, index) => {
        const x = dataCount > 1 ? startX + index * pointSpacing : startX + chartWidth / 2;
        const monthLabel = item.month.substring(5); // MM만 표시
        ctx.fillText(monthLabel, x, startY + chartHeight + 20);
    });
}

// 납기 지연 작업지시 테이블
function renderDelayedWorkOrdersTable() {
    const tbody = document.getElementById('delayed-work-orders-tbody');
    if (!tbody) return;
    
    const summary = analyticsData.summary;
    const delayedWorkOrders = summary.delayed_work_orders || [];
    
    if (delayedWorkOrders.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 20px; color: #64748b;">지연된 작업지시가 없습니다.</td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = delayedWorkOrders.map(order => {
        const dueDate = order.due_date ? new Date(order.due_date).toLocaleDateString('ko-KR') : '-';
        const statusBadge = getStatusBadge(order.status);
        
        return `
            <tr>
                <td>${order.work_order_id || '-'}</td>
                <td>${order.product_code || '-'}</td>
                <td>${order.product_name || order.product_code || '-'}</td>
                <td>${(order.quantity || 0).toLocaleString()}</td>
                <td>${dueDate}</td>
                <td><span style="color: #ef4444; font-weight: bold;">${order.delay_days || 0}일</span></td>
                <td>${statusBadge}</td>
            </tr>
        `;
    }).join('');
}

// 상태 배지 생성
function getStatusBadge(status) {
    const statusMap = {
        'pending': { label: '대기', color: '#f59e0b' },
        'processing': { label: '진행중', color: '#3b82f6' },
        'completed': { label: '완료', color: '#10b981' },
        'finished': { label: '완료', color: '#10b981' },
        'cancelled': { label: '취소', color: '#ef4444' }
    };
    
    const statusInfo = statusMap[status] || { label: status || '미지정', color: '#64748b' };
    
    return `<span style="display: inline-block; padding: 4px 8px; background: ${statusInfo.color}20; color: ${statusInfo.color}; border-radius: 4px; font-size: 0.85rem; font-weight: 500;">${statusInfo.label}</span>`;
}

// 전체 재고 현황 도넛 차트
function renderTotalInventoryChart() {
    const canvas = document.getElementById('chart-total-inventory');
    const legendContainer = document.getElementById('legend-total-inventory');
    if (!canvas || !legendContainer) return;
    
    const summary = analyticsData.summary;
    const inventoryByType = summary.inventory_by_location_type || {};
    const warehouseQty = inventoryByType.WAREHOUSE || 0;
    const lineQty = inventoryByType.LINE || 0;
    const total = warehouseQty + lineQty;
    
    if (total === 0) {
        drawAnimatedDonutChart(canvas, 0, '#10b981', '#d1fae5');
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
    
    function drawChart(progress) {
        ctx.clearRect(0, 0, size, size);
        
        segments.forEach(segment => {
            const currentStart = segment.start;
            const currentEnd = segment.start + (segment.end - segment.start) * progress;
            
            ctx.beginPath();
            ctx.arc(centerX, centerY, baseRadius, currentStart, currentEnd);
            ctx.strokeStyle = segment.color;
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.stroke();
        });
    }
    
    function updateLegend() {
        legendContainer.innerHTML = segments.map(segment => `
            <div class="legend-item">
                <div class="legend-color" style="background: ${segment.color};"></div>
                <span class="legend-label">${segment.label}</span>
                <span class="legend-value">${segment.value.toLocaleString()}</span>
            </div>
        `).join('');
    }
    
    requestAnimationFrame(animate);
    updateLegend();
}

// 창고별 재고 현황 도넛 차트
function renderWarehouseInventoryChart() {
    const canvas = document.getElementById('chart-warehouse-inventory');
    const legendContainer = document.getElementById('legend-warehouse-inventory');
    if (!canvas || !legendContainer) return;
    
    const summary = analyticsData.summary;
    const warehouses = summary.inventory_by_warehouse || [];
    
    if (warehouses.length === 0) {
        drawAnimatedDonutChart(canvas, 0, '#8b5cf6', '#e0e7ff');
        legendContainer.innerHTML = '';
        return;
    }
    
    const total = warehouses.reduce((sum, w) => sum + w.quantity, 0);
    if (total === 0) {
        drawAnimatedDonutChart(canvas, 0, '#8b5cf6', '#e0e7ff');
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
    
    const segments = warehouses.map((warehouse, index) => {
        const percent = warehouse.quantity / total;
        const angle = percent * Math.PI * 2;
        const segment = {
            start: currentAngle,
            end: currentAngle + angle,
            color: colors[index % colors.length],
            label: warehouse.warehouse_code,
            value: warehouse.quantity,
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
    
    function drawChart(progress) {
        ctx.clearRect(0, 0, size, size);
        
        segments.forEach(segment => {
            const currentStart = segment.start;
            const currentEnd = segment.start + (segment.end - segment.start) * progress;
            
            ctx.beginPath();
            ctx.arc(centerX, centerY, baseRadius, currentStart, currentEnd);
            ctx.strokeStyle = segment.color;
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.stroke();
        });
    }
    
    function updateLegend() {
        legendContainer.innerHTML = segments.map(segment => `
            <div class="legend-item">
                <div class="legend-color" style="background: ${segment.color};"></div>
                <span class="legend-label">${segment.label}</span>
                <span class="legend-value">${segment.value.toLocaleString()}</span>
            </div>
        `).join('');
    }
    
    requestAnimationFrame(animate);
    updateLegend();
}

// 애니메이션 도넛 차트 그리기
function drawAnimatedDonutChart(canvas, percentage, color, bgColor) {
    const ctx = canvas.getContext('2d');
    const size = 100;
    canvas.width = size;
    canvas.height = size;
    
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = 38;
    const lineWidth = 12;
    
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
        const targetAngle = startAngle + (Math.PI * 2 * percentage / 100);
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
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            drawAnimatedDonut(eased);
            requestAnimationFrame(animate);
        } else {
            drawAnimatedDonut(1);
        }
    }
    
    requestAnimationFrame(animate);
}

// 월별 작업지시 추이 차트
function renderMonthlyWorkOrdersChart() {
    const canvas = document.getElementById('chart-monthly-work-orders');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const monthlyData = analyticsData.summary.monthly_work_orders || [];
    
    if (monthlyData.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('데이터가 없습니다', width / 2, height / 2);
        return;
    }
    
    const maxValue = Math.max(...monthlyData.map(d => d.count), 1);
    const chartHeight = height - 60;
    const startX = 50;
    const startY = height - 30;
    const barWidth = (width - 100) / monthlyData.length;
    
    let animationProgress = 0;
    const animationDuration = 1000;
    let animationStartTime = null;
    let isAnimating = true;
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            draw(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            draw(1);
        }
    }
    
    function draw(progress = 1) {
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
        monthlyData.forEach((item, index) => {
            const x = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.count / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * progress;
            
            ctx.fillStyle = '#3b82f6';
            ctx.fillRect(x - barWidth / 2 + 10, startY - currentBarHeight, barWidth - 20, currentBarHeight);
            
            const displayValue = Math.round(item.count * progress);
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            if (currentBarHeight > 10) {
                ctx.fillText(displayValue, x, startY - currentBarHeight - 5);
            }
            
            ctx.fillStyle = '#64748b';
            ctx.font = '11px sans-serif';
            ctx.fillText(item.month.substring(5), x, startY + 20);
        });
    }
    
    requestAnimationFrame(animate);
}

// 제품별 생산량 차트
function renderProductProductionChart() {
    const canvas = document.getElementById('chart-product-production');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const productData = analyticsData.summary.product_production || [];
    
    if (productData.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('데이터가 없습니다', width / 2, height / 2);
        return;
    }
    
    const maxValue = Math.max(...productData.map(d => d.quantity), 1);
    const chartHeight = height - 60;
    const startX = 50;
    const startY = height - 30;
    const barWidth = (width - 100) / productData.length;
    
    let animationProgress = 0;
    const animationDuration = 1000;
    let animationStartTime = null;
    let isAnimating = true;
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            draw(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            draw(1);
        }
    }
    
    function draw(progress = 1) {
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
        productData.forEach((item, index) => {
            const x = startX + index * barWidth + barWidth / 2;
            const targetBarHeight = (item.quantity / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * progress;
            
            ctx.fillStyle = '#10b981';
            ctx.fillRect(x - barWidth / 2 + 10, startY - currentBarHeight, barWidth - 20, currentBarHeight);
            
            const displayValue = Math.round(item.quantity * progress);
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            if (currentBarHeight > 10) {
                ctx.fillText(displayValue, x, startY - currentBarHeight - 5);
            }
            
            ctx.fillStyle = '#64748b';
            ctx.font = '10px sans-serif';
            const label = item.product_name || item.product_code || '-';
            const shortLabel = label.length > 8 ? label.substring(0, 8) + '...' : label;
            ctx.fillText(shortLabel, x, startY + 20);
        });
    }
    
    requestAnimationFrame(animate);
}

// 고객별 판매 실적 차트
function renderCustomerSalesChart() {
    const canvas = document.getElementById('chart-customer-sales');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const width = canvas.width = canvas.offsetWidth;
    const height = canvas.height = 150;
    
    const customerData = analyticsData.summary.customer_sales || [];
    
    if (customerData.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('데이터가 없습니다', width / 2, height / 2);
        return;
    }
    
    const maxValue = Math.max(...customerData.map(d => d.total_amount || 0), 1);
    const chartHeight = height - 60;
    const startX = 50;
    const startY = height - 30;
    const barWidth = (width - 100) / customerData.length;
    
    let animationProgress = 0;
    const animationDuration = 1000;
    let animationStartTime = null;
    let isAnimating = true;
    
    function animate(currentTime) {
        if (!animationStartTime) animationStartTime = currentTime;
        const elapsed = currentTime - animationStartTime;
        
        if (isAnimating && elapsed < animationDuration) {
            animationProgress = Math.min(elapsed / animationDuration, 1);
            const eased = 1 - Math.pow(1 - animationProgress, 3);
            draw(eased);
            requestAnimationFrame(animate);
        } else {
            isAnimating = false;
            animationProgress = 1;
            draw(1);
        }
    }
    
    function draw(progress = 1) {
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
        customerData.forEach((item, index) => {
            const x = startX + index * barWidth + barWidth / 2;
            const amount = item.total_amount || 0;
            const targetBarHeight = (amount / maxValue) * chartHeight;
            const currentBarHeight = targetBarHeight * progress;
            
            ctx.fillStyle = '#8b5cf6';
            ctx.fillRect(x - barWidth / 2 + 10, startY - currentBarHeight, barWidth - 20, currentBarHeight);
            
            const displayValue = Math.round(amount * progress);
            ctx.fillStyle = '#1e293b';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            if (currentBarHeight > 10) {
                ctx.fillText(displayValue.toLocaleString(), x, startY - currentBarHeight - 5);
            }
            
            ctx.fillStyle = '#64748b';
            ctx.font = '10px sans-serif';
            const label = item.customer_name || item.customer_code || '-';
            const shortLabel = label.length > 8 ? label.substring(0, 8) + '...' : label;
            ctx.fillText(shortLabel, x, startY + 20);
        });
    }
    
    requestAnimationFrame(animate);
}

// 리포트 내보내기
function exportReport() {
    const summary = analyticsData.summary;
    
    let report = '=== ERP 통계 분석 리포트 ===\n\n';
    report += `생성일시: ${new Date().toLocaleString('ko-KR')}\n\n`;
    
    report += '=== 주요 지표 ===\n';
    report += `전체 작업지시 수: ${summary.total_work_orders || 0}\n`;
    report += `납기 준수율: ${summary.delivery_compliance_rate || 0}%\n`;
    report += `총 재고: ${(summary.total_inventory || 0).toLocaleString()}\n\n`;
    
    report += '=== 작업지시 상태별 현황 ===\n';
    const workOrderStatus = summary.work_order_status || {};
    Object.entries(workOrderStatus).forEach(([status, count]) => {
        report += `${status}: ${count}\n`;
    });
    report += '\n';
    
    report += '=== 월별 작업지시 추이 (최근 6개월) ===\n';
    const monthlyData = summary.monthly_work_orders || [];
    monthlyData.forEach(item => {
        report += `${item.month}: ${item.count}건\n`;
    });
    report += '\n';
    
    report += '=== 제품별 생산량 (상위 10개) ===\n';
    const productData = summary.product_production || [];
    productData.forEach((item, index) => {
        report += `${index + 1}. ${item.product_name || item.product_code}: ${item.quantity}\n`;
    });
    report += '\n';
    
    report += '=== 고객별 판매 실적 (상위 10개) ===\n';
    const customerData = summary.customer_sales || [];
    customerData.forEach((item, index) => {
        report += `${index + 1}. ${item.customer_name || item.customer_code}: ${(item.total_amount || 0).toLocaleString()}원 (${item.order_count}건)\n`;
    });
    
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `통계분석리포트_${new Date().toISOString().split('T')[0]}.txt`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

