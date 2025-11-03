# 기존 DB에서 마이그레이션 시작하기

## 상황

이미 운영 중인 데이터베이스가 있고, `DB_SYNCHRONIZE=true`로 자동으로 스키마를 관리해왔습니다.
이제부터 **마이그레이션으로 전환**하여 스키마 변경을 체계적으로 관리하고 싶습니다.

**현재 상태:**
- ✅ 데이터베이스에 테이블 존재
- ✅ 운영 중인 데이터 존재
- ✅ Entity 정의와 DB 스키마 일치
- ⚠️ 마이그레이션 기록 없음

---

## 방법 1: Baseline 마이그레이션 (권장) ⭐

기존 DB 상태를 "Baseline(기준점)"으로 기록하고, 이후 변경사항만 마이그레이션으로 관리합니다.

### Step 1: 현재 DB 스키마 덤프

```bash
# PostgreSQL에서 현재 스키마만 추출 (데이터 제외)
docker exec dandan-postgres-dev pg_dump \
  -U dev-user \
  -d pohang-forerail \
  --schema-only \
  --no-owner \
  --no-acl \
  > current_schema.sql
```

### Step 2: Baseline 마이그레이션 생성

```bash
NODE_ENV=development pnpm migration:create -- src/database/migrations/Baseline
```

**생성된 파일**: `1762100999999-Baseline.ts`

### Step 3: Baseline 마이그레이션 작성

```typescript
import { MigrationInterface, QueryRunner } from "typeorm";
import { readFileSync } from "fs";
import { join } from "path";

export class Baseline1762100999999 implements MigrationInterface {
    name = 'Baseline1762100999999'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 이미 테이블이 존재하므로 아무것도 하지 않음
        // 단지 마이그레이션 실행 기록만 남김
        console.log('✅ Baseline migration: 현재 DB 상태를 기준점으로 설정');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Baseline은 되돌릴 수 없음
        throw new Error('Cannot revert baseline migration');
    }
}
```

### Step 4: Baseline 마이그레이션 실행

```bash
NODE_ENV=development pnpm migration:run:dev
```

**출력:**
```
✅ Baseline migration: 현재 DB 상태를 기준점으로 설정
Migration Baseline1762100999999 has been executed successfully.
```

### Step 5: 상태 확인

```bash
NODE_ENV=development pnpm migration:show
```

**출력:**
```
[X] 1 Baseline1762100999999
```

### Step 6: DB_SYNCHRONIZE 비활성화

```env
# .env.development
DB_SYNCHRONIZE=false  # 반드시 false로 변경!
```

### Step 7: 이제부터 정상적으로 마이그레이션 사용

```bash
# Entity 수정
# ...

# 마이그레이션 생성
NODE_ENV=development pnpm migration:generate -- src/database/migrations/AddPhoneNumber

# 마이그레이션 실행
NODE_ENV=development pnpm migration:run:dev
```

---

## 방법 2: 수동으로 초기 스키마 작성

Baseline보다 더 정확하게 현재 스키마를 기록하고 싶을 때

### Step 1: 현재 스키마 SQL 추출

```bash
docker exec dandan-postgres-dev pg_dump \
  -U dev-user \
  -d pohang-forerail \
  --schema-only \
  --no-owner \
  --no-acl \
  > schema_backup.sql
```

### Step 2: 빈 마이그레이션 생성

```bash
NODE_ENV=development pnpm migration:create -- src/database/migrations/InitialSchemaBaseline
```

### Step 3: SQL을 마이그레이션으로 변환

```typescript
import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchemaBaseline1762101111111 implements MigrationInterface {
    name = 'InitialSchemaBaseline1762101111111'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 테이블이 이미 존재하는지 확인
        const userTable = await queryRunner.hasTable('user');

        if (!userTable) {
            // 테이블이 없으면 생성
            await queryRunner.query(`
                CREATE TABLE "user" (
                    "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                    "name" varchar(100) NOT NULL,
                    -- ... 나머지 컬럼
                    CONSTRAINT "PK_user" PRIMARY KEY ("id")
                )
            `);
        }

        // 다른 테이블들도 동일하게...
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 모든 테이블 삭제
        await queryRunner.query(`DROP TABLE IF EXISTS "user" CASCADE`);
        // ...
    }
}
```

### Step 4: migrations 테이블에 수동으로 기록 추가

```bash
# 마이그레이션을 실행하지 않고 기록만 추가
docker exec dandan-postgres-dev psql -U dev-user -d pohang-forerail <<EOF
-- migrations 테이블이 없으면 생성
CREATE TABLE IF NOT EXISTS migrations (
    id SERIAL PRIMARY KEY,
    timestamp bigint NOT NULL,
    name varchar NOT NULL
);

-- Baseline 기록 추가 (실제로 실행하지 않고 기록만)
INSERT INTO migrations (timestamp, name)
VALUES (1762101111111, 'InitialSchemaBaseline1762101111111');
EOF
```

### Step 5: 확인

```bash
NODE_ENV=development pnpm migration:show
```

**출력:**
```
[X] 1 InitialSchemaBaseline1762101111111
```

---

## 방법 3: TypeORM의 자동 감지 활용 (덜 권장)

### 문제점
현재 상황에서는 **"No changes found"** 에러가 발생합니다.
왜냐하면 Entity와 DB가 이미 일치하기 때문입니다.

### 해결: 의도적으로 차이 만들기

```bash
# 1. 임시로 Entity 수정 (예: 컬럼 하나 추가)
# 2. 마이그레이션 생성
# 3. 마이그레이션에서 불필요한 부분 제거
# 4. Entity 원상복구
```

**하지만 이 방법은 복잡하고 실수하기 쉬우므로 권장하지 않습니다.**

---

## 프로덕션 환경에서 Baseline 적용

### 준비 단계

```bash
# 1. 프로덕션 DB 백업 (필수!)
docker exec postgres-prod pg_dump \
  -U prod-user \
  -d pohang-forerail \
  > backup_before_migration_$(date +%Y%m%d_%H%M%S).sql

# 2. 스키마만 추출
docker exec postgres-prod pg_dump \
  -U prod-user \
  -d pohang-forerail \
  --schema-only \
  --no-owner \
  --no-acl \
  > prod_schema.sql
```

### 배포 단계

```bash
# 1. 코드 배포 (Baseline 마이그레이션 포함)
git pull origin main

# 2. Baseline 마이그레이션 실행
NODE_ENV=production pnpm migration:run:prod

# 3. .env 수정 (DB_SYNCHRONIZE=false)
vi .env.production

# 4. 앱 재시작
docker-compose restart app

# 5. 검증
NODE_ENV=production pnpm migration:show
curl http://localhost:3000/health
```

---

## 비교: DB 초기화 vs Baseline

| 항목 | DB 초기화 | Baseline |
|------|-----------|----------|
| **데이터 보존** | ❌ 모든 데이터 삭제 | ✅ 데이터 유지 |
| **다운타임** | ⚠️ 필요 (재생성 시간) | ✅ 없음 (기록만) |
| **프로덕션 적용** | ❌ 불가능 | ✅ 가능 |
| **깔끔함** | ✅ 완전히 새로 시작 | ⚠️ 기존 구조 유지 |
| **사용 시점** | 개발 초기, 로컬 환경 | 운영 중인 시스템 |

---

## 실전 예시: 단단 프로젝트

### 현재 상황
- ✅ 개발 환경에서 DB 초기화 완료
- ✅ InitialSchema 마이그레이션 생성됨
- ⚠️ 프로덕션은 아직 DB_SYNCHRONIZE=true

### 프로덕션 전환 계획

#### Option A: 처음부터 마이그레이션으로 시작 (권장)

**프로덕션이 아직 운영 전이거나 초기 단계**

```bash
# 1. 프로덕션 DB 초기화 (데이터 없을 때만!)
docker exec postgres-prod psql -U prod-user -d pohang-forerail \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# 2. InitialSchema 마이그레이션 실행
NODE_ENV=production pnpm migration:run:prod

# 3. Seeder 실행 (초기 데이터)
NODE_ENV=production pnpm seed:prod
```

#### Option B: Baseline으로 전환 (운영 중)

**프로덕션에 이미 사용자 데이터가 있을 때**

```bash
# 1. 백업
docker exec postgres-prod pg_dump -U prod-user pohang-forerail > backup.sql

# 2. Baseline 마이그레이션 생성 및 실행
NODE_ENV=production pnpm migration:create -- src/database/migrations/ProductionBaseline
# (빈 마이그레이션)
NODE_ENV=production pnpm migration:run:prod

# 3. DB_SYNCHRONIZE=false 설정
# 4. 앱 재시작
```

---

## FAQ

### Q1: Baseline 이후에 Entity를 수정하면?

**A:** 정상적으로 마이그레이션이 생성됩니다.

```bash
# Entity 수정
# ...

# 마이그레이션 생성 (정상 작동!)
NODE_ENV=development pnpm migration:generate -- src/database/migrations/AddPhoneNumber

# 결과: Entity 변경사항만 감지됨
Migration .../AddPhoneNumber.ts has been generated successfully.
```

### Q2: Baseline을 실수로 되돌리면?

**A:** Baseline의 down()에서 에러를 던지도록 작성했으므로 방지됩니다.

```typescript
public async down(queryRunner: QueryRunner): Promise<void> {
    throw new Error('Cannot revert baseline migration');
}
```

### Q3: 팀원마다 DB 상태가 다르면?

**A:** Baseline 전에 모두 같은 상태로 맞춰야 합니다.

**방법 1: 모두 초기화**
```bash
# 각자 로컬에서
docker exec dandan-postgres-dev psql -U dev-user -d pohang-forerail \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

NODE_ENV=development pnpm migration:run:dev
```

**방법 2: DB 덤프 공유**
```bash
# 한 명이 덤프 생성
pg_dump ... > team_baseline.sql

# 팀원들이 복원
psql ... < team_baseline.sql
```

### Q4: Baseline 없이 바로 마이그레이션 시작 가능?

**A:** 가능하지만, 다음 조건이 필요합니다:

```bash
# 1. DB 완전히 비어있음
docker exec dandan-postgres-dev psql -U dev-user -d pohang-forerail \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"

# 2. DB_SYNCHRONIZE=false
# 3. 마이그레이션 생성 및 실행
NODE_ENV=development pnpm migration:generate -- src/database/migrations/InitialSchema
NODE_ENV=development pnpm migration:run:dev
```

이게 우리가 처음에 한 방법입니다!

---

## 결론

### 언제 DB를 초기화하나요?

✅ **초기화 O (개발 환경)**
- 로컬 개발 환경
- 프로젝트 초기 단계
- 테스트 데이터만 있을 때
- 깨끗하게 시작하고 싶을 때

❌ **초기화 X (Baseline 사용)**
- 운영 중인 프로덕션
- 실제 사용자 데이터가 있을 때
- 팀원들과 협업 중일 때
- 데이터 보존이 중요할 때

### 우리 프로젝트는?

**현재**: 개발 초기 단계
→ **DB 초기화** 방식이 적절했습니다 ✅

**나중에 프로덕션 배포 시**:
- 프로덕션에 데이터가 없으면 → 마이그레이션 실행
- 프로덕션에 데이터가 있으면 → Baseline 방식 사용

---

## 체크리스트

### Baseline 마이그레이션 시작 전
- [ ] 현재 DB 상태 백업
- [ ] 팀원들과 DB 상태 동기화
- [ ] Entity와 DB 스키마 일치 확인
- [ ] DB_SYNCHRONIZE=true 확인

### Baseline 마이그레이션 후
- [ ] DB_SYNCHRONIZE=false로 변경
- [ ] 마이그레이션 상태 확인 (migration:show)
- [ ] 새로운 Entity 변경 테스트
- [ ] 팀원들에게 공유
