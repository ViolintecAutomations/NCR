import { NCRRecord, AnalyticsData, KPIMetric } from '../types';
import { format, subMonths, startOfMonth, endOfMonth, differenceInDays } from 'date-fns';

export const generateMockAnalyticsData = (): AnalyticsData => {
  // Generate mock data for demonstration
  const currentDate = new Date();
  const monthlyTrends = [];
  
  for (let i = 11; i >= 0; i--) {
    const month = subMonths(currentDate, i);
    monthlyTrends.push({
      month: format(month, 'MMM yyyy'),
      ncrs: Math.floor(Math.random() * 50) + 20,
      resolved: Math.floor(Math.random() * 40) + 15
    });
  }

  return {
    totalNCRs: 1247,
    openNCRs: 89,
    closedNCRs: 1158,
    avgResolutionTime: 12.5,
    topDefectTypes: [
      { name: 'Dimensional Deviation', count: 234, percentage: 18.8 },
      { name: 'Surface Defect', count: 187, percentage: 15.0 },
      { name: 'Material Issue', count: 156, percentage: 12.5 },
      { name: 'Assembly Error', count: 143, percentage: 11.5 },
      { name: 'Coating Problem', count: 98, percentage: 7.9 },
      { name: 'Others', count: 429, percentage: 34.3 }
    ],
    unitPerformance: [
      { unit: 2, ncrCount: 178, percentage: 14.3 },
      { unit: 3, ncrCount: 203, percentage: 16.3 },
      { unit: 4, ncrCount: 234, percentage: 18.8 },
      { unit: 5, ncrCount: 189, percentage: 15.2 },
      { unit: 6, ncrCount: 221, percentage: 17.7 },
      { unit: 7, ncrCount: 222, percentage: 17.8 }
    ],
    monthlyTrends,
    sourceDistribution: [
      { source: 'In House', count: 687, percentage: 55.1 },
      { source: 'Supplier', count: 398, percentage: 31.9 },
      { source: 'Customer', count: 162, percentage: 13.0 }
    ],
    operationAnalysis: [
      { operation: 10, count: 89, avgQty: 125 },
      { operation: 20, count: 76, avgQty: 98 },
      { operation: 30, count: 134, avgQty: 156 },
      { operation: 40, count: 67, avgQty: 87 },
      { operation: 50, count: 98, avgQty: 234 }
    ],
    customerImpact: [
      { customer: 'Customer A', ncrCount: 45, totalQty: 12500 },
      { customer: 'Customer B', ncrCount: 32, totalQty: 8900 },
      { customer: 'Customer C', ncrCount: 28, totalQty: 7600 },
      { customer: 'Customer D', ncrCount: 23, totalQty: 5400 },
      { customer: 'Customer E', ncrCount: 19, totalQty: 4200 }
    ]
  };
};

export const generateKPIMetrics = (data: AnalyticsData): KPIMetric[] => {
  const resolutionRate = ((data.closedNCRs / data.totalNCRs) * 100);
  const openRate = ((data.openNCRs / data.totalNCRs) * 100);
  
  return [
    {
      title: 'Total NCRs',
      value: data.totalNCRs.toLocaleString(),
      change: 8.2,
      trend: 'up',
      icon: 'FileText',
      color: 'blue'
    },
    {
      title: 'Resolution Rate',
      value: `${resolutionRate.toFixed(1)}%`,
      change: 5.4,
      trend: 'up',
      icon: 'CheckCircle',
      color: 'green'
    },
    {
      title: 'Open NCRs',
      value: data.openNCRs,
      change: -12.3,
      trend: 'down',
      icon: 'AlertCircle',
      color: 'orange'
    },
    {
      title: 'Avg Resolution Time',
      value: `${data.avgResolutionTime} days`,
      change: -8.7,
      trend: 'down',
      icon: 'Clock',
      color: 'purple'
    },
    {
      title: 'Customer Impact',
      value: data.customerImpact.length,
      change: 2.1,
      trend: 'up',
      icon: 'Users',
      color: 'red'
    },
    {
      title: 'In-House Issues',
      value: `${((data.sourceDistribution[0].count / data.totalNCRs) * 100).toFixed(1)}%`,
      change: -3.2,
      trend: 'down',
      icon: 'Home',
      color: 'indigo'
    }
  ];
};

export const calculateTrendAnalysis = (monthlyData: any[]) => {
  if (monthlyData.length < 2) return { trend: 'stable', percentage: 0 };
  
  const current = monthlyData[monthlyData.length - 1].ncrs;
  const previous = monthlyData[monthlyData.length - 2].ncrs;
  const percentage = ((current - previous) / previous) * 100;
  
  return {
    trend: percentage > 5 ? 'up' : percentage < -5 ? 'down' : 'stable',
    percentage: Math.abs(percentage)
  };
};

export const getColorByTrend = (trend: 'up' | 'down' | 'stable') => {
  switch (trend) {
    case 'up': return 'text-red-600';
    case 'down': return 'text-green-600';
    default: return 'text-gray-600';
  }
};