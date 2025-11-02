# TypeORM 마이그레이션 가이드

## 목차
- [개요](#개요)
- [마이그레이션 명령어 요약](#마이그레이션-명령어-요약)
- [상황별 가이드](#상황별-가이드)
  - [1. 새 엔티티 추가](#1-새-엔티티-추가)
  - [2. 기존 엔티티 수정](#2-기존-엔티티-수정)
  - [3. 엔티티 삭제](#3-엔티티-삭제)
  - [4. 마이그레이션 되돌리기](#4-마이그레이션-되돌리기)
  - [5. 프로덕션 배포](#5-프로덕션-배포)
- [베스트 프랙티스](#베스트-프랙티스)
- [트러블슈팅](#트러블슈팅)

---

## 개요

TypeORM 마이그레이션은 데이터베이스 스키마 변경을 **버전 관리**하는 시스템입니다.

### 왜 마이그레이션을 사용하나요?

- ✅ **안전성**: 스키마 변경 내역을 추적하고 검증 가능
- ✅ **협업**: 팀원 간 스키마 변경 공유
- ✅ **롤백**: 문제 발생 시 이전 상태로 복구 가능
- ✅ **프로덕션**: 운영 환경에서 안전한 배포

### ⚠️ 중요: DB_SYNCHRONIZE 설정

```env
# .env.development
DB_SYNCHRONIZE=false  # 반드시 false로 설정!
```

`DB_SYNCHRONIZE=true`로 설정하면 TypeORM이 자동으로 스키마를 변경하여 **마이그레이션이 무의미**해집니다.

---

## 마이그레이션 명령어 요약

| 명령어 | 설명 | 사용 시점 |
|--------|------|-----------|
| `pnpm migration:generate` | 엔티티 변경사항을 분석하여 마이그레이션 생성 | 엔티티 수정 후 |
| `pnpm migration:create` | 빈 마이그레이션 파일 생성 (수동 작성용) | 복잡한 데이터 마이그레이션 |
| `pnpm migration:run:dev` | 대기 중인 마이그레이션 실행 (개발) | 마이그레이션 생성 후 |
| `pnpm migration:run:prod` | 대기 중인 마이그레이션 실행 (운영) | 프로덕션 배포 시 |
| `pnpm migration:revert:dev` | 마지막 마이그레이션 되돌리기 (개발) | 실수로 잘못 실행한 경우 |
| `pnpm migration:revert:prod` | 마지막 마이그레이션 되돌리기 (운영) | 운영 환경 긴급 롤백 |
| `pnpm migration:show` | 마이그레이션 실행 상태 확인 | 현재 상태 확인 |

---

## 상황별 가이드

### 1. 새 엔티티 추가

**시나리오**: 새로운 기능을 위해 `Comment` 엔티티를 추가합니다.

#### Step 1: 엔티티 파일 생성

```bash
# 폴더 구조 생성
mkdir -p apps/Ch6-DANDAN-BE/src/comment/entity
```

```typescript
// apps/Ch6-DANDAN-BE/src/comment/entity/comment.entity.ts
import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '@user/entity/user.entity';

@Entity('comment')
export class Comment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  content: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}
```

#### Step 2: 마이그레이션 생성

```bash
NODE_ENV=development pnpm migration:generate -- src/database/migrations/AddCommentTable
```

**출력 예시:**
```
Migration /Users/.../src/database/migrations/1762100123456-AddCommentTable.ts has been generated successfully.
```

#### Step 3: 생성된 마이그레이션 파일 확인

```bash
cat apps/Ch6-DANDAN-BE/src/database/migrations/1762100123456-AddCommentTable.ts
```

**내용 예시:**
```typescript
export class AddCommentTable1762100123456 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "comment" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" uuid NOT NULL,
                "content" text NOT NULL,
                CONSTRAINT "PK_comment" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "comment"
            ADD CONSTRAINT "FK_comment_user"
            FOREIGN KEY ("userId") REFERENCES "user"("id")
            ON DELETE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "comment" DROP CONSTRAINT "FK_comment_user"`);
        await queryRunner.query(`DROP TABLE "comment"`);
    }
}
```

#### Step 4: 마이그레이션 실행

```bash
NODE_ENV=development pnpm migration:run:dev
```

**출력 예시:**
```
1 migrations are new migrations must be executed.
Migration AddCommentTable1762100123456 has been executed successfully.
```

#### Step 5: 데이터베이스 확인

```bash
docker exec dandan-postgres-dev psql -U dev-user -d pohang-forerail -c "\d comment"
```

---

### 2. 기존 엔티티 수정

**시나리오**: `User` 엔티티에 `phoneNumber` 컬럼을 추가합니다.

#### Step 1: 엔티티 수정

```typescript
// apps/Ch6-DANDAN-BE/src/user/entity/user.entity.ts
@Entity('user')
export class User {
  // ... 기존 필드

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber?: string | null;  // 새로 추가
}
```

#### Step 2: 마이그레이션 생성

```bash
NODE_ENV=development pnpm migration:generate -- src/database/migrations/AddPhoneNumberToUser
```

#### Step 3: 생성된 마이그레이션 확인

```typescript
// 1762100234567-AddPhoneNumberToUser.ts
export class AddPhoneNumberToUser1762100234567 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "user"
            ADD "phoneNumber" character varying(20)
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "user"
            DROP COLUMN "phoneNumber"
        `);
    }
}
```

#### Step 4: 마이그레이션 실행

```bash
NODE_ENV=development pnpm migration:run:dev
```

#### ⚠️ 주의: 기존 데이터가 있는 경우

만약 기존에 사용자 데이터가 있는 상태에서 `NOT NULL` 컬럼을 추가하면 에러가 발생합니다.

**잘못된 예:**
```typescript
@Column({ type: 'varchar', length: 20 })  // NOT NULL
phoneNumber: string;
```

**해결 방법 1: nullable로 추가**
```typescript
@Column({ type: 'varchar', length: 20, nullable: true })
phoneNumber?: string | null;
```

**해결 방법 2: default 값 설정**
```typescript
@Column({ type: 'varchar', length: 20, default: '' })
phoneNumber: string;
```

**해결 방법 3: 수동 마이그레이션 (복잡한 경우)**
```bash
NODE_ENV=development pnpm migration:create -- src/database/migrations/AddPhoneNumberToUserWithData
```

```typescript
export class AddPhoneNumberToUserWithData1762100345678 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. nullable로 추가
        await queryRunner.query(`ALTER TABLE "user" ADD "phoneNumber" varchar(20)`);

        // 2. 기존 데이터에 기본값 설정
        await queryRunner.query(`UPDATE "user" SET "phoneNumber" = '000-0000-0000' WHERE "phoneNumber" IS NULL`);

        // 3. NOT NULL 제약조건 추가
        await queryRunner.query(`ALTER TABLE "user" ALTER COLUMN "phoneNumber" SET NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "phoneNumber"`);
    }
}
```

---

### 3. 엔티티 삭제

**시나리오**: `Comment` 테이블을 삭제합니다.

#### Step 1: 엔티티 파일 삭제 (또는 주석 처리)

```bash
# 엔티티 파일 삭제
rm apps/Ch6-DANDAN-BE/src/comment/entity/comment.entity.ts
```

**또는 주석 처리:**
```typescript
// import { Comment } from '@comment/entity/comment.entity';  // 주석 처리
```

#### Step 2: 마이그레이션 생성

```bash
NODE_ENV=development pnpm migration:generate -- src/database/migrations/RemoveCommentTable
```

#### Step 3: 생성된 마이그레이션 확인

```typescript
export class RemoveCommentTable1762100456789 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "comment"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 복구를 위해 테이블 재생성 (데이터는 복구 불가)
        await queryRunner.query(`
            CREATE TABLE "comment" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "userId" uuid NOT NULL,
                "content" text NOT NULL,
                CONSTRAINT "PK_comment" PRIMARY KEY ("id")
            )
        `);
    }
}
```

#### ⚠️ 주의: 데이터 손실!

테이블 삭제 시 **모든 데이터가 영구 삭제**됩니다. 프로덕션에서는 반드시:

1. **백업**: 데이터베이스 전체 백업
2. **데이터 마이그레이션**: 필요한 데이터를 다른 테이블로 이동
3. **검증**: 개발/스테이징 환경에서 먼저 테스트

---

### 4. 마이그레이션 되돌리기

**시나리오**: 방금 실행한 마이그레이션이 문제를 일으켜 되돌려야 합니다.

#### Step 1: 현재 상태 확인

```bash
NODE_ENV=development pnpm migration:show
```

**출력 예시:**
```
[X] 1 InitialSchema1762100021100
[X] 2 AddCommentTable1762100123456
[X] 3 AddPhoneNumberToUser1762100234567  ← 이것을 되돌리고 싶음
```

#### Step 2: 마이그레이션 되돌리기

```bash
NODE_ENV=development pnpm migration:revert:dev
```

**출력 예시:**
```
Migration AddPhoneNumberToUser1762100234567 has been reverted successfully.
```

#### Step 3: 상태 재확인

```bash
NODE_ENV=development pnpm migration:show
```

**출력 예시:**
```
[X] 1 InitialSchema1762100021100
[X] 2 AddCommentTable1762100123456
[ ] 3 AddPhoneNumberToUser1762100234567  ← 되돌려짐 (미실행 상태)
```

#### ⚠️ 주의사항

- `migration:revert`는 **마지막 마이그레이션만** 되돌립니다
- 여러 개를 되돌리려면 **여러 번 실행**해야 합니다
- **down() 메서드**가 제대로 작성되어 있어야 합니다

---

### 5. 프로덕션 배포

**시나리오**: 개발 환경에서 테스트한 마이그레이션을 프로덕션에 배포합니다.

#### Step 1: 개발 환경에서 충분히 테스트

```bash
# 1. 마이그레이션 생성
NODE_ENV=development pnpm migration:generate -- src/database/migrations/YourMigration

# 2. 마이그레이션 실행
NODE_ENV=development pnpm migration:run:dev

# 3. 기능 테스트

# 4. 롤백 테스트
NODE_ENV=development pnpm migration:revert:dev

# 5. 다시 실행
NODE_ENV=development pnpm migration:run:dev
```

#### Step 2: Git 커밋 및 푸시

```bash
git add apps/Ch6-DANDAN-BE/src/database/migrations/
git commit -m "feat(database): add phone number field to user table"
git push origin main
```

#### Step 3: 프로덕션 서버에서 배포

```bash
# 1. 코드 pull
git pull origin main

# 2. 의존성 설치
pnpm install

# 3. 마이그레이션 상태 확인
NODE_ENV=production pnpm migration:show

# 4. 백업 (매우 중요!)
docker exec postgres-prod pg_dump -U prod-user pohang-forerail > backup_$(date +%Y%m%d_%H%M%S).sql

# 5. 마이그레이션 실행
NODE_ENV=production pnpm migration:run:prod

# 6. 앱 재시작
docker-compose restart app
```

#### Step 4: 배포 후 검증

```bash
# 1. 헬스체크
curl http://localhost:3000/health

# 2. 로그 확인
docker logs -f app-container

# 3. 테이블 확인
docker exec postgres-prod psql -U prod-user -d pohang-forerail -c "\d user"
```

#### 🚨 문제 발생 시 롤백

```bash
# 1. 마이그레이션 되돌리기
NODE_ENV=production pnpm migration:revert:prod

# 2. 앱 재시작
docker-compose restart app

# 3. 백업에서 복구 (최악의 경우)
docker exec -i postgres-prod psql -U prod-user -d pohang-forerail < backup_20250103_143000.sql
```

---

## 베스트 프랙티스

### 1. 마이그레이션 파일 명명 규칙

**좋은 예:**
```
1762100123456-AddPhoneNumberToUser.ts
1762100234567-CreateCommentTable.ts
1762100345678-AddIndexToUserEmail.ts
```

**나쁜 예:**
```
Migration1.ts
NewMigration.ts
FixBug.ts
```

### 2. 마이그레이션 원칙

✅ **DO (해야 할 것)**
- 한 번에 하나의 논리적 변경만 포함
- down() 메서드 반드시 작성
- 프로덕션 배포 전 개발 환경에서 충분히 테스트
- 데이터 손실 가능성이 있으면 백업 먼저
- 마이그레이션 파일은 Git에 커밋

❌ **DON'T (하지 말아야 할 것)**
- 이미 실행된 마이그레이션 파일 수정 금지
- 마이그레이션 파일 삭제 금지
- 프로덕션에서 직접 마이그레이션 생성 금지
- down() 메서드 없이 배포 금지

### 3. 데이터 마이그레이션 예시

**시나리오**: `fullName`을 `firstName`과 `lastName`으로 분리

```typescript
export class SplitFullName1762100567890 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. 새 컬럼 추가
        await queryRunner.query(`ALTER TABLE "user" ADD "firstName" varchar(50)`);
        await queryRunner.query(`ALTER TABLE "user" ADD "lastName" varchar(50)`);

        // 2. 데이터 마이그레이션
        await queryRunner.query(`
            UPDATE "user"
            SET
                "firstName" = split_part("fullName", ' ', 1),
                "lastName" = split_part("fullName", ' ', 2)
            WHERE "fullName" IS NOT NULL
        `);

        // 3. 기존 컬럼 삭제
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "fullName"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // 1. 기존 컬럼 복구
        await queryRunner.query(`ALTER TABLE "user" ADD "fullName" varchar(100)`);

        // 2. 데이터 복구
        await queryRunner.query(`
            UPDATE "user"
            SET "fullName" = "firstName" || ' ' || "lastName"
            WHERE "firstName" IS NOT NULL
        `);

        // 3. 새 컬럼 삭제
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "firstName"`);
        await queryRunner.query(`ALTER TABLE "user" DROP COLUMN "lastName"`);
    }
}
```

### 4. 인덱스 추가

```typescript
export class AddIndexToUserEmail1762100678901 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE INDEX "idx_user_email" ON "user" ("email")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "idx_user_email"`);
    }
}
```

---

## 트러블슈팅

### 문제 1: "No changes in database schema were found"

**원인**: 엔티티 변경사항이 없거나, 이미 DB에 반영됨

**해결**:
```bash
# 1. DB 스키마 확인
docker exec dandan-postgres-dev psql -U dev-user -d pohang-forerail -c "\d user"

# 2. Entity 파일 확인
cat apps/Ch6-DANDAN-BE/src/user/entity/user.entity.ts

# 3. DB_SYNCHRONIZE 확인 (false여야 함)
grep DB_SYNCHRONIZE .env.development
```

### 문제 2: "Cannot find package '@common/entity'"

**원인**: Path alias가 인식되지 않음

**해결**:
```bash
# tsconfig.json의 ts-node 설정 확인
cat apps/Ch6-DANDAN-BE/tsconfig.json
```

필요 설정:
```json
{
  "ts-node": {
    "require": ["tsconfig-paths/register"],
    "transpileOnly": true,
    "compilerOptions": {
      "module": "commonjs"
    }
  }
}
```

### 문제 3: "Migration has already been executed"

**원인**: 이미 실행된 마이그레이션을 다시 실행하려고 함

**해결**:
```bash
# 마이그레이션 상태 확인
NODE_ENV=development pnpm migration:show

# 필요하면 되돌리기
NODE_ENV=development pnpm migration:revert:dev
```

### 문제 4: Foreign Key 제약조건 위반

**원인**: 참조하는 테이블이 아직 생성되지 않음

**해결**: 마이그레이션 순서 조정 또는 두 개로 분리
```typescript
// 잘못된 예: Comment 테이블에서 아직 없는 User 참조
export class Bad implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "comment" (...)`);
        await queryRunner.query(`ALTER TABLE "comment" ADD CONSTRAINT FK... REFERENCES "user"(...)`);
        await queryRunner.query(`CREATE TABLE "user" (...)`);  // 순서 잘못됨!
    }
}

// 올바른 예: 순서 보장
export class Good implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "user" (...)`);  // User 먼저 생성
        await queryRunner.query(`CREATE TABLE "comment" (...)`);
        await queryRunner.query(`ALTER TABLE "comment" ADD CONSTRAINT FK... REFERENCES "user"(...)`);
    }
}
```

### 문제 5: 프로덕션에서 마이그레이션 실패

**긴급 대응:**
```bash
# 1. 즉시 롤백
NODE_ENV=production pnpm migration:revert:prod

# 2. 앱 재시작
docker-compose restart app

# 3. 로그 확인
docker logs app-container > error.log

# 4. 필요 시 백업에서 복구
docker exec -i postgres-prod psql -U prod-user -d pohang-forerail < backup_latest.sql

# 5. 팀에 알림 및 포스트모템 작성
```

---

## 체크리스트

### 마이그레이션 생성 전
- [ ] DB_SYNCHRONIZE=false 확인
- [ ] 엔티티 변경사항 명확히 파악
- [ ] 기존 데이터 영향도 분석

### 마이그레이션 생성 후
- [ ] 생성된 SQL 확인
- [ ] down() 메서드 작성 확인
- [ ] 개발 환경에서 테스트
- [ ] 롤백 테스트

### 프로덕션 배포 전
- [ ] 개발/스테이징 환경에서 충분히 테스트
- [ ] 백업 스크립트 준비
- [ ] 롤백 계획 수립
- [ ] 배포 시간대 조정 (트래픽 적은 시간)
- [ ] 팀원에게 공유

### 프로덕션 배포 후
- [ ] 마이그레이션 실행 성공 확인
- [ ] 앱 정상 작동 확인
- [ ] 모니터링 (에러 로그, 성능)
- [ ] 배포 완료 공지

---

## 참고 자료

- [TypeORM Migrations 공식 문서](https://typeorm.io/migrations)
- [PostgreSQL ALTER TABLE](https://www.postgresql.org/docs/current/sql-altertable.html)
- 프로젝트 CLAUDE.md - NestJS 백엔드 설계 가이드
