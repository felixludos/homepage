import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import matter from 'gray-matter';

// Define the root content directory
const CONTENT_DIR = path.join(process.cwd(), 'content');

// --- TYPES ---

export type ProjectLevel = 'idea' | 'draft' | 'preview' | 'done' | 'published' | 'archived';

export interface ProjectMetadata {
  slug: string;           // The filename (without .md)
  title: string;
  date?: string;          // ISO date string or raw string
  cover?: string;         // URL or path to image
  thumbnail?: string;     // Optional smaller image
  emoji?: string;         // Emoji icon
  description?: string;
  level?: ProjectLevel;
  repo?: string;          // GitHub username/repo
  arxiv?: string;         // ArXiv ID
  url?: string;           // External link
  order?: number;         // Manual sort order
  hidden?: boolean;       // Hide from gallery
  [key: string]: any;     // Allow arbitrary extra fields
}

export interface GalleryConfig {
    type: 'gallery' | 'simple';
    title: string;
    cover?: string;
    posts?: Record<string, Partial<ProjectMetadata>>; // Overrides from YAML
}

// --- CORE FUNCTIONS ---

// 1. Get the Central Configuration (_toc.yaml)
export function getSiteStructure(): Record<string, GalleryConfig> {
  const tocPath = path.join(CONTENT_DIR, '_toc.yaml');
  
  if (!fs.existsSync(tocPath)) {
    console.warn('Warning: _toc.yaml not found in content directory.');
    return {};
  }

  const fileContents = fs.readFileSync(tocPath, 'utf8');
  return yaml.load(fileContents) as Record<string, GalleryConfig>;
}

// 2. Get all projects for a specific gallery (e.g., 'research', 'projects')
//    This merges File System data (markdown) with Configuration data (YAML).
export async function getGalleryPosts(gallery: string): Promise<ProjectMetadata[]> {
  const structure = getSiteStructure();
  const galleryConfig = structure[gallery] || {}; 

  const galleryPath = path.join(CONTENT_DIR, gallery);
  let files: string[] = [];

  // Safely check if the folder exists
  if (fs.existsSync(galleryPath)) {
    try {
      files = fs.readdirSync(galleryPath).filter(file => file.endsWith('.md'));
    } catch (err) {
      console.error(`Error reading directory ${galleryPath}:`, err);
    }
  } else {
    // If the folder doesn't exist, we just return empty, unless strict mode is needed
    return [];
  }

  // Process each markdown file
  const projects: ProjectMetadata[] = files.map((filename) => {
    const slug = filename.replace(/\.md$/, '');
    const filePath = path.join(galleryPath, filename);
    
    // Read Markdown Frontmatter
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const { data } = matter(fileContent);

    // Get YAML Overrides (if any)
    // This allows you to set 'order' in _toc.yaml without editing the MD file
    const yamlOverrides = galleryConfig.posts?.[slug] || {};

    // Merge: YAML overrides take precedence over Markdown frontmatter, 
    // but usually we rely on Markdown for content and YAML for structure.
    return {
      slug,
      title: data.title || slug, // Fallback title
      ...data,
      ...yamlOverrides,
    } as ProjectMetadata;
  });

  // Filter hidden posts
  const visibleProjects = projects.filter(p => !p.hidden);

  // Sort Logic:
  // 1. Higher 'order' value comes first (descending)
  // 2. If 'order' is missing or equal, sort by 'date' (newest first)
  return visibleProjects.sort((a, b) => {
    const orderA = a.order ?? 0;
    const orderB = b.order ?? 0;
    
    // Sort by Order
    if (orderA !== orderB) {
      return orderB - orderA; // Descending (10 shows before 1)
    }

    // Sort by Date (Tie-breaker)
    const dateA = a.date ? new Date(a.date).getTime() : 0;
    const dateB = b.date ? new Date(b.date).getTime() : 0;
    
    return dateB - dateA; // Descending (Newest shows first)
  });
}

// 3. Get Single Project Data (Content + Metadata)
export async function getProjectData(gallery: string, slug: string) {
  // We need the structure to check for overrides (like title or cover overrides in YAML)
  const structure = getSiteStructure();
  const galleryConfig = structure[gallery] || {};
  const yamlOverrides = galleryConfig.posts?.[slug] || {};

  const filePath = path.join(CONTENT_DIR, gallery, `${slug}.md`);

  if (!fs.existsSync(filePath)) {
    return null;
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(fileContent);

  const metadata = {
    slug,
    ...data,
    ...yamlOverrides,
  } as ProjectMetadata;

  return {
    metadata,
    content,
  };
}

// 4. Get Simple Page (e.g., home.md)
export async function getSimplePage(filename: string) {
  const filePath = path.join(CONTENT_DIR, `${filename}.md`);
  
  // Default fallback if file doesn't exist
  if (!fs.existsSync(filePath)) {
    console.warn(`Page not found: ${filename}.md`);
    return {
      metadata: { title: 'Page Not Found', cover: '/assets/ideal_city.jpg' },
      content: '# Content Not Found\n\nPlease create `content/' + filename + '.md`',
    };
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { data, content } = matter(fileContent);

  return {
    metadata: data,
    content,
  };
}