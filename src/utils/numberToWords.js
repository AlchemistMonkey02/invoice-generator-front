const EN_ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen'
];

const EN_TENS = [
  '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
];

function twoDigitEnglish(n) {
  if (n < 20) return EN_ONES[n];
  return EN_TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + EN_ONES[n % 10] : '');
}

function threeDigitEnglish(n) {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  let out = '';
  if (h > 0) out += EN_ONES[h] + ' Hundred';
  if (rem > 0) out += (out ? ' ' : '') + twoDigitEnglish(rem);
  return out;
}

export function numberToEnglishWords(amount) {
  const num = Math.floor(Number(amount) || 0);
  if (num === 0) return 'Zero Rupees Only';

  let n = num;
  const parts = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(threeDigitEnglish(crore) + ' Crore');

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(twoDigitEnglish(lakh) + ' Lakh');

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(twoDigitEnglish(thousand) + ' Thousand');

  if (n > 0) parts.push(threeDigitEnglish(n));

  return parts.join(' ') + ' Rupees Only';
}

const HI_NUMS = [
  'शून्य', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छः', 'सात', 'आठ', 'नौ',
  'दस', 'ग्यारह', 'बारह', 'तेरह', 'चौदह', 'पंद्रह', 'सोलह', 'सत्रह', 'अठारह', 'उन्नीस',
  'बीस', 'इक्कीस', 'बाईस', 'तेईस', 'चौबीस', 'पच्चीस', 'छब्बीस', 'सत्ताईस', 'अट्ठाईस', 'उनतीस',
  'तीस', 'इकतीस', 'बत्तीस', 'तैंतीस', 'चौंतीस', 'पैंतीस', 'छत्तीस', 'सैंतीस', 'अड़तीस', 'उनतालीस',
  'चालीस', 'इकतालीस', 'बयालीस', 'तैंतालीस', 'चवालीस', 'पैंतालीस', 'छियालीस', 'सैंतालीस', 'अड़तालीस', 'उनचास',
  'पचास', 'इक्यावन', 'बावन', 'तिरेपन', 'चौवन', 'पचपन', 'छप्पन', 'सत्तावन', 'अट्ठावन', 'उनसठ',
  'साठ', 'इकसठ', 'बासठ', 'तिरेसठ', 'चौंसठ', 'पैंसठ', 'छियासठ', 'सड़सठ', 'अड़सठ', 'उनहत्तर',
  'सत्तर', 'इकहत्तर', 'बहत्तर', 'तिहत्तर', 'चौहत्तर', 'पचहत्तर', 'छिहत्तर', 'सतहत्तर', 'अठहत्तर', 'उन्यासी',
  'अस्सी', 'इक्यासी', 'बयासी', 'तिरासी', 'चौरासी', 'पचासी', 'छियासी', 'सतासी', 'अट्ठासी', 'नवासी',
  'नब्बे', 'इक्यानवे', 'बानवे', 'तिरानवे', 'चौरानवे', 'पचानवे', 'छियानवे', 'सत्तानवे', 'अट्ठानवे', 'निन्यानवे'
];

function threeDigitHindi(n) {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  let out = '';
  if (h > 0) out += HI_NUMS[h] + ' सौ';
  if (rem > 0) out += (out ? ' ' : '') + HI_NUMS[rem];
  return out;
}

export function numberToHindiWords(amount) {
  const num = Math.floor(Number(amount) || 0);
  if (num === 0) return 'शून्य रुपये मात्र';

  let n = num;
  const parts = [];

  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore > 0) parts.push(threeDigitHindi(crore) + ' करोड़');

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh > 0) parts.push(HI_NUMS[lakh] + ' लाख');

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand > 0) parts.push(HI_NUMS[thousand] + ' हजार');

  if (n > 0) parts.push(threeDigitHindi(n));

  return parts.join(' ') + ' रुपये मात्र';
}
