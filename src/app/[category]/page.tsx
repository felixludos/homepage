import { getGalleryPosts, getSiteStructure } from '@/lib/data';
import ProjectCard from '@/components/ProjectCard';
import Header from '@/components/Header';
import { notFound } from 'next/navigation';

export async function generateStaticParams() {
    const structure = getSiteStructure();
    return Object.keys(structure).map((category) => ({ category }));
}

export default async function GalleryPage({ params }: { params: Promise<{ category: string }> }) {
    const { category } = await params;

    const structure = getSiteStructure();
    const galleryInfo = structure[category];

    const posts = await getGalleryPosts(category);

    if (!galleryInfo && posts.length === 0) {
        notFound();
    }

    const title = galleryInfo?.title || category;
    const cover = galleryInfo?.cover;
    // Add a 'description' field to your _toc.yaml if you want text here
    const description = galleryInfo?.description || ""; 

    return (
        <>
            <Header coverImage={cover} />

            <div className="px-4 py-6 max-w-[720px] mx-auto">
                {/* Header & Preamble */}
                <div className="mb-8 border-b border-border pb-4">
                    <h1 className="text-3xl font-mono font-bold capitalize mb-2">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-foreground/80 font-serif text-lg leading-relaxed">
                            {description}
                        </p>
                    )}
                </div>

                {/* Project List */}
                {posts.length > 0 ? (
                    <div className="flex flex-col gap-3"> {/* Reduced gap for compactness */}
                        {posts.map((project) => (
                            <ProjectCard key={project.slug} project={project} gallery={category} />
                        ))}
                    </div>
                ) : (
                    <p className="text-gray-500 italic font-mono text-center mt-10">
                        [No projects found]
                    </p>
                )}
            </div>
        </>
    );
}