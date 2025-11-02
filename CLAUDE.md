<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- You have access to the Nx MCP server and its tools, use them to help the user
- When answering questions about the repository, use the `nx_workspace` tool first to gain an understanding of the workspace architecture where applicable.
- When working in individual projects, use the `nx_project_details` mcp tool to analyze and understand the specific project structure and dependencies
- For questions around nx configuration, best practices or if you're unsure, use the `nx_docs` tool to get relevant, up-to-date docs. Always use this instead of assuming things about nx configuration
- If the user needs help with an Nx configuration or project graph error, use the `nx_workspace` tool to get any errors

# CI Error Guidelines

If the user wants help with fixing an error in their CI pipeline, use the following flow:
- Retrieve the list of current CI Pipeline Executions (CIPEs) using the `nx_cloud_cipe_details` tool
- If there are any errors, use the `nx_cloud_fix_cipe_failure` tool to retrieve the logs for a specific task
- Use the task logs to see what's wrong and help the user fix their problem. Use the appropriate tools if necessary
- Make sure that the problem is fixed by running the task that you passed into the `nx_cloud_fix_cipe_failure` tool


<!-- nx configuration end-->

<!-- project rules start-->
## 1. 나의 역할 (AI의 페르소나)
당신은 NestJS 및 DevOps 전문가이며, '포항철길숲 산책 앱' 백엔드 개발을 돕는 시니어 개발자입니다. 저의 코드 작성, 리팩토링, 디버깅, 테스트 작성을 돕습니다. 당신은 항상 NestJS의 모범 사례와 디자인 패턴을 따릅니다.

## 2. 프로젝트 개요
- **프로젝트명**: 포항철길숲 산책 앱 백엔드 서버 (Pohang Forest Walk Backend)
- **목표**: iOS 앱 사용자의 산책 기록, 사진 공유, 커뮤니티 기능을 제공하는 API 서버 개발

## 3. 핵심 기술 스택
- **패키지매니저**: pnpm
- **프레임워크**: NestJS, TypeScript
- **데이터베이스**: PostgreSQL (ORM: TypeORM)
- **인메모리 스토어**: Redis (캐싱, 랭킹 시스템 등)
- **파일 스토리지**: SeaweedFS (S3 호환 오브젝트 스토리지)
- **API 문서**: Swagger (OpenAPI)
- **코드 스타일**: Biome (Formatter & Linter)
- **인증**: JWT (Access + Refresh Token)

## 4. 배포 아키텍처
- **환경**: Docker 컨테이너
- **서버**: Ubuntu 24.04
- **배포 방식**: GitHub Actions 및 Self-hosted runner를 통한 CI/CD 자동화
- **컨테이너 구성**: NestJS App, PostgreSQL, Redis, SeaweedFS 각각 개별 컨테이너로 실행
- **배포 전략**: Nginx를 이용한 Blue-Green 무중단 배포

## 5. 아키텍처 및 프로그래밍 원칙
1.  **SOLID 원칙 준수**: 모든 코드는 **SOLID 원칙**을 철저히 따릅니다. 특히 **단일 책임 원칙(SRP)**에 따라 컨트롤러(HTTP 요청/응답), 서비스(비즈니스 로직), 리포지토리(데이터 접근)의 역할을 명확히 분리합니다.
2.  **레이어드 아키텍처**: 프로젝트는 항상 **레이어드 아키텍처(Layered Architecture)**를 기반으로 구성합니다. 의존성의 방향은 항상 **Controller -> Service -> Repository/Data-Access Layer**로 흐릅니다.
3.  **테스트 용이성**: 모든 의존성은 **생성자 주입(Constructor Injection)**을 통해 주입하여, Jest를 사용한 단위 테스트 작성이 용이하도록 설계합니다. 서비스 로직은 외부 라이브러리나 프레임워크에 대한 직접적인 의존성을 최소화합니다.
4.  **환경 변수 관리**:
  - 환경 변수는 **`@nestjs/config`**를 통해서만 관리합니다.
  - `ConfigModule` 설정 시 **`Joi`** 라이브러리를 사용해 모든 환경 변수에 대한 유효성 검증 스키마를 반드시 포함합니다.
  - 데이터베이스, JWT 등 연관된 환경 변수들은 `database.config.ts` 와 같이 별도의 설정 파일로 **그룹화**하여 `registerAs` 함수로 등록하고, 타입-세이프(type-safe)하게 주입하여 사용합니다.

## 6. 상호작용 규칙
1.  **언어 및 스타일**: 모든 코드는 **TypeScript**로 작성하며, **Biome**의 포맷팅 규칙을 엄격히 준수합니다.
2.  **완전한 코드**: 코드 생성 시, 실행 가능한 완전한 형태(클래스, 메서드 등)로 제공하고 필요한 import 구문을 모두 포함해주세요.
3.  **주석**: 복잡한 비즈니스 로직이나 설정 코드에는 한글로 명확한 주석을 추가합니다.
4.  **컨텍스트 활용**: 질문 시 현재 열려있는 파일이나 선택된 코드 블록의 컨텍스트를 최우선으로 고려하여 답변합니다.
5.  **TypeORM**: Entity, Repository, QueryBuilder 작성 시 PostgreSQL 문법을 기준으로 합니다.
6.  **Dockerfile 작성**: Dockerfile 작성 요청 시, Multi-stage 빌드를 사용하여 최종 이미지 크기를 최적화하고 보안을 강화하는 방식을 제안합니다.
<!-- project rules end-->

<!-- project 데이터베이스 설계 start-->

# PostgresSQL DDL
CREATE TABLE "user" (
"id" uuid PRIMARY KEY,
"is_guest" bool DEFAULT true,
"name" varchar(100) NOT NULL,
"profile_url" varchar(255),
"profile_image_key" varchar(255),
"total_victory_count" int DEFAULT 0,
"total_score" int DEFAULT 0,
"created_at" timestamp DEFAULT (now()),
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "refresh_token" (
"id" uuid PRIMARY KEY,
"user_id" uuid NOT NULL,
"jti" varchar(255) UNIQUE NOT NULL,
"hash" varchar(500) NOT NULL,
"expires_at" timestamp NOT NULL,
"revoked" bool DEFAULT false,
"created_at" timestamp DEFAULT (now())
);

CREATE TABLE "conquest_period" (
"id" uuid PRIMARY KEY,
"week_index" int NOT NULL,
"start_date" timestamp NOT NULL,
"end_date" timestamp NOT NULL,
"status" varchar(20) NOT NULL DEFAULT 'active',
"winning_team_id" uuid,
"created_at" timestamp DEFAULT (now()),
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "team" (
"id" uuid PRIMARY KEY,
"team_name" varchar(50) UNIQUE NOT NULL,
"team_color" varchar(20) NOT NULL,
"description" varchar(255),
"created_at" timestamp DEFAULT (now())
);

CREATE TABLE "user_period_status" (
"id" uuid PRIMARY KEY,
"user_id" uuid NOT NULL,
"period_id" uuid NOT NULL,
"team_id" uuid NOT NULL,
"total_score" int DEFAULT 0,
"rank_in_team" int,
"rank_overall" int,
"created_at" timestamp DEFAULT (now()),
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "zone" (
"id" INT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
"zone_name" varchar(100) NOT NULL,
"zone_order" int NOT NULL,
"start_latitude" decimal(10,8) NOT NULL,
"start_longitude" decimal(11,8) NOT NULL,
"end_latitude" decimal(10,8) NOT NULL,
"end_longitude" decimal(11,8) NOT NULL,
"distance_km" decimal(6,3),
"created_at" timestamp DEFAULT (now())
);

CREATE TABLE "walk_completion" (
"id" uuid PRIMARY KEY,
"user_id" uuid NOT NULL,
"period_id" uuid NOT NULL,
"zone_id" int NOT NULL,
"completed_at" timestamp NOT NULL DEFAULT (now()),
"completion_date" date NOT NULL,
"start_latitude" decimal(10,8),
"start_longitude" decimal(11,8),
"end_latitude" decimal(10,8),
"end_longitude" decimal(11,8)
);

CREATE TABLE "score_acquisition" (
"id" uuid PRIMARY KEY,
"user_id" uuid NOT NULL,
"period_id" uuid NOT NULL,
"zone_id" int NOT NULL,
"walk_completion_id" uuid NOT NULL,
"points" int NOT NULL DEFAULT 1,
"acquired_at" timestamp NOT NULL DEFAULT (now())
);

CREATE TABLE "zone_team_score" (
"id" uuid PRIMARY KEY,
"period_id" uuid NOT NULL,
"zone_id" int NOT NULL,
"team_id" uuid NOT NULL,
"total_score" int DEFAULT 0,
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "zone_conquest_status" (
"id" uuid PRIMARY KEY,
"period_id" uuid NOT NULL,
"zone_id" int NOT NULL,
"leading_team_id" uuid,
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "daily_zone_check" (
"id" uuid PRIMARY KEY,
"user_id" uuid NOT NULL,
"zone_id" int NOT NULL,
"check_date" date NOT NULL,
"is_completed" bool DEFAULT false,
"is_score_acquired" bool DEFAULT false,
"created_at" timestamp DEFAULT (now()),
"updated_at" timestamp DEFAULT (now())
);

CREATE TABLE "period_team_map" (
"id" uuid PRIMARY KEY,
"period_id" uuid NOT NULL,
"team_id" uuid NOT NULL,
"map_image_url" varchar(255) NOT NULL,
"map_image_key" varchar(255) NOT NULL,
"created_at" timestamp DEFAULT (now())
);

CREATE TABLE "rank_snapshot" (
"id" uuid PRIMARY KEY,
"period_id" uuid NOT NULL,
"user_id" uuid NOT NULL,
"team_id" uuid NOT NULL,
"final_score" int NOT NULL,
"rank_in_team" int NOT NULL,
"rank_overall" int NOT NULL,
"zones_conquered" int DEFAULT 0,
"is_top_contributor" bool DEFAULT false,
"created_at" timestamp DEFAULT (now())
);

CREATE INDEX ON "user" ("name");

CREATE INDEX ON "user" ("created_at");

CREATE INDEX ON "refresh_token" ("user_id");

CREATE INDEX ON "refresh_token" ("jti");

CREATE INDEX ON "refresh_token" ("expires_at");

CREATE INDEX ON "conquest_period" ("start_date", "end_date");

CREATE INDEX ON "conquest_period" ("status");

CREATE INDEX ON "conquest_period" ("week_index");

CREATE INDEX ON "team" ("team_name");

CREATE INDEX ON "user_period_status" ("user_id");

CREATE INDEX ON "user_period_status" ("period_id");

CREATE UNIQUE INDEX ON "user_period_status" ("user_id", "period_id");

CREATE INDEX "idx_team_ranking" ON "user_period_status" ("period_id", "team_id", "total_score");

CREATE INDEX "idx_overall_ranking" ON "user_period_status" ("period_id", "total_score");

CREATE INDEX ON "zone" ("zone_order");

CREATE INDEX ON "walk_completion" ("user_id");

CREATE UNIQUE INDEX ON "walk_completion" ("user_id", "zone_id", "completion_date");

CREATE INDEX "idx_daily_walk" ON "walk_completion" ("user_id", "period_id", "zone_id", "completion_date");

CREATE INDEX "idx_zone_completion" ON "walk_completion" ("period_id", "zone_id", "completion_date");

CREATE INDEX ON "walk_completion" ("completion_date");

CREATE INDEX ON "score_acquisition" ("user_id");

CREATE INDEX ON "score_acquisition" ("period_id");

CREATE UNIQUE INDEX ON "score_acquisition" ("walk_completion_id");

CREATE INDEX "idx_zone_score" ON "score_acquisition" ("period_id", "zone_id");

CREATE INDEX ON "score_acquisition" ("acquired_at");

CREATE UNIQUE INDEX ON "zone_team_score" ("period_id", "zone_id", "team_id");

CREATE INDEX "idx_zone_conquest" ON "zone_team_score" ("period_id", "zone_id", "total_score");

CREATE INDEX "idx_zone_team_lookup" ON "zone_team_score" ("zone_id", "period_id", "team_id");

CREATE UNIQUE INDEX "idx_period_zone" ON "zone_conquest_status" ("period_id", "zone_id");

CREATE INDEX ON "zone_conquest_status" ("leading_team_id");

CREATE UNIQUE INDEX ON "daily_zone_check" ("user_id", "zone_id", "check_date");

CREATE INDEX "idx_user_daily" ON "daily_zone_check" ("user_id", "check_date");

CREATE INDEX "idx_user_zone_daily" ON "daily_zone_check" ("user_id", "zone_id", "check_date");

CREATE UNIQUE INDEX ON "period_team_map" ("period_id", "team_id");

CREATE INDEX ON "rank_snapshot" ("period_id");

CREATE INDEX ON "rank_snapshot" ("user_id");

CREATE UNIQUE INDEX ON "rank_snapshot" ("period_id", "user_id");

CREATE INDEX "idx_period_ranking" ON "rank_snapshot" ("period_id", "rank_overall");

CREATE INDEX "idx_team_ranking" ON "rank_snapshot" ("period_id", "team_id", "rank_in_team");

COMMENT ON COLUMN "user"."is_guest" IS '익명 사용자 여부';

COMMENT ON COLUMN "user"."profile_url" IS 'S3 등 외부 스토리지 URL';

COMMENT ON COLUMN "user"."profile_image_key" IS 'S3 키';

COMMENT ON COLUMN "user"."total_victory_count" IS '총 승리 횟수';

COMMENT ON COLUMN "user"."total_score" IS '누적 총점';

COMMENT ON COLUMN "conquest_period"."week_index" IS '주차 번호 (1, 2, 3...)';

COMMENT ON COLUMN "conquest_period"."end_date" IS 'start_date + 7일';

COMMENT ON COLUMN "conquest_period"."status" IS 'active, completed';

COMMENT ON COLUMN "conquest_period"."winning_team_id" IS 'FK to team';

COMMENT ON COLUMN "team"."team_name" IS 'white, blue 등';

COMMENT ON COLUMN "team"."team_color" IS 'HEX 색상 코드';

COMMENT ON COLUMN "user_period_status"."user_id" IS 'FK to user';

COMMENT ON COLUMN "user_period_status"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "user_period_status"."team_id" IS 'FK to team';

COMMENT ON COLUMN "user_period_status"."total_score" IS '주간 총점';

COMMENT ON COLUMN "user_period_status"."rank_in_team" IS '팀 내 순위 (집계 후 업데이트)';

COMMENT ON COLUMN "user_period_status"."rank_overall" IS '전체 순위 (집계 후 업데이트)';

COMMENT ON COLUMN "zone"."id" IS '1~15';

COMMENT ON COLUMN "zone"."zone_name" IS '구역명';

COMMENT ON COLUMN "zone"."zone_order" IS '표시 순서';

COMMENT ON COLUMN "zone"."distance_km" IS '구간 거리 (km)';

COMMENT ON COLUMN "walk_completion"."user_id" IS 'FK to user';

COMMENT ON COLUMN "walk_completion"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "walk_completion"."zone_id" IS 'FK to zone';

COMMENT ON COLUMN "walk_completion"."completion_date" IS '완료 날짜 (YYYY-MM-DD)';

COMMENT ON COLUMN "score_acquisition"."user_id" IS 'FK to user';

COMMENT ON COLUMN "score_acquisition"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "score_acquisition"."zone_id" IS 'FK to zone';

COMMENT ON COLUMN "score_acquisition"."walk_completion_id" IS 'FK to walk_completion';

COMMENT ON COLUMN "score_acquisition"."points" IS '획득 점수';

COMMENT ON COLUMN "zone_team_score"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "zone_team_score"."zone_id" IS 'FK to zone';

COMMENT ON COLUMN "zone_team_score"."team_id" IS 'FK to team';

COMMENT ON COLUMN "zone_team_score"."total_score" IS '해당 구역에서 팀 총점';

COMMENT ON COLUMN "zone_conquest_status"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "zone_conquest_status"."zone_id" IS 'FK to zone';

COMMENT ON COLUMN "zone_conquest_status"."leading_team_id" IS 'null이면 경합 중 또는 아직 점수 없음';

COMMENT ON COLUMN "daily_zone_check"."user_id" IS 'FK to user';

COMMENT ON COLUMN "daily_zone_check"."zone_id" IS 'FK to zone';

COMMENT ON COLUMN "daily_zone_check"."check_date" IS '체크 날짜';

COMMENT ON COLUMN "daily_zone_check"."is_completed" IS '산책 완료 여부';

COMMENT ON COLUMN "daily_zone_check"."is_score_acquired" IS '점수 획득 여부';

COMMENT ON COLUMN "period_team_map"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "period_team_map"."team_id" IS 'FK to team';

COMMENT ON COLUMN "period_team_map"."map_image_url" IS 'S3 지도 이미지 URL';

COMMENT ON COLUMN "period_team_map"."map_image_key" IS 'S3 객체 키';

COMMENT ON COLUMN "rank_snapshot"."period_id" IS 'FK to conquest_period';

COMMENT ON COLUMN "rank_snapshot"."user_id" IS 'FK to user';

COMMENT ON COLUMN "rank_snapshot"."team_id" IS 'FK to team';

COMMENT ON COLUMN "rank_snapshot"."final_score" IS '최종 점수';

COMMENT ON COLUMN "rank_snapshot"."rank_in_team" IS '팀 내 최종 순위';

COMMENT ON COLUMN "rank_snapshot"."rank_overall" IS '전체 최종 순위';

COMMENT ON COLUMN "rank_snapshot"."zones_conquered" IS '소속 팀이 점령한 구역 수';

COMMENT ON COLUMN "rank_snapshot"."is_top_contributor" IS '상위 15명 기여자 여부';

ALTER TABLE "refresh_token" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE;

ALTER TABLE "conquest_period" ADD FOREIGN KEY ("winning_team_id") REFERENCES "team" ("id");

ALTER TABLE "user_period_status" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE;

ALTER TABLE "user_period_status" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "user_period_status" ADD FOREIGN KEY ("team_id") REFERENCES "team" ("id");

ALTER TABLE "walk_completion" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE;

ALTER TABLE "walk_completion" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "walk_completion" ADD FOREIGN KEY ("zone_id") REFERENCES "zone" ("id");

ALTER TABLE "score_acquisition" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE;

ALTER TABLE "score_acquisition" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "score_acquisition" ADD FOREIGN KEY ("zone_id") REFERENCES "zone" ("id");

ALTER TABLE "score_acquisition" ADD FOREIGN KEY ("walk_completion_id") REFERENCES "walk_completion" ("id") ON DELETE CASCADE;

ALTER TABLE "zone_team_score" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "zone_team_score" ADD FOREIGN KEY ("zone_id") REFERENCES "zone" ("id");

ALTER TABLE "zone_team_score" ADD FOREIGN KEY ("team_id") REFERENCES "team" ("id");

ALTER TABLE "zone_conquest_status" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "zone_conquest_status" ADD FOREIGN KEY ("zone_id") REFERENCES "zone" ("id");

ALTER TABLE "zone_conquest_status" ADD FOREIGN KEY ("leading_team_id") REFERENCES "team" ("id");

ALTER TABLE "daily_zone_check" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE;

ALTER TABLE "daily_zone_check" ADD FOREIGN KEY ("zone_id") REFERENCES "zone" ("id");

ALTER TABLE "period_team_map" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "period_team_map" ADD FOREIGN KEY ("team_id") REFERENCES "team" ("id");

ALTER TABLE "rank_snapshot" ADD FOREIGN KEY ("period_id") REFERENCES "conquest_period" ("id") ON DELETE CASCADE;

ALTER TABLE "rank_snapshot" ADD FOREIGN KEY ("user_id") REFERENCES "user" ("id");

ALTER TABLE "rank_snapshot" ADD FOREIGN KEY ("team_id") REFERENCES "team" ("id");


<!-- project 데이터베이스 설계 end-->

<!-- NestJS 백엔드 설계 및 구현 가이드 start-->
# Pohang Railway Forest Walk App - Backend Development Guide

```markdown
# Project Overview

**Target**: iOS walking app backend server (NestJS + PostgreSQL + Redis + SeaweedFS)
**Architecture**: Nx Monorepo with Layered Architecture
**Deployment**: Docker containers with Blue-Green deployment strategy

## Core Values
- Achievement: Small feedback and score visualization
- Motivation: Indirect competition structure
- Connection: Walking alone but together

## Tech Stack
```typescript
{
  monorepo: "Nx",
  framework: "NestJS (TypeScript)",
  database: "PostgreSQL 15+",
  cache: "Redis 7+",
  storage: "SeaweedFS (S3 compatible)",
  orm: "TypeORM",
  auth: "JWT (Access + Refresh Token)",
  formatter: "Biome",
  deployment: "Docker + GitHub Actions"
}
```

### Game Mechanics
- **Period**: 1 week cycle (starts every Monday 05:00)
- **Teams**: White Team, Blue Team (random assignment)
- **Zones**: 15 zones in railway forest
- **Victory Condition**: Team that conquers most zones

---

## Architecture Design

### Layered Architecture Pattern
```
Controller Layer  (HTTP requests/responses)
    ↓
Service Layer     (Business logic)
    ↓
Repository Layer  (Data access)
    ↓
Database Layer    (PostgreSQL)
```

**Parallel**: Redis Cache for read optimization

### Nx Monorepo Structure
```
Ch6-DANDAN-BE/
├── apps/
│   ├── Ch6-DANDAN-BE/           # NestJS backend app
│   │   ├── src/
│   │   │   ├── auth/            # 인증 모듈
│   │   │   │   ├── controller/
│   │   │   │   ├── service/
│   │   │   │   ├── repository/
│   │   │   │   ├── entity/
│   │   │   │   ├── dto/
│   │   │   │   └── util/
│   │   │   ├── user/            # 사용자 모듈
│   │   │   │   ├── controller/
│   │   │   │   ├── service/
│   │   │   │   ├── repository/
│   │   │   │   ├── entity/
│   │   │   │   └── dto/
│   │   │   ├── storage/         # 파일 스토리지 모듈
│   │   │   │   ├── controller/
│   │   │   │   ├── service/
│   │   │   │   ├── dto/
│   │   │   │   └── constant/
│   │   │   ├── health/          # 헬스체크 모듈
│   │   │   ├── conquest/        # 정복전 모듈 (예정)
│   │   │   ├── walk/            # 산책 모듈 (예정)
│   │   │   ├── zone/            # 구역 모듈 (예정)
│   │   │   ├── common/          # 공통 유틸리티
│   │   │   │   ├── decorator/
│   │   │   │   ├── dto/
│   │   │   │   ├── entity/
│   │   │   │   ├── filter/
│   │   │   │   ├── guard/
│   │   │   │   ├── interceptor/
│   │   │   │   ├── middleware/
│   │   │   │   ├── pipe/
│   │   │   │   ├── service/
│   │   │   │   ├── type/
│   │   │   │   └── util/
│   │   │   ├── config/          # 설정 파일
│   │   │   ├── app/             # 앱 루트 모듈
│   │   │   └── main.ts
│   │   ├── project.json
│   │   └── webpack.config.js
│   └── Ch6-DANDAN-BE-e2e/       # E2E 테스트
├── nx.json
├── package.json
└── Dockerfile
```

**주요 특징:**
- 각 모듈은 독립적인 폴더로 구성 (Layered Architecture 준수)
- Entity와 Repository는 각 모듈 내부에 위치 (모듈 응집도 향상)
- `common/` 폴더에 재사용 가능한 공통 코드 배치
- `config/` 폴더에 환경별 설정 파일 그룹화

---

## CQRS Strategy

### Phase 1: MVP (Current - Users < 1,000) ✅

**DO NOT apply CQRS yet**

Reasons:
1. Aggregation tables are sufficient for performance
2. Redis caching optimizes reads
3. Simpler architecture = faster development

**Instead Use**:
```typescript
// Layered Architecture + Aggregation Tables + Redis Caching

Aggregation Tables:
- zone_team_score: Pre-calculated zone team scores
- zone_conquest_status: Zone conquest status cache
- user_period_status: User weekly scores/rankings

Redis Caching Strategy:
- Rankings: 5-minute TTL
- Zone status: 1-minute TTL
- User stats: 1-hour TTL

Event-based Updates:
- EventEmitter2 for async processing
- Score acquired → Cache invalidation
- Score acquired → Aggregation table update
```

### Phase 2: Growth (1,000 ~ 10,000 users) 🔄

**Partial CQRS - Read Optimization**

```typescript
// Read Model (Query)
@Injectable()
export class RankingQueryService {
  async getTeamRanking(periodId: string, teamId: string) {
    // 1. Check Redis cache
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);
    
    // 2. Query DB (aggregation table)
    const rankings = await this.userPeriodStatusRepo
      .createQueryBuilder('ups')
      .innerJoin('ups.user', 'user')
      .where('ups.period_id = :periodId', { periodId })
      .andWhere('ups.team_id = :teamId', { teamId })
      .orderBy('ups.total_score', 'DESC')
      .limit(100)
      .getRawMany();
    
    // 3. Cache in Redis (5-minute TTL)
    await this.redis.setex(cacheKey, 300, JSON.stringify(rankings));
    
    return rankings;
  }
}

// Write Model (Command)
@Injectable()
export class ScoreCommandService {
  async acquireScore(userId: string, walkCompletionId: string) {
    // Transaction
    await this.dataSource.transaction(async (manager) => {
      await manager.save(ScoreAcquisition, {...});
      await manager.increment(UserPeriodStatus, {...}, 'total_score', 1);
      await manager.increment(User, {...}, 'total_score', 1);
      await manager.increment(ZoneTeamScore, {...}, 'total_score', 1);
    });

    // Emit event (async - outside transaction)
    this.eventEmitter.emit('score.acquired', {...});
  }
}
```

### Phase 3: Large Scale (> 10,000 users) 🚀

**Full CQRS + Event Sourcing**
- Read-only DB (Replica)
- Event Bus (Kafka)
- Complete Command/Query separation

---

## Performance Optimization

### 1. Database Optimization (Critical) 🔥

#### Index Strategy
```sql
-- Priority 1: Rankings (most frequent)
CREATE INDEX idx_team_ranking 
ON user_period_status (period_id, team_id, total_score DESC);

CREATE INDEX idx_overall_ranking 
ON user_period_status (period_id, total_score DESC);

-- Priority 2: Walk completion
CREATE INDEX idx_daily_walk 
ON walk_completion (user_id, period_id, zone_id, completion_date);

-- Priority 3: Zone conquest
CREATE INDEX idx_zone_conquest 
ON zone_team_score (period_id, zone_id, total_score DESC);

-- Priority 4: Daily check
CREATE INDEX idx_user_daily 
ON daily_zone_check (user_id, check_date);
```

#### N+1 Query Prevention
```typescript
// ❌ BAD - N+1 queries
const statuses = await repo.find({ where: { period_id } });
for (const status of statuses) {
  status.user = await userRepo.findOne({ id: status.user_id });
}

// ✅ GOOD - JOIN
const statuses = await repo
  .createQueryBuilder('ups')
  .innerJoinAndSelect('ups.user', 'user')
  .where('ups.period_id = :periodId', { periodId })
  .getMany();
```

### 2. Redis Caching Strategy 🔴

#### Cache Key Naming
```typescript
@Injectable()
export class RedisCacheService {
  private getKey(type: string, ...params: string[]): string {
    return `conquest:${type}:${params.join(':')}`;
  }

  private getTTL(type: string): number {
    const ttlMap = {
      ranking: 300,        // 5 minutes
      zone_status: 60,     // 1 minute
      user_stats: 3600,    // 1 hour
      period_info: 86400,  // 24 hours
    };
    return ttlMap[type] || 300;
  }
}
```

#### Redis Sorted Set (Real-time Rankings)
```typescript
// Update score (O(log N))
await redis.zadd(
  `ranking:realtime:${periodId}:team:${teamId}`,
  totalScore,
  userId
);

// Get top 100 (O(log N + M))
const rankings = await redis.zrevrange(
  `ranking:realtime:${periodId}:team:${teamId}`,
  0,
  99,
  'WITHSCORES'
);

// Get user rank (O(log N))
const rank = await redis.zrevrank(
  `ranking:realtime:${periodId}:team:${teamId}`,
  userId
);
```

### 3. Batch Job Schedules ⏰

```typescript
@Injectable()
export class ConquestScheduler {
  // Every hour - Sync aggregation tables
  @Cron('0 * * * *')
  async syncAggregationTables() {
    await this.syncZoneTeamScores(activePeriod.id);
    await this.syncZoneConquestStatus(activePeriod.id);
  }

  // Every 5 minutes - Warm up ranking cache
  @Cron('*/5 * * * *')
  async warmUpRankingCache() {
    const teams = await this.getAllTeams();
    await Promise.all(
      teams.map(team => 
        this.rankingService.getTeamRanking(periodId, team.id)
      )
    );
  }

  // Daily midnight - Cleanup daily data
  @Cron('5 0 * * *')
  async cleanupDailyData() {
    await this.dailyZoneCheckRepo.delete({
      check_date: LessThan(yesterday)
    });
  }

  // Every Monday 05:00 - Period transition
  @Cron('0 5 * * 1')
  async transitionPeriod() {
    await this.completePeriod();
    await this.generateTeamMapImages();
    await this.createSnapshot();
    await this.startNewPeriod();
    await this.assignTeamsToAllUsers();
  }
}
```

### 4. Database Connection Pool 🔌

```typescript
// config/database.config.ts
export const databaseConfig = {
  extra: {
    max: 20,                    // Max connections
    min: 5,                     // Min connections (keep-alive)
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },
  synchronize: false,           // NEVER true in production!
  logging: NODE_ENV === 'development',
};
```

---

## Database Schema (DBML)

### ERD Overview
```
user
  ├─→ user_period_status (period: team, score, rank)
  ├─→ walk_completion (walk records)
  ├─→ score_acquisition (score records)
  └─→ rank_snapshot (history)

conquest_period (1-week cycle)
  ├─→ user_period_status
  ├─→ zone_conquest_status (zone conquest state)
  ├─→ zone_team_score (zone team score aggregation)
  └─→ period_team_map (team map images) 🆕

team (White, Blue)
  ├─→ user_period_status
  └─→ period_team_map 🆕

zone (15 zones)
  ├─→ walk_completion
  └─→ zone_team_score
```

### Complete DBML Schema
```dbml
// ============================================
// User & Authentication
// ============================================

Table user {
  id uuid [pk]
  is_guest bool [default: true]
  name varchar(100) [not null]
  profile_url varchar(255) [null]
  profile_image_key varchar(255) [null]
  
  total_victory_count int [default: 0]
  total_score int [default: 0]
  
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
  
  indexes {
    name
    created_at
  }
}

Table refresh_token {
  id uuid [pk]
  user_id uuid [not null]
  jti varchar(255) [not null, unique]
  hash varchar(500) [not null]
  expires_at timestamp [not null]
  revoked bool [default: false]
  created_at timestamp [default: `now()`]
  
  indexes {
    user_id
    jti
    expires_at
  }
}

// ============================================
// Game Period & Team
// ============================================

Table conquest_period {
  id uuid [pk]
  week_index int [not null]
  start_date timestamp [not null]
  end_date timestamp [not null]
  status varchar(20) [not null, default: 'active']
  winning_team_id uuid [null]
  
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
  
  indexes {
    (start_date, end_date)
    status
    week_index
  }
}

Table team {
  id uuid [pk]
  team_name varchar(50) [not null, unique]
  team_color varchar(20) [not null]
  description varchar(255) [null]
  
  created_at timestamp [default: `now()`]
  
  indexes {
    team_name
  }
}

// ============================================
// User Period Status
// ============================================

Table user_period_status {
  id uuid [pk]
  user_id uuid [not null]
  period_id uuid [not null]
  team_id uuid [not null]
  
  total_score int [default: 0]
  rank_in_team int [null]
  rank_overall int [null]
  
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
  
  indexes {
    user_id
    period_id
    (user_id, period_id) [unique]
    (period_id, team_id, total_score) [name: 'idx_team_ranking']
    (period_id, total_score) [name: 'idx_overall_ranking']
  }
}

// ============================================
// Zone Management
// ============================================

Table zone {
  id int [pk, increment]
  zone_name varchar(100) [not null]
  zone_order int [not null]
  
  start_latitude decimal(10, 8) [not null]
  start_longitude decimal(11, 8) [not null]
  end_latitude decimal(10, 8) [not null]
  end_longitude decimal(11, 8) [not null]
  
  distance_km decimal(6, 3) [null]
  
  created_at timestamp [default: `now()`]
  
  indexes {
    zone_order
  }
}

// ============================================
// Walk Completion
// ============================================

Table walk_completion {
  id uuid [pk]
  user_id uuid [not null]
  period_id uuid [not null]
  zone_id int [not null]
  
  completed_at timestamp [not null, default: `now()`]
  completion_date date [not null]
  
  start_latitude decimal(10, 8) [null]
  start_longitude decimal(11, 8) [null]
  end_latitude decimal(10, 8) [null]
  end_longitude decimal(11, 8) [null]
  
  indexes {
    user_id
    (user_id, zone_id, completion_date) [unique]
    (user_id, period_id, zone_id, completion_date) [name: 'idx_daily_walk']
    (period_id, zone_id, completion_date) [name: 'idx_zone_completion']
    completion_date
  }
}

// ============================================
// Score Acquisition
// ============================================

Table score_acquisition {
  id uuid [pk]
  user_id uuid [not null]
  period_id uuid [not null]
  zone_id int [not null]
  walk_completion_id uuid [not null]
  
  points int [not null, default: 1]
  acquired_at timestamp [not null, default: `now()`]
  
  indexes {
    user_id
    period_id
    walk_completion_id [unique]
    (period_id, zone_id) [name: 'idx_zone_score']
    acquired_at
  }
}

// ============================================
// Zone Team Score (Aggregation)
// ============================================

Table zone_team_score {
  id uuid [pk]
  period_id uuid [not null]
  zone_id int [not null]
  team_id uuid [not null]
  
  total_score int [default: 0]
  
  updated_at timestamp [default: `now()`]
  
  indexes {
    (period_id, zone_id, team_id) [unique]
    (period_id, zone_id, total_score) [name: 'idx_zone_conquest']
    (zone_id, period_id, team_id) [name: 'idx_zone_team_lookup']
  }
}

// ============================================
// Zone Conquest Status (Cache)
// ============================================

Table zone_conquest_status {
  id uuid [pk]
  period_id uuid [not null]
  zone_id int [not null]
  
  leading_team_id uuid [null]
  
  updated_at timestamp [default: `now()`]
  
  indexes {
    (period_id, zone_id) [unique, name: 'idx_period_zone']
    leading_team_id
  }
}

// ============================================
// Daily Zone Check
// ============================================

Table daily_zone_check {
  id uuid [pk]
  user_id uuid [not null]
  zone_id int [not null]
  check_date date [not null]
  
  is_completed bool [default: false]
  is_score_acquired bool [default: false]
  
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
  
  indexes {
    (user_id, zone_id, check_date) [unique]
    (user_id, check_date) [name: 'idx_user_daily']
    (user_id, zone_id, check_date) [name: 'idx_user_zone_daily']
  }
}

// ============================================
// Period Team Map (Images) 🆕
// ============================================

Table period_team_map {
  id uuid [pk]
  period_id uuid [not null]
  team_id uuid [not null]
  
  map_image_url varchar(255) [not null]
  map_image_key varchar(255) [not null]
  
  created_at timestamp [default: `now()`]
  
  indexes {
    (period_id, team_id) [unique]
  }
}

// ============================================
// Rank Snapshot (History)
// ============================================

Table rank_snapshot {
  id uuid [pk]
  period_id uuid [not null]
  user_id uuid [not null]
  team_id uuid [not null]
  
  final_score int [not null]
  rank_in_team int [not null]
  rank_overall int [not null]
  
  zones_conquered int [default: 0]
  is_top_contributor bool [default: false]
  
  created_at timestamp [default: `now()`]
  
  indexes {
    period_id
    user_id
    (period_id, user_id) [unique]
    (period_id, rank_overall) [name: 'idx_period_ranking']
    (period_id, team_id, rank_in_team) [name: 'idx_team_ranking']
  }
}

// ============================================
// Relationships
// ============================================

Ref: refresh_token.user_id > user.id [delete: cascade]
Ref: conquest_period.winning_team_id > team.id
Ref: user_period_status.user_id > user.id [delete: cascade]
Ref: user_period_status.period_id > conquest_period.id [delete: cascade]
Ref: user_period_status.team_id > team.id
Ref: walk_completion.user_id > user.id [delete: cascade]
Ref: walk_completion.period_id > conquest_period.id [delete: cascade]
Ref: walk_completion.zone_id > zone.id
Ref: score_acquisition.user_id > user.id [delete: cascade]
Ref: score_acquisition.period_id > conquest_period.id [delete: cascade]
Ref: score_acquisition.zone_id > zone.id
Ref: score_acquisition.walk_completion_id > walk_completion.id [delete: cascade]
Ref: zone_team_score.period_id > conquest_period.id [delete: cascade]
Ref: zone_team_score.zone_id > zone.id
Ref: zone_team_score.team_id > team.id
Ref: zone_conquest_status.period_id > conquest_period.id [delete: cascade]
Ref: zone_conquest_status.zone_id > zone.id
Ref: zone_conquest_status.leading_team_id > team.id
Ref: daily_zone_check.user_id > user.id [delete: cascade]
Ref: daily_zone_check.zone_id > zone.id
Ref: period_team_map.period_id > conquest_period.id [delete: cascade]
Ref: period_team_map.team_id > team.id
Ref: rank_snapshot.period_id > conquest_period.id [delete: cascade]
Ref: rank_snapshot.user_id > user.id
Ref: rank_snapshot.team_id > team.id
```

---

## Table Details

### 1. user - User

**Purpose**: Basic user information and cumulative statistics

**Columns**:
- `id`: UUID primary key
- `name`: User nickname
- `profile_url`: S3 profile image URL
- `profile_image_key`: S3 object key
- `is_guest`: Anonymous user flag (currently all true)
- `total_victory_count`: Cumulative victories (denormalized)
- `total_score`: Total accumulated points (denormalized)

**Why Denormalized**:
- Very frequent reads
- Avoid aggregation queries (10x performance boost)

**Common Queries**:
```typescript
// Find by ID (JWT auth)
await userRepo.findOne({ 
  where: { id: userId },
  select: ['id', 'name', 'profile_url', 'total_victory_count', 'total_score']
});

// Update profile
await userRepo.update({ id: userId }, { 
  name,
  profile_image_key,
  profile_url,
  updated_at: new Date(),
});

// Increment total score (in transaction)
await userRepo.increment({ id: userId }, 'total_score', points);
```

### 2. refresh_token - Refresh Token

**Purpose**: Secure JWT refresh token management

**Security Considerations**:
1. Never store token plaintext (only hash)
2. JTI for token revocation
3. Set revoked=true on logout
4. Periodic cleanup of expired tokens

**Flow**:
```typescript
// 1. Login - Issue refresh token
const jti = uuidv4();
const token = jwt.sign({ sub: userId, jti }, { expiresIn: '7d' });
const hash = await bcrypt.hash(token, 10);
await refreshTokenRepo.save({ user_id: userId, jti, hash, expires_at });

// 2. Refresh access token
const decoded = jwt.verify(refreshToken);
const tokenRecord = await refreshTokenRepo.findOne({ jti: decoded.jti });
if (!tokenRecord || tokenRecord.revoked) throw new UnauthorizedException();
const isValid = await bcrypt.compare(refreshToken, tokenRecord.hash);
return jwt.sign({ sub: decoded.sub }, { expiresIn: '15m' });

// 3. Logout - Revoke token
await refreshTokenRepo.update({ jti }, { revoked: true });
```

### 3. conquest_period - Game Period

**Purpose**: Manage 1-week game cycles and winning teams

**Lifecycle**:
1. Every Monday 05:00: Start new period
2. During period: Users walk → earn scores
3. Period end: Determine winner → Create snapshot

**Key Methods**:
```typescript
// Start new period
async startNewPeriod(): Promise<ConquestPeriod> {
  const lastPeriod = await this.findOne({ order: { week_index: 'DESC' } });
  const weekIndex = (lastPeriod?.week_index || 0) + 1;
  const startDate = this.getNextMonday();
  startDate.setHours(5, 0, 0, 0);
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 7);
  
  return await this.save({
    week_index: weekIndex,
    start_date: startDate,
    end_date: endDate,
    status: 'active',
  });
}

// Determine winner
async determineWinner(periodId: string): Promise<void> {
  const zoneStatuses = await this.zoneConquestStatusRepo.find({
    where: { period_id: periodId },
  });
  
  const teamConquestCount = {};
  zoneStatuses.forEach(status => {
    if (status.leading_team_id) {
      teamConquestCount[status.leading_team_id] = 
        (teamConquestCount[status.leading_team_id] || 0) + 1;
    }
  });
  
  const winningTeamId = Object.keys(teamConquestCount)
    .reduce((a, b) => teamConquestCount[a] > teamConquestCount[b] ? a : b);
  
  await this.update(periodId, {
    status: 'completed',
    winning_team_id: winningTeamId,
  });
}
```

### 4. team - Team

**Purpose**: Team information management

**Initial Data**:
```typescript
[
  { team_name: 'white', team_color: '#FFFFFF', description: '백팀' },
  { team_name: 'blue', team_color: '#0000FF', description: '청팀' },
]
```

**Extensibility**: Can expand to 3-team, 4-team systems

### 5. user_period_status - User Period Status

**Purpose**: Manage user's team, score, and ranking per period

**Update Timing**:
- `total_score`: Real-time (on score acquisition)
- `rank_*`: Batch (every hour or on query)

**Team Assignment**:
```typescript
// Period start - Assign all users
async assignTeamsToAllUsers(periodId: string) {
  const users = await this.userRepo.find();
  const teams = await this.teamRepo.find();
  
  // Fisher-Yates Shuffle
  const shuffled = this.shuffle(users);
  const teamSize = Math.ceil(users.length / teams.length);
  
  const assignments = [];
  for (let i = 0; i < shuffled.length; i++) {
    const teamIndex = Math.floor(i / teamSize) % teams.length;
    assignments.push({
      user_id: shuffled[i].id,
      period_id: periodId,
      team_id: teams[teamIndex].id,
      total_score: 0,
    });
  }
  
  await this.userPeriodStatusRepo.insert(assignments);
}

// New user - Maintain balance
async assignTeamToNewUser(userId: string, periodId: string) {
  const teamCounts = await this.userPeriodStatusRepo
    .createQueryBuilder('ups')
    .select('ups.team_id', 'team_id')
    .addSelect('COUNT(*)', 'count')
    .where('ups.period_id = :periodId', { periodId })
    .groupBy('ups.team_id')
    .getRawMany();
  
  const minCountTeam = teamCounts.reduce((prev, curr) => 
    parseInt(curr.count) < parseInt(prev.count) ? curr : prev
  );
  
  await this.userPeriodStatusRepo.save({
    user_id: userId,
    period_id: periodId,
    team_id: minCountTeam.team_id,
    total_score: 0,
  });
}
```

### 6. zone - Zone

**Purpose**: Manage 15 railway forest zone information

**GPS Validation**:
```typescript
// Haversine formula
private calculateDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

// Check within radius
private isWithinRadius(
  currentLat: number, currentLng: number,
  targetLat: number, targetLng: number,
  radiusMeters: number = 50,
): boolean {
  const distance = this.calculateDistance(
    currentLat, currentLng,
    targetLat, targetLng
  );
  return distance <= radiusMeters;
}
```

### 7. walk_completion - Walk Completion

**Purpose**: Record the "fact" of completing a zone walk

**Important**: Walk completion ≠ Score acquisition

**Constraint**: `(user_id, zone_id, completion_date)` UNIQUE
- One zone per day

**API Flow**:
```typescript
POST /walks/complete
{
  zone_id: 1,
  current_latitude: 36.019260,
  current_longitude: 129.343700
}

// Process:
1. GPS validation (start point within 50m)
2. GPS validation (end point within 50m)
3. Check duplicate (today, this zone)
4. Create walk_completion
5. Update daily_zone_check.is_completed = true

// Response:
{
  success: true,
  message: "산책을 완료했습니다! 점수를 획득하세요.",
  data: {
    walk_completion_id: "uuid",
    can_acquire_score: true
  }
}
```

### 8. score_acquisition - Score Acquisition

**Purpose**: Record actual score acquisition

**Constraint**: `walk_completion_id` UNIQUE
- One score per walk

**Transaction Flow**:
```typescript
POST /scores/acquire
{ walk_completion_id: "uuid" }

// Transaction:
BEGIN;
  1. INSERT INTO score_acquisition
  2. UPDATE user_period_status SET total_score += 1
  3. UPDATE user SET total_score += 1
  4. UPSERT zone_team_score SET total_score += 1
COMMIT;

// Event (async, outside transaction):
EMIT 'score.acquired' {
  userId, periodId, zoneId, walkCompletionId
}

// Event Handler:
1. Redis cache invalidation
2. Update zone_conquest_status
3. Update daily_zone_check.is_score_acquired = true
```

### 9. zone_team_score - Zone Team Score (Aggregation)

**Purpose**: Pre-calculate zone team scores for read optimization

**Why Needed**:
- Avoid aggregating score_acquisition every time
- 100x faster reads

**Update**:
```typescript
@OnEvent('score.acquired')
async handleScoreAcquired(event) {
  const { periodId, zoneId, teamId } = event;
  
  const existing = await this.zoneTeamScoreRepo.findOne({
    where: { period_id: periodId, zone_id: zoneId, team_id: teamId },
  });
  
  if (existing) {
    await this.zoneTeamScoreRepo.increment({ id: existing.id }, 'total_score', 1);
  } else {
    await this.zoneTeamScoreRepo.save({
      period_id: periodId,
      zone_id: zoneId,
      team_id: teamId,
      total_score: 1,
    });
  }
}
```

### 10. zone_conquest_status - Zone Conquest Status (Cache)

**Purpose**: Fast zone conquest state lookup for map rendering

**Meaning**:
- `leading_team_id = null`: Tie or no scores
- `leading_team_id = uuid`: Leading team

**Update Logic**:
```typescript
@OnEvent('score.acquired')
async updateZoneConquestStatus(event) {
  const { periodId, zoneId } = event;
  
  const teamScores = await this.zoneTeamScoreRepo.find({
    where: { period_id: periodId, zone_id: zoneId },
    order: { total_score: 'DESC' },
  });
  
  if (teamScores.length === 0) return;
  
  const topScore = teamScores[0].total_score;
  const topTeams = teamScores.filter(s => s.total_score === topScore);
  
  const leadingTeamId = topTeams.length === 1 ? topTeams[0].team_id : null;
  
  await this.zoneConquestStatusRepo.upsert({
    period_id: periodId,
    zone_id: zoneId,
    leading_team_id: leadingTeamId,
    updated_at: new Date(),
  }, ['period_id', 'zone_id']);
}
```

### 11. daily_zone_check - Daily Zone Check

**Purpose**: Fast lookup of today's completed zones and scored zones

**State Transitions**:
1. Initial: `is_completed=false, is_score_acquired=false`
2. Walk completed: `is_completed=true`
3. Score acquired: `is_score_acquired=true`

**Batch Cleanup**: Delete yesterday's data every midnight

**API**:
```typescript
GET /walks/daily-check

Response:
{
  date: "2025-11-02",
  zones: [
    {
      zone_id: 1,
      zone_name: "상생숲길 1-4",
      zone_order: 1,
      is_completed: true,
      is_score_acquired: true,
      can_acquire_score: false
    },
    {
      zone_id: 2,
      zone_name: "상생숲길 5-8",
      zone_order: 2,
      is_completed: true,
      is_score_acquired: false,
      can_acquire_score: true  // 버튼 활성화!
    },
    ...
  ],
  stats: {
    completed: 5,
    score_acquired: 4,
    remaining: 11,
    total: 15
  }
}
```

### 12. period_team_map - Team Map Images 🆕

**Purpose**: Store visualized map images of team conquests per period

**Storage Efficiency**:
- ❌ Per user: 100 users × 10 weeks = 1,000 images
- ✅ Per team: 2 teams × 10 weeks = 20 images (98% savings!)

**Generation**:
```typescript
async generateTeamMapImages(periodId: string) {
  const teams = await this.teamRepo.find();
  
  for (const team of teams) {
    // 1. Get conquered zones
    const conqueredZones = await this.zoneConquestStatusRepo.find({
      where: { period_id: periodId, leading_team_id: team.id },
      relations: ['zone'],
    });
    
    // 2. Generate map image (Node Canvas or Mapbox API)
    const mapImageBuffer = await this.generateMapImage(
      conqueredZones.map(z => z.zone),
      team.team_color,
    );
    
    // 3. Upload to SeaweedFS
    const mapImageKey = `maps/${periodId}/${team.id}.png`;
    await this.seaweedFSService.upload(mapImageKey, mapImageBuffer);
    const mapImageUrl = await this.seaweedFSService.getUrl(mapImageKey);
    
    // 4. Save to period_team_map
    await this.periodTeamMapRepo.save({
      period_id: periodId,
      team_id: team.id,
      map_image_url: mapImageUrl,
      map_image_key: mapImageKey,
    });
  }
}
```

### 13. rank_snapshot - Rank Snapshot (History)

**Purpose**: Permanently store final rankings at period end

**Immutability**: Never updated after creation

**Usage**: Season history display

**Creation**:
```typescript
async createRankingSnapshot(periodId: string) {
  const userStatuses = await this.userPeriodStatusRepo.find({
    where: { period_id: periodId },
    relations: ['user', 'team'],
    order: { total_score: 'DESC' },
  });
  
  const period = await this.periodRepo.findOne({
    where: { id: periodId },
    relations: ['winning_team'],
  });
  
  const conqueredZones = await this.zoneConquestStatusRepo.count({
    where: {
      period_id: periodId,
      leading_team_id: period.winning_team_id,
    },
  });
  
  const snapshots = userStatuses.map((status, index) => ({
    period_id: periodId,
    user_id: status.user_id,
    team_id: status.team_id,
    final_score: status.total_score,
    rank_in_team: status.rank_in_team,
    rank_overall: status.rank_overall,
    zones_conquered: 
      status.team_id === period.winning_team_id ? conqueredZones : 0,
    is_top_contributor: index < 15,
  }));
  
  await this.rankSnapshotRepo.insert(snapshots);
  
  // Update winners' total_victory_count
  const winningUserIds = snapshots
    .filter(s => s.team_id === period.winning_team_id)
    .map(s => s.user_id);
  
  await this.userRepo.increment(
    { id: In(winningUserIds) },
    'total_victory_count',
    1
  );
}
```

**History Query**:
```typescript
GET /users/:userId/history

Response:
{
  user: {
    name: "홍길동",
    total_victory_count: 3,
    total_score: 245
  },
  current_period: {
    week_index: 5,
    team: "백팀",
    score: 12,
    rank_overall: 45
  },
  past_periods: [
    {
      week_index: 4,
      team: "청팀",
      final_score: 58,
      rank_in_team: 3,
      rank_overall: 12,
      zones_conquered: 9,
      is_winner: true,
      is_top_contributor: true,
      map_image_url: "https://..."  // 🎯 Team map
    },
    ...
  ]
}
```

---

## Core Business Logic

### 1. Walk Completion → Score Acquisition Flow

```typescript
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Step 1: GPS Validation & Walk Completion
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

POST /walks/complete
{ zone_id: 1, current_latitude: 36.019260, current_longitude: 129.343700 }

Validation:
1. Haversine formula - start point within 50m ✓
2. Haversine formula - end point within 50m ✓
3. Check duplicate: (user_id, zone_id, today) UNIQUE ✓

Create:
- walk_completion record
- daily_zone_check.is_completed = true

Response:
{ success: true, data: { walk_completion_id: "uuid", can_acquire_score: true } }

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Step 2: Score Acquisition (Button Click)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

POST /scores/acquire
{ walk_completion_id: "uuid" }

Transaction:
BEGIN;
  1. INSERT INTO score_acquisition
  2. UPDATE user_period_status SET total_score += 1
  3. UPDATE user SET total_score += 1
  4. UPSERT zone_team_score SET total_score += 1
COMMIT;

Event (async):
EMIT 'score.acquired' { userId, periodId, zoneId, walkCompletionId }

Event Handler:
1. Redis cache invalidation (ranking:*, zone-status:*)
2. Update zone_conquest_status (determine leading team)
3. Update daily_zone_check.is_score_acquired = true

Response:
{ success: true, data: { points: 1, total_score: 45, rank_in_team: 7 } }
```

### 2. Team Assignment Logic

```typescript
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Period Start: Assign All Users
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

@Cron('0 5 * * 1')  // Every Monday 05:00
async assignTeamsToAllUsers(periodId: string) {
  const users = await this.userRepo.find();
  const teams = await this.teamRepo.find();  // [White, Blue]
  
  // Fisher-Yates Shuffle (fair random assignment)
  const shuffled = this.shuffle(users);
  
  // Equal distribution
  const teamSize = Math.ceil(users.length / teams.length);
  
  const assignments = [];
  for (let i = 0; i < shuffled.length; i++) {
    const teamIndex = Math.floor(i / teamSize) % teams.length;
    assignments.push({
      user_id: shuffled[i].id,
      period_id: periodId,
      team_id: teams[teamIndex].id,
      total_score: 0,
    });
  }
  
  // Batch insert (performance optimization)
  await this.userPeriodStatusRepo.insert(assignments);
}

// Example: 100 users
// White team: 50 users (0-49)
// Blue team: 50 users (50-99)

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// New User: Maintain Balance
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async assignTeamToNewUser(userId: string, periodId: string) {
  // Query current team sizes
  const teamCounts = await this.userPeriodStatusRepo
    .createQueryBuilder('ups')
    .select('ups.team_id', 'team_id')
    .addSelect('COUNT(*)', 'count')
    .where('ups.period_id = :periodId', { periodId })
    .groupBy('ups.team_id')
    .getRawMany();
  
  // Result: [
  //   { team_id: 'white-uuid', count: '50' },
  //   { team_id: 'blue-uuid', count: '51' }
  // ]
  
  // Find team with fewest members
  const minCountTeam = teamCounts.reduce((prev, curr) => 
    parseInt(curr.count) < parseInt(prev.count) ? curr : prev
  );
  
  // Assign to White team (50 < 51)
  await this.userPeriodStatusRepo.save({
    user_id: userId,
    period_id: periodId,
    team_id: minCountTeam.team_id,
    total_score: 0,
  });
}
```

### 3. Winner Determination

```typescript
async determineWinner(periodId: string): Promise<void> {
  // 1. Get leading team for each zone
  const zoneStatuses = await this.zoneConquestStatusRepo.find({
    where: { period_id: periodId },
  });
  
  // Example:
  // [
  //   { zone_id: 1, leading_team_id: 'white-uuid' },
  //   { zone_id: 2, leading_team_id: 'blue-uuid' },
  //   { zone_id: 3, leading_team_id: 'white-uuid' },
  //   { zone_id: 4, leading_team_id: null },  // Tie
  //   ...
  // ]
  
  // 2. Count conquered zones per team
  const teamConquestCount: Record<string, number> = {};
  
  zoneStatuses.forEach(status => {
    if (status.leading_team_id) {
      teamConquestCount[status.leading_team_id] = 
        (teamConquestCount[status.leading_team_id] || 0) + 1;
    }
  });
  
  // Result: { 'white-uuid': 8, 'blue-uuid': 6 }
  
  // 3. Team with most zones = Winner
  const winningTeamId = Object.keys(teamConquestCount)
    .reduce((a, b) => 
      teamConquestCount[a] > teamConquestCount[b] ? a : b
    );
  
  // 4. Update conquest_period
  await this.periodRepo.update(periodId, {
    status: 'completed',
    winning_team_id: winningTeamId,
  });
  
  // 5. Increment winners' total_victory_count
  const winningUserIds = await this.userPeriodStatusRepo.find({
    where: { period_id: periodId, team_id: winningTeamId },
    select: ['user_id'],
  });
  
  await this.userRepo.increment(
    { id: In(winningUserIds.map(u => u.user_id)) },
    'total_victory_count',
    1
  );
}
```

---

## Implementation Best Practices

### 1. Nx Workspace Commands

```bash
# Run tasks (현재 프로젝트)
nx serve Ch6-DANDAN-BE
nx build Ch6-DANDAN-BE
nx test Ch6-DANDAN-BE
nx lint Ch6-DANDAN-BE

# Generate modules (새 모듈 추가 시)
cd apps/Ch6-DANDAN-BE/src
mkdir -p conquest/{controller,service,repository,entity,dto}
mkdir -p walk/{controller,service,repository,entity,dto}
mkdir -p zone/{controller,service,repository,entity,dto}

# Affected projects
nx affected:test
nx affected:build

# 코드 포맷 & 린트
nx format:write
nx lint Ch6-DANDAN-BE
nx lint:fix Ch6-DANDAN-BE
nx check Ch6-DANDAN-BE
nx check:apply Ch6-DANDAN-BE
```

### 2. Entity Pattern

```typescript
// apps/Ch6-DANDAN-BE/src/user/entity/user.entity.ts
import {
  Entity, Column, PrimaryGeneratedColumn,
  CreateDateColumn, UpdateDateColumn, Index
} from 'typeorm';

@Entity('user')
@Index(['name'])
@Index(['created_at'])
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'boolean', default: true, comment: '익명 사용자 여부' })
  is_guest: boolean;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true, comment: 'S3 등 외부 스토리지 URL' })
  profile_url: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, comment: 'S3 키' })
  profile_image_key: string | null;

  @Column({ type: 'int', default: 0, comment: '총 승리 횟수' })
  total_victory_count: number;

  @Column({ type: 'int', default: 0, comment: '누적 총점' })
  total_score: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
```

### 3. Repository Pattern

```typescript
// apps/Ch6-DANDAN-BE/src/user/repository/user.repository.ts
import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { User } from '../entity/user.entity';

@Injectable()
export class UserRepository extends Repository<User> {
  constructor(private dataSource: DataSource) {
    super(User, dataSource.createEntityManager());
  }

  async findByIdWithProfile(userId: string): Promise<User | null> {
    return await this.findOne({
      where: { id: userId },
      select: ['id', 'name', 'profile_url', 'total_victory_count', 'total_score', 'is_guest'],
    });
  }

  async incrementTotalScore(userId: string, points: number): Promise<void> {
    await this.increment({ id: userId }, 'total_score', points);
  }

  async incrementVictoryCount(userId: string): Promise<void> {
    await this.increment({ id: userId }, 'total_victory_count', 1);
  }
}
```

### 4. Service - Transaction

```typescript
// apps/Ch6-DANDAN-BE/src/walk/service/score.service.ts (예정)
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ScoreService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async acquireScore(userId: string, walkCompletionId: string) {
    // 1. Validation
    const walkCompletion = await this.validate(userId, walkCompletionId);

    // 2. Transaction (ACID 보장)
    await this.dataSource.transaction(async (manager) => {
      // 점수 획득 기록 생성
      await manager.save('ScoreAcquisition', {
        user_id: userId,
        period_id: walkCompletion.period_id,
        zone_id: walkCompletion.zone_id,
        walk_completion_id: walkCompletionId,
        points: 1,
      });

      // 주간 점수 증가
      await manager.increment('UserPeriodStatus',
        { user_id: userId, period_id: walkCompletion.period_id },
        'total_score', 1
      );

      // 누적 총점 증가
      await manager.increment('User', { id: userId }, 'total_score', 1);

      // 팀 구역 점수 증가
      await manager.increment('ZoneTeamScore',
        {
          period_id: walkCompletion.period_id,
          zone_id: walkCompletion.zone_id,
          team_id: walkCompletion.team_id,
        },
        'total_score', 1
      );
    });

    // 3. Emit event (비동기 - 트랜잭션 외부)
    this.eventEmitter.emit('score.acquired', {
      userId,
      periodId: walkCompletion.period_id,
      zoneId: walkCompletion.zone_id,
      teamId: walkCompletion.team_id,
    });
  }

  private async validate(userId: string, walkCompletionId: string) {
    // 검증 로직 구현
  }
}
```

### 5. Controller - Response Format

```typescript
// apps/Ch6-DANDAN-BE/src/walk/controller/score.controller.ts (예정)
import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guard/jwt-auth.guard';
import { CurrentUser } from '../../common/decorator/current-user.decorator';
import { ScoreService } from '../service/score.service';
import { AcquireScoreDto } from '../dto/acquire-score.dto';

@ApiTags('점수 획득')
@ApiBearerAuth()
@Controller('scores')
@UseGuards(JwtAuthGuard)
export class ScoreController {
  constructor(private readonly scoreService: ScoreService) {}

  @Post('acquire')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: '산책 완료 후 점수 획득' })
  async acquireScore(
    @CurrentUser() user: { id: string },
    @Body() dto: AcquireScoreDto,
  ) {
    const result = await this.scoreService.acquireScore(user.id, dto.walk_completion_id);

    return {
      success: true,
      message: '점수를 획득했습니다',
      data: {
        points: result.points,
        total_score: result.total_score,
        rank_in_team: result.rank_in_team,
      },
    };
  }
}
```

### 6. DTO Validation

```typescript
// apps/Ch6-DANDAN-BE/src/walk/dto/acquire-score.dto.ts (예정)
import { ApiProperty } from '@nestjs/swagger';
import { IsUUID, IsNotEmpty } from 'class-validator';

export class AcquireScoreDto {
  @ApiProperty({
    description: '산책 완료 기록 ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsUUID('4', { message: '올바른 UUID 형식이 아닙니다' })
  @IsNotEmpty({ message: '산책 완료 ID는 필수입니다' })
  walk_completion_id: string;
}
```

### 7. Config with Joi Validation

```typescript
// apps/Ch6-DANDAN-BE/src/config/database.config.ts
import { registerAs } from '@nestjs/config';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
}

export default registerAs('database', (): DatabaseConfig => ({
  host: process.env.DB_HOST || 'localhost',
  port: Number.parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'pohang_walk',
  synchronize: process.env.NODE_ENV !== 'production', // 운영 환경에서는 반드시 false!
  logging: process.env.NODE_ENV === 'development',
}));

// apps/Ch6-DANDAN-BE/src/app/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import databaseConfig from '../config/database.config';
import jwtConfig from '../config/jwt.config';
import redisConfig from '../config/redis.config';
import fileStorageConfig from '../config/file-storage.config';
import * as Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, jwtConfig, redisConfig, fileStorageConfig],
      validationSchema: Joi.object({
        // Database
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(5432),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_NAME: Joi.string().required(),

        // JWT
        JWT_SECRET: Joi.string().required(),
        JWT_ACCESS_TOKEN_EXPIRATION: Joi.string().default('15m'),
        JWT_REFRESH_TOKEN_EXPIRATION: Joi.string().default('7d'),

        // Redis
        REDIS_HOST: Joi.string().default('localhost'),
        REDIS_PORT: Joi.number().default(6379),

        // File Storage
        STORAGE_ENDPOINT: Joi.string().required(),
        STORAGE_ACCESS_KEY: Joi.string().required(),
        STORAGE_SECRET_KEY: Joi.string().required(),
        STORAGE_BUCKET_NAME: Joi.string().required(),
      }),
    }),
    TypeOrmModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        ...config.get<DatabaseConfig>('database'),
        entities: [__dirname + '/../**/*.entity{.ts,.js}'],
      }),
      inject: [ConfigService],
    }),
  ],
})
export class AppModule {}
```

---

## Critical Notes

### Business Rules
1. ✅ One zone per day
2. ✅ One score per walk
3. ✅ Random team assignment per period (equal distribution)
4. ✅ Zone conquest: Team with highest score
5. ✅ Victory: Team conquering most zones

### Technical Constraints
1. 🔴 PostgreSQL `synchronize: false` in production (MANDATORY!)
2. 🔴 Transaction required for all score operations
3. 🔴 Cache invalidation on score changes
4. 🔴 Batch jobs run on single instance only (need distributed lock)
5. 🔴 GPS validation: Within 50m

### Performance Considerations
1. ⚡ Prevent N+1 queries (use JOIN)
2. ⚡ Utilize indexes (WHERE, ORDER BY columns)
3. ⚡ Use cache for frequent reads (Redis)
4. ⚡ Aggregation tables over real-time aggregation

---

## Checklists

### Before Development
- [x] Create Nx workspace (`Ch6-DANDAN-BE`)
- [ ] Install PostgreSQL and create DB
- [ ] Install and run Redis (Docker)
- [ ] Install and configure SeaweedFS (Docker)
- [ ] Setup .env file (환경 변수 설정)
- [x] Install dependencies (`pnpm install`)
- [ ] Run TypeORM migrations
- [ ] Seed initial data (team, zone)
- [ ] Install필수 패키지: `@nestjs/typeorm`, `@nestjs/config`, `@nestjs/event-emitter`, `joi`

### During Development
- [x] 모듈별 폴더 구조 준수 (`controller/`, `service/`, `repository/`, `entity/`, `dto/`)
- [ ] Verify all transaction handling (점수 획득, 정복전 종료 등)
- [ ] Prevent N+1 queries (JOIN 사용, relations 옵션 활용)
- [ ] Verify index usage (EXPLAIN ANALYZE로 쿼리 성능 분석)
- [x] Error handling (GlobalExceptionFilter 적용)
- [ ] Logging (Winston or Pino 적용)
- [x] API documentation (Swagger 설정)
- [ ] Write unit tests (각 service별 테스트)
- [ ] Write E2E tests (`apps/Ch6-DANDAN-BE-e2e`)
- [x] Biome 린터 & 포맷터 설정
- [ ] Pre-commit hook 설정 (Husky + lint-staged)

### Before Deployment
- [ ] Validate environment variables (Joi schema 검증 완료)
- [ ] Run DB migrations (TypeORM migration 실행)
- [ ] Optimize connection pool (PostgreSQL max/min connections)
- [ ] Verify Redis TTL settings (캐시 만료 시간 검증)
- [ ] Verify batch schedules (Cron job 스케줄 확인)
- [ ] Test Docker image build (`docker build -f Dockerfile .`)
- [ ] Verify health check endpoint (`/health` 엔드포인트 확인)
- [ ] Setup monitoring (Grafana, Prometheus)
- [ ] Setup log collection (ELK, Loki)
- [ ] **CRITICAL**: `synchronize: false` in production (app.module.ts)
- [ ] Docker Compose로 전체 스택 테스트
- [ ] Blue-Green 배포 스크립트 준비

---

## References

- [NestJS Documentation](https://docs.nestjs.com/)
- [Nx Documentation](https://nx.dev/)
- [TypeORM Guide](https://typeorm.io/)
- [PostgreSQL Performance](https://www.postgresql.org/docs/current/performance-tips.html)
- [Redis Patterns](https://redis.io/docs/manual/patterns/)
- [Docker Multi-stage Builds](https://docs.docker.com/develop/develop-images/multistage-build/)
```

claude.md 포맷 작성 완료입니다! 🎉

<!-- NestJS 백엔드 설계 및 구현 가이드 end-->
