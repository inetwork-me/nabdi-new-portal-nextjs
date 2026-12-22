"use client";

// «جولة سريعة» in the user menu (header avatar, sidebar user card, rail avatar), like Nabdi Supply's account menu: on every
// page, the tours of this section's flows that the user can run, so nobody needs Help to start one.
//   1 tour   → a plain menu item that starts it.
//   2+ tours → desktop: a sub-menu (the page's own tour first, ✓ on done ones) + «كل الجولات» (the Help Sheet in place);
//              below md: a second Bottom Sheet (like the role switcher), 48 px rows.
// A tour already running carries on where it is (useTourStart). Section = first URL segment (sectionTours).
import * as React from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { currentUser } from "@/lib/domain/session";
import { sectionTours, tourCard, tourProgress } from "@/lib/domain/tours";
import { useStore } from "@/lib/store/use-store";
import { useTours } from "./context";
import { useTourStart } from "./use-tour-start";
import { ToursSheet } from "./tours-sheet";

const doneOf = (s) => Object.keys(tourProgress(s).done ?? {}).join(",");
const cardOf = (s) => tourCard(s, currentUser(s));

/** { rows: [{ key, title, done }], start(key), all: { open, setOpen, card } } — rows empty when this page has no tour. */
export function useQuickTours() {
  const tours = useTours();
  const start = useTourStart();
  const pathname = usePathname();
  const tt = useTranslations("tours");
  const done = useStore(doneOf);
  const [allOpen, setAllOpen] = React.useState(false);
  const card = useStore(cardOf);
  const keys = React.useMemo(() => {
    if (!tours?.ready) return [];
    return sectionTours(
      pathname,
      tours.available,
      tours.forPage(pathname)?.key ?? null,
    );
  }, [tours, pathname]);
  const doneSet = React.useMemo(
    () => new Set(done ? done.split(",") : []),
    [done],
  );
  const rows = keys.map((key) => ({
    key,
    title: tt(`${key}.title`),
    done: doneSet.has(key),
  }));
  return {
    rows,
    start: (key) => start?.(key),
    all: { open: allOpen, setOpen: setAllOpen, card },
  };
}

/** «كل الجولات (N)»: the Help Sheet, opened from the user menu. */
export function QuickAllToursSheet({ quick }) {
  const { open, setOpen, card } = quick.all;
  return (
    <ToursSheet
      open={open}
      onOpenChange={setOpen}
      groups={card.groups}
      total={card.total}
      onStart={(key) => {
        setOpen(false);
        quick.start(key);
      }}
    />
  );
}

/** Below md: the page's tours as a second Bottom Sheet (the user menu is a Bottom Sheet there). */
export function QuickTourSheet({
  open,
  onOpenChange,
  quick,
  onCloseAutoFocus,
}) {
  const t = useTranslations("shell.user");
  const tu = useTranslations("tours.ui");
  const pick = (fn) => () => {
    onOpenChange(false);
    window.setTimeout(fn, 0);
  };
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="bg-card pb-8"
        data-slot="quick-tour-sheet"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DrawerHeader className="gap-1 px-4 pt-2 text-start">
          <DrawerTitle className="type-title text-foreground">
            {t("quickTour")}
          </DrawerTitle>
          <DrawerDescription className="type-body-sm text-muted-foreground">
            {t("quickTourDesc")}
          </DrawerDescription>
        </DrawerHeader>
        <ul className="flex flex-col divide-y divide-border overflow-y-auto px-4">
          {quick.rows.map((r) => (
            <li key={r.key}>
              <button
                type="button"
                data-quick-tour={r.key}
                onClick={pick(() => quick.start(r.key))}
                className="flex min-h-12 w-full items-center gap-3 py-3 text-start type-body text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Icon
                  name={r.done ? "tick-circle" : "video"}
                  size={20}
                  className={r.done ? "text-success" : "text-primary"}
                />
                <span className="min-w-0 flex-1">{r.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="px-4 pt-3">
          <Button
            variant="outline"
            className="h-11 w-full"
            onClick={pick(() => quick.all.setOpen(true))}
            data-quick-tour="all"
          >
            <Icon name="video" size={16} />
            {tu("allTours")}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
