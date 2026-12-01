import {PLAN_IDS,TYPES,PUBLIC_FIELDS,normalizePricing,planSelection,planDetails,requestMessage} from './plans.mjs';
import {PRICING_URL,PUBLISHABLE_KEY,WHATSAPP_NUMBER} from './config.js';

const $ = (selector,root=document) => root.querySelector(selector);
const $$ = (selector,root=document) => [...root.querySelectorAll(selector)];
const params = new URL(location.href).searchParams;
let selection = planSelection(params.get('plan'),params.get('billing'));
let pricing = null;
let loading = false;
let checkedAt = 0;
let trigger = null;
let reviewInfo = null;
const dialog = $('#subscribe-dialog');
const form = $('#subscription-form');
const review = $('#request-review');
const menu = $('#sp-menu');

function toggleMenu(open) {
  $('#main-nav').classList.toggle('is-open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  $('use',menu).setAttribute('href','../studio/icons.svg#'+(open ? 'close' : 'menu'));
}
menu.addEventListener('click',()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true'));
$$('#main-nav a').forEach(link=>link.addEventListener('click',()=>toggleMenu(false)));
document.addEventListener('click',event=>{if(!event.target.closest('.mast')) toggleMenu(false);});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggleMenu(false);menu.focus();}});
window.matchMedia('(min-width:901px)').addEventListener('change',event=>{if(event.matches) toggleMenu(false);});

function selectedDetails() {
  const details=planDetails(selection.plan,selection.billing,pricing);
  $('#selected-plan').textContent=details.name;
  $('#selected-billing').textContent=selection.plan==='trial' ? 'Trial limits' : selection.billing==='annual' ? 'Per year · unit rate' : 'Per month · unit rate';
  $('#selected-rate').textContent=details.rate;
}
function refreshReview() {
  if (!reviewInfo) return;
  const message=requestMessage(selection,pricing,reviewInfo);
  $('#request-text').textContent=message;
  $('#send-request').href=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
function renderPrices() {
  for (const plan of PLAN_IDS) {
    const details=planDetails(plan,selection.billing,pricing);
    $(`[data-price="${plan}"]`).textContent=details.price;
    $(`[data-unit="${plan}"]`).textContent=details.unit;
    $(`[data-price="${plan}"]`).classList.toggle('is-pending',plan!=='trial'&&details.amount===null);
  }
  $('#trial-days').textContent=pricing?.trial_days ?? '—';
  $('#trial-papers').textContent=pricing?.trial_papers ?? '—';
  $('#billing-note').textContent=selection.billing==='annual'
    ? 'Annual prices are shown below. Trial limits are the same with either billing preference.'
    : 'Monthly prices are available on request. These are not monthly instalments of the annual rates.';
  $$('input[name="billing"]').forEach(input=>input.checked=input.value===selection.billing);
  selectedDetails();
  refreshReview();
}
async function loadPricing() {
  if(loading) return;
  loading=true;
  $('#retry-pricing').hidden=true;
  $('#pricing-status').textContent='Checking current plan settings…';
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),10000);
  try {
    const query=new URLSearchParams({id:'eq.true',select:PUBLIC_FIELDS.join(','),limit:'1'});
    const response=await fetch(`${PRICING_URL}?${query}`,{
      headers:{apikey:PUBLISHABLE_KEY,Accept:'application/json'},
      signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
    });
    if(!response.ok) throw new Error('Pricing is temporarily unavailable.');
    const rows=await response.json();
    if(!Array.isArray(rows)||rows.length!==1) throw new Error('Pricing is not published yet.');
    pricing=normalizePricing(rows[0]);
    checkedAt=Date.now();
    $('#pricing-status').textContent=PUBLIC_FIELDS.every(field=>pricing[field]!==null)
      ? 'Current plan settings · Checked just now'
      : 'Some plan details are not published yet. We will confirm them with you.';
  } catch {
    // Clear previous amounts on a failed refresh rather than present a stale quote.
    pricing=null;
    checkedAt=0;
    $('#pricing-status').textContent='We couldn’t load current pricing. Try again, or request confirmation with your chosen plan.';
    $('#retry-pricing').hidden=false;
  } finally {
    clearTimeout(timeout);
    loading=false;
    renderPrices();
  }
}
$('#retry-pricing').addEventListener('click',loadPricing);
$$('input[name="billing"]').forEach(input=>input.addEventListener('change',()=>{
  selection.billing=input.value;
  renderPrices();
}));
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&checkedAt&&Date.now()-checkedAt>60000) void loadPricing();
});

function accountFields() {
  const personal=['Teacher','Student'].includes($('#account-type').value);
  $('#institution-label').textContent=personal ? 'Your name *' : 'Institution name *';
  $('#institution-name').placeholder=personal ? 'Your full name' : 'e.g. Your school or academy';
  $('#institution-name').autocomplete=personal ? 'name' : 'organization';
  $('#contact-person-label').hidden=personal;
  $('#contact-person').required=!personal;
}
$('#account-type').addEventListener('change',accountFields);
function openSubscription(plan,button) {
  selection=planSelection(plan,selection.billing);
  trigger=button || $(`[data-choose-plan="${selection.plan}"]`);
  const academic=selection.plan==='class'||selection.plan==='subject';
  $('#classes-label').hidden=!academic;
  $('#requested-classes').required=academic;
  $('#subjects-label').hidden=!academic;
  $('#requested-subjects').required=selection.plan==='subject';
  $('#subject-required').textContent=selection.plan==='subject' ? '*' : '(optional)';
  $('#board-label').hidden=!academic;
  accountFields();
  review.hidden=true;
  form.hidden=false;
  reviewInfo=null;
  $('#request-feedback').textContent='';
  selectedDetails();
  toggleMenu(false);
  dialog.showModal();
  document.body.classList.add('has-dialog');
  dialog.scrollTop=0;
  $('#account-type').focus({preventScroll:true});
  if(!loading && Date.now()-checkedAt>60000) void loadPricing();
}
$$('[data-choose-plan]').forEach(button=>button.addEventListener('click',()=>openSubscription(button.dataset.choosePlan,button)));
$('#close-subscribe').addEventListener('click',()=>dialog.close());
$('#change-plan').addEventListener('click',()=>{
  dialog.close();
  $('#plans').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
  trigger?.focus({preventScroll:true});
});
dialog.addEventListener('close',()=>{document.body.classList.remove('has-dialog');trigger?.focus({preventScroll:true});});
dialog.addEventListener('click',event=>{
  if(event.target!==dialog) return;
  const box=dialog.getBoundingClientRect();
  if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom) dialog.close();
});
$$('input,textarea,select',form).forEach(input=>input.addEventListener('input',()=>input.setCustomValidity('')));
form.addEventListener('submit',event=>{
  event.preventDefault();
  for(const input of $$('input[required]',form)) {
    input.setCustomValidity(input.value.trim() ? '' : 'Please fill in this field.');
  }
  const phone=$('#contact-phone');
  const digits=phone.value.replace(/\D/g,'');
  const validPhone=/^[+0-9() .-]+$/.test(phone.value.trim())&&digits.length>=7&&digits.length<=15;
  phone.setCustomValidity(validPhone ? '' : 'Please enter a valid phone number with 7 to 15 digits.');
  if(!form.reportValidity()) return;
  const info=Object.fromEntries(new FormData(form));
  if(!TYPES.includes(info.type)) return;
  if(selection.plan!=='class'&&selection.plan!=='subject') {info.classes='';info.subjects='';info.board='';}
  reviewInfo=info;
  refreshReview();
  form.hidden=true;
  review.hidden=false;
  dialog.scrollTop=0;
  $('#review-title').focus({preventScroll:true});
});
$('#edit-request').addEventListener('click',()=>{
  review.hidden=true;form.hidden=false;reviewInfo=null;
  $('#account-type').focus();
});
$('#copy-request').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText($('#request-text').textContent);
    $('#request-feedback').textContent='Copied. You can paste your request into WhatsApp or email valuedbytes@gmail.com.';
  } catch {
    $('#request-feedback').textContent='Automatic copying is unavailable. Select and copy the request above, or open WhatsApp.';
  }
});

const examples={
  Physics:{mcq:'Which instrument is used to measure length?',options:['A. Ruler','B. Clock','C. Balance'],short:'What is meant by a physical quantity?'},
  Mathematics:{mcq:'What is the value of 3²?',options:['A. 6','B. 9','C. 12'],short:'Explain the difference between a factor and a multiple.'},
  English:{mcq:'Which word is a noun?',options:['A. Quickly','B. Garden','C. Beautiful'],short:'Write two sentences describing your favourite book.'}
};
function updateExample() {
  const subject=$('#demo-subject').value;
  const example=examples[subject];
  $('#paper-subject').textContent=subject;
  $('#paper-class').textContent=$('#demo-class').value;
  $('#demo-mcq').textContent=example.mcq;
  $('#demo-short').textContent=example.short;
  $('#demo-options').replaceChildren(...example.options.map(text=>{
    const span=document.createElement('span');span.textContent=text;return span;
  }));
}
$('#demo-class').addEventListener('change',updateExample);
$('#demo-subject').addEventListener('change',updateExample);
renderPrices();
void loadPricing();
if(PLAN_IDS.includes(params.get('plan'))) openSubscription(selection.plan);
