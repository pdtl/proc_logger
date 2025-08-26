import React, { useState } from 'react';

const TargetForm = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  programs, 
  procedures, 
  years, 
  initialData = null 
}) => {
  const [formData, setFormData] = useState({
    program_id: initialData?.program_id || '',
    procedure_id: initialData?.procedure_id || '',
    year_id: initialData?.year_id || '',
    target_number: initialData?.target_number || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.program_id || !formData.procedure_id || !formData.year_id || !formData.target_number) {
      setError('All fields are required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onSubmit(formData);
      setFormData({
        program_id: '',
        procedure_id: '',
        year_id: '',
        target_number: '',
      });
      onClose();
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save target');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal">
      <div className="modal-content">
        <div className="modal-header">
          <h3 className="modal-title">
            {initialData ? 'Edit Target' : 'Add New Target'}
          </h3>
          <button className="close" onClick={onClose}>&times;</button>
        </div>
        
        {error && (
          <div className="alert alert-danger">{error}</div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="program_id" className="form-label">Program</label>
            <select
              id="program_id"
              name="program_id"
              className="form-control"
              value={formData.program_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Program</option>
              {programs.map(program => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="procedure_id" className="form-label">Procedure</label>
            <select
              id="procedure_id"
              name="procedure_id"
              className="form-control"
              value={formData.procedure_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Procedure</option>
              {procedures.map(procedure => (
                <option key={procedure.id} value={procedure.id}>
                  {procedure.name}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="year_id" className="form-label">Academic Year</label>
            <select
              id="year_id"
              name="year_id"
              className="form-control"
              value={formData.year_id}
              onChange={handleChange}
              required
            >
              <option value="">Select Academic Year</option>
              {years.map(year => (
                <option key={year.id} value={year.id}>
                  {year.academic_year}
                </option>
              ))}
            </select>
          </div>
          
          <div className="form-group">
            <label htmlFor="target_number" className="form-label">Target Number</label>
            <input
              type="number"
              id="target_number"
              name="target_number"
              className="form-control"
              value={formData.target_number}
              onChange={handleChange}
              placeholder="Enter target number"
              min="0"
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
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Saving...' : (initialData ? 'Update' : 'Add')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TargetForm;
