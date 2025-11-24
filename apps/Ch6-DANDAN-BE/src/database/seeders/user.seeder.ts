import { User } from "@user/entity/user.entity";
import { DataSource } from "typeorm";

/**
 * 실제 한국인 이름 100개
 * 남녀 혼합, 실제 많이 사용되는 이름들
 */
const KOREAN_NAMES = [
	// 남성 이름 (50개)
	"김민준",
	"이서준",
	"박도윤",
	"정하준",
	"최시우",
	"강예준",
	"조은우",
	"윤지호",
	"장현우",
	"임준서",
	"한지훈",
	"오승현",
	"서민재",
	"신우진",
	"권도현",
	"황준혁",
	"안시현",
	"송지원",
	"전승우",
	"홍건우",
	"문태민",
	"양지우",
	"배현준",
	"백승민",
	"허재원",
	"노정우",
	"고민성",
	"유동현",
	"남주원",
	"심지환",
	"하준영",
	"곽도영",
	"성민규",
	"차우빈",
	"류건호",
	"진서진",
	"구태양",
	"민준호",
	"봉지성",
	"탁현수",
	"표승준",
	"피재훈",
	"편상우",
	"방한결",
	"선동우",
	"원태현",
	"설재민",
	"빈우석",
	"부민혁",
	"사현빈",
	// 여성 이름 (50개)
	"김서연",
	"이하은",
	"박지우",
	"정수아",
	"최서윤",
	"강지아",
	"조민서",
	"윤채원",
	"장예은",
	"임하린",
	"한소율",
	"오유나",
	"서지민",
	"신나은",
	"권윤서",
	"황채은",
	"안예린",
	"송서현",
	"전유진",
	"홍지은",
	"문소희",
	"양예나",
	"배수빈",
	"백하영",
	"허세은",
	"노지유",
	"고예진",
	"유나연",
	"남다은",
	"심보람",
	"하은채",
	"곽수민",
	"성민지",
	"차예빈",
	"류하늘",
	"진소연",
	"구미래",
	"민채린",
	"봉예담",
	"탁세라",
	"표수아",
	"피지영",
	"편서은",
	"방하율",
	"선다인",
	"원지현",
	"설수연",
	"빈예솔",
	"부혜린",
	"사은비",
];

/**
 * User Seeder
 * 테스트용 사용자 100명 생성
 *
 * 실행 환경: SEED_TEST_DATA=true 일 때만 실행
 */
export class UserSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const userRepository = dataSource.getRepository(User);

		// 이미 테스트 사용자가 존재하는지 확인 (100명 이상이면 스킵)
		const existingUsersCount = await userRepository.count();
		if (existingUsersCount >= 100) {
			console.log("✅ Test users already exist. Skipping user seeding.");
			return;
		}

		// 100명의 테스트 사용자 생성
		const users = KOREAN_NAMES.map((name) => ({
			name,
			isGuest: true,
			totalVictoryCount: 0,
			totalScore: 0,
			profileUrl: null,
			profileImageKey: null,
			belonging: null,
		}));

		const createdUsers = userRepository.create(users);
		await userRepository.save(createdUsers);

		console.log(`✅ Successfully seeded ${createdUsers.length} test users`);
		console.log(`   - 이름 샘플: ${KOREAN_NAMES.slice(0, 5).join(", ")}...`);
	}
}
