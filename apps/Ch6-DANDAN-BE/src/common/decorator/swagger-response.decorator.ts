import { BaseResponseDto, ErrorDetailDto, PaginationDto } from "@common/dto";
import { applyDecorators, Type } from "@nestjs/common";
import {
	ApiExtraModels,
	ApiOkResponse,
	ApiResponse,
	getSchemaPath,
} from "@nestjs/swagger";

export const ApiOkResponseData = <TModel extends Type<any>>(
	model: TModel,
	description = "Success",
) =>
	applyDecorators(
		ApiExtraModels(BaseResponseDto, model),
		ApiOkResponse({
			description,
			schema: {
				allOf: [
					{ $ref: getSchemaPath(BaseResponseDto) },
					{
						properties: {
							data: { $ref: getSchemaPath(model) },
							errors: { type: "array", items: {}, default: [], example: [] },
						},
					},
				],
			},
		}),
	);

export const ApiOkResponseArray = <TModel extends Type<any>>(
	model: TModel,
	description = "Success",
) =>
	applyDecorators(
		ApiExtraModels(BaseResponseDto, model),
		ApiOkResponse({
			description,
			schema: {
				allOf: [
					{ $ref: getSchemaPath(BaseResponseDto) },
					{
						properties: {
							data: {
								type: "array",
								items: { $ref: getSchemaPath(model) },
							},
							errors: { type: "array", items: {}, default: [], example: [] },
						},
					},
				],
			},
		}),
	);

export const ApiOkResponsePaginated = <TModel extends Type<any>>(
	model: TModel,
	description = "Success",
) =>
	applyDecorators(
		ApiExtraModels(PaginationDto, model),
		ApiOkResponse({
			description,
			schema: {
				allOf: [
					{ $ref: getSchemaPath(PaginationDto) },
					{
						properties: {
							data: { type: "array", items: { $ref: getSchemaPath(model) } },
							errors: { type: "array", items: {}, default: [], example: [] },
						},
					},
				],
			},
		}),
	);

export const ApiErrorResponseData = (
	statusCode: number,
	description: string,
	errorCode?: string,
	errorMessage?: string,
) =>
	applyDecorators(
		ApiExtraModels(BaseResponseDto, ErrorDetailDto),
		ApiResponse({
			status: statusCode,
			description,
			schema: {
				allOf: [
					{ $ref: getSchemaPath(BaseResponseDto) },
					{
						properties: {
							success: { type: "boolean", example: false },
							code: { type: "string", example: errorCode || "ERROR" },
							message: { type: "string", example: errorMessage || description },
							data: { type: "object", nullable: true, example: null },
							errors: {
								type: "array",
								items: { $ref: getSchemaPath(ErrorDetailDto) },
								example: [
									{
										statusCode,
										error: errorCode || "ERROR",
										message: errorMessage || description,
									},
								],
							},
						},
					},
				],
			},
		}),
	);
