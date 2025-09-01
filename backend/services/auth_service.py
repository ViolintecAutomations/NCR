from datetime import timedelta
from fastapi import HTTPException, status
from models.user import UserCreate, UserLogin, User, UserInDB, Token
from utils.auth import verify_password, get_password_hash, create_access_token, validate_violintec_email
from config.database import execute_query
import uuid

class AuthService:
    @staticmethod
    def authenticate_user(email: str, password: str) -> UserInDB:
        """Authenticate user with email and password"""
        try:
            # Validate email domain
            if not validate_violintec_email(email):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email must be from @violintec.com domain"
                )
            
            # Get user from database
            query = "SELECT * FROM users WHERE email = %s AND is_active = TRUE"
            user_data = execute_query(query, (email.lower(),), fetch=True)
            
            if not user_data:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid credentials"
                )
            
            user = UserInDB(**user_data)
            
            # Verify password
            if not verify_password(password, user.password_hash):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid credentials"
                )
            
            return user
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Authentication error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication failed"
            )

    @staticmethod
    def create_user(user_data: UserCreate) -> User:
        """Create a new user"""
        try:
            # Validate email domain
            if not validate_violintec_email(user_data.email):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email must be from @violintec.com domain"
                )
            
            # Check if user already exists
            existing_query = "SELECT id FROM users WHERE email = %s"
            existing_user = execute_query(existing_query, (user_data.email.lower(),), fetch=True)
            
            if existing_user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already registered"
                )
            
            # Hash password and create user
            user_id = str(uuid.uuid4())
            password_hash = get_password_hash(user_data.password)
            
            insert_query = """
            INSERT INTO users (id, email, password_hash, name)
            VALUES (%s, %s, %s, %s)
            """
            execute_query(insert_query, (user_id, user_data.email.lower(), password_hash, user_data.name))
            
            # Return created user
            return AuthService.get_user_by_email(user_data.email.lower())
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"User creation error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create user"
            )

    @staticmethod
    def get_user_by_email(email: str) -> User:
        """Get user by email"""
        try:
            query = "SELECT id, email, name, is_active, created_at, updated_at FROM users WHERE email = %s"
            user_data = execute_query(query, (email.lower(),), fetch=True)
            
            if not user_data:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found"
                )
            
            return User(**user_data)
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Get user error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve user"
            )

    @staticmethod
    def login(login_data: UserLogin) -> Token:
        """Login user and return JWT token"""
        try:
            user = AuthService.authenticate_user(login_data.email, login_data.password)
            
            # Create access token
            access_token_expires = timedelta(minutes=30)
            access_token = create_access_token(
                data={"sub": user.email}, expires_delta=access_token_expires
            )
            
            return Token(access_token=access_token, token_type="bearer")
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Login error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Login failed"
            )