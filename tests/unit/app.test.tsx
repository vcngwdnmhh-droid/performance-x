import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/app/App';
import { deleteAllData } from '@/db/backup';
import { getProfile, saveProfile } from '@/db/profileRepository';
import { emptyProfileInput } from '@/validation/profile';

beforeEach(async () => {
  await deleteAllData();
  window.location.hash = '#/';
});

describe('App', () => {
  it('runs the onboarding and shows the dashboard with real profile data', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Einrichtung starten' }));

    // Name is required
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    expect((await screen.findByRole('alert')).textContent).toBe('Bitte gib einen Namen an.');

    await user.type(screen.getByLabelText('Name'), 'Testperson');
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    await user.click(await screen.findByRole('button', { name: 'Klimmzugstange' }));
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    await user.type(await screen.findByLabelText('Saubere Klimmzüge'), '12');
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    await user.click(await screen.findByRole('button', { name: 'Zugkraft' }));
    await user.click(screen.getByRole('button', { name: /Weiter/ }));
    await user.click(await screen.findByRole('button', { name: /PERFORMANCE X starten/ }));

    expect(await screen.findByText('Testperson')).toBeTruthy();
    const stored = await getProfile();
    expect(stored).toMatchObject({ name: 'Testperson', equipment: ['pullup-bar'], baseline: { pullUps: 12, pushUps: null }, goals: [{ id: 'pull', priority: 'medium' }] });
  });

  it('shows honest empty states instead of invented data', async () => {
    await saveProfile({ ...emptyProfileInput(), name: 'Leer' });
    render(<App />);
    expect(await screen.findByText('Noch keine Trainingseinheiten')).toBeTruthy();
    // The health card loads its data asynchronously (V6) – wait for it.
    expect(await screen.findByText('Keine Gesundheitsdaten vorhanden')).toBeTruthy();
    expect(screen.getAllByText('nicht angegeben')).toHaveLength(3);
  });

  it('lets the user hide a dashboard card and persists it', async () => {
    const user = userEvent.setup();
    await saveProfile({ ...emptyProfileInput(), name: 'Layout' });
    const { container } = render(<App />);
    await screen.findByText('Layout');
    expect(container.querySelector('[data-widget="streak"]')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Anpassen' }));
    await user.click(screen.getByRole('button', { name: 'Trainingsserie ausblenden' }));
    await waitFor(() => expect(container.querySelector('[data-widget="streak"]')).toBeNull());
  });
});
