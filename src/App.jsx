import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Printer,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  FileText,
  Building2,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Search,
  X,
  Copy,
  LogOut,
  UserCheck
} from 'lucide-react';
import BillPreview, { calculateTotals } from './components/BillPreview';
import { BILL_PRESETS } from './data/presets';
import { convertBillLanguageAsync } from './utils/billLanguage';
import { apiUrl, authHeaders, getAuthToken, setAuthToken } from './config/api';

const HANDWRITTEN_FONTS = [
  'Kalam',
  'Caveat',
  'Patrick Hand',
  'Indie Flower',
  'Architects Daughter',
  'Handlee',
  'Bad Script',
  'Neucha',
  'Gloria Hallelujah',
  'Courgette',
  'Shadows Into Light Two',
  'Coming Soon',
  'Pangolin',
  'Dekko',
  'Mali'
];

function pickRandomPenFont(excludeFont) {
  const pool = HANDWRITTEN_FONTS.filter((f) => f !== excludeFont);
  return pool[Math.floor(Math.random() * pool.length)] || 'Kalam';
}

function createEmptyBill() {
  const today = new Date();
  const dd = String(today.getDate()).padStart(2, '0');
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const yy = String(today.getFullYear()).slice(-2);
  return {
    id: 'blank',
    topLeftText: '',
    topCenterBlessing: '',
    topRightText: '',
    memoTitle: 'CASH CREDIT MEMO',
    billNoLabel: 'Bill No.',
    dateLabel: 'Date',
    msLabel: 'M/s',
    colSNoLabel: 'S.No.',
    colParticularsLabel: 'Particulars',
    colQtyLabel: 'Qty',
    colRateLabel: 'Rate',
    colAmountLabel: 'Amount',
    colRsLabel: 'Rs.',
    colPLabel: 'P.',
    wordsLabel: 'Rs. In Words.',
    totalLabel: 'TOTAL',
    sTaxPrefixLabel: 'S.Tax@',
    gTotalLabel: 'G.TOTAL',
    accountTitle: 'Account Details :',
    businessName: '',
    addressLine1: '',
    addressLine2: '',
    monogramText: '',
    showLeftEmblem: false,
    showRightMonogram: false,
    billNo: '1',
    date: `${dd}/${mm}/${yy}`,
    partyName: '',
    partyAddressLine2: '',
    items: [
      {
        id: '1',
        sNo: '1',
        particulars: '',
        qty: '',
        rate: '',
        rs: '',
        paise: '00'
      }
    ],
    sTaxLabel: '.....',
    sTaxRs: 'NIL',
    sTaxPaise: '00',
    wordsLang: 'en',
    customWords: '',
    useAutoWords: true,
    signatoryFor: '',
    signatorySub: '',
    showFooterExtras: false,
    showAccountDetails: false,
    bankName: '',
    accountNo: '',
    ifscCode: '',
    branchOrUpi: '',
    termsText: ''
  };
}

export default function App() {
  const [bill, setBill] = useState(() => createEmptyBill());
  const [previewBill, setPreviewBill] = useState(() => createEmptyBill());
  const [editingDbId, setEditingDbId] = useState(null);
  const [paperTint, setPaperTint] = useState('pink');
  const [inkStyle, setInkStyle] = useState('printed');
  const [billLang, setBillLang] = useState('original');
  const [isTranslating, setIsTranslating] = useState(false);
  const [showHeaderSettings, setShowHeaderSettings] = useState(false);
  const [savedBills, setSavedBills] = useState([]);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileTab, setMobileTab] = useState('edit');
  const [statusMsg, setStatusMsg] = useState('');
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ username: '', displayName: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const billsAbortRef = useRef(null);

  const handleUnauthorized = useCallback(() => {
    setAuthToken('');
    setCurrentUser(null);
    setSavedBills([]);
  }, []);

  const fetchSavedBills = useCallback(async (q = '') => {
    if (!getAuthToken()) return [];
    if (billsAbortRef.current) {
      billsAbortRef.current.abort();
    }
    const controller = new AbortController();
    billsAbortRef.current = controller;

    try {
      const url = q.trim()
        ? apiUrl(`/api/bills?q=${encodeURIComponent(q.trim())}`)
        : apiUrl('/api/bills');
      const res = await fetch(url, {
        headers: authHeaders(),
        signal: controller.signal
      });
      if (res.status === 401) {
        handleUnauthorized();
        return [];
      }
      if (!res.ok) return [];
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setSavedBills(json.data);
        return json.data;
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        // Backend might not be running yet
      }
    }
    return [];
  }, [handleUnauthorized]);

  useEffect(() => {
    (async () => {
      const token = getAuthToken();
      if (!token) {
        setAuthChecked(true);
        return;
      }
      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: authHeaders()
        });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.user) {
            setCurrentUser(json.user);
            const list = await fetchSavedBills();
            const billIdParam = new URLSearchParams(window.location.search).get('billId');
            if (billIdParam && list.length > 0) {
              const found = list.find((b) => String(b.id) === String(billIdParam));
              if (found) {
                const loaded = JSON.parse(JSON.stringify(found.data));
                setBill(loaded);
                setPreviewBill(loaded);
                setEditingDbId(found.id);
                if (found.paperTint) setPaperTint(found.paperTint);
                if (found.inkStyle) setInkStyle(found.inkStyle);
                if (found.billLang) setBillLang(found.billLang);
                document.body.dataset.loadedBillId = String(found.id);
              }
            }
          } else {
            setAuthToken('');
          }
        } else {
          setAuthToken('');
        }
      } catch {
        // Keep token if offline
      } finally {
        setAuthChecked(true);
      }
    })();
  }, [fetchSavedBills]);

  const filteredSavedBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return savedBills;
    return savedBills.filter((sb) => {
      return (
        String(sb.billNo || '').toLowerCase().includes(q) ||
        String(sb.partyName || '').toLowerCase().includes(q) ||
        String(sb.businessName || '').toLowerCase().includes(q) ||
        String(sb.billDate || '').toLowerCase().includes(q)
      );
    });
  }, [savedBills, searchQuery]);

  useEffect(() => {
    if (!currentUser) return;
    const syncBills = () => {
      if (document.visibilityState === 'visible') {
        fetchSavedBills('');
      }
    };
    window.addEventListener('focus', syncBills);
    document.addEventListener('visibilitychange', syncBills);
    const interval = setInterval(syncBills, showSavedModal ? 5000 : 15000);
    return () => {
      window.removeEventListener('focus', syncBills);
      document.removeEventListener('visibilitychange', syncBills);
      clearInterval(interval);
    };
  }, [currentUser, showSavedModal, fetchSavedBills]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.token) {
        setAuthError(json.message || 'Authentication failed');
        return;
      }
      setAuthToken(json.token);
      setCurrentUser(json.user);
      setAuthForm({ username: '', displayName: '', password: '' });
      const fresh = createEmptyBill();
      setBill(fresh);
      setPreviewBill(fresh);
      setEditingDbId(null);
      await fetchSavedBills();
      flash(`Welcome, ${json.user.displayName || json.user.username}`);
    } catch {
      setAuthError('Cannot reach backend server');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        headers: authHeaders()
      });
    } catch {
      // ignore
    }
    handleUnauthorized();
    const fresh = createEmptyBill();
    setBill(fresh);
    setPreviewBill(fresh);
    setEditingDbId(null);
    setShowSavedModal(false);
  };

  const flash = (msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const applyPreset = (presetKey) => {
    const preset = BILL_PRESETS[presetKey];
    if (!preset) return;
    setBill(JSON.parse(JSON.stringify(preset)));
    setBillLang(preset.wordsLang === 'hi' ? 'hi' : 'en');
    flash(`Loaded "${preset.label}"`);
  };

  useEffect(() => {
    if (billLang === 'original') {
      setPreviewBill(bill);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsTranslating(true);
      try {
        const translated = await convertBillLanguageAsync(bill, billLang);
        if (!cancelled) {
          setPreviewBill(translated);
        }
      } finally {
        if (!cancelled) setIsTranslating(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bill, billLang]);

  const handleConvertLanguage = async (lang) => {
    setBillLang(lang);
    if (lang === 'original') {
      setPreviewBill(bill);
      flash('Showing original input on bill preview');
      return;
    }
    setIsTranslating(true);
    try {
      const translated = await convertBillLanguageAsync(bill, lang);
      setPreviewBill(translated);
      flash(
        lang === 'hi'
          ? 'Preview converted to Hindi (inputs unchanged)'
          : 'Preview converted to English (inputs unchanged)'
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const updateField = (key, value) => {
    setBill((prev) => ({ ...prev, [key]: value }));
  };

  const updateItem = (id, key, value) => {
    setBill((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, [key]: value };
        if (key === 'qty' || key === 'rate') {
          const qtyStr = String(next.qty ?? '').trim();
          const rateStr = String(next.rate ?? '').trim();
          const qtyMatch = qtyStr.match(/^\d+(\.\d+)?$/);
          const rateMatch = rateStr.match(/^\d+(\.\d+)?$/);
          if (qtyMatch && rateMatch) {
            const total = parseFloat(qtyStr) * parseFloat(rateStr);
            const totalRs = Math.floor(total);
            const totalPaise = Math.round((total - totalRs) * 100);
            next.rs = String(totalRs);
            next.paise = String(totalPaise).padStart(2, '0');
          }
        }
        return next;
      })
    }));
  };

  const addItem = () => {
    const nextNo = bill.items.filter((i) => i.sNo).length + 1;
    setBill((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: String(Date.now()),
          sNo: String(nextNo),
          particulars: '',
          qty: '',
          rate: '',
          rs: '',
          paise: '00'
        }
      ]
    }));
  };

  const removeItem = (id) => {
    if (bill.items.length <= 1) return;
    setBill((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id)
    }));
  };

  const handleSaveBill = async () => {
    const { grandTotalRs, grandTotalP } = calculateTotals(
      bill.items,
      bill.sTaxRs,
      bill.sTaxPaise
    );
    const payload = {
      grandTotalRs,
      grandTotalP,
      paperTint,
      inkStyle,
      billLang,
      data: bill
    };

    try {
      const url = editingDbId ? apiUrl(`/api/bills/${editingDbId}`) : apiUrl('/api/bills');
      const method = editingDbId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const json = await res.json();
      if (json.success && json.data) {
        const saved = json.data;
        setEditingDbId(saved.id);
        setSavedBills((prev) => {
          const exists = prev.some((item) => item.id === saved.id);
          return exists
            ? prev.map((item) => (item.id === saved.id ? saved : item))
            : [saved, ...prev];
        });
        await fetchSavedBills(searchQuery);
        flash(
          editingDbId
            ? `Updated Bill #${bill.billNo || 'N/A'} in SQLite`
            : `Saved Bill #${bill.billNo || 'N/A'} to SQLite`
        );
      } else {
        flash('Failed to save bill');
      }
    } catch {
      flash('SQLite server not reachable (run npm run server)');
    }
  };

  const handleLoadBill = (sb) => {
    setBill(JSON.parse(JSON.stringify(sb.data)));
    setEditingDbId(sb.id);
    if (sb.paperTint) setPaperTint(sb.paperTint);
    if (sb.inkStyle) setInkStyle(sb.inkStyle);
    if (sb.billLang) setBillLang(sb.billLang);
    setShowSavedModal(false);
    flash(`Opened Bill #${sb.billNo || sb.data?.billNo || ''} (click Update Bill to save changes)`);
  };

  const cloneAndSaveBillData = async (sourceData, opts = {}) => {
    const cloned = JSON.parse(JSON.stringify(sourceData || {}));
    const parsedNo = parseInt(cloned.billNo, 10);
    cloned.billNo = Number.isFinite(parsedNo)
      ? String(parsedNo + 1)
      : `${cloned.billNo || '1'}-COPY`;

    const tint = opts.paperTint || paperTint;
    const ink = opts.inkStyle || inkStyle;
    const lang = opts.billLang || billLang;

    const { grandTotalRs, grandTotalP } = calculateTotals(
      cloned.items || [],
      cloned.sTaxRs,
      cloned.sTaxPaise
    );

    try {
      const res = await fetch(apiUrl('/api/bills'), {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          grandTotalRs,
          grandTotalP,
          paperTint: tint,
          inkStyle: ink,
          billLang: lang,
          data: cloned
        })
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const json = await res.json();
      if (json.success && json.data) {
        const saved = json.data;
        setBill(cloned);
        setPreviewBill(cloned);
        setEditingDbId(saved.id);
        setPaperTint(tint);
        setInkStyle(ink);
        setBillLang(lang);
        setSavedBills((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);
        await fetchSavedBills(searchQuery);
        setShowSavedModal(false);
        setMobileTab('edit');
        flash(`Cloned & saved as Bill #${cloned.billNo} (ready to update)`);
        return;
      }
    } catch {
      // Fallback to local clone if server is unreachable
    }

    setBill(cloned);
    setPreviewBill(cloned);
    setEditingDbId(null);
    setPaperTint(tint);
    setInkStyle(ink);
    setBillLang(lang);
    setShowSavedModal(false);
    setMobileTab('edit');
    flash(`Cloned as Bill #${cloned.billNo} — click Save Bill to store`);
  };

  const handleCloneBill = (sb) => {
    return cloneAndSaveBillData(sb.data, {
      paperTint: sb.paperTint,
      inkStyle: sb.inkStyle,
      billLang: sb.billLang
    });
  };

  const handleCloneCurrentBill = () => {
    return cloneAndSaveBillData(bill, { paperTint, inkStyle, billLang });
  };

  const handleDeleteBill = async (id) => {
    try {
      const res = await fetch(apiUrl(`/api/bills/${id}`), {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (res.ok) {
        if (editingDbId === id) setEditingDbId(null);
        await fetchSavedBills(searchQuery);
        flash('Deleted bill from SQLite');
      }
    } catch {
      flash('Could not delete bill');
    }
  };

  const handleNewBlankBill = () => {
    const nextNo = String((parseInt(bill.billNo, 10) || 0) + 1);
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yy = String(today.getFullYear()).slice(-2);

    setEditingDbId(null);

    setBill((prev) => ({
      ...prev,
      billNo: nextNo,
      date: `${dd}/${mm}/${yy}`,
      partyName: '',
      partyAddressLine2: '',
      items: [
        {
          id: String(Date.now()),
          sNo: '1',
          particulars: '',
          rate: '',
          rs: '',
          paise: '00'
        }
      ],
      sTaxRs: 'NIL',
      sTaxPaise: '00',
      customWords: ''
    }));
    flash(`Started new Bill #${nextNo}`);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!authChecked) {
    return (
      <div className="auth-screen">
        <div className="auth-card" style={{ textAlign: 'center', color: '#475569' }}>
          Checking session...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <FileText size={26} color="#2563eb" />
            <div>
              <h1 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
                Bill Book &amp; Invoice Generator
              </h1>
              <span style={{ fontSize: '12px', color: '#64748b' }}>
                Multi-user access • Sign in to manage &amp; print bills
              </span>
            </div>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab-btn ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
            >
              Create Account
            </button>
          </div>

          {authError && <div className="auth-error">{authError}</div>}

          <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Username or Email</label>
              <input
                className="field-input"
                autoComplete="username"
                required
                value={authForm.username}
                onChange={(e) => setAuthForm((p) => ({ ...p, username: e.target.value }))}
                placeholder="e.g. admin or user@gmail.com"
              />
            </div>

            {authMode === 'register' && (
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label className="field-label">Display Name</label>
                <input
                  className="field-input"
                  value={authForm.displayName}
                  onChange={(e) => setAuthForm((p) => ({ ...p, displayName: e.target.value }))}
                  placeholder="e.g. Aariz Khan"
                />
              </div>
            )}

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Password</label>
              <input
                type="password"
                className="field-input"
                autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                required
                value={authForm.password}
                onChange={(e) => setAuthForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Enter password"
              />
            </div>

            <button
              type="submit"
              disabled={authSubmitting}
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '10px', marginTop: '4px' }}
            >
              {authSubmitting
                ? 'Please wait...'
                : authMode === 'register'
                ? 'Create Account & Sign In'
                : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop: '12px', fontSize: '11.5px', color: '#64748b', textAlign: 'center' }}>
            Multiple users &amp; devices can stay logged in simultaneously.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="app-topbar no-print">
        <div className="app-topbar-title">
          <FileText size={22} color="#60a5fa" />
          <div>
            <h1>Cash Credit Memo / Bill Book Generator</h1>
            <span>
              Word-format input &amp; exact physical Cash Credit Memo output
            </span>
          </div>
        </div>

        <div className="app-topbar-actions">
          {statusMsg && (
            <span className="topbar-status-pill">
              {statusMsg}
            </span>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              fetchSavedBills(searchQuery);
              setShowSavedModal(true);
            }}
          >
            <FolderOpen size={15} />
            Saved Bills ({savedBills.length})
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleNewBlankBill}
          >
            <RotateCcw size={15} />
            New Bill (+1)
          </button>
          <button
            type="button"
            className="btn btn-emerald"
            onClick={handleSaveBill}
          >
            <Save size={15} />
            {editingDbId ? 'Update Bill' : 'Save Bill'}
          </button>
          {editingDbId && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCloneCurrentBill}
              title="Duplicate this bill as a new unsaved copy"
            >
              <Copy size={15} />
              Clone as New
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={handlePrint}
          >
            <Printer size={15} />
            Print / Save PDF
          </button>
          <span className="auth-user-badge" title={`Signed in as @${currentUser.username}`}>
            <UserCheck size={14} />
            {currentUser.displayName || currentUser.username}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleLogout}
            title="Sign out of this session"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </header>

      {/* Mobile Tab Switcher (hidden on desktop >= 1080px) */}
      <div className="mobile-tabs no-print">
        <button
          type="button"
          className={`mobile-tab-btn ${mobileTab === 'edit' ? 'active' : ''}`}
          onClick={() => setMobileTab('edit')}
        >
          Edit Bill Details
        </button>
        <button
          type="button"
          className={`mobile-tab-btn ${mobileTab === 'preview' ? 'active' : ''}`}
          onClick={() => setMobileTab('preview')}
        >
          Preview &amp; Print Bill
        </button>
      </div>

      {/* Main Split Workspace */}
      <main className="workspace-grid">
        {/* Left: Input Form */}
        <aside
          className={`editor-panel no-print ${
            mobileTab !== 'edit' ? 'mobile-hidden' : ''
          }`}
        >
          {/* Business Name & Address (Always Visible) */}
          <div className="section-card">
            <div className="section-header">
              <span>Business Name &amp; Address</span>
            </div>
            <div className="field-group">
              <label className="field-label">Business Title</label>
              <input
                className="field-input"
                value={bill.businessName}
                onChange={(e) => updateField('businessName', e.target.value)}
                placeholder="Shree Soni Tour & Travels"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Address Line 1</label>
              <input
                className="field-input"
                value={bill.addressLine1}
                onChange={(e) => updateField('addressLine1', e.target.value)}
                placeholder="S. No. 13, Sector-4, Malviya Nagar, JAIPUR"
              />
            </div>
            <div className="field-group">
              <label className="field-label">Address Line 2 / Mobile</label>
              <input
                className="field-input"
                value={bill.addressLine2}
                onChange={(e) => updateField('addressLine2', e.target.value)}
                placeholder="Mobile (O) 9829049495 , ..."
              />
            </div>
            <div className="field-group">
              <label className="field-label">Signatory (Bottom Right)</label>
              <input
                className="field-input"
                value={bill.signatoryFor}
                onChange={(e) => updateField('signatoryFor', e.target.value)}
                placeholder="For Shree Soni Tour & Travels"
              />
            </div>
          </div>

          {/* Bill Meta */}
          <div className="section-card">
            <div className="section-header">
              <span>Bill Details</span>
            </div>
            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label">Bill No.</label>
                <input
                  className="field-input"
                  value={bill.billNo}
                  onChange={(e) => updateField('billNo', e.target.value)}
                  placeholder="259"
                />
              </div>
              <div className="field-group">
                <label className="field-label">Date</label>
                <input
                  className="field-input"
                  value={bill.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  placeholder="24/11/26"
                />
              </div>
            </div>

            <div className="field-group">
              <label className="field-label">M/s (Party / Customer Name)</label>
              <input
                className="field-input"
                value={bill.partyName}
                onChange={(e) => updateField('partyName', e.target.value)}
                placeholder="GEO PLANET SOLUTION PVT. LTD. JTM"
              />
            </div>

            <div className="field-group">
              <label className="field-label">
                M/s Line 2 (Optional Address / Note)
              </label>
              <input
                className="field-input"
                value={bill.partyAddressLine2}
                onChange={(e) =>
                  updateField('partyAddressLine2', e.target.value)
                }
                placeholder="Optional second line..."
              />
            </div>
          </div>

          {/* Particulars / Line Items */}
          <div className="section-card">
            <div className="section-header">
              <span>Particulars &amp; Amounts</span>
              <button
                type="button"
                className="btn btn-primary"
                style={{ padding: '4px 9px', fontSize: '12px' }}
                onClick={addItem}
              >
                <Plus size={14} /> Add Row
              </button>
            </div>

            {bill.items.map((item, idx) => (
              <div key={item.id} className="item-card">
                <div className="item-card-top">
                  <span style={{ fontSize: '12px', fontWeight: 700 }}>
                    Row #{idx + 1}
                  </span>
                  {bill.items.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-danger-soft"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>

                <div className="field-grid-3">
                  <div className="field-group">
                    <label className="field-label">S.No.</label>
                    <input
                      className="field-input"
                      value={item.sNo}
                      onChange={(e) =>
                        updateItem(item.id, 'sNo', e.target.value)
                      }
                      placeholder="1"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Qty</label>
                    <input
                      className="field-input"
                      value={item.qty || ''}
                      onChange={(e) =>
                        updateItem(item.id, 'qty', e.target.value)
                      }
                      placeholder="4"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Rate</label>
                    <input
                      className="field-input"
                      value={item.rate}
                      onChange={(e) =>
                        updateItem(item.id, 'rate', e.target.value)
                      }
                      placeholder="1250"
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label">Particulars (Multi-line)</label>
                  <textarea
                    className="field-textarea"
                    value={item.particulars}
                    onChange={(e) =>
                      updateItem(item.id, 'particulars', e.target.value)
                    }
                    placeholder="Enter trip/item description, KM reading, etc."
                  />
                </div>

                <div className="field-grid-2">
                  <div className="field-group">
                    <label className="field-label">Amount (Rs.)</label>
                    <input
                      className="field-input"
                      value={item.rs}
                      onChange={(e) =>
                        updateItem(item.id, 'rs', e.target.value)
                      }
                      placeholder="5412"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Paise (P.)</label>
                    <input
                      className="field-input"
                      value={item.paise}
                      onChange={(e) =>
                        updateItem(item.id, 'paise', e.target.value)
                      }
                      placeholder="00"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tax & Words */}
          <div className="section-card">
            <div className="section-header">
              <span>S.Tax &amp; Rs. In Words</span>
            </div>

            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label">S.Tax@ Label</label>
                <input
                  className="field-input"
                  value={bill.sTaxLabel}
                  onChange={(e) => updateField('sTaxLabel', e.target.value)}
                  placeholder="....."
                />
              </div>
              <div className="field-group">
                <label className="field-label">S.Tax Amount (or NIL)</label>
                <input
                  className="field-input"
                  value={bill.sTaxRs}
                  onChange={(e) => updateField('sTaxRs', e.target.value)}
                  placeholder="NIL"
                />
              </div>
            </div>

            <div className="field-grid-2" style={{ marginTop: '6px' }}>
              <div className="field-group">
                <label className="field-label">Words Language</label>
                <select
                  className="field-select"
                  value={bill.wordsLang}
                  onChange={(e) => updateField('wordsLang', e.target.value)}
                >
                  <option value="hi">Hindi (रुपये मात्र)</option>
                  <option value="en">English (Rupees Only)</option>
                </select>
              </div>
              <div
                className="field-group"
                style={{ justifyContent: 'flex-end', paddingBottom: '6px' }}
              >
                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={bill.useAutoWords}
                    onChange={(e) =>
                      updateField('useAutoWords', e.target.checked)
                    }
                  />
                  Auto-convert to words
                </label>
              </div>
            </div>

            {!bill.useAutoWords && (
              <div className="field-group">
                <label className="field-label">Custom Rs. In Words</label>
                <input
                  className="field-input"
                  value={bill.customWords}
                  onChange={(e) => updateField('customWords', e.target.value)}
                  placeholder="Enter amount in words..."
                />
              </div>
            )}
          </div>

          {/* Account / Bank Details */}
          <div className="section-card">
            <div className="section-header">
              <span>Account Details (Footer)</span>
              <label className="toggle-row" style={{ textTransform: 'none', letterSpacing: 0 }}>
                <input
                  type="checkbox"
                  checked={!!bill.showAccountDetails}
                  onChange={(e) =>
                    updateField('showAccountDetails', e.target.checked)
                  }
                />
                Show
              </label>
            </div>
            <div className="field-group">
              <label className="field-label">Bank Name</label>
              <input
                className="field-input"
                value={bill.bankName || ''}
                onChange={(e) => updateField('bankName', e.target.value)}
                placeholder="STATE BANK OF INDIA"
              />
            </div>
            <div className="field-grid-2">
              <div className="field-group">
                <label className="field-label">Account No.</label>
                <input
                  className="field-input"
                  value={bill.accountNo || ''}
                  onChange={(e) => updateField('accountNo', e.target.value)}
                  placeholder="61196719719"
                />
              </div>
              <div className="field-group">
                <label className="field-label">IFSC Code</label>
                <input
                  className="field-input"
                  value={bill.ifscCode || ''}
                  onChange={(e) => updateField('ifscCode', e.target.value)}
                  placeholder="SBIN0031266"
                />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Branch / UPI ID (Optional)</label>
              <input
                className="field-input"
                value={bill.branchOrUpi || ''}
                onChange={(e) => updateField('branchOrUpi', e.target.value)}
                placeholder="e.g. Branch: Malviya Nagar / UPI: ..."
              />
            </div>
          </div>

          {/* Collapsible Header / Business Settings */}
          <div className="section-card">
            <button
              type="button"
              onClick={() => setShowHeaderSettings((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: '#334155',
                fontWeight: 700,
                fontSize: '12.5px',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Building2 size={15} /> More Header, Emblem &amp; Terms Options
              </span>
              {showHeaderSettings ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>

            {showHeaderSettings && (
              <div style={{ marginTop: '12px' }}>
                <div className="field-group">
                  <label className="field-label">Memo Title</label>
                  <input
                    className="field-input"
                    value={bill.memoTitle}
                    onChange={(e) => updateField('memoTitle', e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Top-Left Reg / CST No.</label>
                  <input
                    className="field-input"
                    value={bill.topLeftText}
                    onChange={(e) => updateField('topLeftText', e.target.value)}
                  />
                </div>
                <div className="field-grid-2">
                  <div className="field-group">
                    <label className="field-label">Top-Center Blessing</label>
                    <input
                      className="field-input"
                      value={bill.topCenterBlessing}
                      onChange={(e) =>
                        updateField('topCenterBlessing', e.target.value)
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Monogram Initials</label>
                    <input
                      className="field-input"
                      value={bill.monogramText}
                      onChange={(e) =>
                        updateField('monogramText', e.target.value)
                      }
                      maxLength={4}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Top-Right Text</label>
                  <textarea
                    className="field-textarea"
                    style={{ minHeight: '46px' }}
                    value={bill.topRightText}
                    onChange={(e) =>
                      updateField('topRightText', e.target.value)
                    }
                  />
                </div>
                <div className="field-grid-2" style={{ marginTop: '6px' }}>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={bill.showLeftEmblem}
                      onChange={(e) =>
                        updateField('showLeftEmblem', e.target.checked)
                      }
                    />
                    Left Ganesh Emblem
                  </label>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={bill.showRightMonogram}
                      onChange={(e) =>
                        updateField('showRightMonogram', e.target.checked)
                      }
                    />
                    Right Circular Seal
                  </label>
                </div>
                <div style={{ marginTop: '8px' }}>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={bill.showFooterExtras}
                      onChange={(e) =>
                        updateField('showFooterExtras', e.target.checked)
                      }
                    />
                    Show Terms &amp; Conditions in Footer
                  </label>
                </div>
                {bill.showFooterExtras && (
                  <div style={{ marginTop: '8px' }}>
                    <div className="field-group">
                      <label className="field-label">Terms &amp; Conditions</label>
                      <textarea
                        className="field-textarea"
                        value={bill.termsText}
                        onChange={(e) =>
                          updateField('termsText', e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Saved Bills History (SQLite) */}
          {savedBills.length > 0 && (
            <div className="section-card">
              <div className="section-header">
                <span>Saved Bills ({savedBills.length})</span>
                <button
                  type="button"
                  className="btn btn-light"
                  style={{ padding: '3px 8px', fontSize: '11.5px' }}
                  onClick={() => {
                    fetchSavedBills(searchQuery);
                    setShowSavedModal(true);
                  }}
                >
                  View All
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                {savedBills.slice(0, 5).map((sb) => (
                  <div
                    key={sb.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: editingDbId === sb.id ? '#eff6ff' : '#fff',
                      border: editingDbId === sb.id ? '1px solid #3b82f6' : '1px solid #cbd5e1',
                      borderRadius: '6px',
                      padding: '6px 8px',
                      fontSize: '12px'
                    }}
                  >
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '8px' }}>
                      <strong>#{sb.billNo || '—'}</strong> —{' '}
                      {sb.partyName || 'No Party'} (₹{sb.grandTotalRs})
                    </div>
                    <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-light"
                        style={{ padding: '3px 8px', fontSize: '11.5px' }}
                        onClick={() => handleLoadBill(sb)}
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn btn-light"
                        style={{ padding: '3px 8px', fontSize: '11.5px' }}
                        onClick={() => handleCloneBill(sb)}
                        title="Clone this bill as a new copy"
                      >
                        Clone
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mobile Generate Bill CTA after all details */}
          <div className="mobile-generate-wrap no-print">
            <button
              type="button"
              className="btn btn-primary btn-generate-bill"
              onClick={() => {
                setMobileTab('preview');
                flash('Bill generated! Showing preview');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <FileText size={16} />
              Generate Bill &amp; Show Preview
            </button>
          </div>
        </aside>

        {/* Right: Live Exact Bill Preview */}
        <section
          id="bill-preview-section"
          className="preview-panel"
        >
          <div className="preview-toolbar no-print">
            <div className="toolbar-control-group">
              <span className="toolbar-control-label">
                Paper:
              </span>
              <div className="pill-group">
                <button
                  type="button"
                  className={`pill-btn ${paperTint === 'pink' ? 'active' : ''}`}
                  onClick={() => setPaperTint('pink')}
                >
                  Pink Bill Book
                </button>
                <button
                  type="button"
                  className={`pill-btn ${paperTint === 'cream' ? 'active' : ''}`}
                  onClick={() => setPaperTint('cream')}
                >
                  Cream
                </button>
                <button
                  type="button"
                  className={`pill-btn ${paperTint === 'white' ? 'active' : ''}`}
                  onClick={() => setPaperTint('white')}
                >
                  White
                </button>
              </div>
            </div>

            <div className="toolbar-control-group">
              <span className="toolbar-control-label">
                Entry Style:
              </span>
              <div className="pill-group">
                <button
                  type="button"
                  className={`pill-btn ${inkStyle === 'printed' ? 'active' : ''}`}
                  onClick={() => setInkStyle('printed')}
                >
                  Printed
                </button>
                <button
                  type="button"
                  className={`pill-btn ${inkStyle === 'handwritten' ? 'active' : ''}`}
                  onClick={() => {
                    setInkStyle('handwritten');
                    if (!bill.handwrittenFont) {
                      updateField('handwrittenFont', pickRandomPenFont());
                    }
                  }}
                >
                  Blue Pen Ink
                </button>
              </div>
            </div>

            {inkStyle === 'handwritten' && (
              <div className="toolbar-control-group">
                <span className="toolbar-control-label">Pen Font:</span>
                <select
                  className="field-select"
                  style={{ width: 'auto', padding: '3px 8px', fontSize: '12px' }}
                  value={bill.handwrittenFont || 'Kalam'}
                  onChange={(e) => updateField('handwrittenFont', e.target.value)}
                >
                  {HANDWRITTEN_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="pill-btn active"
                  onClick={() =>
                    updateField('handwrittenFont', pickRandomPenFont(bill.handwrittenFont))
                  }
                >
                  Randomize
                </button>
              </div>
            )}

            <div className="toolbar-control-group">
              <span className="toolbar-control-label">
                Bill Language:
              </span>
              <div className="pill-group">
                <button
                  type="button"
                  disabled={isTranslating}
                  className={`pill-btn ${billLang === 'original' ? 'active' : ''}`}
                  onClick={() => handleConvertLanguage('original')}
                >
                  Original
                </button>
                <button
                  type="button"
                  disabled={isTranslating}
                  className={`pill-btn ${billLang === 'en' ? 'active' : ''}`}
                  onClick={() => handleConvertLanguage('en')}
                >
                  {isTranslating && billLang === 'en' ? 'Translating...' : 'English'}
                </button>
                <button
                  type="button"
                  disabled={isTranslating}
                  className={`pill-btn ${billLang === 'hi' ? 'active' : ''}`}
                  onClick={() => handleConvertLanguage('hi')}
                >
                  {isTranslating && billLang === 'hi' ? 'अनुवाद हो रहा है...' : 'हिन्दी (Hindi)'}
                </button>
              </div>
            </div>
          </div>

          <div
            className="no-print"
            style={{
              width: '100%',
              maxWidth: '794px',
              fontSize: '12px',
              color: '#475569',
              textAlign: 'center'
            }}
          >
            Tip: <strong>Click any text directly on the bill</strong> (headers, labels, amounts, words, account details, signatory) to edit it inline, or use the left panel.
          </div>

          <BillPreview
            bill={previewBill}
            paperTint={paperTint}
            inkStyle={inkStyle}
            billLang={billLang}
            onUpdateField={updateField}
            onUpdateItem={updateItem}
          />
        </section>
      </main>

      {/* Saved Bills Modal (SQLite) */}
      {showSavedModal && (
        <div
          className="modal-backdrop no-print"
          onClick={() => setShowSavedModal(false)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: '17px' }}>
                  Saved Bills (SQLite Database)
                </h2>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Search and open any previously saved bill
                </span>
              </div>
              <button
                type="button"
                className="btn btn-light"
                style={{ padding: '6px' }}
                onClick={() => setShowSavedModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-search">
              <Search size={16} color="#64748b" />
              <input
                type="text"
                className="field-input"
                placeholder="Search by Bill No., Company, Party Name (M/s), or Date..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="modal-list">
              {filteredSavedBills.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '32px 12px',
                    color: '#64748b',
                    fontSize: '13.5px'
                  }}
                >
                  No saved bills found. Click <strong>Save Bill</strong> to
                  store a bill in SQLite.
                </div>
              ) : (
                filteredSavedBills.map((sb) => (
                  <div key={sb.id} className="saved-bill-row">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '14px',
                          color: '#0f172a'
                        }}
                      >
                        Bill #{sb.billNo || '—'} •{' '}
                        <span style={{ color: '#2563eb' }}>
                          ₹{sb.grandTotalRs}.{sb.grandTotalP || '00'}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: '12.5px',
                          color: '#334155',
                          marginTop: '2px'
                        }}
                      >
                        M/s: {sb.partyName || '—'} | Date: {sb.billDate || '—'}
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#94a3b8',
                          marginTop: '2px'
                        }}
                      >
                        {sb.businessName} • Saved {sb.updatedAt || sb.createdAt}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '6px 12px', fontSize: '12.5px' }}
                        onClick={() => handleLoadBill(sb)}
                      >
                        Open / Update
                      </button>
                      <button
                        type="button"
                        className="btn btn-light"
                        style={{ padding: '6px 10px', fontSize: '12.5px' }}
                        onClick={() => handleCloneBill(sb)}
                        title="Clone this bill as a new copy"
                      >
                        <Copy size={13} />
                        Clone
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-soft"
                        style={{ padding: '6px 9px' }}
                        onClick={() => handleDeleteBill(sb.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
