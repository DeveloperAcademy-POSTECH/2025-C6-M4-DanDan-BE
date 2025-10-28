import { FirebaseBootstrap } from "@auth/firebase.bootstrap";
import { Module } from "@nestjs/common";

@Module({
	imports: [],
	providers: [FirebaseBootstrap],
	exports: [],
})
export class FirebaseModule {}
