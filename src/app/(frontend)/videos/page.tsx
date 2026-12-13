import type { Metadata } from 'next'

import JsonLd from '@/components/JsonLd'
import { listingMetadata } from '@/lib/data/listing'
import { getVideos } from '@/lib/data/videos'
import { buildBreadcrumbLd, buildVideosLd } from '@/lib/jsonLd'
import { SITE_URL } from '@/lib/site'
import VideoGalleryPage from '@/views/VideoGalleryPage'

export const revalidate = 300

export const generateMetadata = (): Promise<Metadata> => listingMetadata('videos')

export default async function Page() {
  const videos = await getVideos()
  return (
    <>
      <JsonLd data={buildVideosLd(videos)} />
      <JsonLd data={buildBreadcrumbLd([{ name: 'Home', url: `${SITE_URL}/` }, { name: 'Videos', url: `${SITE_URL}/videos` }])} />
      <VideoGalleryPage videos={videos} />
    </>
  )
}
