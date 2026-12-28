<?php

declare(strict_types=1);

namespace App\Admin\Menu;

use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;

// After BaseMenu: the item joins its Accounts group, under Users.
#[AsTaggedItem(priority: 90)]
final readonly class InterestMenu implements MenuSource
{
    public function items(): iterable
    {
        yield MenuItem::page('Accounts', 'Feature interest', 'heart', 'admin_interest');
    }
}
