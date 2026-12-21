import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Sparkles,
  Palmtree,
  Clock,
  MapPin,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';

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
  const now = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(now);

  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selectedKey, setSelectedKey] = useState(todayKey);

  // Merge all real backend items keyed by YYYY-MM-DD
  const itemsByDate = useMemo(() => {
    const map = {};
    const pushItem = (dateVal, item) => {
      const key = toLocalDateKey(dateVal);
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    };

    // 1. AcademicCalendar entries (Holidays, Exams, Library notices, Club Events, Lectures)
    calendarEntries.forEach((entry) => {
      const isHoliday = entry.type === 'HOLIDAY';
      pushItem(entry.date, {
        id: `cal-${entry._id || entry.title}`,
        kind: isHoliday ? 'holiday' : 'event',
        badge: isHoliday ? 'Holiday' : entry.type?.replace('_', ' ') || 'Schedule',
        title: entry.title,
        subtitle: entry.venue || entry.department || 'Campus Wide',
        time: entry.startTime ? `${entry.startTime}${entry.endTime ? ` – ${entry.endTime}` : ''}` : '',
        to: calendarLink,
      });
    });

    // 2. Official Campus Events
    events.forEach((ev) => {
      pushItem(ev.eventDate, {
        id: `ev-${ev._id}`,
        kind: 'event',
        badge: ev.isRegistered ? 'Registered Event' : 'Campus Event',
        title: ev.title,
        subtitle: `${ev.clubName || 'Campus Club'} · ${ev.venue}`,
        time: ev.startTime ? `${ev.startTime}${ev.endTime ? ` – ${ev.endTime}` : ''}` : '',
        to: '/events',
      });
    });

    // 3. Venue Schedule Bookings
    venueSchedule.forEach((slot) => {
      pushItem(slot.date, {
        id: `ven-${slot._id || slot.eventTitle}`,
        kind: 'event',
        badge: 'Scheduled',
        title: slot.eventTitle,
        subtitle: `${slot.venueName} · ${slot.bookedBy || 'Club'}`,
        time: slot.startTime ? `${slot.startTime}${slot.endTime ? ` – ${slot.endTime}` : ''}` : '',
        to: '/events',
      });
    });

    // 4. Library Book Return / Due Dates
    books.forEach((tx) => {
      const isOverdue = tx.status === 'OVERDUE' || (typeof tx.remainingDays === 'number' && tx.remainingDays < 0);
      pushItem(tx.dueDate, {
        id: `book-${tx._id}`,
        kind: isOverdue ? 'overdue' : 'book',
        badge: isOverdue ? 'Book Overdue' : 'Book Return Due',
        title: tx.book?.title || 'Issued Library Book',
        subtitle: isOverdue
          ? `Overdue by ${Math.abs(tx.remainingDays || 0)} day(s) · Fine ₹${tx.fine || tx.fineAmount || 0}`
          : `${tx.remainingDays ?? 0} day(s) remaining to return`,
        time: 'Central Library',
        to: '/library',
      });
    });

    return map;
  }, [calendarEntries, events, venueSchedule, books, calendarLink]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIdx = new Date(year, month, 1).getDay();
  const monthLabel = new Date(year, month, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });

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

  const selectedItems = itemsByDate[selectedKey] || [];

  // Upcoming highlighted dates sorted from today onwards (or all sorted) for instant 1-click preview
  const upcomingMarkers = useMemo(() => {
    return Object.entries(itemsByDate)
      .filter(([, list]) => list.length > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(0, 6);
  }, [itemsByDate]);

  const selectedDateFormatted = useMemo(() => {
    if (!selectedKey) return '';
    const [y, m, d] = selectedKey.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [selectedKey]);

  return (
    <div className="campus-card p-6 sm:p-7 space-y-5">
      {/* Header & Legend */}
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
          className="text-xs sm:text-sm font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
        >
          <span>Full Calendar</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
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

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Month Grid (7 cols) */}
        <div className="md:col-span-7 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-cyan-400/50 text-[var(--heading)] cursor-pointer transition"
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
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-cyan-300 border border-blue-400/30 cursor-pointer"
              >
                Today
              </button>
            </div>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-cyan-400/50 text-[var(--heading)] cursor-pointer transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-[var(--body-muted)]">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayIdx }).map((_, idx) => (
              <div key={`pad-${idx}`} className="h-10 rounded-xl" />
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

              let cellStyle = 'bg-[var(--bg-surface)]/70 border-transparent text-[var(--text-primary)] hover:border-[var(--border-strong)]';
              if (hasOverdue) {
                cellStyle = 'bg-rose-500/18 border-rose-400/50 text-rose-700 dark:text-rose-200 font-semibold';
              } else if (hasHoliday) {
                cellStyle = 'bg-amber-500/18 border-amber-400/50 text-amber-700 dark:text-amber-200 font-semibold';
              } else if (hasEvent) {
                cellStyle = 'bg-violet-500/18 border-violet-400/50 text-violet-700 dark:text-violet-200 font-semibold';
              } else if (hasBook) {
                cellStyle = 'bg-cyan-500/18 border-cyan-400/50 text-cyan-700 dark:text-cyan-200 font-semibold';
              }

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedKey(dateKey)}
                  className={`relative h-10 rounded-xl border text-xs sm:text-sm flex flex-col items-center justify-center transition cursor-pointer ${cellStyle} ${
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

        {/* Selected Date Details & Key Upcoming Dates (5 cols) */}
        <div className="md:col-span-5 space-y-3">
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-cyan-600 dark:text-cyan-400 font-semibold">
                {selectedDateFormatted}
              </span>
              <span className="text-xs text-[var(--body-muted)]">
                {selectedItems.length} item{selectedItems.length === 1 ? '' : 's'}
              </span>
            </div>

            {selectedItems.length === 0 ? (
              <p className="text-xs sm:text-sm text-[var(--body-muted)] py-3">
                No events, holidays, or book returns scheduled on this date. Click a highlighted day to inspect details.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                {selectedItems.map((item) => {
                  const badgeStyle =
                    item.kind === 'holiday'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      : item.kind === 'overdue'
                      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30'
                      : item.kind === 'book'
                      ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
                      : 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30';

                  const ItemIcon =
                    item.kind === 'holiday'
                      ? Palmtree
                      : item.kind === 'overdue'
                      ? AlertTriangle
                      : item.kind === 'book'
                      ? BookOpen
                      : Sparkles;

                  return (
                    <Link
                      key={item.id}
                      to={item.to}
                      className="block p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeStyle}`}>
                          <ItemIcon className="w-3 h-3" />
                          {item.badge}
                        </span>
                        {item.time && (
                          <span className="text-[11px] font-mono text-[var(--body-muted)] inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {item.time}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[var(--heading)] leading-snug">{item.title}</p>
                      <p className="text-xs text-[var(--body-muted)] flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.subtitle}</span>
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {upcomingMarkers.length > 0 && (
            <div className="bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-2xl p-3.5 space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--body-muted)] font-semibold block">
                Key Campus &amp; Return Dates
              </span>
              <div className="flex flex-wrap gap-1.5">
                {upcomingMarkers.map(([dateKey, list]) => {
                  const [y, m, d] = dateKey.split('-').map(Number);
                  const shortDate = new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                  const first = list[0];
                  const dotClass =
                    first.kind === 'holiday'
                      ? 'bg-amber-400'
                      : first.kind === 'overdue'
                      ? 'bg-rose-400'
                      : first.kind === 'book'
                      ? 'bg-cyan-400'
                      : 'bg-violet-400';

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => {
                        setYear(y);
                        setMonth(m - 1);
                        setSelectedKey(dateKey);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border transition cursor-pointer ${
                        selectedKey === dateKey
                          ? 'bg-blue-500/20 border-cyan-400/50 text-[var(--heading)] font-semibold'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--heading)]'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                      <span>{shortDate}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
