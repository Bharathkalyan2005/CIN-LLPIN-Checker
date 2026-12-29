// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../src/App';

afterEach(cleanup);
describe('checker workflow', () => {
  it('highlights an incorrect character and shows its position', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await user.type(screen.getByLabelText('Identifiers'),'U72A00TG2024PTC123456');
    await user.click(screen.getByRole('button',{name:'Validate identifiers'}));
    expect(screen.getByText('A',{selector:'mark'})).toBeInTheDocument();
    expect(screen.getByText(/Position 4: found "A"; expected a digit/)).toBeInTheDocument();
    expect(screen.queryByText('Unverified')).not.toBeInTheDocument();
  });
  it('starts empty, loads examples, validates and filters', async () => {
    const user = userEvent.setup();
    render(<App/>);
    expect(screen.getByRole('button',{name:'Validate identifiers'})).toBeDisabled();
    expect(screen.getByText('Up to 5,000 identifiers, one per line')).toBeInTheDocument();
    await user.click(screen.getByRole('button',{name:'Load examples'}));
    await user.click(screen.getByRole('button',{name:'Validate identifiers'}));
    expect(screen.getByRole('button',{name:'Export CSV'})).toBeEnabled();
    expect(screen.getByText('AAA-1234',{selector:'button span'})).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox',{name:'Filter by status'}),'invalid');
    expect(screen.queryByRole('button',{name:/Details for line 3/})).not.toBeInTheDocument();
    await user.click(screen.getByRole('button',{name:'Clear'}));
    expect(screen.getByText('No identifiers checked yet')).toBeInTheDocument();
  });
  it('expands decoded details and prevents stale exports', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await user.type(screen.getByLabelText('Identifiers'),'U72200TG2024PTC123456');
    await user.click(screen.getByRole('button',{name:'Validate identifiers'}));
    await user.click(screen.getByRole('button',{name:/Details for line 1/}));
    expect(screen.getAllByText('Unlisted').length).toBeGreaterThan(0);
    await user.type(screen.getByLabelText('Identifiers'),'{enter}AAA-1234');
    expect(screen.getByRole('button',{name:'Export CSV'})).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Input changed');
    expect(screen.queryByRole('button',{name:/Details for line 1/})).not.toBeInTheDocument();
    expect(screen.queryByText('Total checked')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button',{name:'Validate identifiers'}));
    expect(screen.getByRole('button',{name:'Export CSV'})).toBeEnabled();
    expect(screen.getByText('Total checked')).toBeInTheDocument();
  });
  it('keeps an overlong paste intact and blocks validation with an explicit error', async () => {
    const user = userEvent.setup();
    render(<App/>);
    const field = screen.getByLabelText('Identifiers');
    const oversized = 'A'.repeat(250001);
    await user.click(field);
    await user.paste(oversized);
    expect(field).toHaveValue(oversized);
    expect(screen.getByRole('alert')).toHaveTextContent('250,000 characters');
    expect(screen.getByRole('button',{name:'Validate identifiers'})).toBeDisabled();
  });
  it('shows ancient incorporation years as invalid, not review', async () => {
    const user = userEvent.setup();
    render(<App/>);
    await user.type(screen.getByLabelText('Identifiers'), 'U72200TG0001PTC123456');
    await user.click(screen.getByRole('button', { name: 'Validate identifiers' }));
    expect(screen.getByText('Invalid format', { selector: '.status-pill' })).toBeInTheDocument();
    expect(screen.getByText(`Positions 9–12: year 0001 is invalid. Use 1850–${new Date().getFullYear()}.`)).toBeInTheDocument();
  });
});
