import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Bell, Menu, Search, School } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { announcementService, attendanceService, resultService, settingsService } from '../../services';

export default function Header() {
  const navigate = useNavigate();
  const { user, school, logout } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [classes, setClasses] = useState([]);
  const isAdmin = user?.role === 'admin' || !user?.role;
  const isTeacher = user?.role === 'teacher';
  const isStudent = user?.role === 'student';
  const studentRecordPath = user?.studentRecord?._id
    ? `/dashboard/students/${user.studentRecord._id}`
    : '/dashboard';

  const adminLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Students', path: '/dashboard/students' },
    { label: 'Staff', path: '/dashboard/staff' },
    { label: 'Finances', path: '/dashboard/finances' },
    { label: 'Academics', path: '/dashboard/academics' },
    { label: 'Reports', path: '/dashboard/reports' },
    { label: 'Settings', path: '/dashboard/settings' },
  ];

  const teacherLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'My Classes', path: '/dashboard/attendance' },
    { label: 'Results', path: '/dashboard/results-review' },
    { label: 'Announcements', path: '/dashboard/announcements' },
  ];

  const studentLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'My Record', path: studentRecordPath },
    { label: 'Schedule', path: '/dashboard/schedule' },
    { label: 'Announcements', path: '/dashboard/announcements' },
  ];

  const navLinks = isAdmin ? adminLinks : isTeacher ? teacherLinks : studentLinks;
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
        const audience = isTeacher ? 'staff' : isStudent ? 'students' : undefined;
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

        setNotifications(announcementItems);
        setClasses(classesList);
      } catch (_err) {
        setNotifications([]);
        setClasses([]);
      }
    };

    loadHeaderData();
  }, [isAdmin, isTeacher, isStudent]);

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
      : [
          { label: 'Account Security', onClick: () => navigate('/dashboard/account-security') },
          { label: 'Dashboard', onClick: () => navigate('/dashboard') },
          { label: 'My Record', onClick: () => navigate(studentRecordPath) },
          { label: 'Announcements', onClick: () => navigate('/dashboard/announcements') },
        ];

  return (
    <header className="bg-white border-b border-border sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-3 pr-8 border-r border-border mr-4 h-full">
            <div 
              className="w-8 h-8 rounded-lg text-white flex items-center justify-center"
              style={{ backgroundColor: school?.primaryColor || 'var(--primary)' }}
            >
              <School size={18} />
            </div>
            <span className="text-lg font-heading font-extrabold text-slate-800">
              {school?.name || 'School OS'}
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex flex-1 h-full items-center gap-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.path}
                end={link.path === '/dashboard'}
                className={({ isActive }) =>
                  `px-4 h-full flex items-center text-sm font-semibold transition-colors border-b-2 ${
                    isActive
                      ? 'border-primary text-primary'
                      : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right side actions */}
          <div className="flex items-center gap-4">
            {/* Search */}
            <div className="relative hidden lg:block w-72">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder={isAdmin ? 'Search students, staff, files...' : 'Search pages...'}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="pl-9 bg-slate-50 border-transparent focus-visible:ring-primary focus-visible:border-primary rounded-full h-9"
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
                  {notifications.length > 0 ? <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-destructive rounded-full ring-2 ring-white" /> : null}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                {notifications.length > 0 ? notifications.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => navigate(item.path || (item.id === 'pending-results' ? '/dashboard/results-review' : '/dashboard/announcements'))}
                    className="block cursor-pointer py-3"
                  >
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">{item.note}</p>
                  </DropdownMenuItem>
                )) : (
                  <DropdownMenuItem className="text-sm text-slate-500">No notifications yet</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Vertical divider */}
            <div className="mx-2 hidden h-8 w-px bg-border sm:block" />

            {/* Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-bold text-slate-800">
                      {user?.firstName ? `${user.firstName} ${user.lastName}` : 'School OS Account'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {user?.role === 'admin' ? 'Administrator' : user?.role === 'teacher' ? 'Teacher' : 'Student / Parent'}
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
    </header>
  );
}
