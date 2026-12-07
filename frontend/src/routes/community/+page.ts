import { getProject, listProjects } from '$source';

/** Everything the hub summarises: every project, and the tabs of the documented ones. */
export const load = async ({ fetch }) => {
	const projects = await listProjects(fetch);
	const full = await Promise.all(projects.map((p) => getProject(fetch, p.id)));
	return { projects, full: full.filter((f) => f.details) };
};
