import React, { useState, useEffect, useCallback } from 'react';
import { auditAPI } from '../utils/api';

const AuditLog = ({ isOpen, onClose }) => {
  const [auditData, setAuditData] = useState({ entries: [], pagination: {} });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    page: 1,
    limit: 25,
    object_type: '',
    action: '',
    user_id: ''
  });

  const loadAuditLog = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await auditAPI.getLog(filters);
      setAuditData(response.data);
    } catch (error) {
      setError('Failed to load audit log');
      console.error('Load audit log error:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (isOpen) {
      loadAuditLog();
    }
  }, [isOpen, filters, loadAuditLog]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1 // Reset to first page when filters change
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatValues = (values) => {
    if (!values) return 'N/A';
    try {
      const parsed = typeof values === 'string' ? JSON.parse(values) : values;
      return Object.entries(parsed)
        .map(([key, value]) => `${key}: ${value}`)
        .join(', ');
    } catch (error) {
      return values;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'CREATE': return '#28a745';
      case 'UPDATE': return '#ffc107';
      case 'DELETE': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getObjectTypeLabel = (objectType) => {
    switch (objectType) {
      case 'target': return 'Target';
      case 'program': return 'Program';
      case 'procedure': return 'Procedure';
      case 'academic_year': return 'Academic Year';
      case 'user': return 'User';
      default: return objectType;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal">
      <div className="modal-content" style={{ maxWidth: '1200px', maxHeight: '90vh' }}>
        <div className="modal-header">
          <h3 className="modal-title">Audit Log</h3>
          <button className="close" onClick={onClose}>&times;</button>
        </div>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {/* Filters */}
        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
          <h4 style={{ marginBottom: '15px' }}>Filters</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
            <div>
              <label className="form-label">Object Type</label>
              <select
                className="form-control"
                value={filters.object_type}
                onChange={(e) => handleFilterChange('object_type', e.target.value)}
              >
                <option value="">All Types</option>
                <option value="target">Target</option>
                <option value="program">Program</option>
                <option value="procedure">Procedure</option>
                <option value="academic_year">Academic Year</option>
                <option value="user">User</option>
              </select>
            </div>
            
            <div>
              <label className="form-label">Action</label>
              <select
                className="form-control"
                value={filters.action}
                onChange={(e) => handleFilterChange('action', e.target.value)}
              >
                <option value="">All Actions</option>
                <option value="CREATE">Create</option>
                <option value="UPDATE">Update</option>
                <option value="DELETE">Delete</option>
              </select>
            </div>
            
            <div>
              <label className="form-label">User ID</label>
              <input
                type="text"
                className="form-control"
                value={filters.user_id}
                onChange={(e) => handleFilterChange('user_id', e.target.value)}
                placeholder="Filter by user ID"
              />
            </div>
            
            <div>
              <label className="form-label">Page Size</label>
              <select
                className="form-control"
                value={filters.limit}
                onChange={(e) => handleFilterChange('limit', parseInt(e.target.value))}
              >
                <option value={10}>10 per page</option>
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
          </div>
        </div>

        {/* Audit Log Table */}
        <div style={{ overflowX: 'auto', maxHeight: '500px' }}>
          {loading ? (
            <div className="text-center" style={{ padding: '40px' }}>
              Loading audit log...
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Object Type</th>
                  <th>Object ID</th>
                  <th>Old Values</th>
                  <th>New Values</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditData.entries.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center" style={{ padding: '40px' }}>
                      No audit entries found
                    </td>
                  </tr>
                ) : (
                  auditData.entries.map((entry) => (
                    <tr key={entry.id}>
                      <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {formatTimestamp(entry.timestamp)}
                      </td>
                      <td>
                        <div>
                          <strong>{entry.username}</strong>
                          {entry.user_id && (
                            <div style={{ fontSize: '11px', color: '#666' }}>
                              ID: {entry.user_id}
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '4px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: 'white',
                            backgroundColor: getActionColor(entry.action)
                          }}
                        >
                          {entry.action}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: '500' }}>
                          {getObjectTypeLabel(entry.object_type)}
                        </span>
                      </td>
                      <td>{entry.object_id}</td>
                      <td style={{ fontSize: '11px', maxWidth: '150px' }}>
                        <div style={{ wordBreak: 'break-word' }}>
                          {formatValues(entry.old_values)}
                        </div>
                      </td>
                      <td style={{ fontSize: '11px', maxWidth: '150px' }}>
                        <div style={{ wordBreak: 'break-word' }}>
                          {formatValues(entry.new_values)}
                        </div>
                      </td>
                      <td style={{ fontSize: '11px', maxWidth: '200px' }}>
                        <div style={{ wordBreak: 'break-word' }}>
                          {entry.details}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {auditData.pagination && auditData.pagination.pages > 1 && (
          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handlePageChange(filters.page - 1)}
              disabled={filters.page <= 1}
            >
              Previous
            </button>
            
            <span style={{ fontSize: '14px' }}>
              Page {filters.page} of {auditData.pagination.pages}
              {auditData.pagination.total && (
                <span style={{ color: '#666', marginLeft: '10px' }}>
                  ({auditData.pagination.total} total entries)
                </span>
              )}
            </span>
            
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handlePageChange(filters.page + 1)}
              disabled={filters.page >= auditData.pagination.pages}
            >
              Next
            </button>
          </div>
        )}

        <div className="flex gap-2" style={{ justifyContent: 'flex-end', marginTop: '20px' }}>
          <button
            className="btn btn-primary"
            onClick={onClose}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuditLog;
