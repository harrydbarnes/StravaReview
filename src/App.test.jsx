import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from './App';
import { fetchActivities } from './utils/stravaApi';

jest.mock('./utils/stravaApi', () => ({
  getAuthUrl: jest.fn(),
  exchangeToken: jest.fn().mockResolvedValue({ access_token: 'test-token' }),
  fetchAthlete: jest.fn().mockResolvedValue({ firstname: 'Test' }),
  fetchActivities: jest.fn().mockResolvedValue([
    { id: 1, type: 'Run', start_date: '2025-01-02T12:00:00Z', start_date_local: '2025-01-02T12:00:00Z', distance: 5000, moving_time: 1800 }
  ])
}));
jest.mock('./components/StoryContainer', () => function MockStory({ data }) { return <div>Review for {data.year}</div>; });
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

  test('renders the landing page correctly', () => {
    render(<App />);

    // Use getByRole for better accessibility testing
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveTextContent(/STRAVA/i);
    expect(heading).toHaveTextContent(/WRAPPED/i);

    const connectButton = screen.getByRole('button', { name: /Connect with Strava/i });
    expect(connectButton).toBeInTheDocument();

    const demoButton = screen.getByRole('button', { name: /Try Demo Mode/i });
    expect(demoButton).toBeInTheDocument();
  });

  test('lets people choose an earlier year', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText(/choose your year/i), { target: { value: '2025' } });
    expect(screen.getByText(/see your 2025 year in review/i)).toBeInTheDocument();
  });

  test('returns from Strava with the selected year and clears the client secret', async () => {
    sessionStorage.setItem('strava_client_id', '123');
    sessionStorage.setItem('strava_client_secret', 'secret');
    sessionStorage.setItem('strava_review_year', '2025');
    sessionStorage.setItem('strava_oauth_state', 'valid');
    window.history.replaceState({}, '', '/?code=example&state=valid&scope=read,activity:read_all');
    render(<App />);
    await waitFor(() => expect(fetchActivities).toHaveBeenCalledWith('test-token', 2025));
    expect(await screen.findByText('Review for 2025')).toBeInTheDocument();
    expect(sessionStorage.getItem('strava_client_secret')).toBeNull();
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
