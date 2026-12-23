# Sprint 2 Auth, Tenancy, Roles Checklist

Sprint 2 makes authentication and access control reliable enough for real tenant data.

## Auth Sessions

- [ ] Login sets HttpOnly `accessToken` and `refreshToken` cookies.
- [ ] Login response returns the current user but not raw tokens.
- [ ] Refresh rotates the refresh token and revokes the old token record.
- [ ] Logout clears auth cookies and revokes the current refresh token when present.
- [ ] Frontend no longer stores access tokens in `localStorage`.
- [ ] Frontend loads the current user from `/auth/me`.
- [ ] API client attempts one refresh on `401` before redirecting/logging out.

## Invitations

- [ ] Owner/HR can invite company users.
- [ ] HR cannot invite owners.
- [ ] Company users cannot invite platform admins.
- [ ] Platform admin can invite platform admins.
- [ ] Invite tokens are persisted as hashed opaque tokens.
- [ ] New invited users start as `INVITED`.
- [ ] Accepting an invite sets password and activates the user.
- [ ] Development mode returns/logs a safe setup link.
- [ ] Real email sending remains behind the delivery abstraction.

## Password Reset

- [ ] Reset request does not reveal whether an email exists.
- [ ] Reset tokens are persisted as hashed opaque tokens.
- [ ] Reset token expires.
- [ ] Reset token can be consumed once.
- [ ] Completing reset updates password and activates eligible users.
- [ ] Development mode returns/logs a reset link.

## Roles And Tenant Safety

- [ ] Global JWT guard protects non-public endpoints.
- [ ] Global role guard enforces route role metadata.
- [ ] Forbidden role attempts are audit logged.
- [ ] Tenant-owned mutations first confirm `companyId`.
- [ ] Manager employee scope is limited to direct reports.
- [ ] Manager candidate scope is limited through managed departments.
- [ ] Platform admin routes remain platform-only.
- [ ] Public job and candidate application routes remain public.

## Frontend

- [ ] `/login` works with seeded users.
- [ ] `/forgot-password` requests a reset link.
- [ ] `/reset-password/:token` completes password reset.
- [ ] `/accept-invite/:token` activates invited user.
- [ ] `/unauthorized` displays role-denied access.
- [ ] Company admin routes require owner, HR admin, or manager.
- [ ] Platform route requires platform admin.

## Tests

- [ ] Token utility tests pass.
- [ ] Auth service login and refresh rotation tests pass.
- [ ] Access-control helper tests pass.
- [ ] Existing attendance tests still pass.
- [ ] `npm run check` passes.

## Manual QA

- [ ] Log in as owner.
- [ ] Log out and confirm access returns to login.
- [ ] Log in as platform admin and open platform route.
- [ ] Try platform route as owner and confirm unauthorized behavior.
- [ ] Try company admin route as employee and confirm unauthorized behavior.
- [ ] Request password reset and use the development link.
- [ ] Create invite through API and use the development link.
- [ ] Confirm public jobs route still loads without login.
