import { apiUrl, authHeaders } from '../config/api';

const BILL_LABELS_EN = {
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
  bankLabel: 'Bank :',
  accountNoLabel: 'A/C No. :',
  ifscLabel: 'IFSC :'
};

const BILL_LABELS_HI = {
  memoTitle: 'कैश क्रेडिट मेमो',
  billNoLabel: 'बिल नं.',
  dateLabel: 'दिनांक',
  msLabel: 'मैसर्स',
  colSNoLabel: 'क्र.सं.',
  colParticularsLabel: 'विवरण',
  colQtyLabel: 'मात्रा',
  colRateLabel: 'दर',
  colAmountLabel: 'राशि',
  colRsLabel: 'रु.',
  colPLabel: 'पै.',
  wordsLabel: 'शब्दों में रुपये',
  totalLabel: 'कुल योग',
  sTaxPrefixLabel: 'सेवा कर@',
  gTotalLabel: 'महायोग',
  accountTitle: 'खाता विवरण :',
  bankLabel: 'बैंक :',
  accountNoLabel: 'खाता नं. :',
  ifscLabel: 'आईएफएससी :'
};

const clientCache = new Map();

function isCodeOrNumericOnly(text) {
  const t = text.trim();
  if (!t) return true;
  if (/^[\d\s.,:/\-=+*()%]+$/.test(t)) return true;
  if (/^[A-Z0-9]{6,}$/.test(t) && /\d/.test(t)) return true;
  return false;
}

function needsTranslation(text, targetLang) {
  if (targetLang === 'en') return /[^\x00-\x7F]/.test(text);
  if (targetLang === 'hi') return /[a-zA-Z]/.test(text);
  return true;
}

async function translateManyLines(lines, targetLang) {
  const results = [...lines];
  const toFetchIndices = [];
  const toFetchTexts = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line || !line.trim() || isCodeOrNumericOnly(line) || !needsTranslation(line, targetLang)) {
      continue;
    }
    const key = `${targetLang}::${line}`;
    if (clientCache.has(key)) {
      results[i] = clientCache.get(key);
    } else {
      toFetchIndices.push(i);
      toFetchTexts.push(line);
    }
  }

  if (toFetchTexts.length === 0) return results;

  try {
    const res = await fetch(apiUrl('/api/translate'), {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ texts: toFetchTexts, targetLang })
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.translatedList)) {
        for (let j = 0; j < toFetchIndices.length; j++) {
          const idx = toFetchIndices[j];
          const val = json.translatedList[j] || lines[idx];
          results[idx] = val;
          if (val.trim() !== lines[idx].trim()) {
            clientCache.set(`${targetLang}::${lines[idx]}`, val);
          }
        }
        return results;
      }
    }
  } catch {
    // Fallback to direct client translation if server is offline
  }

  await Promise.all(
    toFetchIndices.map(async (idx) => {
      const line = lines[idx];
      const sl =
        targetLang === 'en' && /[\u0900-\u097F]/.test(line)
          ? 'hi'
          : targetLang === 'hi' && /[a-zA-Z]/.test(line) && !/[\u0900-\u097F]/.test(line)
          ? 'en'
          : 'auto';
      try {
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${targetLang}&dt=t&q=${encodeURIComponent(
          line
        )}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.[0])) {
            const val = data[0].map((seg) => seg[0] || '').join('');
            results[idx] = val || line;
            if (results[idx].trim() !== line.trim()) {
              clientCache.set(`${targetLang}::${line}`, results[idx]);
            }
          }
        }
      } catch {
        // Keep original on error
      }
    })
  );

  return results;
}

const TRANSLATABLE_FIELDS = [
  'topLeftText',
  'topCenterBlessing',
  'topRightText',
  'memoTitle',
  'businessName',
  'addressLine1',
  'addressLine2',
  'billNoLabel',
  'dateLabel',
  'msLabel',
  'partyName',
  'partyAddressLine2',
  'colSNoLabel',
  'colParticularsLabel',
  'colQtyLabel',
  'colRateLabel',
  'colAmountLabel',
  'colRsLabel',
  'colPLabel',
  'wordsLabel',
  'totalLabel',
  'sTaxPrefixLabel',
  'gTotalLabel',
  'sTaxRs',
  'accountTitle',
  'bankLabel',
  'accountNoLabel',
  'ifscLabel',
  'bankName',
  'branchOrUpi',
  'termsText',
  'signatoryFor',
  'signatorySub',
  'customWords'
];

export async function convertBillLanguageAsync(bill, targetLang) {
  // Collect all lines across all fields + items into a single flat array
  const allLines = [];
  const fieldLineMap = {};

  for (const key of TRANSLATABLE_FIELDS) {
    const val = bill[key];
    if (typeof val === 'string' && val.trim()) {
      const split = val.split('\n');
      const start = allLines.length;
      allLines.push(...split);
      fieldLineMap[key] = [start, split.length];
    }
  }

  const itemLineMap = bill.items.map((item) => {
    const pSplit = String(item.particulars || '').split('\n');
    const pStart = allLines.length;
    allLines.push(...pSplit);

    const rSplit = String(item.rate || '').split('\n');
    const rStart = allLines.length;
    allLines.push(...rSplit);

    return {
      id: item.id,
      pStart,
      pLen: pSplit.length,
      rStart,
      rLen: rSplit.length
    };
  });

  const translatedAll = await translateManyLines(allLines, targetLang);

  const updated = { ...bill, wordsLang: targetLang };
  for (const [key, [start, len]] of Object.entries(fieldLineMap)) {
    updated[key] = translatedAll.slice(start, start + len).join('\n');
  }

  updated.items = bill.items.map((item, idx) => {
    const m = itemLineMap[idx];
    return {
      ...item,
      particulars: translatedAll.slice(m.pStart, m.pStart + m.pLen).join('\n'),
      rate: translatedAll.slice(m.rStart, m.rStart + m.rLen).join('\n')
    };
  });

  const fallbackLabels = targetLang === 'hi' ? BILL_LABELS_HI : BILL_LABELS_EN;
  const otherLabels = targetLang === 'hi' ? BILL_LABELS_EN : BILL_LABELS_HI;
  for (const [k, v] of Object.entries(fallbackLabels)) {
    if (bill[k] === otherLabels[k] && updated[k] === bill[k]) {
      updated[k] = v;
    }
  }

  return updated;
}
