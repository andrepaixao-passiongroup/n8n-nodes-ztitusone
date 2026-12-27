import { createHmac, timingSafeEqual } from 'node:crypto';

/** Signed events older (or newer) than this are rejected, to block replays. */
export const MAX_SIGNATURE_AGE_SECONDS = 300;

/**
 * Checks `X-ZTitus-Signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<raw body>">`
 * and that the timestamp (seconds) is recent.
 */
export function isValidSignature(
	secret: string,
	timestamp: string,
	rawBody: string,
	signature: string,
	nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
	if (!timestamp || !signature) return false;
	const sentAt = Number(timestamp);
	if (!Number.isFinite(sentAt) || Math.abs(nowSeconds - sentAt) > MAX_SIGNATURE_AGE_SECONDS) {
		return false;
	}
	const expected = `sha256=${createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')}`;
	const a = Buffer.from(expected);
	const b = Buffer.from(signature);
	return a.length === b.length && timingSafeEqual(a, b);
}
