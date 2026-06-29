import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, CreditCard, Download, Landmark, Pencil, Plus, ReceiptText, Trash2, Wallet } from 'lucide-react';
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
    if (reason === null) return; // User cancelled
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Finances <Wallet className="text-emerald-500" size={24} />
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">Manage fee structures, record payments, and follow outstanding balances.</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={filters.session} onChange={(event) => setFilters((current) => ({ ...current, session: event.target.value }))} className="mb-0 min-w-[180px]">
            {activeSessionOptions.map((session) => (
              <option key={session._id} value={session._id}>{session.name}</option>
            ))}
          </Select>
          <Select value={filters.term} onChange={(event) => setFilters((current) => ({ ...current, term: event.target.value }))} className="mb-0 min-w-[160px]">
            {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
          </Select>
          <Button variant="outline" loading={refreshing} onClick={refreshWithFilters}>Apply</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="stat-card"><div className="rounded-xl bg-blue-100 p-3 text-blue-600"><Landmark size={20} /></div><div><p className="text-xs font-medium text-slate-500">Configured Fees</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalConfiguredFees)}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-600"><CreditCard size={20} /></div><div><p className="text-xs font-medium text-slate-500">Collected Payments</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalCollected)}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-amber-100 p-3 text-amber-600"><Wallet size={20} /></div><div><p className="text-xs font-medium text-slate-500">Outstanding</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalOutstanding)}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-violet-100 p-3 text-violet-600"><ReceiptText size={20} /></div><div><p className="text-xs font-medium text-slate-500">Students Owing</p><p className="text-2xl font-bold text-slate-900">{outstandingStudents}</p></div></div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'fees', label: 'Create Fee Structure' },
            { id: 'payments', label: 'Record Payment' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFinanceTab(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${activeFinanceTab === tab.id ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeFinanceTab === 'fees' ? (
            <form onSubmit={handleCreateFee} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-heading font-extrabold text-slate-900">{editingFeeId ? 'Edit Fee Structure' : 'Create Fee Structure'}</h2>
                  <p className="mt-1 text-sm text-slate-500">Configure class fees for the active academic period.</p>
                </div>
                <Badge variant="primary">{activeTermOptions[0]}</Badge>
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-1 md:grid-cols-2 xl:grid-cols-4">
                <Select label="Session" value={feeForm.session} onChange={(event) => setFeeForm((current) => ({ ...current, session: event.target.value }))}>
                  {activeSessionOptions.map((session) => (
                    <option key={session._id} value={session._id}>{session.name}</option>
                  ))}
                </Select>
                <Select label="Term" value={feeForm.term} onChange={(event) => setFeeForm((current) => ({ ...current, term: event.target.value }))}>
                  {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
                </Select>
                <Select label="Class" value={feeForm.class} onChange={(event) => setFeeForm((current) => ({ ...current, class: event.target.value }))}>
                  {settingsData.classes.map((item) => (
                    <option key={item._id} value={item._id}>{item.name}</option>
                  ))}
                </Select>
                <div className="md:col-span-2 xl:col-span-4">
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Fee Breakdown</p>
                      <p className="text-xs text-slate-500">Add tuition, uniforms, books, exam fees, or any other class charges.</p>
                    </div>
                    <Button type="button" variant="outline" onClick={addFeeItem}>
                      <Plus size={16} /> Add Item
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {feeForm.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-[1fr_180px_44px]">
                        <Input
                          label={index === 0 ? 'Item' : ''}
                          value={item.name}
                          onChange={(event) => updateFeeItem(index, 'name', event.target.value)}
                          placeholder="School Uniform"
                        />
                        <Input
                          label={index === 0 ? 'Amount' : ''}
                          type="number"
                          min="0"
                          value={item.amount}
                          onChange={(event) => updateFeeItem(index, 'amount', event.target.value)}
                          placeholder="0"
                        />
                        <div className={index === 0 ? 'pt-8' : ''}>
                          <button
                            type="button"
                            onClick={() => removeFeeItem(index)}
                            className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove fee item"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <div className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
                      Total: {formatCurrency(feeItemTotal)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <div className="flex gap-3">
                  {editingFeeId ? <Button type="button" variant="outline" onClick={() => { setEditingFeeId(''); setFeeForm((current) => ({ ...current, amount: '', description: 'School Fees', items: [createEmptyFeeItem()] })); }}>Cancel Edit</Button> : null}
                  <Button type="submit" loading={savingFee}>{editingFeeId ? 'Update Fee' : 'Save Fee'}</Button>
                </div>
              </div>
            </form>
          ) : null}

          {activeFinanceTab === 'payments' ? (
            <form onSubmit={handleRecordPayment} className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
              <div className="mb-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Record Payment</h2>
                <p className="mt-1 text-sm text-slate-500">Post a payment against a student for the active session and term.</p>
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-1 md:grid-cols-2">
                <div className="relative mb-4 space-y-2">
                  <label className="text-slate-700 font-medium">Student</label>
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(event) => {
                      setStudentSearch(event.target.value);
                      setPaymentForm((current) => ({ ...current, student: '' }));
                    }}
                    placeholder="Type student name or ID..."
                    className="flex h-10 w-full rounded-md border border-input bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  />
                  {selectedPaymentStudent ? (
                    <p className="text-xs font-medium text-slate-500">
                      Selected: {selectedPaymentStudent.firstName} {selectedPaymentStudent.lastName} - {selectedPaymentStudent.class?.name || 'No class'}
                    </p>
                  ) : null}
                  {studentSearch && !paymentForm.student ? (
                    <div className="absolute left-0 right-0 top-[72px] z-30 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
                      {studentSuggestions.length > 0 ? studentSuggestions.map((student) => (
                        <button
                          key={student._id}
                          type="button"
                          onClick={() => {
                            setPaymentForm((current) => ({ ...current, student: student._id }));
                            setStudentSearch(`${student.firstName} ${student.lastName}`);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
                        >
                          <span>
                            <span className="font-semibold text-slate-900">{student.firstName} {student.lastName}</span>
                            <span className="ml-2 text-xs text-slate-500">{student.studentId || 'No ID'}</span>
                          </span>
                          <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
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
                <Textarea label="Notes" className="md:col-span-2" value={paymentForm.notes} onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))} />
              </div>
              <div className="mt-2 flex justify-end">
                <Button type="submit" loading={savingPayment}>Record Payment</Button>
              </div>
            </form>
          ) : null}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Fee Structure</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Session</th>
                  <th className="px-6 py-4">Term</th>
                  <th className="px-6 py-4">Breakdown</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Action</th>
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
                      <tr className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-semibold text-slate-900">{fee.class?.name || 'Class'}</td>
                        <td className="px-6 py-4 text-slate-600">{fee.session?.name || 'Session'}</td>
                        <td className="px-6 py-4"><Badge variant="primary">{fee.term}</Badge></td>
                        <td className="px-6 py-4 text-slate-600">
                          <button
                            type="button"
                            onClick={() => toggleFeeBreakdown(fee._id)}
                            className="flex min-w-56 max-w-md items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition hover:border-blue-200 hover:bg-blue-50"
                          >
                            <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
                              {visibleItems.map((item) => `${item.name} ${formatCurrency(item.amount)}`).join(' · ')}
                              {hiddenItemCount > 0 ? ` · +${hiddenItemCount} more` : ''}
                            </span>
                            <ChevronDown
                              size={16}
                              className={`shrink-0 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          </button>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">{formatCurrency(fee.amount)}</td>
                        <td className="px-6 py-4">
                          <button onClick={() => startEditFee(fee)} className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700">
                            <Pencil size={14} /> Edit
                          </button>
                        </td>
                      </tr>
                      {isExpanded ? (
                        <tr className="bg-slate-50/80">
                          <td colSpan="6" className="px-6 py-4">
                            <div className="ml-auto max-w-xl rounded-xl border border-slate-200 bg-white p-4">
                              <div className="space-y-2">
                                {feeItems.map((item, index) => (
                                  <div key={`${fee._id}-detail-${index}`} className="flex items-center justify-between gap-4 text-sm">
                                    <span className="font-medium text-slate-700">{item.name}</span>
                                    <span className="font-bold text-slate-900">{formatCurrency(item.amount)}</span>
                                  </div>
                                ))}
                              </div>
                              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                                <span className="font-bold text-slate-900">Total</span>
                                <span className="font-extrabold text-blue-700">{formatCurrency(fee.amount)}</span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                }) : (
                  <tr><td colSpan="6" className="px-6 py-10 text-center text-slate-500">No fee structures match the selected filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Outstanding Balances</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Paid</th>
                  <th className="px-6 py-4">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstanding.length > 0 ? outstanding.slice(0, 12).map((row, index) => (
                  <tr key={`${row.student?._id || index}-${row.class}`}>
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{row.student?.firstName} {row.student?.lastName}</p>
                      <p className="text-xs text-slate-500">{row.student?.studentId}</p>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{row.class}</td>
                    <td className="px-6 py-4 text-slate-600">{formatCurrency(row.totalPaid)}</td>
                    <td className="px-6 py-4 font-semibold text-amber-700">{formatCurrency(row.outstanding)}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="4" className="px-6 py-10 text-center text-slate-500">No outstanding balances found for the selected filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-heading font-extrabold text-slate-900">Recent Payments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Session</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Method</th>
                  <th className="px-6 py-4">Receipt No.</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
              {payments.length > 0 ? payments.slice(0, 12).map((payment) => (
                <tr key={payment._id}>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{payment.student?.firstName} {payment.student?.lastName}</p>
                    <p className="text-xs text-slate-500">{payment.student?.studentId}</p>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{payment.session?.name || payment.term}</td>
                  <td className="px-6 py-4 text-slate-600">{payment.student?.class?.name || 'No class'}</td>
                  <td className="px-6 py-4"><Badge variant="gray">{payment.paymentMethod}</Badge></td>
                  <td className="px-6 py-4 text-slate-600">{payment.receiptNumber}</td>
                  <td className="px-6 py-4 font-semibold text-slate-900">
                    <span className={payment.status === 'reversed' ? 'line-through text-slate-400 font-normal' : ''}>
                      {formatCurrency(payment.amount)}
                    </span>
                    {payment.status === 'reversed' && (
                      <Badge variant="danger" className="ml-2 text-[10px] py-0.5 px-1.5">Reversed</Badge>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button onClick={() => downloadReceipt(payment)} className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700">
                        <Download size={14} /> Download
                      </button>
                      <button onClick={() => printReceipt(payment)} className="text-slate-500 hover:text-slate-700">
                        Print
                      </button>
                      {payment.status !== 'reversed' && isAdmin && (
                        <button onClick={() => handleReversePayment(payment._id)} className="text-red-600 hover:text-red-700 font-medium text-sm">
                          Reverse
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="6" className="px-6 py-10 text-center text-slate-500">No payments have been recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
