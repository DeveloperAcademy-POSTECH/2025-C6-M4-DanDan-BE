import { ParseFilePipe, ParseFilePipeBuilder } from "@nestjs/common";

export const profileFilePipe: ParseFilePipe = new ParseFilePipeBuilder()
	.addFileTypeValidator({
		fileType: /^image\/(jpeg|jpg|png|webp)$/,
	})
	.addMaxSizeValidator({
		maxSize: 5 * 1024 * 1024, // 5MB
	})
	.build({
		fileIsRequired: false, // 🎯 파일 옵셔널 설정
	});
