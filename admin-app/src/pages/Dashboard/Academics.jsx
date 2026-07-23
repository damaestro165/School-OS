import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Lock,
  MessageSquare,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import Input, { Select } from '../../components/common/Input';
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

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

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
  const [structureGen, setStructureGen] = useState({ series: 'JSS', arms: 1 });
  const [newClass, setNewClass] = useState({ name: '', level: 'Primary' });
  const [newSubject, setNewSubject] = useState({ name: '', code: '' });
  const [activeSection, setActiveSection] = useState('sessions');
  const [timetableDraft, setTimetableDraft] = useState({ classId: '', day: 'Monday', time: '', subject: '', teacherId: '', status: 'draft' });
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [timetableSuggestions, setTimetableSuggestions] = useState([]);
  const [subjectAllocation, setSubjectAllocation] = useState({});
  const [allocatingClass, setAllocatingClass] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const [res, staffRes, suggestionRes] = await Promise.all([
        settingsService.getSettings(),
        teacherService.getAll().catch(() => ({ data: [] })),
        settingsService.getTimetableSuggestions().catch(() => ({ data: [] })),
      ]);
      setSettingsData(res.data || { school: null, sessions: [], classes: [], subjects: [] });
      setStaffOptions(staffRes.data || []);
      setTimetableSuggestions(Array.isArray(suggestionRes.data) ? suggestionRes.data : []);
      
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

  const handleGenerateStructure = async (event) => {
    event.preventDefault();
    const arms = structureGen.arms;
    const armLetters = ['A', 'B', 'C', 'D'].slice(0, arms);
    const seriesMap = {
      JSS: { level: 'Junior Secondary', baseNames: ['JSS 1', 'JSS 2', 'JSS 3'] },
      SSS: { level: 'Senior Secondary', baseNames: ['SS 1', 'SS 2', 'SS 3'] },
      PRIMARY: { level: 'Primary', baseNames: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6'] },
    };
    const preset = seriesMap[structureGen.series] || seriesMap.JSS;
    const names = preset.baseNames.flatMap((base) =>
      armLetters.map((letter) => `${base}${letter}`)
    );
    try {
      setSavingStructure(true);
      await Promise.all(
        names.map((name) =>
          settingsService.createClass({ name, level: preset.level }).catch((err) => {
            const message = err.response?.data?.error || '';
            if (!message.toLowerCase().includes('duplicate')) throw err;
          })
        )
      );
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Class series created',
        description: `${structureGen.series} streams with ${arms} arm(s) have been added.`,
      });
    } catch (err) {
      console.error('Failed to create class series', err);
      toast({
        variant: 'destructive',
        title: 'Class creation failed',
        description: err.response?.data?.error || 'The class series could not be created.',
      });
    } finally {
      setSavingStructure(false);
    }
  };

  const handleCreateClass = async (event) => {
    event.preventDefault();
    if (!newClass.name.trim()) return;
    try {
      setSavingStructure(true);
      await settingsService.createClass({ name: newClass.name.trim(), level: newClass.level });
      setNewClass({ name: '', level: 'Primary' });
      await loadSettings();
      toast({
        variant: 'success',
        title: 'Class created',
        description: `${newClass.name.trim()} is now available for enrollment and teacher assignment.`,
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

  const reloadTimetable = async () => {
    if (!timetableDraft.classId) return;
    const res = await settingsService.getTimetable({ classId: timetableDraft.classId });
    setTimetableEntries(res.data || []);
  };

  const reloadTimetableSuggestions = async () => {
    const res = await settingsService.getTimetableSuggestions();
    setTimetableSuggestions(Array.isArray(res.data) ? res.data : []);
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

  const handleSuggestionStatus = async (id, status) => {
    try {
      await settingsService.updateTimetableSuggestionStatus(id, status);
      await reloadTimetableSuggestions();
      toast({ variant: 'success', title: 'Suggestion updated', description: `The suggestion was marked as ${status}.` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Update failed', description: err.response?.data?.error || 'Could not update suggestion status.' });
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

      {/* ── Tab Bar ── */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {[
          { id: 'sessions', label: 'Sessions', icon: CalendarDays },
          { id: 'terms', label: 'Terms', icon: Clock },
          { id: 'classes', label: 'Classes', icon: BookOpen },
          { id: 'subjects', label: 'Subjects', icon: Award },
          { id: 'timetable', label: 'Timetable', icon: CalendarDays },
        ].map((section) => {
          const Icon = section.icon || CalendarDays;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveSection(section.id)}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                activeSection === section.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon size={16} />
              {section.label}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: SESSIONS ── */}
      {activeSection === 'sessions' && (
        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,2fr)_380px]">
          <div className="space-y-8">
            {/* Active Session Card */}
            <section className="rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm">
              {activeSession ? (
                <>
                  <div className="mb-6 flex items-start justify-between gap-6">
                    <div>
                      <span className="rounded-full bg-emerald-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Active Session
                      </span>
                      <h2 className="mt-3 text-2xl font-extrabold text-slate-900">{activeSession.name} Academic Session</h2>
                    </div>
                    <div className="rounded-[20px] bg-blue-50 px-6 py-4 text-right">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Current Term</p>
                      <p className="text-2xl font-extrabold text-blue-600">{school?.currentTerm || 'Not set'}</p>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-5">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
                        <CalendarDays size={24} />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Session Start</p>
                        <p className="text-lg font-extrabold text-slate-900">{formatDate(activeSession.startDate)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-5">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                        <CalendarDays size={24} />
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Session End</p>
                        <p className="text-lg font-extrabold text-slate-900">{formatDate(activeSession.endDate)}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex items-center gap-6 border-t border-slate-100 pt-6 text-sm">
                    <button onClick={() => openEditModal(activeSession)} className="flex items-center gap-2 font-bold text-blue-600 hover:text-blue-700">
                      <PenLine size={16} /> Edit Dates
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

            {/* All Academic Sessions Table */}
            <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-8 py-6">
                <h2 className="text-xl font-extrabold text-slate-900">All Academic Sessions</h2>
                <Button variant="outline" icon={Plus} size="sm" onClick={openCreateModal}>
                  New Session
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/70">
                    <tr className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-8 py-4">Session Name</th>
                      <th className="px-8 py-4">Status</th>
                      <th className="px-8 py-4">Start Date</th>
                      <th className="px-8 py-4">End Date</th>
                      <th className="px-8 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {sessions.length > 0 ? sessions.map((session) => (
                      <tr key={session._id} className="hover:bg-slate-50/50">
                        <td className="px-8 py-4 font-bold text-slate-900">{session.name}</td>
                        <td className="px-8 py-4">
                          {session.isCurrent ? (
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">Active</span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">Inactive</span>
                          )}
                        </td>
                        <td className="px-8 py-4 text-slate-600">{formatDate(session.startDate)}</td>
                        <td className="px-8 py-4 text-slate-600">{formatDate(session.endDate)}</td>
                        <td className="px-8 py-4 text-right">
                          <button onClick={() => openEditModal(session)} className="font-bold text-blue-600 hover:text-blue-800">
                            Edit
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="5" className="px-8 py-8 text-center text-slate-500">
                          No sessions created yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Session Progress Side Card */}
          <div>
            <section className="overflow-hidden rounded-[24px] bg-blue-600 p-8 text-white shadow-xl">
              <h2 className="text-2xl font-bold">Session Progress</h2>
              <p className="mt-2 text-base text-blue-100">{activeSession?.name || 'No active session'}</p>
              <div className="mt-10 space-y-8">
                <div>
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span>Days Completed</span>
                    <span className="font-bold">{progress}%</span>
                  </div>
                  <div className="h-4 rounded-full bg-blue-900/40">
                    <div className="h-4 rounded-full bg-white transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div>
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span>{currentTerm?.name || 'Current Term'}</span>
                    <span className="font-bold">{currentTerm?.startDate && currentTerm?.endDate ? 'Configured' : 'Pending'}</span>
                  </div>
                  <div className="h-4 rounded-full bg-blue-900/40">
                    <div className="h-4 rounded-full bg-emerald-400 transition-all duration-500" style={{ width: `${currentTerm?.startDate && currentTerm?.endDate ? 100 : 25}%` }} />
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ── TAB 2: TERMS ── */}
      {activeSection === 'terms' && (
        <div className="space-y-8">
          <section>
            <div className="mb-4 flex items-center gap-3">
              <Sparkles size={20} className="text-blue-500" />
              <h2 className="text-2xl font-extrabold text-slate-900">Term Management</h2>
            </div>
            <p className="mb-6 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm font-medium text-blue-700">
              Terms can be set active manually, and the system automatically tracks date windows and student assessment status.
            </p>

            <div className="grid gap-6 lg:grid-cols-3">
              {(activeSession?.terms || defaultTerms).map((term) => {
                const status = activeSession ? getTermStatus(term, school, activeSession) : 'upcoming';
                const isActive = status === 'active';
                const isCompleted = status === 'completed';
                return (
                  <div key={term.name} className={`rounded-[24px] border bg-white p-6 shadow-sm transition-all ${isActive ? 'border-blue-500 ring-4 ring-blue-50' : isCompleted ? 'border-slate-200' : 'border-amber-300'}`}>
                    <div className="flex items-start justify-between">
                      <h3 className={`text-xl font-bold ${isActive ? 'text-blue-600' : 'text-slate-900'}`}>{term.name.replace('First', 'Term 1').replace('Second', 'Term 2').replace('Third', 'Term 3')}</h3>
                      <span className={`rounded-full px-3.5 py-1 text-xs font-bold ${isActive ? 'bg-blue-600 text-white' : isCompleted ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-700'}`}>
                        {isActive ? 'ACTIVE' : isCompleted ? 'Completed' : 'Upcoming'}
                      </span>
                    </div>
                    <p className="mt-6 text-lg font-bold text-slate-800">{formatDate(term.startDate)} - {formatDate(term.endDate)}</p>
                    <p className="mt-2 text-sm font-medium text-slate-500">
                      {term.startDate && term.endDate
                        ? `${Math.max(1, Math.round((new Date(term.endDate) - new Date(term.startDate)) / (1000 * 60 * 60 * 24 * 7)))} Weeks Duration`
                        : 'Dates not set'}
                    </p>
                    <div className="mt-6 border-t border-slate-100 pt-4">
                      {isActive ? (
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-700">Status: Active</span>
                          <button onClick={() => openEditModal(activeSession)} className="text-sm font-bold text-blue-600 hover:text-blue-700">Edit Dates</button>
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

          {/* Configuration Rules Notice */}
          <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-900">Term Lock & Assessment Rules</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-purple-50 p-4">
                <p className="font-bold text-purple-900">Holiday Calendar</p>
                <p className="mt-1 text-xs text-purple-700">Public breaks and holidays configured per term.</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <p className="font-bold text-amber-900">Promotions Setup</p>
                <p className="mt-1 text-xs text-amber-700">Grade promotion criteria evaluated at 3rd term end.</p>
              </div>
              <div className="rounded-2xl bg-red-50 p-4">
                <p className="font-bold text-red-900">Term Lock Rules</p>
                <p className="mt-1 text-xs text-red-700">Automatic result entry locking after deadline.</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ── TAB 3: CLASSES ── */}
      {activeSection === 'classes' && (
        <div className="space-y-8">
          <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Classes Management</h2>
                <p className="mt-1 text-sm text-slate-500">Configure classes, assign class teachers, and manage class-specific subjects.</p>
              </div>
              <Badge variant="primary">{settingsData.classes.length} Classes</Badge>
            </div>

            {/* Creation Panels */}
            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {/* Generator Panel */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h3 className="text-sm font-bold text-slate-900">Quick Class Series Generator</h3>
                <p className="mt-1 text-xs text-slate-500">Generate standard JSS 1-3 or SSS 1-3 class streams with arms (A, B, C).</p>
                <form onSubmit={handleGenerateStructure} className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Select label="Series" value={structureGen.series} onChange={(e) => setStructureGen({ ...structureGen, series: e.target.value })}>
                      <option value="JSS">JSS 1 - 3</option>
                      <option value="SSS">SSS 1 - 3</option>
                      <option value="PRIMARY">Primary 1 - 6</option>
                    </Select>
                    <Select label="Arms Count" value={structureGen.arms} onChange={(e) => setStructureGen({ ...structureGen, arms: Number(e.target.value) })}>
                      <option value={1}>1 Arm (A)</option>
                      <option value={2}>2 Arms (A, B)</option>
                      <option value={3}>3 Arms (A, B, C)</option>
                      <option value={4}>4 Arms (A, B, C, D)</option>
                    </Select>
                  </div>
                  <Button type="submit" loading={savingStructure} className="w-full">Generate Class Streams</Button>
                </form>
              </div>

              {/* Custom Class Form */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h3 className="text-sm font-bold text-slate-900">Add Single Class</h3>
                <p className="mt-1 text-xs text-slate-500">Create a specific custom class arm manually.</p>
                <form onSubmit={handleCreateClass} className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Class Name" value={newClass.name} onChange={(e) => setNewClass({ ...newClass, name: e.target.value })} placeholder="e.g. JSS 1A" />
                    <Select label="Level" value={newClass.level} onChange={(e) => setNewClass({ ...newClass, level: e.target.value })}>
                      <option value="Junior Secondary">Junior Secondary</option>
                      <option value="Senior Secondary">Senior Secondary</option>
                      <option value="Primary">Primary</option>
                    </Select>
                  </div>
                  <Button type="submit" variant="outline" loading={savingStructure} className="w-full">Add Custom Class</Button>
                </form>
              </div>
            </div>

            {/* Class Cards List */}
            <div className="mt-8 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Active Classes List ({settingsData.classes.length})</h3>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {settingsData.classes.map((item) => {
                  const assignedSubjects = (subjectAllocation[item._id] || []).map((subId) =>
                    settingsData.subjects.find((s) => s._id === subId)
                  ).filter(Boolean);

                  return (
                    <div key={item._id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 transition">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-lg font-bold text-slate-900">{item.name}</h4>
                            <span className="mt-0.5 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                              {item.level}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => requestDelete('class', item)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remove class"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {/* Teacher Selector */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 mb-1">Class Teacher</label>
                          <select
                            value={item.classTeacher?._id || ''}
                            onChange={(e) => handleAssignClassTeacher(item._id, e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white outline-none"
                          >
                            <option value="">No class teacher assigned</option>
                            {staffOptions.filter((staff) => staff.role === 'teacher').map((staff) => (
                              <option key={staff._id} value={staff._id}>{staff.firstName} {staff.lastName}</option>
                            ))}
                          </select>
                        </div>

                        {/* Assigned Subjects Badges */}
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                              Class Subjects ({assignedSubjects.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => setAllocatingClass(item)}
                              className="text-xs font-bold text-blue-600 hover:text-blue-800"
                            >
                              Manage Subjects
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 rounded-xl bg-slate-50/80 border border-slate-100">
                            {assignedSubjects.length > 0 ? (
                              assignedSubjects.map((sub) => (
                                <span key={sub._id} className="rounded-lg border border-blue-100 bg-blue-50/80 px-2 py-0.5 text-xs font-bold text-blue-700">
                                  {sub.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400 italic">No subjects allocated yet. Click "Manage Subjects" to assign.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ── TAB 4: SUBJECTS ── */}
      {activeSection === 'subjects' && (
        <div className="space-y-8">
          <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Subjects Catalog</h2>
                <p className="mt-1 text-sm text-slate-500">Create new subjects and manage available subject offerings across all departments.</p>
              </div>
              <Badge variant="primary">{settingsData.subjects.length} Subjects Total</Badge>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {/* Presets */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h3 className="text-sm font-bold text-slate-900">Common Subject Presets</h3>
                <p className="mt-1 text-xs text-slate-500">Quickly add standard curriculum subjects to your school catalog.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {subjectPresets.map((subject) => (
                    <button
                      key={subject.code}
                      type="button"
                      onClick={() => handleAddSubjectPreset(subject)}
                      disabled={savingStructure || settingsData.subjects.some((item) => item.name.toLowerCase() === subject.name.toLowerCase())}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      + {subject.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Create Custom Subject */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h3 className="text-sm font-bold text-slate-900">Create Custom Subject</h3>
                <p className="mt-1 text-xs text-slate-500">Add a specialized or elective subject.</p>
                <form onSubmit={handleCreateSubject} className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Subject Name" value={newSubject.name} onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })} placeholder="e.g. Mathematics" />
                    <Input label="Subject Code" value={newSubject.code} onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })} placeholder="e.g. MTH" />
                  </div>
                  <Button type="submit" variant="outline" loading={savingStructure} className="w-full">Add Subject to Catalog</Button>
                </form>
              </div>
            </div>

            {/* Subject Catalog Table */}
            <div className="mt-8">
              <h3 className="mb-4 text-base font-bold text-slate-900">Subject Catalog List ({settingsData.subjects.length})</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {settingsData.subjects.map((item) => (
                  <div key={item._id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-300 transition">
                    <div>
                      <p className="font-bold text-slate-900">{item.name}</p>
                      <p className="text-xs font-mono font-medium text-slate-400">{item.code || 'NO CODE'}</p>
                    </div>
                    <button type="button" onClick={() => requestDelete('subject', item)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Remove subject">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ── TAB 5: TIMETABLE ── */}
      {activeSection === 'timetable' && (
        <div className="space-y-6">
          <section className="rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Class Timetable Scheduler</h2>
                <p className="mt-1 text-sm text-slate-500">Configure weekly class subject periods and lesson schedules.</p>
              </div>
              <Button variant="primary" icon={CheckCircle2} onClick={handleApproveTimetable}>
                Approve Class Timetable
              </Button>
            </div>

            <div className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:grid-cols-[1fr_1fr_1fr_1fr_auto]">
              <select
                value={timetableDraft.classId}
                onChange={(event) => setTimetableDraft((current) => ({ ...current, classId: event.target.value }))}
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
              >
                <option value="">Select Class...</option>
                {settingsData.classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              <select
                value={timetableDraft.day}
                onChange={(event) => setTimetableDraft((current) => ({ ...current, day: event.target.value }))}
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
              >
                {weekDays.map((day) => <option key={day} value={day}>{day}</option>)}
              </select>
              <input
                value={timetableDraft.time}
                onChange={(event) => setTimetableDraft((current) => ({ ...current, time: event.target.value }))}
                placeholder="Time e.g. 08:00 - 08:40"
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 outline-none focus:border-blue-300"
              />
              <select
                value={timetableDraft.subject}
                onChange={(event) => setTimetableDraft((current) => ({ ...current, subject: event.target.value }))}
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
              >
                <option value="">Select Subject...</option>
                {settingsData.subjects.map((subject) => (
                  <option key={subject._id} value={subject.name}>{subject.name}</option>
                ))}
              </select>
              <select
                value={timetableDraft.teacherId}
                onChange={(event) => setTimetableDraft((current) => ({ ...current, teacherId: event.target.value }))}
                className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
              >
                <option value="">Select Teacher...</option>
                {staffOptions.filter((staff) => staff.role === 'teacher').map((staff) => (
                  <option key={staff._id} value={staff._id}>{staff.firstName} {staff.lastName}</option>
                ))}
              </select>
              <Button icon={Plus} onClick={handleSaveDraft}>Add Lesson</Button>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Full Weekly Timetable</h3>
                  <p className="text-sm text-slate-500">Image-style view of draft and approved entries for the selected class.</p>
                </div>
                <Button variant="outline" icon={CalendarDays} onClick={reloadTimetable}>Refresh</Button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
                {weekDays.map((day) => {
                  const dayBlocks = timetableEntries.filter((entry) => entry.day === day);
                  return (
                    <div key={day} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <h4 className="border-b border-slate-200 pb-2 text-center text-sm font-black text-slate-800">{day}</h4>
                      <div className="mt-3 space-y-3">
                        {dayBlocks.length ? dayBlocks.map((entry) => (
                          <div key={entry.id} className="rounded-xl border border-slate-200 border-l-4 border-l-blue-500 bg-white p-3 shadow-sm">
                            <div className="flex items-start justify-between gap-2">
                              <p className="flex items-center gap-1 text-[11px] font-extrabold text-slate-400"><Clock size={11} /> {entry.time}</p>
                              <button type="button" onClick={() => handleDeleteEntry(entry.id)} className="rounded-md p-1 text-slate-300 hover:bg-red-50 hover:text-red-600" title="Remove lesson">
                                <Trash2 size={13} />
                              </button>
                            </div>
                            <p className="mt-1 text-xs font-extrabold text-slate-800">{entry.subject?.name || 'Subject not set'}</p>
                            <p className="mt-1 text-[11px] font-semibold text-slate-500">{entry.teacher ? `${entry.teacher.firstName} ${entry.teacher.lastName}` : 'Teacher not set'}</p>
                            <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${entry.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                              {entry.status}
                            </span>
                          </div>
                        )) : (
                          <p className="py-4 text-center text-[11px] text-slate-400">No lessons</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="rounded-[24px] border border-slate-200 bg-white p-8 shadow-sm">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
                  <MessageSquare size={20} className="text-blue-500" />
                  View Edit Suggestions
                </h3>
                <p className="mt-1 text-sm text-slate-500">Teacher timetable edit messages and admin review status.</p>
              </div>
              <Button variant="outline" icon={Eye} onClick={reloadTimetableSuggestions}>Refresh Suggestions</Button>
            </div>

            <div className="space-y-3">
              {timetableSuggestions.length ? timetableSuggestions.map((item) => (
                <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.teacher ? `${item.teacher.firstName} ${item.teacher.lastName}` : 'Teacher'}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">{item.suggestion}</p>
                      <p className="mt-2 text-xs font-medium text-slate-400">{formatDate(item.createdAt)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" icon={Eye} onClick={() => handleSuggestionStatus(item.id, 'seen')}>Seen</Button>
                      <Button variant="outline" icon={CheckCircle2} onClick={() => handleSuggestionStatus(item.id, 'approved')}>Approve</Button>
                      <Button variant="outline" icon={XCircle} onClick={() => handleSuggestionStatus(item.id, 'rejected')}>Reject</Button>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
                  <MessageSquare size={32} className="mx-auto mb-3 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-500">No timetable edit suggestions yet.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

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
