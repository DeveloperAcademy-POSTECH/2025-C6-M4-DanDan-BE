# Repository Pattern 적용 가이드

## 개요

AuthService와 UserService에서 TypeORM의 `Repository`를 직접 주입받던 것을 **Repository Pattern**으로 리팩토링하여 의존성을 분리했습니다.

## 개선 전 vs 후

### Before (강한 결합)

```typescript
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly refreshRepo: Repository<RefreshToken>,
  ) {}

  async registerGuest() {
    const user = this.users.create({ ... });
    await this.users.save(user);
  }
}
```

**문제점:**

- ❌ TypeORM에 강하게 결합
- ❌ ORM 교체 시 Service 코드 대폭 수정 필요
- ❌ 테스트 시 TypeORM 모킹 복잡
- ❌ 데이터 접근 로직이 Service에 흩어짐

### After (느슨한 결합)

```typescript
@Injectable()
export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly refreshTokenRepo: RefreshTokenRepository,
  ) {}

  async registerGuest() {
    const user = await this.userRepo.create({ ... });
  }
}
```

**개선점:**

- ✅ TypeORM 의존성이 Repository 레이어에만 국한
- ✅ ORM 교체 시 Repository만 수정
- ✅ 테스트 시 Repository만 모킹
- ✅ 데이터 접근 로직이 Repository에 집중

## 프로젝트 구조

```
src/
├── auth/
│   ├── repository/
│   │   ├── refresh-token.repository.ts    # RefreshToken 데이터 접근
│   │   └── index.ts
│   ├── entity/
│   │   └── refresh-token.entity.ts
│   ├── dto/
│   ├── util/
│   ├── auth.service.ts                    # 비즈니스 로직
│   ├── auth.controller.ts
│   └── auth.module.ts
└── user/
    ├── repository/
    │   ├── user.repository.ts             # User 데이터 접근
    │   └── index.ts
    ├── entity/
    │   └── user.entity.ts
    ├── user.module.ts
    └── ...
```

## Repository 구현

### 1. UserRepository

```typescript
// apps/Ch6-DANDAN-BE/src/user/repository/user.repository.ts
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>
  ) {}

  async create(data: { name: string; profileUrl?: string | null; isGuest: boolean }): Promise<User> {
    const user = this.repo.create(data);
    return this.repo.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByIdOrFail(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException(`사용자를 찾을 수 없습니다. (ID: ${id})`);
    }
    return user;
  }

  async update(user: User): Promise<User> {
    return this.repo.save(user);
  }

  async softDelete(user: User): Promise<void> {
    await this.repo.softRemove(user);
  }

  async findByNameLike(name: string, limit = 10): Promise<User[]> {
    return this.repo
      .createQueryBuilder("user")
      .where("user.name ILIKE :name", { name: `%${name}%` })
      .limit(limit)
      .getMany();
  }
}
```

### 2. RefreshTokenRepository

```typescript
// apps/Ch6-DANDAN-BE/src/auth/repository/refresh-token.repository.ts
@Injectable()
export class RefreshTokenRepository {
  constructor(
    @InjectRepository(RefreshToken)
    private readonly repo: Repository<RefreshToken>
  ) {}

  async create(data: { jti: string; hash: string; user: User; expiresAt: Date }): Promise<RefreshToken> {
    const token = this.repo.create({ ...data, revoked: false });
    return this.repo.save(token);
  }

  async findByJti(jti: string): Promise<RefreshToken | null> {
    return this.repo.findOne({
      where: { jti },
      relations: ["user"],
    });
  }

  async revoke(token: RefreshToken): Promise<void> {
    token.revoked = true;
    await this.repo.save(token);
  }

  async revokeAllByUserId(userId: string): Promise<void> {
    await this.repo.update({ user: { id: userId }, revoked: false }, { revoked: true });
  }

  async deleteExpired(): Promise<void> {
    await this.repo.createQueryBuilder().delete().from(RefreshToken).where("expiresAt < :now", { now: new Date() }).execute();
  }
}
```

## Module 설정

### UserModule

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UserRepository],
  exports: [UserRepository], // AuthModule에서 사용할 수 있도록 export
})
export class UserModule {}
```

### AuthModule

```typescript
@Module({
  imports: [
    ConfigModule,
    JwtModule,
    TypeOrmModule.forFeature([RefreshToken]),
    UserModule, // UserRepository 사용을 위해 import
  ],
  controllers: [AuthController],
  providers: [AuthService, RefreshTokenRepository],
  exports: [AuthService],
})
export class AuthModule {}
```

## Service에서 Repository 사용

### AuthService (리팩토링 후)

```typescript
@Injectable()
export class AuthService {
  constructor(private readonly userRepo: UserRepository, private readonly refreshTokenRepo: RefreshTokenRepository, private readonly jwt: JwtService, private readonly config: ConfigService) {}

  async registerGuest(input: { name: string; profileUrl?: string | null }) {
    // UserRepository를 통한 User 생성
    const user = await this.userRepo.create({
      name: input.name,
      profileUrl: input.profileUrl ?? null,
      isGuest: true,
    });

    // 토큰 발급
    const { accessToken, refreshToken, jti, exp } = await this.issueTokens(user);

    // RefreshTokenRepository를 통한 RefreshToken 저장
    await this.refreshTokenRepo.create({
      jti,
      hash: await this.hashToken(refreshToken),
      user,
      expiresAt: exp,
    });

    return { user, accessToken, refreshToken };
  }

  async refresh(refreshToken: string) {
    // JWT 검증...

    // RefreshTokenRepository를 통한 조회
    const tokenRow = await this.refreshTokenRepo.findByJti(payload.jti);

    if (!tokenRow || tokenRow.revoked) {
      throw new UnauthorizedException("...");
    }

    // 해시 검증...

    // 기존 토큰 폐기
    await this.refreshTokenRepo.revoke(tokenRow);

    // 새 토큰 발급 및 저장
    const user = tokenRow.user;
    const { accessToken, refreshToken: newRt, jti: newJti, exp } = await this.issueTokens(user);

    await this.refreshTokenRepo.create({
      jti: newJti,
      hash: await this.hashToken(newRt),
      user,
      expiresAt: exp,
    });

    return { accessToken, refreshToken: newRt };
  }
}
```

## 테스트 용이성

### Before (TypeORM Repository 모킹)

```typescript
const mockRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  // TypeORM의 모든 메서드 모킹 필요
};
```

### After (Custom Repository 모킹)

```typescript
const mockUserRepo = {
  create: jest.fn(),
  findById: jest.fn(),
  // 필요한 메서드만 모킹
};

const mockRefreshTokenRepo = {
  create: jest.fn(),
  findByJti: jest.fn(),
  revoke: jest.fn(),
};

const authService = new AuthService(mockUserRepo as any, mockRefreshTokenRepo as any, mockJwt, mockConfig);
```

## ORM 교체 시나리오

### Prisma로 교체하는 경우

**변경 필요:**

- ✅ `UserRepository` 구현체만 수정
- ✅ `RefreshTokenRepository` 구현체만 수정

**변경 불필요:**

- ✅ `AuthService` 코드 그대로 유지
- ✅ `AuthController` 코드 그대로 유지
- ✅ 비즈니스 로직 전혀 수정 안 함

```typescript
// Prisma 버전 UserRepository
@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { name: string; ... }): Promise<User> {
    return this.prisma.user.create({ data });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  // 메서드 시그니처는 동일, 구현만 다름
}
```

## 레이어별 책임

### Repository Layer

- **책임**: 데이터 접근 로직
- **의존성**: ORM (TypeORM, Prisma 등)
- **변경 이유**: DB 스키마 변경, ORM 교체

### Service Layer

- **책임**: 비즈니스 로직
- **의존성**: Repository 인터페이스
- **변경 이유**: 비즈니스 요구사항 변경

### Controller Layer

- **책임**: HTTP 요청/응답 처리
- **의존성**: Service
- **변경 이유**: API 스펙 변경

## 장점 요약

### 1. 단일 책임 원칙 (SRP)

- Repository: 데이터 접근만 담당
- Service: 비즈니스 로직만 담당

### 2. 의존성 역전 원칙 (DIP)

- Service는 Repository 추상화에 의존
- 구체적인 ORM 구현에 의존하지 않음

### 3. 개방-폐쇄 원칙 (OCP)

- 새로운 데이터 접근 방식 추가 시 기존 코드 수정 불필요
- Repository 인터페이스만 구현하면 됨

### 4. 테스트 용이성

- Repository를 Mock으로 쉽게 교체
- Service의 비즈니스 로직만 독립적으로 테스트

### 5. 유지보수성

- 데이터 접근 로직 변경 시 Repository만 수정
- 코드 변경 범위가 명확함

## 추가 개선 가항

### 1. Repository Interface 정의

```typescript
export interface IUserRepository {
  create(data: CreateUserDto): Promise<User>;
  findById(id: string): Promise<User | null>;
  update(user: User): Promise<User>;
  softDelete(user: User): Promise<void>;
}

@Injectable()
export class UserRepository implements IUserRepository {
  // 구현...
}
```

### 2. Generic Repository Pattern

```typescript
export abstract class BaseRepository<T> {
  abstract create(data: Partial<T>): Promise<T>;
  abstract findById(id: string): Promise<T | null>;
  abstract update(entity: T): Promise<T>;
  abstract delete(entity: T): Promise<void>;
}
```

### 3. Transaction 지원

```typescript
@Injectable()
export class RefreshTokenRepository {
  async createWithTransaction(data: CreateRefreshTokenDto, queryRunner: QueryRunner): Promise<RefreshToken> {
    const token = queryRunner.manager.create(RefreshToken, data);
    return queryRunner.manager.save(token);
  }
}
```

## 결론

Repository Pattern을 적용함으로써:

- ✅ TypeORM 의존성을 Repository 레이어에만 국한
- ✅ Service는 비즈니스 로직에만 집중
- ✅ 테스트 용이성 대폭 향상
- ✅ ORM 교체 시 Service 코드 변경 불필요
- ✅ SOLID 원칙 준수
- ✅ 클린 아키텍처 구현

이제 프로젝트는 더 유지보수하기 쉽고, 테스트하기 쉬우며, 확장 가능한 구조를 갖추었습니다!
