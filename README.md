# NCR Data Entry and Validation System

A comprehensive web application for Non-Conformance Report (NCR) data entry and validation with a spreadsheet-like interface.

## Features

### Authentication
- Email/password login with domain restriction (@violintec.com)
- Secure session management
- Auto-convert email to lowercase

### Data Entry Interface
- Excel-like spreadsheet interface with unlimited scrollable rows
- Inline editing capabilities for all cells
- Unit selection (Unit 2 to Unit 7)
- Auto-generated NCR numbers based on unit, date, and sequence
- Add/delete row functionality
- Real-time validation with error display

### Validation System
- Comprehensive field validation for all NCR data types
- Date validations (no future dates for entry, target date must be future)
- Quantity validations (NC qty cannot exceed total qty)
- Required field validations
- Server-side validation simulation

### User Experience
- Loading states for all async operations
- Success/error notifications
- Responsive design for all screen sizes
- Hover effects and smooth transitions
- Professional styling with clean UI

## Field Specifications

### NCR Number Format
- Pattern: VT{Unit}-{YYYYMM}-{###}
- Example: VT5-202508-001
- Auto-generated based on selected unit and date

### Required Fields
- Date Entry (no future dates allowed)
- NC Source (In House / Supplier / Customer only)
- Customer Name
- Part No
- Drawing No
- Part Name
- Violin Part #
- NC Description
- NC Qty (must be > 0 and ≤ Total Qty)
- Total Qty (must be > 0)
- Operation No (must be > 0)

### Optional Fields
- Route Card# / GRN #
- Machine No (alphanumeric)
- Operator / Supplier
- Inspector
- Shift (I / II / III)
- Operator Name
- RCA Date (cannot be before date entry)
- Disposition
- Action Points
- Responsibility
- Target Date (must be future from date entry)
- Remarks

## Installation and Setup

### Prerequisites
- Node.js 16+ and npm
- MySQL database server
- Python 3.8+ (for backend)

### Frontend Setup
```bash
# Clone the repository
git clone <repository-url>
cd ncr-system

# Install dependencies
npm install

# Start development server
npm run dev
```

### Backend Setup (Python/FastAPI)
```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install fastapi uvicorn mysql-connector-python python-jose bcrypt python-multipart

# Create .env file
cat > .env << EOF
DATABASE_URL=mysql://username:password@localhost/ncr_system
SECRET_KEY=your-secret-key-here
EOF

# Run the server
uvicorn main:app --reload --port 8000
```

### Database Setup
```sql
-- Create database
CREATE DATABASE ncr_system;

-- Create users table
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ncr_records table
CREATE TABLE ncr_records (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    ncr_number VARCHAR(50) UNIQUE NOT NULL,
    unit_number INT NOT NULL,
    date_entry DATE NOT NULL,
    nc_source ENUM('In House', 'Supplier', 'Customer') NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    part_no VARCHAR(100) NOT NULL,
    drawing_no VARCHAR(100) NOT NULL,
    part_name VARCHAR(255) NOT NULL,
    violin_part_no VARCHAR(100) NOT NULL,
    route_card_grn VARCHAR(100),
    nc_description TEXT NOT NULL,
    nc_qty INT NOT NULL,
    total_qty INT NOT NULL,
    operation_no INT NOT NULL,
    machine_no VARCHAR(50),
    operator_supplier VARCHAR(255),
    inspector VARCHAR(255),
    shift ENUM('I', 'II', 'III'),
    operator_name VARCHAR(255),
    rca_date DATE,
    disposition TEXT,
    action_points TEXT,
    responsibility VARCHAR(255),
    target_date DATE,
    remarks TEXT,
    created_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_unit_date (unit_number, date_entry),
    INDEX idx_ncr_number (ncr_number)
);

-- Create sequence tracking table for NCR number generation
CREATE TABLE ncr_sequences (
    unit_number INT NOT NULL,
    year INT NOT NULL,
    month INT NOT NULL,
    last_sequence INT NOT NULL DEFAULT 0,
    PRIMARY KEY (unit_number, year, month)
);
```

## Backend API Structure (Python/FastAPI)

### File Structure
```
backend/
├── main.py                 # FastAPI application
├── models/
│   ├── __init__.py
│   ├── user.py            # User model
│   └── ncr.py             # NCR model
├── routers/
│   ├── __init__.py
│   ├── auth.py            # Authentication routes
│   └── ncr.py             # NCR data routes
├── utils/
│   ├── __init__.py
│   ├── database.py        # Database connection
│   ├── auth.py            # Authentication utilities
│   └── validation.py      # Validation functions
└── requirements.txt
```

### Sample Backend Code

#### main.py
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import auth, ncr

app = FastAPI(title="NCR Data Entry System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(ncr.router, prefix="/api", tags=["ncr"])

@app.get("/")
async def root():
    return {"message": "NCR Data Entry System API"}
```

#### routers/auth.py
```python
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from utils.database import get_db_connection
from utils.auth import verify_password, create_access_token
import mysql.connector

router = APIRouter()

@router.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    if not form_data.username.endswith("@violintec.com"):
        raise HTTPException(
            status_code=400,
            detail="Email must be from @violintec.com domain"
        )
    
    # Database authentication logic here
    # Return JWT token on success
    pass
```

#### utils/validation.py
```python
from datetime import datetime
from typing import List, Dict

def validate_ncr_record(record: dict) -> List[Dict[str, str]]:
    """Validate NCR record and return list of errors"""
    errors = []
    
    # Date validations
    if record.get('date_entry'):
        entry_date = datetime.strptime(record['date_entry'], '%Y-%m-%d')
        if entry_date.date() > datetime.now().date():
            errors.append({
                'field': 'date_entry',
                'message': 'Date entry cannot be in the future'
            })
    
    # Quantity validations
    if record.get('nc_qty', 0) > record.get('total_qty', 0):
        errors.append({
            'field': 'nc_qty',
            'message': 'NC quantity cannot exceed total quantity'
        })
    
    # Add more validation rules...
    
    return errors
```

## Testing

### Login Credentials
- Email: test@violintec.com
- Password: Any password (6+ characters for demo)

## Production Deployment

### Frontend
```bash
# Build for production
npm run build

# Deploy to your hosting service
# (Netlify, Vercel, AWS S3, etc.)
```

### Backend
```bash
# Use production WSGI server
pip install gunicorn
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker
```

## Security Considerations

- Email domain validation
- Password hashing with bcrypt
- JWT tokens for session management
- SQL injection prevention with parameterized queries
- Input sanitization and validation
- CORS configuration for production

## Contributing

1. Follow the established code structure
2. Add proper validation for new fields
3. Maintain responsive design principles
4. Include appropriate error handling
5. Update documentation for new features

## License

MIT License - see LICENSE file for details