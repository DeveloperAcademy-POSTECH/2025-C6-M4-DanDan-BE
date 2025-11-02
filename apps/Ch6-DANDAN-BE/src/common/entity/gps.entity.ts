import { ApiProperty } from "@nestjs/swagger";
import { Column } from "typeorm";

export class GpsEntity {
	@ApiProperty({
		description: "시작 지점 위도",
		example: 36.002224,
		required: false,
	})
	@Column({ type: "decimal", precision: 9, scale: 6, nullable: true })
	startLatitude?: number | null;

	@ApiProperty({
		description: "시작 지점 경도",
		example: 129.315526,
		required: false,
	})
	@Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
	startLongitude?: number | null;

	@ApiProperty({
		description: "종료 지점 위도",
		example: 36.002224,
		required: false,
	})
	@Column({ type: "decimal", precision: 9, scale: 6, nullable: true })
	endLatitude?: number | null;

	@ApiProperty({
		description: "종료 지점 경도",
		example: 129.315526,
		required: false,
	})
	@Column({ type: "decimal", precision: 10, scale: 6, nullable: true })
	endLongitude?: number | null;
}
