<?php

declare(strict_types=1);

namespace App\Mail;

use Psr\Cache\CacheItemPoolInterface;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\Mailer\Event\FailedMessageEvent;
use Symfony\Component\Mailer\Event\SentMessageEvent;

// Counts the mails the transport failed to send since the last one it sent.
final readonly class MailFailures
{
    private const string KEY = 'mail.failures';

    public function __construct(private CacheItemPoolInterface $cache)
    {
    }

    #[AsEventListener(FailedMessageEvent::class)]
    public function onFailure(): void
    {
        $item = $this->cache->getItem(self::KEY);
        $count = ($this->last()['count'] ?? 0) + 1;
        $this->cache->save($item->set(['count' => $count, 'last' => (new \DateTimeImmutable())->format('d/m/Y H:i')]));
    }

    #[AsEventListener(SentMessageEvent::class)]
    public function onSent(): void
    {
        $this->cache->deleteItem(self::KEY);
    }

    /**
     * @return array{count: int, last: string}|null
     */
    public function last(): ?array
    {
        $failures = $this->cache->getItem(self::KEY)->get();

        return \is_array($failures) && \is_int($failures['count'] ?? null) && \is_string($failures['last'] ?? null)
            ? ['count' => $failures['count'], 'last' => $failures['last']]
            : null;
    }
}
