<?php

declare(strict_types=1);

namespace Sample\Tests;

use Sample\ConfirmedPayment;
use Sample\PaymentGateway;

final class FakeGateway implements PaymentGateway
{
    public function __construct(public ?ConfirmedPayment $payment) {}

    public function find(string $paymentId): ?ConfirmedPayment
    {
        return $this->payment;
    }
}
