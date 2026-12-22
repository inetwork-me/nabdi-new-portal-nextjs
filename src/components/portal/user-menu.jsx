"use client";

// User menu (Shell 3:3757 / EN 5:5661; brief §5d): DS Dropdown Menu (w-56) from the header avatar, the sidebar user
// card and the rail avatar. Label = name · role (AR and EN) · ملفي الشخصي · الإعدادات · المساعدة · English (the other
// language, keeps the page) · separator · سجّلي خروجك (destructive → Sign in). Logout lives ONLY here.
// Wave 1: the role switcher «شوف البوابة كـ…» / "View as…" (brief §6i, not drawn: a filled gap from DS parts) sits
// after Help: a Dropdown sub-menu with a radio group of the 8 roles («سارة العنزي · الدعم», current one checked).
// Below md: DS Bottom Sheet menu with 48 rows; «شوف البوابة كـ…» there opens a second Bottom Sheet (RoleSwitchSheet).
// «ملفي الشخصي» → /settings/team/<current admin id> (the role view's admin while viewing as another role).
// «جولة سريعة» after Help (as in Nabdi Supply): this section's tours for the user's role, on every page
// (quick-tour-menu.jsx): one tour = an item; more = a sub-menu (desktop) or a second Bottom Sheet (below md).
import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/icons";
import { usePathname, useRouter } from "@/i18n/navigation";
import { pick } from "@/lib/format";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ResponsiveMenu } from "@/components/nabdi/responsive-dialog";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { restoreFocus } from "@/lib/focus-return";
import { DEMO_USER } from "@/components/portal/nav-config";
import { useAccess, useCurrentUser } from "@/lib/domain/session";
import { useRoleSwitch } from "@/components/portal/session/use-role-switch";
import { RoleSwitchSheet } from "@/components/portal/session/role-switch-sheet";
import { DemoBadge } from "@/components/portal/session/demo-badge";
import {
  QuickAllToursSheet,
  QuickTourSheet,
  useQuickTours,
} from "@/components/portal/tours/quick-tour-menu";

/**
 * triggerTooltip / tooltipSide: a Tooltip on the trigger (the rail avatar: name · role · demo view).
 * roleSwitch: show «شوف البوابة كـ…» (default on; the /ds showcase can turn it off).
 * Default targets; onSelect(key) replaces the routing when given. Profile = the signed-in user's own page (Wave 8). */
const TARGETS = {
  profile: "/settings/team",
  settings: "/settings",
  help: "/help",
  logout: "/sign-in",
};
const profileHref = (id) =>
  id ? `/settings/team/${encodeURIComponent(id)}` : TARGETS.profile;
const OTHER = {
  ar: { locale: "en", label: "English" },
  en: { locale: "ar", label: "العربية" },
};

export function UserMenu({
  trigger,
  user = DEMO_USER,
  onLogout,
  onSelect,
  extraItems = [],
  align = "end",
  side,
  hideSettings = false,
  roleSwitch = true,
  triggerTooltip,
  tooltipSide,
}) {
  const t = useTranslations("shell.user");
  const tv = useTranslations("session.viewAs");
  const sw = useRoleSwitch();
  const [sheet, setSheet] = React.useState(false);
  const [tourSheet, setTourSheet] = React.useState(false);
  const tq = useTranslations("tours.ui");
  const quick = useQuickTours();
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const desktop = useMediaQuery("(min-width: 768px)");
  const selfId = useCurrentUser()?.id ?? user.id;
  // Settings hides when the current role can't open it, wherever the menu opens from (sidebar, rail, header).
  const access = useAccess();
  const noSettings = hideSettings || !access.canOpen("settings");
  const go = (key) => () =>
    onSelect
      ? onSelect(key)
      : router.push(key === "profile" ? profileHref(selfId) : TARGETS[key]);
  const other = OTHER[locale] ?? OTHER.ar;
  const switchLanguage = () => {
    const query = Object.fromEntries(
      new URLSearchParams(window.location.search),
    );
    router.replace(
      { pathname, query },
      { locale: other.locale, scroll: false },
    );
  };
  const items = [
    {
      key: "profile",
      icon: "user",
      label: t("profile"),
      onSelect: go("profile"),
    },
    // My profile stays open to every role (own row only); Settings hides when the role can't open it (review S12).
    ...(noSettings
      ? []
      : [
          {
            key: "settings",
            icon: "setting-2",
            label: t("settings"),
            onSelect: go("settings"),
          },
        ]),
    {
      key: "help",
      icon: "message-question",
      label: t("help"),
      onSelect: go("help"),
    },
    ...(quick.rows.length === 1
      ? [
          {
            key: "quick-tour",
            icon: "routing-2",
            label: t("quickTour"),
            onSelect: () => setTimeout(() => quick.start(quick.rows[0].key), 0),
          },
        ]
      : quick.rows.length > 1
        ? [
            {
              key: "quick-tour",
              icon: "routing-2",
              label: t("quickTour"),
              sub: true,
              onSelect: () => setTimeout(() => setTourSheet(true), 0),
            },
          ]
        : []),
    ...extraItems,
    // Below md the switcher is a second Bottom Sheet (the sub-menu below is the desktop one).
    ...(roleSwitch && !desktop
      ? [
          {
            key: "view-as",
            icon: "eye",
            label: tv("menu"),
            onSelect: () => setTimeout(() => setSheet(true), 0),
          },
        ]
      : []),
    {
      key: "language",
      icon: "translate",
      label: <span lang={other.locale}>{other.label}</span>,
      onSelect: switchLanguage,
    },
    {
      key: "logout",
      icon: "logout",
      label: t("logout"),
      variant: "destructive",
      separatorBefore: true,
      onSelect: onLogout ?? go("logout"),
    },
  ];
  // Figma 3:3757 / 5:5661: name · role in both languages.
  const name = user.role
    ? `${pick(user.name, locale)} · ${pick(user.role, locale)}`
    : pick(user.name, locale);

  // «شوف البوابة كـ…» re-renders the avatar / user card with the new admin; if the trigger remounted, focus goes back
  // to the visible user-menu trigger in the same region (header, sidebar or rail), never to <body> (WAVE10 §3.3b).
  const region = React.useRef(null);
  // Radix keeps focus off the trigger on pointer open, so the region comes from the pressed trigger itself.
  const markRegion = (e) => {
    const slot = e.currentTarget
      ?.closest?.(
        '[data-slot="dashboard-header"], [data-slot="portal-sidebar"], [data-slot="portal-rail"]',
      )
      ?.getAttribute("data-slot");
    region.current = slot
      ? `[data-slot="${slot}"] [data-tour="user-menu"]`
      : null;
  };
  const returnFocus = () =>
    restoreFocus(
      [
        region.current,
        '[data-slot="dashboard-header"] [data-tour="user-menu"]',
        "user-menu",
      ].filter(Boolean),
    );

  if (!desktop) {
    return (
      <>
        <ResponsiveMenu
          mode="mobile"
          title={name}
          trigger={trigger}
          items={items}
        />
        {roleSwitch && (
          <RoleSwitchSheet
            open={sheet}
            onOpenChange={setSheet}
            onCloseAutoFocus={returnFocus}
          />
        )}
        {quick.rows.length > 1 && (
          <QuickTourSheet
            open={tourSheet}
            onOpenChange={setTourSheet}
            quick={quick}
            onCloseAutoFocus={returnFocus}
          />
        )}
        <QuickAllToursSheet quick={quick} />
      </>
    );
  }

  return (
    <>
      <DropdownMenu>
        {triggerTooltip ? (
          <SimpleTooltip label={triggerTooltip} side={tooltipSide}>
            <DropdownMenuTrigger
              asChild
              onPointerDown={markRegion}
              onKeyDown={markRegion}
            >
              {trigger}
            </DropdownMenuTrigger>
          </SimpleTooltip>
        ) : (
          <DropdownMenuTrigger
            asChild
            onPointerDown={markRegion}
            onKeyDown={markRegion}
          >
            {trigger}
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent
          align={align}
          side={side}
          className="w-56"
          onCloseAutoFocus={returnFocus}
        >
          <DropdownMenuLabel className="flex flex-col items-start gap-1 type-label-sm text-foreground">
            {name}
            <DemoBadge viewAs={user.viewAs} />
          </DropdownMenuLabel>
          {items.map((it) => (
            <React.Fragment key={it.key}>
              {roleSwitch && it.key === "language" && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger data-tour="user-menu-view-as">
                    <Icon name="eye" size={16} />
                    {tv("menu")}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent
                    className="w-72"
                    data-slot="role-switch-menu"
                  >
                    <DropdownMenuLabel>{tv("description")}</DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={sw.role}
                      onValueChange={sw.select}
                    >
                      {sw.options.map((o) => (
                        <DropdownMenuRadioItem
                          key={o.role}
                          value={o.role}
                          data-role={o.role}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {o.label}
                          </span>
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}
              {it.separatorBefore && <DropdownMenuSeparator />}
              {it.sub ? (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger data-tour={`user-menu-${it.key}`}>
                    <Icon name={it.icon} size={16} />
                    {it.label}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent
                    className="w-72"
                    data-slot="quick-tour-menu"
                  >
                    {quick.rows.map((r) => (
                      <DropdownMenuItem
                        key={r.key}
                        data-quick-tour={r.key}
                        onSelect={() => setTimeout(() => quick.start(r.key), 0)}
                      >
                        <Icon
                          name={r.done ? "tick-circle" : "video"}
                          size={16}
                          className={r.done ? "text-success" : undefined}
                        />
                        <span className="min-w-0 flex-1">{r.title}</span>
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      data-quick-tour="all"
                      onSelect={() =>
                        setTimeout(() => quick.all.setOpen(true), 0)
                      }
                    >
                      <Icon name="video" size={16} />
                      {tq("allTours")}
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ) : (
                <DropdownMenuItem
                  variant={it.variant}
                  disabled={it.disabled}
                  onSelect={it.onSelect}
                  data-tour={`user-menu-${it.key}`}
                >
                  <Icon name={it.icon} size={16} />
                  {it.label}
                </DropdownMenuItem>
              )}
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <QuickAllToursSheet quick={quick} />
    </>
  );
}
