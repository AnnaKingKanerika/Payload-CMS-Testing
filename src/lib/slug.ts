/**
 * WordPress-style slug: lower case, accents removed, anything else becomes one "-" (so "A - B" is
 * "a-b", not "a---b"). Used by the slug popup and by the server when the slug follows the title.
 */
export const toSlug = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 200)
