export interface CreateUserVO {
	name: string;
	belonging?: string;
	profileData?: {
		profileUrl: string;
		profileImageKey: string;
	};
	isGuest: boolean;
}
