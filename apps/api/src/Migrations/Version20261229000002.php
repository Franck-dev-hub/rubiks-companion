<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261229000002 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Where each account saw a feature not built yet, and its answer, from the interest option';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE feature_interest (views INT NOT NULL, interested TINYINT DEFAULT NULL, answered_at DATETIME DEFAULT NULL, feature VARCHAR(60) NOT NULL, page VARCHAR(120) NOT NULL, user_id INT NOT NULL, INDEX IDX_15D3B558A76ED395 (user_id), CONSTRAINT FK_15D3B558A76ED395 FOREIGN KEY (user_id) REFERENCES app_user (id) ON DELETE CASCADE, PRIMARY KEY (user_id, feature, page)) DEFAULT CHARACTER SET utf8mb4 COLLATE `utf8mb4_nopad_bin`');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE feature_interest');
    }
}
