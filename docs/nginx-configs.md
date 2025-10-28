### Nginx 설정 설명서 (`docker/nginx/nginx.conf`, `docker/nginx/conf.d/app.conf`)

목적

- 리버스 프록시로 외부 트래픽을 활성 색상 앱으로 전달, SSL 종단 및 성능/보안 기본값 적용

구성 요약

- `nginx.conf`

  - 로그 포맷, gzip, 타임아웃/버퍼, client_max_body_size 등 글로벌 설정
  - `include /etc/nginx/conf.d/*.conf;`로 가상호스트 분리

- `conf.d/app.conf`
  - upstream `api_upstream`에 `dandan-backend-<color>:3000` 지정(전환 대상)
  - 80 포트는 443(8443로 포워딩된 SSL) 리다이렉트
  - 443 ssl http2 서버: 인증서 경로 마운트, proxy_pass 헤더 보강, `/api/v1/health` 패스스루

의도/주의사항

- 업스트림 전환은 문자열 치환으로 원자적이고 단순하게 수행
- SSL 인증서는 도메인(SAN)에 맞춰 발급/갱신, apex/www 혼용 시 SAN 모두 포함 권장
- `nginx -t`로 설정 검증 후 reload, 실패 시 즉시 중단
