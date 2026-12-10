import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import HowToSetup from './HowToSetup';

describe('setup help dialog', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  });

  test('opens as a native modal and reports a browser close request', () => {
    const onClose = jest.fn();
    render(<HowToSetup isOpen={true} onClose={onClose} />);
    const dialog = screen.getByRole('dialog', { name: /how to connect strava/i });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveAttribute('open');
    fireEvent(dialog, new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('the close button dismisses the help', () => {
    const onClose = jest.fn();
    render(<HowToSetup isOpen={true} onClose={onClose} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
