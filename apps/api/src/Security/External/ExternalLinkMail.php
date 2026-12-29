<?php

declare(strict_types=1);

namespace App\Security\External;

use App\Entity\User;
use Symfony\Component\Mime\Email;

final class ExternalLinkMail
{
    private const array TEXT = [
        'fr' => [
            'subject' => 'Relier %s à votre compte',
            'body' => "Compte : %s\nOuvrez ce lien dans l'heure :\n%s\n\nCe n'est pas vous ? Ignorez ce mail.",
        ],
        'es' => [
            'subject' => 'Vincular %s a tu cuenta',
            'body' => "Cuenta: %s\nAbre este enlace antes de una hora:\n%s\n\n¿No has sido tú? Ignora este correo.",
        ],
        'it' => [
            'subject' => 'Collegare %s al tuo account',
            'body' => "Account: %s\nApri questo link entro un'ora:\n%s\n\nNon sei stato tu? Ignora questa e-mail.",
        ],
        'en' => [
            'subject' => 'Link %s to your account',
            'body' => "Account: %s\nOpen this link within an hour:\n%s\n\nNot you? Ignore this email.",
        ],
    ];

    public static function build(string $from, User $user, string $provider, string $link, string $language): Email
    {
        $text = self::TEXT[substr($language, 0, 2)] ?? self::TEXT['en'];

        return (new Email())
            ->from($from)
            ->to($user->getEmail())
            ->subject(\sprintf($text['subject'], $provider))
            ->text(\sprintf($text['body'], $user->getUsername(), $link));
    }
}
