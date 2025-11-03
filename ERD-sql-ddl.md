<!-- project 데이터베이스 설계 start-->

# PostgresSQL DDL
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

<!-- project 데이터베이스 설계 end-->
