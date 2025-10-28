import { registerAs } from "@nestjs/config";
import Joi from "joi";

export const FIREBASE_CONFIG_KEY = Symbol("firebase");

export const firebaseEnvValidationSchema = Joi.object({
	FIREBASE_SERVICE_ACCOUNT_KEY_VALUE: Joi.string().required(),
});

interface AdminKey {
	type: string;
	project_id: string;
	private_key_id: string;
	private_key: string;
	client_email: string;
	client_id: string;
	auth_uri: string;
	token_uri: string;
	auth_provider_x509_cert_url: string;
	client_x509_cert_url: string;
	universe_domain: string;
}

export type FirebaseConfigType = {
	projectId: string;
	clientEmail: string;
	privateKey: string;
};

export default registerAs(FIREBASE_CONFIG_KEY, (): FirebaseConfigType => {
	const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY_VALUE as string;
	const parsed = JSON.parse(raw) as AdminKey;

	return {
		projectId: parsed.project_id,
		clientEmail: parsed.client_email,
		privateKey: String(parsed.private_key || "").replace(/\\n/g, "\n"),
	};
});
