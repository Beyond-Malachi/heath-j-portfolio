import { useState } from 'react';
import './App.css';

interface Project {
  id: number;
  title: string;
  description: string;
}

/*
function ReinforcePositiveAttitude() {
  const wordList = [
    "lucky", "successful", "dynamic", "enthusiastic", "happy",
    "joyful", "vibrant", "optimistic", "confident", "radiant",
    "grateful", "inspired", "passionate", "cheerful", "energetic",
    "creative", "motivated", "compassionate", "resilient", "brilliant",
    "charismatic", "generous", "harmonious", "focused", "courageous",
    "friendly", "hopeful", "kind-hearted", "positive", "driven"
  ];

  const [index, setIndex] = useState(0);

  const moveToNextWord = () => {
    setIndex((prevIndex) => (prevIndex + 1) % wordList.length);
  };

  return (
    <>
      <div>
        Today, I feel {wordList[index]}.
      </div>
      <button onClick={moveToNextWord}>Refresh Mood</button>
    </>
  );
}
*/

function DisplayPortfolioHomepage() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  
  const projects: Project[] = [
    { id: 1, title: 'Reduce Learning', description: "An e-learning platform which is centred on learner-task interaction and draws on Petty's EDUCARE? mnemonic." },
    { id: 2, title: 'Jingle Tweaker', description: "A music composition tool that generates slight variations on a riff or jingle by tweaking the melody, rhythm, or chords."},
    { id: 3, title: 'Strictly Better', description: "A collectible card game manager which focuses on grouping then ranking cards with similar effects."},
    { id: 4, title: 'Group-Us-Uniquely', description: "A teaching tool for repeatedly organising a class into groups over several rounds with no partner duplication."},
    { id: 5, title: 'Writing Assessment Supporter', description: "A text-analyser that highlights key features to support assessment of papers for written English language exams." },
  ];

  return (
    <div id="portfolio-site" className="portfolio-site">

      {/* -------------------------- QUICK LINKS -------------------------- */}
      <div className="quick-links">
        <nav>
          <ul>
            <li><a href="#portfolio-site">Return to Top</a></li>
            <li><a href="#about-me">About Me</a></li>
            <li><a href="#projects">Projects</a></li>
            <li><a href="#testimonials">Testimonials</a></li>
            <li><a href="#blog">Blogs</a></li>
          </ul>
        </nav>
      </div>

      {/* -------------------------- TITLE & INTRO  -------------------------- */}
      <header className="site-title">
        <h1>Heath Jeffrey</h1>
        <h2>from Language and Linguistics to Software Engineering </h2>
      </header>

      <section className="intro">
        <p>
          Hi, welcome to my portfolio.  Thank you for taking the time to find out more about my transition from English language teacher to software engineer.  
          As a learner, teacher, assessor, supervisor, and teacher trainer, I gained experience in such unique business contexts and had the privilege of interacting and collaborating with amazing students, teachers, peers, and mentors.
          I trust you'll see how these experiences have led to an enthusiasm for meaningful, engaging application design and development with an emphasis on clean, maintainable code and architecture. 
        </p>
      </section>

      {/* -------------------------- CONTACT DETAILS -------------------------- */}
      <section className="contact-details">
        <p>   
          <a href="https://www.linkedin.com/in/heath-jeffrey-334a4893/" target="_blank" rel="noopener noreferrer">
            <i className="fab fa-linkedin"></i>
          </a>
          <a href="https://github.com/Beyond-Malachi" target="_blank" rel="noopener noreferrer">
            <i className="fab fa-github"></i>
          </a>
          <a href="mailto:heath.jeffrey@gmail.com" target="_blank" rel="noopener noreferrer">
            <i className="fas fa-envelope"></i> heath.jeffrey@gmail.com
          </a>  
        </p>
      </section>

      {/* -------------------------- ABOUT ME -------------------------- */}
      <section id="about-me" className="about-me">
        <h2>About Me</h2>
        <p>*** Pending a more detailed follow on to the intro. ***</p>
      </section>
      
      {/* -------------------------- PROJECTS -------------------------- */}
      <section id="projects" className="projects">
        <h2>Projects</h2>
        <div className="project-list">
          {projects.map((project) => (
            <button key={project.id} onClick={() => setSelectedProject(project)}>
              <img src={`path/to/thumbnail/${project.id}.jpg`} alt={project.title} />
              <p>{project.title}</p>
            </button>
          ))}
        </div>

        <div className="project-details">
          {selectedProject ? (
            <div>
              <h3>{selectedProject.title}</h3>
              <p>{selectedProject.description}</p>
            </div>
            ) : (
            <p>Select a project to see details</p>
          )}
        </div>
      </section>

      {/* -------------------------- TESTIMONIALS -------------------------- */}
      <section id="testimonials" className="testimonials">
        <h2>Testimonials</h2>
        <p>"Positive quote from an ECU project team member" - Team Member Name</p>
      </section>

      {/* -------------------------- BLOG -------------------------- */}
      <section id="blog" className="blog">
        <h2>Blog</h2>
        <article>
          <h3>A journey from expat teacher in China to software engineer back home</h3>
          <p>Simple story about my transition and goals.</p>
        </article>
      </section>                                     
    </div>
  );
}


export default DisplayPortfolioHomepage

























