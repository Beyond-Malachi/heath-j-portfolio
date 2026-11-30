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
                to software engineer. 
                
                As a learner, teacher, assessor, supervisor, and teacher trainer, 
                I gained experience in a range of unique business contexts and 
                had the privilege of interacting and collaborating with amazing 
                students, teachers, peers, and mentors. I trust you&apos;ll see 
                how these experiences have led to an enthusiasm for meaningful, 
                engaging application design and development with an emphasis on 
                meeting user requirements and clean, maintainable code and 
                architecture.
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
                <a href="mailto:heath.jeffrey@outlook.com">
                  <i className="fas fa-envelope" aria-hidden="true"></i>{' '}
                  heath.jeffrey@gmail.com
                </a>
              </p>
            </section>

            <section id="about-me" className="about-me content-section">
              <h2>About My Projects</h2>
              <p>
                Below, I&apos;ve selected a handful of projects to demonstrate the practical,  
                (mock) user-focused, business contexts frequently used in my CS degree 
                course assessment tasks. I have not included examples of systems analysis
                and design documentation, architectural design, or test development projects.
                I&apos;m happy to share examples on request.

                You can also explore a few of my personal projects which are built into 
                this portfolio, by following the menu links at the top. These are mostly
                passion projects with a connection to my hobbies, previous career, or recent
                job seeking experiences:
                 
                 * Number Puzzle: A guess the next number in the sequence puzzle, inspired 
                 by a psychometric test that was part of a forward deployed software engineer.
                 I was out of practice with that type of thinking and couldn&apos;t find a
                 suitable app to get exactly the kind of practice I wanted. The &apos;Psychometric
                 Pattern Pilot&apos; is a prototype for solving that need.
                 
                 * Sector Sim Studio: An LLM-enabled role-play simulator intended for 
                 educational purposes. As an English language teacher, I had long wished students 
                 could practice communicating with the low-anxiety safety of an AI partner in 
                 specific contexts. I saw a similar need in vocational training courses (for 
                 conventional contexts involving nurse and patient, barista and customer, baker 
                 and health inspector, and more). And, as a computer science student, I wished 
                 systems analysis tasks helped more with stakeholder engagement and requirements 
                 gathering skills. This is I was out of practice with that type of thinking and 
                 couldn&apos;t find a suitable app to get exactly the kind of practice I wanted. 
                 The &apos;Psychometric Pattern Pilot&apos; is a demo version of a configurable 
                 solution that could be used across such contexts.
                 
                 * Jingle Tweaker: I compose music, mostly on a piano, as a hobby. The &apos;Jingle 
                 Tweaker&apos; is a bit of an experiment to possibly help with composing. The idea 
                 was  that it could inspire slight tweaks in melody, rhythm, and (for later 
                 extension) chord.

                 * Writing Assessment Supporter: As a language teacher and a language examiner, I am
                 familiar with the challenges involved in assessing writing tasks. From the partially 
                 subjective nature of such assessment, to the detailed analysis of disparate 
                 categories such as lexis, grammar, coherence and cohesion, and task relevance, it 
                 would be great to have support. I have also seen increasing attempts to replace 
                 assessment with AI tools. But, what if it human assessor and AI cooperate? This 
                 is the next tool I plan to add (App 4).
                 
                 * Groupifier: As trainer, I frequently want to assign students and trainees to pairs 
                 or small groups, for discussion and collaborative problem-solving, for example. But, 
                 I'd like to maximise the variety of different partners each trainee collaborates with
                 across a few tasks/re-groupings. The &apos;groupifier&apos; will organise pairs or groups
                 arbitrarily for one round. For consecutive rounds, however, it will re-organise them
                 in a way that restricts repeat partners and maximises new partner combinations. 
                 I have a brute-force version that does the basic job, but want to try a more advanced
                 version as a future tool I plan to add (App 5).
              </p>
            </section>

            <section id="projects" className="projects content-section">
              <div className="section-heading">
                <h2>Selected Projects</h2>
                <p>Choose a project from the options on the left to explore these select projects.</p>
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
