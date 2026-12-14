<?php

declare(strict_types=1);

namespace tests;

use Castor\Attribute\AsTask;

use function Castor\io;

#[AsTask(name: 'phpunit', namespace: 'tests:backend', description: 'Run PHPUnit', aliases: ['phpunit'])]
function phpunit(): void
{
    io()->section('PHPUnit');
    // TestDox for humans, compact dots for CI logs.
    $options = \Runtime::Ci === \runtime() ? [] : ['--testdox'];
    \exec_in(\App::Backend, ['php', 'bin/phpunit', ...$options]);
}

#[AsTask(name: 'backend', description: 'Run the backend tests (PHPUnit)')]
function backend(): void
{
    phpunit();
}

#[AsTask(name: 'vitest', namespace: 'tests:frontend', description: 'Run the frontend unit tests (Vitest)')]
function vitest(): void
{
    io()->section('Vitest');
    \exec_in(\App::Frontend, ['pnpm', 'test']);
}

#[AsTask(name: 'frontend', description: 'Run the frontend tests (Vitest)')]
function frontend(): void
{
    vitest();
}

#[AsTask(name: 'all', description: 'Run every test suite')]
function all(): void
{
    backend();
    frontend();
}
