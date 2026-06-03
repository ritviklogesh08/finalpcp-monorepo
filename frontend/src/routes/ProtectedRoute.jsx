import { Navigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext.jsx';

export default function ProtectedRoute({ children }) {
  const { state } = useAppContext();
  if (!state.authToken) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
