import * as React from 'react'
import { Tooltip as TooltipPrimitive } from 'radix-ui'

import { cn } from '@/lib/utils'

// A small label that appears next to an element while the mouse is over it
// (or while it has keyboard focus).
//
// It is drawn in a "portal", which means it is placed at the end of the page
// instead of inside its parent. That is what lets it float over everything,
// even when the parent hides whatever overflows it (like the sidebar does).

// Wrap a whole area in this once. Tooltips inside the same provider share
// their timing: after one tooltip was shown, moving to the next element shows
// the next tooltip straight away instead of waiting again.
function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  arrowClassName,
  sideOffset = 8,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content> & {
  // Extra classes for the little arrow, so a tooltip with its own background
  // colour can paint the arrow in that same colour.
  arrowClassName?: string
}) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          // The look: a dark, compact label (it turns light in dark mode,
          // because it simply swaps the page's text and background colours).
          'z-50 w-fit rounded-md bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg',
          // Grow out of the side that points at the element.
          'origin-(--radix-tooltip-content-transform-origin)',
          // Coming in: fade, grow a little and slide a few pixels away from
          // the element it belongs to.
          'animate-in fade-in-0 zoom-in-95 duration-150',
          'data-[side=right]:slide-in-from-left-2 data-[side=left]:slide-in-from-right-2',
          'data-[side=top]:slide-in-from-bottom-2 data-[side=bottom]:slide-in-from-top-2',
          // Going out: the same movement played backwards, a bit quicker.
          'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100',
          className
        )}
        {...props}
      >
        {children}
        {/* The little triangle that points at the element. */}
        <TooltipPrimitive.Arrow
          width={10}
          height={5}
          className={cn('fill-foreground', arrowClassName)}
        />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
