<?php

declare(strict_types=1);

namespace App\Tests\Security;

use OTPHP\TOTP;
use Symfony\Component\Clock\NativeClock;

final class TwoFactorEnrolTest extends AccountTestCase
{
    public function testAnOpenSessionCannotTurnItOnWithoutThePassword(): void
    {
        $this->client->loginUser($this->user);

        self::assertSame(['error' => 'invalid_password'], $this->json('POST', '/api/auth/two-factor/start'));
        self::assertSame(['error' => 'invalid_password'], $this->json('POST', '/api/auth/two-factor/start', ['password' => 'wrong']));
        self::assertResponseStatusCodeSame(400);
    }

    public function testTurningItOnEndsTheOtherSessionsAndMailsTheOwner(): void
    {
        $login = ['login' => 'ada', 'password' => self::PASSWORD];
        $token = $this->json('POST', '/api/auth/token', $login)['token'];
        self::assertIsString($token);
        $this->json('POST', '/api/auth/login', $login);

        $answer = $this->enrol();

        self::assertArrayNotHasKey('token', $answer);
        self::assertStringContainsString('Two-factor on', implode('', array_map(static fn ($mail): string => $mail->toString(), self::getMailerMessages())));
        $this->json('GET', '/api/auth/me');
        self::assertResponseIsSuccessful();
        $this->client->getCookieJar()->clear();
        $this->json('GET', '/api/auth/me', server: ['HTTP_AUTHORIZATION' => 'Bearer '.$token]);
        self::assertResponseStatusCodeSame(401);
    }

    public function testAnAppGetsANewTokenAndABrowserOpenElsewhereIsSignedOut(): void
    {
        $login = ['login' => 'ada', 'password' => self::PASSWORD];
        $this->json('POST', '/api/auth/login', $login);
        $browser = $this->client->getCookieJar()->all();
        $this->client->getCookieJar()->clear();
        $token = $this->json('POST', '/api/auth/token', $login)['token'];
        self::assertIsString($token);

        $new = $this->enrol(['HTTP_AUTHORIZATION' => 'Bearer '.$token])['token'] ?? null;

        self::assertIsString($new);
        foreach ([$token => 401, $new => 200] as $bearer => $status) {
            $this->json('GET', '/api/auth/me', server: ['HTTP_AUTHORIZATION' => 'Bearer '.$bearer]);
            self::assertResponseStatusCodeSame($status);
        }
        foreach ($browser as $cookie) {
            $this->client->getCookieJar()->set($cookie);
        }
        $this->json('GET', '/api/auth/me');
        self::assertResponseStatusCodeSame(401);
    }

    /**
     * @param array<string, string> $server
     *
     * @return array<string, mixed>
     */
    private function enrol(array $server = []): array
    {
        $secret = $this->json('POST', '/api/auth/two-factor/start', ['password' => self::PASSWORD], $server)['secret'];
        self::assertIsString($secret);
        self::assertNotSame('', $secret);
        $answer = $this->json('POST', '/api/auth/two-factor/confirm', ['code' => TOTP::createFromSecret($secret, new NativeClock())->now()], $server);
        self::assertResponseIsSuccessful();

        return $answer;
    }
}
