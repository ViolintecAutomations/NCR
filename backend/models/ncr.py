from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime, date
from enum import Enum

class NCSourceEnum(str, Enum):
    IN_HOUSE = "In House"
    SUPPLIER = "Supplier"
    CUSTOMER = "Customer"

class ShiftEnum(str, Enum):
    I = "I"
    II = "II"
    III = "III"

class NCRRecordBase(BaseModel):
    ncr_number: str
    unit_number: int
    date_entry: date
    nc_source: NCSourceEnum
    customer_name: str
    part_no: str
    drawing_no: str
    part_name: str
    violin_part_no: str
    route_card_grn: Optional[str] = None
    nc_description: str
    nc_qty: int
    total_qty: int
    operation_no: int
    machine_no: Optional[str] = None
    operator_supplier: Optional[str] = None
    inspector: Optional[str] = None
    shift: Optional[ShiftEnum] = None
    operator_name: Optional[str] = None
    rca_date: Optional[date] = None
    disposition: Optional[str] = None
    action_points: Optional[str] = None
    responsibility: Optional[str] = None
    target_date: Optional[date] = None
    remarks: Optional[str] = None

    @validator('date_entry')
    def validate_date_entry(cls, v):
        if v > date.today():
            raise ValueError('Date entry cannot be in the future')
        return v

    @validator('nc_qty')
    def validate_nc_qty(cls, v):
        if v <= 0:
            raise ValueError('NC quantity must be greater than 0')
        return v

    @validator('total_qty')
    def validate_total_qty(cls, v):
        if v <= 0:
            raise ValueError('Total quantity must be greater than 0')
        return v

    @validator('operation_no')
    def validate_operation_no(cls, v):
        if v <= 0:
            raise ValueError('Operation number must be greater than 0')
        return v

    @validator('target_date')
    def validate_target_date(cls, v, values):
        if v and 'date_entry' in values and v <= values['date_entry']:
            raise ValueError('Target date must be after date entry')
        return v

    @validator('rca_date')
    def validate_rca_date(cls, v, values):
        if v and 'date_entry' in values and v < values['date_entry']:
            raise ValueError('RCA date cannot be before date entry')
        return v

    @validator('nc_qty', always=True)
    def validate_nc_qty_vs_total(cls, v, values):
        if v and 'total_qty' in values and v > values['total_qty']:
            raise ValueError('NC quantity cannot exceed total quantity')
        return v

class NCRRecordCreate(NCRRecordBase):
    pass

class NCRRecord(NCRRecordBase):
    id: str
    created_by: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class NCRRecordUpdate(BaseModel):
    ncr_number: Optional[str] = None
    unit_number: Optional[int] = None
    date_entry: Optional[date] = None
    nc_source: Optional[NCSourceEnum] = None
    customer_name: Optional[str] = None
    part_no: Optional[str] = None
    drawing_no: Optional[str] = None
    part_name: Optional[str] = None
    violin_part_no: Optional[str] = None
    route_card_grn: Optional[str] = None
    nc_description: Optional[str] = None
    nc_qty: Optional[int] = None
    total_qty: Optional[int] = None
    operation_no: Optional[int] = None
    machine_no: Optional[str] = None
    operator_supplier: Optional[str] = None
    inspector: Optional[str] = None
    shift: Optional[ShiftEnum] = None
    operator_name: Optional[str] = None
    rca_date: Optional[date] = None
    disposition: Optional[str] = None
    action_points: Optional[str] = None
    responsibility: Optional[str] = None
    target_date: Optional[date] = None
    remarks: Optional[str] = None

class ValidationError(BaseModel):
    field: str
    message: str

class ValidationResponse(BaseModel):
    valid: bool
    errors: List[ValidationError]

class NCRSequence(BaseModel):
    unit_number: int
    year: int
    month: int
    last_sequence: int