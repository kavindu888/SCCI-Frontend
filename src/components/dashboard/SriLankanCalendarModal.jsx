import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Info,
  Clock,
  Landmark,
  Building,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  getHolidaysForYear,
  getHolidaysForMonth,
  getNextUpcomingHoliday,
  getHolidayForDate,
} from '@/lib/sriLankanHolidays';
import { cn } from '@/lib/utils';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function SriLankanCalendarModal({ open, onOpenChange }) {
  const today = useMemo(() => new Date(), []);
  const [currentYear, setCurrentYear] = useState(() => today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => today.getMonth()); // 0 - 11
  const [selectedDateStr, setSelectedDateStr] = useState(() => {
    const m = today.getMonth() + 1;
    const d = today.getDate();
    return `${today.getFullYear()}-${m < 10 ? '0' + m : m}-${d < 10 ? '0' + d : d}`;
  });
  const [filterType, setFilterType] = useState('all'); // 'all' | 'poya' | 'public' | 'bank' | 'mercantile'

  // Nearest upcoming holiday banner
  const nextHoliday = useMemo(() => getNextUpcomingHoliday(today), [today]);

  // All holidays in active month
  const monthHolidays = useMemo(() => {
    return getHolidaysForMonth(currentYear, currentMonth + 1);
  }, [currentYear, currentMonth]);

  // Filtered month holidays
  const filteredMonthHolidays = useMemo(() => {
    if (filterType === 'all') return monthHolidays;
    if (filterType === 'poya') return monthHolidays.filter((h) => h.isPoya);
    if (filterType === 'public') return monthHolidays.filter((h) => h.isPublic);
    if (filterType === 'bank') return monthHolidays.filter((h) => h.isBank);
    if (filterType === 'mercantile') return monthHolidays.filter((h) => h.isMercantile);
    return monthHolidays;
  }, [monthHolidays, filterType]);

  // Quick lookup dictionary for holidays in this month by day number
  const holidayByDay = useMemo(() => {
    const map = new Map();
    monthHolidays.forEach((h) => {
      map.set(h.day, h);
    });
    return map;
  }, [monthHolidays]);

  // Calendar Grid computation (Monday-start)
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    // In JS getDay(): 0 is Sunday, 1 is Monday ... 6 is Saturday
    // Convert to Monday=0, Sunday=6
    const firstDayIndex = (firstDayOfMonth.getDay() + 6) % 7;
    const totalDays = lastDayOfMonth.getDate();

    // Previous month filler days
    const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();
    const cells = [];

    for (let i = firstDayIndex - 1; i >= 0; i--) {
      cells.push({
        day: prevMonthLastDay - i,
        isCurrentMonth: false,
        dateStr: null,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      const m = currentMonth + 1;
      const dateStr = `${currentYear}-${m < 10 ? '0' + m : m}-${d < 10 ? '0' + d : d}`;
      const isToday =
        today.getFullYear() === currentYear &&
        today.getMonth() === currentMonth &&
        today.getDate() === d;

      cells.push({
        day: d,
        isCurrentMonth: true,
        dateStr,
        isToday,
        holiday: holidayByDay.get(d) || null,
      });
    }

    // Trailing days to complete the 7-column grid
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      cells.push({
        day: i,
        isCurrentMonth: false,
        dateStr: null,
      });
    }

    return cells;
  }, [currentYear, currentMonth, today, holidayByDay]);

  // Month navigation
  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    const m = today.getMonth() + 1;
    const d = today.getDate();
    setSelectedDateStr(`${today.getFullYear()}-${m < 10 ? '0' + m : m}-${d < 10 ? '0' + d : d}`);
  };

  // Selected date holiday details
  const selectedHoliday = useMemo(() => {
    if (!selectedDateStr) return null;
    return getHolidayForDate(selectedDateStr);
  }, [selectedDateStr]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.5rem)] sm:w-full max-w-4xl max-h-[92vh] sm:max-h-[88vh] p-0 overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0e15] shadow-2xl rounded-2xl flex flex-col">
        {/* Header Banner */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#10131d] px-4 sm:px-6 py-4 pr-12 sm:pr-14 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 text-blue-600 dark:text-sky-400 shrink-0">
              <CalendarIcon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-bold font-roboto text-slate-900 dark:text-white truncate">
                Sri Lankan Official Statutory Calendar
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 font-roboto truncate">
                Republic of Sri Lanka • Holidays Act No. 29 of 1971 Statutory Classifications
              </DialogDescription>
            </div>
          </div>

          {/* Upcoming Holiday Flash Alert */}
          {nextHoliday && (
            <div className="mt-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 text-amber-900 dark:text-amber-200">
              <div className="flex items-center gap-2 text-xs font-roboto min-w-0">
                <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate">
                  <strong>Next Holiday:</strong> {nextHoliday.name} •{' '}
                  <span className="font-semibold">{nextHoliday.date}</span>
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-200/60 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 shrink-0">
                {nextHoliday.daysRemaining === 0
                  ? 'Today'
                  : nextHoliday.daysRemaining === 1
                  ? 'Tomorrow'
                  : `In ${nextHoliday.daysRemaining} days`}
              </span>
            </div>
          )}
        </div>

        {/* Main Body: Grid + Details Side-by-Side */}
        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 overflow-y-auto">
          {/* Left: Interactive Monthly Grid (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-3 sm:space-y-4">
            {/* Month & Year Navigation Toolbar with Separated Today Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold font-roboto text-slate-900 dark:text-white">
                  {MONTH_NAMES[currentMonth]} {currentYear}
                </h3>
                <button
                  type="button"
                  onClick={jumpToToday}
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141724] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shadow-xs"
                >
                  Today
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={prevMonth}
                  aria-label="Previous Month"
                  className="p-1 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141724] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <select
                  value={currentYear}
                  onChange={(e) => setCurrentYear(Number(e.target.value))}
                  className="text-xs font-semibold py-1 px-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141724] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-xs"
                >
                  {Array.from({ length: 15 }, (_, i) => 2024 + i).map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <button
                  onClick={nextMonth}
                  aria-label="Next Month"
                  className="p-1 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141724] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Weekday Column Headers */}
            <div className="grid grid-cols-7 gap-1 text-center font-roboto text-[11px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider py-1">
              {WEEKDAY_NAMES.map((w, idx) => (
                <div key={w} className={cn(idx >= 5 && 'text-amber-600 dark:text-amber-400')}>
                  {w}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarCells.map((cell, idx) => {
                if (!cell.isCurrentMonth) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="h-10 sm:h-13 rounded-lg sm:rounded-xl border border-transparent p-1 text-slate-300 dark:text-slate-700 text-xs font-roboto select-none"
                    >
                      <span>{cell.day}</span>
                    </div>
                  );
                }

                const isSelected = selectedDateStr === cell.dateStr;
                const isHoliday = Boolean(cell.holiday);
                const isPoya = cell.holiday?.isPoya;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDateStr(cell.dateStr)}
                    className={cn(
                      'relative min-h-[44px] sm:h-13 rounded-lg sm:rounded-xl p-1 sm:p-1.5 flex flex-col justify-between items-start transition-all duration-150 text-left font-roboto select-none',
                      'border',
                      isSelected
                        ? 'border-blue-500 dark:border-sky-400 bg-blue-50/90 dark:bg-blue-950/50 shadow-xs'
                        : isHoliday
                        ? 'border-amber-200/90 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20 hover:border-amber-300 dark:hover:border-amber-700'
                        : 'border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#131622] hover:border-slate-300 dark:hover:border-slate-700'
                    )}
                  >
                    <div className="w-full flex items-center justify-between">
                      <span
                        className={cn(
                          'text-[11px] sm:text-xs font-bold leading-none',
                          cell.isToday
                            ? 'h-4 w-4 sm:h-5 sm:w-5 rounded-full bg-blue-600 text-white flex items-center justify-center -ml-0.5 -mt-0.5 shadow-xs'
                            : isHoliday
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-slate-800 dark:text-slate-200'
                        )}
                      >
                        {cell.day}
                      </span>

                      {/* Full Moon / Poya Badge */}
                      {isPoya && (
                        <span
                          title="Full Moon Poya Day"
                          className="text-[10px] sm:text-[12px] leading-none shrink-0"
                          role="img"
                          aria-label="Poya"
                        >
                          🌕
                        </span>
                      )}
                    </div>

                    {/* Holiday Indicator Dots / Badges */}
                    {isHoliday && (
                      <div className="w-full flex items-center gap-1 overflow-hidden">
                        <span className="truncate text-[8px] sm:text-[9px] font-bold text-amber-700 dark:text-amber-300 leading-tight">
                          {cell.holiday.isPoya ? 'Poya' : cell.holiday.name.split(' ')[0]}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-roboto">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <span className="flex items-center gap-1">
                  <span>🌕</span> Poya Day
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> Statutory Holiday
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-600" /> Today
                </span>
              </div>
              <span className="font-medium text-slate-400">Sri Lanka Standard Time (UTC+5:30)</span>
            </div>
          </div>

          {/* Right: Holiday Breakdown & Selected Day Dossier (5 cols) */}
          <div className="lg:col-span-5 flex flex-col space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#121520] p-4">
            {/* Selected Date Detail Card */}
            {selectedHoliday ? (
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded">
                      {selectedHoliday.isPoya ? 'Full Moon Poya' : 'Statutory Holiday'}
                    </span>
                    <h4 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white font-roboto">
                      {selectedHoliday.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-roboto mt-0.5">
                      Official Gazette Statutory Holiday • Democratic Socialist Republic of Sri Lanka
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Date: <strong className="text-slate-700 dark:text-slate-200">{selectedHoliday.date}</strong>
                    </p>
                  </div>
                  {selectedHoliday.isPoya && <span className="text-2xl">🌕</span>}
                </div>

                {/* Statutory Applicability Chips */}
                <div className="mt-3 pt-2.5 border-t border-amber-200/80 dark:border-amber-800/60 flex flex-wrap gap-1.5">
                  {selectedHoliday.isPublic && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300/80 dark:border-emerald-800/60">
                      <Landmark className="h-3 w-3" /> Public / Gov
                    </span>
                  )}
                  {selectedHoliday.isBank && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-sky-300 border border-blue-300/80 dark:border-blue-800/60">
                      <Building className="h-3 w-3" /> Bank
                    </span>
                  )}
                  {selectedHoliday.isMercantile && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-300/80 dark:border-purple-800/60">
                      <Briefcase className="h-3 w-3" /> Mercantile
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141724] text-xs text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedDateStr}</span>: Regular Official Working Day (No statutory holiday recorded).
              </div>
            )}

            {/* Month Holiday Roster & Category Filters */}
            <div className="flex-1 flex flex-col space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 font-roboto">
                  {MONTH_NAMES[currentMonth]} Holidays ({filteredMonthHolidays.length})
                </h4>
              </div>

              {/* Category Filter Chips */}
              <div className="flex flex-wrap gap-1 pb-1">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'poya', label: '🌕 Poya' },
                  { id: 'public', label: 'Public' },
                  { id: 'bank', label: 'Bank' },
                  { id: 'mercantile', label: 'Mercantile' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterType(f.id)}
                    className={cn(
                      'text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-colors font-roboto',
                      filterType === f.id
                        ? 'border-blue-600 bg-blue-600 text-white dark:border-sky-500 dark:bg-sky-500 dark:text-slate-950 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141724] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Roster List */}
              <div className="flex-1 space-y-2 overflow-y-auto max-h-[220px] pr-1">
                {filteredMonthHolidays.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    No statutory holidays match this filter for {MONTH_NAMES[currentMonth]}.
                  </div>
                ) : (
                  filteredMonthHolidays.map((h) => {
                    const isSelected = selectedDateStr === h.date;
                    return (
                      <div
                        key={h.date}
                        onClick={() => setSelectedDateStr(h.date)}
                        className={cn(
                          'p-2.5 rounded-lg border cursor-pointer transition-all duration-150',
                          isSelected
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 shadow-xs'
                            : 'border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#141724] hover:border-slate-300 dark:hover:border-slate-700'
                        )}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate font-roboto">
                              {h.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {h.date} • {h.isPoya ? 'Full Moon Poya' : 'Statutory Holiday'}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-blue-600 dark:text-sky-400 shrink-0 font-roboto">
                            {MONTH_NAMES[h.month - 1].slice(0, 3)} {h.day}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          {h.isPublic && <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">Public</span>}
                          {h.isBank && <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-300">Bank</span>}
                          {h.isMercantile && <span className="px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300">Mercantile</span>}
                          {h.isPoya && <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">Poya</span>}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

