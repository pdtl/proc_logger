import React, { useState, useEffect } from 'react';
import { targetsAPI, programsAPI, proceduresAPI, yearsAPI } from '../utils/api';
import ViewEditModal from '../components/ViewEditModal';
import InlineTargetForm from '../components/InlineTargetForm';
import ImportModal from '../components/ImportModal';
import AuditLog from '../components/AuditLog';
import UserManagement from '../components/UserManagement';

const Dashboard = ({ user, onLogout }) => {
  const [targets, setTargets] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [procedures, setProcedures] = useState([]);
  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Modal states
  const [showViewEditProgram, setShowViewEditProgram] = useState(false);
  const [showViewEditProcedure, setShowViewEditProcedure] = useState(false);
  const [showViewEditYear, setShowViewEditYear] = useState(false);
  
  // Inline form states
  const [showInlineForm, setShowInlineForm] = useState(false);
  const [editingTarget, setEditingTarget] = useState(null);
  
  // Import modal state
  const [showImportModal, setShowImportModal] = useState(false);
  
  // Audit log modal state
  const [showAuditLog, setShowAuditLog] = useState(false);
  
  // User management modal state
  const [showUserManagement, setShowUserManagement] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [targetsRes, programsRes, proceduresRes, yearsRes] = await Promise.all([
        targetsAPI.getAll(),
        programsAPI.getAll(),
        proceduresAPI.getAll(),
        yearsAPI.getAll(),
      ]);

      setTargets(targetsRes.data);
      setPrograms(programsRes.data);
      setProcedures(proceduresRes.data);
      setYears(yearsRes.data);
    } catch (error) {
      setError('Failed to load data');
      console.error('Load data error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProgram = async (name) => {
    await programsAPI.create({ name });
    await loadData();
    setSuccess('Program added successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleDeleteProgram = async (id) => {
    await programsAPI.delete(id);
    await loadData();
    setSuccess('Program deleted successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleAddProcedure = async (name) => {
    await proceduresAPI.create({ name });
    await loadData();
    setSuccess('Procedure added successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleDeleteProcedure = async (id) => {
    await proceduresAPI.delete(id);
    await loadData();
    setSuccess('Procedure deleted successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleAddYear = async (academic_year) => {
    await yearsAPI.create({ academic_year });
    await loadData();
    setSuccess('Academic year added successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleDeleteYear = async (id) => {
    await yearsAPI.delete(id);
    await loadData();
    setSuccess('Academic year deleted successfully');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handleAddTarget = async (targetData) => {
    await targetsAPI.create(targetData);
    await loadData();
    setSuccess('Target saved successfully');
    setTimeout(() => setSuccess(''), 3000);
    setShowInlineForm(false);
  };

  const handleEditTarget = async (targetData) => {
    await targetsAPI.update(editingTarget.id, targetData);
    await loadData();
    setSuccess('Target updated successfully');
    setTimeout(() => setSuccess(''), 3000);
    setEditingTarget(null);
  };

  const handleDeleteTarget = async (id) => {
    if (window.confirm('Are you sure you want to delete this target?')) {
      await targetsAPI.delete(id);
      await loadData();
      setSuccess('Target deleted successfully');
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  const handleStartEdit = (target) => {
    // Find the IDs for the target's program, procedure, and year
    const program = programs.find(p => p.name === target.program_name);
    const procedure = procedures.find(proc => proc.name === target.procedure_name);
    const year = years.find(y => y.academic_year === target.academic_year);
    
    const targetWithIds = {
      ...target,
      program_id: program?.id || '',
      procedure_id: procedure?.id || '',
      year_id: year?.id || ''
    };
    
    setEditingTarget(targetWithIds);
  };

  const handleCancelEdit = () => {
    setEditingTarget(null);
  };

  const handleImportComplete = () => {
    loadData(); // Refresh data after import
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    onLogout();
  };

  if (loading) {
    return (
      <div className="container">
        <div className="card">
          <div className="text-center">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header */}
      <div className="card">
        <div className="flex flex-between align-center">
          <div>
            <h1>Target Logger</h1>
            <p style={{ color: '#666', margin: 0 }}>Welcome, {user?.first_name} {user?.last_name}</p>
          </div>
          <button className="btn btn-secondary" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="alert alert-success">{success}</div>
      )}
      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {/* Action Buttons */}
      <div className="card">
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={() => setShowInlineForm(true)}
            disabled={programs.length === 0 || procedures.length === 0 || years.length === 0}
          >
            Add Target
          </button>
          <button
            className="btn btn-success"
            onClick={() => setShowImportModal(true)}
          >
            Import from Excel
          </button>
          <button
            className="btn btn-info"
            onClick={() => setShowAuditLog(true)}
          >
            View Audit Log
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowViewEditProgram(true)}
          >
            View/Edit Programs
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowViewEditProcedure(true)}
          >
            View/Edit Procedures
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowViewEditYear(true)}
          >
            View/Edit Academic Years
          </button>
          <button
            className="btn btn-warning"
            onClick={() => setShowUserManagement(true)}
          >
            User Management
          </button>
        </div>
        
        {programs.length === 0 || procedures.length === 0 || years.length === 0 ? (
          <div className="mt-4" style={{ color: '#666', fontSize: '14px' }}>
            <p>Please add at least one program, procedure, and academic year before adding targets, or use the Excel import feature.</p>
          </div>
        ) : null}
      </div>

      {/* Targets Table */}
      <div className="card">
        <h2>Targets</h2>
        {targets.length === 0 && !showInlineForm ? (
          <p style={{ color: '#666', textAlign: 'center', padding: '40px' }}>
            No targets found. Add your first target using the button above.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Program</th>
                  <th>Procedure</th>
                  <th>Academic Year</th>
                  <th>Target</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {/* Inline Add Form */}
                {showInlineForm && (
                  <InlineTargetForm
                    onSubmit={handleAddTarget}
                    onCancel={() => setShowInlineForm(false)}
                    programs={programs}
                    procedures={procedures}
                    years={years}
                  />
                )}
                
                {/* Existing Targets */}
                {targets.map((target) => (
                  editingTarget?.id === target.id ? (
                    <tr key={target.id} className="inline-form-row">
                      <InlineTargetForm
                        key={`edit-${target.id}-${editingTarget.program_id}-${editingTarget.procedure_id}-${editingTarget.year_id}`}
                        onSubmit={handleEditTarget}
                        onCancel={handleCancelEdit}
                        programs={programs}
                        procedures={procedures}
                        years={years}
                        initialData={{
                          program_id: editingTarget.program_id,
                          procedure_id: editingTarget.procedure_id,
                          year_id: editingTarget.year_id,
                          target_number: editingTarget.target_number
                        }}
                        isEditing={true}
                      />
                    </tr>
                  ) : (
                    <tr key={target.id}>
                      <td>{target.program_name}</td>
                      <td>{target.procedure_name}</td>
                      <td>{target.academic_year}</td>
                      <td>{target.target_number}</td>
                      <td>
                        {new Date(target.updated_at).toLocaleDateString()}
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleStartEdit(target)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteTarget(target.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <ViewEditModal
        isOpen={showViewEditProgram}
        onClose={() => setShowViewEditProgram(false)}
        items={programs}
        onAdd={handleAddProgram}
        onDelete={handleDeleteProgram}
        title="Programs"
        placeholder="Enter program name"
      />

      <ViewEditModal
        isOpen={showViewEditProcedure}
        onClose={() => setShowViewEditProcedure(false)}
        items={procedures}
        onAdd={handleAddProcedure}
        onDelete={handleDeleteProcedure}
        title="Procedures"
        placeholder="Enter procedure name"
      />

      <ViewEditModal
        isOpen={showViewEditYear}
        onClose={() => setShowViewEditYear(false)}
        items={years}
        onAdd={handleAddYear}
        onDelete={handleDeleteYear}
        title="Academic Years"
        placeholder="Enter academic year (e.g., 2022-2023)"
        type="text"
      />

      <ImportModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportComplete={handleImportComplete}
      />

      <AuditLog
        isOpen={showAuditLog}
        onClose={() => setShowAuditLog(false)}
      />

      <UserManagement
        isOpen={showUserManagement}
        onClose={() => setShowUserManagement(false)}
      />
    </div>
  );
};

export default Dashboard;
