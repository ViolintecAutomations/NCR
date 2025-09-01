import mysql.connector
from mysql.connector import pooling
import os
from dotenv import load_dotenv

load_dotenv()

# Database configuration
DB_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'user': os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),
    'database': os.getenv('DB_NAME', 'ncr_system'),
    'charset': 'utf8mb4',
    'collation': 'utf8mb4_unicode_ci',
    'autocommit': True
}

# Connection pool configuration
POOL_CONFIG = {
    **DB_CONFIG,
    'pool_name': 'ncr_pool',
    'pool_size': 10,
    'pool_reset_session': True
}

# Create connection pool
try:
    connection_pool = pooling.MySQLConnectionPool(**POOL_CONFIG)
except mysql.connector.Error as err:
    print(f"Error creating connection pool: {err}")
    connection_pool = None

def get_db_connection():
    """Get database connection from pool"""
    try:
        if connection_pool:
            return connection_pool.get_connection()
        else:
            return mysql.connector.connect(**DB_CONFIG)
    except mysql.connector.Error as err:
        print(f"Error getting database connection: {err}")
        raise

def execute_query(query: str, params: tuple = None, fetch: bool = False):
    """Execute a database query with proper error handling"""
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        
        if params:
            cursor.execute(query, params)
        else:
            cursor.execute(query)
        
        if fetch:
            if query.strip().upper().startswith('SELECT'):
                return cursor.fetchall()
            else:
                return cursor.fetchone()
        else:
            connection.commit()
            return cursor.rowcount
            
    except mysql.connector.Error as err:
        if connection:
            connection.rollback()
        print(f"Database error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()

def execute_transaction(queries_with_params: list):
    """Execute multiple queries in a transaction"""
    connection = None
    cursor = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)
        
        connection.start_transaction()
        
        results = []
        for query, params in queries_with_params:
            if params:
                cursor.execute(query, params)
            else:
                cursor.execute(query)
            results.append(cursor.rowcount)
        
        connection.commit()
        return results
        
    except mysql.connector.Error as err:
        if connection:
            connection.rollback()
        print(f"Transaction error: {err}")
        raise
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()