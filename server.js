const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 1114;

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 정적 파일 서빙 (프론트엔드)
app.use(express.static(path.join(__dirname, 'public')));

// 라우트
app.use('/api/materials', require('./routes/materials'));
app.use('/api/request', require('./routes/request'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/workorders', require('./routes/workorders'));
app.use('/api/log', require('./routes/log'));
app.use('/api/kanban', require('./routes/kanban'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/sales', require('./routes/sales'));
app.use('/api/purchases', require('./routes/purchases'));
app.use('/api/analytics', require('./routes/analytics'));

// 헬스 체크
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'ERP API Server is running' });
});

// 루트 경로 - 메인 페이지 (대시보드)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 고객목록 페이지
app.get('/customers.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'customers.html'));
});

// 생산관리 페이지
app.get('/production.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'production.html'));
});

// 판매/출하 페이지
app.get('/sales.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'sales.html'));
});

// 구매/자재 페이지
app.get('/purchases.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'purchases.html'));
});

// 재고관리 페이지
app.get('/inventory.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'inventory.html'));
});

// 통계분석 페이지
app.get('/analytics.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'analytics.html'));
});

// 에러 핸들링 미들웨어
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 핸들러
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});

