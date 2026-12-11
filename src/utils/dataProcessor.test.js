import { analyzeData, generateMockActivities, getComparisonCutoff } from './dataProcessor';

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
        const activities = [
            { id: 3, type: 'Ride', start_date: '2023-01-03T10:00:00Z', distance: 30000, moving_time: 1500, max_speed: 21 },
            { id: 4, type: 'Ride', start_date: '2023-01-03T11:00:00Z', distance: 30000, moving_time: 1500, max_speed: 21 },
            { id: 1, type: 'Run', start_date: '2023-01-01T10:00:00Z', distance: 10000, moving_time: 1000, max_speed: 12 },
            { id: 2, type: 'Run', start_date: '2023-01-02T10:00:00Z', distance: 10000, moving_time: 1250, max_speed: 12 },
            { id: 5, type: 'Swim', start_date: '2023-01-04T10:00:00Z', distance: 500, moving_time: 500, max_speed: 6 },
            { id: 6, type: 'Swim', start_date: '2023-01-05T10:00:00Z', distance: 500, moving_time: 500, max_speed: 6 }
        ];

        const result = analyzeData(activities, 2023);
        expect(result.topSports.length).toBeGreaterThanOrEqual(2);
        expect(result.topSports[0].type).toBe('Ride');
        expect(result.speed.slowestActivity).not.toBeNull();
        expect(result.speed.slowestActivity.type).toBe('Ride');
    });

    test('calculates marathon prediction and comparison correctly', () => {
        const activities = [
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
        expect(marathon.time).toBe('3hrs 30mins');
        expect(marathon.percentSlower).toBe(69);
    });

    describe('personalHighlights', () => {
        test('identifies most consistent month by unique active days and favourite day to run with tie handling', () => {
            const activities = [
                // March: 4 sessions on 2 days (high count, fewer unique days)
                { type: 'Run', start_date_local: '2025-03-01T08:00:00Z', distance: 5000, moving_time: 1500 },
                { type: 'Run', start_date_local: '2025-03-01T18:00:00Z', distance: 5000, moving_time: 1500 },
                { type: 'Run', start_date_local: '2025-03-02T08:00:00Z', distance: 5000, moving_time: 1500 },
                { type: 'Run', start_date_local: '2025-03-02T18:00:00Z', distance: 5000, moving_time: 1500 },
                // April: 4 sessions on 4 different days (Mondays & Wednesday)
                // 2025-04-07 Mon, 2025-04-09 Wed, 2025-04-14 Mon, 2025-04-21 Mon
                { type: 'Run', start_date_local: '2025-04-07T08:00:00Z', distance: 4000, moving_time: 1200 },
                { type: 'Run', start_date_local: '2025-04-09T08:00:00Z', distance: 4000, moving_time: 1200 },
                { type: 'Run', start_date_local: '2025-04-14T08:00:00Z', distance: 4000, moving_time: 1200 },
                { type: 'Run', start_date_local: '2025-04-21T08:00:00Z', distance: 4000, moving_time: 1200 },
            ];

            const result = analyzeData(activities, 2025);
            expect(result.personalHighlights.mostConsistentMonth.month).toBe('April');
            expect(result.personalHighlights.mostConsistentMonth.activeDays).toBe(4);
            expect(result.personalHighlights.favouriteSportDay.isRun).toBe(true);
            expect(result.personalHighlights.favouriteSportDay.days).toEqual(['Monday']);
            expect(result.personalHighlights.favouriteSportDay.count).toBe(3);
        });

        test('handles tied favourite days for non-run top sport', () => {
            const activities = [
                // 2025-05-05 Mon, 2025-05-07 Wed, 2025-05-12 Mon, 2025-05-14 Wed
                { type: 'Ride', start_date_local: '2025-05-05T08:00:00Z', distance: 20000, moving_time: 3600 },
                { type: 'Ride', start_date_local: '2025-05-07T08:00:00Z', distance: 20000, moving_time: 3600 },
                { type: 'Ride', start_date_local: '2025-05-12T08:00:00Z', distance: 20000, moving_time: 3600 },
                { type: 'Ride', start_date_local: '2025-05-14T08:00:00Z', distance: 20000, moving_time: 3600 },
            ];
            const result = analyzeData(activities, 2025);
            expect(result.personalHighlights.favouriteSportDay.sport).toBe('Ride');
            expect(result.personalHighlights.favouriteSportDay.days).toEqual(['Monday', 'Wednesday']);
        });
    });

    describe('yearOverYear', () => {
        test('compares equivalent periods for an incomplete current year', () => {
            const refDate = new Date(2026, 5, 15); // June 15, 2026
            const currentActivities = [
                { type: 'Run', start_date_local: '2026-01-10T08:00:00Z', distance: 10000, moving_time: 3600, total_elevation_gain: 100 },
                { type: 'Run', start_date_local: '2026-06-10T08:00:00Z', distance: 10000, moving_time: 3600, total_elevation_gain: 100 },
            ];
            const prevActivities = [
                // 5 activities inside Jan 1 - Jun 15, 2025
                { type: 'Run', start_date_local: '2025-01-05T08:00:00Z', distance: 2000, moving_time: 720, total_elevation_gain: 20 },
                { type: 'Run', start_date_local: '2025-02-05T08:00:00Z', distance: 2000, moving_time: 720, total_elevation_gain: 20 },
                { type: 'Run', start_date_local: '2025-03-05T08:00:00Z', distance: 2000, moving_time: 720, total_elevation_gain: 20 },
                { type: 'Run', start_date_local: '2025-04-05T08:00:00Z', distance: 2000, moving_time: 720, total_elevation_gain: 20 },
                { type: 'Run', start_date_local: '2025-06-15T20:00:00Z', distance: 2000, moving_time: 720, total_elevation_gain: 20 },
                // Out-of-period activity in Nov 2025 — MUST be excluded from equivalent-period comparison
                { type: 'Ride', start_date_local: '2025-11-20T08:00:00Z', distance: 500000, moving_time: 36000, total_elevation_gain: 5000 },
            ];

            const result = analyzeData(currentActivities, 2026, { previousActivities: prevActivities, referenceDate: refDate });
            expect(result.yearOverYear).not.toBeNull();
            expect(result.yearOverYear.isPartialYear).toBe(true);
            expect(result.yearOverYear.periodLabel).toBe('Jan 1 – Jun 15');
            expect(result.yearOverYear.previous.activities).toBe(5);
            expect(result.yearOverYear.previous.distanceKm).toBe(10);
            expect(result.yearOverYear.current.distanceKm).toBe(20);
            expect(result.yearOverYear.deltas.distancePct).toBe(100);
        });

        test('omits percentage deltas when previous-year baseline is very small', () => {
            const refDate = new Date(2026, 11, 11);
            const currentActivities = [
                { type: 'Run', start_date_local: '2026-03-01T08:00:00Z', distance: 10000, moving_time: 3600 },
            ];
            const prevActivities = [
                { type: 'Run', start_date_local: '2025-02-01T08:00:00Z', distance: 1000, moving_time: 360 },
            ];
            const result = analyzeData(currentActivities, 2026, { previousActivities: prevActivities, referenceDate: refDate });
            expect(result.yearOverYear.lowBaseline).toBe(true);
            expect(result.yearOverYear.deltas).toBeNull();
        });

        test('returns null yearOverYear when previous year has no activities', () => {
            const result = analyzeData(
                [{ type: 'Run', start_date_local: '2026-03-01T08:00:00Z', distance: 5000, moving_time: 1500 }],
                2026,
                { previousActivities: [] }
            );
            expect(result.yearOverYear).toBeNull();
        });

        test('clamps Feb 29 leap day cutoff cleanly for non-leap previous year', () => {
            const cutoff = getComparisonCutoff(2024, new Date(2024, 1, 29));
            expect(cutoff.cutoffMonth).toBe(2);
            expect(cutoff.cutoffDay).toBe(29);
            expect(cutoff.prevCutoffDay).toBe(28);
        });
    });
});
