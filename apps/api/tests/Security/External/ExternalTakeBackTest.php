<?php

declare(strict_types=1);

namespace App\Tests\Security\External;

use App\Entity\UnprovenEmail;
use App\Security\External\ExternalIdentity;
use App\Security\External\ExternalLogins;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\Mime\Email;
use Symfony\Component\Mime\RawMessage;

// Someone else got into the account first: what its owner does by mail must leave them no way in.
final class ExternalTakeBackTest extends ExternalTestCase
{
    public function testAPasswordResetRemovesTheLoginLinkedWithTheStolenPassword(): void
    {
        $this->enter('thief', ['password' => self::PASSWORD]);
        self::assertSame(1, $this->logins());
        $this->client->getCookieJar()->clear();

        $this->reset();

        self::assertSame(0, $this->logins());
        self::assertStringContainsString("Fake no longer opens your account.\n", $this->texts());
        self::assertSame('link_needed', $this->enter('thief')['error'] ?? null);
    }

    // The accounts older than the mailed confirmation count as confirmed without a proof.
    public function testAnAddressNeverProvenLosesEveryWayInOfSomeoneElse(): void
    {
        $this->unproven();
        self::getContainer()->get(ExternalLogins::class)->add($this->account(), new ExternalIdentity('other', 'thief', null, 'Mallory'));

        $this->linkByMail();

        self::assertSame(['error' => 'invalid_credentials'], $this->logIn(self::PASSWORD));
        self::assertSame(1, $this->logins(), 'Only the one the owner just linked.');
        self::assertFalse($this->enter('owner')['hasPassword'] ?? null);
    }

    public function testAResetProvesTheAddress(): void
    {
        $this->unproven();
        $this->reset();

        $this->linkByMail();

        self::assertSame('ada', $this->logIn(self::NEW_PASSWORD)['username'] ?? null);
    }

    public function testANewAddressIsProvenByItsOwnLink(): void
    {
        $this->unproven();
        $this->signIn();
        $this->json('POST', '/api/auth/email/confirm', $this->askEmailChange('new@example.com'));
        self::assertResponseStatusCodeSame(204);
        $this->provider->email = 'new@example.com';

        $this->linkByMail();

        self::assertNotSame('', $this->account('new@example.com')->getPassword());
    }

    private function unproven(): void
    {
        $entityManager = self::getContainer()->get(EntityManagerInterface::class);
        $entityManager->persist(new UnprovenEmail($this->account()));
        $entityManager->flush();
    }

    private function reset(): void
    {
        $this->json('POST', '/api/auth/password/forgot', ['email' => self::EMAIL]);
        self::assertSame(1, preg_match('#https?://\S+/reset-password\S+#', $this->texts(), $match));
        $link = self::query($match[0]);
        $this->json('POST', '/api/auth/password/reset', ['expires' => (int) $link['expires'], 'password' => self::NEW_PASSWORD] + $link);
        self::assertResponseStatusCodeSame(204);
    }

    private function linkByMail(): void
    {
        $this->client->getCookieJar()->clear();
        $this->json('POST', '/api/auth/external/mail', ['ticket' => $this->travel('owner')['code']]);
        self::assertResponseStatusCodeSame(204);
        self::assertSame(1, preg_match('#https?://\S+/link-login\S+#', $this->texts(), $match));
        $this->json('POST', '/api/auth/external/mail/confirm', ['token' => self::query($match[0])['token']]);
        self::assertResponseStatusCodeSame(204);
    }

    /**
     * @return array<string, mixed>
     */
    private function logIn(string $password): array
    {
        return $this->json('POST', '/api/auth/login', ['login' => self::EMAIL, 'password' => $password]);
    }

    // Every mail of the last request.
    private function texts(): string
    {
        return implode("\n", array_map(static fn (RawMessage $mail): string => $mail instanceof Email ? (string) $mail->getTextBody() : '', self::getMailerMessages()));
    }
}
