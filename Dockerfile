# Multi-stage build for NX + pnpm optimization
FROM node:22-alpine AS base

# 필수 빌드 도구 (네이티브 모듈 컴파일/바이너리 설치 대비)
RUN apk add --no-cache libc6-compat python3 make g++

# pnpm 설치
RUN npm install -g pnpm@10.19.0

# 작업 디렉토리 설정
WORKDIR /app

# 의존성 설치를 위한 최소 메니페스트만 복사 (캐시 최적화)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 스크립트는 허용하되 husky 등만 비활성화
ENV CI=true
ENV HUSKY=0

# 의존성 설치 (프로덕션 + 빌드 의존성)
# husky 등 모든 lifecycle 스크립트가 실행되지 않도록 --ignore-scripts 추가
RUN pnpm install --frozen-lockfile --ignore-scripts

# 나머지 파일 복사 (설치 캐시를 불필요하게 무효화하지 않도록 install 이후에 복사)
COPY . .

# NX를 사용한 프로덕션 빌드
RUN pnpm nx build Ch6-DANDAN-BE --configuration=production

# ----------------- Runtime Stage -----------------
FROM node:22-alpine AS production

# 보안을 위한 비-루트 사용자 생성
RUN addgroup -g 1001 -S nodejs && adduser -S nestjs -u 1001

WORKDIR /app

# pnpm 설치 (런타임용)
RUN npm install -g pnpm@10.19.0

# 패키지 파일들 복사
COPY --from=base --chown=nestjs:nodejs /app/package.json ./
COPY --from=base --chown=nestjs:nodejs /app/pnpm-lock.yaml ./
COPY --from=base --chown=nestjs:nodejs /app/pnpm-workspace.yaml ./

# 프로덕션 의존성만 설치
ENV NODE_ENV=production
ENV CI=true
ENV HUSKY=0
# 런타임에서는 프로덕션 의존성만 설치
RUN pnpm install --frozen-lockfile --ignore-scripts --prod

# 로그 디렉토리 미리 생성 및 권한 부여
RUN mkdir -p /app/logs && chown -R nestjs:nodejs /app

# 빌드된 애플리케이션 복사
COPY --from=base --chown=nestjs:nodejs /app/dist ./dist

# 비-루트 사용자로 실행
USER nestjs

# 포트 노출
EXPOSE 3000

# 헬스체크 (JSON-array 형식으로 단일 라인 스크립트 사용)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD ["node","-e","const http=require('http');const prefix=process.env.API_PREFIX||'api/v1';const path=`/${prefix.replace(/^\\/+|\\/$/g,'')}/health/docker`;const opts={host:'127.0.0.1',port:process.env.PORT||3000,path,timeout:2000};const req=http.request(opts,(res)=>process.exit(res.statusCode===200?0:1));req.on('error',()=>process.exit(1));req.end();"]

# 애플리케이션 시작
CMD ["node", "dist/apps/Ch6-DANDAN-BE/main.js"]
