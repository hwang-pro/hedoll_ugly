# Git 워크플로우 가이드

## 브랜치 구조

- `master` - 공유 메인 브랜치 (shared에서 관리)
- `dnhs01` - dnhs01 사용자 브랜치
- `egenhwang` - egenhwang 사용자 브랜치
- `baepro` - baepro 사용자 브랜치

## 초기 설정 (각 사용자별로 한 번만)

### 1. shared에서 프로젝트 클론

```bash
# dnhs01 사용자
cd /home/dnhs01
git clone /home/shared/erp_project
cd erp_project
git checkout dnhs01
git push origin dnhs01

# egenhwang 사용자
cd /home/egenhwang
git clone /home/shared/erp_project
cd erp_project
git checkout egenhwang
git push origin egenhwang

# baepro 사용자
cd /home/baepro
git clone /home/shared/erp_project
cd erp_project
git checkout baepro
git push origin baepro
```

## 일상적인 워크플로우

### 각자 작업하기

```bash
cd /home/각자계정/erp_project

# 내 브랜치로 이동
git checkout 각자브랜치

# master 최신 버전 가져오기 (다른 사람이 올린 변경사항)
git pull origin master

# 내 브랜치에 master 병합 (선택사항)
git merge master

# 작업...
# 파일 수정...

# 커밋
git add .
git commit -m "작업 내용"

# 내 브랜치에 푸시
git push origin 각자브랜치
```

### shared에서 master에 반영하기

```bash
cd /home/shared/erp_project
git checkout master
git merge 각자브랜치  # 예: git merge dnhs01
git push origin master
```

### 다른 사람이 올린 변경사항 받기

```bash
cd /home/각자계정/erp_project
git checkout master
git pull origin master

# 내 브랜치로 돌아가서 master 병합
git checkout 각자브랜치
git merge master
```

## 예시

### dnhs01이 작업하는 경우

```bash
# 1. 작업 시작
cd /home/dnhs01/erp_project
git checkout dnhs01
git pull origin master  # 최신 master 가져오기
git merge master        # 내 브랜치에 반영

# 2. 작업
# ... 파일 수정 ...

# 3. 커밋 및 푸시
git add .
git commit -m "새 기능 추가"
git push origin dnhs01

# 4. shared에서 master에 머지 (누군가 실행)
cd /home/shared/erp_project
git checkout master
git merge dnhs01
git push origin master
```

### 다른 사람들이 최신 버전 받기

```bash
# egenhwang이 최신 master 받기
cd /home/egenhwang/erp_project
git checkout master
git pull origin master
git checkout egenhwang
git merge master
```

## 주의사항

- 각자 자신의 브랜치에서만 작업하세요
- master에 직접 푸시하지 마세요
- 작업 전에 항상 `git pull origin master`로 최신 버전을 받으세요
- 충돌이 발생하면 해결 후 커밋하세요








