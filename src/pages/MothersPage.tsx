/**
 * MaaCare Mothers List Page
 * Shows all assigned mothers with search and filter capabilities.
 */
import React, { useEffect, useState, useCallback } from 'react';
import { Users, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { MotherCard } from '@/components/dashboard/MotherCard';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import type { Mother } from '@/types/types';

export default function MothersPage() {
  const { worker } = useAuth();
  const [mothers, setMothers] = useState<Mother[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRisk, setFilterRisk] = useState('all');
  const [sortBy, setSortBy] = useState('risk');

  const fetchMothers = useCallback(async () => {
    if (!worker?.id) return;
    setLoading(true);
    try {
      const { data } = await supabase
        .from('mothers')
        .select('*')
        .eq('asha_worker_id', worker.id)
        .order('updated_at', { ascending: false });
      setMothers(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [worker?.id]);

  useEffect(() => { fetchMothers(); }, [fetchMothers]);

  const RISK_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, WATCH: 2, LOW: 3 };

  const filtered = mothers
    .filter(m => {
      const riskMatch = filterRisk === 'all' || m.risk_level === filterRisk;
      const searchMatch = !searchQuery ||
        m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.phone.includes(searchQuery);
      return riskMatch && searchMatch;
    })
    .sort((a, b) => {
      if (sortBy === 'risk') return (RISK_ORDER[a.risk_level] ?? 4) - (RISK_ORDER[b.risk_level] ?? 4);
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'score') return b.latest_ppd_score - a.latest_ppd_score;
      return 0;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground text-balance">Assigned Patients</h1>
        <p className="text-muted-foreground text-sm mt-0.5">
          Manage and monitor all mothers under your care
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name or phone number…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterRisk} onValueChange={setFilterRisk}>
          <SelectTrigger className="w-full md:w-40">
            <SelectValue placeholder="Risk level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Risks</SelectItem>
            <SelectItem value="CRITICAL">CRITICAL</SelectItem>
            <SelectItem value="HIGH">HIGH</SelectItem>
            <SelectItem value="WATCH">WATCH</SelectItem>
            <SelectItem value="LOW">LOW</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-full md:w-40">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="risk">Sort by Risk</SelectItem>
            <SelectItem value="score">Sort by PPD Score</SelectItem>
            <SelectItem value="name">Sort by Name</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      {!loading && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Showing</span>
          <Badge variant="secondary">{filtered.length}</Badge>
          <span className="text-sm text-muted-foreground">of {mothers.length} patients</span>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No patients found</p>
          <p className="text-sm mt-1">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(mother => (
            <MotherCard key={mother.id} mother={mother} />
          ))}
        </div>
      )}
    </div>
  );
}
