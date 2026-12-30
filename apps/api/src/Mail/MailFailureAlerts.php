<?php

declare(strict_types=1);

namespace App\Mail;

use App\Admin\Alert\Alert;
use App\Admin\Alert\AlertSource;

final readonly class MailFailureAlerts implements AlertSource
{
    public function __construct(private MailFailures $failures)
    {
    }

    public function alerts(bool $fast): iterable
    {
        $failures = $this->failures->last();
        if (null !== $failures) {
            yield new Alert('Mail failures', \sprintf('%d, last on %s', $failures['count'], $failures['last']), 'admin_health');
        }
    }
}
