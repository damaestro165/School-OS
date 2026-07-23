import { useEffect, useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import Input from '../../components/common/Input';
import { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { announcementService } from '../../services';
import useAuthStore from '../../store/authStore';

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function Announcements() {
  const role = useAuthStore((state) => state.user?.role);
  const isAdmin = role === 'admin';
  const canPublish = role === 'admin' || role === 'teacher';
  const audience = role === 'teacher' ? undefined : role === 'student' ? 'students' : undefined;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'general',
    audience: role === 'teacher' ? 'students' : 'all',
  });

  const loadAnnouncements = async () => {
    const res = await announcementService.getAll({
      limit: 50,
      ...(audience ? { audience } : {}),
    });
    setAnnouncements(res.data || []);
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadAnnouncements();
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load announcements',
          description: err.response?.data?.error || 'Announcements could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await announcementService.create(formData);
      setFormData({ title: '', message: '', priority: 'general', audience: role === 'teacher' ? 'students' : 'all' });
      await loadAnnouncements();
      toast({
        variant: 'success',
        title: 'Announcement published',
        description: 'The announcement has been posted successfully.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Publish failed',
        description: err.response?.data?.error || 'The announcement could not be published.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await announcementService.delete(id);
      setAnnouncements((current) => current.filter((item) => item._id !== id));
      toast({
        variant: 'success',
        title: 'Announcement deleted',
        description: 'The announcement has been removed.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: err.response?.data?.error || 'The announcement could not be deleted.',
      });
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading announcements...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
          Announcements <Megaphone className="text-blue-500" size={24} />
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isAdmin
            ? 'Publish school-wide notices and keep an admin history of communications.'
            : role === 'teacher'
              ? 'Publish notices to students in your assigned form class and subject classes.'
            : 'Read the latest school notices shared with your role.'}
        </p>
      </div>

      <div className={`grid grid-cols-1 gap-6 ${canPublish ? 'xl:grid-cols-[1fr_1.1fr]' : ''}`}>
        {canPublish ? (
          <form onSubmit={handleSubmit} className="card p-6">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">New Announcement</h2>
            <div className="mt-4">
              <Input label="Title" value={formData.title} onChange={(event) => setFormData((current) => ({ ...current, title: event.target.value }))} required />
              <Textarea label="Message" value={formData.message} onChange={(event) => setFormData((current) => ({ ...current, message: event.target.value }))} required />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Select label="Priority" value={formData.priority} onChange={(event) => setFormData((current) => ({ ...current, priority: event.target.value }))}>
                  <option value="general">General</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </Select>
                <Select label="Audience" value={formData.audience} onChange={(event) => setFormData((current) => ({ ...current, audience: event.target.value }))}>
                  {isAdmin ? <option value="all">All</option> : null}
                  {isAdmin ? <option value="staff">Staff</option> : null}
                  <option value="students">{role === 'teacher' ? 'My Class & Subject Students' : 'Students'}</option>
                </Select>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={saving}>Publish</Button>
            </div>
          </form>
        ) : null}

        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Announcement History</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {announcements.length > 0 ? announcements.map((item) => (
              <div key={item._id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <Badge variant={item.priority === 'urgent' ? 'danger' : item.priority === 'important' ? 'warning' : 'primary'}>
                        {item.priority}
                      </Badge>
                      <Badge variant="gray">{item.audience}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{item.message}</p>
                    <p className="mt-3 text-xs text-slate-400">
                      Published {formatDate(item.publishedAt)} by {item.publishedBy?.firstName} {item.publishedBy?.lastName}
                    </p>
                  </div>
                  {canPublish && (isAdmin || item.publishedBy?._id) ? (
                    <button type="button" onClick={() => handleDelete(item._id)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600">
                      <Trash2 size={16} />
                    </button>
                  ) : null}
                </div>
              </div>
            )) : (
              <div className="p-10 text-center text-slate-500">No announcements have been published yet.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
