import {
  AppBar,
  Avatar,
  Badge as MuiBadge,
  Box,
  ButtonBase,
  Collapse,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from "@mui/material";
import {
  Assessment, AccessTime, Badge as BadgeIcon, Business, DarkModeOutlined, Dashboard, EventAvailable, ExpandMore,
  FactCheck, Groups, LightModeOutlined, Logout, ManageAccounts, Menu as MenuIcon, Notifications,
  PlaylistAddCheck, Payments, ReceiptLong, Settings, SupportAgent, Work
} from "@mui/icons-material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, unwrap } from "../api/client";
import { Greeting } from "../components/greeting";
import { languageLabels, normalizeLanguage, supportedLanguages } from "../i18n/types";
import { useAuth } from "../state/auth";
import { useColorMode } from "../state/color-mode";

const drawerWidth = 232;

type NavGroup = "workspace" | "people" | "hiring" | "admin" | "platform";
interface NavItem { label: string; href: string; icon: ReactNode; group: NavGroup; }

const navItemSx = {
  flexGrow: 0, minHeight: 36, gap: "10px", padding: "7px 10px", borderRadius: "var(--radius-md)",
  color: "var(--dusk-200)", "&:hover": { background: "rgba(255,255,255,.06)" }
};
const navIconSx = { minWidth: 17, color: "inherit", "& .MuiSvgIcon-root": { width: 17, height: 17 } };

export function AppShell() {
  const { t } = useTranslation();
  const { user, logout, hasRole } = useAuth();
  const { mode, toggle: toggleColorMode } = useColorMode();
  const colorModeLabel = mode === "dark" ? t("appShell.switchToLight") : t("appShell.switchToDark");
  const navigate = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<NavGroup[]>([]);
  const [notificationAnchor, setNotificationAnchor] = useState<HTMLElement | null>(null);
  const admin = hasRole("OWNER", "HR_ADMIN", "MANAGER");
  const payrollAdmin = hasRole("OWNER", "HR_ADMIN");
  const platform = hasRole("PLATFORM_ADMIN");
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => unwrap<{ items: any[]; unreadCount: number }>(await api.get("/notifications")),
    enabled: !!user?.companyId,
    refetchInterval: 60_000
  });
  const markRead = useMutation({
    mutationFn: async (ids?: string[]) => unwrap(await api.patch("/notifications/read", ids ? { ids } : {})),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] })
  });
  const company = useQuery({
    queryKey: ["company"],
    queryFn: async () => unwrap<any>(await api.get("/company")),
    enabled: !!user?.companyId
  });
  const updateCompanyLanguage = useMutation({
    mutationFn: async (language: string) => unwrap(await api.patch("/company", { language })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["company"] })
  });
  const currentLanguage = normalizeLanguage(company.data?.language);
  const canChangeLanguage = hasRole("OWNER", "HR_ADMIN");

  const nav: NavItem[] = [
    { label: t("nav.myDashboard"), href: "/app", icon: <Dashboard />, group: "workspace" },
    { label: t("nav.myTimesheet"), href: "/app/timesheet", icon: <AccessTime />, group: "workspace" },
    { label: t("nav.myPayslips"), href: "/app/payslips", icon: <ReceiptLong />, group: "workspace" },
    { label: t("nav.support"), href: "/app/support", icon: <SupportAgent />, group: "workspace" },
    ...(admin ? [
      { label: t("nav.employees"), href: "/admin/employees", icon: <BadgeIcon />, group: "people" as const },
      { label: t("nav.attendance"), href: "/admin/attendance", icon: <FactCheck />, group: "people" as const },
      { label: t("nav.timesheets"), href: "/admin/timesheets", icon: <AccessTime />, group: "people" as const },
      { label: t("nav.leave"), href: "/admin/leave", icon: <EventAvailable />, group: "people" as const },
      ...(payrollAdmin ? [{ label: t("nav.payroll"), href: "/admin/payroll", icon: <Payments />, group: "people" as const }] : []),
      { label: t("nav.jobs"), href: "/admin/jobs", icon: <Work />, group: "hiring" as const },
      { label: t("nav.candidates"), href: "/admin/candidates", icon: <Groups />, group: "hiring" as const },
      { label: t("nav.companyAdmin"), href: "/admin", icon: <Business />, group: "admin" as const },
      { label: t("nav.reports"), href: "/admin/reports", icon: <Assessment />, group: "admin" as const },
      ...(payrollAdmin ? [
        { label: t("nav.implementation"), href: "/admin/implementation", icon: <PlaylistAddCheck />, group: "admin" as const },
        { label: t("nav.supportAdmin"), href: "/admin/support", icon: <SupportAgent />, group: "admin" as const },
        { label: t("nav.whatsapp"), href: "/admin/whatsapp", icon: <Notifications />, group: "admin" as const }
      ] : []),
      { label: t("nav.settings"), href: "/admin/settings", icon: <Settings />, group: "admin" as const }
    ] : []),
    ...(platform ? [
      { label: t("nav.platformAdmin"), href: "/platform", icon: <ManageAccounts />, group: "platform" as const },
      { label: t("nav.supportAdmin"), href: "/platform/support", icon: <SupportAgent />, group: "platform" as const }
    ] : [])
  ];

  const groupLabels: Record<NavGroup, string> = {
    workspace: t("nav.workspace"),
    people: t("nav.people"),
    hiring: t("nav.hiring"),
    admin: t("nav.administration"),
    platform: t("nav.platform")
  };
  const groups = [...new Set(nav.map((item) => item.group))];
  // Longest match, so detail pages such as /admin/candidates/:id keep their section active.
  const activeItem = nav
    .filter((item) => location.pathname === item.href || location.pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const activeGroup = activeItem?.group;
  const activeLink = useRef<HTMLAnchorElement | null>(null);
  // Groups stay as the user left them; moving to a page only opens its group. A refresh starts over.
  useEffect(() => {
    if (activeGroup) setOpenGroups((open) => open.includes(activeGroup) ? open : [...open, activeGroup]);
  }, [activeGroup]);

  const drawer = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", color: "var(--dusk-200)" }}>
      <Typography component={Link} to="/app" sx={{ flex: "none", color: "var(--warm-0)", textDecoration: "none", fontFamily: "var(--font-serif)", fontSize: 23, fontWeight: 500, padding: "18px 20px 10px" }}>
        HorizonPS
      </Typography>
      <Box component="nav" className="slim-scroll" sx={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 12px 12px" }}>
        {groups.map((group) => {
          const open = openGroups.includes(group);
          const panelId = `nav-group-${group}`;
          return (
            <Box key={group} sx={{ paddingBlock: "2px" }}>
              <ButtonBase
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenGroups((current) => open ? current.filter((item) => item !== group) : [...current, group])}
                sx={{
                  width: "100%", minHeight: 36, justifyContent: "space-between", padding: "8px 10px", borderRadius: "var(--radius-md)",
                  fontFamily: "var(--font-sans)", fontSize: 12, fontWeight: 600, textAlign: "start",
                  color: group === activeGroup ? "var(--warm-0)" : "var(--dusk-300)",
                  "&:hover": { background: "rgba(255,255,255,.06)" }
                }}
              >
                {groupLabels[group]}
                <ExpandMore sx={{ width: 18, height: 18, transition: "transform .18s", transform: open ? "rotate(180deg)" : "none" }} />
              </ButtonBase>
              <Collapse in={open} timeout={180} id={panelId} onEntered={() => { if (group === activeGroup) activeLink.current?.scrollIntoView({ block: "nearest" }); }}>
                <List disablePadding sx={{ display: "flex", flexDirection: "column", gap: "2px", paddingBlock: "2px 6px" }}>
                  {nav.filter((item) => item.group === group).map((item) => {
                    const active = item === activeItem;
                    return (
                      <ListItemButton
                        key={item.href}
                        ref={active ? activeLink : undefined}
                        component={Link}
                        to={item.href}
                        selected={active}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setMobileOpen(false)}
                        sx={{ ...navItemSx, transition: "background .12s,color .12s", "&.Mui-selected": { background: "rgba(255,255,255,.10)", color: "var(--warm-0)", "&:hover": { background: "rgba(255,255,255,.13)" } } }}
                      >
                        <ListItemIcon sx={navIconSx}>{item.icon}</ListItemIcon>
                        <ListItemText sx={{ margin: 0 }} primary={item.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: active ? 600 : 500 }} />
                      </ListItemButton>
                    );
                  })}
                </List>
              </Collapse>
            </Box>
          );
        })}
      </Box>
      <Box sx={{ flex: "none", padding: "8px 12px 12px", borderBlockStart: "1px solid var(--dusk-700)" }}>
        <ListItemButton component={Link} to="/jobs" onClick={() => setMobileOpen(false)} sx={navItemSx}>
          <ListItemIcon sx={navIconSx}><Work /></ListItemIcon>
          <ListItemText sx={{ margin: 0 }} primary={t("nav.publicJobs")} primaryTypographyProps={{ fontSize: 13.5, fontWeight: 500 }} />
        </ListItemButton>
        <ListItemButton onClick={() => logout().then(() => navigate("/login"))} sx={navItemSx}>
          <ListItemIcon sx={navIconSx}><Logout /></ListItemIcon>
          <ListItemText sx={{ margin: 0 }} primary={t("nav.logout")} primaryTypographyProps={{ fontSize: 13.5, fontWeight: 500 }} />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--surface-page)" }}>
      <Drawer variant={desktop ? "permanent" : "temporary"} open={desktop || mobileOpen} onClose={() => setMobileOpen(false)} ModalProps={{ keepMounted: true }} sx={{ width: desktop ? drawerWidth : 0, flexShrink: 0, "& .MuiDrawer-paper": { width: drawerWidth, boxSizing: "border-box", overflow: "hidden", background: "var(--dusk-800)", borderInlineEnd: "1px solid var(--dusk-700)" } }}>
        {drawer}
      </Drawer>
      <Box sx={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
        <AppBar position="static" elevation={0} sx={{ height: 58, flex: "none", background: "var(--surface-header)", color: "var(--text-body)", borderBottom: "1px solid var(--border-subtle)" }}>
          <Toolbar sx={{ minHeight: "58px !important", height: 58, gap: { xs: "8px", sm: "14px" }, paddingInline: { xs: "16px !important", sm: "24px !important" } }}>
            {!desktop && <IconButton aria-label={t("appShell.openNavigation")} onClick={() => setMobileOpen(true)} sx={{ width: 38, height: 38, border: "1px solid var(--border-default)", background: "var(--surface-card)" }}><MenuIcon /></IconButton>}
            <Box sx={{ flex: 1, minWidth: 0 }}>{user?.name && <Greeting name={user.name} />}</Box>
            {user?.companyId && (
              <Select size="small" value={currentLanguage} onChange={(event) => updateCompanyLanguage.mutate(event.target.value)} disabled={!canChangeLanguage || updateCompanyLanguage.isPending} aria-label={t("appShell.currentLanguage")} sx={{ minWidth: { xs: 84, sm: 112 } }}>
                {supportedLanguages.map((language) => <MenuItem key={language} value={language}>{languageLabels[language]}</MenuItem>)}
              </Select>
            )}
            {user?.companyId && (
              <IconButton aria-label={t("nav.notifications")} onClick={(event) => setNotificationAnchor(event.currentTarget)} sx={{ width: 38, height: 38, border: "1px solid var(--border-default)", background: "var(--surface-card)" }}>
                <MuiBadge badgeContent={notifications.data?.unreadCount ?? 0} sx={{ "& .MuiBadge-badge": { minWidth: 17, height: 17, paddingInline: "4px", insetInlineEnd: -4, background: "var(--brand)", color: "var(--on-brand)", border: "2px solid var(--surface-card)", fontFamily: "var(--font-mono)", fontSize: 10.5 } }}><Notifications sx={{ width: 19, height: 19 }} /></MuiBadge>
              </IconButton>
            )}
            <Tooltip title={colorModeLabel}>
              <IconButton aria-label={colorModeLabel} onClick={toggleColorMode} sx={{ width: 38, height: 38, border: "1px solid var(--border-default)", background: "var(--surface-card)" }}>
                {mode === "dark" ? <LightModeOutlined sx={{ width: 19, height: 19 }} /> : <DarkModeOutlined sx={{ width: 19, height: 19 }} />}
              </IconButton>
            </Tooltip>
            <Box sx={{ display: "flex", alignItems: "center", gap: "9px", borderInlineStart: "1px solid var(--border-subtle)", paddingInlineStart: "14px" }}>
              <Avatar sx={{ width: 32, height: 32, background: "var(--grad-glow)", color: "var(--warm-0)", fontSize: 13, fontWeight: 700 }}>{user?.name?.charAt(0).toUpperCase()}</Avatar>
              <Box sx={{ display: { xs: "none", sm: "block" }, minWidth: 0 }}>
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 600, color: "var(--text-strong)" }}>{user?.name}</Typography>
                <Typography noWrap sx={{ fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--text-muted)" }}>{user?.role}</Typography>
              </Box>
            </Box>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ flex: 1, overflowY: "auto", padding: { xs: "16px 16px 40px", sm: "20px 24px 48px" } }}>
          <Box sx={{ maxWidth: 1180, marginInline: "auto" }}><Outlet /></Box>
        </Box>
      </Box>
      <Menu anchorEl={notificationAnchor} open={!!notificationAnchor} onClose={() => setNotificationAnchor(null)} slotProps={{ paper: { sx: { width: 380, maxWidth: "92vw" } } }}>
        <MenuItem disabled sx={{ opacity: "1 !important", fontWeight: 700 }}>{t("nav.notifications")}</MenuItem>
        {(notifications.data?.items ?? []).length === 0 && <MenuItem disabled>{t("appShell.noNotifications")}</MenuItem>}
        {(notifications.data?.items ?? []).map((item) => (
          <MenuItem key={item.id} component={item.href ? Link : "button"} to={item.href || undefined} onClick={() => { markRead.mutate([item.id]); setNotificationAnchor(null); }} sx={{ alignItems: "flex-start", whiteSpace: "normal", opacity: item.readAt ? .72 : 1 }}>
            <Box><Typography sx={{ fontWeight: item.readAt ? 600 : 700 }}>{item.title}</Typography><Typography variant="body2" color="text.secondary">{item.body}</Typography><Typography className="numeric" variant="caption">{new Date(item.createdAt).toLocaleString()}</Typography></Box>
          </MenuItem>
        ))}
        {!!notifications.data?.items?.length && <MenuItem onClick={() => markRead.mutate(undefined)}>{t("appShell.markAllRead")}</MenuItem>}
      </Menu>
    </Box>
  );
}
