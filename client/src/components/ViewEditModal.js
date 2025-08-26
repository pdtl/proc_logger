import React, { useState } from 'react';

const ViewEditModal = ({ isOpen, onClose, items, onAdd, onDelete, title, placeholder, type = 'text' }) => {
  const [newValue, setNewValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newValue.trim()) return;

    setLoading(true);
    setError('');

    try {
      await onAdd(newValue.trim());
      setNewValue('');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to add item');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        await onDelete(id);
      } catch (error) {
        setError(error.response?.data?.message || 'Failed to delete item');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal">
      <div className="modal-content" style={{ maxWidth: '600px', maxHeight: '80vh' }}>
        <div className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button className="close" onClick={onClose}>&times;</button>
        </div>
        
        {error && (
          <div className="alert alert-danger">{error}</div>
        )}
        
        {/* Existing Items List */}
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ marginBottom: '10px' }}>Existing Items</h4>
          {items.length === 0 ? (
            <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
              No items found. Add your first item below.
            </p>
          ) : (
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              <table className="table" style={{ fontSize: '14px' }}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th style={{ width: '100px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name || item.academic_year}</td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(item.id)}
                          style={{ fontSize: '12px', padding: '4px 8px' }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add New Item Form */}
        <div style={{ borderTop: '1px solid #ddd', paddingTop: '20px' }}>
          <h4 style={{ marginBottom: '10px' }}>Add New Item</h4>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">
                {title.includes('Program') ? 'Program Name' : 
                 title.includes('Procedure') ? 'Procedure Name' : 'Academic Year'}
              </label>
              <input
                type={type}
                className="form-control"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={placeholder}
                required
              />
            </div>
            
            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Close
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Adding...' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ViewEditModal;
