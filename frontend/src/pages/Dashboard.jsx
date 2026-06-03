import { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext.jsx';

const API_BASE = '/api';

export default function Dashboard() {
  const { state, dispatch } = useAppContext();
  const [status, setStatus] = useState('Loading...');

  const fetchAnalytics = async () => {
    const response = await fetch(`${API_BASE}/analytics/issues`, {
      headers: { Authorization: `Bearer ${state.authToken}` }
    });
    if (!response.ok) return;
    const data = await response.json();
    dispatch({ type: 'SET_ANALYTICS', payload: data });
  };

  useEffect(() => {
    if (state.authToken) {
      fetchAnalytics().then(() => setStatus('Data loaded'));
    }
  }, [state.authToken]);

  return (
    <section className="dashboard">
      <h1>Dashboard</h1>
      <div className="cards">
        <div className="card" data-testid="total-issues-card">
          <strong>Total Issues</strong>
          <span>{state.analytics.totalIssues ?? '-'}</span>
        </div>
        <div className="card" data-testid="open-issues-card">
          <strong>Open Issues</strong>
          <span>{state.analytics.openIssues ?? '-'}</span>
        </div>
        <div className="card" data-testid="resolved-issues-card">
          <strong>Resolved Issues</strong>
          <span>{state.analytics.resolvedIssues ?? '-'}</span>
        </div>
        <div className="card" data-testid="closed-issues-card">
          <strong>Closed Issues</strong>
          <span>{state.analytics.closedIssues ?? '-'}</span>
        </div>
      </div>
      <div className="status-panel">
        <p>{status}</p>
        <p>Role: {state.user?.role}</p>
      </div>
    </section>
  );
}
