### docker/\*.yml 설명서

목적

- 인프라/프록시/앱을 분리해 Blue-Green 전환과 운영 격리를 단순화

파일별 요약

- `docker/infra-compose.yml`

  - Postgres: 내부 네트워크 전용, 볼륨 영속화, `pg_isready` 헬스
  - Redis: requirepass 적용, AOF, 헬스
  - SeaweedFS: `.env` 플래그로 profiles: seaweed 에서만 기동, s3 호환 엔드포인트 제공

- `docker/nginx-compose.yml`

  - 8080→80, 8443→443 포트 매핑
  - `nginx.conf`, `conf.d/` 마운트, 인증서(호스트 경로) 마운트
  - `nginx -t` 기준 헬스체크

- `docker/blue-compose.yml`, `docker/green-compose.yml`
  - 동일 Dockerfile로 앱 이미지를 빌드/기동
  - 컨테이너명 고정(`dandan-backend-blue`, `dandan-backend-green`)
  - 내부 헬스: `wget http://127.0.0.1:3000/api/v1/health/docker`
  - external 네트워크 `dandan-network` 연결

주요 코드 의도

- external 네트워크: Nginx와 앱/인프라가 이름 기반으로 통신(DNS)
- 컨테이너명 고정: 업스트림 전환/정리 로직 단순화
- profiles: 선택적 인프라 기동으로 환경별 구성 유연성 확보
