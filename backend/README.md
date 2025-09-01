# NCR Data Entry System - Backend

Python FastAPI backend with MySQL integration for the NCR Data Entry and Validation System.

## Setup Instructions

### 1. Install Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### 2. Database Setup
```bash
# Create .env file from example
cp .env.example .env

# Edit .env with your MySQL credentials
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_password
# DB_NAME=ncr_system

# Run setup script to create database and tables
python setup.py
```

### 3. Start the Server
```bash
python run.py
```

The server will start on http://localhost:8000

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Default Credentials

- **Email**: admin@violintec.com
- **Password**: admin123

## API Endpoints

### Authentication
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user
- `POST /auth/logout` - User logout

### NCR Management
- `GET /api/ncr/records/{unit}` - Get NCR records by unit
- `POST /api/ncr/validate` - Validate NCR data
- `POST /api/ncr/submit` - Submit NCR data (includes validation)
- `PUT /api/ncr/records/{id}` - Update NCR record
- `DELETE /api/ncr/records/{id}` - Delete NCR record
- `GET /api/ncr/generate-ncr-number/{unit}/{date}` - Generate NCR number

## Database Schema

The system uses three main tables:
- **users**: User authentication and management
- **ncr_records**: NCR data storage
- **ncr_sequences**: Auto-increment sequences for NCR number generation

## Security Features

- JWT token authentication
- Password hashing with bcrypt
- Email domain validation (@violintec.com)
- SQL injection prevention
- CORS configuration
- Input validation and sanitization

## Environment Variables

Required environment variables in `.env`:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=ncr_system
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
FRONTEND_URL=http://localhost:5173
```