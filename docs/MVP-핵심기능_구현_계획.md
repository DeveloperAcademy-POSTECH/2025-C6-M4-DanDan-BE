MVP 필수 작업 구현 계획

 📋 전체 개요

우선순위:
  1. 🥇 Conquest API (10개 API)
2. 🥈 Redis 캐싱 구현
3. 🥉 배치 작업 스케줄러 (4개 Cron Job)
4. 4️⃣ 인프라 설정 (나중에

---
 🥇 1순위: Conquest API 구현

Phase 1.1: 기본 API (2개) - 15분

목표: 기존 TODO 수정

1. GET /conquest/teams - 팀 목록 조회
- ConquestService.getAllTeams() 구현 (repository 호출만)
- TeamResponseDto 생성
- Controller 수정
2. GET /conquest/current-period - 현재 Period 조회
- getCurrentPeriod() 이미 있음 (서비스 호출만)
- CurrentPeriodResponseDto 생성
- Controller 수정

Phase 1.2: Zone Conquest Status API (2개) - 45분

목표: 지도 렌더링용 구역 점령 상태

3. GET /conquest/zones/status - 전체 구역 상태
- ConquestService.getZonesConquestStatus() 구현
- ZoneService import (구역 정보)
- ZoneConquestStatusResponseDto 생성
- N+1 방지 (JOIN 사용)
4. GET /conquest/zones/:zoneId/status - 특정 구역 상세
- ConquestService.getZoneConquestDetail() 구현
- ZoneDetailStatusResponseDto 생성

Phase 1.3: Ranking APIs (3개) - 60분

목표: 랭킹 시스템 (캐싱은 2순위에서)

5. GET /conquest/rankings/team - 팀 랭킹
- ConquestService.getTeamRanking() 구현
- Repository method 이미 있음
- TeamRankingResponseDto 생성
- JWT Guard 적용
6. GET /conquest/rankings/overall - 전체 랭킹
- ConquestService.getOverallRanking() 구현
- OverallRankingResponseDto 생성
7. GET /conquest/rankings/my-rank - 내 순위
- ConquestService.getMyRanking() 구현
- UserPeriodStatusRepository에 rank 계산 메서드 추가
- MyRankingResponseDto 생성

Phase 1.4: User History & Map (2개) - 45분

8. GET /users/:userId/conquest-history - 히스토리
- UserModule로 이동 (또는 ConquestModule에서)
- ConquestService.getUserConquestHistory() 구현
- RankSnapshot + 현재 Period 조회
- UserConquestHistoryResponseDto 생성
9. GET /conquest/my-map - 개인 지도
- ConquestService.getUserPeriodMap() 구현
- PeriodUserMapRepository.findByUserAndPeriod() 추가
- PeriodUserMapResponseDto 생성

Phase 1.5: Team Statistics (1개) - 30분

10. GET /conquest/teams/:teamId/stats - 팀 통계
- ConquestService.getTeamStatistics() 구현
- 팀원 수, 총점, 점령 구역 계산
- TeamStatisticsResponseDto 생성

1순위 총 소요시간: 약 3.5시간

---
 🥈 2순위: Redis 캐싱 구현

Phase 2.1: Cache Service 기반 (45분)

1. RedisCacheService 생성 (common/service/redis-cache.service.ts)
- getKey() - 캐시 키 생성
- getTTL() - TTL 관리 (ranking: 5분, zone_status: 1분)
- get/set/del - 기본 캐시 작업
- invalidateRankings() - 패턴 삭제
- invalidateZoneStatus() - 패턴 삭제

Phase 2.2: Event Listener (45분)

2. ConquestEventListener 생성 (conquest/listener/conquest-event.listener.ts)
- @OnEvent('score.acquired') 핸들러
- 캐시 무효화 (ranking, zone_status, user_stats)
- zone_conquest_status 테이블 업데이트
- Leading team 판단 로직

Phase 2.3: Ranking API에 캐싱 적용 (30분)

3. RankingService 생성 (conquest/service/ranking.service.ts)
- getTeamRanking() - Cache-Aside 패턴
1. Redis 확인
2. 없으면 DB 조회
3. Redis 저장 (5분 TTL)
- getOverallRanking() - 동일 패턴
- getUserRank() - 동일 패턴
4. ConquestService 수정
- RankingService 주입
- 기존 랭킹 메서드에서 RankingService 호출

Phase 2.4: Zone Status API에 캐싱 적용 (30분)

5. getZonesConquestStatus() 수정
- Cache-Aside 패턴 적용
- 캐시 키: conquest:zone_status:{periodId}:all
- TTL: 1분
6. getZoneConquestDetail() 수정
- 캐시 키: conquest:zone_status:{periodId}:{zoneId}
- TTL: 1분

2순위 총 소요시간: 약 2.5시간

---
 🥉 3순위: 배치 작업 스케줄러

Phase 3.1: Setup (30분)

1. @nestjs/schedule 설치
pnpm add @nestjs/schedule
2. ScheduleModule 등록 (app.module.ts)
ScheduleModule.forRoot()
3. DistributedLockService 생성 (common/service/distributed-lock.service.ts)
- Redis 기반 분산 락
- acquireLock(key, ttl)
- releaseLock(key)

Phase 3.2: Period Transition 서비스 메서드 (90분)

4. ConquestPeriodRepository
- completePeriod(periodId)
- determineWinner(periodId)
- startNewPeriod()
- getNextMonday() - 헬퍼
5. PeriodUserMapRepository
- generateAllUserMapImages(periodId)
- generateUserMapImage(userId, periodId)
- renderUserMapImage() - 이미지 생성 (기본 구현)
6. RankSnapshotRepository
- createRankingSnapshot(periodId)
7. UserPeriodStatusRepository
- assignTeamsToAllUsers(periodId)
- shuffle() - Fisher-Yates 알고리즘

Phase 3.3: Scheduler 구현 (60분)

8. ConquestScheduler 생성 (conquest/scheduler/conquest.scheduler.ts)

8. Job 1: Period Transition (Monday 05:00)
@Cron('0 5 * * 1')
async transitionPeriod()
- 분산 락 획득 (10분 TTL)
- completePeriod()
- generateTeamMapImages()
- createSnapshot()
- startNewPeriod()
- assignTeamsToAllUsers()
- 에러 처리 & 로깅

Job 2: Sync Aggregation (Every hour)
@Cron('0 * * * *')
async syncAggregationTables()
- syncZoneTeamScores()
- syncZoneConquestStatus()

Job 3: Cache Warming (Every 5 min)
@Cron('*/5 * * * *')
async warmUpRankingCache()
- 모든 팀 랭킹 pre-fetch
- Redis 저장

Job 4: Daily Cleanup (00:05)
@Cron('5 0 * * *')
async cleanupDailyData()
- daily_zone_check 어제 데이터 삭제

Phase 3.4: Aggregation Sync 구현 (45분)

9. ZoneTeamScoreRepository
- syncZoneTeamScores(periodId)
- score_acquisition에서 재계산
10. ZoneConquestStatusRepository
- syncZoneConquestStatus(periodId)
- zone_team_score 기반 업데이트
11. DailyZoneCheckRepository
- cleanupOldRecords(beforeDate)

3순위 총 소요시간: 약 4시간

---
 📦 파일 구조

apps/Ch6-DANDAN-BE/src/
 ├── common/
 │   └── service/
 │       ├── redis-cache.service.ts       [NEW - Phase 2.1]
│       └── distributed-lock.service.ts  [NEW - Phase 3.1]
├── conquest/
 │   ├── controller/
 │   │   └── conquest.controller.ts       [MODIFY - Phase 1]
│   ├── service/
 │   │   ├── conquest.service.ts          [MODIFY - Phase 1]
│   │   └── ranking.service.ts           [NEW - Phase 2.3]
│   ├── listener/
 │   │   └── conquest-event.listener.ts   [NEW - Phase 2.2]
│   ├── scheduler/
 │   │   └── conquest.scheduler.ts        [NEW - Phase 3.3]
│   ├── dto/
 │   │   ├── current-period-response.dto.ts        [NEW]
 │   │   ├── team-response.dto.ts                  [NEW]
 │   │   ├── zone-conquest-status-response.dto.ts  [NEW]
 │   │   ├── team-ranking-response.dto.ts          [NEW]
 │   │   ├── overall-ranking-response.dto.ts       [NEW]
 │   │   ├── my-ranking-response.dto.ts            [NEW]
 │   │   ├── user-conquest-history-response.dto.ts [NEW]
 │   │   ├── team-statistics-response.dto.ts       [NEW]
 │   │   └── period-user-map-response.dto.ts       [NEW]
 │   └── repository/
 │       ├── period-user-map.repository.ts         [MODIFY - Phase 3.2]
│       ├── rank-snapshot.repository.ts           [MODIFY - Phase 3.2]
│       ├── user-period-status.repository.ts      [MODIFY - Phase 1,3]
│       ├── zone-team-score.repository.ts         [MODIFY - Phase 3.4]
│       └── zone-conquest-status.repository.ts    [MODIFY - Phase 3.4]

---
 ⚠️ 주의사항

1. N+1 쿼리 방지: 모든 랭킹 쿼리에 JOIN/relations 사용
2. JWT Guard: 모든 사용자별 API에 @UseGuards(JwtAuthGuard) 적용
3. 분산 락: Period Transition에 필수 적용 (중복 실행 방지)
4. 에러 처리: 모든 배치 작업에 try-catch + 로깅
5. 트랜잭션: Period Transition 각 단계별 트랜잭션 처리
6. Biome 검사: 각 Phase 완료 시마다 실행

---
 🎯 각 순위별 완료 기준

1순위 완료:

  - ✅ 10개 API 모두 동작
- ✅ Swagger 문서 생성
- ✅ Biome 검사 통과
- ✅ 기본 에러 처리

2순위 완료:

  - ✅ Redis 캐싱 동작
- ✅ score.acquired 이벤트 → 캐시 무효화
- ✅ 캐시 Hit 시 1-5ms 응답
- ✅ 캐시 Miss 시 DB 조회 → 캐시 저장

3순위 완료:

  - ✅ 4개 Cron Job 동작
- ✅ Period Transition 테스트 완료
- ✅ 분산 락 동작 확인
- ✅ 에러 발생 시 로깅 & 알림
