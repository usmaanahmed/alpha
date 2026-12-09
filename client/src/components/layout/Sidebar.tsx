import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import {
  Building2,
  ChevronDown,
  CornerDownLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "@/components/common/Avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { buildMenuGroups, findActiveGroup } from "./menu";
import type { MenuGroup } from "./menu";

// The keyboard shortcut hint for collapsing the rail. Mac users press
// Cmd + B, everyone else Ctrl + B.
const isMac =
  typeof navigator !== "undefined" && navigator.userAgent.includes("Mac");
const COLLAPSE_SHORTCUT = isMac ? "⌘B" : "Ctrl+B";

// How long the rail and everything in it take to move, and the curve they
// follow (it starts fast and settles in softly, like a drawer sliding shut).
// Every moving part uses these, so the rail always moves as one piece.
const MOTION = "duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]";

// Where the gliding hover highlight is, measured inside the nav.
interface HoverBox {
  top: number;
  height: number;
  visible: boolean;
  // True when the highlight should slide from where it was. False when it
  // just appeared, so it pops in at the right row instead of flying in
  // from an old spot.
  glide: boolean;
}

const HIDDEN_HOVER_BOX: HoverBox = {
  top: 0,
  height: 0,
  visible: false,
  glide: false,
};

// The look of every tooltip of the rail: the same deep ink as the panel,
// with a hairline border so it still stands out where it overlaps it.
const RAIL_TOOLTIP_CLASS =
  "border border-sidebar-border bg-sidebar px-3 py-2 text-sidebar-foreground shadow-xl shadow-black/20";

// A tooltip that only opens when "show" is true.
//
// The sidebar only needs tooltips in its slim icon-only shape, where the
// labels are hidden. We still always draw the same elements in both shapes
// (only the "open" state is blocked), because swapping the elements would
// make React rebuild the link inside — and a rebuilt search box loses the
// text cursor in the middle of the expand animation.
function RailTooltip(props: {
  show: boolean;
  label: string;
  // An optional second, quieter line under the label.
  hint?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip open={props.show && open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>{props.children}</TooltipTrigger>
      <TooltipContent
        side="right"
        sideOffset={16}
        className={RAIL_TOOLTIP_CLASS}
        arrowClassName="fill-sidebar"
      >
        <p className="text-[0.8rem] font-medium leading-tight">{props.label}</p>
        {props.hint ? (
          <p className="mt-0.5 text-[0.68rem] leading-tight text-sidebar-foreground/50">
            {props.hint}
          </p>
        ) : null}
      </TooltipContent>
    </Tooltip>
  );
}

// Draws a link label with the part that matches the search highlighted.
// "Payroll" searched with "pay" -> [Pay]roll.
function HighlightedLabel(props: { text: string; search: string }) {
  if (props.search === "") {
    return <>{props.text}</>;
  }

  const start = props.text.toLowerCase().indexOf(props.search);

  // The match may be on the group name instead of the link itself.
  if (start === -1) {
    return <>{props.text}</>;
  }

  const end = start + props.search.length;

  return (
    <>
      {props.text.slice(0, start)}
      <mark className="rounded-[3px] bg-sidebar-primary/30 text-sidebar-foreground">
        {props.text.slice(start, end)}
      </mark>
      {props.text.slice(end)}
    </>
  );
}

// Keep only the links that match the search. A link matches when its own
// name or the name of its group contains the searched text. Groups left
// without any link are dropped.
function filterMenuGroups(groups: MenuGroup[], search: string): MenuGroup[] {
  if (search === "") {
    return groups;
  }

  const result: MenuGroup[] = [];

  for (const group of groups) {
    const groupMatches = group.label.toLowerCase().includes(search);

    const matchingItems = group.items.filter((item) => {
      return groupMatches || item.label.toLowerCase().includes(search);
    });

    if (matchingItems.length > 0) {
      result.push({ ...group, items: matchingItems });
    }
  }

  return result;
}

// The navigation rail on the left: a deep "ink" panel next to the light page.
//
// It has two shapes, and the screen size decides which one you see:
//
// - From "md" up it is a floating panel next to the page. It can be
//   collapsed to a slim strip of icons with the button in its header, by
//   clicking the logo of the slim strip, or with Ctrl + B. In the slim strip
//   every icon shows an animated tooltip with its name.
// - Below "md" it becomes a drawer that slides in over the page when the
//   menu button on the topbar is pressed.
//
// The touches that give it its character:
//
// - A search box that filters the menu as you type ("/" jumps into it,
//   Enter opens the first result, Esc clears it).
// - ONE hover highlight for the whole menu that glides from row to row as
//   the mouse moves, instead of every row lighting up on its own.
// - The active link carries a small glowing marker on the very edge.
// - A faint dot grid behind the header, fading down into the panel.
//
// How the collapse stays smooth: the icons NEVER move. Every icon (logo,
// search, links, avatar) sits at the same distance from the left edge in
// both shapes, exactly in the middle of the slim strip. Collapsing only
// makes the rail narrower, and the labels fade while the edge slides over
// them. Nothing is added or removed, so nothing jumps.
export function Sidebar(props: {
  // True while the drawer is open on a small screen. It has no effect from
  // "md" up, where the rail is always on the screen.
  isMobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ---------------------------------------------------------------------
  // Collapsed or expanded
  // ---------------------------------------------------------------------
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("sidebar-collapsed") === "true"
  );

  // Remember the choice between reloads.
  useEffect(() => {
    localStorage.setItem("sidebar-collapsed", String(collapsed));
  }, [collapsed]);

  // The slim icon strip is a desktop idea: the drawer on a phone is always
  // wide enough for the labels, so while it is open we show them.
  const isCollapsed = collapsed && !props.isMobileOpen;

  // ---------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const isSearching = search !== "";

  // ---------------------------------------------------------------------
  // The gliding hover highlight
  // ---------------------------------------------------------------------
  const [hoverBox, setHoverBox] = useState<HoverBox>(HIDDEN_HOVER_BOX);

  // Move the highlight onto one link. We measure the link and the nav on the
  // screen and take the difference, plus however far the nav is scrolled,
  // because the highlight lives inside the nav and scrolls along with it.
  function moveHoverTo(element: HTMLElement) {
    const nav = navRef.current;
    if (!nav) {
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    setHoverBox({
      top: elementRect.top - navRect.top + nav.scrollTop,
      height: elementRect.height,
      visible: true,
      // Only slide when it was already showing somewhere.
      glide: hoverBox.visible,
    });
  }

  function hideHover() {
    setHoverBox(HIDDEN_HOVER_BOX);
  }

  // Anything that moves the rows around (collapsing, folding a group,
  // typing a search) hides the highlight, because its spot is now wrong.
  // The next row the mouse touches places it again.
  function collapseRail() {
    setCollapsed(true);
    setQuery("");
    hideHover();
  }

  function expandRail() {
    setCollapsed(false);
    hideHover();
  }

  // ---------------------------------------------------------------------
  // Keyboard shortcuts
  // ---------------------------------------------------------------------
  // Ctrl + B (Cmd + B on a Mac) collapses and expands the rail.
  // "/" jumps into the search box.
  // Both are ignored while the person is typing in a text box.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable;

      if (isTyping) {
        return;
      }

      const isCollapseShortcut =
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b";

      if (isCollapseShortcut) {
        event.preventDefault();
        setCollapsed((current) => !current);
        setQuery("");
        setHoverBox(HIDDEN_HOVER_BOX);
        return;
      }

      // The search box is only on the screen from "md" up (on a phone the
      // drawer is closed), so "/" only works there.
      const isDesktop = window.matchMedia("(min-width: 768px)").matches;

      if (event.key === "/" && isDesktop) {
        event.preventDefault();
        // Focusing the box also expands a collapsed rail (see onFocus below).
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ---------------------------------------------------------------------
  // Mobile drawer: lock the page behind it
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!props.isMobileOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [props.isMobileOpen]);

  // ---------------------------------------------------------------------
  // Folded groups
  // ---------------------------------------------------------------------
  // We store the *closed* ones, so by default (empty list) every group
  // starts open.
  const [closedGroups, setClosedGroups] = useState<string[]>(() => {
    const saved = localStorage.getItem("sidebar-closed-groups");
    if (saved) {
      return JSON.parse(saved);
    }
    return [];
  });

  function toggleGroup(label: string) {
    let next: string[];
    if (closedGroups.includes(label)) {
      // It was closed, so open it (remove it from the closed list).
      next = closedGroups.filter((group) => group !== label);
    } else {
      // It was open, so close it (add it to the closed list).
      next = [...closedGroups, label];
    }
    setClosedGroups(next);
    localStorage.setItem("sidebar-closed-groups", JSON.stringify(next));
    hideHover();
  }

  // ---------------------------------------------------------------------
  // What to draw
  // ---------------------------------------------------------------------
  const menuGroups = buildMenuGroups(user);
  const activeGroup = findActiveGroup(menuGroups, location.pathname);
  const visibleGroups = filterMenuGroups(menuGroups, search);

  // While searching, Enter opens the first result. We remember its address
  // here so the row can also show a small "Enter" hint.
  let firstResultPath = "";
  if (isSearching && visibleGroups.length > 0) {
    firstResultPath = visibleGroups[0].items[0].to;
  }

  // Picking a link: clear the search and shut the drawer on a phone.
  function handleLinkClick() {
    setQuery("");
    props.onMobileClose();
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" && firstResultPath !== "") {
      navigate(firstResultPath);
      setQuery("");
      event.currentTarget.blur();
      props.onMobileClose();
    }

    if (event.key === "Escape") {
      setQuery("");
      event.currentTarget.blur();
    }
  }

  // A friendly label for the role, shown under the name at the bottom.
  let roleLabel = "Organization";

  if (user?.role === "saas_owner") {
    roleLabel = "SaaS Owner";
  }

  if (user?.role === "employee") {
    roleLabel = user.roleName || "Employee";
  }

  // The second line under the product name.
  let workspaceLabel = "Workspace";

  if (user?.role === "saas_owner") {
    workspaceLabel = "Platform";
  }

  if (user?.organizationName) {
    workspaceLabel = user.organizationName;
  }

  // Labels fade out quickly when the rail closes, and fade in a moment after
  // it starts opening, so they never show up squashed against the edge.
  const labelFade = isCollapsed
    ? "opacity-0 duration-150"
    : "opacity-100 delay-75 duration-300";

  return (
    // "skipDelayDuration" keeps the tooltips instant while the mouse glides
    // from one icon to the next, instead of waiting again for each one.
    <TooltipProvider delayDuration={120} skipDelayDuration={400}>
      {/* The dark sheet behind the drawer on a small screen. */}
      {props.isMobileOpen ? (
        <div
          onClick={props.onMobileClose}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] duration-200 animate-in fade-in-0 md:hidden"
        />
      ) : null}

      <aside
        className={cn(
          // The material: the deep ink surface of the sidebar tokens.
          "flex w-72 shrink-0 flex-col overflow-hidden border border-sidebar-border bg-sidebar text-sidebar-foreground",
          // Small screens: a drawer parked off-screen to the left.
          "fixed inset-y-0 left-0 z-50 h-screen transition-[transform,width]",
          MOTION,
          props.isMobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full",
          // From "md" up: a floating panel in the page whose height is the
          // screen minus the padding the layout puts above and below it.
          "md:sticky md:z-30 md:translate-x-0 md:rounded-2xl md:shadow-xl md:shadow-black/10",
          "md:top-4 md:h-[calc(100vh-2rem)] lg:top-6 lg:h-[calc(100vh-3rem)]",
          // 62px is the exact width that puts every icon in the middle of
          // the slim strip (see the note above the component).
          collapsed ? "md:w-[62px]" : "md:w-[17rem]"
        )}
      >
        {/* A faint dot grid behind the header that fades out downwards. It
            is pure decoration, so the mouse goes straight through it. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />

        {/* ------------------------------------------------------------ */}
        {/* Header: logo, product name, collapse button                  */}
        {/* ------------------------------------------------------------ */}
        <div className="relative flex h-16 shrink-0 items-center gap-3 px-3.5">
          {/* The logo. In the slim strip it doubles as the "expand" button:
              pointing at it swaps the logo for an "open panel" icon. */}
          <RailTooltip
            show={isCollapsed}
            label="Expand sidebar"
            hint={COLLAPSE_SHORTCUT}
          >
            <button
              type="button"
              onClick={expandRail}
              tabIndex={isCollapsed ? 0 : -1}
              aria-label="Expand sidebar"
              className={cn(
                "group/logo relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-black/20 inset-ring-1 inset-ring-white/15 transition-colors",
                isCollapsed
                  ? "cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  : "pointer-events-none"
              )}
            >
              <Building2
                className={cn(
                  "h-4 w-4 transition-all duration-200",
                  isCollapsed &&
                    "group-hover/logo:scale-50 group-hover/logo:opacity-0"
                )}
              />
              <PanelLeftOpen
                className={cn(
                  "absolute h-4 w-4 scale-50 opacity-0 transition-all duration-200",
                  isCollapsed &&
                    "group-hover/logo:scale-100 group-hover/logo:opacity-100"
                )}
              />
            </button>
          </RailTooltip>

          <div className={cn("min-w-0 flex-1 transition-opacity", labelFade)}>
            <p className="truncate text-sm font-semibold leading-tight tracking-tight">
              Alpha Evolution
            </p>
            <p className="truncate text-xs leading-tight text-sidebar-foreground/50">
              {workspaceLabel}
            </p>
          </div>

          {/* Collapse button, desktop only. In the slim strip it is pushed
              out of sight, so we also take it out of the tab order. */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={collapseRail}
                tabIndex={isCollapsed ? -1 : 0}
                aria-label="Collapse sidebar"
                className={cn(
                  "hidden h-8 w-8 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/50 transition-all hover:bg-sidebar-accent hover:text-sidebar-foreground active:scale-90 md:flex",
                  labelFade
                )}
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="right"
              sideOffset={16}
              className={RAIL_TOOLTIP_CLASS}
              arrowClassName="fill-sidebar"
            >
              <p className="text-[0.8rem] font-medium leading-tight">
                Collapse sidebar
              </p>
              <p className="mt-0.5 text-[0.68rem] leading-tight text-sidebar-foreground/50">
                {COLLAPSE_SHORTCUT}
              </p>
            </TooltipContent>
          </Tooltip>

          {/* Close button for the drawer on a small screen. */}
          <button
            type="button"
            onClick={props.onMobileClose}
            aria-label="Close menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Search                                                       */}
        {/* ------------------------------------------------------------ */}
        <div className="relative shrink-0 px-3 pb-2">
          <RailTooltip show={isCollapsed} label="Search" hint="Press /">
            {/* A <label> around the input: clicking anywhere on the box,
                even on the icon, puts the cursor in the input. */}
            <label
              className={cn(
                "relative flex h-9 cursor-text items-center rounded-lg border border-sidebar-border bg-sidebar-accent/50 transition-colors duration-200",
                "hover:border-sidebar-foreground/15 hover:bg-sidebar-accent",
                "focus-within:border-sidebar-primary/60 focus-within:bg-sidebar-accent focus-within:ring-2 focus-within:ring-sidebar-primary/20"
              )}
            >
              <Search className="pointer-events-none absolute left-[9px] h-4 w-4 text-sidebar-foreground/50" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  hideHover();
                }}
                onKeyDown={handleSearchKeyDown}
                // Clicking the search icon of the slim strip opens the rail,
                // so there is room to type.
                onFocus={() => {
                  if (isCollapsed) {
                    expandRail();
                  }
                }}
                placeholder="Search menu..."
                aria-label="Search menu"
                className={cn(
                  "h-full w-full min-w-0 bg-transparent pl-8 pr-9 text-sm text-sidebar-foreground outline-none placeholder:text-sidebar-foreground/40 transition-opacity",
                  labelFade
                )}
              />

              {/* Right side of the box: a clear button while searching, a
                  "/" key hint otherwise. */}
              {query !== "" ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-md text-sidebar-foreground/50 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd
                  className={cn(
                    "pointer-events-none absolute right-2 hidden h-5 min-w-5 items-center justify-center rounded border border-sidebar-border bg-sidebar px-1 font-sans text-[0.65rem] font-medium text-sidebar-foreground/50 transition-opacity md:flex",
                    labelFade
                  )}
                >
                  /
                </kbd>
              )}
            </label>
          </RailTooltip>
        </div>

        {/* ------------------------------------------------------------ */}
        {/* Navigation                                                   */}
        {/* ------------------------------------------------------------ */}
        <nav
          ref={navRef}
          onMouseLeave={hideHover}
          // The mask softly fades the rows out at the top and bottom edge
          // while the list is scrolled, instead of cutting them off.
          className="no-scrollbar relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-3 [mask-image:linear-gradient(to_bottom,transparent,black_12px,black_calc(100%_-_20px),transparent)]"
        >
          {/* The ONE hover highlight of the whole menu. It sits behind the
              links and slides to whichever row the mouse is on. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-x-3 rounded-lg bg-sidebar-accent",
              hoverBox.glide
                ? "transition-[top,height,opacity] duration-200 ease-out"
                : "transition-opacity duration-150",
              hoverBox.visible ? "opacity-100" : "opacity-0"
            )}
            style={{ top: hoverBox.top, height: hoverBox.height }}
          />

          {/* Nothing found for the search. */}
          {isSearching && visibleGroups.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-2 py-10 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-sidebar-border bg-sidebar-accent">
                <Search className="h-4 w-4 text-sidebar-foreground/50" />
              </span>
              <p className="text-sm font-medium">No pages found</p>
              <p className="text-xs text-sidebar-foreground/50">
                Nothing matches &ldquo;{query.trim()}&rdquo;
              </p>
            </div>
          ) : null}

          {visibleGroups.map((group, groupIndex) => {
            // A group is open unless it is in the "closed" list. While
            // searching every group is open, so all results are visible.
            const isOpen = isSearching || !closedGroups.includes(group.label);
            // True when the page we are on lives inside this group.
            const isActiveGroup = activeGroup?.label === group.label;
            // The slim strip has no headings to unfold a group with, so
            // there every group shows all of its links.
            const showItems = isCollapsed || isOpen;
            const isFirstGroup = groupIndex === 0;

            return (
              <div key={group.label} className="flex flex-col">
                {/* In the slim strip the headings are gone, so a short line
                    separates the groups instead. */}
                {!isFirstGroup ? (
                  <div
                    className={cn(
                      "mx-2.5 h-px shrink-0 bg-sidebar-border transition-all",
                      MOTION,
                      isCollapsed ? "my-2 opacity-100" : "my-0 opacity-0"
                    )}
                  />
                ) : null}

                {/* The group heading. It folds to no height in the slim
                    strip. (The "grid-rows" trick: a one-row grid whose row
                    animates from "1fr", as tall as its content, to "0fr", no
                    height. A plain "height: auto" cannot animate.) */}
                <div
                  className={cn(
                    "grid transition-[grid-template-rows,opacity]",
                    MOTION,
                    isCollapsed
                      ? "grid-rows-[0fr] opacity-0"
                      : "grid-rows-[1fr] opacity-100"
                  )}
                >
                  <div className="overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.label)}
                      onMouseEnter={hideHover}
                      aria-expanded={isOpen}
                      tabIndex={isCollapsed ? -1 : 0}
                      className={cn(
                        "group/heading flex h-7 w-full items-center gap-3 rounded-md px-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring/50",
                        !isFirstGroup && "mt-4",
                        isActiveGroup
                          ? "text-sidebar-foreground/80"
                          : "text-sidebar-foreground/40 hover:text-sidebar-foreground/75"
                      )}
                    >
                      {/* The group's icon, small and in the same column as
                          the link icons below it. */}
                      <span
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center [&>svg]:h-3.5 [&>svg]:w-3.5",
                          isActiveGroup && "text-sidebar-primary"
                        )}
                      >
                        {group.icon}
                      </span>

                      <span className="truncate text-[0.68rem] font-semibold uppercase tracking-[0.1em]">
                        {group.label}
                      </span>

                      {/* When the group holding the current page is folded
                          shut, a small dot says "you are in here". */}
                      {isActiveGroup && !isOpen ? (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sidebar-primary shadow-[0_0_8px_var(--sidebar-primary)]" />
                      ) : null}

                      {/* The fold arrow only shows on hover while the group
                          is open, and stays visible while it is folded. */}
                      <ChevronDown
                        className={cn(
                          "ml-auto h-3.5 w-3.5 shrink-0 transition-all duration-200",
                          isOpen
                            ? "opacity-0 group-hover/heading:opacity-100"
                            : "-rotate-90 opacity-100"
                        )}
                      />
                    </button>
                  </div>
                </div>

                {/* The links, using the same grid-rows trick to slide open
                    and shut when the group is folded. */}
                <div
                  className={cn(
                    "grid transition-[grid-template-rows]",
                    MOTION,
                    showItems ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
                >
                  <div className="overflow-hidden">
                    <div
                      className={cn(
                        "flex flex-col gap-0.5 pt-1 transition-opacity",
                        MOTION,
                        showItems ? "opacity-100" : "opacity-0"
                      )}
                    >
                      {group.items.map((item) => {
                        const isFirstResult = item.to === firstResultPath;

                        return (
                          <RailTooltip
                            key={item.to}
                            show={isCollapsed}
                            label={item.label}
                            hint={group.label}
                          >
                            <NavLink
                              to={item.to}
                              // "end": active only on the exact url.
                              end
                              onClick={handleLinkClick}
                              onMouseEnter={(event) =>
                                moveHoverTo(event.currentTarget)
                              }
                              onFocus={(event) =>
                                moveHoverTo(event.currentTarget)
                              }
                              tabIndex={showItems ? 0 : -1}
                              aria-label={isCollapsed ? item.label : undefined}
                              className={({ isActive }) =>
                                cn(
                                  "group/item relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm outline-none transition-colors duration-200",
                                  "focus-visible:ring-2 focus-visible:ring-sidebar-ring/50",
                                  isActive
                                    ? "bg-sidebar-accent font-medium text-sidebar-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]"
                                    : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                                )
                              }
                            >
                              {({ isActive }) => (
                                <>
                                  {/* The active marker: a short glowing bar
                                      on the very edge of the rail. It grows
                                      from its middle when the link becomes
                                      active. */}
                                  <span
                                    className={cn(
                                      "absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-sidebar-primary shadow-[0_0_12px_var(--sidebar-primary)] transition-transform duration-300",
                                      isActive ? "scale-y-100" : "scale-y-0"
                                    )}
                                  />

                                  {/* The icon lights up in the accent colour
                                      on the active link, and gives a small
                                      nudge on hover. */}
                                  <span
                                    className={cn(
                                      "flex h-4 w-4 shrink-0 items-center justify-center transition-all duration-200 [&>svg]:h-4 [&>svg]:w-4",
                                      isActive
                                        ? "text-sidebar-primary"
                                        : "group-hover/item:scale-110"
                                    )}
                                  >
                                    {item.icon}
                                  </span>

                                  <span
                                    className={cn(
                                      "flex-1 truncate transition-opacity",
                                      labelFade
                                    )}
                                  >
                                    <HighlightedLabel
                                      text={item.label}
                                      search={search}
                                    />
                                  </span>

                                  {/* While searching, the first result
                                      shows that Enter opens it. */}
                                  {isFirstResult ? (
                                    <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground/40" />
                                  ) : null}
                                </>
                              )}
                            </NavLink>
                          </RailTooltip>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* ------------------------------------------------------------ */}
        {/* The logged-in person, pinned to the bottom                   */}
        {/* ------------------------------------------------------------ */}
        <div className="relative shrink-0 px-2 pb-2 pt-1">
          <RailTooltip
            show={isCollapsed}
            label={user?.name || ""}
            hint={roleLabel}
          >
            {/* A soft card in the wide rail. In the slim strip its border
                and fill fade away, leaving only the avatar. */}
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl border px-[5px] py-2 transition-colors",
                MOTION,
                isCollapsed
                  ? "border-transparent bg-transparent"
                  : "border-sidebar-border bg-sidebar-accent/50"
              )}
            >
              <div className="relative shrink-0">
                <Avatar
                  name={user?.name || ""}
                  photo={user?.photo || ""}
                  className="border-sidebar-border bg-sidebar-primary/20 text-sidebar-foreground"
                />
                {/* A small green dot: you are online. */}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar bg-emerald-400" />
              </div>
              <div className={cn("min-w-0 transition-opacity", labelFade)}>
                <p className="truncate text-sm font-medium leading-tight">
                  {user?.name}
                </p>
                <p className="mt-0.5 truncate text-xs leading-tight text-sidebar-foreground/50">
                  {roleLabel}
                </p>
              </div>
            </div>
          </RailTooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}
