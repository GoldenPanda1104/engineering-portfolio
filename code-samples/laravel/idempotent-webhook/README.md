# Idempotent payment webhook

Payment providers retry webhooks, sometimes deliver them twice, and expect a quick answer. This handler applies each payment once and never trusts the amount or status in the notification.

- The signature is checked against the raw body.
- The payment is confirmed with the gateway before anything is written. If the gateway cannot answer, the endpoint returns 503 so the provider retries.
- The event is recorded in the same transaction as its effect, so a failure leaves no trace that would block the retry.
- A mismatched amount is left for review instead of being accepted.

```bash
composer install && composer test
```

The tests use SQLite, so they verify the logic but not concurrent row locking.
