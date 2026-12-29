<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260110000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'When each account proved its email address, from the auth option';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user ADD email_verified_at TIMESTAMP(0) WITHOUT TIME ZONE DEFAULT NULL');
        // Left null, the accounts already there could not log in, and the purge would delete them.
        $this->addSql('UPDATE app_user SET email_verified_at = created_at');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE app_user DROP email_verified_at');
    }
}
