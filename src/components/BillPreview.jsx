import React, { useState } from 'react';
import { numberToEnglishWords, numberToHindiWords } from '../utils/numberToWords';

function GaneshEmblem() {
  return (
    <svg
      viewBox="0 0 80 92"
      className="bill-ganesh-svg"
      fill="currentColor"
      aria-label="Ganesh Emblem"
    >
      <path d="M40 4 L45 14 L52 10 L49 20 L31 20 L28 10 L35 14 Z" />
      <circle cx="40" cy="4" r="2.2" />
      <path d="M22 28 C12 24, 9 38, 17 45 C21 48, 25 45, 25 39 Z" />
      <path d="M58 28 C68 24, 71 38, 63 45 C59 48, 55 45, 55 39 Z" />
      <path d="M27 23 C27 18, 53 18, 53 23 C55 30, 53 39, 47 43 C44 45, 42 49, 43 55 C44 60, 49 62, 53 59 C55 57, 57 59, 55 62 C50 67, 40 66, 37 59 C35 54, 36 47, 33 43 C27 39, 25 30, 27 23 Z" />
      <rect x="38.7" y="22.5" width="2.6" height="6" rx="1.2" fill="#fff" opacity="0.85" />
      <circle cx="34" cy="31" r="1.5" fill="#fff" />
      <circle cx="46" cy="31" r="1.5" fill="#fff" />
      <path d="M24 52 C18 56, 16 68, 22 74 C27 79, 53 79, 58 74 C64 68, 62 56, 56 52 C52 50, 48 53, 46 57 C43 63, 37 63, 34 57 C32 53, 28 50, 24 52 Z" />
      <path d="M16 78 Q40 85 64 78 L61 85 Q40 90 19 85 Z" />
    </svg>
  );
}

function CircularMonogram({ text = 'SR', onChange }) {
  return (
    <div className="bill-monogram-outer">
      <div className="bill-monogram-inner">
        <EditableText
          value={text || 'SR'}
          onChange={onChange}
          placeholder="SR"
        />
      </div>
    </div>
  );
}

function EditableText({
  value,
  onChange,
  multiline = false,
  placeholder = '',
  className = '',
  style = {}
}) {
  const [editing, setEditing] = useState(false);

  if (!onChange) {
    return (
      <span className={className} style={style}>
        {value || '\u00A0'}
      </span>
    );
  }

  if (editing) {
    if (multiline) {
      return (
        <textarea
          autoFocus
          className={`inline-edit-textarea ${className}`}
          style={style}
          value={value || ''}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setEditing(false);
          }}
        />
      );
    }
    return (
      <input
        autoFocus
        type="text"
        className={`inline-edit-input ${className}`}
        style={style}
        value={value || ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') setEditing(false);
        }}
      />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="Click to edit"
      onClick={() => setEditing(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') setEditing(true);
      }}
      className={`editable-hit ${className}`}
      style={style}
    >
      {value || '\u00A0'}
    </span>
  );
}

export function calculateTotals(items, sTaxRs, sTaxPaise) {
  let totalPaise = 0;
  for (const item of items) {
    const r = parseInt(String(item.rs || '0').replace(/[^\d]/g, ''), 10) || 0;
    const p = parseInt(String(item.paise || '0').replace(/[^\d]/g, ''), 10) || 0;
    totalPaise += r * 100 + p;
  }

  const taxIsNil =
    !sTaxRs ||
    String(sTaxRs).trim().toUpperCase() === 'NIL' ||
    String(sTaxRs).trim() === 'निरंक';
  const taxR = taxIsNil
    ? 0
    : parseInt(String(sTaxRs).replace(/[^\d]/g, ''), 10) || 0;
  const taxP = taxIsNil
    ? 0
    : parseInt(String(sTaxPaise || '0').replace(/[^\d]/g, ''), 10) || 0;

  const grandTotalPaise = totalPaise + taxR * 100 + taxP;

  return {
    subTotalRs: Math.floor(totalPaise / 100),
    subTotalP: String(totalPaise % 100).padStart(2, '0'),
    grandTotalRs: Math.floor(grandTotalPaise / 100),
    grandTotalP: String(grandTotalPaise % 100).padStart(2, '0')
  };
}

export default function BillPreview({
  bill,
  paperTint = 'white',
  inkStyle = 'printed',
  billLang = 'original',
  onUpdateField,
  onUpdateItem
}) {
  const { subTotalRs, subTotalP, grandTotalRs, grandTotalP } = calculateTotals(
    bill.items,
    bill.sTaxRs,
    bill.sTaxPaise
  );

  const effectiveWordsLang =
    billLang === 'hi' ? 'hi' : billLang === 'en' ? 'en' : bill.wordsLang;

  const autoWords =
    effectiveWordsLang === 'hi'
      ? numberToHindiWords(grandTotalRs)
      : numberToEnglishWords(grandTotalRs);
  const displayWords = bill.useAutoWords ? autoWords : bill.customWords;

  const entryTextClass =
    inkStyle === 'handwritten' ? 'bill-handwritten' : 'bill-printed-entry';

  const paperBgClass =
    paperTint === 'pink'
      ? 'bill-bg-pink'
      : paperTint === 'cream'
      ? 'bill-bg-cream'
      : 'bill-bg-white';

  const isTaxNil =
    !bill.sTaxRs ||
    String(bill.sTaxRs).trim().toUpperCase() === 'NIL' ||
    String(bill.sTaxRs).trim() === 'निरंक';

  const upd = (key) => (val) => onUpdateField && onUpdateField(key, val);
  const updItem = (id, key) => (val) =>
    onUpdateItem && onUpdateItem(id, key, val);

  const sheetStyle =
    inkStyle === 'handwritten' && bill.handwrittenFont
      ? { '--handwritten-font': `'${bill.handwrittenFont}'` }
      : undefined;

  return (
    <div id="bill-print-sheet" className={`bill-sheet ${paperBgClass}`} style={sheetStyle}>
      {/* Top Micro-Header outside the outer box */}
      <div className="bill-micro-header">
        <div className="bill-micro-left">
          <EditableText
            value={bill.topLeftText}
            onChange={upd('topLeftText')}
            multiline
            placeholder="CST/RST or Reg No."
          />
        </div>
        <div className="bill-micro-center">
          {(bill.topCenterBlessing || onUpdateField) && (
            <div className="bill-blessing">
              <EditableText
                value={bill.topCenterBlessing}
                onChange={upd('topCenterBlessing')}
                placeholder="Blessing (optional)"
              />
            </div>
          )}
          {bill.memoTitle && (
            <div className="bill-memo-title">
              <EditableText
                value={bill.memoTitle}
                onChange={upd('memoTitle')}
              />
            </div>
          )}
        </div>
        <div className="bill-micro-right">
          <EditableText
            value={bill.topRightText}
            onChange={upd('topRightText')}
            multiline
            placeholder="PRO. / MOB."
          />
        </div>
      </div>

      {/* Main Outer Box */}
      <div className="bill-outer-box">
        {/* Header Banner */}
        <div className="bill-banner">
          <div className="bill-banner-top">
            <div className="bill-emblem-slot">
              {bill.showLeftEmblem && <GaneshEmblem />}
            </div>

            <h1 className="bill-business-title">
              <EditableText
                value={bill.businessName}
                onChange={upd('businessName')}
                placeholder="Business Name"
              />
            </h1>

            <div className="bill-emblem-slot">
              {bill.showRightMonogram && (
                <CircularMonogram
                  text={bill.monogramText}
                  onChange={upd('monogramText')}
                />
              )}
            </div>
          </div>

          <div className="bill-address-box">
            <div className="bill-address-line1">
              <EditableText
                value={bill.addressLine1}
                onChange={upd('addressLine1')}
                placeholder="Address Line 1"
              />
            </div>
            {(bill.addressLine2 || onUpdateField) && (
              <div className="bill-address-line2">
                <EditableText
                  value={bill.addressLine2}
                  onChange={upd('addressLine2')}
                  placeholder="Mobile / Address Line 2"
                />
              </div>
            )}
          </div>

          {/* Bill No. & Date Row */}
          <div className="bill-meta-row">
            <div className="bill-no-wrap">
              <span className="bill-label-bold">
                <EditableText
                  value={bill.billNoLabel || 'Bill No.'}
                  onChange={upd('billNoLabel')}
                />
              </span>
              <span className="bill-no-red">
                <EditableText
                  value={bill.billNo}
                  onChange={upd('billNo')}
                  placeholder="259"
                />
              </span>
            </div>
            <div className="bill-date-wrap">
              <span className="bill-label-bold">
                <EditableText
                  value={bill.dateLabel || 'Date'}
                  onChange={upd('dateLabel')}
                />
              </span>
              <span className={`bill-date-value ${entryTextClass}`}>
                <EditableText
                  value={bill.date}
                  onChange={upd('date')}
                  placeholder="DD/MM/YY"
                />
              </span>
            </div>
          </div>

          {/* M/s Row + second dotted line */}
          <div className="bill-ms-section">
            <div className="bill-ms-row">
              <span className="bill-label-bold">
                <EditableText
                  value={bill.msLabel || 'M/s'}
                  onChange={upd('msLabel')}
                />
              </span>
              <span className={`bill-ms-line ${entryTextClass}`}>
                <EditableText
                  value={bill.partyName}
                  onChange={upd('partyName')}
                  placeholder="Customer / Party Name"
                  style={{ display: 'block', width: '100%' }}
                />
              </span>
            </div>
            <div className={`bill-ms-line2 ${entryTextClass}`}>
              <EditableText
                value={bill.partyAddressLine2}
                onChange={upd('partyAddressLine2')}
                placeholder="Party Address / Note"
                style={{ display: 'block', width: '100%' }}
              />
            </div>
          </div>
        </div>

        {/* Main Table */}
        <div className="bill-table-wrap">
          <div className="bill-table-header">
            <div className="bill-th">
              <EditableText
                value={bill.colSNoLabel || 'S.No.'}
                onChange={upd('colSNoLabel')}
              />
            </div>
            <div className="bill-th">
              <EditableText
                value={bill.colParticularsLabel || 'Particulars'}
                onChange={upd('colParticularsLabel')}
              />
            </div>
            <div className="bill-th">
              <EditableText
                value={bill.colQtyLabel || 'Qty'}
                onChange={upd('colQtyLabel')}
              />
            </div>
            <div className="bill-th">
              <EditableText
                value={bill.colRateLabel || 'Rate'}
                onChange={upd('colRateLabel')}
              />
            </div>
            <div className="bill-th-amount">
              <div className="bill-th-amount-top">
                <EditableText
                  value={bill.colAmountLabel || 'Amount'}
                  onChange={upd('colAmountLabel')}
                />
              </div>
              <div className="bill-th-amount-sub">
                <div className="bill-th-rs">
                  <EditableText
                    value={bill.colRsLabel || 'Rs.'}
                    onChange={upd('colRsLabel')}
                  />
                </div>
                <div className="bill-th-p">
                  <EditableText
                    value={bill.colPLabel || 'P.'}
                    onChange={upd('colPLabel')}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Table Body */}
          <div className="bill-table-body">
            <div className="bill-col">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-sno ${entryTextClass}`}
                >
                  <EditableText
                    value={item.sNo}
                    onChange={updItem(item.id, 'sNo')}
                  />
                </div>
              ))}
            </div>

            <div className="bill-col">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-particulars ${entryTextClass}`}
                >
                  <EditableText
                    value={item.particulars}
                    onChange={updItem(item.id, 'particulars')}
                    multiline
                    style={{ display: 'block', width: '100%' }}
                  />
                </div>
              ))}
            </div>

            <div className="bill-col">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-qty ${entryTextClass}`}
                >
                  <EditableText
                    value={item.qty || ''}
                    onChange={updItem(item.id, 'qty')}
                  />
                </div>
              ))}
            </div>

            <div className="bill-col">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-rate ${entryTextClass}`}
                >
                  <EditableText
                    value={item.rate}
                    onChange={updItem(item.id, 'rate')}
                  />
                </div>
              ))}
            </div>

            <div className="bill-col">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-rs ${entryTextClass}`}
                >
                  <EditableText
                    value={item.rs ? `${item.rs}=` : ''}
                    onChange={(val) =>
                      updItem(item.id, 'rs')(val.replace(/=/g, '').trim())
                    }
                  />
                </div>
              ))}
            </div>

            <div className="bill-col-last">
              {bill.items.map((item) => (
                <div
                  key={item.id}
                  className={`bill-cell-p ${entryTextClass}`}
                >
                  <EditableText
                    value={item.rs ? item.paise || '00' : ''}
                    onChange={updItem(item.id, 'paise')}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Summary Section */}
          <div className="bill-summary-row">
            <div className="bill-words-box">
              <div className="bill-words-line1">
                <span className="bill-label-bold">
                  <EditableText
                    value={bill.wordsLabel || 'Rs. In Words.'}
                    onChange={upd('wordsLabel')}
                  />
                </span>
                <span className={`bill-words-value ${entryTextClass}`}>
                  <EditableText
                    value={displayWords}
                    onChange={(val) => {
                      if (!onUpdateField) return;
                      onUpdateField('useAutoWords', false);
                      onUpdateField('customWords', val);
                    }}
                    style={{ display: 'block', width: '100%' }}
                  />
                </span>
              </div>
              <div className="bill-words-line2" />
            </div>

            <div className="bill-totals-grid">
              {/* TOTAL */}
              <div className="bill-tot-label">
                <EditableText
                  value={bill.totalLabel || 'TOTAL'}
                  onChange={upd('totalLabel')}
                />
              </div>
              <div className={`bill-tot-rs ${entryTextClass}`}>
                {subTotalRs}=
              </div>
              <div className={`bill-tot-p ${entryTextClass}`}>{subTotalP}</div>

              {/* S.Tax@ */}
              <div className="bill-tot-label">
                <EditableText
                  value={bill.sTaxPrefixLabel || 'S.Tax@'}
                  onChange={upd('sTaxPrefixLabel')}
                />
                &nbsp;
                <EditableText
                  value={bill.sTaxLabel || '.....'}
                  onChange={upd('sTaxLabel')}
                />
              </div>
              <div className={`bill-tot-rs-center ${entryTextClass}`}>
                <EditableText
                  value={isTaxNil ? (bill.sTaxRs || 'NIL') : `${bill.sTaxRs}=`}
                  onChange={(val) =>
                    upd('sTaxRs')(val.replace(/=/g, '').trim())
                  }
                />
              </div>
              <div className={`bill-tot-p ${entryTextClass}`}>
                <EditableText
                  value={isTaxNil ? '00' : bill.sTaxPaise || '00'}
                  onChange={upd('sTaxPaise')}
                />
              </div>

              {/* G.TOTAL */}
              <div className="bill-tot-label bill-tot-last">
                <EditableText
                  value={bill.gTotalLabel || 'G.TOTAL'}
                  onChange={upd('gTotalLabel')}
                />
              </div>
              <div
                className={`bill-tot-rs bill-tot-last ${entryTextClass}`}
                style={{ fontWeight: 800 }}
              >
                {grandTotalRs}=
              </div>
              <div
                className={`bill-tot-p bill-tot-last ${entryTextClass}`}
                style={{ fontWeight: 800 }}
              >
                {grandTotalP}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="bill-footer">
        <div className="bill-footer-extras">
          {bill.showFooterExtras && bill.termsText && (
            <div className="bill-footer-terms">
              <EditableText
                value={bill.termsText}
                onChange={upd('termsText')}
                multiline
              />
            </div>
          )}
          {bill.showAccountDetails &&
            (bill.bankName ||
              bill.accountNo ||
              bill.ifscCode ||
              bill.branchOrUpi) && (
              <div className="bill-footer-bank">
                <div className="bill-footer-bank-title">
                  <EditableText
                    value={bill.accountTitle || 'Account Details :'}
                    onChange={upd('accountTitle')}
                  />
                </div>
                {bill.bankName && (
                  <div>
                    <EditableText
                      value={bill.bankLabel || 'Bank :'}
                      onChange={upd('bankLabel')}
                    />{' '}
                    <EditableText
                      value={bill.bankName}
                      onChange={upd('bankName')}
                    />
                  </div>
                )}
                {bill.accountNo && (
                  <div>
                    <EditableText
                      value={bill.accountNoLabel || 'A/C No. :'}
                      onChange={upd('accountNoLabel')}
                    />{' '}
                    <EditableText
                      value={bill.accountNo}
                      onChange={upd('accountNo')}
                    />
                  </div>
                )}
                {bill.ifscCode && (
                  <div>
                    <EditableText
                      value={bill.ifscLabel || 'IFSC :'}
                      onChange={upd('ifscLabel')}
                    />{' '}
                    <EditableText
                      value={bill.ifscCode}
                      onChange={upd('ifscCode')}
                    />
                  </div>
                )}
                {bill.branchOrUpi && (
                  <div>
                    <EditableText
                      value={bill.branchOrUpi}
                      onChange={upd('branchOrUpi')}
                    />
                  </div>
                )}
              </div>
            )}
        </div>
        <div className="bill-signatory">
          <div className="bill-signatory-for">
            <EditableText
              value={bill.signatoryFor}
              onChange={upd('signatoryFor')}
              placeholder="For Business Name"
            />
          </div>
          {(bill.signatorySub || onUpdateField) && (
            <div className="bill-signatory-sub">
              <EditableText
                value={bill.signatorySub}
                onChange={upd('signatorySub')}
                placeholder=""
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
