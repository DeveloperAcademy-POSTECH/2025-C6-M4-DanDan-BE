<!-- d8b5c007-2ede-417b-9074-8a861f02f0b3 cc9dfaa6-6243-4b48-a523-6e9aa8d0210c -->
# Firebase 익명 인증 (1~4단계: Guard까지)

## 범위

- 현재 To-dos 상위 4개만 수행: (1) 콘솔 설정 → (2) firebase.config.ts → (3) FirebaseAdminService → (4) FirebaseAuthGuard. 이후 Users/프로필 등은 다음 단계로 분리.

## 1) Firebase 콘솔 준비

- Authentication → Sign-in method → Anonymous 활성화
- IAM & Admin → Service Accounts → Admin SDK 서비스 키(JSON) 발급
- 배포는 `.env`의 `FIREBASE_SERVICE_ACCOUNT_KEY_VALUE`로 단일 라인 JSON을 주입
  - 변환: `jq -c . serviceAccount.json`

## 2) 환경 변수 및 Config (apps/Ch6-DANDAN-BE)

- 파일: `src/config/firebase.config.ts`
- 내용: 서비스 계정 JSON을 파싱해 projectId/clientEmail/privateKey 제공. Joi 스키마로 유효성 검증.
- AppModule 연동:
  - `ConfigModule.forRoot({ load: [ ...firebaseConfig ], validationSchema: Joi.object().concat(...).concat(firebaseEnvValidationSchema) })`
```ts
// src/config/firebase.config.ts
import { registerAs } from '@nestjs/config';
import Joi from 'joi';

export const FIREBASE_CONFIG_KEY = Symbol('firebase');
export const firebaseEnvValidationSchema = Joi.object({
  FIREBASE_SERVICE_ACCOUNT_KEY_VALUE: Joi.string().required(),
});

export type FirebaseConfigType = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

export default registerAs(FIREBASE_CONFIG_KEY, (): FirebaseConfigType => {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_VALUE as string;
  const parsed = JSON.parse(raw);
  return {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: String(parsed.private_key || '').replace(/\\n/g, '\n'),
  };
});
```

- 주의: private_key의 줄바꿈은 `\\n` → `\n` 변환 필요.

## 3) Admin SDK 초기화 서비스

- 파일: `src/auth/firebase-admin.service.ts`
- 역할: 앱 기동 시 Admin SDK 초기화, `verifyIdToken(idToken)` 제공
```ts
// src/auth/firebase-admin.service.ts
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import firebaseConfig, { FIREBASE_CONFIG_KEY } from '@config/firebase.config';
import { App, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
  private app!: App;
  constructor(@Inject(FIREBASE_CONFIG_KEY) private readonly cfg: ConfigType<typeof firebaseConfig>) {}
  onModuleInit() {
    if (!getApps().length) {
      this.app = initializeApp({
        credential: cert({
          projectId: this.cfg.projectId,
          clientEmail: this.cfg.clientEmail,
          privateKey: this.cfg.privateKey,
        }),
      });
    }
  }
  verifyIdToken(idToken: string) {
    return getAuth().verifyIdToken(idToken);
  }
}
```


## 4) 인증 Guard (UID 주입)

- 파일: `src/auth/firebase-auth.guard.ts`
- 역할: `Authorization: Bearer <ID_TOKEN>` 검증 → 통과 시 `req.user = { uid, decodedToken }`
```ts
// src/auth/firebase-auth.guard.ts
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { FirebaseAdminService } from './firebase-admin.service';

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(private readonly admin: FirebaseAdminService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const auth = (req.headers['authorization'] || '') as string;
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Missing Bearer token');
    try {
      const decoded = await this.admin.verifyIdToken(token);
      req.user = { uid: decoded.uid, decodedToken: decoded };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid ID token');
    }
  }
}
```


## AppModule 반영 포인트

- `load: [appConfig, databaseConfig, redisConfig, LoggerConfig, storageConfig, firebaseConfig]`에 `firebaseConfig` 추가
- `validationSchema`에 `firebaseEnvValidationSchema` 연결
- 의존성: `firebase-admin` 추가 필요
- SeaweedFS/스토리지: 기존 `STORAGE_*` 환경변수는 그대로 유지 (새 키 추가 없음)

## 나중 단계(범위 외)

- Users 모듈/엔티티/DTO/컨트롤러, 멀티파트 업로드(SeaweedFS), Swagger, 테스트, 배포 시크릿 구성은 다음 단계에서 진행

## 현재 To-dos (1~4만 수행)

- [ ] Firebase 콘솔: Anonymous 활성화, Admin SDK 서비스키 발급
- [ ] `firebase.config.ts` 추가 및 Joi 검증, ConfigModule 등록
- [ ] `FirebaseAdminService`로 Admin SDK 초기화/검증 메서드 제공
- [ ] `FirebaseAuthGuard` 구현 및 요청에 uid 주입
- [ ] (다음 단계) Users/프로필 등 나머지 항목들

### To-dos

- [ ] Firebase 콘솔: Anonymous 활성화, Admin SDK 서비스키 발급
- [ ] `firebase.config.ts` 추가 및 Joi 검증, ConfigModule 등록
- [ ] `FirebaseAdminService`로 Admin SDK 초기화/검증 메서드 제공
- [ ] `FirebaseAuthGuard` 구현 및 요청에 uid 주입
- [ ] Users 모듈/엔티티/DTO/서비스/컨트롤러 생성
- [ ] `PATCH /users/me/profile` 닉네임 설정 API 구현
- [ ] AppModule에 모듈 연결 및 Swagger 문서화
- [ ] Guard/Service/e2e 테스트 추가 (401/409/200)
- [ ] 배포/CI에 FIREBASE_SERVICE_ACCOUNT_KEY_VALUE 시크릿 주입
- [ ] iOS: 익명 로그인→ID 토큰→닉네임 API 연동