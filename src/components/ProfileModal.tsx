import React, { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Lock,
  LogOut,
  Mail,
  Maximize2,
  Package,
  PackageCheck,
  PackageSearch,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  UserCheck,
  UserCircle2,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  approveOrderAsAdmin,
  checkIsAdminUser,
  clearAllAdminCollaborations,
  clearAllAdminOrders,
  deleteAdminCollaboration,
  deleteAdminOrder,
  fetchAdminCollaborations,
  fetchAdminOrders,
  fetchCustomerTrackedOrders,
  lookupOrderTracking,
  updateCollaborationStatusAsAdmin,
  updateOrderTrackingAsAdmin,
} from '../services/orderService';
import {
  ACTIVE_TRACKING_STAGES,
  buildCustomerTrackingEmailMailto,
  COLLABORATION_STATUSES,
  formatCollaborationStatusLabel,
  formatFileSizeLabel,
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  getTrackingStageIndex,
  loadRecentLocalOrderIds,
  loadSavedCustomerDefaults,
  loadUserLocalOrderIds,
  mergeUniqueOrderIds,
  saveSavedCustomerDefaults,
  saveUserLocalOrderId,
  type CollaborationRecord,
  type CollaborationStatus,
  type OrderRecord,
  type OrderTrackingRecord,
  type TrackingStage,
} from '../utils/orderLogic';
import { formatInr } from '../utils/storeLogic';

interface ProfileModalProps {
  isOpen: boolean;
  user: User | null;
  authReady: boolean;
  initialFocusOrderId?: string;
  onClose: () => void;
}

type LoginRoleChoice = 'choice' | 'customer' | 'admin';
type CustomerTab = 'orders' | 'settings';
type AdminDashboardTab = 'dashboard' | 'orders' | 'collaborators';
type AdminOrderFilter = 'all' | 'pending' | 'approved';

function CustomerTrackingTimelineCard({
  record,
  onRefresh,
}: {
  record: OrderTrackingRecord;
  onRefresh: (orderId: string) => void;
}) {
  const currentStageIndex = getTrackingStageIndex(record.trackingStage);

  return (
    <article
      data-testid={`customer-order-card-${record.orderId}`}
      className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E6D5C8] space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E6D5C8]">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-[#220A12]">
              {record.orderId}
            </span>
            <button
              type="button"
              onClick={() => onRefresh(record.orderId)}
              aria-label={`Refresh status for ${record.orderId}`}
              className="p-1.5 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-[#63454E] hover:text-[#8A1538] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-[#63454E] mt-1">
            {record.itemCount} {record.itemCount === 1 ? 'letter' : 'letters'} ·{' '}
            {formatPaymentMethodLabel(record.paymentMethod)} ·{' '}
            {formatPaymentStatusLabel(record.paymentStatus)}
          </p>
        </div>

        <span className="font-mono text-base font-bold text-[#8A1538] tabular-nums">
          {formatInr(record.totalAmount)}
        </span>
      </div>

      {record.approvalStatus === 'PENDING_APPROVAL' ? (
        <div
          data-testid={`pending-approval-banner-${record.orderId}`}
          className="p-4 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] space-y-1.5"
        >
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#8A1538]">
            <Clock className="w-4 h-4" />
            <span>Pending Admin Verification / Approval</span>
          </div>
          <p className="text-xs text-[#63454E] leading-relaxed">
            Your UPI payment screenshot has been received and is awaiting Admin verification
            before packing &amp; postal dispatch.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#17643A]">
              <ShieldCheck className="w-4 h-4" />
              <span>Order Approved · Live Shipment Tracking</span>
            </span>
            <span className="text-[#8A1538]">{record.trackingStage}</span>
          </div>

          <ol className="space-y-2.5" aria-label={`Progress for ${record.orderId}`}>
            {ACTIVE_TRACKING_STAGES.map((stage, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;
              const isActiveOrDone = index <= currentStageIndex;

              const StageIcon =
                index === 0
                  ? ShieldCheck
                  : index === 1
                  ? Package
                  : index === 2 || index === 3
                  ? Truck
                  : PackageCheck;

              return (
                <li key={stage} className="flex items-center gap-3">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      isCurrent
                        ? 'bg-[#8A1538] border-[#8A1538] text-white'
                        : isCompleted
                        ? 'bg-[#FAF4ED] border-[#8A1538]/40 text-[#8A1538]'
                        : 'bg-[#FAF4ED] border-[#E6D5C8] text-[#A28D95]'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <StageIcon className="w-3 h-3" />
                    )}
                  </div>
                  <span
                    className={`text-xs ${
                      isActiveOrDone
                        ? 'font-semibold text-[#220A12]'
                        : 'font-medium text-[#8E7780]'
                    }`}
                  >
                    {stage}
                  </span>
                </li>
              );
            })}
          </ol>

          {(record.courierTrackingId || record.trackingNote) && (
            <div className="pt-2.5 border-t border-[#E6D5C8] space-y-1 text-xs text-[#63454E]">
              {record.courierTrackingId && (
                <p>
                  <strong className="text-[#220A12]">Courier Tracking ID:</strong>{' '}
                  <span className="font-mono font-semibold text-[#220A12]">
                    {record.courierTrackingId}
                  </span>
                </p>
              )}
              {record.trackingNote && (
                <p>
                  <strong className="text-[#220A12]">Note:</strong>{' '}
                  {record.trackingNote}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function AdminOrderCard({
  order,
  isBusy,
  onApprove,
  onDelete,
  onInspectScreenshot,
  onOpenPrintLetter,
  onUpdateTracking,
}: {
  order: OrderRecord;
  isBusy: boolean;
  onApprove: (order: OrderRecord) => Promise<void>;
  onDelete: (orderId: string) => Promise<void>;
  onInspectScreenshot: (order: OrderRecord) => void;
  onOpenPrintLetter: (order: OrderRecord) => void;
  onUpdateTracking: (
    orderId: string,
    updates: {
      trackingStage: TrackingStage;
      courierTrackingId: string;
      trackingNote: string;
    }
  ) => Promise<void>;
}) {
  const [stageDraft, setStageDraft] = useState<TrackingStage>(order.trackingStage);
  const [courierDraft, setCourierDraft] = useState(order.courierTrackingId);
  const [noteDraft, setNoteDraft] = useState(order.trackingNote);
  const [savedToast, setSavedToast] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setStageDraft(
      order.approvalStatus === 'APPROVED' &&
        order.trackingStage !== 'Pending Admin Approval'
        ? order.trackingStage
        : 'Order Approved — Preparing Dispatch'
    );
    setCourierDraft(order.courierTrackingId);
    setNoteDraft(order.trackingNote);
  }, [order]);

  const customerEmailUrl = buildCustomerTrackingEmailMailto(order);
  const senderName = order.senderName || order.customerName;
  const senderPhone = order.senderPhone || order.customerPhone;
  const senderEmail = order.senderEmail || order.customerEmail;
  const senderAddress = order.senderAddress || '—';
  const receiverName = order.receiverName || order.customerName;
  const receiverPhone = order.receiverPhone || order.customerPhone;
  const receiverAddress = order.receiverAddress || order.deliveryAddress;

  const handleSaveTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateTracking(order.orderId, {
      trackingStage: stageDraft,
      courierTrackingId: courierDraft,
      trackingNote: noteDraft,
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <article
      data-testid={`admin-order-card-${order.orderId}`}
      className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E6D5C8] space-y-3.5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-sm font-bold text-[#220A12]">
              {order.orderId}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#8A1538] inline-flex items-center gap-1">
              <QrCode className="w-3.5 h-3.5" />
              Prepaid UPI QR
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-semibold inline-flex items-center gap-1 ${
                order.approvalStatus === 'APPROVED'
                  ? 'text-[#17643A]'
                  : 'text-[#9A5012]'
              }`}
            >
              {order.approvalStatus === 'APPROVED' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              {order.approvalStatus === 'APPROVED' ? 'Approved' : 'Pending Approval'}
            </span>
          </div>

          <p className="text-[11px] text-[#63454E] mt-1">
            {new Date(order.createdAtMs).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}{' '}
            · {formatPaymentStatusLabel(order.paymentStatus)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenPrintLetter(order)}
            data-testid={`print-letter-btn-${order.orderId}`}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#220A12] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#8A1538]" />
            <span>Print Letter &amp; Address</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete order ${order.orderId}`}
              data-testid={`delete-order-btn-${order.orderId}`}
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 hover:border-[#8A1538] text-xs font-semibold text-[#8A1538] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onDelete(order.orderId)}
                data-testid={`confirm-delete-order-btn-${order.orderId}`}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#8A1538] text-white text-[11px] font-semibold cursor-pointer"
              >
                {isBusy ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDelete(false)}
                className="min-h-[34px] px-2 py-1 rounded-lg border border-[#E6D5C8] bg-white text-[11px] font-semibold text-[#63454E] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <p className="font-mono text-base font-bold text-[#8A1538] tabular-nums">
            {formatInr(order.totalAmount)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] text-xs text-[#63454E] space-y-1">
          <p className="text-[11px] font-semibold text-[#8A1538]">From · Sender</p>
          <p className="text-[#220A12] font-semibold">
            {senderName} · {senderPhone}
          </p>
          {senderEmail && <p>Email: {senderEmail}</p>}
          <p>{senderAddress}</p>
        </div>

        <div className="p-3 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] text-xs text-[#63454E] space-y-1">
          <p className="text-[11px] font-semibold text-[#8A1538]">To · Receiver</p>
          <p className="text-[#220A12] font-semibold">
            {receiverName} · {receiverPhone}
          </p>
          <p>{receiverAddress}</p>
          <p className="text-[11px]">
            {formatPaymentMethodLabel(order.paymentMethod)}
            {order.utrOrNote ? ` · UTR: ${order.utrOrNote}` : ''}
          </p>
        </div>
      </div>

      {order.letterMessage && (
        <div className="p-3.5 rounded-xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-1">
          <p className="text-[11px] font-semibold text-[#8A1538]">
            Physical Letter Message
          </p>
          <p className="text-xs sm:text-sm text-[#220A12] whitespace-pre-wrap leading-relaxed">
            {order.letterMessage}
          </p>
        </div>
      )}

      {order.paymentMethod === 'DIRECT_QR' && (
        <div
          data-testid={`admin-order-screenshot-${order.orderId}`}
          className="p-3 rounded-xl bg-white border border-[#E6D5C8]"
        >
          {order.paymentScreenshotUrl ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onInspectScreenshot(order)}
                aria-label={`Enlarge payment screenshot for ${order.orderId}`}
                data-testid={`admin-screenshot-thumb-${order.orderId}`}
                className="shrink-0 rounded-xl overflow-hidden border border-[#E6D5C8] hover:border-[#8A1538] bg-[#FAF4ED] cursor-pointer"
              >
                <img
                  src={order.paymentScreenshotUrl}
                  alt={`Payment proof for ${order.orderId}`}
                  className="w-16 h-20 object-cover"
                />
              </button>
              <div className="flex-1 min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[#220A12]">
                  Payment Screenshot Proof
                </p>
                <p className="text-[11px] text-[#63454E] truncate">
                  {order.paymentScreenshotMeta.fileName || 'UPI Payment Screenshot'}
                  {order.paymentScreenshotMeta.sizeBytes > 0
                    ? ` · ${formatFileSizeLabel(order.paymentScreenshotMeta.sizeBytes)}`
                    : ''}
                </p>
                <button
                  type="button"
                  onClick={() => onInspectScreenshot(order)}
                  data-testid={`view-screenshot-btn-${order.orderId}`}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-[11px] font-semibold text-[#8A1538] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>View Full Screenshot</span>
                </button>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-[#63454E]">
              Payment Screenshot: Not attached
            </p>
          )}
        </div>
      )}

      {order.approvalStatus === 'PENDING_APPROVAL' ? (
        <div className="pt-2 border-t border-[#E6D5C8] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#63454E]">
            Verify UPI payment screenshot before packing &amp; posting this letter.
          </p>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void onApprove(order)}
            data-testid={`approve-order-btn-${order.orderId}`}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#E8CA6E]" />
            <span>{isBusy ? 'Approving...' : 'Approve Order'}</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSaveTracking}
          className="pt-3 border-t border-[#E6D5C8] space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor={`stage-${order.orderId}`}
                className="block text-[11px] font-semibold text-[#63454E] mb-1"
              >
                Tracking Stage
              </label>
              <select
                id={`stage-${order.orderId}`}
                value={stageDraft}
                onChange={(e) => setStageDraft(e.target.value as TrackingStage)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E6D5C8] bg-white focus:outline-none focus:border-[#8A1538]"
              >
                {ACTIVE_TRACKING_STAGES.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`courier-${order.orderId}`}
                className="block text-[11px] font-semibold text-[#63454E] mb-1"
              >
                Courier / Tracking ID
              </label>
              <input
                id={`courier-${order.orderId}`}
                type="text"
                value={courierDraft}
                onChange={(e) => setCourierDraft(e.target.value)}
                placeholder="e.g., INDIAPOST-882910"
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`note-${order.orderId}`}
              className="block text-[11px] font-semibold text-[#63454E] mb-1"
            >
              Tracking Note (Visible to Customer)
            </label>
            <input
              id={`note-${order.orderId}`}
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="e.g., Handwritten & sealed cleanly, dispatched via Speed Post."
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isBusy}
                data-testid={`save-tracking-btn-${order.orderId}`}
                className="min-h-[38px] px-4 py-2 rounded-xl bg-[#240610] hover:bg-[#3A0C1D] disabled:opacity-60 text-[#FAF4ED] text-xs font-semibold cursor-pointer"
              >
                {isBusy ? 'Saving...' : 'Save Tracking Update'}
              </button>
              {savedToast && (
                <span className="text-xs font-semibold text-[#17643A]">
                  Tracking updated
                </span>
              )}
            </div>

            {customerEmailUrl && (
              <a
                href={customerEmailUrl}
                className="min-h-[38px] px-3 py-2 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#8A1538] inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email Customer</span>
              </a>
            )}
          </div>
        </form>
      )}
    </article>
  );
}

function AdminCollaborationCard({
  collab,
  isBusy,
  onUpdateStatus,
  onDelete,
}: {
  collab: CollaborationRecord;
  isBusy: boolean;
  onUpdateStatus: (collabId: string, status: CollaborationStatus) => Promise<void>;
  onDelete: (collabId: string) => Promise<void>;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <article
      data-testid={`admin-collab-card-${collab.collabId}`}
      className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E6D5C8] space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-bold text-[#63454E]">
              {collab.collabId}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#220A12]">{collab.dealType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#8A1538]">
              {formatCollaborationStatusLabel(collab.status)}
            </span>
          </div>
          <h4 className="mt-1 font-display text-lg font-semibold text-[#220A12]">
            {collab.brandName}
          </h4>
          <p className="text-xs text-[#63454E]">
            Contact: <span className="font-medium text-[#220A12]">{collab.contactInfo}</span>{' '}
            · Timeline: {collab.timeline}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!confirmDelete ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete collaboration ${collab.collabId}`}
              data-testid={`delete-collab-btn-${collab.collabId}`}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 hover:border-[#8A1538] text-xs font-semibold text-[#8A1538] inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void onDelete(collab.collabId)}
                data-testid={`confirm-delete-collab-btn-${collab.collabId}`}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#8A1538] text-white text-[11px] font-semibold cursor-pointer"
              >
                {isBusy ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setConfirmDelete(false)}
                className="min-h-[34px] px-2 py-1 rounded-lg border border-[#E6D5C8] bg-white text-[11px] font-semibold text-[#63454E] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <p className="font-mono text-base font-bold text-[#8A1538] tabular-nums">
            {formatInr(collab.budgetInr)}
          </p>
        </div>
      </div>

      <p className="p-3 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] text-xs text-[#63454E] leading-relaxed">
        {collab.notes}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-[#63454E]">
          Received{' '}
          {new Date(collab.createdAtMs).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {COLLABORATION_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              disabled={isBusy || collab.status === st}
              onClick={() => void onUpdateStatus(collab.collabId, st)}
              className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                collab.status === st
                  ? 'bg-[#240610] text-[#E8CA6E]'
                  : 'bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-[#63454E]'
              }`}
            >
              {formatCollaborationStatusLabel(st)}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

export function ProfileModal({
  isOpen,
  user,
  authReady,
  initialFocusOrderId,
  onClose,
}: ProfileModalProps) {
  const [loginRoleChoice, setLoginRoleChoice] = useState<LoginRoleChoice>('choice');
  const [customerMode, setCustomerMode] = useState<'signin' | 'signup'>('signin');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Customer view state
  const [customerTab, setCustomerTab] = useState<CustomerTab>('orders');
  const [customerOrders, setCustomerOrders] = useState<OrderTrackingRecord[]>([]);
  const [loadingCustomerOrders, setLoadingCustomerOrders] = useState(false);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookingUpOrder, setLookingUpOrder] = useState(false);

  const [defSenderName, setDefSenderName] = useState('');
  const [defSenderPhone, setDefSenderPhone] = useState('');
  const [defSenderEmail, setDefSenderEmail] = useState('');
  const [defSenderAddress, setDefSenderAddress] = useState('');
  const [savedDefaultsToast, setSavedDefaultsToast] = useState(false);

  // Admin dashboard state
  const [dashboardTab, setDashboardTab] = useState<AdminDashboardTab>('dashboard');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [orderFilter, setOrderFilter] = useState<AdminOrderFilter>('all');
  const [collabs, setCollabs] = useState<CollaborationRecord[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [busyCollabId, setBusyCollabId] = useState<string | null>(null);
  const [clearingOrders, setClearingOrders] = useState(false);
  const [confirmClearOrders, setConfirmClearOrders] = useState(false);
  const [clearingCollabs, setClearingCollabs] = useState(false);
  const [confirmClearCollabs, setConfirmClearCollabs] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [inspectedOrder, setInspectedOrder] = useState<OrderRecord | null>(null);
  const [printOrder, setPrintOrder] = useState<OrderRecord | null>(null);

  const loadCustomerProfileAndOrders = useCallback(
    async (signedUser: User, focusOrderId?: string) => {
      setLoadingCustomerOrders(true);
      try {
        if (focusOrderId) {
          saveUserLocalOrderId(signedUser.uid, focusOrderId);
        }
        const defaults = loadSavedCustomerDefaults(signedUser.uid);
        setDefSenderName(defaults.senderName || signedUser.displayName || '');
        setDefSenderPhone(defaults.senderPhone);
        setDefSenderEmail(defaults.senderEmail || signedUser.email || '');
        setDefSenderAddress(defaults.senderAddress);

        const candidateIds = mergeUniqueOrderIds(
          focusOrderId ? [focusOrderId] : [],
          loadUserLocalOrderIds(signedUser.uid),
          loadRecentLocalOrderIds(12)
        );
        const list = await fetchCustomerTrackedOrders(
          candidateIds,
          signedUser.email
        );
        setCustomerOrders(list);
      } finally {
        setLoadingCustomerOrders(false);
      }
    },
    []
  );

  const loadAdminDashboardData = useCallback(async () => {
    setLoadingDashboard(true);
    setDashboardError(null);
    try {
      const [ordersList, collabsList] = await Promise.all([
        fetchAdminOrders(),
        fetchAdminCollaborations(),
      ]);
      setOrders(ordersList);
      setCollabs(collabsList);
    } catch {
      setDashboardError(
        'Could not load Admin records. Ensure your account has Admin permission in Firestore.'
      );
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !authReady) return;
    if (!user) {
      setIsAdmin(false);
      setOrders([]);
      setCollabs([]);
      setCustomerOrders([]);
      return;
    }

    let cancelled = false;
    setCheckingRole(true);
    void checkIsAdminUser(user.uid, user.email, user.emailVerified)
      .then((allowed) => {
        if (cancelled) return;
        setIsAdmin(allowed);
        if (allowed) {
          void loadAdminDashboardData();
        } else {
          void loadCustomerProfileAndOrders(user, initialFocusOrderId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
          void loadCustomerProfileAndOrders(user, initialFocusOrderId);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingRole(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    authReady,
    user,
    initialFocusOrderId,
    loadAdminDashboardData,
    loadCustomerProfileAndOrders,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (printOrder) {
          setPrintOrder(null);
        } else if (inspectedOrder) {
          setInspectedOrder(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, inspectedOrder, printOrder, onClose]);

  if (!isOpen) return null;

  const handleCustomerEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!emailInput.trim() || passwordInput.length < 6) {
      setAuthError('Please enter your email and a password (at least 6 characters).');
      return;
    }
    setIsSigningIn(true);
    try {
      if (customerMode === 'signup') {
        await createUserWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      } else {
        await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      }
      setPasswordInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        setAuthError(
          'Email/Password sign-in is not enabled yet. Please use Continue with Google below.'
        );
      } else if (msg.includes('email-already-in-use')) {
        setAuthError('An account already exists with this email. Try Sign In instead.');
      } else {
        setAuthError('Invalid email or password. Please check your credentials.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAdminEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!emailInput.trim() || !passwordInput) {
      setAuthError('Please enter both your Admin email and password.');
      return;
    }
    setIsSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      setPasswordInput('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('operation-not-allowed') || msg.includes('configuration-not-found')) {
        setAuthError(
          'Email/Password sign-in is not enabled in Firebase Authentication yet. Use Google Owner Sign-In below.'
        );
      } else {
        setAuthError('Invalid Admin email or password. Please try again.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('Google sign-in was cancelled or failed. Please try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async (nextChoice: LoginRoleChoice = 'choice') => {
    await signOut(auth);
    setAuthError(null);
    setEmailInput('');
    setPasswordInput('');
    setLoginRoleChoice(nextChoice);
  };

  const handleCustomerLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmed = lookupInput.trim();
    if (!trimmed) {
      setLookupError('Enter your Order ID (MK-...) or checkout phone number.');
      return;
    }
    setLookupError(null);
    setLookingUpOrder(true);
    try {
      const found = await lookupOrderTracking(trimmed);
      if (!found) {
        setLookupError('No matching order found for that ID or phone number.');
        return;
      }
      saveUserLocalOrderId(user.uid, found.orderId);
      setLookupInput('');
      await loadCustomerProfileAndOrders(user, found.orderId);
    } catch {
      setLookupError('Could not look up that order right now. Please try again.');
    } finally {
      setLookingUpOrder(false);
    }
  };

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    saveSavedCustomerDefaults(user.uid, {
      senderName: defSenderName,
      senderPhone: defSenderPhone,
      senderEmail: defSenderEmail,
      senderAddress: defSenderAddress,
    });
    setSavedDefaultsToast(true);
    window.setTimeout(() => setSavedDefaultsToast(false), 2000);
  };

  const handleApproveOrder = async (order: OrderRecord) => {
    setBusyOrderId(order.orderId);
    setDashboardError(null);
    try {
      await approveOrderAsAdmin(order);
      await loadAdminDashboardData();
    } catch {
      setDashboardError(`Failed to approve order ${order.orderId}.`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleUpdateTracking = async (
    orderId: string,
    updates: {
      trackingStage: TrackingStage;
      courierTrackingId: string;
      trackingNote: string;
    }
  ) => {
    setBusyOrderId(orderId);
    setDashboardError(null);
    try {
      await updateOrderTrackingAsAdmin(orderId, updates);
      await loadAdminDashboardData();
    } catch {
      setDashboardError(`Failed to update tracking for ${orderId}.`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleUpdateCollabStatus = async (
    collabId: string,
    status: CollaborationStatus
  ) => {
    setBusyCollabId(collabId);
    setDashboardError(null);
    try {
      await updateCollaborationStatusAsAdmin(collabId, status);
      await loadAdminDashboardData();
    } catch {
      setDashboardError(`Failed to update status for ${collabId}.`);
    } finally {
      setBusyCollabId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setBusyOrderId(orderId);
    setDashboardError(null);
    try {
      await deleteAdminOrder(orderId);
      setOrders((prev) => prev.filter((o) => o.orderId !== orderId));
    } catch {
      setDashboardError(`Failed to delete order ${orderId}.`);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleClearAllOrders = async () => {
    setClearingOrders(true);
    setDashboardError(null);
    try {
      await clearAllAdminOrders(orders.map((o) => o.orderId));
      setOrders([]);
      setConfirmClearOrders(false);
    } catch {
      setDashboardError('Failed to clear all orders from Firestore.');
    } finally {
      setClearingOrders(false);
    }
  };

  const handleDeleteCollab = async (collabId: string) => {
    setBusyCollabId(collabId);
    setDashboardError(null);
    try {
      await deleteAdminCollaboration(collabId);
      setCollabs((prev) => prev.filter((c) => c.collabId !== collabId));
    } catch {
      setDashboardError(`Failed to delete collaboration ${collabId}.`);
    } finally {
      setBusyCollabId(null);
    }
  };

  const handleClearAllCollabs = async () => {
    setClearingCollabs(true);
    setDashboardError(null);
    try {
      await clearAllAdminCollaborations(collabs.map((c) => c.collabId));
      setCollabs([]);
      setConfirmClearCollabs(false);
    } catch {
      setDashboardError('Failed to clear all collaborations from Firestore.');
    } finally {
      setClearingCollabs(false);
    }
  };

  const pendingOrdersCount = orders.filter(
    (o) => o.approvalStatus === 'PENDING_APPROVAL'
  ).length;
  const approvedOrdersCount = orders.filter(
    (o) => o.approvalStatus === 'APPROVED'
  ).length;
  const totalOrdersRevenue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredOrders = orders.filter((order) => {
    if (orderFilter === 'pending') return order.approvalStatus === 'PENDING_APPROVAL';
    if (orderFilter === 'approved') return order.approvalStatus === 'APPROVED';
    return true;
  });

  const newCollabsCount = collabs.filter((c) => c.status === 'NEW').length;
  const acceptedCollabsCount = collabs.filter((c) => c.status === 'ACCEPTED').length;
  const totalCollabBudget = collabs.reduce((sum, c) => sum + c.budgetInr, 0);

  const showOrdersSection = dashboardTab === 'dashboard' || dashboardTab === 'orders';
  const showCollabsSection =
    dashboardTab === 'dashboard' || dashboardTab === 'collaborators';

  return (
    <div
      data-testid="my-profile-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#19040B]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="My Profile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#FAF4ED] rounded-3xl border border-[#D4AF37]/40 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-5 py-4 bg-[#240610] text-[#FAF4ED] border-b border-[#D4AF37]/25 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isAdmin ? (
              <ShieldCheck className="w-5 h-5 text-[#E8CA6E]" />
            ) : (
              <UserCircle2 className="w-5 h-5 text-[#E8CA6E]" />
            )}
            <div>
              <h2 className="font-display text-xl font-semibold text-[#FAF4ED]">
                {!user
                  ? 'My Profile'
                  : isAdmin
                  ? 'Admin Dashboard'
                  : 'My Profile'}
              </h2>
              <p className="text-xs text-[#E8CA6E]">
                {user
                  ? `${user.displayName || user.email || user.uid}`
                  : 'Sign in as a Customer or Admin'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={() => void handleSignOut('choice')}
                data-testid="profile-sign-out-btn"
                className="min-h-[40px] px-3 py-2 rounded-xl border border-[#D4AF37]/30 hover:border-[#E8CA6E] bg-[#3A0C1D] text-xs font-semibold text-[#FAF4ED] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#E8CA6E]" />
                <span>Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close My Profile"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4AF37]/30 text-[#EADCD4] hover:text-[#FAF4ED] hover:bg-[#3A0C1D] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!authReady || checkingRole ? (
            <div className="py-16 text-center text-sm text-[#63454E]">
              Checking profile session...
            </div>
          ) : !user ? (
            loginRoleChoice === 'choice' ? (
              /* LOGGED-OUT CHOICE SCREEN: CUSTOMER LOGIN VS ADMIN LOGIN */
              <div
                data-testid="login-choice-screen"
                className="max-w-2xl mx-auto py-4 space-y-6"
              >
                <div className="text-center space-y-1.5">
                  <p className="text-xs font-semibold tracking-wider text-[#8A1538]">
                    Welcome to Muskaan Boutique
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#220A12]">
                    Choose How You Want to Sign In
                  </h3>
                  <p className="text-xs sm:text-sm text-[#63454E]">
                    Orders, live tracking, and creator management tools live securely
                    inside your profile.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Customer Login Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setLoginRoleChoice('customer');
                    }}
                    data-testid="choose-customer-login-btn"
                    className="p-6 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] hover:border-[#8A1538] text-left space-y-3 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] flex items-center justify-center">
                      <ShoppingBag className="w-5 h-5 text-[#8A1538]" />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-semibold text-[#220A12]">
                        Customer Login
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm text-[#63454E] leading-relaxed">
                        Sign in to view your Physical Letter orders, track live postal
                        dispatch status, and save sender defaults.
                      </p>
                    </div>
                    <p className="text-xs font-semibold text-[#8A1538]">
                      Continue as Customer &rarr;
                    </p>
                  </button>

                  {/* Admin Login Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setLoginRoleChoice('admin');
                    }}
                    data-testid="choose-admin-login-btn"
                    className="p-6 rounded-2xl bg-gradient-to-br from-[#3A0C1D] to-[#240610] border border-[#D4AF37]/45 hover:border-[#E8CA6E] text-left space-y-3 transition-all hover:-translate-y-0.5 cursor-pointer shadow-xs"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#4F1228] border border-[#D4AF37]/40 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-[#E8CA6E]" />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-semibold text-[#FAF4ED]">
                        Admin Login
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm text-[#EADCD4] leading-relaxed">
                        Boutique owner access to verify UPI screenshots, approve orders,
                        print letters, and review brand deals.
                      </p>
                    </div>
                    <p className="text-xs font-semibold text-[#E8CA6E]">
                      Sign in as Admin &rarr;
                    </p>
                  </button>
                </div>
              </div>
            ) : loginRoleChoice === 'customer' ? (
              /* CUSTOMER LOGIN SCREEN */
              <div
                data-testid="customer-login-panel"
                className="max-w-md mx-auto my-2 p-6 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setLoginRoleChoice('choice');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#63454E] hover:text-[#220A12] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Sign-In Options</span>
                  </button>

                  <span className="text-[11px] font-semibold text-[#8A1538]">
                    Customer Account
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-xl font-semibold text-[#220A12]">
                    {customerMode === 'signup' ? 'Create Customer Account' : 'Customer Login'}
                  </h3>
                  <p className="text-xs text-[#63454E] mt-1">
                    Access your Physical Letter order history and live postal updates.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleGoogleSignIn()}
                  data-testid="customer-google-signin-btn"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8A1538] to-[#6E0F2C] hover:from-[#720F2C] hover:to-[#560A20] text-white text-sm font-semibold cursor-pointer"
                >
                  Continue with Google
                </button>

                <div className="relative py-1 flex items-center justify-center">
                  <span className="w-full border-t border-[#E6D5C8]" />
                  <span className="bg-[#FFFDF9] px-3 text-[11px] text-[#63454E] whitespace-nowrap">
                    or with email
                  </span>
                  <span className="w-full border-t border-[#E6D5C8]" />
                </div>

                <form onSubmit={handleCustomerEmailAuth} className="space-y-3">
                  <div>
                    <label
                      htmlFor="customer-login-email"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="customer-login-email"
                      data-testid="customer-login-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="customer-login-password"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Password
                    </label>
                    <input
                      id="customer-login-password"
                      data-testid="customer-login-password"
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="p-3 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 text-xs font-medium text-[#8A1538]"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    data-testid="customer-login-submit-btn"
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#240610] hover:bg-[#3A0C1D] disabled:opacity-60 text-[#FAF4ED] text-sm font-semibold cursor-pointer"
                  >
                    {isSigningIn
                      ? 'Please wait...'
                      : customerMode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                  </button>
                </form>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setCustomerMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    }}
                    className="text-xs font-semibold text-[#8A1538] hover:underline cursor-pointer"
                  >
                    {customerMode === 'signin'
                      ? 'New customer? Create an account'
                      : 'Already have an account? Sign in'}
                  </button>
                </div>
              </div>
            ) : (
              /* ADMIN LOGIN SCREEN */
              <div
                data-testid="admin-login-panel"
                className="max-w-md mx-auto my-2 p-6 rounded-2xl bg-[#FFFDF9] border border-[#D4AF37]/45 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError(null);
                      setLoginRoleChoice('choice');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#63454E] hover:text-[#220A12] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>All Sign-In Options</span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8A1538]">
                    <Lock className="w-3 h-3" />
                    Admin Only
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-xl font-semibold text-[#220A12]">
                    Admin Login
                  </h3>
                  <p className="text-xs text-[#63454E] mt-1 leading-relaxed">
                    Sign in with your authorized Admin credentials to manage Physical Letter
                    orders and Collaboration deals.
                  </p>
                </div>

                <form onSubmit={handleAdminEmailSignIn} className="space-y-3">
                  <div>
                    <label
                      htmlFor="admin-login-email"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Admin Email
                    </label>
                    <input
                      id="admin-login-email"
                      data-testid="admin-login-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="admin@muskaan.in"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-login-password"
                      className="block text-xs font-medium text-[#63454E] mb-1"
                    >
                      Password
                    </label>
                    <input
                      id="admin-login-password"
                      data-testid="admin-login-password"
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                    />
                  </div>

                  {authError && (
                    <p
                      role="alert"
                      className="p-3 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 text-xs font-medium text-[#8A1538]"
                    >
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSigningIn}
                    data-testid="admin-login-submit-btn"
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    {isSigningIn ? 'Signing in...' : 'Sign In to Admin Dashboard'}
                  </button>
                </form>

                <div className="pt-3 border-t border-[#E6D5C8]">
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void handleGoogleSignIn()}
                    className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#220A12] cursor-pointer"
                  >
                    Continue with Google (Owner Account)
                  </button>
                </div>
              </div>
            )
          ) : !isAdmin && loginRoleChoice === 'admin' ? (
            /* SIGNED IN USER IS NOT AN ADMIN */
            <div className="max-w-md mx-auto my-6 p-6 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-4 text-center">
              <p className="font-display text-lg font-semibold text-[#220A12]">
                Admin Authorization Required
              </p>
              <p className="text-xs text-[#63454E] leading-relaxed">
                Signed in as <span className="font-semibold">{user.email || user.uid}</span>,
                which is a Customer account rather than an Admin allowlisted account.
              </p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(user.uid);
                    setCopiedUid(true);
                    window.setTimeout(() => setCopiedUid(false), 1800);
                  } catch {
                    // Ignore
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#FAF4ED] border border-[#E6D5C8] font-mono text-xs text-[#220A12] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{user.uid}</span>
                <Copy className="w-3 h-3 text-[#8A1538]" />
              </button>
              {copiedUid && (
                <p className="text-[11px] font-medium text-[#8A1538]">UID copied</p>
              )}

              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setLoginRoleChoice('customer')}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#8A1538] text-white text-xs font-semibold cursor-pointer"
                >
                  Open Customer Profile
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut('admin')}
                  className="px-4 py-2 min-h-[40px] rounded-xl border border-[#E6D5C8] text-xs font-semibold text-[#220A12] cursor-pointer"
                >
                  Try Another Account
                </button>
              </div>
            </div>
          ) : !isAdmin ? (
            /* SIGNED-IN CUSTOMER DASHBOARD: MY ORDERS & SETTINGS */
            <div data-testid="customer-profile-view" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomerTab('orders')}
                    data-testid="customer-tab-orders"
                    className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      customerTab === 'orders'
                        ? 'bg-[#240610] text-[#E8CA6E]'
                        : 'bg-white border border-[#E6D5C8] text-[#63454E] hover:border-[#8A1538]'
                    }`}
                  >
                    <PackageSearch className="w-3.5 h-3.5" />
                    <span>My Orders ({customerOrders.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerTab('settings')}
                    data-testid="customer-tab-settings"
                    className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      customerTab === 'settings'
                        ? 'bg-[#240610] text-[#E8CA6E]'
                        : 'bg-white border border-[#E6D5C8] text-[#63454E] hover:border-[#8A1538]'
                    }`}
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Account &amp; Saved Details</span>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={loadingCustomerOrders}
                  onClick={() => void loadCustomerProfileAndOrders(user)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#220A12] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingCustomerOrders ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh Orders</span>
                </button>
              </div>

              {customerTab === 'orders' ? (
                <div className="space-y-4">
                  {/* Link / Search Order by ID or Phone */}
                  <form
                    onSubmit={handleCustomerLookupOrder}
                    className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-2"
                  >
                    <label
                      htmlFor="customer-order-lookup"
                      className="block text-xs font-semibold text-[#220A12]"
                    >
                      Find or Link an Order by Order ID or Phone Number
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[#63454E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="customer-order-lookup"
                          data-testid="customer-order-lookup-input"
                          type="text"
                          value={lookupInput}
                          onChange={(e) => setLookupInput(e.target.value)}
                          placeholder="e.g., MK-20261217-4821 or 9876543210"
                          className="w-full min-h-[42px] pl-10 pr-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={lookingUpOrder}
                        data-testid="customer-order-lookup-btn"
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                      >
                        {lookingUpOrder ? 'Finding...' : 'Track & Add'}
                      </button>
                    </div>
                    {lookupError && (
                      <p role="alert" className="text-xs text-[#8A1538] font-medium">
                        {lookupError}
                      </p>
                    )}
                  </form>

                  {loadingCustomerOrders && customerOrders.length === 0 ? (
                    <div className="py-12 text-center text-sm text-[#63454E]">
                      Loading your Physical Letter orders...
                    </div>
                  ) : customerOrders.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] text-center space-y-2">
                      <PackageSearch className="w-8 h-8 text-[#8A1538] mx-auto" />
                      <p className="font-display text-lg font-semibold text-[#220A12]">
                        No orders linked yet
                      </p>
                      <p className="text-xs text-[#63454E] max-w-sm mx-auto">
                        Orders you submit from Physical Letter appear here automatically, or
                        you can enter an Order ID / phone number above to check live status.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {customerOrders.map((rec) => (
                        <CustomerTrackingTimelineCard
                          key={rec.orderId}
                          record={rec}
                          onRefresh={(id) => void loadCustomerProfileAndOrders(user, id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#240610] text-[#E8CA6E] flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#220A12] truncate">
                          {user.displayName || 'Boutique Customer'}
                        </p>
                        <p className="text-xs text-[#63454E] truncate">
                          {user.email || user.uid}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSignOut('admin')}
                      className="text-xs font-semibold text-[#8A1538] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Switch to Admin Login
                    </button>
                  </div>

                  <form
                    onSubmit={handleSaveDefaults}
                    className="p-5 rounded-2xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-3.5"
                  >
                    <div>
                      <h4 className="font-display text-lg font-semibold text-[#220A12]">
                        Saved Sender Details
                      </h4>
                      <p className="text-xs text-[#63454E]">
                        Pre-fills your From details whenever you compose a Physical Letter.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="saved-sender-name"
                          className="block text-xs font-medium text-[#63454E] mb-1"
                        >
                          Default Sender Name
                        </label>
                        <input
                          id="saved-sender-name"
                          type="text"
                          value={defSenderName}
                          onChange={(e) => setDefSenderName(e.target.value)}
                          placeholder="Your name"
                          className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="saved-sender-phone"
                          className="block text-xs font-medium text-[#63454E] mb-1"
                        >
                          Default Phone / WhatsApp
                        </label>
                        <input
                          id="saved-sender-phone"
                          type="tel"
                          value={defSenderPhone}
                          onChange={(e) => setDefSenderPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="saved-sender-email"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Default Email
                      </label>
                      <input
                        id="saved-sender-email"
                        type="email"
                        value={defSenderEmail}
                        onChange={(e) => setDefSenderEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="saved-sender-address"
                        className="block text-xs font-medium text-[#63454E] mb-1"
                      >
                        Default Return Address
                      </label>
                      <textarea
                        id="saved-sender-address"
                        rows={2}
                        value={defSenderAddress}
                        onChange={(e) => setDefSenderAddress(e.target.value)}
                        placeholder="Flat / Street / City / Pin Code"
                        className="w-full px-3.5 py-2 text-sm rounded-xl bg-white border border-[#E6D5C8] focus:outline-none focus:border-[#8A1538]"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] text-white text-xs font-semibold cursor-pointer"
                      >
                        Save Defaults
                      </button>
                      {savedDefaultsToast && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#17643A]">
                          <Check className="w-3.5 h-3.5" />
                          Saved
                        </span>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>
          ) : (
            /* SIGNED-IN ADMIN DASHBOARD INSIDE MY PROFILE */
            <div data-testid="admin-dashboard-view" className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'dashboard', label: 'Combined Dashboard' },
                      {
                        id: 'orders',
                        label: `Section 1 · Store & Orders (${orders.length})`,
                      },
                      {
                        id: 'collaborators',
                        label: `Section 2 · Collaborators (${collabs.length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDashboardTab(tab.id)}
                      data-testid={`admin-tab-${tab.id}`}
                      className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        dashboardTab === tab.id
                          ? 'bg-[#240610] text-[#E8CA6E]'
                          : 'bg-white border border-[#E6D5C8] text-[#63454E] hover:border-[#8A1538]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={loadingDashboard}
                  onClick={() => void loadAdminDashboardData()}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#220A12] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingDashboard ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh All</span>
                </button>
              </div>

              {dashboardError && (
                <p
                  role="alert"
                  className="p-3 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/25 text-xs font-medium text-[#8A1538]"
                >
                  {dashboardError}
                </p>
              )}

              {showOrdersSection && (
                <section
                  data-testid="admin-section-orders"
                  className="p-4 sm:p-5 rounded-3xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#8A1538]" />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A1538]">
                          Section 1
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#220A12]">
                          Physical Letter Store &amp; Orders
                        </h3>
                      </div>
                    </div>

                    {orders.length > 0 && (
                      !confirmClearOrders ? (
                        <button
                          type="button"
                          onClick={() => setConfirmClearOrders(true)}
                          data-testid="clear-all-orders-btn"
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/30 hover:border-[#8A1538] text-xs font-semibold text-[#8A1538] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Orders</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={clearingOrders}
                            onClick={() => void handleClearAllOrders()}
                            data-testid="confirm-clear-all-orders-btn"
                            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#8A1538] text-white text-xs font-semibold cursor-pointer"
                          >
                            {clearingOrders
                              ? 'Clearing...'
                              : `Delete all ${orders.length}`}
                          </button>
                          <button
                            type="button"
                            disabled={clearingOrders}
                            onClick={() => setConfirmClearOrders(false)}
                            className="min-h-[34px] px-3 py-1.5 rounded-xl border border-[#E6D5C8] bg-white text-xs font-semibold text-[#63454E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Total Orders</p>
                      <p className="font-mono text-lg font-bold text-[#220A12] tabular-nums">
                        {orders.length}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Pending Approval</p>
                      <p className="font-mono text-lg font-bold text-[#9A5012] tabular-nums">
                        {pendingOrdersCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Approved / Tracking</p>
                      <p className="font-mono text-lg font-bold text-[#17643A] tabular-nums">
                        {approvedOrdersCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Order Value</p>
                      <p className="font-mono text-lg font-bold text-[#8A1538] tabular-nums">
                        {formatInr(totalOrdersRevenue)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        { id: 'all', label: `All (${orders.length})` },
                        { id: 'pending', label: `Pending Approval (${pendingOrdersCount})` },
                        { id: 'approved', label: `Approved & Tracking (${approvedOrdersCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOrderFilter(tab.id)}
                        className={`px-3 py-1.5 min-h-[34px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          orderFilter === tab.id
                            ? 'bg-[#8A1538] text-white'
                            : 'bg-white border border-[#E6D5C8] text-[#63454E] hover:border-[#8A1538]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {loadingDashboard && orders.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#63454E]">
                      Loading Physical Letter orders...
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div
                      data-testid="admin-orders-empty"
                      className="p-6 rounded-2xl bg-white border border-[#E6D5C8] text-center space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#220A12]">
                        No live orders yet
                      </p>
                      <p className="text-xs text-[#63454E]">
                        Real prepaid UPI Physical Letter orders with uploaded payment
                        screenshots and letters will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => (
                        <AdminOrderCard
                          key={order.orderId}
                          order={order}
                          isBusy={busyOrderId === order.orderId}
                          onApprove={handleApproveOrder}
                          onDelete={handleDeleteOrder}
                          onInspectScreenshot={setInspectedOrder}
                          onOpenPrintLetter={setPrintOrder}
                          onUpdateTracking={handleUpdateTracking}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}

              {showCollabsSection && (
                <section
                  data-testid="admin-section-collaborators"
                  className="p-4 sm:p-5 rounded-3xl bg-[#FFFDF9] border border-[#E6D5C8] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#8A1538]" />
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A1538]">
                          Section 2
                        </p>
                        <h3 className="font-display text-lg font-semibold text-[#220A12]">
                          Collaborators (&ldquo;Work With Me&rdquo;)
                        </h3>
                      </div>
                    </div>

                    {collabs.length > 0 && (
                      !confirmClearCollabs ? (
                        <button
                          type="button"
                          onClick={() => setConfirmClearCollabs(true)}
                          data-testid="clear-all-collabs-btn"
                          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FDF0F3] border border-[#8A1538]/30 hover:border-[#8A1538] text-xs font-semibold text-[#8A1538] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Collaborations</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={clearingCollabs}
                            onClick={() => void handleClearAllCollabs()}
                            data-testid="confirm-clear-all-collabs-btn"
                            className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#8A1538] text-white text-xs font-semibold cursor-pointer"
                          >
                            {clearingCollabs
                              ? 'Clearing...'
                              : `Delete all ${collabs.length}`}
                          </button>
                          <button
                            type="button"
                            disabled={clearingCollabs}
                            onClick={() => setConfirmClearCollabs(false)}
                            className="min-h-[34px] px-3 py-1.5 rounded-xl border border-[#E6D5C8] bg-white text-xs font-semibold text-[#63454E] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      )
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Total Inquiries</p>
                      <p className="font-mono text-lg font-bold text-[#220A12] tabular-nums">
                        {collabs.length}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">New Deals</p>
                      <p className="font-mono text-lg font-bold text-[#9A5012] tabular-nums">
                        {newCollabsCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Accepted</p>
                      <p className="font-mono text-lg font-bold text-[#17643A] tabular-nums">
                        {acceptedCollabsCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#FAF4ED] border border-[#E6D5C8]">
                      <p className="text-[11px] text-[#63454E]">Total Pipeline</p>
                      <p className="font-mono text-lg font-bold text-[#8A1538] tabular-nums">
                        {formatInr(totalCollabBudget)}
                      </p>
                    </div>
                  </div>

                  {loadingDashboard && collabs.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#63454E]">
                      Loading collaborator deal requests...
                    </div>
                  ) : collabs.length === 0 ? (
                    <div
                      data-testid="admin-collabs-empty"
                      className="p-6 rounded-2xl bg-white border border-[#E6D5C8] text-center space-y-1"
                    >
                      <p className="text-sm font-semibold text-[#220A12]">
                        No collaborator deal inquiries yet
                      </p>
                      <p className="text-xs text-[#63454E]">
                        Submissions from &ldquo;Work With Me&rdquo; (₹5,000+) appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {collabs.map((collab) => (
                        <AdminCollaborationCard
                          key={collab.collabId}
                          collab={collab}
                          isBusy={busyCollabId === collab.collabId}
                          onUpdateStatus={handleUpdateCollabStatus}
                          onDelete={handleDeleteCollab}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Full-View Payment Screenshot Lightbox Modal */}
      {inspectedOrder && inspectedOrder.paymentScreenshotUrl && (
        <div
          data-testid="admin-screenshot-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Payment screenshot for ${inspectedOrder.orderId}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedOrder(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#19040B]/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg max-h-[90vh] bg-white rounded-3xl border border-[#E6D5C8] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6D5C8] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold text-[#220A12] truncate">
                  {inspectedOrder.orderId} · {formatInr(inspectedOrder.totalAmount)}
                </p>
                <p className="text-xs text-[#63454E] truncate">
                  {inspectedOrder.senderName || inspectedOrder.customerName}
                  {inspectedOrder.utrOrNote
                    ? ` · UTR: ${inspectedOrder.utrOrNote}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedOrder(null)}
                aria-label="Close payment screenshot preview"
                className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E6D5C8] text-[#63454E] hover:text-[#220A12] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-[#FAF4ED] flex items-center justify-center">
              <img
                src={inspectedOrder.paymentScreenshotUrl}
                alt={`Full payment screenshot for ${inspectedOrder.orderId}`}
                className="max-h-[62vh] w-auto max-w-full object-contain rounded-2xl border border-[#E6D5C8] bg-white shadow-sm"
              />
            </div>

            <div className="px-5 py-3 bg-white border-t border-[#E6D5C8] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#63454E] truncate max-w-[220px]">
                {inspectedOrder.paymentScreenshotMeta.fileName || 'payment-screenshot'}
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={inspectedOrder.paymentScreenshotUrl}
                  download={
                    inspectedOrder.paymentScreenshotMeta.fileName ||
                    `${inspectedOrder.orderId}-payment.png`
                  }
                  className="min-h-[38px] px-3.5 py-2 rounded-xl bg-[#FAF4ED] border border-[#E6D5C8] hover:border-[#8A1538] text-xs font-semibold text-[#220A12] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-[#8A1538]" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setInspectedOrder(null)}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[#240610] hover:bg-[#3A0C1D] text-white text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Letter & Address Sheet Modal */}
      {printOrder && (
        <div
          data-testid="admin-print-letter-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`Print Letter and Address for ${printOrder.orderId}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setPrintOrder(null);
          }}
          className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-[#19040B]/75 backdrop-blur-xs"
        >
          <div className="w-full max-w-2xl max-h-[92vh] bg-white rounded-3xl border border-[#E6D5C8] shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E6D5C8] flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold text-[#220A12]">
                  Print Letter &amp; Address · {printOrder.orderId}
                </p>
                <p className="text-xs text-[#63454E]">
                  Envelope mailing label + Physical Letter sheet
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  data-testid="trigger-window-print-btn"
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-[#8A1538] hover:bg-[#6E0F2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sheet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintOrder(null)}
                  aria-label="Close print preview"
                  className="min-w-[38px] min-h-[38px] rounded-xl border border-[#E6D5C8] text-[#63454E] hover:text-[#220A12] inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[#FAF4ED]">
              <div
                id="printable-letter-sheet"
                className="bg-white rounded-2xl border border-[#E6D5C8] p-6 sm:p-8 space-y-6 text-[#220A12]"
              >
                <div className="flex items-start justify-between border-b border-[#E6D5C8] pb-4">
                  <div>
                    <p className="font-display text-xl font-bold">
                      Physical Letter to Your Loved Ones
                    </p>
                    <p className="text-xs text-[#63454E]">
                      Muskaan Boutique (@fake_smiileee_04)
                    </p>
                  </div>
                  <div className="text-right font-mono text-xs text-[#63454E]">
                    <p className="font-bold text-[#220A12]">{printOrder.orderId}</p>
                    <p>
                      {new Date(printOrder.createdAtMs).toLocaleDateString('en-IN', {
                        dateStyle: 'medium',
                      })}
                    </p>
                    <p>
                      Prepaid UPI QR · {formatInr(printOrder.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-[#E6D5C8] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A1538]">
                      FROM (Sender)
                    </p>
                    <p className="text-sm font-semibold">
                      {printOrder.senderName || printOrder.customerName}
                    </p>
                    <p className="text-xs text-[#63454E]">
                      Ph: {printOrder.senderPhone || printOrder.customerPhone}
                    </p>
                    <p className="text-xs text-[#220A12] whitespace-pre-wrap pt-1">
                      {printOrder.senderAddress || '—'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border-2 border-[#220A12] space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A1538]">
                      TO (Receiver Delivery Address)
                    </p>
                    <p className="text-sm font-bold">
                      {printOrder.receiverName || printOrder.customerName}
                    </p>
                    <p className="text-xs font-semibold text-[#220A12]">
                      Ph: {printOrder.receiverPhone || printOrder.customerPhone}
                    </p>
                    <p className="text-xs text-[#220A12] whitespace-pre-wrap pt-1">
                      {printOrder.receiverAddress || printOrder.deliveryAddress}
                    </p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl border border-[#E6D5C8] bg-[#FFFDF9] space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A1538]">
                    Letter Message
                  </p>
                  <p className="font-display text-base leading-relaxed text-[#220A12] whitespace-pre-wrap min-h-[160px]">
                    {printOrder.letterMessage || '(No custom letter message provided)'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
