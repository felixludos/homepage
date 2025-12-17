'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw'; 

const GREETINGS = [
    "Hello", "Hallo", "Hola", "வணக்கம்", "ഹലോ", "ជំរាបសួរ", "안녕",
    "Bonjour", "Ciao", "Aloha", "Hej", "Hei", "Tere", "Привет",
    "Сәлам", "Сайн уу", "你好", "こんにちは", "Szia", "Ahoj",
    "Grüezi", "مرحبا", "ሰላም", "Jambo", "Muraho", "Xin chào", "Kumusta"
];

export default function HomeMarkdown({ content }: { content: string }) {
    const [greeting, setGreeting] = useState('Hello');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const random = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
        setGreeting(random);
    }, []);

    const finalContent = mounted 
        ? content.replace(/\{greeting\}/g, greeting)
        : content.replace(/\{greeting\}/g, 'Hello');

    return (
        <div className="px-6 sm:px-10 py-6 max-w-[720px] mx-auto">
            <div className="prose dark:prose-invert max-w-none 
                prose-h1:text-5xl prose-h1:font-mono prose-h1:font-bold prose-h1:mb-8 prose-h1:text-foreground
                prose-p:text-lg prose-p:font-sans prose-p:leading-relaxed prose-p:text-foreground/90
                prose-a:text-link prose-a:no-underline hover:prose-a:underline
                prose-img:my-6 prose-img:rounded-lg">
                
                <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex, rehypeRaw]}
                >
                    {finalContent}
                </ReactMarkdown>
            </div>
        </div>
    );
}