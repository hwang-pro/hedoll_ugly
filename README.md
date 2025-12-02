# ERP 백엔드 API 서버

Node.js + Express + MSSQL 기반 ERP 시스템 백엔드 API 서버입니다.

## 주요 기능

- 자재 호출(Material Request) 관리
- 재고(Inventory) 관리
- 생산관리(Work Order / BOM)
- 시스템 로그

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.example` 파일을 참고하여 `.env` 파일을 생성하고 데이터베이스 연결 정보를 입력하세요.

```bash
cp .env.example .env
```

`.env` 파일 수정:
```
DB_SERVER=localhost
DB_DATABASE=erp_db
DB_USER=sa
DB_PASSWORD=your_password
DB_PORT=1433
PORT=3000
```

### 3. 서버 실행

개발 모드:
```bash
npm run dev
```

프로덕션 모드:
```bash
npm start
```

서버는 기본적으로 `http://localhost:3000`에서 실행됩니다.

## API 엔드포인트

### 자재 (Materials)

- `GET /api/materials/:barcode` - 바코드로 자재 정보 조회

### 자재 호출 (Request)

- `POST /api/request` - 자재 호출 등록
- `GET /api/request/status` - 자재 호출 현황 조회
- `PATCH /api/request/:id/status` - 자재 요청 상태 변경

### 재고 (Inventory)

- `GET /api/inventory/:material_code` - 품목 재고 조회
- `POST /api/inventory/consume` - 자재 소비(출고) 기록
- `POST /api/inventory/transfer` - 재고 이동

### 작업지시 (Work Orders)

- `GET /api/workorders` - 작업지시 목록 조회
- `GET /api/workorders/:id/bom` - 작업지시별 BOM 조회

### 로그 (Log)

- `POST /api/log` - 작업 기록 저장

## 데이터베이스 스키마

다음 테이블들이 필요합니다:

- `materials` - 자재 정보
- `products` - 제품 정보
- `work_orders` - 작업지시
- `bom` - 제품별 자재 명세서
- `inventory` - 재고 정보
- `locations` - 위치 정보
- `material_requests` - 자재 호출 요청
- `inventory_transactions` - 재고 거래 이력
- `system_logs` - 시스템 로그

## 참고사항

모든 API는 인증 없이 접근 가능합니다. 프로덕션 환경에서는 보안을 위해 적절한 인증 메커니즘을 추가하는 것을 권장합니다.

