import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ShareDialog from './ShareDialog';
import { vibeTraits } from '../utils/dataProcessor';
import { toPng } from 'html-to-image';

jest.mock('html-to-image', () => ({
  toPng: jest.fn().mockResolvedValue('data:image/png;base64,ZmFrZQ=='),
}));

describe('ShareDialog', () => {
  const sampleData = {
    year: 2026,
    totalActivities: 120,
    totalDistance: 980,
    totalHours: 85,
    totalCalories: 52000,
    elevation: { total: 4200, bigBenCount: '43.8' },
    topSports: [{ type: 'Run', count: 80, displayValue: '750 km' }],
    vibe: ['Early Bird'],
    athlete: { username: 'runner_jane', firstname: 'Jane', lastname: 'Doe' },
    yearOverYear: {
      currentYear: 2026,
      previousYear: 2025,
      isPartialYear: true,
      periodLabel: 'Jan 1 – Dec 11',
      lowBaseline: false,
      current: { distanceKm: 980 },
      previous: { distanceKm: 800 },
      deltas: { distancePct: 23 },
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
    globalThis.fetch = jest.fn().mockResolvedValue({
      blob: () => Promise.resolve(new Blob(['fake'], { type: 'image/png' })),
    });
    URL.createObjectURL = jest.fn(() => 'blob:fake-url');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('allows toggling formats, themes, and privacy controls while showing clear preview notice', () => {
    render(
      <ShareDialog
        isOpen={true}
        onClose={jest.fn()}
        data={sampleData}
        traits={vibeTraits}
        storyThemeBg="bg-black"
      />
    );

    expect(screen.getByText(/Location names, maps, and individual activities are never included/i)).toBeInTheDocument();

    // Name and calories visible initially
    expect(screen.getAllByText('runner_jane').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Est. Cals').length).toBeGreaterThan(0);

    // Toggle athlete name off for privacy
    fireEvent.click(screen.getByLabelText(/Athlete name \(runner_jane\)/i));
    expect(screen.queryByText('runner_jane')).not.toBeInTheDocument();

    // Toggle calories off, elevation on
    fireEvent.click(screen.getByLabelText(/Estimated calories/i));
    expect(screen.queryByText('Est. Cals')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText(/Total elevation/i));
    expect(screen.getAllByText('Elevation').length).toBeGreaterThan(0);

    // Switch to Square (1:1)
    fireEvent.click(screen.getByRole('button', { name: /Square \(1:1\)/i }));
    expect(screen.getAllByText('1:1 Card').length).toBeGreaterThan(0);
  });

  test('exports PNG at chosen format dimensions on Download PNG', async () => {
    render(
      <ShareDialog
        isOpen={true}
        onClose={jest.fn()}
        data={sampleData}
        traits={vibeTraits}
        storyThemeBg="bg-black"
      />
    );

    // Export 9:16 Story
    fireEvent.click(screen.getByRole('button', { name: /Download PNG/i }));
    await waitFor(() => expect(toPng).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({
      width: 540,
      height: 960,
      pixelRatio: 2,
    })));
    expect(await screen.findByText(/Downloaded 9:16 Story PNG/i)).toBeInTheDocument();

    // Switch to 1:1 Square and export again
    fireEvent.click(screen.getByRole('button', { name: /Square \(1:1\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Download PNG/i }));
    await waitFor(() => expect(toPng).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({
      width: 540,
      height: 540,
      pixelRatio: 2,
    })));
  });
});
