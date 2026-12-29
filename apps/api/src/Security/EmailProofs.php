<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\UnprovenEmail;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;

// Who really opened a mail sent to the address of their account. The caller flushes.
final readonly class EmailProofs
{
    public function __construct(private EntityManagerInterface $entityManager)
    {
    }

    public function has(User $user): bool
    {
        return $user->isEmailVerified() && !$this->mark($user) instanceof UnprovenEmail;
    }

    public function record(User $user): void
    {
        $user->verifyEmail();
        $mark = $this->mark($user);
        if ($mark instanceof UnprovenEmail) {
            $this->entityManager->remove($mark);
        }
    }

    private function mark(User $user): ?UnprovenEmail
    {
        return $this->entityManager->find(UnprovenEmail::class, $user);
    }
}
