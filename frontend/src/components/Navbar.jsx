import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext.jsx';

export default function Navbar() {
  const { state, dispatch } = useAppContext();
  const navigate = useNavigate();

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
    navigate('/login');
  };

  return (
    <nav className="navbar" data-testid="navbar">
      <div className="brand">PCPFA Tracker</div>
      {state.authToken ? (
        <div className="nav-links">
          <Link to="/dashboard" data-testid="dashboard-link">Dashboard</Link>
          <Link to="/projects" data-testid="projects-link">Projects</Link>
          <Link to="/issues" data-testid="issues-link">Issues</Link>
          <button onClick={logout} data-testid="logout-btn">Logout</button>
        </div>
      ) : (
        <Link to="/login" data-testid="login-link">Login</Link>
      )}
    </nav>
  );
}
