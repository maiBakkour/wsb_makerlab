import { listProjects } from '$source';

export const load = async ({ fetch }) => ({ projects: await listProjects(fetch) });
