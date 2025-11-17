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
- **Period**: 1 week cycle (starts every Monday 00:00)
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

  // Every Monday 00:00 - Period transition
  @Cron('0 0 * * 1')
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

## References

- [NestJS Documentation](https://docs.nestjs.com/)
- [Nx Documentation](https://nx.dev/)
- [TypeORM Guide](https://typeorm.io/)
- [PostgreSQL Performance](https://www.postgresql.org/docs/current/performance-tips.html)
- [Redis Patterns](https://redis.io/docs/manual/patterns/)
- [Docker Multi-stage Builds](https://docs.docker.com/develop/develop-images/multistage-build/)
```
