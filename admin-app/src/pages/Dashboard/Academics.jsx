import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Download,
  Lock,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { ConfirmModal } from '../../components/common/Modal';
import PageLoader from '../../components/common/PageLoader';
import { toast } from '../../hooks/use-toast';
import { settingsService, teacherService } from '../../services';
import useAuthStore from '../../store/authStore';
import { isValidAcademicSession } from '../../utils/validation';

const defaultTerms = [
  { name: 'First Term', startDate: '', endDate: '' },
  { name: 'Second Term', startDate: '', endDate: '' },
  { name: 'Third Term', startDate: '', endDate: '' },
];

const classSeriesPresets = [
  { label: 'Nursery 1-3', level: 'Nursery', names: ['Nursery 1', 'Nursery 2', 'Nursery 3'] },
  { label: 'Primary 1-6', level: 'Primary', names: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6'] },
  { label: 'JSS 1-3', level: 'Junior Secondary', names: ['JSS 1', 'JSS 2', 'JSS 3'] },
  { label: 'SS 1-3', level: 'Senior Secondary', names: ['SS 1', 'SS 2', 'SS 3'] },
];

const subjectPresets = [
  { name: 'Mathematics', code: 'MTH' },
  { name: 'English Language', code: 'ENG' },
  { name: 'Basic Science', code: 'BSC' },
  { name: 'Basic Technology', code: 'BTE' },
  { name: 'Computer Studies', code: 'ICT' },
  { name: 'Social Studies', code: 'SOS' },
  { name: 'Civic Education', code: 'CIV' },
  { name: 'Business Studies', code: 'BUS' },
  { name: 'Agricultural Science', code: 'AGR' },
  { name: 'Biology', code: 'BIO' },
  { name: 'Chemistry', code: 'CHE' },
  { name: 'Physics', code: 'PHY' },
  { name: 'Economics', code: 'ECO' },
  { name: 'Government', code: 'GOV' },
  { name: 'Literature in English', code: 'LIT' },
];

function formatDate(value) {
  if (!value) return 'Not set';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not set';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toInputDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function getTermStatus(term, school, session) {
  const currentSessionId = school?.currentSession?._id || school?.currentSession;
  const sessionId = session?._id || session?.id;
  if (currentSessionId === sessionId && school?.currentTerm === term?.name) return 'active';
  const termOrder = ['First Term', 'Second Term', 'Third Term'];
  const currentIndex = termOrder.indexOf(school?.currentTerm);
  const termIndex = termOrder.indexOf(term?.name);
  if (currentSessionId === sessionId && termIndex < currentIndex) return 'completed';
  return 'upcoming';
}

function SessionModal({ isOpen, onClose, onSubmit, submitting, formData, setFormData, editingSession }) {
  if (!isOpen) return null;

  const updateTerm = (index, key, value) => {
    const nextTerms = [...formData.terms];
    nextTerms[index] = { ...nextTerms[index], [key]: value };
    setFormData({ ...formData, terms: nextTerms });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{editingSession ? 'Edit Academic Session' : 'Create New Session'}</h2>
            <p className="mt-1 text-sm text-slate-500">Manage the academic calendar, session dates, and term windows.</p>
          </div>
          <button onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700">
            Close
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input label="Session Name" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 md:mt-8">
              <input id="active-session" type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
              <label htmlFor="active-session" className="text-sm font-medium text-slate-700">Set as active session</label>
            </div>
            <Input label="Session Start Date" type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
            <Input label="Session End Date" type="date" value={formData.endDate} onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
          </div>

          <div className="rounded-2xl border border-slate-200 p-5">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Terms</h3>
            <div className="space-y-4">
              {formData.terms.map((term, index) => (
                <div key={term.name} className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 md:grid-cols-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{term.name}</p>
                  </div>
                  <Input label="Start Date" type="date" value={term.startDate} onChange={(e) => updateTerm(index, 'startDate', e.target.value)} className="mb-0" />
                  <Input label="End Date" type="date" value={term.endDate} onChange={(e) => updateTerm(index, 'endDate', e.target.value)} className="mb-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" loading={submitting}>{editingSession ? 'Save Changes' : 'Create Session'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Academics() {
  const updateSchool = useAuthStore((state) => state.updateSchool);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingStructure, setSavingStructure] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [settingsData, setSettingsData] = useState({ school: null, sessions: [], classes: [], subjects: [] });
  const [staffOptions, setStaffOptions] = useState([]);
  const [editingSession, setEditingSession] = useState(null);
  const [formData, setFormData] = useState({ name: '', startDate: '', endDate: '', isActive: false, terms: defaultTerms });
  const [customClass, setCustomClass] = useState({ name: '', level: 'Primary' });
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });
  const [activeSection, setActiveSection] = useState('sessions');
  const [timetableDraft, setTimetableDraft] = useState({ classId: '', day: 'Monday', time: '', subject: '', teacherId: '', status: 'draft' });
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [subjectAllocation, setSubjectAllocation] = useState({});
  const [allocatingClass, setAllocatingClass] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const [res, staffRes] = await Promise.all([
        settingsService.getSettings(),
        teacherService.getAll().catch(() => ({ data: [] })),
      ]);
      setSettingsData(res.data || { school: null, sessions: [], classes: [], subjects: [] });
      setStaffOptions(staffRes.data || []);
      
      const allocations = {};
      if (res.data?.classes) {
        res.data.classes.forEach((c) => {
          allocations[c._id] = c.subjects || [];
        });
      }
      setSubjectAllocation(allocations);

      setTimetableDraft((current) => ({
        ...current,
        classId: current.classId || res.data?.classes?.[0]?._id || '',
        subject: current.subject || res.data?.subjects?.[0]?.name || '',
        teacherId: current.teacherId || (staffRes.data || []).find((staff) => staff.role === 'teacher')?._id || '',
      }));
      if (res.data?.school) updateSchool(res.data.school);
    } catch (err) {
      console.error('Failed to load academic settings', err);
      toast({
        variant: 'destructive',
        title: 'Unable to load academics',
        description: err.response?.data?.error || 'Academic settings could not be loaded.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  useEffect(() => {
    if (!timetableDraft.classId) return;
    settingsService.getTimetable({ classId: timetableDraft.classId })
      .then((res) => {
        setTimetableEntries(res.data || []);
      })
      .catch((err) => {
        console.error('Failed to load timetable entries:', err);
      });
  }, [timetableDraft.classId]);

  const sessions = settingsData.sessions || [];
  const school = settingsData.school || null;
  const activeSession = useMemo(
    () =>
      sessions.find((session) => school?.currentSession?._id === session._id || school?.currentSession === session._id) ||
      sessions.find((session) => session.isActive) ||
      null,
    [sessions, school]
  );
  const currentTerm = activeSession?.terms?.find((term) => term.name === school?.currentTerm) || activeSession?.terms?.[0] || null;

  const openCreateModal = () => {
    setEditingSession(null);
    setFormData({ name: '', startDate: '', endDate: '', isActive: false, terms: defaultTerms });
    setIsModalOpen(true);
  };

  const openEditModal = (session) => {
    setEditingSession(session);
    setFormData({
      name: session.name || '',
      startDate: toInputDate(session.startDate),
      endDate: toInputDate(session.endDate),
      isActive: Boolean(session.isActive),
      terms: (session.terms?.length ? session.terms : defaultTerms).map((term) => ({
        name: term.name,
        startDate: toInputDate(term.startDate),
        endDate: toInputDate(term.endDate),
      })),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isValidAcademicSession(formData.name)) {
      toast({
        variant: 'destructive',
        title: 'Invalid session name',
        description: 'Use yyyy/yyyy format, for example 2026/2027.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        isActive: formData.isActive,
        terms: formData.terms.map((term) => ({
          name: term.name,
          startDate: term.startDate || undefined,
          endDate: term.endDate || undefined,
        })),
      };

      if (editingSession) await settingsService.updateSession(editingSession._id, payload);
      else await settingsService.createSession(payload);

      setIsModalOpen(false);
      await loadSettings();
      toast({
        variant: 'success',
        title: editingSession ? 'Session updated' : 'Session created',
        description: `${formData.name || 'Academic session'} has been saved successfully.`,
      });
    } catch (err) {
      console.error('Failed to save session', err);
      toast({
        variant: 'destructive',
        title: 'Session save failed',
        description: err.response?.data?.error || 'The academic session could not be saved.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleActivateTerm = async (sessionId, termName) => {
    try {
      await settingsService.activateSession(sessionId, { termName });
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Academic period updated',
        description: `${termName} is now the active term.`,
      });
    } catch (err) {
      console.error('Failed to activate session/term', err);
      toast({
        variant: 'destructive',
        title: 'Activation failed',
        description: err.response?.data?.error || 'The selected term could not be activated.',
      });
    }
  };

  const handleCreateClassSeries = async (preset) => {
    try {
      setSavingStructure(true);
      await Promise.all(
        preset.names.map((name) =>
          settingsService.createClass({
            name,
            level: preset.level,
          }).catch((err) => {
            const message = err.response?.data?.error || '';
            if (!message.toLowerCase().includes('duplicate')) {
              throw err;
            }
          })
        )
      );
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Class series created',
        description: `${preset.label} has been added to your academic structure.`,
      });
    } catch (err) {
      console.error('Failed to create class series', err);
      toast({
        variant: 'destructive',
        title: 'Class creation failed',
        description: err.response?.data?.error || 'The selected class series could not be created.',
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const handleCreateCustomClass = async (event) => {
    event.preventDefault();
    if (!customClass.name.trim()) return;
    try {
      setSavingStructure(true);
      await settingsService.createClass({ name: customClass.name.trim(), level: customClass.level });
      setCustomClass({ name: '', level: 'Primary' });
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Class created',
        description: `${customClass.name.trim()} is now available for enrollment and teacher assignment.`,
      });
    } catch (err) {
      console.error('Failed to create class', err);
      toast({
        variant: 'destructive',
        title: 'Class creation failed',
        description: err.response?.data?.error || 'The class could not be created.',
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const handleCreateSubject = async (event) => {
    event.preventDefault();
    if (!newSubject.name.trim()) return;
    try {
      setSavingStructure(true);
      await settingsService.createSubject({ name: newSubject.name.trim(), code: newSubject.code.trim() || undefined });
      setNewSubject({ name: '', code: '' });
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Subject created',
        description: `${newSubject.name.trim()} is ready to assign to teachers.`,
      });
    } catch (err) {
      console.error('Failed to create subject', err);
      toast({
        variant: 'destructive',
        title: 'Subject creation failed',
        description: err.response?.data?.error || 'The subject could not be created.',
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const handleAddSubjectPreset = async (subject) => {
    try {
      setSavingStructure(true);
      await settingsService.createSubject(subject);
      await loadSettings();
      toast({ variant: 'success', title: 'Subject added', description: `${subject.name} is now available.` });
    } catch (err) {
      const message = err.response?.data?.error || 'The subject could not be added.';
      toast({
        variant: message.toLowerCase().includes('unique') || message.toLowerCase().includes('duplicate') ? 'default' : 'destructive',
        title: message.toLowerCase().includes('unique') || message.toLowerCase().includes('duplicate') ? 'Subject already exists' : 'Subject failed',
        description: message,
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const requestDelete = (type, item) => {
    setDeleteTarget({ type, id: item._id, name: item.name });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      setSavingStructure(true);

      if (deleteTarget.type === 'class') {
        await settingsService.deleteClass(deleteTarget.id);
      } else {
        await settingsService.deleteSubject(deleteTarget.id);
      }

      await loadSettings();
      toast({
        variant: 'success',
        title: deleteTarget.type === 'class' ? 'Class removed' : 'Subject removed',
        description: `${deleteTarget.name} has been removed from active ${deleteTarget.type === 'class' ? 'classes' : 'subjects'}.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: deleteTarget.type === 'class' ? 'Class removal failed' : 'Subject removal failed',
        description: err.response?.data?.error || `The ${deleteTarget.type} could not be removed.`,
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const handleAssignClassTeacher = async (classId, teacherId) => {
    try {
      await settingsService.assignClassTeacher(classId, teacherId || null);
      await loadSettings();
      toast({ variant: 'success', title: 'Class teacher updated', description: 'The class teacher assignment has been saved.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Assignment failed', description: err.response?.data?.error || 'Class teacher could not be updated.' });
    }
  };

  const toggleSubjectAllocation = (classId, subjectId) => {
    setSubjectAllocation((current) => {
      const selected = new Set(current[classId] || []);
      if (selected.has(subjectId)) selected.delete(subjectId);
      else selected.add(subjectId);
      return { ...current, [classId]: Array.from(selected) };
    });
  };

  const handleSaveDraft = async () => {
    try {
      await settingsService.saveTimetableEntry({
        classId: timetableDraft.classId,
        day: timetableDraft.day,
        time: timetableDraft.time,
        subject: timetableDraft.subject,
        teacherId: timetableDraft.teacherId,
        status: 'draft',
      });
      const res = await settingsService.getTimetable({ classId: timetableDraft.classId });
      setTimetableEntries(res.data || []);
      toast({ variant: 'success', title: 'Draft saved', description: 'Timetable draft is ready for review.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Save failed', description: err.response?.data?.error || 'Failed to save timetable draft.' });
    }
  };

  const handleApproveTimetable = async () => {
    try {
      await settingsService.approveTimetable(timetableDraft.classId);
      const res = await settingsService.getTimetable({ classId: timetableDraft.classId });
      setTimetableEntries(res.data || []);
      toast({ variant: 'success', title: 'Timetable approved', description: 'Approved timetable entries can now be shown on teacher, student, and class profiles.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Approval failed', description: err.response?.data?.error || 'Failed to approve timetable.' });
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await settingsService.deleteTimetableEntry(id);
      const res = await settingsService.getTimetable({ classId: timetableDraft.classId });
      setTimetableEntries(res.data || []);
      toast({ variant: 'success', title: 'Lesson removed', description: 'The lesson has been removed from the timetable.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err.response?.data?.error || 'Failed to delete lesson.' });
    }
  };

  if (loading) {
    return <PageLoader label="Loading academic sessions..." />;
  }

  const progress = activeSession?.startDate && activeSession?.endDate
    ? Math.max(0, Math.min(100, Math.round(((new Date() - new Date(activeSession.startDate)) / (new Date(activeSession.endDate) - new Date(activeSession.startDate))) * 100)))
    : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-heading font-extrabold tracking-tight text-slate-900">Academics</h1>
          <p className="mt-1 text-base text-slate-500">Manage sessions, classes, and subjects in focused sections.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={openCreateModal} className={`${activeSection === 'sessions' ? '' : 'hidden'} bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700`}>
          Create New Session
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {[
          { id: 'sessions', label: 'Sessions' },
          { id: 'terms', label: 'Terms' },
          { id: 'timetable', label: 'Timetable' },
          { id: 'classes', label: 'Classes' },
          { id: 'subjects', label: 'Subjects' },
        ].map((section) => (
          <button
            key={section.id}
            type="button"
            onClick={() => setActiveSection(section.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${activeSection === section.id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {section.label}
          </button>
        ))}
      </div>

      <div className={activeSection === 'sessions' ? 'grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,2fr)_420px]' : 'grid grid-cols-1 gap-8'}>
        <div className={`${activeSection === 'sessions' || activeSection === 'terms' ? 'space-y-8' : 'hidden'}`}>
          <section className={`${activeSection === 'terms' ? 'hidden' : ''} rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm`}>
            {activeSession ? (
              <>
                <div className="mb-6 flex items-start justify-between gap-6">
                  <div>
                    <span className="rounded-full bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-700">Active</span>
                    <h2 className="mt-4 text-2xl font-bold text-slate-900">{activeSession.name} Academic Session</h2>
                  </div>
                  <div className="rounded-[20px] bg-blue-50 px-6 py-5 text-right">
                    <p className="text-sm text-slate-500">Current Term</p>
                    <p className="text-3xl font-bold text-blue-600">{school?.currentTerm || 'Not set'}</p>
                  </div>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                      <CalendarDays size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Session Start</p>
                      <p className="text-xl font-bold text-slate-900">{formatDate(activeSession.startDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-5">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                      <CalendarDays size={24} />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Session End</p>
                      <p className="text-xl font-bold text-slate-900">{formatDate(activeSession.endDate)}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex items-center gap-8 border-t border-slate-200 pt-6 text-sm">
                  <button onClick={() => openEditModal(activeSession)} className="flex items-center gap-2 font-medium text-blue-600 hover:text-blue-700">
                    <PenLine size={18} /> Edit Dates
                  </button>
                  <button className="flex items-center gap-2 font-medium text-slate-500 hover:text-slate-700">
                    <Download size={18} /> Download Calendar
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
                <p className="text-lg font-semibold text-slate-700">No academic session configured yet.</p>
                <p className="mt-2 text-slate-500">Create your first session to manage terms and active periods.</p>
              </div>
            )}
          </section>

          <section className={activeSection === 'sessions' || activeSection === 'terms' ? '' : 'hidden'}>
            <div className="mb-5 flex items-center gap-3">
              <Sparkles size={18} className="text-slate-400" />
              <h2 className="text-2xl font-bold text-slate-900">Term Management</h2>
            </div>
            <p className="mb-5 rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
              Terms can be set active manually, and the app will automatically switch to the term whose date window includes today.
            </p>
            <div className="grid gap-5 lg:grid-cols-3">
              {(activeSession?.terms || defaultTerms).map((term) => {
                const status = activeSession ? getTermStatus(term, school, activeSession) : 'upcoming';
                const isActive = status === 'active';
                const isCompleted = status === 'completed';
                return (
                  <div key={term.name} className={`rounded-[22px] border bg-white p-6 shadow-sm ${isActive ? 'border-blue-500 ring-2 ring-blue-100' : isCompleted ? 'border-slate-200' : 'border-amber-300'}`}>
                    <div className="flex items-start justify-between">
                      <h3 className={`text-xl font-bold ${isActive ? 'text-blue-600' : 'text-slate-900'}`}>{term.name.replace('First', 'Term 1').replace('Second', 'Term 2').replace('Third', 'Term 3')}</h3>
                      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${isActive ? 'bg-blue-600 text-white' : isCompleted ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'}`}>
                        {isActive ? 'ACTIVE' : isCompleted ? 'Completed' : 'Upcoming'}
                      </span>
                    </div>
                    <p className="mt-6 text-lg font-semibold text-slate-800">{formatDate(term.startDate)} - {formatDate(term.endDate)}</p>
                    <p className="mt-2 text-sm text-slate-500">
                      {term.startDate && term.endDate
                        ? `${Math.max(1, Math.round((new Date(term.endDate) - new Date(term.startDate)) / (1000 * 60 * 60 * 24 * 7)))} Weeks`
                        : 'Dates not set'}
                    </p>
                    <div className="mt-6 border-t border-slate-200 pt-4">
                      {isActive ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-slate-700">Open</span>
                          <button onClick={() => openEditModal(activeSession)} className="text-sm font-medium text-blue-600 hover:text-blue-700">Manage</button>
                        </div>
                      ) : (
                        <Button variant="outline" onClick={() => activeSession && handleActivateTerm(activeSession._id, term.name)} className="w-full border-slate-300 bg-white text-slate-700 hover:bg-slate-50">
                          {isCompleted ? 'Review Term' : 'Set as Active'}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`${activeSection === 'terms' ? 'hidden' : ''} overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm`}>
            <div className="flex items-center justify-between border-b border-slate-200 px-8 py-6">
              <h2 className="text-2xl font-bold text-slate-900">All Academic Sessions</h2>
              <div className="flex gap-4 text-slate-400">
                <Sparkles size={20} />
                <Sparkles size={20} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/70">
                  <tr className="text-sm uppercase tracking-[0.14em] text-slate-500">
                    <th className="px-8 py-5">Session Name</th>
                    <th className="px-8 py-5">Status</th>
                    <th className="px-8 py-5">Terms</th>
                    <th className="px-8 py-5">Duration</th>
                    <th className="px-8 py-5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session) => {
                    const isCurrent = school?.currentSession?._id === session._id || school?.currentSession === session._id || session.isActive;
                    return (
                      <tr key={session._id} className="border-t border-slate-200">
                        <td className="px-8 py-6 text-lg font-medium text-slate-900">{session.name}</td>
                        <td className="px-8 py-6">
                          <span className={`rounded-full px-4 py-2 text-sm font-semibold ${isCurrent ? 'bg-emerald-100 text-emerald-700' : new Date(session.startDate) > new Date() ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                            {isCurrent ? 'Active' : new Date(session.startDate) > new Date() ? 'Upcoming' : 'Completed'}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-sm text-blue-600">{session.terms?.length ? `View ${session.terms.length} Terms` : 'No terms yet'}</td>
                        <td className="px-8 py-6 text-sm text-slate-500">{formatDate(session.startDate)} - {formatDate(session.endDate)}</td>
                        <td className="px-8 py-6">
                          <div className="flex items-center gap-5">
                            <button onClick={() => openEditModal(session)} className="text-blue-600 hover:text-blue-700">
                              <PenLine size={18} />
                            </button>
                            {!isCurrent ? (
                              <button onClick={() => handleActivateTerm(session._id, session.terms?.[0]?.name || 'First Term')} className="text-slate-500 hover:text-slate-700">
                                <ChevronRight size={18} />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className={activeSection === 'sessions' ? 'space-y-8' : 'space-y-8'}>
          <section className={`${activeSection === 'timetable' ? '' : 'hidden'} rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm`}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Timetable</h2>
                <p className="mt-1 text-sm text-slate-500">Create, edit, approve, and publish teaching schedule drafts for classes and teachers.</p>
              </div>
              <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-700">Admin approval required</span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Class</label>
                <select value={timetableDraft.classId} onChange={(e) => setTimetableDraft((current) => ({ ...current, classId: e.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                  {settingsData.classes.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Day</label>
                <select value={timetableDraft.day} onChange={(e) => setTimetableDraft((current) => ({ ...current, day: e.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => <option key={day} value={day}>{day}</option>)}
                </select>
              </div>
              <Input label="Time" value={timetableDraft.time} onChange={(e) => setTimetableDraft((current) => ({ ...current, time: e.target.value }))} placeholder="08:00 - 08:40" />
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Subject</label>
                <select value={timetableDraft.subject} onChange={(e) => setTimetableDraft((current) => ({ ...current, subject: e.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                  {settingsData.subjects.map((item) => <option key={item._id} value={item.name}>{item.name}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Teacher</label>
                <select value={timetableDraft.teacherId} onChange={(e) => setTimetableDraft((current) => ({ ...current, teacherId: e.target.value }))} className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                  {staffOptions.filter((staff) => staff.role === 'teacher').map((staff) => <option key={staff._id} value={staff._id}>{staff.firstName} {staff.lastName}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-3">
              <Button variant="outline" onClick={handleSaveDraft}>Save Draft</Button>
              <Button onClick={handleApproveTimetable}>Approve Timetable</Button>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-5">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => {
                const dayEntries = timetableEntries.filter((e) => e.day === day);
                const hasDraftPreview = timetableDraft.day === day && timetableDraft.time && timetableDraft.subject && !dayEntries.some(e => e.time === timetableDraft.time);

                return (
                  <div key={day} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <h3 className="border-b border-slate-200 pb-2 text-center text-sm font-bold text-slate-800">{day}</h3>
                    {dayEntries.map((entry) => (
                      <div key={entry.id} className="relative rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-sm">
                        <p className="font-bold text-slate-900">{entry.subject?.name || 'Subject'}</p>
                        <p className="mt-1 text-xs text-slate-500">{entry.time}</p>
                        <p className="mt-1 text-xs text-slate-400">{entry.teacher ? `${entry.teacher.firstName} ${entry.teacher.lastName}`.trim() : ''}</p>
                        <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${entry.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                          {entry.status === 'approved' ? 'Approved' : 'Draft'}
                        </span>
                        <button type="button" onClick={() => handleDeleteEntry(entry.id)} className="absolute right-2 top-2 rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete lesson">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                    {hasDraftPreview && (
                      <div className="rounded-xl border border-dashed border-blue-300 bg-blue-50/50 p-3 text-sm shadow-sm opacity-70">
                        <p className="font-bold text-blue-900">{timetableDraft.subject || 'Subject'}</p>
                        <p className="mt-1 text-xs text-blue-700">{timetableDraft.time} (Preview)</p>
                        <p className="mt-1 text-xs text-blue-600">Draft</p>
                      </div>
                    )}
                    {!dayEntries.length && !hasDraftPreview && (
                      <p className="py-6 text-center text-xs text-slate-400">No lessons</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`${activeSection === 'sessions' ? 'hidden' : ''} rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm`}>
            <h2 className="text-2xl font-bold text-slate-900">{activeSection === 'classes' ? 'Classes' : activeSection === 'subjects' ? 'Subjects' : 'Academic Structure'}</h2>
            <p className="mt-1 text-sm text-slate-500">Create classes and subjects here, then assign them to teachers from Staff Management.</p>

            <div className="mt-6 grid gap-6">
              <div className={`${activeSection === 'subjects' ? 'hidden' : ''} rounded-2xl border border-slate-200 p-5`}>
                <h3 className="text-lg font-bold text-slate-900">Generate Class Series</h3>
                <p className="mt-1 text-sm text-slate-500">Use a preset to create each class separately, for example `Primary 1` to `Primary 6`.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {classSeriesPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleCreateClassSeries(preset)}
                      disabled={savingStructure}
                      className="rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <p className="font-semibold text-slate-900">{preset.label}</p>
                      <p className="mt-1 text-xs text-slate-500">{preset.names.join(', ')}</p>
                    </button>
                  ))}
                </div>

                <form onSubmit={handleCreateCustomClass} className="mt-6 space-y-3 border-t border-slate-200 pt-5">
                  <h4 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Add Single Custom Class</h4>
                  <Input label="Class Name" value={customClass.name} onChange={(e) => setCustomClass({ ...customClass, name: e.target.value })} placeholder="Grade 11 A" />
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">Level</label>
                    <select value={customClass.level} onChange={(e) => setCustomClass({ ...customClass, level: e.target.value })} className="w-full rounded-md border border-input bg-slate-50 px-3 py-2 text-sm">
                      <option value="Nursery">Nursery</option>
                      <option value="Primary">Primary</option>
                      <option value="Junior Secondary">Junior Secondary</option>
                      <option value="Senior Secondary">Senior Secondary</option>
                    </select>
                  </div>
                  <Button type="submit" variant="outline" loading={savingStructure}>Add Custom Class</Button>
                </form>
                <div className="mt-4 space-y-2">
                  {settingsData.classes.map((item) => (
                    <div key={item._id} className="grid gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm md:grid-cols-[1fr_120px_200px_160px_auto] md:items-center">
                      <span className="font-medium text-slate-800">{item.name}</span>
                      <span className="text-slate-500">{item.level}</span>
                      <select value={item.classTeacher?._id || ''} onChange={(e) => handleAssignClassTeacher(item._id, e.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                        <option value="">No class teacher</option>
                        {staffOptions.filter((staff) => staff.role === 'teacher').map((staff) => (
                          <option key={staff._id} value={staff._id}>{staff.firstName} {staff.lastName}</option>
                        ))}
                      </select>
                      <button type="button" onClick={() => setAllocatingClass(item)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        Subjects ({(subjectAllocation[item._id] || []).length})
                      </button>
                      <button type="button" onClick={() => requestDelete('class', item)} className="justify-self-start rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 md:justify-self-end" title="Remove class">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`${activeSection === 'classes' ? 'hidden' : ''} rounded-2xl border border-slate-200 p-5`}>
                <h3 className="text-lg font-bold text-slate-900">Create Subject</h3>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-800">Common subjects</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {subjectPresets.map((subject) => (
                      <button
                        key={subject.code}
                        type="button"
                        onClick={() => handleAddSubjectPreset(subject)}
                        disabled={savingStructure || settingsData.subjects.some((item) => item.name.toLowerCase() === subject.name.toLowerCase())}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {subject.name}
                      </button>
                    ))}
                  </div>
                </div>
                <form onSubmit={handleCreateSubject} className="mt-4 space-y-3">
                  <Input label="Subject Name" value={newSubject.name} onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })} placeholder="Mathematics" />
                  <Input label="Subject Code" value={newSubject.code} onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })} placeholder="MTH" />
                  <Button type="submit" variant="outline" loading={savingStructure}>Add Subject</Button>
                </form>
                <div className="mt-4 space-y-2">
                  {settingsData.subjects.map((item) => (
                    <div key={item._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                      <span className="font-medium text-slate-800">{item.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-slate-500">{item.code || 'No code'}</span>
                        <button type="button" onClick={() => requestDelete('subject', item)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Remove subject">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="hidden">
            <h2 className="text-2xl font-bold text-slate-900">Configuration</h2>
            <div className="mt-8 space-y-8">
              {[
                {
                  title: 'Holiday Calendar',
                  description: 'Configure public holidays and school breaks for the active session.',
                  icon: Sparkles,
                  color: 'bg-purple-100 text-purple-600',
                },
                {
                  title: 'Promotions Setup',
                  description: 'Define grade promotion criteria and automated rules.',
                  icon: ChevronRight,
                  color: 'bg-amber-100 text-amber-600',
                },
                {
                  title: 'Term Lock Rules',
                  description: 'Set automatic grade locking dates for teachers.',
                  icon: Lock,
                  color: 'bg-red-100 text-red-500',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start justify-between gap-4">
                  <div className="flex gap-4">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.color}`}>
                      <item.icon size={24} />
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-500">{item.description}</p>
                    </div>
                  </div>
                  <ChevronRight size={20} className="mt-4 text-slate-400" />
                </div>
              ))}
            </div>
          </section>

          <section className={`${activeSection === 'sessions' ? '' : 'hidden'} overflow-hidden rounded-[24px] bg-blue-600 p-8 text-white shadow-xl`}>
            <h2 className="text-2xl font-bold">Session Progress</h2>
            <p className="mt-2 text-base text-blue-100">{activeSession?.name || 'No active session'}</p>
            <div className="mt-10 space-y-8">
              <div>
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span>Days Completed</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-4 rounded-full bg-blue-900/40">
                  <div className="h-4 rounded-full bg-white" style={{ width: `${progress}%` }} />
                </div>
              </div>
              <div>
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span>{currentTerm?.name || 'Current Term'}</span>
                  <span>{currentTerm?.startDate && currentTerm?.endDate ? 'Configured' : 'Pending'}</span>
                </div>
                <div className="h-4 rounded-full bg-blue-900/40">
                  <div className="h-4 rounded-full bg-emerald-400" style={{ width: `${currentTerm?.startDate && currentTerm?.endDate ? 100 : 25}%` }} />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SessionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        submitting={submitting}
        formData={formData}
        setFormData={setFormData}
        editingSession={editingSession}
      />
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={`Remove ${deleteTarget?.type === 'class' ? 'class' : 'subject'}?`}
        message={
          deleteTarget
            ? `This will remove "${deleteTarget.name}" from active ${deleteTarget.type === 'class' ? 'classes' : 'subjects'}. You can recreate it later if needed.`
            : ''
        }
        confirmLabel="Remove"
        loading={savingStructure}
        confirmValue={deleteTarget?.type === 'class' ? deleteTarget.name : undefined}
      />

      {allocatingClass && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Assign Subjects</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select subjects offered in <span className="font-semibold text-slate-800">{allocatingClass.name}</span>
                </p>
              </div>
              <button onClick={() => setAllocatingClass(null)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">Close</button>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {settingsData.subjects.map((subject) => {
                const selected = (subjectAllocation[allocatingClass._id] || []).includes(subject._id);
                return (
                  <button
                    key={subject._id}
                    type="button"
                    onClick={() => toggleSubjectAllocation(allocatingClass._id, subject._id)}
                    className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${
                      selected
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-200 hover:bg-blue-50'
                    }`}
                  >
                    <span className="block truncate">{subject.name}</span>
                    {subject.code && <span className="mt-0.5 block text-xs opacity-60">{subject.code}</span>}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="text-sm text-slate-500">
                {(subjectAllocation[allocatingClass._id] || []).length} subject(s) selected
              </span>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setAllocatingClass(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await settingsService.allocateClassSubjects(
                        allocatingClass._id,
                        subjectAllocation[allocatingClass._id] || []
                      );
                      await loadSettings();
                      setAllocatingClass(null);
                      toast({ variant: 'success', title: 'Subjects saved', description: `Subject allocation for ${allocatingClass.name} has been updated.` });
                    } catch (err) {
                      toast({ variant: 'destructive', title: 'Save failed', description: err.response?.data?.error || 'Could not save subject allocations.' });
                    }
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Save Allocation
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
