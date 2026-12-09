import { useEffect, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { pakistanCityGroups } from "@/lib/pakistanCities";
import { cn } from "@/lib/utils";

// A phone screen is narrower than 768px (the same "md" size Tailwind uses).
const PHONE_QUERY = "(max-width: 767px)";

// Tells us if the screen is a phone right now, and updates when it changes.
function useIsPhone(): boolean {
  const [isPhone, setIsPhone] = useState(
    () => window.matchMedia(PHONE_QUERY).matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(PHONE_QUERY);

    function onChange(event: MediaQueryListEvent) {
      setIsPhone(event.matches);
    }

    mediaQuery.addEventListener("change", onChange);
    return () => mediaQuery.removeEventListener("change", onChange);
  }, []);

  return isPhone;
}

// The search box and the list of cities. The popover (computer) and the
// drawer (phone) both show this same part.
function CityList(props: {
  value: string;
  onPick: (city: string) => void;
}) {
  const [search, setSearch] = useState("");
  const searchText = search.trim().toLowerCase();

  // Keep only the cities that contain the typed text, province by province.
  // A province with no matching city is not shown at all.
  const visibleGroups = [];
  for (const group of pakistanCityGroups) {
    const matchingCities = group.cities.filter((city) =>
      city.toLowerCase().includes(searchText)
    );
    if (matchingCities.length > 0) {
      visibleGroups.push({ province: group.province, cities: matchingCities });
    }
  }

  return (
    <div className="flex min-h-0 flex-col gap-2">
      <div className="relative px-1">
        <Search className="pointer-events-none absolute top-2.5 left-4 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search city..."
          className="pl-8"
        />
      </div>

      {/* The list scrolls by itself when it is longer than the space. */}
      <div className="max-h-64 overflow-y-auto overscroll-contain md:max-h-60">
        {visibleGroups.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">
            No city found.
          </p>
        ) : null}

        {visibleGroups.map((group) => (
          <div key={group.province}>
            <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
              {group.province}
            </p>
            {group.cities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => props.onPick(city)}
                className={cn(
                  "flex w-full items-center justify-between rounded-sm px-2 py-2 text-left text-sm hover:bg-accent",
                  props.value === city ? "bg-accent" : ""
                )}
              >
                {city}
                {props.value === city ? <Check className="h-4 w-4" /> : null}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// The city input of the employee form.
// - Computer: a popover under the input.
// - Phone: a drawer that slides up from the bottom.
// Both have a search box. The chosen city is saved as plain text.
export function CitySelect(props: {
  id?: string;
  value: string;
  onChange: (city: string) => void;
}) {
  const isPhone = useIsPhone();
  const [isOpen, setIsOpen] = useState(false);

  function pickCity(city: string) {
    props.onChange(city);
    setIsOpen(false);
  }

  // The button that looks like the other select inputs of the form.
  const triggerButton = (
    <button
      id={props.id}
      type="button"
      className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
    >
      <span className={props.value ? "" : "text-muted-foreground"}>
        {props.value || "Choose a city"}
      </span>
      <ChevronDown className="h-4 w-4 opacity-50" />
    </button>
  );

  if (isPhone) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger asChild>{triggerButton}</DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Choose a city</DrawerTitle>
            <DrawerDescription>
              Search or pick the city of the employee.
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-3 pb-6">
            <CityList value={props.value} onPick={pickCity} />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{triggerButton}</PopoverTrigger>
      {/* withPortal is false so the mouse wheel works inside the dialog. */}
      <PopoverContent
        align="start"
        withPortal={false}
        className="w-(--radix-popover-trigger-width) p-2"
      >
        <CityList value={props.value} onPick={pickCity} />
      </PopoverContent>
    </Popover>
  );
}
