export const PLAN_IDS = ['trial', 'private', 'class', 'subject'];
export const TYPES = ['School', 'College', 'Academy', 'Teacher', 'Student'];
export const PLAN_NAMES = {trial:'Trial', private:'Private / Institute', class:'Class-wise', subject:'Subject-wise'};
export const ANNUAL_FIELDS = {private:'institute_price_pkr', class:'class_price_pkr', subject:'subject_price_pkr'};
export const PUBLIC_FIELDS = ['trial_days','trial_papers',...Object.values(ANNUAL_FIELDS)];

// Only explicitly configured amounts are prices. Never turn an annual rate into
// a monthly charge or reuse the application's unrelated legacy subscriptions.
export function normalizePricing(row) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error('Plan settings are unavailable.');
  return Object.fromEntries(PUBLIC_FIELDS.map(key => [key,
    Number.isSafeInteger(row[key]) && row[key] > 0 ? row[key] : null
  ]));
}
export function planSelection(plan, billing) {
  return {plan:PLAN_IDS.includes(plan) ? plan : 'trial', billing:billing === 'monthly' ? 'monthly' : 'annual'};
}
export function planDetails(plan, billing, pricing) {
  const selected = planSelection(plan, billing);
  if (selected.plan === 'trial') {
    const days = pricing?.trial_days ?? null;
    const papers = pricing?.trial_papers ?? null;
    return {name:PLAN_NAMES.trial, amount:null, price:'Free trial', unit:'No payment to request a trial',
      rate:days && papers ? `${days} days · up to ${papers} papers` : 'Trial limits to be confirmed', days,papers};
  }
  const amount = selected.billing === 'annual' ? pricing?.[ANNUAL_FIELDS[selected.plan]] ?? null : null;
  const scope = selected.plan === 'class' ? 'class / ' : selected.plan === 'subject' ? 'subject / ' : '';
  const unit = `/ ${scope}${selected.billing === 'annual' ? 'year' : 'month'}`;
  const price = amount === null ? 'Price on request' : `Rs ${new Intl.NumberFormat('en-PK').format(amount)}`;
  return {name:PLAN_NAMES[selected.plan],amount,price,unit,rate:amount === null ? `${price} (${scope}${selected.billing === 'annual' ? 'annual' : 'monthly'})` : `${price} ${unit}`};
}
export function requestMessage(selection, pricing, info) {
  const {plan,billing} = planSelection(selection.plan,selection.billing);
  if (!TYPES.includes(info.type)) throw new Error('Choose an institution or account type.');
  const clean = value => String(value || '').trim().replace(/[\r\n]+/g,' ').slice(0,300);
  const details = planDetails(plan,billing,pricing);
  const personal = info.type === 'Teacher' || info.type === 'Student';
  const lines = ['Assalam-o-alaikum! I would like to request a VBT Smart Paper subscription.',
    `Plan: ${details.name}`, `Billing: ${plan === 'trial' ? 'Trial' : billing === 'annual' ? 'Per year' : 'Per month'}`,
    `Displayed ${plan === 'trial' ? 'trial limits' : 'unit rate'}: ${details.rate}`,
    `Account type: ${info.type}`, `${personal ? 'Name' : 'Institution name'}: ${clean(info.institution)}`];
  if (info.contact && !personal) lines.push(`Contact person: ${clean(info.contact)}`);
  lines.push(`Phone / WhatsApp: ${clean(info.phone)}`);
  if (info.email) lines.push(`Email: ${clean(info.email)}`);
  if (info.classes) lines.push(`Requested class(es): ${clean(info.classes)}`);
  if (info.subjects) lines.push(`Requested subject(s): ${clean(info.subjects)}`);
  if (info.board) lines.push(`Board / curriculum: ${clean(info.board)}`);
  if (info.notes) lines.push(`Note: ${clean(info.notes)}`);
  lines.push('Please confirm availability, included academic scope and the final price before activation.', 'Source: valuedbytes.com/smartpaper/');
  return lines.join('\n');
}
