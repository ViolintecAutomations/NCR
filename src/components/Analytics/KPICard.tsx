import React from 'react';
import { KPIMetric } from '../../types';
import { 
  FileText, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Users, 
  Home,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';

interface KPICardProps {
  metric: KPIMetric;
}

const iconMap = {
  FileText,
  CheckCircle,
  AlertCircle,
  Clock,
  Users,
  Home
};

const colorMap = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  orange: 'bg-orange-500',
  purple: 'bg-purple-500',
  red: 'bg-red-500',
  indigo: 'bg-indigo-500'
};

const KPICard: React.FC<KPICardProps> = ({ metric }) => {
  const IconComponent = iconMap[metric.icon as keyof typeof iconMap];
  const bgColor = colorMap[metric.color as keyof typeof colorMap];
  
  const getTrendIcon = () => {
    switch (metric.trend) {
      case 'up': return <TrendingUp className="h-4 w-4" />;
      case 'down': return <TrendingDown className="h-4 w-4" />;
      default: return <Minus className="h-4 w-4" />;
    }
  };

  const getTrendColor = () => {
    switch (metric.trend) {
      case 'up': return 'text-red-600';
      case 'down': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-3 rounded-lg ${bgColor}`}>
            <IconComponent className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">{metric.title}</p>
            <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
          </div>
        </div>
        <div className={`flex items-center space-x-1 ${getTrendColor()}`}>
          {getTrendIcon()}
          <span className="text-sm font-medium">{Math.abs(metric.change)}%</span>
        </div>
      </div>
    </div>
  );
};

export default KPICard;