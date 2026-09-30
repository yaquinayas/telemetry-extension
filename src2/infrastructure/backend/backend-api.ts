export class BackendApi {

    constructor(
        private readonly baseUrl: string
    ) { }

    async get<T>(
        path: string,
        token?: string
    ): Promise<T> {

        const response = await fetch(
            `${this.baseUrl}${path}`,
            {
                method: "GET",
                headers: this.buildHeaders(token)
            }
        );

        return this.handleResponse<T>(response);

    }

    async post<TResponse>(
        path: string,
        body: unknown,
        token?: string
    ): Promise<TResponse> {

        const response = await fetch(
            `${this.baseUrl}${path}`,
            {
                method: "POST",
                headers: this.buildHeaders(token),
                body: JSON.stringify(body)
            }
        );

        return this.handleResponse<TResponse>(response);

    }

    private buildHeaders(token?: string): HeadersInit {

        const headers: HeadersInit = {
            "Content-Type": "application/json"
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        return headers;

    }

    private async handleResponse<T>(
        response: Response
    ): Promise<T> {

        if (!response.ok) {

            const message = await response.text();
            console.error("[HTTP ERROR BODY]", message);
            throw new HttpError(response.status, message);

        }

        return response.json();

    }

}

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        public readonly responseBody: string
    ) {
        super(`${status} ${responseBody}`);
        this.name = "HttpError";
    }
}
