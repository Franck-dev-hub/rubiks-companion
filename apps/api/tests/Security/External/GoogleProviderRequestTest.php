<?php

declare(strict_types=1);

namespace App\Tests\Security\External;

use App\Security\External\ExternalProviderFailed;
use App\Security\External\GoogleProvider;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Clock\MockClock;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;

// What the base's GoogleProviderTest leaves unchecked, and mutation testing asks for.
final class GoogleProviderRequestTest extends TestCase
{
    public function testItSendsTheUserToGoogle(): void
    {
        $url = $this->google(new MockResponse())->authorizationUrl('https://app.example/back', 'state', 'nonce', 'challenge');

        self::assertStringStartsWith('https://accounts.google.com/o/oauth2/v2/auth?', $url);
    }

    public function testItNeitherWaitsForeverNorFollowsARedirect(): void
    {
        $answer = new MockResponse(self::answer('1122334455'));

        $this->google($answer)->identify('code', 'https://app.example/back', 'nonce', 'verifier');

        $options = $answer->getRequestOptions();
        self::assertEquals([10, 15, 0], [$options['timeout'], $options['max_duration'], $options['max_redirects']]);
    }

    public function testItReportsTheReasonGoogleGives(): void
    {
        $this->expectExceptionObject(new ExternalProviderFailed('Google refused the code: 400 invalid_grant.'));

        $this->google(new MockResponse('{"error": "invalid_grant"}', ['http_code' => 400]))->identify('code', 'https://app.example/back', 'nonce', 'verifier');
    }

    #[DataProvider('subjectLengths')]
    public function testASubjectFitsItsColumn(int $length, bool $accepted): void
    {
        if (!$accepted) {
            $this->expectException(ExternalProviderFailed::class);
        }
        $subject = str_repeat('1', $length);

        $identity = $this->google(new MockResponse(self::answer($subject)))->identify('code', 'https://app.example/back', 'nonce', 'verifier');

        self::assertSame($subject, $identity->subject);
    }

    /**
     * @return iterable<string, array{int, bool}>
     */
    public static function subjectLengths(): iterable
    {
        yield 'as long as the column' => [255, true];
        yield 'one character too long' => [256, false];
    }

    private function google(MockResponse $answer): GoogleProvider
    {
        return new GoogleProvider(new MockHttpClient($answer), new MockClock('@1800000000'), 'client-id', 'client-secret');
    }

    private static function answer(string $subject): string
    {
        $claims = json_encode([
            'iss' => 'https://accounts.google.com',
            'aud' => 'client-id',
            'exp' => 1_800_000_060,
            'nonce' => 'nonce',
            'sub' => $subject,
        ], \JSON_THROW_ON_ERROR);

        return json_encode(['id_token' => 'header.'.base64_encode($claims).'.signature'], \JSON_THROW_ON_ERROR);
    }
}
