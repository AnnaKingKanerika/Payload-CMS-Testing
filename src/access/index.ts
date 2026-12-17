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

/** True for administrators and editors (plain check, for hooks and field conditions). */
export const isEditorOrAdmin = (user: unknown): boolean => hasRole(user as UserLike, 'administrator', 'editor')

/** Field access: only administrators and editors may set the field (e.g. raw HTML / scripts). */
export const editorsOnlyField: FieldAccess = ({ req }) => isEditorOrAdmin(req.user)

/**
 * Media: administrators and editors manage every file; other signed-in users only the files they
 * uploaded themselves (Media "Uploaded by"). Imported files have no uploader, so only editors can
 * change or delete them.
 */
export const editorsOrUploader: Access = ({ req }) => {
  const user = req.user as (UserLike & { id?: number | string }) | null
  if (!user) return false
  if (isEditorOrAdmin(user)) return true
  return { uploadedBy: { equals: user.id } }
}

/** Media edits: admins, editors and the SEO team (titles and alt text). Authors only upload. */
export const mediaEditors: Access = ({ req }) =>
  hasRole(req.user as UserLike, 'administrator', 'editor', 'seo-team')

/** Admins, editors and the SEO team: used for SEO work such as redirects and on-page metadata. */
export const editorsOrSEO: Access = ({ req }) =>
  hasRole(req.user as UserLike, 'administrator', 'editor', 'seo-team')
