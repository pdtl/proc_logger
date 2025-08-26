# Quick Start Guide

## Prerequisites
- Node.js (v14+)
- MySQL (v8.0+)

## 1. Database Setup
```bash
# Create MySQL database
mysql -u root -p
CREATE DATABASE target_logger;
exit;
```

## 2. Environment Configuration
```bash
# Copy environment template
cp env.example .env

# Edit .env with your MySQL credentials
# Example:
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=target_logger
JWT_SECRET=your-secret-key
PORT=5001
```

## 3. Install Dependencies
```bash
# Backend dependencies
npm install

# Frontend dependencies
cd client
npm install
cd ..
```

## 4. Start the Application
```bash
# Terminal 1: Start backend server
npm run dev

# Terminal 2: Start frontend server
npm run client
```

## 5. Access the Application
- Open browser: http://localhost:3000
- Login with: admin / admin123

## 6. Add Sample Data
1. Add Programs: "Cardiology Residency", "Emergency Medicine"
2. Add Procedures: "Cardiac Catheterization", "Echocardiogram"
3. Add Academic Years: 2022-2023, 2023-2024
4. Add Targets: Set numbers for program/procedure/year combinations

## Troubleshooting

### Permission Issues
```bash
# Fix npm permissions
sudo chown -R $USER:$GROUP ~/.npm
sudo chown -R $USER:$GROUP ~/.config
```

### Port Issues
```bash
# Kill processes on ports
lsof -ti:3000 | xargs kill -9
lsof -ti:5001 | xargs kill -9
```

### Database Connection
- Verify MySQL is running
- Check credentials in .env
- Ensure database exists

## Default Data
The application will automatically create:
- Admin user (admin/admin123)
- Database tables (including audit logging)
- Sample data (if using database-setup.sql)

## Features
- Target management with audit logging
- User management with audit logging
- Excel import/export functionality
