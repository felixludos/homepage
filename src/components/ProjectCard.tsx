'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ProjectMetadata } from '@/lib/data';
import { useState, MouseEvent } from 'react';
import { FaGithub, FaGlobe, FaBookOpen } from 'react-icons/fa';

export default function ProjectCard({ project, gallery }: { project: ProjectMetadata, gallery: string }) {
  const [isModalOpen, setModalOpen] = useState(false);
  const coverUrl = project.thumbnail || project.cover || '/assets/ideal_city.jpg';

  // Handle the image click to open modal
  const handleImageClick = (e: MouseEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
    setModalOpen(true);
  };

  return (
    <>
      {/* 1. Outer container is now a DIV, not a Link. relative is needed for the fill-trick. */}
      <div className="relative group flex flex-row h-32 sm:h-36 border border-border bg-card rounded-lg overflow-hidden transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-xl">
          
          {/* Left: Content */}
          <div className="flex-1 p-3 flex flex-col justify-between">
              
              {/* Title & Emoji */}
              <div className="flex items-center gap-2">
                  {project.emoji && <span className="text-xl">{project.emoji}</span>}
                  
                  {/* 2. The Main Link is here. 
                      'before:absolute before:inset-0' stretches this link's hit-area to fill the card.
                  */}
                  <Link 
                    href={`/${gallery}/${project.slug}`} 
                    className="text-lg sm:text-xl font-bold font-mono leading-tight group-hover:text-link transition-colors before:absolute before:inset-0 before:z-0"
                  >
                    {project.title}
                  </Link>
              </div>
              
              {/* Description */}
              <p className="text-xs sm:text-sm text-foreground/80 line-clamp-2 font-serif leading-relaxed pointer-events-none">
                  {project.description}
              </p>

              {/* Footer: Links & Date */}
              {/* 3. Z-Index 10 ensures these buttons are clickable on top of the card link */}
              <div className="flex justify-between items-end mt-1 relative z-10">
                  <div className="flex gap-3 text-base">
                      {project.url && <a href={project.url} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGlobe /></a>}
                      {project.repo && <a href={`https://github.com/${project.repo}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaGithub /></a>}
                      {project.arxiv && <a href={`https://arxiv.org/abs/${project.arxiv}`} target="_blank" className="hover:text-link hover:scale-110 transition-transform"><FaBookOpen /></a>}
                  </div>
                  
                  <span className="text-[10px] sm:text-xs font-mono opacity-60 uppercase tracking-wide pointer-events-none">
                      {project.date ? new Date(project.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : ''}
                  </span>
              </div>
          </div>

          {/* Right: Square Cover Image */}
          {/* 4. Image also needs z-10 to be clickable for the modal */}
          <div 
              className="w-32 sm:w-36 h-full relative cursor-zoom-in border-l border-border shrink-0 z-10"
              onClick={handleImageClick}
          >
              <Image 
                  src={coverUrl} 
                  alt={project.title} 
                  fill 
                  className="object-cover transition-opacity duration-300 group-hover:opacity-90"
                  sizes="(max-width: 640px) 128px, 144px"
              />
          </div>
      </div>

      {/* Image Modal */}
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