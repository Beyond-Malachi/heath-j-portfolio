import { useState } from 'react';
import './App.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLinkedin, faGithub, faEmail } from '@fortawesome/free-brands-svg-icons';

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
    { id: 1, title: 'Project 1', description: 'Details about project 1' },
    { id: 2, title: 'Project 2', description: 'Details about project 2' },
    { id: 3, title: 'Project 3', description: 'Details about project 3' },
  ];

  return (
    <div className="portfolio-site">
      
      <div className="quick-links">
        <nav>
          <ul>
            <li><a href="#about">About Me</a></li>
            <li><a href="#projects">Projects</a></li>
            <li><a href="#testimonials">Testimonials</a></li>
            <li><a href="#blog">Blogs</a></li>
          </ul>
        </nav>
      </div>

      <header className="site-title">
        <h1>Title will go here</h1>
      </header>

      <section className="contact-details">
        
        <a href="https://linkedin.com/in/your-profile" target="_blank" rel="noopener noreferrer">
          <FontAwesomeIcon icon={faLinkedin} />
        </a>
        
        <a href="https://github.com/your-username" target="_blank" rel="noopener noreferrer">
          <FontAwesomeIcon icon={faGithub} />
        </a>
        <p></p>
        <p>Email:<a href="https://github.com/your-username" target="_blank" rel="noopener noreferrer">
          <FontAwesomeIcon icon={faGithub} />heath.jeffrey@gmail.com
        </a></p>
        <p>LinkedIn: <a href="linkedin.com/in/heath-jeffrey-334a4893">Heath Jeffrey</a></p>
        <p>GitHub: <a href="https://github.com/Beyond-Malachi">Beyond-Malachi</a></p>
      </section>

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

      <section id="testimonials" className="testimonials">
        <h2>Testimonials</h2>
        <p>"Positive quote from an ECU project team member" - Team Member Name</p>
      </section>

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

























