import React, { useState } from 'react';
import { importAPI } from '../utils/api';
import { saveAs } from 'file-saver';

const ImportModal = ({ isOpen, onClose, onImportComplete }) => {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [importSummary, setImportSummary] = useState(null);
  const [step, setStep] = useState('upload'); // upload, validate, import, summary

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
      setValidationResult(null);
      setImportSummary(null);
      setStep('upload');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setLoading(true);
      const response = await importAPI.downloadTemplate();
      const blob = new Blob([response.data], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      saveAs(blob, 'targets_import_template.xlsx');
    } catch (error) {
      setError('Failed to download template');
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async () => {
    if (!file) {
      setError('Please select a file first');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await importAPI.validateFile(file);
      setValidationResult(response.data);
      setStep('validate');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to validate file');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await importAPI.executeImport(file);
      console.log('Import response:', response.data);
      setImportSummary(response.data.summary);
      setStep('summary');
      console.log('Set step to summary, importSummary:', response.data.summary);
      // Don't call onImportComplete here - let user close the modal manually
    } catch (error) {
      console.error('Import error:', error);
      setError(error.response?.data?.message || 'Failed to import file');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    // If we're on the summary step, refresh the data
    if (step === 'summary' && onImportComplete) {
      onImportComplete();
    }
    setFile(null);
    setError('');
    setValidationResult(null);
    setImportSummary(null);
    setStep('upload');
    onClose();
  };

  const handleReset = () => {
    setFile(null);
    setError('');
    setValidationResult(null);
    setImportSummary(null);
    setStep('upload');
  };

  if (!isOpen) return null;

  console.log('ImportModal render - step:', step, 'importSummary:', importSummary);

  return (
    <div className="modal">
      <div className="modal-content" style={{ maxWidth: '700px', maxHeight: '80vh' }}>
        <div className="modal-header">
          <h3 className="modal-title">Import Targets from Excel</h3>
          <button className="close" onClick={handleClose}>&times;</button>
        </div>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {/* Step 1: Upload */}
        {step === 'upload' && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Step 1: Download Template & Prepare File</h4>
              <p style={{ color: '#666', marginBottom: '15px' }}>
                Download the template file to see the required format, then prepare your Excel file with the same structure.
              </p>
              <button
                className="btn btn-secondary"
                onClick={handleDownloadTemplate}
                disabled={loading}
              >
                {loading ? 'Downloading...' : 'Download Template'}
              </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <h4>Step 2: Upload Your File</h4>
              <p style={{ color: '#666', marginBottom: '15px' }}>
                Select your Excel file (.xlsx or .xls) with the following columns:
              </p>
              <ul style={{ color: '#666', marginBottom: '15px' }}>
                <li><strong>Program:</strong> Name of the training program</li>
                <li><strong>Procedure:</strong> Name of the medical procedure</li>
                <li><strong>Academic Year:</strong> Format: YYYY-YYYY (e.g., 2023-2024)</li>
                <li><strong>Target Number:</strong> Numeric target value</li>
              </ul>
              
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                style={{ marginBottom: '15px' }}
              />
              
              {file && (
                <div style={{ color: '#28a745', marginBottom: '15px' }}>
                  ✓ File selected: {file.name}
                </div>
              )}
            </div>

            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button
                className="btn btn-secondary"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleValidate}
                disabled={!file || loading}
              >
                {loading ? 'Validating...' : 'Validate File'}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Validation Results */}
        {step === 'validate' && validationResult && (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <h4>Validation Results</h4>
              <div className="alert alert-success">
                ✓ File is valid! Found {validationResult.rowCount} rows to import.
              </div>
              
              <h5>Preview (first 5 rows):</h5>
              <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '15px' }}>
                <table className="table" style={{ fontSize: '12px' }}>
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th>Procedure</th>
                      <th>Academic Year</th>
                      <th>Target Number</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validationResult.preview.map((row, index) => (
                      <tr key={index}>
                        <td>{row.program}</td>
                        <td>{row.procedure}</td>
                        <td>{row.academicYear}</td>
                        <td>{row.targetNumber}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button
                className="btn btn-secondary"
                onClick={handleReset}
                disabled={loading}
              >
                Upload Different File
              </button>
              <button
                className="btn btn-primary"
                onClick={handleImport}
                disabled={loading}
              >
                {loading ? 'Importing...' : 'Import Data'}
              </button>
            </div>
          </div>
        )}

                {/* Step 3: Import Summary */}
        {step === 'summary' && importSummary && (
          <div style={{ border: '2px solid #28a745', padding: '20px', borderRadius: '8px', backgroundColor: '#f8fff8' }}>
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#28a745' }}>🎉 Import Summary</h4>
              <div className="alert alert-success">
                ✓ Import completed successfully!
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '20px' }}>
                <div className="card" style={{ padding: '15px', margin: 0 }}>
                  <h5>Targets</h5>
                  <p><strong>Total Rows:</strong> {importSummary.totalRows}</p>
                  <p><strong>Added:</strong> {importSummary.targetsAdded}</p>
                  <p><strong>Updated:</strong> {importSummary.targetsUpdated}</p>
                </div>
                
                <div className="card" style={{ padding: '15px', margin: 0 }}>
                  <h5>New Items Created</h5>
                  <p><strong>Programs:</strong> {importSummary.newPrograms}</p>
                  <p><strong>Procedures:</strong> {importSummary.newProcedures}</p>
                  <p><strong>Academic Years:</strong> {importSummary.newYears}</p>
                </div>
              </div>

              {importSummary.errors.length > 0 && (
                <div className="alert alert-danger">
                  <h5>Errors ({importSummary.errors.length}):</h5>
                  <ul style={{ margin: 0, paddingLeft: '20px' }}>
                    {importSummary.errors.slice(0, 5).map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                    {importSummary.errors.length > 5 && (
                      <li>... and {importSummary.errors.length - 5} more errors</li>
                    )}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
              <button
                className="btn btn-primary"
                onClick={handleClose}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportModal;
