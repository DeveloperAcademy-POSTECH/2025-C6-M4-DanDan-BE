# Nginx 설정 상세 가이드

> 이 문서는 `docker/nginx/` 폴더의 Nginx 설정 파일들을 학습 목적으로 상세히 분석합니다.
> 각 디렉티브의 문법, 목적, 공식 레퍼런스를 포함합니다.

## 목차

1. [Nginx 기본 개념](#1-nginx-기본-개념)
2. [nginx.conf 상세 분석](#2-nginxconf-상세-분석)
3. [app.conf 상세 분석](#3-appconf-상세-분석)
4. [실용 예제](#4-실용-예제)
5. [공식 레퍼런스 링크 모음](#5-공식-레퍼런스-링크-모음)

---

## 1. Nginx 기본 개념

### 1.1 Nginx란?

Nginx(엔진엑스)는 다음 역할을 수행하는 고성능 소프트웨어입니다:

| 역할 | 설명 |
|-----|------|
| **웹 서버** | 정적 파일(HTML, CSS, JS, 이미지) 직접 서빙 |
| **리버스 프록시** | 클라이언트 요청을 백엔드 서버로 전달 |
| **로드 밸런서** | 여러 백엔드 서버에 트래픽 분산 |
| **SSL 종단점** | HTTPS 암호화/복호화 처리 |
| **캐시 서버** | 응답을 캐싱하여 성능 향상 |

**이 프로젝트에서의 역할:**
- SSL Termination (HTTPS 처리)
- 리버스 프록시 (NestJS 백엔드로 요청 전달)
- Blue-Green 배포를 위한 업스트림 전환
- 정적 미디어 파일 캐싱 (SeaweedFS 프록시)

### 1.2 설정 파일 구조

Nginx 설정은 **컨텍스트(Context)**라는 계층 구조로 이루어집니다:

```
┌─────────────────────────────────────────────────────────────┐
│  Main Context (최상위)                                       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  user, worker_processes, error_log, pid               │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  events { }                                           │  │
│  │    └── worker_connections                             │  │
│  └───────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  http { }                                             │  │
│  │    ├── 전역 HTTP 설정 (gzip, proxy_*, client_* 등)    │  │
│  │    │                                                  │  │
│  │    ├── upstream { }  ← 백엔드 서버 그룹 정의          │  │
│  │    │                                                  │  │
│  │    └── server { }    ← 가상 호스트                    │  │
│  │          ├── listen, server_name, ssl_*               │  │
│  │          │                                            │  │
│  │          └── location { }  ← URL 경로별 처리          │  │
│  │                └── proxy_pass, return, etc.           │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 디렉티브와 블록

**디렉티브(Directive)**: Nginx 설정의 기본 단위

```nginx
# 단순 디렉티브: 이름 값; (세미콜론으로 끝남)
worker_processes auto;
client_max_body_size 50m;

# 블록 디렉티브: 이름 { } (중괄호로 감쌈)
events {
    worker_connections 1024;
}

server {
    listen 80;
    location / {
        proxy_pass http://backend;
    }
}
```

### 1.4 설정 파일 분리

```
/etc/nginx/
├── nginx.conf              # 메인 설정 (전역 설정)
├── mime.types              # MIME 타입 정의
└── conf.d/                 # 추가 설정 디렉토리
    └── app.conf            # 서버/upstream 설정
```

`nginx.conf`의 `include /etc/nginx/conf.d/*.conf;`가 추가 파일들을 로드합니다.

---

## 2. nginx.conf 상세 분석

파일 위치: `docker/nginx/nginx.conf`

### 2.1 Core 컨텍스트 (최상위)

#### `user`

```nginx
user  nginx;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `user user [group];` |
| **기본값** | `nobody nobody` |
| **컨텍스트** | main |
| **목적** | Nginx 워커 프로세스의 실행 사용자/그룹 지정 |

**왜 필요한가?**
- 보안: root가 아닌 제한된 권한의 사용자로 실행
- 파일 접근 권한 제어: 이 사용자가 읽을 수 있는 파일만 서빙 가능

**공식 레퍼런스:** https://nginx.org/en/docs/ngx_core_module.html#user

---

#### `worker_processes`

```nginx
worker_processes auto;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `worker_processes number \| auto;` |
| **기본값** | `1` |
| **컨텍스트** | main |
| **목적** | Nginx 워커 프로세스 수 설정 |

**왜 필요한가?**
- Nginx는 이벤트 기반 비동기 아키텍처
- 워커 프로세스가 실제 요청을 처리
- `auto`: CPU 코어 수에 맞게 자동 설정

**권장값:**
- `auto` (대부분의 경우)
- 또는 CPU 코어 수와 동일하게 설정

**공식 레퍼런스:** https://nginx.org/en/docs/ngx_core_module.html#worker_processes

---

#### `error_log`

```nginx
error_log /var/log/nginx/error.log warn;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `error_log file [level];` |
| **기본값** | `logs/error.log error` |
| **컨텍스트** | main, http, mail, stream, server, location |
| **목적** | 에러 로그 파일 경로와 로그 레벨 지정 |

**로그 레벨 (심각도 낮은 순):**

| 레벨 | 설명 |
|-----|------|
| `debug` | 디버그 메시지 (가장 상세) |
| `info` | 정보성 메시지 |
| `notice` | 주목할 만한 메시지 |
| `warn` | 경고 메시지 ← 현재 설정 |
| `error` | 에러 메시지 |
| `crit` | 심각한 에러 |
| `alert` | 즉시 조치 필요 |
| `emerg` | 시스템 사용 불가 |

**왜 `warn`인가?**
- 프로덕션에서 적절한 균형
- 너무 많은 로그는 디스크 공간 낭비
- 너무 적으면 문제 원인 파악 어려움

**공식 레퍼런스:** https://nginx.org/en/docs/ngx_core_module.html#error_log

---

#### `pid`

```nginx
pid        /var/run/nginx.pid;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `pid file;` |
| **기본값** | 컴파일 시 지정 (보통 `/var/run/nginx.pid`) |
| **컨텍스트** | main |
| **목적** | 마스터 프로세스 PID 저장 파일 경로 |

**왜 필요한가?**
- `nginx -s reload` 등 시그널 전송 시 PID 필요
- 프로세스 관리 도구(systemd 등)가 참조
- 헬스체크에서 프로세스 존재 확인

**공식 레퍼런스:** https://nginx.org/en/docs/ngx_core_module.html#pid

---

### 2.2 Events 컨텍스트

```nginx
events { worker_connections 1024; }
```

#### `worker_connections`

| 항목 | 내용 |
|-----|------|
| **문법** | `worker_connections number;` |
| **기본값** | `512` |
| **컨텍스트** | events |
| **목적** | 각 워커 프로세스가 처리할 수 있는 최대 동시 연결 수 |

**최대 동시 연결 계산:**
```
최대 연결 = worker_processes × worker_connections
         = auto(4코어) × 1024 = 4096 연결
```

**주의:**
- 이 숫자는 클라이언트 + 업스트림 연결 모두 포함
- 리버스 프록시 시: 클라이언트 1개 = 연결 2개 (클라이언트 + 백엔드)

**공식 레퍼런스:** https://nginx.org/en/docs/ngx_core_module.html#worker_connections

---

### 2.3 HTTP 컨텍스트 - MIME 타입

```nginx
include       /etc/nginx/mime.types;
default_type  application/octet-stream;
```

#### `include`

| 항목 | 내용 |
|-----|------|
| **문법** | `include file \| mask;` |
| **컨텍스트** | 모든 곳 |
| **목적** | 외부 설정 파일 포함 |

**mime.types 파일 내용 예시:**
```nginx
types {
    text/html                             html htm;
    text/css                              css;
    application/javascript                js;
    application/json                      json;
    image/png                             png;
    image/jpeg                            jpeg jpg;
    # ... 수백 개의 MIME 타입 정의
}
```

#### `default_type`

| 항목 | 내용 |
|-----|------|
| **문법** | `default_type mime-type;` |
| **기본값** | `text/plain` |
| **컨텍스트** | http, server, location |
| **목적** | 파일 확장자로 MIME 타입을 결정할 수 없을 때 기본값 |

**`application/octet-stream`**: 바이너리 파일로 처리 (다운로드 유도)

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#default_type

---

### 2.4 HTTP 컨텍스트 - 로깅

```nginx
log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                '$status $body_bytes_sent "$http_referer" '
                '"$http_user_agent" "$http_x_forwarded_for" '
                'rt=$request_time uct="$upstream_connect_time" '
                'uht="$upstream_header_time" urt="$upstream_response_time"';
access_log  /var/log/nginx/access.log main;
```

#### `log_format`

| 항목 | 내용 |
|-----|------|
| **문법** | `log_format name [escape=...] string ...;` |
| **기본값** | combined 포맷 |
| **컨텍스트** | http |
| **목적** | 접속 로그 형식 정의 |

**변수 설명:**

| 변수 | 설명 | 예시 |
|-----|------|-----|
| `$remote_addr` | 클라이언트 IP | `192.168.1.1` |
| `$remote_user` | HTTP 인증 사용자명 | `-` (없으면 대시) |
| `$time_local` | 로컬 시간 | `24/Nov/2024:10:30:00 +0900` |
| `$request` | 요청 라인 | `GET /api/v1/users HTTP/1.1` |
| `$status` | HTTP 상태 코드 | `200` |
| `$body_bytes_sent` | 응답 바디 크기 | `1234` |
| `$http_referer` | Referer 헤더 | `https://example.com` |
| `$http_user_agent` | User-Agent | `Mozilla/5.0 ...` |
| `$http_x_forwarded_for` | X-Forwarded-For 헤더 | `10.0.0.1, 192.168.1.1` |
| `$request_time` | 전체 요청 처리 시간 (초) | `0.152` |
| `$upstream_connect_time` | 업스트림 연결 시간 | `0.001` |
| `$upstream_header_time` | 업스트림 헤더 수신까지 시간 | `0.150` |
| `$upstream_response_time` | 업스트림 전체 응답 시간 | `0.151` |

**실제 로그 예시:**
```
192.168.1.100 - - [24/Nov/2024:10:30:00 +0900] "GET /api/v1/health HTTP/1.1" 200 15 "-" "curl/7.68.0" "-" rt=0.002 uct="0.000" uht="0.002" urt="0.002"
```

**왜 업스트림 시간이 중요한가?**
- `request_time`이 길면 어디가 느린지 파악 가능
- `upstream_response_time`이 길면 → 백엔드 문제
- `upstream_connect_time`이 길면 → 네트워크 또는 백엔드 과부하

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_log_module.html#log_format

---

### 2.5 HTTP 컨텍스트 - 보안 및 성능

```nginx
server_tokens off;           # 배너 숨김
sendfile        on;
tcp_nopush      on;
tcp_nodelay     on;
keepalive_timeout  65;
types_hash_max_size 2048;
```

#### `server_tokens`

```nginx
server_tokens off;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `server_tokens on \| off \| build \| string;` |
| **기본값** | `on` |
| **컨텍스트** | http, server, location |
| **목적** | 응답 헤더와 에러 페이지에 Nginx 버전 노출 여부 |

**왜 `off`인가?**

`on` (기본값):
```http
HTTP/1.1 200 OK
Server: nginx/1.25.3
```

`off`:
```http
HTTP/1.1 200 OK
Server: nginx
```

- 버전 정보 노출 시 알려진 취약점 공격 대상이 될 수 있음
- 보안 모범 사례: 불필요한 정보 숨기기

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#server_tokens

---

#### `sendfile`

```nginx
sendfile        on;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `sendfile on \| off;` |
| **기본값** | `off` |
| **컨텍스트** | http, server, location, if in location |
| **목적** | 커널의 sendfile() 시스템 콜 사용 여부 |

**왜 필요한가?**

**off (기본값)** - 전통적인 방식:
```
파일 → 커널 버퍼 → 사용자 공간 → 커널 버퍼 → 네트워크
(4번의 컨텍스트 스위칭, 2번의 데이터 복사)
```

**on** - sendfile() 사용:
```
파일 → 커널 버퍼 → 네트워크
(Zero-copy, 컨텍스트 스위칭 최소화)
```

정적 파일 서빙 시 성능 대폭 향상!

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#sendfile

---

#### `tcp_nopush`

```nginx
tcp_nopush      on;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `tcp_nopush on \| off;` |
| **기본값** | `off` |
| **컨텍스트** | http, server, location |
| **목적** | TCP_CORK/TCP_NOPUSH 소켓 옵션 활성화 |

**왜 필요한가?**
- `sendfile`과 함께 사용
- HTTP 헤더와 파일 내용을 하나의 패킷으로 전송
- 네트워크 패킷 수 감소 → 효율성 향상

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#tcp_nopush

---

#### `tcp_nodelay`

```nginx
tcp_nodelay     on;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `tcp_nodelay on \| off;` |
| **기본값** | `on` |
| **컨텍스트** | http, server, location |
| **목적** | TCP_NODELAY 옵션 (Nagle 알고리즘 비활성화) |

**Nagle 알고리즘:**
- 작은 패킷을 모아서 한 번에 전송
- 대역폭 효율적이지만 지연 발생

**`tcp_nodelay on`:**
- 작은 패킷도 즉시 전송
- Keep-Alive 연결에서만 적용
- 실시간 응답이 중요한 API에 적합

**`tcp_nopush` + `tcp_nodelay` 조합:**
- 큰 응답: tcp_nopush로 효율적 전송
- 마지막 패킷: tcp_nodelay로 즉시 전송

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#tcp_nodelay

---

#### `keepalive_timeout`

```nginx
keepalive_timeout  65;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `keepalive_timeout timeout [header_timeout];` |
| **기본값** | `75s` |
| **컨텍스트** | http, server, location |
| **목적** | Keep-Alive 연결 유지 시간 |

**Keep-Alive란?**
- HTTP/1.1의 지속 연결
- 하나의 TCP 연결로 여러 요청 처리
- 연결 수립 오버헤드 감소

**65초 의미:**
- 클라이언트가 65초간 요청이 없으면 연결 종료
- 너무 길면: 리소스 낭비
- 너무 짧으면: 연결 재수립 오버헤드

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#keepalive_timeout

---

#### `types_hash_max_size`

```nginx
types_hash_max_size 2048;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `types_hash_max_size size;` |
| **기본값** | `1024` |
| **컨텍스트** | http, server, location |
| **목적** | MIME 타입 해시 테이블 최대 크기 |

**왜 필요한가?**
- Nginx는 MIME 타입을 해시 테이블로 관리
- 많은 MIME 타입 정의 시 기본값으로 부족할 수 있음
- 경고 메시지 방지: `could not build optimal types_hash`

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#types_hash_max_size

---

### 2.6 HTTP 컨텍스트 - 프록시 설정

```nginx
proxy_connect_timeout 5s;
proxy_send_timeout    60s;
proxy_read_timeout    60s;
proxy_buffers         16 16k;
proxy_buffer_size     16k;
proxy_busy_buffers_size 24k;
proxy_http_version    1.1;
```

#### `proxy_connect_timeout`

```nginx
proxy_connect_timeout 5s;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `proxy_connect_timeout time;` |
| **기본값** | `60s` |
| **컨텍스트** | http, server, location |
| **목적** | 업스트림 서버와 연결 수립 타임아웃 |

**5초인 이유:**
- 연결 수립은 빠르게 이루어져야 함
- 5초 안에 연결 안 되면 서버 문제로 판단
- 빠른 실패 → 빠른 에러 응답

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_connect_timeout

---

#### `proxy_send_timeout` / `proxy_read_timeout`

```nginx
proxy_send_timeout    60s;
proxy_read_timeout    60s;
```

| 디렉티브 | 목적 |
|---------|------|
| `proxy_send_timeout` | 업스트림에 요청 전송 타임아웃 |
| `proxy_read_timeout` | 업스트림에서 응답 읽기 타임아웃 |

**60초인 이유:**
- API 처리 시간 고려 (복잡한 쿼리, 파일 업로드 등)
- 너무 짧으면 정상 요청도 타임아웃
- 너무 길면 문제 있는 연결이 오래 유지

**주의:** 연속적인 읽기/쓰기 간 타임아웃 (전체 시간 아님)

**공식 레퍼런스:**
- https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_send_timeout
- https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_read_timeout

---

#### `proxy_buffers` / `proxy_buffer_size`

```nginx
proxy_buffers         16 16k;
proxy_buffer_size     16k;
proxy_busy_buffers_size 24k;
```

| 디렉티브 | 문법 | 목적 |
|---------|------|------|
| `proxy_buffer_size` | `size` | 응답 첫 부분(헤더) 버퍼 크기 |
| `proxy_buffers` | `number size` | 응답 바디 버퍼 (개수 × 크기) |
| `proxy_busy_buffers_size` | `size` | 클라이언트에 전송 중인 버퍼 최대 크기 |

**버퍼링 흐름:**
```
업스트림 응답 → proxy_buffer_size (헤더)
             → proxy_buffers (바디)
             → proxy_busy_buffers_size만큼 클라이언트에 전송
```

**16 16k = 256KB 버퍼:**
- 대부분의 API 응답 수용 가능
- 버퍼 초과 시 임시 파일 사용 (느림)

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffers

---

#### `proxy_http_version`

```nginx
proxy_http_version    1.1;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `proxy_http_version 1.0 \| 1.1;` |
| **기본값** | `1.0` |
| **컨텍스트** | http, server, location |
| **목적** | 업스트림 통신에 사용할 HTTP 버전 |

**왜 1.1인가?**
- HTTP/1.0은 Keep-Alive 미지원 (기본값)
- HTTP/1.1은 Keep-Alive 지원 → 연결 재사용
- upstream의 `keepalive` 디렉티브 사용 시 필수

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_http_version

---

### 2.7 HTTP 컨텍스트 - 클라이언트 설정

```nginx
client_max_body_size        50m;
client_body_buffer_size     64k;
client_header_buffer_size   4k;
large_client_header_buffers 4 8k;
```

#### `client_max_body_size`

```nginx
client_max_body_size        50m;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `client_max_body_size size;` |
| **기본값** | `1m` |
| **컨텍스트** | http, server, location |
| **목적** | 클라이언트 요청 바디 최대 크기 |

**50MB인 이유:**
- 이미지/파일 업로드 허용
- 초과 시 `413 Request Entity Too Large` 반환
- 프로젝트 요구에 따라 조정

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size

---

#### `client_body_buffer_size`

```nginx
client_body_buffer_size     64k;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `client_body_buffer_size size;` |
| **기본값** | 8k 또는 16k (플랫폼에 따라) |
| **컨텍스트** | http, server, location |
| **목적** | 요청 바디 읽기 버퍼 크기 |

**64KB인 이유:**
- 대부분의 JSON 요청 수용
- 초과 시 임시 파일에 저장 (느림)
- 메모리와 성능의 균형

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#client_body_buffer_size

---

#### `client_header_buffer_size` / `large_client_header_buffers`

```nginx
client_header_buffer_size   4k;
large_client_header_buffers 4 8k;
```

| 디렉티브 | 목적 |
|---------|------|
| `client_header_buffer_size` | 일반 요청 헤더 버퍼 |
| `large_client_header_buffers` | 큰 헤더용 추가 버퍼 |

**4 8k 의미:**
- 최대 4개의 8KB 버퍼 사용 가능
- 총 32KB까지 헤더 수용
- JWT 토큰이 큰 경우 등에 필요

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#large_client_header_buffers

---

### 2.8 HTTP 컨텍스트 - Gzip 압축

```nginx
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_comp_level 6;
gzip_min_length 1024;
gzip_types
    text/plain
    text/css
    text/xml
    text/javascript
    application/json
    application/javascript
    application/xml
    application/xml+rss
    application/atom+xml
    image/svg+xml;
```

#### `gzip`

```nginx
gzip on;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `gzip on \| off;` |
| **기본값** | `off` |
| **컨텍스트** | http, server, location, if in location |
| **목적** | 응답 gzip 압축 활성화 |

**왜 필요한가?**
- 응답 크기 60-80% 감소
- 네트워크 대역폭 절약
- 페이지 로딩 속도 향상

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip

---

#### `gzip_vary`

```nginx
gzip_vary on;
```

| 항목 | 내용 |
|-----|------|
| **목적** | `Vary: Accept-Encoding` 헤더 추가 |

**왜 필요한가?**
- 프록시/CDN에게 압축 여부에 따라 캐시 분리하라고 알림
- 압축 지원 클라이언트 → 압축된 캐시
- 미지원 클라이언트 → 압축 안 된 캐시

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_vary

---

#### `gzip_proxied`

```nginx
gzip_proxied any;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `gzip_proxied off \| expired \| no-cache \| ... \| any;` |
| **기본값** | `off` |
| **목적** | 프록시된 요청에 대해 압축 적용 조건 |

**`any` 의미:**
- 모든 프록시된 응답 압축
- Via 헤더 존재 여부 무관
- 리버스 프록시에서 필수

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_proxied

---

#### `gzip_comp_level`

```nginx
gzip_comp_level 6;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `gzip_comp_level level;` (1-9) |
| **기본값** | `1` |
| **목적** | 압축 레벨 (1=최소, 9=최대) |

**레벨별 특성:**

| 레벨 | 압축률 | CPU 사용 |
|-----|-------|---------|
| 1 | 낮음 | 낮음 |
| 6 | 높음 | 중간 ← 권장 |
| 9 | 최대 | 높음 |

**6인 이유:**
- 압축률과 CPU 사용의 최적 균형
- 7-9는 압축률 증가 미미하지만 CPU 급증

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_comp_level

---

#### `gzip_min_length`

```nginx
gzip_min_length 1024;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `gzip_min_length length;` |
| **기본값** | `20` |
| **목적** | 압축 적용 최소 응답 크기 |

**1024 (1KB) 인 이유:**
- 작은 응답은 압축해도 효과 미미
- 압축 오버헤드가 이득보다 클 수 있음
- Content-Length 또는 Transfer-Encoding: chunked 기준

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_min_length

---

#### `gzip_types`

```nginx
gzip_types
    text/plain
    text/css
    text/xml
    text/javascript
    application/json
    application/javascript
    application/xml
    application/xml+rss
    application/atom+xml
    image/svg+xml;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `gzip_types mime-type ...;` |
| **기본값** | `text/html` |
| **목적** | 압축 적용할 MIME 타입 목록 |

**포함된 타입:**
- `text/html`은 항상 압축됨 (명시 불필요)
- `application/json`: API 응답 (대부분)
- `text/css`, `text/javascript`: 정적 리소스
- `image/svg+xml`: SVG 이미지 (텍스트 기반)

**제외된 타입:**
- `image/jpeg`, `image/png`: 이미 압축됨
- `video/*`, `audio/*`: 이미 압축됨

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_types

---

### 2.9 HTTP 컨텍스트 - Rate Limiting (주석 처리됨)

```nginx
# limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
# limit_req_zone $binary_remote_addr zone=login_limit:10m rate=5r/m;
```

#### `limit_req_zone`

| 항목 | 내용 |
|-----|------|
| **문법** | `limit_req_zone key zone=name:size rate=rate;` |
| **컨텍스트** | http |
| **목적** | 요청 제한을 위한 공유 메모리 존 정의 |

**설정 분석:**

```nginx
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
```

| 부분 | 의미 |
|-----|------|
| `$binary_remote_addr` | 키: 클라이언트 IP (바이너리, 공간 효율적) |
| `zone=api_limit:10m` | 존 이름과 크기 (10MB ≈ 160,000개 IP 저장) |
| `rate=10r/s` | 초당 10 요청 허용 |

**사용 예시 (활성화 시):**

```nginx
location /api/ {
    limit_req zone=api_limit burst=20 nodelay;
    proxy_pass http://api_upstream;
}
```

| 옵션 | 의미 |
|-----|------|
| `burst=20` | 순간적으로 20개까지 초과 허용 (큐에 저장) |
| `nodelay` | 버스트 요청을 즉시 처리 (지연 없이) |

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_limit_req_module.html

---

### 2.10 설정 파일 포함

```nginx
include /etc/nginx/conf.d/*.conf;
```

**목적:**
- `/etc/nginx/conf.d/` 디렉토리의 모든 `.conf` 파일 포함
- 설정 모듈화 (서버별, 앱별로 분리)
- 이 프로젝트에서는 `app.conf`가 로드됨

---

## 3. app.conf 상세 분석

파일 위치: `docker/nginx/conf.d/app.conf`

### 3.1 Upstream 블록

```nginx
upstream api_upstream {
  server dandan-backend-green:3000;
  keepalive 64;
}

upstream seaweedfs_upstream {
  server dandan-seaweedfs:9000;
  keepalive 32;
}
```

#### `upstream`

| 항목 | 내용 |
|-----|------|
| **문법** | `upstream name { ... }` |
| **컨텍스트** | http |
| **목적** | 백엔드 서버 그룹 정의 |

**upstream 이름:**
- `api_upstream`: NestJS 백엔드
- `seaweedfs_upstream`: 파일 스토리지

#### `server` (upstream 내부)

```nginx
server dandan-backend-green:3000;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `server address [parameters];` |
| **목적** | 업스트림 서버 주소 정의 |

**Docker 네트워크에서:**
- `dandan-backend-green`: Docker 컨테이너 이름 (DNS로 해석)
- `:3000`: 컨테이너 내부 포트

**Blue-Green 배포 포인트:**
- `deploy.sh`가 이 라인을 `dandan-backend-blue:3000` 또는 `dandan-backend-green:3000`으로 치환
- `nginx -s reload`로 무중단 전환

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_upstream_module.html#server

---

#### `keepalive`

```nginx
keepalive 64;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `keepalive connections;` |
| **컨텍스트** | upstream |
| **목적** | 업스트림 서버와의 유휴 연결 풀 크기 |

**64 의미:**
- 각 워커 프로세스가 최대 64개의 유휴 연결 유지
- 새 요청 시 연결 재사용 → 성능 향상

**필수 조건:**
- `proxy_http_version 1.1;` (HTTP/1.1)
- `proxy_set_header Connection "";` (또는 별도 처리)

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_upstream_module.html#keepalive

---

### 3.2 HTTP → HTTPS 리다이렉트

```nginx
server {
  listen 80;
  server_name _;
  return 301 https://$host:8443$request_uri;
}
```

#### `listen`

```nginx
listen 80;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `listen address[:port] [parameters];` |
| **기본값** | `*:80` |
| **컨텍스트** | server |
| **목적** | 서버가 수신할 주소/포트 |

**80**: HTTP 기본 포트

---

#### `server_name`

```nginx
server_name _;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `server_name name ...;` |
| **기본값** | `""` |
| **컨텍스트** | server |
| **목적** | 가상 호스트 이름 매칭 |

**`_` 의미:**
- 와일드카드 (모든 호스트 이름)
- 실제로는 유효하지 않은 호스트명
- "다른 server 블록이 매칭 안 되면 여기로" 역할

**공식 레퍼런스:** https://nginx.org/en/docs/http/server_names.html

---

#### `return`

```nginx
return 301 https://$host:8443$request_uri;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `return code [text]; return code URL;` |
| **컨텍스트** | server, location, if |
| **목적** | 클라이언트에 응답 반환 |

**분석:**

| 부분 | 의미 |
|-----|------|
| `301` | Permanent Redirect (영구 리다이렉트) |
| `https://` | HTTPS로 전환 |
| `$host` | 요청의 Host 헤더 값 |
| `:8443` | HTTPS 포트 (표준 443 대신) |
| `$request_uri` | 원본 URI 유지 (쿼리 스트링 포함) |

**예시:**
```
요청: http://example.com:8080/api/users?id=1
응답: 301 → https://example.com:8443/api/users?id=1
```

**301 vs 302:**
- `301`: 영구 이동 (브라우저가 캐시)
- `302`: 임시 이동 (매번 확인)

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_rewrite_module.html#return

---

### 3.3 HTTPS 서버 블록

```nginx
server {
  listen 443 ssl;
  http2 on;
  server_name _;
  ssl_certificate     /etc/ssl/certs/fullchain.pem;
  ssl_certificate_key /etc/ssl/private/privkey.pem;
  ...
}
```

#### SSL/TLS 설정

```nginx
listen 443 ssl;
```

| 파라미터 | 의미 |
|---------|------|
| `443` | HTTPS 기본 포트 |
| `ssl` | SSL/TLS 활성화 |

---

#### HTTP/2 설정

```nginx
http2 on;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `http2 on \| off;` |
| **기본값** | `off` |
| **목적** | HTTP/2 프로토콜 활성화 |

**HTTP/2 장점:**
- 멀티플렉싱: 하나의 연결로 여러 요청/응답 동시 처리
- 헤더 압축: HPACK
- 서버 푸시 (선택적)

**참고:** Nginx 1.25.1부터 `listen ... http2;` 대신 별도 지시어 사용

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_v2_module.html#http2

---

#### SSL 인증서 설정

```nginx
ssl_certificate     /etc/ssl/certs/fullchain.pem;
ssl_certificate_key /etc/ssl/private/privkey.pem;
```

| 디렉티브 | 목적 |
|---------|------|
| `ssl_certificate` | 서버 인증서 + 중간 인증서 체인 |
| `ssl_certificate_key` | 개인 키 |

**fullchain.pem:**
- 서버 인증서 + 중간 CA 인증서
- Let's Encrypt 형식

**privkey.pem:**
- 비밀키 (절대 노출 금지)
- 파일 권한: `600` 권장

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_ssl_module.html#ssl_certificate

---

### 3.4 Location 블록 - 미디어 파일

```nginx
location /media/ {
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;

  proxy_cache_valid 200 365d;
  add_header Cache-Control "public, max-age=31536000, immutable";

  proxy_pass http://seaweedfs_upstream/media/;
}
```

#### `location`

| 항목 | 내용 |
|-----|------|
| **문법** | `location [ = \| ~ \| ~* \| ^~ ] uri { ... }` |
| **컨텍스트** | server, location |
| **목적** | URI 패턴별 처리 정의 |

**매칭 우선순위:**

| 수정자 | 의미 | 우선순위 |
|-------|------|---------|
| `=` | 정확히 일치 | 1 (최고) |
| `^~` | 접두어 일치 (정규식 검사 안 함) | 2 |
| `~` | 정규식 (대소문자 구분) | 3 |
| `~*` | 정규식 (대소문자 무시) | 3 |
| 없음 | 접두어 일치 | 4 |

**`/media/` 분석:**
- 수정자 없음: 접두어 일치
- `/media/images/photo.jpg` 매칭됨
- `/mediafile.txt` 매칭 안 됨 (슬래시 포함)

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_core_module.html#location

---

#### 프록시 헤더 설정

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

| 헤더 | 값 | 목적 |
|-----|-----|------|
| `Host` | `$host` | 원본 Host 헤더 전달 |
| `X-Real-IP` | `$remote_addr` | 실제 클라이언트 IP |
| `X-Forwarded-For` | `$proxy_add_x_forwarded_for` | 프록시 체인 IP 목록 |
| `X-Forwarded-Proto` | `$scheme` | 원본 프로토콜 (http/https) |

**`$proxy_add_x_forwarded_for`:**
- 기존 X-Forwarded-For + 클라이언트 IP 추가
- `10.0.0.1` → `10.0.0.1, 192.168.1.100`

**백엔드에서 활용:**
```typescript
// NestJS에서 실제 IP 가져오기
const clientIp = req.headers['x-real-ip'] || req.ip;
```

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header

---

#### 캐싱 설정

```nginx
proxy_cache_valid 200 365d;
add_header Cache-Control "public, max-age=31536000, immutable";
```

#### `proxy_cache_valid`

| 항목 | 내용 |
|-----|------|
| **문법** | `proxy_cache_valid [code ...] time;` |
| **목적** | 응답 코드별 캐시 유효 시간 |

**`200 365d`**: HTTP 200 응답을 365일 동안 캐시

**참고:** 이 설정이 작동하려면 `proxy_cache` 존도 정의 필요 (현재 없음)

---

#### `add_header`

```nginx
add_header Cache-Control "public, max-age=31536000, immutable";
```

| 항목 | 내용 |
|-----|------|
| **문법** | `add_header name value [always];` |
| **목적** | 응답에 HTTP 헤더 추가 |

**Cache-Control 값 분석:**

| 지시자 | 의미 |
|-------|------|
| `public` | 모든 캐시(브라우저, CDN)에 저장 가능 |
| `max-age=31536000` | 1년(365일 × 24시간 × 60분 × 60초) |
| `immutable` | 콘텐츠가 변경되지 않음 (재검증 불필요) |

**이미지에 적합한 이유:**
- 이미지 URL에 해시 포함 시 영구 캐시 가능
- 이미지 변경 → 새 URL 사용

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_headers_module.html#add_header

---

#### `proxy_pass`

```nginx
proxy_pass http://seaweedfs_upstream/media/;
```

| 항목 | 내용 |
|-----|------|
| **문법** | `proxy_pass URL;` |
| **컨텍스트** | location, if in location, limit_except |
| **목적** | 요청을 프록시할 서버 |

**URI 처리 규칙:**

| proxy_pass | location | 요청 | 전달 URI |
|-----------|----------|------|---------|
| `http://backend` | `/api/` | `/api/users` | `/api/users` |
| `http://backend/` | `/api/` | `/api/users` | `/users` |
| `http://backend/v1/` | `/api/` | `/api/users` | `/v1/users` |

**현재 설정:**
- `location /media/` + `proxy_pass .../media/`
- `/media/images/photo.jpg` → `seaweedfs:9000/media/images/photo.jpg`

**공식 레퍼런스:** https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass

---

### 3.5 Location 블록 - API 프록시

```nginx
location / {
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_pass http://api_upstream;
}
```

#### WebSocket 지원

```nginx
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

**WebSocket 핸드셰이크:**
```http
GET /ws HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
```

**`$http_upgrade` 변수:**
- 클라이언트의 `Upgrade` 헤더 값
- WebSocket 요청 시: `websocket`
- 일반 HTTP 요청 시: 빈 값

**Connection "upgrade":**
- WebSocket 연결 유지를 위해 필요
- HTTP/1.1 Keep-Alive와 다른 개념

**공식 레퍼런스:** https://nginx.org/en/docs/http/websocket.html

---

### 3.6 Location 블록 - 헬스체크

```nginx
location /api/v1/health {
  proxy_pass http://api_upstream;
}
```

**별도 location인 이유:**
- 헬스체크는 간단해야 함
- WebSocket 헤더 등 불필요한 오버헤드 제거
- 더 빠른 응답

---

## 4. 실용 예제

### 4.1 새로운 location 추가하기

**예시: 관리자 API 별도 처리**

```nginx
# app.conf에 추가
location /api/v1/admin/ {
  # 관리자 IP만 허용
  allow 192.168.1.0/24;
  deny all;

  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_pass http://api_upstream;
}
```

### 4.2 Rate Limiting 활성화

**Step 1: nginx.conf에서 주석 해제**
```nginx
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=login_limit:10m rate=5r/m;
```

**Step 2: app.conf의 location에 적용**
```nginx
location /api/v1/auth/login {
  limit_req zone=login_limit burst=5 nodelay;
  proxy_pass http://api_upstream;
}

location /api/ {
  limit_req zone=api_limit burst=20 nodelay;
  proxy_pass http://api_upstream;
}
```

### 4.3 SSL 인증서 갱신

**Let's Encrypt 갱신 후:**
```bash
# 1. 새 인증서가 올바른 경로에 있는지 확인
ls -la /etc/letsencrypt/live/your-domain/

# 2. Nginx 설정 테스트
docker exec dandan-nginx nginx -t

# 3. 무중단 리로드
docker exec dandan-nginx nginx -s reload
```

### 4.4 설정 디버깅

**설정 테스트:**
```bash
docker exec dandan-nginx nginx -t
```

**설정 덤프 (최종 병합된 설정):**
```bash
docker exec dandan-nginx nginx -T
```

**실시간 로그 확인:**
```bash
docker logs -f dandan-nginx
```

---

## 5. 공식 레퍼런스 링크 모음

### Core Module
- 전체 문서: https://nginx.org/en/docs/ngx_core_module.html
- `user`: https://nginx.org/en/docs/ngx_core_module.html#user
- `worker_processes`: https://nginx.org/en/docs/ngx_core_module.html#worker_processes
- `worker_connections`: https://nginx.org/en/docs/ngx_core_module.html#worker_connections
- `error_log`: https://nginx.org/en/docs/ngx_core_module.html#error_log

### HTTP Core Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_core_module.html
- `server`: https://nginx.org/en/docs/http/ngx_http_core_module.html#server
- `location`: https://nginx.org/en/docs/http/ngx_http_core_module.html#location
- `listen`: https://nginx.org/en/docs/http/ngx_http_core_module.html#listen
- `server_name`: https://nginx.org/en/docs/http/ngx_http_core_module.html#server_name
- `sendfile`: https://nginx.org/en/docs/http/ngx_http_core_module.html#sendfile
- `keepalive_timeout`: https://nginx.org/en/docs/http/ngx_http_core_module.html#keepalive_timeout

### HTTP Proxy Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- `proxy_pass`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass
- `proxy_set_header`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header
- `proxy_connect_timeout`: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_connect_timeout

### HTTP Upstream Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_upstream_module.html
- `upstream`: https://nginx.org/en/docs/http/ngx_http_upstream_module.html#upstream
- `keepalive`: https://nginx.org/en/docs/http/ngx_http_upstream_module.html#keepalive

### HTTP SSL Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_ssl_module.html
- `ssl_certificate`: https://nginx.org/en/docs/http/ngx_http_ssl_module.html#ssl_certificate

### HTTP Gzip Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_gzip_module.html
- `gzip`: https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip
- `gzip_types`: https://nginx.org/en/docs/http/ngx_http_gzip_module.html#gzip_types

### HTTP Rewrite Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_rewrite_module.html
- `return`: https://nginx.org/en/docs/http/ngx_http_rewrite_module.html#return

### HTTP Limit Req Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_limit_req_module.html
- `limit_req_zone`: https://nginx.org/en/docs/http/ngx_http_limit_req_module.html#limit_req_zone

### HTTP Log Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_log_module.html
- `log_format`: https://nginx.org/en/docs/http/ngx_http_log_module.html#log_format
- `access_log`: https://nginx.org/en/docs/http/ngx_http_log_module.html#access_log

### WebSocket Proxying
- 가이드: https://nginx.org/en/docs/http/websocket.html

### HTTP/2 Module
- 전체 문서: https://nginx.org/en/docs/http/ngx_http_v2_module.html

---

## 변경 이력

| 날짜 | 변경 내용 | 작성자 |
|-----|----------|-------|
| 2024-XX-XX | 최초 작성 | Claude |
