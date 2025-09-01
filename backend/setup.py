#!/usr/bin/env python3
"""
Setup script for NCR Data Entry System Backend
"""

import mysql.connector
import os
from dotenv import load_dotenv
from utils.auth import get_password_hash

load_dotenv()

def create_database():
    """Create database and tables"""
    try:
        # Connect to MySQL server (without database)
        connection = mysql.connector.connect(
            host=os.getenv('DB_HOST', 'localhost'),
            user=os.getenv('DB_USER', 'root'),
            password=os.getenv('DB_PASSWORD', '')
        )
        
        cursor = connection.cursor()
        
        # Read and execute schema
        with open('database/schema.sql', 'r') as file:
            schema_sql = file.read()
        
        # Execute each statement separately
        statements = schema_sql.split(';')
        for statement in statements:
            if statement.strip():
                cursor.execute(statement)
        
        connection.commit()
        print("✅ Database and tables created successfully!")
        
        # Create default admin user
        create_admin_user()
        
    except mysql.connector.Error as err:
        print(f"❌ Database setup error: {err}")
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

def create_admin_user():
    """Create default admin user"""
    try:
        from config.database import execute_query
        
        # Check if admin user exists
        check_query = "SELECT id FROM users WHERE email = %s"
        existing_user = execute_query(check_query, ('admin@violintec.com',), fetch=True)
        
        if not existing_user:
            # Create admin user
            password_hash = get_password_hash('admin123')
            insert_query = """
            INSERT INTO users (id, email, password_hash, name)
            VALUES (%s, %s, %s, %s)
            """
            import uuid
            execute_query(insert_query, (str(uuid.uuid4()), 'admin@violintec.com', password_hash, 'Admin User'))
            print("✅ Default admin user created (admin@violintec.com / admin123)")
        else:
            print("ℹ️  Admin user already exists")
            
    except Exception as e:
        print(f"❌ Error creating admin user: {e}")

if __name__ == "__main__":
    print("🚀 Setting up NCR Data Entry System Backend...")
    create_database()
    print("✅ Setup completed!")