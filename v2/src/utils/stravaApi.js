const STRAVA_AUTH_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_API_BASE = 'https://www.strava.com/api/v3';

export const getAuthUrl = (clientId, redirectUri, state) => {
  const params = new URLSearchParams({
    client_id: String(clientId).trim(),
    redirect_uri: redirectUri,
    response_type: 'code',
    approval_prompt: 'auto',
    scope: 'activity:read_all',
    state,
  });
  return `${STRAVA_AUTH_URL}?${params.toString()}`;
};

export const exchangeToken = async (clientId, clientSecret, code, options = {}) => {
  const { tokenProxyUrl } = options;

  if (tokenProxyUrl) {
    const response = await fetch(tokenProxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });

    if (!response.ok) {
      throw new Error('Failed to exchange token via connection service');
    }

    return response.json();
  }

  const response = await fetch(STRAVA_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: String(clientId).trim(),
      client_secret: String(clientSecret).trim(),
      code,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    let details = '';
    try {
      const body = await response.json();
      details = body?.message || '';
    } catch {
      // Ignore parse failures
    }
    if (response.status === 403 && /athlete|limit/i.test(details)) {
      throw new Error('This Strava API app has reached its athlete limit. Use your own Strava API credentials or ask the app owner to increase capacity.');
    }
    if (response.status === 400 || response.status === 401) {
      throw new Error('Strava rejected the Client ID, Client Secret, or authorisation code. Check your credentials and Callback Domain.');
    }
    throw new Error('Failed to exchange token');
  }

  return response.json();
};

export const fetchAthlete = async (accessToken) => {
  const response = await fetch(`${STRAVA_API_BASE}/athlete`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch athlete profile');
  }

  return response.json();
};

export const fetchActivities = async (accessToken, year, options = {}) => {
  let activities = [];
  let page = 1;
  const perPage = 200; // Strava allows up to 200
  const targetYear = year || new Date().getFullYear();
  // Epoch timestamp for Jan 1st of target year
  // Fetch a little beyond each boundary so activities in other time zones are
  // retained, then filter using Strava's local activity date in analyzeData.
  const after = Math.floor(Date.UTC(targetYear, 0, 1) / 1000) - 86400;
  // Epoch timestamp for Jan 1st of next year (or optional cutoff timestamp)
  const defaultBefore = Math.floor(Date.UTC(targetYear + 1, 0, 1) / 1000) + 86400;
  const before = options.beforeTimestamp
    ? Math.min(defaultBefore, Math.floor(options.beforeTimestamp))
    : defaultBefore;

  while (true) {
    const response = await fetch(
      `${STRAVA_API_BASE}/athlete/activities?page=${page}&per_page=${perPage}&after=${after}&before=${before}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      throw new Error('Failed to fetch activities');
    }

    const data = await response.json();

    if (data.length === 0) break;

    activities = [...activities, ...data];
    page++;

    if (data.length < perPage) break;
    if (page > 20) throw new Error('Too many activities to load safely. Please try a different year.');
  }

  return activities;
};
