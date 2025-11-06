export default {
	displayName: "Ch6-DANDAN-BE",
	preset: "../../jest.preset.js",
	testEnvironment: "node",
	transform: {
		"^.+\\.[tj]s$": ["ts-jest", { tsconfig: "<rootDir>/tsconfig.spec.json" }],
	},
	moduleFileExtensions: ["ts", "js", "html"],
	coverageDirectory: "../../coverage/apps/Ch6-DANDAN-BE",
	moduleNameMapper: {
		"^@/(.*)$": "<rootDir>/src/$1",
		"^@app/(.*)$": "<rootDir>/src/app/$1",
		"^@config/(.*)$": "<rootDir>/src/config/$1",
		"^@auth/(.*)$": "<rootDir>/src/auth/$1",
		"^@common/(.*)$": "<rootDir>/src/common/$1",
		"^@conquest/(.*)$": "<rootDir>/src/conquest/$1",
		"^@database/(.*)$": "<rootDir>/src/database/$1",
		"^@storage/(.*)$": "<rootDir>/src/storage/$1",
		"^@user/(.*)$": "<rootDir>/src/user/$1",
		"^@walk/(.*)$": "<rootDir>/src/walk/$1",
	},
};
