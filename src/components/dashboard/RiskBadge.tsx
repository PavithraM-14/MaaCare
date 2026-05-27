/**
 * RiskBadge - Displays risk level with color coding
 */
import React from 'react';
import { AlertTriangle, Eye, CheckCircle, AlertOctagon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getRiskConfig } from '@/lib/riskUtils';
import type { RiskLevel } from '@/types/types';

interface RiskBadgeProps {
  level: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

const iconMap = {
  CRITICAL: <AlertOctagon size={12} />,
  HIGH: <AlertTriangle size={12} />,
  WATCH: <Eye size={12} />,
  LOW: <CheckCircle size={12} />,
};

export function RiskBadge({ level, size = 'md', showIcon = true, className }: RiskBadgeProps) {
  const config = getRiskConfig(level);

  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded font-semibold',
        config.badgeClass,
        sizeClasses[size],
        className
      )}
      aria-label={`Risk level: ${level}`}
    >
      {showIcon && iconMap[level]}
      {level}
    </span>
  );
}
