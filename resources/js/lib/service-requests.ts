import type { MockServiceRequest } from '@/lib/mock/data';
import type { ServiceRequestData } from '@/types/service-requests';

export function toServiceRequestData(
    request: MockServiceRequest,
): ServiceRequestData {
    return {
        id: Number(request.id.replace(/^SR-/, '')),
        reference: request.id,
        title: request.title,
        description: request.description,
        requestedDocument: request.requestedDocument,
        providerEmail: request.providerEmail,
        client: request.client,
        invitedAt: request.createdAt,
    };
}
