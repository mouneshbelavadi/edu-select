'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';

export interface AdminReportActionsProps {
  id: string;
  currentStatus: string;
}

type ModerationStatus = 'reviewed' | 'resolved' | 'rejected';

const STATUS_ACTIONS: Array<{
  status: ModerationStatus;
  label: string;
  activeClass: string;
}> = [
  {
    status: 'reviewed',
    label: 'Reviewed',
    activeClass: 'border-indigo-300 bg-indigo-50 text-indigo-800',
  },
  {
    status: 'resolved',
    label: 'Resolve',
    activeClass: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  },
  {
    status: 'rejected',
    label: 'Reject',
    activeClass: 'border-amber-300 bg-amber-50 text-amber-800',
  },
];

export function AdminReportActions({ id, currentStatus }: AdminReportActionsProps) {
  const router = useRouter();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isBusy = loadingAction !== null;

  const handleStatusChange = async (status: ModerationStatus) => {
    if (isBusy || currentStatus === status) return;
    setLoadingAction(status);
    setError(null);
    setConfirmDelete(false);

    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          ...(resolutionNote.trim() ? { resolutionNote: resolutionNote.trim() } : {}),
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = json?.error?.message || 'Failed to update report status';
        setError(message);
        toast.error(message);
        return;
      }

      toast.success(`Report marked as ${status}`);
      setResolutionNote('');
      router.refresh();
    } catch {
      const message = 'Network error while updating report status';
      setError(message);
      toast.error(message);
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDelete = async () => {
    if (isBusy) return;
    setLoadingAction('delete');
    setError(null);

    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = json?.error?.message || 'Failed to delete report';
        setError(message);
        toast.error(message);
        return;
      }

      toast.success('Report deleted');
      setConfirmDelete(false);
      router.refresh();
    } catch {
      const message = 'Network error while deleting report';
      setError(message);
      toast.error(message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-2">
      <input
        type="text"
        value={resolutionNote}
        onChange={(e) => setResolutionNote(e.target.value)}
        placeholder="Resolution / review note (optional)"
        aria-label={`Resolution note for report ${id}`}
        maxLength={500}
        className="w-full sm:w-64 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
      />
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Moderation actions for report ${id}`}>
        {STATUS_ACTIONS.map((action) => {
          const isCurrent = currentStatus === action.status;
          return (
            <Button
              key={action.status}
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy || isCurrent}
              isLoading={loadingAction === action.status}
              aria-pressed={isCurrent}
              aria-label={`${action.label} report`}
              onClick={() => handleStatusChange(action.status)}
              className={`cursor-pointer ${isCurrent ? action.activeClass : 'hover:bg-slate-50 text-slate-700'}`}
            >
              {action.label}
            </Button>
          );
        })}

        {!confirmDelete ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={isBusy}
            aria-label="Delete report"
            onClick={() => {
              setError(null);
              setConfirmDelete(true);
            }}
            className="text-red-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
          >
            Delete
          </Button>
        ) : (
          <div className="inline-flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={isBusy}
              isLoading={loadingAction === 'delete'}
              aria-label="Confirm delete report"
              onClick={handleDelete}
              className="cursor-pointer"
            >
              Confirm Delete
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              aria-label="Cancel delete report"
              onClick={() => setConfirmDelete(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
