'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ProjectMetadata } from '@/lib/data';
import { useState, MouseEvent } from 'react';
import { FaGithub, FaGlobe, FaBookOpen } from 'react-icons/fa';

export default function ProjectCard({ project, gallery }: { project: ProjectMetadata, gallery: string }) {
  const [isModalOpen, setModalOpen] = useState(false);
  const coverUrl = project.thumbnail || project.cover || '/assets/ideal_city.jpg';

  const handleImageClick = (e: MouseEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
    setModalOpen(true);
  };

  return (
    <>
      {/* Card Container */}
      <div className="relative group flex flex-row h-32 border border-border bg-card rounded-lg overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg">
          
          {/* Left: Content (Takes up 66%) */}
          <div className="flex-[2] p-3 flex flex-col relative">
              
              {/* Header: Title */}
              <div className="flex items-center gap-2 mb-1">
                  {project.emoji && <span className="text-xl shrink-0">{project.emoji}</span>}
                  
                  {/* The Main Link (Stretches to fill card) */}
                  <Link 
                    href={`/${gallery}/${project.slug}`} 
                    className="text-lg font-bold font-mono leading-tight group-hover:text-link transition-colors line-clamp-1 before:absolute before:inset-0 before:z-0"
                  >
                    {project.title}
                  </Link>
              </div>
              
              {/* Description (Sans font, tighter leading) */}
              <p className="text-xs sm:text-sm text-foreground/80 font-sans leading-snug line-clamp-3 pointer-events-none mb-auto">
                  {project.description}
              </p>

              {/* Footer: Links & Date (Z-index 10 to float above card link) */}
              <div className="flex justify-between items-end relative z-10 pt-1">
                  <div className="flex gap-3 text-base">
                      {project.url && <a href={project.url} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGlobe /></a>}
                      {project.repo && <a href={`https://github.com/${project.repo}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGithub /></a>}
                      {project.arxiv && <a href={`https://arxiv.org/abs/${project.arxiv}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaBookOpen /></a>}
                  </div>
                  
                  <span className="text-[10px] font-mono opacity-60 uppercase tracking-wide pointer-events-none">
                      {project.date ? new Date(project.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : ''}
                  </span>
              </div>
          </div>

          {/* Right: Cover Image (Takes up 33% - Larger now) */}
          <div 
              className="flex-1 relative cursor-zoom-in border-l border-border z-10 h-full"
              onClick={handleImageClick}
          >
              <Image 
                  src={coverUrl} 
                  alt={project.title} 
                  fill 
                  className="object-cover transition-opacity duration-300 group-hover:opacity-90"
                  sizes="(max-width: 640px) 33vw, 200px"
              />
          </div>
      </div>

      {/* Modal remains the same... */}
      {isModalOpen && (
        <div 
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
            onClick={() => setModalOpen(false)}
        >
            <div className="relative max-w-4xl max-h-screen">
                <Image 
                    src={coverUrl} 
                    alt={project.title} 
                    width={800} 
                    height={800} 
                    className="rounded-lg shadow-2xl object-contain max-h-[90vh] w-auto bg-black"
                />
            </div>
        </div>
      )}
    </>
  );
}