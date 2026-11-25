import type { Access, FieldAccess } from 'payload'

export type Role = 'administrator' | 'editor' | 'author' | 'seo-team'

type UserLike = { role?: Role | null } | null | undefined

export const hasRole = (user: UserLike, ...roles: Role[]): boolean =>
  Boolean(user?.role && roles.includes(user.role))

export const loggedIn: Access = ({ req }) => Boolean(req.user)

export const isAdmin: Access = ({ req }) => hasRole(req.user as UserLike, 'administrator')

export const isAdminField: FieldAccess = ({ req }) =>
  hasRole(req.user as UserLike, 'administrator')

/** Public visitors see published documents only; logged-in users see drafts too. */
export const publishedOrLoggedIn: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}

/** Mirrors WordPress: admins and editors manage everything, authors only their own documents. */
export const editorsOrOwnDocs: Access = ({ req }) => {
  const user = req.user as (UserLike & { id?: number | string }) | null
  if (!user) return false
  if (hasRole(user, 'administrator', 'editor')) return true
  if (hasRole(user, 'author')) return { author: { equals: user.id } }
  return false
}

export const editorsOnly: Access = ({ req }) =>
  hasRole(req.user as UserLike, 'administrator', 'editor')

/** Admins, editors and the SEO team: used for SEO work such as redirects and on-page metadata. */
export const editorsOrSEO: Access = ({ req }) =>
  hasRole(req.user as UserLike, 'administrator', 'editor', 'seo-team')
