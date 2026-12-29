<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20260112000000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'The accounts whose email address was taken as confirmed without a proof, from the auth option';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE unproven_email (user_id INT NOT NULL, PRIMARY KEY (user_id))');
        $this->addSql('ALTER TABLE unproven_email ADD CONSTRAINT FK_F5D95549A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE NOT DEFERRABLE');
        // Version20260110000000 gave them their creation date. An account opened by a provider has it too, but the provider vouched for it.
        $this->addSql('INSERT INTO unproven_email (user_id) SELECT u.id FROM app_user u WHERE u.email_verified_at = u.created_at AND NOT EXISTS (SELECT 1 FROM external_login l WHERE l.user_id = u.id AND l.created_at = u.created_at)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE unproven_email DROP CONSTRAINT FK_F5D95549A76ED395');
        $this->addSql('DROP TABLE unproven_email');
    }
}
