<?php

declare(strict_types=1);

namespace Sample;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class PaymentWebhookController
{
    public function __construct(private readonly PaymentGateway $gateway) {}

    public function __invoke(Request $request): JsonResponse
    {
        // Sign the bytes that arrived. Re-encoding parsed JSON can change them.
        $expected = hash_hmac('sha256', $request->getContent(), (string) config('services.gateway.secret'));

        if (! hash_equals($expected, (string) $request->header('X-Signature'))) {
            return response()->json(['error' => 'invalid_signature'], 401);
        }

        $event = $request->validate([
            'id' => ['required', 'string', 'max:100'],
            'payment_id' => ['required', 'string', 'max:100'],
        ]);

        // The notice only says that something happened. The gateway says what.
        // Asked before the transaction so no lock is held during a network call.
        $payment = $this->gateway->find($event['payment_id']);

        if ($payment === null) {
            return response()->json(['error' => 'unconfirmed'], 503);
        }

        $result = DB::transaction(function () use ($event, $payment): string {
            // The unique key decides which delivery wins. If anything below
            // throws, this row rolls back too and a retry can start clean.
            $isNew = DB::table('webhook_events')->insertOrIgnore([
                'event_id' => $event['id'],
                'received_at' => now(),
            ]);

            if ($isNew === 0) {
                return 'duplicate';
            }

            $invoice = DB::table('invoices')->where('id', $payment->invoiceId)->lockForUpdate()->first();

            if ($invoice === null || ! $payment->approved || $invoice->amount_cents !== $payment->amountCents) {
                return 'needs_review';
            }

            if ($invoice->status === 'paid') {
                return 'already_paid';
            }

            DB::table('invoices')->where('id', $invoice->id)->update(['status' => 'paid']);

            return 'paid';
        });

        return response()->json(['result' => $result]);
    }
}
