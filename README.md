# Proxy Login (Impersonation) POC

A proxy login (user impersonation) proof-of-concept with a **new-tab** workflow, **tab isolation**, and **cross-tab sync** patterns commonly used in enterprise admin tools.

## Features

- **New tab proxying**: Admin stays logged in; proxy session runs in a separate tab.
- **Tab-safe activation**: Only tabs with `sessionStorage.proxy_session_id` activate proxy mode (refreshing admin tab won’t become proxy).
- **Time-limited proxy sessions**: 5-minute expiry enforced server-side, displayed consistently across proxy tabs.
- **UI safety**: Persistent proxy banner with countdown + exit action.
- **RBAC baseline**: Admin can proxy into non-admin users; non-admins can’t start proxy.
- **Cross-tab sync**: `BroadcastChannel` syncs logout + proxy-clear events across tabs.

## Architecture

### Backend Flow

1. **Admin initiates proxy**: `POST /api/proxy-login/start`
   - Validates admin JWT
   - Checks target user exists
   - Prevents admin-to-admin proxying
   - Creates proxy session (5-minute expiry)
   - Generates unique session ID and proxy token
   - Logs audit event

2. **Request Processing**: All API requests include:
   - `Authorization: Bearer <admin_jwt>` (unchanged)
   - `x-proxy-token: <proxy_token>` (when in proxy mode)

3. **Middleware Logic**:
   - Validates admin JWT
   - If proxy token present, validates proxy session + expiry
   - Switches `req.user` to proxied user
   - Preserves admin in `req.admin`
   - Sets `req.is_proxy = true`

### Frontend Flow

1. **Unified app shell**: All logged-in users (admin/driver/agent) use the same layout + sidebar, and pages are role-gated.

2. **Proxy initiation (new tab)**: Admin starts proxy, then opens a new tab.
   - Proxy token is stored in `localStorage` (shared).
   - Proxy activation is stored in `sessionStorage.proxy_session_id` (tab-specific).

3. **New-tab proxy inheritance (postMessage handshake)**:
   - `openWithProxy("/some/route")` opens `"/some/route?tabId=..."` and stores proxy context under that `tabId` in the opener tab’s `sessionStorage`.
   - The new tab asks the opener for context via `window.opener.postMessage(...)`.
   - Opener replies with proxy context; the new tab sets `sessionStorage.proxy_session_id` → proxy activates in that tab.

4. **Cross-tab sync (BroadcastChannel)**:
   - Any tab that logs out broadcasts `LOGOUT`, so all tabs log out.
   - Any tab that exits/clears proxy broadcasts `PROXY_CLEARED`, so all proxy tabs clear proxy mode.

## Project Structure

```
backend/
  src/
    index.js              # Express server setup
    routes/
      auth.js             # Login + /api/me (legacy proxy endpoints may remain)
      proxyLogin.js       # /api/proxy-login/* (start/status/exit)
      driver.js           # Driver routes (proxy-aware); blocks write actions in proxy mode
    middleware/
      proxy.js            # Proxy middleware (context switching)

frontend/
  app/
    contexts/
      ProxyContext.js     # Global proxy state management
    components/
      ProxyBanner.js      # Persistent proxy indicator banner
    proxy-entry/
      page.js             # Proxy session initialization
    (shell)/
      layout.js           # Shared logged-in layout + postMessage handshake
      dashboard/page.js   # Shared dashboard
      users/*             # Dummy users list + details
      policy/page.js      # Dummy policy list with “open in new tab”
    utils/
      api.js              # Adds Authorization + x-proxy-token when active
      openWithProxy.js    # New-tab helper for proxy inheritance
      broadcast.js        # BroadcastChannel singleton
    layout.js             # Root layout with ProxyProvider + ProxyBanner
```

## Security Notes

- **Do not activate proxy from shared storage**: `localStorage` is shared across tabs; proxy activation is strictly via `sessionStorage.proxy_session_id`.
- **Admin-only proxy usage**: Proxy middleware rejects non-admin attempts to use `x-proxy-token`.
- **No secrets in URLs**: New-tab inheritance uses `tabId` + `postMessage`, not token query params.

## Audit Logging

All proxy events are logged with:
- Event type (PROXY_STARTED, PROXY_ENDED, PROXY_DENIED)
- Admin ID and email
- Target user ID and email
- Session ID
- Timestamp
- Reason (if provided)
- Duration (for ended sessions)

Note: This POC stores audit events in-memory.

## Getting Started

### Backend

```bash
cd backend
npm install
npm run dev
```

Server runs on `http://localhost:4001`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:3000` (or whatever Next prints)

### Test Users

- **Admin**: `admin@test.com`
- **Driver 1**: `driver1@test.com` (ID: 101)
- **Driver 2**: `driver2@test.com` (ID: 102)

## API Endpoints

### Authentication

- `POST /api/auth/login` - Standard login

### Proxy Login (new endpoints)

- `POST /api/proxy-login/start` - Start proxy session (admin only)
- `GET /api/proxy-login/status` - Check proxy session status
- `POST /api/proxy-login/exit` - End proxy session

### Protected Routes

- `GET /api/me` - Get current user context (shows proxy state)

## UI Components

### Proxy Banner

Always visible when proxy mode is active:
- Orange banner at top of page
- Shows proxied user email and role
- Displays expiration countdown
- Exit button for manual termination

### NewTabLink / NewTabButton (enterprise pattern)

To ensure proxy mode inherits into any new tab consistently, use:
- `frontend/app/components/NewTabLink.js`
- `frontend/app/components/NewTabButton.js`

Rule: **Don’t** use `window.open()` or `target="_blank"` directly in app pages; use these components so `openWithProxy()` runs.

## Proxy Session Lifecycle

1. **Created**: Session initialized with 5-minute expiry
2. **Active**: Valid session, requests processed as proxy user
3. **Expired**: Time limit reached, session invalidated
4. **Exited**: Manually terminated by admin

## Error Handling

- **401 Unauthorized**: Invalid/expired proxy token → Auto-redirect to admin
- **403 Forbidden**: Admin trying to proxy into admin → Request denied
- **404 Not Found**: Target user doesn't exist
- **Network Errors**: Graceful fallback with user notification

## Testing the Flow

1. Login as admin (`admin@test.com`)
2. Go to `/dashboard` → Drivers
3. Start proxy for Driver 1
4. New tab opens showing driver context (proxy banner)
5. Notice the orange proxy banner at top
6. All requests are made as the driver user
7. Click "Exit Proxy" to return to admin context

## Implementation Notes

### Shared Storage Challenge

**Problem**: All tabs share localStorage and cookies

**Solution**: 
- Proxy token can be shared, but **proxy activation is tab-specific** via `sessionStorage.proxy_session_id`.
- `getApiHeaders()` only adds `x-proxy-token` if this tab has `sessionStorage.proxy_session_id`.

### Route Safety

**Problem**: Current route may not be accessible after proxy exit

**Solution**:
- Capture route before exit
- Check admin permissions
- Redirect to admin dashboard if needed

### Permission-Based Routing

Routes automatically match proxied user because:
- Same routing logic used
- Different permission context applied
- Backend switches `req.user` based on proxy token
- Frontend layout shows sidebar items based on effective role (admin always sees all items)

## Future Enhancements

- [ ] Proxy session extension
- [ ] Multiple concurrent proxy sessions
- [ ] Proxy session history
- [ ] Advanced audit filtering
- [ ] Proxy session notifications
- [ ] Role-based proxy restrictions

## License

MIT


