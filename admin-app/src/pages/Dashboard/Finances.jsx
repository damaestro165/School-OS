import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BarChart2, ChevronDown, CreditCard, Download, FileText, Landmark, Pencil, Plus, ReceiptText, Search, Trash2, TrendingUp, Wallet } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import Input from '../../components/common/Input';
import { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { toast } from '../../hooks/use-toast';
import { feeService, settingsService, studentService } from '../../services';
import { ConfirmModal } from '../../components/common/Modal';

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

const getFeeItems = (fee) => {
  const items = fee.items?.length ? fee.items : [{ name: fee.description || 'School Fees', amount: fee.amount }];
  return items.map((item) => ({
    ...item,
    name: item.name ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : '',
  }));
};

export default function Finances() {
  const role = useAuthStore((state) => state.user?.role);
  const isAdmin = role === 'admin' || role === 'accountant';
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settingsData, setSettingsData] = useState({ sessions: [], classes: [], school: null });
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [outstanding, setOutstanding] = useState([]);
  const [filters, setFilters] = useState({ session: '', term: '' });
  const [feeForm, setFeeForm] = useState({ session: '', term: 'First Term', class: '', amount: '', description: 'School Fees', items: [createEmptyFeeItem()] });
  const [paymentForm, setPaymentForm] = useState({
    student: '',
    session: '',
    term: 'First Term',
    amount: '',
    paymentMethod: 'Cash',
    paymentDate: new Date().toISOString().slice(0, 10),
    signature: '',
    notes: '',
  });
  const [studentSearch, setStudentSearch] = useState('');
  const [outstandingFilters, setOutstandingFilters] = useState({ search: '', className: '' });
  const [paymentFilters, setPaymentFilters] = useState({ search: '', className: '', date: '' });
  const [analyticsView, setAnalyticsView] = useState('month');
  const [savingFee, setSavingFee] = useState(false);
  const [savingPayment, setSavingPayment] = useState(false);
  const [editingFeeId, setEditingFeeId] = useState('');
  const [activeFinanceTab, setActiveFinanceTab] = useState('analytics');
  const [expandedFeeIds, setExpandedFeeIds] = useState([]);
  const [feeFilterNotice, setFeeFilterNotice] = useState('');
  const [deletingFeeTarget, setDeletingFeeTarget] = useState(null);
  const [deleteFeeLoading, setDeleteFeeLoading] = useState(false);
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
  const selectedStudentFeeTotal = useMemo(() => {
    if (!selectedPaymentStudent) return 0;

    const selectedClassId = selectedPaymentStudent.class?._id || selectedPaymentStudent.class?.id;
    return fees
      .filter((fee) => {
        const feeClassId = fee.class?._id || fee.class?.id;
        const feeSessionId = fee.session?._id || fee.session?.id;
        const matchesClass = selectedClassId && feeClassId === selectedClassId;
        const matchesSession = !paymentForm.session || feeSessionId === paymentForm.session;
        const matchesTerm = !paymentForm.term || fee.term === paymentForm.term;
        return matchesClass && matchesSession && matchesTerm;
      })
      .reduce((sum, fee) => sum + Number(fee.amount || 0), 0);
  }, [fees, paymentForm.session, paymentForm.term, selectedPaymentStudent]);
  const selectedStudentPaidTotal = useMemo(() => {
    if (!selectedPaymentStudent) return 0;

    return payments
      .filter((payment) => {
        const paymentStudentId = payment.student?._id || payment.student?.id || payment.student;
        const paymentSessionId = payment.session?._id || payment.session?.id;
        const matchesStudent = paymentStudentId === selectedPaymentStudent._id;
        const matchesSession = !paymentForm.session || paymentSessionId === paymentForm.session;
        const matchesTerm = !paymentForm.term || payment.term === paymentForm.term;
        return matchesStudent && matchesSession && matchesTerm && payment.status !== 'reversed';
      })
      .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  }, [payments, paymentForm.session, paymentForm.term, selectedPaymentStudent]);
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
  const classNames = useMemo(
    () => Array.from(new Set([
      ...settingsData.classes.map((item) => item.name),
      ...outstanding.map((row) => row.class),
      ...payments.map((payment) => payment.student?.class?.name),
    ].filter(Boolean))).sort(),
    [settingsData.classes, outstanding, payments]
  );
  const filteredOutstanding = useMemo(() => {
    const query = outstandingFilters.search.trim().toLowerCase();
    return outstanding.filter((row) => {
      const studentName = `${row.student?.firstName || ''} ${row.student?.lastName || ''} ${row.student?.studentId || ''}`.toLowerCase();
      const matchesSearch = !query || studentName.includes(query);
      const matchesClass = !outstandingFilters.className || row.class === outstandingFilters.className;
      return matchesSearch && matchesClass;
    });
  }, [outstanding, outstandingFilters]);
  const filteredPayments = useMemo(() => {
    const query = paymentFilters.search.trim().toLowerCase();
    return payments.filter((payment) => {
      const studentName = `${payment.student?.firstName || ''} ${payment.student?.lastName || ''} ${payment.student?.studentId || ''}`.toLowerCase();
      const paymentDate = payment.paymentDate ? new Date(payment.paymentDate).toISOString().slice(0, 10) : '';
      const matchesSearch = !query || studentName.includes(query);
      const matchesClass = !paymentFilters.className || payment.student?.class?.name === paymentFilters.className;
      const matchesDate = !paymentFilters.date || paymentDate === paymentFilters.date;
      return matchesSearch && matchesClass && matchesDate;
    });
  }, [payments, paymentFilters]);
  const analyticsRows = useMemo(() => {
    const groups = new Map();
    filteredPayments
      .filter((payment) => payment.status !== 'reversed')
      .forEach((payment) => {
        const date = payment.paymentDate ? new Date(payment.paymentDate) : new Date();
        const studentName = `${payment.student?.firstName || ''} ${payment.student?.lastName || ''}`.trim() || 'Student';
        const key = analyticsView === 'class'
          ? payment.student?.class?.name || 'No class'
          : analyticsView === 'student'
            ? studentName
            : analyticsView === 'term'
              ? payment.term || 'Term'
              : date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
        groups.set(key, (groups.get(key) || 0) + Number(payment.amount || 0));
      });
    return Array.from(groups.entries())
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);
  }, [analyticsView, filteredPayments]);
  const maxAnalyticsAmount = useMemo(
    () => Math.max(...analyticsRows.map((row) => row.amount), 1),
    [analyticsRows]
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

  const handleDeleteFee = async () => {
    if (!deletingFeeTarget) return;
    try {
      setDeleteFeeLoading(true);
      await feeService.deleteFee(deletingFeeTarget._id);
      toast({ variant: 'success', title: 'Fee deleted', description: 'The fee structure has been removed.' });
      setDeletingFeeTarget(null);
      await refreshWithFilters();
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Cannot delete fee',
        description: err.response?.data?.error || 'This fee structure could not be deleted.',
      });
    } finally {
      setDeleteFeeLoading(false);
    }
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

  const buildClassFeesInvoiceHtml = (fee) => {
    const school = settingsData.school || {};
    const feeItems = getFeeItems(fee);
    return `
      <html>
        <head>
          <title>${fee.class?.name || 'Class'} Fees Invoice</title>
          <style>
            body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; }
            .invoice { max-width: 780px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 14px; padding: 28px; }
            .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 18px; }
            h1 { margin: 0; font-size: 24px; }
            .muted { color: #64748b; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th { background: #f8fafc; color: #475569; font-size: 12px; text-align: left; padding: 12px; text-transform: uppercase; }
            td { border-bottom: 1px solid #e2e8f0; padding: 12px; }
            .right { text-align: right; }
            .total { margin-top: 18px; text-align: right; font-size: 24px; font-weight: 800; color: #1d4ed8; }
          </style>
        </head>
        <body>
          <div class="invoice">
            <div class="header">
              <div>
                <h1>${school.name || 'School OS'} Class Fees Invoice</h1>
                <p class="muted">${school.address || ''}</p>
              </div>
              <div style="text-align:right">
                <p class="muted">Class</p>
                <h2>${fee.class?.name || 'Class'}</h2>
                <p class="muted">${fee.session?.name || 'Session'} / ${fee.term || 'Term'}</p>
              </div>
            </div>
            <table>
              <thead><tr><th>Fee Item</th><th class="right">Amount</th></tr></thead>
              <tbody>
                ${feeItems.map((item) => `<tr><td>${item.name}</td><td class="right">${formatCurrency(item.amount)}</td></tr>`).join('')}
              </tbody>
            </table>
            <div class="total">Total: ${formatCurrency(fee.amount)}</div>
          </div>
        </body>
      </html>
    `;
  };

  const downloadClassFeesInvoice = (fee) => {
    const className = (fee.class?.name || 'class').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadBlob(buildClassFeesInvoiceHtml(fee), `class-fees-${className}.html`);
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
        notes: [paymentForm.notes, paymentForm.signature ? `Signed by: ${paymentForm.signature}` : ''].filter(Boolean).join('\n'),
      });
      toast({
        variant: 'success',
        title: 'Payment recorded',
        description: 'The payment has been added to the student account.',
      });
      setPaymentForm((current) => ({ ...current, amount: '', notes: '', signature: '', paymentDate: new Date().toISOString().slice(0, 10) }));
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

      {/* ── Main Tab Navigation ── */}
      <div className="flex overflow-x-auto gap-1 border-b border-slate-200 bg-white px-3 pt-2 rounded-2xl shadow-sm">
        {[
          { id: 'analytics', label: 'Overview & Analytics', icon: BarChart2 },
          { id: 'fees', label: 'Create Class Fees', icon: Landmark },
          { id: 'fee_structure', label: 'Fee Structure', icon: FileText },
          { id: 'payments', label: 'Record Payment', icon: CreditCard },
          { id: 'outstanding', label: 'Outstanding Balances', icon: TrendingUp },
          { id: 'recent_payments', label: 'Recent Payments', icon: ReceiptText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeFinanceTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFinanceTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-bold border-b-2 transition ${
                isActive
                  ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-t-xl'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Tab 1: Overview & Analytics ── */}
      {activeFinanceTab === 'analytics' && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Configured Fees</p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight">{formatCurrency(totalConfiguredFees)}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">{fees.length} fee structure{fees.length !== 1 ? 's' : ''}</p>
                </div>
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                  <Landmark size={20} />
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Collected Payments</p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight">{formatCurrency(totalCollected)}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">{payments.length} payment{payments.length !== 1 ? 's' : ''} recorded</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                  <CreditCard size={20} />
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Outstanding</p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight">{formatCurrency(totalOutstanding)}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">Unpaid balance</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                  <TrendingUp size={20} />
                </div>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Students Owing</p>
                  <p className="mt-2 text-2xl font-extrabold text-slate-900 tracking-tight">{outstandingStudents}</p>
                  <p className="mt-1 text-xs text-slate-500 font-medium">With unpaid fees</p>
                </div>
                <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600">
                  <ReceiptText size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* Payment Analytics Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-heading font-extrabold text-slate-900">
                  Payment Analytics <BarChart2 size={18} className="text-blue-500" />
                </h2>
                <p className="mt-1 text-sm text-slate-500">Live collection totals from the loaded payments.</p>
              </div>
              <select
                value={analyticsView}
                onChange={(event) => setAnalyticsView(event.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"
              >
                <option value="month">By Month</option>
                <option value="term">By Term</option>
                <option value="class">By Class</option>
                <option value="student">By Student</option>
              </select>
            </div>
            <div className="space-y-3">
              {analyticsRows.length > 0 ? analyticsRows.map((row) => (
                <div key={row.label} className="grid grid-cols-[120px_1fr_100px] items-center gap-3 text-sm">
                  <span className="truncate font-semibold text-slate-700">{row.label}</span>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(6, (row.amount / maxAnalyticsAmount) * 100)}%` }} />
                  </div>
                  <span className="text-right font-bold text-slate-900">{formatCurrency(row.amount)}</span>
                </div>
              )) : (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">No payment analytics available for the selected filters.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ── Tab 2: Create Class Fees ── */}
      {activeFinanceTab === 'fees' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" ref={feeFormRef}>
          <form onSubmit={handleCreateFee} className="space-y-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-base font-heading font-extrabold text-slate-900">
                  {editingFeeId ? 'Edit Class Fees' : 'Create Class Fees'}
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
              </div>

              <div className="space-y-2.5">
                <div className="flex gap-3 text-xs font-bold uppercase tracking-wider text-slate-400/90 px-1">
                  <span className="flex-1">Item Name</span>
                  <span className="w-[180px]">Amount</span>
                  <span className="w-10 shrink-0" />
                </div>

                {feeForm.items.map((item, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(event) => updateFeeItem(index, 'name', event.target.value)}
                        placeholder="e.g. Tuition Fees, Books, School Uniform"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 text-sm text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
                      />
                    </div>
                    <div className="w-[180px]">
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium">$</span>
                        <input
                          type="number"
                          min="0"
                          value={item.amount}
                          onChange={(event) => updateFeeItem(index, 'amount', event.target.value)}
                          placeholder="0"
                          className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-7 pr-3 text-sm text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFeeItem(index)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-100 shadow-inner">
                <span className="text-sm font-semibold text-slate-600">Total Configured Amount</span>
                <div className="text-xl font-extrabold text-blue-600">
                  {formatCurrency(feeItemTotal)}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end">
              <Button type="button" variant="outline" onClick={addFeeItem}>
                <Plus size={14} className="mr-1" /> Add Item
              </Button>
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
                {editingFeeId ? 'Update Class Fees' : 'Save Fee Structure'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* ── Tab 3: Fee Structure ── */}
      {activeFinanceTab === 'fee_structure' && (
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
                        <td className="px-6 py-4 font-semibold text-slate-900">{fee.class?.name || 'Class'}</td>
                        <td className="px-6 py-4 text-slate-500">{fee.session?.name || 'Session'}</td>
                        <td className="px-6 py-4"><Badge variant="primary">{fee.term}</Badge></td>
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
                        <td className="px-6 py-4 text-right font-bold text-slate-900">{formatCurrency(fee.amount)}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              onClick={() => downloadClassFeesInvoice(fee)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                            >
                              <Download size={12} /> Download
                            </button>
                            <button
                              onClick={() => startEditFee(fee)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-600 transition hover:bg-blue-100"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                          </div>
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
      )}

      {/* ── Tab 4: Record Payment ── */}
      {activeFinanceTab === 'payments' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <form onSubmit={handleRecordPayment} className="space-y-6">
              <div>
                <h2 className="text-base font-heading font-extrabold text-slate-900">Record Payment</h2>
                <p className="mt-0.5 text-sm text-slate-500">Post a payment against a student for the active session and term.</p>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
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
                    className="flex h-10 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-800 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100 transition"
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
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <span>{student.firstName} {student.lastName}</span>
                          <span className="text-slate-400">{student.studentId}</span>
                        </button>
                      )) : (
                        <p className="px-3 py-2 text-xs text-slate-400">No matching student found.</p>
                      )}
                    </div>
                  ) : null}
                </div>

                <Select
                  label="Session"
                  value={paymentForm.session}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, session: event.target.value }))}
                >
                  {activeSessionOptions.map((session) => (
                    <option key={session._id} value={session._id}>{session.name}</option>
                  ))}
                </Select>

                <Select
                  label="Term"
                  value={paymentForm.term}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, term: event.target.value }))}
                >
                  {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
                </Select>

                <Input
                  label="Amount"
                  type="number"
                  min="0"
                  value={paymentForm.amount}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, amount: event.target.value }))}
                  placeholder="0.00"
                />

                <Select
                  label="Payment Method"
                  value={paymentForm.paymentMethod}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value }))}
                >
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="cheque">Cheque</option>
                  <option value="online">Online</option>
                </Select>

                <Input
                  label="Payment Date"
                  type="date"
                  value={paymentForm.paymentDate}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentDate: event.target.value }))}
                />
              </div>

              <Input
                label="Notes / Remarks"
                value={paymentForm.notes}
                onChange={(event) => setPaymentForm((current) => ({ ...current, notes: event.target.value }))}
                placeholder="Optional payment notes..."
              />

              <div className="flex justify-end pt-2">
                <Button type="submit" loading={savingPayment} disabled={!paymentForm.student || !paymentForm.amount}>
                  Record Payment
                </Button>
              </div>
            </form>

            {/* Student Payment Summary Card */}
            {selectedPaymentStudent ? (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Student Ledger Summary</h3>
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Student</span>
                    <span className="font-bold text-slate-900">{selectedPaymentStudent.firstName} {selectedPaymentStudent.lastName}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Class</span>
                    <span className="font-semibold text-slate-700">{selectedPaymentStudent.class?.name || 'Unassigned'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm border-t border-slate-100 pt-3">
                    <span className="text-slate-500">Configured Class Fee</span>
                    <span className="font-bold text-slate-900">{formatCurrency(selectedStudentFeeTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Total Paid</span>
                    <span className="font-bold text-emerald-600">{formatCurrency(selectedStudentPaidTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm border-t border-slate-100 pt-3">
                    <span className="font-bold text-slate-800">Remaining Balance</span>
                    <span className="text-base font-extrabold text-amber-600">
                      {formatCurrency(Math.max(selectedStudentFeeTotal - selectedStudentPaidTotal, 0))}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                <CreditCard size={32} className="mb-2 text-slate-300" />
                <p className="font-semibold text-slate-700">Select a Student</p>
                <p className="mt-1 text-xs">Search for a student to view their ledger summary and fee balance.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Tab 5: Outstanding Balances ── */}
      {activeFinanceTab === 'outstanding' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-heading font-extrabold text-slate-900">Outstanding Balances</h2>
              <p className="mt-0.5 text-xs text-slate-500">{filteredOutstanding.length} of {outstanding.length} student{outstanding.length !== 1 ? 's' : ''} with unpaid fees</p>
            </div>
            {totalOutstanding > 0 && (
              <div className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                {formatCurrency(totalOutstanding)} total
              </div>
            )}
          </div>
          <div className="grid gap-3 border-b border-slate-100 px-6 py-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={outstandingFilters.search}
                onChange={(event) => setOutstandingFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="Search by student name or ID"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-300 focus:bg-white"
              />
            </div>
            <select
              value={outstandingFilters.className}
              onChange={(event) => setOutstandingFilters((current) => ({ ...current, className: event.target.value }))}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"
            >
              <option value="">All Classes</option>
              {classNames.map((className) => <option key={className} value={className}>{className}</option>)}
            </select>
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
                {filteredOutstanding.length > 0 ? filteredOutstanding.slice(0, 12).map((row, index) => (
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
      )}

      {/* ── Tab 6: Recent Payments ── */}
      {activeFinanceTab === 'recent_payments' && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-heading font-extrabold text-slate-900">Recent Payments</h2>
              <p className="mt-0.5 text-xs text-slate-500">Showing {Math.min(filteredPayments.length, 12)} of {payments.length} payment transactions</p>
            </div>
          </div>
          <div className="grid gap-3 border-b border-slate-100 px-6 py-4 md:grid-cols-[1fr_180px_180px]">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={paymentFilters.search}
                onChange={(event) => setPaymentFilters((current) => ({ ...current, search: event.target.value }))}
                placeholder="Search by student name or ID"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-300 focus:bg-white"
              />
            </div>
            <select
              value={paymentFilters.className}
              onChange={(event) => setPaymentFilters((current) => ({ ...current, className: event.target.value }))}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"
            >
              <option value="">All Classes</option>
              {classNames.map((className) => <option key={className} value={className}>{className}</option>)}
            </select>
            <input
              type="date"
              value={paymentFilters.date}
              onChange={(event) => setPaymentFilters((current) => ({ ...current, date: event.target.value }))}
              className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700"
            />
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
                {filteredPayments.length > 0 ? filteredPayments.slice(0, 12).map((payment) => (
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
      )}
    </div>
  );
}
