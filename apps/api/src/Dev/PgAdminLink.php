<?php

declare(strict_types=1);

namespace App\Dev;

final class PgAdminLink implements DevLink
{
    public function label(): string
    {
        return 'pgAdmin';
    }

    public function path(): string
    {
        return '/_dev/pgadmin/';
    }

    public function icon(): DevLinkIcon
    {
        return DevLinkIcon::Database;
    }
}
