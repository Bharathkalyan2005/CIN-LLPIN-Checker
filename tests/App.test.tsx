// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import App from '../src/App';

afterEach(cleanup);
describe('checker workflow', () => {
  it('starts empty, loads examples, validates and filters', async () => {
    const user = userEvent.setup();
    render(<App/>);
    expect(screen.getByRole('button',{name:'Validate identifiers'})).toBeDisabled();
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
  });
});
