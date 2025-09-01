from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict, Any
from models.ncr import NCRRecord, NCRRecordCreate, ValidationResponse
from models.user import User
from services.ncr_service import NCRService
from routers.auth import get_current_user
from utils.ncr_generator import generate_ncr_number

router = APIRouter()

@router.get("/records/{unit}", response_model=List[NCRRecord])
async def get_ncr_records(unit: int, current_user: User = Depends(get_current_user)):
    """Get all NCR records for a specific unit"""
    if unit < 2 or unit > 7:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unit must be between 2 and 7"
        )
    
    return NCRService.get_records_by_unit(unit, current_user.id)

@router.post("/validate", response_model=ValidationResponse)
async def validate_ncr_data(
    records: List[Dict[str, Any]], 
    current_user: User = Depends(get_current_user)
):
    """Validate NCR records without saving to database"""
    return NCRService.validate_records(records)

@router.post("/submit", response_model=List[NCRRecord])
async def submit_ncr_data(
    records: List[Dict[str, Any]], 
    current_user: User = Depends(get_current_user)
):
    """Validate and submit NCR records to database"""
    return NCRService.create_records(records, current_user.id)

@router.put("/records/{record_id}", response_model=NCRRecord)
async def update_ncr_record(
    record_id: str,
    record_data: Dict[str, Any],
    current_user: User = Depends(get_current_user)
):
    """Update an existing NCR record"""
    from models.ncr import NCRRecordUpdate
    update_data = NCRRecordUpdate(**record_data)
    return NCRService.update_record(record_id, update_data, current_user.id)

@router.delete("/records/{record_id}")
async def delete_ncr_record(
    record_id: str,
    current_user: User = Depends(get_current_user)
):
    """Delete an NCR record"""
    success = NCRService.delete_record(record_id, current_user.id)
    if success:
        return {"message": "Record deleted successfully"}
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete record"
        )

@router.get("/generate-ncr-number/{unit}/{date_entry}")
async def generate_ncr_number_endpoint(
    unit: int, 
    date_entry: str,
    current_user: User = Depends(get_current_user)
):
    """Generate NCR number for given unit and date"""
    if unit < 2 or unit > 7:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unit must be between 2 and 7"
        )
    
    try:
        ncr_number = generate_ncr_number(unit, date_entry)
        return {"ncr_number": ncr_number}
    except Exception as e:
        print(f"Error generating NCR number: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate NCR number"
        )