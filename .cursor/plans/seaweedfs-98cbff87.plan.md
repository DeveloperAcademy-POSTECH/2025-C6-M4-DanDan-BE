<!-- 98cbff87-d62e-4cf1-a7e6-ddfee7c45e8b ff7df9dd-25e4-4d01-883b-53b1c0ad28bc -->
# SeaweedFS 파일 업로드 기능 구현

## 1. Storage 서비스 확장

### 1.1 파일 업로드 서비스 생성

`apps/Ch6-DANDAN-BE/src/storage/storage-upload.service.ts` 파일을 새로 생성하여 파일 업로드/삭제 로직을 구현합니다.

**주요 기능:**

- `uploadFile()`: 단일 파일 업로드 (프로필 이미지용)
- `uploadFiles()`: 다중 파일 업로드 (산책 사진용)
- `deleteFile()`: 파일 삭제 (프로필 이미지 교체 시)
- UUID 기반 고유 파일명 생성
- 메타데이터 저장 (원본 파일명, 업로드 시간)

**기술 구현:**

```typescript
@Injectable()
export class StorageUploadService {
  constructor(
    @Inject(S3_CLIENT) private readonly s3: S3Client,
    @Inject(storageCfg.KEY) private readonly storageConfig: ConfigType<typeof storageCfg>,
  ) {}
  
  async uploadFile(file: Express.Multer.File, folder = ''): Promise<UploadResult>
  async uploadFiles(files: Express.Multer.File[], folder = ''): Promise<UploadResult[]>
  async deleteFile(key: string): Promise<void>
}
```

### 1.2 StorageModule 업데이트

`apps/Ch6-DANDAN-BE/src/storage/storage.module.ts`에 `StorageUploadService`를 providers와 exports에 추가합니다.

```typescript
providers: [
  // ... 기존 프로바이더,
  StorageUploadService,
],
exports: [
  // ... 기존 exports,
  StorageUploadService,
],
```

## 2. 파일 업로드 API 구현

### 2.1 Upload 컨트롤러 생성

`apps/Ch6-DANDAN-BE/src/storage/storage-upload.controller.ts` 파일을 생성하여 업로드 API 엔드포인트를 구현합니다.

**API 엔드포인트:**

1. **POST /storage/upload/profile** (조건부 인증)

   - 게스트 등록 시: `@Public()` 적용 (인증 불필요)
   - 프로필 변경 시: JWT 인증 필요
   - 단일 파일, 이미지만 허용, 5MB 제한

2. **POST /storage/upload/walk-photos** (JWT 인증 필수)

   - 산책 사진 업로드
   - 다중 파일 (최대 10개), 이미지만 허용, 각 5MB 제한
   - `@CurrentUser()` 데코레이터로 사용자 정보 획득

**유효성 검증:**

- `ParseFilePipe` + `MaxFileSizeValidator` (5MB)
- `FileTypeValidator` (png, jpeg, jpg, webp만 허용)

### 2.2 Upload DTO 생성

`apps/Ch6-DANDAN-BE/src/storage/dto/upload-response.dto.ts` 파일을 생성하여 응답 타입을 정의합니다.

```typescript
export class UploadFileDto {
  key: string;
  url: string;
  bucket: string;
  etag?: string;
}

export class UploadResponseDto {
  message: string;
  data: UploadFileDto | UploadFileDto[];
}
```

### 2.3 StorageModule에 컨트롤러 등록

`storage.module.ts`의 `controllers` 배열에 `StorageUploadController`를 추가합니다.

## 3. User 엔티티 연동

### 3.1 User 엔티티 필드 활용

이미 존재하는 `profileUrl`과 `profileImageKey` 필드를 활용하여:

- `profileUrl`: 클라이언트가 사용할 전체 URL 저장
- `profileImageKey`: S3 객체 키 저장 (삭제 시 사용)

### 3.2 프로필 이미지 업데이트 로직 (향후 확장)

User 서비스에서 프로필 이미지 변경 시:

1. 새 이미지 업로드
2. 기존 `profileImageKey`가 있으면 삭제
3. User 엔티티 업데이트

## 4. Health Check 통합

### 4.1 HealthService 업데이트

`apps/Ch6-DANDAN-BE/src/health/health.service.ts`에 스토리지 헬스체크를 추가합니다.

```typescript
constructor(
  // ... 기존 의존성,
  private readonly storageTestService: StorageTestService,
) {}

async checkHealth() {
  // ... 기존 체크 로직
  
  const storageResult = await this.storageTestService.testRoundTrip();
  
  return {
    services: {
      // ... 기존 서비스,
      storage: storageResult.success,
    },
    details: {
      storage: storageResult,
    },
  };
}
```

### 4.2 HealthModule imports 업데이트

`StorageModule`을 `HealthModule`의 imports에 추가합니다.

## 5. Swagger 문서화

### 5.1 API 문서 어노테이션 추가

각 엔드포인트에 Swagger 데코레이터를 적용합니다:

```typescript
@ApiTags('Storage')
@ApiConsumes('multipart/form-data')
@ApiBody({ 
  schema: { 
    type: 'object', 
    properties: { file: { type: 'string', format: 'binary' } } 
  } 
})
@ApiOperation({ summary: '프로필 이미지 업로드' })
```

## 6. 테스트 및 검증

### 6.1 빌드 테스트

Biome 포맷팅 규칙을 준수하여 코드를 작성하고 빌드가 성공하는지 확인합니다.

```bash
nx run Ch6-DANDAN-BE:build
```

### 6.2 API 엔드포인트 테스트

- Swagger UI를 통한 수동 테스트
- Postman/cURL을 통한 실제 파일 업로드 검증

## 주요 설계 원칙

1. **SOLID 원칙 준수**: StorageUploadService는 파일 업로드/삭제만 담당 (SRP)
2. **의존성 주입**: Symbol 기반 S3_CLIENT 토큰 활용
3. **타입 안전성**: TypeScript 타입 및 DTO 활용
4. **보안**: JWT 인증 + 파일 타입/크기 검증
5. **확장성**: 폴더별 파일 분리 (profiles/, walks/)

### To-dos

- [ ] StorageUploadService 생성 - uploadFile, uploadFiles, deleteFile 메서드 구현
- [ ] StorageModule에 StorageUploadService 추가 (providers, exports)
- [ ] Upload 응답 DTO 생성 (UploadFileDto, UploadResponseDto)
- [ ] StorageUploadController 생성 - profile, walk-photos 엔드포인트 구현
- [ ] HealthService에 스토리지 헬스체크 통합
- [ ] Swagger 문서화 - ApiTags, ApiConsumes, ApiBody 추가
- [ ] 빌드 테스트 및 Biome 포맷팅 검증