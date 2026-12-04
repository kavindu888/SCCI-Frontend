import React, { useState, useEffect, useMemo } from 'react';
import {
  Trash2,
  AlertTriangle,
  Search,
  RefreshCw,
  Clock,
  User,
  ShieldAlert,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Building2,
  FileText,
  AlertCircle,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/common/LoadingButton';
import { getPurgedRecords, deletePurgedRecord } from '@/api/participants.api';
import { formatDateTime, humanize } from '@/lib/formatters';

export default function PurgedAccountsAuditWidget() {
  const [records, setRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  // Modal to permanently delete an audit record
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await getPurgedRecords();
      setRecords(data || []);
    } catch (err) {
      // Graceful fallback if table is empty or error
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return records;
    const q = searchTerm.toLowerCase();
    return records.filter(
      (r) =>
        (r.displayName || '').toLowerCase().includes(q) ||
        (r.identifier || '').toLowerCase().includes(q) ||
        (r.membershipNo || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q) ||
        (r.deletedBy || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }, [records, searchTerm]);

  const confirmDeleteAuditRecord = (record) => {
    setSelectedRecord(record);
    setDeleteModalOpen(true);
  };

  const handlePermanentDeleteAudit = async () => {
    if (!selectedRecord) return;
    setIsDeleting(true);
    try {
      await deletePurgedRecord(selectedRecord.id);
      toast.success(`Audit log entry for "${selectedRecord.displayName}" permanently deleted.`);
      setDeleteModalOpen(false);
      setSelectedRecord(null);
      fetchRecords();
    } catch (err) {
      toast.error(err?.response?.data?.error?.message || 'Failed to delete audit record');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
      <CardHeader className="p-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 shadow-xs">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">
                Purged Accounts &amp; Deletion Audit Trail
              </CardTitle>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                {records.length} Record{records.length === 1 ? '' : 's'}
              </span>
            </div>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Governance ledger of permanently purged participant accounts &amp; administrative justifications
            </CardDescription>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchRecords}
            disabled={isLoading}
            className="h-8 px-2.5 rounded-xl text-xs font-medium cursor-pointer border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="ml-1 hidden sm:inline">Refresh</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 px-2 rounded-xl text-xs font-medium cursor-pointer text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="p-5 space-y-4">
          {records.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter by name, identifier, reason..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                Showing <strong className="text-slate-800 dark:text-slate-200">{filteredRecords.length}</strong> of{' '}
                {records.length} purged entries
              </div>
            </div>
          )}

          {records.length === 0 ? (
            <div className="text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6 space-y-2">
              <ShieldCheck className="h-9 w-9 text-emerald-500 mx-auto opacity-80" />
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                No Purged Participant Records
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                All participant registry accounts are active and intact. When a participant is permanently deleted, their details and administrative justification will be logged here for audit compliance.
              </p>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
              No purged records match "{searchTerm}"
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Participant Details</th>
                    <th className="py-2.5 px-3">Category &amp; Identifier</th>
                    <th className="py-2.5 px-3">Reason / Justification for Deletion</th>
                    <th className="py-2.5 px-3">Purged By &amp; Timestamp</th>
                    <th className="py-2.5 px-3 text-right">Purge Audit Record</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{r.displayName}</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            {r.type}
                          </span>
                        </div>
                        {r.primaryContact && (
                          <div className="text-[10px] text-slate-400 mt-0.5">{r.primaryContact}</div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                          {r.identifier}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {humanize(r.category || 'General')}
                          {r.membershipNo && ` • #${r.membershipNo}`}
                        </div>
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        <div className="p-2 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 text-rose-900 dark:text-rose-300 text-[11px] font-medium leading-relaxed">
                          "{r.reason}"
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-400" />
                          <span>{r.deletedBy}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          <span>{formatDateTime(r.deletedAt)}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => confirmDeleteAuditRecord(r)}
                          className="h-7 px-2 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg cursor-pointer"
                          title="Permanently remove this audit entry from the database"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Record
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      )}

      {/* ========================================================================= */}
      {/* CONFIRM PERMANENT DELETE OF AUDIT RECORD MODAL */}
      {/* ========================================================================= */}
      {deleteModalOpen && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Permanently Delete Audit Record?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Confirm permanent removal of audit log entry
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
              You are about to completely remove the deletion audit log entry for{' '}
              <strong>{selectedRecord.displayName}</strong> ({selectedRecord.identifier}). This will permanently erase any historical trace of this deletion from the database.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <LoadingButton
                type="button"
                loading={isDeleting}
                onClick={handlePermanentDeleteAudit}
                size="sm"
                className="rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 mr-1" /> Permanently Delete
              </LoadingButton>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
