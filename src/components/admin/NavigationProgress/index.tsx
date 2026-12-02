'use client'

import { NavigationProgress } from '@/components/site/NavigationProgress'

/**
 * The website's page-loading bar in the admin too: a thin bar across the top from a click on any
 * link (sidebar, list rows, Create New, Edit…) until the next screen shows. Styled in custom.scss.
 */
export function AdminNavigationProgress() {
  return <NavigationProgress />
}
