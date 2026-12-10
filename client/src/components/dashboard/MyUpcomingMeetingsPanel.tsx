import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Hourglass,
  MapPin,
  UserCheck,
  UserCog,
  Video,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AttendeeAvatars } from "@/components/meetings/AttendeeAvatars";
import { MeetingDetailDialog } from "@/components/meetings/MeetingDetailDialog";
import { MeetingRespondDialog } from "@/components/meetings/MeetingRespondDialog";
import { useMeetings } from "@/hooks/useMeetings";
import { cn } from "@/lib/utils";
import { NextMeetingCard } from "./NextMeetingCard";
import { toneClasses } from "./tileTones";
import {
  MEETING_TIMEFRAME_OPTIONS,
  buildMeetingsAhead,
  formatDuration,
  formatMeetingTime,
  getMeetingPlaceText,
  getMeetingTimeframe,
  getMeetingTimeframeLabel,
} from "@/types/meeting.types";
import type {
  AttendeeAnswer,
  AttendeeResponse,
  Meeting,
  MeetingTimeframe,
} from "@/types/meeting.types";

// Which tab is open: every meeting, or only one timeframe.
type TabValue = "all" | MeetingTimeframe;

// The colours of each timeframe, written once so the badge on a row and the
// dot on its tab always match. Today is the only solid one: it is the badge
// that matters most, so it is the loudest.
const TIMEFRAME_BADGE_CLASS: Record<MeetingTimeframe, string> = {
  today: "border-transparent bg-primary text-primary-foreground",
  tomorrow:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  this_week: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  this_month:
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  later: "border-border bg-muted text-muted-foreground",
};

const TIMEFRAME_DOT_CLASS: Record<MeetingTimeframe, string> = {
  today: "bg-primary",
  tomorrow: "bg-amber-500",
  this_week: "bg-sky-500",
  this_month: "bg-violet-500",
  later: "bg-slate-400",
};

// What an empty tab says.
const EMPTY_TAB_TEXT: Record<TabValue, string> = {
  all: "No meeting is coming up.",
  today: "Nothing else on your calendar today.",
  tomorrow: "Nothing planned for tomorrow.",
  this_week: "No meetings in the next 7 days after tomorrow.",
  this_month: "No meetings between next week and the end of the month.",
  later: "No meetings further ahead.",
};

// How often the panel's clock moves. Every 30 seconds is enough for a
// countdown that shows minutes, and it also drops a meeting from the list
// shortly after it ends, without a page refresh.
const CLOCK_TICK_MS = 30 * 1000;

// The "Upcoming meetings" panel of the employee dashboard.
//
// It reads the same meeting list as the My Meetings page (only the meetings
// I organized or am invited to) and keeps the ones that have not ended yet.
// On the left the very next meeting gets a dark spotlight card with a live
// countdown; on the right every meeting is listed, with tabs to narrow the
// list to Today, Tomorrow, This Week or This Month. Clicking a row opens the
// meeting, where I can accept or decline.
export function MyUpcomingMeetingsPanel() {
  const meetingsQuery = useMeetings();

  // The clock of the panel, in milliseconds.
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, CLOCK_TICK_MS);

    // Stop the clock when the dashboard is closed.
    return () => window.clearInterval(timer);
  }, []);

  const [activeTab, setActiveTab] = useState<TabValue>("all");

  // The meeting opened in the detail dialog.
  const [meetingToView, setMeetingToView] = useState<Meeting | null>(null);

  // The answer being sent (Accept / Decline), with its optional note.
  const [respondMove, setRespondMove] = useState<{
    meeting: Meeting;
    response: AttendeeAnswer;
    label: string;
  } | null>(null);

  const meetings = meetingsQuery.data || [];
  const meetingsAhead = buildMeetingsAhead(meetings, now);

  // --- Count everything in one walk over the list ---
  const tabCounts: Record<TabValue, number> = {
    all: meetingsAhead.length,
    today: 0,
    tomorrow: 0,
    this_week: 0,
    this_month: 0,
    later: 0,
  };
  let bookedMinutes = 0;
  let waitingForMyAnswer = 0;

  meetingsAhead.forEach((meeting) => {
    const timeframe = getMeetingTimeframe(meeting);
    tabCounts[timeframe] += 1;

    bookedMinutes += meeting.durationMinutes;

    if (meeting.myResponse === "invited") {
      waitingForMyAnswer += 1;
    }
  });

  // --- The spotlight: the first meeting I have not said no to ---
  let nextMeeting: Meeting | null = null;
  for (const meeting of meetingsAhead) {
    if (meeting.myResponse !== "declined") {
      nextMeeting = meeting;
      break;
    }
  }

  // --- The rows of the open tab ---
  let visibleMeetings = meetingsAhead;
  if (activeTab !== "all") {
    visibleMeetings = meetingsAhead.filter(
      (meeting) => getMeetingTimeframe(meeting) === activeTab
    );
  }

  // --- The tabs. "Later" only shows up when there is something in it. ---
  const tabs: { value: TabValue; label: string; count: number }[] = [
    { value: "all", label: "All", count: tabCounts.all },
  ];
  MEETING_TIMEFRAME_OPTIONS.forEach((option) => {
    const isEmptyLater =
      option.value === "later" && tabCounts.later === 0 && activeTab !== "later";

    if (!isEmptyLater) {
      tabs.push({
        value: option.value,
        label: option.label,
        count: tabCounts[option.value],
      });
    }
  });

  // Every answer first closes the detail dialog, then opens the small answer
  // dialog, so two dialogs are never open at the same time.
  function startRespond(meeting: Meeting, response: AttendeeAnswer, label: string) {
    setMeetingToView(null);
    setRespondMove({ meeting: meeting, response: response, label: label });
  }

  let summaryText = "Nothing scheduled";
  if (meetingsAhead.length > 0) {
    summaryText =
      meetingsAhead.length +
      (meetingsAhead.length === 1 ? " meeting" : " meetings") +
      " ahead · " +
      formatDuration(bookedMinutes) +
      " booked";
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-lg shadow-black/5">
      {/* --- Header --- */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className={cn("rounded-xl p-2", toneClasses.amber)}>
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-semibold leading-tight">Upcoming meetings</h2>
            <p className="text-xs text-muted-foreground">{summaryText}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {waitingForMyAnswer > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Hourglass className="h-3 w-3" />
              {waitingForMyAnswer} waiting for your reply
            </span>
          ) : null}

          <Button asChild variant="outline" size="sm">
            <Link to="/employee/my-meetings">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {/* --- Body --- */}
      {meetingsQuery.isLoading ? (
        <div className="grid gap-4 p-4 lg:grid-cols-5">
          <div className="h-80 animate-pulse rounded-2xl bg-muted/60 lg:col-span-2" />
          <div className="flex flex-col gap-2 lg:col-span-3">
            <div className="h-9 animate-pulse rounded-xl bg-muted/60" />
            <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
            <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
            <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
          </div>
        </div>
      ) : meetingsAhead.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
          <span className="mb-1 rounded-2xl bg-muted p-3 text-muted-foreground">
            <CalendarCheck className="h-6 w-6" />
          </span>
          <p className="font-medium">Your calendar is clear</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            No meeting is coming up. New invitations will show up here the
            moment they are sent.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-5">
          {/* Left: the spotlight. */}
          <div className="p-4 lg:col-span-2">
            {nextMeeting ? (
              <NextMeetingCard
                meeting={nextMeeting}
                now={now}
                onView={setMeetingToView}
                onRespond={startRespond}
              />
            ) : (
              // Every meeting ahead was declined, so there is nothing to
              // put in the spotlight.
              <div className="flex h-full min-h-40 items-center justify-center rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                You declined every meeting that is coming up.
              </div>
            )}
          </div>

          {/* Right: the tabs and the list. */}
          <div className="flex min-w-0 flex-col gap-3 border-t border-border/60 p-4 lg:col-span-3 lg:border-t-0 lg:border-l">
            {/* The tabs scroll sideways on a narrow phone. */}
            <div className="no-scrollbar overflow-x-auto">
              <div className="inline-flex gap-1 rounded-xl bg-muted/70 p-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.value;

                  return (
                    <button
                      key={tab.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveTab(tab.value)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                        isActive
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tab.value !== "all" ? (
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            TIMEFRAME_DOT_CLASS[tab.value]
                          )}
                        />
                      ) : null}
                      {tab.label}
                      <span
                        className={cn(
                          "min-w-5 rounded-md px-1 py-0.5 text-center text-[10px] tabular-nums",
                          isActive ? "bg-muted" : "bg-background/70"
                        )}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleMeetings.length === 0 ? (
              <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
                {EMPTY_TAB_TEXT[activeTab]}
              </p>
            ) : (
              // A long list scrolls inside the panel instead of stretching
              // the whole dashboard.
              <ul className="-mx-1 flex max-h-[26rem] flex-col gap-1 overflow-y-auto px-1">
                {visibleMeetings.map((meeting) => (
                  <li key={meeting._id}>
                    <MeetingRow
                      meeting={meeting}
                      now={now}
                      isNext={nextMeeting !== null && nextMeeting._id === meeting._id}
                      onView={setMeetingToView}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* --- Dialogs ---
          A meeting I organized opens read only here: its Edit, Reschedule and
          Cancel buttons live on the My Meetings page ("View all"), and an
          organizer has no invitation to answer anyway. */}
      <MeetingDetailDialog
        meeting={meetingToView}
        onClose={() => setMeetingToView(null)}
        readOnly={meetingToView !== null && meetingToView.canManage}
        onRespond={startRespond}
      />

      <MeetingRespondDialog
        meeting={respondMove ? respondMove.meeting : null}
        response={respondMove ? respondMove.response : null}
        actionLabel={respondMove ? respondMove.label : ""}
        onClose={() => setRespondMove(null)}
      />
    </section>
  );
}

// One meeting in the list: a small calendar leaf with the date, the title
// with its time and place, the faces of the people, the timeframe badge and
// my own answer.
function MeetingRow(props: {
  meeting: Meeting;
  now: number;
  isNext: boolean;
  onView: (meeting: Meeting) => void;
}) {
  const meeting = props.meeting;
  const timeframe = getMeetingTimeframe(meeting);
  const isHappeningNow = new Date(meeting.startAt).getTime() <= props.now;
  const isDeclined = meeting.myResponse === "declined";

  return (
    <button
      type="button"
      onClick={() => props.onView(meeting)}
      className={cn(
        "group flex w-full items-center gap-3 rounded-xl border px-2.5 py-2.5 text-left transition-colors",
        // The meeting in the spotlight keeps a faint outline here too, so
        // the eye can find it in the list.
        props.isNext
          ? "border-border/80 bg-muted/40"
          : "border-transparent hover:border-border/70 hover:bg-muted/40",
        isDeclined ? "opacity-60" : ""
      )}
    >
      <DateLeaf startAt={meeting.startAt} isToday={timeframe === "today"} />

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "truncate text-sm font-medium group-hover:text-primary",
              isDeclined ? "line-through decoration-muted-foreground/50" : ""
            )}
          >
            {meeting.title}
          </span>
          {isHappeningNow ? (
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Now
            </span>
          ) : null}
        </span>

        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="h-3 w-3" />
            {formatMeetingTime(meeting.startAt)} – {formatMeetingTime(meeting.endAt)}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1">
            {meeting.meetingType === "online" ? (
              <Video className="h-3 w-3 shrink-0" />
            ) : (
              <MapPin className="h-3 w-3 shrink-0" />
            )}
            <span className="max-w-40 truncate">{getMeetingPlaceText(meeting)}</span>
          </span>
        </span>
      </span>

      {/* The faces take room, so a phone only gets them from "sm" up. */}
      <span className="hidden shrink-0 sm:block">
        <AttendeeAvatars attendees={meeting.attendees} max={3} />
      </span>

      <span className="flex w-24 shrink-0 flex-col items-end gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
            TIMEFRAME_BADGE_CLASS[timeframe]
          )}
        >
          {getMeetingTimeframeLabel(timeframe)}
        </span>
        <MyAnswer response={meeting.myResponse} />
      </span>
    </button>
  );
}

// The little calendar leaf on the left of a row: the weekday, the day number
// and the month. Today's leaf is tinted with the main colour.
function DateLeaf(props: { startAt: string; isToday: boolean }) {
  const date = new Date(props.startAt);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const month = date.toLocaleDateString("en-GB", { month: "short" });

  return (
    <span
      className={cn(
        "flex w-12 shrink-0 flex-col items-center rounded-xl border py-1.5 leading-none",
        props.isToday
          ? "border-primary/30 bg-primary/10 text-primary"
          : "border-border/70 bg-background"
      )}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
        {weekday}
      </span>
      <span className="mt-1 text-lg font-semibold tabular-nums">{date.getDate()}</span>
      <span
        className={cn(
          "mt-0.5 text-[10px]",
          props.isToday ? "text-primary/80" : "text-muted-foreground"
        )}
      >
        {month}
      </span>
    </span>
  );
}

// My own answer to the invitation, as a small icon and word. null means I am
// not invited, which on my own list means I organized the meeting.
function MyAnswer(props: { response: AttendeeResponse | null }) {
  if (props.response === "invited") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
        <Hourglass className="h-3 w-3" />
        Reply needed
      </span>
    );
  }
  if (props.response === "accepted") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3 w-3" />
        Going
      </span>
    );
  }
  if (props.response === "attended") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
        <UserCheck className="h-3 w-3" />
        Attended
      </span>
    );
  }
  if (props.response === "declined") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
        <XCircle className="h-3 w-3" />
        Declined
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
      <UserCog className="h-3 w-3" />
      Organizer
    </span>
  );
}
