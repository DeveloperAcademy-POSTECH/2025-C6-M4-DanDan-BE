# TypeORM Repository 가이드

> 이 문서는 프로젝트의 모든 Repository 파일들을 분석하고,
> 사용된 TypeORM 문법과 쿼리 패턴을 학습 목적으로 정리합니다.

## 목차

1. [Repository 패턴 개요](#1-repository-패턴-개요)
2. [모듈별 Repository 분석](#2-모듈별-repository-분석)
3. [TypeORM 문법 상세 가이드](#3-typeorm-문법-상세-가이드)
4. [쿼리 패턴별 실전 예제](#4-쿼리-패턴별-실전-예제)
5. [공식 레퍼런스 링크](#5-공식-레퍼런스-링크)

---

## 1. Repository 패턴 개요

### 1.1 Data Mapper 패턴

이 프로젝트는 TypeORM의 **Data Mapper 패턴**을 사용합니다.

```
┌─────────────────────────────────────────────────────────────┐
│  Controller Layer                                           │
│    - HTTP 요청/응답 처리                                     │
└─────────────────────────┬───────────────────────────────────┘
                          │ DTO
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Service Layer                                              │
│    - 비즈니스 로직 처리                                       │
└─────────────────────────┬───────────────────────────────────┘
                          │ Entity / VO
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Repository Layer  ← 이 문서의 범위                          │
│    - 데이터 접근 로직 캡슐화                                   │
│    - TypeORM 의존성 국한                                      │
└─────────────────────────┬───────────────────────────────────┘
                          │ SQL
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Database (PostgreSQL)                                      │
└─────────────────────────────────────────────────────────────┘
```

**Active Record vs Data Mapper:**

| 패턴 | 특징 | 예시 |
|-----|------|-----|
| Active Record | Entity가 직접 DB 메서드 보유 | `user.save()` |
| **Data Mapper** | 별도 Repository가 DB 접근 | `userRepository.save(user)` |

### 1.2 커스텀 Repository 구조

```typescript
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "@user/entity/user.entity";

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,  // TypeORM 기본 Repository 주입
  ) {}

  // 커스텀 메서드 정의
  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }
}
```

**구성 요소:**

| 요소 | 역할 |
|-----|------|
| `@Injectable()` | NestJS DI 컨테이너에 등록 |
| `@InjectRepository(Entity)` | TypeORM Repository 주입 |
| `Repository<Entity>` | TypeORM 기본 Repository 타입 |

### 1.3 프로젝트 Repository 목록

총 **13개**의 Repository가 있습니다:

| 모듈 | Repository | 파일 경로 |
|-----|-----------|----------|
| **User** | `UserRepository` | `src/user/repository/user.repository.ts` |
| **Auth** | `RefreshTokenRepository` | `src/auth/repository/refresh-token.repository.ts` |
| **Zone** | `ZoneRepository` | `src/zone/repository/zone.repository.ts` |
| **Conquest** | `ConquestPeriodRepository` | `src/conquest/repository/conquest-period.repository.ts` |
| | `TeamRepository` | `src/conquest/repository/team.repository.ts` |
| | `UserPeriodStatusRepository` | `src/conquest/repository/user-period-status.repository.ts` |
| | `ZoneTeamScoreRepository` | `src/conquest/repository/zone-team-score.repository.ts` |
| | `ZoneConquestStatusRepository` | `src/conquest/repository/zone-conquest-status.repository.ts` |
| | `RankSnapshotRepository` | `src/conquest/repository/rank-snapshot.repository.ts` |
| | `PeriodUserMapRepository` | `src/conquest/repository/period-user-map.repository.ts` |
| **Walk** | `WalkCompletionRepository` | `src/walk/repository/walk-completion.repository.ts` |
| | `DailyZoneCheckRepository` | `src/walk/repository/daily-zone-check.repository.ts` |
| **Score** | `ScoreAcquisitionRepository` | `src/score/repository/score-acquisition.repository.ts` |

---

## 2. 모듈별 Repository 분석

### 2.1 User 모듈

#### UserRepository

**파일:** `src/user/repository/user.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `create()` | `repo.create()`, `repo.save()` | 사용자 생성 |
| `findById()` | `repo.findOne({ where })` | ID로 조회 |
| `update()` | `repo.save()` | 사용자 업데이트 |
| `softDelete()` | `repo.softRemove()` | 소프트 삭제 |
| `findByNameLike()` | QueryBuilder + `ILIKE` | 이름 검색 |
| `incrementVictoryCount()` | QueryBuilder + `whereInIds` | 승리 횟수 증가 |

**핵심 코드 분석:**

```typescript
// 1. 엔티티 생성 + 저장
async create(data: CreateUserVO): Promise<User> {
  const user = this.repo.create({  // 엔티티 인스턴스 생성 (DB 저장 X)
    name: data.name,
    profileUrl: data.profileData?.profileUrl,
  });
  return this.repo.save(user);     // DB에 저장 (INSERT)
}

// 2. ILIKE를 사용한 부분 일치 검색
async findByNameLike(name: string, limit = 10): Promise<User[]> {
  return this.repo
    .createQueryBuilder("user")           // 별칭 "user" 지정
    .where("user.name ILIKE :name", { name: `%${name}%` })  // PostgreSQL ILIKE
    .limit(limit)
    .getMany();
}

// 3. 배치 업데이트 (여러 ID에 대해 한 번에)
async incrementVictoryCount(userIds: string[]): Promise<void> {
  await this.repo
    .createQueryBuilder()
    .update(User)
    .set({
      totalVictoryCount: () => "totalVictoryCount + 1",  // SQL 표현식
    })
    .whereInIds(userIds)  // WHERE id IN (...)
    .execute();
}
```

**왜 이렇게 작성했는가?**
- `ILIKE`: PostgreSQL 전용, 대소문자 구분 없는 검색
- `() => "expression"`: TypeORM에서 Raw SQL 표현식 사용
- `whereInIds()`: 여러 ID를 한 번에 처리 (N+1 방지)

---

#### RefreshTokenRepository

**파일:** `src/auth/repository/refresh-token.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `findByJti()` | `findOne({ relations })` | JTI로 토큰 조회 (User 포함) |
| `revokeAllByUserId()` | `repo.update()` | 모든 토큰 폐기 |
| `deleteExpired()` | QueryBuilder delete | 만료 토큰 삭제 |

**핵심 코드 분석:**

```typescript
// 1. relations으로 연관 엔티티 로드
async findByJti(jti: string): Promise<RefreshToken | null> {
  return this.repo.findOne({
    where: { jti },
    relations: ["user"],  // User 엔티티 JOIN해서 로드
  });
}

// 2. 조건부 일괄 업데이트
async revokeAllByUserId(userId: string): Promise<void> {
  await this.repo.update(
    { user: { id: userId }, revoked: false },  // WHERE 조건
    { revoked: true },                          // SET 값
  );
}

// 3. QueryBuilder로 조건부 삭제
async deleteExpired(): Promise<void> {
  await this.repo
    .createQueryBuilder()
    .delete()
    .from(RefreshToken)
    .where("expiresAt < :now", { now: new Date() })
    .execute();
}
```

---

### 2.2 Zone 모듈

#### ZoneRepository

**파일:** `src/zone/repository/zone.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `findAllOrderByZoneId()` | `repo.find({ order })` | 전체 구역 정렬 조회 |
| `findByZoneId()` | `repo.findOne({ where })` | ID로 구역 조회 |

**핵심 코드 분석:**

```typescript
// 정렬 옵션 사용
async findAllOrderByZoneId(): Promise<Zone[]> {
  return await this.repo.find({
    order: { id: "ASC" },  // ORDER BY id ASC
  });
}
```

---

### 2.3 Conquest 모듈

#### ConquestPeriodRepository

**파일:** `src/conquest/repository/conquest-period.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `findActivePeriod()` | `findOne({ where, order })` | 활성 기간 조회 |
| `findByIdWithWinningTeam()` | `findOne({ relations })` | 승리팀 포함 조회 |
| `findLastPeriod()` | `findOne({ order })` | 마지막 기간 조회 |
| `update()` | `repo.update()` | 기간 업데이트 |

**핵심 코드 분석:**

```typescript
// 1. Enum 값으로 조건 검색 + 정렬
async findActivePeriod(): Promise<ConquestPeriod | null> {
  return await this.repo.findOne({
    where: { status: ConquestPeriodStatus.ACTIVE },  // Enum 값
    order: { startDate: "DESC" },
  });
}

// 2. where 없이 order만으로 첫 번째 레코드 가져오기
async findLastPeriod(): Promise<ConquestPeriod | null> {
  return await this.repo.findOne({
    order: { weekIndex: "DESC" },  // 가장 큰 weekIndex
  });
}

// 3. Partial 업데이트
async update(periodId: string, data: Partial<ConquestPeriod>): Promise<void> {
  await this.repo.update({ id: periodId }, data);
}
```

---

#### UserPeriodStatusRepository (가장 복잡)

**파일:** `src/conquest/repository/user-period-status.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `findTeamRanking()` | `find({ order, take, skip })` | 팀 내 랭킹 (페이지네이션) |
| `getTeamMemberCounts()` | QueryBuilder + `groupBy` | 팀별 인원수 |
| `createMany()` | `repo.insert()` | 배치 삽입 |
| `calculateTeamRank()` | 복잡한 QueryBuilder | 동점자 처리 순위 |
| `getTeamAggregateStats()` | QueryBuilder + `SUM/AVG/COUNT` | 팀 통계 |

**핵심 코드 분석:**

```typescript
// 1. 다중 정렬 + 페이지네이션
async findTeamRanking(
  periodId: string,
  teamId: string,
  limit = 100,
  offset = 0,
): Promise<UserPeriodStatus[]> {
  return await this.repo.find({
    where: { periodId, teamId },
    relations: ["user", "team"],
    order: {
      totalScore: "DESC",         // 1차: 점수 내림차순
      firstAcquiredAt: "ASC",     // 2차: 첫 획득 시간 오름차순
      createdAt: "ASC",           // 3차: 생성일 오름차순
    },
    take: limit,   // LIMIT
    skip: offset,  // OFFSET
  });
}

// 2. GROUP BY로 팀별 집계
async getTeamMemberCounts(
  periodId: string,
): Promise<Array<{ teamId: string; count: number }>> {
  return await this.repo
    .createQueryBuilder("ups")
    .select('ups."teamId"', "teamId")     // 컬럼 선택
    .addSelect("COUNT(*)", "count")        // 집계 함수
    .where('ups."periodId" = :periodId', { periodId })
    .groupBy('ups."teamId"')               // GROUP BY
    .getRawMany();                         // Raw 결과 (엔티티 아님)
}

// 3. 배치 삽입 (효율적)
async createMany(
  data: Array<{ userId: string; periodId: string; teamId: string }>
): Promise<void> {
  const entities = data.map((item) => this.repo.create({...item}));
  await this.repo.insert(entities);  // INSERT ... VALUES (...), (...), ...
}

// 4. 동점자 처리 순위 계산 (복잡한 SQL 조건)
async calculateTeamRank(
  userId: string,
  periodId: string,
  teamId: string,
): Promise<number> {
  const userStatus = await this.repo.findOne({
    where: { userId, periodId },
    select: ["totalScore", "firstAcquiredAt", "createdAt"],
  });

  // 나보다 순위가 높은 사람의 수를 COUNT
  const query = this.repo
    .createQueryBuilder("ups")
    .select("COUNT(*)", "count")
    .where('ups."periodId" = :periodId', { periodId })
    .andWhere('ups."teamId" = :teamId', { teamId })
    .andWhere(
      `(
        ups."totalScore" > :myScore
        OR (
          ups."totalScore" = :myScore
          AND COALESCE(ups."firstAcquiredAt", ups."createdAt") < CAST(:myFirstAcquired AS timestamp)
        )
      )`,
      { myScore: userStatus.totalScore, myFirstAcquired: userStatus.firstAcquiredAt }
    );

  const result = await query.getRawOne<{ count: string }>();
  return Number(result?.count || 0) + 1;  // 순위 = 나보다 높은 사람 + 1
}

// 5. 여러 집계를 한 번에 (성능 최적화)
async getTeamAggregateStats(periodId: string, teamId: string) {
  const result = await this.repo
    .createQueryBuilder("ups")
    .select("COUNT(*)", "totalMembers")
    .addSelect('COALESCE(SUM(ups."totalScore"), 0)', "totalScore")
    .addSelect('COALESCE(ROUND(AVG(ups."totalScore")), 0)', "averageScore")
    .where('ups."periodId" = :periodId', { periodId })
    .andWhere('ups."teamId" = :teamId', { teamId })
    .getRawOne();

  return {
    totalMembers: Number(result?.totalMembers || 0),
    totalScore: Number(result?.totalScore || 0),
    averageScore: Number(result?.averageScore || 0),
  };
}
```

**왜 이렇게 작성했는가?**

1. **`insert()` vs `save()`**
   - `insert()`: 단일 INSERT 문으로 배치 처리 (빠름)
   - `save()`: 각 엔티티마다 별도 쿼리 (느림)

2. **`getRawOne()` vs `getOne()`**
   - `getRawOne()`: 집계 결과처럼 엔티티와 다른 형태일 때
   - `getOne()`: 엔티티 인스턴스가 필요할 때

3. **COALESCE 사용**
   - NULL 값 처리 (NULL + 숫자 = NULL 방지)

---

#### ZoneTeamScoreRepository

**파일:** `src/conquest/repository/zone-team-score.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `upsert()` | `repo.upsert()` | Insert 또는 Update |
| `deleteByPeriod()` | `repo.delete()` | 기간별 삭제 |

**핵심 코드 분석:**

```typescript
// Upsert (Insert or Update)
async upsert(data: {
  periodId: string;
  zoneId: number;
  teamId: string;
  totalScore: number;
}): Promise<void> {
  await this.repo.upsert(
    {
      periodId: data.periodId,
      zoneId: data.zoneId,
      teamId: data.teamId,
      totalScore: data.totalScore,
      updatedAt: new Date(),
    },
    ["periodId", "zoneId", "teamId"],  // Conflict 컬럼 (복합 유니크 키)
  );
}
```

**`upsert()` 동작:**
```sql
-- 생성되는 SQL (PostgreSQL)
INSERT INTO zone_team_score (periodId, zoneId, teamId, totalScore, updatedAt)
VALUES (...)
ON CONFLICT (periodId, zoneId, teamId)
DO UPDATE SET totalScore = EXCLUDED.totalScore, updatedAt = EXCLUDED.updatedAt
```

---

#### RankSnapshotRepository

**파일:** `src/conquest/repository/rank-snapshot.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `findUserHistoryPaginated()` | `leftJoinAndMapOne` | 커스텀 조인 + 페이지네이션 |
| `createMany()` | `repo.create()` + `repo.save()` | 배치 생성 |

**핵심 코드 분석:**

```typescript
// leftJoinAndMapOne: 엔티티에 정의되지 않은 관계도 매핑 가능
async findUserHistoryPaginated(
  userId: string,
  limit: number,
  offset: number,
): Promise<[RankSnapshot[], number]> {
  const queryBuilder = this.repo
    .createQueryBuilder("rs")
    .leftJoinAndSelect("rs.period", "period")  // 기존 관계
    .leftJoinAndSelect("rs.team", "team")      // 기존 관계
    .leftJoinAndMapOne(                         // 커스텀 매핑
      "rs.periodUserMap",                       // 매핑할 프로퍼티명
      "period_user_map",                        // 조인할 테이블
      "pum",                                    // 별칭
      "pum.periodId = rs.periodId AND pum.userId = rs.userId",  // 조인 조건
    )
    .where("rs.userId = :userId", { userId })
    .orderBy("rs.createdAt", "DESC")
    .skip(offset)
    .take(limit);

  return await queryBuilder.getManyAndCount();  // [결과, 총 개수] 반환
}
```

**`leftJoinAndMapOne` vs `leftJoinAndSelect`:**
- `leftJoinAndSelect`: Entity에 정의된 `@ManyToOne` 등 관계만 가능
- `leftJoinAndMapOne`: 런타임에 임의 프로퍼티로 매핑 가능

---

### 2.4 Walk 모듈

#### DailyZoneCheckRepository

**파일:** `src/walk/repository/daily-zone-check.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `upsertDailyCheck()` | 수동 조회 + 업데이트/생성 | 커스텀 Upsert |
| `deleteOldRecords()` | QueryBuilder delete | 오래된 기록 삭제 |

**핵심 코드 분석:**

```typescript
// 수동 Upsert 패턴 (더 세밀한 제어 가능)
async upsertDailyCheck(data: {
  userId: string;
  zoneId: number;
  checkDate: Date;
  isCompleted?: boolean;
}): Promise<DailyZoneCheck> {
  // 1. 기존 레코드 확인
  const existing = await this.findByUserZoneAndDate(
    data.userId, data.zoneId, data.checkDate
  );

  if (existing) {
    // 2a. 업데이트
    await this.repo.update(existing.id, {
      isCompleted: data.isCompleted ?? existing.isCompleted,
    });
    return (await this.findByUserZoneAndDate(...)) as DailyZoneCheck;
  }

  // 2b. 새 레코드 생성
  const newCheck = this.repo.create({...data});
  return await this.repo.save(newCheck);
}

// 조건부 삭제 + 영향받은 행 수 반환
async deleteOldRecords(beforeDate: Date): Promise<number> {
  const result = await this.repo
    .createQueryBuilder()
    .delete()
    .from(DailyZoneCheck)
    .where("checkDate < :beforeDate", { beforeDate })
    .execute();

  return result.affected || 0;  // 삭제된 행 수
}
```

---

### 2.5 Score 모듈

#### ScoreAcquisitionRepository

**파일:** `src/score/repository/score-acquisition.repository.ts`

**주요 메서드:**

| 메서드 | TypeORM 기능 | 목적 |
|-------|-------------|------|
| `countByUserPeriodAndDateRange()` | `Between` 연산자 | 날짜 범위 카운트 |
| `getUserDailyScore()` | QueryBuilder + `SUM` | 일일 점수 합계 |
| `getTotalDistanceByUserAndPeriod()` | `innerJoin` + `SUM` | 총 거리 계산 |
| `getTotalDistanceByUserAndPeriods()` | `IN` + `groupBy` | 배치 거리 조회 |

**핵심 코드 분석:**

```typescript
// 1. Between 연산자로 범위 조회
import { Between } from "typeorm";

async countByUserPeriodAndDateRange(
  userId: string,
  periodId: string,
  startDate: Date,
  endDate: Date,
): Promise<number> {
  return await this.repo.count({
    where: {
      userId,
      periodId,
      acquiredAt: Between(startDate, endDate),  // WHERE acquiredAt BETWEEN ... AND ...
    },
  });
}

// 2. SQL DATE 함수 + SUM
async getUserDailyScore(userId: string, date: Date): Promise<number> {
  const result = await this.repo
    .createQueryBuilder("sa")
    .select("COALESCE(SUM(sa.points), 0)", "totalPoints")
    .where("sa.userId = :userId", { userId })
    .andWhere("DATE(sa.acquiredAt) = DATE(:date)", { date })  // SQL DATE() 함수
    .getRawOne<{ totalPoints: string }>();

  return Number.parseInt(result?.totalPoints || "0", 10);
}

// 3. 다른 테이블 JOIN + 집계
async getTotalDistanceByUserAndPeriod(
  userId: string,
  periodId: string,
): Promise<number> {
  const result = await this.repo
    .createQueryBuilder("sa")
    .innerJoin("zone", "z", "z.id = sa.zoneId")  // zone 테이블 조인
    .select("COALESCE(SUM(z.distanceKm), 0)", "totalDistance")
    .where("sa.userId = :userId", { userId })
    .andWhere("sa.periodId = :periodId", { periodId })
    .andWhere("z.distanceKm IS NOT NULL")
    .getRawOne<{ totalDistance: string }>();

  return Number.parseFloat(result?.totalDistance || "0");
}

// 4. IN 연산자 + GROUP BY (배치 쿼리)
async getTotalDistanceByUserAndPeriods(
  userId: string,
  periodIds: string[],
): Promise<Map<string, number>> {
  const results = await this.repo
    .createQueryBuilder("sa")
    .innerJoin("zone", "z", "z.id = sa.zoneId")
    .select("sa.periodId", "periodId")
    .addSelect("COALESCE(SUM(z.distanceKm), 0)", "totalDistance")
    .where("sa.userId = :userId", { userId })
    .andWhere("sa.periodId IN (:...periodIds)", { periodIds })  // IN 연산자
    .andWhere("z.distanceKm IS NOT NULL")
    .groupBy("sa.periodId")
    .getRawMany<{ periodId: string; totalDistance: string }>();

  return new Map(
    results.map((r) => [r.periodId, Number.parseFloat(r.totalDistance) || 0])
  );
}
```

**왜 `Map`으로 반환하는가?**
- O(1) 조회 성능
- `periodIds` 순서와 무관하게 빠른 접근
- Service 레이어에서 `map.get(periodId)`로 간편하게 사용

---

## 3. TypeORM 문법 상세 가이드

### 3.1 Repository 기본 메서드

#### `create()`

```typescript
const user = this.repo.create({ name: "홍길동" });
```

| 항목 | 내용 |
|-----|------|
| **목적** | 엔티티 인스턴스 생성 (DB 저장 X) |
| **반환** | `Entity` |
| **사용처** | `UserRepository.create()` 등 모든 곳 |

**공식 문서:** https://typeorm.io/repository-api#repository-api

---

#### `save()`

```typescript
await this.repo.save(user);
await this.repo.save([user1, user2]);  // 배열도 가능
```

| 항목 | 내용 |
|-----|------|
| **목적** | 엔티티 저장 (INSERT 또는 UPDATE) |
| **동작** | ID 있으면 UPDATE, 없으면 INSERT |
| **반환** | 저장된 `Entity` (생성된 ID 포함) |

**주의:** 배열로 전달해도 각각 별도 쿼리 실행 (배치 아님)

---

#### `insert()`

```typescript
await this.repo.insert([entity1, entity2, entity3]);
```

| 항목 | 내용 |
|-----|------|
| **목적** | 배치 INSERT (한 번의 쿼리) |
| **반환** | `InsertResult` |
| **사용처** | `UserPeriodStatusRepository.createMany()` |

**`save()` vs `insert()` 성능 비교:**

| 메서드 | 100개 INSERT |
|-------|-------------|
| `save([...])` | 100개 쿼리 |
| `insert([...])` | 1개 쿼리 |

---

#### `update()`

```typescript
await this.repo.update(
  { userId, revoked: false },  // WHERE 조건
  { revoked: true }             // SET 값
);
```

| 항목 | 내용 |
|-----|------|
| **목적** | 조건에 맞는 레코드 업데이트 |
| **반환** | `UpdateResult` |
| **특징** | 엔티티 로드 없이 직접 UPDATE |

---

#### `delete()` / `softRemove()`

```typescript
// Hard Delete
await this.repo.delete({ periodId });

// Soft Delete
await this.repo.softRemove(user);
```

| 메서드 | 동작 |
|-------|------|
| `delete()` | 레코드 완전 삭제 |
| `softRemove()` | `deletedAt` 컬럼에 시간 기록 |

---

#### `upsert()`

```typescript
await this.repo.upsert(
  { periodId, zoneId, teamId, totalScore },
  ["periodId", "zoneId", "teamId"]  // Conflict 키
);
```

| 항목 | 내용 |
|-----|------|
| **목적** | INSERT or UPDATE (존재하면 업데이트) |
| **Conflict 키** | 유니크 제약 조건의 컬럼들 |
| **사용처** | `ZoneTeamScoreRepository.upsert()` |

---

#### `findOne()` / `find()`

```typescript
// 단일 조회
const user = await this.repo.findOne({
  where: { id },
  relations: ["profile"],
  order: { createdAt: "DESC" },
});

// 복수 조회
const users = await this.repo.find({
  where: { status: "active" },
  take: 10,
  skip: 0,
});
```

---

#### `count()`

```typescript
const count = await this.repo.count({
  where: { periodId, teamId },
});
```

---

### 3.2 Find Options

| 옵션 | 타입 | 설명 |
|-----|------|------|
| `where` | `object \| object[]` | 조건 필터링 |
| `relations` | `string[]` | 관계 로딩 |
| `order` | `{ column: "ASC" \| "DESC" }` | 정렬 |
| `take` | `number` | LIMIT |
| `skip` | `number` | OFFSET |
| `select` | `{ column: true }` | 특정 컬럼만 조회 |

**복잡한 예시:**

```typescript
await this.repo.find({
  where: { periodId, teamId },
  relations: ["user", "team"],
  order: {
    totalScore: "DESC",
    createdAt: "ASC",
  },
  take: 100,
  skip: 0,
  select: {
    id: true,
    totalScore: true,
    user: { id: true, name: true },
  },
});
```

---

### 3.3 Find 연산자

```typescript
import { Between, In, Like, ILike, IsNull, Not, LessThan, MoreThan } from "typeorm";

// Between: 범위
acquiredAt: Between(startDate, endDate)

// In: 여러 값 중 하나
status: In(["active", "pending"])

// Like: 패턴 매칭 (대소문자 구분)
name: Like(`%${keyword}%`)

// ILike: 패턴 매칭 (대소문자 무시, PostgreSQL)
name: ILike(`%${keyword}%`)

// IsNull: NULL 체크
deletedAt: IsNull()

// Not: 부정
status: Not("deleted")

// LessThan / MoreThan: 비교
createdAt: LessThan(new Date())
score: MoreThan(100)
```

---

### 3.4 QueryBuilder

#### 기본 구조

```typescript
this.repo
  .createQueryBuilder("alias")   // 1. 시작
  .select(...)                   // 2. SELECT
  .where(...)                    // 3. WHERE
  .andWhere(...)
  .leftJoinAndSelect(...)        // 4. JOIN
  .groupBy(...)                  // 5. GROUP BY
  .orderBy(...)                  // 6. ORDER BY
  .skip(...)                     // 7. OFFSET
  .take(...)                     // 8. LIMIT
  .getMany();                    // 9. 실행
```

#### SELECT 유형

```typescript
// 엔티티 조회
.select("user")                         // SELECT user.*
.addSelect("user.name")                 // SELECT ..., user.name

// Raw SQL
.select("COUNT(*)", "count")            // SELECT COUNT(*) AS count
.addSelect("SUM(score)", "total")       // SELECT ..., SUM(score) AS total
```

#### WHERE 조건

```typescript
// 기본
.where("user.id = :id", { id: "123" })

// AND
.andWhere("user.status = :status", { status: "active" })

// OR
.orWhere("user.role = :role", { role: "admin" })

// IN
.where("id IN (:...ids)", { ids: ["1", "2", "3"] })
.whereInIds(["1", "2", "3"])

// Raw SQL 조건
.andWhere(`(
  score > :threshold
  OR (score = :threshold AND createdAt < :date)
)`, { threshold: 100, date: new Date() })
```

#### JOIN

```typescript
// 관계 기반 (Entity에 정의된 관계)
.leftJoinAndSelect("user.profile", "profile")
.innerJoinAndSelect("user.posts", "posts")

// 커스텀 조인 (테이블 직접 지정)
.leftJoin("profile", "p", "p.userId = user.id")
.innerJoin("zone", "z", "z.id = sa.zoneId")

// 매핑 조인 (엔티티에 없는 프로퍼티로)
.leftJoinAndMapOne("rs.periodUserMap", "period_user_map", "pum", "pum.periodId = rs.periodId")
```

#### 결과 가져오기

| 메서드 | 반환 타입 | 용도 |
|-------|----------|------|
| `getOne()` | `Entity \| null` | 단일 엔티티 |
| `getOneOrFail()` | `Entity` | 없으면 에러 |
| `getMany()` | `Entity[]` | 복수 엔티티 |
| `getManyAndCount()` | `[Entity[], number]` | 결과 + 총 개수 |
| `getRawOne()` | `object \| undefined` | Raw 단일 결과 |
| `getRawMany()` | `object[]` | Raw 복수 결과 |
| `execute()` | `InsertResult \| UpdateResult \| DeleteResult` | DML 실행 |

---

## 4. 쿼리 패턴별 실전 예제

### 4.1 단순 CRUD

```typescript
// Create
const user = this.repo.create({ name: "홍길동" });
await this.repo.save(user);

// Read
const user = await this.repo.findOne({ where: { id } });

// Update
user.name = "김철수";
await this.repo.save(user);

// Delete
await this.repo.delete({ id });
```

### 4.2 페이지네이션

```typescript
async findPaginated(page: number, limit: number) {
  const [items, total] = await this.repo.findAndCount({
    order: { createdAt: "DESC" },
    take: limit,
    skip: (page - 1) * limit,
  });

  return {
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}
```

### 4.3 집계 쿼리

```typescript
// 단일 집계
const { totalScore } = await this.repo
  .createQueryBuilder("ups")
  .select("SUM(ups.totalScore)", "totalScore")
  .where("ups.teamId = :teamId", { teamId })
  .getRawOne();

// 그룹별 집계
const stats = await this.repo
  .createQueryBuilder("ups")
  .select("ups.teamId", "teamId")
  .addSelect("COUNT(*)", "memberCount")
  .addSelect("AVG(ups.totalScore)", "avgScore")
  .groupBy("ups.teamId")
  .getRawMany();
```

### 4.4 Upsert 패턴

```typescript
// TypeORM 내장 upsert
await this.repo.upsert(
  { periodId, zoneId, teamId, totalScore },
  ["periodId", "zoneId", "teamId"]
);

// 수동 upsert (더 세밀한 제어)
const existing = await this.repo.findOne({ where: {...} });
if (existing) {
  await this.repo.update(existing.id, newData);
} else {
  await this.repo.save(this.repo.create(newData));
}
```

### 4.5 배치 처리

```typescript
// 배치 INSERT
const entities = data.map(d => this.repo.create(d));
await this.repo.insert(entities);

// 배치 UPDATE
await this.repo
  .createQueryBuilder()
  .update(User)
  .set({ totalVictoryCount: () => "totalVictoryCount + 1" })
  .whereInIds(userIds)
  .execute();
```

### 4.6 복잡한 조건 (동점자 순위)

```typescript
// 순위 계산: 나보다 높은 사람 COUNT + 1
const higherRankCount = await this.repo
  .createQueryBuilder("ups")
  .select("COUNT(*)")
  .where("ups.periodId = :periodId", { periodId })
  .andWhere(`(
    ups.totalScore > :myScore
    OR (
      ups.totalScore = :myScore
      AND ups.createdAt < :myCreatedAt
    )
  )`, { myScore, myCreatedAt })
  .getRawOne();

const rank = Number(higherRankCount.count) + 1;
```

---

## 5. 공식 레퍼런스 링크

### TypeORM 공식 문서

| 주제 | URL |
|-----|-----|
| **시작하기** | https://typeorm.io/data-source |
| **Entity** | https://typeorm.io/entities |
| **Relations** | https://typeorm.io/relations |
| **Repository API** | https://typeorm.io/repository-api |
| **Find Options** | https://typeorm.io/find-options |
| **QueryBuilder** | https://typeorm.io/select-query-builder |
| **Insert QueryBuilder** | https://typeorm.io/insert-query-builder |
| **Update QueryBuilder** | https://typeorm.io/update-query-builder |
| **Delete QueryBuilder** | https://typeorm.io/delete-query-builder |
| **Transactions** | https://typeorm.io/transactions |
| **Migrations** | https://typeorm.io/migrations |

### NestJS TypeORM 통합

| 주제 | URL |
|-----|-----|
| **NestJS TypeORM 모듈** | https://docs.nestjs.com/techniques/database |
| **Repository 주입** | https://docs.nestjs.com/techniques/database#repository-pattern |

### PostgreSQL 함수 (TypeORM에서 사용)

| 함수 | 용도 |
|-----|------|
| `COALESCE(a, b)` | NULL이면 b 반환 |
| `DATE(timestamp)` | 날짜만 추출 |
| `CAST(x AS type)` | 타입 변환 |
| `ILIKE` | 대소문자 무시 패턴 매칭 |

---

## 변경 이력

| 날짜 | 변경 내용 | 작성자 |
|-----|----------|-------|
| 2024-XX-XX | 최초 작성 | Claude |
