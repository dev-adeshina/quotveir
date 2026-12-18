export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
};

export type AccountRole = 'client' | 'provider';

export type ClientProfileSummary = {
    id: number;
    name: string;
};

export type ProviderProfileSummary = {
    id: number;
    businessName: string;
};

export type Auth = {
    user: Pick<User, 'id' | 'name' | 'email'> | null;
    activeRole?: AccountRole | null;
    clientProfile?: ClientProfileSummary | null;
    providerProfile?: ProviderProfileSummary | null;
};
