import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, CreditCard, Download, Landmark, Pencil, Plus, ReceiptText, Trash2, TrendingUp, Wallet, AlertCircle } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import Input from '../../components/common/Input';
import { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { toast } from '../../hooks/use-toast';
import { feeService, settingsService, studentService } from '../../services';

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function downloadBlob(content, filename, type = 'text/html') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}

const createEmptyFeeItem = () => ({ name: '', amount: '' });

const getFeeItems = (fee) => (
  fee.items?.length ? fee.items : [{ name: fee.description || 'School Fees', amount: fee.amount }]
);

export default function Finances() {
  const role = useAuthStore((state) => state.user?.role);
  const isAdmin = role === 'admin';
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settingsData, setSettingsData] = useState({ sessions: [], classes: [], school: null });
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [outstanding, setOutstanding] = useState([]);
  const [filters, setFilters] = useState({ session: '', term: '' });
  const [feeForm, setFeeForm] = useState({ session: '', term: 'First Term', class: '', amount: '', description: 'School Fees', items: [createEmptyFeeItem()] });
  const [paymentForm, setPaymentForm] = useState({ student: '', session: '', term: 'First Term', amount: '', paymentMethod: 'Cash', notes: '' });
  const [studentSearch, setStudentSearch] = useState('');
  const [savingFee, setSavingFee] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [editingFeeId, setEditingFeeId] = useState('');
  const [activeFinanceTab, setActiveFinanceTab] = useState('fees');
  const [expandedFeeIds, setExpandedFeeIds] = useState([]);
  const [feeFilterNotice, setFeeFilterNotice] = useState('');
  const feeFormRef = useRef(null);

  const loadPage = async (activeFilters = filters) => {
    const settingsRes = await settingsService.getSettings();
    const settingsPayload = settingsRes.data || { sessions: [], classes: [], school: null };
    setSettingsData(settingsPayload);

    const defaultSessionId = settingsPayload.school?.currentSession?._id || settingsPayload.school?.currentSession || settingsPayload.sessions?.[0]?._id || '';
    const defaultTerm = settingsPayload.school?.currentTerm || 'First Term';
    const defaultClassId = settingsPayload.classes?.[0]?._id || '';
    const resolvedFilters = {
      session: activeFilters.session || defaultSessionId,
      term: activeFilters.term || defaultTerm,
    };
    const feeParams = {};
    if (resolvedFilters.session) feeParams.session = resolvedFilters.session;
    if (resolvedFilters.term) feeParams.term = resolvedFilters.term;

    const [studentsResult, feesResult, paymentsResult, outstandingResult] = await Promise.allSettled([
      studentService.getAll({ limit: 200 }),
      feeService.getFees(feeParams),
      feeService.getPayments({ ...feeParams, limit: 50 }),
      feeService.getOutstanding(feeParams),
    ]);

    if (studentsResult.status === 'fulfilled') {
      setStudents(studentsResult.value.data || []);
    } else {
      setStudents([]);
      toast({
        variant: 'destructive',
        title: 'Students unavailable',
        description: studentsResult.reason?.response?.data?.error || 'Student records could not be loaded for payments.',
      });
    }

    if (feesResult.status === 'fulfilled') {
      const filteredFees = feesResult.value.data || [];
      if (filteredFees.length === 0 && (feeParams.session || feeParams.term)) {
        try {
          const allFeesRes = await feeService.getFees();
          const allFees = allFeesRes.data || [];
          setFees(allFees);
          setFeeFilterNotice(
            allFees.length > 0
              ? 'No fee structures match the selected session and term, so all saved fee structures are shown below.'
              : ''
          );
        } catch (err) {
          setFees([]);
          setFeeFilterNotice('');
          toast({
            variant: 'destructive',
            title: 'Fee structures unavailable',
            description: err.response?.data?.error || 'Fee structures could not be loaded.',
          });
        }
      } else {
        setFees(filteredFees);
        setFeeFilterNotice('');
      }
    } else {
      setFees([]);
      setFeeFilterNotice('');
      toast({
        variant: 'destructive',
        title: 'Fee structures unavailable',
        description: feesResult.reason?.response?.data?.error || 'Fee structures could not be loaded.',
      });
    }

    if (paymentsResult.status === 'fulfilled') {
      setPayments(paymentsResult.value.data || []);
    } else {
      setPayments([]);
      toast({
        variant: 'destructive',
        title: 'Payments unavailable',
        description: paymentsResult.reason?.response?.data?.error || 'Recent payments could not be loaded.',
      });
    }

    if (outstandingResult.status === 'fulfilled') {
      setOutstanding(outstandingResult.value.data || []);
    } else {
      setOutstanding([]);
      toast({
        variant: 'destructive',
        title: 'Outstanding balances unavailable',
        description: outstandingResult.reason?.response?.data?.error || 'Outstanding balances could not be loaded.',
      });
    }

    const loadedStudents = studentsResult.status === 'fulfilled' ? studentsResult.value.data || [] : [];
    const defaultStudentId = loadedStudents[0]?._id || '';

    setFilters((current) => ({
      session: current.session || resolvedFilters.session,
      term: current.term || resolvedFilters.term,
    }));
    setFeeForm((current) => ({
      ...current,
      session: current.session || defaultSessionId,
      term: current.term || defaultTerm,
      class: current.class || defaultClassId,
    }));
    setPaymentForm((current) => ({
      ...current,
      student: current.student || defaultStudentId,
      session: current.session || defaultSessionId,
      term: current.term || defaultTerm,
    }));
    if (!studentSearch && defaultStudentId) {
      const defaultStudent = loadedStudents.find((student) => student._id === defaultStudentId);
      if (defaultStudent) setStudentSearch(`${defaultStudent.firstName} ${defaultStudent.lastName}`);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadPage({ session: '', term: '' });
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load finances',
          description: err.response?.data?.error || 'Financial records could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const refreshWithFilters = async () => {
    try {
      setRefreshing(true);
      await loadPage(filters);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Refresh failed',
        description: err.response?.data?.error || 'Financial records could not be refreshed.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const totalConfiguredFees = fees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0);
  const totalCollected = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const totalOutstanding = outstanding.reduce((sum, row) => sum + Number(row.outstanding || 0), 0);
  const outstandingStudents = useMemo(() => new Set(outstanding.map((row) => row.student?._id)).size, [outstanding]);
  const selectedPaymentStudent = useMemo(
    () => students.find((student) => student._id === paymentForm.student) || null,
    [students, paymentForm.student]
  );
  const studentSuggestions = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) return students.slice(0, 8);
    return students
      .filter((student) => {
        const haystack = `${student.firstName} ${student.lastName} ${student.studentId || ''} ${student.class?.name || ''}`.toLowerCase();
        return haystack.includes(query);
      })
      .slice(0, 8);
  }, [students, studentSearch]);
  const activeSessionOptions = useMemo(() => {
    const currentId = settingsData.school?.currentSession?._id || settingsData.school?.currentSession;
    const currentSession = (settingsData.sessions || []).find((session) => session._id === currentId) || (settingsData.sessions || [])[0];
    return currentSession ? [currentSession] : [];
  }, [settingsData]);
  const activeTermOptions = useMemo(() => [settingsData.school?.currentTerm || 'First Term'], [settingsData.school?.currentTerm]);
  const feeItemTotal = useMemo(
    () => feeForm.items.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [feeForm.items]
  );

  const updateFeeItem = (index, field, value) => {
    setFeeForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (
        itemIndex === index ? { ...item, [field]: value } : item
      )),
    }));
  };

  const addFeeItem = () => {
    setFeeForm((current) => ({ ...current, items: [...current.items, createEmptyFeeItem()] }));
  };

  const removeFeeItem = (index) => {
    setFeeForm((current) => ({
      ...current,
      items: current.items.length > 1 ? current.items.filter((_, itemIndex) => itemIndex !== index) : [createEmptyFeeItem()],
    }));
  };

  const handleCreateFee = async (event) => {
    event.preventDefault();
    try {
      setSavingFee(true);
      const items = feeForm.items
        .map((item) => ({ name: item.name.trim(), amount: Number(item.amount || 0) }))
        .filter((item) => item.name && item.amount > 0);

      if (!items.length) {
        toast({
          variant: 'destructive',
          title: 'Add fee items',
          description: 'Enter at least one fee item with a name and amount.',
        });
        return;
      }

      const payload = {
        ...feeForm,
        items,
        amount: items.reduce((sum, item) => sum + item.amount, 0),
        description: items.map((item) => item.name).join(', '),
      };

      if (editingFeeId) {
        await feeService.updateFee(editingFeeId, payload);
      } else {
        await feeService.createFee(payload);
      }
      toast({
        variant: 'success',
        title: editingFeeId ? 'Fee updated' : 'Fee structure created',
        description: editingFeeId ? 'The fee structure has been updated successfully.' : 'The selected class fee has been added successfully.',
      });
      setFeeForm((current) => ({ ...current, amount: '', description: 'School Fees', items: [createEmptyFeeItem()] }));
      setEditingFeeId('');
      await refreshWithFilters();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not create fee',
        description: err.response?.data?.error || 'The fee structure could not be saved.',
      });
    } finally {
      setSavingFee(false);
    }
  };

  const startEditFee = (fee) => {
    const items = getFeeItems(fee).map((item) => ({ name: item.name || '', amount: String(item.amount || '') }));

    setActiveFinanceTab('fees');
    setEditingFeeId(fee._id);
    setExpandedFeeIds((current) => (current.includes(fee._id) ? current : [...current, fee._id]));
    setFeeForm({
      session: fee.session?._id || '',
      term: fee.term || 'First Term',
      class: fee.class?._id || '',
      amount: String(fee.amount || ''),
      description: fee.description || 'School Fees',
      items,
    });
    window.setTimeout(() => {
      feeFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
    toast({
      variant: 'success',
      title: 'Editing fee structure',
      description: `${fee.class?.name || 'Class'} fee structure is loaded in the form above.`,
    });
  };

  const toggleFeeBreakdown = (feeId) => {
    setExpandedFeeIds((current) => (
      current.includes(feeId)
        ? current.filter((id) => id !== feeId)
        : [...current, feeId]
    ));
  };

  const printReceipt = (payment) => {
    const receiptWindow = window.open('', '_blank', 'width=720,height=840');
    if (!receiptWindow) return;

    receiptWindow.document.write(`
      <html>
        <head><title>Receipt ${payment.receiptNumber}</title></head>
        <body style="font-family: Arial, sans-serif; padding: 32px;">
          <h1 style="margin-bottom: 4px;">School OS Receipt</h1>
          <p style="margin-top: 0; color: #64748b;">Receipt Number: ${payment.receiptNumber}</p>
          <hr style="margin: 24px 0;" />
          <p><strong>Student:</strong> ${payment.student?.firstName || ''} ${payment.student?.lastName || ''}</p>
          <p><strong>Student ID:</strong> ${payment.student?.studentId || 'Not available'}</p>
          <p><strong>Class:</strong> ${payment.student?.class?.name || 'Not available'}</p>
          <p><strong>Session:</strong> ${payment.session?.name || 'Not available'}</p>
          <p><strong>Term:</strong> ${payment.term}</p>
          <p><strong>Amount:</strong> ${formatCurrency(payment.amount)}</p>
          <p><strong>Method:</strong> ${payment.paymentMethod}</p>
          <p><strong>Notes:</strong> ${payment.notes || 'No additional notes'}</p>
        </body>
      </html>
    `);
    receiptWindow.document.close();
    receiptWindow.focus();
    receiptWindow.print();
  };

  const buildReceiptHtml = (payment) => {
    const school = settingsData.school || {};
    const studentName = `${payment.student?.firstName || ''} ${payment.student?.lastName || ''}`.trim();
    return `
      <html>
        <head>
          <title>Receipt ${payment.receiptNumber}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; }
            .receipt { max-width: 760px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; }
            .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; }
            h1 { margin: 0; font-size: 24px; }
            .muted { color: #64748b; font-size: 13px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 24px; }
            .box { background: #f8fafc; border-radius: 12px; padding: 14px; }
            .label { color: #64748b; font-size: 12px; text-transform: uppercase; letter-spacing: .06em; }
            .value { margin-top: 6px; font-weight: 700; }
            .amount { margin-top: 24px; border-radius: 14px; background: #eff6ff; color: #1d4ed8; padding: 18px; font-size: 28px; font-weight: 800; text-align: right; }
          </style>
        </head>
        <body>
          <div class="receipt">
            <div class="header">
              <div>
                <h1>${school.name || 'School OS'} Receipt</h1>
                <p class="muted">${school.address || ''}</p>
                <p class="muted">${school.email || ''} ${school.phone ? `- ${school.phone}` : ''}</p>
              </div>
              <div style="text-align:right">
                <p class="label">Receipt Number</p>
                <p class="value">${payment.receiptNumber || 'Not available'}</p>
                <p class="muted">${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString() : new Date().toLocaleDateString()}</p>
              </div>
            </div>
            <div class="grid">
              <div class="box"><div class="label">Student</div><div class="value">${studentName || 'Student'}</div></div>
              <div class="box"><div class="label">Student ID</div><div class="value">${payment.student?.studentId || 'Not available'}</div></div>
              <div class="box"><div class="label">Class</div><div class="value">${payment.student?.class?.name || 'Not available'}</div></div>
              <div class="box"><div class="label">Session / Term</div><div class="value">${payment.session?.name || 'Session'} / ${payment.term || 'Term'}</div></div>
              <div class="box"><div class="label">Payment Method</div><div class="value">${payment.paymentMethod || 'Not available'}</div></div>
              <div class="box"><div class="label">Recorded By</div><div class="value">${payment.recordedBy ? `${payment.recordedBy.firstName} ${payment.recordedBy.lastName}` : 'School'}</div></div>
            </div>
            <div class="amount">${formatCurrency(payment.amount)}</div>
            <p class="muted">${payment.notes || ''}</p>
          </div>
        </body>
      </html>
    `;
  };

  const downloadReceipt = (payment) => {
    const filename = `receipt-${payment.receiptNumber || payment._id}.html`;
    downloadBlob(buildReceiptHtml(payment), filename);
  };

  const handleRecordPayment = async (event) => {
    event.preventDefault();
    if (!paymentForm.student) {
      toast({
        variant: 'destructive',
        title: 'Select a student',
        description: 'Choose a student from the suggestion list before recording payment.',
      });
      return;
    }
    try {
      setSavingPayment(true);
      await feeService.recordPayment({
        ...paymentForm,
        amount: Number(paymentForm.amount),
      });
      toast({
        variant: 'success',
        title: 'Payment recorded',
        description: 'The payment has been added to the student account.',
      });
      setPaymentForm((current) => ({ ...current, amount: '', notes: '' }));
      await refreshWithFilters();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not record payment',
        description: err.response?.data?.error || 'The payment could not be saved.',
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const handleReversePayment = async (paymentId) => {
    const reason = window.prompt("Please enter the reason for reversing this payment:");
    if (reason === null) return;
    if (!reason.trim()) {
      toast({
        variant: 'destructive',
        title: 'Reversal cancelled',
        description: 'A reason is required to reverse a payment.',
      });
      return;
    }

    try {
      setRefreshing(true);
      await feeService.reversePayment(paymentId, reason.trim());
      toast({
        variant: 'success',
        title: 'Payment reversed',
        description: 'The payment has been reversed and the student ledger updated.',
      });
      await loadPage();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Reversal failed',
        description: err.response?.data?.error || 'The payment could not be reversed.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading financial records..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Finances <Wallet className="text-emerald-500" size={24} />
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Manage fee structures, record payments, and follow outstanding balances.
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <select
            value={filters.session}
            onChange={(event) => setFilters((current) => ({ ...current, session: event.target.value }))}
            className="h-8 min-w-[140px] border-0 bg-transparent py-1 pl-3 pr-8 text-sm font-semibold text-slate-700 outline-none focus:ring-0 cursor-pointer"
          >
            {activeSessionOptions.map((session) => (
              <option key={session._id} value={session._id}>{session.name}</option>
            ))}
          </select>
          <div className="h-4 w-px bg-slate-200" />
          <select
            value={filters.term}
            onChange={(event) => setFilters((current) => ({ ...current, term: event.target.value }))}
            className="h-8 min-w-[120px] border-0 bg-transparent py-1 pl-3 pr-8 text-sm font-semibold text-slate-700 outline-none focus:ring-0 cursor-pointer"
          >
            {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
          </select>
          <Button variant="primary" size="sm" loading={refreshing} onClick={refreshWithFilters} className="rounded-lg py-1 px-3 h-8 text-xs">
            Apply
          </Button>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Configured Fees */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-blue-750 p-5 text-white shadow-lg shadow-blue-200">
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 -right-2 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-100/90">Configured Fees</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{formatCurrency(totalConfiguredFees)}</p>
              <p className="mt-1 text-xs text-blue-100/80">{fees.length} fee structure{fees.length !== 1 ? 's' : ''}</p>
            </div>
            <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm shadow-inner">
              <Landmark size={20} />
            </div>
          </div>
        </div>

        {/* Collected Payments */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-650 p-5 text-white shadow-lg shadow-emerald-200">
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 -right-2 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-100/90">Collected Payments</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{formatCurrency(totalCollected)}</p>
              <p className="mt-1 text-xs text-emerald-100/80">{payments.length} payment{payments.length !== 1 ? 's' : ''} recorded</p>
            </div>
            <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm shadow-inner">
              <CreditCard size={20} />
            </div>
          </div>
        </div>

        {/* Outstanding */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-orange-550 p-5 text-white shadow-lg shadow-amber-200">
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 -right-2 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-100/90">Outstanding</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{formatCurrency(totalOutstanding)}</p>
              <p className="mt-1 text-xs text-amber-100/80">Unpaid balance</p>
            </div>
            <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm shadow-inner">
              <TrendingUp size={20} />
            </div>
          </div>
        </div>

        {/* Students Owing */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 to-purple-750 p-5 text-white shadow-lg shadow-violet-200">
          <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-6 -right-2 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-100/90">Students Owing</p>
              <p className="mt-2 text-3xl font-extrabold tracking-tight">{outstandingStudents}</p>
              <p className="mt-1 text-xs text-violet-100/80">With unpaid fees</p>
            </div>
            <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm shadow-inner">
              <ReceiptText size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* ── Action Panel (Tabs + Forms) ── */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden" ref={feeFormRef}>
        {/* Tab Bar */}
        <div className="flex items-center gap-1 border-b border-slate-100 bg-slate-50/50 px-4 pt-3">
          {[
            { id: 'fees', label: 'Create Fee Structure', icon: Landmark },
            { id: 'payments', label: 'Record Payment', icon: CreditCard },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeFinanceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFinanceTab(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'text-blue-600 bg-white border-t border-x border-slate-100 rounded-t-xl -mb-[1px]'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100/50 rounded-t-xl'
                }`}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {/* Create / Edit Fee Structure Form */}
          {activeFinanceTab === 'fees' ? (
            <form onSubmit={handleCreateFee} className="space-y-6">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-heading font-extrabold text-slate-900">
                    {editingFeeId ? '✏️ Edit Fee Structure' : '➕ Create Fee Structure'}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">Configure class fees for the active academic period.</p>
                </div>
                <Badge variant="primary" className="self-start">{activeTermOptions[0]}</Badge>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-3">
                <Select
                  label="Session"
                  value={feeForm.session}
                  onChange={(event) => setFeeForm((current) => ({ ...current, session: event.target.value }))}
                >
                  {activeSessionOptions.map((session) => (
                    <option key={session._id} value={session._id}>{session.name}</option>
                  ))}
                </Select>
                <Select
                  label="Term"
                  value={feeForm.term}
                  onChange={(event) => setFeeForm((current) => ({ ...current, term: event.target.value }))}
                >
                  {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
                </Select>
                <Select
                  label="Class"
                  value={feeForm.class}
                  onChange={(event) => setFeeForm((current) => ({ ...current, class: event.target.value }))}
                >
                  {settingsData.classes.map((item) => (
                    <option key={item._id} value={item._id}>{item.name}</option>
                  ))}
                </Select>
              </div>

              {/* Fee Breakdown */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Fee Items</p>
                    <p className="text-xs text-slate-500">Specify cost breakdown for this class.</p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={addFeeItem} className="h-8 rounded-lg">
                    <Plus size={14} className="mr-1" /> Add Item
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {feeForm.items.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-end gap-3 animate-in fade-in slide-in-from-top-1 duration-150"
                    >
                      <div className="flex-1">
                        {index === 0 && <label className="mb-1.5 block text-xs font-semibold text-slate-400 uppercase tracking-wide">Item Name</label>}
                        <input
                          type="text"
                          value={item.name}
                          onChange={(event) => updateFeeItem(index, 'name', event.target.value)}
                          placeholder="e.g. Tuition Fees, Books, School Uniform"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
                        />
                      </div>
                      <div className="w-[180px]">
                        {index === 0 && <label className="mb-1.5 block text-xs font-semibold text-slate-400 uppercase tracking-wide">Amount</label>}
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium">$</span>
                          <input
                            type="number"
                            min="0"
                            value={item.amount}
                            onChange={(event) => updateFeeItem(index, 'amount', event.target.value)}
                            placeholder="0"
                            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFeeItem(index)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                        aria-label="Remove fee item"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Total Row */}
                <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-100 shadow-inner">
                  <span className="text-sm font-semibold text-slate-600">Total Configured Amount</span>
                  <div className="text-xl font-extrabold text-blue-600">
                    {formatCurrency(feeItemTotal)}
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                {editingFeeId ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingFeeId('');
                      setFeeForm((current) => ({ ...current, amount: '', description: 'School Fees', items: [createEmptyFeeItem()] }));
                    }}
                  >
                    Cancel Edit
                  </Button>
                ) : null}
                <Button type="submit" loading={savingFee}>
                  {editingFeeId ? 'Update Fee Structure' : 'Save Fee Structure'}
                </Button>
              </div>
            </form>
          ) : null}

          {/* Record Payment Form */}
          {activeFinanceTab === 'payments' ? (
            <form onSubmit={handleRecordPayment} className="space-y-6">
              <div>
                <h2 className="text-base font-heading font-extrabold text-slate-900">💳 Record Payment</h2>
                <p className="mt-0.5 text-sm text-slate-500">Post a payment against a student for the active session and term.</p>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                {/* Student Search */}
                <div className="relative">
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Student</label>
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(event) => {
                      setStudentSearch(event.target.value);
                      setPaymentForm((current) => ({ ...current, student: '' }));
                    }}
                    placeholder="Type student name or ID…"
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
                  />
                  {selectedPaymentStudent ? (
                    <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                      <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {selectedPaymentStudent.firstName} {selectedPaymentStudent.lastName} · {selectedPaymentStudent.class?.name || 'No class'}
                    </p>
                  ) : null}
                  {studentSearch && !paymentForm.student ? (
                    <div className="absolute left-0 right-0 top-[74px] z-30 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xl">
                      {studentSuggestions.length > 0 ? studentSuggestions.map((student) => (
                        <button
                          key={student._id}
                          type="button"
                          onClick={() => {
                            setPaymentForm((current) => ({ ...current, student: student._id }));
                            setStudentSearch(`${student.firstName} ${student.lastName}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition hover:bg-slate-50"
                        >
                          <span>
                            <span className="font-semibold text-slate-900">{student.firstName} {student.lastName}</span>
                            <span className="ml-2 text-xs text-slate-400">{student.studentId || 'No ID'}</span>
                          </span>
                          <span className="ml-3 shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                            {student.class?.name || 'No class'}
                          </span>
                        </button>
                      )) : (
                        <p className="px-3 py-3 text-sm text-slate-500">No matching students found.</p>
                      )}
                    </div>
                  ) : null}
                </div>

                <Input label="Class" value={selectedPaymentStudent?.class?.name || ''} readOnly placeholder="Select a student first" />
                <Input label="Amount" type="number" value={paymentForm.amount} onChange={(event) => setPaymentForm((current) => ({ ...current, amount: event.target.value }))} />
                <Select label="Session" value={paymentForm.session} onChange={(event) => setPaymentForm((current) => ({ ...current, session: event.target.value }))}>
                  {activeSessionOptions.map((session) => (
                    <option key={session._id} value={session._id}>{session.name}</option>
                  ))}
                </Select>
                <Select label="Term" value={paymentForm.term} onChange={(event) => setPaymentForm((current) => ({ ...current, term: event.target.value }))}>
                  {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
                </Select>
                <Select label="Payment Method" value={paymentForm.paymentMethod} onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value }))}>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="POS">POS</option>
                  <option value="Cheque">Cheque</option>
                </Select>
                <Textarea label="Notes" className="sm:col-span-2" value={paymentForm.notes} onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))} />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-4 mt-4">
                <Button type="submit" loading={savingPayment}>Record Payment</Button>
              </div>
            </form>
          ) : null}
        </div>
      </div>

      {/* ── Fee Structure Table ── */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-heading font-extrabold text-slate-900">Fee Structure</h2>
            <p className="mt-0.5 text-xs text-slate-500">{fees.length} fee structure{fees.length !== 1 ? 's' : ''} configured</p>
          </div>
        </div>

        {feeFilterNotice ? (
          <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            {feeFilterNotice}
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-3.5">Class</th>
                <th className="px-6 py-3.5">Session</th>
                <th className="px-6 py-3.5">Term</th>
                <th className="px-6 py-3.5">Breakdown</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
                <th className="px-6 py-3.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fees.length > 0 ? fees.map((fee) => {
                const feeItems = getFeeItems(fee);
                const visibleItems = feeItems.slice(0, 2);
                const hiddenItemCount = Math.max(feeItems.length - visibleItems.length, 0);
                const isExpanded = expandedFeeIds.includes(fee._id);

                return (
                  <Fragment key={fee._id}>
                    <tr className="group transition-colors hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <span className="font-semibold text-slate-900">{fee.class?.name || 'Class'}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{fee.session?.name || 'Session'}</td>
                      <td className="px-6 py-4">
                        <Badge variant="primary">{fee.term}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => toggleFeeBreakdown(fee._id)}
                          className="flex min-w-[240px] max-w-sm items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs transition hover:border-blue-300 hover:bg-blue-50/50"
                        >
                          <span className="min-w-0 flex-1 truncate font-semibold text-slate-600">
                            {visibleItems.map((item) => `${item.name} (${formatCurrency(item.amount)})`).join(' · ')}
                            {hiddenItemCount > 0 ? ` · +${hiddenItemCount} more` : ''}
                          </span>
                          <ChevronDown
                            size={14}
                            className={`shrink-0 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                          />
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-bold text-slate-900">{formatCurrency(fee.amount)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => startEditFee(fee)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-600 transition hover:bg-blue-100 hover:text-blue-700"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                      </td>
                    </tr>
                    {isExpanded ? (
                      <tr className="bg-slate-50/40">
                        <td colSpan="6" className="px-6 py-3.5">
                          <div className="ml-auto max-w-md rounded-xl border border-slate-100 bg-white p-4 shadow-sm">
                            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">Detailed Fee Items</p>
                            <div className="space-y-2">
                              {feeItems.map((item, index) => (
                                <div key={`${fee._id}-detail-${index}`} className="flex items-center justify-between gap-4 text-xs">
                                  <span className="text-slate-600 font-medium">{item.name}</span>
                                  <span className="font-semibold text-slate-900">{formatCurrency(item.amount)}</span>
                                </div>
                              ))}
                            </div>
                            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5">
                              <span className="text-xs font-bold text-slate-800">Total Sum</span>
                              <span className="text-sm font-extrabold text-blue-600">{formatCurrency(fee.amount)}</span>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              }) : (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Landmark size={32} className="text-slate-300" />
                      <p className="text-sm font-medium text-slate-500">No fee structures match the selected filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Outstanding Balances ── */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-heading font-extrabold text-slate-900">Outstanding Balances</h2>
            <p className="mt-0.5 text-xs text-slate-500">{outstanding.length} student{outstanding.length !== 1 ? 's' : ''} with unpaid fees</p>
          </div>
          {totalOutstanding > 0 && (
            <div className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
              {formatCurrency(totalOutstanding)} total
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-3.5">Student</th>
                <th className="px-6 py-3.5">Class</th>
                <th className="px-6 py-3.5">Paid</th>
                <th className="px-6 py-3.5">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {outstanding.length > 0 ? outstanding.slice(0, 12).map((row, index) => (
                <tr key={`${row.student?._id || index}-${row.class}`} className="transition-colors hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{row.student?.firstName} {row.student?.lastName}</p>
                    <p className="mt-0.5 text-xs text-slate-400 font-mono">{row.student?.studentId}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{row.class}</span>
                  </td>
                  <td className="px-6 py-4 font-semibold text-emerald-600">{formatCurrency(row.totalPaid)}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                      <AlertCircle size={13} />
                      {formatCurrency(row.outstanding)}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
                        <CreditCard size={20} className="text-emerald-500" />
                      </div>
                      <p className="text-sm font-medium text-slate-500">No outstanding balances for the selected filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ── Recent Payments ── */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-heading font-extrabold text-slate-900">Recent Payments</h2>
            <p className="mt-0.5 text-xs text-slate-500">Last {Math.min(payments.length, 12)} payment transactions</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="px-6 py-3.5">Student</th>
                <th className="px-6 py-3.5">Session</th>
                <th className="px-6 py-3.5">Class</th>
                <th className="px-6 py-3.5">Method</th>
                <th className="px-6 py-3.5">Receipt No.</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
                <th className="px-6 py-3.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length > 0 ? payments.slice(0, 12).map((payment) => (
                <tr key={payment._id} className="group transition-colors hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{payment.student?.firstName} {payment.student?.lastName}</p>
                    <p className="mt-0.5 text-xs text-slate-400 font-mono">{payment.student?.studentId}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{payment.session?.name || payment.term}</td>
                  <td className="px-6 py-4">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      {payment.student?.class?.name || 'No class'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant="gray">{payment.paymentMethod}</Badge>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-500">{payment.receiptNumber}</td>
                  <td className="px-6 py-4 text-right">
                    <span className={`font-bold ${payment.status === 'reversed' ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                      {formatCurrency(payment.amount)}
                    </span>
                    {payment.status === 'reversed' && (
                      <Badge variant="danger" className="ml-2 text-[10px]">Reversed</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => downloadReceipt(payment)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                      >
                        <Download size={12} /> Download
                      </button>
                      <button
                        onClick={() => printReceipt(payment)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-50"
                      >
                        Print
                      </button>
                      {payment.status !== 'reversed' && isAdmin && (
                        <button
                          onClick={() => handleReversePayment(payment._id)}
                          className="rounded-lg border border-red-100 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                        >
                          Reverse
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <ReceiptText size={32} className="text-slate-300" />
                      <p className="text-sm font-medium text-slate-500">No payments have been recorded yet.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
