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

## 4. 배포 아키텍처 (현재 프로덕션 구성)

### 프로덕션 환경
- **도메인**: https://www.singyupark.cloud:8443
- **서버**: Ubuntu 24.04 (Self-hosted)
- **SSL**: Let's Encrypt 인증서 (Nginx SSL Termination)

### 컨테이너 구성 (Docker Compose)
```
┌─────────────────────────────────────────┐
│   Nginx (nginx-compose.yml)            │
│   - SSL Termination                     │
│   - Upstream Switching (Blue/Green)    │
│   - Media Caching                       │
└─────────────────────────────────────────┘
              ↓
┌──────────────────┬──────────────────────┐
│  Blue App        │  Green App           │
│  (port 3001)     │  (port 3002)         │
│  - NestJS App    │  - NestJS App        │
│  - Health Check  │  - Health Check      │
└──────────────────┴──────────────────────┘
              ↓
┌─────────────────────────────────────────┐
│   Infrastructure (infra-compose.yml)    │
│   ├─ PostgreSQL 15 (port 5432)          │
│   ├─ Redis 7 (port 6379)                │
│   └─ SeaweedFS (S3-compatible)          │
│      ├─ Master (port 9333)              │
│      ├─ Volume (port 8088)              │
│      ├─ Filer (port 8888)               │
│      └─ S3 Gateway (port 9000)          │
└─────────────────────────────────────────┘
```

### CI/CD 파이프라인 (GitHub Actions)
1. **CI (`.github/workflows/ci.yml`)**:
   - Trigger: Push to main 또는 PR
   - Steps: `pnpm biome check` → `nx build` → Docker 이미지 빌드
   - Success 시 → CD 워크플로우 트리거 (Repository Dispatch)

2. **CD (`.github/workflows/cd.yml`)**:
   - Runner: Self-hosted (프로덕션 서버에서 직접 실행)
   - Steps:
     1. 환경 변수 검증
     2. Blue/Green 전환 스크립트 실행 (`scripts/deploy.sh`)
     3. Health Check (내부 + 외부)
     4. Nginx 업스트림 스위칭
     5. 이전 컨테이너 정리
   - Rollback: `scripts/rollback.sh` (수동 실행)

### Blue-Green 배포 프로세스
```bash
# 1. 현재 활성 컨테이너 확인 (Blue 또는 Green)
CURRENT_COLOR=$(detect_current_color)

# 2. 다음 컨테이너 빌드 및 시작
NEXT_COLOR=$(toggle_color $CURRENT_COLOR)
docker compose -f docker/$NEXT_COLOR-compose.yml up -d

# 3. Health Check (Internal)
wait_for_health_check http://localhost:$NEXT_PORT/health

# 4. Nginx 업스트림 스위칭
update_nginx_upstream $NEXT_COLOR

# 5. Health Check (External)
wait_for_health_check https://www.singyupark.cloud:8443/health

# 6. 이전 컨테이너 제거
docker compose -f docker/$CURRENT_COLOR-compose.yml down
```

### 배포 파일 구조
```
Ch6-DANDAN-BE/
├── docker/
│   ├── blue-compose.yml          # Blue 환경
│   ├── green-compose.yml         # Green 환경
│   ├── infra-compose.yml         # 인프라 서비스
│   └── nginx-compose.yml         # Nginx 리버스 프록시
├── scripts/
│   ├── deploy.sh                 # Blue-Green 배포 스크립트
│   └── rollback.sh               # 롤백 스크립트
├── .github/workflows/
│   ├── ci.yml                    # CI 파이프라인
│   └── cd.yml                    # CD 파이프라인
├── Dockerfile                    # Multi-stage 빌드
├── .env.development              # 로컬 개발 환경
└── .env.production               # 프로덕션 환경 (gitignore)
```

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

<!-- 프로젝트 진행 상황 start-->
# 🎯 프로젝트 진행 상황 (2025년 11월 4일 기준)

## 전체 진행률: 85% 완료 ✅

| 영역 | 진행률 | 상태 | 비고 |
|------|--------|------|------|
| **백엔드 API 개발** | 95% | ✅ 완료 | 모든 핵심 API 구현 완료 |
| **배포 인프라** | 90% | ✅ 완료 | Blue-Green 배포 운영 중 |
| **데이터베이스** | 90% | ✅ 완료 | Migration 시스템 구축 |
| **인증/보안** | 95% | ✅ 완료 | JWT + Refresh Token 완료 |
| **파일 스토리지** | 100% | ✅ 완료 | SeaweedFS 통합 완료 |
| **캐싱 시스템** | 90% | ✅ 완료 | Redis 캐싱 및 이벤트 처리 |
| **스케줄러** | 100% | ✅ 완료 | 4개 Cron Job 운영 중 |
| **테스트 코드** | 5% | ⚠️ 미흡 | 단위/E2E 테스트 필요 |
| **문서화** | 70% | 🔄 진행중 | API 문서(Swagger) 완료 |
| **모니터링** | 0% | ❌ 미착수 | Grafana/Prometheus 필요 |

## 프로덕션 배포 현황

- **도메인**: https://www.singyupark.cloud:8443
- **배포 방식**: Blue-Green 무중단 배포 (Nginx + Docker)
- **CI/CD**: GitHub Actions + Self-hosted Runner
- **인프라**: Docker Compose (blue/green/infra/nginx)
- **서버**: Ubuntu 24.04

## 구현 완료된 주요 기능

### 1. 인증 시스템 (Auth Module) ✅
- JWT Access Token (1시간) + Refresh Token (7일)
- 게스트 등록 (`POST /auth/register/guest`)
- 로그인 (`POST /auth/login`)
- 토큰 갱신 (`POST /auth/refresh`)
- 로그아웃 (`POST /auth/logout`)

### 2. 사용자 관리 (User Module) ✅
- 내 프로필 조회 (`GET /users/me`)
- 프로필 수정 (`PATCH /users/me`)
- 프로필 이미지 업로드 (`POST /storage/upload/profile`)

### 3. 정복전 시스템 (Conquest Module) ✅
- 현재 기간 정보 (`GET /conquest/current-period`)
- 전체 랭킹 (`GET /conquest/ranking/overall`)
- 팀별 랭킹 (`GET /conquest/ranking/team/:teamId`)
- 구역별 정복 현황 (`GET /conquest/zones-status`)
- 내 팀 정보 (`GET /conquest/my-team`)
- 나의 히스토리 (`GET /users/:userId/history`)

### 4. 산책 시스템 (Walk Module) ✅
- 산책 완료 (`POST /walks/complete`) - GPS 검증 포함
- 점수 획득 (`POST /walks/score/acquire`) - Transaction 처리
- 오늘의 완료 현황 (`GET /walks/daily-check`)

### 5. 스케줄러 (Scheduler) ✅
- **매주 월요일 05:00**: 정복전 기간 전환
  - 이전 기간 종료 및 승자 결정
  - 랭킹 스냅샷 생성
  - 새 기간 시작
  - 모든 사용자 팀 재배정
- **매시간 정각**: 집계 테이블 동기화
- **5분마다**: 랭킹 캐시 워밍업
- **매일 자정 05분**: 일일 데이터 정리

### 6. 배포 자동화 ✅
- **CI**: `pnpm biome check` → `nx build` → Docker 이미지 빌드
- **CD**: Blue-Green 전환 → Health Check → Nginx 업스트림 스위칭
- **Rollback**: 자동 롤백 스크립트 (`scripts/rollback.sh`)

## 남은 작업 (15%)

### 🔴 Critical (즉시 필요)
1. **테스트 코드 작성** (1주)
   - ConquestService 단위 테스트
   - WalkService 단위 테스트
   - E2E 테스트 (주요 API 흐름)

### 🟠 High Priority (배포 전 필수)
2. **Migration CD 통합** (30분)
   - GitHub Actions CD에 migration 실행 단계 추가

3. **DB 백업 스크립트** (1시간)
   - `scripts/backup-db.sh` 작성
   - Cron job으로 매일 자동 백업

4. **로깅 개선** (2시간)
   - Winston 파일 로그 로테이션
   - 에러 로그 Slack 알림

### 🟡 Medium Priority (점진적 개선)
5. **모니터링 시스템** (1일)
   - Grafana 대시보드 구성
   - Prometheus metrics 연동

6. **문서화 완성** (2시간)
   - README.md 업데이트
   - 배포 가이드 문서 작성

7. **개인화 지도 이미지 생성** (4-5시간)
   - MapImageService 구현
   - 주기 종료 시 자동 생성 (보류 중)

### 🟢 Low Priority (추후 고려)
8. **성능 최적화**
   - N+1 쿼리 검증
   - DB Index 성능 분석

9. **보안 강화**
   - Rate Limiting 세밀 조정
   - CORS 설정 검증

---
<!-- 프로젝트 진행 상황 end-->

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
// ============================================
// 포항 철길숲 산책 앱 - 데이터베이스 스키마
// ============================================

// ============================================
// 사용자 및 인증
// ============================================

Table user {
  id uuid [pk]
  is_guest bool [default: true, note: '익명 사용자 여부']
  name varchar(100) [not null]
  profile_url varchar(255) [null, note: 'S3 등 외부 스토리지 URL']
  profile_image_key varchar(255) [null, note: 'S3 키']
  
  // 통계 정보 (비정규화 - 조회 성능 향상)
  total_victory_count int [default: 0, note: '총 승리 횟수']
  total_score int [default: 0, note: '누적 총점']
  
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
// 게임 주기 및 팀
// ============================================

Table conquest_period {
  id uuid [pk]
  week_index int [not null, note: '주차 번호 (1, 2, 3...)']
  start_date timestamp [not null]
  end_date timestamp [not null, note: 'start_date + 7일']
  status varchar(20) [not null, default: 'active', note: 'active, completed']
  winning_team_id uuid [null, note: 'FK to team']
  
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
  team_name varchar(50) [not null, unique, note: 'white, blue 등']
  team_color varchar(20) [not null, note: 'HEX 색상 코드']
  description varchar(255) [null]
  
  created_at timestamp [default: `now()`]
  
  indexes {
    team_name
  }
}

// ============================================
// 사용자 상태 (주기별)
// ============================================

Table user_period_status {
  id uuid [pk]
  user_id uuid [not null, note: 'FK to user']
  period_id uuid [not null, note: 'FK to conquest_period']
  team_id uuid [not null, note: 'FK to team']
  
  // 해당 주기 내 점수
  total_score int [default: 0, note: '주간 총점']
  rank_in_team int [null, note: '팀 내 순위 (집계 후 업데이트)']
  rank_overall int [null, note: '전체 순위 (집계 후 업데이트)']
  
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
// 구역 관리
// ============================================

Table zone {
  id int [pk, increment, note: '1~15']
  zone_name varchar(100) [not null, note: '구역명']
  zone_order int [not null, note: '표시 순서']
  
  // 시작점 좌표
  start_latitude decimal(10, 8) [not null]
  start_longitude decimal(11, 8) [not null]
  
  // 종료점 좌표
  end_latitude decimal(10, 8) [not null]
  end_longitude decimal(11, 8) [not null]
  
  // 거리 계산 (선택적 - 미리 계산해두면 성능 향상)
  distance_km decimal(6, 3) [null, note: '구간 거리 (km)']
  
  created_at timestamp [default: `now()`]
  
  indexes {
    zone_order
  }
}

// ============================================
// 산책 완료 기록
// ============================================

Table walk_completion {
  id uuid [pk]
  user_id uuid [not null, note: 'FK to user']
  period_id uuid [not null, note: 'FK to conquest_period']
  zone_id int [not null, note: 'FK to zone']
  
  completed_at timestamp [not null, default: `now()`]
  completion_date date [not null, note: '완료 날짜 (YYYY-MM-DD)']
  
  // 추가 메타데이터
  start_latitude decimal(10, 8) [null]
  start_longitude decimal(11, 8) [null]
  end_latitude decimal(10, 8) [null]
  end_longitude decimal(11, 8) [null]
  
  indexes {
    user_id
    (user_id, zone_id, completion_date) [unique, note: '하루에 한 구역당 한 번만']
    (user_id, period_id, zone_id, completion_date) [name: 'idx_daily_walk']
    (period_id, zone_id, completion_date) [name: 'idx_zone_completion']
    completion_date
  }
}

// ============================================
// 점수 획득 기록 (산책 완료와 분리)
// ============================================

Table score_acquisition {
  id uuid [pk]
  user_id uuid [not null, note: 'FK to user']
  period_id uuid [not null, note: 'FK to conquest_period']
  zone_id int [not null, note: 'FK to zone']
  walk_completion_id uuid [not null, note: 'FK to walk_completion']
  
  points int [not null, default: 1, note: '획득 점수']
  acquired_at timestamp [not null, default: `now()`]
  
  indexes {
    user_id
    period_id
    walk_completion_id [unique, note: '하나의 산책당 한 번만 점수 획득']
    (period_id, zone_id) [name: 'idx_zone_score']
    acquired_at
  }
}

// ============================================
// 구역별 팀 점수 집계 (읽기 최적화)
// ============================================

Table zone_team_score {
  id uuid [pk]
  period_id uuid [not null, note: 'FK to conquest_period']
  zone_id int [not null, note: 'FK to zone']
  team_id uuid [not null, note: 'FK to team']
  
  total_score int [default: 0, note: '해당 구역에서 팀 총점']
  
  updated_at timestamp [default: `now()`]
  
  indexes {
    (period_id, zone_id, team_id) [unique, note: '한 주기에 구역당 팀별 하나']
    (period_id, zone_id, total_score) [name: 'idx_zone_conquest']
    (zone_id, period_id, team_id) [name: 'idx_zone_team_lookup']
  }
}

// ============================================
// 구역 점령 상태 (읽기 최적화 - 비정규화)
// ============================================

Table zone_conquest_status {
  id uuid [pk]
  period_id uuid [not null, note: 'FK to conquest_period']
  zone_id int [not null, note: 'FK to zone']
  
  leading_team_id uuid [null, note: 'null이면 경합 중 또는 아직 점수 없음']
  
  updated_at timestamp [default: `now()`]
  
  indexes {
    (period_id, zone_id) [unique, name: 'idx_period_zone']
    leading_team_id
  }
}

// ============================================
// 일일 체크 상태 (오늘 어떤 구간 완료했는지)
// ============================================

Table daily_zone_check {
  id uuid [pk]
  user_id uuid [not null, note: 'FK to user']
  zone_id int [not null, note: 'FK to zone']
  check_date date [not null, note: '체크 날짜']
  
  is_completed bool [default: false, note: '산책 완료 여부']
  is_score_acquired bool [default: false, note: '점수 획득 여부']
  
  created_at timestamp [default: `now()`]
  updated_at timestamp [default: `now()`]
  
  indexes {
    (user_id, zone_id, check_date) [unique, note: '하루에 한 구역당 하나']
    (user_id, check_date) [name: 'idx_user_daily']
    (user_id, zone_id, check_date) [name: 'idx_user_zone_daily']
  }
}

// ============================================
// 사용자별 지도 이미지 (주기 종료 시 생성)
// ============================================

Table period_user_map {
  id uuid [pk]
  period_id uuid [not null, note: 'FK to conquest_period']
  user_id uuid [not null, note: 'FK to user']
  
  map_image_url varchar(255) [not null, note: 'S3 지도 이미지 URL']
  map_image_key varchar(255) [not null, note: 'S3 객체 키']
  
  created_at timestamp [default: `now()`]
  
  indexes {
    (period_id, user_id) [unique, note: '한 주기에 사용자당 하나']
  }
}

// ============================================
// 랭킹 스냅샷 (주기 종료 시 저장)
// ============================================

Table rank_snapshot {
  id uuid [pk]
  period_id uuid [not null, note: 'FK to conquest_period']
  user_id uuid [not null, note: 'FK to user']
  team_id uuid [not null, note: 'FK to team']
  
  final_score int [not null, note: '최종 점수']
  rank_in_team int [not null, note: '팀 내 최종 순위']
  rank_overall int [not null, note: '전체 최종 순위']
  
  zones_conquered int [default: 0, note: '소속 팀이 점령한 구역 수']
  is_top_contributor bool [default: false, note: '상위 15명 기여자 여부']
  
  created_at timestamp [default: `now()`]
  
  indexes {
    period_id
    user_id
    (period_id, user_id) [unique, note: '한 주기에 한 사용자당 하나']
    (period_id, rank_overall) [name: 'idx_period_ranking']
    (period_id, team_id, rank_in_team) [name: 'idx_team_ranking']
  }
}

// ============================================
// 관계 정의
// ============================================

// User 관계
Ref: refresh_token.user_id > user.id [delete: cascade]

// Conquest Period 관계
Ref: conquest_period.winning_team_id > team.id

// User Period Status 관계
Ref: user_period_status.user_id > user.id [delete: cascade]
Ref: user_period_status.period_id > conquest_period.id [delete: cascade]
Ref: user_period_status.team_id > team.id

// Walk Completion 관계
Ref: walk_completion.user_id > user.id [delete: cascade]
Ref: walk_completion.period_id > conquest_period.id [delete: cascade]
Ref: walk_completion.zone_id > zone.id

// Score Acquisition 관계
Ref: score_acquisition.user_id > user.id [delete: cascade]
Ref: score_acquisition.period_id > conquest_period.id [delete: cascade]
Ref: score_acquisition.zone_id > zone.id
Ref: score_acquisition.walk_completion_id > walk_completion.id [delete: cascade]

// Zone Team Score 관계
Ref: zone_team_score.period_id > conquest_period.id [delete: cascade]
Ref: zone_team_score.zone_id > zone.id
Ref: zone_team_score.team_id > team.id

// Zone Conquest Status 관계
Ref: zone_conquest_status.period_id > conquest_period.id [delete: cascade]
Ref: zone_conquest_status.zone_id > zone.id
Ref: zone_conquest_status.leading_team_id > team.id

// Daily Zone Check 관계
Ref: daily_zone_check.user_id > user.id [delete: cascade]
Ref: daily_zone_check.zone_id > zone.id

// 관계 정의
Ref: period_user_map.period_id > conquest_period.id [delete: cascade]
Ref: period_user_map.user_id > user.id [delete: cascade]

// Rank Snapshot 관계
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
### 12. period_user_map - User Conquest Map Image 🆕

**Purpose**: Store personalized conquest map image showing each user's completed zones for each period

**Design Rationale**:
- Each user gets their own personalized map showing zones they completed
- Map highlights user's individual achievements and progress
- Enhances personal engagement and provides shareable content for social media
- Individual journey visualization encourages user retention

**Storage Considerations**:
- ❌ Per period only: 1 map × 10 weeks = 10 images (can't show personal progress)
- ❌ Per team: 2 teams × 10 weeks = 20 images (still not personalized)
- ✅ Per user: 100 users × 10 weeks = 1,000 images

**Cost Analysis**:
```typescript
// Storage cost (S3/SeaweedFS)
// - Image size: ~200KB per image
// - Users: 100
// - Periods: 10 weeks

// Total: 100 users × 10 weeks × 200KB = 200MB
// Monthly storage cost (S3): ~$0.02 (negligible!)
// Generation time: ~3 minutes (batch processed)

// Conclusion: Personal experience value >> minimal cost increase ✅
```

**Generation**:
```typescript
async generateAllUserMapImages(periodId: string) {
  // 1. Get all users who participated in this period
  const userStatuses = await this.userPeriodStatusRepo.find({
    where: { period_id: periodId },
    relations: ['user', 'team'],
  });

  console.log(`Generating maps for ${userStatuses.length} users`);

  // 2. Process in batches for performance
  const BATCH_SIZE = 10;
  for (let i = 0; i < userStatuses.length; i += BATCH_SIZE) {
    const batch = userStatuses.slice(i, i + BATCH_SIZE);
    
    await Promise.allSettled(
      batch.map(status => this.generateUserMapImage(periodId, status))
    );
  }
}

async generateUserMapImage(periodId: string, userStatus: UserPeriodStatus) {
  const userId = userStatus.user_id;

  // 1. Get user's completed zones
  const completedWalks = await this.walkCompletionRepo.find({
    where: { user_id: userId, period_id: periodId },
    relations: ['zone'],
  });
  const completedZones = completedWalks.map(w => w.zone);

  // 2. Generate personalized map image
  // Highlight only the zones this user completed
  // Display user's stats: name, score, rank
  const mapImageBuffer = await this.renderUserMapImage(
    completedZones,
    userStatus.team.team_color,
    {
      userName: userStatus.user.name,
      finalScore: userStatus.total_score,
      rankOverall: userStatus.rank_overall,
    }
  );

  // 3. Upload to SeaweedFS
  const mapImageKey = `maps/${periodId}/${userId}.png`;
  await this.seaweedFSService.upload(mapImageKey, mapImageBuffer);
  const mapImageUrl = await this.seaweedFSService.getUrl(mapImageKey);

  // 4. Save to period_user_map
  await this.periodUserMapRepo.save({
    period_id: periodId,
    user_id: userId,
    map_image_url: mapImageUrl,
    map_image_key: mapImageKey,
  });
}
```

**Key Features**:
- **Personalization**: Each user sees only their completed zones
- **Achievement Visualization**: Visual representation of personal progress
- **Social Sharing**: Perfect for sharing achievements on social media
- **Historical Record**: Permanent record of each user's journey
- **Motivation**: Seeing personal progress encourages continued participation

**Usage in App**:
```typescript
// User views their history
GET /api/users/:userId/history
// Response includes personalized map images for each past period

// User views specific period map
GET /api/my-map?period_id=xxx
// Response includes personalized map with user's stats

// Share map to social media
// Each user gets unique shareable image URL
```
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
      map_image_url: "https://..."  // 🎯 Conquest map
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
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async findByIdWithProfile(userId: string): Promise<User | null> {
    return await this.repo.findOne({
      where: { id: userId },
      select: ['id', 'name', 'profile_url', 'total_victory_count', 'total_score', 'is_guest'],
    });
  }

  async incrementTotalScore(userId: string, points: number): Promise<void> {
    await this.repo.increment({ id: userId }, 'total_score', points);
  }

  async incrementVictoryCount(userId: string): Promise<void> {
    await this.repo.increment({ id: userId }, 'total_victory_count', 1);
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

## !! 되도록이면 apps/Ch6-DANDAN-BE/src/common/decorator/swagger-response.decorator.ts 에 있는 것들을 활용하기 !!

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
- [x] Validate environment variables (Joi schema 검증 완료) ✅
- [x] Run DB migrations (TypeORM migration 실행) ✅
- [x] Optimize connection pool (PostgreSQL max/min connections) ✅
- [x] Verify Redis TTL settings (캐시 만료 시간 검증) ✅
- [x] Verify batch schedules (Cron job 스케줄 확인) ✅
- [x] Test Docker image build (`docker build -f Dockerfile .`) ✅
- [x] Verify health check endpoint (`/health` 엔드포인트 확인) ✅
- [ ] Setup monitoring (Grafana, Prometheus) ⚠️ 미착수
- [ ] Setup log collection (ELK, Loki) ⚠️ 미착수
- [x] **CRITICAL**: `synchronize: false` in production (.env.production) ✅
- [x] Docker Compose로 전체 스택 테스트 ✅
- [x] Blue-Green 배포 스크립트 준비 ✅
- [x] CI/CD 파이프라인 구축 (GitHub Actions + Self-hosted Runner) ✅
- [x] SSL 인증서 설정 (Let's Encrypt + Nginx) ✅
- [x] 프로덕션 배포 완료 (https://www.singyupark.cloud:8443) ✅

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


<!-- 2025/11/04 작업 현황 start-->
## 2025년 11월 4일 작업 내용

### 작업 요약
프로젝트 진행 상황 재평가 및 CLAUDE.md 문서 대폭 업데이트

### 주요 발견 사항
1. **프로젝트 완성도 재평가**: 초기 50-60% 예상 → 실제 85% 완료
   - 배포 인프라가 이미 90% 완료 상태 (Blue-Green 배포 운영 중)
   - 모든 핵심 API가 구현 완료 상태
   - CI/CD 파이프라인이 프로덕션에서 동작 중

2. **보안 이슈 검증**:
   - `.env.production`의 `DB_SYNCHRONIZE=false` 이미 적용됨 ✅
   - `.gitignore`에 환경 파일 제외 규칙 이미 존재 ✅
   - 경미한 수정: `RATE_LIMIT_MAX` 주석 형식 수정

### 완료된 작업
1. **CLAUDE.md 전면 개편**:
   - 🎯 프로젝트 진행 상황 섹션 추가 (85% 완료 상태 명시)
   - 📊 영역별 진행률 테이블 추가
   - ✅ 구현 완료된 주요 기능 목록화
   - 📋 남은 작업 우선순위별 정리

2. **배포 아키텍처 섹션 대폭 개선**:
   - 현재 프로덕션 구성 상세 문서화
   - 컨테이너 구성도 추가 (Nginx → Blue/Green → Infrastructure)
   - CI/CD 파이프라인 플로우 명시
   - Blue-Green 배포 프로세스 스크립트 예시 추가
   - 배포 파일 구조 트리 추가

3. **Before Deployment 체크리스트 업데이트**:
   - 15개 중 12개 항목 완료 표시 ✅
   - 미완료 항목 명확히 표시 (모니터링, 로그 수집)
   - 추가 완료 항목 추가 (CI/CD, SSL, 프로덕션 배포)

### 보류된 작업
**개인화 지도 이미지 생성 기능** (Medium Priority)
- 사용자 결정: 일단 보류
- 이유:
  - 현재 없어도 실행에 문제 없음 (404 정상 응답)
  - Queue 도입 시점 고민 필요 (현재 규모에서는 불필요)
  - 배치 생성 vs 온디맨드 생성 전략 검토 필요
- 추후 재검토 시 고려사항:
  - 사용자 100명 이하: 배치 생성 권장 (간단, UX 좋음)
  - 사용자 500명+: Queue 도입 필요 (BullMQ + Redis)

### 다음 우선순위 작업
1. **🔴 Critical**: 테스트 코드 작성 (1주 소요 예상)
2. **🟠 High Priority**: Migration CD 통합, DB 백업 스크립트
3. **🟡 Medium Priority**: 모니터링 시스템, 문서화 완성

### 프로덕션 현황
- **도메인**: https://www.singyupark.cloud:8443
- **상태**: 정상 운영 중 ✅
- **배포 방식**: Blue-Green 무중단 배포
- **CI/CD**: GitHub Actions + Self-hosted Runner 자동화

<!-- 과거 분석 내역 (참고용) -->
<details>
<summary>📊 초기 분석 내역 (현재는 85% 완료 상태)</summary>

  📊 핵심 요약

  즉시 해결이 필요한 Critical 항목들:

  1. 환경 설정 파일들
    - .env.example 없음
    - docker-compose.yml 없음
    - Production DB synchronize 위험 (기본값 true)
  2. 데이터베이스
    - Migration 경로 미등록
    - Zone color 필드 누락
  3. 테스트 코드
    - 단위 테스트 거의 없음 (5%)
    - E2E 테스트 boilerplate만 존재

  우선순위별 작업량 예상:

  - 🔴 Critical (2-3시간): 환경설정 파일 생성
  - 🟠 High Priority (1주): 테스트 코드 작성, 트랜잭션 검증
  - 🟡 Medium Priority (2주): 문서화, 미구현 API
  - 🟢 Low Priority (배포 전): 모니터링, Blue-Green 배포

  ---
  다음 중 어떤 작업부터 진행하시겠습니까?
⏺ User answered Claude's questions:                                         
  ⎿  · 어떤 작업을 먼저 진행하시겠습니까? → Medium Priority: 미구현 API 완성

⏺ 좋습니다! "미구현 API 완성"을 선택하셨네요.

  실제로 코드를 다시 확인해보니, API 엔드포인트는 대부분 구현되어 있습니다. 하지만 핵심 기능인 **"개인화된 정복 지도 이미지
  생성"**이 완전히 빠져있습니다!

  🎯 실제 미구현 기능

  CLAUDE.md 설계서에 따르면:

  period_user_map (사용자별 정복 지도)

  "Each user gets their own personalized map showing zones they completed"
  - 주기 종료 시 각 사용자가 완료한 구역을 하이라이트
  - 개인 성취 시각화
  - SNS 공유용 이미지

  현재 상태:
  - ✅ API 엔드포인트 존재: GET /conquest/my-map
  - ✅ Entity, Repository 존재
  - ❌ 이미지 생성 로직 완전 미구현
  - ❌ 스케줄러에서 주기 종료 시 이미지 생성 단계 누락

  ---
  ⎿  User rejected Claude's plan:
     ╭─────────────────────────────────────────────────────────────────────────────╮
     │ 개인화된 정복 지도 이미지 생성 기능 구현                                    │
     │                                                                             │
     │ 목표                                                                        │
     │                                                                             │
     │ 주기 종료 시 모든 사용자에게 개인화된 정복 지도 이미지를 자동 생성하고 저장 │
     │                                                                             │
     │ 구현 범위                                                                   │
     │                                                                             │
     │ 1. 이미지 생성 서비스 구현 (2-3시간)                                        │
     │                                                                             │
     │ - MapImageService 생성                                                      │
     │   - apps/Ch6-DANDAN-BE/src/conquest/service/map-image.service.ts            │
     │   - Canvas 라이브러리 (@napi-rs/canvas 또는 sharp) 사용                     │
     │   - 15개 구역을 격자 형태로 배치                                            │
     │   - 사용자가 완료한 구역만 팀 색상으로 하이라이트                           │
     │   - 사용자 이름, 최종 점수, 순위 텍스트 오버레이                            │
     │                                                                             │
     │ 2. ConquestService 메서드 추가 (1시간)                                      │
     │                                                                             │
     │ - generateAllUserMapImages(periodId: string)                                │
     │   - 해당 기간의 모든 사용자 조회                                            │
     │   - 각 사용자별 완료한 구역 조회                                            │
     │   - MapImageService로 이미지 생성                                           │
     │   - SeaweedFS에 업로드                                                      │
     │   - period_user_map 테이블에 저장                                           │
     │   - 배치 처리 (10명씩 병렬)                                                 │
     │                                                                             │
     │ 3. 스케줄러 통합 (30분)                                                     │
     │                                                                             │
     │ - conquest.scheduler.ts의 handlePeriodTransition() 수정                     │
     │   - Step 2.5: 지도 이미지 생성 단계 추가                                    │
     │   - createRankSnapshots() 직후 실행                                         │
     │                                                                             │
     │ 4. 테스트 (1시간)                                                           │
     │                                                                             │
     │ - MapImageService 단위 테스트                                               │
     │ - 실제 이미지 생성 확인 (visual test)                                       │
     │ - 100명 사용자 기준 성능 테스트 (~3분 예상)                                 │
     │                                                                             │
     │ 기술 스택                                                                   │
     │                                                                             │
     │ - 이미지 생성: @napi-rs/canvas (Node.js native canvas)                      │
     │ - 이미지 처리: sharp (리사이징, 압축)                                       │
     │ - 업로드: 기존 StorageService 재사용                                        │
     │                                                                             │
     │ 예상 시간: 4-5시간                                                          │
     │                                                                             │
     │ 산출물                                                                      │
     │                                                                             │
     │ 1. map-image.service.ts (새 파일)                                           │
     │ 2. conquest.service.ts 메서드 추가                                          │
     │ 3. conquest.scheduler.ts 수정                                               │
     │ 4. map-image.service.spec.ts (테스트)                                       │
     │                                                                             │
     │ 구현하시겠습니까?                                                           │
     ╰─────────────────────────────────────────────────────────────────────────────╯

> - 지금 해당 부분이 없어도 실행하는데는 문제가 없지? 
- 이거 한 주기가 끝날 때마다 ios앱에서 히스토리 이미지로 저장 요청을 할 거 같은데, 이 경우에는 많은 유저들이 요청할 수 
있잖아. 그러면 이건 Queue를 써야할까? 

⏺ 좋은 질문입니다! 두 가지 모두 답변드리겠습니다.

  1. 지금 없어도 실행에 문제 없나요?

  네, 전혀 문제없습니다! ✅

  현재 상태:
  // API는 이미 구현되어 있음
  GET /conquest/my-map?periodId=xxx

  // 서비스 메서드도 존재
  async getMyMap(userId: string, periodId: string) {
    const periodUserMap = await this.periodUserMapRepository
      .findByPeriodAndUser(periodId, userId);

    if (!periodUserMap) {
      throw new NotFoundException("해당 기간의 지도 이미지를 찾을 수 없습니다.");
    }
    return periodUserMap; // ← 데이터만 없을 뿐!
  }

  지금 상태:
  - 사용자가 요청하면 → 404 에러 (정상 동작)
  - 테이블에 데이터만 없을 뿐, 앱이 터지거나 하지 않음

  ---
  2. 많은 유저 요청 시 Queue 필요한가요?

  현재 규모에서는 Queue 불필요합니다. 하지만 전략 선택이 필요해요!

  📊 두 가지 전략 비교

  전략 A: 배치 생성 (CLAUDE.md 원래 설계)

  // 주기 종료 시 스케줄러가 자동으로 모든 사용자 지도 생성
  @Cron('0 5 * * 1')
  async handlePeriodTransition() {
    // Step 2.5: 모든 사용자 지도 생성
    await this.conquestService.generateAllUserMapImages(currentPeriod.id);
    // 100명 × 200KB = 20MB, 약 3분 소요
  }

  장점:
  - ✅ 사용자 요청 시 즉시 응답 (이미지 이미 생성됨)
  - ✅ Queue 불필요
  - ✅ 간단한 아키텍처

  단점:
  - ❌ 히스토리 안 보는 사용자 것도 생성 (비용 낭비)
  - ❌ 100명 × 10주 = 1000개 이미지 (200MB)

  ---
  전략 B: 온디맨드 생성 (사용자 제안)

  // 사용자가 처음 요청할 때 생성
  GET /conquest/my-map?periodId=xxx

  async getMyMap(userId, periodId) {
    let map = await this.findExisting(periodId, userId);

    if (!map) {
      // 없으면 즉시 생성
      map = await this.generateUserMapImage(periodId, userId);
    }

    return map;
  }

  장점:
  - ✅ 실제 사용자만 생성 (비용 절감)
  - ✅ 스토리지 절약

  단점:
  - ❌ 첫 요청 시 5-10초 소요 (사용자 경험 나쁨)
  - ⚠️ 동시 요청 시 중복 생성 가능성

  ---
  🔍 Queue 필요 시점

  | 사용자 수    | 동시 요청 | Queue 필요? | 이유                 |
  |----------|-------|-----------|--------------------|
  | ~100명    | ~10명  | ❌ 불필요     | 서버가 충분히 처리 가능      |
  | 100-500명 | ~50명  | ⚠️ 고려     | 첫 요청 폭주 시 응답 느려짐   |
  | 500명+    | ~100명 | ✅ 필요      | Queue 없으면 서버 다운 가능 |

  ---
  💡 추천: 하이브리드 전략

  // 최선의 방법: 배치 생성 + 캐싱
  @Cron('0 5 * * 1')
  async handlePeriodTransition() {
    // 1. 상위 15명 기여자만 즉시 생성 (확정)
    const topContributors = await this.getTopContributors(periodId, 15);
    await this.generateMapImagesForUsers(periodId, topContributors);

    // 2. 나머지는 요청 시 생성 (lazy loading)
    // → 서비스 로직에서 체크
  }

  // API 요청 시
  async getMyMap(userId, periodId) {
    let map = await this.findExisting(periodId, userId);

    if (!map) {
      // 백그라운드 생성 (비동기)
      this.eventEmitter.emit('map.generation.requested', {userId, periodId});

      // 임시 응답 (프론트에서 로딩 표시)
      throw new HttpException({
        message: '지도 생성 중입니다. 잠시 후 다시 시도해주세요.',
        status: 'GENERATING'
      }, HttpStatus.ACCEPTED); // 202
    }

    return map;
  }

  장점:
  - ✅ 상위 기여자는 즉시 확인 가능
  - ✅ 나머지는 필요할 때만 생성
  - ✅ Queue 없이도 처리 가능 (Event Emitter 활용)
  - ✅ 비용 최적화

  ---
  📝 정리

  현재 규모 (100명)에서는:
  1. Queue 불필요 ✅
  2. 전략 A (배치 생성) 권장
    - 이유: 구현 간단, 사용자 경험 좋음, 비용도 감당 가능 (200MB)
  3. 나중에 500명+ 되면:
    - BullMQ + Redis Queue 도입
    - 또는 하이브리드 전략
</details>

<!-- 2025/11/04 작업 현황 end-->
