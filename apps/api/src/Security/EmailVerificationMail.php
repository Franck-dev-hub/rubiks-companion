<?php

declare(strict_types=1);

namespace App\Security;

use App\Entity\User;
use Symfony\Component\Mime\Email;

final class EmailVerificationMail
{
    private const array TEXT = [
        'fr' => [
            'subject' => 'Confirmer votre adresse',
            'body' => "Compte : %s\nOuvrez ce lien dans les 24 heures :\n%s\n\nNe confirmez rien si vous n'avez pas créé ce compte.",
        ],
        'es' => [
            'subject' => 'Confirmar tu dirección',
            'body' => "Cuenta: %s\nAbre este enlace antes de 24 horas:\n%s\n\nNo confirmes nada si no has creado esta cuenta.",
        ],
        'it' => [
            'subject' => 'Confermare il tuo indirizzo',
            'body' => "Account: %s\nApri questo link entro 24 ore:\n%s\n\nNon confermare nulla se non hai creato questo account.",
        ],
        'en' => [
            'subject' => 'Confirm your email',
            'body' => "Account: %s\nOpen this link within 24 hours:\n%s\n\nConfirm nothing if you did not create this account.",
        ],
    ];

    public static function build(string $from, User $user, string $link, string $language): Email
    {
        $text = self::TEXT[substr($language, 0, 2)] ?? self::TEXT['en'];

        return (new Email())
            ->from($from)
            ->to($user->getEmail())
            ->subject($text['subject'])
            ->text(\sprintf($text['body'], $user->getUsername(), $link));
    }
}
