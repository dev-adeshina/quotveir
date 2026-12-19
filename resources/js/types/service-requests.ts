export type RequestedDocument = 'Quotation' | 'Invoice';

export type RequestedDocumentValue = Lowercase<RequestedDocument>;

export interface ServiceRequestData {
    id: number;
    reference: string;
    title: string;
    description: string;
    requestedDocument: RequestedDocument;
    providerEmail: string;
    client: string;
    invitedAt: string | null;
}

export type ServiceRequestView = 'list' | 'create' | 'detail';

export interface ServiceRequestsPageProps {
    requests: ServiceRequestData[];
    serviceRequest: ServiceRequestData | null;
    view: ServiceRequestView;
}
