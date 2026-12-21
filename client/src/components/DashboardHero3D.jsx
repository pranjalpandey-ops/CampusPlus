import React from 'react';
import CampusScene3D from './CampusScene3D';

/**
 * Shared React Three Fiber 3D hero stage used across Student, Teacher & Admin dashboards.
 * Maps role variants cleanly to the interactive 3D campus wings.
 */
export default function DashboardHero3D({ variant = 'campus', className = '' }) {
  const zoneMap = {
    campus: 'campus',
    library: 'library',
    cafeteria: 'cafeteria',
    dining: 'cafeteria',
    club: 'club',
    events: 'events',
    notes: 'notes',
    admin: 'admin',
  };

  return (
    <CampusScene3D
      focusZone={zoneMap[variant] || 'campus'}
      className={className}
    />
  );
}
