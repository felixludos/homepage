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
      {/* Taller Card (h-40) */}
      <div className="relative group flex flex-row h-40 border border-border bg-card rounded-lg overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg">
          
          {/* Left: Content - Flex column with justify-between to fill space */}
          <div className="flex-[2] p-4 flex flex-col justify-between relative">
              
              {/* Header: Title */}
              <div className="flex items-start gap-3">
                  {project.emoji && <span className="text-2xl mt-1 shrink-0">{project.emoji}</span>}
                  
                  {/* The Main Link (Stretches to fill card) */}
                  <Link 
                    href={`/${gallery}/${project.slug}`} 
                    className="text-xl sm:text-2xl font-bold font-mono leading-tight group-hover:text-link transition-colors line-clamp-2 before:absolute before:inset-0 before:z-0"
                  >
                    {project.title}
                  </Link>
              </div>
              
              {/* Description (Larger text, sans-serif) */}
              <p className="text-sm sm:text-base text-foreground/80 font-sans leading-snug line-clamp-2 pointer-events-none">
                  {project.description}
              </p>

              {/* Footer: Links & Date (Larger icons) */}
              <div className="flex justify-between items-end relative z-10">
                  <div className="flex gap-4 text-xl sm:text-2xl">
                      {project.url && <a href={project.url} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGlobe /></a>}
                      {project.repo && <a href={`https://github.com/${project.repo}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGithub /></a>}
                      {project.arxiv && <a href={`https://arxiv.org/abs/${project.arxiv}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaBookOpen /></a>}
                  </div>
                  
                  <span className="text-xs sm:text-sm font-mono opacity-60 uppercase tracking-wide pointer-events-none">
                      {project.date ? new Date(project.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : ''}
                  </span>
              </div>
          </div>

          {/* Right: Cover Image (33% width) */}
          <div 
              className="flex-1 relative cursor-zoom-in border-l border-border z-10 h-full"
              onClick={handleImageClick}
          >
              <Image 
                  src={coverUrl} 
                  alt={project.title} 
                  fill 
                  className="object-cover transition-opacity duration-300 group-hover:opacity-90"
                  sizes="(max-width: 640px) 33vw, 240px"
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