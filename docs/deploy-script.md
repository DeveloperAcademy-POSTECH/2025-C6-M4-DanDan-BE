### scripts/deploy.sh 설명서

- 목적: Blue-Green 무중단 배포를 오케스트레이션(인프라 기동→앱 빌드/기동→헬스→프록시 전환→퍼블릭 확인→구색상 종료)

핵심 단계

1. 프리체크: `.env` 존재 확인, `docker compose` 감지, 단일 실행 락(flock)
2. 네트워크 보장: `dandan-network` 없으면 생성
3. 인프라: `infra-compose.yml` up -d, SeaweedFS는 `.env` 플래그로 프로파일 가동
4. 색상 결정: `current_env` 기준으로 반대편을 신규 색상 선택
5. 앱 빌드/기동: 신규 색상 compose 파일로 build --pull → up -d
6. 내부 헬스: 컨테이너 내부 포트로 `/api/v1/health/docker` 재시도 확인
7. 프록시 전환: `app.conf` 업스트림 치환 → `nginx -t` → reload
8. 퍼블릭 헬스: `$PUBLIC_BASE_URL/$API_PREFIX/health` 재시도 확인
9. 구색상 종료: compose down 대신 컨테이너 단건 제거(`docker rm -f dandan-backend-<old>`)
10. 상태 갱신: `current_env` 갱신, 마지막 컨테이너 스냅샷 출력

주요 코드 의도

- retry 헬스체크: 일시 지연/스타트업 시간 고려한 견고한 확인
- 업스트림 치환 후 `nginx -t`: 설정 오류를 즉시 탐지해 안전하게 롤백 가능
- 단건 제거: compose 프로젝트 충돌/고아 컨테이너 경고 상황에서 신규 컨테이너 오제거 방지
- 디버그 출력: up 직후/완료 직전 컨테이너 표와 로그 일부를 남겨 장애 분석 용이
