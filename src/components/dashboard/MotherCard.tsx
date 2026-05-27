/**
 * MotherCard - Patient card for the ASHA dashboard
 * Shows mother's name, risk level, PPD score, and pregnancy status.
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Calendar, Activity, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RiskBadge } from './RiskBadge';
import { getRiskConfig, getPregnancyStatus, formatDateTime } from '@/lib/riskUtils';
import type { Mother } from '@/types/types';

interface MotherCardProps {
  mother: Mother;
}

export function MotherCard({ mother }: MotherCardProps) {
  const navigate = useNavigate();
  const config = getRiskConfig(mother.risk_level);
  const status = getPregnancyStatus(mother.pregnancy_week, mother.due_date);

  return (
    <Card
      className="h-full flex flex-col card-hover cursor-pointer overflow-hidden border border-border"
      onClick={() => navigate(`/mothers/${mother.id}`)}
    >
      {/* Risk color bar at top */}
      <div className={`h-2 w-full ${config.barClass} shrink-0`} />

      <CardContent className="flex-1 flex flex-col p-4">
        {/* Header: name + risk badge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground text-base truncate text-balance">{mother.name}</h3>
            <p className="text-muted-foreground text-xs mt-0.5 flex items-center gap-1">
              <Phone size={10} className="shrink-0" />
              <span className="truncate">{mother.phone}</span>
            </p>
          </div>
          <RiskBadge level={mother.risk_level} size="sm" />
        </div>

        {/* Pregnancy status */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
          <Calendar size={12} className="shrink-0" />
          <span>{status}</span>
        </div>

        {/* PPD Score */}
        <div className={`rounded-lg p-3 mb-3 ${config.bgColor} ${config.borderColor} border`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Activity size={13} className={config.textColor} />
              <span className="text-xs font-medium text-muted-foreground">PPD Score</span>
            </div>
            <span className={`text-2xl font-bold ${config.textColor}`}>
              {mother.latest_ppd_score}
              <span className="text-sm font-normal text-muted-foreground">/10</span>
            </span>
          </div>
          {/* Score bar */}
          <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${config.barClass} transition-all`}
              style={{ width: `${(mother.latest_ppd_score / 10) * 100}%` }}
            />
          </div>
        </div>

        {/* Summary */}
        {mother.latest_summary && (
          <p className="text-xs text-muted-foreground line-clamp-2 text-pretty flex-1 mb-3">
            {mother.latest_summary}
          </p>
        )}

        {/* Last updated + action */}
        <div className="flex items-center justify-between mt-auto">
          <span className="text-xs text-muted-foreground">
            {formatDateTime(mother.updated_at)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-primary hover:text-primary hover:bg-primary/10 text-xs"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/mothers/${mother.id}`);
            }}
          >
            View Details
            <ChevronRight size={14} className="ml-0.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
