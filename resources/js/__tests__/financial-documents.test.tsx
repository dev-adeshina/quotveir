import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import InvoiceWorkspace, { validateInvoice } from '@/pages/prototype/invoices';
import QuotationWorkspace, {
    validateQuotation,
} from '@/pages/prototype/quotations';
import {
    calculateInvoiceTotal,
    calculateRateAmount,
    calculateQuotationTotal,
    formatMoneyAmount,
    minorUnitsToAmount,
    parseMoneyToMinorUnits,
} from '@/lib/mock/document-amounts';
import {
    createMockInvoice,
    getMockQuote,
    markMockQuoteSent,
    mockInvoices,
    mockQuotes,
    replaceMockQuote,
    resetMockInvoices,
    resetMockQuotes,
    updateMockQuoteDraft,
    type MockInvoice,
} from '@/lib/mock/data';

const inertiaState = vi.hoisted(() => ({
    url: '/provider/quotations',
    visit: vi.fn(),
}));

vi.mock('@inertiajs/react', async () => {
    const React = await import('react');

    return {
        Link: ({
            href,
            children,
            ...props
        }: {
            href: string;
            children: React.ReactNode;
            [key: string]: unknown;
        }) => React.createElement('a', { href, ...props }, children),
        router: { visit: inertiaState.visit },
        usePage: () => ({ url: inertiaState.url }),
    };
});

beforeEach(() => {
    resetMockQuotes();
    resetMockInvoices();
    inertiaState.visit.mockReset();
});

afterEach(() => {
    resetMockQuotes();
    resetMockInvoices();
});

describe('quotation workspaces', () => {
    it('lists draft, sent, accepted, and replaced versions with navigation', () => {
        inertiaState.url = '/provider/quotations';
        const markup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        expect(markup).toContain('Q-1042');
        expect(markup).toContain('Sent');
        expect(markup).toContain('Accepted');
        expect(markup).toContain('Replaced');
        expect(markup).toContain('Create quotation');
        expect(markup).toContain('href="/provider/quotations?document=Q-1040"');
    });

    it('renders every specified quotation field in the draft editor', () => {
        inertiaState.url = '/provider/quotations?view=edit&document=Q-1044';
        const markup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        for (const label of [
            'Service description',
            'Scope',
            'Exclusions',
            'Assumptions',
            'Estimated duration',
            'Quantity',
            'Rate unit',
            'Expenses',
            'Manual tax amount',
            'Valid until',
            'Payment terms',
            'Invoice triggers',
            'Payment dependencies',
            'Document currency',
        ]) {
            expect(markup).toContain(label);
        }

        expect(markup).toContain('USD');
        expect(markup).toContain('One currency per service document.');
    });

    it('keeps sent quotations immutable and explains replacement eligibility', () => {
        inertiaState.url = '/provider/quotations?document=Q-1042';
        const sentMarkup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        expect(sentMarkup).toContain('This sent version is read-only');
        expect(sentMarkup).toContain('Create linked replacement draft');
        expect(sentMarkup).toContain('Preview quotation');
        expect(sentMarkup).not.toContain('Edit draft');

        inertiaState.url = '/provider/quotations?document=Q-1041';
        const acceptedMarkup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        expect(acceptedMarkup).toContain(
            'This accepted version is preserved and cannot be replaced.',
        );
        expect(acceptedMarkup).not.toContain('Create linked replacement draft');

        inertiaState.url = '/provider/quotations?document=Q-1040';
        const replacedMarkup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        expect(replacedMarkup).toContain('View replacement Q-1044');
        expect(replacedMarkup).toContain(
            'href="/provider/quotations?document=Q-1044"',
        );
        expect(replacedMarkup).toContain(
            'This version is preserved as replaced.',
        );
    });

    it('renders a read-only guest quotation preview without delivery features', () => {
        inertiaState.url = '/client/quotations?document=Q-1042&view=guest';
        const markup = renderToStaticMarkup(
            <QuotationWorkspace role="client" />,
        );

        expect(markup).toContain('Guest preview · view only');
        expect(markup).toContain('Quotation guest preview');
        expect(markup).toContain('No magic link, email, or PDF is generated.');
        expect(markup).toContain('Guest access verification and expiry');
        expect(markup).not.toContain('Edit draft');
        expect(markup).not.toContain('Mark sent');
    });

    it('renders a quotation preview without creating a PDF or sending email', () => {
        inertiaState.url = '/provider/quotations?document=Q-1044&view=preview';
        const markup = renderToStaticMarkup(
            <QuotationWorkspace role="provider" />,
        );

        expect(markup).toContain('Quotation preview');
        expect(markup).toContain('Preview only. No PDF is generated');
        expect(markup).toContain('Mark sent (prototype only)');
    });

    it('validates required quotation values and dates', () => {
        const errors = validateQuotation({
            client: ' ',
            amount: '0.00',
            currency: 'CAD',
            expiresAt: '2026-02-30',
            serviceDescription: '',
            scope: '',
            exclusions: '',
            assumptions: '',
            duration: '',
            rates: [
                {
                    id: 'rate-1',
                    description: '',
                    quantity: '0',
                    unit: 'fixed',
                    rate: '1.001',
                },
            ],
            expenses: [
                {
                    id: 'expense-1',
                    description: '',
                    amount: '-1.00',
                },
            ],
            taxAmount: 'not-money',
            paymentTerms: '',
            invoiceTriggers: [],
            paymentDependencies: [],
        });

        expect(errors).toMatchObject({
            client: 'Enter the client name.',
            currency: 'Choose a supported document currency.',
            serviceDescription: 'Describe the service being quoted.',
            validity: 'Choose a valid quotation validity date.',
            rates: 'Add a rate description, a positive quantity, and a valid rate.',
            expenses:
                'Each expense needs a description and a non-negative amount.',
            taxAmount: 'Enter a non-negative manual tax amount.',
        });
    });

    it('marks drafts sent locally and prevents sending them twice', () => {
        expect(markMockQuoteSent('Q-1044', '2026-12-17')).toMatchObject({
            status: 'Sent',
            sentAt: '2026-12-17',
        });
        expect(markMockQuoteSent('Q-1044', '2026-12-18')).toBeUndefined();
        expect(
            updateMockQuoteDraft('Q-1044', { client: 'Changed client' }),
        ).toBeUndefined();
    });

    it('allows replacement only for sent quotations and preserves sent versions', () => {
        expect(replaceMockQuote('Q-1041')).toBeUndefined();
        expect(replaceMockQuote('Q-1040')).toBeUndefined();
        expect(
            updateMockQuoteDraft('Q-1042', { client: 'Changed client' }),
        ).toBeUndefined();

        const sentQuote = getMockQuote('Q-1042');
        const replacement = replaceMockQuote('Q-1042');

        expect(replacement).toMatchObject({
            id: 'Q-1045',
            status: 'Draft',
            version: 2,
            previousVersionId: 'Q-1042',
        });
        expect(sentQuote).toMatchObject({
            id: 'Q-1042',
            status: 'Replaced',
            replacedBy: 'Q-1045',
        });
    });

    it('uses exact decimal arithmetic and keeps fixture totals consistent', () => {
        expect(parseMoneyToMinorUnits('900719925474099312.34')).toBe(
            90071992547409931234n,
        );
        expect(parseMoneyToMinorUnits('1,00.00')).toBeNull();
        expect(calculateRateAmount('1.5', '0.01')).toBe(2n);
        expect(minorUnitsToAmount(123456n)).toBe('1234.56');
        expect(formatMoneyAmount(123456n, 'EUR')).toBe('EUR 1,234.56');

        for (const quote of mockQuotes) {
            expect(calculateQuotationTotal(quote)).toBe(
                parseMoneyToMinorUnits(quote.amount),
            );
        }

        expect(calculateInvoiceTotal('700.00', '50.00')).toBe(75000n);
    });

    it('shows explicit empty states for both document lists', () => {
        mockQuotes.splice(0, mockQuotes.length);
        mockInvoices.splice(0, mockInvoices.length);

        inertiaState.url = '/client/quotations';
        const quotationMarkup = renderToStaticMarkup(
            <QuotationWorkspace role="client" />,
        );
        expect(quotationMarkup).toContain('No quotations yet');

        inertiaState.url = '/client/invoices';
        const invoiceMarkup = renderToStaticMarkup(
            <InvoiceWorkspace role="client" />,
        );
        expect(invoiceMarkup).toContain('No invoices yet');
    });
});

describe('invoice workspaces', () => {
    it('represents standalone and project-linked invoices in the list', () => {
        inertiaState.url = '/provider/invoices';
        const markup = renderToStaticMarkup(
            <InvoiceWorkspace role="provider" />,
        );

        expect(markup).toContain('INV-2108');
        expect(markup).toContain('Project invoice');
        expect(markup).toContain('Harbor Labs redesign');
        expect(markup).toContain('INV-2107');
        expect(markup).toContain('Standalone invoice');
        expect(markup).toContain('No project required');
        expect(markup).toContain('Create invoice');
    });

    it('shows invoice type and project selection in the create form', () => {
        inertiaState.url = '/provider/invoices?view=create';
        const markup = renderToStaticMarkup(
            <InvoiceWorkspace role="provider" />,
        );

        expect(markup).toContain(
            'Create a standalone or project-linked service invoice.',
        );
        expect(markup).toContain('Standalone');
        expect(markup).toContain('Project');
        expect(markup).toContain('No project timeline is required.');
        expect(markup).toContain('Manual tax amount');
        expect(markup).toContain('Document currency');
        expect(markup).toContain('Payment terms');
        expect(markup).not.toContain('Invoice trigger');
        expect(markup).toContain('Create mock invoice');
    });

    it('validates invoice amounts, due dates, and required project links', () => {
        const errors = validateInvoice({
            client: '',
            amount: '0.00',
            currency: 'CAD',
            invoiceType: 'Project',
            projectName: null,
            serviceDescription: '',
            subtotal: '0.00',
            taxAmount: '3.001',
            dueAt: '2026-11-31',
            paymentTerms: '',
            trigger: null,
        });

        expect(errors).toMatchObject({
            client: 'Enter the client name.',
            currency: 'Choose a supported document currency.',
            serviceDescription: 'Describe the service being invoiced.',
            subtotal: 'Enter a positive service amount.',
            taxAmount: 'Enter a non-negative manual tax amount.',
            dueAt: 'Choose a valid invoice due date.',
            projectName: 'Choose a project for this invoice.',
        });
    });

    it('renders detail and guest previews without payment actions', () => {
        inertiaState.url = '/client/invoices?document=INV-2108';
        const detailMarkup = renderToStaticMarkup(
            <InvoiceWorkspace role="client" />,
        );

        expect(detailMarkup).toContain('Payment reference');
        expect(detailMarkup).toContain('Design system delivery milestone');
        expect(detailMarkup).toContain('Payment is made externally;');
        expect(detailMarkup).not.toContain('Submit payment');
        expect(detailMarkup).not.toContain('Verify payment');

        inertiaState.url = '/client/invoices?document=INV-2107&view=guest';
        const guestMarkup = renderToStaticMarkup(
            <InvoiceWorkspace role="client" />,
        );

        expect(guestMarkup).toContain('Invoice guest preview');
        expect(guestMarkup).toContain('Guest preview · view only');
        expect(guestMarkup).toContain('No magic link');
        expect(guestMarkup).not.toContain('Submit payment');
    });

    it('creates a unique local invoice reference without storing payment state', () => {
        const invoice = createMockInvoice({
            client: 'Mosaic Works',
            amount: '125.00',
            currency: 'GBP',
            invoiceType: 'Standalone',
            projectName: null,
            serviceDescription: 'Copy review',
            subtotal: '100.00',
            taxAmount: '25.00',
            dueAt: '2026-12-30',
            paymentTerms: 'Due on receipt.',
            trigger: null,
        });
        const retryInvoice = createMockInvoice({
            client: 'Mosaic Works',
            amount: '125.00',
            currency: 'GBP',
            invoiceType: 'Standalone',
            projectName: null,
            serviceDescription: 'Copy review',
            subtotal: '100.00',
            taxAmount: '25.00',
            dueAt: '2026-12-30',
            paymentTerms: 'Due on receipt.',
            trigger: null,
        });

        expect(invoice).toMatchObject({
            id: 'INV-2110',
            reference: 'QV-2110-GBP',
            status: 'Draft',
            invoiceType: 'Standalone',
        });
        expect(retryInvoice.id).not.toBe(invoice.id);
        expect(retryInvoice.reference).not.toBe(invoice.reference);
        expect(invoice).not.toHaveProperty('payment');
        expect(mockInvoices).toContain<MockInvoice>(invoice);
    });
});
