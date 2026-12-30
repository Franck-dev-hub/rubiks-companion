<?php

declare(strict_types=1);

namespace App\Tests\Mail;

use App\Admin\Alert\Alert;
use App\Admin\Alert\Alerts;
use Psr\EventDispatcher\EventDispatcherInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\Mailer\Transport;
use Symfony\Component\Mime\Email;

final class MailFailuresTest extends KernelTestCase
{
    public function testAFailedMailRaisesAnAlertThatTheNextSentMailClears(): void
    {
        $this->send('null://null');
        self::assertNull($this->alert());

        $this->send('smtp://127.0.0.1:1');
        $this->send('smtp://127.0.0.1:1');
        $alert = $this->alert();
        self::assertNotNull($alert);
        self::assertSame('admin_health', $alert->route);
        self::assertStringStartsWith('2, last on '.(new \DateTimeImmutable())->format('d/m/Y'), $alert->value);

        $this->send('null://null');
        self::assertNull($this->alert());
    }

    private function send(string $dsn): void
    {
        $transport = Transport::fromDsn($dsn, self::getContainer()->get(EventDispatcherInterface::class));
        $email = new Email()->from('contact@example.com')->to('ada@example.com')->subject('Hello')->text('Hello');
        try {
            $transport->send($email);
        } catch (TransportExceptionInterface) {
        }
    }

    private function alert(): ?Alert
    {
        return array_find(self::getContainer()->get(Alerts::class)->all(fast: true), static fn (Alert $alert): bool => 'Mail failures' === $alert->label);
    }
}
