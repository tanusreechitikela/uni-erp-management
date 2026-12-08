import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MinusCircle,
  XCircle,
} from 'lucide-react';

type Tone = 'positive' | 'warning' | 'negative' | 'info' | 'neutral';

const POSITIVE_STATUSES = new Set([
  'Placed',
  'Multiple Offers',
  'Verified',
  'Eligible',
  'Approved',
  'Published',
  'Registration Open',
  'Ongoing',
  'Completed',
  'Selected',
  'Accepted',
  'Joined',
  'Present',
  'Attended',
  'Passed',
  'Pass',
  'Active',
  'Registered',
  'Confirmed',
  'Results Published',
  'Strong Hire',
  'Hire',
  'Offer Accepted',
  'Delivered (In-App)',
  'Success',
  'Resolved',
  'Exception Approved',
]);

const WARNING_STATUSES = new Set([
  'Pending',
  'Pending Review',
  'Pending Approval',
  'Correction Requested',
  'Under Review',
  'Assessment Pending',
  'Interview Scheduled',
  'Shortlisted',
  'On Hold',
  'Hold / Waitlist',
  'Waiting List',
  'Waitlisted',
  'Rescheduled',
  'Reschedule Requested',
  'Released',
  'Offer Released',
  'Viewed',
  'Requested',
  'Scheduled',
  'Invited',
  'Submitted',
  'Started',
  'Paused',
  'Borderline',
  'Expiring Soon',
  'Internship Only',
  'Warning',
  'Open',
  'Upcoming',
  'Temporary Block',
  'Medium',
]);

const NEGATIVE_STATUSES = new Set([
  'Ineligible',
  'Rejected',
  'Cancelled',
  'Withdrawn',
  'Declined',
  'Offer Declined',
  'Expired',
  'Absent',
  'No Show',
  'Failed',
  'Fail',
  'No Hire',
  'Revoked',
  'Suspended',
  'Suspicious',
  'Debarred',
  'Permanent Debarment',
  'Violation',
  'Critical',
  'High',
  'Blocked',
  'Blocked — Integration Not Configured',
  'Blocked — Gateway Not Connected',
  'Action Taken',
]);

export function resolveStatusTone(status: string): Tone {
  if (POSITIVE_STATUSES.has(status)) return 'positive';
  if (NEGATIVE_STATUSES.has(status)) return 'negative';
  if (WARNING_STATUSES.has(status)) return 'warning';
  if (status === 'Applied' || status === 'Draft' || status === 'Unplaced' || status === 'New' || status === 'Screening' || status === 'Available' || status === 'Low') return 'info';
  return 'neutral';
}

interface StatusTextProps {
  status: string;
  tone?: Tone;
  showIcon?: boolean;
  className?: string;
}

/**
 * Zero-pill accessible semantic status indicator.
 * Always pairs color with explicit text label and semantic icon.
 */
export const StatusText: React.FC<StatusTextProps> = ({
  status,
  tone,
  showIcon = true,
  className = '',
}) => {
  const resolved = tone ?? resolveStatusTone(status);

  const colorMap: Record<Tone, string> = {
    positive: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    negative: 'text-red-700 dark:text-red-400',
    info: 'text-blue-700 dark:text-blue-400',
    neutral: 'text-slate-600 dark:text-slate-400',
  };

  const Icon =
    resolved === 'positive'
      ? CheckCircle2
      : resolved === 'negative'
      ? XCircle
      : resolved === 'warning'
      ? AlertTriangle
      : resolved === 'info'
      ? Clock
      : MinusCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorMap[resolved]} ${className}`}>
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{status}</span>
    </span>
  );
};
