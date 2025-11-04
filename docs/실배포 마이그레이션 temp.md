🎯 핵심 요약

사용자의 이해 (❌ 불완전):

1. pnpm run migration:gen [마이그레이션 이름] → 파일 생성
2. github main 브랜치에 푸쉬 → CI/CD 배포
3. CD 단계에서 실행되지 않은 마이그레이션 실행

✅ 올바른 완전한 워크플로우:

1. Entity 수정
2. pnpm migration:gen [이름] → 파일 생성
3. 🔴 pnpm migration:run (로컬 테스트!) ← 빠뜨린 단계!
4. 🔴 pnpm serve:dev (앱 테스트!) ← 빠뜨린 단계!
5. 🔴 API 테스트 (curl/Postman) ← 빠뜨린 단계!
6. 🔴 pnpm migration:revert (롤백 테스트!) ← 빠뜨린 단계!
7. 🔴 pnpm migration:run (재적용) ← 빠뜨린 단계!
8. git push → CI/CD 배포
9. CD 단계에서 자동 실행

  ---
🔴 왜 로컬 테스트가 필수인가?

로컬 테스트를 생략하면:

❌ 프로덕션이 테스트 환경이 됨
❌ 실패 시 서비스 다운타임 발생
❌ 고객에게 직접 영향
❌ 긴급 롤백 필요
❌ 스트레스 증가 😰

로컬 테스트를 하면:

✅ 모든 문제를 로컬에서 발견
✅ 프로덕션 안정성 보장
✅ 자신감 있는 배포
✅ 평화로운 마음 😌

  ---
💡 간단한 예시

❌ 잘못된 방식 (사용자의 현재 방식):

# 개발 PC
vim user.entity.ts                    # email 필드 추가
pnpm migration:gen AddUserEmail       # Migration 파일 생성
git push                              # 바로 푸쉬! ← 위험!

# 프로덕션 (GitHub Actions)
NODE_ENV=production pnpm migration:run:prod
# ❌ 에러 발생! "column email already exists"
# 💥 서비스 다운! 긴급 대응 필요!

✅ 올바른 방식:

# 개발 PC
vim user.entity.ts                    # email 필드 추가
pnpm migration:gen AddUserEmail       # Migration 파일 생성

# 🔴 로컬 테스트 (이 부분이 핵심!)
pnpm migration:run                    # 로컬 DB에 실행
# ✅ 성공!

pnpm serve:dev                        # 앱 실행
# ✅ 정상 작동!

curl localhost:3000/api/users/me     # API 테스트
# ✅ email 필드 포함됨!

pnpm migration:revert                 # 롤백 테스트
# ✅ 롤백 성공!

pnpm migration:run                    # 재적용
# ✅ 재적용 성공!

git push                              # 안심하고 푸쉬

# 프로덕션 (GitHub Actions)
NODE_ENV=production pnpm migration:run:prod
# ✅ 문제없이 실행!
# ✅ 서비스 정상!

  ---
📋 지금 할 일

현재 프로덕션에서 "relation user already exists" 에러가 발생한 상황입니다.

Option A로 해결하기로 했으니:

──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
Ready to code?

Here is Claude's plan:
╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌
프로덕션 Migration 문제 해결 및 올바른 워크플로우 적용

🎯 현재 상황

- 프로덕션에서 Migration 에러: "relation user already exists"
- migrations 테이블에 InitialSchema 기록 없음
- 실제 테이블은 존재하는 불일치 상태

📋 해결 계획 (Option A)

1단계: 프로덕션 서버 접속

ssh brandnew@singyupark.cloud

2단계: migrations 테이블 상태 확인

docker exec dandan-postgres psql -U prod-dandan -d pohang-forerail \
-c "SELECT * FROM migrations ORDER BY timestamp;"

3단계: InitialSchema 기록 추가

docker exec dandan-postgres psql -U prod-dandan -d pohang-forerail \
-c "INSERT INTO migrations (timestamp, name) VALUES (1762138837212, 'InitialSchema1762138837212');"

4단계: 확인

docker exec dandan-postgres psql -U prod-dandan -d pohang-forerail \
-c "SELECT * FROM migrations ORDER BY timestamp;"

예상 출력:
id |   timestamp   |            name
----+---------------+-----------------------------
1 | 1762138837212 | InitialSchema1762138837212
(1 row)

5단계: GitHub Actions 워크플로우 재실행

- GitHub에서 마지막 실패한 workflow 재실행
- 또는 새로운 커밋 푸쉬

6단계: 배포 성공 확인

✅ Start Infrastructure Services
✅ Build Migration Image
✅ Run Database Migrations (InitialSchema 스킵됨)
✅ Run Database Seeders
✅ Run Blue-Green Deployment

📚 앞으로의 올바른 Migration 워크플로우

로컬 개발 (필수 단계들)

1. Entity 수정 (예: email 필드 추가)
2. pnpm migration:gen AddUserEmail (Migration 파일 생성)
3. 🔴 pnpm migration:run (로컬 실행) ← 필수!
4. 🔴 pnpm serve:dev (앱 테스트) ← 필수!
5. 🔴 curl localhost:3000/api/test (API 테스트) ← 필수!
6. 🔴 pnpm migration:revert (롤백 테스트) ← 필수!
7. 🔴 pnpm migration:run (재적용 확인) ← 필수!
8. git commit && git push (안심하고 배포)

CI/CD (자동)

9. DB 백업 (자동)
10. Migration 실행 (자동)
11. Blue-Green 배포 (자동)

⚠️ 중요 포인트

절대 하지 말 것:

❌ Migration 파일 생성 후 바로 푸쉬
❌ 로컬 테스트 생략
❌ 프로덕션을 테스트 환경으로 사용

반드시 할 것:

✅ 로컬에서 Migration 실행 및 테스트
✅ 애플리케이션 정상 작동 확인
✅ 롤백 가능성 검증
✅ 문제없음을 확인한 후에만 푸쉬

🚀 작업 순서

1. 즉시: 프로덕션 서버에서 Option A 실행 (Migration 기록 추가)
2. 다음 배포부터: 로컬 테스트 단계 반드시 포함
3. 문서화: CLAUDE.md에 Migration 워크플로우 추가 (선택사항)
