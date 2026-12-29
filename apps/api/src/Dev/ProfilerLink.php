<?php

declare(strict_types=1);

namespace App\Dev;

final class ProfilerLink implements DevLink
{
    public function label(): string
    {
        return 'Profiler';
    }

    public function path(): string
    {
        return '/_profiler/';
    }

    public function icon(): DevLinkIcon
    {
        return DevLinkIcon::Debug;
    }
}
