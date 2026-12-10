import { fetchActivities, getAuthUrl } from './stravaApi';

afterEach(() => jest.restoreAllMocks());

test('includes OAuth state in the authorisation request', () => {
    const url = new URL(getAuthUrl('123', 'https://example.com/callback', 'random-state'));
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

test('explains rate limiting', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 429 });
    await expect(fetchActivities('token', 2026)).rejects.toThrow('Rate limit exceeded');
});
