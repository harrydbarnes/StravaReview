import { analyzeData, generateMockActivities } from './dataProcessor';

describe('dataProcessor', () => {
    test('analyzeData correctly processes basic activity data', () => {
        const activities = generateMockActivities(2025);
        expect(activities.length).toBeGreaterThan(0);

        const result = analyzeData(activities, 2025);

        expect(result).not.toBeNull();
        expect(result.year).toBe(2025);
        expect(result.totalActivities).toBeGreaterThan(0);
        expect(result.topMonthsByDistance).toBeDefined();
        expect(Array.isArray(result.topMonthsByDistance)).toBe(true);
        expect(result.topMonthsByDistance.length).toBeLessThanOrEqual(3);
    });

    test('analyzeData returns null for empty activities', () => {
        const result = analyzeData([], 2025);
        expect(result).toBeNull();
    });

    test('analyzeData correctly identifies months', () => {
        // Create specific activities to test month mapping
        const activities = [
            {
                start_date: '2025-01-15T12:00:00Z',
                distance: 1000,
                moving_time: 300,
                type: 'Run'
            },
            {
                start_date: '2025-12-25T12:00:00Z',
                distance: 2000,
                moving_time: 600,
                type: 'Run'
            }
        ];

        const result = analyzeData(activities, 2025);
        const topMonths = result.topMonthsByDistance;

        // Should have December then January, sorted by distance
        expect(topMonths).toHaveLength(2);
        expect(topMonths[0].month).toBe('December');
        expect(topMonths[1].month).toBe('January');
    });

    test('uses activity local time for the selected year and daily patterns', () => {
        const activities = [
            { type: 'Run', start_date: '2025-12-31T23:30:00Z', start_date_local: '2026-01-01T00:30:00Z', distance: 1000, moving_time: 300 },
            { type: 'Run', start_date: '2026-12-31T23:30:00Z', start_date_local: '2027-01-01T00:30:00Z', distance: 1000, moving_time: 300 },
        ];
        const result = analyzeData(activities, 2026);
        expect(result.totalActivities).toBe(1);
        expect(result.charts.hourly[0]).toBe(1);
        expect(result.monthlyStats[0].count).toBe(1);
    });

    test('rounds pace seconds without displaying 60 seconds', () => {
        const result = analyzeData([{ type: 'Run', start_date: '2026-05-01T12:00:00Z', distance: 1000, moving_time: 359.6 }], 2026);
        expect(result.averagePace.run).toBe('6:00/km');
    });

    test('ranks sports by activity count instead of mixing time and distance', () => {
        const result = analyzeData([
            { type: 'Yoga', start_date: '2026-05-01T12:00:00Z', moving_time: 1200 },
            { type: 'Yoga', start_date: '2026-05-02T12:00:00Z', moving_time: 1200 },
            { type: 'Ride', start_date: '2026-05-03T12:00:00Z', moving_time: 3600, distance: 50000 }
        ], 2026);
        expect(result.topSports[0].type).toBe('Yoga');
    });

    test('slowest activity is selected from top frequency sport only', () => {
        // MPH_CONVERSION = 2.23694
        const activities = [
            // Sport 1: Ride (Top Sport by distance/metric)
            // Ride 1: 20 m/s avg. Max 21 m/s. (Small diff ~5%)
            {
                id: 3, type: 'Ride', start_date: '2023-01-03T10:00:00Z', distance: 30000, moving_time: 1500,
                max_speed: 21
            },
            {
                id: 4, type: 'Ride', start_date: '2023-01-03T11:00:00Z', distance: 30000, moving_time: 1500,
                max_speed: 21
            },

            // Sport 2: Run (2nd Sport) - Big diff (~33%)
            // Run 1: 10 m/s avg. Max 12 m/s.
            {
                id: 1, type: 'Run', start_date: '2023-01-01T10:00:00Z', distance: 10000, moving_time: 1000,
                max_speed: 12
            },
            // Run 2: 8 m/s avg. Max 12 m/s.
            {
                id: 2, type: 'Run', start_date: '2023-01-02T10:00:00Z', distance: 10000, moving_time: 1250,
                max_speed: 12
            },

            // Sport 3: Swim (3rd Sport) - HUGE diff (~83%)
            // Should be ignored
            {
                id: 5, type: 'Swim', start_date: '2023-01-04T10:00:00Z', distance: 500, moving_time: 500,
                max_speed: 6
            },
            {
                id: 6, type: 'Swim', start_date: '2023-01-05T10:00:00Z', distance: 500, moving_time: 500,
                max_speed: 6
            }
        ];

        // Result should be Ride because it's the #1 sport, even though Run has a bigger % drop.
        // This confirms the logic change to "top frequency sport only".

        const result = analyzeData(activities, 2023);

        expect(result.topSports.length).toBeGreaterThanOrEqual(2);
        expect(result.topSports[0].type).toBe('Ride'); // 60km > 20km

        expect(result.speed.slowestActivity).not.toBeNull();
        expect(result.speed.slowestActivity.type).toBe('Ride');
    });

    test('calculates marathon prediction and comparison correctly', () => {
        const activities = [
            // Run: 10km in 3000s (50 mins). Pace = 5:00 min/km.
            {
                start_date: '2025-01-15T12:00:00Z',
                distance: 10000,
                moving_time: 3000,
                type: 'Run'
            }
        ];

        const result = analyzeData(activities, 2025);
        const marathon = result.averagePace.marathon;

        expect(marathon).toBeDefined();
        // Marathon time for 5:00 min/km is 3:30:58 (210.975 mins -> 3h 30m)
        expect(marathon.time).toBe('3hrs 30mins');

        // Mo Farah: 2:05:11 (7511s). Predicted: 12658.5s.
        // Diff %: (12658.5 - 7511) / 7511 = 0.6853 -> 69%
        expect(marathon.percentSlower).toBe(69);
    });
});
