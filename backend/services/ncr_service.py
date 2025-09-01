from typing import List, Dict, Any
from fastapi import HTTPException, status
from models.ncr import NCRRecord, NCRRecordCreate, NCRRecordUpdate, ValidationError, ValidationResponse
from config.database import execute_query, execute_transaction
from utils.ncr_generator import generate_ncr_number, validate_ncr_number_uniqueness
from datetime import datetime, date
import uuid

class NCRService:
    @staticmethod
    def get_records_by_unit(unit: int, user_id: str) -> List[NCRRecord]:
        """Get all NCR records for a specific unit"""
        try:
            query = """
            SELECT * FROM ncr_records 
            WHERE unit_number = %s 
            ORDER BY created_at DESC
            """
            records_data = execute_query(query, (unit,), fetch=True)
            
            if not records_data:
                return []
            
            # Handle single record vs multiple records
            if isinstance(records_data, dict):
                records_data = [records_data]
            
            return [NCRRecord(**record) for record in records_data]
            
        except Exception as e:
            print(f"Error getting NCR records: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to retrieve NCR records"
            )

    @staticmethod
    def validate_records(records: List[Dict[str, Any]]) -> ValidationResponse:
        """Validate multiple NCR records"""
        try:
            all_errors = []
            
            for i, record_data in enumerate(records):
                try:
                    # Generate NCR number if not provided
                    if not record_data.get('ncr_number') and record_data.get('date_entry'):
                        record_data['ncr_number'] = generate_ncr_number(
                            record_data['unit_number'], 
                            record_data['date_entry']
                        )
                    
                    # Validate using Pydantic model
                    NCRRecordCreate(**record_data)
                    
                    # Additional business logic validations
                    errors = NCRService._validate_business_rules(record_data, i)
                    all_errors.extend(errors)
                    
                except ValueError as e:
                    # Pydantic validation errors
                    field_errors = str(e).split('\n')
                    for error in field_errors:
                        if 'field required' in error.lower():
                            field_name = error.split()[0] if error.split() else 'unknown'
                            all_errors.append(ValidationError(
                                field=field_name,
                                message=f"Row {i+1}: {error}"
                            ))
                        else:
                            all_errors.append(ValidationError(
                                field='general',
                                message=f"Row {i+1}: {error}"
                            ))
                
                except Exception as e:
                    all_errors.append(ValidationError(
                        field='general',
                        message=f"Row {i+1}: Validation error - {str(e)}"
                    ))
            
            return ValidationResponse(
                valid=len(all_errors) == 0,
                errors=all_errors
            )
            
        except Exception as e:
            print(f"Validation error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Validation failed"
            )

    @staticmethod
    def _validate_business_rules(record_data: Dict[str, Any], row_index: int) -> List[ValidationError]:
        """Additional business logic validations"""
        errors = []
        
        try:
            # Check NCR number uniqueness
            if record_data.get('ncr_number'):
                if not validate_ncr_number_uniqueness(record_data['ncr_number']):
                    errors.append(ValidationError(
                        field='ncr_number',
                        message=f"Row {row_index+1}: NCR number already exists"
                    ))
            
            # Validate required fields
            required_fields = [
                'customer_name', 'part_no', 'drawing_no', 'part_name', 
                'violin_part_no', 'nc_description'
            ]
            
            for field in required_fields:
                if not record_data.get(field) or str(record_data[field]).strip() == '':
                    errors.append(ValidationError(
                        field=field,
                        message=f"Row {row_index+1}: {field.replace('_', ' ').title()} is required"
                    ))
            
            return errors
            
        except Exception as e:
            print(f"Business rule validation error: {e}")
            return [ValidationError(
                field='general',
                message=f"Row {row_index+1}: Business rule validation failed"
            )]

    @staticmethod
    def create_records(records: List[Dict[str, Any]], user_id: str) -> List[NCRRecord]:
        """Create multiple NCR records in database"""
        try:
            # First validate all records
            validation_result = NCRService.validate_records(records)
            if not validation_result.valid:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail={"message": "Validation failed", "errors": validation_result.errors}
                )
            
            created_records = []
            queries_with_params = []
            
            for record_data in records:
                # Generate unique ID and NCR number
                record_id = str(uuid.uuid4())
                if not record_data.get('ncr_number'):
                    record_data['ncr_number'] = generate_ncr_number(
                        record_data['unit_number'], 
                        record_data['date_entry']
                    )
                
                # Prepare insert query
                insert_query = """
                INSERT INTO ncr_records (
                    id, ncr_number, unit_number, date_entry, nc_source, customer_name,
                    part_no, drawing_no, part_name, violin_part_no, route_card_grn,
                    nc_description, nc_qty, total_qty, operation_no, machine_no,
                    operator_supplier, inspector, shift, operator_name, rca_date,
                    disposition, action_points, responsibility, target_date, remarks, created_by
                ) VALUES (
                    %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s
                )
                """
                
                params = (
                    record_id, record_data['ncr_number'], record_data['unit_number'],
                    record_data['date_entry'], record_data['nc_source'], record_data['customer_name'],
                    record_data['part_no'], record_data['drawing_no'], record_data['part_name'],
                    record_data['violin_part_no'], record_data.get('route_card_grn'),
                    record_data['nc_description'], record_data['nc_qty'], record_data['total_qty'],
                    record_data['operation_no'], record_data.get('machine_no'),
                    record_data.get('operator_supplier'), record_data.get('inspector'),
                    record_data.get('shift'), record_data.get('operator_name'),
                    record_data.get('rca_date'), record_data.get('disposition'),
                    record_data.get('action_points'), record_data.get('responsibility'),
                    record_data.get('target_date'), record_data.get('remarks'), user_id
                )
                
                queries_with_params.append((insert_query, params))
            
            # Execute all inserts in a transaction
            execute_transaction(queries_with_params)
            
            # Return created records
            for record_data in records:
                query = "SELECT * FROM ncr_records WHERE ncr_number = %s"
                created_record = execute_query(query, (record_data['ncr_number'],), fetch=True)
                if created_record:
                    created_records.append(NCRRecord(**created_record))
            
            return created_records
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Error creating NCR records: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to create NCR records"
            )

    @staticmethod
    def update_record(record_id: str, record_data: NCRRecordUpdate, user_id: str) -> NCRRecord:
        """Update an existing NCR record"""
        try:
            # Check if record exists and user has permission
            existing_query = "SELECT * FROM ncr_records WHERE id = %s"
            existing_record = execute_query(existing_query, (record_id,), fetch=True)
            
            if not existing_record:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="NCR record not found"
                )
            
            # Build update query dynamically
            update_fields = []
            params = []
            
            for field, value in record_data.dict(exclude_unset=True).items():
                if value is not None:
                    update_fields.append(f"{field} = %s")
                    params.append(value)
            
            if not update_fields:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No fields to update"
                )
            
            # Add updated_at and record_id to params
            update_fields.append("updated_at = CURRENT_TIMESTAMP")
            params.append(record_id)
            
            update_query = f"""
            UPDATE ncr_records 
            SET {', '.join(update_fields)}
            WHERE id = %s
            """
            
            execute_query(update_query, tuple(params))
            
            # Return updated record
            updated_record = execute_query(existing_query, (record_id,), fetch=True)
            return NCRRecord(**updated_record)
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Error updating NCR record: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to update NCR record"
            )

    @staticmethod
    def delete_record(record_id: str, user_id: str) -> bool:
        """Delete an NCR record"""
        try:
            # Check if record exists
            existing_query = "SELECT id FROM ncr_records WHERE id = %s"
            existing_record = execute_query(existing_query, (record_id,), fetch=True)
            
            if not existing_record:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="NCR record not found"
                )
            
            # Delete record
            delete_query = "DELETE FROM ncr_records WHERE id = %s"
            rows_affected = execute_query(delete_query, (record_id,))
            
            return rows_affected > 0
            
        except HTTPException:
            raise
        except Exception as e:
            print(f"Error deleting NCR record: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to delete NCR record"
            )