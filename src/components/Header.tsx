'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Header({ coverImage }: { coverImage?: string }) {
    const pathname = usePathname();

    // Updated to lowercase
    const navLinks = [
        { name: 'research', href: '/research' },
        { name: 'projects', href: '/projects' },
        { name: 'games', href: '/games' },
        { name: 'essays', href: '/essays' },
    ];

    const bgImage = coverImage || '/assets/ideal_city.jpg';

    return (
        <div className="flex flex-col w-full mb-8">
            <div 
                className="w-full h-[240px] bg-cover bg-center relative"
                style={{ backgroundImage: `url(${bgImage})` }}
            />
            <nav className="flex items-center justify-center border-y border-border bg-background py-3 sticky top-0 z-50">
                <div className="flex w-full max-w-lg justify-between px-4 font-mono">
                    {navLinks.map((link) => {
                        const isActive = pathname.startsWith(link.href);
                        return (
                            <Link
                                key={link.name}
                                href={link.href}
                                className={`text-xl transition-colors hover:text-link ${
                                    isActive ? 'text-link font-bold' : 'text-foreground'
                                }`}
                            >
                                {link.name}
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}