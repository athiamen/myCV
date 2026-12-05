/** Resolve a file from /public so it works under the GitHub Pages sub-path. */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '')
