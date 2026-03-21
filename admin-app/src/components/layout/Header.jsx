import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Bell, Search, School } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { announcementService, settingsService } from '../../services';

export default function Header() {
  const navigate = useNavigate();
  const { user, school, logout } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [classes, setClasses] = useState([]);
  // We'll default to admin for visual testing if role isn't set
  const isAdmin = user?.role === 'admin' || !user?.role;

  const adminLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Students', path: '/dashboard/students' },
    { label: 'Staff', path: '/dashboard/staff' },
    { label: 'Finances', path: '/dashboard/finances' },
    { label: 'Academics', path: '/dashboard/academics' },
    { label: 'Reports', path: '/dashboard/reports' },
    { label: 'Settings', path: '/dashboard/settings' },
  ];

  const studentLinks = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Courses', path: '/dashboard/courses' },
    { label: 'Assignments', path: '/dashboard/assignments' },
    { label: 'Grades', path: '/dashboard/grades' },
    { label: 'Schedule', path: '/dashboard/schedule' },
  ];

  const navLinks = isAdmin ? adminLinks : studentLinks;

  useEffect(() => {
    if (!isAdmin) return;

    const loadHeaderData = async () => {
      try {
        const [announcementsRes, dashboardRes, settingsRes] = await Promise.all([
          announcementService.getAll({ limit: 4 }),
          settingsService.getDashboardStats(),
          settingsService.getSettings(),
        ]);

        const announcementItems = (announcementsRes.data || []).slice(0, 3).map((item) => ({
          id: item._id,
          title: item.title,
          note: item.audience === 'all' ? 'Announcement' : `Audience: ${item.audience}`,
        }));
        const queueItem = dashboardRes.data?.pendingResults?.count
          ? [{
              id: 'pending-results',
              title: `${dashboardRes.data.pendingResults.count} pending result approvals`,
              note: 'Admin action required',
            }]
          : [];

        setNotifications([...queueItem, ...announcementItems]);
        setClasses(settingsRes.data?.classes || []);
      } catch (_err) {
        setNotifications([]);
      }
    };

    loadHeaderData();
  }, [isAdmin]);

  const searchResults = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const query = searchTerm.toLowerCase();

    const items = [
      ...adminLinks.map((link) => ({ label: link.label, path: link.path, type: 'Page' })),
      ...classes.map((item) => ({ label: item.name, path: '/dashboard/academics', type: 'Class' })),
    ];

    return items.filter((item) => item.label.toLowerCase().includes(query)).slice(0, 6);
  }, [searchTerm, classes]);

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
                placeholder="Search students, staff, files..."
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
              ) : null}
            </div>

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
                    onClick={() => navigate(item.id === 'pending-results' ? '/dashboard/results-review' : '/dashboard/announcements')}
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
            <div className="h-8 w-px bg-border mx-2" />

            {/* Profile */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50">
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-bold text-slate-800">
                      {user?.firstName ? `${user.firstName} ${user.lastName}` : 'Principal Skinner'}
                    </p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {user?.role === 'admin' ? 'Administrator' : 'Administrator'}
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
                <DropdownMenuItem onClick={() => navigate('/dashboard/settings')}>School Settings</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/dashboard/announcements')}>Announcements</DropdownMenuItem>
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
