<?php

namespace App\Http\Controllers\Admin\Concerns;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

/** Reports: read ?from=YYYY-MM-DD&to=YYYY-MM-DD as whole shop days (shop time zone), at most a year long. */
trait ShopDaySpan
{
    /** @return array{0: Carbon, 1: Carbon} start of the first day, and start of the day after the last (shop time) */
    protected function shopDaySpan(Request $request): array
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        $tz = config('app.shop_timezone');
        $from = Carbon::createFromFormat('Y-m-d', $data['from'], $tz)->startOfDay();
        $to = Carbon::createFromFormat('Y-m-d', $data['to'], $tz)->startOfDay();
        if ($from->diffInDays($to) + 1 > 366) {
            throw ValidationException::withMessages(['to' => 'Pick a range of at most 366 days.']);
        }

        return [$from, $to->addDay()];
    }
}
