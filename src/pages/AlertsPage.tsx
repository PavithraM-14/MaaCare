/**
 * MaaCare Alerts Page
 * Lists all high-risk alerts with filtering, sorting, and mark-as-reviewed.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell, AlertTriangle, AlertOctagon, CheckCircle, Filter,
  ExternalLink, Eye,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RiskBadge } from '@/components/dashboard/RiskBadge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { formatDateTime } from '@/lib/riskUtils';
import type { Alert, RiskLevel } from '@/types/types';
import { toast } from 'sonner';

type AlertWithMother = Alert & { mothers: { name: string; phone: string } };

export default function AlertsPage() {
  const { worker } = useAuth();
  const navigate = useNavigate();

  const [alerts, setAlerts] = useState<AlertWithMother[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState('all');
  const [filterReviewed, setFilterReviewed] = useState('unreviewed');
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    if (!worker?.id) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('alerts')
        .select('*, mothers(name, phone)')
        .eq('asha_worker_id', worker.id)
        .order('created_at', { ascending: false })
        .limit(100);
      setAlerts(Array.isArray(data) ? (data as AlertWithMother[]) : []);
    } finally {
      setLoading(false);
    }
  }, [worker?.id]);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  // Real-time new alert subscription
  useEffect(() => {
    const channel = supabase
      .channel('alerts-page')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'alerts',
        filter: worker?.id ? `asha_worker_id=eq.${worker.id}` : undefined,
      }, () => {
        fetchAlerts();
        toast.error('🚨 New high-risk alert received!', { duration: 6000 });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [worker?.id, fetchAlerts]);

  const handleMarkReviewed = async (alertId: string) => {
    setReviewingId(alertId);
    try {
      await supabase.from('alerts').update({ is_reviewed: true }).eq('id', alertId);
      setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, is_reviewed: true } : a));
      toast.success('Alert marked as reviewed');
    } catch {
      toast.error('Failed to update alert');
    } finally {
      setReviewingId(null);
    }
  };

  const filtered = alerts.filter(a => {
    const riskMatch = filterRisk === 'all' || a.risk_level === filterRisk;
    const reviewedMatch =
      filterReviewed === 'all' ||
      (filterReviewed === 'unreviewed' && !a.is_reviewed) ||
      (filterReviewed === 'reviewed' && a.is_reviewed);
    return riskMatch && reviewedMatch;
  });

  const unreviewedCount = alerts.filter(a => !a.is_reviewed).length;
  const criticalCount = alerts.filter(a => a.risk_level === 'CRITICAL' && !a.is_reviewed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance flex items-center gap-2">
            <Bell size={22} className="text-primary" />
            Alerts
            {unreviewedCount > 0 && (
              <Badge className="bg-destructive text-destructive-foreground text-xs ml-1">
                {unreviewedCount} new
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            High-risk cases requiring immediate attention
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchAlerts} disabled={loading}>
          Refresh
        </Button>
      </div>

      {/* Critical banner */}
      {criticalCount > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30">
          <AlertOctagon size={20} className="text-destructive shrink-0" />
          <div>
            <p className="font-semibold text-destructive text-sm">
              {criticalCount} CRITICAL alert{criticalCount > 1 ? 's' : ''} require immediate action!
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Mothers showing possible self-harm indicators. Please contact them immediately.
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Filter size={14} />
          <span>Filter:</span>
        </div>
        <Select value={filterRisk} onValueChange={setFilterRisk}>
          <SelectTrigger className="w-full md:w-40">
            <SelectValue placeholder="Risk level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Risks</SelectItem>
            <SelectItem value="CRITICAL">CRITICAL</SelectItem>
            <SelectItem value="HIGH">HIGH</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterReviewed} onValueChange={setFilterReviewed}>
          <SelectTrigger className="w-full md:w-44">
            <SelectValue placeholder="Review status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="unreviewed">Unreviewed</SelectItem>
            <SelectItem value="reviewed">Reviewed</SelectItem>
            <SelectItem value="all">All Alerts</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex-1" />
        <span className="text-sm text-muted-foreground self-center">
          {filtered.length} alerts
        </span>
      </div>

      {/* Alerts list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <CheckCircle size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">
            {filterReviewed === 'unreviewed' ? 'All alerts reviewed!' : 'No alerts found'}
          </p>
          <p className="text-sm mt-1">
            {filterReviewed === 'unreviewed'
              ? 'Great work keeping up with your patients.'
              : 'Try adjusting your filters.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(alert => (
            <AlertRow
              key={alert.id}
              alert={alert}
              onMarkReviewed={handleMarkReviewed}
              onViewMother={() => navigate(`/mothers/${alert.mother_id}`)}
              isReviewing={reviewingId === alert.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// Alert row component
function AlertRow({
  alert,
  onMarkReviewed,
  onViewMother,
  isReviewing,
}: {
  alert: AlertWithMother;
  onMarkReviewed: (id: string) => void;
  onViewMother: () => void;
  isReviewing: boolean;
}) {
  const isCritical = alert.risk_level === 'CRITICAL';

  return (
    <Card
      className={`border transition-all ${
        alert.is_reviewed
          ? 'border-border opacity-70'
          : isCritical
          ? 'border-destructive/40 bg-destructive/5'
          : 'border-warning/40 bg-warning/5'
      }`}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
            isCritical ? 'bg-destructive' : 'bg-warning'
          } ${!alert.is_reviewed && isCritical ? 'pulse-alert' : ''}`}>
            {isCritical
              ? <AlertOctagon size={16} className="text-white" />
              : <AlertTriangle size={16} className="text-white" />
            }
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-semibold text-foreground text-sm">
                {alert.mothers?.name || 'Unknown'}
              </span>
              <RiskBadge level={alert.risk_level as RiskLevel} size="sm" />
              {alert.is_reviewed && (
                <Badge variant="secondary" className="text-xs gap-1">
                  <CheckCircle size={10} /> Reviewed
                </Badge>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                {formatDateTime(alert.created_at)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-1">
              📞 {alert.mothers?.phone || '—'}
            </p>
            <p className="text-sm text-foreground text-pretty leading-relaxed">{alert.summary}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={onViewMother}
          >
            <ExternalLink size={12} className="mr-1" />
            View Patient
          </Button>
          {!alert.is_reviewed && (
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={() => onMarkReviewed(alert.id)}
              disabled={isReviewing}
            >
              <Eye size={12} className="mr-1" />
              {isReviewing ? 'Marking…' : 'Mark Reviewed'}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
