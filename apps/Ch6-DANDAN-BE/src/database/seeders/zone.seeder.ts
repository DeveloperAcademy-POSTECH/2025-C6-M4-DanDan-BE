import { Zone } from "@zone/entity/zone.entity";
import { DataSource } from "typeorm";

/**
 * Zone Seeder
 * 포항철길숲 15개 구역 데이터 생성
 *
 * 실행 환경: development, production 모두
 *
 * 실제 포항철길숲 GPS 좌표 적용
 */
export class ZoneSeeder {
	async run(dataSource: DataSource): Promise<void> {
		const zoneRepository = dataSource.getRepository(Zone);

		// 이미 구역이 존재하는지 확인
		const existingZonesCount = await zoneRepository.count();
		if (existingZonesCount > 0) {
			console.log("✅ Zones already exist. Skipping zone seeding.");
			return;
		}

		// 포항철길숲 15개 구역 실제 GPS 좌표
		const zones = [
			{
				zoneName: "상생숲길 1구역",
				zoneOrder: 1,
				startLatitude: 36.002224,
				startLongitude: 129.315526,
				endLatitude: 36.003937,
				endLongitude: 129.319718,
				distanceKm: 0.43,
			},
			{
				zoneName: "상생숲길 2구역",
				zoneOrder: 2,
				startLatitude: 36.003937,
				startLongitude: 129.319718,
				endLatitude: 36.005599,
				endLongitude: 129.324275,
				distanceKm: 0.45,
			},
			{
				zoneName: "상생숲길 3구역",
				zoneOrder: 3,
				startLatitude: 36.005599,
				startLongitude: 129.324275,
				endLatitude: 36.007522,
				endLongitude: 129.330347,
				distanceKm: 0.59,
			},
			{
				zoneName: "상생숲길 4구역",
				zoneOrder: 4,
				startLatitude: 36.007522,
				startLongitude: 129.330347,
				endLatitude: 36.008987,
				endLongitude: 129.335615,
				distanceKm: 0.5,
			},
			{
				zoneName: "어울리누길 구역",
				zoneOrder: 5,
				startLatitude: 36.008987,
				startLongitude: 129.335615,
				endLatitude: 36.013125,
				endLongitude: 129.341579,
				distanceKm: 0.72,
			},
			{
				zoneName: "활력의길 1구역",
				zoneOrder: 6,
				startLatitude: 36.013125,
				startLongitude: 129.341579,
				endLatitude: 36.015621,
				endLongitude: 129.344354,
				distanceKm: 0.38,
			},
			{
				zoneName: "활력의길 2구역",
				zoneOrder: 7,
				startLatitude: 36.015621,
				startLongitude: 129.344354,
				endLatitude: 36.017763,
				endLongitude: 129.346655,
				distanceKm: 0.32,
			},
			{
				zoneName: "여유가있는띠앗길 1구역",
				zoneOrder: 8,
				startLatitude: 36.017763,
				startLongitude: 129.346655,
				endLatitude: 36.023372,
				endLongitude: 129.350044,
				distanceKm: 0.69,
			},
			{
				zoneName: "여유가있는띠앗길 2구역",
				zoneOrder: 9,
				startLatitude: 36.023372,
				startLongitude: 129.350044,
				endLatitude: 36.029071,
				endLongitude: 129.355408,
				distanceKm: 0.81,
			},
			{
				zoneName: "추억의길 1구역",
				zoneOrder: 10,
				startLatitude: 36.029071,
				startLongitude: 129.355408,
				endLatitude: 36.036393,
				endLongitude: 129.359417,
				distanceKm: 0.91,
			},
			{
				zoneName: "추억의길 2구역",
				zoneOrder: 11,
				startLatitude: 36.036393,
				startLongitude: 129.359417,
				endLatitude: 36.041191,
				endLongitude: 129.362451,
				distanceKm: 0.61,
			},
			{
				zoneName: "숲속산책길 1구역",
				zoneOrder: 12,
				startLatitude: 36.041191,
				startLongitude: 129.362451,
				endLatitude: 36.045579,
				endLongitude: 129.363669,
				distanceKm: 0.5,
			},
			{
				zoneName: "숲속산책길 2구역",
				zoneOrder: 13,
				startLatitude: 36.045579,
				startLongitude: 129.363669,
				endLatitude: 36.049023,
				endLongitude: 129.363588,
				distanceKm: 0.4,
			},
			{
				zoneName: "숲속산책길 3구역",
				zoneOrder: 14,
				startLatitude: 36.049023,
				startLongitude: 129.363588,
				endLatitude: 36.053573,
				endLongitude: 129.361674,
				distanceKm: 0.54,
			},
			{
				zoneName: "숲속산책길 4구역",
				zoneOrder: 15,
				startLatitude: 36.053573,
				startLongitude: 129.361674,
				endLatitude: 36.059291,
				endLongitude: 129.362501,
				distanceKm: 0.69,
			},
		];

		// 구역 생성
		const createdZones = zoneRepository.create(zones);
		await zoneRepository.save(createdZones);

		console.log(`✅ Successfully seeded ${createdZones.length} zones:`);
		for (const zone of createdZones) {
			console.log(
				`   - ${zone.zoneName} (Order: ${zone.zoneOrder}, Distance: ${zone.distanceKm ?? "N/A"}km)`,
			);
		}
		console.log("\n✅ 실제 포항철길숲 GPS 좌표가 적용되었습니다.");
	}
}
