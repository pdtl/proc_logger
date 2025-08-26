import React, { useState, useEffect } from 'react';

const InlineTargetForm = ({ 
  onSubmit, 
  onCancel, 
  programs, 
  procedures, 
  years, 
  initialData = null,
  isEditing = false 
}) => {
  const [formData, setFormData] = useState({
    program_id: initialData?.program_id || '',
    procedure_id: initialData?.procedure_id || '',
    year_id: initialData?.year_id || '',
    target_number: initialData?.target_number || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Update form data when initialData changes (for editing mode)
  useEffect(() => {
    if (initialData && isEditing) {
      const newFormData = {
        program_id: initialData.program_id || '',
        procedure_id: initialData.procedure_id || '',
        year_id: initialData.year_id || '',
        target_number: initialData.target_number || '',
      };
      setFormData(newFormData);
    }
  }, [initialData, isEditing]);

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
      if (!isEditing) {
        // Reset form only for new entries
        setFormData({
          program_id: '',
          procedure_id: '',
          year_id: '',
          target_number: '',
        });
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save target');
    } finally {
      setLoading(false);
    }
  };

  const formCells = (
    <>
      <td>
        <select
          name="program_id"
          className="form-control form-control-sm"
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
      </td>
      <td>
        <select
          name="procedure_id"
          className="form-control form-control-sm"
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
      </td>
      <td>
        <select
          name="year_id"
          className="form-control form-control-sm"
          value={formData.year_id}
          onChange={handleChange}
          required
        >
          <option value="">Select Year</option>
          {years.map(year => (
            <option key={year.id} value={year.id}>
              {year.academic_year}
            </option>
          ))}
        </select>
      </td>
      <td>
        <input
          type="number"
          name="target_number"
          className="form-control form-control-sm"
          value={formData.target_number}
          onChange={handleChange}
          placeholder="Target"
          min="0"
          required
        />
      </td>
      <td>
        {isEditing ? (
          <span style={{ color: '#666', fontSize: '12px' }}>Editing...</span>
        ) : (
          <span style={{ color: '#666', fontSize: '12px' }}>New</span>
        )}
      </td>
      <td>
        <div className="flex gap-1">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? 'Saving...' : (isEditing ? 'Update' : 'Add')}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
        {error && (
          <div className="alert alert-danger" style={{ fontSize: '12px', marginTop: '4px' }}>
            {error}
          </div>
        )}
      </td>
    </>
  );

  if (isEditing) {
    return formCells;
  }

  return (
    <tr className="inline-form-row">
      {formCells}
    </tr>
  );
};

export default InlineTargetForm;
