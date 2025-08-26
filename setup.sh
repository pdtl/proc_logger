#!/bin/bash

echo "🚀 Setting up Target Logger Application"
echo "======================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if MySQL is installed
if ! command -v mysql &> /dev/null; then
    echo "❌ MySQL is not installed. Please install MySQL first."
    exit 1
fi

echo "✅ Node.js and MySQL are installed"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp env.example .env
    echo "⚠️  Please edit .env file with your database credentials"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "📋 Next steps:"
echo "1. Edit .env file with your MySQL credentials"
echo "2. Create a MySQL database named 'target_logger'"
echo "3. Run: npm install (for backend dependencies)"
echo "4. Run: cd client && npm install (for frontend dependencies)"
echo "5. Run: npm run dev (to start backend server)"
echo "6. Run: npm run client (to start frontend server)"
echo ""
echo "🔍 Features included:"
echo "   - Target management with audit logging"
echo "   - User management with audit logging"
echo "   - Excel import/export functionality"
echo ""
echo "🔑 Default login credentials:"
echo "   SSO ID: admin"
echo ""
echo "🌐 Application will be available at: http://localhost:3000"

