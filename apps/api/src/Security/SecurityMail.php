<?php

declare(strict_types=1);

namespace App\Security;

use Symfony\Component\Mime\Email;

/**
 * The mails that tell an account what happened to it: plain text, one sentence per line.
 */
final class SecurityMail
{
    public const string NEW_DEVICE = 'new_device';
    public const string PASSWORD_CHANGED = 'password_changed';
    public const string TWO_FACTOR_ON = 'two_factor_on';
    public const string TWO_FACTOR_OFF = 'two_factor_off';
    public const string EXTERNAL_LOGIN_ADDED = 'external_login_added';
    public const string EXTERNAL_LOGIN_REMOVED = 'external_login_removed';
    public const string DELETION_SCHEDULED = 'deletion_scheduled';
    public const string PAUSED = 'paused';
    public const string INACTIVE = 'inactive';

    private const array TEXTS = [
        'fr' => [
            self::NEW_DEVICE => ['Nouvelle connexion', "Depuis %s.\nPas vous ? Changez votre mot de passe."],
            self::PASSWORD_CHANGED => ['Mot de passe changé', 'Pas vous ? Réinitialisez-le sur %s.'],
            self::TWO_FACTOR_ON => ['Double authentification activée', 'Pas vous ? Contactez-nous sur %s.'],
            self::TWO_FACTOR_OFF => ['Double authentification coupée', 'Pas vous ? Changez votre mot de passe sur %s.'],
            self::EXTERNAL_LOGIN_ADDED => ['Connexion ajoutée', "%s ouvre maintenant votre compte.\nPas vous ? Retirez-le et changez votre mot de passe."],
            self::EXTERNAL_LOGIN_REMOVED => ['Connexion retirée', "%s n'ouvre plus votre compte.\nPas vous ? Changez votre mot de passe."],
            self::DELETION_SCHEDULED => ['Suppression prévue', "Compte supprimé le %s.\nSe connecter avant annule."],
            self::PAUSED => ['Compte mis en pause', "Vous ne l'utilisez plus.\nSe connecter sur %s le réveille."],
            self::INACTIVE => ['Compte inutilisé', "Supprimé le %s.\nSe connecter avant le garde."],
        ],
        'es' => [
            self::NEW_DEVICE => ['Nuevo inicio de sesión', "Desde %s.\n¿No has sido tú? Cambia tu contraseña."],
            self::PASSWORD_CHANGED => ['Contraseña cambiada', '¿No has sido tú? Restablécela en %s.'],
            self::TWO_FACTOR_ON => ['Doble autenticación activada', '¿No has sido tú? Contáctanos en %s.'],
            self::TWO_FACTOR_OFF => ['Doble autenticación desactivada', '¿No has sido tú? Cambia tu contraseña en %s.'],
            self::EXTERNAL_LOGIN_ADDED => ['Acceso añadido', "%s abre ahora tu cuenta.\n¿No has sido tú? Quítalo y cambia tu contraseña."],
            self::EXTERNAL_LOGIN_REMOVED => ['Acceso eliminado', "%s ya no abre tu cuenta.\n¿No has sido tú? Cambia tu contraseña."],
            self::DELETION_SCHEDULED => ['Eliminación prevista', "Cuenta eliminada el %s.\nIniciar sesión antes la cancela."],
            self::PAUSED => ['Cuenta en pausa', "Ya no la usas.\nIniciar sesión en %s la reactiva."],
            self::INACTIVE => ['Cuenta sin usar', "Eliminada el %s.\nIniciar sesión antes la conserva."],
        ],
        'it' => [
            self::NEW_DEVICE => ['Nuovo accesso', "Da %s.\nNon sei stato tu? Cambia la password."],
            self::PASSWORD_CHANGED => ['Password cambiata', 'Non sei stato tu? Reimpostala su %s.'],
            self::TWO_FACTOR_ON => ['Doppia autenticazione attivata', 'Non sei stato tu? Contattaci su %s.'],
            self::TWO_FACTOR_OFF => ['Doppia autenticazione disattivata', 'Non sei stato tu? Cambia la password su %s.'],
            self::EXTERNAL_LOGIN_ADDED => ['Accesso aggiunto', "%s ora apre il tuo account.\nNon sei stato tu? Rimuovilo e cambia la password."],
            self::EXTERNAL_LOGIN_REMOVED => ['Accesso rimosso', "%s non apre più il tuo account.\nNon sei stato tu? Cambia la password."],
            self::DELETION_SCHEDULED => ['Eliminazione prevista', "Account eliminato il %s.\nAccedere prima la annulla."],
            self::PAUSED => ['Account in pausa', "Non lo usi più.\nAccedere su %s lo riattiva."],
            self::INACTIVE => ['Account inutilizzato', "Eliminato il %s.\nAccedere prima lo conserva."],
        ],
        'en' => [
            self::NEW_DEVICE => ['New sign-in', "From %s.\nNot you? Change your password."],
            self::PASSWORD_CHANGED => ['Password changed', 'Not you? Reset it on %s.'],
            self::TWO_FACTOR_ON => ['Two-factor on', 'Not you? Contact us on %s.'],
            self::TWO_FACTOR_OFF => ['Two-factor off', 'Not you? Change your password on %s.'],
            self::EXTERNAL_LOGIN_ADDED => ['Sign-in added', "%s now opens your account.\nNot you? Remove it and change your password."],
            self::EXTERNAL_LOGIN_REMOVED => ['Sign-in removed', "%s no longer opens your account.\nNot you? Change your password."],
            self::DELETION_SCHEDULED => ['Deletion scheduled', "Account deleted on %s.\nLogging in before cancels it."],
            self::PAUSED => ['Account paused', "You no longer use it.\nLogging in on %s wakes it."],
            self::INACTIVE => ['Unused account', "Deleted on %s.\nLogging in before keeps it."],
        ],
    ];

    public static function build(string $type, string $from, string $to, string $value, string $language): Email
    {
        [$subject, $body] = (self::TEXTS[substr($language, 0, 2)] ?? self::TEXTS['en'])[$type];

        return (new Email())
            ->from($from)
            ->to($to)
            ->subject($subject)
            ->text(\sprintf($body, $value));
    }
}
