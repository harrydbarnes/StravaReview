import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { fetchActivities } from './utils/stravaApi';

jest.mock('./utils/stravaApi', () => ({
  getAuthUrl: jest.fn(() => 'https://www.strava.com/oauth/authorize'),
  exchangeToken: jest.fn().mockResolvedValue({ access_token: 'test-token' }),
  fetchAthlete: jest.fn().mockResolvedValue({ firstname: 'Test' }),
  fetchActivities: jest.fn().mockImplementation((_token, year) => {
    if (year === 2025) {
      return Promise.resolve([
        { id: 1, type: 'Run', start_date: '2025-01-02T12:00:00Z', start_date_local: '2025-01-02T12:00:00Z', distance: 5000, moving_time: 1800 }
      ]);
    }
    if (year === 2024) {
      return Promise.resolve([
        { id: 2, type: 'Run', start_date: '2024-01-02T12:00:00Z', start_date_local: '2024-01-02T12:00:00Z', distance: 4000, moving_time: 1600 }
      ]);
    }
    return Promise.resolve([]);
  })
}));
jest.mock('./components/StoryContainer', () => function MockStory({ data }) {
  return <div>Review for {data.year} (yoy:{data.yearOverYear ? data.yearOverYear.previousYear : 'none'})</div>;
});
jest.mock('./components/HowToSetup', () => function MockHelp() { return null; });

// Mock dependencies
jest.mock('framer-motion', () => {
  const React = require('react');
  return {
    motion: new Proxy({}, {
      get: (target, prop) => {
        const MockComponent = ({ children, ...props }) => React.createElement(prop, props, children);
        MockComponent.displayName = `motion.${prop}`;
        return MockComponent;
      },
    }),
    AnimatePresence: ({ children }) => <>{children}</>,
    useReducedMotion: () => false,
  };
});

jest.mock('html-to-image', () => ({
  toPng: jest.fn(),
}));

describe('App', () => {
  const originalClientId = process.env.VITE_STRAVA_CLIENT_ID;
  const originalClientSecret = process.env.VITE_STRAVA_CLIENT_SECRET;

  beforeEach(() => {
    jest.resetModules();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
    jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    delete process.env.VITE_STRAVA_CLIENT_ID;
    delete process.env.VITE_STRAVA_CLIENT_SECRET;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    window.history.replaceState({}, '', '/');
    if (originalClientId === undefined) {
      delete process.env.VITE_STRAVA_CLIENT_ID;
    } else {
      process.env.VITE_STRAVA_CLIENT_ID = originalClientId;
    }
    if (originalClientSecret === undefined) {
      delete process.env.VITE_STRAVA_CLIENT_SECRET;
    } else {
      process.env.VITE_STRAVA_CLIENT_SECRET = originalClientSecret;
    }
  });

  test('renders the landing page correctly with main landmark', () => {
    render(<App />);

    expect(screen.getByRole('main')).toBeInTheDocument();
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent(/STRAVA/i);
    expect(heading).toHaveTextContent(/Split.*Tape/i);

    const connectButton = screen.getByRole('button', { name: /Connect with Strava/i });
    expect(connectButton).toBeInTheDocument();

    const demoButton = screen.getByRole('button', { name: /Try Demo Mode/i });
    expect(demoButton).toBeInTheDocument();
  });

  test('validates numeric Client ID before redirecting', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText(/Client ID/i), { target: { value: 'abc' } });
    fireEvent.change(screen.getByLabelText(/Client Secret/i), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: /Connect with Strava/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/numeric ID/i);
  });

  test('lets people choose an earlier year', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText(/choose your year/i), { target: { value: '2025' } });
    expect(screen.getByText(/see your 2025 year in review/i)).toBeInTheDocument();
  });

  test('returns from Strava with the selected year + previous comparison year and clears the client secret', async () => {
    sessionStorage.setItem('strava_client_id', '123');
    sessionStorage.setItem('strava_client_secret', 'secret');
    sessionStorage.setItem('strava_review_year', '2025');
    sessionStorage.setItem('strava_oauth_state', 'valid');
    window.history.replaceState({}, '', '/?code=example&state=valid&scope=read,activity:read_all');
    render(<App />);
    await waitFor(() => expect(fetchActivities).toHaveBeenCalledWith('test-token', 2025));
    await waitFor(() => expect(fetchActivities).toHaveBeenCalledWith('test-token', 2024, { beforeTimestamp: undefined }));
    expect(await screen.findByText('Review for 2025 (yoy:2024)')).toBeInTheDocument();
    expect(sessionStorage.getItem('strava_client_secret')).toBeNull();
    expect(sessionStorage.getItem('strava_client_id')).toBe('123');
    expect(window.location.search).toBe('');
  });

  test('rejects a callback with a mismatched state', async () => {
    sessionStorage.setItem('strava_client_id', '123');
    sessionStorage.setItem('strava_client_secret', 'secret');
    sessionStorage.setItem('strava_oauth_state', 'expected');
    window.history.replaceState({}, '', '/?code=example&state=wrong');
    render(<App />);
    expect(await screen.findByText(/could not be verified/i)).toBeInTheDocument();
  });
});
