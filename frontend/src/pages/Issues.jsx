import { useEffect } from 'react';
import { useAppContext } from '../context/AppContext.jsx';

const API_BASE = '/api';

export default function Issues() {
  const { state, dispatch } = useAppContext();

  useEffect(() => {
    const fetchIssues = async () => {
      const response = await fetch(`${API_BASE}/issues`, {
        headers: { Authorization: `Bearer ${state.authToken}` }
      });
      if (!response.ok) return;
      const issues = await response.json();
      dispatch({ type: 'SET_ISSUES', payload: issues });
    };
    if (state.authToken) fetchIssues();
  }, [state.authToken]);

  return (
    <section className="dashboard">
      <h1>Issues</h1>
      <div className="projects-list">
        {state.issues.length === 0 ? (
          <p>No issues loaded yet.</p>
        ) : (
          state.issues.map((issue) => (
            <div className="card" key={issue.issueId}>
              <h3>{issue.title}</h3>
              <p>{issue.description}</p>
              <p>Status: {issue.status}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
