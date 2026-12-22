import { useState } from "react";
import type { ComponentProps, KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowBigUp, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// A password box for the login page:
// - a lock icon on the left,
// - an eye button on the right that shows or hides the password,
// - a small warning under the box when Caps Lock is on (a very common
//   reason for a "wrong password" message).
//
// It takes the same props as a normal <input>, so react-hook-form's
// register() can be spread on it just like on the email box.
export function PasswordInput(props: ComponentProps<"input">) {
  const { className, ...inputProps } = props;

  const [isVisible, setIsVisible] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);

  function toggleVisibility() {
    setIsVisible(!isVisible);
  }

  // The browser tells us on every key press whether Caps Lock is on.
  function checkCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setIsCapsLockOn(event.getModifierState("CapsLock"));
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <LockKeyhole className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          {...inputProps}
          type={isVisible ? "text" : "password"}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          className={cn("pr-12 pl-10", className)}
        />

        <button
          type="button"
          onClick={toggleVisibility}
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
          className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {/* The eye and the crossed eye swap with a quick fade and scale,
              so the click feels answered instead of the icon just jumping. */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isVisible ? "hide" : "show"}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.15 }}
              className="flex"
            >
              {isVisible ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>

      {isCapsLockOn ? (
        <p className="flex items-center gap-1 text-xs font-medium text-amber-600 duration-200 animate-in fade-in-0 slide-in-from-top-1 dark:text-amber-400">
          <ArrowBigUp className="h-3.5 w-3.5" />
          Caps Lock is on
        </p>
      ) : null}
    </div>
  );
}
