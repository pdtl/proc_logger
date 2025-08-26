import React, { useState } from 'react';
import { authAPI } from '../utils/api';

const Login = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    sso_id: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authAPI.login(formData);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      onLogin(user);
    } catch (error) {
      setError(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div style={{ maxWidth: '400px', margin: '100px auto' }}>
        <div className="card">
          <h2 className="text-center mb-4">Target Logger</h2>
          <p className="text-center mb-4" style={{ color: '#666' }}>
            Medical Procedure Target Management System
          </p>
          
          {error && (
            <div className="alert alert-danger">{error}</div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="sso_id" className="form-label">SSO ID</label>
              <input
                type="text"
                id="sso_id"
                name="sso_id"
                className="form-control"
                value={formData.sso_id}
                onChange={handleChange}
                required
                placeholder="Enter your SSO ID"
              />
            </div>
            
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
          
          <div className="mt-4" style={{ textAlign: 'center', fontSize: '14px', color: '#666' }}>
            <p>Default SSO ID:</p>
            <p><strong>SSO ID:</strong> admin</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

