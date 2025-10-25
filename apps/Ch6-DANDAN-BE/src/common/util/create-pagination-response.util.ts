import { PaginationResponseDto } from "@common/dto";

export function createPaginationResponse<T>({
	data,
	total,
	page,
	limit,
}: {
	data: T[];
	total: number;
	page: number;
	limit: number;
}): PaginationResponseDto<T> {
	const totalPages = Math.ceil(total / limit) || 1;

	return {
		data,
		total,
		page,
		limit,
		totalPages,
		hasNext: page < totalPages,
		hasPrev: page > 1,
	};
}
