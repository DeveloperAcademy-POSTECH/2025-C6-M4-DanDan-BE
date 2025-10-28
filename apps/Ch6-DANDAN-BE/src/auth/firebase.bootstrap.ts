import firebaseCfg from "@config/firebase.config";
import { Inject, Injectable, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import * as admin from "firebase-admin";

@Injectable()
export class FirebaseBootstrap implements OnApplicationBootstrap {
	constructor(
		@Inject(firebaseCfg.KEY)
		private readonly firebaseConfig: ConfigType<typeof firebaseCfg>,
	) {}

	async onApplicationBootstrap(): Promise<void> {
		admin.initializeApp({
			credential: admin.credential.cert(this.firebaseConfig),
		});
	}
}
