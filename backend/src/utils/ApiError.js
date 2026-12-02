export class ApiError extends Error {
	constructor(status, message, details) {
		super(message);
		this.status = status;
		this.details = details;
	}

	static badRequest(message = 'Bad request', details) {
		return new ApiError(400, message, details);
	}

	static unauthorized(message = 'Not authenticated') {
		return new ApiError(401, message);
	}

	static forbidden(message = 'You do not have access to this') {
		return new ApiError(403, message);
	}

	static notFound(message = 'Not found') {
		return new ApiError(404, message);
	}

	static conflict(message = 'Already exists') {
		return new ApiError(409, message);
	}
}

/** Wrap an async route handler so rejections reach the error middleware. */
export const asyncHandler = (fn) => (req, res, next) =>
	Promise.resolve(fn(req, res, next)).catch(next);
