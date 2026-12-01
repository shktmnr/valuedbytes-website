import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizePricing,planSelection,planDetails,requestMessage} from '../smartpaper/plans.mjs';

const pricing = normalizePricing({trial_days:7,trial_papers:5,institute_price_pkr:15000,class_price_pkr:5000,subject_price_pkr:2000});
test('Control Center rates retain their annual billing units',()=>{
  assert.equal(planDetails('private','annual',pricing).rate,'Rs 15,000 / year');
  assert.equal(planDetails('class','annual',pricing).rate,'Rs 5,000 / class / year');
  assert.equal(planDetails('subject','annual',pricing).rate,'Rs 2,000 / subject / year');
});
test('trial limits come from the same current control settings',()=>{
  assert.equal(planDetails('trial','annual',pricing).rate,'7 days · up to 5 papers');
  const changed=normalizePricing({...pricing,trial_days:14,trial_papers:8});
  assert.equal(planDetails('trial','annual',changed).rate,'14 days · up to 8 papers');
});
test('an annual rate never becomes an unsupported monthly price',()=>{
  for(const plan of ['private','class','subject']) {
    assert.equal(planDetails(plan,'monthly',pricing).amount,null);
    assert.equal(planDetails(plan,'monthly',pricing).price,'Price on request');
  }
});
test('missing, invalid and unavailable settings never become zero or stale prices',()=>{
  const invalid=normalizePricing({trial_days:-1,trial_papers:'5',institute_price_pkr:NaN,class_price_pkr:Infinity,subject_price_pkr:0});
  assert.ok(Object.values(invalid).every(x=>x===null));
  assert.equal(planDetails('subject','annual',null).price,'Price on request');
  assert.equal(planDetails('trial','annual',invalid).rate,'Trial limits to be confirmed');
  assert.throws(()=>normalizePricing(null));
});
test('unrecognised URL parameters select a safe default',()=>{
  assert.deepEqual(planSelection('<script>','weekly'),{plan:'trial',billing:'annual'});
});
test('subscription handoff includes the chosen plan, scope, cycle and contact details',()=>{
  const message=requestMessage({plan:'class',billing:'annual'},pricing,{type:'Academy',institution:'Example Academy',contact:'A. Teacher',phone:'03220000000',email:'hello@example.test',classes:'9, 10',board:'Punjab'});
  for(const value of ['Class-wise','Per year','Rs 5,000 / class / year','Example Academy','9, 10','Punjab','03220000000']) assert.ok(message.includes(value));
  assert.ok(message.includes('before activation'));
});
test('personal accounts have the appropriate name label and cannot inject extra message lines',()=>{
  const message=requestMessage({plan:'trial'},pricing,{type:'Student',institution:'Test\nStudent',phone:'03220000000'});
  assert.ok(message.includes('Name: Test Student'));
  assert.ok(!message.includes('Institution name:'));
  assert.throws(()=>requestMessage({plan:'trial'},pricing,{type:'invalid'}));
});
