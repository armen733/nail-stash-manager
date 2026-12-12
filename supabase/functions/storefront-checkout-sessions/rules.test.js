import {test,expect} from 'bun:test';
import {isUnpaidPaymentSession} from './rules';
test('open unpaid purchases are follow-up sessions',()=>{expect(isUnpaidPaymentSession({mode:'payment',payment_status:'unpaid',status:'open'})).toBe(true)});
test('expired unpaid purchases stay in historical follow-up',()=>{expect(isUnpaidPaymentSession({mode:'payment',payment_status:'unpaid',status:'expired'})).toBe(true)});
test('paid sessions never appear as unpaid checkouts',()=>{expect(isUnpaidPaymentSession({mode:'payment',payment_status:'paid',status:'expired'})).toBe(false)});
test('completed and subscription sessions are not abandoned purchases',()=>{expect(isUnpaidPaymentSession({mode:'payment',payment_status:'unpaid',status:'complete'})).toBe(false);expect(isUnpaidPaymentSession({mode:'subscription',payment_status:'unpaid',status:'open'})).toBe(false)});
