/**
 * MaaCare Dashboard Home Page
 * Overview of all assigned mothers with risk status, alerts, and trends.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, AlertTriangle, Activity, Bell, RefreshCw, TrendingUp,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { MotherCard } from '@/components/dashboard/MotherCard';
import { RiskBadge } from '@/components/dashboard/RiskBadge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { formatDateTime } from '@/lib/riskUtils';
import type { Mother, Alert, RiskLevel } from '@/types/types';

const RISK_COLORS: Record<string, string> = {
  LOW: 'hsl(142, 47%, 42%)',
  WATCH: 'hsl(38, 92%, 51%)',
  HIGH: 'hsl(2, 66%, 57%)',
  CRITICAL: 'hsl(2, 66%, 40%)',
};

export default function DashboardPage() {
  const { worker } = useAuth();
  const navigate = useNavigate();

  const [mothers, setMothers] = useState<Mother[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch mothers for this ASHA worker
      const { data: mothersData } = await supabase
        .from('mothers')
        .select('*')
        .eq('asha_worker_id', worker?.id)
        .order('updated_at', { ascending: false });

      // Fetch recent unreviewed alerts
      const { data: alertsData } = await supabase
        .from('alerts')
        .select('*, mothers(name, phone)')
        .eq('asha_worker_id', worker?.id)
        .eq('is_reviewed', false)
        .order('created_at', { ascending: false })
        .limit(5);

      setMothers(Array.isArray(mothersData) ? mothersData : []);
      setAlerts(Array.isArray(alertsData) ? alertsData : []);
    } finally {
      setLoading(false);
    }
  }, [worker?.id]);

  useEffect(() => {
    if (worker?.id) fetchData();
  }, [worker?.id, fetchData]);

  // Real-time alerts subscription
  useEffect(() => {
    const channel = supabase
      .channel('dashboard-alerts')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'alerts',
        filter: worker?.id ? `asha_worker_id=eq.${worker.id}` : undefined,
      }, () => { fetchData(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [worker?.id, fetchData]);

  // Computed stats
  const stats = {
    total: mothers.length,
    high: mothers.filter(m => m.risk_level === 'HIGH' || m.risk_level === 'CRITICAL').length,
    watch: mothers.filter(m => m.risk_level === 'WATCH').length,
    low: mothers.filter(m => m.risk_level === 'LOW').length,
  };

  // Pie chart data
  const pieData = [
    { name: 'LOW', value: stats.low },
    { name: 'WATCH', value: stats.watch },
    { name: 'HIGH/CRITICAL', value: stats.high },
  ].filter(d => d.value > 0);

  // Bar chart data: PPD score distribution
  const barData = [
    { range: '0-2', count: mothers.filter(m => m.latest_ppd_score <= 2).length },
    { range: '3-4', count: mothers.filter(m => m.latest_ppd_score >= 3 && m.latest_ppd_score <= 4).length },
    { range: '5-6', count: mothers.filter(m => m.latest_ppd_score >= 5 && m.latest_ppd_score <= 6).length },
    { range: '7-8', count: mothers.filter(m => m.latest_ppd_score >= 7 && m.latest_ppd_score <= 8).length },
    { range: '9-10', count: mothers.filter(m => m.latest_ppd_score >= 9).length },
  ];

  // Filtered mothers
  const filteredMothers = mothers.filter(m => {
    const riskMatch = filterRisk === 'all' || m.risk_level === filterRisk;
    const searchMatch = !searchQuery ||
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.phone.includes(searchQuery);
    return riskMatch && searchMatch;
  });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground text-balance">
            Welcome, {worker?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {worker?.village}, {worker?.district} · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          <RefreshCw size={14} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Patients"
          value={stats.total}
          icon={<Users size={18} />}
          colorClass="text-primary"
          bgClass="bg-primary/10"
          loading={loading}
        />
        <StatCard
          label="High Risk"
          value={stats.high}
          icon={<AlertTriangle size={18} />}
          colorClass="text-destructive"
          bgClass="bg-destructive/10"
          loading={loading}
          pulse={stats.high > 0}
        />
        <StatCard
          label="Monitoring"
          value={stats.watch}
          icon={<Activity size={18} />}
          colorClass="text-warning"
          bgClass="bg-warning/10"
          loading={loading}
        />
        <StatCard
          label="New Alerts"
          value={alerts.length}
          icon={<Bell size={18} />}
          colorClass="text-info"
          bgClass="bg-info/10"
          loading={loading}
        />
      </div>

      {/* Charts row */}
      {!loading && mothers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Risk distribution pie */}
          <Card className="border border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} className="text-primary" />
                Risk Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.name === 'HIGH/CRITICAL' ? RISK_COLORS.HIGH : RISK_COLORS[entry.name]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                      formatter={(value: number, name: string) => [value, name]}
                    />
                    <Legend
                      layout="horizontal"
                      iconType="circle"
                      iconSize={8}
                      wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* PPD score distribution bar */}
          <Card className="border border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity size={16} className="text-primary" />
                PPD Score Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis
                      dataKey="range"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                      formatter={(value: number) => [value, 'Patients']}
                    />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Active alerts */}
      {alerts.length > 0 && (
        <Card className="border border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base text-destructive flex items-center gap-2">
                <Bell size={16} />
                Active Alerts ({alerts.length})
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => navigate('/alerts')}
              >
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {alerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="flex items-start gap-3 p-3 rounded-lg bg-card border border-border cursor-pointer hover:shadow-sm transition-shadow"
                onClick={() => navigate(`/mothers/${alert.mother_id}`)}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  alert.risk_level === 'CRITICAL' ? 'bg-destructive' : 'bg-warning'
                }`}>
                  <AlertTriangle size={14} className="text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="font-semibold text-sm text-foreground">
                      {(alert as any).mothers?.name || 'Unknown'}
                    </span>
                    <RiskBadge level={alert.risk_level as RiskLevel} size="sm" />
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 text-pretty">{alert.summary}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatDateTime(alert.created_at)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Patient cards section */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-foreground">
            Assigned Patients
            {!loading && (
              <Badge variant="secondary" className="ml-2 text-xs">
                {filteredMothers.length} / {mothers.length}
              </Badge>
            )}
          </h2>
          {/* Filters */}
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search by name or phone…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 w-48 text-sm"
            />
            <Select value={filterRisk} onValueChange={setFilterRisk}>
              <SelectTrigger className="h-8 w-32 text-sm">
                <SelectValue placeholder="Risk level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risks</SelectItem>
                <SelectItem value="HIGH">HIGH</SelectItem>
                <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                <SelectItem value="WATCH">WATCH</SelectItem>
                <SelectItem value="LOW">LOW</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-52 rounded-xl bg-muted" />
            ))}
          </div>
        ) : filteredMothers.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Users size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No patients found</p>
            <p className="text-sm mt-1">
              {searchQuery || filterRisk !== 'all'
                ? 'Try adjusting your filters'
                : 'No mothers are assigned to you yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredMothers.map(mother => (
              <MotherCard key={mother.id} mother={mother} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Stat card sub-component
function StatCard({
  label, value, icon, colorClass, bgClass, loading, pulse,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
  bgClass: string;
  loading: boolean;
  pulse?: boolean;
}) {
  return (
    <Card className="border border-border shadow-card h-full">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium">{label}</p>
            {loading ? (
              <Skeleton className="h-8 w-12 mt-1 bg-muted" />
            ) : (
              <p className={`text-3xl font-bold mt-1 ${colorClass} ${pulse ? 'pulse-alert' : ''}`}>
                {value}
              </p>
            )}
          </div>
          <div className={`p-2 rounded-lg ${bgClass}`}>
            <span className={colorClass}>{icon}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
