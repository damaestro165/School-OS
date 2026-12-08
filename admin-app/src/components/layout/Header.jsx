import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  CheckCheck,
  FileBarChart,
  FileCheck2,
  GraduationCap,
  Globe,
  LayoutDashboard,
  Menu,
  Megaphone,
  Search,
  School,
  Settings,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { announcementService, attendanceService, resultService, settingsService, notificationService } from '../../services';

export default function Header() {
  const navigate = useNavigate();
  const { user, school, logout } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [classes, setClasses] = useState([]);
  const isAdmin = user?.role === 'admin' || !user?.role;
  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';
  const isAccountant = user?.role === 'accountant';
  const studentRecordPath = user?.studentRecord?._id
    ? `/dashboard/students/${user.studentRecord._id}`
    : '/dashboard';

  const adminLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Students', path: '/dashboard/students', icon: GraduationCap },
    { label: 'Staff', path: '/dashboard/staff', icon: Users },
    { label: 'Finances', path: '/dashboard/finances', icon: Wallet },
    { label: 'Academics', path: '/dashboard/academics', icon: BookOpen },
    { label: 'Attendance and Reports', path: '/dashboard/attendance', icon: CalendarCheck },
    { label: 'Results', path: '/dashboard/results', icon: FileCheck2 },
    { label: 'Website', path: '/dashboard/website', icon: Globe },
    { label: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  const teacherLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'My Classes', path: '/dashboard/attendance', icon: CalendarCheck },
    { label: 'Score Sheets', path: '/dashboard/results-review', icon: FileBarChart },
    { label: 'Results', path: '/dashboard/results', icon: FileCheck2 },
    { label: 'Timetable', path: '/dashboard/schedule', icon: CalendarCheck },
    { label: 'Announcements', path: '/dashboard/announcements', icon: Megaphone },
  ];

  const studentLinks = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'My Record', path: studentRecordPath, icon: GraduationCap },
    { label: 'Schedule', path: '/dashboard/schedule', icon: CalendarCheck },
    { label: 'Announcements', path: '/dashboard/announcements', icon: Megaphone },
  ];

  const accountantLinks = [
    { label: 'Finances', path: '/dashboard', icon: Wallet },
    { label: 'Announcements', path: '/dashboard/announcements', icon: Megaphone },
  ];

  const navLinks = isAdmin
    ? adminLinks
    : isTeacher
      ? teacherLinks
      : isAccountant
        ? accountantLinks
        : studentLinks;
  const notificationStorageKey = user?._id ? `school-os-notifications:${user._id}` : 'school-os-notifications:guest';

  const getNotificationState = () => {
    try {
      return JSON.parse(window.localStorage.getItem(notificationStorageKey) || '{"read":[],"cleared":[]}');
    } catch (_err) {
      return { read: [], cleared: [] };
    }
  };

  const saveNotificationState = (state) => {
    window.localStorage.setItem(notificationStorageKey, JSON.stringify({
      read: Array.from(new Set(state.read || [])),
      cleared: Array.from(new Set(state.cleared || [])),
    }));
  };
  const searchableItems = useMemo(
    () => [
      ...navLinks.map((link) => ({ label: link.label, path: link.path, type: 'Page' })),
      ...(isAdmin
        ? classes.map((item) => ({ label: item.name, path: '/dashboard/academics', type: 'Class' }))
        : []),
    ],
    [navLinks, classes, isAdmin]
  );

  useEffect(() => {
    const loadHeaderData = async () => {
      try {
        const audience = isTeacher || isAccountant ? 'staff' : isStudent ? 'students' : undefined;
        const announcementItems = [];
        const classesList = [];

        const announcementsRes = await announcementService.getAll({
          limit: 4,
          ...(audience ? { audience } : {}),
        });

        announcementItems.push(
          ...(announcementsRes.data || []).slice(0, 3).map((item) => ({
          id: item._id,
          title: item.title,
          note: item.audience === 'all' ? 'Announcement' : `Audience: ${item.audience}`,
          path: '/dashboard/announcements',
        }))
        );

        if (isTeacher) {
          const revisionRes = await resultService.getRevisionRequests();
          const revisionItems = (revisionRes.data || []).slice(0, 4).map((item) => ({
            id: `revision-${item._id}`,
            title: `Revision requested: ${item.student?.firstName || 'Student'} ${item.student?.lastName || ''}`.trim(),
            note: item.reviewNote || `${item.class?.name || 'Result'} needs review`,
            path: '/dashboard/results-review',
          }));

          announcementItems.unshift(...revisionItems);
        }

        if (isAdmin) {
          const [resultsRes, attendanceRes, settingsRes] = await Promise.all([
            resultService.getPendingResults(),
            attendanceService.getPending(),
            settingsService.getSettings(),
          ]);
          const reviewQueue = resultsRes.data || [];
          const attendanceQueue = attendanceRes.data || [];
          const pendingResults = reviewQueue.filter((item) => item.reviewStatus === 'pending');
          const revisionResults = reviewQueue.filter((item) => item.reviewStatus === 'revision_requested');

          const queueItem = pendingResults.length
            ? [{
                id: 'pending-results',
                title: `${pendingResults.length} pending result approval${pendingResults.length === 1 ? '' : 's'}`,
                note: 'Admin action required',
                path: '/dashboard/results-review',
              }]
            : [];
          const revisionItem = revisionResults.length
            ? [{
                id: 'revision-results',
                title: `${revisionResults.length} result revision${revisionResults.length === 1 ? '' : 's'} outstanding`,
                note: 'Waiting for teacher correction',
                path: '/dashboard/results-review',
              }]
            : [];
          const attendanceItem = attendanceQueue.length
            ? [{
                id: 'pending-attendance',
                title: `${attendanceQueue.length} attendance submission${attendanceQueue.length === 1 ? '' : 's'} pending`,
                note: 'Admin approval required',
                path: '/dashboard/attendance',
              }]
            : [];

          announcementItems.unshift(...attendanceItem, ...revisionItem, ...queueItem);
          classesList.push(...(settingsRes.data?.classes || []));
        }

        // Fetch DB persistent notifications
        const dbNotificationsRes = await notificationService.getAll().catch(() => ({ data: [] }));
        const dbItems = (dbNotificationsRes.data || []).map((item) => ({
          id: item._id || item.id,
          title: item.title,
          note: item.message,
          path: item.title.includes('Result') ? '/dashboard/results-review' : item.title.includes('Payment') ? '/dashboard/finances' : '/dashboard',
          read: item.isRead,
          db: true,
        }));

        announcementItems.push(...dbItems);

        const notificationState = getNotificationState();
        const cleared = new Set(notificationState.cleared || []);
        const read = new Set(notificationState.read || []);
        setNotifications(
          announcementItems
            .filter((item) => !cleared.has(item.id))
            .map((item) => ({ ...item, read: item.read !== undefined ? item.read : read.has(item.id) }))
        );
        setClasses(classesList);
      } catch (_err) {
        setNotifications([]);
        setClasses([]);
      }
    };

    loadHeaderData();
  }, [isAdmin, isTeacher, isStudent, isAccountant, notificationStorageKey]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const markNotificationRead = async (id) => {
    const state = getNotificationState();
    saveNotificationState({ ...state, read: [...(state.read || []), id] });
    setNotifications((current) => current.map((item) => (item.id === id ? { ...item, read: true } : item)));

    const found = notifications.find((item) => item.id === id);
    if (found && found.db) {
      await notificationService.markRead(id).catch((err) => console.error(err));
    }
  };

  const markAllNotificationsRead = async () => {
    const state = getNotificationState();
    saveNotificationState({ ...state, read: [...(state.read || []), ...notifications.map((item) => item.id)] });
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));

    if (notifications.some((item) => item.db && !item.read)) {
      await notificationService.markAllRead().catch((err) => console.error(err));
    }
  };

  const clearNotification = (id) => {
    const state = getNotificationState();
    saveNotificationState({ ...state, cleared: [...(state.cleared || []), id] });
    setNotifications((current) => current.filter((item) => item.id !== id));
  };

  const clearAllNotifications = () => {
    const state = getNotificationState();
    saveNotificationState({ ...state, cleared: [...(state.cleared || []), ...notifications.map((item) => item.id)] });
    setNotifications([]);
  };

  const openNotification = (item) => {
    markNotificationRead(item.id);
    navigate(item.path || (item.id === 'pending-results' ? '/dashboard/results-review' : '/dashboard/announcements'));
  };

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const query = searchTerm.toLowerCase();

    return searchableItems.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 6);
  }, [searchTerm, searchableItems]);

  const profileActions = isAdmin
    ? [
        { label: 'Account Security', onClick: () => navigate('/dashboard/account-security') },
        { label: 'School Settings', onClick: () => navigate('/dashboard/settings') },
        { label: 'Announcements', onClick: () => navigate('/dashboard/announcements') },
      ]
    : isTeacher
      ? [
          { label: 'Account Security', onClick: () => navigate('/dashboard/account-security') },
          { label: 'Dashboard', onClick: () => navigate('/dashboard') },
          { label: 'Announcements', onClick: () => navigate('/dashboard/announcements') },
        ]
      : isAccountant
        ? [
            { label: 'Account Security', onClick: () => navigate('/dashboard/account-security') },
            { label: 'Finances', onClick: () => navigate('/dashboard') },
            { label: 'Announcements', onClick: () => navigate('/dashboard/announcements') },
          ]
        : [
          { label: 'Account Security', onClick: () => navigate('/dashboard/account-security') },
          { label: 'Dashboard', onClick: () => navigate('/dashboard') },
          { label: 'My Record', onClick: () => navigate(studentRecordPath) },
          { label: 'Announcements', onClick: () => navigate('/dashboard/announcements') },
        ];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white md:fixed md:inset-y-0 md:left-0 md:w-72 md:border-b-0 md:border-r">
      <div className="flex h-16 px-4 sm:px-6 md:h-full md:flex-col md:px-4 md:py-5">
        <div className="flex min-w-0 flex-1 items-center justify-between md:w-full md:flex-col md:items-stretch md:justify-start">
          {/* Logo */}
          <div className="flex h-full items-center gap-3 pr-4 md:h-auto md:border-b md:border-border md:pb-5 md:pr-0">
            <div 
              className="w-9 h-9 rounded-lg text-white flex shrink-0 items-center justify-center"
              style={{ backgroundColor: school?.primaryColor || 'var(--primary)' }}
            >
              <School size={18} />
            </div>
            <span className="truncate text-lg font-heading font-extrabold text-slate-800">
              {school?.name || 'School OS'}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex md:mt-6 md:flex-col md:gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.path}
                end={link.path === '/dashboard'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`
                }
              >
                <link.icon size={17} />
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-3 md:mt-auto md:flex-col md:items-stretch">
            {/* Search */}
            <div className="relative hidden w-full md:block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder={isAdmin ? 'Search students, staff, files...' : 'Search pages...'}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="pl-9 bg-slate-50 border-transparent focus-visible:ring-primary focus-visible:border-primary rounded-xl h-10"
              />
              {searchResults.length > 0 ? (
                <div className="absolute left-0 right-0 top-11 z-30 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                  {searchResults.map((item) => (
                    <button
                      key={`${item.type}-${item.label}`}
                      onClick={() => {
                        navigate(item.path);
                        setSearchTerm('');
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <span>{item.label}</span>
                      <span className="text-xs text-slate-400">{item.type}</span>
                    </button>
                  ))}
                </div>
              ) : searchTerm.trim() ? (
                <div className="absolute left-0 right-0 top-11 z-30 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-lg">
                  No matches found.
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2 md:border-t md:border-border md:pt-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 md:hidden">
                  <Menu size={20} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 md:hidden">
                {navLinks.map((link) => (
                  <DropdownMenuItem key={link.label} onClick={() => navigate(link.path)}>
                    {link.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 transition-colors">
                  <Bell size={20} />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white ring-2 ring-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  ) : null}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[360px] p-0">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900">Notifications</p>
                    <p className="text-xs text-slate-500">{unreadCount} unread</p>
                  </div>
                  {notifications.length > 0 ? (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={markAllNotificationsRead} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Mark all as read">
                        <CheckCheck size={16} />
                      </button>
                      <button type="button" onClick={clearAllNotifications} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Clear all">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ) : null}
                </div>
                <div className="max-h-[360px] overflow-y-auto p-2">
                  {notifications.length > 0 ? notifications.map((item) => (
                    <div key={item.id} className={`group rounded-xl border px-3 py-3 transition-colors ${item.read ? 'border-transparent hover:bg-slate-50' : 'border-blue-100 bg-blue-50/70 hover:bg-blue-50'}`}>
                      <button type="button" onClick={() => openNotification(item)} className="block w-full text-left">
                        <div className="flex items-start gap-2">
                          {!item.read ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" /> : <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-200" />}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.note}</p>
                          </div>
                        </div>
                      </button>
                      <div className="mt-2 flex justify-end gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                        {!item.read ? (
                          <button type="button" onClick={() => markNotificationRead(item.id)} className="rounded-lg px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-white">
                            Mark read
                          </button>
                        ) : null}
                        <button type="button" onClick={() => clearNotification(item.id)} className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-white hover:text-red-600">
                          Clear
                        </button>
                      </div>
                    </div>
                  )) : (
                    <div className="px-4 py-8 text-center">
                      <p className="text-sm font-semibold text-slate-700">No notifications</p>
                      <p className="mt-1 text-xs text-slate-500">New alerts will appear here.</p>
                    </div>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex min-w-0 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50 md:flex-1">
                  <div className="hidden min-w-0 flex-1 text-left sm:block">
                    <p className="text-sm font-bold text-slate-800">
                      {user?.firstName ? `${user.firstName} ${user.lastName}` : 'School OS Account'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {user?.role === 'admin'
                        ? 'Administrator'
                        : user?.role === 'teacher'
                          ? 'Teacher'
                          : user?.role === 'accountant'
                            ? 'Accountant / Bursar'
                            : 'Student / Parent'}
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 text-sm font-bold overflow-hidden border border-border">
                    {user?.avatar ? (
                      <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      `${user?.firstName?.[0] || 'P'}${user?.lastName?.[0] || 'S'}`
                    )}
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {profileActions.map((action) => (
                  <DropdownMenuItem key={action.label} onClick={action.onClick}>
                    {action.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuItem
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                >
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
