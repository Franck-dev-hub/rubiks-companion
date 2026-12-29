<?php

declare(strict_types=1);

namespace App\Entity;

use Doctrine\ORM\Mapping as ORM;

// An account older than the mailed confirmation: it counts as confirmed, though no one proved its address.
#[ORM\Entity]
#[ORM\Table(name: 'unproven_email')]
class UnprovenEmail
{
    public function __construct(
        #[ORM\Id]
        #[ORM\OneToOne]
        #[ORM\JoinColumn(onDelete: 'CASCADE')]
        private User $user,
    ) {
    }

    public function getUser(): User
    {
        return $this->user;
    }
}
