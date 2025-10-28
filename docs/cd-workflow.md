### .github/workflows/cd.yml 설명서

- 목적: CI 성공 이벤트(repository_dispatch: ci-success) 수신 후, 운영 서버(self-hosted runner)에서 안전하게 Blue-Green 배포를 수행

구성 요약

- 러너 환경 검증: docker/compose/rsync 사용 가능 여부 확인
- .env 생성: GitHub vars/secrets로 운영 환경 구성(민감값 마스킹 포함)
- 필수 값 검증: 누락 시 워크플로우 실패로 빠르게 중단
- rsync 동기화: 레포 소스 → 서버 배포 디렉터리(노드 모듈 등 제외)
- 배포 스크립트: `scripts/deploy.sh` 실행(표준출력은 로그 파일로 저장)
- 로그 업로드: GitHub 아티팩트로 보관(서버에도 보존)
- 사후 검증: 컨테이너 상태, nginx 설정 유효성, 퍼블릭 헬스 재확인

주요 코드 의도

- repository_dispatch: CI와 CD 분리. CI가 빌드 성공 시 이 워크플로우만 깨끗이 실행
- add-mask: 비밀값이 로그에 노출되지 않도록 2차 방어
- check_empty: vars/secrets 필수 유효성 전검사. 불완전 구성으로 인한 불필요한 배포 방지
- rsync: 서버에 필요한 파일만 동기화하고, 스크립트 실행 권한 부여
- tee 로그: 서버 경로 `logs/deployment_*.log`로 저장하여 사후 문제 분석 용이
- Post-deployment Verification: 활성 색상 컨테이너 확인 → nginx -t 재시도 루프 → 퍼블릭 헬스 재시도 루프. 배포 후 1차 안정성 장치
