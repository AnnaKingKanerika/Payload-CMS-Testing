import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  // WordPress URLs end in "/" (/blogs/post-name/): links are built that way, and src/proxy.ts sends
  // a website address without it to the "/" version with one 301. Next's own slash redirect is off,
  // so the admin (/admin/...) and the API (/api/...) keep their URLs without a trailing slash.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  // WordPress's (Yoast) sitemap addresses, known to search engines: to the site's sitemap.
  async redirects() {
    return [
      { source: '/sitemap_index.xml', destination: '/sitemap.xml', permanent: true },
      { source: '/:type([a-z_-]+)-sitemap:n(\\d*).xml', destination: '/sitemap.xml', permanent: true },
    ]
  },
  // Videos straight from the Blob store's CDN (cached near the visitor, byte ranges for seeking),
  // not through the Payload file route, which streams every request through a server function
  // uncached. Same /api/media/file/... addresses, so content and the admin need no change.
  // Images are not affected (next/image resizes and caches them).
  async rewrites() {
    const store = process.env.BLOB_READ_WRITE_TOKEN?.split('_')[3]?.toLowerCase()
    if (!store) return []
    return {
      beforeFiles: [
        {
          source: '/api/media/file/:file([^/]+\\.(?:mp4|webm|mov|m4v))',
          destination: `https://${store}.public.blob.vercel-storage.com/:file`,
        },
      ],
    }
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
