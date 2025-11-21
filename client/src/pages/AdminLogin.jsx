import { useState } from 'react';
import { adminApi } from '../services/adminApi';

const AdminLogin = () => {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await adminApi.login(formData.username, formData.password);
      
      console.log('Login successful:', response);
      
      // Store admin token in localStorage
      localStorage.setItem('adminToken', response.token);
      localStorage.setItem('adminUser', JSON.stringify(response.admin));
      
      console.log('Token stored:', localStorage.getItem('adminToken'));
      
      setSuccess('Login successful! Redirecting...');
      
      // Redirect to admin dashboard after a brief delay
      setTimeout(() => {
        console.log('Redirecting to dashboard...');
        window.location.href = '/admin/dashboard';
      }, 500);
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-irctc-blue-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-lg border border-irctc-blue-200">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-irctc-blue-900">
            Admin Login
          </h2>
          <p className="mt-2 text-center text-sm text-irctc-blue-700">
            Sign in to access the admin dashboard
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded relative" role="alert">
            <span className="block sm:inline">{error}</span>
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded relative" role="alert">
            <span className="block sm:inline">{success}</span>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-irctc-blue-900">
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                value={formData.username}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 border border-irctc-blue-300 rounded-md shadow-sm focus:outline-none focus:ring-irctc-blue-500 focus:border-irctc-blue-500"
                placeholder="Enter admin username"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-irctc-blue-900">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={handleChange}
                className="mt-1 block w-full px-3 py-2 border border-irctc-blue-300 rounded-md shadow-sm focus:outline-none focus:ring-irctc-blue-500 focus:border-irctc-blue-500"
                placeholder="Enter admin password"
              />
            </div>
          </div>
          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-irctc-blue-600 hover:bg-irctc-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-irctc-blue-500 disabled:bg-irctc-blue-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;