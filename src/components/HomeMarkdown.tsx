'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
// Allows html in markdown (like your <img align="right"> tags)
import rehypeRaw from 'rehype-raw'; 

const GREETINGS = [
    "Hello", "Hallo", "Hola", "வணக்கம்", "ഹലോ", "ជំរាបសួរ", "안녕",
    "Bonjour", "Ciao", "Aloha", "Hej", "Hei", "Tere", "Привет",
    "Сәлам", "Сайн уу", "你好", "こんにちは", "Szia", "Ahoj",
    "Grüezi", "مرحبا", "ሰላም", "Jambo", "Muraho", "Xin chào", "Kumusta"
];

export default function HomeMarkdown({ content }: { content: string }) {
    // Default to "Hello" during server rendering to prevent hydration mismatch
    const [greeting, setGreeting] = useState('Hello');
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const random = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
        setGreeting(random);
    }, []);

    // Only swap the text if mounted on the client
    const finalContent = mounted 
        ? content.replace(/\{greeting\}/g, greeting)
        : content.replace(/\{greeting\}/g, 'Hello');

    return (
        <div className="prose dark:prose-invert prose-img:rounded-lg max-w-none">
            <ReactMarkdown
                remarkPlugins={[remarkMath]}
                rehypePlugins={[rehypeKatex, rehypeRaw]} // rehypeRaw allows your HTML <img> tags
                components={{
                    // Optional: Custom styling for specific elements if needed
                }}
            >
                {finalContent}
            </ReactMarkdown>
        </div>
    );
}