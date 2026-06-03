import { useEffect } from 'react';
import { useAppContext } from '../context/AppContext.jsx';

const API_BASE = '/api';

export default function Projects() {
  const { state, dispatch } = useAppContext();

  useEffect(() => {
    const fetchProjects = async () => {
      const response = await fetch(`${API_BASE}/projects`, {
        headers: { Authorization: `Bearer ${state.authToken}` }
      });
      if (!response.ok) return;
      const projects = await response.json();
      dispatch({ type: 'SET_PROJECTS', payload: projects });
    };
    if (state.authToken) fetchProjects();
  }, [state.authToken]);

  return (
    <section className="dashboard">
      <h1>Projects</h1>
      <div className="projects-list">
        {state.projects.length === 0 ? (
          <p>No projects loaded yet.</p>
        ) : (
          state.projects.map((project) => (
            <div className="card" key={project.projectId}>
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <p>Status: {project.status}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
