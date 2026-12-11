import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import StoryViewer from './StoryViewer';
import { useReducedMotion } from 'framer-motion';

// Mock Framer Motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>,
    h1: ({ children, ...props }) => <h1 {...props}>{children}</h1>,
    h2: ({ children, ...props }) => <h2 {...props}>{children}</h2>,
    p: ({ children, ...props }) => <p {...props}>{children}</p>,
    button: ({ children, ...props }) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }) => <>{children}</>,
  animate: jest.fn(() => ({ stop: jest.fn() })),
  useReducedMotion: jest.fn(() => false),
}));

// Mock Audio Context
const mockAudioContext = {
    createGain: jest.fn(() => ({
        connect: jest.fn(),
        gain: { value: 0 }
    })),
    createBufferSource: jest.fn(() => ({
        connect: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
        disconnect: jest.fn(),
        buffer: null,
        loop: false
    })),
    decodeAudioData: jest.fn(),
    close: jest.fn(),
    state: 'running',
    resume: jest.fn().mockResolvedValue()
};

window.AudioContext = jest.fn(() => mockAudioContext);
window.webkitAudioContext = jest.fn(() => mockAudioContext);

// Mock fetch for audio
// eslint-disable-next-line no-undef
global.fetch = jest.fn(() =>
    Promise.resolve({
        arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)),
    })
);

describe('StoryViewer', () => {
    const mockSlides = [
        { id: '1', label: 'First', component: () => <div>Slide 1</div>, duration: 1000 },
        { id: '2', label: 'Second', component: () => <div>Slide 2</div>, duration: 1000 },
        { id: '3', label: 'Third', component: () => <div>Slide 3</div>, duration: 1000 },
    ];

    const mockOnClose = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        useReducedMotion.mockReturnValue(false);
        process.env.BASE_URL = '/';
    });

    it('renders controls and responds to events', async () => {
        render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);

        const startButton = screen.getByText(/Start the Show/i);
        fireEvent.click(startButton);

        const themeButtons = await screen.findAllByText('Theme');
        expect(themeButtons.length).toBeGreaterThan(0);
        fireEvent.click(themeButtons[0]);
    });

    it('does not render an unfocusable div with role="button"', () => {
        const { container } = render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
        expect(container.querySelector('div[role="button"]')).toBeNull();
    });

    describe('Intro Sequence, Pause Sync, and Keyboard Navigation', () => {
        beforeEach(() => {
            jest.useFakeTimers();
        });

        afterEach(() => {
            jest.useRealTimers();
        });

        const startStory = () => {
            const startButton = screen.getByText(/Start the Show/i);
            act(() => {
                fireEvent.click(startButton);
            });
            act(() => {
                jest.advanceTimersByTime(1500);
            });
        };

        it('transitions from intro to slides after delay', () => {
            render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
            expect(screen.queryByText('Slide 1')).not.toBeInTheDocument();

            act(() => {
                fireEvent.click(screen.getByText(/Start the Show/i));
            });
            expect(screen.queryByText('Slide 1')).not.toBeInTheDocument();

            act(() => {
                jest.advanceTimersByTime(1500);
            });
            expect(screen.getByText('Slide 1')).toBeInTheDocument();
        });

        it('starts paused without the spotlight sequence when reduced motion is requested', () => {
            useReducedMotion.mockReturnValue(true);
            render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
            fireEvent.click(screen.getByText(/Start the Show/i));
            expect(screen.getByText('Slide 1')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /resume/i })).toBeInTheDocument();
            act(() => jest.advanceTimersByTime(5000));
            expect(screen.getByText('Slide 1')).toBeInTheDocument();
        });

        it('keeps progress bar stopped while paused and resumes for exact remaining duration', () => {
            render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
            startStory();

            const bar1Fill = screen.getByRole('button', { name: 'Go to slide 1 of 3' }).querySelector('span > span');

            // Advance 400ms out of 1000ms
            act(() => {
                jest.advanceTimersByTime(400);
            });
            expect(screen.getByText('Slide 1')).toBeInTheDocument();

            // Pause story
            fireEvent.click(screen.getByRole('button', { name: /pause/i }));
            expect(bar1Fill.style.width).toBe('40%');

            // Advance 3000ms while paused - stays on Slide 1 and bar width stays 40%
            act(() => {
                jest.advanceTimersByTime(3000);
            });
            expect(screen.getByText('Slide 1')).toBeInTheDocument();
            expect(bar1Fill.style.width).toBe('40%');

            // Resume story - only 600ms should remain
            fireEvent.click(screen.getByRole('button', { name: /resume/i }));
            act(() => {
                jest.advanceTimersByTime(599);
            });
            expect(screen.getByText('Slide 1')).toBeInTheDocument();

            act(() => {
                jest.advanceTimersByTime(1);
            });
            expect(screen.getByText('Slide 2')).toBeInTheDocument();
        });

        it('does not hijack Spacebar when focus is on a button, but toggles pause on the stage', () => {
            render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
            startStory();

            // Space on focused progress bar button does not toggle pause
            const slide2Btn = screen.getByRole('button', { name: 'Go to slide 2 of 3' });
            slide2Btn.focus();
            fireEvent.keyDown(slide2Btn, { key: ' ' });
            expect(screen.getByRole('button', { name: /pause/i })).toBeInTheDocument();

            // Space on story stage toggles pause
            const stage = screen.getByLabelText(/^Slide 1 of 3$/i);
            stage.focus();
            fireEvent.keyDown(stage, { key: ' ' });
            expect(screen.getByRole('button', { name: /resume/i })).toBeInTheDocument();
        });

        it('supports ArrowRight, ArrowLeft, and Escape keyboard navigation', () => {
            render(<StoryViewer slides={mockSlides} onClose={mockOnClose} />);
            startStory();

            const stage = screen.getByLabelText(/^Slide 1 of 3$/i);
            fireEvent.keyDown(stage, { key: 'ArrowRight' });
            expect(screen.getByText('Slide 2')).toBeInTheDocument();

            fireEvent.keyDown(stage, { key: 'ArrowLeft' });
            expect(screen.getByText('Slide 1')).toBeInTheDocument();

            fireEvent.keyDown(stage, { key: 'Escape' });
            expect(mockOnClose).toHaveBeenCalledTimes(1);
        });
    });
});
