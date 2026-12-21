import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

function toLocalDateKey(input) {
  if (!input) return null;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function DashboardCalendar({
  calendarEntries = [],
  events = [],
  venueSchedule = [],
  books = [],
  calendarLink = '/calendar',
}) {
  const navigate = useNavigate();
  const now = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(now);

  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  // Merge all real backend items keyed by YYYY-MM-DD for calendar day highlights
  const itemsByDate = useMemo(() => {
    const map = {};
    const pushItem = (dateVal, item) => {
      const key = toLocalDateKey(dateVal);
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    };

    calendarEntries.forEach((entry) => {
      const isHoliday = entry.type === 'HOLIDAY';
      pushItem(entry.date, {
        kind: isHoliday ? 'holiday' : 'event',
        title: entry.title,
      });
    });

    events.forEach((ev) => {
      pushItem(ev.eventDate || ev.date, {
        kind: 'event',
        title: ev.title,
      });
    });

    venueSchedule.forEach((slot) => {
      pushItem(slot.date, {
        kind: 'event',
        title: slot.eventTitle,
      });
    });

    books.forEach((tx) => {
      const isOverdue =
        tx.status === 'OVERDUE' || (typeof tx.remainingDays === 'number' && tx.remainingDays < 0);
      pushItem(tx.dueDate, {
        kind: isOverdue ? 'overdue' : 'book',
        title: tx.book?.title || 'Issued Library Book',
      });
    });

    return map;
  }, [calendarEntries, events, venueSchedule, books]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIdx = new Date(year, month, 1).getDay();
  const monthLabel = new Date(year, month, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const goPrevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleDayClick = (dateKey, hasItems) => {
    setSelectedKey(dateKey);
    if (hasItems && calendarLink) {
      navigate(calendarLink);
    }
  };

  return (
    <div className="campus-card p-6 sm:p-7 space-y-5">
      {/* Header & Full Calendar Option */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-500 dark:text-violet-400">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--heading)]">
              Campus Schedule Calendar
            </h2>
            <p className="text-xs sm:text-sm text-[var(--body-muted)]">
              Events, holidays, and library book return dates
            </p>
          </div>
        </div>

        <Link
          to={calendarLink}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer hover:opacity-90"
          style={{
            backgroundColor: 'var(--role-primary, #059669)',
            color: 'var(--role-primary-fg, #FFFFFF)',
            borderColor: 'transparent',
          }}
        >
          <span>Full Calendar</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-700 dark:text-violet-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-violet-400" />
          Events &amp; Schedule
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          Holidays
        </span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-medium">
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          Book Return Due
        </span>
      </div>

      {/* Calendar Grid Only */}
      <div className="bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-cyan-400/50 text-[var(--heading)] cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-sm sm:text-base font-bold text-[var(--heading)]">{monthLabel}</span>
            <button
              type="button"
              onClick={() => {
                setMonth(now.getMonth());
                setYear(now.getFullYear());
                setSelectedKey(todayKey);
              }}
              className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-cyan-300 border border-blue-400/30 cursor-pointer"
            >
              Today
            </button>
          </div>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-cyan-400/50 text-[var(--heading)] cursor-pointer transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase text-[var(--body-muted)]">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayIdx }).map((_, idx) => (
            <div key={`pad-${idx}`} className="h-11 sm:h-12 rounded-xl" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dayItems = itemsByDate[dateKey] || [];
            const hasHoliday = dayItems.some((i) => i.kind === 'holiday');
            const hasEvent = dayItems.some((i) => i.kind === 'event');
            const hasBook = dayItems.some((i) => i.kind === 'book');
            const hasOverdue = dayItems.some((i) => i.kind === 'overdue');
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selectedKey;

            let cellStyle =
              'bg-[var(--bg-surface)]/80 border-transparent text-[var(--text-primary)] hover:border-[var(--border-strong)]';
            if (hasOverdue) {
              cellStyle = 'bg-rose-500/18 border-rose-400/50 text-rose-700 dark:text-rose-200 font-semibold';
            } else if (hasHoliday) {
              cellStyle = 'bg-amber-500/18 border-amber-400/50 text-amber-700 dark:text-amber-200 font-semibold';
            } else if (hasEvent) {
              cellStyle = 'bg-violet-500/18 border-violet-400/50 text-violet-700 dark:text-violet-200 font-semibold';
            } else if (hasBook) {
              cellStyle = 'bg-cyan-500/18 border-cyan-400/50 text-cyan-700 dark:text-cyan-200 font-semibold';
            }

            const tooltipText =
              dayItems.length > 0 ? `${dayItems.map((i) => i.title).join(', ')} — Click for Full Calendar` : undefined;

            return (
              <button
                key={dateKey}
                type="button"
                title={tooltipText}
                onClick={() => handleDayClick(dateKey, dayItems.length > 0)}
                className={`relative h-11 sm:h-12 rounded-xl border text-xs sm:text-sm flex flex-col items-center justify-center transition cursor-pointer ${cellStyle} ${
                  isSelected ? 'ring-2 ring-cyan-400 ring-offset-1 ring-offset-transparent' : ''
                } ${isToday && !isSelected ? 'border-blue-500 font-bold' : ''}`}
              >
                <span>{dayNum}</span>
                {dayItems.length > 0 && (
                  <span className="flex items-center gap-0.5 mt-0.5">
                    {hasEvent && <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />}
                    {hasHoliday && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />}
                    {hasBook && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />}
                    {hasOverdue && <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
