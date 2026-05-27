/**
 * MaaCare Mother Details Page
 * Complete profile, PPD score trend, and conversation history for one mother.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Phone, Globe, Calendar, Activity, MessageSquare, FileText,
  AlertTriangle, Loader2,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { RiskBadge } from '@/components/dashboard/RiskBadge';
import { supabase } from '@/db/supabase';
import { getRiskConfig, getPregnancyStatus, formatDateTime, formatDate } from '@/lib/riskUtils';
import type { Mother, PPDScore, Conversation, Alert, RiskLevel } from '@/types/types';

const LANGUAGES: Record<string, string> = {
  hi: 'Hindi',
  en: 'English',
  te: 'Telugu',
  ta: 'Tamil',
  bn: 'Bengali',
  mr: 'Marathi',
  gu: 'Gujarati',
  kn: 'Kannada',
  pa: 'Punjabi',
};

export default function MotherDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [mother, setMother] = useState<Mother | null>(null);
  const [ppdScores, setPpdScores] = useState<PPDScore[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [{ data: m }, { data: s }, { data: c }, { data: a }] = await Promise.all([
        supabase.from('mothers').select('*').eq('id', id).maybeSingle(),
        supabase.from('ppd_scores').select('*').eq('mother_id', id).order('created_at', { ascending: true }).limit(20),
        supabase.from('conversations').select('*').eq('mother_id', id).order('created_at', { ascending: true }).limit(50),
        supabase.from('alerts').select('*').eq('mother_id', id).order('created_at', { ascending: false }).limit(10),
      ]);
      setMother(m);
      setPpdScores(Array.isArray(s) ? s : []);
      setConversations(Array.isArray(c) ? c : []);
      setAlerts(Array.isArray(a) ? a : []);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchDetails(); }, [fetchDetails]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 bg-muted" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 bg-muted rounded-xl" />
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 bg-muted rounded-xl" />
            <Skeleton className="h-64 bg-muted rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!mother) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-muted-foreground">Mother not found.</p>
        <Button variant="outline" onClick={() => navigate('/mothers')}>
          <ArrowLeft size={14} className="mr-2" /> Back to Patients
        </Button>
      </div>
    );
  }

  const config = getRiskConfig(mother.risk_level);
  const chartData = ppdScores.map((s, i) => ({
    label: `#${i + 1}`,
    score: s.score,
    date: formatDate(s.created_at),
    level: s.risk_level,
  }));

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="h-8 px-2">
          <ArrowLeft size={15} className="mr-1" /> Dashboard
        </Button>
        <span className="text-muted-foreground text-sm">/</span>
        <Button variant="ghost" size="sm" onClick={() => navigate('/mothers')} className="h-8 px-2">
          Patients
        </Button>
        <span className="text-muted-foreground text-sm">/</span>
        <span className="text-sm font-medium text-foreground truncate">{mother.name}</span>
      </div>

      {/* Main layout: profile left + details right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Profile Card */}
        <div className="space-y-4">
          <Card className="border border-border shadow-card overflow-hidden">
            {/* Risk color bar */}
            <div className={`h-2 w-full ${config.barClass}`} />
            <CardContent className="p-5">
              {/* Avatar + name */}
              <div className="flex items-center gap-4 mb-5">
                <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold shrink-0 ${config.bgColor} ${config.textColor}`}>
                  {mother.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-foreground text-balance">{mother.name}</h2>
                  <RiskBadge level={mother.risk_level} size="md" className="mt-1" />
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3">
                <InfoRow icon={<Phone size={14} />} label="Phone" value={mother.phone} />
                <InfoRow
                  icon={<Globe size={14} />}
                  label="Language"
                  value={LANGUAGES[mother.language] || mother.language}
                />
                <InfoRow
                  icon={<Calendar size={14} />}
                  label="Status"
                  value={getPregnancyStatus(mother.pregnancy_week, mother.due_date)}
                />
                {mother.due_date && (
                  <InfoRow icon={<Calendar size={14} />} label="Due Date" value={formatDate(mother.due_date)} />
                )}
              </div>

              {/* PPD Score highlight */}
              <div className={`mt-5 rounded-lg p-4 ${config.bgColor} border ${config.borderColor}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <Activity size={14} className={config.textColor} />
                    <span className="text-xs font-semibold text-muted-foreground">Latest PPD Score</span>
                  </div>
                  <span className={`text-3xl font-bold ${config.textColor}`}>
                    {mother.latest_ppd_score}
                    <span className="text-sm font-normal text-muted-foreground">/10</span>
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${config.barClass}`}
                    style={{ width: `${(mother.latest_ppd_score / 10) * 100}%` }}
                  />
                </div>
              </div>

              {/* Summary */}
              {mother.latest_summary && (
                <div className="mt-4 p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-1.5 mb-1">
                    <FileText size={12} className="text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">AI Summary</span>
                  </div>
                  <p className="text-sm text-foreground text-pretty leading-relaxed">{mother.latest_summary}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Alerts for this mother */}
          {alerts.length > 0 && (
            <Card className="border border-destructive/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-destructive flex items-center gap-2">
                  <AlertTriangle size={14} />
                  Alerts ({alerts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {alerts.slice(0, 3).map(alert => (
                  <div
                    key={alert.id}
                    className="p-2.5 rounded-lg bg-destructive/5 border border-destructive/10"
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <RiskBadge level={alert.risk_level as RiskLevel} size="sm" />
                      <span className="text-xs text-muted-foreground">{formatDateTime(alert.created_at)}</span>
                    </div>
                    <p className="text-xs text-foreground line-clamp-2 text-pretty">{alert.summary}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: PPD Trend + Conversations */}
        <div className="lg:col-span-2 space-y-4">
          {/* PPD Score trend chart */}
          {chartData.length > 1 && (
            <Card className="border border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity size={16} className="text-primary" />
                  PPD Score Trend ({chartData.length} assessments)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-52 w-full min-w-0 overflow-hidden">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 16, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 10]}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{ fontSize: '12px', borderRadius: '8px' }}
                        formatter={(value: number) => [value, 'PPD Score']}
                        labelFormatter={(label: string) => {
                          const item = chartData.find(d => d.label === label);
                          return item?.date || label;
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke={
                          mother.risk_level === 'HIGH' || mother.risk_level === 'CRITICAL'
                            ? 'hsl(var(--destructive))'
                            : mother.risk_level === 'WATCH'
                            ? 'hsl(var(--warning))'
                            : 'hsl(var(--primary))'
                        }
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: 'hsl(var(--card))' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Conversation history */}
          <Card className="border border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare size={16} className="text-primary" />
                Conversation History ({conversations.length} messages)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {conversations.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <MessageSquare size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No conversation history yet</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  {conversations.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'assistant' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg px-3 py-2 ${
                          msg.role === 'assistant'
                            ? 'bg-primary/10 text-foreground rounded-tr-sm'
                            : 'bg-muted text-foreground rounded-tl-sm'
                        }`}
                      >
                        <p className="text-sm leading-relaxed text-pretty">{msg.content}</p>
                        <p className="text-xs text-muted-foreground mt-1 text-right">
                          {msg.role === 'assistant' ? '🤖 MaaCare AI' : '👩 Mother'} · {formatDateTime(msg.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Small info row component
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-foreground truncate">{value}</p>
      </div>
    </div>
  );
}
