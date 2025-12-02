const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 미들웨어
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 라우트
app.use('/api/materials', require('./routes/materials'));
app.use('/api/request', require('./routes/request'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/workorders', require('./routes/workorders'));
app.use('/api/log', require('./routes/log'));

// 헬스 체크
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'ERP API Server is running' });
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
});

