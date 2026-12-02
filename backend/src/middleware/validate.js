/**
 * Validate part of the request against a zod schema and replace it with the
 * parsed result, so handlers receive coerced, trusted values.
 */
export function validate(schema, source = 'body') {
	return (req, _res, next) => {
		const result = schema.safeParse(req[source]);
		if (!result.success) return next(result.error);
		req[source] = result.data;
		next();
	};
}
