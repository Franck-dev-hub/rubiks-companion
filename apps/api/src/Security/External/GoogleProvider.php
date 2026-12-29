<?php

declare(strict_types=1);

namespace App\Security\External;

use Psr\Clock\ClockInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Contracts\HttpClient\Exception\ExceptionInterface;
use Symfony\Contracts\HttpClient\HttpClientInterface;

// https://developers.google.com/identity/openid-connect/openid-connect
final readonly class GoogleProvider implements ExternalProvider
{
    private const string AUTHORIZATION = 'https://accounts.google.com/o/oauth2/v2/auth';
    private const string TOKEN = 'https://oauth2.googleapis.com/token';
    private const array ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

    public function __construct(
        private HttpClientInterface $http,
        private ClockInterface $clock,
        #[Autowire(env: 'GOOGLE_CLIENT_ID')] private string $clientId,
        #[Autowire(env: 'GOOGLE_CLIENT_SECRET')] #[\SensitiveParameter] private string $clientSecret,
    ) {
    }

    public function name(): string
    {
        return 'google';
    }

    public function label(): string
    {
        return 'Google';
    }

    public function isOn(): bool
    {
        return '' !== $this->clientId && '' !== $this->clientSecret;
    }

    public function authorizationUrl(string $redirectUri, string $state, string $nonce, string $challenge): string
    {
        return self::AUTHORIZATION.'?'.http_build_query([
            'client_id' => $this->clientId,
            'redirect_uri' => $redirectUri,
            'response_type' => 'code',
            // No "profile": the name and the photo are of no use here.
            'scope' => 'openid email',
            'state' => $state,
            'nonce' => $nonce,
            'code_challenge' => $challenge,
            'code_challenge_method' => 'S256',
            // On a shared computer, the last Google account must not be taken without asking.
            'prompt' => 'select_account',
        ]);
    }

    public function identify(string $code, string $redirectUri, string $nonce, string $verifier): ExternalIdentity
    {
        try {
            $response = $this->http->request('POST', self::TOKEN, ['timeout' => 10, 'max_duration' => 15, 'max_redirects' => 0, 'body' => [
                'grant_type' => 'authorization_code',
                'code' => $code,
                'client_id' => $this->clientId,
                'client_secret' => $this->clientSecret,
                'redirect_uri' => $redirectUri,
                'code_verifier' => $verifier,
            ]]);
            $status = $response->getStatusCode();
            $answer = $response->toArray(false);
        } catch (ExceptionInterface $exception) {
            throw new ExternalProviderFailed('Google did not answer.', previous: $exception);
        }
        $token = $answer['id_token'] ?? null;
        if (200 !== $status || !\is_string($token)) {
            throw new ExternalProviderFailed(\sprintf('Google refused the code: %d %s.', $status, \is_string($answer['error'] ?? null) ? $answer['error'] : 'without an ID token'));
        }

        return $this->identity(self::claims($token), $nonce);
    }

    /**
     * @param array<mixed> $claims
     */
    private function identity(array $claims, string $nonce): ExternalIdentity
    {
        $subject = $claims['sub'] ?? null;
        $refused = match (true) {
            !\in_array($claims['iss'] ?? null, self::ISSUERS, true) => 'iss',
            ($claims['aud'] ?? null) !== $this->clientId => 'aud',
            !\is_int($claims['exp'] ?? null) || $claims['exp'] <= $this->clock->now()->getTimestamp() => 'exp',
            !\is_string($claims['nonce'] ?? null) || !hash_equals($nonce, $claims['nonce']) => 'nonce',
            !\is_string($subject) || '' === $subject || \strlen($subject) > 255 => 'sub',
            default => null,
        };
        if (null !== $refused) {
            throw new ExternalProviderFailed(\sprintf('The ID token of Google has a wrong "%s".', $refused));
        }
        $email = \is_string($claims['email'] ?? null) ? $claims['email'] : null;

        return new ExternalIdentity($this->name(), $subject, true === ($claims['email_verified'] ?? null) ? $email : null, $email ?? $this->label());
    }

    /**
     * Unsigned for us: it comes straight from Google over HTTPS, and its guide then asks no check.
     *
     * @return array<mixed>
     */
    private static function claims(string $token): array
    {
        $payload = explode('.', $token)[1] ?? '';
        $claims = json_decode((string) base64_decode(strtr($payload, '-_', '+/'), true), true);

        return \is_array($claims) ? $claims : [];
    }
}
