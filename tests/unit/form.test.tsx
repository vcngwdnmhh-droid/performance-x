import { describe, expect, it } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NumberField, parseNumberText } from '@/ui/Form';

describe('parseNumberText', () => {
  it('never clamps – out of range is reported instead', () => {
    expect(parseNumberText('1', 10, 99)).toEqual({ value: null, error: 'Bitte einen Wert von 10 bis 99 eingeben.' });
    expect(parseNumberText('17', 10, 99)).toEqual({ value: 17, error: null });
    expect(parseNumberText('107', 10, 99).value).toBeNull();
    expect(parseNumberText('', 10, 99)).toEqual({ value: null, error: null });
  });

  it('accepts comma and dot for decimals only where allowed', () => {
    expect(parseNumberText('2,5', 0, 500, 2)).toEqual({ value: 2.5, error: null });
    expect(parseNumberText('2.25', 0, 500, 2).value).toBe(2.25);
    expect(parseNumberText('2,5', 0, 500).error).toMatch(/ganze Zahl/);
    expect(parseNumberText('abc', 0, 500, 1).error).toMatch(/Zahl eingeben/);
    expect(parseNumberText('-3', 0, 500).error).not.toBeNull();
  });
});

function AgeHarness({ onValue }: { onValue: (v: number | null) => void }) {
  const [v, setV] = useState<number | null>(null);
  return (
    <>
      <NumberField
        label="Alter"
        value={v}
        min={10}
        max={99}
        onChange={(n) => {
          setV(n);
          onValue(n);
        }}
      />
      <button type="button">anderswo</button>
    </>
  );
}

describe('NumberField', () => {
  it('lets the user type 17 into a field with minimum 10 (iPhone bug)', async () => {
    const user = userEvent.setup();
    const values: (number | null)[] = [];
    render(<AgeHarness onValue={(v) => values.push(v)} />);
    const input = screen.getByLabelText('Alter');
    await user.type(input, '17');
    expect(input).toHaveProperty('value', '17');
    expect(values.at(-1)).toBe(17);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the range message only after leaving the field', async () => {
    const user = userEvent.setup();
    const values: (number | null)[] = [];
    render(<AgeHarness onValue={(v) => values.push(v)} />);
    const input = screen.getByLabelText('Alter');
    await user.type(input, '107');
    expect(input).toHaveProperty('value', '107');
    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'anderswo' }));
    expect(screen.getByRole('alert').textContent).toBe('Bitte einen Wert von 10 bis 99 eingeben.');
    expect(values.at(-1)).toBeNull();
  });
});
