import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import firebaseCfg from "@/config/firebase.config";

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
	constructor(
		@Inject(firebaseCfg.KEY)
		private readonly firebaseConfig: ConfigType<typeof firebaseCfg>,
	) {}

	onModuleInit(): void {
		console.debug(`Firebase bootstrap: ${JSON.stringify(this.firebaseConfig)}`);

		if (!getApps().length) {
			initializeApp({
				credential: cert({
					projectId: this.firebaseConfig.projectId,
					clientEmail: this.firebaseConfig.clientEmail,
					privateKey: this.firebaseConfig.privateKey,
				}),
			});
		}
	}

	verifyIdToken(idToken: string) {
		return getAuth().verifyIdToken(idToken);
	}
}
