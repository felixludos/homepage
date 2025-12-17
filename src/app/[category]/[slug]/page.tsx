import { getProjectData, getGalleryPosts, getSiteStructure } from '@/lib/data';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import Header from '@/components/Header';
import { notFound } from 'next/navigation';

export async function generateStaticParams() {
    const structure = getSiteStructure();
    const paths = [];
    for (const category of Object.keys(structure)) {
        if (structure[category].type === 'gallery') {
            const posts = await getGalleryPosts(category);
            for (const post of posts) {
                paths.push({ category, slug: post.slug });
            }
        }
    }
    return paths;
}

export default async function ProjectPage({ params }: { params: Promise<{ category: string, slug: string }> }) {
    const { category, slug } = await params;
    const data = await getProjectData(category, slug);
    
    if (!data) notFound();

    const { metadata, content } = data;

    return (
        <>
            <Header coverImage={metadata.cover} />

            {/* Added px-6 sm:px-10 for better borders. prose-lg for readability. */}
            <article className="px-6 sm:px-10 py-8 max-w-[720px] mx-auto">
                <header className="mb-10 border-b border-border pb-6">
                    <div className="flex items-center gap-3 mb-2">
                        {metadata.emoji && <span className="text-4xl">{metadata.emoji}</span>}
                        <h1 className="text-3xl sm:text-4xl font-mono font-bold leading-tight">
                             {metadata.title}
                        </h1>
                    </div>
                    <div className="text-sm text-foreground/60 font-mono mt-2">
                        {metadata.date && new Date(metadata.date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}
                    </div>
                </header>

                {/* Prose configuration for nice spacing */}
                <div className="prose dark:prose-invert prose-lg max-w-none 
                    prose-headings:font-mono prose-headings:font-bold 
                    prose-p:font-serif prose-p:leading-relaxed prose-p:my-6
                    prose-li:font-serif prose-img:rounded-xl prose-img:shadow-md">
                    <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                    >
                        {content}
                    </ReactMarkdown>
                </div>
            </article>
        </>
    );
}