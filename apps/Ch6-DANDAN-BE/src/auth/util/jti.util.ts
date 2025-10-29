import { randomUUID } from "node:crypto";

export function generateJti(): string {
	return randomUUID();
}
