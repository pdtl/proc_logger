# Target Logger - Medical Procedure Target Management System

A web application for managing medical procedure targets across different training programs and years. Built with Node.js, Express, MySQL, and React.

## Features

- **User Authentication**: Secure login system with JWT tokens
- **Target Management**: Add, edit, and view medical procedure targets
- **Program Management**: Add new training programs
- **Procedure Management**: Add new medical procedures
- **Academic Year Management**: Add new academic years for target tracking
- **Responsive Design**: Modern, clean UI that works on all devices
- **Real-time Updates**: Immediate feedback when adding or updating data

## Tech Stack

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MySQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Frontend
- **React** - UI library
- **Axios** - HTTP client
- **CSS3** - Styling

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd target_logger
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd client
   npm install
   cd ..
   ```

4. **Set up the database**
   - Create a MySQL database named `target_logger`
   - Copy `env.example` to `.env` and update the database configuration:
   ```bash
   cp env.example .env
   ```

5. **Configure environment variables**
   Edit `.env` file with your database credentials:
   ```
   DB_HOST=localhost
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=target_logger
   JWT_SECRET=your-super-secret-jwt-key
   PORT=5001
   ```

## Running the Application

1. **Start the backend server**
   ```bash
   npm run dev
   ```
   The server will start on `http://localhost:5001`

2. **Start the frontend development server**
   ```bash
   npm run client
   ```
   The React app will start on `http://localhost:3000`

3. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

## Default Login Credentials

- **SSO ID**: `admin`

## Database Schema

The application automatically creates the following tables:

- **users** - User management (first_name, last_name, sso_id)
- **programs** - Training programs
- **procedures** - Medical procedures
- **years** - Academic years for target tracking
- **targets** - Target numbers for program/procedure/year combinations
- **audit_log** - Audit trail for all CREATE, UPDATE, DELETE operations

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login (SSO ID based)

### Users
- `GET /api/users` - Get all users
- `POST /api/users` - Create new user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Targets
- `GET /api/targets` - Get all targets
- `POST /api/targets` - Create/update target

### Programs
- `GET /api/programs` - Get all programs
- `POST /api/programs` - Add new program

### Procedures
- `GET /api/procedures` - Get all procedures
- `POST /api/procedures` - Add new procedure

### Years
- `GET /api/years` - Get all academic years
- `POST /api/years` - Add new academic year

### Audit Log
- `GET /api/audit` - Get audit log entries with filtering and pagination

## Usage

1. **Login** with the default credentials
2. **Add Programs** - Create training programs (e.g., "Cardiology Residency")
3. **Add Procedures** - Create medical procedures (e.g., "Cardiac Catheterization")
4. **Add Academic Years** - Add academic years for tracking (e.g., 2022-2023, 2023-2024)
5. **Add Targets** - Set target numbers for specific program/procedure/year combinations
6. **View Data** - All targets are displayed in a clean table format

## Development

### Project Structure
```
target_logger/
├── server.js              # Express server
├── package.json           # Backend dependencies
├── env.example           # Environment variables template
├── client/               # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── utils/        # Utility functions
│   │   └── App.js        # Main app component
│   └── package.json      # Frontend dependencies
└── README.md
```

### Available Scripts

**Backend:**
- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon

**Frontend:**
- `npm run client` - Start React development server
- `npm run build` - Build for production

## Security Features

- JWT-based authentication
- SSO-ready user management
- Protected API routes
- Input validation
- SQL injection prevention
- Audit logging for all user actions

## Future Enhancements

- Full SSO integration (OAuth, SAML)
- User role management
- Data export functionality
- Advanced filtering and search
- Email notifications

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Verify MySQL is running
   - Check database credentials in `.env`
   - Ensure database `target_logger` exists

2. **Port Already in Use**
   - Change PORT in `.env` file
   - Kill processes using the port

3. **CORS Errors**
   - Ensure backend is running on port 5001
   - Check proxy configuration in client/package.json

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions, please create an issue in the repository.
