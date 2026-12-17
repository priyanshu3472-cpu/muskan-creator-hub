import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_TRACKING_STAGES,
  buildOrderEmailAlertMailto,
  buildOrderWhatsAppAlertUrl,
  classifyTrackingQuery,
  generateReadableCollabId,
  generateReadableOrderId,
  getApprovedPaymentStatus,
  getInitialOrderStatuses,
  getTrackingStageIndex,
  isRealPhysicalLetterOrder,
  mergeUniqueOrderIds,
  normalizePhoneLookupKey,
  sha256Hex,
  validateOrderCheckoutForm,
} from './orderLogic';

test('generateReadableOrderId and generateReadableCollabId match Firestore ID patterns', () => {
  const date = new Date('2026-12-17T08:00:00Z');
  assert.match(generateReadableOrderId(date), /^MK-20261217-\d{4}$/);
  assert.match(generateReadableCollabId(date), /^COL-20261217-\d{4}$/);
});

test('getInitialOrderStatuses keeps new orders unapproved and off live tracking', () => {
  const cod = getInitialOrderStatuses('COD');
  assert.equal(cod.paymentStatus, 'COD_PENDING');
  assert.equal(cod.approvalStatus, 'PENDING_APPROVAL');
  assert.equal(cod.trackingStage, 'Pending Admin Approval');

  const qr = getInitialOrderStatuses('DIRECT_QR');
  assert.equal(qr.paymentStatus, 'AWAITING_MANUAL_VERIFICATION');
  assert.equal(qr.approvalStatus, 'PENDING_APPROVAL');
  assert.equal(qr.trackingStage, 'Pending Admin Approval');
});

test('getApprovedPaymentStatus sets correct verified payment statuses', () => {
  assert.equal(getApprovedPaymentStatus('COD'), 'COD_CONFIRMED');
  assert.equal(getApprovedPaymentStatus('DIRECT_QR'), 'PAID_VERIFIED');
});

test('validateOrderCheckoutForm enforces letter message, sender/receiver details, and QR screenshot', () => {
  const sampleDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  const bad = validateOrderCheckoutForm({
    letterMessage: 'Hi',
    senderName: 'A',
    senderPhone: '123',
    senderEmail: 'not-an-email',
    senderAddress: 'x',
    receiverName: 'B',
    receiverPhone: '456',
    receiverAddress: 'y',
    paymentMethod: 'DIRECT_QR',
    utrOrNote: '',
    paymentScreenshotUrl: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.letterMessage);
  assert.ok(bad.errors.senderName);
  assert.ok(bad.errors.senderPhone);
  assert.ok(bad.errors.senderEmail);
  assert.ok(bad.errors.senderAddress);
  assert.ok(bad.errors.receiverName);
  assert.ok(bad.errors.receiverPhone);
  assert.ok(bad.errors.receiverAddress);
  assert.ok(bad.errors.paymentScreenshotUrl);

  const qrWithScreenshot = validateOrderCheckoutForm({
    letterMessage: 'Wishing you a joyful birthday and endless smiles ahead.',
    senderName: 'Riya Sharma',
    senderPhone: '+91 98765 43210',
    senderEmail: 'riya@example.com',
    senderAddress: 'Flat 4B, Bandra West, Mumbai 400050',
    receiverName: 'Ananya Verma',
    receiverPhone: '+91 98111 22334',
    receiverAddress: '12th Main, Indiranagar, Bengaluru 560038',
    paymentMethod: 'DIRECT_QR',
    utrOrNote: '435109281144',
    paymentScreenshotUrl: sampleDataUrl,
  });
  assert.equal(qrWithScreenshot.valid, true);

  const codWithoutScreenshot = validateOrderCheckoutForm({
    letterMessage: 'Thank you for always supporting me through every season.',
    senderName: 'Aarav Mehta',
    senderPhone: '+91 98765 43210',
    senderEmail: '',
    senderAddress: 'Sector 17, Chandigarh 160017',
    receiverName: 'Meera Kapoor',
    receiverPhone: '+91 98222 33445',
    receiverAddress: 'Civil Lines, Jaipur 302006',
    paymentMethod: 'COD',
    utrOrNote: '',
    paymentScreenshotUrl: '',
  });
  assert.equal(codWithoutScreenshot.valid, true);
});

test('classifyTrackingQuery distinguishes orderId, email, phone, and invalid inputs', () => {
  assert.deepEqual(classifyTrackingQuery('mk-20261217-4210'), {
    kind: 'orderId',
    normalized: 'MK-20261217-4210',
  });
  assert.deepEqual(classifyTrackingQuery('Riya@Example.com'), {
    kind: 'email',
    normalizedKey: 'email:riya@example.com',
  });
  assert.deepEqual(classifyTrackingQuery('+91 98765 43210'), {
    kind: 'phone',
    normalizedKey: 'phone:9876543210',
  });
  assert.equal(classifyTrackingQuery('   ').kind, 'invalid');
  assert.equal(normalizePhoneLookupKey('98765-43210'), 'phone:9876543210');
});

test('sha256Hex produces 64-character lowercase hex lookup IDs', async () => {
  const hash = await sha256Hex('phone:9876543210');
  assert.match(hash, /^[a-f0-9]{64}$/);
});

test('buildOrderEmailAlertMailto and buildOrderWhatsAppAlertUrl embed Custom Letter details', () => {
  const payload = {
    orderId: 'MK-20261217-9999',
    customerName: 'Riya Sharma',
    customerPhone: '9876543210',
    customerEmail: 'riya@example.com',
    deliveryAddress: 'Indiranagar, Bengaluru 560038',
    letterMessage: 'Happy Anniversary! May every year bring more laughter.',
    senderName: 'Riya Sharma',
    senderPhone: '9876543210',
    senderEmail: 'riya@example.com',
    senderAddress: 'Bandra West, Mumbai 400050',
    receiverName: 'Ananya Verma',
    receiverPhone: '9811122334',
    receiverAddress: 'Indiranagar, Bengaluru 560038',
    items: [
      {
        id: 'prod-custom-letter',
        title: 'Physical Letter to Your Loved Ones',
        priceInr: 299,
        quantity: 1,
      },
    ],
    totalAmount: 299,
    paymentMethod: 'DIRECT_QR' as const,
    paymentStatus: 'AWAITING_MANUAL_VERIFICATION' as const,
    approvalStatus: 'PENDING_APPROVAL' as const,
    utrOrNote: 'UTR4290881122',
  };

  const mailtoUrl = buildOrderEmailAlertMailto(payload, 'admin@muskaan.in');
  assert.ok(mailtoUrl.startsWith('mailto:admin%40muskaan.in?subject='));
  assert.ok(decodeURIComponent(mailtoUrl).includes('MK-20261217-9999'));
  assert.ok(decodeURIComponent(mailtoUrl).includes('Ananya Verma'));

  const waUrl = buildOrderWhatsAppAlertUrl(payload);
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(waUrl).includes('UTR4290881122'));

  assert.equal(ACTIVE_TRACKING_STAGES.length, 5);
  assert.equal(getTrackingStageIndex('Pending Admin Approval'), -1);
  assert.equal(getTrackingStageIndex('Shipped'), 2);
});

test('mergeUniqueOrderIds deduplicates and preserves order across sources', () => {
  assert.deepEqual(
    mergeUniqueOrderIds(['MK-20261217-1001', ' '], ['MK-20261217-1001', 'MK-20261217-1002'], ['x']),
    ['MK-20261217-1001', 'MK-20261217-1002']
  );
});

test('isRealPhysicalLetterOrder accepts only prepaid UPI QR Physical Letter orders with screenshot and message', () => {
  const validScreenshot =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  assert.equal(
    isRealPhysicalLetterOrder({
      paymentMethod: 'DIRECT_QR',
      paymentScreenshotUrl: validScreenshot,
      letterMessage: 'Wishing you endless warmth and happiness on your special day!',
      items: [{ id: 'prod-custom-letter' }],
    }),
    true
  );

  // Rejects legacy COD orders
  assert.equal(
    isRealPhysicalLetterOrder({
      paymentMethod: 'COD',
      paymentScreenshotUrl: validScreenshot,
      letterMessage: 'Wishing you endless warmth and happiness on your special day!',
      items: [{ id: 'prod-custom-letter' }],
    }),
    false
  );

  // Rejects orders without uploaded UPI screenshot
  assert.equal(
    isRealPhysicalLetterOrder({
      paymentMethod: 'DIRECT_QR',
      paymentScreenshotUrl: '',
      letterMessage: 'Wishing you endless warmth and happiness on your special day!',
      items: [{ id: 'prod-custom-letter' }],
    }),
    false
  );

  // Rejects old demo product orders (e.g., kurtis / sunglasses)
  assert.equal(
    isRealPhysicalLetterOrder({
      paymentMethod: 'DIRECT_QR',
      paymentScreenshotUrl: validScreenshot,
      letterMessage: 'Wishing you endless warmth and happiness on your special day!',
      items: [{ id: 'prod-maroon-kurti' }],
    }),
    false
  );

  // Rejects orders missing a real letter message
  assert.equal(
    isRealPhysicalLetterOrder({
      paymentMethod: 'DIRECT_QR',
      paymentScreenshotUrl: validScreenshot,
      letterMessage: 'Hi',
      items: [{ id: 'prod-custom-letter' }],
    }),
    false
  );
});
