<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Mime\Email;

final class MailCodeMail
{
    private const array TEXT = [
        'fr' => ['Votre code', "%s\nValable 10 minutes.\nPas vous ? Ne le donnez à personne."],
        'es' => ['Tu código', "%s\nVálido 10 minutos.\n¿No has sido tú? No se lo des a nadie."],
        'it' => ['Il tuo codice', "%s\nValido 10 minuti.\nNon sei stato tu? Non darlo a nessuno."],
        'en' => ['Your code', "%s\nValid for 10 minutes.\nNot you? Give it to no one."],
    ];

    public static function build(string $from, string $to, string $code, string $language): Email
    {
        [$subject, $body] = self::TEXT[substr($language, 0, 2)] ?? self::TEXT['en'];

        return (new Email())->from($from)->to($to)->subject($subject)->text(\sprintf($body, $code));
    }
}
