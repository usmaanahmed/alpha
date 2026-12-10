import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MeetingTypeChart } from "@/components/meetings/MeetingTypeChart";
import { MeetingDepartmentChart } from "@/components/meetings/MeetingDepartmentChart";
import { MeetingTypeIcon } from "@/components/meetings/MeetingTypeIcon";
import { useMeetingTypes } from "@/hooks/useMeetingTypes";
import { MeetingAnalyticsHero } from "@/components/meetings/MeetingAnalyticsHero";
import { MeetingStatusRing } from "@/components/meetings/MeetingStatusRing";
import { MeetingResponseRing } from "@/components/meetings/MeetingResponseRing";
import { MeetingLoadChart } from "@/components/meetings/MeetingLoadChart";
import { MeetingTimeHeatmap } from "@/components/meetings/MeetingTimeHeatmap";
import { MeetingDurationChart } from "@/components/meetings/MeetingDurationChart";
import { MeetingPeopleChart } from "@/components/meetings/MeetingPeopleChart";
import { MeetingOrganizerChart } from "@/components/meetings/MeetingOrganizerChart";
import { MeetingMissedChart } from "@/components/meetings/MeetingMissedChart";
import { MeetingFollowUpTile } from "@/components/meetings/MeetingFollowUpTile";
import { MeetingAttentionPanel } from "@/components/meetings/MeetingAttentionPanel";
import { UpcomingMeetings } from "@/components/meetings/UpcomingMeetings";
import { TILE, TileSkeleton } from "@/components/meetings/MeetingTile";
import {
  buildHeadline,
  filterByCategory,
  filterByDepartment,
  listDepartments,
  NO_TYPE_KEY,
} from "@/components/meetings/meetingAnalytics";
import { useMeetings } from "@/hooks/useMeetings";
import { useAuth } from "@/context/AuthContext";
import { getModuleBase } from "@/types/auth.types";

// The meeting dashboard: the whole meeting module read back as analytics.
//
// Two filters sit above the tiles: a meeting type and a department. They cut
// every tile of the page, so "client calls of the sales team" is one click
// away. The two tiles that SHOW the types and the departments are the one
// exception: each ignores its own filter, otherwise the type tile would be
// left with a single bar the moment a type is chosen.
//
// Eleven tiles, and each one answers a different question about the same list
// of meetings:
//
//   the banner   — what is next, and what today and the week already cost
//   two rings    — where the meetings stand, and how invitations are answered
//   the bars     — how busy the diary has been, week by week or month by month
//   the heat map — which day and which hours of the week get eaten
//   the lengths  — how long meetings run, in the room and on the screen
//   two more bars— who sits in them, and who calls them
//   the meters   — agenda, minutes and follow-up: are they run properly
//   the panel    — what is waiting on somebody right now
//   the diary    — the days ahead, and what each one already costs
//
// Every one of those numbers is worked out on the React side, in
// components/meetings/meetingAnalytics.ts, from the one meeting list the
// module already loads. So this page adds no endpoint, and it can never
// disagree with the meetings board: both read the same query.
export function MeetingDashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const meetingsQuery = useMeetings();

  const allMeetings = meetingsQuery.data || [];
  const meetingTypesQuery = useMeetingTypes();
  const meetingTypes = meetingTypesQuery.data || [];

  // "" means "every type" / "every department".
  const [categoryKey, setCategoryKey] = useState("");
  const [departmentKey, setDepartmentKey] = useState("");

  // Three versions of the list:
  // - the type tile ignores the type filter, but follows the department,
  // - the department tile ignores the department filter, but follows the type,
  // - every other tile follows both.
  const forTypeTile = filterByDepartment(allMeetings, departmentKey);
  const forDepartmentTile = filterByCategory(allMeetings, categoryKey);
  const meetings = filterByCategory(forTypeTile, categoryKey);

  const departments = listDepartments(allMeetings);
  const isFiltered = categoryKey !== "" || departmentKey !== "";
  const headline = buildHeadline(meetings);

  // The organization account and an employee with the meeting permissions
  // open this very same page under a different address, so the path to the
  // board has to be built and not written by hand.
  const meetingsPath = getModuleBase(user?.role) + "/meetings";

  // The dashboard only reads. Clicking anything sends the user to the
  // meetings board, where every action lives.
  function openMeetings() {
    navigate(meetingsPath);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <MeetingAnalyticsHero headline={headline} meetingsPath={meetingsPath} />

      {/* The two filters of the page. */}
      {allMeetings.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={categoryKey === "" ? "all" : categoryKey}
            onValueChange={(value) => setCategoryKey(value === "all" ? "" : value)}
          >
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All meeting types</SelectItem>
              {meetingTypes.map((type) => (
                <SelectItem key={type._id} value={type._id}>
                  <span className="flex items-center gap-2">
                    <MeetingTypeIcon icon={type.icon} color={type.color} />
                    {type.name}
                  </span>
                </SelectItem>
              ))}
              <SelectItem value={NO_TYPE_KEY}>No type</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={departmentKey === "" ? "all" : departmentKey}
            onValueChange={(value) => setDepartmentKey(value === "all" ? "" : value)}
          >
            <SelectTrigger className="w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isFiltered ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setCategoryKey("");
                setDepartmentKey("");
              }}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : null}

      {meetingsQuery.isLoading ? (
        <LoadingTiles />
      ) : allMeetings.length === 0 ? (
        <EmptyState meetingsPath={meetingsPath} />
      ) : meetings.length === 0 ? (
        <div className={TILE}>
          <p className="py-10 text-center text-sm text-muted-foreground">
            No meeting matches these filters.
          </p>
        </div>
      ) : (
        <>
          {/* Where everything stands: the meetings themselves, and the
              invitations that were sent for them. */}
          <div className="grid gap-4 lg:grid-cols-2">
            <MeetingStatusRing meetings={meetings} />
            <MeetingResponseRing meetings={meetings} />
          </div>

          {/* The two new cuts: by meeting type, and by department. */}
          <div className="grid gap-4 lg:grid-cols-2">
            <MeetingTypeChart meetings={forTypeTile} />
            <MeetingDepartmentChart meetings={forDepartmentTile} />
          </div>

          {/* How the load has moved over time, and what is still to come. */}
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <MeetingLoadChart meetings={meetings} />
            </div>
            <UpcomingMeetings meetings={meetings} onView={openMeetings} />
          </div>

          {/* Which hours of the week the meetings really eat. */}
          <MeetingTimeHeatmap meetings={meetings} />

          {/* What is wrong right now, how long meetings run, and whether
              they are actually run properly. */}
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <MeetingAttentionPanel meetings={meetings} onOpen={openMeetings} />
            <MeetingDurationChart meetings={meetings} />
            <MeetingFollowUpTile meetings={meetings} />
          </div>

          {/* The two sides of every meeting: the people in the room, and the
              person who put them there. */}
          <div className="grid gap-4 lg:grid-cols-2">
            <MeetingPeopleChart meetings={meetings} />
            <MeetingOrganizerChart meetings={meetings} />
          </div>

          {/* Who was marked as missing from the meetings they were invited to. */}
          <MeetingMissedChart meetings={meetings} />
        </>
      )}
    </div>
  );
}

// Grey tiles in the shape of the real ones, so the page does not jump when
// the meetings arrive from the server.
function LoadingTiles() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <TileSkeleton />
        <TileSkeleton />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <TileSkeleton className="h-96 xl:col-span-2" />
        <TileSkeleton className="h-96" />
      </div>
      <TileSkeleton className="h-80" />
    </div>
  );
}

// A workspace that has never scheduled a meeting would only see nine empty
// tiles, which says nothing. It gets one line and the way to start instead.
function EmptyState(props: { meetingsPath: string }) {
  return (
    <div className={TILE}>
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
          <CalendarPlus className="h-6 w-6" />
        </span>
        <p className="text-lg font-semibold tracking-tight">
          There is nothing to analyse yet
        </p>
        <p className="max-w-md text-sm text-muted-foreground">
          The charts on this page are built from your meetings. Schedule the
          first one and this dashboard fills itself in.
        </p>
        <Button asChild className="mt-1">
          <Link to={props.meetingsPath}>Schedule a meeting</Link>
        </Button>
      </div>
    </div>
  );
}
