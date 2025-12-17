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

// FIX: Type params as Promise and await it
export default async function ProjectPage({ params }: { params: Promise<{ category: string, slug: string }> }) {
    const { category, slug } = await params; // <--- This line is the fix!

    const data = await getProjectData(category, slug);
    
    if (!data) notFound();

    const { metadata, content } = data;

    return (
        <>
            <Header coverImage={metadata.cover} />

            <article className="p-5 prose dark:prose-invert prose-img:rounded-lg max-w-none mx-auto">
                <header className="mb-8 not-prose border-b border-border pb-4">
                    <h1 className="text-3xl font-mono font-bold">
                        {metadata.emoji} {metadata.title}
                    </h1>
                    <div className="text-sm text-gray-500 mt-2 font-mono">
                        {metadata.date && new Date(metadata.date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric'
                        })}
                    </div>
                </header>

                <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                >
                    {content}
                </ReactMarkdown>
            </article>
        </>
    );
}