import type { MockQuote } from '@/lib/mock/data';

export function parseMoneyToMinorUnits(value: string): bigint | null {
    const normalizedValue = value.trim();

    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(normalizedValue)) {
        return null;
    }

    const [wholeUnits, fraction = ''] = normalizedValue
        .replaceAll(',', '')
        .split('.');

    return BigInt(wholeUnits) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function parseQuantityToHundredths(value: string): bigint | null {
    const normalizedValue = value.trim();

    if (!/^\d+(?:\.\d{1,2})?$/.test(normalizedValue)) {
        return null;
    }

    const [wholeUnits, fraction = ''] = normalizedValue.split('.');

    return BigInt(wholeUnits) * 100n + BigInt(fraction.padEnd(2, '0'));
}

export function calculateRateAmount(
    quantity: string,
    rate: string,
): bigint | null {
    const quantityInHundredths = parseQuantityToHundredths(quantity);
    const rateInMinorUnits = parseMoneyToMinorUnits(rate);

    if (quantityInHundredths === null || rateInMinorUnits === null) {
        return null;
    }

    return (quantityInHundredths * rateInMinorUnits + 50n) / 100n;
}

export function calculateQuotationTotal(quote: MockQuote): bigint | null {
    const rateAmounts = quote.rates.map((item) =>
        calculateRateAmount(item.quantity, item.rate),
    );
    const expenseAmounts = quote.expenses.map((item) =>
        parseMoneyToMinorUnits(item.amount),
    );
    const taxAmount = parseMoneyToMinorUnits(quote.taxAmount);
    const amounts = [...rateAmounts, ...expenseAmounts, taxAmount];

    if (amounts.some((amount) => amount === null)) {
        return null;
    }

    const validAmounts = amounts.filter(
        (amount): amount is bigint => amount !== null,
    );

    return validAmounts.reduce((total, amount) => total + amount, 0n);
}

export function calculateInvoiceTotal(
    subtotal: string,
    taxAmount: string,
): bigint | null {
    const subtotalInMinorUnits = parseMoneyToMinorUnits(subtotal);
    const taxInMinorUnits = parseMoneyToMinorUnits(taxAmount);

    if (subtotalInMinorUnits === null || taxInMinorUnits === null) {
        return null;
    }

    return subtotalInMinorUnits + taxInMinorUnits;
}

export function formatMoneyAmount(
    amountInMinorUnits: bigint,
    currency: string,
): string {
    const wholeUnits = amountInMinorUnits / 100n;
    const fractionalUnits = (amountInMinorUnits % 100n)
        .toString()
        .padStart(2, '0');

    return `${currency} ${wholeUnits.toLocaleString('en-US')}.${fractionalUnits}`;
}

export function minorUnitsToAmount(amountInMinorUnits: bigint): string {
    const wholeUnits = amountInMinorUnits / 100n;
    const fractionalUnits = (amountInMinorUnits % 100n)
        .toString()
        .padStart(2, '0');

    return `${wholeUnits}.${fractionalUnits}`;
}
