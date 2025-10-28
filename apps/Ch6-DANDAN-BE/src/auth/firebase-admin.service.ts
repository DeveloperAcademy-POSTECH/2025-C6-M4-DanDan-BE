import { Inject, Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigType } from "@nestjs/config";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import firebaseConfig, { FIREBASE_CONFIG_KEY } from "@/config/firebase.config";

@Injectable()
export class FirebaseAdminService implements OnModuleInit {
	constructor(
		@Inject(FIREBASE_CONFIG_KEY)
		private readonly cfg: ConfigType<typeof firebaseConfig>,
	) {}

	onModuleInit(): void {
		if (!getApps().length) {
			initializeApp({
				credential: cert({
					projectId: this.cfg.projectId,
					clientEmail: this.cfg.clientEmail,
					privateKey: this.cfg.privateKey,
				}),
			});
		}
	}

	verifyIdToken(idToken: string) {
		return getAuth().verifyIdToken(idToken);
	}
}
