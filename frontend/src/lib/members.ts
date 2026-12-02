import { getContext, setContext } from 'svelte';
import type { Member } from './types';

/**
 * The people a project page names, from the API response, shared with every
 * tab through context rather than prop-drilled. A getter, so a navigation to
 * another project updates every reader.
 */
const KEY = Symbol('members');
type Get = () => Record<string, Member>;

export const provideMembers = (get: Get) => setContext(KEY, get);
export const useMembers = (): Get => getContext<Get>(KEY) ?? (() => ({}));

/** A member's name, or the visitor name the thread was written under. */
export const nameOf = (members: Record<string, Member>, key: string) => members[key]?.name ?? key;
