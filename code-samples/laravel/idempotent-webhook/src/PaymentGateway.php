<?php

declare(strict_types=1);

namespace Sample;

interface PaymentGateway
{
    /** Returns null when the gateway cannot confirm the payment right now. */
    public function find(string $paymentId): ?ConfirmedPayment;
}
