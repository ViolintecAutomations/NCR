import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { AnalyticsData, KPIMetric } from '../../types';
import { generateMockAnalyticsData, generateKPIMetrics } from '../../utils/analytics';
import KPICard from './KPICard';
import ChartCard from './ChartCard';
import { Download, Filter, Calendar, RefreshCw } from 'lucide-react';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

const AnalyticsReports: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [kpiMetrics, setKpiMetrics] = useState<KPIMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState('12months');

  useEffect(() => {
    const loadAnalyticsData = async () => {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const data = generateMockAnalyticsData();
      const metrics = generateKPIMetrics(data);
      
      setAnalyticsData(data);
      setKpiMetrics(metrics);
      setLoading(false);
    };

    loadAnalyticsData();
  }, [selectedTimeRange]);

  const refreshData = () => {
    const data = generateMockAnalyticsData();
    const metrics = generateKPIMetrics(data);
    setAnalyticsData(data);
    setKpiMetrics(metrics);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex items-center space-x-3">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
          <span className="text-lg text-gray-600">Loading analytics data...</span>
        </div>
      </div>
    );
  }

  if (!analyticsData) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics & Reports</h2>
          <p className="text-gray-600 mt-1">Comprehensive insights into NCR data and trends</p>
        </div>
        <div className="flex items-center space-x-3 mt-4 sm:mt-0">
          <select
            value={selectedTimeRange}
            onChange={(e) => setSelectedTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="3months">Last 3 Months</option>
            <option value="6months">Last 6 Months</option>
            <option value="12months">Last 12 Months</option>
            <option value="24months">Last 24 Months</option>
          </select>
          <button
            onClick={refreshData}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
          <button className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500">
            <Download className="h-4 w-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {kpiMetrics.map((metric, index) => (
          <KPICard key={index} metric={metric} />
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trends */}
        <ChartCard 
          title="Monthly NCR Trends" 
          subtitle="NCRs created vs resolved over time"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analyticsData.monthlyTrends}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="ncrs" 
                stackId="1" 
                stroke="#3B82F6" 
                fill="#3B82F6" 
                fillOpacity={0.6}
                name="NCRs Created"
              />
              <Area 
                type="monotone" 
                dataKey="resolved" 
                stackId="2" 
                stroke="#10B981" 
                fill="#10B981" 
                fillOpacity={0.6}
                name="NCRs Resolved"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Unit Performance */}
        <ChartCard 
          title="Unit Performance Analysis" 
          subtitle="NCR distribution across manufacturing units"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analyticsData.unitPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="unit" tickFormatter={(value) => `Unit ${value}`} />
              <YAxis />
              <Tooltip formatter={(value, name) => [value, 'NCR Count']} />
              <Bar dataKey="ncrCount" fill="#3B82F6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Source Distribution */}
        <ChartCard 
          title="NCR Source Distribution" 
          subtitle="Breakdown by source type"
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={analyticsData.sourceDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percentage }) => `${name}: ${percentage}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
              >
                {analyticsData.sourceDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Top Defect Types */}
        <ChartCard 
          title="Top Defect Types" 
          subtitle="Most common non-conformance categories"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analyticsData.topDefectTypes} layout="horizontal">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={120} />
              <Tooltip />
              <Bar dataKey="count" fill="#EF4444" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Charts Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Operation Analysis */}
        <ChartCard 
          title="Operation Analysis" 
          subtitle="NCR count by operation number"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analyticsData.operationAnalysis}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="operation" tickFormatter={(value) => `Op ${value}`} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="count" 
                stroke="#8B5CF6" 
                strokeWidth={3}
                dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 6 }}
                name="NCR Count"
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Customer Impact */}
        <ChartCard 
          title="Customer Impact Analysis" 
          subtitle="NCR count and quantity by customer"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analyticsData.customerImpact}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="customer" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="ncrCount" fill="#F59E0B" name="NCR Count" />
              <Bar yAxisId="right" dataKey="totalQty" fill="#06B6D4" name="Total Quantity" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Summary Statistics */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Key Insights & Recommendations</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Quality Performance</h4>
            <p className="text-sm text-gray-600">
              Resolution rate of {((analyticsData.closedNCRs / analyticsData.totalNCRs) * 100).toFixed(1)}% 
              indicates strong quality management processes.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Unit Efficiency</h4>
            <p className="text-sm text-gray-600">
              Unit {analyticsData.unitPerformance.reduce((min, unit) => 
                unit.ncrCount < min.ncrCount ? unit : min
              ).unit} shows best performance with lowest NCR count.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="font-medium text-gray-900">Focus Areas</h4>
            <p className="text-sm text-gray-600">
              {analyticsData.topDefectTypes[0].name} accounts for {analyticsData.topDefectTypes[0].percentage}% 
              of issues - priority improvement area.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsReports;