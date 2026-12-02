import bcrypt from 'bcryptjs';

/**
 * Password and one-time-code hashing, in one place.
 *
 * The cost factor used to be the literal `10` written out at nine call sites.
 * That is the kind of number that is impossible to raise later: you find eight
 * of the nine, the ninth keeps minting weak hashes, and nothing ever tells you.
 * Here it is one constant with a reason attached.
 *
 * ---------------------------------------------------------------------------
 * Why two different costs
 * ---------------------------------------------------------------------------
 *
 * bcrypt's cost is a time/security trade, and the two things we hash sit at
 * opposite ends of it.
 *
 *   · **Passwords** are long-lived, reused across sites by real people, and the
 *     thing an attacker takes away from a database dump. They get cost 12 ,
 *     roughly 250ms on this box, four times the work of cost 10, and paid only
 *     on sign-in and password change where a quarter second is invisible.
 *
 *   · **One-time codes** are six or ten digits, live for fifteen minutes, and
 *     are capped at five attempts. Their security comes from the TTL and the
 *     attempt cap, not from the hash, the entire keyspace of a 6-digit code is
 *     a million entries, which no cost factor saves you from. They stay at cost
 *     10 because they are verified on a request a customer is waiting on, and
 *     because raising it would buy nothing.
 *
 * Existing hashes keep working either way: bcrypt stores its cost inside the
 * hash string, so `compare` reads the cost the hash was made with. Raising this
 * constant upgrades new and changed passwords; it does not invalidate old ones.
 */
const PASSWORD_COST = 12;
const CODE_COST = 10;

/** Hash a password a human chose and will type again. */
export function hashPassword(plain) {
	return bcrypt.hash(plain, PASSWORD_COST);
}

/** Hash a short-lived one-time code. */
export function hashCode(plain) {
	return bcrypt.hash(plain, CODE_COST);
}

/**
 * Check a plaintext against a stored hash.
 *
 * Wrapped rather than calling bcrypt directly so a null or undefined hash, a
 * user row that predates a column, a lookup that found nothing, answers
 * `false` instead of throwing. Callers that hand this a missing hash are asking
 * "do these match", and the answer is no.
 */
export function verify(plain, hash) {
	if (typeof plain !== 'string' || typeof hash !== 'string' || !hash) return Promise.resolve(false);
	return bcrypt.compare(plain, hash);
}
