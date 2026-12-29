<?php

declare(strict_types=1);

namespace App\Tests\Security;

use App\Security\External\ExternalProviderFailed;
use App\Security\External\ExternalProviders;
use App\Security\External\GoogleProvider;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\HttpClient\Exception\TransportException;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

// Google is never called: each answer here is made up.
final class GoogleProviderTest extends WebTestCase
{
    private const string BACK = 'https://app.example/api/auth/external/google/callback';
    private const array CLAIMS = [
        'iss' => 'https://accounts.google.com',
        'aud' => 'client-id',
        'exp' => 1_800_000_060,
        'nonce' => 'the-nonce',
        'sub' => '1122334455',
        'email' => 'ada@example.com',
        'email_verified' => true,
    ];

    public function testItAsksGoogleForTheAddressOnlyWithEveryCheckOn(): void
    {
        $url = $this->google()->authorizationUrl(self::BACK, 'the-state', 'the-nonce', 'the-challenge');
        parse_str((string) parse_url($url, \PHP_URL_QUERY), $query);

        self::assertStringStartsWith('https://accounts.google.com/o/oauth2/v2/auth?', $url);
        self::assertSame([
            'client_id' => 'client-id',
            'redirect_uri' => self::BACK,
            'response_type' => 'code',
            'scope' => 'openid email',
            'state' => 'the-state',
            'nonce' => 'the-nonce',
            'code_challenge' => 'the-challenge',
            'code_challenge_method' => 'S256',
            'prompt' => 'select_account',
        ], $query);
    }

    public function testItTradesTheCodeForTheSubjectAndTheAddress(): void
    {
        $answer = new MockResponse(self::answer());
        $identity = $this->google($answer)->identify('the-code', self::BACK, 'the-nonce', 'the-verifier');

        self::assertSame(['google', '1122334455', 'ada@example.com', 'ada@example.com'], [$identity->provider, $identity->subject, $identity->verifiedEmail, $identity->name]);
        self::assertSame(['POST', 'https://oauth2.googleapis.com/token'], [$answer->getRequestMethod(), $answer->getRequestUrl()]);
        $options = $answer->getRequestOptions();
        self::assertEquals([10, 15, 0], [$options['timeout'], $options['max_duration'], $options['max_redirects']], 'It neither waits forever nor follows a redirect.');
        parse_str((string) $options['body'], $sent);
        self::assertSame(['authorization_code', 'the-code', 'client-id', 'client-secret', self::BACK, 'the-verifier'], array_values($sent));
    }

    public function testAnAddressGoogleDidNotVerifyIsNotTakenAsOne(): void
    {
        foreach ([false, 'true', null] as $verified) {
            $identity = $this->google(new MockResponse(self::answer(['email_verified' => $verified])))->identify('the-code', self::BACK, 'the-nonce', 'the-verifier');

            self::assertNull($identity->verifiedEmail);
        }
    }

    /**
     * @param array<string, mixed> $claims
     */
    #[DataProvider('wrongClaims')]
    public function testAWrongIdTokenIsRefused(array $claims): void
    {
        $this->expectException(ExternalProviderFailed::class);

        $this->google(new MockResponse(self::answer($claims)))->identify('the-code', self::BACK, 'the-nonce', 'the-verifier');
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function wrongClaims(): iterable
    {
        yield 'another issuer' => [['iss' => 'https://accounts.example']];
        yield 'another app' => [['aud' => 'other-client']];
        yield 'expired' => [['exp' => 1_800_000_000]];
        yield 'no expiry' => [['exp' => null]];
        yield 'another nonce' => [['nonce' => 'replayed']];
        yield 'no nonce' => [['nonce' => null]];
        yield 'no subject' => [['sub' => '']];
        yield 'a subject longer than its column' => [['sub' => str_repeat('1', 256)]];
    }

    public function testASubjectMayFillItsColumn(): void
    {
        $subject = str_repeat('1', 255);

        self::assertSame($subject, $this->google(new MockResponse(self::answer(['sub' => $subject])))->identify('the-code', self::BACK, 'the-nonce', 'the-verifier')->subject);
    }

    public function testItSaysWhyGoogleRefused(): void
    {
        $this->expectExceptionObject(new ExternalProviderFailed('Google refused the code: 400 invalid_grant.'));

        $this->google(new MockResponse('{"error": "invalid_grant"}', ['http_code' => 400]))->identify('the-code', self::BACK, 'the-nonce', 'the-verifier');
    }

    #[DataProvider('failures')]
    public function testAFailureOfGoogleIsReported(MockResponse|TransportException $answer): void
    {
        $this->expectException(ExternalProviderFailed::class);

        $this->google($answer)->identify('the-code', self::BACK, 'the-nonce', 'the-verifier');
    }

    /**
     * @return iterable<string, array{MockResponse|TransportException}>
     */
    public static function failures(): iterable
    {
        yield 'code refused' => [new MockResponse('{"error": "invalid_grant"}', ['http_code' => 400])];
        yield 'not JSON' => [new MockResponse('<html>')];
        yield 'no ID token' => [new MockResponse('{"access_token": "x"}')];
        yield 'unreadable ID token' => [new MockResponse('{"id_token": "x"}')];
        yield 'no network' => [new TransportException('No route.')];
    }

    // The keys come from the environment: none, no button.
    public function testItIsOffWithoutItsTwoKeys(): void
    {
        foreach ([['', ''], ['client-id', ''], ['', 'client-secret'], ['client-id', 'client-secret']] as [$id, $secret]) {
            self::ensureKernelShutdown();
            $client = self::createClient();
            $google = new GoogleProvider(new MockHttpClient([]), new MockClock(), $id, $secret);
            self::getContainer()->set(ExternalProviders::class, new ExternalProviders([$google]));
            $client->request('GET', '/api/auth/external');

            self::assertSame('' !== $id && '' !== $secret ? '["google"]' : '[]', $client->getResponse()->getContent());
        }
    }

    private function google(MockResponse|TransportException|null $answer = null): GoogleProvider
    {
        $http = new MockHttpClient(static fn (): MockResponse => $answer instanceof TransportException ? throw $answer : $answer ?? self::fail('Nothing to call.'));

        return new GoogleProvider($http, new MockClock('@1800000000'), 'client-id', 'client-secret');
    }

    /**
     * @param array<string, mixed> $claims
     */
    private static function answer(array $claims = []): string
    {
        $payload = rtrim(strtr(base64_encode(json_encode($claims + self::CLAIMS, \JSON_THROW_ON_ERROR)), '+/', '-_'), '=');

        return json_encode(['access_token' => 'unused', 'id_token' => 'header.'.$payload.'.signature'], \JSON_THROW_ON_ERROR);
    }
}
