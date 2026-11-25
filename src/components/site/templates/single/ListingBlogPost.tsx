import React from 'react'

import type { Post } from '@/payload-types'
import type { SingleTemplate } from '@/lib/site/data'

import { BlogPost } from './BlogPost'
import './article-post.css'

/**
 * "Listing Blogs" post (Elementor Single Post #94495, e.g. "10 firms compared" lists): the blog
 * post page with the title, meta line and banner across the page above the columns, a bordered
 * "Contents" box with share links on the left, and 3 related posts in a grid. Uses the template's
 * "Blog post page" texts.
 */
export function ListingBlogPost({ post, template }: { post: Post; template: SingleTemplate }) {
  return <BlogPost post={post} template={template} variant="listing" />
}
