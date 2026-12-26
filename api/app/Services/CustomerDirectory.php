<?php

namespace App\Services;

use App\Models\Customer;

/** Finds a customer by their 10-digit phone, adding them when they're new and a name is given. */
class CustomerDirectory
{
    public static function forPhone(?string $phone, ?string $name): ?Customer
    {
        if (! $phone) {
            return null;
        }
        $customer = Customer::where('phone', $phone)->first();
        if (! $customer && $name) {
            $customer = Customer::firstOrCreate(['phone' => $phone], ['name' => $name]);
        }

        return $customer;
    }
}
