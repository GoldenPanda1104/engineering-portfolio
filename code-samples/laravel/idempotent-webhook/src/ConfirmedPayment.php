<?php

declare(strict_types=1);

namespace Sample;

final readonly class ConfirmedPayment
{
    public function __construct(
        public int $invoiceId,
        public int $amountCents,
        public bool $approved,
    ) {}
}
