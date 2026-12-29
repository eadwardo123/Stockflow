# Midtrans billing setup

Set these variables in the server environment (do not commit live keys):

```env
MIDTRANS_SERVER_KEY=your-server-key
MIDTRANS_CLIENT_KEY=your-client-key
MIDTRANS_MONTHLY_AMOUNT_IDR=your-monthly-price-in-rupiah
MIDTRANS_IS_PRODUCTION=false
```

Use the sandbox keys and `false` while testing. Change `MIDTRANS_IS_PRODUCTION`
to `true` only when using live keys. The monthly amount must be a positive,
whole number in IDR.

Configure the Midtrans payment notification URL as:

```text
https://your-domain.example/api/webhooks/midtrans
```

The checkout uses secure credit-card payment with card saving enabled. After a
valid successful-payment notification, the server creates a monthly Midtrans
subscription from the saved card token. Workspace subscription activation is
server-side; a browser redirect alone never grants access.

The checkout is initiated from **Workspace settings** by the workspace owner.

## Launch verification

Before switching to live credentials:

1. Complete a sandbox checkout with a test workspace.
2. Confirm Midtrans can reach the notification URL and that a valid successful
   notification activates the workspace and creates the recurring subscription.
3. Test a denied or expired payment and confirm it does not activate the workspace.
4. Configure the live notification URL with your production HTTPS domain, then
   use only live credentials with `MIDTRANS_IS_PRODUCTION=true`.

Do not treat the browser checkout redirect as proof of payment. The app grants
access only after it verifies and processes the server notification.
