import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_ALERT_EMAIL,
  ADMIN_UPI_ID,
  EMAIL_ALERT_ENDPOINT,
} from '../config/paymentConfig';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  buildItemSummary,
  buildOrderEmailAlertMailto,
  buildOrderLineItems,
  buildOrderWhatsAppAlertUrl,
  classifyTrackingQuery,
  EMPTY_SCREENSHOT_META,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  generateReadableCollabId,
  generateReadableOrderId,
  getApprovedPaymentStatus,
  getFirstNameSafe,
  getInitialOrderStatuses,
  isRealPhysicalLetterOrder,
  isValidFirestoreDocId,
  mergeUniqueOrderIds,
  normalizeEmailLookupKey,
  normalizePhoneLookupKey,
  saveRecentLocalOrderId,
  saveUserLocalOrderId,
  sha256Hex,
  type ApprovalStatus,
  type CollaborationRecord,
  type CollaborationStatus,
  type OrderEmailPayload,
  type OrderLineItem,
  type OrderRecord,
  type OrderTrackingRecord,
  type PaymentMethod,
  type PaymentScreenshotMeta,
  type PaymentStatus,
  type TrackingStage,
} from '../utils/orderLogic';
import { clampCollabBudget, type CartItem } from '../utils/storeLogic';

export interface SubmitOrderParams {
  letterMessage: string;
  senderName: string;
  senderPhone: string;
  senderEmail: string;
  senderAddress: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  items: readonly CartItem[];
  totalAmount: number;
  paymentMethod: PaymentMethod;
  utrOrNote: string;
  paymentScreenshotUrl?: string;
  paymentScreenshotMeta?: PaymentScreenshotMeta | null;
  customerUid?: string | null;
}

export interface SubmitOrderResult {
  orderId: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  approvalStatus: ApprovalStatus;
  trackingStage: TrackingStage;
  mailtoUrl: string;
  whatsappUrl: string;
  emailPayload: OrderEmailPayload;
  webhookDispatched: boolean;
}

export interface SubmitCollaborationParams {
  brandName: string;
  contactInfo: string;
  dealType: string;
  timeline: string;
  budgetInr: number;
  notes: string;
}

export interface SubmitCollaborationResult {
  collabId: string;
  brandName: string;
  contactInfo: string;
  dealType: string;
  timeline: string;
  budgetInr: number;
  notes: string;
  status: CollaborationStatus;
}

function timestampToMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

export async function dispatchEmailAlertEndpoint(
  payload: OrderEmailPayload
): Promise<boolean> {
  const endpoint = EMAIL_ALERT_ENDPOINT.trim();
  if (!endpoint) return false;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminEmail: ADMIN_ALERT_EMAIL,
        adminUpiId: ADMIN_UPI_ID,
        subject: `[New Custom Letter ${payload.orderId}] ${formatPaymentMethodLabel(payload.paymentMethod)}`,
        paymentStatusLabel: formatPaymentStatusLabel(payload.paymentStatus),
        order: payload,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function submitStoreOrder(
  params: SubmitOrderParams
): Promise<SubmitOrderResult> {
  const orderId = generateReadableOrderId();
  const cleanLetterMessage = params.letterMessage.trim().slice(0, 3000);
  const cleanSenderName = params.senderName.trim().slice(0, 100);
  const cleanSenderPhone = params.senderPhone.trim().slice(0, 24);
  const cleanSenderEmail = params.senderEmail.trim().slice(0, 120);
  const cleanSenderAddress = params.senderAddress.trim().slice(0, 400);
  const cleanReceiverName = params.receiverName.trim().slice(0, 100);
  const cleanReceiverPhone = params.receiverPhone.trim().slice(0, 24);
  const cleanReceiverAddress = params.receiverAddress.trim().slice(0, 400);
  const cleanUtr = params.utrOrNote.trim().slice(0, 120);

  const lineItems: OrderLineItem[] = buildOrderLineItems(params.items);
  const itemCount = lineItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const itemSummary = buildItemSummary(lineItems);
  const safeTotal = Math.max(1, Math.round(params.totalAmount));
  const initialStatuses = getInitialOrderStatuses(params.paymentMethod);

  const senderPhoneHash = await sha256Hex(normalizePhoneLookupKey(cleanSenderPhone));
  const receiverPhoneHash = await sha256Hex(normalizePhoneLookupKey(cleanReceiverPhone));
  const senderEmailHash = cleanSenderEmail
    ? await sha256Hex(normalizeEmailLookupKey(cleanSenderEmail))
    : null;

  const batch = writeBatch(db);
  const orderRef = doc(db, 'orders', orderId);
  const trackingRef = doc(db, 'order_tracking', orderId);

  const isQrOrder = params.paymentMethod === 'DIRECT_QR';
  const cleanScreenshotUrl = isQrOrder
    ? (params.paymentScreenshotUrl ?? '').trim()
    : '';
  const cleanScreenshotMeta: PaymentScreenshotMeta =
    isQrOrder && params.paymentScreenshotMeta
      ? {
          fileName:
            params.paymentScreenshotMeta.fileName.trim().slice(0, 160) ||
            'payment-screenshot.jpg',
          mimeType:
            params.paymentScreenshotMeta.mimeType.trim().slice(0, 60) ||
            'image/jpeg',
          sizeBytes: Math.max(
            1,
            Math.min(10_485_760, Math.round(params.paymentScreenshotMeta.sizeBytes))
          ),
        }
      : EMPTY_SCREENSHOT_META;

  batch.set(orderRef, {
    orderId,
    customerName: cleanSenderName,
    customerPhone: cleanSenderPhone,
    customerEmail: cleanSenderEmail,
    deliveryAddress: cleanReceiverAddress,
    letterMessage: cleanLetterMessage,
    senderName: cleanSenderName,
    senderPhone: cleanSenderPhone,
    senderEmail: cleanSenderEmail,
    senderAddress: cleanSenderAddress,
    receiverName: cleanReceiverName,
    receiverPhone: cleanReceiverPhone,
    receiverAddress: cleanReceiverAddress,
    items: lineItems,
    totalAmount: safeTotal,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialStatuses.paymentStatus,
    approvalStatus: initialStatuses.approvalStatus,
    trackingStage: initialStatuses.trackingStage,
    courierTrackingId: '',
    trackingNote: '',
    utrOrNote: cleanUtr,
    paymentScreenshotUrl: cleanScreenshotUrl,
    paymentScreenshotMeta: cleanScreenshotMeta,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(trackingRef, {
    orderId,
    customerFirstName: getFirstNameSafe(cleanSenderName),
    itemCount,
    itemSummary,
    totalAmount: safeTotal,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialStatuses.paymentStatus,
    approvalStatus: initialStatuses.approvalStatus,
    trackingStage: initialStatuses.trackingStage,
    courierTrackingId: '',
    trackingNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'tracking_lookups', senderPhoneHash), {
    latestOrderId: orderId,
    updatedAt: serverTimestamp(),
  });

  if (receiverPhoneHash !== senderPhoneHash) {
    batch.set(doc(db, 'tracking_lookups', receiverPhoneHash), {
      latestOrderId: orderId,
      updatedAt: serverTimestamp(),
    });
  }

  if (senderEmailHash) {
    batch.set(doc(db, 'tracking_lookups', senderEmailHash), {
      latestOrderId: orderId,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }

  saveRecentLocalOrderId(orderId);
  if (params.customerUid) {
    saveUserLocalOrderId(params.customerUid, orderId);
  }

  const emailPayload: OrderEmailPayload = {
    orderId,
    customerName: cleanSenderName,
    customerPhone: cleanSenderPhone,
    customerEmail: cleanSenderEmail,
    deliveryAddress: cleanReceiverAddress,
    letterMessage: cleanLetterMessage,
    senderName: cleanSenderName,
    senderPhone: cleanSenderPhone,
    senderEmail: cleanSenderEmail,
    senderAddress: cleanSenderAddress,
    receiverName: cleanReceiverName,
    receiverPhone: cleanReceiverPhone,
    receiverAddress: cleanReceiverAddress,
    items: lineItems,
    totalAmount: safeTotal,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialStatuses.paymentStatus,
    approvalStatus: initialStatuses.approvalStatus,
    utrOrNote: cleanUtr,
    paymentScreenshotMeta: cleanScreenshotMeta,
  };

  const mailtoUrl = buildOrderEmailAlertMailto(emailPayload);
  const whatsappUrl = buildOrderWhatsAppAlertUrl(emailPayload);
  const webhookDispatched = await dispatchEmailAlertEndpoint(emailPayload);

  return {
    orderId,
    paymentMethod: params.paymentMethod,
    paymentStatus: initialStatuses.paymentStatus,
    approvalStatus: initialStatuses.approvalStatus,
    trackingStage: initialStatuses.trackingStage,
    mailtoUrl,
    whatsappUrl,
    emailPayload,
    webhookDispatched,
  };
}

export async function fetchAdminOrders(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snapshot = await getDocs(q);
    const validOrders: OrderRecord[] = [];
    const legacyInvalidDocIds: string[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      const fallbackName = String(data.customerName ?? '');
      const fallbackPhone = String(data.customerPhone ?? '');
      const fallbackEmail = String(data.customerEmail ?? '');
      const fallbackDelivery = String(data.deliveryAddress ?? '');

      const mapped: OrderRecord = {
        orderId: String(data.orderId ?? docSnap.id),
        customerName: fallbackName,
        customerPhone: fallbackPhone,
        customerEmail: fallbackEmail,
        deliveryAddress: fallbackDelivery,
        letterMessage: String(data.letterMessage ?? ''),
        senderName: String(data.senderName ?? fallbackName),
        senderPhone: String(data.senderPhone ?? fallbackPhone),
        senderEmail: String(data.senderEmail ?? fallbackEmail),
        senderAddress: String(data.senderAddress ?? ''),
        receiverName: String(data.receiverName ?? fallbackName),
        receiverPhone: String(data.receiverPhone ?? fallbackPhone),
        receiverAddress: String(data.receiverAddress ?? fallbackDelivery),
        items: Array.isArray(data.items) ? (data.items as OrderLineItem[]) : [],
        totalAmount: Number(data.totalAmount ?? 0),
        paymentMethod: (data.paymentMethod === 'DIRECT_QR'
          ? 'DIRECT_QR'
          : 'COD') as PaymentMethod,
        paymentStatus: (data.paymentStatus ?? 'COD_PENDING') as PaymentStatus,
        approvalStatus: (data.approvalStatus ?? 'PENDING_APPROVAL') as ApprovalStatus,
        trackingStage: (data.trackingStage ?? 'Pending Admin Approval') as TrackingStage,
        courierTrackingId: String(data.courierTrackingId ?? ''),
        trackingNote: String(data.trackingNote ?? ''),
        utrOrNote: String(data.utrOrNote ?? ''),
        paymentScreenshotUrl: String(data.paymentScreenshotUrl ?? ''),
        paymentScreenshotMeta:
          typeof data.paymentScreenshotMeta === 'object' &&
          data.paymentScreenshotMeta !== null
            ? {
                fileName: String(
                  (data.paymentScreenshotMeta as Record<string, unknown>).fileName ?? ''
                ),
                mimeType: String(
                  (data.paymentScreenshotMeta as Record<string, unknown>).mimeType ?? ''
                ),
                sizeBytes: Number(
                  (data.paymentScreenshotMeta as Record<string, unknown>).sizeBytes ?? 0
                ),
              }
            : EMPTY_SCREENSHOT_META,
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };

      if (isRealPhysicalLetterOrder(mapped)) {
        validOrders.push(mapped);
      } else if (isValidFirestoreDocId(docSnap.id)) {
        legacyInvalidDocIds.push(docSnap.id);
      }
    }

    if (legacyInvalidDocIds.length > 0) {
      try {
        await clearAllAdminOrders(legacyInvalidDocIds);
      } catch {
        // Legacy items remain hidden even if cleanup permissions differ
      }
    }

    return validOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAdminOrder(orderId: string): Promise<void> {
  const cleanId = orderId.trim();
  if (!isValidFirestoreDocId(cleanId)) return;
  const path = `orders/${cleanId}`;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'orders', cleanId));
  batch.delete(doc(db, 'order_tracking', cleanId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllAdminOrders(
  orderIds: readonly string[]
): Promise<void> {
  const validIds = orderIds.filter(isValidFirestoreDocId);
  if (validIds.length === 0) return;

  for (let i = 0; i < validIds.length; i += 200) {
    const chunk = validIds.slice(i, i + 200);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'orders', id));
      batch.delete(doc(db, 'order_tracking', id));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'orders');
    }
  }
}

export async function approveOrderAsAdmin(order: OrderRecord): Promise<void> {
  const path = `orders/${order.orderId}`;
  const approvedPaymentStatus = getApprovedPaymentStatus(order.paymentMethod);
  const batch = writeBatch(db);

  batch.update(doc(db, 'orders', order.orderId), {
    approvalStatus: 'APPROVED',
    paymentStatus: approvedPaymentStatus,
    trackingStage: 'Order Approved — Preparing Dispatch',
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'order_tracking', order.orderId), {
    approvalStatus: 'APPROVED',
    paymentStatus: approvedPaymentStatus,
    trackingStage: 'Order Approved — Preparing Dispatch',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderTrackingAsAdmin(
  orderId: string,
  updates: {
    trackingStage: TrackingStage;
    courierTrackingId: string;
    trackingNote: string;
  }
): Promise<void> {
  const path = `orders/${orderId}`;
  const cleanCourier = updates.courierTrackingId.trim().slice(0, 100);
  const cleanNote = updates.trackingNote.trim().slice(0, 300);

  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', orderId), {
    trackingStage: updates.trackingStage,
    courierTrackingId: cleanCourier,
    trackingNote: cleanNote,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'order_tracking', orderId), {
    trackingStage: updates.trackingStage,
    courierTrackingId: cleanCourier,
    trackingNote: cleanNote,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupOrderTracking(
  rawQuery: string
): Promise<OrderTrackingRecord | null> {
  const classified = classifyTrackingQuery(rawQuery);
  if (classified.kind === 'invalid') {
    return null;
  }

  let targetOrderId: string | null = null;

  if (classified.kind === 'orderId') {
    targetOrderId = classified.normalized;
  } else {
    const hash = await sha256Hex(classified.normalizedKey);
    const lookupPath = `tracking_lookups/${hash}`;
    try {
      const lookupSnap = await getDoc(doc(db, 'tracking_lookups', hash));
      if (!lookupSnap.exists()) {
        return null;
      }
      targetOrderId = String(lookupSnap.data().latestOrderId ?? '');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, lookupPath);
    }
  }

  if (!targetOrderId) return null;

  const trackingPath = `order_tracking/${targetOrderId}`;
  try {
    const trackingSnap = await getDoc(doc(db, 'order_tracking', targetOrderId));
    if (!trackingSnap.exists()) {
      return null;
    }
    const data = trackingSnap.data();
    return {
      orderId: String(data.orderId ?? trackingSnap.id),
      customerFirstName: String(data.customerFirstName ?? 'Customer'),
      itemCount: Number(data.itemCount ?? 1),
      itemSummary: String(data.itemSummary ?? ''),
      totalAmount: Number(data.totalAmount ?? 0),
      paymentMethod: (data.paymentMethod === 'DIRECT_QR'
        ? 'DIRECT_QR'
        : 'COD') as PaymentMethod,
      paymentStatus: (data.paymentStatus ?? 'COD_PENDING') as PaymentStatus,
      approvalStatus: (data.approvalStatus ?? 'PENDING_APPROVAL') as ApprovalStatus,
      trackingStage: (data.trackingStage ?? 'Pending Admin Approval') as TrackingStage,
      courierTrackingId: String(data.courierTrackingId ?? ''),
      trackingNote: String(data.trackingNote ?? ''),
      createdAtMs: timestampToMs(data.createdAt),
      updatedAtMs: timestampToMs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, trackingPath);
  }
}

export async function fetchCustomerTrackedOrders(
  candidateOrderIds: readonly string[],
  customerEmail?: string | null
): Promise<OrderTrackingRecord[]> {
  const emailTrimmed = (customerEmail ?? '').trim();
  const lookupIds: string[] = [];

  if (emailTrimmed && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
    try {
      const emailRecord = await lookupOrderTracking(emailTrimmed);
      if (emailRecord) {
        lookupIds.push(emailRecord.orderId);
      }
    } catch {
      // Ignore lookup failures
    }
  }

  const allIds = mergeUniqueOrderIds(lookupIds, candidateOrderIds).slice(0, 15);
  if (allIds.length === 0) return [];

  const fetched = await Promise.all(
    allIds.map(async (id) => {
      try {
        return await lookupOrderTracking(id);
      } catch {
        return null;
      }
    })
  );

  return fetched
    .filter((rec): rec is OrderTrackingRecord => rec !== null)
    .sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function submitCollaborationRequest(
  params: SubmitCollaborationParams
): Promise<SubmitCollaborationResult> {
  const collabId = generateReadableCollabId();
  const cleanBrand = params.brandName.trim().slice(0, 120);
  const cleanContact = params.contactInfo.trim().slice(0, 160);
  const cleanDealType = params.dealType.trim().slice(0, 80);
  const cleanTimeline = params.timeline.trim().slice(0, 100);
  const safeBudget = clampCollabBudget(params.budgetInr);
  const cleanNotes = params.notes.trim().slice(0, 1500);

  const path = `collaborations/${collabId}`;
  try {
    await setDoc(doc(db, 'collaborations', collabId), {
      collabId,
      brandName: cleanBrand,
      contactInfo: cleanContact,
      dealType: cleanDealType,
      timeline: cleanTimeline,
      budgetInr: safeBudget,
      notes: cleanNotes,
      status: 'NEW',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    collabId,
    brandName: cleanBrand,
    contactInfo: cleanContact,
    dealType: cleanDealType,
    timeline: cleanTimeline,
    budgetInr: safeBudget,
    notes: cleanNotes,
    status: 'NEW',
  };
}

export async function fetchAdminCollaborations(): Promise<CollaborationRecord[]> {
  const path = 'collaborations';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        collabId: String(data.collabId ?? docSnap.id),
        brandName: String(data.brandName ?? ''),
        contactInfo: String(data.contactInfo ?? ''),
        dealType: String(data.dealType ?? ''),
        timeline: String(data.timeline ?? ''),
        budgetInr: Number(data.budgetInr ?? 5000),
        notes: String(data.notes ?? ''),
        status: (data.status ?? 'NEW') as CollaborationStatus,
        createdAtMs: timestampToMs(data.createdAt),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateCollaborationStatusAsAdmin(
  collabId: string,
  status: CollaborationStatus
): Promise<void> {
  const path = `collaborations/${collabId}`;
  try {
    await updateDoc(doc(db, 'collaborations', collabId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminCollaboration(collabId: string): Promise<void> {
  const cleanId = collabId.trim();
  if (!isValidFirestoreDocId(cleanId)) return;
  const path = `collaborations/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'collaborations', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllAdminCollaborations(
  collabIds: readonly string[]
): Promise<void> {
  const validIds = collabIds.filter(isValidFirestoreDocId);
  if (validIds.length === 0) return;

  for (let i = 0; i < validIds.length; i += 400) {
    const chunk = validIds.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'collaborations', id));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'collaborations');
    }
  }
}

export async function checkIsAdminUser(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (
    uid === 'ySdaif3YPEOoxet2c9LjzFv54ST2' ||
    (email === 'priyanshu3472@gmail.com' && emailVerified)
  ) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    return adminSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
