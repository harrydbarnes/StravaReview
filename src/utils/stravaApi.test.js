import { exchangeToken, fetchActivities, getAuthUrl } from './stravaApi';

afterEach(() => jest.restoreAllMocks());

test('includes OAuth state in the authorisation request and trims clientId', () => {
    const url = new URL(getAuthUrl(' 123 ', 'https://example.com/callback', 'random-state'));
    expect(url.searchParams.get('client_id')).toBe('123');
    expect(url.searchParams.get('state')).toBe('random-state');
});

test('fetches across year boundaries and stops on a short page', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [{ id: 1 }] });
    const result = await fetchActivities('token', 2026);
    const url = new URL(globalThis.fetch.mock.calls[0][0]);
    expect(Number(url.searchParams.get('after'))).toBe(Date.UTC(2026, 0, 1) / 1000 - 86400);
    expect(Number(url.searchParams.get('before'))).toBe(Date.UTC(2027, 0, 1) / 1000 + 86400);
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(result).toEqual([{ id: 1 }]);
});

test('supports optional beforeTimestamp for partial-year previous comparison fetches', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [] });
    const cutoff = Math.floor(Date.UTC(2025, 5, 15) / 1000);
    await fetchActivities('token', 2025, { beforeTimestamp: cutoff });
    const url = new URL(globalThis.fetch.mock.calls[0][0]);
    expect(Number(url.searchParams.get('before'))).toBe(cutoff);
});

test('explains rate limiting', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 429 });
    await expect(fetchActivities('token', 2026)).rejects.toThrow('Rate limit exceeded');
});

test('surfaces Strava athlete limit and credential errors cleanly', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ message: 'Limit of connected athletes exceeded' }),
    });
    await expect(exchangeToken('123', 'sec', 'code')).rejects.toThrow(/athlete limit/i);

    globalThis.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Authorization Error' }),
    });
    await expect(exchangeToken('123', 'sec', 'code')).rejects.toThrow(/Client ID, Client Secret/i);
});
