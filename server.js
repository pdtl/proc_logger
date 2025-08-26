const express = require('express');
const cors = require('cors');

const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');
const multer = require('multer');
const XLSX = require('xlsx');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5001;

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'target_logger',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
};

let pool;

// Audit logging helper function
async function logAudit(user, action, objectType, objectId, oldValues = null, newValues = null, details = null) {
  try {
    const userName = user ? `${user.first_name} ${user.last_name}` : 'unknown';
    
    // Ensure objectId is an integer
    const parsedObjectId = objectId ? parseInt(objectId) : null;
    
    await pool.execute(
      'INSERT INTO audit_log (user_id, username, action, object_type, object_id, old_values, new_values, details) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        user?.id || null,
        userName,
        action,
        objectType,
        parsedObjectId,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        details
      ]
    );
  } catch (error) {
    console.error('Audit logging error:', error);
    // Don't throw error - audit logging shouldn't break the main functionality
  }
}

// Initialize database
async function initializeDatabase() {
  try {
    pool = mysql.createPool(dbConfig);
    
    // Create tables if they don't exist
    const createTables = [
      `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        first_name VARCHAR(255) NOT NULL,
        last_name VARCHAR(255) NOT NULL,
        sso_id VARCHAR(255) UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS programs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS procedures (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS years (
        id INT AUTO_INCREMENT PRIMARY KEY,
        academic_year VARCHAR(9) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS targets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        program_id INT NOT NULL,
        procedure_id INT NOT NULL,
        year_id INT NOT NULL,
        target_number INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
        FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
        FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE CASCADE,
        UNIQUE KEY unique_target (program_id, procedure_id, year_id)
      )`,
      
      `CREATE TABLE IF NOT EXISTS audit_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        user_id INT,
        username VARCHAR(255),
        action ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL,
        object_type ENUM('target', 'program', 'procedure', 'academic_year', 'user') NOT NULL,
        object_id INT,
        old_values JSON,
        new_values JSON,
        details TEXT,
        INDEX idx_timestamp (timestamp),
        INDEX idx_user (user_id),
        INDEX idx_object (object_type, object_id)
      )`
    ];
    
    // Execute each CREATE TABLE statement separately
    for (const createTable of createTables) {
      await pool.execute(createTable);
    }
    
    // Insert default admin user if not exists
    const [users] = await pool.execute('SELECT * FROM users WHERE first_name = ? AND last_name = ?', ['Admin', 'User']);
    if (users.length === 0) {
      await pool.execute('INSERT INTO users (first_name, last_name, sso_id) VALUES (?, ?, ?)', ['Admin', 'User', 'admin']);
      console.log('Default admin user created: Admin User (sso_id: admin)');
    }
    
    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    process.exit(1);
  }
}

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Routes

// Login (temporary for development - will be replaced with SSO)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { sso_id } = req.body;
    
    if (!sso_id) {
      return res.status(400).json({ message: 'SSO ID required' });
    }

    const [users] = await pool.execute('SELECT * FROM users WHERE sso_id = ?', [sso_id]);
    
    if (users.length === 0) {
      return res.status(401).json({ message: 'User not found' });
    }

    const user = users[0];
    const token = jwt.sign(
      { id: user.id, sso_id: user.sso_id, first_name: user.first_name, last_name: user.last_name },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.json({ 
      token, 
      user: { 
        id: user.id, 
        sso_id: user.sso_id, 
        first_name: user.first_name, 
        last_name: user.last_name 
      } 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// User management endpoints
// Get all users
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute('SELECT id, first_name, last_name, sso_id, created_at FROM users ORDER BY last_name, first_name');
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create user
app.post('/api/users', authenticateToken, async (req, res) => {
  try {
    const { first_name, last_name, sso_id } = req.body;
    
    if (!first_name || !last_name) {
      return res.status(400).json({ message: 'First name and last name are required' });
    }

    // Check if user with same SSO ID already exists
    if (sso_id) {
      const [existing] = await pool.execute('SELECT id FROM users WHERE sso_id = ?', [sso_id]);
      if (existing.length > 0) {
        return res.status(400).json({ message: 'User with this SSO ID already exists' });
      }
    }

    const [result] = await pool.execute(
      'INSERT INTO users (first_name, last_name, sso_id) VALUES (?, ?, ?)',
      [first_name, last_name, sso_id || null]
    );
    
    // Log the creation
    await logAudit(
      req.user,
      'CREATE',
      'user',
      result.insertId,
      null,
      { first_name, last_name, sso_id },
      `Created new user: ${first_name} ${last_name}`
    );

    res.json({ 
      message: 'User created successfully',
      user: { id: result.insertId, first_name, last_name, sso_id }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user
app.put('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, sso_id } = req.body;
    
    if (!first_name || !last_name) {
      return res.status(400).json({ message: 'First name and last name are required' });
    }

    // Get current user data for audit
    const [currentUser] = await pool.execute(
      'SELECT first_name, last_name, sso_id FROM users WHERE id = ?',
      [id]
    );

    if (currentUser.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if SSO ID is being changed and if it conflicts with another user
    if (sso_id && sso_id !== currentUser[0].sso_id) {
      const [existing] = await pool.execute('SELECT id FROM users WHERE sso_id = ? AND id != ?', [sso_id, id]);
      if (existing.length > 0) {
        return res.status(400).json({ message: 'User with this SSO ID already exists' });
      }
    }

    await pool.execute(
      'UPDATE users SET first_name = ?, last_name = ?, sso_id = ? WHERE id = ?',
      [first_name, last_name, sso_id || null, id]
    );
    
    // Log the update
    await logAudit(
      req.user,
      'UPDATE',
      'user',
      parseInt(id),
      currentUser[0],
      { first_name, last_name, sso_id },
      `Updated user: ${first_name} ${last_name}`
    );

    res.json({ message: 'User updated successfully' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete user
app.delete('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get current user data for audit
    const [currentUser] = await pool.execute(
      'SELECT first_name, last_name, sso_id FROM users WHERE id = ?',
      [id]
    );

    if (currentUser.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await pool.execute('DELETE FROM users WHERE id = ?', [id]);
    
    // Log the deletion
    await logAudit(
      req.user,
      'DELETE',
      'user',
      parseInt(id),
      currentUser[0],
      null,
      `Deleted user: ${currentUser[0].first_name} ${currentUser[0].last_name}`
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all targets
app.get('/api/targets', authenticateToken, async (req, res) => {
  try {
    const [targets] = await pool.execute(`
      SELECT 
        t.id,
        p.name as program_name,
        proc.name as procedure_name,
        y.academic_year,
        t.target_number,
        t.created_at,
        t.updated_at
      FROM targets t
      JOIN programs p ON t.program_id = p.id
      JOIN procedures proc ON t.procedure_id = proc.id
      JOIN years y ON t.year_id = y.id
      ORDER BY p.name, proc.name, y.academic_year
    `);
    
    res.json(targets);
  } catch (error) {
    console.error('Get targets error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create target
app.post('/api/targets', authenticateToken, async (req, res) => {
  try {
    const { program_id, procedure_id, year_id, target_number } = req.body;
    
    if (!program_id || !procedure_id || !year_id || target_number === undefined) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Check if target already exists
    const [existing] = await pool.execute(
      'SELECT id FROM targets WHERE program_id = ? AND procedure_id = ? AND year_id = ?',
      [program_id, procedure_id, year_id]
    );

    if (existing.length > 0) {
      // Update existing target
      const [result] = await pool.execute(
        'UPDATE targets SET target_number = ? WHERE program_id = ? AND procedure_id = ? AND year_id = ?',
        [target_number, program_id, procedure_id, year_id]
      );
      
      // Log the update
      await logAudit(
        req.user,
        'UPDATE',
        'target',
        existing[0].id,
        { target_number: existing[0].target_number },
        { target_number },
        `Updated target for program_id=${program_id}, procedure_id=${procedure_id}, year_id=${year_id}`
      );
    } else {
      // Create new target
      const [result] = await pool.execute(
        'INSERT INTO targets (program_id, procedure_id, year_id, target_number) VALUES (?, ?, ?, ?)',
        [program_id, procedure_id, year_id, target_number]
      );
      
      // Log the creation
      await logAudit(
        req.user,
        'CREATE',
        'target',
        result.insertId,
        null,
        { program_id, procedure_id, year_id, target_number },
        `Created new target for program_id=${program_id}, procedure_id=${procedure_id}, year_id=${year_id}`
      );
    }

    res.json({ message: 'Target saved successfully' });
  } catch (error) {
    console.error('Save target error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update target by ID
app.put('/api/targets/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { program_id, procedure_id, year_id, target_number } = req.body;
    
    if (!program_id || !procedure_id || !year_id || target_number === undefined) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    // Get current target data for audit
    const [currentTarget] = await pool.execute(
      'SELECT program_id, procedure_id, year_id, target_number FROM targets WHERE id = ?',
      [id]
    );
    
    if (currentTarget.length === 0) {
      return res.status(404).json({ message: 'Target not found' });
    }

    const oldValues = currentTarget[0];
    const newValues = { program_id, procedure_id, year_id, target_number };

    // Update the target
    await pool.execute(
      'UPDATE targets SET program_id = ?, procedure_id = ?, year_id = ?, target_number = ? WHERE id = ?',
      [program_id, procedure_id, year_id, target_number, id]
    );

    // Log the update
    await logAudit(
      req.user,
      'UPDATE',
      'target',
      parseInt(id),
      oldValues,
      newValues,
      `Updated target ID ${id}`
    );

    res.json({ message: 'Target updated successfully' });
  } catch (error) {
    console.error('Update target error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete target
app.delete('/api/targets/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get target data before deletion for audit
    const [targetData] = await pool.execute(
      'SELECT program_id, procedure_id, year_id, target_number FROM targets WHERE id = ?',
      [id]
    );
    
    if (targetData.length === 0) {
      return res.status(404).json({ message: 'Target not found' });
    }

    // Delete the target
    await pool.execute('DELETE FROM targets WHERE id = ?', [id]);
    
    // Log the deletion
    await logAudit(
      req.user,
      'DELETE',
      'target',
      parseInt(id),
      targetData[0],
      null,
      `Deleted target ID ${id}`
    );

    res.json({ message: 'Target deleted successfully' });
  } catch (error) {
    console.error('Delete target error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get programs
app.get('/api/programs', authenticateToken, async (req, res) => {
  try {
    const [programs] = await pool.execute('SELECT * FROM programs ORDER BY name');
    res.json(programs);
  } catch (error) {
    console.error('Get programs error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add program
app.post('/api/programs', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Program name is required' });
    }

    const [result] = await pool.execute('INSERT INTO programs (name) VALUES (?)', [name]);
    
    // Log the creation
    await logAudit(
      req.user,
      'CREATE',
      'program',
      result.insertId,
      null,
      { name },
      `Created new program: ${name}`
    );
    
    res.json({ message: 'Program added successfully' });
  } catch (error) {
    console.error('Add program error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Program already exists' });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Delete program
app.delete('/api/programs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if program is used in any targets
    const [targets] = await pool.execute('SELECT COUNT(*) as count FROM targets WHERE program_id = ?', [id]);
    
    if (targets[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete program that is used in targets' });
    }

    // Get program data before deletion for audit
    const [programData] = await pool.execute('SELECT name FROM programs WHERE id = ?', [id]);
    
    if (programData.length === 0) {
      return res.status(404).json({ message: 'Program not found' });
    }

    // Delete the program
    await pool.execute('DELETE FROM programs WHERE id = ?', [id]);
    
    // Log the deletion
    await logAudit(
      req.user,
      'DELETE',
      'program',
      parseInt(id),
      { name: programData[0].name },
      null,
      `Deleted program: ${programData[0].name}`
    );
    
    res.json({ message: 'Program deleted successfully' });
  } catch (error) {
    console.error('Delete program error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get procedures
app.get('/api/procedures', authenticateToken, async (req, res) => {
  try {
    const [procedures] = await pool.execute('SELECT * FROM procedures ORDER BY name');
    res.json(procedures);
  } catch (error) {
    console.error('Get procedures error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add procedure
app.post('/api/procedures', authenticateToken, async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Procedure name is required' });
    }

    const [result] = await pool.execute('INSERT INTO procedures (name) VALUES (?)', [name]);
    
    // Log the creation
    await logAudit(
      req.user,
      'CREATE',
      'procedure',
      result.insertId,
      null,
      { name },
      `Created new procedure: ${name}`
    );
    
    res.json({ message: 'Procedure added successfully' });
  } catch (error) {
    console.error('Add procedure error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Procedure already exists' });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Delete procedure
app.delete('/api/procedures/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if procedure is used in any targets
    const [targets] = await pool.execute('SELECT COUNT(*) as count FROM targets WHERE procedure_id = ?', [id]);
    
    if (targets[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete procedure that is used in targets' });
    }

    // Get procedure data before deletion for audit
    const [procedureData] = await pool.execute('SELECT name FROM procedures WHERE id = ?', [id]);
    
    if (procedureData.length === 0) {
      return res.status(404).json({ message: 'Procedure not found' });
    }

    // Delete the procedure
    await pool.execute('DELETE FROM procedures WHERE id = ?', [id]);
    
    // Log the deletion
    await logAudit(
      req.user,
      'DELETE',
      'procedure',
      parseInt(id),
      { name: procedureData[0].name },
      null,
      `Deleted procedure: ${procedureData[0].name}`
    );
    
    res.json({ message: 'Procedure deleted successfully' });
  } catch (error) {
    console.error('Delete procedure error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get years
app.get('/api/years', authenticateToken, async (req, res) => {
  try {
    const [years] = await pool.execute('SELECT * FROM years ORDER BY academic_year');
    res.json(years);
  } catch (error) {
    console.error('Get years error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add year
app.post('/api/years', authenticateToken, async (req, res) => {
  try {
    const { academic_year } = req.body;
    
    if (!academic_year) {
      return res.status(400).json({ message: 'Academic year is required' });
    }

    // Validate academic year format (YYYY-YYYY)
    const yearPattern = /^\d{4}-\d{4}$/;
    if (!yearPattern.test(academic_year)) {
      return res.status(400).json({ message: 'Academic year must be in format YYYY-YYYY (e.g., 2022-2023)' });
    }

    const [result] = await pool.execute('INSERT INTO years (academic_year) VALUES (?)', [academic_year]);
    
    // Log the creation
    await logAudit(
      req.user,
      'CREATE',
      'academic_year',
      result.insertId,
      null,
      { academic_year },
      `Created new academic year: ${academic_year}`
    );
    
    res.json({ message: 'Academic year added successfully' });
  } catch (error) {
    console.error('Add year error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Academic year already exists' });
    } else {
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Delete year
app.delete('/api/years/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if year is used in any targets
    const [targets] = await pool.execute('SELECT COUNT(*) as count FROM targets WHERE year_id = ?', [id]);
    
    if (targets[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete academic year that is used in targets' });
    }

    // Get year data before deletion for audit
    const [yearData] = await pool.execute('SELECT academic_year FROM years WHERE id = ?', [id]);
    
    if (yearData.length === 0) {
      return res.status(404).json({ message: 'Academic year not found' });
    }

    // Delete the year
    await pool.execute('DELETE FROM years WHERE id = ?', [id]);
    
    // Log the deletion
    await logAudit(
      req.user,
      'DELETE',
      'academic_year',
      parseInt(id),
      { academic_year: yearData[0].academic_year },
      null,
      `Deleted academic year: ${yearData[0].academic_year}`
    );
    
    res.json({ message: 'Academic year deleted successfully' });
  } catch (error) {
    console.error('Delete year error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get audit log
app.get('/api/audit', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50, object_type, action, user_id } = req.query;
    
    // Validate and parse parameters
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 50)); // Limit to 100 max
    const offset = (pageNum - 1) * limitNum;
    
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (object_type && object_type.trim() !== '') {
      whereClause += ' AND object_type = ?';
      params.push(object_type);
    }
    
    if (action && action.trim() !== '') {
      whereClause += ' AND action = ?';
      params.push(action);
    }
    
    if (user_id && user_id.trim() !== '') {
      const userId = parseInt(user_id);
      if (isNaN(userId)) {
        return res.status(400).json({ message: 'Invalid user_id parameter' });
      }
      whereClause += ' AND user_id = ?';
      params.push(userId);
    }
    
    // Get total count
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM audit_log ${whereClause}`,
      [...params]
    );
    
    // Get audit entries
    let auditEntries;
    if (params.length === 0) {
      // No filters, use simple query
      auditEntries = await pool.query(
        'SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ? OFFSET ?',
        [limitNum, offset]
      );
    } else {
      // Has filters, use parameterized query
      const queryParams = [...params, limitNum, offset];
      console.log('Audit log query params:', queryParams);
      console.log('Audit log query:', `SELECT * FROM audit_log ${whereClause} ORDER BY timestamp DESC LIMIT ? OFFSET ?`);
      
      auditEntries = await pool.query(
        `SELECT * FROM audit_log ${whereClause} ORDER BY timestamp DESC LIMIT ? OFFSET ?`,
        queryParams
      );
    }
    
    auditEntries = auditEntries[0];
    
    res.json({
      entries: auditEntries,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countResult[0].total,
        pages: Math.ceil(countResult[0].total / limitNum)
      }
    });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Download Excel template
app.get('/api/import/template', authenticateToken, (req, res) => {
  try {
    // Create template data
    const templateData = [
      {
        'Program': 'Cardiology Residency',
        'Procedure': 'Cardiac Catheterization',
        'Academic Year': '2023-2024',
        'Target Number': 50
      },
      {
        'Program': 'Emergency Medicine',
        'Procedure': 'Echocardiogram',
        'Academic Year': '2023-2024',
        'Target Number': 25
      }
    ];

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(templateData);

    // Set column widths
    worksheet['!cols'] = [
      { width: 20 }, // Program
      { width: 25 }, // Procedure
      { width: 15 }, // Academic Year
      { width: 15 }  // Target Number
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Targets');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Set headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="targets_import_template.xlsx"');
    
    res.send(buffer);
  } catch (error) {
    console.error('Template generation error:', error);
    res.status(500).json({ message: 'Failed to generate template' });
  }
});

// Validate Excel file
app.post('/api/import/validate', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (data.length < 2) {
      return res.status(400).json({ message: 'File must contain at least a header row and one data row' });
    }

    const headers = data[0];
    const requiredHeaders = ['Program', 'Procedure', 'Academic Year', 'Target Number'];
    
    // Check if all required headers are present
    const missingHeaders = requiredHeaders.filter(header => !headers.includes(header));
    if (missingHeaders.length > 0) {
      return res.status(400).json({ 
        message: `Missing required headers: ${missingHeaders.join(', ')}` 
      });
    }

    // Validate data rows
    const errors = [];
    const validRows = [];
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const rowNumber = i + 1;
      
      if (row.length < 4) {
        errors.push(`Row ${rowNumber}: Insufficient data`);
        continue;
      }

      const [program, procedure, academicYear, targetNumber] = row;
      
      // Validate program
      if (!program || typeof program !== 'string' || program.trim() === '') {
        errors.push(`Row ${rowNumber}: Program is required`);
        continue;
      }

      // Validate procedure
      if (!procedure || typeof procedure !== 'string' || procedure.trim() === '') {
        errors.push(`Row ${rowNumber}: Procedure is required`);
        continue;
      }

      // Validate academic year
      if (!academicYear || typeof academicYear !== 'string' || academicYear.trim() === '') {
        errors.push(`Row ${rowNumber}: Academic Year is required`);
        continue;
      }

      const yearPattern = /^\d{4}-\d{4}$/;
      if (!yearPattern.test(academicYear.trim())) {
        errors.push(`Row ${rowNumber}: Academic Year must be in format YYYY-YYYY (e.g., 2023-2024)`);
        continue;
      }

      // Validate target number
      if (targetNumber === undefined || targetNumber === null || targetNumber === '') {
        errors.push(`Row ${rowNumber}: Target Number is required`);
        continue;
      }

      const numTarget = Number(targetNumber);
      if (isNaN(numTarget) || numTarget < 0) {
        errors.push(`Row ${rowNumber}: Target Number must be a positive number`);
        continue;
      }

      validRows.push({
        program: program.trim(),
        procedure: procedure.trim(),
        academicYear: academicYear.trim(),
        targetNumber: numTarget
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: errors.slice(0, 10) // Limit to first 10 errors
      });
    }

    res.json({ 
      message: 'File is valid',
      rowCount: validRows.length,
      preview: validRows.slice(0, 5) // Return first 5 rows as preview
    });

  } catch (error) {
    console.error('File validation error:', error);
    res.status(500).json({ message: 'Failed to validate file' });
  }
});

// Import Excel file
app.post('/api/import/execute', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    const headers = data[0];
    const rows = data.slice(1);

    const importSummary = {
      totalRows: rows.length,
      targetsAdded: 0,
      targetsUpdated: 0,
      newPrograms: 0,
      newProcedures: 0,
      newYears: 0,
      errors: []
    };

    // Get existing data for comparison
    const [existingPrograms] = await pool.execute('SELECT id, name FROM programs');
    const [existingProcedures] = await pool.execute('SELECT id, name FROM procedures');
    const [existingYears] = await pool.execute('SELECT id, academic_year FROM years');
    const [existingTargets] = await pool.execute(`
      SELECT t.id, p.name as program_name, proc.name as procedure_name, y.academic_year, t.target_number
      FROM targets t
      JOIN programs p ON t.program_id = p.id
      JOIN procedures proc ON t.procedure_id = proc.id
      JOIN years y ON t.year_id = y.id
    `);

    const programMap = new Map(existingPrograms.map(p => [p.name.toLowerCase(), p.id]));
    const procedureMap = new Map(existingProcedures.map(p => [p.name.toLowerCase(), p.id]));
    const yearMap = new Map(existingYears.map(y => [y.academic_year, y.id]));
    const targetMap = new Map(existingTargets.map(t => [
      `${t.program_name.toLowerCase()}-${t.procedure_name.toLowerCase()}-${t.academic_year}`,
      t.id
    ]));

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = i + 2; // +2 because we start from row 2 (after header)

      try {
        const [program, procedure, academicYear, targetNumber] = row;
        
        // Create program if it doesn't exist
        let programId = programMap.get(program.toLowerCase());
        if (!programId) {
          const [result] = await pool.execute('INSERT INTO programs (name) VALUES (?)', [program]);
          programId = result.insertId;
          programMap.set(program.toLowerCase(), programId);
          importSummary.newPrograms++;
        }

        // Create procedure if it doesn't exist
        let procedureId = procedureMap.get(procedure.toLowerCase());
        if (!procedureId) {
          const [result] = await pool.execute('INSERT INTO procedures (name) VALUES (?)', [procedure]);
          procedureId = result.insertId;
          procedureMap.set(procedure.toLowerCase(), procedureId);
          importSummary.newProcedures++;
        }

        // Create year if it doesn't exist
        let yearId = yearMap.get(academicYear);
        if (!yearId) {
          const [result] = await pool.execute('INSERT INTO years (academic_year) VALUES (?)', [academicYear]);
          yearId = result.insertId;
          yearMap.set(academicYear, yearId);
          importSummary.newYears++;
        }

        // Check if target already exists
        const targetKey = `${program.toLowerCase()}-${procedure.toLowerCase()}-${academicYear}`;
        const existingTargetId = targetMap.get(targetKey);

        if (existingTargetId) {
          // Update existing target
          await pool.execute(
            'UPDATE targets SET target_number = ? WHERE id = ?',
            [targetNumber, existingTargetId]
          );
          importSummary.targetsUpdated++;
        } else {
          // Create new target
          await pool.execute(
            'INSERT INTO targets (program_id, procedure_id, year_id, target_number) VALUES (?, ?, ?, ?)',
            [programId, procedureId, yearId, targetNumber]
          );
          importSummary.targetsAdded++;
          // Add the new target to the map for future reference
          const [newTargetResult] = await pool.execute(
            'SELECT id FROM targets WHERE program_id = ? AND procedure_id = ? AND year_id = ?',
            [programId, procedureId, yearId]
          );
          if (newTargetResult.length > 0) {
            targetMap.set(targetKey, newTargetResult[0].id);
          }
        }

      } catch (error) {
        importSummary.errors.push(`Row ${rowNumber}: ${error.message}`);
      }
    }

    res.json({
      message: 'Import completed successfully',
      summary: importSummary
    });

  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({ message: 'Failed to import file' });
  }
});

// Start server
initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
