import type { CollectionBeforeChangeHook, Field } from 'payload'

/**
 * WordPress's "Pending Review": an author hands a draft to the editors instead of publishing it.
 * Kept apart from Payload's draft / published status. The editor's "Submit for Review" sets it
 * (src/components/admin/EditorButtons, /next/quick-edit); publishing clears it.
 */
export type ReviewStatus = 'none' | 'pending'

export const reviewStatusField: Field = {
  name: 'reviewStatus',
  label: 'Review',
  type: 'select',
  defaultValue: 'none',
  index: true,
  options: [
    { label: 'Not submitted', value: 'none' },
    { label: 'Pending Review', value: 'pending' },
  ],
  // Set by the Submit for Review button, shown as a badge next to Publish and in the list.
  admin: { hidden: true },
  // A copy starts fresh.
  hooks: { beforeDuplicate: [() => 'none'] },
}

/** Published (by hand, Quick Edit, bulk or schedule): no longer waiting for review. */
export const clearReviewOnPublish: CollectionBeforeChangeHook = ({ data }) => {
  if (data?._status === 'published') data.reviewStatus = 'none'
  return data
}
