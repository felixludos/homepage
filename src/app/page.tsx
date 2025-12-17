import { getSimplePage } from '@/lib/data';
import HomeMarkdown from '@/components/HomeMarkdown';
import Header from '@/components/Header'; // Import the new header

export default async function Home() {
  const { metadata, content } = await getSimplePage('home');

  return (
    <>
      {/* Pass the cover image from metadata to the Header */}
      <Header coverImage={metadata.cover} />
      
      <div className="p-5">
        <HomeMarkdown content={content} />
      </div>
    </>
  );
}