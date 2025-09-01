from datetime import datetime
from config.database import execute_query, execute_transaction
import mysql.connector

def generate_ncr_number(unit: int, date_entry: str) -> str:
    """Generate NCR number in format VT{unit}-{YYYYMM}-{###}"""
    try:
        entry_date = datetime.strptime(date_entry, '%Y-%m-%d')
        year = entry_date.year
        month = entry_date.month
        
        # Get or create sequence for this unit/year/month
        sequence = get_next_sequence(unit, year, month)
        
        # Format: VT5-202508-001
        return f"VT{unit}-{year}{month:02d}-{sequence:03d}"
        
    except Exception as e:
        print(f"Error generating NCR number: {e}")
        raise

def get_next_sequence(unit: int, year: int, month: int) -> int:
    """Get next sequence number for given unit/year/month"""
    try:
        # Check if sequence exists
        query = """
        SELECT last_sequence FROM ncr_sequences 
        WHERE unit_number = %s AND year = %s AND month = %s
        """
        result = execute_query(query, (unit, year, month), fetch=True)
        
        if result:
            # Update existing sequence
            new_sequence = result['last_sequence'] + 1
            update_query = """
            UPDATE ncr_sequences 
            SET last_sequence = %s, updated_at = CURRENT_TIMESTAMP
            WHERE unit_number = %s AND year = %s AND month = %s
            """
            execute_query(update_query, (new_sequence, unit, year, month))
            return new_sequence
        else:
            # Create new sequence starting at 1
            insert_query = """
            INSERT INTO ncr_sequences (unit_number, year, month, last_sequence)
            VALUES (%s, %s, %s, 1)
            """
            execute_query(insert_query, (unit, year, month))
            return 1
            
    except mysql.connector.Error as e:
        print(f"Database error in get_next_sequence: {e}")
        raise
    except Exception as e:
        print(f"Error in get_next_sequence: {e}")
        raise

def validate_ncr_number_uniqueness(ncr_number: str, exclude_id: str = None) -> bool:
    """Check if NCR number is unique"""
    try:
        if exclude_id:
            query = "SELECT COUNT(*) as count FROM ncr_records WHERE ncr_number = %s AND id != %s"
            params = (ncr_number, exclude_id)
        else:
            query = "SELECT COUNT(*) as count FROM ncr_records WHERE ncr_number = %s"
            params = (ncr_number,)
            
        result = execute_query(query, params, fetch=True)
        return result['count'] == 0
        
    except Exception as e:
        print(f"Error validating NCR number uniqueness: {e}")
        return False