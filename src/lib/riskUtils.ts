/**
 * Risk level utility functions for MaaCare
 */
import type { RiskLevel } from '@/types/types';

export function getRiskConfig(level: RiskLevel) {
  switch (level) {
    case 'CRITICAL':
      return {
        label: 'CRITICAL',
        barClass: 'risk-bar-high',
        badgeClass: 'risk-high',
        textColor: 'text-destructive',
        bgColor: 'bg-destructive/10',
        borderColor: 'border-destructive/30',
        dotClass: 'bg-destructive',
      };
    case 'HIGH':
      return {
        label: 'HIGH',
        barClass: 'risk-bar-high',
        badgeClass: 'risk-high',
        textColor: 'text-destructive',
        bgColor: 'bg-destructive/10',
        borderColor: 'border-destructive/30',
        dotClass: 'bg-destructive',
      };
    case 'WATCH':
      return {
        label: 'WATCH',
        barClass: 'risk-bar-watch',
        badgeClass: 'risk-watch',
        textColor: 'text-warning',
        bgColor: 'bg-warning/10',
        borderColor: 'border-warning/30',
        dotClass: 'bg-warning',
      };
    case 'LOW':
    default:
      return {
        label: 'LOW',
        barClass: 'risk-bar-low',
        badgeClass: 'risk-low',
        textColor: 'text-success',
        bgColor: 'bg-success/10',
        borderColor: 'border-success/30',
        dotClass: 'bg-success',
      };
  }
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = diffMs / (1000 * 60 * 60);
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  if (diffHours < 1) {
    const mins = Math.floor(diffMs / (1000 * 60));
    return `${mins} min ago`;
  } else if (diffDays < 1) {
    return `${Math.floor(diffHours)}h ago`;
  } else if (diffDays < 7) {
    return `${Math.floor(diffDays)}d ago`;
  }
  return formatDate(dateStr);
}

export function getPregnancyStatus(pregnancyWeek: number | null, dueDate: string | null): string {
  if (pregnancyWeek) {
    return `Week ${pregnancyWeek} of pregnancy`;
  }
  if (dueDate) {
    const due = new Date(dueDate);
    const now = new Date();
    if (due < now) {
      const daysPostpartum = Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
      return `Postpartum (${daysPostpartum}d)`;
    }
    return `Due ${formatDate(dueDate)}`;
  }
  return 'Postpartum';
}
