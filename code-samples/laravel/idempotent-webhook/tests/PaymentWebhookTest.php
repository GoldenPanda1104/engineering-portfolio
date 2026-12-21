<?php

declare(strict_types=1);

namespace Sample\Tests;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Testing\TestResponse;
use Orchestra\Testbench\TestCase;
use Sample\ConfirmedPayment;
use Sample\PaymentGateway;
use Sample\PaymentWebhookController;

final class PaymentWebhookTest extends TestCase
{
    private ?ConfirmedPayment $confirmed;

    protected function defineEnvironment($app): void
    {
        $app['config']->set('database.default', 'testing');
        $app['config']->set('services.gateway.secret', 'test-secret');
    }

    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('invoices', function (Blueprint $table): void {
            $table->id();
            $table->integer('amount_cents');
            $table->string('status');
        });
        Schema::create('webhook_events', function (Blueprint $table): void {
            $table->string('event_id')->primary();
            $table->timestamp('received_at');
        });
        DB::table('invoices')->insert(['id' => 1, 'amount_cents' => 5000, 'status' => 'open']);

        $this->confirmed = new ConfirmedPayment(invoiceId: 1, amountCents: 5000, approved: true);
        $this->app->bind(PaymentGateway::class, fn () => new class($this->confirmed) implements PaymentGateway
        {
            public function __construct(private readonly ?ConfirmedPayment $payment) {}

            public function find(string $paymentId): ?ConfirmedPayment
            {
                return $this->payment;
            }
        });
        Route::post('/webhook', PaymentWebhookController::class);
    }

    private function deliver(string $eventId = 'evt_1', ?string $signature = null): TestResponse
    {
        $body = json_encode(['id' => $eventId, 'payment_id' => 'pay_1'], JSON_THROW_ON_ERROR);

        return $this->call('POST', '/webhook', server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_SIGNATURE' => $signature ?? hash_hmac('sha256', $body, 'test-secret'),
        ], content: $body);
    }

    private function invoiceStatus(): string
    {
        return DB::table('invoices')->value('status');
    }

    public function test_a_confirmed_payment_settles_the_invoice(): void
    {
        $this->deliver()->assertOk()->assertJson(['result' => 'paid']);
        $this->assertSame('paid', $this->invoiceStatus());
    }

    public function test_a_repeated_event_is_applied_once(): void
    {
        $this->deliver();
        $this->deliver()->assertOk()->assertJson(['result' => 'duplicate']);
    }

    public function test_a_different_event_for_the_same_payment_does_not_settle_twice(): void
    {
        $this->deliver('evt_1');
        $this->deliver('evt_2')->assertOk()->assertJson(['result' => 'already_paid']);
    }

    public function test_an_invalid_signature_is_rejected(): void
    {
        $this->deliver(signature: 'wrong')->assertUnauthorized();
        $this->assertSame('open', $this->invoiceStatus());
    }

    public function test_an_unconfirmed_payment_asks_for_a_retry_and_records_nothing(): void
    {
        $this->confirmed = null;
        $this->deliver()->assertStatus(503);
        $this->assertSame(0, DB::table('webhook_events')->count());

        $this->confirmed = new ConfirmedPayment(1, 5000, true);
        $this->deliver()->assertJson(['result' => 'paid']);
    }

    public function test_a_different_amount_is_left_for_review(): void
    {
        $this->confirmed = new ConfirmedPayment(1, 100, true);
        $this->deliver()->assertJson(['result' => 'needs_review']);
        $this->assertSame('open', $this->invoiceStatus());
    }
}
