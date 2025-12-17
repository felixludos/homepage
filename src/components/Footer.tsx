import Link from 'next/link';

export default function Footer() {
    return (
        // Outer container: Positions the footer at the bottom, centered
        <footer className="fixed bottom-0 left-0 w-full z-40 flex justify-center pointer-events-none">
            
            {/* Inner container: Matches the site width (720px) and adds the background/borders */}
            <div className="w-full max-w-[720px] bg-card/95 backdrop-blur-sm border-t border-x border-border h-12 flex items-center justify-center font-mono text-xs sm:text-sm text-foreground/70 pointer-events-auto">
                
                <span>© {new Date().getFullYear()} </span>
                
                {/* Clickable Name */}
                <Link 
                    href="/" 
                    className="ml-2 font-bold text-foreground hover:text-link hover:underline decoration-2 underline-offset-4 transition-all"
                    title="Return to Homepage"
                >
                    Felix Leeb
                </Link>
                
            </div>
        </footer>
    );
}