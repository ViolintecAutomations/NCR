import React, { useState, useEffect } from 'react';
import { NCRRecord, ValidationError, RowValidationErrors } from '../types';
import { validateNCRRecord } from '../utils/validation';
import { Plus, Trash2, CheckCircle, AlertTriangle, Loader, Save } from 'lucide-react';
import ApiService from '../services/api';

interface DataEntryTableProps {
  selectedUnit: number;
}

const DataEntryTable: React.FC<DataEntryTableProps> = ({ selectedUnit }) => {
  const [records, setRecords] = useState<NCRRecord[]>([createEmptyRecord()]);
  const [validationErrors, setValidationErrors] = useState<RowValidationErrors>({});
  const [isValidating, setIsValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  function createEmptyRecord(): NCRRecord {
    const today = new Date().toISOString().split('T')[0];
    return {
      id: Math.random().toString(36).substr(2, 9),
      ncrNumber: '',
      dateEntry: today,
      ncSource: 'In House',
      customerName: '',
      partNo: '',
      drawingNo: '',
      partName: '',
      violinPartNo: '',
      routeCardGrn: '',
      ncDescription: '',
      ncQty: 0,
      totalQty: 0,
      operationNo: 0,
      machineNo: '',
      operatorSupplier: '',
      inspector: '',
      shift: 'I',
      operatorName: '',
      rcaDate: '',
      disposition: '',
      actionPoints: '',
      responsibility: '',
      targetDate: '',
      remarks: ''
    };
  }

  useEffect(() => {
    // Generate NCR numbers when unit or date changes
    const updateNCRNumbers = async () => {
      const updatedRecords = await Promise.all(
        records.map(async (record) => {
          if (record.dateEntry) {
            const response = await ApiService.generateNCRNumber(selectedUnit, record.dateEntry);
            if (response.data) {
              return { ...record, ncrNumber: response.data.ncr_number };
            }
          }
          return record;
        })
      );
      setRecords(updatedRecords);
    };

    updateNCRNumbers();
  }, [selectedUnit]);

  const updateRecord = (index: number, field: keyof NCRRecord, value: any) => {
    setRecords(prev => {
      const newRecords = [...prev];
      newRecords[index] = { ...newRecords[index], [field]: value };
      
      // Auto-generate NCR number when date changes (async)
      if (field === 'dateEntry' && value) {
        ApiService.generateNCRNumber(selectedUnit, value).then(response => {
          if (response.data) {
            setRecords(current => {
              const updated = [...current];
              updated[index].ncrNumber = response.data!.ncr_number;
              return updated;
            });
          }
        });
      }
      
      return newRecords;
    });

    // Clear validation errors for this field
    setValidationErrors(prev => {
      const newErrors = { ...prev };
      if (newErrors[index]) {
        newErrors[index] = newErrors[index].filter(error => error.field !== field);
        if (newErrors[index].length === 0) {
          delete newErrors[index];
        }
      }
      return newErrors;
    });
  };

  const addRow = () => {
    setRecords(prev => [...prev, createEmptyRecord()]);
  };

  const deleteRow = (index: number) => {
    if (records.length > 1) {
      setRecords(prev => prev.filter((_, i) => i !== index));
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[index];
        // Reindex remaining errors
        const reindexedErrors: RowValidationErrors = {};
        Object.keys(newErrors).forEach(key => {
          const keyIndex = parseInt(key);
          if (keyIndex > index) {
            reindexedErrors[keyIndex - 1] = newErrors[keyIndex];
          } else if (keyIndex < index) {
            reindexedErrors[keyIndex] = newErrors[keyIndex];
          }
        });
        return reindexedErrors;
      });
    }
  };

  const submitData = async () => {
    setIsValidating(true);
    
    try {
      // Convert records to API format
      const apiRecords = records.map(record => ({
        unit_number: selectedUnit,
        date_entry: record.dateEntry,
        nc_source: record.ncSource,
        customer_name: record.customerName,
        part_no: record.partNo,
        drawing_no: record.drawingNo,
        part_name: record.partName,
        violin_part_no: record.violinPartNo,
        route_card_grn: record.routeCardGrn || null,
        nc_description: record.ncDescription,
        nc_qty: record.ncQty,
        total_qty: record.totalQty,
        operation_no: record.operationNo,
        machine_no: record.machineNo || null,
        operator_supplier: record.operatorSupplier || null,
        inspector: record.inspector || null,
        shift: record.shift || null,
        operator_name: record.operatorName || null,
        rca_date: record.rcaDate || null,
        disposition: record.disposition || null,
        action_points: record.actionPoints || null,
        responsibility: record.responsibility || null,
        target_date: record.targetDate || null,
        remarks: record.remarks || null
      }));

      // Submit to backend (includes validation)
      const response = await ApiService.submitNCRData(apiRecords);
      
      setIsValidating(false);
      
      if (response.error) {
        // Handle validation errors from backend
        if (response.error.includes('Validation failed')) {
          setNotification({ type: 'error', message: 'Please fix validation errors before submitting.' });
        } else {
          setNotification({ type: 'error', message: response.error });
        }
        setTimeout(() => setNotification(null), 5000);
        return;
      }

      if (response.data) {
        setNotification({ type: 'success', message: 'Data validated and submitted successfully!' });
        setRecords([createEmptyRecord()]);
        setValidationErrors({});
        setTimeout(() => setNotification(null), 3000);
      }
      
    } catch (error) {
      console.error('Submit error:', error);
      setNotification({ type: 'error', message: 'Failed to submit data. Please try again.' });
      setTimeout(() => setNotification(null), 5000);
    } finally {
      setIsValidating(false);
    }
  };

  const validateOnly = async () => {
    setIsValidating(true);
    const errors: RowValidationErrors = {};

    records.forEach((record, index) => {
      const recordErrors = validateNCRRecord(record, index);
      if (recordErrors.length > 0) {
        errors[index] = recordErrors;
      }
    });

    // Simulate server validation
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setValidationErrors(errors);
    setIsValidating(false);

    if (Object.keys(errors).length === 0) {
      setNotification({ type: 'success', message: 'All records validated successfully!' });
      setTimeout(() => setNotification(null), 3000);
    } else {
      setNotification({ type: 'error', message: 'Validation errors found. Please fix them.' });
      setTimeout(() => setNotification(null), 5000);
    }
  };

  const renderCell = (record: NCRRecord, field: keyof NCRRecord, index: number, type: string = 'text') => {
    const value = record[field];
    const hasError = validationErrors[index]?.some(error => error.field === field);

    const baseClasses = `px-2 py-1 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm ${
      hasError ? 'border-red-300 bg-red-50' : 'bg-white'
    }`;

    if (field === 'ncSource') {
      return (
        <select
          value={value as string}
          onChange={(e) => updateRecord(index, field, e.target.value)}
          className={baseClasses}
        >
          <option value="In House">In House</option>
          <option value="Supplier">Supplier</option>
          <option value="Customer">Customer</option>
        </select>
      );
    }

    if (field === 'shift') {
      return (
        <select
          value={value as string}
          onChange={(e) => updateRecord(index, field, e.target.value)}
          className={baseClasses}
        >
          <option value="I">I</option>
          <option value="II">II</option>
          <option value="III">III</option>
        </select>
      );
    }

    if (type === 'number') {
      return (
        <input
          type="number"
          value={value as number || ''}
          onChange={(e) => updateRecord(index, field, parseInt(e.target.value) || 0)}
          className={baseClasses}
          min="0"
        />
      );
    }

    if (type === 'date') {
      return (
        <input
          type="date"
          value={value as string}
          onChange={(e) => updateRecord(index, field, e.target.value)}
          className={baseClasses}
        />
      );
    }

    return (
      <input
        type="text"
        value={value as string}
        onChange={(e) => updateRecord(index, field, e.target.value)}
        className={baseClasses}
        readOnly={field === 'ncrNumber'}
      />
    );
  };

  const getFieldErrors = (index: number, field: string) => {
    return validationErrors[index]?.filter(error => error.field === field) || [];
  };

  return (
    <div className="space-y-4">
      {/* Action Buttons */}
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={addRow}
          className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <Plus className="h-4 w-4" />
          <span>Add Row</span>
        </button>

        <button
          onClick={validateOnly}
          disabled={isValidating}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isValidating ? (
            <Loader className="h-4 w-4 animate-spin" />
          ) : (
            <CheckCircle className="h-4 w-4" />
          )}
          <span>{isValidating ? 'Validating...' : 'Validate All'}</span>
        </button>

        <button
          onClick={submitData}
          disabled={isValidating}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isValidating ? (
            <Loader className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{isValidating ? 'Validating & Submitting...' : 'Validate & Submit'}</span>
        </button>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`flex items-center space-x-2 p-3 rounded-md ${
          notification.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {notification.type === 'success' ? (
            <CheckCircle className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Table Container */}
      <div className="overflow-x-auto border border-gray-300 rounded-lg">
        <table className="min-w-full bg-white">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Actions</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">NCR #</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Date Entry</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">NC Source</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Customer Name</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Part No</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Drawing No</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Part Name</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Violin Part #</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Route Card#/GRN #</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">NC Description</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">NC Qty</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Total Qty</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Operation No</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Machine No</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Operator/Supplier</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Inspector</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Shift</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Operator Name</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">RCA Date</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Disposition</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Action Points</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Responsibility</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-r border-gray-300">Target Date</th>
              <th className="px-2 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remarks</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {records.map((record, index) => (
              <React.Fragment key={record.id}>
                <tr className={validationErrors[index] ? 'bg-red-50' : 'hover:bg-gray-50'}>
                  <td className="px-2 py-2 border-r border-gray-300">
                    <button
                      onClick={() => deleteRow(index)}
                      disabled={records.length === 1}
                      className="text-red-600 hover:text-red-800 disabled:text-gray-400 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'ncrNumber', index)}
                    </div>
                    {getFieldErrors(index, 'ncrNumber').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'dateEntry', index, 'date')}
                    </div>
                    {getFieldErrors(index, 'dateEntry').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[100px]">
                    <div>
                      {renderCell(record, 'ncSource', index)}
                    </div>
                    {getFieldErrors(index, 'ncSource').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[150px]">
                    <div>
                      {renderCell(record, 'customerName', index)}
                    </div>
                    {getFieldErrors(index, 'customerName').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'partNo', index)}
                    </div>
                    {getFieldErrors(index, 'partNo').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'drawingNo', index)}
                    </div>
                    {getFieldErrors(index, 'drawingNo').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[150px]">
                    <div>
                      {renderCell(record, 'partName', index)}
                    </div>
                    {getFieldErrors(index, 'partName').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'violinPartNo', index)}
                    </div>
                    {getFieldErrors(index, 'violinPartNo').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'routeCardGrn', index)}
                    </div>
                    {getFieldErrors(index, 'routeCardGrn').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[200px]">
                    <div>
                      {renderCell(record, 'ncDescription', index)}
                    </div>
                    {getFieldErrors(index, 'ncDescription').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[80px]">
                    <div>
                      {renderCell(record, 'ncQty', index, 'number')}
                    </div>
                    {getFieldErrors(index, 'ncQty').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[80px]">
                    <div>
                      {renderCell(record, 'totalQty', index, 'number')}
                    </div>
                    {getFieldErrors(index, 'totalQty').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[100px]">
                    <div>
                      {renderCell(record, 'operationNo', index, 'number')}
                    </div>
                    {getFieldErrors(index, 'operationNo').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[100px]">
                    <div>
                      {renderCell(record, 'machineNo', index)}
                    </div>
                    {getFieldErrors(index, 'machineNo').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'operatorSupplier', index)}
                    </div>
                    {getFieldErrors(index, 'operatorSupplier').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[100px]">
                    <div>
                      {renderCell(record, 'inspector', index)}
                    </div>
                    {getFieldErrors(index, 'inspector').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[80px]">
                    <div>
                      {renderCell(record, 'shift', index)}
                    </div>
                    {getFieldErrors(index, 'shift').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'operatorName', index)}
                    </div>
                    {getFieldErrors(index, 'operatorName').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'rcaDate', index, 'date')}
                    </div>
                    {getFieldErrors(index, 'rcaDate').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[150px]">
                    <div>
                      {renderCell(record, 'disposition', index)}
                    </div>
                    {getFieldErrors(index, 'disposition').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[150px]">
                    <div>
                      {renderCell(record, 'actionPoints', index)}
                    </div>
                    {getFieldErrors(index, 'actionPoints').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'responsibility', index)}
                    </div>
                    {getFieldErrors(index, 'responsibility').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 border-r border-gray-300 min-w-[120px]">
                    <div>
                      {renderCell(record, 'targetDate', index, 'date')}
                    </div>
                    {getFieldErrors(index, 'targetDate').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                  <td className="px-2 py-2 min-w-[200px]">
                    <div>
                      {renderCell(record, 'remarks', index)}
                    </div>
                    {getFieldErrors(index, 'remarks').map((error, errorIndex) => (
                      <div key={errorIndex} className="text-red-500 text-xs mt-1">{error.message}</div>
                    ))}
                  </td>
                </tr>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataEntryTable;