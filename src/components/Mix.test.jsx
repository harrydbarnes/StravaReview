import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Guess, Year } from './Mix';

test('accepts either busiest day and pauses for the reveal', () => {
  const inspect = jest.fn();
  render(<Guess daily={[1,0,2,2,1,0,0]} onInspect={inspect}/>);
  fireEvent.click(screen.getByText(/Thu/));
  expect(screen.getByText('You called it.')).toBeInTheDocument();
  expect(screen.getByText(/Wed \/ Thu topped/)).toBeInTheDocument();
  expect(inspect).toHaveBeenCalledTimes(1);
});

test('changes the peak month with the metric and supports time-only activities', () => {
  const inspect = jest.fn();
  render(<Year months={[
    {month:'January', count:2, activeDays:1, time:600, distance:0},
    {month:'February', count:1, activeDays:1, time:3900, distance:0}
  ]} onInspect={inspect}/>);
  expect(screen.queryByText('Distance')).toBeNull();
  expect(screen.getByText('January · 2 sessions')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Time'));
  expect(screen.getByText('February · 1h 5m')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('January, 10m'));
  expect(screen.getByText('January · 10m')).toBeInTheDocument();
  expect(inspect).toHaveBeenCalledTimes(2);
});
