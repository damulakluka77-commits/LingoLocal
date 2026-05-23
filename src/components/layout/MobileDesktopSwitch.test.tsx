import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen } from '../../test/test-utils';
import { MobileDesktopSwitch } from './MobileDesktopSwitch';

describe('MobileDesktopSwitch', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  afterEach(() => {
    window.innerWidth = originalInnerWidth;
  });

  it('renders mobile component on mobile breakpoint', () => {
    window.innerWidth = 320;
    
    render(
      <MobileDesktopSwitch
        mobile={<div>Mobile View</div>}
        desktop={<div>Desktop View</div>}
      />
    );
    
    expect(screen.getByText('Mobile View')).toBeInTheDocument();
    expect(screen.queryByText('Desktop View')).not.toBeInTheDocument();
  });

  it('renders desktop component on desktop breakpoint', () => {
    window.innerWidth = 1024;
    
    render(
      <MobileDesktopSwitch
        mobile={<div>Mobile View</div>}
        desktop={<div>Desktop View</div>}
      />
    );
    
    expect(screen.getByText('Desktop View')).toBeInTheDocument();
    expect(screen.queryByText('Mobile View')).not.toBeInTheDocument();
  });

  it('renders desktop component on tablet when breakpoint is tablet', () => {
    window.innerWidth = 768;
    
    render(
      <MobileDesktopSwitch
        mobile={<div>Mobile View</div>}
        desktop={<div>Desktop View</div>}
        breakpoint="tablet"
      />
    );
    
    expect(screen.getByText('Desktop View')).toBeInTheDocument();
    expect(screen.queryByText('Mobile View')).not.toBeInTheDocument();
  });

  it('renders mobile component on tablet when breakpoint is desktop', () => {
    window.innerWidth = 768;
    
    render(
      <MobileDesktopSwitch
        mobile={<div>Mobile View</div>}
        desktop={<div>Desktop View</div>}
        breakpoint="desktop"
      />
    );
    
    expect(screen.getByText('Mobile View')).toBeInTheDocument();
    expect(screen.queryByText('Desktop View')).not.toBeInTheDocument();
  });
});
