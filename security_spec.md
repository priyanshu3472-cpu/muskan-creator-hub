# Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Approved Orders**: Every newly created `/orders/{orderId}` and `/order_tracking/{orderId}` document MUST start with `approvalStatus == 'PENDING_APPROVAL'` and `trackingStage == 'Pending Admin Approval'`.
2. **Payment Method / Status Alignment**: On creation, `COD` orders MUST start with `paymentStatus == 'COD_PENDING'`, and `DIRECT_QR` orders MUST start with `paymentStatus == 'AWAITING_MANUAL_VERIFICATION'`.
3. **PII Isolation**: `/orders/{orderId}` stores customer phone, email, and delivery address, so `get`, `list`, `update`, and `delete` are strictly gated to `isAdmin()`. Unauthenticated shoppers can only read non-PII status from `/order_tracking/{trackingId}` via exact ID (`allow list: if isAdmin()`).
4. **Atomic Cross-Collection Integrity**: Creating `/order_tracking/{trackingId}` and `/tracking_lookups/{lookupId}` requires `existsAfter(/databases/$(database)/documents/orders/...)` so orphaned tracking records cannot be created without a validated `orders` write in the same batch.
5. **Action-Gated Admin Lifecycle**: Admins can only approve `PENDING_APPROVAL` orders or update tracking (`trackingStage`, `courierTrackingId`, `trackingNote`, `updatedAt`) after `approvalStatus == 'APPROVED'`, leaving `orderId`, `createdAt`, customer fields, `paymentMethod`, and `totalAmount` immutable.
6. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Pre-Approved Order Injection**: `create /orders/MK-HACK-1` with `approvalStatus: 'APPROVED'`.
2. **Pre-Paid Spoof on Create**: `create /orders/MK-HACK-2` with `paymentMethod: 'COD'`, `paymentStatus: 'PAID_VERIFIED'`.
3. **Shadow Ghost Field**: `create /orders/MK-HACK-3` with extra field `isAdminVerified: true`.
4. **Empty Items Array**: `create /orders/MK-HACK-4` with `items: []`.
5. **Client Timestamp Forgery**: `create /orders/MK-HACK-5` with `createdAt` in the past instead of `request.time`.
6. **ID Poisoning**: `create /orders/invalid$id@space` violating `^[a-zA-Z0-9_-]+$`.
7. **Unauthorized Order PII Read**: Anonymous `get /orders/MK-20261216-1001`.
8. **Unauthorized Order Collection Scrape**: Anonymous `list /orders`.
9. **Unauthorized Public Tracking List**: Anonymous `list /order_tracking`.
10. **Non-Admin Order Approval**: Signed-in non-admin user `update /orders/MK-1001` setting `approvalStatus: 'APPROVED'`.
11. **Admin Skipping Approval Straight to Shipped**: Admin `update /orders/MK-1001` when `existing.approvalStatus == 'PENDING_APPROVAL'` changing `trackingStage: 'Shipped'`.
12. **Unverified Admin Email Spoof**: User with unverified `email_verified: false` claiming `priyanshu3472@gmail.com` attempting `list /orders`.
