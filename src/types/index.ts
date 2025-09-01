export interface User {
  id: string;
  email: string;
  name: string;
}

export interface NCRRecord {
  id: string;
  ncrNumber: string;
  dateEntry: string;
  ncSource: 'In House' | 'Supplier' | 'Customer';
  customerName: string;
  partNo: string;
  drawingNo: string;
  partName: string;
  violinPartNo: string;
  routeCardGrn: string;
  ncDescription: string;
  ncQty: number;
  totalQty: number;
  operationNo: number;
  machineNo: string;
  operatorSupplier: string;
  inspector: string;
  shift: 'I' | 'II' | 'III';
  operatorName: string;
  rcaDate: string;
  disposition: string;
  actionPoints: string;
  responsibility: string;
  targetDate: string;
  remarks: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface RowValidationErrors {
  [rowIndex: number]: ValidationError[];
}

export interface AnalyticsData {
  totalNCRs: number;
  openNCRs: number;
  closedNCRs: number;
  avgResolutionTime: number;
  topDefectTypes: { name: string; count: number; percentage: number }[];
  unitPerformance: { unit: number; ncrCount: number; percentage: number }[];
  monthlyTrends: { month: string; ncrs: number; resolved: number }[];
  sourceDistribution: { source: string; count: number; percentage: number }[];
  operationAnalysis: { operation: number; count: number; avgQty: number }[];
  customerImpact: { customer: string; ncrCount: number; totalQty: number }[];
}

export interface KPIMetric {
  title: string;
  value: string | number;
  change: number;
  trend: 'up' | 'down' | 'stable';
  icon: string;
  color: string;
}