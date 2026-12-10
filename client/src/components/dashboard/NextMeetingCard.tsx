import { CalendarClock, MapPin, Video, ThumbsUp, ThumbsDown, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AttendeeAvatars } from "@/components/meetings/AttendeeAvatars";
import { cn } from "@/lib/utils";
import {
  formatMeetingDay,
  formatMeetingTime,
  formatDuration,
  getMeetingTimeframe,
  getMeetingTimeframeLabel,
  getMeetingJoinLink,
  getMeetingPlaceText,
} from "@/types/meeting.types";
import type { Meeting, AttendeeAnswer } from "@/types/meeting.types";

// A length of time in a short, friendly form, for the big countdown.
// 25 minutes -> "25 min", 135 minutes -> "2h 15m", 3 days 4 hours -> "3d 4h".
function formatCountdown(milliseconds: number) {
  // Rounded up, so the last minute reads "1 min" and not "0 min".
  const totalMinutes = Math.ceil(milliseconds / (60 * 1000));

  if (totalMinutes <= 0) {
    return "now";
  }
  if (totalMinutes < 60) {
    return totalMinutes + " min";
  }

  const totalHours = Math.floor(totalMinutes / 60);
  if (totalHours < 24) {
    const restMinutes = totalMinutes % 60;
    if (restMinutes === 0) {
      return totalHours + "h";
    }
    return totalHours + "h " + restMinutes + "m";
  }

  const days = Math.floor(totalHours / 24);
  const restHours = totalHours % 24;
  if (restHours === 0) {
    return days === 1 ? "1 day" : days + " days";
  }
  return days + "d " + restHours + "h";
}

// The spotlight of the "Upcoming meetings" panel: the one meeting the
// employee has to think about next.
//
// It is drawn on the same dark "ink" surface as the sidebar, so it stands
// apart from every white card on the page without needing a loud colour.
// The big line counts down to the start ("Starts in 2h 15m"); once the
// meeting is running it counts down to the end and a thin line fills up as
// the time passes. now comes from the panel, which moves it every 30 seconds.
export function NextMeetingCard(props: {
  meeting: Meeting;
  now: number;
  onView: (meeting: Meeting) => void;
  onRespond: (meeting: Meeting, response: AttendeeAnswer, label: string) => void;
}) {
  const meeting = props.meeting;

  const startTime = new Date(meeting.startAt).getTime();
  const endTime = new Date(meeting.endAt).getTime();

  // "Happening now" goes by the clock: the start time has passed and the end
  // time has not (the panel already dropped the meetings that ended).
  const isHappeningNow = startTime <= props.now;

  // How much of a running meeting is over, from 0 to 100.
  let progressPercent = 0;
  if (isHappeningNow && endTime > startTime) {
    progressPercent = Math.round(
      ((props.now - startTime) / (endTime - startTime)) * 100
    );
    if (progressPercent > 100) {
      progressPercent = 100;
    }
  }

  let countdownLabel = "Starts in";
  let countdownValue = formatCountdown(startTime - props.now);
  if (isHappeningNow) {
    countdownLabel = "Ends in";
    countdownValue = formatCountdown(endTime - props.now);
  }

  const timeframeLabel = getMeetingTimeframeLabel(getMeetingTimeframe(meeting));
  const joinLink = getMeetingJoinLink(meeting);

  const organizerName =
    meeting.organizedByType === "organization"
      ? "the organization"
      : meeting.organizedByEmployee?.name || "a manager";

  // Accept / Decline are only offered while my answer is still open.
  const needsMyAnswer = meeting.myResponse === "invited";

  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-2xl bg-sidebar p-5 text-sidebar-foreground shadow-xl shadow-black/10">
      {/* A faint dot grid that fades out downwards, the same texture as the
          top of the sidebar. Only decoration. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      {/* --- Top line: "Next up" or "Happening now", and the time badge --- */}
      <div className="relative flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/70">
          {/* A small dot. It pulses green while the meeting is running. */}
          <span className="relative flex h-2 w-2">
            {isHappeningNow ? (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            ) : null}
            <span
              className={cn(
                "relative inline-flex h-2 w-2 rounded-full",
                isHappeningNow ? "bg-emerald-400" : "bg-sidebar-primary"
              )}
            />
          </span>
          {isHappeningNow ? "Happening now" : "Next up"}
        </span>

        <span className="rounded-full border border-white/10 bg-white/10 px-2.5 py-0.5 text-xs font-medium">
          {timeframeLabel}
        </span>
      </div>

      {/* --- The countdown --- */}
      <div className="relative mt-6">
        <p className="text-xs text-sidebar-foreground/60">{countdownLabel}</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">
          {countdownValue}
        </p>
      </div>

      {/* --- What and when --- */}
      <h3 className="relative mt-5 line-clamp-2 text-lg font-semibold leading-snug">
        {meeting.title}
      </h3>

      <div className="relative mt-2 flex flex-col gap-1.5 text-sm text-sidebar-foreground/75">
        <span className="inline-flex items-center gap-2">
          <CalendarClock className="h-4 w-4 shrink-0 text-sidebar-foreground/50" />
          {formatMeetingDay(meeting.startAt)} · {formatMeetingTime(meeting.startAt)} –{" "}
          {formatMeetingTime(meeting.endAt)}
        </span>
        <span className="inline-flex min-w-0 items-center gap-2">
          {meeting.meetingType === "online" ? (
            <Video className="h-4 w-4 shrink-0 text-sidebar-foreground/50" />
          ) : (
            <MapPin className="h-4 w-4 shrink-0 text-sidebar-foreground/50" />
          )}
          <span className="truncate">
            {getMeetingPlaceText(meeting)} · {formatDuration(meeting.durationMinutes)}
          </span>
        </span>
      </div>

      {/* --- How far a running meeting has got --- */}
      {isHappeningNow ? (
        <div className="relative mt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-400 transition-[width] duration-700"
              style={{ width: progressPercent + "%" }}
            />
          </div>
          <p className="mt-1.5 text-xs tabular-nums text-sidebar-foreground/60">
            {progressPercent}% of the meeting is over
          </p>
        </div>
      ) : null}

      {/* --- Bottom: the people, then the buttons. mt-auto pushes this part
          to the bottom of the card, whatever the height of the list next to
          it. --- */}
      <div className="relative mt-auto pt-6">
        <div className="flex items-center gap-3 border-t border-white/10 pt-4">
          <AttendeeAvatars attendees={meeting.attendees} max={4} onDark />
          <span className="min-w-0 truncate text-xs text-sidebar-foreground/60">
            Scheduled by {organizerName}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {needsMyAnswer ? (
            <>
              <Button
                size="sm"
                className="bg-white text-slate-900 hover:bg-white/90"
                onClick={() => props.onRespond(meeting, "accepted", "Accept")}
              >
                <ThumbsUp className="h-4 w-4" />
                Accept
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="bg-white/10 text-sidebar-foreground hover:bg-white/20 hover:text-sidebar-foreground"
                onClick={() => props.onRespond(meeting, "declined", "Decline")}
              >
                <ThumbsDown className="h-4 w-4" />
                Decline
              </Button>
            </>
          ) : null}

          {joinLink !== "" ? (
            <Button
              asChild
              size="sm"
              className="bg-emerald-500 text-white hover:bg-emerald-500/90"
            >
              <a href={joinLink} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" />
                Join
              </a>
            </Button>
          ) : null}

          <Button
            size="sm"
            variant="ghost"
            className="text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground"
            onClick={() => props.onView(meeting)}
          >
            Details
          </Button>
        </div>
      </div>
    </div>
  );
}
