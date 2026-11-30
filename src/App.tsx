import { useEffect, useState } from 'react';
import NumberPuzzleApp from './number-puzzle/NumberPuzzleApp';
import SectorSimStudioApp from './sector-sim-studio/SectorSimStudioApp';
import JingleTweakerApp from './jingle-tweaker/JingleTweakerApp';
import './App.css';

type ProjectLink = {
  type: 'github-repository' | 'live-demo' | 'design-report' | 'test-report';
  url: string;
};

type ProjectMedia =
  | {
      type: 'image';
      src: string;
      title: string;
      alt?: string;
    }
  | {
      type: 'pdf';
      src: string;
      title: string;
    }
  | {
      type: 'youtube';
      videoId: string;
      title: string;
    };

const projectLinkLabels: Record<ProjectLink['type'], string> = {
  'github-repository': 'GitHub Repository',
  'live-demo': 'Live Demo',
  'design-report': 'PDF Design Report',
  'test-report': 'PDF Test Report',
};

function ProjectImage({
  media,
}: {
  media: Extract<ProjectMedia, { type: 'image' }>;
}) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <p className="media-unavailable">
        Could not load <code>{media.src}</code>. Add the file to the matching
        location under <code>public</code>, then reload the page.
      </p>
    );
  }

  return (
    <img
      src={media.src}
      alt={media.alt ?? media.title}
      onError={() => setUnavailable(true)}
    />
  );
}

function ProjectMediaViewer({ media }: { media: ProjectMedia[] }) {
  if (media.length === 0) {
    return (
      <p className="media-empty">
        Project images, video, or documents will appear here when available.
      </p>
    );
  }

  return (
    <div className="project-media-list">
      {media.slice(0, 3).map((item) => (
        <figure
          className="project-media-item"
          key={
            item.type === 'youtube'
              ? `${item.type}-${item.videoId}`
              : `${item.type}-${item.src}`
          }
        >
          {item.type === 'image' ? (
            <ProjectImage media={item} />
          ) : item.type === 'youtube' ? (
            <iframe
              className="youtube-embed"
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}`}
              title={item.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <iframe src={item.src} title={item.title} />
          )}
          <figcaption>{item.title}</figcaption>
        </figure>
      ))}
    </div>
  );
}

interface Project {
  id: string;
  title: string;
  description: string;
  details: string;
  links: ProjectLink[];
  media: ProjectMedia[];
}

const projects: Project[] = [
  {
    id: 'reduce-learning',
    title: 'Reduce Learning',
    description:
      "An e-learning platform centred on learner-task interaction and inspired by Petty's EDUCARE mnemonic.",
    details:
      'Reduce Learning explores how clear, focused learning tasks can help learners engage with new material. Its design draws on the EDUCARE mnemonic and experience in language teaching, assessment, and teacher training.',
    links: [],
    media: [],
  },
  {
    id: 'jingle-tweaker',
    title: 'Jingle Tweaker',
    description:
      'A music composition tool that creates variations on a riff by tweaking its melody, rhythm, or chords.',
    details:
      'Jingle Tweaker is a creative tool for exploring small musical changes. Starting with a short riff or jingle, users can experiment with variations to its melody, rhythm, and chords.',
    links: [],
    media: [
      {
        type: 'image',
        src: '/media/projects/jingle-tweaker/JingleTweakerMock.jpg',
        title: 'Jingle Tweaker mock screenshot',
        alt: 'Mock screenshot of the Jingle Tweaker project',
      },
    ],
  },
  {
    id: 'strictly-better',
    title: 'Strictly Better',
    description:
      'A collectible card game manager for grouping and ranking cards with similar effects.',
    details:
      'Strictly Better helps players compare cards with related effects, organise them into meaningful groups, and rank the options within each group.',
    links: [],
    media: [],
  },
  {
    id: 'group-us-uniquely',
    title: 'Group-Us-Uniquely',
    description:
      'A teaching tool for creating class groups over several rounds without repeating partners.',
    details:
      'Group-Us-Uniquely supports teachers who need to organise a class into groups across multiple rounds. It aims to avoid pairing the same learners together more than once.',
    links: [],
    media: [],
  },
  {
    id: 'writing-assessment-supporter',
    title: 'Writing Assessment Supporter',
    description:
      'A text analyser that highlights key features to support written English exam assessment.',
    details:
      'Writing Assessment Supporter analyses a piece of text and highlights features that can help assess written English exam responses. It is intended as a support for assessment, not a replacement for teacher judgement.',
    links: [],
    media: [],
  },
];

type PageId =
  | 'home'
  | 'blog'
  | 'number-puzzle'
  | 'app-2'
  | 'jingle-tweaker'
  | 'app-4'
  | 'app-5';
type Theme = 'light' | 'dark';

const themeStorageKey = 'portfolio-theme';

const pages: { id: PageId; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'blog', label: 'Blog' },
  { id: 'number-puzzle', label: 'Number Puzzle' },
  { id: 'app-2', label: 'Sector Sim Studio' },
  { id: 'jingle-tweaker', label: 'Jingle Tweaker' },
  { id: 'app-4', label: 'App 4' },
  { id: 'app-5', label: 'App 5' },
];

function getSavedTheme(): Theme {
  try {
    const savedTheme =
      localStorage.getItem(themeStorageKey) ??
      localStorage.getItem('psych-pattern-puzzle-theme');
    return savedTheme === 'dark' ? 'dark' : 'light';
  } catch (error) {
    console.error('Unable to load the saved site theme.', error);
    return 'light';
  }
}

function getPageFromHash(): PageId {
  const pageId = window.location.hash.slice(1);
  return pages.some((page) => page.id === pageId)
    ? (pageId as PageId)
    : 'home';
}

function DisplayPortfolioHomepage() {
  const [activePage, setActivePage] = useState<PageId>(getPageFromHash);
  const [theme, setTheme] = useState<Theme>(getSavedTheme);
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => projects[Math.floor(Math.random() * projects.length)].id,
  );
  const selectedProject = projects.find(
    (project) => project.id === selectedProjectId,
  )!;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch (error) {
      console.error('Unable to save the selected site theme.', error);
    }
  }, [theme]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      setActivePage(getPageFromHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  return (
    <div id="top" className="portfolio-site" data-theme={theme}>
      <div className="quick-links">
        <nav aria-label="Main navigation">
          <ul>
            {pages.map((page) => (
              <li key={page.id}>
                <a
                  href={`#${page.id}`}
                  aria-current={activePage === page.id ? 'page' : undefined}
                >
                  {page.label}
                </a>
              </li>
            ))}
            <li className="return-to-top">
              <a href="#top">Return to Top</a>
            </li>
            <li className="theme-controls">
              <div role="group" aria-label="Site theme">
                <button
                  type="button"
                  className="theme-button"
                  aria-pressed={theme === 'light'}
                  onClick={() => setTheme('light')}
                >
                  Light
                </button>
                <button
                  type="button"
                  className="theme-button"
                  aria-pressed={theme === 'dark'}
                  onClick={() => setTheme('dark')}
                >
                  Dark
                </button>
              </div>
            </li>
          </ul>
        </nav>
      </div>

      <main className="page-content">
        {activePage === 'home' ? (
          <>
            <header className="site-title">
              <h1>Heath Jeffrey</h1>
              <h2>from Language and Linguistics to Software Engineering</h2>
            </header>

            <section className="intro">
              <p>
                Hi, welcome to my portfolio. Thank you for taking the time to
                find out more about my transition from English language teacher
                to software engineer. As a learner, teacher, assessor,
                supervisor, and teacher trainer, I gained experience in such
                unique business contexts and had the privilege of interacting
                and collaborating with amazing students, teachers, peers, and
                mentors. I trust you&apos;ll see how these experiences have led
                to an enthusiasm for meaningful, engaging application design
                and development with an emphasis on clean, maintainable code
                and architecture.
              </p>
            </section>

            <section className="contact-details" aria-label="Contact links">
              <p>
                <a
                  href="https://www.linkedin.com/in/heath-jeffrey-334a4893/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                >
                  <i className="fab fa-linkedin" aria-hidden="true"></i>
                </a>
                <a
                  href="https://github.com/Beyond-Malachi"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                >
                  <i className="fab fa-github" aria-hidden="true"></i>
                </a>
                <a href="mailto:heath.jeffrey@gmail.com">
                  <i className="fas fa-envelope" aria-hidden="true"></i>{' '}
                  heath.jeffrey@gmail.com
                </a>
              </p>
            </section>

            <section id="about-me" className="about-me content-section">
              <h2>About Me</h2>
              <p>*** Pending a more detailed follow on to the intro. ***</p>
            </section>

            <section id="projects" className="projects content-section">
              <div className="section-heading">
                <p className="eyebrow">Selected work</p>
                <h2>Projects</h2>
                <p>Choose a project to explore what I&apos;ve been working on.</p>
              </div>

              <div className="projects-layout">
                <nav className="project-menu" aria-label="Choose a project">
                  {projects.map((project) => (
                    <button
                      className={`project-option${project.id === selectedProjectId ? ' is-selected' : ''}`}
                      key={project.id}
                      type="button"
                      aria-pressed={project.id === selectedProjectId}
                      onClick={() => setSelectedProjectId(project.id)}
                    >
                      <span className="project-option-title">
                        {project.title}
                      </span>
                      <span className="project-option-description">
                        {project.description}
                      </span>
                    </button>
                  ))}
                </nav>

                <article className="project-details" aria-live="polite">
                  <header className="project-detail-heading">
                    <p className="eyebrow">Project overview</p>
                    <h3>{selectedProject.title}</h3>
                  </header>

                  <section className="project-detail-section">
                    <h4>About this project</h4>
                    <p>{selectedProject.details}</p>
                  </section>

                  <section className="project-detail-section">
                    <h4>Project links</h4>
                    {selectedProject.links.length > 0 ? (
                      <ul className="project-links">
                        {selectedProject.links.map((link) => (
                          <li key={link.url}>
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {projectLinkLabels[link.type]}
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="section-placeholder">
                        Add links here for a GitHub repository, Vercel live
                        demo, or design and test report PDFs.
                      </p>
                    )}
                  </section>

                  <section className="project-detail-section">
                    <h4>Project media</h4>
                    <ProjectMediaViewer media={selectedProject.media} />
                  </section>
                </article>
              </div>
            </section>

            <section id="testimonials" className="testimonials content-section">
              <h2>Testimonials</h2>
              <p>
                &quot;Positive quote from an ECU project team member&quot; -
                Team Member Name
              </p>
            </section>
          </>
        ) : activePage === 'blog' ? (
          <section className="standalone-page content-section">
            <p className="eyebrow">Blog</p>
            <h1>Blogs</h1>
            <p className="development-status">Under development</p>
            <p>No target deadline has been set.</p>
          </section>
        ) : activePage === 'number-puzzle' ? (
          <NumberPuzzleApp theme={theme} />
        ) : activePage === 'app-2' ? (
          <SectorSimStudioApp />
        ) : activePage === 'jingle-tweaker' ? (
          <JingleTweakerApp />
        ) : (
          <section className="standalone-page content-section">
            <p className="eyebrow">{activePage === 'app-4' ? 'App 4' : 'App 5'}</p>
            <h1>{activePage === 'app-4' ? 'App 4' : 'App 5'}</h1>
            <p className="development-status">Pending</p>
            <p>
              This page is reserved for a future app.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default DisplayPortfolioHomepage;
