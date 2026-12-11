import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-2xl font-bold">
          🎫 EventHub
        </Link>

        <div className="flex gap-6 items-center">
          {user ? (
            <>
              <Link to="/" className="hover:text-blue-200">
                Events
              </Link>
              <Link to="/bookings" className="hover:text-blue-200">
                My Bookings
              </Link>
              {isAdmin() && (
                <Link to="/admin" className="hover:text-blue-200">
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-3">
                <span className="text-sm">
                  {user.name} ({user.role})
                </span>
                <button
                  onClick={handleLogout}
                  className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded"
                >
                  Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="bg-white text-blue-600 px-4 py-2 rounded hover:bg-blue-50"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="bg-blue-700 px-4 py-2 rounded hover:bg-blue-800"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
