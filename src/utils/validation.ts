import { NCRRecord, ValidationError } from '../types';

export const validateNCRRecord = (record: NCRRecord, index: number): ValidationError[] => {
  const errors: ValidationError[] = [];

  // Date Entry validation - no future dates
  if (record.dateEntry) {
    const entryDate = new Date(record.dateEntry);
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    if (entryDate > today) {
      errors.push({ field: 'dateEntry', message: 'Date entry cannot be in the future' });
    }
  } else {
    errors.push({ field: 'dateEntry', message: 'Date entry is required' });
  }

  // NC Source validation
  if (!record.ncSource || !['In House', 'Supplier', 'Customer'].includes(record.ncSource)) {
    errors.push({ field: 'ncSource', message: 'NC Source must be In House, Supplier, or Customer' });
  }

  // Required field validations
  const requiredFields = [
    { field: 'customerName', message: 'Customer name is required' },
    { field: 'partNo', message: 'Part number is required' },
    { field: 'drawingNo', message: 'Drawing number is required' },
    { field: 'partName', message: 'Part name is required' },
    { field: 'violinPartNo', message: 'Violin part number is required' },
    { field: 'ncDescription', message: 'NC description is required' },
  ];

  requiredFields.forEach(({ field, message }) => {
    if (!record[field as keyof NCRRecord] || String(record[field as keyof NCRRecord]).trim() === '') {
      errors.push({ field, message });
    }
  });

  // Numeric validations
  if (record.ncQty <= 0) {
    errors.push({ field: 'ncQty', message: 'NC quantity must be greater than 0' });
  }

  if (record.totalQty <= 0) {
    errors.push({ field: 'totalQty', message: 'Total quantity must be greater than 0' });
  }

  if (record.ncQty > record.totalQty) {
    errors.push({ field: 'ncQty', message: 'NC quantity cannot exceed total quantity' });
  }

  if (record.operationNo <= 0) {
    errors.push({ field: 'operationNo', message: 'Operation number must be greater than 0' });
  }

  // Shift validation
  if (record.shift && !['I', 'II', 'III'].includes(record.shift)) {
    errors.push({ field: 'shift', message: 'Shift must be I, II, or III' });
  }

  // Target date validation - must be future from date entry
  if (record.targetDate && record.dateEntry) {
    const targetDate = new Date(record.targetDate);
    const entryDate = new Date(record.dateEntry);
    
    if (targetDate <= entryDate) {
      errors.push({ field: 'targetDate', message: 'Target date must be after date entry' });
    }
  }

  // RCA Date validation
  if (record.rcaDate && record.dateEntry) {
    const rcaDate = new Date(record.rcaDate);
    const entryDate = new Date(record.dateEntry);
    
    if (rcaDate < entryDate) {
      errors.push({ field: 'rcaDate', message: 'RCA date cannot be before date entry' });
    }
  }

  return errors;
};
